import shapely
import sys; sys.path.insert(0,'blk')
from cfg import *
import pickle,json,numpy as np,re
from shapely.geometry import Polygon,Point,MultiPolygon,box,LineString
from shapely.geometry.polygon import orient
from shapely.ops import unary_union,nearest_points
from shapely.strtree import STRtree
from collections import Counter
d=pickle.load(open(TMP+'/p.pkl','rb')); H,lots,roads,walks,al,rd,BLK,ST=[d[k] for k in('H','lots','roads','walks','al','rd','BLK','ST')]
raw=json.load(open(TMP+'/raw.json'))
Z=np.load(TMP+'/r.npz'); nd=Z['nd']; R=150
flat=[(Polygon(t[:,:2]),float(t[:,2].mean())) for t,nz in ST if nz>.8 and Polygon(t[:,:2]).area>.02]; tr=STRtree([p for p,_ in flat])
r2=lambda P:[[round(x,2),round(y,2)] for x,y in list(orient(P).exterior.coords)[:-1]]
def geoms(g): return [q for q in getattr(g,'geoms',[g]) if q.geom_type=='Polygon' and q.area>.8]
# which way each lot faces: its street edges, with corner lots settled by neighbors on the same street
ST_=lambda a: re.sub(r'^\S+\s+','',a or ''); NM={}
for i,l in enumerate(lots):
  p=np.array(l['P'].exterior.coords)[:-1]; N={}
  for u,cd in enumerate(l['codes'][:len(p)]):
    d_=p[(u+1)%len(p)]-p[u]; L_=np.linalg.norm(d_)
    if cd<10 or L_<.5: continue
    v=np.array([d_[1],-d_[0]])/L_
    if not l['P'].is_empty and l['P'].contains(Point((p[u]+p[(u+1)%len(p)])/2+v*.4)): v=-v
    key=next((q for q in N if np.dot(q,v)>.9),None) or tuple(v); N[key]=N.get(key,0)+L_
  NM[i]=N
AX={}
for i,N in NM.items():
  if len(N)==1: AX.setdefault(ST_(lots[i]['adr']),[]).append(next(iter(N)))
FR={}
for i,N in NM.items():
  if not N: continue
  A=AX.get(ST_(lots[i]['adr'])); FR[i]=np.array(max(N,key=lambda q:(np.mean([abs(np.dot(q,w)) for w in A]) if A else 0)*10-N[q]*.01) if len(N)>1 else next(iter(N)))
# pitched roofs: keep the city survey's own roof surfaces for houses that have them
ALL=[(t,nz,Polygon(t[:,:2]).buffer(0) if nz>.12 else None) for t,nz in ST]; CT=STRtree([Point(t[:,:2].mean(0)) for t,_ in ST])
def closed(T,M,ev):
  # cap what the slopes leave open, then drop a wall from every open edge down to the eave
  cov=unary_union([Polygon(t[:,:2]).buffer(.06) for t in T]); out=[]
  for g in geoms(M.difference(cov).buffer(-.12).buffer(.2,join_style=2).intersection(M)):
    if g.area<.25: continue
    for q in shapely.constrained_delaunay_triangles(g).geoms: out.append(np.array([[x,y,ev] for x,y in q.exterior.coords[:3]]))
  E={}
  for t in T:
    t=np.array(t,float)
    if np.cross(t[1]-t[0],t[2]-t[0])[2]<0: t=t[::-1]
    out.append(t); k=[tuple(np.round(v/.08).astype(int)) for v in t]
    for i in range(3):
      j=(i+1)%3
      if (k[j],k[i]) in E: del E[k[j],k[i]]
      else: E[k[i],k[j]]=(t[i],t[j])
  for a,b in E.values():
    if max(a[2],b[2])<ev+.12 or np.hypot(*(a-b)[:2])<.05: continue
    la=np.array([a[0],a[1],min(a[2],ev-.05)]); lb=np.array([b[0],b[1],min(b[2],ev-.05)]); out+=[np.array([la,lb,b]),np.array([la,b,a])]
  return out
