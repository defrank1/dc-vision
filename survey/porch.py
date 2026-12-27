import json,numpy as np,tifffile,os,sys
from collections import Counter
S='site/'
def tile(tx,ty):
  d=json.load(open(f'{S}tiles/{tx}_{ty}.json')); f=f'raw/nd/{tx}_{ty}.tif'; R=[0]*len(d['b'])
  if not os.path.exists(f): return R,d
  z=tifffile.imread(f).squeeze().astype(np.float32); z[~np.isfinite(z)]=0
  Lr={}
  for i,b in enumerate(d['b']):
    if b[0]<0 or not 55<=b[1]<=150: continue
    L=d['l'][b[0]]; y=L[6]
    if not 1895<=y<=1950: continue
    p=np.cumsum(np.array(b[3]).reshape(-1,2),0)/10; r=np.cumsum(np.array(L[12]).reshape(-1,2),0)/10; c=L[13]; best=None
    q=np.roll(r,-1,0)-r; ln=np.hypot(*q.T); cen=p.mean(0)
    for j in range(len(r)):
      if j<len(c) and c[j]>=10 and ln[j]>3.5:
        n=np.array([q[j][1],-q[j][0]])/ln[j]; m=(r[j]+r[(j+1)%len(r)])/2; n=n if np.dot(m-cen,n)>0 else -n; s=np.dot(m-cen,n)
        if best is None or ln[j]<best[2]: best=(n,s,ln[j])
    if best is None: continue
    n=best[0]; t=np.array([-n[1],n[0]]); v=p@n; u=p@t; vf=v.max(); fr=p[v>vf-3.2]; ua,ub=(fr@t).min(),(fr@t).max()
    if ub-ua<3.5: continue
    def row(w):
      g=[]
      for k in np.linspace(.18,.82,5):
        x,y_=n*(vf+w)+t*(ua+(ub-ua)*k); X,Y=int(x),int(1500-y_)
        if 0<=X<1500 and 0<=Y<1500: g.append(z[Y,X])
      return np.array(g)
    a,b_,c_,e=[row(w) for w in(-.8,-1.5,-4.6,-5.6)]
    if min(map(len,(a,b_,c_,e)))<4: continue
    if np.median(c_)<4.8 or (c_<1).mean()>.4: R[i]=0; continue
    lo=lambda h:((h>1.9)&(h<5.2)).mean(); out=row(1.3)
    R[i]=1 if max(lo(a),lo(b_))>=.55 and np.median(c_)-np.median(np.r_[a,b_])>1.8 else 3 if lo(out)>=.6 and out.std()<.8 else 2
  return R,d
if __name__=='__main__':
  for t in sys.argv[1:]:
    tx,ty=map(int,t.split('_')); R,d=tile(tx,ty); by={}
    for r,b in zip(R,d['b']):
      if r: 
        y=d['l'][b[0]][6]//10*10; by.setdefault(y,Counter())[r]+=1
    print(t,{k:dict(v) for k,v in sorted(by.items())})
    print([d['l'][b[0]][1] for r,b in zip(R,d['b']) if r==1][:14])
