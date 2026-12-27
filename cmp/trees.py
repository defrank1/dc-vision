import json,numpy as np,cv2,tifffile,sys
from scipy import ndimage as nd
T=[tuple(t[:2]) for t in json.load(open('site/city.json'))['tiles']]
def und(d):
  a=np.cumsum(np.array(d).reshape(-1,2),0)/10; return a
def run(t):
  z=tifffile.imread(f'raw/nd/{t[0]}_{t[1]}.tif').squeeze().astype(np.float32); z[~np.isfinite(z)|(z<0)|(z>60)]=0   # row0=north, 1m
  b=np.zeros(z.shape,np.uint8); d=json.load(open(f'site/tiles/{t[0]}_{t[1]}.json'))
  for q in d['b']:
    for r in q[3:4]:
      p=und(r); cv2.fillPoly(b,[np.round(np.c_[p[:,0]-.5,1500-p[:,1]-.5]).astype(np.int32)],1)
  bd=cv2.dilate(b,np.ones((3,3),np.uint8)); c=np.where(bd>0,0,z)
  # vegetation is rough at 1 m, vehicles are low, walls are masked
  s=cv2.GaussianBlur(c,(0,0),1.1); can=(c>3)&(bd==0); can=nd.binary_opening(can,np.ones((2,2)))
  loc=np.zeros(z.shape,bool)
  for lo,hi,w in((3,8,5),(8,14,7),(14,60,9)):
    loc|=(s>=lo)&(s<hi)&(s==cv2.dilate(s,np.ones((w,w),np.uint8)))
  loc&=can; y,x=np.nonzero(loc); n=len(x)
  if not n: return []
  mk=np.zeros(z.shape,np.int32); mk[y,x]=np.arange(1,n+1); ds,(iy,ix)=nd.distance_transform_edt(mk==0,return_indices=True); lab=mk[iy,ix]*(can&(ds<8)); A=np.bincount(lab.ravel(),minlength=n+1)[1:]
  r=np.sqrt(np.maximum(A,3)/np.pi)*1.12; h=c[y,x]; r=np.clip(r,1.2,np.minimum(8,h*.6+.6)); k=(A>5); return [(float(X)+.5,1500-float(Y)-.5,float(H),float(R)) for X,Y,H,R in zip(x[k],y[k],h[k],r[k])]
if __name__=='__main__':
  W=set((265+0*i,j) for i in(0,) for j in())
  sel=[t for t in T if (t[0]-0,t[1]-0) in SEL] if False else T
  import sys
  ids=[tuple(map(int,a.split('_'))) for a in sys.argv[1:]] or T; tot=0
  for t in ids:
    L=sorted(run(t),key=lambda q:q[0]//50*10000+q[1]); f=f'proto/near/{t[0]}_{t[1]}.json'; d=json.load(open(f)); old=len(d['t'])//5
    P=[];a=0;b=0; px=py=0
    for i in range(0,len(d['t']),5): a+=d['t'][i]; b+=d['t'][i+1]; P.append((a/2,b/2,d['t'][i+4]))
    from scipy.spatial import cKDTree
    kt=cKDTree([p[:2] for p in P]) if P else None; o=[];st=0
    for x,y,h,r in L:
      s=0;c=int((x*7+y*13)%2)
      if kt is not None:
        q,i=kt.query((x,y));
        if q<3.5: s=1;c=P[i][2]
      st+=s; X,Y=round(x*2),round(y*2); o+=[X-px,Y-py,round(h*2),round(r*4),c+(8 if s else 0)]; px,py=X,Y
    d['t']=o; json.dump(d,open(f,'w'),separators=(',',':')); tot+=len(L); print(t,old,len(L),st)
  print(tot)
