# fit survey roofs to each building of a map tile, compare with 2024 laser heights, write shape/<tile>.bin
import json,numpy as np,shapely,struct,sys,os,tifffile,cv2
from shapely.geometry import Polygon,Point,MultiPolygon
from shapely.ops import unary_union
from shapely.strtree import STRtree
from concurrent.futures import ProcessPoolExecutor
S='site/'; TS=1500
G=None
def load():
  global G
  if G is None:
    Z=np.load('survey/data/roofs.npz'); T=Z['T']; c=T[:,:,:2].mean(1); G=(T,Z['own'],c)
  return G
def und(a): return np.cumsum(np.array(a,float).reshape(-1,2),0)/10
def polys(g,m=.05): return [q for q in getattr(g,'geoms',[g]) if q.geom_type=='Polygon' and q.area>m]
def tris(P):
  try: return [np.array(t.exterior.coords)[:3] for t in shapely.constrained_delaunay_triangles(P).geoms]
  except Exception: return []
def run(t):
  T,own,c=load(); tx,ty=t; o=np.array([tx*TS,ty*TS],float); d=json.load(open(f'{S}tiles/{tx}_{ty}.json')); B=d['b']; n=len(B)
  P=[]
  for b in B:
    p=Polygon(und(b[3])+o,[und(r)+o for r in b[4:]]); p=p if p.is_valid else p.buffer(0); P.append(max(polys(p) or [Point(o).buffer(.1)],key=lambda q:q.area))
  P=np.array(P); pr=shapely.prepare(P); bb=shapely.total_bounds(P) if n else [0]*4; sel=np.where((c[:,0]>bb[0]-60)&(c[:,0]<bb[2]+60)&(c[:,1]>bb[1]-60)&(c[:,1]<bb[3]+60))[0]; tt=T[sel]; ow=own[sel]
  tp=shapely.polygons(tt[:,:,:2]); bad=~shapely.is_valid(tp)|(shapely.area(tp)<.01); tp[bad]=None
  tr=STRtree(tp); PB=STRtree(P)
  nd=None; f=f'raw/nd/{tx}_{ty}.tif'
  if os.path.exists(f): nd=tifffile.imread(f).squeeze().astype(np.float32); nd[~np.isfinite(nd)|(nd<0)|(nd>180)]=0
  # which survey building belongs to which footprints
  bi,ti=tr.query(P,predicate='intersects') if n else ([],[]); ar=shapely.area(shapely.intersection(P[bi],tp[ti])) if len(bi) else np.array([]); area=shapely.area(P)
  by={}; use={}
  for a,b_,x in zip(bi,ti,ar):
    if x<.02: continue
    by.setdefault(a,[]).append((b_,x)); k=ow[b_]; use.setdefault(k,{}); use[k][a]=use[k].get(a,0)+x
  out=[]; st=dict(fit=0,none=0,changed=0,laser=0)
  for i in range(n):
    L=by.get(i,[]); A=area[i]; h=B[i][1]/10; cov=sum(x for _,x in L)/max(A,.1); p=P[i]; res=None
    zs=None
    if nd is not None:
      q=np.array(p.exterior.coords)-o; x0,y0=np.floor(q.min(0)).astype(int); x1,y1=np.ceil(q.max(0)).astype(int); x0,y0=max(0,x0),max(0,y0); x1,y1=min(TS,x1),min(TS,y1)
      if x1>x0 and y1>y0:
        m=np.zeros((y1-y0,x1-x0),np.uint8); cv2.fillPoly(m,[np.round(np.c_[q[:,0]-x0-.5,y1-q[:,1]-.5]).astype(np.int32)],1)
        for r in p.interiors: r_=np.array(r.coords)-o; cv2.fillPoly(m,[np.round(np.c_[r_[:,0]-x0-.5,y1-r_[:,1]-.5]).astype(np.int32)],0)
        z=nd[TS-y1:TS-y0,x0:x1]; m2=cv2.erode(m,np.ones((3,3),np.uint8)) if m.sum()>60 else m; zs=z[m2>0] if m2.any() else None; Zg=(z,m,x0,y1)
    if A>18 and cov>.55:
      ix=[k for k,_ in L]; F=tt[ix]; w=np.array([x for _,x in L]); mz=F[:,:,2].mean(1); order=np.argsort(mz); cw=np.cumsum(w[order]); med=mz[order][np.searchsorted(cw,cw[-1]/2)]
      ok=True
      if zs is not None and len(zs)>8 and (zs>1).mean()>.7:
        lm=float(np.median(zs)); ok=abs(lm-med)<max(2.6,.22*lm)
      if ok:
        keys=[k for k in set(ow[j] for j in ix)]; keep=[]
        for k in keys:
          s=use[k]; tot=sum(s.values()); mine=s.get(i,0)
          if mine<.12*A and mine<.5*tot: continue
          keep.append((k,mine>.93*tot))
        tri=[]
        reg=None
        for k,solo in keep:
          if solo:
            for j in np.where(ow==k)[0]:
              if tp[j] is not None: tri.append(tt[j])
          else:
            if reg is None:
              nb=[q for q in PB.query(p.buffer(1.2)) if q!=i]; reg=p.buffer(.55,join_style=2,mitre_limit=2)
              if nb: reg=reg.difference(unary_union(P[nb])) if len(nb) else reg
              shapely.prepare(reg)
            js=[j for j in tr.query(reg,predicate='intersects') if ow[j]==k]
            if not js: continue
            ins=shapely.contains_properly(reg,tp[js])
            for j,w_ in zip(js,ins):
              if w_: tri.append(tt[j]); continue
              g=shapely.intersection(tp[j],reg); a_,b_,c_=tt[j]; nn=np.cross(b_-a_,c_-a_)
              if abs(nn[2])<1e-9: continue
              for q in polys(g,.03):
                for v in tris(q): tri.append(np.c_[v[:,:2],a_[2]-((v[:,0]-a_[0])*nn[0]+(v[:,1]-a_[1])*nn[1])/nn[2]])
        if tri and len(tri)<9000: res=np.array(tri); st['fit']+=1
      else: st['changed']+=1
    else: st['none']+=1
    if res is None and A>260 and h>7 and zs is not None and len(zs)>150 and (zs>1).mean()>.8:
      # no usable survey: build flat tiers from the 2024 laser heights
      z,m,x0,y1=Zg; zb=cv2.medianBlur(np.where(m>0,z,0).astype(np.float32),5); v=np.sort(zs); base=float(np.percentile(v,50)); lev=[]; rem=zb[m>0]; hh=np.bincount(np.clip((rem/1.5).astype(int),0,120),minlength=121); pk=[k for k in range(2,120) if hh[k]>=max(hh[k-1],hh[k+1]) and hh[k-1:k+2].sum()>.07*len(rem)]
      lv=[]; 
      for k in pk:
        s_=rem[(rem>=(k-1)*1.5)&(rem<(k+2)*1.5)]; q=float(np.median(s_))
        if not lv or q-lv[-1]>2.8: lv.append(q)
      if len(lv)>=2 and len(lv)<=6:
        tri=[]; ok=True
        for li,q in enumerate(lv):
          if li==0: g=p
          else:
            mk=((zb>(q+lv[li-1])/2)&(m>0)).astype(np.uint8); mk=cv2.morphologyEx(cv2.morphologyEx(mk,cv2.MORPH_OPEN,np.ones((4,4),np.uint8)),cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)); C,_=cv2.findContours(mk,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); gs=[]
            for q_ in C:
              if len(q_)<8: continue
              r=q_.reshape(-1,2).astype(float); g_=Polygon(np.c_[r[:,0]+x0+.5+o[0],y1-r[:,1]-.5+o[1]]).buffer(.5,join_style=2).simplify(1.6)
              g_=g_.buffer(0)
              if g_.is_empty or g_.area<45: continue
              gm=max(polys(g_) or [g_],key=lambda q:q.area); rr=gm.minimum_rotated_rectangle
              if gm.area/rr.area>.8: gm=rr
              gs+=polys(gm.intersection(p.buffer(-.15 if gm.area<.6*A else 0)),30)
            g=unary_union(gs) if gs else None
          if g is None: continue
          for q_ in polys(g,1):
            for v_ in tris(q_): tri.append(np.c_[v_,np.full(3,q)])
        if tri: res=np.array(tri); st['laser']+=1
    out.append(res)
  # encode: int16 at 5 cm (x east, y north, z up), triangles, open edges to wall down
  hd=[]; body=[]; 
  for r in out:
    if r is None: hd.append((0,0,0)); continue
    r=r.copy(); r[:,:,:2]-=o; q=np.clip(np.round(r*20),-32000,32000).astype(np.int32); V,inv=np.unique(q.reshape(-1,3),axis=0,return_inverse=True); I=inv.reshape(-1,3)
    I=I[(I[:,0]!=I[:,1])&(I[:,1]!=I[:,2])&(I[:,0]!=I[:,2])]
    if not len(I): hd.append((0,0,0)); continue
    a,b,c_=V[I[:,0]],V[I[:,1]],V[I[:,2]]; z=(b[:,0]-a[:,0])*(c_[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c_[:,0]-a[:,0]); fl=z<0; I[fl]=I[fl][:,::-1]
    E={}
    for x in I:
      for k in range(3):
        u,v=int(x[k]),int(x[(k+1)%3])
        if E.get((v,u),0)>0:
          E[v,u]-=1
          if not E[v,u]: del E[v,u]
        else: E[u,v]=E.get((u,v),0)+1
    # drop an open edge when a taller one runs along the same line the other way
    top={}
    for (u,v) in E: k=(V[v][0],V[v][1],V[u][0],V[u][1]); top[k]=max(top.get(k,-1),V[u][2]+V[v][2])
    ed=[(u,v) for (u,v) in E if top.get((V[u][0],V[u][1],V[v][0],V[v][1]),-1)<=V[u][2]+V[v][2] and (V[u][:2]!=V[v][:2]).any()]
    if len(V)>65000: hd.append((0,0,0)); continue
    ty_='<u1' if len(V)<256 else '<u2'; hd.append((len(V),len(I),len(ed))); body+=[V.astype('<i2').tobytes(),I.astype(ty_).tobytes(),np.array(ed,ty_).reshape(-1,2).tobytes()]
  H=np.array(hd,'<u2'); bb=b''.join(body); return t,st,H,bb
if __name__=='__main__':
  C=json.load(open(S+'city.json'))['tiles']; TT=[tuple(map(int,a.split('_'))) for a in sys.argv[1:]] or [tuple(t[:2]) for t in C]; os.makedirs('survey/data/shape',exist_ok=True); tot=0; import time; t0=time.time(); from collections import Counter; Q=Counter()
  with ProcessPoolExecutor(2) as p:
    for t,st,H,bb in p.map(run,TT):
      open(f'survey/data/shape/{t[0]}_{t[1]}.bin','wb').write(struct.pack('<II',0x53484150,len(H))+H.tobytes()+(b'\0' if H.nbytes%2 else b'')+bb); tot+=len(bb); Q.update(st)
      print(t,st,len(bb)>>10,'KB',round(time.time()-t0),flush=True)
  print(Q,tot/1e6,'MB')
