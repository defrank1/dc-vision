import subprocess,json,urllib.parse,os,time
from concurrent.futures import ThreadPoolExecutor
F='https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Facility_and_Structure_WebMercator/MapServer/3'
def c(u,**k):
  for i in range(4):
    r=subprocess.run(['curl','-s','-m','170',u+'?'+urllib.parse.urlencode(dict(f='json',**k))],capture_output=True,text=True).stdout
    try:
      d=json.loads(r)
      if 'error' not in d: return d
    except Exception: pass
    time.sleep(2+3*i)
  return None
if __name__=='__main__':
  i=c(F); print(i['name'],i['maxRecordCount'],[f['name'] for f in i['fields']])
  ids=sorted(c(F+'/query',where='1=1',returnIdsOnly='true')['objectIds']); print(len(ids),ids[0],ids[-1],flush=True)
  N=500; ch=[ids[a:a+N] for a in range(0,len(ids),N)]; t0=time.time()
  def g(a):
    k,q=a; o=f'survey/data/p{k:04d}.json'
    if os.path.exists(o): return 1
    d=c(F+'/query',where=f'OBJECTID>={q[0]} AND OBJECTID<={q[-1]}',outFields='*',returnZ='true',outSR=26985,resultRecordCount=1000)
    if not d or not d.get('features'): print('fail',k,flush=True); return 0
    json.dump(d['features'],open(o,'w')); 
    if k%20==0: print(k,len(ch),len(d['features']),round(time.time()-t0),flush=True)
    return 1
  with ThreadPoolExecutor(4) as p: print(sum(p.map(g,enumerate(ch))),len(ch))
