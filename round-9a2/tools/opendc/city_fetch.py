"""Citywide, step 1: the District's records, whole layers, kept on disk and never asked for twice.
python3 -I city_fetch.py CITY_DIR        about 700 requests to maps2.dcgis.dc.gov, four at a time"""
import sys,json,time,urllib.request,urllib.parse
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
U='https://maps2.dcgis.dc.gov/dcgis/rest/services/'; G='DCGIS_DATA/'; S=G+'Transportation_Signs_Signals_Lights_WebMercator/MapServer/'; B=G+'Transportation_Bikes_Trails_WebMercator/MapServer/'; R=G+'Transportation_Rail_Bus_WebMercator/MapServer/'; P=G+'Planimetrics_2023/MapServer/'
SIGN='SIGNCODE,SIGNTEXT,SIGNNUMBER,SIGNARROWDIRECTION,ZONE_ID,SignDescription,SignOrder,ROUTEID,SUPPORTID,SIGNSTATUS,SignComments,'+','.join(p+k for k in '1234' for p in('STARTDAY_','ENDDAY_','STARTTIME_','ENDTIME_'))
LAY=dict(subblock=(G+'Transportation_WebMercator/MapServer/162','ROUTENAME,ROUTEID,SUBBLOCKKEY,ROADTYPE,TOTALCROSSSECTIONWIDTH,SUMMARYDIRECTION,TOTALTRAVELLANES'),road=(P+'10','DESCRIPTION'),walk=(P+'11','DESCRIPTION'),bld=(P+'1','DESCRIPTION'),
 pole=(S+'94','*'),light=(S+'90','*'),cab=(S+'27','*'),rack=(B+'168','*'),stop=(R+'53','*'),meter=(G+'Transportation_Parking_WebMercator/MapServer/76','*'),tree=(G+'Urban_Tree_Canopy/MapServer/23','OBJECTID'),hyd=(G+'Public_Safety_WebMercator/MapServer/5','*'),addr=(G+'Location_WebMercator/MapServer/0','ADDRESS_NUMBER,STATUS,SUBBLOCKKEY'),
 shelter=('DDOT/Planning/MapServer/1','*'),metro=(R+'50','*'),bikeshare=(B+'5','*'),signpts=('DDOT/Signworks/MapServer/1',SIGN),signsup=('DDOT/Signworks/MapServer/0','GLOBALID,SUPPORTSTATUS,SUPPORTTYPE,ROUTEID,SIDE,COMMENTS'))
def get(u,q):
    for t in range(5):
        try:
            d=json.load(urllib.request.urlopen(urllib.request.Request(U+u,data=urllib.parse.urlencode(dict(q,f='json')).encode()),timeout=120))
            if 'error' in d: raise OSError(str(d['error']))
            return d
        except (OSError,ValueError) as e: err=e; time.sleep(2**t)
    raise SystemExit(f'{u}: {err}')
if __name__=='__main__':
    out=Path(sys.argv[1])/'raw'; jobs=[]
    for k,(u,f) in LAY.items():
        (out/k).mkdir(parents=True,exist_ok=True); m=get(u,{}); n=get(u+'/query',dict(where='1=1',returnCountOnly='true'))['count']; page=min(2000,m.get('maxRecordCount') or 1000); oid=next(q['name'] for q in m['fields'] if q['type']=='esriFieldTypeOID'); have={q['name'] for q in m['fields']}
        if f!='*' and set(f.split(','))-have: print(k,'has no',set(f.split(','))-have); f=','.join(q for q in f.split(',') if q in have)
        jobs+=[(k,u,f,oid,i,page) for i in range(0,n,page) if not (out/k/f'{i}.json').exists()]; print(k,n,'by',page,flush=True)
    def one(j):
        k,u,f,oid,i,page=j; d=get(u+'/query',dict(where='1=1',outFields=f,outSR=26985,resultOffset=i,resultRecordCount=page,orderByFields=oid,returnGeometry='true',geometryPrecision=3)); (out/k/f'{i}.json').write_text(json.dumps([dict(a=q['attributes'],g=q.get('geometry')) for q in d['features']],separators=(',',':')))
    print(len(jobs),'pages to get',flush=True)
    for n,_ in enumerate(ThreadPoolExecutor(4).map(one,jobs)):
        if n%50==0: print(n,flush=True)
    print('done',flush=True)
