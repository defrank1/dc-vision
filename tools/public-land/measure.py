import json,glob,pickle,collections,numpy as np,shapely
from shapely import STRtree
from shapely.geometry import Polygon
from shapely.ops import unary_union
def poly(g):
    if not g or not g.get('rings'): return None
    out=[];holes=[]
    for r in g['rings']:
        if len(r)<4: continue
        p=Polygon(r)
        if not p.is_valid: p=p.buffer(0)
        a=sum(r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1] for i in range(len(r)-1))
        (out if a<0 else holes).append(p)
    u=unary_union(out) if out else unary_union(holes)
    if out and holes: u=u.difference(unary_union(holes))
    return u if not u.is_empty else None
R='raw/'   # output of pull.py in the main folder; L='land/'
src={}
def add(n,feats,keep=lambda a:True):
    G=[poly(f['geometry']) for f in feats if f.get('geometry') and keep(f['attributes'])]; src[n]=[g for g in G if g is not None]; print(n,len(src[n]),flush=True)
add('nps',json.load(open(L+'nps.json')),lambda a:not a.get('TRANS_DC') or 1); add('dcparks',json.load(open(L+'dcparks.json'))); add('resv',json.load(open(L+'resv.json')))
rd=json.load(open(R+'roads.json')); add('island',rd,lambda a:'Median' in a['DESCRIPTION'] or 'Island' in a['DESCRIPTION']); add('road',rd,lambda a:a['DESCRIPTION'].strip().lower() in('road','intersection','hidden road','hidden intersection')); add('walk',json.load(open(R+'walk.json')),lambda a:'idewalk' in str(a.get('DESCRIPTION')) or 'ross' in str(a.get('DESCRIPTION')).lower())
E=json.load(open(L+'elu.json')); print(collections.Counter(e['attributes']['PRIMARYLU'] for e in E).most_common())
elu={e['attributes']['SSL']:e['attributes']['PRIMARYLU'] for e in E}
pub={}
for n in('dcland','fedland'):
    for f in json.load(open(L+n+'.json')): pub[f['attributes']['SSL']]=(n[:-4],f['attributes'].get('OWNERNAME'))
S='site/'; c=json.load(open(S+'city.json')); K=[];P=[];A=[]
for ti,t in enumerate(c['tiles']):
    d=json.load(open(f'{S}tiles/{t[0]}_{t[1]}.json')); gx,gy=t[0]*c['ts'],t[1]*c['ts']; has={b[0] for b in d['b']}
    for i,l in enumerate(d['l']):
        q=np.cumsum(np.array(l[12]).reshape(-1,2),0)/10+[gx,gy]; p=Polygon(q) if len(q)>2 else Polygon()
        if not p.is_valid: p=p.buffer(0)
        K.append(ti*100000+i); P.append(p); A.append(dict(ssl=l[0],adr=l[1],zone=c['zones'][l[2]],fl=l[3],gfa=l[4],homes=l[5],use=c['uses'][l[7]],sf=l[11],b=i in has,elu=elu.get(l[0]),own=pub.get(l[0])))
P=np.array(P,dtype=object); area=shapely.area(P); F={}
for n,G in src.items():
    G=np.array(G,dtype=object); T=STRtree(P); gi,pi=T.query(G,predicate='intersects'); f=np.zeros(len(P))
    # union per lot so overlapping source polygons are not counted twice
    by=collections.defaultdict(list)
    for a,b in zip(gi,pi): by[b].append(a)
    for b,L_ in by.items():
        g=G[L_[0]] if len(L_)==1 else unary_union(list(G[L_])); f[b]=shapely.area(shapely.intersection(P[b],g))/max(area[b],.01)
    F[n]=f; print(n,(f>.5).sum(),((f>.05)&(f<=.5)).sum(),flush=True)
pickle.dump((K,A,area,F),open('land/measure.pkl','wb')); pickle.dump((P,src),open('land/geo.pkl','wb'))
ix={k:i for i,k in enumerate(K)}
for k in(5800981,5801013,5801035,5801203,5802785,5802806,5803021,5803280,7005814): i=ix[k]; print(k,A[i]['ssl'],A[i]['elu'],A[i]['own'],{n:round(float(F[n][i]),2) for n in F})
