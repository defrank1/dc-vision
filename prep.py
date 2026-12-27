import json,numpy as np,shapely,re,math,time
from shapely import STRtree
from shapely.geometry import Polygon
from collections import Counter,defaultdict
T0=time.time()
def log(*a): print(round(time.time()-T0),*a,flush=True)
J=lambda n: json.load(open(f'raw/{n}.json'))
FT=3.280839895; SF=FT*FT; TS=1500
def poly(g):
  if not g or not g.get('rings'): return None
  R=[r for r in g['rings'] if len(r)>=4]
  if not R: return None
  def ar(r): a=np.array(r); return 0.5*np.sum(a[:-1,0]*a[1:,1]-a[1:,0]*a[:-1,1])
  ex=[r for r in R if ar(r)<0] or [max(R,key=lambda r:abs(ar(r)))]; ho=[r for r in R if ar(r)>0 and r not in ex]
  if len(ex)==1: p=Polygon(ex[0],ho)
  else:
    P=[Polygon(e) for e in ex]; p=shapely.unary_union([q if q.is_valid else q.buffer(0) for q in P])
    if ho: p=p.difference(shapely.unary_union([Polygon(h).buffer(0) for h in ho]))
  return p if p.is_valid else p.buffer(0)
def big(p):
  if p is None or p.is_empty: return None
  if p.geom_type=='Polygon': return p
  g=[q for q in p.geoms if q.geom_type=='Polygon']; return max(g,key=lambda q:q.area) if g else None
def load(n): 
  o=[(x['attributes'],poly(x['geometry'])) for x in J(n)]; return [(a,p) for a,p in o if p is not None and not p.is_empty]
# lots
L=[(a,big(p)) for a,p in load('lots') if str(a['LOT_TYPE'])!='3']; L=[(a,p) for a,p in L if p is not None and p.area>8]
seen={};LL=[]
for a,p in L:
  k=(round(p.centroid.x,1),round(p.centroid.y,1),round(p.area))
  if k in seen: continue
  seen[k]=1; LL.append((a,p))
L=LL; LP=np.array([p for a,p in L]); LS=shapely.simplify(LP,0.2); LS=np.array([big(p) if p.geom_type!='Polygon' else p for p in LS])
area=shapely.area(LP); LT=STRtree(LP); rp=shapely.point_on_surface(LP); log('lots',len(L))
def pinp(pts,polys,tree=None):  # point -> polygon index
  t=tree or STRtree(polys); i,j=t.query(pts,predicate='intersects'); r=np.full(len(pts),-1); r[i]=j; return r
Z=load('zone'); zi=pinp(rp,[p for a,p in Z]); zname=[Z[k][0]['ZONING'] if k>=0 else 'UNZONED' for k in zi]; izp=[k>=0 and '(IZ+)' in (Z[k][0]['ZONING_LABEL'] or '') for k in zi]
H=load('hd'); H=[(a,p) for a,p in H]; hi=pinp(rp,[p for a,p in H])
PU=[(a,p) for a,p in load('pud') if a['PUD_STATUS']=='Final']; pi_=pinp(rp,[p for a,p in PU])
LM=[(a,p) for a,p in load('landmark') if a['STATUS']=='Designated']; lm=np.zeros(len(L),bool)
i,j=LT.query([p for a,p in LM],predicate='intersects'); lp=np.array([p for a,p in LM]); ia=shapely.area(shapely.intersection(lp[i],LP[j])); ok=ia>0.3*np.minimum(area[j],shapely.area(lp[i])); lm[j[ok]]=True
CO=[p for a,p in load('contrib') if a['CONTRIBUTING']=='Yes']; con=np.zeros(len(L),bool); k=pinp(shapely.point_on_surface(CO),LP,LT); con[k[k>=0]]=True
log('zones; HD lots',(hi>=0).sum(),'landmark',lm.sum(),'contrib',con.sum(),'pud',(pi_>=0).sum())
# addresses/units
A=[x['attributes'] for x in J('addr')]; A=[a for a in A if a['STATUS']=='ACTIVE' and a['X_COORDINATE']]
k=pinp(shapely.points([a['X_COORDINATE'] for a in A],[a['Y_COORDINATE'] for a in A]),LP,LT); units=np.zeros(len(L)); adr=[None]*len(L); bySSL={a['SSL']:n for n,(a,p) in enumerate(L)}; alist=[]
for a,n in zip(A,k):
  if n<0: n=bySSL.get(a['SSL'],-1)
  if n<0: continue
  units[n]+=a['HOUSING_UNIT_COUNT'] or 0; s=a['ADDRESS']
  if s and (adr[n] is None or L[n][0]['SSL']==a['SSL'] and len(s)<len(adr[n])): adr[n]=s
  if s: alist.append((s,n))
