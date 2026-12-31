"""Step 1 for any place in the District, listed in places.py. Furniture from the District's own records, signs by Open DC's sign rules (MIT) on the District's sign inventory.
python3 -I district.py PLACE|SQUARE OPENDC_DIR OUT_DIR       (needs numpy, shapely, pyproj, pillow; asks maps2.dcgis.dc.gov once and keeps the answers in OUT_DIR/dc.json)
Mapped: lamps, signal poles, cabinets, hydrants, meters, racks, shelters, stops, signs. By rule: which way signal heads face, heights and order of plates on a post, small moves off the roadway."""
import sys; H0=str(__import__('pathlib').Path(__file__).resolve().parent); sys.path.insert(0,H0)
import json,math,re,types,collections,urllib.request,urllib.parse,numpy as np
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from shapely.geometry import LineString,Point,Polygon
from shapely.strtree import STRtree
from sheet import save; from places import PLACES; import transit
ID=sys.argv[1]; HERE=PLACES[ID] if ID in PLACES else __import__('city').here(ID); SRC,OUT=Path(sys.argv[2]),Path(sys.argv[3]); OUT.mkdir(parents=True,exist_ok=True); PIPE=SRC/'pipeline'
E0,N0,E1,N1=HERE['box']; OX,OY=396943,135739; DX,DZ=OX-399000,138000-OY
# --- the District's records
U='https://maps2.dcgis.dc.gov/dcgis/rest/services/'; G='DCGIS_DATA/'; S=G+'Transportation_Signs_Signals_Lights_WebMercator/MapServer/'; B=G+'Transportation_Bikes_Trails_WebMercator/MapServer/'; R_=G+'Transportation_Rail_Bus_WebMercator/MapServer/'; P_=G+'Planimetrics_2023/MapServer/'
LAY=dict(subblock=G+'Transportation_WebMercator/MapServer/162',road=P_+'10',walk=P_+'11',bld=P_+'1',pole=S+'94',light=S+'90',cab=S+'27',rack=B+'168',stop=R_+'53',meter=G+'Transportation_Parking_WebMercator/MapServer/76',tree=G+'Urban_Tree_Canopy/MapServer/23',hyd=G+'Public_Safety_WebMercator/MapServer/5',addr=G+'Location_WebMercator/MapServer/0',shelter='DDOT/Planning/MapServer/1',metro=R_+'50',bikeshare=B+'5',signpts='DDOT/Signworks/MapServer/1',signsup='DDOT/Signworks/MapServer/0')
def ask(k):
    o=[]
    while 1:
        d=json.load(urllib.request.urlopen(urllib.request.Request(U+LAY[k]+'/query',data=urllib.parse.urlencode(dict(where='1=1',outFields='*',outSR=26985,resultOffset=len(o),resultRecordCount=1000,returnGeometry='true',geometry=f'{E0-60},{N0-60},{E1+60},{N1+60}',geometryType='esriGeometryEnvelope',inSR=26985,f='json')).encode()),timeout=90))
        if 'features' not in d: raise SystemExit(f'{k}: {d}')
        o+=d['features']
        if not d['features'] or not d.get('exceededTransferLimit'): return k,[dict(a=f['attributes'],g=f.get('geometry')) for f in o]
