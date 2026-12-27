"""Run in the project root. Input directory holds h.csv and cache/ as described in ROUND-06.md."""
import json,csv,collections,sys,pathlib,datetime
from pyproj import Transformer
root=pathlib.Path(sys.argv[1])
def rows(k):
 pages=list((root/'cache').glob(k+'[0-9]*.json'))
 records=[r for p in pages for r in json.loads(p.read_text())]
 assert len(records)==len(set(r['OBJECTID'] for r in records))==json.loads((root/'cache/countstc.json').read_text())[k]
 return records
def unique(records,key):
 out={}
 for r in records:
  k=key(r);out[k]=None if k in out else r
 return out
tax=unique(rows('t'),lambda r:r['SSL'])
commercial=collections.defaultdict(set)
for r in rows('c'):
 if r['EXTWALL_D'] and r['EXTWALL_D']!='Typical':commercial[r['SSL']].add(r['EXTWALL_D'])
hist=unique((r for r in csv.DictReader(open(root/'h.csv',encoding='utf-8-sig')) if r['Extant']=='1' and r['RazedFlag']=='0'),lambda r:(r['Square']+r['Suffix'].ljust(4)+r['Lot'],r['FULLADDRESS']))
t=Transformer.from_crs(26985,4326,always_xy=True)
out={};counts=collections.Counter()
for ln in sys.stdin:
 k,i,ssl,addr,h,x,y=json.loads(ln)
 a=hist.get((ssl,addr)) or {};b=tax.get(ssl) or {}
 p=a.get('PermitNumber') if a.get('PermitsSource')=='DC Historical Building Permits Database' else None
 date=datetime.datetime.strptime(a['Date'].split()[0],'%m/%d/%Y').date().isoformat() if p and a.get('Date') else None
 hs=int(a.get('Stories') or 0) or None;ts=b.get('STORIES')
 floor=hs if p and hs and hs==ts and 1<=hs<=4 and 2.65<=(h-.9)/hs<=4.3 else None
 lon,lat=t.transform(x,y)
 out[k+':'+str(i)]=[p,date,floor,ts,hs,a.get('FrontMaterial') or None,b.get('EXTWALL_D'),round(lat,6),round(lon,6)]
 for label,value in [('candidates',1),('history',a),('assessment',b),('permit',p),('front',a.get('FrontMaterial')),('floors',floor)]:counts[label]+=int(bool(value))
print(counts,file=sys.stderr)
json.dump(dict(homes=out,commercial={k:next(iter(v)) for k,v in commercial.items() if len(v)==1}),sys.stdout)
