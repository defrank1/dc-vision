"""Checks tools/street_photos.py against pictures whose answer is known: renders of the 3D model itself."""
import sys,os,json,base64; sys.path[:0]=['blk','tools']; os.environ.setdefault('SCENE','petworth')
import numpy as np,cv2,shot as S
from shot import *
from street_photos import *
D=json.load(open('study/scenes/petworth/block.json')); S.QS='?scene=petworth'; W,H,FOV=1280,860,72
with sync_playwright() as p:
  b,g=open_(p,W,H,port=8266); g.set_default_timeout(280000); g.evaluate("document.querySelector('[value=off]').click()"); P=[]
  for x in range(-60,46,15):
    y=-62.; yaw=.12
    d=g.evaluate("""([x,y,yaw,f])=>{const s=study;s.V.st={x,y,yaw,pitch:.16,fov:f,height:2.2};s.scene.traverse(o=>{if(o.isInstancedMesh)o.visible=false});s.go();s.draw();return document.getElementById('c').toDataURL('image/jpeg',.94)}""",[x,y,yaw,FOV])
    I=cv2.imdecode(np.frombuffer(base64.b64decode(d.split(',')[1]),np.uint8),1); h,w=I.shape[:2]; F=np.array([np.sin(yaw)*np.cos(.16),np.cos(yaw)*np.cos(.16),np.sin(.16)]); X=np.array([np.cos(yaw),-np.sin(yaw),0]); Y=np.cross(F,X); P.append(Photo(I,[x,y,2.2],np.stack([X,Y,F]),.5*h/np.tan(np.radians(FOV/2))/max(w,h),id=f'test{x}',source='model render'))
  b.close()
R=match(D,P,'/tmp/photos_test',ground=0); json.dump(R,open('/tmp/r.json','w'),indent=1); print(R[:4])
assert len(R)>=8,'too few houses matched'