C=OUT/'dc.json'
if not C.exists(): C.write_text(json.dumps(dict(ThreadPoolExecutor(6).map(ask,LAY))))
DC=json.loads(C.read_text()); print({k:len(v) for k,v in DC.items()}); loc=lambda e,n:(e-OX,OY-n); xy=lambda k:[(*loc(f['g']['x'],f['g']['y']),f['a']) for f in DC[k] if f['g'] and f['g'].get('x') not in(None,'NaN')]
QUAD=lambda x,z:HERE['quad'] or ('N' if OY-z>135776 else 'S')+('E' if x+OX>399214 else 'W')
inside=lambda x,z:E0<=x+OX<=E1 and N0<=OY-z<=N1
# --- Open DC's own street geometry and sign rules, taken from its source, with this place's records underneath. Its frame and its tile scheme stay; one very large tile covers the place.
cfg=types.ModuleType('config'); cfg.__dict__.update(ROOT=SRC,RAW=OUT/'raw',OUT=OUT/'none',OX=OX,OY=OY,TILE=5000,I0=-1,I1=0,J0=-2,J1=-1,XMIN=E0-60-OX,XMAX=E1+60-OX,ZMIN=OY-N1-60,ZMAX=OY-N0+60,E0=E0,E1=E1,N0=N0,N1=N1,loc=loc)
from pyproj import Transformer
_t=Transformer.from_crs(4326,26985,always_xy=True); cfg.ll=lambda o,a:loc(*_t.transform(o,a)); sys.modules['config']=cfg; sys.path.append(str(PIPE)); V=OUT/'raw/vec'; V.mkdir(parents=True,exist_ok=True)
for k,n in dict(signsup='signsup',signpts='signpts',subblock='subblock',addr='addr').items(): (V/f'{n}.json').write_text(json.dumps(dict(features=DC[k])))
for n in('symstreet','evac'): (V/f'{n}.json').write_text('{"features":[]}')
(OUT/'raw/signs_cache.pkl').unlink(missing_ok=True); import props_load,signs
pr=types.ModuleType('props'); pr.__dict__.update(math=math,LineString=LineString,Point=Point,STRtree=STRtree,np=np); src=(PIPE/'props.py').read_text(); cut=lambda a,b:src[src.index(a):src.index(b,src.index(a))]
def poly(g): r=[Polygon([loc(*q[:2]) for q in r]) for r in g['rings'] if len(r)>3]; o=r[0].buffer(0); [o:=o.symmetric_difference(q.buffer(0)) for q in r[1:]]; return o
kind=lambda k,f:[poly(q['g']) for q in DC[k] if q['g'] and f((q['a'].get('DESCRIPTION') or ''))]
road=kind('road',lambda d:'Island' not in d and not d.startswith('Hidden')); isl=kind('road',lambda d:'Island' in d); bld=kind('bld',lambda d:True); lane=STRtree([p for p,f in zip(road,[q for q in DC['road'] if 'Island' not in q['a']['DESCRIPTION'] and not q['a']['DESCRIPTION'].startswith('Hidden')]) if f['a']['DESCRIPTION'] in('Road','Intersection','Alley')])
W=[]
for f in DC['subblock']:
    a=f['a']; nm=a['ROUTENAME'] or ''
    if nm.startswith('Alley') or a['ROADTYPE'] not in('1','5','3','2'): continue
    for p in f['g']['paths']:
        c=[loc(*q[:2]) for q in p]
        if len(c)>1: W.append(dict(c=np.array(c),name=props_load.street(nm),raw=nm,alley=False,rt=a['ROADTYPE'],w=(a['TOTALCROSSSECTIONWIDTH'] or 0)*.3048 or 10.4,dir=a['SUMMARYDIRECTION'],lanes=a['TOTALTRAVELLANES'] or 0,g=LineString(c),f={'OB':1,'IB':-1}.get(a['SUMMARYDIRECTION'],0)))
pr.D={'ways':W}; pr.ST=STRtree([w['g'] for w in W]); exec('rot=lambda dx,dz: math.atan2(dx,dz)\n'+cut('def near(','# ---------- intersections')+cut('def legs_at','def signals'),pr.__dict__)
pr.TYPES=[]; pr.TR=dict(road=STRtree(road),isl=STRtree(isl),bld=STRtree(bld),sw=STRtree(kind('walk',lambda d:d=='Sidewalk'))); pr.NP=STRtree([]); pr.G=types.SimpleNamespace(surf=lambda x,z,r,w:.01 if r else .17); pr.setup=lambda:None
near,toroad,rot=pr.near,pr.toroad,pr.rot; hit=lambda T,x,z:len(T.query(Point(x,z),predicate='intersects'))>0
# junctions: where streets of two or more names meet
e=[(c[0],c[1],w['name']) for w in W if w['name'] for c in(w['c'][0],w['c'][-1])]; Q=np.array([(a,b) for a,b,_ in e]); used=np.zeros(len(Q),bool); pr.NODES=[]
for k in range(len(Q)):
    if used[k]: continue
    m=np.hypot(*(Q-Q[k]).T)<12; used|=m
    if len({e[i][2][:2] for i in np.nonzero(m)[0]})>1:
        c=Q[m].mean(0); L=pr.legs_at(*c,18)
        if len(L)>1: pr.NODES.append(dict(x=float(c[0]),z=float(c[1]),L=L,q=QUAD(*c)))
nx=np.array([(n['x'],n['z']) for n in pr.NODES]).reshape(-1,2)
def nn(x,z,R=32):
    if not len(nx): return None
    d=np.hypot(nx[:,0]-x,nx[:,1]-z); k=int(d.argmin()); return k if d[k]<R else None
