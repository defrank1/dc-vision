"""Citywide, step 4 (before bake.mjs): one small file per square kilometer, from what city.py placed.
python3 -I city_pack.py CITY_DIR OUT_DIR DUPONT_WORK_DIR PLACES_WORK_DIR MAP_TILES_DIR
Last word, optional:
--public     adds the District's litter cans (cans_city.py), and street-name signs by rule (names_city.py) at signals where the sign inventory has none within 40 m. Writes CITY_DIR/bake-public.json.
--licensed   the same without anything whose license is missing: bus stop flags, shelters and everything from the sign inventory. Writes CITY_DIR/bake-licensed.json.
Inside the Dupont box the pilot's own placement stays, which place.py took from Open DC. Writes OUT_DIR/sq/E_N.bin, OUT_DIR/index.json, CITY_DIR/bake.json."""
import sys,json,math,gzip,struct,re,shutil,collections; from pathlib import Path; import numpy as np
LIC=sys.argv[-1]=='--licensed'; PUB=LIC or sys.argv[-1]=='--public'; NOT=({'trash','recycle'} if PUB else set())|({'busflag','shelter'} if LIC else set())   # Open DC's bins at Dupont give way to the record
C,OUT,DUP=map(Path,sys.argv[1:4]); D=json.loads((DUP/'place.json').read_text()); M=json.loads((C/'metro.json').read_text()); BX=D['box']; T0=12
SQ={p.name:json.loads((p/'place.json').read_text()) for p in sorted((C/'sq').iterdir()) if (p/'place.json').exists()}
sq=lambda x,z:f'{int((x+399000)//1000)}_{int((138000-z)//1000)}'; indup=lambda x,z:BX[0]<=x<BX[2] and BX[1]<=z<BX[3]
def state(p):
    cy,of,a,b=[v/10 for v in p[7]]; u=(T0-of)%max(cy,1); return p[0]+str((5 if u<a else 4 if u<a+b else 3) if p[0]=='sighead' else 5 if u<a-b else 3)
Q=collections.defaultdict(lambda:dict(props=[],posts=[],signs=[]))
def take(d,keep):
    for p in d['props']:
        if keep(p[1],p[3]) and p[0]!='lift' and p[0] not in NOT: Q[sq(p[1],p[3])]['props'].append([state(p) if p[0] in('sighead','pedhead') else p[0],*p[1:7],p[8]])
    if LIC: return
    for q in d['posts']:
        if q[4]!=5 and keep(q[0],q[2]): Q[sq(q[0],q[2])]['props'].append([f'post{q[4] if q[4]<5 else 0}',q[0],q[1],q[2],q[3],1,q[6],''])
    for k,x,y,z,r in d['signs']:
        if keep(x,z): Q[sq(x,z)]['signs'].append((d['keys'][k],x,y,z,r))
