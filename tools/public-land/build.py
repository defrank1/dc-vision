# Builds site/simple/land.json: which lots are public open space or street space, and which lots only partly overlap it.
# Inputs: DC GIS National Parks, DC Parks, Reservations, District and Federal Land (ownership), Planimetrics 2023 roads, medians, islands and sidewalks.
import json,pickle,collections,math,numpy as np,shapely
from shapely import STRtree
from shapely.geometry import Polygon,LineString
from shapely.ops import unary_union
K,A,area,F=pickle.load(open('land/measure.pkl','rb')); P,src=pickle.load(open('land/geo.pkl','rb')); S='site/'; c=json.load(open(S+'city.json'))
STAY=__import__('re').compile(r'^(Educational|Public Service|Embassy|Recreational|Museums|Special Purpose \(Mem|Medical|Health Care)')
out={'park':[],'reserve':[],'way':[],'federal':[]}; clip={}; review=[]; note=collections.Counter()
def tree(names): G=np.array([g for n in names for g in src[n]],dtype=object); return G,STRtree(G)
Gp,Tp=tree(['nps','dcparks','resv']); Gw,Tw=tree(['island','road']); Ga,Ta=tree(['island','road','walk'])
Gr=np.array([Polygon(f['geometry']['rings'][0]).buffer(0) for f in json.load(open('land/rec.json')) if f.get('geometry')],dtype=object); Tr=STRtree(Gr); facts=[]
# Shown by hand to be public space, with the evidence. Kept short on purpose.
SEEN={'0473    1031':('way','Wharf promenade and the two walks to it: open, paved and in use in the 2025 aerial photo')}
def cover(p,G,T):
    q=T.query(p,predicate='intersects'); return shapely.intersection(p,unary_union(list(G[q]))) if len(q) else Polygon()
