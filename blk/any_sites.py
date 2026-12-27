"""Designs new buildings on the lots named in config.json, using the project's own zoning engine."""
import sys; sys.path.insert(0,'blk')
from cfg import *
import numpy as np,subprocess
from shapely.geometry import Polygon,Point,LineString
from shapely.geometry.polygon import orient
D=json.load(open(OUT+'/block.json')); I=[]
for s in S_.get('sites',[]):
  L=[next(l for l in D['lots'] if l['a'].upper()==a.upper()) for a in s['lots']]; Es=[]; P=[]
  for l in L:
    p=np.array(l['r']).reshape(-1,2); P.append(Polygon(p).buffer(.05,join_style=2)); Es+=[(LineString([p[i],p[(i+1)%len(p)]]),l['e'][i] if i<len(l['e']) else 0) for i in range(len(p))]
  U=P[0]
  for q in P[1:]: U=U.union(q)
  U=orient(U.buffer(.4,join_style=2).buffer(-.45,join_style=2).simplify(.08)); r=np.array(U.exterior.coords)[:-1]; e=[]
  for i in range(len(r)):
    a_,b_=r[i],r[(i+1)%len(r)]; ms=[Point(a_+(b_-a_)*k) for k in(.22,.4,.6,.78)]; e.append(min(Es,key=lambda q:sorted(q[0].distance(m) for m in ms)[1]+sorted(q[0].distance(m) for m in ms)[0]*.0+sum(min(.6,q[0].distance(m)) for m in ms))[1])
  li=[D['lots'].index(l) for l in L]; hs=[h for h in D['b'] if h['l'] in li and not h['s']]; fr=None
  line=lambda h:(lambda P,f:max((np.array(p['r']).reshape(-1,2)@f).max() for p in P))([p for p in h['p'] if p['h']>max(q['h'] for q in h['p'])*.7],np.array(h['f']))
  if hs: f=np.array(hs[0]['f']); fr=round(float(max(0,min(9,(r@f).max()-max(line(h) for h in hs)))),2)
  else:  # empty lot: line up with the neighbors facing the same street
    k=[i for i in range(len(r)) if e[i]>20]
    if k:
      i=max(k,key=lambda i:np.hypot(*(r[(i+1)%len(r)]-r[i]))); d=r[(i+1)%len(r)]-r[i]; f=np.array([d[1],-d[0]])/np.hypot(*d); c=r.mean(0); q=[]
      for h in D['b']:
        if h['s'] or np.dot(h['f'],f)<.95: continue
        g=(r@f).max()-line(h); m=np.mean([np.array(p['r']).reshape(-1,2).mean(0) for p in h['p']],axis=0); 
        if -1<g<12 and np.hypot(*(m-c))<60: q.append(g)
      if q: fr=round(float(max(0,min(9,np.median(q)))),2)
  s.setdefault('front',fr); I.append(dict(s,ring=r.round(2).tolist(),codes=e,zone=L[0]['z'],lots=[D['lots'].index(l) for l in L],sf=sum(l['sf'] for l in L),con=any(l['c'] for l in L)))
js='''const Q=require('./site/zoning.js');const I=JSON.parse(require('fs').readFileSync(0));console.log(JSON.stringify(I.map(s=>{const z=Q.Z[s.rule||'SIX'],r=Q.design({ring:s.ring,codes:s.codes,area:Q.area(s.ring),front:s.front==null?null:s.front},z,{iz:true,shops:false,perHome:930,lift:0,from:Q.lookup(s.zone),map:true});return r.error?{...s,error:r.error}:{lots:s.lots,adr:s.lots_,names:s.names,style:s.style,col:s.col||0,hue:s.hue||0,homes:r.homes,h:r.height,cover:+r.cover.toFixed(2),fr:{o:r.frame.o,t:r.frame.t,n:r.frame.n},rect:r.rect&&{u:r.rect.u,v:r.rect.v,w:r.rect.w,d:r.rect.d,gl:!!r.rect.gl,gr:!!r.rect.gr}}})))'''
for s in I: s['names']=S_['sites'][I.index(s)]['lots']
o=json.loads(subprocess.run(['node','-e',js],input=json.dumps(I),capture_output=True,text=True,check=True).stdout)
for s in o: print(s.get('names') or s['lots'],s.get('error') or (s['homes'],'homes',s['h'],'ft',s['cover'],s['rect']))
json.dump([s for s in o if not s.get('error')],open(OUT+'/sites.json','w'))
