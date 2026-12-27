import json,subprocess,urllib.parse,base64,zlib,struct,numpy as np,mapbox_earcut as ec,pyproj
from shapely.geometry import Polygon,Point,box
from shapely import affinity
from collections import Counter
TR=pyproj.Transformer.from_crs(4326,26985,always_xy=True)
F='https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Facility_and_Structure_WebMercator/MapServer/3/query?'
def tri2(p,holes=()):
  R=[np.asarray(p,float)]+[np.asarray(h,float) for h in holes]; v=np.vstack(R).astype(np.float64); e=np.cumsum([len(r) for r in R]).astype(np.uint32)
  return v,ec.triangulate_float64(v,e).reshape(-1,3)
def poly3(P):
  P=np.asarray(P,float)
  if np.allclose(P[0],P[-1]): P=P[:-1]
  if len(P)<3: return []
  n=np.zeros(3); Q=np.roll(P,-1,0); n[0]=((P[:,1]-Q[:,1])*(P[:,2]+Q[:,2])).sum(); n[1]=((P[:,2]-Q[:,2])*(P[:,0]+Q[:,0])).sum(); n[2]=((P[:,0]-Q[:,0])*(P[:,1]+Q[:,1])).sum()
  if np.linalg.norm(n)<1e-6: return []
  a=int(np.argmax(abs(n))); k=[i for i in range(3) if i!=a]; _,t=tri2(P[:,k]); return [P[list(q)] for q in t]
def survey(lo,la,d=20):
  r=json.loads(subprocess.run(['curl','-s','-m','60',F+urllib.parse.urlencode(dict(f='json',where='1=1',geometry=f'{lo},{la}',geometryType='esriGeometryPoint',inSR=4326,distance=d,units='esriSRUnit_Meter',outFields='*',returnZ='true',outSR=26985))],capture_output=True,text=True).stdout); T=[]
  for f in r['features']:
    b=base64.b64decode(f['geometry']['binaryPatches']); z=zlib.decompress(b[b.find(b'\x78\xda'):]); o=4; bx=struct.unpack_from('<4d',z,o); o+=32; np_,nq=struct.unpack_from('<2I',z,o); o+=8
    st=np.frombuffer(z,'<u4',np_,o); o+=4*np_; ty=np.frombuffer(z,'<u4',np_,o); o+=4*np_; xy=np.frombuffer(z,'<f8',2*nq,o).reshape(-1,2); o+=16*nq; o+=16; zz=np.frombuffer(z,'<f8',nq,o)
    V=np.c_[xy,zz]; E=list(st[1:])+[nq]; print('  survey',bx,np_,nq,Counter((ty&15).tolist()),zz.min(),zz.max())
    for a,e,k in zip(st,E,ty&15):
      P=V[a:e]
      if k==0: T+=[P[i:i+3] for i in range(len(P)-2)]
      elif k==1: T+=[P[[0,i,i+1]] for i in range(1,len(P)-1)]
      elif k==6: T+=[P[i:i+3] for i in range(0,len(P)-2,3)]
      else: T+=poly3(P)
  return T
col=lambda h:tuple(int(h[i:i+2],16) for i in(1,3,5))
NAMED=dict(white='#f1efe8',lightgray='#dedbd2',gray='#a9a9a5',brown='#8a7560',slategray='#7d868c',gold='#cfa63a',blue='#6f93a8')
def cc(s,d): s=s or d; return col(NAMED.get(s,s)) if s.startswith('#') or s in NAMED else col(d)
def num(s,d=None):
  try: return float(str(s).split()[0])
  except Exception: return d
