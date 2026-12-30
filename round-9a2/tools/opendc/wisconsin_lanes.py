"""Wisconsin Avenue at Albemarle Street and River Road: lines and letters our survey missed, read off the District's 2025 orthophoto to about 0.3 m.
Our own measured markings match the photo here and stay, except in the clear box north of the station crossing, where the photo shows no lane lines. In the first sheet s is E - 393000 and t is N - 142000."""
import math
from sheet import Sheet,Y
def word(o,s=0,t=0,h=2.4):                                # ONLY, read by the driver heading along s
    for i,P in enumerate((((0,-.2),(0,.2),(1,.2),(1,-.2),(0,-.2)),((0,.2),(1,.2),(0,-.2),(1,-.2)),((1,.2),(0,.2),(0,-.18)),((0,0),(.5,0),(1,.2),(.5,0),(1,-.2)))): Q=[(s+(a-.5)*h,t+.81-.54*i+b*.95) for a,b in P]; [o.line(a,b,.12) for a,b in zip(Q,Q[1:])]
def left(o,s=0,t=0): o.line((s-1.3,t-.4),(s+.25,t-.4),.2); o.curve((s+.2,t-.4),(s+.6,t-.27),(s+.75,t+.15),w=.2); o.poly([(s+.3,t+.1),(s+1.2,t+.1),(s+.75,t+.95)])
def all_():
    o=Sheet((393000,142000),(393100,142000)); L=o.line
    L((55.3,312.9),(63.9,316.5),.4); L((55.2,288.2),(65.,292.7),.4)
    for d in(-.12,.12): L((55.6+d,312.7),(64.3+d,292.7),.1,Y)
    L((42.9,327.4),(43.9,324.5)); L((46.2,327.7),(47.2,324.7))
    for a,b in(((39.2,376.9),(41.7,373.3)),((41.7,373.3),(42.5,370.6)),((42.5,370.6),(43.3,366.))): L(a,b,.2,Y)
    o.M.append([(393000+e,142000+n) for e,n in((54,287.2),(65.4,291.9),(67.6,294),(71,295.4),(76,287.4),(58.5,281))])
    S=[o]
    for (e,n),u,f in(((38.7,393.5),(-.125,.992),word),((40.1,384.3),(-.125,.992),left),((58.8,225.8),(1,0),word),((48.7,225.6),(1,0),left)): g=Sheet((393000+e,142000+n),(393000+e+u[0]*10,142000+n+u[1]*10)); f(g); S.append(g)
    return S
