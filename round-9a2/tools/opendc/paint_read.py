"""Green bike lane paint and red bus lanes, found by color in the aerial photo: python3 -I paint_read.py CITY_DIR [SQUARE i_j ...]   -> CITY_DIR/paint.json: [kind, [E,N ...] ring]
Only on roadway (District planimetrics), only beside streets recorded with a bike or bus lane, and only patches with a painted shape. Paint in deep shade, under trees or under parked cars is missed, never guessed.
Needs numpy, opencv-python-headless, shapely."""
import sys,json,math,numpy as np,cv2; from pathlib import Path; from concurrent.futures import ProcessPoolExecutor
from shapely.geometry import Polygon,LineString,box; from shapely.strtree import STRtree
C=Path(sys.argv[1]); P=C/'paint'; S=8; DONE=[(395920,137765,396944,138533),(392850,141900,393350,142600),(400050,134900,400650,135450)]   # read by hand already
def near(k,b):
    E,N,F,M=b; o=[]
    for i in range(E//1000,(F-1)//1000+1):
        for j in range(N//1000,(M-1)//1000+1):
            f=C/'cut'/f'{i}_{j}.json'
            if f.exists(): o+=json.loads(f.read_text())[k]
    return o
NOT=[(398822,137160),(397168,140759),(401969,136104),(394242,141099),(397609,138141),(396996,138185),(397857,141745),(401675,134916),(401977,135837),(399647,134244)]   # seen by eye to be trees or green vehicles
def lanes(m,E,N):
    """Red lanes: walk each bus street a meter at a time and keep a strip across it that is red along most of 14 m. Joined over gaps up to 30 m (parked cars, tree shade), so its ends are measured and its middle can be inferred."""
    o=[]
    for f in WAYS:
        a=f['attributes']
        if not(a['BUSLANE_INBOUND'] or a['BUSLANE_OUTBOUND']): continue
        W=(a['TOTALCROSSSECTIONWIDTH'] or 40)*.3048/2+2.5; T=np.arange(-W,W,.125)
        for p in f['geometry']['paths']:
            l=LineString([q[:2] for q in p]); n=int(l.length)
            if n<14: continue
            X=np.array([l.interpolate(i+.5).coords[0] for i in range(n)]); D=np.array([np.subtract(l.interpolate(min(i+3,l.length)).coords[0],l.interpolate(max(i-3,0)).coords[0]) for i in range(n)]); D/=np.hypot(*D.T)[:,None]+1e-9
            Q=X[:,None]+np.stack([-D[:,1],D[:,0]],1)[:,None]*T[None,:,None]; u=((Q[...,0]-E)*S).astype(int); v=((N+200-Q[...,1])*S).astype(int); ok=(u>=0)&(v>=0)&(u<1600)&(v<1600)
            r=np.where(ok,m[v.clip(0,1599),u.clip(0,1599)],0).astype(float); K=np.ones(14)/14; r=np.apply_along_axis(lambda c:np.convolve(c,K,'same'),0,r) if n>=14 else r
            runs=[]
            for i in range(n):
                on=np.flatnonzero(np.diff(np.r_[0,r[i]>.5,0])); 
                for b,e in zip(on[::2],on[1::2]):
                    if not 2.2<(e-b)*.125<4.6: continue
                    c=T[b]+(e-b)*.0625
                    for q in runs:
                        if abs(q[-1][1]-c)<.6 and 0<i-q[-1][0]<30: q.append((i,c,(e-b)*.125)); break
                    else: runs.append([(i,c,(e-b)*.125)])
            for q in runs:
                if len(q)<10: continue
                s=[k[0] for k in q]; C=np.interp(range(s[0],s[-1]+1),s,[k[1] for k in q]); h=float(np.median([k[2] for k in q]))/2; I=sorted({*range(s[0],s[-1]+1,8),s[-1]}); c=lambda i:float(np.mean(C[max(0,i-s[0]-6):i-s[0]+7]))
                P=lambda i,t:(round(float(X[i][0]-D[i][1]*t),2),round(float(X[i][1]+D[i][0]*t),2))
                o.append([10,[P(i,c(i)+h) for i in I]+[P(i,c(i)-h) for i in I[::-1]],round(len(q)/(s[-1]-s[0]+1),2)])
    return o
def one(t):
    i,j=t; E,N=i*200,j*200; im=cv2.imread(str(P/f'{i}_{j}.jpg'))
    if im is None: return []
    px=lambda r:np.array([[(x-E)*S,(N+200-y)*S] for x,y,*_ in r]).round().astype(np.int32); road=np.zeros(im.shape[:2],np.uint8); isl=road.copy(); green=road.copy(); red=road.copy()
    for f in near('road',(E,N,E+200,N+200)):
        d=f['a']['DESCRIPTION'] or ''
        if d.startswith('Hidden') or not f['g']: continue
        r=f['g']['rings']; a=np.array(r[0]); 
        if a[:,0].max()<E or a[:,0].min()>E+200 or a[:,1].max()<N or a[:,1].min()>N+200: continue
        m=np.zeros_like(road); cv2.fillPoly(m,[px(q) for q in r],1); (isl if 'Island' in d else road)[m>0]=1
    road[isl>0]=0; road=cv2.erode(road,np.ones((3,3),np.uint8))
    for f in WAYS:
        a=f['attributes']; w=((a['TOTALCROSSSECTIONWIDTH'] or 40)*.3048/2+2.5); bus=a['BUSLANE_INBOUND'] or a['BUSLANE_OUTBOUND']
        for p in f['geometry']['paths']:
            q=np.array(p)[:,:2]
            if q[:,0].max()<E-30 or q[:,0].min()>E+230 or q[:,1].max()<N-30 or q[:,1].min()>N+230: continue
            z=[px(q)]; cv2.polylines(green,z,False,1,int(2*w*S))
            if bus: cv2.polylines(red,z,False,1,int(2*w*S))
    B,G,R=[cv2.GaussianBlur(c,(3,3),0).astype(np.float32) for c in cv2.split(im)]; o=[]
    for kind,M,mask in((2,((G>R*1.13)&(G>B*1.10)|(G>R*1.22)&(G>B*1.03)&(G-R>22))&(G>38)&(G-np.maximum(R,B)>9),road&green),(10,(R>B*1.10)&(R>G*1.18)&(R>55)&(R<235)&(np.abs(G-B)<.14*R+6),road&red)):
        m=(M&(mask>0)).astype(np.uint8); k=np.ones((3,3),np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,k)
        m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
        if kind==10: o+=lanes(m,E,N); continue
        big=np.zeros_like(m)                                                          # boxes and long lanes: heal symbols, twigs and hairline shadows. Dashes stay apart
        for c in cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0]:
            if cv2.contourArea(c)>4*S*S: cv2.drawContours(big,[c],-1,1,-1)
        big=cv2.morphologyEx(cv2.morphologyEx(big,cv2.MORPH_CLOSE,np.ones((13,13),np.uint8)),cv2.MORPH_OPEN,np.ones((7,7),np.uint8)); m[big>0]=1
        for c in cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0]:
            a=cv2.contourArea(c)/S/S
            if a<(.45 if kind==2 else 25): continue
            (cx,cy),(w,h),an=cv2.minAreaRect(c); w,h=sorted((w/S,h/S)); fill=a/max(w*h,.01)
            if kind==2 and (w<.35 or fill<.55 and a<6 or fill<.15): continue
            q=cv2.boxPoints(cv2.minAreaRect(c)) if fill>.72 or a<3.5 and fill>.5 else cv2.approxPolyDP(c,.18*S,True)[:,0]
            if len(q)>2: o.append([kind,[(round(float(x)/S+E,2),round(N+200-float(y)/S,2)) for x,y in q],round(fill,2)])
    return o
WAYS=json.loads((P/'ways.json').read_text())
if __name__=='__main__':
    L=[tuple(map(int,a.split('_'))) for a in sys.argv[2:]] or json.loads((P/'crops.json').read_text()); O=[]
    with ProcessPoolExecutor(4) as X:
        for r in X.map(one,L,chunksize=8): O+=r
    g=[Polygon(q[1]).centroid for q in O]; T=STRtree(g); O=[q for q,c in zip(O,g) if q[0]!=2 or not any(math.dist(c.coords[0],n)<4 for n in NOT) and (Polygon(q[1]).area>4 or q[2]>.8 or len(T.query(c.buffer(9),'intersects'))>1)]   # a small lone ragged patch is a tree. The larger lone ones were all looked at
    O=[q for q in O if not any(a<=q[1][0][0]<=c and b<=q[1][0][1]<=d for a,b,c,d in DONE)] if len(sys.argv)<3 else O
    (C/('paint.json' if len(sys.argv)<3 else 'paint-test.json')).write_text(json.dumps(O)); ar=lambda k:sum(Polygon(q[1]).area for q in O if q[0]==k); print('green',sum(q[0]==2 for q in O),round(ar(2)),'m2; red',sum(q[0]==10 for q in O),round(ar(10)),'m2')
