"""Lists lots on a built block that could take a new building: empty or lightly built, not contributing to a historic district."""
import sys; sys.path.insert(0,'blk')
from cfg import *
import numpy as np
from shapely.geometry import Polygon
D=json.load(open(OUT+'/block.json')); R=[]
for i,l in enumerate(D['lots']):
  r=np.array(l['r']).reshape(-1,2); P=Polygon(r).buffer(0); c=P.centroid
  if np.hypot(c.x,c.y)>110 or l['c'] or not l['a'] or l['sf']<1500: continue
  F=sum(float(np.hypot(*(r[(k+1)%len(r)]-r[k]))) for k in range(len(r)) if k<len(l['e']) and l['e'][k]>20)
  if F<4.8: continue
  b=[h for h in D['b'] if h['l']==i and not h['s']]; A=sum(abs(Polygon(np.array(p['r']).reshape(-1,2)).area) for h in b for p in h['p'])
  R.append((A/P.area,l['a'],l['z'],l['sf'],round(F*3.281),'empty' if not b else f'{A/P.area:.0%} built, {max([p["h"] for h in b for p in h["p"]]+[max(h["rt"][2::3]) for h in b if h.get("rt")])*3.281:.0f} ft to the top',round(c.x),round(c.y)))
print('share built / address / zone / lot sq ft / street feet / now / position'); [print(*q[1:],sep=' | ') for q in sorted(R)[:24]]
