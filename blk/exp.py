# export the block scene for Blender: python3 blk/exp.py plan|today
import sys,json,base64,numpy as np; sys.path.insert(0,'blk'); from shot import *
mode=sys.argv[1]; import shot as _S,os
SC=os.environ.get('SCENE','capitol-hill'); PRE='' if SC=='capitol-hill' else SC+'-'
if PRE: _S.QS='?scene='+SC
JS='''(i)=>{const L=self._L=self._L||(()=>{const o=[];study.scene.traverseVisible(m=>{if(m.isMesh&&m.material&&(m.material===study.solid||m.material===study.leaf))o.push(m)});return o})();if(i<0)return L.length;const m=L[i],g=m.geometry,b=a=>{if(!a)return null;const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let k=0;k<u.length;k+=32768)s+=String.fromCharCode.apply(null,u.subarray(k,k+32768));return btoa(s)};const at={};for(const k in g.attributes){if(k==='normal'&&m.material!==study.leaf)continue;at[k]=[g.attributes[k].array.constructor.name,g.attributes[k].itemSize,b(g.attributes[k].array)]}return{leaf:m.material===study.leaf,at,idx:g.index?[g.index.array.constructor.name,1,b(g.index.array)]:null,inst:m.isInstancedMesh?b(m.instanceMatrix.array.slice(0,m.count*16)):null,ic:m.instanceColor?b(m.instanceColor.array.slice(0,m.count*3)):null}}'''
T=dict(Float32Array='<f4',Uint8Array='u1',Uint32Array='<u4',Uint16Array='<u2')
with sync_playwright() as p:
  b,g=open_(p,1280,800,port=8260); g.set_default_timeout(280000)
  if mode=='plan': g.evaluate("document.querySelector('[value=plan]').click()")
  n=g.evaluate(JS,-1); print('meshes',n); O={}
  D=lambda a:np.frombuffer(base64.b64decode(a[2]),T[a[0]]).reshape((-1,a[1]) if a[1]>1 else -1)
  for i in range(n):
    m=g.evaluate(JS,i); k=f'{i:03d}'; O[k+'_leaf']=np.array(m['leaf'])
    for a in m['at']: O[k+'_'+a]=D(m['at'][a])
    if m['idx']: O[k+'_idx']=D(m['idx'])
    if m['inst']: O[k+'_inst']=np.frombuffer(base64.b64decode(m['inst']),'<f4').reshape(-1,16)
    if m['ic']: O[k+'_ic']=np.frombuffer(base64.b64decode(m['ic']),'<f4').reshape(-1,3)
  np.savez(f'bl/{PRE}{mode}.npz',**O); b.close()
  print({k:v.shape for k,v in O.items() if 'position' in k or 'inst' in k})
