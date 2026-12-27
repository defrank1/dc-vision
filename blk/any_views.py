"""Writes default viewpoints into config.json: overhead, one sidewalk view per built-up street side, and the alley."""
import sys; sys.path.insert(0,'blk')
from cfg import *
import numpy as np
D=json.load(open(OUT+'/block.json')); b=D['blk']; cx,cy=(b[0]+b[2])/2,(b[1]+b[3])/2; W=max(b[2]-b[0],b[3]-b[1])
V=[dict(id='top',label='From above',at=dict(x=cx,y=cy,d=round(W*1.25),yaw=.62,pitch=.6))]; H=[h for h in D['b'] if h['near']==0 and not h['s'] and h['fy']>.8]; G={}
name=lambda a: ' '.join(a.split()[1:]).replace(' Street',' St').replace(' Avenue',' Ave')
for h in H: G.setdefault((name(h['a']),tuple(np.round(h['f']).astype(int))),[]).append(h)
for (nm,_),L in sorted(G.items(),key=lambda q:-len(q[1]))[:4]:
  if len(L)<4 or not nm: continue
  f=np.mean([h['f'] for h in L],0); f/=np.linalg.norm(f); t=np.array([-f[1],f[0]]); P=[(np.array(p['r']).reshape(-1,2)) for h in L for p in h['p']]
  U=np.concatenate([p@t for p in P]); w=np.median([max((np.array(p['r']).reshape(-1,2)@np.array(h['f'])).max() for p in h['p'])+h['fy'] for h in L])+1.1
  u=U.min()+(U.max()-U.min())*.72; o=t*u+f*w; d=-t*.94-f*.34; V.append(dict(id=nm.lower().replace(' ','-'),label=nm.rsplit(' ',1)[0] if nm.split()[-1] in('NW','NE','SW','SE') else nm,st=[round(float(o[0]),1),round(float(o[1]),1),round(float(np.arctan2(d[0],d[1])),2),.1]))
S_['views']=V; json.dump(S_,open(OUT+'/config.json','w'),indent=1); print([ (v['id'],v.get('st')) for v in V])
