import sys; sys.path.insert(0,'blk')
from cfg import *
import json,numpy as np,cv2,base64,zlib,struct,tifffile,re,sys
from shapely.geometry import Polygon,Point,box,LineString,MultiPolygon
from shapely.ops import unary_union,nearest_points
from collections import Counter
sys.path.insert(0,'cmp'); exec(open('cmp/lm.py').read().split("LM=[]")[0].split("parts=json")[0])
R=150
D=json.load(open(TMP+'/raw.json')); T=lambda p:np.asarray(p,float)-[CX,CY]
def polys(fs):
  O=[]
  for f in fs:
    rs=[T(r) for r in f['geometry']['rings']]; ext=[r for r in rs if Polygon(r).exterior.is_ccw==False]; hol=[r for r in rs if Polygon(r).exterior.is_ccw]
    for e in ext:
      P=Polygon(e,[h for h in hol if Polygon(e).buffer(.01).contains(Polygon(h))]); P=P if P.is_valid else P.buffer(0); O.append((P,f['attributes']))
  return O
roads=polys(D['Roads']); walks=polys(D['Sidewalks']); bl=polys(D['Building Footprints'])
print(Counter(a.get('DESCRIPTION') for _,a in roads),Counter(a.get('DESCRIPTION') for _,a in walks),Counter(a.get('DESCRIPTION') for _,a in bl))
# survey raster
S=5; N=2*R*S; zt=np.full((N,N),-1.,np.float32); ST=[]
for f in D['survey']:
  b=base64.b64decode(f['geometry']['binaryPatches']); q=b.find(b'\x78\xda'); z=zlib.decompress(b[q:]); o=36; n,m=struct.unpack_from('<2I',z,o); o+=8; st=np.frombuffer(z,'<u4',n,o); o+=4*n; ty=np.frombuffer(z,'<u4',n,o)&15; o+=4*n; xy=np.frombuffer(z,'<f8',2*m,o).reshape(-1,2); o+=16*m+16; V=np.c_[xy-[CX,CY],np.frombuffer(z,'<f8',m,o)]; E=list(st[1:])+[m]; z0=V[:,2].min(); T3=[]
  for a,e,k in zip(st,E,ty):
    P=V[a:e]; T3+=[P[i:i+3] for i in range(len(P)-2)] if k==0 else [P[[0,i,i+1]] for i in range(1,len(P)-1)] if k==1 else [P[i:i+3] for i in range(0,len(P)-2,3)] if k==6 else poly3(P)
  for t in T3:
    nn=np.cross(t[1]-t[0],t[2]-t[0]); l=np.linalg.norm(nn)
    if l<1e-4: continue
    ST.append((t-[0,0,z0],abs(nn[2]/l)))
    if abs(nn[2]/l)<.12: continue
    p=(t[:,:2]+R)*S; x0,y0=np.floor(p.min(0)).astype(int); x1,y1=np.ceil(p.max(0)).astype(int); x0,y0=max(x0,0),max(y0,0); x1,y1=min(x1,N-1),min(y1,N-1)
    if x1<=x0 or y1<=y0: continue
    X,Y=np.meshgrid(np.arange(x0,x1+1)+.0,np.arange(y0,y1+1)+.0); d=((p[1,1]-p[2,1])*(p[0,0]-p[2,0])+(p[2,0]-p[1,0])*(p[0,1]-p[2,1])) or 1e-9
    a=((p[1,1]-p[2,1])*(X-p[2,0])+(p[2,0]-p[1,0])*(Y-p[2,1]))/d; bb=((p[2,1]-p[0,1])*(X-p[2,0])+(p[0,0]-p[2,0])*(Y-p[2,1]))/d; c=1-a-bb; I=(a>=-.02)&(bb>=-.02)&(c>=-.02); zz=(a*t[0,2]+bb*t[1,2]+c*t[2,2])-z0
    s=zt[y0:y1+1,x0:x1+1]; s[I]=np.maximum(s[I],zz[I])
