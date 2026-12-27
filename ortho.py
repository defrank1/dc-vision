import json,requests,time,cv2,numpy as np,os
from concurrent.futures import ThreadPoolExecutor
c=json.load(open('site/city.json')); os.makedirs('site/photo',exist_ok=True)
U="https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Ortho2025/MapServer/export"
def get(b,n,f,q):
  if os.path.exists(f): return 0
  for k in range(5):
    try:
      r=requests.get(U,params=dict(bbox=",".join(map(str,b)),bboxSR=26985,imageSR=26985,size=f"{n[0]},{n[1]}",format="png24" if False else "jpg",f="image"),timeout=90)
      im=cv2.imdecode(np.frombuffer(r.content,np.uint8),1)
      assert im is not None
      cv2.imwrite(f,im,[1,q,2,1,3,1]); return os.path.getsize(f)
    except Exception as e: err=e; time.sleep(2*k+1)
  print('fail',f,err)
def one(t): x,y=t[:2]; return get((x*1500,y*1500,x*1500+1500,y*1500+1500),(1536,1536),f'site/photo/{x}_{y}.jpg',58)
with ThreadPoolExecutor(6) as ex: s=list(ex.map(one,c['tiles']))
xs=[t[0] for t in c['tiles']]; ys=[t[1] for t in c['tiles']]; b=(min(xs)*1500-3000,min(ys)*1500-3000,max(xs)*1500+4500,max(ys)*1500+4500); print(b)
w,h=b[2]-b[0],b[3]-b[1]; get(b,(int(2048*w/max(w,h)),int(2048*h/max(w,h))),'site/photo/base.jpg',62)
c['base']=b; json.dump(c,open('site/city.json','w'),separators=(',',':')); print(len(s),sum(filter(None,s))/1e6,'MB')
