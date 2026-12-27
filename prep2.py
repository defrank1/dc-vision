import json,os,glob,collections,numpy as np
from shapely.geometry import Polygon,box
from shapely.ops import unary_union
from shapely import make_valid
from shapely.strtree import STRtree
C=json.load(open('site/city.json')); TS=C['ts']; tiles=[tuple(t[:2]) for t in C['tiles']]; idx={t:i for i,t in enumerate(tiles)}
K={'Road':'r','Intersection':'r','Parking Lot':'p','Paved Drive':'p','Alley':'p','Paved Median Island':'w','Paved Traffic Island':'w','Unpaved Median Island':'m','Unpaved Traffic Island':'m','Sidewalk':'w','Crosswalk':'x','CROSSWALK':'x','Stairs':'s'}
out={t:dict(g=collections.defaultdict(list),t=[],h='') for t in tiles}
def enc(p,ox,oy):
  R=[]
  for r in [p.exterior,*p.interiors]:
    a=np.round((np.array(r.coords)[:-1]-[ox,oy])*10).astype(int); 
    if len(a)<3: continue
    d=np.vstack([a[:1],np.diff(a,axis=0)]); R.append(d.flatten().tolist())
  return R
n=0
for f in('road2','walk'):
  for x in json.load(open(f'raw/{f}.json')):
    k=K.get((x['attributes']['DESCRIPTION'] or '').strip())
    if not k or not x.get('geometry'): continue
    rs=[Polygon(r) for r in x['geometry']['rings'] if len(r)>3]
    if not rs: continue
    try:
      ext=[r for r in x['geometry']['rings'] if len(r)>3 and sum((b[0]-a[0])*(b[1]+a[1]) for a,b in zip(r,r[1:]))>0]; hol=[r for r in x['geometry']['rings'] if len(r)>3 and r not in ext]
      g=unary_union([make_valid(Polygon(r)) for r in ext]) if ext else unary_union([make_valid(q) for q in rs]); 
      if hol: g=g.difference(unary_union([make_valid(Polygon(r)) for r in hol]))
    except Exception: continue
    g=g.simplify(.18 if k!='s' else .08); b=g.bounds
    for tx in range(int(b[0]//TS),int(b[2]//TS)+1):
      for ty in range(int(b[1]//TS),int(b[3]//TS)+1):
        if (tx,ty) not in out: continue
        c=box(tx*TS,ty*TS,tx*TS+TS,ty*TS+TS); q=g if c.contains(g) else g.intersection(c)
        for p in getattr(q,'geoms',[q]):
          if p.geom_type=='Polygon' and p.area>(.8 if k=='s' else 1.5): out[(tx,ty)]['g'][k].append(enc(p,tx*TS,ty*TS)); n+=1
print('polys',n)
import re
def sp(n):
  n=(n or '').lower()
  if re.search('cherry|crape|crab|dogwood|redbud|magnolia|plum|serviceberry|lilac|fringe|hawthorn|pear',n): return 4
  if re.search('pine|cedar|spruce|holly|cypress|redwood|juniper|hornbeam',n): return 3
  if re.search('locust|ginkgo|willow|coffee|birch|elm',n): return 2
  if re.search('oak|linden|beech|sweetgum|tupelo',n): return 1
  return 0
m=0
for x in json.load(open('raw/strees.json')):
  a=x['attributes']; g=x.get('geometry')
  if not g or a['TBOX_STAT'] not in('Plant','Conflict',None): continue
  X,Y=g['x'],g['y']; t=(int(X//TS),int(Y//TS))
  if t not in out: continue
  h=(a['MAX_CROWN_HEIGHT'] or 0)*.3048; ar=(a['CROWN_AREA'] or 0)*.0929; d=a['DBH'] or 0
  if h<3: h=min(16,3+d*.45)
  if ar<4: ar=3.1416*min(5,.9+d*.17)**2
  r=min(8,(ar/3.1416)**.5); h=min(32,max(h,r*1.5)); out[t]['t'].append([round((X-t[0]*TS)*2),round((Y-t[1]*TS)*2),round(h*2),round(r*4),sp(a['CMMN_NM'])]); m+=1
print('trees',m)
S={'Row Inside':'R','Row End':'E','Semi-Detached':'S','Single':'D','Multi':'M','Town Inside':'R','Town End':'E'}
def rf(n):
  n=n or ''
  if 'Slate' in n or 'Tile' in n or 'Clay' in n or 'Shake' in n: return 's'
  if 'Shingle' in n: return 'c'
  if 'Metal' in n: return 'm'
  return 'b'
H={}
for x in json.load(open('raw/resi.json')):
  a=x['attributes']; H.setdefault(a['SSL'],S.get(a['STRUCT_D'],'M' if a['STRUCT_D'] else '.')+rf(a['ROOF_D'])+str(min(9,int(round((a['STORIES'] or 2)*2)))))
os.makedirs('site/near',exist_ok=True); tot=0
for t in tiles:
  o=out[t]; L=json.load(open(f'site/tiles/{t[0]}_{t[1]}.json'))['l']; o['h']=''.join(H.get(l[0],'...') for l in L); T=sorted(o['t']); fl=[]; p=[0,0]
  for q in T: fl+= [q[0]-p[0],q[1]-p[1],q[2],q[3],q[4]]; p=q
  s=json.dumps(dict(g=o['g'],t=fl,h=o['h']),separators=(',',':')); open(f'site/near/{t[0]}_{t[1]}.json','w').write(s); tot+=len(s)
print('MB',tot/1e6,max(os.path.getsize(f) for f in glob.glob('site/near/*'))/1e6, collections.Counter(H[k][:2] for k in H).most_common(14))
