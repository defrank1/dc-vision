"""Public version: litter cans for the whole city from the District's "Public Litter Cans" (CC BY 4.0, DC GIS item fd3abbcde62f431e9c292a37146ec055).
python3 -I cans_city.py CITY_DIR OPENDC_DIR [SQUARE ...]     writes CITY_DIR/cans.json (the record, asked for once) and CITY_DIR/cans/SQUARE.json
Recorded: position. By rule: a small move off the roadway, which way a can faces. Left out: cans marked removed, more than 6 m into the roadway, inside a building, or within 0.5 m of a lamp or signal pole."""
import sys,json,math,tempfile,subprocess,urllib.request,urllib.parse; from pathlib import Path
H0=Path(__file__).resolve().parent; U='https://services.arcgis.com/neT9SoYxizqTHZPH/arcgis/rest/services/Open_Data_Litter_Can/FeatureServer/0/query'
def fetch(f):
    o=[]
    while 1:
        d=json.load(urllib.request.urlopen(U+'?'+urllib.parse.urlencode(dict(where='1=1',outFields='OBJECTID,DateRemoved,RemovalReason',outSR=26985,resultOffset=len(o),resultRecordCount=1000,orderByFields='OBJECTID',f='json')),timeout=90)); o+=d['features']
        if not d['features'] or not d.get('exceededTransferLimit'): break
    f.write_text(json.dumps([[q['geometry']['x'],q['geometry']['y'],q['attributes']['DateRemoved'],q['attributes']['RemovalReason']] for q in o if q.get('geometry') and q['geometry'].get('x') not in(None,'NaN')])); print(len(o),'rows')
def one(C,SRC,K):
    src=(H0/'district.py').read_text(); src=src[:src.index("combo=[(x,z,a)")]; T=tempfile.TemporaryDirectory(); O=Path(T.name); (O/'dc.json').symlink_to(C/'cut'/f'{K}.json')
    sys.argv=['district.py',K,str(SRC),str(O)]; g=dict(__file__=str(H0/'district.py'),__name__='cans'); exec(compile(src,'district.py','exec'),g)
    DX,DZ,pr,loc,off,hit=(g[k] for k in('DX','DZ','pr','loc','off','hit')); e,n=[int(v)*1000 for v in K.split('_')]; R=[]; out=0
    S=[(p[1]-DX,p[3]-DZ) for p in json.loads((C/'sq'/K/'place.json').read_text())['props'] if p[0] not in('sighead','pedhead')]
    for a,b,gone,why in json.loads((C/'cans.json').read_text()):
        if not(e<=a<e+1000 and n<=b<n+1000): continue
        v=None if gone or why else off(*loc(a,b),.45)
        if not v or hit(pr.TR['bld'],*v) or any(math.hypot(v[0]-x,v[1]-z)<.5 for x,z in S): out+=1; continue
        S.append(v); q=pr.near(*v); R.append(['trash',round(v[0]+DX,3),.16,round(v[1]+DZ,3),round((g['rot'](*pr.toroad(q)) if q else 0)%(2*math.pi),4),1.,1.,[0]*4,''])
    (C/'cans').mkdir(exist_ok=True); (C/'cans'/f'{K}.json').write_text(json.dumps(R,separators=(',',':'))); print('CANS',K,len(R),'left out',out)
if __name__=='__main__':
    C,SRC=[Path(p).resolve() for p in sys.argv[1:3]]; L=sys.argv[3:]
    if not (C/'cans.json').exists(): fetch(C/'cans.json')
    if len(L)==1: one(C,SRC,L[0])
    else:
        from concurrent.futures import ThreadPoolExecutor
        def go(k): r=subprocess.run([sys.executable,'-I',__file__,*map(str,(C,SRC)),k],capture_output=True,text=True); print(r.stdout.strip().split('\n')[-1] if not r.returncode else 'FAILED '+k+' '+r.stderr[-300:],flush=True)
        list(ThreadPoolExecutor(4).map(go,L or [p.stem for p in sorted((C/'cut').iterdir()) if (C/'sq'/p.stem/'place.json').exists()]))
