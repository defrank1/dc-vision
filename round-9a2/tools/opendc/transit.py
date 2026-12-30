"""Capital Bikeshare stations and Metro entrances, as plain records for bake.mjs. Layout of a station after Open DC's src/models/props/cabi.js (MIT).
Where the rows and entrances stand was read off the District's 2025 aerial photo, or taken from Open DC's own reading at Dupont. Which docks hold a bike is made up: it changes by the hour."""
import math
P=.762
def hs(a,b): v=math.sin(a*12.9898+b*78.233)*43758.5453; return v-math.floor(v)
def bikeshare(x,z,yaw,n,two=False,end=1,street=None,skip=()):
    """x,z in our map; yaw: the bikes point this way (0 south, pi/2 east); n docks to a row; street: +1 or -1, the side of a station in the roadway that needs posts"""
    ax,az,dx,dz=math.cos(yaw),-math.sin(yaw),math.sin(yaw),math.cos(yaw); y=.055 if street else .16; O=[]
    put=lambda t,a,d,w:O.append([t,round(x+ax*a+dx*d,3),y,round(z+az*a+dz*d,3),round(w%(2*math.pi),4),1,1,[0]*4,''])
    full=.3+.4*hs(z,x)
    for sg in((1,-1) if two else (1,)):
        w=yaw if sg>0 else yaw+math.pi; o=.31*sg if two else 0; k=0; no=lambda q:(q if sg>0 else -1-q) in skip
        while k<n:
            m=4 if k+3<n and not any(no(k+i) for i in range(4)) else 1
            if m==4: put('dock4',(k+1.5-(n-1)/2)*P,o,w)
            for _ in range(m):
                if not no(k):
                    a=(k-(n-1)/2)*P
                    if m==1: put('dock',a,o,w)
                    h=hs((x+a)*3.1,z+sg)
                    if h<full: put('ebike' if hs(z,(x+a)*1.7+sg)<.36 else 'bike',a,o,w)
                k+=1
    e=1 if end else -1; put('cbkiosk',(n/2+.5)*P*e,0,yaw); put('cbmap',((n/2+1)*P+.42)*e,.28,math.atan2(ax*e,az*e))
    if street:
        L=n*P+1.2; m=max(1,round(L/3)); [put('flexpost',-L/2+L*i/m,2.15 if street>0 else -.75,yaw) for i in range(m+1)]
    return O
def entrance(x,z,yaw,wide=0,**e):
    """x,z: middle of the top edge; yaw: +z faces the rider. The rest is a row of Open DC's pipeline/metro_entrances.py, made flat"""
    e.update(x=0,y=0,z=0,yaw=0,pad=[[0]*3]*4,rim=[[0]*3]*7 if e.get('len') else None,nb=0)
    if e['style']=='bowl': e['ring']=[[0]*36]*3
    if e.get('pyl'): e['pyl']=[e['pyl'][0],e['pyl'][1],0,*e['pyl'][3:]]
    return dict(x=round(x,3),z=round(z,3),yaw=yaw,wide=wide,e=e)
