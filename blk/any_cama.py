import sys; sys.path.insert(0,'blk')
from cfg import *
import json,urllib.request,urllib.parse,pickle,collections
U='https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Property_and_Land/MapServer/'
def q(l,**k):
  k=dict(f='json',**k); return json.load(urllib.request.urlopen(U+f'{l}/query',urllib.parse.urlencode(k).encode(),timeout=90))
f=json.load(urllib.request.urlopen(U+'25?f=json',timeout=60)); print([x['name'] for x in f['fields']])
p=pickle.load(open(TMP+'/p.pkl','rb')); s=sorted({l['ssl'] for l in p['lots']}); print(len(s),s[:5])
O={}
for i in range(0,len(s),80):
  r=q(25,where="SSL in (%s)"%','.join("'%s'"%x for x in s[i:i+80]),outFields='*'); 
  for a in r.get('features',[]): O[a['attributes']['SSL']]=a['attributes']
  if 'error' in r: print(r['error'])
[a.pop(k,None) for a in O.values() for k in('PRICE','SALEDATE','QUALIFIED','SALE_NUM')]; json.dump(O,open(TMP+'/cama.json','w')); print(len(O)); print(next(iter(O.values())))
for k in ('EXTWALL_D','ROOF_D','STYLE_D','STRUCT_D','CNDTN_D','YR_RMDL'): print(k,collections.Counter(str(a.get(k)) for a in O.values()).most_common(14))

