import json,sys,os,time,requests
from concurrent.futures import ThreadPoolExecutor
B="https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/"
J=dict(
 bld=("Facility_and_Structure/MapServer/2",["DESCRIPTION","CAPTUREYEAR","MEAN_Z","MIN_Z","MAX_Z","STD_Z","MEDIAN_Z","GIS_ID"],False,1000),
 foot=("Facility_and_Structure/MapServer/1",["DESCRIPTION","CAPTUREYEAR","GLOBALID"],True,1000),
 lots=("Property_and_Land/MapServer/40",["SSL","PREMISEADD","USECODE","LANDAREA","LOT_TYPE","COOPUNITS","PROPTYPE","NBHDNAME","UNDERLIES_CONDO","CONDO_REGIME_NUM","RES","PAR"],True,1000),
 zone=("Planning_Landuse_and_Zoning_WebMercator/MapServer/32",["ZONING","ZONING_LABEL","ZONE_DISTRICT","IZ_DESIGNATION"],True,200),
 pud=("Planning_Landuse_and_Zoning_WebMercator/MapServer/9",["PUD_NAME","PUD_CASE_NUMBER","PUD_FAR","PUD_HEIGHT","PUD_STATUS","PUD_ZONING"],True,200),
 landmark=("Planning_Landuse_and_Zoning_WebMercator/MapServer/23",["NAME","STATUS"],True,200),
 hd=("Historic/MapServer/6",["NAME","STATUS","LABEL"],True,20),
 roads=("Planimetrics_2023/MapServer/10",["DESCRIPTION"],True,1000),
 water=("Planimetrics_2023/MapServer/14",["DESCRIPTION"],True,100),
 comm=("Property_and_Land_WebMercator/MapServer/23",["SSL","BLDG_NUM","SECT_NUM","NUM_UNITS","AYB","LIVING_GBA","USECODE","EXTWALL_D"],False,2000),
 resi=("Property_and_Land_WebMercator/MapServer/25",["SSL","BLDG_NUM","NUM_UNITS","AYB","STORIES","GBA","USECODE","EXTWALL_D","STYLE_D","ROOF_D","STRUCT_D"],False,2000),
 condo=("Property_and_Land_WebMercator/MapServer/24",["SSL","AYB","LIVING_GBA","CMPLX_NUM"],False,2000),
 addr=("Location/MapServer/0",None,False,1000))
def get(u,p):
  for k in range(6):
    try:
      r=requests.post(u,data=p,timeout=120); d=r.json()
      if 'error' in d: raise Exception(d['error'])
      return d
    except Exception as e: err=e; time.sleep(2+3*k)
  print('FAIL',u,p.get('objectIds','')[:40],err,flush=True); return None
def run(n):
  path,f,geo,sz=J[n]; u=B+path+"/query"
  ids=get(u,dict(where="1=1",returnIdsOnly="true",f="json")).get('objectIds') or []
  ids.sort(); ch=[ids[i:i+sz] for i in range(0,len(ids),sz)]
  def one(c):
    d=get(u,dict(objectIds=",".join(map(str,c)),outFields=",".join(f) if f else "*",returnGeometry=str(geo).lower(),outSR=26985,geometryPrecision=2,f="json"))
    return d['features'] if d else []
  t=time.time()
  with ThreadPoolExecutor(6) as ex: rs=list(ex.map(one,ch))
  out=[x for r in rs for x in r]
  json.dump(out,open(f"raw/{n}.json","w")); print(n,len(ids),len(out),round(time.time()-t),"s",flush=True)
if __name__=="__main__":
  for n in sys.argv[1:]: run(n)
