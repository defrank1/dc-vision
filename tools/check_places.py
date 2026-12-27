import shapely as sp,csv,json,glob,struct,collections,re
from pyproj import Transformer
def ring(a,x,y):
 out=[]
 for i in range(0,len(a),2):
  x+=a[i]/10;y+=a[i+1]/10;out.append((x,y))
 return out
t=Transformer.from_crs(3857,26985,always_xy=True);C=json.load(open('site/city.json'))
P=[];D=[]
for x,y,*_ in C['tiles']:
 k=f'{x}_{y}';b=json.load(open(f'site/tiles/{k}.json'));s=open(f'site/shape/{k}.bin','rb').read();n=len(b['b'])
 for i,z in enumerate(b['b']):
  h=s[8+n*6+i*4];nv=struct.unpack_from('<H',s,8+i*6)[0]
  if h&128:continue
  p=sp.Polygon(ring(z[3],x*1500,y*1500))
  if p.area<140:continue
  l=b['l'][z[0]] if z[0]>=0 else None
  P.append(p);D.append((k,i,h&15,nv,round(p.area),z[1]/10,l[1] if l else '',C['uses'][l[7]] if l else '',l[0] if l else ''))
tree=sp.STRtree(P);out=[]
for r in csv.DictReader(open('../poi.csv',encoding='utf-8-sig')):
 name=r['NAME']
 if r['STATUS']!='ACTIVE' or not re.search('LIBRARY|SCHOOL|STADIUM|ARENA|AUDI FIELD|EASTERN MARKET$|HOOVER BUILDING|REAGAN BUILDING|KENNEDY CENTER|CAPITOL$|WHITE HOUSE$|CATHEDRAL$|NATIONAL GALLERY|SMITHSONIAN|MONUMENT$|NATIONAL MUSEUM|WATERGATE|UNION STATION$|CONVENTION CENTER|NATIONAL BUILDING MUSEUM',name):continue
 p=sp.Point(t.transform(float(r['X']),float(r['Y'])))
 near=tree.query(p.buffer(100));near=sorted(near,key=lambda i:P[i].distance(p)-min(10,P[i].area/400))
 if not near: continue
 j=near[0];out.append([name,round(P[j].distance(p),1),*D[j],round(p.x),round(p.y)])
json.dump(out,open('../places.json','w'))
for a in out:
 if re.search('^NATIONALS PARK|^AUDI FIELD$|^CAPITAL ONE ARENA|^EASTERN MARKET$|KING JR. MEMORIAL LIBRARY$|^EASTERN HIGH SCHOOL$|^DUNBAR HIGH SCHOOL$|^J. EDGAR|^WASHINGTON MONUMENT$|^JOHN F. KENNEDY|^WASHINGTON NATIONAL CATHEDRAL|^RONALD REAGAN BUILDING$|^UNION STATION$|^NATIONAL BUILDING MUSEUM$|^WHITE HOUSE$|^UNITED STATES CAPITOL$|^WALTER E',a[0]):print(a)
print(collections.Counter(d[2] for d in D))
