"""Apply explicit reviewed mappings only. Other school/library matches retain their class."""
import json,csv,re
rows=json.load(open('../places.json'))
places={}
rules={
 'AUDI FIELD':(13,'575e65'),'NATIONALS PARK BASEBALL STADIUM':(13,'b4b9b9'),
 'CAPITAL ONE ARENA':(10,'afa59a'),'WASHINGTON MONUMENT':(12,'e6e2d9'),
 'EASTERN MARKET':(14,'a45b41'),'MARTIN LUTHER KING JR. MEMORIAL LIBRARY':(15,'363938'),
 'RONALD REAGAN BUILDING':(1,'d7cdbb'),'J. EDGAR HOOVER BUILDING':(16,'b5a898'),
 'EASTERN HIGH SCHOOL':(8,'98543e'),'DUNBAR HIGH SCHOOL':(4,None),
 'NATIONAL BUILDING MUSEUM':(3,'9d503d'),'UNITED STATES CAPITOL':(1,'eeeae2'),
 'WHITE HOUSE':(1,'e9e6dd'),'WASHINGTON NATIONAL CATHEDRAL':(6,'cfc6b4'),
 'JOHN F. KENNEDY CENTER FOR PERFORMING ARTS':(1,'ebe8e0'),'UNION STATION':(1,'dbd2c1')}
out=[]
for name,dist,tile,i,kind,n,area,height,address,use,ssl,x,y in rows:
 if dist!=0 or not ssl:continue
 key=tile+':'+str(i)
 if name in rules:
  new,color=rules[name]
  places[key]=[ssl,name,new,list(bytes.fromhex(color)) if color else None,None]
  out.append([name,address,tile,i,ssl,kind,new,n,area,'Survey mesh available' if n else 'Footprint only'])
 elif key not in places and area>=450 and (('SCHOOL' in name and use.startswith('Educational')) or ('LIBRARY' in name and use.startswith('Museums-Library'))) and kind in (2,4,8):
  places[key]=[ssl,name,kind,None,None]
with open('docs/round-06/places.csv','w') as f:
 w=csv.writer(f);w.writerow(['Place','Project address','Tile','Building','SSL','Previous class','New class','Survey vertices','Area m2','Geometry']);w.writerows(sorted(set(tuple(x) for x in out)))
print(len(places),len(set(x[0] for x in out)))
json.dump(places,open('tools/places.json','w'),indent=1)