pr.NODE_NEAR=nn; sys.modules['props']=pr
# --- furniture
P=[]; poles=[]; count=collections.Counter(); moved=[]
def off(x,z,c=.45,far=6):
    """out of the roadway to c behind the nearest curb"""
    q=Point(x,z); s=(x,z)
    for k in lane.query(q,predicate='dwithin',distance=c):
        g=lane.geometries[k].boundary; f=g.interpolate(g.project(q)); d=math.hypot(f.x-x,f.y-z); inn=lane.geometries[k].contains(q)
        if inn and d>far: return None
        if d<1e-6: continue
        s_=-1 if inn else 1; t=(f.x+(x-f.x)/d*c*s_,f.y+(z-f.y)/d*c*s_)
        if not hit(lane,*t): s=t; break
    else: return s if not hit(lane,*s) or hit(pr.TR['isl'],*s) else None
    moved.append(math.hypot(s[0]-x,s[1]-z)); return s
def add(t,x,z,y=.16,yaw=0.,sx=1.,sy=1.,p=(0,0,0,0),text=''):
    if inside(x,z): P.append([t,round(x+DX,3),y,round(z+DZ,3),round(yaw%(2*math.pi),4),round(sx,3),round(sy,3),list(p),text]); count[t]+=1
combo=[(x,z,a) for x,z,a in xy('pole') if a['POLETYPE'] in(4,1,3) and a['NOOFHEADS']]
for x,z,a in xy('light'):
    f=a['FIXTURESTYLE']; h=re.match(r'\d+',str(a['POLEHEIGHT'] or '')); h=int(h[0]) if h else 30
    if a['ASSETSTATUS']!='Active' or f in(10,11) or a['ASSETTYPE'] in(3,4,13): continue
    v=off(x,z)
    if not v: count['lamp left out']+=1; continue
    x,z=v; n=near(x,z); y=rot(*toroad(n)) if n else 0; up=f in(3,23); wood=a['POLETYPE']=='WP' or a['POLECOMPOSITION']=='Wood'; two=f==23 or a['NUMBERARMS']==2; cct=2 if str(a['LIGHTTYPE'])=='1' else 1
    t=('globe2' if two else 'globe1') if up else ('tear2' if two else 'tear1') if f==4 else 'cobrawood' if wood else 'cobra'; s=1. if two and up else h/16 if up else 1. if f==4 else min(max(h/30,.8),1.34)
    add(t,x,z,yaw=y,sx=s,sy=s,p=(cct,0,0,0)); poles.append((x,z,.16,t,s))
heads=[]; T_=12
def group():
    g=[]
    for x,z,a in xy('pole'):
        if a['POLETYPE'] in(6,7) or not a['NOOFHEADS']: continue
        k=nn(x,z,45)
        if k is None: count['signal pole without junction']+=1; continue
        g.append((k,x,z,a))
    return g
by=collections.defaultdict(list)
for k,x,z,a in group():
    v=off(x,z) or (x,z); near_=[q for q in poles if math.hypot(q[0]-v[0],q[1]-v[1])<3.2 and not q[3].startswith('globe')]; own=True
    if a['POLETYPE'] in(4,3,1) and near_: v=min(near_,key=lambda q:math.hypot(q[0]-v[0],q[1]-v[1]))[:2]; own=False   # heads hang on the lamp post
    by[k].append(dict(x=v[0],z=v[1],n=a['NOOFHEADS'],own=own,h=a['POLEHEIGHT'] or 15,used=0))
for k,C_ in by.items():
    n=pr.NODES[k]; x,z=n['x'],n['z']; L=pr.legs_at(x,z,24)
    ph=[]
    for q in sorted(L,key=lambda q:-q['w']):
        ax=q['b']%180
        for i,p in enumerate(ph):
            if abs((ax-p+90)%180-90)<40: q['p']=i; break
        else: q['p']=len(ph); ph.append(ax)
    go=lambda q:q['p']==0; car=lambda q:(800,0,400,40) if go(q) else (800,460,280,40)
    for l in L:
        ox,oz=l['o']; rx,rz=oz,-ox; hw=l['w']/2; best={}; side={}                      # r: right hand of the driver coming in
        for c in C_:
            vx,vz=c['x']-x,c['z']-z; al=-(vx*ox+vz*oz); la=vx*rx+vz*rz
            if abs(la)<hw+9: i=('f' if al>-1.5 else 'n')+('r' if la>0 else 'l'); sc=abs(abs(la)-hw-1)+(0 if al>1 else 1.5)+(3 if c['used']>=c['n'] else 0); best[i]=min(best.get(i,(99,)),(sc,id(c),c),key=lambda q:q[0])
            if 3<-al<hw+22 and abs(abs(la)-hw)<7: i='r' if la>0 else 'l'; side[i]=min(side.get(i,(99,)),(-al,id(c),c),key=lambda q:q[0])
        if l['inb']:
            pick=[best[i][2] for i in('fr','fl','nr','nl') if i in best][:3 if hw>6 else 2]
            for c in pick: heads.append((c,'sighead',(ox,oz),car(l))); c['used']+=1
        if len(side)==2:
            a,b=side['r'][2],side['l'][2]; walk=(800,0,400,60) if not go(l) else (800,460,280,60)
            for c,o in((a,b),(b,a)): d=math.hypot(o['x']-c['x'],o['z']-c['z']); heads.append((c,'pedhead',((o['x']-c['x'])/d,(o['z']-c['z'])/d),walk)); c['ped']=1
    for c in C_:
        if c['own'] and (c['used'] or c.get('ped')): s=max(.95,min(1.35,c['h']*.3048/4.9)); add('sigpost',c['x'],c['z'],sx=1.,sy=s); poles.append((c['x'],c['z'],.16,'sigpost',1.))
