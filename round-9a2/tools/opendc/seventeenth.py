"""17th Street NW from P Street to just short of R Street, read by eye off the District's 2025 orthophoto (imagery.dcgis.dc.gov, Ortho_2025) at 2.5 cm a pixel, to about 0.2 m.
Coordinates here are E - 396000 and N - 138000. The street leans: every line running along it moves .0022 m east per meter north.
Seen on the photo: every line, hatch, bay, crossing, green block and most symbols. Hidden by shade, trees or parked cars and carried on from what shows next to them: parts of the bike lane's
east edge, a few hatches and blocks. NOT seen: the flexible posts. DDOT records the lane as protected; their spacing here is ours, one between each pair of slashes in the buffer."""
import math
W,Y,G=0,1,2; K=.0022
AREA=(644,-35,677,292.6)                                  # E0,N0,E1,N1: Open DC's paint inside is replaced
STRIP,LANE,BUF,BAY,WEST,KERB=665.9,664.12,663.25,660.75,657.4,655.6   # at N 138000: curb strip | bike lane | buffer | parking bay | travel lane | west parking | near the west curb
def trace():
    T=[]; P=[]                                            # triangles [(E,N)*3,kind], posts (E,N)
    def quad(a,b,c,d,k=W): T.extend([((a,b,c),k),((a,c,d),k)])
    def line(a,b,w=.14,k=W):
        dx,dy=b[0]-a[0],b[1]-a[1]; l=math.hypot(dx,dy); x,y=-dy/l*w/2,dx/l*w/2; quad((a[0]+x,a[1]+y),(b[0]+x,b[1]+y),(b[0]-x,b[1]-y),(a[0]-x,a[1]-y),k)
    L=lambda e,n:(e+K*n,n)
    def along(e,n0,n1,w=.14): 
        m=max(1,int((n1-n0)//12)); [line(L(e,n0+(n1-n0)*i/m),L(e,n0+(n1-n0)*(i+1)/m),w) for i in range(m)]
    def hatch(e1,e0,n0,n1,step,lean,w=.13):               # bars from the east edge e1 to the west edge e0, cut off at n0 and n1
        n=n0-abs(lean)+step*.5
        while n<n1+abs(lean):
            a,b=(e1,n),(e0,n+lean); t=[max(0,min(1,(v-n)/lean)) for v in (n0,n1)]; t0,t1=min(t),max(t)
            if t1-t0>.25: line(L(e1+(e0-e1)*t0,n+lean*t0),L(e1+(e0-e1)*t1,n+lean*t1),w)
            n+=step
    def east(n0,n1,t0,t1):                                # curb strip, bike lane, buffer and parking bay of one stretch; t0..t1 is the hatched end of the bay
        for e in(STRIP,LANE,BUF,BAY): along(e,n0,n1)
        hatch(668.1,STRIP,n0,n1,2.,1.5); hatch(LANE,BUF,n0,n1,4.6,-1.1); hatch(BUF,BAY,t0,t1,2.3,-2.)
        end=n1 if t0-n0<1 else n0; tail=t1 if t0-n0<1 else t0
        for a,b in((end,(668.1,STRIP)),(end,(LANE,BAY)),(tail,(BUF,BAY))): line(L(b[0],a),L(b[1],a))
        n=n0+2.9
        while n<n1-.8: P.append(L((LANE+BUF)/2,n)); n+=4.6
    def west(n0,n1,free=()):
        along(WEST,n0,n1); [line(L(WEST,n),L(KERB,n)) for n in(n0,n1)]
        for a,b in free: hatch(WEST,KERB,a,b,2.,1.6); line(L(WEST,b),L(KERB,b))
    def blocks(n0,n1,m):                                  # green blocks with a white dash at each end
        for i in range(m):
            n=n0+(n1-n0)*i/(m-1); a,b=L(LANE+.05,n),L(STRIP+.15,n); line((a[0]+.2,n),(b[0]-.2,n),.66,G); line(a,(a[0]+.17,n),.66); line((b[0]-.17,n),b,.66)
    def zebra17(n0,n1,e0=655.9,e1=667.6):                 # crossing of 17th Street: bars run along it
        s=K*n0; m=round((e1-e0-.62)/1.23); [line((e0+s+.31+(e1-e0-.62)*i/m,n0),(e0+s+.31+(e1-e0-.62)*i/m,n1),.62) for i in range(m+1)]
        [line((e0+s-.1,n),(e1+s+.2,n),.17) for n in(n0,n1)]
    def zebraX(e0,e1,n0,n1,step=1.23):                    # crossing of a side street
        m=round((n1-n0-.62)/step); [line((e0,n0+.31+(n1-n0-.62)*i/m),(e1,n0+.31+(n1-n0-.62)*i/m),.62) for i in range(m+1)]; [line((e,n0-.4),(e,n1+.4),.17) for e in(e0,e1)]
    def box(e0,e1,n0,n1): [line((e,n0),(e,n1),.17) for e in(e0,e1)]; [line((e0,n),(e1,n),.17) for n in(n0,n1)]
    def poly(P_,k=W): [T.append(((P_[0],P_[i],P_[i+1]),k)) for i in range(1,len(P_)-1)]
    def bike(e,n,a,arrow=0,chevron=0,s=1.05):             # a: heading, 0 north; shapes after Open DC's federal bicycle symbol (MIT)
        c,z=math.cos(a),math.sin(a); f=lambda x,y:(e+(x*c+y*z)*s,n+(-x*z+y*c)*s)
        for x in(-.33,.33):
            R=[(x+math.cos(i*math.pi/6)*.27,math.sin(i*math.pi/6)*.36-.45) for i in range(13)]; I=[(x+math.cos(i*math.pi/6)*.17,math.sin(i*math.pi/6)*.25-.45) for i in range(13)]; [quad(f(*I[i]),f(*R[i]),f(*R[i+1]),f(*I[i+1])) for i in range(12)]
        for p,q,w in(((-.33,-.45),(-.12,.1),.1),((-.12,.1),(.26,.08),.1),((-.05,-.42),(.26,.1),.1),((.33,-.45),(.22,.28),.1),((-.14,.2),(.08,.72),.24),((.06,.68),(.27,.32),.12),((-.12,.2),(.1,-.05),.16),((.1,-.05),(-.03,-.4),.14)): line(f(*p),f(*q),w)
        poly([f(.13+math.cos(i*.9)*.12,.92+math.sin(i*.9)*.17) for i in range(7)])
        if arrow: line(f(0,2.9),f(0,3.9),.15); poly([f(-.27,3.85),f(.27,3.85),f(0,4.75)])
        if chevron: [(line(f(-.5,y),f(0,y+.5),.16),line(f(.5,y),f(0,y+.5),.16)) for y in(1.55,2.0)]
    S=math.pi
    # --- P Street
    box(654.1,669.2,-30.2,-17.25); zebra17(-34.5,-30.3); zebra17(-17.2,-12.75); zebraX(669.3,673.8,-29,-18.6); zebraX(649.7,654,-29.3,-18.6); blocks(-28.4,-19.2,6)
    line((675.5,-23.),(675.5,-18.3),.35); line((647.6,-29.8),(647.6,-23.5),.35); [line((676.3,n),(677,n),.11,Y) for n in(-23.35,-23.1)]; [line((644,n),(647.4,n),.11,Y) for n in(-23.45,-23.2)]
    line((655.5,-11),(667.7,-11),.36)
    # --- P to Church
    east(-10.8,7.8,-10.8,-4.7); west(-9.4,15.3,[(-9.4,-1.7)]); blocks(9.4,25.7,10)
    east(27.05,50.3,48.,50.3)
    west(26.3,50.3,[(35.5,42.3)]); bike(665.1,43.5,0,1); bike(659.2,48.2,S,0,1); bike(659.1,-4.6,S,0,1); bike(665.05,-6.,0,1)
    # --- Church Street
    zebra17(50.4,54.8); box(654.6,669.1,54.9,63.3); zebra17(63.4,67.9); zebraX(669.2,673.8,55.8,61.7); zebraX(650.1,654.5,55.4,62.3); blocks(56.3,61.9,4)
    # --- Church to Q
    east(67.9,90.3,67.9,75.); west(67.9,131.1,[(67.9,96.)]); blocks(91.7,99.3,5)
    east(100.6,131.1,123.4,131.1)
    bike(665.2,71.2,0,1); bike(659.3,88.,S,0,1); bike(659.4,125.,S,0,1); bike(665.2,121.8,0,1)
    # --- Q Street, with the green waiting box on its west side
    zebra17(131.2,135.7); box(654.7,669.6,135.75,146.75); zebra17(146.9,151.4); zebraX(669.8,674.1,137.1,145.1); zebraX(650.1,654.6,137.1,145.1); blocks(136.3,145.2,6)
    line((646.4,137.),(646.4,145.4),3.6,G); line((648.35,137.),(648.35,145.5),.35); line((644.45,140.4),(644.45,145.4),.17); line((644.45,137.),(644.45,138.9),.17); bike(646.3,144.8,S/2,s=.95); bike(646.3,138.,S/2,s=.95)
    line((655.5,153.15),(667.4,153.15),.36)
    # --- Q to Corcoran
    east(153.3,181.4,153.3,160.8); west(153.4,179.2); blocks(182.7,190.5,5)
    east(191.5,214.6,207.,214.6)
    west(187.5,214.6); bike(659.5,168.6,S,0,1); bike(665.3,158.5,0,1); bike(659.6,206.5,S,0,1); bike(665.35,203.,0,1)
    # --- Corcoran Street
    zebra17(214.7,219.1); box(655.1,669.8,219.2,227.7); zebra17(227.8,232.2); zebraX(670,674.7,220.5,226.3); zebraX(650.6,655,220.6,226.3); blocks(220.7,226.2,4); line((648.7,220.3),(648.7,225.6),.4); line((655.5,233.9),(667.7,233.9),.36)
    # --- Corcoran to R
    east(234.1,254.7,234.1,240.3); west(234.1,248.6,[(240.3,245.)]); blocks(255.8,263.1,5)
    east(264.8,292.6,285.3,292.6)
    along(WEST,265,292.6); bike(659.6,239.6,S,0,1); bike(665.4,240.,0,1); bike(659.7,288.5,S,0,1); bike(665.5,277.,0,1)
    return T,P
