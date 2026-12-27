# decide what kind of front each building gets, from city records, OpenStreetMap tags and survey age. Appends 4 bytes per building to shape/<tile>.bin -> work/site/shape
import json,numpy as np,shapely,struct,os,re,glob,pyproj
from shapely.geometry import Polygon,Point
from shapely.strtree import STRtree
from collections import Counter,defaultdict
S='site/'; TS=1500; C=json.load(open(S+'city.json')); USE=C['uses']; OUT=S+'shape/'; os.makedirs(OUT,exist_ok=True)
TR=pyproj.Transformer.from_crs(4326,26985,always_xy=True)
O=[]; 
for e in json.load(open('survey/data/osmb.json')):
  c=e.get('center'); t=e['tags']
  if c and (t['building']!='yes' or any(k in t for k in('name','building:material','start_date','amenity','building:colour'))): O.append((c['lon'],c['lat'],t))
X,Y=TR.transform([o[0] for o in O],[o[1] for o in O]); OT=STRtree(shapely.points(X,Y))
hx=lambda s:tuple(int(s[i:i+2],16) for i in(1,3,5))
PAL={1:['#ddd6c7','#e4dfd3','#d3cbb9','#e8e5dc','#cfc8ba'],2:['#8d979c','#5e666b','#a9b0b2','#4a5054','#b9beBd'],3:['#a8654f','#9a5a48','#b9826a','#c7ad8c','#8c5546','#d1c3a8','#a5705c'],4:['#c9c3b6','#bdb6a8','#d5d0c5','#b1aca2','#cbbfa9'],5:['#5b6063','#d9d8d3','#8a5a4a','#3f4447','#b7b3aa','#9d6b55','#c9c5bb'],6:['#b9b1a1','#a0604c','#8f8a80','#c6bda9','#955848'],7:['#b9b6ae','#a9674f','#c6c2b8','#8f9194'],8:['#a8604b','#b5715a','#96543f','#bf9f80'],9:['#a8654f','#c7ad8c','#8c5546','#d8d2c4','#9fae9a','#8fa3b0','#b9826a'],10:['#cdd0d0','#bfc3c4'],11:['#c0bbb0','#aeaaa1']}
# materials of well-known buildings: general knowledge, not measured
KNOWN=[(r'Lincoln Memorial|Jefferson Memorial',12,'#eeebe3'),(r'Dwight.*Memorial|Korean War|World War|Memorial$',1,'#d9d4c8'),(r'^Walter E',10,'#cfd2d1'),(r'Carnegie Library|Apple Carnegie|Historical Society of Wash',1,'#e6e1d5'),(r'^Capital One Arena|Entertainment and Sports Arena',10,'#b7a99a'),(r'Nationals Park|^Audi Field',10,'#cfcabd'),(r'Kennedy Center for',1,'#ece9e2'),(r'^United States Capitol$|^White House$',1,'#f0ede6'),(r'Thomas Jefferson Building|Library of Congress, Thomas',1,'#cbc7bc'),(r'James Madison Memorial',1,'#e9e6de'),(r'^Smithsonian (Institution Building|Castle)',3,'#8a4c3e'),(r'Arts and Industries',3,'#a3543f'),(r'National Building Museum',3,'#a5553f'),(r'African American History',7,'#6d5240'),(r'Hirshhorn|Hoover (F.?B.?I|Building)|Housing and Urban|Humphrey|Forrestal|Department of Energy|Johnson U.S. Department of Ed|Health and Human',4,'#c4bcad'),(r'National Air and Space',10,'#d9cfc4'),(r'(East Wing|East Building).*Gallery',7,'#decdc3'),(r'^National Gallery of Art',1,'#e3d1c7'),(r'Martin Luther King.*Library',2,'#33373a'),(r'American Indian',7,'#cfb48f'),(r'National Cathedral',6,'#cbc4b4'),(r'National Shrine',6,'#d8cdb6'),(r'Treasury|Eisenhower Executive',1,'#c3c0b8'),(r'Museum of the Bible',3,'#9b5c49'),(r'International Spy Museum',2,'#7d2f2b')]
import sys; sys.path.insert(0,'sv'); import porch as PO, warnings; warnings.filterwarnings('ignore')
import tifffile; gh=[]
cnt=Counter(); named=[]; pc=Counter()
for tx,ty,*_ in C['tiles']:
  d=json.load(open(f'{S}tiles/{tx}_{ty}.json')); o=np.array([tx*TS,ty*TS]); raw=open(f'survey/data/shape/{tx}_{ty}.bin','rb').read(); n=struct.unpack_from('<I',raw,4)[0]; hd=np.frombuffer(raw,'<u2',n*3,8).reshape(-1,3); lk=bytearray(); _f=f'raw/nd/{tx}_{ty}.tif'; ND=np.nan_to_num(tifffile.imread(_f).squeeze()) if os.path.exists(_f) else None; R0,_=PO.tile(tx,ty)
  # rows were built as sets: if most like-aged neighbors have a porch, so does this one
  ce=np.array([np.cumsum(np.array(b[3]).reshape(-1,2),0).mean(0)/10 for b in d['b']]); yy=np.array([d['l'][b[0]][6] if b[0]>=0 else 0 for b in d['b']]); R1=np.array(R0); from scipy.spatial import cKDTree
  I=np.where(R1>0)[0]; PR=R1.copy()
  if len(I):
    kt=cKDTree(ce[I])
    for a in I:
      q=[I[j] for j in kt.query_ball_point(ce[a],24) if I[j]!=a and abs(yy[I[j]]-yy[a])<=6]; hp=[R1[j] for j in q if R1[j] in(1,3)]
      if R1[a]==2 and len(q)>=3 and len(hp)>=.6*len(q): PR[a]=Counter(hp).most_common(1)[0][0]
      if R1[a] in(1,3) and len(q)>=5 and len(hp)<.2*len(q): PR[a]=2
  for i,b in enumerate(d['b']):
    p=np.cumsum(np.array(b[3]).reshape(-1,2),0)/10+o; P=Polygon(p); P=P if P.is_valid else P.buffer(0); A=P.area; h=b[1]/10; L=d['l'][b[0]] if b[0]>=0 else None; use=USE[L[7]] if L else ''; yr=L[6] if L else 0; c=P.representative_point(); T={}
    J=[j for j in OT.query(P.buffer(3),predicate='intersects')] if A>90 else []
    if J: J.sort(key=lambda j:(not P.contains(Point(X[j],Y[j])),'name' not in O[j][2])); T=O[J[0]][2]
    nm=T.get('name',''); bt=T.get('building',''); am=T.get('amenity',''); m=re.match(r'(1[789]|20)\d\d',T.get('start_date','')); oy=int(m[0]) if m else 0
    changed=hd[i][0]==0 or False; y=oy or yr; new=hd[i][0]==0 and A>300 and h>12
    guess=not y and new
    if guess: y=2016
    k=0; col=None; core=396800<c.x<400050 and 134500<c.y<136650; big=A>420 or h>16; seed=int(abs(p[0][0]*7+p[0][1]*13+A))
    R=use.startswith
    if nm:
      for r,kk,cc in KNOWN:
        if re.search(r,nm) and A>(500 if kk not in(1,12) else 60): k,col=kk,cc; named.append(nm); break
    if not k and A>60:
      gov=bt in('government','civic') or re.search(r'Department of|Federal (?!Hall|ist|Home)|Office Building|Courthouse|Supreme Court|Library of Congress|^U\.?S\.? |National (Museum|Archives|Academy)|Embassy of',nm)
      if am=='place_of_worship' or bt in('church','cathedral','chapel','synagogue','mosque') or R('Religious') and A>150: k=6
      elif bt=='parking' or 'Parking Garage' in use or 'Garage-Multi' in use: k=11
      elif bt in('stadium','sports_hall') : k=10
      elif gov and A>350: k=4 if y>=1957 and y<1990 else 2 if y>=1990 else 1
      elif bt in('school','kindergarten','college','university','library','fire_station','hospital') or am in('school','library','university','community_centre','fire_station') or R('Educational') or R('Public Service') or R('Museums') or R('Medical') or R('Health') or R('Recreational'): k=0 if A<220 else 2 if y>=2005 else 4 if y>=1955 and h>10 else 8
      elif R('Industrial') or bt in('warehouse','industrial') or 'Garage-Vehicle' in use: k=7 if y<2000 or h<12 else 5
      elif R('Commercial-Office') or R('Commercial-Banks') or R('Office') or bt=='office': k=0 if A<150 and h<13 else 2 if y>=1985 else 4 if y>=1948 else 3
      elif (R('Store') or R('Restaurants') or 'Retail' in use or 'Restaurant' in use or bt=='retail') and h<14: k=9
      elif R('Hotel') or bt=='hotel': k=5 if y>=1995 else 4 if y>=1950 else 3
      elif big and (R('Residential') or R('Coop') or R('Dorm') or 'apartments'==bt or bt=='dormitory') and h>7.5 and A>250: k=5 if y>=1998 else 4 if y>=1955 and h>17 else 3
      elif R('Commercial') or R('Theaters'): k=5 if y>=1998 and h>12 else 9 if h<14 else 3 if y<1948 else 4
      elif not L or not use or R('Special') or R('Vacant'):
        if A>900 and h>9: k=1 if core and guess else (1 if core else 8) if not y or y<1950 else 4 if y<1990 else (2 if h>18 else 5)
        elif A>350 and h>13: k=1 if core and guess else 5 if y>=1998 else 1 if core else 3
    if A>9000 and not L and 397900<c.x<398120 and 137150<c.y<137800: k,col=10,'#cfd2d1'
    if np.hypot(c.x-395667,c.y-135697)<45 and A>900: k,col=12,'#eeebe3'
    if np.hypot(c.x-396828,c.y-134840)<60 and A>600: k,col=12,'#eeebe3'
    mat=T.get('building:material','')
    if 'glass' in mat and k in(1,3,4,5,8): k=2
    if not col and k: q=PAL[k]; col=q[seed%len(q)]
    if k in(3,6,7,8,9) and L and b[2] in(3,) and k!=6: col=['#cdc4b2','#d6cfc0'][seed%2]
    if T.get('building:colour','').startswith('#') and len(T['building:colour'])==7: col=T['building:colour']
    pq={1:1,3:2}.get(int(PR[i]),0) if k==0 else 0; pc[pq]+=1; ghost=0
    if hd[i][0]==0 and A>300 and ND is not None:
      q=p-o; g=[ND[int(np.clip(1499-yy_,0,1499)),int(np.clip(xx_,0,1499))] for xx_,yy_ in [(c.x-o[0],c.y-o[1])]+[((c.x-o[0])*.5+a_[0]*.5,(c.y-o[1])*.5+a_[1]*.5) for a_ in q]]
      x0,y0=int(np.clip(c.x-o[0],0,1499)),int(np.clip(1499-(c.y-o[1]),0,1499)); ar=ND[max(0,y0-150):y0+150,max(0,x0-150):x0+150]
      if np.mean(np.array(g)>1.2)<.15 and (ar>3).mean()>.02: ghost=1; gh.append((nm or (L[1] if L else ''),round(A),h))
    lk+=bytes([(ghost<<7)|k|pq<<4|(64 if PR[i]>0 else 0),*(hx(col) if col else (0,0,0))]); cnt[k]+=1
  off=8+n*6; pad=2 if (n*6)%2 else 0
  open(f'{OUT}{tx}_{ty}.bin','wb').write(raw[:off]+bytes(lk)+raw[off:])
print(cnt,'porch',pc); print(sorted(set(named)))

print(len(gh),sorted(gh,key=lambda q:-q[1])[:14])
