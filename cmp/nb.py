import sys; src=open('cmp/lm.py').read().split("LM=[]")[0]; exec(src)
import cv2,glob
WALLS=[['#a8705c','#9a6150','#b57d68','#8f5a4c','#b9a99a','#d8d2c6','#a4553f'],['#d9d6cb','#c3cbd0','#e3dfd2','#b9c0b4'],['#ddd0b8','#e4dcc8'],['#c9c1b0','#b9b2a4'],['#b7b4ad'],['#8fa3b0'],['#a7adb1'],['#c2b6a4','#b5a897']]
LM=[]; tiles={}
def tile(x,y):
  k=(int(x//1500),int(y//1500))
  if k not in tiles:
    d=json.load(open(f'site/tiles/{k[0]}_{k[1]}.json')); B=[]
    for b in d['b']:
      p=np.cumsum(np.array(b[3]).reshape(-1,2),0)/10+np.array(k)*1500
      if len(p)>2: B.append((Polygon(p),b[2]))
    tiles[k]=(B,cv2.imread(f'site/photo/{k[0]}_{k[1]}.jpg'))
  return k,tiles[k]
def area(name,lo,la,R):
  X,Y=TR.transform(lo,la); S=[]; off=0; F_=[]
  while True:
    r=json.loads(subprocess.run(['curl','-s','-m','120',F+urllib.parse.urlencode(dict(f='json',where='1=1',geometry=f'{X-R},{Y-R},{X+R},{Y+R}',geometryType='esriGeometryEnvelope',inSR=26985,outFields='OBJECTID',returnZ='true',outSR=26985,resultOffset=off,resultRecordCount=300))],capture_output=True,text=True).stdout)
    f=r.get('features',[]); F_+=f; off+=len(f)
    if len(f)<300: break
  n=0
  for i,f in enumerate(F_):
    b=base64.b64decode(f['geometry']['binaryPatches']); q=b.find(b'\x78\xda')
    if q<0: continue
    z=zlib.decompress(b[q:]); o=36; np_,nq=struct.unpack_from('<2I',z,o); o+=8; st=np.frombuffer(z,'<u4',np_,o); o+=4*np_; ty=np.frombuffer(z,'<u4',np_,o)&15; o+=4*np_; xy=np.frombuffer(z,'<f8',2*nq,o).reshape(-1,2); o+=16*nq+16; V=np.c_[xy,np.frombuffer(z,'<f8',nq,o)]; T=[]; E=list(st[1:])+[nq]
    for a,e,k in zip(st,E,ty):
      P=V[a:e]; T+= [P[i:i+3] for i in range(len(P)-2)] if k==0 else [P[[0,i,i+1]] for i in range(1,len(P)-1)] if k==1 else [P[i:i+3] for i in range(0,len(P)-2,3)] if k==6 else poly3(P)
    if not T: continue
    c=V[:,:2].mean(0); k,(B,im)=tile(*c); w=0
    for pg,wi in B:
      if pg.contains(Point(c)): w=wi; break
    wc=WALLS[w]; wall=col(wc[f['attributes']['OBJECTID']%len(wc)]); z0=V[:,2].min(); s=im.shape[0]/1500; tot=0; acc=np.zeros(3); L=[]
    for t in T:
      nn=np.cross(t[1]-t[0],t[2]-t[0]); l=np.linalg.norm(nn)
      if l<1e-3: continue
      up=abs(nn[2]/l)>.3; L.append((t-[0,0,z0],up,l))
      if up:
        m=t.mean(0); px=int((m[0]-k[0]*1500)*s); py=int((1500-(m[1]-k[1]*1500))*s)
        if 2<px<im.shape[1]-3 and 2<py<im.shape[0]-3: acc+=np.median(im[py-1:py+2,px-1:px+2].reshape(-1,3),0)[::-1]*l; tot+=l
    rc=tuple(int(v) for v in np.clip(acc/tot*1.05+4,30,240)) if tot else (150,150,148)
    S+=[(t,rc if up else wall,0 if up else 6) for t,up,l in L]; n+=1
  V=np.concatenate([s[0] for s in S]); x0,y0=np.floor(V[:,:2].min(0)); q=np.round((V-[x0,y0,0])*100).astype(int)
  LM.append(dict(o=[],n=name,s='DC 3D buildings, 2013',x=float(x0),y=float(y0),p=q.ravel().tolist(),c=[[*s[1],s[2]] for s in S])); print(name,n,'buildings',len(S),'tris',round(X),round(Y),flush=True)
for a in(('Mount Pleasant Library',-77.0366,38.9305,150),('Petworth Library',-77.0262,38.9413,150),('Southeast Library',-76.9965,38.8838,150)): area(*a)
json.dump(LM,open('proto/landmarks.json','w'),separators=(',',':'))
