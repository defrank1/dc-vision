import sys; sys.dont_write_bytecode=True
from ui import *
import base64
def run(root):
    g=page(800,560,root=root); g.wait_for_selector('[data-station]'); g.wait_for_function("!!rezone.far"); g.evaluate("rezone.noAuto=true"); c="s=>document.querySelector(s).click()"; W="!rezone.simple.state.busy"
    def shot():
        settle(g,200); g.wait_for_timeout(1500); s=g.evaluate("(()=>{const R=rezone;R.simpleMap.showWash(false);R.N.trees(true);R.N.maps();Contact.render(R.ren,R.scene,R.cam,R.V);return R.ren.domElement.toDataURL('image/png')})()"); return cv2.imdecode(np.frombuffer(base64.b64decode(s.split(',')[1]),np.uint8),1).astype(int)
    g.evaluate("""()=>{const f=rezone.far.center(4903928);Object.assign(rezone.V,{st:null,x:f[0],y:f[1],d:130,pitch:.42,yaw:2.6});rezone.redraw()}"""); a=shot()
    for q in ('[data-station="Georgia Ave-Petworth"]','[data-type=large]','[data-share=All]','#sshow'): g.evaluate(c,q); g.wait_for_timeout(800); g.wait_for_function(W)
    g.evaluate("""()=>{const f=rezone.far.center(4903928);Object.assign(rezone.V,{st:null,x:f[0],y:f[1],d:130,pitch:.42,yaw:2.6});rezone.redraw()}"""); b=shot(); g.evaluate("rezone.simpleMap.before(true)"); h=shot(); g.evaluate("rezone.simpleMap.before(false)"); r=shot()
    D=lambda x,y: round(float((np.abs(x-y).max(2)>24).mean()*100),2); print(root[-12:],'proposal vs today',D(a,b),'% | Before vs today',D(a,h),'% | released vs proposal',D(b,r),'%',g.err[:2],flush=True); close(g)
run(sys.argv[1] if len(sys.argv)>1 else str(Path(__file__).resolve().parents[2]))