def pitched(P,row):
  ix=[i for i in CT.query(P.buffer(.7)) if P.buffer(.7).contains(Point(ALL[i][0][:,:2].mean(0)))]; sl=[(ALL[i][0],ALL[i][2].area) for i in ix if .3<ALL[i][1]<.965 and ALL[i][2] is not None]
  if sum(a for _,a in sl)<.38*P.area or row: return None
  zs=sorted((t[:,2].min(),a) for t,a in sl if t[:,2].min()>3.2)
  if not zs: return None
  tot=sum(a for _,a in zs); k=0
  for z,a in zs:
    k+=a
    if k>.3*tot: break
  ev=float(z)
  if ev<3.4 or ev>9.5: return None
  up=[ALL[i][2] for i in ix if ALL[i][2] is not None and ALL[i][0][:,2].min()>ev-1.3]; M=unary_union([q.buffer(.04) for q in up]).buffer(.3,join_style=2).buffer(-.45,join_style=2).buffer(.12,join_style=2).intersection(P).buffer(0)
  M=max(getattr(M,'geoms',[M]),key=lambda q:q.area)
  if M.geom_type!='Polygon' or M.area<.45*P.area: return None
  M=Polygon(M.exterior).simplify(.25); tri=closed([ALL[i][0] for i in ix if ALL[i][0][:,2].min()>ev-1.3 and ALL[i][2] is not None and ALL[i][1]>.16],M,ev)
  low=[]
  for q in geoms(P.difference(M.buffer(.05)).buffer(-.3,join_style=2).buffer(.3,join_style=2)):
    if q.area>3: z=[float(t[:,2].mean()) for t,nz,g in (ALL[i] for i in ix) if g is not None and nz>.3 and q.contains(Point(t[:,:2].mean(0)))]; low.append([max(2.4,min(ev-.6,float(np.median(z)) if z else 3.)),q.simplify(.15)])
  return ev,M,low,tri
B=[]
for h in H:
  P=h['P'].buffer(0).simplify(.12).buffer(0); P=max(getattr(P,'geoms',[P]),key=lambda q:q.area); hh=max(h['hs'],h['hl']*.0) or h['hl'] or 3
  c=np.array(P.centroid.coords[0]); a=h['adr']
  T={}
  for i in tr.query(P):
    q,z=flat[i]; g=q.intersection(P)
    if g.area>.05: T.setdefault(round(z*2)/2,[]).append(g.buffer(.02))
  L=[(z,unary_union(v)) for z,v in T.items()]; L=[(z,g) for z,g in L if g.area>1.5]; L.sort(key=lambda q:-q[0])
  M=[]
  for z,g in L:   # merge near-equal levels
    if M and abs(M[-1][0]-z)<.8: M[-1]=(M[-1][0],M[-1][1].union(g))
    else: M.append((z,g))
  parts=[]; used=Polygon()
  if sum(g.area for _,g in M)<.6*P.area: M=[(hh,P)]
  for z,g in M:
    g=g.buffer(0).buffer(.12,join_style=2).buffer(-.12,join_style=2).buffer(0).intersection(P).buffer(0).difference(used.buffer(0))
    for q in geoms(g.buffer(-.25,join_style=2).buffer(.25,join_style=2)):
      q=q.simplify(.1); 
      if q.area>2: q=q.buffer(0); parts.append([max(2.3,z),q]); used=used.union(q).buffer(0)
  rest=P.difference(used.buffer(0)).buffer(0)
  for q in geoms(rest.buffer(-.4,join_style=2).buffer(.4,join_style=2)):
    if q.area>4: parts.append([max(2.3,min(hh,h['hl'] or hh)),q.simplify(.1)])
  if not parts: parts=[[hh,P]]
  go=True
  while go:
    go=False
    for i in range(len(parts)):
      for j in range(i):
        if abs(parts[i][0]-parts[j][0])<1.35 and parts[i][1].buffer(.12).intersection(parts[j][1].buffer(.12)).area>.35:
          a1,a2=parts[i][1].area,parts[j][1].area; u=parts[i][1].buffer(.13,join_style=2).union(parts[j][1].buffer(.13,join_style=2)).buffer(-.13,join_style=2)
          if u.geom_type!='Polygon': continue
          parts[j]=[(parts[i][0]*a1+parts[j][0]*a2)/(a1+a2),Polygon(u.exterior).intersection(P).simplify(.1) if Polygon(u.exterior).intersection(P).geom_type=='Polygon' else Polygon(u.exterior)]; parts.pop(i); go=True; break
      if go: break
  rt=pitched(P,False) if len(ST) else None
  if rt: parts=[[rt[0],rt[1]]]+rt[2]
  k=''; f=FR.get(h['lot']) 
  if f is None: q=np.array(nearest_points(Point(c),al if ('COURT' in a or 'ALLEY' in a) and not al.is_empty else rd)[1].coords[0]); f=(q-c)/max(np.linalg.norm(q-c),1e-6)
  # snap to the footprint's own edge direction
  R_=np.array(P.minimum_rotated_rectangle.exterior.coords); E=[(R_[i+1]-R_[i])/np.linalg.norm(R_[i+1]-R_[i]) for i in range(2)]; N=[s*np.array([e[1],-e[0]]) for e in E for s in(1,-1)]; f=max(N,key=lambda n:n@f)
  lf={}
  if rt:  # low roofs in front of the wall behind them are porches, even beside a bay or around a corner
    M=parts[0][1]; t_=np.array([-f[1],f[0]]); mv=np.array(M.exterior.coords); far=(mv@f).max()+30; new=[parts[0]]
    def wall_at(u):
      g=LineString([f*far+t_*u,f*(far-90)+t_*u]).intersection(M.exterior); 
      return max((np.array(k.coords[0])@f for k in getattr(g,'geoms',[g]) if not k.is_empty),default=None)
    for z,q in parts[1:]:
      c_=np.array(q.exterior.coords); u0,u1=(c_@t_).min(),(c_@t_).max(); W_=[w for w in(wall_at(u0+(u1-u0)*k) for k in(.15,.3,.5,.7,.85)) if w is not None]; v1=(c_@f).max()
      if z<5 and W_ and 1.1<v1-float(np.median(W_))<4.6 and u1-u0>2:
        w=float(np.median(W_)); H_=Polygon([f*w+t_*(u0-1),f*w+t_*(u1+1),f*(v1+1)+t_*(u1+1),f*(v1+1)+t_*(u0-1)]); F_=q.intersection(H_).buffer(0); r_=q.difference(H_).buffer(-.25,join_style=2).buffer(.25,join_style=2)
        F_=max(geoms(F_),key=lambda k:k.area) if not F_.is_empty else None
        if F_ is not None and F_.area>3: lf[len(new)]=w; new.append([z,F_]); new+=[[z,k] for k in geoms(r_) if k.area>3]; continue
      new.append([z,q])
    parts=new
  B.append(dict(lf=lf,P=P,f=f,parts=parts,a=a,yr=int(h['yr']),con=h['con'],lot=h['lot'],hh=hh,hl=h['hl'],k=k,rt=rt and rt[3]))
