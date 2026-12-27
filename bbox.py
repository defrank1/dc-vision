import json,base64,zlib,struct,pull
from concurrent.futures import ThreadPoolExecutor
u=pull.B+"Facility_and_Structure/MapServer/2/query"
ids=sorted(pull.get(u,dict(where="1=1",returnIdsOnly="true",f="json"))['objectIds'])
def one(c):
  d=pull.get(u,dict(objectIds=",".join(map(str,c)),outFields="GIS_ID",returnGeometry="true",f="json")); o=[]
  for f in (d or {'features':[]})['features']:
    try:
      s=f['geometry']['binaryPatches']
      s=s if isinstance(s,str) else s[0]
      b=base64.b64decode(s+'='*(-len(s)%4)); r=zlib.decompressobj().decompress(b[b.find(b'\x78\xda'):],64)
      o.append((f['attributes']['GIS_ID'],*struct.unpack('<4d',r[4:36])))
    except Exception as e: o.append((f['attributes']['GIS_ID'],None,None,None,None))
  return o
ch=[ids[i:i+400] for i in range(0,len(ids),400)]
with ThreadPoolExecutor(8) as ex: rs=list(ex.map(one,ch))
o=[x for r in rs for x in r]; json.dump(o,open('raw/bbox.json','w')); print(len(ids),len(o),sum(x[1] is None for x in o))