for i,k in enumerate(K):
    a=A[i]; p=P[i]
    if p.is_empty or area[i]<1: continue
    own=a['own']; pub=bool(own); vac=not a['b'] and not a['homes']; res=F['resv'][i]; prk=max(F['nps'][i],F['dcparks'][i])
    tp=cover(p,Gp,Tp).area/area[i] if max(res,prk)>0 else 0; way=F['island'][i]+F['road'][i]+F['walk'][i]
    occupied=a['homes']>0 or (a['b'] and not pub)     # homes, or a building that is not on public land: an old reservation line does not make it a park
    if way>.5 and vac: way=cover(p,Ga,Ta).area/area[i]
    if way>.5 and vac and tp<=.5: out['way'].append(k); continue
    if tp>.5 and not occupied:
        if pub or prk>.5: out['park' if prk>.5 else 'reserve'].append(k); continue
        if way>.5: out['way'].append(k); continue
        review.append((k,'private vacant lot inside an old reservation outline: left eligible'))
        continue
    if tp>.5: review.append((k,'homes or a private building inside a park or reservation outline: left eligible')); continue
    if own and own[0]=='fed' and vac and str(a['use']).startswith('Vacant'): out['federal'].append(k); review.append((k,'federal, vacant, unbuilt, not in a mapped park or street layer: kept free of proposals')); continue
    if own and own[0]=='dc' and vac:
        if a['ssl'] in SEEN: w,why=SEEN[a['ssl']]; out[w].append(k); facts.append(k); review.append((k,why)); continue
        rec=cover(p,Gr,Tr).area/area[i]
        if rec>.2: out['park'].append(k); facts.append(k); review.append((k,f'District land with a recorded recreation facility on {rec:.0%} of it: kept free of proposals')); continue
    if own and own[0]=='dc' and vac: review.append((k,'District land, vacant, not in a mapped park or street layer: left eligible'))
    if F['nps'][i]+F['dcparks'][i]+res+F['island'][i]+F['road'][i]<=.002: continue
    # partly inside: keep only the part of the lot outside, ignoring slivers under 1.5 m wide
    x=unary_union([cover(p,Gp,Tp),cover(p,Gw,Tw)]); x=x.buffer(-.75,join_style=2).buffer(.8,join_style=2).intersection(p)
    if x.area<8: continue
    q=p.difference(x).buffer(-1.5,join_style=2,mitre_limit=2).buffer(1.5,join_style=2,mitre_limit=2).intersection(p.difference(x)); parts=list(q.geoms) if hasattr(q,'geoms') else [q]; g=max((z for z in parts if z.geom_type=='Polygon'),key=lambda z:z.area,default=None)
    if g is None: out['way'].append(k); continue
    while g.interiors:   # a median or island in the middle: cut through it and keep the larger side
        h=Polygon(g.interiors[0]); X,Y=h.representative_point().coords[0]; b=g.bounds; best=None
        for cut in (Polygon([(b[0]-1,Y-.05),(b[2]+1,Y-.05),(b[2]+1,Y+.05),(b[0]-1,Y+.05)]),Polygon([(X-.05,b[1]-1),(X+.05,b[1]-1),(X+.05,b[3]+1),(X-.05,b[3]+1)])):
            w=g.difference(cut); w=max(w.geoms,key=lambda z:z.area) if hasattr(w,'geoms') else w
            if best is None or w.area>best.area: best=w
        if len(best.interiors)>=len(g.interiors): break
        g=best
    g=Polygon(g.exterior).simplify(.12).buffer(-1,join_style=2,mitre_limit=2).buffer(1,join_style=2,mitre_limit=2); g=shapely.set_precision(g,.1); g=max(g.geoms,key=lambda z:z.area) if hasattr(g,'geoms') and len(g.geoms) else g
    if g.is_empty or g.area<20: out['way'].append(k); continue
    r=shapely.get_coordinates(shapely.geometry.polygon.orient(g,1))[:-1]
    ti,n=divmod(k,100000); t=c['tiles'][ti]; gx,gy=t[0]*c['ts'],t[1]*c['ts']; d=D[ti] if (D:=globals().setdefault('DD',{})).get(ti) else D.setdefault(ti,json.load(open(f'{S}tiles/{t[0]}_{t[1]}.json'))); l=d['l'][n]
    O=np.cumsum(np.array(l[12]).reshape(-1,2),0)/10+[gx,gy]; E=[(LineString([O[j],O[(j+1)%len(O)]]),l[13][j]) for j in range(len(O))]; codes=[]
    for j in range(len(r)):
        a0,b0=r[j],r[(j+1)%len(r)]; m=(a0+b0)/2; v=b0-a0; L=math.hypot(*v) or 1; pt=shapely.Point(m); e,code=min(E,key=lambda z:z[0].distance(pt))
        if e.distance(pt)>.25:
            code=0; mid=shapely.Point(m+np.array([v[1],-v[0]])/L*.6)
            if F['road'][i]>0 and any(g_.contains(mid) for g_ in Gw[Tw.query(mid,predicate='intersects')]):   # it faces the roadway that was cut away: inherit a parallel street edge
                for z,cc in E:
                    w=np.diff(shapely.get_coordinates(z),axis=0)[0]; lw=math.hypot(*w) or 1
                    if cc>=10 and abs(w@v)/L/lw>.9 and z.distance(pt)<25: code=max(code,cc)
        codes.append(int(code))
    clip[k]=[[int(round(z*10)) for q_ in r-[gx,gy] for z in q_],codes,int(round(g.area*10.7639)),'park' if cover(p,Gp,Tp).area>cover(p,Gw,Tw).area else 'way']
data={'layout':[[t[0],t[1]] for t in c['tiles']],'source':'DC GIS: National Parks, DC Parks, Reservations, District Land, Federal Land, Planimetrics 2023 with its recreation features. Downloaded December 23 and 27, 2026','stay':out,'clip':clip}
json.dump(data,open(S+'simple/land.json','w'),separators=(',',':'))
import csv,os; print({n:len(v) for n,v in out.items()},'partly',len(clip),os.path.getsize(S+'simple/land.json'),collections.Counter(r[1] for r in review))
w=csv.writer(open('land/review.csv','w')); w.writerow(['Lot key','SSL','Address','Zone','Use','Owner type','Sq ft','Decision'])
ix={k:i for i,k in enumerate(K)}
for k,why in review: a=A[ix[k]]; w.writerow([k,a['ssl'],a['adr'],a['zone'],a['use'],{'dc':'District','fed':'Federal',None:'Not public'}[a['own'] and a['own'][0]],a['sf'],why])
print('District lots added on evidence',len(facts),[(k,A[ix[k]]['adr'],A[ix[k]]['sf']) for k in facts])
