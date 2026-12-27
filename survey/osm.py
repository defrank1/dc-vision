import subprocess,json,collections,time
h='https://maps.mail.ru/osm/tools/overpass/api/interpreter'; D={}
X=[-77.12,-77.066,-77.04,-77.02,-77.0,-76.97,-76.905]; Y=[38.79,38.88,38.905,38.94,39.0]
for i in range(6):
  for j in range(4):
    B=f'{Y[j]},{X[i]},{Y[j+1]},{X[i+1]}'
    q=f'[out:json][timeout:100];(way["building"]["building"!~"^(house|detached|terrace|garage|garages|semidetached_house|shed|roof)$"]({B});relation["building"]({B}););out tags center;'
    for k in range(4):
      r=subprocess.run(['curl','-s','-m','120','-A','RezoneDC/1.0',h,'--data-urlencode','data='+q],capture_output=True).stdout
      try: d=json.loads(r)['elements']; break
      except Exception as e: d=None; time.sleep(4)
    if d is None: print('miss',B,len(r)); continue
    for e in d: D[(e['type'],e['id'])]=e
d=list(D.values()); json.dump(d,open('survey/data/osmb.json','w')); print(len(d)); print(collections.Counter(e['tags']['building'] for e in d).most_common(40))
for k in('name','building:material','building:colour','start_date','amenity','building:levels','historic','architect','height','roof:shape'): print(k,sum(k in e['tags'] for e in d))
print(collections.Counter(e['tags'].get('building:material') for e in d).most_common(12))
