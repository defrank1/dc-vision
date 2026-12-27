"""Rebuilds three inputs that were first fetched with one-off commands: contributing buildings,
the L'Enfant City boundary and Metro station points. Run from the repo root after pull.py.
  python3 extras.py contrib   -> raw/contrib.json (needed before prep.py; slow, 100k+ polygons)
  python3 extras.py city      -> adds `lenfant` and `metro` to site/city.json (after prep.py and ortho.py)
  python3 extras.py check     -> compares the city's current layers with what site/city.json holds"""
import json,sys,pull
from shapely.geometry import Polygon
pull.J['contrib']=("Historic/MapServer/10",["CONTRIBUTING"],True,1000)
def fetch(path,where="1=1"):
  return pull.get(pull.B+path+"/query",dict(where=where,outFields="*",returnGeometry="true",outSR=26985,geometryPrecision=1,f="json"))['features']
def city():
  L=max((r for f in fetch("Historic/MapServer/7") for r in f['geometry']['rings']),key=lambda r:Polygon(r).area)
  P=Polygon(L).simplify(5); R=[[round(x),round(y)] for x,y in list(P.exterior.coords)[:-1]]
  M=[[round(f['geometry']['x']),round(f['geometry']['y'])] for f in fetch("Transportation_Rail_Bus_WebMercator/MapServer/52")]
  return R,M
if __name__=="__main__":
  m=sys.argv[1]
  if m=="contrib": pull.run("contrib")
  else:
    R,M=city(); c=json.load(open("site/city.json"))
    if m=="city": c['lenfant'],c['metro']=R,M; json.dump(c,open("site/city.json","w"),separators=(",",":")); print(len(R),len(M))
    else:
      a,b=Polygon(R),Polygon(c['lenfant']); print("lenfant overlap",round(a.intersection(b).area/a.union(b).area,4),"points",len(R),len(b.exterior.coords)-1)
      far=[min(((p[0]-q[0])**2+(p[1]-q[1])**2)**.5 for q in M) for p in c['metro']]; print("metro",len(c['metro']),"in map,",len(M),"in layer, worst distance m",round(max(far)))