# mark sheds: detached behind another building on the same lot
for b in B:
  s=[o for o in B if o is not b and o['lot']==b['lot'] and b['lot']>=0]; b['shed']=any(o['P'].area>b['P'].area and o['hh']>b['hh']+1 and (np.array(o['P'].centroid.coords[0])-np.array(b['P'].centroid.coords[0]))@o['f']>3 for o in s) or (b['P'].area<48 and b['hh']<4.6)

for b in B:
  if b['shed'] and not al.is_empty:
    c=np.array(b['P'].centroid.coords[0]); q=np.array(nearest_points(Point(c),al)[1].coords[0]); f=(q-c)/max(np.linalg.norm(q-c),1e-6)
    if np.linalg.norm(q-c)<25:
      R_=np.array(b['P'].minimum_rotated_rectangle.exterior.coords); E=[(R_[i+1]-R_[i])/np.linalg.norm(R_[i+1]-R_[i]) for i in range(2)]; N=[s*np.array([x[1],-x[0]]) for x in E for s in(1,-1)]; b['f']=max(N,key=lambda n:n@f)
allp=[(q,z,bi) for bi,b in enumerate(B) for z,q in b['parts']]; tp=STRtree([q for q,_,_ in allp])
def at(p,skip):
  best=0
  for i in tp.query(Point(p)):
    if i!=skip and allp[i][0].buffer(.05).contains(Point(p)): best=max(best,allp[i][1])
  return best
