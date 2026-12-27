import json,requests,time,sys
B="https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/"
J=dict(resv=("Property_and_Land_WebMercator/MapServer/37",True),dcland=("Property_and_Land_WebMercator/MapServer/49",True),fedland=("Property_and_Land_WebMercator/MapServer/50",True),dcparks=("Recreation_WebMercator/MapServer/9",True),nps=("Recreation_WebMercator/MapServer/10",True),elu=("Planning_Landuse_and_Zoning_WebMercator/MapServer/4",True))
def post(u,p):
    for k in range(6):
        try:
            d=requests.post(u,data=p,timeout=180).json()
            if 'error' in d: raise Exception(d['error'])
            return d
        except Exception as e: err=e; time.sleep(2+3*k)
    raise SystemExit(f'{u} {err}')
import os
for n,(p,g) in J.items():
    if os.path.exists(f'land/{n}.json'): continue
    m=post(B+p,dict(f='json')); ids=sorted(post(B+p+'/query',dict(where='1=1',returnIdsOnly='true',f='json'))['objectIds']); out=[]
    print(n,len(ids),[f['name'] for f in m['fields']][:40],flush=True)
    if n=='elu' and len(ids)>200000: continue
    for i in range(0,len(ids),500): out+=post(B+p+'/query',dict(objectIds=','.join(map(str,ids[i:i+500])),outFields='*',returnGeometry='true',outSR=26985,geometryPrecision=2,f='json'))['features']
    json.dump(out,open(f'land/{n}.json','w')); print('  got',len(out),out[0]['attributes'],flush=True)
f=requests.get(B+"Property_and_Land/MapServer/40?f=json",timeout=60).json()['fields']; print([x['name'] for x in f])
