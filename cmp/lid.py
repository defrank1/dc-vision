import subprocess,urllib.parse,sys,os,json
from concurrent.futures import ThreadPoolExecutor
R='https://imagery.dcgis.dc.gov/dcgis/rest/services/Lidar/nDSM_2024/ImageServer/exportImage?'
os.makedirs('raw/nd',exist_ok=True)
def g(t):
  o=f'raw/nd/{t[0]}_{t[1]}.tif'
  if os.path.exists(o) and os.path.getsize(o)>1e5: return
  x,y=t[0]*1500,t[1]*1500
  subprocess.run(['curl','-s','-m','170',R+urllib.parse.urlencode(dict(bbox=f'{x},{y},{x+1500},{y+1500}',bboxSR=26985,imageSR=26985,size='1500,1500',f='image',format='tiff',pixelType='F32',interpolation='RSP_BilinearInterpolation')),'-o',o])
  return t,os.path.getsize(o)
T=[tuple(t[:2]) for t in json.load(open('site/city.json'))['tiles']]
with ThreadPoolExecutor(3) as p: r=list(p.map(g,T))
print(sum(1 for t in T if os.path.getsize(f'raw/nd/{t[0]}_{t[1]}.tif')>1e5),len(T))
