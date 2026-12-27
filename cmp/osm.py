import subprocess,json,urllib.parse,collections
H='https://maps.mail.ru/osm/tools/overpass/api/interpreter'
def q(s,out):
  r=subprocess.run(['curl','-s','-m','170','-A','RezoneDC/1.0',H,'--data-urlencode','data='+s],capture_output=True).stdout; open(out,'wb').write(r); return json.loads(r)
B='38.79,-77.12,39.0,-76.905'
d=q(f'[out:json][timeout:160];(way["building:part"]({B});relation["building:part"]({B}););out tags geom;','parts.json')['elements']
print('parts',len(d)); C=collections.Counter()
for e in d:
  for k in e['tags']: C[k]+=1
print(C.most_common(30)); print(collections.Counter(e['tags'].get('roof:shape') for e in d).most_common(12))
b=q(f'[out:json][timeout:160];(way["building"]["building:material"]({B});way["building"]["building:colour"]({B});way["building"]["roof:shape"]({B});relation["building"]["building:colour"]({B});relation["building"]["building:material"]({B}););out tags geom;','bl.json')['elements']
print('bldgs w/ look',len(b),collections.Counter(e['tags'].get('building:material') for e in b).most_common(12),sum('building:colour' in e['tags'] for e in b))
def near(e,la,lo,r):
  bb=e.get('bounds'); return bb and abs((bb['minlat']+bb['maxlat'])/2-la)<r and abs((bb['minlon']+bb['maxlon'])/2-lo)<r*1.25
for n,la,lo,r in(('capitol',38.8899,-77.0091,.0012),('convention',38.905,-77.023,.0018),('carnegie',38.9026,-77.0229,.0005),('loc',38.8887,-77.0047,.001),('whitehouse',38.8977,-77.0365,.0008),('unionstn',38.8975,-77.0063,.0012),('cathedral',38.9306,-77.0708,.0009),('lincoln',38.8893,-77.0502,.0006),('washmon',38.8895,-77.0353,.0004),('natgallery',38.8913,-77.02,.001),('kencen',38.8957,-77.056,.001),('shrine',38.9333,-77.0006,.001),('arena',38.8981,-77.0209,.001),('natspark',38.873,-77.0074,.0014)):
  P=[e for e in d if near(e,la,lo,r)]; print(n,len(P),[(e['tags'].get('height'),e['tags'].get('min_height'),e['tags'].get('roof:shape'),e['tags'].get('building:colour'),e['tags'].get('building:material')) for e in P[:7]])
