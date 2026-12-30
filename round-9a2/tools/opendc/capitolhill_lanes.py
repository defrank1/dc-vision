"""Pennsylvania Avenue SE between 7th and 8th Streets, at Eastern Market Metro: red bus lanes, raised bike lanes and letters, read off the District's 2025 orthophoto to about 0.3 m.
Our own measured lines and crosswalks match the photo on this block and stay. Eastbound sheet: s runs with traffic from (400345.6,135183.2). Westbound sheet: s runs with traffic too, t is still meters to the driver's left.
Under cars or trees, and so by rule: the west end of the westbound bike lane. The raised bike lane is drawn flat."""
import math
from sheet import Sheet,G
RED,CON,PINK=10,11,12; A=(400345.6,135183.2); U=(.8836,-.4683)
at=lambda s,t:(A[0]+U[0]*s-U[1]*t,A[1]+U[1]*s+U[0]*t)
ABC=dict(O=[(0,-.2),(0,.2),(1,.2),(1,-.2),(0,-.2)],N=[(0,.2),(1,.2),(0,-.2),(1,-.2)],L=[(1,.2),(0,.2),(0,-.18)],B=[(0,.2),(1,.2),(1,-.12),(.55,-.12),(.5,.2),(.5,-.2),(0,-.2),(0,.2)],U=[(1,.2),(0,.15),(0,-.15),(1,-.2)],S=[(.9,-.2),(1,.2),(.55,.2),(.45,-.2),(0,-.2),(.1,.2)])
def word(o,w,s,t,h=2.4):
    for i,c in enumerate(w):
        m=(len(w)-1)/2-i
        for P in([(0,0),(.5,0),(1,.2)],[(.5,0),(1,-.2)]) if c=='Y' else [ABC[c]]: Q=[(s+(a-.5)*h,t+.6*m+b*.95) for a,b in P]; [o.line(a,b,.13) for a,b in zip(Q,Q[1:])]
def right(o,s,t): o.line((s-1.2,t+.5),(s+.1,t+.5),.22); o.curve((s,t+.5),(s+.45,t+.33),(s+.65,t-.15),w=.22); o.poly([(s+.1,t-.1),(s+1.25,t-.1),(s+.65,t-1.)])
box=lambda o,s0,s1,t0,t1,k:o.poly([(s0,t0),(s1,t0),(s1,t1),(s0,t1)],k)
def bed(o,s0,s1,in_,out,pink,first,step,skip=()):         # raised bike lane: concrete, a pink strip on the traffic side, green blocks
    box(o,s0,s1,in_,out,CON); box(o,s0+3.2,s1-3.2,in_-.12,pink,PINK); s=first; i=0
    while s<s1-.3:
        if i not in skip: box(o,s,s+.68,pink-.1,out+.22,G)
        s+=step; i+=1
def divider(o,S,t,w=.42): [box(o,a,b,t-w/2,t+w/2,CON) for a,b in S]
def all_():
    o=Sheet(A,at(100,0)); w=Sheet(at(85,25),at(-15,25))
    o.poly([(-1.7,-.42),(47,-.25),(47,-3.3),(-.4,-3.3)],RED)
    for a,b in((49.8,52.6),(55.6,58.6),(61.6,64.6),(67.5,70.6),(73.6,76.6),(79.6,82.4)): box(o,a,b,-.2,-3.05,RED)
    word(o,'BUS',.9,-1.95); word(o,'ONLY',5.7,-1.95); word(o,'ONLY',65.9,-1.55); right(o,53.7,-1.3); right(o,77.6,-1.0)
    o.along(-3.6,(0,10)); o.along(-4.55,(0,1.5),(6.5,10)); o.bike(4.6,-5.1,arrow=0); bed(o,11.2,53.5,-3.45,-5.6,-4.15,11.4,1.52,(23,24,25))
    [box(o,46.9,49.1,t-.09,t+.09,0) for t in(-4.4,-4.8,-5.2)]
    o.along(-3.15,(55.2,85.4)); o.along(-4.2,(54.3,86)); divider(o,((57.3,59.8),(63.1,65.6),(69.4,71.9),(75.7,78.2),(81.2,83.6)),-3.7); o.bike(78,-4.75,arrow=0); o.arrow(81.5,-4.72)
    # westbound: s=85-s of the photo strip, t=25-t
    w.poly([(11.2,-.2),(82.5,-.2),(82.5,-3.0),(12.3,-3.0)],RED); box(w,84,86.6,-.2,-2.7,RED); box(w,90,93,-.2,-2.7,RED)
    word(w,'BUS',13.1,-1.75); word(w,'ONLY',18,-1.75); word(w,'BUS',75.7,-1.45); right(w,85.1,-.9); right(w,91.2,-.9)
    bed(w,13.8,46.4,-3.15,-4.95,-4.05,14.,1.53,(16,17,18)); [box(w,40.3,42.3,t-.09,t+.09,0) for t in(-4.2,-4.5,-4.8)]
    w.along(-3.1,(47,95)); w.along(-3.85,(47.6,97)); divider(w,((54.9,57.3),(61.3,63.7),(66.7,69.1),(73.1,75.6)),-3.47); w.bike(55,-4.6,arrow=0); w.arrow(58.6,-4.5); w.arrow(97.3,-4.3)
    return [o,w]
