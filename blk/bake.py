import numpy as np,cv2,glob,os
S=1024; rng=np.random.default_rng(5); O='../study/tex'; os.makedirs(O,exist_ok=True)
def ph(n,k): return cv2.imread(glob.glob(f'tx/{n}/*_{k}.jpg')[0],-1)
def norm(h,mpp,k=1.): # h meters
  gx=(np.roll(h,-1,1)-np.roll(h,1,1))/(2*mpp)*k; gy=(np.roll(h,1,0)-np.roll(h,-1,0))/(2*mpp)*k; l=np.sqrt(gx*gx+gy*gy+1); return np.stack([-gx/l,-gy/l],-1)
def save(i,rgb,nxy,ro):
  A=np.clip(rgb*255,0,255).astype(np.uint8)[...,::-1]; B=np.stack([ro,nxy[...,1]*.5+.5,nxy[...,0]*.5+.5],-1); B=np.clip(B*255,0,255).astype(np.uint8)
  cv2.imwrite(f'{O}/a{i}.webp',A,[cv2.IMWRITE_WEBP_QUALITY,82]); cv2.imwrite(f'{O}/b{i}.webp',B,[cv2.IMWRITE_WEBP_QUALITY,88])
def photo(i,n,desat=0,flat=.6,con=1.,nk=1.,rk=1.,rot=False):
  c=cv2.resize(ph(n,'Color'),(S,S),interpolation=cv2.INTER_AREA)[...,::-1].astype(np.float32)/255; 
  f=glob.glob(f'tx/{n}/*NormalGL.jpg'); nn=cv2.resize(cv2.imread(f[0]),(S,S))[...,::-1].astype(np.float32)/255*2-1; r=cv2.resize(cv2.imread(glob.glob(f'tx/{n}/*Roughness.jpg')[0],0),(S,S)).astype(np.float32)/255
  if rot: c=np.rot90(c).copy(); q=np.rot90(nn).copy(); nn=np.stack([-q[...,1],q[...,0],q[...,2]],-1); r=np.rot90(r).copy()
  low=cv2.GaussianBlur(np.pad(c,((S//2,)*2,(S//2,)*2,(0,0)),'wrap'),(0,0),S/9)[S//2:-S//2,S//2:-S//2]; m=c.mean((0,1)); c=c/((1-flat)*m+flat*low)
  g=c.mean(-1,keepdims=True); c=g*desat+c*(1-desat); c=1+(c-1)*con; save(i,c*.5,nn[...,:2]*nk,np.clip(r*rk,0,1))
def noise(s,seed=0):
  g=np.random.default_rng(seed).normal(size=(S,S)).astype(np.float32); f=np.fft.rfft2(g); y=np.fft.fftfreq(S)[:,None]; x=np.fft.rfftfreq(S)[None]; f*=np.exp(-(x*x+y*y)*(s*np.pi)**2*2); g=np.fft.irfft2(f,(S,S)); return (g/g.std()).astype(np.float32)
fine=noise(1.2,1); mid=noise(9,2); big=noise(60,3)
def bricks(W,rows,cols,joint,paving=False,her=False):
  mpp=W/S; bw,bh=W/cols,W/rows; y,x=np.mgrid[0:S,0:S]*mpp+mpp/2
  wob=noise(30,8)*.0006; r=np.floor(y/bh).astype(int); xx=x+(r%2)*bw/2+wob; c=np.floor(xx/bw).astype(int)%cols; dx=np.abs((xx/bw)%1-.5)*bw; dy=np.abs((y/bh+noise(40,9)*.004)%1-.5)*bh
  e=np.minimum(bw/2-dx,bh/2-dy)-joint/2; idd=(r%rows)*cols+c; return mpp,e,idd
def brick(i,W,rows,cols,joint,base,var,mort,depth,painted=False,rough=.86):
  mpp,e,idd=bricks(W,rows,cols,joint); n=rows*cols; q=np.random.default_rng(i+11); T=q.normal(size=(n,)); H=q.normal(size=(n,)); K=q.random(n)
  a=np.clip(e/.0022,0,1); h=depth*np.clip((e+.001)/.0035,0,1)+q.normal(size=n)[idd]*.0004+fine*.00016+mid*.00012*a
  b=np.array(base)*(1+var*T[idd])[...,None]; b[...,0]+=H[idd]*.018; b[...,1]+=H[idd]*.006; b=np.where((K<.03)[idd][...,None],b*.62,b); b=b*(1+.05*fine+.05*mid)[...,None]
  m=np.array(mort)*(1+.06*fine+.05*mid)[...,None]; col=b*a[...,None]+m*(1-a[...,None])
  if painted: col=np.repeat((.5*(1+.02*fine+.03*mid-.10*(1-a)+.02*T[idd]))[...,None],3,-1); save(i,col,norm(h*.75,mpp),np.clip(.62+.05*mid,0,1)); return
  col=col/col.mean((0,1))*.5 if False else col; save(i,col,norm(h,mpp),np.clip(rough+.05*mid-.03*fine,0,1))
photo(0,'PaintedWood006A',desat=1,con=.35,nk=.5,rk=.9)
B=np.array([.5,.5,.5])
brick(1,1.664,26,8,.0055,B*1.02,.10,B*1.12,.0028)
brick(2,1.664,26,8,.0055,B,.1,B,.0026,painted=True)
photo(3,'Concrete034',desat=1,con=.9,nk=.9)
photo(4,'RoofingTiles015A',desat=.7,con=1.5,nk=1.4)
photo(5,'Plaster001',desat=1,con=1.2,nk=.6)
photo(6,'WoodSiding008',desat=.85,con=1.35,nk=1.1,rot=True)
photo(7,'WoodSiding009',desat=1,con=.55,nk=1.0)
photo(8,'Asphalt031',desat=1,con=.75,nk=1.0)
# brick sidewalk, running bond, warm mixed reds
brick(9,1.624,16,8,.006,B*1.0,.16,B*.62,.0035,rough=.9)
photo(10,'Grass004',desat=.15,con=1.1,flat=.9)
photo(11,'Ground054',desat=.4,con=2.2,nk=1.6)
photo(12,'Granite002A',desat=1,con=.6,nk=.5)
photo(13,'Bricks076A',desat=.6,con=1.0)
photo(14,'PavingStones070',desat=.35,con=1.1)
photo(15,'Bark012',desat=.55,con=1.4,nk=1.3)
# leaf clusters 2x2
def leaves(n,th=120):
  c=ph(n,'Color'); o=ph(n,'Opacity'); o=o if o.ndim==2 else o[...,0]; k,l,st,_=cv2.connectedComponentsWithStats((o>th).astype(np.uint8)); L=[]
  for j in range(1,k):
    x,y,w,h,a=st[j]
    if a>4000: L.append(np.dstack([c[y:y+h,x:x+w],np.where(l[y:y+h,x:x+w]==j,o[y:y+h,x:x+w],0)]))
  return L
def cluster(L,n,sz,tint,seed,flip=False,green=None):
  q=np.random.default_rng(seed); W=1024; C=np.zeros((W,W,3),np.float32); A=np.zeros((W,W),np.float32)
  tw=[]; 
  for t in range(9):
    a=-np.pi/2+q.normal()*.95; p=np.array([W/2,W*.97]); 
    for s in range(26): p0=p; p=p+np.array([np.cos(a),np.sin(a)])*W*.033; cv2.line(C,tuple(int(v) for v in p0),tuple(int(v) for v in p),(50,62,72),4); cv2.line(A,tuple(int(v) for v in p0),tuple(int(v) for v in p),1.,4); a+=q.normal()*.12; tw.append((p.copy(),a))
  tw=[t for t in tw if 60<t[0][0]<W-60 and 60<t[0][1]<W-40]
  for i in range(n):
    p,a=tw[q.integers(len(tw))]; f=L[q.integers(len(L))]; s=sz*(.75+.5*q.random())/max(f.shape[:2]); g=cv2.resize(f,None,fx=s*(.6+.4*q.random()),fy=s,interpolation=cv2.INTER_AREA); h,w=g.shape[:2]; d=int(np.hypot(h,w))+4; M=cv2.getRotationMatrix2D((w/2,h),0,1); b=np.zeros((2*d,2*d,4),np.uint8); b[d-h:d,d-w//2:d-w//2+w]=g; an=-(np.degrees(a)+90)+q.normal()*50+(180 if flip else 0); b=cv2.warpAffine(b,cv2.getRotationMatrix2D((d,d),an,1),(2*d,2*d)); x,y=int(p[0]+q.normal()*14)-d,int(p[1]+q.normal()*14)-d
    x0,y0,x1,y1=max(x,0),max(y,0),min(x+2*d,W),min(y+2*d,W)
    if x1<=x0 or y1<=y0: continue
    b=b[y0-y:y1-y,x0-x:x1-x].astype(np.float32); al=(b[...,3:]/255>.5).astype(np.float32); lum=(.55+.5*i/n)*(.85+.3*q.random()); col=b[...,:3]
    if green is not None: col=col.mean(-1,keepdims=True)*np.array(green)/110*1.0*.7+col*.3
    C[y0:y1,x0:x1]=C[y0:y1,x0:x1]*(1-al)+col*lum*np.array(tint)*al; A[y0:y1,x0:x1]=np.maximum(A[y0:y1,x0:x1],al[...,0])
  m=A>.5; bl=cv2.GaussianBlur(C*m[...,None],(0,0),24)/(cv2.GaussianBlur(m.astype(np.float32),(0,0),24)[...,None]+1e-4); C=np.where(m[...,None],C,bl)
  return np.dstack([C,A*255])
Q=[cluster(leaves('LeafSet003'),330,92,(.75,1.0,.86),1,green=(58,128,96)),cluster(leaves('LeafSet010'),230,120,(.8,.9,.85),2),cluster(leaves('LeafSet002'),150,190,(.75,.88,.8),3),cluster(leaves('LeafSet029'),240,100,(.8,.92,.85),4)]
I=np.vstack([np.hstack(Q[:2]),np.hstack(Q[2:])]); cv2.imwrite('leafcl.png',np.clip(I,0,255).astype(np.uint8)); cv2.imwrite(O+'/leaf.webp',np.clip(I,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,84])
os.system(f'du -sh {O}')
T=[cv2.resize(cv2.imread(f'{O}/a{i}.webp'),(240,240)) for i in range(16)]; cv2.imwrite('mats.jpg',np.vstack([np.hstack(T[k:k+8]) for k in(0,8)]))
b=np.full((700,1400,3),200,np.float32); l=cv2.resize(I,(1400,1400),interpolation=cv2.INTER_AREA)[:700]; al=l[...,3:]/255; cv2.imwrite('leafp.jpg',b*(1-al)+l[...,:3]*al)
