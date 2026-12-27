"""Match a block's houses to real street photos from Mapillary (CC BY-SA), without hand work.

1. Get a free token at https://www.mapillary.com/dashboard/developers and keep it to yourself:
     export MAPILLARY_TOKEN=...            (never paste it into a chat or a file)
2. From the project root:
     SCENE=petworth python3 tools/street_photos.py
It finds photos facing each house, flattens each house front to a straight-on picture, estimates the wall, trim
and door colors, and writes to photos/<scene>/ :
     fronts/<address>.jpg   one flattened front per house
     sheet.jpg              all fronts side by side, for a quick check by eye
     facades.json           draft color records, for the Facade notebook's Import JSON (review before use)
     credits.csv            photo, photographer and link for each image used
"""
import sys,os,json,csv,math,urllib.request,urllib.parse
sys.path.insert(0,'blk')
import numpy as np,cv2
PPM=48   # pixels per meter in flattened fronts

def fronts(D):
  """The street face of each house: two ground points, wall height."""
  O=[]
  for i,b in enumerate(D['b']):
    if b['s'] or b['near']>30 or not b['a'][:1].isdigit(): continue
    f=np.array(b['f']); t=np.array([-f[1],f[0]]); P=[p for p in b['p'] if p['h']>5] or b['p']; m=max(P,key=lambda p:(p['h']>5,abs(np.ptp(np.array(p['r']).reshape(-1,2)@t))*np.ptp(np.array(p['r']).reshape(-1,2)@f)))
    q=np.array(m['r']).reshape(-1,2); v=(q@f).max(); u=q@t; O.append(dict(a=b['a'],f=f,A=t*u.min()+f*v,B=t*u.max()+f*v,h=m['h'],b=i))
  return O

class Photo:
  """Pinhole, fisheye or 360 camera. C: position (east, north, up). R: world to camera (x right, y down, z ahead)."""
  def __init__(s,img,C,R,f,k1=0,k2=0,kind='perspective',**m): s.img,s.C,s.R,s.f,s.k1,s.k2,s.kind,s.m=img,np.array(C,float),np.array(R,float),f,k1,k2,kind,m; s.h,s.w=img.shape[:2] if img is not None else (m['height'],m['width'])
  def project(s,X):
    p=(np.asarray(X,float)-s.C)@s.R.T; x,y,z=p[...,0],p[...,1],p[...,2]; S=max(s.w,s.h)
    if s.kind in('spherical','equirectangular'): return np.stack([(np.arctan2(x,z)/(2*np.pi)+.5)*s.w,(np.arctan2(y,np.hypot(x,z))/np.pi+.5)*s.h],-1),np.ones_like(z,bool)
    ok=z>.2; z=np.where(ok,z,1); a,b=x/z,y/z
    if s.kind=='fisheye': r=np.hypot(a,b)+1e-9; th=np.arctan(r); d=th*(1+s.k1*th**2+s.k2*th**4)/r
    else: r2=a*a+b*b; d=1+s.k1*r2+s.k2*r2*r2
    return np.stack([a*d*s.f*S+s.w/2,b*d*s.f*S+s.h/2],-1),ok

def score(ph,F,others,ground):
  """How well one photo shows one front. Zero means unusable."""
  M=(F['A']+F['B'])/2; d=M-ph.C[:2]; L=np.linalg.norm(d); c=-(d@F['f'])/max(L,1e-6)
  if L<4 or L>32 or c<.45: return 0
  Q=np.array([[*F['A'],ground+.4],[*F['B'],ground+.4],[*F['B'],ground+F['h']],[*F['A'],ground+F['h']]]); p,ok=ph.project(Q)
  if not ok.all(): return 0
  inside=np.mean([(0<=x<ph.w)&(0<=y<ph.h) for x,y in np.concatenate([p,p.mean(0)[None],(p+np.roll(p,1,0))/2])])
  if inside<.75: return 0
  for G in others:   # another house standing in between
    if G['b']!=F['b']:
      a,b=ph.C[:2],M; r,s=b-a,G['B']-G['A']; k=r[0]*s[1]-r[1]*s[0]
      if abs(k)>1e-9:
        w=G['A']-a; u=(w[0]*s[1]-w[1]*s[0])/k; v=(w[0]*r[1]-w[1]*r[0])/k
        if .05<u<.93 and 0<v<1: return 0
  return c*inside*min(1,np.linalg.norm(p[0]-p[1])/500)/(1+abs(L-12)/14)

