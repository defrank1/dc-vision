"""Public version: street-name signs for the whole city, made without the District's sign inventory (it states no license).
python3 -I names_city.py CITY_DIR OPENDC_DIR DUPONT_WORK_DIR [SQUARE ...]     writes CITY_DIR/names/SQUARE.json
Words: street names and house number hundreds from the District's street centerlines (Roadway SubBlock) and address points, both CC BY 4.0.
RULE: where streets of two names meet and signal poles are mapped, the two poles standing farthest apart carry both names. No sign record says that a sign hangs there."""
import sys,json,math,tempfile,subprocess; from pathlib import Path
H0=Path(__file__).resolve().parent
def one(C,SRC,DUP,K):
    global DC
    src=(H0/'district.py').read_text(); src=src[:src.index('# --- furniture')]; a='DC=json.loads(C.read_text());'; assert src.count(a)==1
    src=src.replace(a,a+'DC["signsup"]=[];DC["signpts"]=[];'); T=tempfile.TemporaryDirectory(); O=Path(T.name); (O/'dc.json').symlink_to(C/'cut'/f'{K}.json')
    sys.argv=['district.py',K,str(SRC),str(O)]; g=dict(__file__=str(H0/'district.py'),__name__='names'); exec(compile(src,'district.py','exec'),g)
    DX,DZ,pr,signs,inside=(g[k] for k in('DX','DZ','pr','signs','inside')); e,n=map(int,K.split('_'))
    # the poles as they are drawn: Open DC's in the Dupont box, the District's elsewhere, with the squares around so that a junction on an edge is whole
    D=json.loads((DUP/'place.json').read_text()); B=D['box']; indup=lambda x,z:B[0]<=x<B[2] and B[1]<=z<B[3]; P=[]; HD=[]
    def take(L,keep):
        for p in L:
            if keep(p[1],p[3]): (HD if p[0] in('sighead','pedhead') else P if p[0] in signs.POLE else []).append((p[1]-DX,p[3]-DZ,p[2],p[0],p[5]))
    for i in(-1,0,1):
        for j in(-1,0,1):
            f=C/'sq'/f'{e+i}_{n+j}'/'place.json'
            if f.exists(): take(json.loads(f.read_text())['props'],lambda x,z:not indup(x,z))
    take(D['props'],indup)
    P=[p for p in P if any(math.hypot(p[0]-h[0],p[1]-h[1])<.6 for h in HD)]      # only poles that carry signal heads
    class City(signs.City):
        def poles(s,i,j): return [],[]
    ct=City(); t=signs.Tile(ct,-1,-2); by={}
    for p in P:
        k=pr.NODE_NEAR(p[0],p[1],45)
        if k is not None: by.setdefault(k,[]).append(p)
    used=0
    for k,L in sorted(by.items()):
        q=pr.NODES[k]
        if not inside(q['x'],q['z']) or len({l['name'][:2] for l in q['L'] if l['name']})<2: continue
        if len(L)>1: L=max(((a,b) for i,a in enumerate(L) for b in L[i+1:]),key=lambda v:math.hypot(v[0][0]-v[1][0],v[0][1]-v[1][1]))
        for m in L: t.names(None,q,[({'SIGNCODE':'d3-1'},0)]*2,m[:2],m,m[2])
        used+=1
    R=[[k,round(x+DX,3),round(y,3),round(z+DZ,3),round(r%(2*math.pi),4)] for x,y,z,r,k,_ in t.pl if k.startswith('n~')]
    (C/'names').mkdir(exist_ok=True); (C/'names'/f'{K}.json').write_text(json.dumps(R,separators=(',',':'))); print('NAMES',K,used,'junctions',len(R),'plates')
if __name__=='__main__':
    C,SRC,DUP=[Path(p).resolve() for p in sys.argv[1:4]]; L=sys.argv[4:]
    if len(L)==1: one(C,SRC,DUP,L[0])
    else:
        from concurrent.futures import ThreadPoolExecutor
        def go(k): r=subprocess.run([sys.executable,'-I',__file__,*map(str,(C,SRC,DUP)),k],capture_output=True,text=True); print(r.stdout.strip().split('\n')[-1] if not r.returncode else 'FAILED '+k+' '+r.stderr[-300:],flush=True)
        list(ThreadPoolExecutor(4).map(go,L or [p.stem for p in sorted((C/'cut').iterdir())]))