log('units',units.sum(),'addr',len(alist))
# assessor GFA
g=np.zeros(len(L)); yr=np.zeros(len(L)); wall=[None]*len(L); cu=np.zeros(len(L)); reg={}
for n,(a,p) in enumerate(L):
  if a['CONDO_REGIME_NUM'] is not None:
    try: reg[int(a['CONDO_REGIME_NUM'])]=n
    except: pass
for a in [x['attributes'] for x in J('resi')]:
  n=bySSL.get(a['SSL'],-1)
  if n>=0: g[n]+=a['GBA'] or 0; cu[n]+=a['NUM_UNITS'] or 0; yr[n]=max(yr[n],a['AYB'] or 0); wall[n]=a['EXTWALL_D'] or wall[n]
for a in [x['attributes'] for x in J('comm')]:
  n=bySSL.get(a['SSL'],-1)
  if n>=0: g[n]+=a['LIVING_GBA'] or 0; yr[n]=max(yr[n],a['AYB'] or 0); wall[n]=wall[n] or a['EXTWALL_D']
m=0;cc=[x['attributes'] for x in J('condo')]; cg=np.zeros(len(L))
for a in cc:
  n=reg.get(int(a['CMPLX_NUM'] or -1),-1)
  if n>=0: m+=1; cg[n]+=a['LIVING_GBA'] or 0; yr[n]=max(yr[n],a['AYB'] or 0)
log('condo matched',m,len(cc)); g=np.where((g<=0)&(cg>0),cg/0.85,g)
# buildings
F=load('foot'); FP=np.array([p for a,p in F]); fb=shapely.bounds(FP); bb=J('bbox'); bh={x['attributes']['GIS_ID']:x['attributes'] for x in J('bld')}
kk=defaultdict(list)
for x in bb: kk[tuple(round(v,1) for v in x[1:])].append(x[0])
ht=np.full(len(F),np.nan); hm=ht.copy(); hits=0; podium=[0]
def hgt(a):  # median roof height; where a low wing drags the median under the mean, use the upper part (mean + 1 sd)
  md,mn,mx,sd=a['MEDIAN_Z'],a['MEAN_Z'],a['MAX_Z'],a['STD_Z']
  if md and mx>15 and md<mn and sd>.2*mx: podium[0]+=1; return min(mx*.95,mn+sd),mn
  return md,md
for n,b in enumerate(fb):
  q=None
  for dx in (0,.1,-.1):
    q=q or kk.get((round(b[0]+dx,1),round(b[1],1),round(b[2],1),round(b[3],1)))
  if q: ht[n],hm[n]=hgt(bh[q[0]]); hits+=1
miss=np.isnan(ht)
cen=np.array([((x[1]+x[3])/2,(x[2]+x[4])/2) for x in bb]); 
if miss.any():
  t=STRtree(shapely.points(cen)); c=shapely.points((fb[miss,0]+fb[miss,2])/2,(fb[miss,1]+fb[miss,3])/2); a_,b_=t.query_nearest(c,max_distance=1.5,all_matches=False); mi=np.where(miss)[0]
  for u,v in zip(a_,b_): ht[mi[u]],hm[mi[u]]=hgt(bh[bb[v][0]])
log('foot',len(F),'exact',hits,'still missing',np.isnan(ht).sum())
fr=pinp(shapely.point_on_surface(FP),LP,LT); far=shapely.area(FP)
desc=[a['DESCRIPTION'] for a,p in F]
fpsum=np.zeros(len(L)); np.add.at(fpsum,fr[fr>=0],far[fr>=0])
low=np.isnan(ht)|(ht<1.8); est=np.zeros(len(F),bool); log('low heights',low.sum(),'of which >60m2',(low&(far>60)).sum(),'on lots with assessor gfa',(low&(far>60)&(fr>=0)&(g[fr]>0)).sum())
lowpts=fb[low&(far>300)]; print('low big bbox centre sample',np.percentile(lowpts[:,0],[5,25,50,75,95]),np.percentile(lowpts[:,1],[5,25,50,75,95]))
for n in np.where(low)[0]:
  l=fr[n]; est[n]=True
  if far[n]<60: ht[n]=2.8
  elif l>=0 and g[l]>0 and fpsum[l]>0: ht[n]=min(38,max(1,round(g[l]/SF/fpsum[l]))*3.3+0.5)
  else: ht[n]=9 if far[n]<500 else 16
