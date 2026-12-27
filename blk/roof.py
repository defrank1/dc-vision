import json,urllib.parse,subprocess,numpy as np,cv2,pickle
from shapely.geometry import Polygon,Point
CX,CY=400932,135211
def get(R,N,o):
  k=2; n=N//k; I=np.zeros((N,N,3),np.uint8); s=2*R/k
  for i in range(k):
    for j in range(k):
      x=CX-R+j*s; y=CY+R-(i+1)*s
      for _ in range(4):
        subprocess.run(['curl','-s','-m','120','https://imagery.dcgis.dc.gov/dcgis/rest/services/Ortho/Ortho_2025/ImageServer/exportImage?'+urllib.parse.urlencode(dict(bbox=f'{x},{y},{x+s},{y+s}',bboxSR=26985,imageSR=26985,size=f'{n},{n}',f='image',format='jpg',compressionQuality=92)),'-o','/tmp/q.jpg']); q=cv2.imread('/tmp/q.jpg')
        if q is not None: break
        print(open('/tmp/q.jpg','rb').read(300))
      I[i*n:(i+1)*n,j*n:(j+1)*n]=q
  cv2.imwrite(o,I); return I
import os
a=cv2.imread('blk/on.png') if os.path.exists('blk/on.png') else get(168,4096,'blk/on.png'); b=cv2.imread('blk/of.png') if os.path.exists('blk/of.png') else get(612,4000,'blk/of.png'); print(a.shape,b.shape)
cv2.imwrite('study/tex/roof.jpg',a,[1,84]); cv2.imwrite('study/tex/far.jpg',cv2.resize(b,(3072,3072),interpolation=cv2.INTER_AREA),[1,78])
S=4096/336; D=json.load(open('study/block.json')); C=json.load(open('blk/cama.json')); p=pickle.load(open('blk/p.pkl','rb')); W={}
for l in p['lots']:
  c=C.get(l['ssl'])
  if c and l['adr']: W[l['adr'].upper().strip()]=c['EXTWALL_D']
g=cv2.cvtColor(a,cv2.COLOR_BGR2GRAY); nm=0; nb=0; ns=0
from collections import Counter; mt=Counter()
for q in D['b']:
  w=W.get(q['a'].upper().strip()); 
  if w: q['m']={'Stucco':'st','Wood Siding':'sd','Vinyl Siding':'sd','Aluminum':'sd','Shingle':'sd','Brick/Siding':'bs'}.get(w,'br'); nm+=1; mt[w]+=1
  T=[]
  for s in q['p']:
    r=np.array(s['r']).reshape(-1,2); P=Polygon(r).buffer(0)
    if P.area<8: continue
    px=np.c_[(r[:,0]+168)*S,(168-r[:,1])*S]; x0,y0=np.maximum(px.min(0).astype(int)-1,0); x1,y1=np.minimum(px.max(0).astype(int)+2,4095)
    if x1-x0<8 or y1-y0<8: continue
    m=np.zeros((y1-y0,x1-x0),np.uint8); cv2.fillPoly(m,[np.round(px-[x0,y0]).astype(np.int32)],255); m=cv2.erode(m,np.ones((9,9),np.uint8)); v=g[y0:y1,x0:x1]
    if (m>0).sum()<200: continue
    md=np.median(v[m>0]); hit=((v<md-85) if md>150 else (v>md+70))&(m>0); n,_,st,_=cv2.connectedComponentsWithStats(hit.astype(np.uint8),connectivity=4)
    for i in range(1,n):
      X,Y,w_,h_,A=st[i]; ar=A/S/S; fill=A/(w_*h_); wm,hm=w_/S,h_/S
      if ar<.09 or fill<.62 or max(wm,hm)>6.5: continue
      big=ar>1.7; 
      if not big and max(wm,hm)/min(wm,hm)>2.6: continue
      if big and md<=150: continue
      T.append([round((x0+X)/S-168,2),round(168-(y0+Y+h_)/S,2),round((x0+X+w_)/S-168,2),round(168-(y0+Y)/S,2),.16 if big else .22 if ar>.5 else .4,int(big),s['h']]); ns+=big; nb+=not big
  q['t']=T
json.dump(D,open('study/block.json','w'),separators=(',',':')); print('walls',nm,mt,'boxes',nb,'panels',ns); os.system('ls -la study/tex/*.jpg study/block.json')
V=a.copy()
for q in D['b']:
  for s in q['p']: r=np.array(s['r']).reshape(-1,2); cv2.polylines(V,[np.round(np.c_[(r[:,0]+168)*S,(168-r[:,1])*S]).astype(np.int32)],1,(0,0,255),1)
  for t in q['t']: cv2.rectangle(V,(int((t[0]+168)*S),int((168-t[3])*S)),(int((t[2]+168)*S),int((168-t[1])*S)),(0,200,0) if t[5] else (255,120,0),1)
cv2.imwrite('blk/o2.jpg',V[1300:2800,1150:2950])
