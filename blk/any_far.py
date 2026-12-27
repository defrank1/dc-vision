import sys; sys.path.insert(0,'blk')
from cfg import *
import json,numpy as np,cv2
from shapely.geometry import Polygon
from shapely.geometry.polygon import orient
T=[k for k in tiles(620) if __import__('os').path.exists(f'site/tiles/{k[0]}_{k[1]}.json')]; O=[]; G=dict(r=[],w=[],p=[]); TR=[]
near=json.load(open(OUT+'/block.json')); W=lambda d:np.cumsum(np.array(d).reshape(-1,2),0)/10
for k in T:
  t=json.load(open(f'site/tiles/{k[0]}_{k[1]}.json')); o=np.array(k)*1500-[CX,CY]; im=cv2.imread(f'site/photo/{k[0]}_{k[1]}.jpg'); s=im.shape[0]/1500
  for b in t['b']:
    p=W(b[3])+o; c=p.mean(0)
    if len(p)<3 or np.hypot(*c)>620 or max(abs(c))<104: continue
    P=Polygon(p); P=P if P.is_valid else P.buffer(0)
    if P.geom_type!='Polygon' or P.area<14: continue
    if max(abs(c))<150 and any(abs(q['p'][0]['r'][0]-c[0])<9 and abs(q['p'][0]['r'][1]-c[1])<9 for q in near['b']): 
      if any(Polygon(np.array(z['r']).reshape(-1,2)).buffer(0).intersection(P).area>.3*P.area for q in near['b'] for z in q['p']): continue
    P=orient(P.simplify(.4)); q=np.array(P.exterior.coords)[:-1]; m=np.zeros(im.shape[:2],np.uint8); v=((q-o)*[1,-1]+[0,1500])*s; v0=np.floor(v.min(0)).astype(int); v1=np.ceil(v.max(0)).astype(int)+1; v0=np.maximum(v0,0); sub=im[v0[1]:v1[1],v0[0]:v1[0]]
    if sub.size==0: continue
    mm=np.zeros(sub.shape[:2],np.uint8); cv2.fillPoly(mm,[np.round(v-v0).astype(np.int32)],1); a=sub[mm>0]; rc=[int(x) for x in np.median(a,0)[::-1]] if len(a) else [170]*3
    O.append([round(b[1]/10,1),b[2],*rc,[round(float(x),1) for x in q.ravel()]])
  n=json.load(open(f'site/near/{k[0]}_{k[1]}.json')); print(k,n['g'].keys() if isinstance(n['g'],dict) else type(n['g']))
  pt=json.load(open(f'proto/near/{k[0]}_{k[1]}.json'))['t']; a=b_=0
  for i in range(0,len(pt),5):
    a+=pt[i]; b_+=pt[i+1]; x,y=a/2+o[0],b_/2+o[1]
    if max(abs(x),abs(y))>147 and np.hypot(x,y)<430 and pt[i+2]/2>5: TR.append([round(x,1),round(y,1),min(24,pt[i+2]/2),pt[i+3]/4])
import pickle
rd=json.load(open('raw/road2.json')); wk=json.load(open('raw/walk.json'))
def fs(d): return d['features'] if isinstance(d,dict) else d
def rings(d,sel,key):
  for f in fs(d):
    g=f.get('geometry') or {}; R=g.get('rings') or []
    if not R: continue
    p=np.array(R[0])-[CX,CY]
    if abs(p[:,0]).min()>520 or abs(p[:,1]).min()>520 or max(abs(p.mean(0)))>620: continue
    a=str(f['attributes'].get('DESCRIPTION'))
    if not sel(a): continue
    for r in R[:1]:
      P=Polygon(np.array(r)-[CX,CY]).buffer(0)
      from shapely.geometry import box
      P=P.intersection(box(-560,-560,560,560)).difference(box(-147.9,-147.9,147.9,147.9)).simplify(.35)
      for q in getattr(P,'geoms',[P]):
        if q.geom_type=='Polygon' and q.area>6: G[key].append([[round(float(v),1) for c in list(e.coords)[:-1] for v in c] for e in[orient(q).exterior,*orient(q).interiors]])
rings(rd,lambda a:'lley' not in a and 'edian' not in a,'r'); rings(rd,lambda a:'lley' in a,'p'); rings(wk,lambda a:a=='Sidewalk','w')
json.dump(dict(b=O,g=G,t=TR),open(OUT+'/far.json','w'),separators=(',',':')); import os; print(len(O),{k:len(v) for k,v in G.items()},len(TR),os.path.getsize(OUT+'/far.json'))