np.savez('raw/mid.npz',ht=ht,est=est,fr=fr,far=far)
hm=np.where(est,ht,hm); log('stepped',podium[0]); flo=np.maximum(1,np.round(hm/3.3)); eg=np.zeros(len(L)); s=(fr>=0)&(far>40)&np.isin(desc,['Building','Parking Garage']); np.add.at(eg,fr[s],(far*flo*SF)[s])
use_ass=(g>0)&(g>0.35*eg)&(g<3*np.maximum(eg,1)); gfa=np.where(use_ass,g,eg); hmax=np.zeros(len(L)); np.maximum.at(hmax,fr[s],ht[s]); nb=np.zeros(len(L),int); np.add.at(nb,fr[s],1)
log('gfa assessor',use_ass.sum(),'est',((~use_ass)&(eg>0)).sum(),'tot Msf',gfa.sum()/1e6)
# edges
R=load('roads'); st=np.array([p for a,p in R if a['DESCRIPTION'] in('Road','Intersection','Hidden Road','Hidden Intersection','Hidden intersection')]); al=np.array([p for a,p in R if a['DESCRIPTION']=='Alley']); ST=STRtree(st); AT=STRtree(al)
per=shapely.length(LP); isres=np.array([str(a['LOT_TYPE'])=='4' or a['SSL'].startswith('RES') for a,p in L]); thin=isres&(2*area/per<15)
tgt=np.where(~thin)[0]; TT=STRtree(LP[tgt])
E=[];own=[];q0=[]; cs=[]
for n,p in enumerate(LS):
  c=np.array(p.exterior.coords)[:-1]
  if shapely.is_ccw(p.exterior)==False: c=c[::-1]
  cs.append(c); d=np.roll(c,-1,0)-c; le=np.hypot(*d.T); nx=d[:,1]/np.maximum(le,1e-6); ny=-d[:,0]/np.maximum(le,1e-6)
  for e in range(len(c)):
    if le[e]<1: continue
    for f in ((.5,) if le[e]<15 else (.25,.5,.75)):
      x,y=c[e]+d[e]*f; E.append((x+nx[e]*.25,y+ny[e]*.25,x+nx[e]*70,y+ny[e]*70)); own.append((n,e))
E=np.array(E); own=np.array(own); ln=shapely.linestrings(E.reshape(-1,2,2)); p0=shapely.points(E[:,:2]); log('rays',len(E))
dist=np.full(len(E),70.); 
for a in range(0,len(E),100000):
  s=slice(a,a+100000); i,j=TT.query(ln[s],predicate='intersects'); keep=tgt[j]!=own[s][i,0]; i,j=i[keep],tgt[j[keep]]
  dd=shapely.distance(p0[s][i],shapely.intersection(ln[s][i],LP[j])); np.minimum.at(dist,i+a,dd)
log('dist'); q=E[:,:2]+(E[:,2:]-E[:,:2])*(dist/69.75)[:,None].clip(0,1); ln2=shapely.linestrings(np.stack([E[:,:2],q],1))
isS=np.zeros(len(E),bool); isA=isS.copy(); isS[ST.query(ln2,predicate='intersects')[0]]=True; isA[AT.query(ln2,predicate='intersects')[0]]=True
ed=defaultdict(list)
for n in range(len(E)): ed[(own[n,0],own[n,1])].append((dist[n],isS[n],isA[n]))
def code(r):
  d=np.median([x[0] for x in r]); s=sum(x[1] for x in r)*2>len(r); a=any(x[2] for x in r)
  if d<1.5: return 0
  if s and d>7: return max(10,int(round((d+.25)*FT)))
  if a or d<13: return 1
  return 2
log('edges'); 
WM={'brick':0,'siding':1,'stucco':2,'stone':3,'concrete':4,'glass':5,'metal':6,'other':7}
def wc(n):
  w=(wall[n] or '').lower()
  for k,v in (('brick/s',0),('brick',0),('stone',3),('stucco',2),('siding',1),('shingle',1),('hardb',1),('alum',1),('plaster',2),('glass',5),('curtain',5),('metal',6),('conc',4),('precast',4),('block',4),('lime',3),('marble',3),('gran',3)):
    if k in w: return v
  return 7
