"""Reads paving and yard surfaces from the 2025 aerial photo: brick, concrete, asphalt, grass or soil."""
import sys; sys.path.insert(0,'blk')
import os,json,cv2,numpy as np
from shapely.geometry import Polygon
from shapely.ops import unary_union
def run(blockfile,ortho,ox,oy,ppm=12):
  I=cv2.imread(ortho); D=json.load(open(blockfile)); G=D['g']; H,W=I.shape[:2]
  def sample(P):
    if P.is_empty: return None
    m=np.zeros((H,W),np.uint8)
    for g in getattr(P,'geoms',[P]):
      if g.geom_type=='Polygon': cv2.fillPoly(m,[np.round(np.c_[(np.array(g.exterior.coords)[:,0]-ox)*ppm,(oy-np.array(g.exterior.coords)[:,1])*ppm]).astype(np.int32)],1)
    m=cv2.erode(m,np.ones((9,9),np.uint8)); v=I[m>0].astype(float)
    if len(v)<250: return None
    l=v.mean(1); v=v[l>=np.percentile(l,55)]; b,g,r=np.median(v,0); return r,g,b
  def paved(q,default):
    if q is None: return default
    r,g,b=q; return 'brick' if r/g>1.14 else 'conc' if (r+g+b)/3>150 else 'asph'
  p2=lambda r:Polygon(np.array(r[0]).reshape(-1,2)).buffer(0)
  w=[paved(sample(p2(r)),None) for r in G['walk']]; main=max(('brick','conc'),key=lambda k:sum(p2(r).area for r,c in zip(G['walk'],w) if c==k)); G['walkm']=[main if c in(None,'asph') else c for c in w]  # 'asphalt' sidewalks were tree shade in every case checked
  G['alleym']=[paved(sample(p2(r)),'brick') for r in G['alley']]; G['parkm']=[paved(sample(p2(r)),'asph') for r in G['park']]; G['main']=main
  B=unary_union([Polygon(np.array(p['r']).reshape(-1,2)).buffer(.6) for b in D['b'] for p in b['p']]); n={}
  for l in D['lots']:
    q=sample(Polygon(np.array(l['r']).reshape(-1,2)).buffer(-.3).difference(B)); k='grass'
    if q:
      r,g,b=q; s=(r+g+b)/3; k='brick' if r/g>1.17 else 'conc' if s>178 and r/b<1.25 else 'grass' if g>=r*.985 else 'soil' if r/b>1.28 and s<150 else 'grass'
    l['k']=k; n[k]=n.get(k,0)+1
  json.dump(D,open(blockfile,'w'),separators=(',',':')); from collections import Counter; print('sidewalks',Counter(G['walkm']),'main',main,'alleys',Counter(G['alleym']),'yards',n)
if __name__=='__main__':
  if os.environ.get('SCENE','capitol-hill')=='capitol-hill': run('study/block.json','/home/claude/blk/ortho.jpg' if not os.path.exists('blk/ortho.jpg') else 'blk/ortho.jpg',400745-400932,135360-135211)
  else:
    from cfg import *
    run(OUT+'/block.json',TMP+'/ortho.jpg',-170,170)
