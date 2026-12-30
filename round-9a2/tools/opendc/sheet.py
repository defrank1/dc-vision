"""Drawing paint along a street. A Sheet lies on a straight line from A to B (E,N): s runs along it in meters, t is meters to the left of it.
Everything becomes triangles in E,N with a kind: 0 white, 1 yellow, 2 green, 3 to 9 the colors of the 17th Street rainbow."""
import math
W,Y,G=0,1,2
class Sheet:
    def __init__(o,A,B): o.A=A; L=math.dist(A,B); o.L=L; o.u=((B[0]-A[0])/L,(B[1]-A[1])/L); o.T=[]; o.P=[]; o.M=[]
    def at(o,s,t): return (o.A[0]+o.u[0]*s-o.u[1]*t,o.A[1]+o.u[1]*s+o.u[0]*t)
    def poly(o,P,k=W): Q=[o.at(*p) for p in P]; o.T+=[((Q[0],Q[i],Q[i+1]),k) for i in range(1,len(Q)-1)]
    def line(o,a,b,w=.14,k=W):
        dx,dy=b[0]-a[0],b[1]-a[1]; l=math.hypot(dx,dy) or 1; x,y=-dy/l*w/2,dx/l*w/2; o.poly([(a[0]+x,a[1]+y),(b[0]+x,b[1]+y),(b[0]-x,b[1]-y),(a[0]-x,a[1]-y)],k)
    def along(o,t,*spans,w=.14,k=W):                      # t may be a pair: its value at the start and end of the whole sheet
        f=(lambda s:t) if not isinstance(t,tuple) else (lambda s:t[0]+(t[1]-t[0])*s/o.L)
        for a,b in spans:
            m=max(1,int((b-a)//15)); [o.line((a+(b-a)*i/m,f(a+(b-a)*i/m)),(a+(b-a)*(i+1)/m,f(a+(b-a)*(i+1)/m)),w,k) for i in range(m)]
    def dots(o,t,a,b,step=1.83,on=.61,w=.14,k=W):
        while a<b-on/2: o.line((a,t),(a+on,t),w,k); a+=step
    def curve(o,*P,w=.14,n=9):                            # a smooth line through three points
        (x0,y0),(x1,y1),(x2,y2)=P; cx,cy=2*x1-(x0+x2)/2,2*y1-(y0+y2)/2; q=[((1-u)**2*x0+2*u*(1-u)*cx+u*u*x2,(1-u)**2*y0+2*u*(1-u)*cy+u*u*y2) for u in[i/n for i in range(n+1)]]; [o.line(a,b,w) for a,b in zip(q,q[1:])]
    def cross(o,t,*S,w=.14): [o.line((s,t[0]),(s,t[1]),w) for s in S]
    def blocks(o,t0,t1,a,step,n,ends=1,w=.62):            # green blocks across a junction, a white dash at each end
        for i in range(n):
            s=a+step*i; m,h=(t0+t1)/2,abs(t1-t0)/2; o.poly([(s-w/2,m-h+.2*ends),(s+w/2,m-h+.2*ends),(s+w/2,m+h-.2*ends),(s-w/2,m+h-.2*ends)],G)
            if ends: [o.line((s-w/2,m+e*(h-.08)),(s+w/2,m+e*(h-.08)),.16) for e in(-1,1)]
    def buffer(o,t0,t1,a,b,step=4.75,lean=1.,posts=True,first=None): # striped buffer: slashes from t0 to t1, a dash between them, a post in each gap
        s=a+1. if first is None else first
        while s<b-.3: 
            o.line((s,t0),(s+lean,t1),.13)
            if s+3.6<b: o.line((s+1.5,(t0+t1)/2),(s+3.7,(t0+t1)/2),.1)
            if posts: o.P.append(o.at(s+.5,(t0+t1)/2))
            s+=step
    def bike(o,s,t,back=False,arrow=1,size=1.):           # shapes after Open DC's federal bicycle symbol (MIT); back: rides against s
        d=-1 if back else 1; f=lambda x,y:(s+y*d*size,t-x*d*size)
        for x in(-.33,.33):
            R=[(x+math.cos(i*math.pi/6)*.27,math.sin(i*math.pi/6)*.36-.45) for i in range(13)]; I=[(x+math.cos(i*math.pi/6)*.17,math.sin(i*math.pi/6)*.25-.45) for i in range(13)]; [o.poly([f(*I[i]),f(*R[i]),f(*R[i+1]),f(*I[i+1])]) for i in range(12)]
        for p,q,w in(((-.33,-.45),(-.12,.1),.1),((-.12,.1),(.26,.08),.1),((-.05,-.42),(.26,.1),.1),((.33,-.45),(.22,.28),.1),((-.14,.2),(.08,.72),.24),((.06,.68),(.27,.32),.12),((-.12,.2),(.1,-.05),.16),((.1,-.05),(-.03,-.4),.14)): o.line(f(*p),f(*q),w)
        o.poly([f(.13+math.cos(i*.9)*.12,.92+math.sin(i*.9)*.17) for i in range(7)])
        if arrow: o.arrow(s+3.*d*size,t,back)
    def arrow(o,s,t,back=False): d=-1 if back else 1; o.line((s,t),(s+1.1*d,t),.15); o.poly([(s+1.05*d,t-.27),(s+1.05*d,t+.27),(s+1.95*d,t)])
    def mask(o,s0,s1,t0,t1): o.M.append([o.at(s0,t0),o.at(s1,t0),o.at(s1,t1),o.at(s0,t1)])   # our own markings step aside inside
def save(out,box,sheets,extra=(),holes=()):               # paint.bin and bikes.png for one area; box in E,N; extra: triangles drawn elsewhere; holes: more places where our own markings step aside
    import numpy as np; from PIL import Image,ImageDraw
    T=list(extra)+[t for s in sheets for t in s.T]; V=np.array([[e-399000,138000-n] for t,_ in T for e,n in t],'f4').reshape(-1,2); K=np.array([k for _,k in T for _ in range(3)],'u1'); (out/'paint.bin').write_bytes(V.tobytes()+K.tobytes())
    im=Image.new('L',(int((box[2]-box[0])*2),int((box[3]-box[1])*2))); d=ImageDraw.Draw(im); [d.polygon([((e-box[0])*2,(box[3]-n)*2) for e,n in m],fill=255) for m in list(holes)+[m for s in sheets for m in s.M]]; im.convert('1').save(out/'bikes.png',optimize=True)
    print('paint triangles',len(T),{int(k):int((K==k).sum()//3) for k in set(K.tolist())}); return len(K)
