
import sys,time
from playwright.sync_api import sync_playwright
from shot import open_
from s6 import AREA
def go(mode,port,sh='abc'):
  with sync_playwright() as p:
    b,g=open_(p,1500,900,port=port,mode=mode); g.evaluate('rezone.noAuto=true'); time.sleep(2)
    C=dict(x=0,y=0,width=1116,height=760)
    def av(n,x,y,r,z,w,**o):
      print(mode,n,g.evaluate(AREA,[x,y,r,z,o]),flush=True); g.mouse.move(500,400); g.mouse.wheel(0,1); time.sleep(w); g.mouse.wheel(0,-1); time.sleep(6); g.screenshot(path=f'cmp/{mode}_{n}.png',clip=C,timeout=150000); print(g.evaluate("[rezone.N.cells,...rezone.N.trees_]"),flush=True)
    if 'a' in sh: av('a',392575,142905,48,'SIX',28,d=190,p=.55,yaw=0.0)
    if 'b' in sh: g.evaluate("document.getElementById('street').click()"); time.sleep(38); g.screenshot(path=f'cmp/{mode}_b.png',clip=C,timeout=150000); g.evaluate("document.getElementById('street').click()")
    if 'c' in sh: time.sleep(12); av('c',400190,135110,38,'',28,d=230,p=.6,yaw=.2)
    if 'd' in sh: g.evaluate("document.getElementById('street').click()"); time.sleep(34); g.screenshot(path=f'cmp/{mode}_d.png',clip=C,timeout=150000)
    b.close()
if __name__=='__main__': go(sys.argv[1],int(sys.argv[2]),sys.argv[3] if len(sys.argv)>3 else 'abcd')
