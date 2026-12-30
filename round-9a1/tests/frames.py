"""Round 9A.1 rendering rules, checked on the real page. Drawn in software: about rules, never about speed.
python3 round-9a1/tests/frames.py [--design V01 to V05, V08] [--size WxH]
1. Slow pictures never take away streets, trees, shadows, houses or fine detail, with the new records on.
2. The two records are made once, kept while nothing changes, and released when no 9A.1 design is on view.
3. Round 8 and Round 9A designs, and Lighter quality, never use them.
Needs the same packages as tests/site_smoke.py. Several minutes for each design without a graphics card."""
import argparse, base64, functools, http.server, pathlib, sys, threading, urllib.parse
import cv2, numpy as np
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parents[1]; REPO = HERE.parent; LAYERS = [HERE / 'src', REPO / 'round-9a' / 'preview']; fails = []
a = argparse.ArgumentParser(); a.add_argument('--design', default='V01'); a.add_argument('--size', default='960x600'); o = a.parse_args(); W, H_ = map(int, o.size.split('x')); PLACE = {'V01': 'chevy-chase', 'V02': 'chevy-chase', 'V03': 'chevy-chase', 'V04': 'capitol-hill', 'V05': 'capitol-hill', 'V06': 'dupont-circle', 'V07': 'dupont-circle', 'V08': 'wisconsin-avenue', 'V09': 'wisconsin-avenue', 'V10': 'wisconsin-avenue'}[o.design]; OLD = o.design.replace('V', 'S')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def translate_path(self, path):
        rel = urllib.parse.unquote(urllib.parse.urlsplit(path).path).lstrip('/')
        return next((str(r / rel) for r in LAYERS if (r / rel).is_file()), str(REPO / 'missing'))
def check(name, ok, info=''):
    print('PASS ' if ok else 'FAIL ', name, info, flush=True); ok or fails.append(name)
CLOCK = """Object.defineProperty(window,'devicePixelRatio',{get:()=>1});
const now0=performance.now.bind(performance),raf0=window.requestAnimationFrame.bind(window);let skew=0,Q=[],own=false;performance.now=()=>now0()+skew;
window.requestAnimationFrame=f=>own?(Q.push(f),Q.length):raf0(t=>f(t+skew));
window.K={own(v){own=v;if(!v){const q=Q;Q=[];q.forEach(f=>window.requestAnimationFrame(f))}},
 async run(n,ms,fn){for(let i=0;i<n;i++){skew+=ms;if(fn)fn(i);const q=Q;Q=[];const t=performance.now();q.forEach(f=>f(t));if(i%8===7)await new Promise(r=>setTimeout(r,0))}},
 // while quiet, only the records are really drawn (pictures are slow here); everything that decides what is drawn still runs
 quiet(v){const r=rezone.ren;if(v){r.__r=r.__r||r.render;r.render=function(s,c){if(Probe.busyNow)return r.__r.call(r,s,c)}}else if(r.__r)r.render=r.__r},
 state(){const R=rezone,T=[...R.tiles.values()],near=T.filter(t=>t.near&&t.near.gm);R.N.trees(true);
  return {fineBox:document.getElementById('fine').checked,treeBox:document.getElementById('trees').checked,streets:near.length,shown:near.filter(t=>t.near.gm.visible&&t.nearU.value===1&&t.near.gm.parent===t.grp).length,fine:R.U.fine.value,shade:R.U.shOn.value,trees:R.N.trees_[0]+R.N.trees_[1],houses:R.N.cells,marks:Stage.get('marks').on,street:Stage.get('street').on,lighter:Look.light(),quality:Look.state.quality}},
 rec(){return {on:Look.u.v91.value,made:Probe.made,sky:!!Look.u.svT.value,cells:Look.u.svO.value.w,textures:rezone.ren.info.memory.textures,error:Probe.error}}}"""
