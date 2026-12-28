"""The city stays intact: slow frames, Hold for before, undo and scenario changes never take away streets, sidewalks, trees or nearby houses.
python3 tests/simple/detail.py [project folder] [WxH] [folder for pictures]
Slow frames are made by moving the page's own clock, so this is about the rules, not about speed."""
from ui import *
from lib import check, note, done
import base64, time
root = str(Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parents[2]).resolve()); W, H_ = map(int, (sys.argv[2] if len(sys.argv) > 2 else '1728x1323').split('x')); out = Path(sys.argv[3]) if len(sys.argv) > 3 else None
CLOCK = """Object.defineProperty(window,'devicePixelRatio',{get:()=>1});
const now0=performance.now.bind(performance),raf0=window.requestAnimationFrame.bind(window);let skew=0,Q=[],own=false;performance.now=()=>now0()+skew;
window.requestAnimationFrame=f=>own?(Q.push(f),Q.length):raf0(t=>f(t+skew));
window.K={own(v){own=v;if(!v){const q=Q;Q=[];q.forEach(f=>window.requestAnimationFrame(f))}},quiet(v){const r=rezone.ren;if(v){r.__r=r.__r||r.render;r.render=()=>{}}else if(r.__r)r.render=r.__r},
 // n frames, each ms after the last
 async run(n,ms,fn){for(let i=0;i<n;i++){skew+=ms;if(fn)fn(i);const q=Q;Q=[];const t=performance.now();q.forEach(f=>f(t));if(i%8===7)await new Promise(r=>setTimeout(r,0))}},
 // what is really on the map around the camera, not what a checkbox says
 state(){const R=rezone,T=[...R.tiles.values()],near=T.filter(t=>t.near&&t.near.gm),c=R.ren.domElement;R.N.trees(true);
  return {fineBox:document.getElementById('fine').checked,treeBox:document.getElementById('trees').checked,streets:near.length,shown:near.filter(t=>t.near.gm.visible&&t.nearU.value===1&&t.near.gm.parent===t.grp).length,fine:R.U.fine.value,shade:R.U.shOn.value,trees:R.N.trees_[0]+R.N.trees_[1],near:R.N.trees_[0],houses:R.N.cells,marks:Stage.get('marks').on,street:Stage.get('street').on,lighter:Look.light(),quality:Look.state.quality,new_:R.sites.size,newShown:R.nb.visible,px:c.width*c.height}}}"""
g = page(W, H_, root=root, before=CLOCK); J = lambda e, a=None: g.evaluate(e, a)
g.wait_for_selector('[data-station]'); J("K.quiet(true)"); J("[...document.querySelectorAll('[data-station]')].find(b=>b.dataset.station.includes('Petworth')).click()"); J("document.querySelector('[data-type=large]').click()"); J("document.querySelector('[data-share=Some]').click()")
g.wait_for_function("!document.getElementById('sshow').disabled&&!rezone.simple.state.busy"); J("document.getElementById('sshow').click()"); g.wait_for_function("rezone.simple.state.result&&!rezone.simple.state.busy"); r = J("rezone.simple.state.result"); note('scenario', [r['homes'] - r['was'], len(r['sel']), r['type'], r['share'], r['respect']])
J("(()=>{const V=rezone.V;V.d=620;V.pitch=.62;V.st=null;rezone.redraw()})()"); settle(g, 240); time.sleep(3); settle(g, 60)
def shot(n):
    J("K.quiet(false)"); s = J("(()=>{const R=rezone;R.redraw();R.N.trees(true);R.N.maps();Contact.render(R.ren,R.scene,R.cam,R.V);const c=R.ren.domElement;return c.toDataURL('image/png')})()"); J("K.quiet(true)"); b = base64.b64decode(s.split(',')[1]); im = cv2.imdecode(np.frombuffer(b, np.uint8), 1)
    if out: out.mkdir(parents=True, exist_ok=True); cv2.imwrite(str(out / f'{n}.jpg'), im, [1, 90])
    return im
