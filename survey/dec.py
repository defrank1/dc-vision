# decode the city's 3D survey into triangles, one npz per map tile: roof-like faces only (walls are rebuilt later)
import json,base64,zlib,struct,glob,numpy as np,mapbox_earcut as ec,sys
from concurrent.futures import ProcessPoolExecutor
def poly3(P):
  if len(P)>3 and np.allclose(P[0],P[-1]): P=P[:-1]
  if len(P)<3: return []
  Q=np.roll(P,-1,0); n=np.array([((P[:,1]-Q[:,1])*(P[:,2]+Q[:,2])).sum(),((P[:,2]-Q[:,2])*(P[:,0]+Q[:,0])).sum(),((P[:,0]-Q[:,0])*(P[:,1]+Q[:,1])).sum()])
  l=np.linalg.norm(n)
  if l<1e-6: return []
  a=int(np.argmax(abs(n))); k=[i for i in range(3) if i!=a]
  try: t=ec.triangulate_float64(P[:,k].astype(np.float64).copy(order='C'),np.array([len(P)],np.uint32)).reshape(-1,3)
  except Exception: return []
  return [P[q] for q in t]
def one(f):
  O=[]
  for x in json.load(open(f)):
    g=x.get('geometry') or {}; b=g.get('binaryPatches')
    if not b: continue
    b=base64.b64decode(b); q=b.find(b'\x78\xda')
    if q<0: continue
    try: z=zlib.decompress(b[q:])
    except Exception: continue
    o=36; np_,nq=struct.unpack_from('<2I',z,o); o+=8; st=np.frombuffer(z,'<u4',np_,o); o+=4*np_; ty=np.frombuffer(z,'<u4',np_,o)&15; o+=4*np_; xy=np.frombuffer(z,'<f8',2*nq,o).reshape(-1,2); o+=16*nq+16; V=np.c_[xy,np.frombuffer(z,'<f8',nq,o)]; T=[]; E=list(st[1:])+[nq]
    for a,e,k in zip(st,E,ty):
      P=V[a:e]
      T+=[P[i:i+3] for i in range(len(P)-2)] if k==0 else [P[[0,i,i+1]] for i in range(1,len(P)-1)] if k==1 else [P[i:i+3] for i in range(0,len(P)-2,3)] if k==6 else poly3(P)
    if not T: continue
    T=np.array(T); n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); l=np.linalg.norm(n,axis=1); ok=l>2e-3; T=T[ok]; nz=abs(n[ok,2])/l[ok]; z0=V[:,2].min()
    T=T-[0,0,z0]; keep=(nz>.12)&(T[:,:,2].max(1)>1.2)   # drops walls and the floor
    O.append((x['attributes']['OBJECTID'],T[keep].astype(np.float64),float(z0),float(V[:,2].max()-z0)))
  return O
if __name__=='__main__':
  with ProcessPoolExecutor(2) as p: R=[a for r in p.map(one,sorted(glob.glob('survey/data/p*.json'))) for a in r]
  T=np.concatenate([r[1] for r in R]); own=np.repeat(np.arange(len(R)),[len(r[1]) for r in R])
  np.savez('survey/data/roofs.npz',T=T,own=own,oid=[r[0] for r in R],h=[r[3] for r in R]); print(len(R),len(T),T.reshape(-1,3).min(0),T.reshape(-1,3).max(0),np.percentile([len(r[1]) for r in R],[5,50,95,99.9]))