import cv2
OR=cv2.imread(TMP+'/ortho.jpg'); PX=lambda p:np.round(np.c_[(np.asarray(p)[:,0]+170)*12,(170-np.asarray(p)[:,1])*12]).astype(np.int32)
def roofc(q):
  q=q.buffer(-.5); q=q if q.geom_type=='Polygon' and q.area>.5 else q.buffer(.4)
  if q.geom_type!='Polygon' or q.is_empty: return [170,170,168]
  m=np.zeros(OR.shape[:2],np.uint8); cv2.fillPoly(m,[PX(q.exterior.coords)],1); v=OR[m>0]
  if len(v)<20: return [170,170,168]
  return [int(x) for x in np.percentile(v,58,axis=0)[::-1]]
O=[]; n=0
WK0=unary_union([P for P,a in walks if a.get('DESCRIPTION')=='Sidewalk'])
for bi,b in enumerate(B):
  ps=[]
  for pi,(z,q) in enumerate(b['parts']):
    r=r2(q); e=[]
    for i in range(len(r)):
      p,s=np.array(r[i]),np.array(r[(i+1)%len(r)]); d_=s-p; l=np.linalg.norm(d_); 
      if l<.02: e.append(0); continue
      nn=np.array([d_[1],-d_[0]])/l; cov=[at(p+d_*t+nn*.3,n) for t in(.08,.3,.5,.7,.92)]; e.append(round(float(min(cov)),1))
    ps.append(dict(**({'lf':round(b['lf'][pi],2)} if pi in b.get('lf',{}) else {}),k=roofc(q),h=round(z,2),r=[v for x in r for v in x],e=e)); n+=1
  f=b['f']; pp=np.array(b['P'].exterior.coords); vm=(pp@f).max(); tt=np.array([-f[1],f[0]]); um=((pp@tt).max()+(pp@tt).min())/2; o0=f*vm+tt*um; ln=LineString([o0+f*.05,o0+f*16]); iw=ln.intersection(WK0); fy=round(iw.distance(Point(o0)),2) if not iw.is_empty and not b['shed'] else 0
  O.append(dict(**(dict(rt=[round(float(v),2) for t in b['rt'] for v in t.ravel()]) if b['rt'] else {}),fy=fy,a=b['a'].title().replace(' Se',' SE').replace(' Nw',' NW').replace(' Ne',' NE').replace(' Sw',' SW'),y=b['yr'],c=int(b['con']),s=int(b['shed']),f=[round(float(v),4) for v in b['f']],p=ps,l=b['lot'],near=round(b['P'].distance(BLK),1)))
print(len(O),Counter(len(o['p']) for o in O),'sheds',sum(o['s'] for o in O))
def pr(L,sel,eps=.06):
  r=[]
  for P,a in L:
    if sel(str(a.get('DESCRIPTION'))):
      for g in geoms(P.intersection(box(-148,-148,148,148)).simplify(eps)): g=orient(g); r.append([[round(v,2) for c in list(ring.coords)[:-1] for v in c] for ring in[g.exterior,*g.interiors]])
  return r
G=dict(road=pr(roads,lambda s:s in('Road','Intersection')),park=pr(roads,lambda s:s=='Parking Lot'),alley=pr(roads,lambda s:s=='Alley'),med=pr(roads,lambda s:'Median' in s),walk=pr(walks,lambda s:s=='Sidewalk'),cross=pr(walks,lambda s:s=='Crosswalk'))
W=box(-148,-148,148,148); RD=unary_union([P for P,a in roads if a.get('DESCRIPTION') in('Road','Intersection')]+[P for P,a in walks if a.get('DESCRIPTION')=='Crosswalk']).buffer(.05).buffer(-.05).intersection(W); WK=unary_union([P for P,a in walks if a.get('DESCRIPTION')=='Sidewalk']); BU=unary_union([b['P'] for b in B])
st=RD.buffer(2.9).difference(unary_union([RD,WK,al.buffer(.02),BU])).buffer(-.12).buffer(.3).difference(RD); G['strip']=[[[round(v,2) for c in list(r.coords)[:-1] for v in c] for r in[orient(g).exterior,*orient(g).interiors]] for g in geoms(st.intersection(W).simplify(.06)) if g.area>1.5]
RDo=[orient(g) for g in geoms(RD.simplify(.08))]
from shapely.geometry import MultiLineString
cb=MultiLineString([list(r.coords) for g in RDo for r in [g.exterior,*g.interiors]]).difference(al.buffer(.6)).difference(W.boundary.buffer(.3)); G['curb']=[[round(v,2) for c in l.coords for v in c] for l in getattr(cb,'geoms',[cb]) if l.length>.6]
XW=unary_union([P for P,a in walks if a.get('DESCRIPTION')=='Crosswalk']); cars=[]; rg=np.random.default_rng(4); drv=[P for P,a in walks]
hyd=[]
edge=RD.simplify(.5).boundary
for l in getattr(edge,'geoms',[edge]):
  c=list(l.coords)
  for a0,b0 in zip(c,c[1:]):
    a0,b0=np.array(a0),np.array(b0); L_=np.linalg.norm(b0-a0)
    if L_<11: continue
    t=(b0-a0)/L_; nn=np.array([-t[1],t[0]]); 
    if not RD.contains(Point((a0+b0)/2+nn*1.2)): nn=-nn
    s=3.
    while s<L_-3:
      p=a0+t*s+nn*1.13; q=Point(p)
      if XW.distance(q)<6.5 or al.distance(q)<4.6 or max(abs(p))>140: s+=1; continue
      if rg.random()<.84: cars.append([round(float(p[0]),2),round(float(p[1]),2),round(float(np.arctan2(t[1],t[0])+(np.pi if t@np.array([-nn[1],nn[0]])>0 else 0)),3)])
      s+=5.5+rg.random()*.7