J("K.own(true)"); J("K.run(30,16)"); a = J("K.state()"); note('start', a); check('the test scene has streets, trees, close houses and proposals', a['shown'] > 0 and a['trees'] > 200 and a['houses'] > 5 and a['new_'] > 100, ''); A = shot(f'start {W}')
CITY = ['fineBox', 'treeBox', 'streets', 'shown', 'fine', 'trees', 'near', 'houses', 'marks', 'street', 'lighter', 'quality', 'new_', 'newShown', 'px']
def same(name, b=None):
    b = b or J("K.state()"); d = {k: [a[k], b[k]] for k in CITY if a[k] != b[k]}; check(name, not d, d or ''); return b
def slow(n=40, ms=130): J("([n,ms])=>{const x=rezone.V.x;return K.run(n,ms,i=>{rezone.V.x+=i%2?3:-3;rezone.redraw()}).then(()=>{rezone.V.x=x;rezone.redraw();return K.run(40,16)})}", [n, ms])
slow(); same('after one long run of slow frames'); B = shot(f'after slow frames 1 {W}'); slow(); slow(); same('after three'); B = shot(f'after slow frames 3 {W}')
d = np.abs(A.astype(int) - B.astype(int)).mean() if A.shape == B.shape else 999; check('the same picture from the same camera', d < .5, f'mean difference {d:.2f} of 255')
ev = "(([d,h])=>{const b=document.getElementById('sbefore');b.dispatchEvent(new PointerEvent(d?'pointerdown':'pointerup',{bubbles:true,pointerId:1}))})"
if root == str(Path(__file__).resolve().parents[2]):
    bad = []; cost = []
    for i in range(20):
        t = J(f"(()=>{{const t=performance.now();{ev}([1]);return performance.now()-t}})()"); J("([n,m])=>K.run(n,m)", [1, 16] if i < 10 else [60, 130] if i == 19 else [20, 90]); p = J("K.state()"); keys = ['fineBox', 'treeBox', 'streets', 'shown', 'fine', 'houses', 'marks', 'street', 'lighter', 'quality', 'px']
        if any(p[k] != a[k] for k in keys) or p['newShown'] or p['trees'] < .9 * a['trees']: bad.append([i, p])
        u = J(f"(()=>{{const t=performance.now();{ev}([0]);return performance.now()-t}})()"); J("([n,m])=>K.run(n,m)", [1, 16] if i < 10 else [20, 90]); cost += [t, u]; q = J("K.state()"); D_ = {k: [a[k], q[k]] for k in CITY if a[k] != q[k]}
        if D_: bad.append([i, 'released', D_])
    check('Hold for before 20 times: ten rapid taps, nine slow ones, one long hold', not bad, bad[:2]); note('time spent in the press itself, ms: median, worst', [round(float(np.median(cost)), 1), round(max(cost), 1)])
    J("K.run(60,16)"); C = shot(f'after 20 holds {W}'); d = np.abs(A.astype(int) - C.astype(int)).mean() if C.shape == A.shape else 999; check('the same picture after 20 holds', d < .5, f'{d:.2f}')
    J("document.querySelector('[data-type=medium]').click()"); J("K.own(false)"); g.wait_for_function("!rezone.simple.state.busy"); settle(g, 240); J("K.own(true)"); slow(); b = J("K.state()"); D_ = {k: [a[k], b[k]] for k in CITY if k not in ('trees', 'near', 'new_') and a[k] != b[k]}; check('scenario change under slow frames keeps the city', not D_ and b['trees'] > .9 * a['trees'], D_)
    J("document.getElementById('sundo').click()"); J("K.own(false)"); g.wait_for_function("!rezone.simple.state.busy"); settle(g, 240); J("K.own(true)"); J("K.run(60,16)"); same('undo brings back the same scene')
    J("document.getElementById('fine').click()"); slow(); b = J("K.state()"); check('Fine detail off, by hand: it stays off', not b['fineBox'] and b['shown'] == 0 and b['fine'] == 0); J(f"{ev}([1])"); J("K.run(20,90)"); J(f"{ev}([0])"); J("K.run(20,90)"); b = J("K.state()"); check('and Before does not turn it on', not b['fineBox'] and b['shown'] == 0); J("document.getElementById('fine').click()"); J("K.own(false)"); settle(g, 240)
    J("Look.quality('high');rezone.quality()"); J("K.own(true)"); slow(); check('Sharpest stays Sharpest', J("Look.state.quality") == 'high' and J("K.state()")['px'] == a['px'])
check('no page errors', not g.err, g.err[:4]); close(g); done()