def part(e,wall,roof,mat):
  t=e['tags']; g=e.get('geometry'); out=[]
  if not g or t['building:part']=='no': return out
  p=np.array([TR.transform(q['lon'],q['lat']) for q in g]); P=Polygon(p)
  if not P.is_valid: P=P.buffer(0)
  if P.geom_type!='Polygon' or P.area<.3: return out
  P=Polygon(P.exterior.coords); P=P if P.exterior.is_ccw else Polygon(list(P.exterior.coords)[::-1]); R=np.array(P.exterior.coords)[:-1]
  H=num(t.get('height')) or (num(t.get('building:levels'),1)*3.8); lo=num(t.get('min_height'),0); s=t.get('roof:shape','flat'); rh=num(t.get('roof:height'),0) if s!='flat' else 0
  if s in('dome',) and not rh: rh=np.sqrt(P.area/np.pi)
  if s in('cone','pyramidal','gabled','hipped','skillion') and not rh: rh=3
  if t.get('building:part')=='roof' and 'height' not in t: H=1.2
  if s!='flat' and 'height' not in t: H+=rh
  ev=max(lo,H-rh); w=cc(t.get('building:colour'),wall); rc=cc(t.get('roof:colour'),roof); m=2 if t.get('building:material')=='glass' else 3 if t['building:part']=='column' or P.area<14 else mat; dk=w if w!=col(wall) else None
  A=lambda tri,c,mm: out.append((np.array(tri),c,mm))
  n=len(R)
  for i in range(n):
    a,b=R[i],R[(i+1)%n]
    if ev-lo>.05: A([[*a,lo],[*b,lo],[*b,ev]],w,m); A([[*a,lo],[*b,ev],[*a,ev]],w,m)
  c=np.array(P.centroid.coords[0])
  def cap(z): 
    v,T=tri2(R); [A([[*v[j],z] for j in q],rc,0) for q in T]
  if s=='flat' or rh<=0: cap(H)
  elif s in('cone','pyramidal'): [A([[*R[i],ev],[*R[(i+1)%n],ev],[*c,H]],rc,0) for i in range(n)]
  elif s=='dome':
    K=9; prev=[np.r_[q,ev] for q in R]
    for k in range(1,K+1):
      a=np.pi/2*k/K; cur=[np.r_[c+(q-c)*np.cos(a),ev+rh*np.sin(a)] for q in R]
      for i in range(n): j=(i+1)%n; A([prev[i],prev[j],cur[j]],rc if 'roof:colour' in t else w,4); A([prev[i],cur[j],cur[i]],rc if 'roof:colour' in t else w,4)
      prev=cur
  else:
    r=np.array(P.minimum_rotated_rectangle.exterior.coords)[:4]; u=r[1]-r[0]; v=r[3]-r[0]
    if np.hypot(*u)<np.hypot(*v): u,v=v,u; 
    o=r.mean(0); L=np.hypot(*u)/2; W=np.hypot(*v)/2; u=u/np.hypot(*u); v=v/np.hypot(*v)
    if s=='skillion': f=lambda q:(np.dot(q-o,v)/W+1)/2; cells=[P]
    else:
      f=(lambda q:1-abs(np.dot(q-o,v))/W) if s=='gabled' else (lambda q:min(1,1-abs(np.dot(q-o,v))/W,(L-abs(np.dot(q-o,u)))/W))
      cells=[]; 
      X=lambda *q:Polygon([o+a*u*L*1.01+b*v*W*1.01 for a,b in q])
      if s=='gabled': cells=[P.intersection(X((-1,0),(1,0),(1,1),(-1,1))),P.intersection(X((-1,0),(1,0),(1,-1),(-1,-1)))]
      else: k=max(0,1-W/L); cells=[P.intersection(X(*q)) for q in(((-1,-1),(-k,0),(-1,1)),((1,-1),(k,0),(1,1)),((-1,1),(-k,0),(k,0),(1,1)),((-1,-1),(-k,0),(k,0),(1,-1)))]
    for C in cells:
      for G in getattr(C,'geoms',[C]):
        if G.geom_type!='Polygon' or G.area<.05: continue
        V,T=tri2(np.array(G.exterior.coords)[:-1]); [A([[*V[j],ev+rh*max(0,f(V[j]))] for j in q],rc,0) for q in T]
    if s=='gabled':
      for i in range(n):
        a,b=R[i],R[(i+1)%n]; m_=[a,b]; sa,sb=np.dot(a-o,v),np.dot(b-o,v)
        if sa*sb<0: k=sa/(sa-sb); m_=[a,a+(b-a)*k,b]
        for q,z in zip(m_,m_[1:]): A([[*q,ev],[*z,ev],[*z,ev+rh*max(0,f(z))]],w,3); A([[*q,ev],[*z,ev+rh*max(0,f(z))],[*q,ev+rh*max(0,f(q))]],w,3)
  return out
parts=json.load(open('cmp/parts.json'))['elements']
def osm(lo,la,r,wall,roof,mat,skip=lambda t:False):
  S=[]
  for e in parts:
    b=e.get('bounds')
    if b and abs((b['minlat']+b['maxlat'])/2-la)<r and abs((b['minlon']+b['maxlon'])/2-lo)<r*1.25 and not skip(e['tags']): S+=part(e,wall,roof,mat)
  return S
LM=[]
HIDE={}
for k,(lo,la) in {'White House':(-77.0365,38.8977)}.items(): HIDE[k]=TR.transform(lo,la)
def add(name,S,src):
  if not S: print('none',name); return
  V=np.concatenate([s[0] for s in S]); x0,y0=np.floor(V[:,:2].min(0)); q=np.round((V-[x0,y0,0])*100).astype(int)
  LM.append(dict(o=[round(v,1) for v in HIDE.get(name,[])],n=name,s=src,x=float(x0),y=float(y0),p=q.ravel().tolist(),c=[[*s[1],s[2]] for s in S])); print(name,len(S),'tris',V.max(0)-V.min(0))
add('United States Capitol',osm(-77.0091,38.8899,.0012,'#ece9e0','#c9c8c2',1),'OpenStreetMap')
T=survey(-77.0230,38.9050); z0=min(t[:,2].min() for t in T); S=[]
for t in T:
  t=t-[0,0,z0]; n=np.cross(t[1]-t[0],t[2]-t[0]); l=np.linalg.norm(n)
  if l<1e-4: continue
  S.append((t,col('#d9dadb') if abs(n[2]/l)>.35 else col('#c9cac8'),0 if abs(n[2]/l)>.35 else 2))
add('Walter E. Washington Convention Center',S,'DC 3D buildings, 2013')
for a in(('White House',-77.0365,38.8977,.0013,'#f1efe8','#b9b6ae',1),('Lincoln Memorial',-77.0502,38.8893,.0006,'#ebe8df','#dedbd2',3),('National Gallery of Art',-77.02,38.8913,.001,'#e4d5cb','#a8b0a6',5),('Jefferson Memorial',-77.0365,38.8814,.0006,'#ebe8df','#dedbd2',3),('Basilica of the National Shrine',-77.0006,38.9333,.001,'#ddd3bf','#b9a58c',1),('Kennedy Center',-77.056,38.8957,.001,'#ece9e2','#d8d6d0',5)):
  add(a[0],osm(a[1],a[2],a[3],a[4],a[5],a[6]),'OpenStreetMap')
json.dump(LM,open('proto/landmarks.json','w'),separators=(',',':'))
