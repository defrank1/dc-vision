"""Every Metro entrance in the open air: Open DC's readings inside its area, those in places.py, and the eleven below, read off the District's 2025 aerial photo.
python3 -I metro_city.py OPENDC_DIR CITY_DIR MAP_TILES_DIR   -> CITY_DIR/metro.json: entrances, lifts, and the map's buildings that are really canopies or lifts
Read off the photo: outline and direction of each canopy, name posts. Guessed: which end is open where the name post is not clear, how many escalators, which way they run, which way lifts face.
Not drawn: entrances inside buildings, and stations entered at ground level (Brookland, Rhode Island Avenue, Takoma, Fort Totten, Deanwood, Minnesota Avenue, Anacostia)."""
import sys,json,math; from pathlib import Path
import transit; from places import PLACES
from shapely.geometry import Polygon,Point,box; from shapely.affinity import rotate
def can(station,exit,F,B,W,lines,st,n=2,a=4.5,pit=14,pyl=(3.6,7),**k):
    """F, B: middle of the open end and of the far end of the canopy, E,N; W its width"""
    L=math.dist(F,B); u=((F[0]-B[0])/L,(F[1]-B[1])/L); e=(F[0]-u[0]*a,F[1]-u[1]*a); w,l={2:(4.4,'du'),3:(6.2,'ddu')}[n]
    return transit.entrance(e[0]-399000,138000-e[1],math.atan2(u[0],-u[1]),station=station,exit=exit,kind='canopy',style='canopy',w=w,len=min(pit,L-a-1.5),n=n,lanes=l,lines=lines,st=st,can=[a,round(L,1),W,0,5.5,5.3,4.2],pyl=list(pyl),**k)
CH=dict(name='Columbia Heights Station'); GA=dict(name='Georgia Ave-Petworth Station')
OURS=lambda:[
 can('Columbia Heights','14th and Irving St, east',(397188,140103.4),(397188,140121.4),9.2,'YG','GY',pyl=(0,7)),
 can('Columbia Heights','14th and Irving St, west',(397147.3,140081),(397124.2,140080.5),12,'YG','GY',3,pyl=(5,8)),
 can('Congress Heights','Alabama Ave, north',(401058.9,130852),(401061.5,130834.6),10,'G','G',pyl=(4,9)),
 can('Congress Heights','Alabama Ave, south',(401071,130769.4),(401076.6,130753.2),9.8,'G','G',pyl=(3,8)),
 can('Stadium-Armory','19th St and Independence Ave',(401987.6,135621.3),(401987.6,135596.9),12.2,'OSB','OBS',3,pyl=(6,4)),
 can('Stadium-Armory','19th and C St',(401990,135303.5),(401990,135326.6),9.3,'OSB','OBS',3,pyl=(0,6)),
 can('Van Ness-UDC','Connecticut Ave, east',(394488.1,141861.6),(394494.8,141847),7.3,'R','R',a=3.5,pit=9.5,pyl=(-1,8)),
 can('Van Ness-UDC','Connecticut Ave, west',(394449.3,141852.6),(394454.7,141838.5),7,'R','R',a=3.5,pit=9.5,pyl=(1,8)),
 can('Georgia Ave-Petworth','Georgia Ave and New Hampshire Ave',(397900,140997.5),(397908.1,141014),9,'YG','GY',pyl=(-3,7)),
 can('Benning Road','Benning Rd and East Capitol St',(405434.8,135834.4),(405419.8,135844.8),11.4,'SB','BS',3,pyl=(5,7)),
 transit.entrance(401284.75-399000,138000-134771.7,0,station='Potomac Ave',exit='14th St and Potomac Ave',kind='open',style='open',w=7.5,len=13.6,n=3,lanes='sddu',lines='OSB',st='OBS',pyl=[-.4,8.6])]
LIFTS=('VAN NESS','GEORGIA AVE','COLUMBIA HEIGHTS','CONGRESS','POTOMAC','STADIUM')
if __name__=='__main__':
    SRC,C,TILES=map(Path,sys.argv[1:4]); J=json.loads((SRC/'public/data/metro_entrances.json').read_text()); DX,DZ=396943-399000,138000-135739; M=[]; L=[]
    for p in PLACES.values(): m,x=p['transit'](); M+=m; L+=[q for q in x if q[0]=='lift']
    M+=OURS(); far=lambda S,x,z,r:all(math.hypot(x-q[0],z-q[1])>r for q in S)
    for e in J['entrances']:
        if e['kind']!='portal' and far([(q['x'],q['z']) for q in M],e['x']+DX,e['z']+DZ,12): M.append(transit.entrance(e['x']+DX,e['z']+DZ,e['yaw'],**{k:v for k,v in e.items() if k not in('x','y','z','yaw')}))
    put=lambda x,z,w:far([(q[1],q[3]) for q in L],x,z,12) and L.append(['lift',round(x,3),.16,round(z,3),round(w,3),1,1,[0]*4,''])
    for e in J['elevators']: put(e['x']+DX,e['z']+DZ,-2.1619 if e['station']=='Dupont Circle' else e.get('yaw') or 0)
    for p in(C/'raw/metro').iterdir():
        for f in json.loads(p.read_text()):
            if 'ELEVATOR' in f['a']['NAME'] and f['a']['NAME'].startswith(LIFTS): put(f['g']['x']-399000,138000-f['g']['y'],0)
    A=[]    # ground each one covers, to find what the map drew there instead
    for m in M:
        e=m['e']; c=e.get('can'); w=(c[2] if c else e['w'])/2+.3; z1,z0=(c[0],c[0]-c[1]) if c else(0,-e['len']); A.append(rotate(box(m['x']-w,m['z']+z0,m['x']+w,m['z']+z1),-math.degrees(m['yaw']),origin=(m['x'],m['z'])))
    A+=[Point(q[1],q[3]).buffer(2) for q in L]; hide=[]
    for f in sorted(TILES.glob('*_*.json')):
        i,j=map(int,f.stem.split('_')); X,Z=i*1500-399000,138000-j*1500; near=[a for a in A if X-60<a.centroid.x<X+1560 and Z-1560<a.centroid.y<Z+60]
        if not near: continue
        for k,b in enumerate(json.loads(f.read_text())['b']):
            x=y=0; r=[]
            for q in range(0,len(b[3]),2): x+=b[3][q]; y+=b[3][q+1]; r.append((X+x/10,Z-y/10))
            g=Polygon(r).buffer(0)
            if 1<g.area<400:
                o=max(a.intersection(g).area for a in near)/g.area
                if o>.5: hide.append([f.stem,k]); print('hide',f.stem,k,'area',round(g.area),'height',b[1]/10,'covered',round(o,2))
                elif o>.02: print('  left',f.stem,k,'area',round(g.area),'covered',round(o,2))
    (C/'metro.json').write_text(json.dumps(dict(metro=M,lifts=L,hide=hide))); print(len(M),'entrances',len(L),'lifts',len(hide),'hidden')
