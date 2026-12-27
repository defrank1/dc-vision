"""Fetch only exterior attributes from two DC GIS layers. Run from project root."""
import concurrent.futures,urllib.parse,urllib.request,time,json,pathlib,sys,gzip
cache=pathlib.Path(sys.argv[1]);cache.mkdir(exist_ok=True,parents=True)
layers={'h':('Historic/MapServer/10','EXTANT=1 AND RAZEDFLAG=0','OBJECTID,SQUARE,SUFFIX,LOT,ADDRESS,PERMITNUMBER,PERMITSSOURCE,DATE_,STORIES,FRONTMATERIAL'),'t':('Property_and_Land_WebMercator/MapServer/25','1=1','OBJECTID,SSL,STORIES,STRUCT_D,EXTWALL_D')}
layers['c']=('Property_and_Land_WebMercator/MapServer/23','1=1','OBJECTID,SSL,BLDG_NUM,SECT_NUM,EXTWALL_D,STRUCT_CL_D,AYB,WALL_HGT')
layers['p']=('Location_WebMercator/MapServer/3',"STATUS='ACTIVE'",'OBJECTID,NAME,STATUS')
if len(sys.argv)>2:layers={k:layers[k] for k in sys.argv[2]}
def query(k,**args):
 layer,where,fields=layers[k]
 url='https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/'+layer+'/query?'+urllib.parse.urlencode(dict(where=where,f='json',returnGeometry='true' if k=='p' and 'outFields' in args else 'false',outSR=26985,**args))
 for retry in range(4):
  try:
   with urllib.request.urlopen(urllib.request.Request(url,headers={'Accept-Encoding':'gzip'}),timeout=100) as r:
    a=r.read();d=json.loads(gzip.decompress(a) if a[:2]==b'\x1f\x8b' else a)
   if 'error' in d:raise ValueError(d['error'])
   return d
  except Exception as e:
   print(k,str(e)[:130],flush=True)
   if retry==3:raise
   time.sleep(2**retry)
def page(t):
 k,i,n=t
 p=cache/f'{k}{i}.json'
 if p.exists() and len(json.loads(p.read_text()))==n:return
 a=query(k,orderByFields='OBJECTID ASC',resultOffset=i,resultRecordCount=n,outFields=layers[k][2])
 rows=[dict(x['attributes'],**(x.get('geometry') or {})) for x in a['features']]
 assert len(rows)==n,(k,i,len(rows),n)
 p.write_text(json.dumps(rows));print(k,i,n,flush=True)
with concurrent.futures.ThreadPoolExecutor(6) as pool:
 counts={k:(json.loads((cache/'counts.json').read_text()).get(k) if (cache/'counts.json').exists() else None) or query(k,returnCountOnly='true')['count'] for k in layers}
 print(counts,flush=True);(cache/('counts'+''.join(layers)+'.json')).write_text(json.dumps(counts))
 jobs=[(k,i,min(step,n-i)) for k,n in counts.items() for step in [1000 if k=="h" else 2000] for i in range(0,n,step)]
 list(pool.map(page,jobs))