zs=sorted(set(zname)); us=sorted(set(a['PROPTYPE'] or '' for a,p in L)); ns=[H[i][0]['NAME'].strip() for i in range(len(H))]; ps=[a['PUD_NAME'] or a['PUD_CASE_NUMBER'] for a,p in PU]
tiles=defaultdict(lambda:{'l':[],'b':[]}); loc={}
for n,(a,p) in enumerate(L):
  c=cs[n]; tx,ty=int(rp[n].x//TS),int(rp[n].y//TS); ox,oy=tx*TS,ty*TS; q=np.round((c-[ox,oy])*10).astype(int); dq=np.diff(q,axis=0,prepend=[[0,0]]).ravel().tolist()
  ec=[code(ed[(n,e)]) if (n,e) in ed else -1 for e in range(len(c))]
  fl=(1 if lm[n] else 0)|(2 if con[n] else 0)|(4 if isres[n] else 0)|(8 if use_ass[n] else 0)|(16 if izp[n] else 0)
  t=tiles[(tx,ty)]; loc[n]=(tx,ty,len(t['l']))
  t['l'].append([a['SSL'],adr[n] or (re.sub(r'\s+WASHINGTON.*','',a['PREMISEADD'] or '')),zs.index(zname[n]),fl,int(round(gfa[n])),int(max(units[n],cu[n])),int(yr[n]),us.index(a['PROPTYPE'] or ''),int(hi[n]),int(pi_[n]),round(hmax[n]*FT),int(round(area[n]*SF)),dq,ec])
FS=shapely.simplify(FP,0.35)
for n,p in enumerate(FS):
  if far[n]<12 or desc[n] in('Memorial','Fountain','Bleacher') and ht[n]<2: continue
  p=big(p); l=fr[n]
  if p is None: continue
  if l>=0: tx,ty,li=loc[l]
  else: c=p.centroid; tx,ty,li=int(c.x//TS),int(c.y//TS),-1
  rs=[]
  for r in [p.exterior]+[h for h in p.interiors if Polygon(h).area>15]:
    q=np.round((np.array(r.coords)[:-1]-[tx*TS,ty*TS])*10).astype(int)
    if len(q)>=3: rs.append(np.diff(q,axis=0,prepend=[[0,0]]).ravel().tolist())
  if rs: tiles[(tx,ty)]['b'].append([int(li),int(round(ht[n]*10)),wc(l) if l>=0 else 7,*rs])
import os,shutil; shutil.rmtree('site/tiles',ignore_errors=True); os.makedirs('site/tiles')
tot=0; idx=[]
for (x,y),t in sorted(tiles.items()):
  s='{"l":['+',\n'.join(json.dumps(v,separators=(',',':')) for v in t['l'])+'],\n"b":['+',\n'.join(json.dumps(v,separators=(',',':')) for v in t['b'])+']}'
  open(f'site/tiles/{x}_{y}.json','w').write(s); tot+=len(s); idx.append([x,y,len(s),len(t['l']),len(t['b'])])
sf=defaultdict(list)
for s,n in alist:
  m_=re.match(r'(\d+)\s*(\S*?)\s+(.*)$',s) if s[:1].isdigit() else None
  if m_ : 
    k=s.split(' ',1); tx,ty,li=loc[n]; sf[k[1]].append(f'{k[0]},{idx.index(next(v for v in idx if v[0]==tx and v[1]==ty))},{li}') if False else sf[k[1]].append((k[0],tx,ty,li))
ti={(v[0],v[1]):q for q,v in enumerate(idx)}
json.dump([[k,';'.join(f'{a},{ti[(x,y)]},{li}' for a,x,y,li in v)] for k,v in sorted(sf.items())],open('site/addr.json','w'),separators=(',',':'))
W=[big(p) for a,p in load('water')]; wj=[np.round(np.array(shapely.simplify(p,2).exterior.coords)[:-1]).astype(int).ravel().tolist() for p in W if p is not None and p.area>400]
json.dump(dict(ts=TS,zones=zs,uses=us,hd=ns,pud=ps,tiles=idx,water=wj),open('site/city.json','w'),separators=(',',':')); log('tiles',len(idx),tot/1e6,'MB')
