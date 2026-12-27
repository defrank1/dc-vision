import json,urllib.request,urllib.parse,pickle,collections
U='https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Property_and_Land/MapServer/'
def q(l,**k):
  k=dict(f='json',**k); return json.load(urllib.request.urlopen(U+f'{l}/query',urllib.parse.urlencode(k).encode(),timeout=90))
f=json.load(urllib.request.urlopen(U+'25?f=json',timeout=60)); print([x['name'] for x in f['fields']])
p=pickle.load(open('blk/p.pkl','rb')); s=sorted({l['ssl'] for l in p['lots']}); print(len(s),s[:5])
O={}
for i in range(0,len(s),80):
  r=q(25,where="SSL in (%s)"%','.join("'%s'"%x for x in s[i:i+80]),outFields='*'); 
  for a in r.get('features',[]): O[a['attributes']['SSL']]=a['attributes']
  if 'error' in r: print(r['error'])
json.dump(O,open('blk/cama.json','w')); print(len(O)); print(next(iter(O.values())))
for k in ('EXTWALL_D','ROOF_D','STYLE_D','STRUCT_D','CNDTN_D','YR_RMDL'): print(k,collections.Counter(str(a.get(k)) for a in O.values()).most_common(14))
for k in ('EXTWALL_D','STRUCT_D','ROOF_D'):
  r=q(25,where='1=1',groupByFieldsForStatistics=k,outStatistics=json.dumps([dict(statisticType='count',onStatisticField='OBJECTID',outStatisticFieldName='n')])); print(k,sorted([(a['attributes'].get('n') or a['attributes'].get('N'),a['attributes'][k]) for a in r.get('features',[])],key=lambda t:-(t[0] or 0))[:16],r.get('error'))
B=[(h['adr'],h['yr'],round(h['P'].area),h['lot']) for h in p['H'] if h['P'].distance(p['BLK'])==0]
for a,y,ar,l in B:
  if l>=0:
    c=O.get(p['lots'][l]['ssl']); print(a[:24],y,ar,c and (c.get('EXTWALL_D'),c.get('STRUCT_D'),c.get('ROOF_D'),c.get('STORIES')))
