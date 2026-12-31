"""Streets the District records as having a bike or bus lane, and the 200 m squares along them: python3 -I paintways.py CITY_DIR"""
import sys,json,urllib.request,urllib.parse,collections,math
U='https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Transportation_WebMercator/MapServer/162/query'; o=[]
while 1:
    d=json.load(urllib.request.urlopen(U,data=urllib.parse.urlencode(dict(where='TOTALBIKELANES>0 OR BUSLANE_INBOUND IS NOT NULL OR BUSLANE_OUTBOUND IS NOT NULL',outFields='ROUTENAME,TOTALBIKELANES,BIKELANE_PROTECTED,BIKELANE_DUAL_PROTECTED,BIKELANE_CONTRAFLOW,BUSLANE_INBOUND,BUSLANE_OUTBOUND,TOTALCROSSSECTIONWIDTH',outSR=26985,resultOffset=len(o),resultRecordCount=1000,f='json')).encode()))
    if 'features' not in d: print(d); break
    o+=d['features']
    if not d.get('exceededTransferLimit'): break
json.dump(o,open(sys.argv[1]+'/paint/ways.json','w'))
L=lambda f:sum(math.dist(a,b) for p in f['geometry']['paths'] for a,b in zip(p,p[1:]))
print(len(o),sum(map(L,o))/1000,'km');c=collections.Counter()
for f in o:
    a=f['attributes']
    if a['BUSLANE_INBOUND'] or a['BUSLANE_OUTBOUND']: c[a['ROUTENAME'].split(',')[0]+f" {a['BUSLANE_INBOUND']}/{a['BUSLANE_OUTBOUND']}"]+=L(f)
print(sum(c.values())/1000,c.most_common(30))
S=set()
for f in o:
    for p in f['geometry']['paths']:
        for a,b in zip(p,p[1:]):
            n=int(math.dist(a,b)//20)+1
            for i in range(n+1): S.add((int((a[0]+(b[0]-a[0])*i/n)//200),int((a[1]+(b[1]-a[1])*i/n)//200)))
json.dump(sorted(S),open(sys.argv[1]+'/paint/crops.json','w'));print(len(S),'crops of 200 m')