s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=s.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); g = b.new_page(viewport=dict(width=W, height=H_)); g.set_default_timeout(900000); err = []
    g.on('pageerror', lambda e: err.append(str(e)[:300])); g.on('console', lambda m: err.append(m.text[:300]) if m.type == 'error' and '404' not in m.text else None); g.add_init_script(CLOCK)
    g.goto(f'http://127.0.0.1:{s.server_port}/review.html'); g.wait_for_function('window.Review&&Review.ready'); J = lambda e, a=None: g.evaluate(e, a)
    SETTLE = "async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),t=performance.now();let q=0;while(q<6&&performance.now()-t<800000){await w(250);const R=rezone;q=R.N.busy()||Street.busy()||R.simple.busy()||Examples.busy()?0:q+1}return q>=6}"
    def show(i, light='late'):
        for _ in range(2): J("o=>Review.set(o)", dict(place=PLACE, id=i, v=0, view='corner', light=light)); g.wait_for_timeout(700)
        ok = J(SETTLE); ok or check(f'{i} settles', False)
    def shot(): return cv2.imdecode(np.frombuffer(base64.b64decode(J("(()=>{const R=rezone;R.redraw();R.N.trees(true);R.N.maps();Contact.render(R.ren,R.scene,R.cam,R.V);return R.ren.domElement.toDataURL('image/png')})()").split(',')[1]), np.uint8), 1).astype(int)
    held = lambda: (J('K.quiet(false)'), shot(), J('K.quiet(true)'), J('K.rec()'))[3]   # pictures reach the graphics card when first drawn, so draw once before counting
    J('K.quiet(true)'); show(OLD); r = held(); check(f'{OLD} draws the Round 9A way: no records, switch off', r['on'] == 0 and not r['sky'] and r['made'] == 0, r); t0 = r['textures']
    show(o.design); r = J('K.rec()'); check(f'{o.design} makes its records without an error', r['on'] == 2 and r['sky'] and r['made'] == 1 and not r['error'], r)
    J('K.quiet(false)'); A = shot(); J('K.quiet(true)'); J('K.own(true)'); J('K.run(30,16)'); a0 = J('K.state()'); check('the scene has streets, trees, houses and shadows', a0['shown'] > 0 and a0['trees'] > 50 and a0['houses'] > 3 and a0['shade'] > 0, a0)
    for n in (1, 3):
        for _ in range(n): J("()=>{const s={...rezone.V.st};return K.run(40,130,i=>{rezone.V.st.x=s.x+(i%2?.3:-.3);rezone.redraw()}).then(()=>{rezone.V.st.x=s.x;rezone.redraw();return K.run(60,16)})}")
        c = J('K.state()'); d = {k: [a0[k], c[k]] for k in a0 if a0[k] != c[k]}; check(f'after {n} more long run{"s" if n > 1 else ""} of slow pictures everything is still there', not d, d)
    r = J('K.rec()'); check('the records were kept, not made again', r['made'] == 1 and r['on'] == 2, r); J('K.own(false)'); J(SETTLE); J('K.quiet(false)'); B = shot(); J('K.quiet(true)'); d = float(np.abs(A - B).mean()) if A.shape == B.shape else 999; check('the same picture from the same camera', d < .5, f'mean difference {d:.2f} of 255')
    show(o.design, 'review'); r = J('K.rec()'); check('a new light makes one new street record', r['made'] == 2 and r['on'] == 2, r)
    J("Look.quality('light');rezone.quality()"); g.wait_for_timeout(1500); r = J('K.rec()'); check('Lighter quality turns them off', not J('Look.light()') or r['on'] == 0 and not r['sky'], r); check('Lighter quality was really chosen', J('Look.light()'))
    J("Look.quality('auto');rezone.quality()"); show('r8'); r = J('K.rec()'); check('Round 8 uses none', r['on'] == 0 and not r['sky'], r)
    show(OLD); held(); show(o.design); held(); show(OLD); n1 = held()['textures']; show(o.design); held(); show(OLD); r = held(); check('switching back and forth leaves nothing behind', r['on'] == 0 and not r['sky'] and r['textures'] <= n1, [n1, r['textures']])
    check('no page errors', not err, err[:3]); b.close()
s.shutdown(); print(f'{len(fails)} FAILED: ' + '; '.join(fails) if fails else 'All passed.'); sys.exit(bool(fails))
