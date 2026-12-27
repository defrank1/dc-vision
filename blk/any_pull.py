import sys; sys.path.insert(0,'blk')
from cfg import *
import json,numpy as np,cv2,subprocess,urllib.parse,sys,base64,zlib,struct
from shapely.geometry import Polygon,Point,box,LineString,shape,mapping
R=170
B='https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/'
def q(svc,l,**k):
  O=[];off=0
  while True:
    d=json.loads(subprocess.run(['curl','-s','-m','90',f'{B}{svc}/MapServer/{l}/query?'+urllib.parse.urlencode(dict(f='json',where='1=1',geometry=f'{CX-R},{CY-R},{CX+R},{CY+R}',geometryType='esriGeometryEnvelope',inSR=26985,outSR=26985,outFields='*',resultOffset=off,resultRecordCount=500,**k))],capture_output=True,text=True).stdout)
    f=d.get('features',[]); O+=f; off+=len(f)
    if len(f)<500: return O
im='https://imagery.dcgis.dc.gov/dcgis/rest/services/'
subprocess.run(['curl','-s','-m','120',im+'Ortho/Ortho_2025/ImageServer/exportImage?'+urllib.parse.urlencode(dict(bbox=f'{CX-R},{CY-R},{CX+R},{CY+R}',bboxSR=26985,imageSR=26985,size='4080,4080',f='image',format='jpg')),'-o',TMP+'/ortho.jpg'])
L=q('Transportation_Signs_Signals_Lights_WebMercator',90); print('lights',len(L),L[0]['attributes'] if L else '')
tp=q('Transportation_Signs_Signals_Lights_WebMercator',94); tr=q('Urban_Tree_Canopy',23); br=q('Transportation_Bikes_Trails_WebMercator',168); st=q('Facility_and_Structure_WebMercator',9)
pl={n:q('Planimetrics_2023',i) for n,i in (('bld',None),) if i}
P=json.loads(subprocess.run(['curl','-s',B+'Planimetrics_2023/MapServer?f=json'],capture_output=True,text=True).stdout)['layers']; print([(l['id'],l['name']) for l in P])
D=dict(lights=L,poles=tp,trees=tr,racks=br,stairs=st)
for l in P:
  if any(w in l['name'] for w in('Building','Curb','Roads','Sidewalks')): D[l['name'].split(' -')[0]]=q('Planimetrics_2023',l['id'])
sv=q('Facility_and_Structure_WebMercator',3,returnZ='true'); D['survey']=sv
print({k:len(v) for k,v in D.items()}); print(tr[0]['attributes']); json.dump(D,open(TMP+'/raw.json','w'))