G['cars']=cars; print('cars',len(cars),'curbs',len(G['curb']),'strip',len(G['strip']))
tl=[]
for t in raw['trees']:
  a=t['attributes']; g=t.get('geometry')
  if not g or not a['CMMN_NM'] or a['TBOX_STAT'] not in('Plant',None): continue
  x,y=g['x']-CX,g['y']-CY
  if abs(x)>146 or abs(y)>146: continue
  ix,iy=int(x+R),int(y+R); hh=float(nd[max(0,iy-1):iy+2,max(0,ix-1):ix+2].max()); tl.append([round(x,1),round(y,1),round(max(hh,(a['MAX_CROWN_HEIGHT'] or 15)*.3048,3),1),round(((a['CROWN_AREA'] or 60)*.0929/3.14)**.5,1),a['GENUS_NAME'],a['CMMN_NM'],a['DBH'] or 5])
print(len(tl),Counter(t[4] for t in tl).most_common(14))
# yard trees from laser data, away from street trees and buildings
import cv2; from scipy import ndimage as ndi
bm=np.zeros((300,300),np.uint8)
for b in B: cv2.fillPoly(bm,[np.round(np.array(b['P'].exterior.coords)+R).astype(np.int32)],1)
g=np.where(cv2.dilate(bm,np.ones((3,3),np.uint8))>0,0,nd); s=cv2.GaussianBlur(g,(0,0),1.1); mx=(s==cv2.dilate(s,np.ones((7,7),np.uint8)))&(s>3); yt=[]
for iy,ix in zip(*np.nonzero(mx)):
  x,y=ix+.5-R,iy+.5-R
  if min((np.hypot(x-t[0],y-t[1]) for t in tl),default=99)<4.5 or abs(x)>146 or abs(y)>146: continue
  h=float(g[iy,ix]); yt.append([round(x,1),round(y,1),round(h,1),round(min(6,h*.32),1),'yard','',0])
print('yard',len(yt))
li=[[round(t['geometry']['x']-CX,1),round(t['geometry']['y']-CY,1),int(t['attributes']['POLEHEIGHT'] or 0),t['attributes']['FIXTURESTYLE'],t['attributes']['POLETYPE'],t['attributes']['ARMLENGTH1']] for t in raw['lights'] if t.get('geometry') and abs(t['geometry']['x']-CX)<146 and abs(t['geometry']['y']-CY)<146]; print(Counter((l[2],l[3],l[4]) for l in li))
lt=[dict(e=l['codes'],a=__import__('re').sub(r' (Nw|Ne|Sw|Se)$',lambda m:' '+m[1].upper(),l['adr'].title()),r=[round(v,2) for c in list(orient(l['P']).exterior.coords)[:-1] for v in c],c=int(bool(l['con'])),sf=l['sf'],z=l['zone'],y=int(l['yr'])) for l in lots]
import os; json.dump(dict(b=O,g=G,t=tl+yt,li=li,lots=lt,blk=[round(v,2) for v in BLK.bounds]),open(OUT+'/block.json','w'),separators=(',',':')); print(os.path.getsize(OUT+'/block.json'))