H=[]
for c,t,(ux,uz),p in heads: y=3.26 if t=='sighead' else 2.41; add(t,c['x']+ux*.14,c['z']+uz*.14,y,rot(ux,uz),p=p); H.append((c['x'],c['z'],y,t,rot(ux,uz)))
trees=[(x,z) for x,z,_ in xy('tree')]
def slide(v,n,r):
    """along the curb, as little as possible, until no tree stands in it"""
    u=n[2] if n else(1,0)
    for d in sorted([i*.4 for i in range(-20,21)],key=abs):
        q=(v[0]+u[0]*d,v[1]+u[1]*d)
        if all(math.hypot(q[0]-a,q[1]-b)>r for a,b in trees) and not hit(lane,*q) and not hit(pr.TR['bld'],*q):
            if d: print('moved along the curb',round(d,1),'m to clear a tree')
            return q
    return v
taken=[(q[0],q[1]) for q in poles]
def free(x,z,r=.6): return all(math.hypot(x-a,z-b)>r for a,b in taken)
def simple(t,k,c=.45,turn=0.,ok=lambda a:True,r=.5):
    for x,z,a in xy(k):
        if not ok(a): continue
        v=off(x,z,c); 
        if not v or hit(pr.TR['bld'],*v) or not free(*v,r): count[t+' left out']+=1; continue
        n=near(*v); taken.append(v); y=rot(*toroad(n)) if n else 0; yield v,y+turn,a,n
for v,y,a,n in simple('cabinet','cab',.7): add('cabinet',*v,yaw=y)
for v,y,a,n in simple('hydrant','hyd',.5,ok=lambda a:a.get('INSERVICE')!='N'): add('hydrant',*v,yaw=y)
for v,y,a,n in simple('meter','meter',.42): m=a['METER_TYPE']=='SINGLE'; add('meter' if m else 'paykiosk',*v,yaw=y+(0 if m else math.pi))
for v,y,a,n in simple('rack','rack',.6):
    u=n[2] if n else(1,0); c=min(6,int(a['NUMBERRACKS'] or 1))
    for i in range(c):
        q=(v[0]+u[0]*(i-(c-1)/2)*.95,v[1]+u[1]*(i-(c-1)/2)*.95)
        if not hit(lane,*q): add('rack',*q,yaw=rot(*u))
seen=[]
for v,y,a,n in simple('shelter','shelter',1.9,r=1.4):
    if any(math.hypot(v[0]-s[0],v[1]-s[1])<8 for s in seen): count['shelter entered twice']+=1; continue
    v=slide(v,n,3.2); seen.append(v); add('shelter',*v,yaw=y)
# Bus stops: place, name and number from the District; routes read on Metro's own page for each stop, wmata.com/ridertools/stop/NUMBER, on 30 December 2026. No page read: no routes shown.
ROUTES=HERE['routes']
for x,z,a in xy('stop'):
    if not len(pr.TR['road'].query(Point(x,z),predicate='dwithin',distance=25)): continue   # Maryland or Virginia
    v=off(x,z,.6,14)
    n=v and near(*v)
    if not n: print('stop left out',a['BSTP_MSG_TEXT']); continue
    v=slide(v,n,1.); fl=pr.flow(n); nm=re.sub(r' N[WE]\b','',a['BSTP_MSG_TEXT']).replace('+',' & ').replace(':',' '); print('stop',nm,a['REG_ID'],'compass of travel',round(math.degrees(math.atan2(fl[0],-fl[1]))%360),(round(v[0]+OX,1),round(OY-v[1],1)))
    add('busflag',*v,yaw=rot(-fl[0],-fl[1]),text='B:'+nm[:40]+':'+str(a['REG_ID'])+':'+ROUTES.get(a['REG_ID'],''))
