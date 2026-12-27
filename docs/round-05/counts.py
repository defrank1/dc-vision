import urllib.parse,urllib.request,json,concurrent.futures
def run(t):
 name,layer,fields,where=t
 stats=[dict(statisticType='count',onStatisticField=f,outStatisticFieldName='N'+str(i)) for i,f in enumerate(fields)]
 u='https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/'+layer+'/query?'+urllib.parse.urlencode(dict(f='json',returnGeometry='false',where=where,outStatistics=json.dumps(stats,separators=(',',':'))))
 try:
  d=json.load(urllib.request.urlopen(u,timeout=55))
  print(name,d.get('error') or {k:d["features"][0]["attributes"]["N"+str(i)] for i,k in enumerate(fields)},flush=True)
 except Exception as e:print(name,e)
with concurrent.futures.ThreadPoolExecutor(3) as p:list(p.map(run,[('history','Historic/MapServer/10',['OBJECTID','STORIES','FRONTMATERIAL','MATERIAL','PERMITNUMBER','BUILDER','ARCHITECT','ROOFTYPE'],"EXTANT=1 AND RAZEDFLAG=0"),('cama','Property_and_Land_WebMercator/MapServer/25',['OBJECTID','STORIES','EXTWALL_D','STRUCT_D','ROOF_D'],'1=1'),('perms','Historic/MapServer/10',['OBJECTID','STORIES','FRONTMATERIAL','PERMITNUMBER'],"EXTANT=1 AND RAZEDFLAG=0 AND PERMITSSOURCE='DC Historical Building Permits Database'")]))