def flatten(ph,F,ground):
  w=np.linalg.norm(F['B']-F['A']); W,H=int(w*PPM),int(F['h']*PPM); u=(np.arange(W)+.5)/W; v=(np.arange(H)+.5)/H; U,V=np.meshgrid(u,v)
  # seen from the street, the left side of the picture is the B end
  X=np.stack([F['B'][0]+(F['A'][0]-F['B'][0])*U,F['B'][1]+(F['A'][1]-F['B'][1])*U,ground+F['h']*(1-V)],-1); p,ok=ph.project(X); p=np.where(ok[...,None],p,-9).astype(np.float32)
  return cv2.remap(ph.img,p[...,0],p[...,1],cv2.INTER_AREA if False else cv2.INTER_LINEAR,borderValue=(0,0,0))

def colors(I):
  """Wall: the largest color family in the upper wall that is not sky, leaves, glass or shadow. Trim: brightest thin parts."""
  h,w=I.shape[:2]; J=I[int(h*.12):int(h*.72),int(w*.05):int(w*.95)]; J=cv2.GaussianBlur(J,(0,0),1.6); hsv=cv2.cvtColor(J,cv2.COLOR_BGR2HSV).reshape(-1,3).astype(int); px=J.reshape(-1,3).astype(np.float32); v=hsv[:,2]
  green=(hsv[:,0]>32)&(hsv[:,0]<88)&(hsv[:,1]>70); sky=(hsv[:,0]>95)&(hsv[:,0]<125)&(hsv[:,1]>60)&(v>170); ok=~green&~sky&(v>38)&(v<250)&(px.sum(1)>0); cover=ok.mean()
  if ok.sum()<900: return None,cover
  q=px[ok]; q=q[np.random.default_rng(1).permutation(len(q))[:40000]]; lab=cv2.cvtColor((q[None]/255).astype(np.float32),cv2.COLOR_BGR2LAB)[0]
  _,l,c=cv2.kmeans(lab*np.float32([.55,1,1]),6,None,(3,40,.2),4,cv2.KMEANS_PP_CENTERS); n=np.bincount(l.ravel(),minlength=6).astype(float); L=c[:,0]/.55
  n[L<22]*=.25; o=int(np.argmax(n)); near=np.linalg.norm((c-c[o])*[.5,1,1],axis=1)<9; sel=np.isin(l.ravel(),np.nonzero(near)[0]); wall=np.median(q[sel],0)
  out=dict(wall=wall); br=L>max(L[o]+14,66)
  if (n*br).max()>.03*n.sum(): out['trim']=np.median(q[l.ravel()==int(np.argmax(n*br))],0)
  return {k:'#%02x%02x%02x'%tuple(int(round(x)) for x in v[::-1]) for k,v in out.items()},cover

