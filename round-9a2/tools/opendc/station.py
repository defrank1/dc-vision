"""Where a Bikeshare row stands in a plain square: Open DC's reading of the aerial photo where it has one, else a rule. Positions in Open DC's frame."""
import json,math,numpy as np
from shapely.geometry import Point,LineString,box
from shapely.affinity import rotate
CABI=[]
def open_dc(src): CABI[:]=json.loads((src/'public/data/cabi.json').read_text())
def measured(x,z):
    q=min(CABI,key=lambda q:math.hypot(q[0]-x,q[1]-z),default=None)
    if not q or math.hypot(q[0]-x,q[1]-z)>25: return None
    x,z,_,_,yaw,k,two,road,conf,end,_,skip=q; return ('as Open DC measured it',x,z,yaw,k,bool(two),end,None if not isinstance(road,list) else (1 if road[0]>=road[1] else -1),tuple(skip))
def rule(x,z,n,pr,lane,solid):
    """along the nearest curb: in the roadway if the District's point is in it, else on the sidewalk with the bikes toward the street"""
    p=Point(x,z); K=[(g.boundary.distance(p),i) for i in lane.query(p,predicate='dwithin',distance=22) for g in[lane.geometries[i]]]
    if not K: return None
    d,i=min(K); g=lane.geometries[i]; c=g.boundary; inn=len(lane.query(p,predicate='intersects'))>0 and not len(pr.TR['isl'].query(p,predicate='intersects')); near=[q for q in solid if abs(q[0]-x)<45 and abs(q[1]-z)<45]
    lines=[c] if c.geom_type=='LineString' else list(c.geoms); ln=min(lines,key=lambda l:l.distance(p)); m0=ln.project(p)
    for size in(n,max(7,n*2//3)):
        L=size*.762+2.4; best=None
        for s in sorted(range(-28,29),key=abs):
            m=m0+s*1.; a,b=ln.interpolate((m-L/2)%ln.length),ln.interpolate((m+L/2)%ln.length); w=math.hypot(b.x-a.x,b.y-a.y)
            if w<L*.985: continue                       # the curb turns here
            u=((b.x-a.x)/w,(b.y-a.y)/w); k=ln.interpolate(m%ln.length); v=(-u[1],u[0])                                     # v: off the roadway
            if g.contains(Point(k.x+v[0]*.5,k.y+v[1]*.5)): v=(-v[0],-v[1])
            o=-1.15 if inn else 1.75; q=(k.x+v[0]*o,k.y+v[1]*o); f=rotate(box(q[0]-L/2,q[1]-1.05,q[0]+L/2,q[1]+1.05),math.degrees(math.atan2(u[1],u[0])),origin=q)
            if not inn and (len(lane.query(f,predicate='intersects')) or len(pr.TR['bld'].query(f,predicate='intersects'))): continue
            if inn and f.difference(g.buffer(.3)).area>.4: continue
            hits=sum(f.distance(Point(t))<.35 for t in near)
            if hits: continue
            best=(q,v); break
        if best:
            (qx,qz),v=best; y=math.atan2(-v[0],-v[1]); return ('by rule',qx,qz,y,size,False,1,1 if inn else None)
    return None