# lidar 2024
nd=np.zeros((2*R,2*R),np.float32)
for tx,ty in tiles(R):
  if 1:
    g=tifffile.imread(f'raw/nd/{tx}_{ty}.tif').squeeze()[::-1]; ox,oy=tx*1500-(CX-R),ty*1500-(CY-R); a0,a1=max(ox,0),min(ox+1500,2*R); b0,b1=max(oy,0),min(oy+1500,2*R)
    if a1>a0 and b1>b0: nd[b0:b1,a0:a1]=g[b0-oy:b1-oy,a0-ox:a1-ox]
nd[~np.isfinite(nd)|(nd<0)|(nd>60)]=0
np.savez(TMP+'/r.npz',zt=zt,nd=nd)
# lots
lots=[]; city=json.load(open('site/city.json'))
for tx,ty in tiles(R):
  if os.path.exists(f'site/tiles/{tx}_{ty}.json'):
    for i,l in enumerate(json.load(open(f'site/tiles/{tx}_{ty}.json'))['l']):
      p=np.cumsum(np.array(l[12]).reshape(-1,2),0)/10+[tx*1500,ty*1500]-[CX,CY]
      if np.abs(p.mean(0)).max()<R: lots.append(dict(P=Polygon(p),adr=l[1],yr=l[6],con=l[3]&2,sf=l[11],units=l[5],ssl=l[0],codes=l[13],zone=city['zones'][l[2]]))
al=unary_union([P for P,a in roads if 'lley' in str(a.get('DESCRIPTION'))]); rd=unary_union([P for P,a in roads if 'lley' not in str(a.get('DESCRIPTION'))])
land=box(-R,-R,R,R).difference(rd.buffer(.3)); comp=min((g for g in getattr(land,'geoms',[land]) if g.area>1500),key=lambda g:g.distance(Point(0,0)))
mine=[l for l in lots if comp.contains(l['P'].representative_point())]; BLK=box(*unary_union([l['P'] for l in mine]).bounds); print('block',len(mine),'lots',[round(v) for v in BLK.bounds])
H=[]
for P,a in bl:
  if P.area<9 or P.distance(BLK)>95: continue
  c=P.representative_point(); L=max(lots,key=lambda l:l['P'].intersection(P).area if l['P'].intersects(P) else 0); ov=L['P'].intersection(P).area/P.area
  x0,y0,x1,y1=[int(v) for v in (np.array(P.bounds)+R)*S]; m=np.zeros((N,N),np.uint8); cv2.fillPoly(m,[np.round((np.array(P.exterior.coords)+R)*S).astype(np.int32)],1); v=zt[(m>0)&(zt>0)]; m2=cv2.resize(m,(2*R,2*R),interpolation=cv2.INTER_AREA); w=nd[m2>0]
  hs=float(np.percentile(v,60)) if len(v)>20 else 0; hl=float(np.percentile(w,60)) if len(w)>3 else 0
  H.append(dict(P=P,adr=L['adr'] if ov>.3 else '',yr=L['yr'],con=bool(L['con']),lot=lots.index(L) if ov>.3 else -1,hs=hs,hl=hl,ds=a.get('DESCRIPTION')))
print(len(H)); 
for h in H[:200]:
  if h['P'].distance(BLK)==0: print(h['adr'][:26],h['yr'],'con' if h['con'] else '-',round(h['P'].area),'survey',round(h['hs'],1),'lidar',round(h['hl'],1),len(h['P'].exterior.coords))
import pickle; pickle.dump(dict(H=H,lots=lots,roads=roads,walks=walks,al=al,rd=rd,BLK=BLK,ST=ST),open(TMP+'/p.pkl','wb'))
v=np.clip(zt[::-1]/16,0,1); gy,gx=np.gradient(zt[::-1]); I=np.clip(150+gx*-110+gy*90,0,255).astype(np.uint8); I[zt[::-1]<=0]=30; cv2.imwrite(TMP+'/relief.png',cv2.resize(I[300:1200,300:1300],None,fx=1.7,fy=1.7))