def match(D,photos,out,ground=0,note=''):
  os.makedirs(out+'/fronts',exist_ok=True); F=fronts(D); R=[]; tiles=[]; used=[]
  for f in F:
    S=sorted(((score(p,f,F,p.C[2]-p.m.get('eye',2.2) if ground is None else ground),i) for i,p in enumerate(photos)),reverse=True)
    if not S or S[0][0]<.12: continue
    s,i=S[0]; p=photos[i]
    if p.img is None: p.img=p.m['load'](); p.h,p.w=p.img.shape[:2]
    I=flatten(p,f,p.C[2]-p.m.get('eye',2.2) if ground is None else ground); c,cover=colors(I)
    cv2.imwrite(f"{out}/fronts/{f['a']}.jpg",I,[1,90]); T=cv2.resize(I,(300,int(300*I.shape[0]/I.shape[1])))[:420]; T=cv2.copyMakeBorder(T,0,max(0,420-len(T)),0,0,cv2.BORDER_CONSTANT); 
    if c and cover>.35: T[-26:]=[int(c['wall'][k:k+2],16) for k in(5,3,1)]; R.append(dict(address=f['a'].upper(),source=p.m.get('source','test')+' (automatic estimate)',**c))
    cv2.putText(T,f['a'][:26],(6,18),0,.5,(255,255,255),2); tiles.append(T); used.append(p.m)
  if tiles:
    while len(tiles)%6: tiles.append(np.zeros_like(tiles[0]))
    cv2.imwrite(out+'/sheet.jpg',np.vstack([np.hstack(tiles[k:k+6]) for k in range(0,len(tiles),6)]))
  json.dump(R,open(out+'/facades.json','w'),indent=1)
  with open(out+'/credits.csv','w') as g: w=csv.writer(g); w.writerow(['photo','photographer','date','link','license']); [w.writerow(r) for r in sorted({(str(m.get('id')),m.get('user',''),m.get('date',''),m.get('link',''),'CC BY-SA 4.0') for m in used})]
  print(f'{len(F)} house fronts, {len(tiles) and len(used)} matched to a photo, {len(R)} with a color estimate'); return R

def rodrigues(r): return cv2.Rodrigues(np.array(r,float))[0]
def mapillary(center,R=95):
  from pyproj import Transformer
  key=os.environ.get('MAPILLARY_TOKEN') or sys.exit('Set MAPILLARY_TOKEN first. See the notes at the top of this file.')
  inv,fwd=Transformer.from_crs(26985,4326,always_xy=True),Transformer.from_crs(4326,26985,always_xy=True); P={}; step=48
  fields='id,captured_at,computed_geometry,computed_rotation,computed_altitude,camera_type,camera_parameters,width,height,thumb_2048_url,creator'
  def get(u): return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'Authorization':'OAuth '+key}),timeout=60))
  for x in np.arange(-R,R,step):
    for y in np.arange(-R,R,step):
      a=inv.transform(center[0]+x,center[1]+y); b=inv.transform(center[0]+x+step,center[1]+y+step); u='https://graph.mapillary.com/images?'+urllib.parse.urlencode(dict(bbox=f'{a[0]:.6f},{a[1]:.6f},{b[0]:.6f},{b[1]:.6f}',limit=1000,fields=fields))
      for d in get(u).get('data',[]):
        if not(d.get('computed_geometry') and d.get('computed_rotation') and d.get('thumb_2048_url')): continue
        e,n=fwd.transform(*d['computed_geometry']['coordinates']); c=d.get('camera_parameters') or [.85,0,0]; c=(list(c)+[0,0])[:3]; when=__import__('datetime').datetime.fromtimestamp(d['captured_at']/1000).strftime('%Y-%m-%d'); who=(d.get('creator') or {}).get('username','')
        load=lambda u=d['thumb_2048_url']: cv2.imdecode(np.frombuffer(urllib.request.urlopen(u,timeout=90).read(),np.uint8),1)
        P[d['id']]=Photo(None,[e-center[0],n-center[1],d.get('computed_altitude') or 0],rodrigues(d['computed_rotation']),c[0],c[1],c[2],d.get('camera_type','perspective'),width=d['width'],height=d['height'],load=load,id=d['id'],user=who,date=when,link=f"https://www.mapillary.com/app/?pKey={d['id']}",source=f"Mapillary {d['id']} by {who}, {when}")
  print(len(P),'photos found near the block'); return list(P.values())

if __name__=='__main__':
  from cfg import OUT,SCENE,CX,CY
  D=json.load(open(OUT+'/block.json')); match(D,mapillary((CX,CY)),f'photos/{SCENE}',ground=None)