for d in SQ.values(): take(d,lambda x,z:not indup(x,z))
take(D,indup); sheds=[]
if PUB:
    for f in sorted((C/'cans').glob('*.json')):
        for p in json.loads(f.read_text()):
            L=Q[sq(p[1],p[3])]['props']
            if all(math.hypot(q[1]-p[1],q[3]-p[3])>.5 for q in L if abs(q[1]-p[1])<.5 and q[0][:4] not in('sigh','pedh')): L.append([*p[:7],''])
    G=collections.defaultdict(list); cell=lambda x,z:(int(x//40),int(z//40)); [G[cell(q[1],q[3])].append(q[1::2][:2]) for v in Q.values() for q in v['signs'] if q[0].split('~')[0] in('n','nf')]
    REC={k:list(v['signs']) for k,v in Q.items()}; done=set(); had=0; tight=0   # a junction on the edge of two squares is named once
    for f in sorted((C/'names').glob('*.json')):
        for k,x,y,z,r in json.loads(f.read_text()):
            t=(k,round(x/3),round(z/3)); a,b=cell(x,z)
            if any((k,t[1]+i,t[2]+j) in done for i in(-1,0,1) for j in(-1,0,1)): continue
            if any(math.hypot(u-x,w-z)<40 for i in(-1,0,1) for j in(-1,0,1) for u,w in G.get((a+i,b+j),())): had+=1; continue
            if any(math.hypot(q[1]-x,q[3]-z)<.6 and abs(q[2]-y)<.45 for q in REC.get(sq(x,z),())): tight+=1; continue   # another sign hangs there
            Q[sq(x,z)]['signs'].append((k,x,y,z,r)); done.add(t)
    print('street-name plates by rule',len(done),'not needed, the inventory has one near',had,'no room',tight)
for b in D['bars']: Q[sq(b[1],b[3])]['props'].append(['flexpost',*b[1:5],1,1,''])
for x,y,z,r,w,l,c in D['sheds']: Q[sq(x,z)]['props'].append([f'shed{len(sheds)}',x,y,z,r,1,1,'']); sheds.append([w,l,c])
for p in M['lifts']: Q[sq(p[1],p[3])]['props'].append(p[:7]+[''])
# green bike paint and red bus lanes, found by color in the aerial photo (paint_read.py), as triangles
from shapely.geometry import Polygon; from shapely import constrained_delaunay_triangles as tri_
PT=collections.defaultdict(list); f=C/'paint.json'
# what our own markings already draw there (marks_have.cjs) is left to them
from shapely.geometry import LineString; from shapely.ops import unary_union
HV={m:unary_union([LineString(h[2]).buffer(h[1]+.35,cap_style=2) for h in json.loads((C/'paint-have.json').read_text()) if h[0]==t and len(h[2])>1]) for t,m in((11,2),(12,10))}; AD=collections.Counter()
for k,r,_ in json.loads(f.read_text()) if f.exists() else []:
    g=Polygon(r).buffer(0); d=g.difference(HV[k])
    if d.area<g.area-.01: d=d.buffer(-.4,join_style=2).buffer(.4,join_style=2)
    for g in getattr(d,'geoms',[d]):
        if g.is_empty or g.area<(6 if k==10 else .3): continue
        AD[k]+=g.area; E,N=g.representative_point().coords[0]; PT[sq(E-399000,138000-N)]+=[(k,list(t.exterior.coords)[:3]) for t in tri_(g).geoms]
for k in PT: Q[k]
print('added paint, m2: green',round(AD[2]),'red',round(AD[10]))
names=sorted({p[0] for q in Q.values() for p in q['props']}); (OUT/'sq').mkdir(parents=True,exist_ok=True); [p.unlink() for p in(OUT/'sq').iterdir()]; tot=0; idx={}
for k,q in sorted(Q.items()):
    e,n=map(int,k.split('_')); X,Z=e*1000+500-399000,138000-n*1000-500; W=lambda r:round((r%(2*math.pi))/(2*math.pi)*65536)%65536; keys={}; texts=[]; I=[]; S=[]; c16=lambda v:max(-32768,min(32767,round(v)))
    for p in q['props']:
        t=-1
        if p[0]=='busflag': t=len(texts); texts.append(p[7])
        I.append([names.index(p[0]),c16((p[1]-X)*64),c16(p[2]*200),c16((p[3]-Z)*64),W(p[4])-32768,c16(p[5]*1000),c16(p[6]*1000),t])
    for s,x,y,z,r in q['signs']: S.append([keys.setdefault(s,len(keys)),c16((x-X)*64),c16(y*200),c16((z-Z)*64),W(r)-32768])
    V=PT.get(k,[]); pa=np.array([[c16((E-399000-X)*64),c16((138000-N-Z)*64)] for _,t in V for E,N in t],'<i2').tobytes()+bytes(kd for kd,_ in V)
    a=np.array(I,'<i2').reshape(-1,8).T.tobytes(); b=np.array(S,'<i2').reshape(-1,5).T.tobytes(); h=json.dumps(dict(at=[X,Z],n=len(I),q=len(S),p=len(V),keys=list(keys),texts=texts),separators=(',',':'),ensure_ascii=False).encode(); h+=b' '*(-len(h)%4)
    z=gzip.compress(struct.pack('<I',len(h))+h+a+b+pa,9,mtime=0); (OUT/'sq'/f'{k}.bin').write_bytes(z); tot+=len(z); idx[k]=len(z)
# lanes read off the photo by hand, in three places: the pilot's own files
def lane(n,d):
    (OUT/'lanes').mkdir(exist_ok=True); m=json.loads((d/'place.json').read_text())['paint']; b=(d/'paint.bin').read_bytes(); h=json.dumps(dict(bufs=dict(paint=['Float32Array',0,m*2],paintKind=['Uint8Array',m*8,m]))).encode(); h+=b' '*(-len(h)%4); (OUT/'lanes'/f'{n}.bin').write_bytes(gzip.compress(struct.pack('<I',len(h))+h+b[:m*9],9,mtime=0)); shutil.copy(d/'bikes.png',OUT/'lanes'/f'{n}.png')
lane('dupont',DUP); [lane(n,Path(sys.argv[4])/n) for n in('wisconsin','capitolhill')]
# buildings of the map to put aside, with their place and what stands there instead
H=collections.defaultdict(list); seen=set()
for g,L in(('metro',M['hide']),('sheds',D['hide'])):
    for t,i in L:
        if (t,i) in seen: continue
        seen.add((t,i)); X,Z=[int(v)*1500 for v in t.split('_')]; r=json.loads((Path(sys.argv[5])/f'{t}.json').read_text())['b'][i][3]; x=np.cumsum(r[::2])/10; y=np.cumsum(r[1::2])/10; H[t].append([i,round(X-399000+float(x.mean()),1),round(138000-Z-float(y.mean()),1),g])
(OUT/'index.json').write_text(json.dumps(dict(names=names,sq=sorted(Q),metro=[[round(m['x'],1),round(m['z'],1)] for m in M['metro']],hide=H),separators=(',',':')))
(C/('bake-licensed.json' if LIC else 'bake-public.json' if PUB else 'bake.json')).write_text(json.dumps(dict(names=names,sheds=sheds,metro=M['metro'])))
print(len(Q),'squares',round(tot/1e6,2),'MB, largest',max(idx.items(),key=lambda v:v[1])); print(sum(len(q['props']) for q in Q.values()),'things',sum(len(q['signs']) for q in Q.values()),'sign plates'); print(names)
