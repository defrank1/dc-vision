# test shots of any scene: python3 blk/sv.py scene out.jpg "js" "js" ...
import sys; sys.path.insert(0,'blk'); import shot as S
from shot import *
def go(scene,out,js,w=1280,h=800,port=8240,cols=2):
  import cv2,numpy as np
  with sync_playwright() as p:
    S.QS=f'?scene={scene}' if scene!='capitol-hill' else ''
    b,g=open_(p,w,h,port=port); g.set_default_timeout(280000); I=[]
    for i,j in enumerate(js): shot(g,f'/tmp/sv{i}.jpg',j,.95); I.append(cv2.imread(f'/tmp/sv{i}.jpg'))
    b.close()
  H=min(i.shape[0] for i in I); I=[i[:H] for i in I]
  while len(I)%cols: I.append(np.zeros_like(I[0]))
  cv2.imwrite(out,np.vstack([np.hstack(I[k:k+cols]) for k in range(0,len(I),cols)]))
if __name__=='__main__': go(sys.argv[1],sys.argv[2],sys.argv[3:],cols=1 if len(sys.argv)<5 else 2)
