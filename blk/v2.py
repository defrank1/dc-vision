import sys; sys.path.insert(0,'blk'); from shot import *
V=dict(w12="s.VIEW.w12()",top="Object.assign(s.V,{st:null,x:-4,y:-2,d:205,yaw:.62,pitch:.6,focus:null})",w13="s.VIEW.w13()",d="s.VIEW.d()",alley="s.VIEW.alley()",front="s.V.st={x:-76,y:-20,yaw:1.35,pitch:.2}",car="s.V.st={x:-80,y:5,yaw:2.7,pitch:0}",plan="document.querySelector('[value=plan]').click();s.VIEW.alley()",plant="document.querySelector('[value=plan]').click();Object.assign(s.V,{st:null,x:-1,y:-4,d:120,yaw:.62,pitch:.55,focus:[-1,-4,34]})",court="document.querySelector('[value=plan]').click();Object.assign(s.V,{st:null,x:-4,y:-6,d:74,yaw:.35,pitch:.5,focus:[-4,-8,24]})",aw="document.querySelector('[value=plan]').click();s.VIEW.aw()",planv="document.querySelector('[value=plan]').click();s.V.st={x:-24,y:1.5,yaw:2.3,pitch:.22}",planb="document.querySelector('[value=plan]').click();s.V.st={x:12,y:-1.5,yaw:.35,pitch:.2}",dst="s.V.st={x:-30,y:-75,yaw:.2,pitch:.12}",low="document.querySelector('[value=low]').click();s.VIEW.w12()",night="document.querySelector('[value=night]').click();s.VIEW.w12()")
if __name__=='__main__':
 with sync_playwright() as p:
  a=sys.argv[1:]; b,g=open_(p,1280,800); g.set_default_timeout(280000)
  for n in a: shot(g,f'blk/v_{n}.jpg',V[n])
  b.close()
 import cv2,numpy as np
 I=[cv2.imread(f'blk/v_{n}.jpg') for n in a]; I+= [np.zeros_like(I[0])]*(len(I)%2); cv2.imwrite('blk/m.jpg',np.vstack([np.hstack(I[i:i+2]) for i in range(0,len(I),2)]),[1,88])
