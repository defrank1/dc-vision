import subprocess,json,urllib.parse
def c(u,**k):
  r=subprocess.run(['curl','-s','-L','-m','60','-A','RezoneDC/1.0',u+('?'+urllib.parse.urlencode(k) if k else '')],capture_output=True); return r.stdout
q='[out:json][timeout:50];(way["building:part"](38.8875,-77.0125,38.8925,-77.0055);way["building"](38.8875,-77.0125,38.8925,-77.0055););out tags;'
for h in('https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://maps.mail.ru/osm/tools/overpass/api/interpreter'):
  r=c(h,data=q); print(h,len(r),r[:160])
for h in('https://api.openstreetmap.org/api/0.6/map?bbox=-77.0125,38.8885,-77.0055,38.8915','https://download.geofabrik.de/north-america/us/district-of-columbia-latest.osm.pbf','https://overturemaps-us-west-2.s3.amazonaws.com/?list-type=2&delimiter=/&prefix=release/','https://3d-api.si.edu/api/v1.0/content/file/search?q=capitol'):
  r=c(h); print(h,len(r),r[:200])
F='https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Facility_and_Structure_WebMercator/MapServer'
d=json.loads(c(F,f='json')); print([(l['id'],l['name']) for l in d['layers'] if '3D' in l['name'] or 'Roof' in l['name'] or 'uild' in l['name']])
for L in(3,13):
 for n,p in dict(cap=(-77.0091,38.8899),conv=(-77.0230,38.9050),carnegie=(-77.0229,38.9026)).items():
  r=json.loads(c(f'{F}/{L}/query',f='json',where='1=1',geometry=f'{p[0]},{p[1]}',geometryType='esriGeometryPoint',inSR=4326,distance=20,units='esriSRUnit_Meter',outFields='*',returnZ='true',outSR=26985)); print(L,n,str(r)[:150],[(f['attributes'].get('HOUSE_HEIGHT') or f['attributes'].get('ALTITUDE_MAX'),len(f['geometry'].get('binaryPatches',''))) for f in r.get('features',[])])