# --- signs
class City(signs.City):
    def poles(s,i,j): return ([q for q in poles],H) if (i,j)==(-1,-2) else ([],[])
    def around(s,x,z): return [q for q in poles if abs(q[0]-x)<7 and abs(q[1]-z)<7],[q for q in H if abs(q[0]-x)<7 and abs(q[1]-z)<7]
ct=City(); t=signs.Tile(ct,-1,-2); [t.post(q) for q in ct.D['sup']]; keys={}; Sg=[]; Po=[]   # corner(), which puts up names the inventory lacks, is not run: only recorded signs
for x,y,z,r,k,fl in t.pl:
    if k.split('~')[0] not in('metro','watch') and inside(x,z): Sg.append([keys.setdefault(k,len(keys)),round(x+DX,3),round(y,3),round(z+DZ,3),round(r%(2*math.pi),4)])
for x,y,z,r,ty,a,b in t.po:
    if inside(x,z): Po.append([round(x+DX,3),round(max(y,.16) if y<.7 else y,3),round(z+DZ,3),round(r%(2*math.pi),4),ty,a,b])
print('furniture',dict(count)); print('moved off the roadway',len(moved),'median',round(float(np.median(moved or [0])),2),'most',round(max(moved or [0]),2)); print('signs',len(Sg),'faces',len(keys),'posts',len(Po),'no room',getattr(ct,'miss',0)); print(collections.Counter(k.split('~')[0] for x,y,z,r,k,f in t.pl).most_common(60)); print([k for k in keys if k[:2]in('n~','nf')])
# --- Capital Bikeshare and Metro. In places.py they were read off the aerial photo by hand. In a plain square they come from station.py: Open DC's own readings inside its area,
# our readings of the other Metro entrances, and for the other Bikeshare stations a rule: the row stands along the nearest curb, as close as it fits to the District's point.
METRO,extra=HERE['transit'](); P+=extra
if HERE['quad'] is None: METRO,extra=[],[q for p in PLACES.values() for q in p['transit']()[1] if inside(q[1]-DX,q[3]-DZ)]; P+=extra
have=lambda x,z:any(math.hypot(q[1]-x-DX,q[3]-z-DZ)<25 for q in extra) or any(math.hypot(q['x']-x-DX,q['z']-z-DZ)<25 for q in METRO)
if HERE['quad'] is None:
    import station; solid=[(q[1]-DX,q[3]-DZ) for q in P if q[0] not in('sighead','pedhead')]+trees; station.open_dc(SRC)
    for x,z,a in xy('bikeshare'):
        n=int((a.get('NUM_DOCKS_AVAILABLE') or 0)+(a.get('NUM_BIKES_AVAILABLE') or 0)) or int(a.get('CAPACITY') or 0) or 15
        if not inside(x,z) or have(x,z) or not len(pr.TR['road'].query(Point(x,z),predicate='dwithin',distance=25)): continue
        r=station.measured(x,z) or station.rule(x,z,n,pr,lane,solid); count['bikeshare '+(r[0] if r else 'NO ROOM')]+=1
        if r: q=transit.bikeshare(round(r[1]+DX,3),round(r[2]+DZ,3),*r[3:]); P+=q; solid+=[(v[1]-DX,v[3]-DZ) for v in q]
        else: print('NO ROOM: bikeshare',a['NAME'],(round(x+OX,1),round(OY-z,1)),n)
    print('bikeshare',{k:v for k,v in count.items() if k.startswith('bikeshare')})
else:
    for k in('metro','bikeshare'):
        for x,z,a in xy(k):
            if inside(x,z) and not have(x,z): print('NOT DRAWN:',k,a['NAME'],a.get('EXIT_TO_ST') or '',(round(x+OX,1),round(OY-z,1)),(a.get('NUM_DOCKS_AVAILABLE') or 0)+(a.get('NUM_BIKES_AVAILABLE') or 0))
n=save(OUT,(E0,N0,E1,N1),HERE['lanes']())
json.dump(dict(id=ID,box=[E0-399000,138000-N1,E1-399000,138000-N0],props=P,signs=Sg,posts=Po,bars=[],keys=list(keys),paint=n,metro=METRO,hide=HERE.get('hide',[])),open(OUT/'place.json','w'),separators=(',',':'))
