"""While the map moves its picture gets smaller, and the canvas does not. Checked on the real page, in software: about rules, never about speed.
python3 round-9a1/tests/steady.py [--save DIR]      about two minutes
1. The canvas keeps its size at every level, near, far and with contact shading off. The old way still works where the new one cannot.
2. The smaller picture looks like the old way's, and the full picture after a move is exactly the one before it.
3. Many moves leave no textures behind. Saved pictures of another size are never drawn small.
4. The map keeps drawing after the browser loses the graphics card for a moment and gets it back. --lost runs only this part.
   Not checked: streets and brick come back black until the page is reloaded. The live map did this before the freeze fix too.
Needs the same packages as tests/site_smoke.py."""
import argparse, base64, functools, http.server, pathlib, sys, threading, urllib.parse
import cv2, numpy as np
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parents[1]; LAYERS = [HERE / 'src', HERE.parent / 'round-9a' / 'preview']; fails = []
a = argparse.ArgumentParser(); a.add_argument('--save'); a.add_argument('--lost', action='store_true'); o = a.parse_args()
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def translate_path(self, path):
        rel = urllib.parse.unquote(urllib.parse.urlsplit(path).path).lstrip('/'); return next((str(r / rel) for r in LAYERS if (r / rel).is_file()), str(HERE / 'missing'))
def check(name, ok, info=''): print('PASS ' if ok else 'FAIL ', name, info, flush=True); ok or fails.append(name)
s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=s.serve_forever, daemon=True).start()
JS = """window.T9={snap(){const R=rezone,c=R.ren.domElement,k=document.createElement('canvas');k.width=960;k.height=600;R.place();Stage.frame();Contact.render(R.ren,R.scene,R.cam,R.V);const x=k.getContext('2d');x.imageSmoothingQuality='low';x.drawImage(c,0,0,960,600);return{canvas:[c.width,c.height],drawn:R.drawn,active:Contact.active,textures:R.ren.info.memory.textures,url:k.toDataURL('image/png')}},
 set(level,steady){const M=rezone.Motion;M.use(0,0);M.steady=steady;rezone.fit();M.use(level,0);return T9.snap()}}"""
def pic(r): return cv2.imdecode(np.frombuffer(base64.b64decode(r['url'].split(',')[1]), np.uint8), 1).astype(int)
def lost(b):
    g = b.new_page(viewport=dict(width=960, height=600)); g.set_default_timeout(120000); err = []; g.on('pageerror', lambda e: err.append(str(e)[:300])); g.goto(f'http://127.0.0.1:{s.server_port}/review.html'); g.wait_for_function('window.Review&&Review.ready&&rezone.frames>5')
    n = lambda: g.evaluate('rezone.frames'); more = lambda k: (g.evaluate('rezone.redraw()'), g.wait_for_function('k=>rezone.frames>k', arg=k, timeout=30000))
    g.evaluate("window.L_=rezone.ren.getContext().getExtension('WEBGL_lose_context');L_.loseContext();rezone.redraw()"); g.wait_for_timeout(1500); gone = g.evaluate('rezone.ren.getContext().isContextLost()'); g.evaluate('L_.restoreContext()'); g.wait_for_timeout(500); k = n()
    try: more(k); more(n()); ok = True
    except Exception: ok = False
    check('the map draws again after the graphics card was lost and came back', gone and ok and not g.evaluate('rezone.ren.getContext().isContextLost()'), [k, n()])
    # the page's own next picture, read before the browser clears it
    v = g.evaluate("(()=>{const R=rezone,c=R.ren.domElement,k=document.createElement('canvas');k.width=96;k.height=60;try{Contact.render(R.ren,R.scene,R.cam,R.V)}catch(e){return 0}const x=k.getContext('2d');x.drawImage(c,0,0,96,60);const d=x.getImageData(0,0,96,60).data,s=new Set();for(let i=0;i<d.length;i+=4)s.add(d[i]<<16|d[i+1]<<8|d[i+2]);return s.size})()"); check('and there is a picture, not one flat color', v > 100, v); check('no page errors while it was lost', not err, err[:3]); g.close()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); lost(b)
    if o.lost: b.close(); s.shutdown(); print(f'{len(fails)} FAILED' if fails else 'All passed.'); sys.exit(bool(fails))
    g = b.new_page(viewport=dict(width=960, height=600)); g.set_default_timeout(600000); err = []
    g.on('pageerror', lambda e: err.append(str(e)[:300])); g.on('console', lambda m: err.append(m.text[:300]) if m.type == 'error' and '404' not in m.text or 'GL_INVALID' in m.text else None)
    g.goto(f'http://127.0.0.1:{s.server_port}/review.html'); g.wait_for_function('window.Review&&Review.ready'); J = lambda e, a=None: g.evaluate(e, a); J(JS)
    J("Review.set({place:'chevy-chase',id:'S01',v:0,view:'block',light:'review'})"); g.wait_for_function('!rezone.N.busy()&&!Street.busy()')
    # stop the page's own drawing, so that each picture is made here
    J("rezone.Motion.SIZE=[0,4e5,3e5,2e5];rezone.Motion.hold=true;rezone.noAuto=true;Contact.set(Contact.on);window.requestAnimationFrame=()=>0"); g.wait_for_timeout(1500)
    ROWS = [('near', '', True), ('near, shading off', 'Contact.set(false)', False), ('far', "Contact.set(true);Object.assign(rezone.V,{st:null,d:1400,pitch:.8})", False)]
    for name, before, shaded in ROWS:
        J(before + ';0'); g.wait_for_timeout(200); J('T9.snap()'); full = J('T9.set(0,true)'); new = J('T9.set(3,true)'); old = J('T9.set(3,false)'); back = J('T9.set(0,true)'); n = [new['canvas'], new['drawn']]
        check(f'{name}: the canvas keeps its size and the picture gets smaller', new['canvas'] == [960, 600] and new['drawn'][0] < 620 and old['canvas'] == new['drawn'], [n, old['canvas']]); check(f'{name}: contact shading is {"on" if shaded else "off"}', new['active'] == shaded and full['active'] == shaded)
        A, B, F, K = map(pic, (new, old, full, back)); d = np.abs(A - B); e = np.abs(F - K); base = np.abs(F - B).mean(); check(f'{name}: looks like the old way', d.mean() < 1.5 and (d.max(2) > 24).mean() < .01, f'mean {d.mean():.2f}, over 24 of 255: {(d.max(2) > 24).mean():.2%}, old way against full size {base:.2f}'); check(f'{name}: exactly the same after the move', e.max() == 0, int(e.max()))
        if o.save: [cv2.imwrite(f'{o.save}/{name.split(",")[0]}{len(name)}-{k}.png', v.astype(np.uint8)) for k, v in dict(new=A, old=B, full=F).items()]
    t = J("(()=>{const out=[];for(let i=0;i<4;i++){for(const l of [2,3,0])T9.set(l,true);out.push(T9.snap().textures)}return out})()"); check('many moves leave nothing more behind than one', max(t) == t[0], t)
    J("Contact.set(false);Contact.set(true);delete rezone.V.st;0")
    r = J("(()=>{const R=rezone;R.Motion.use(3,0);R.ren.setPixelRatio(1);R.ren.setSize(400,300,false);const r=T9.snap(),q=R.ren.getDrawingBufferSize(new THREE.Vector2()),g=Contact.goal(R.ren,new THREE.Vector2());R.Motion.use(0,0);R.fit();return[r.canvas,[g.x,g.y],[q.x,q.y]]})()"); check('a saved picture of another size is drawn whole', r[0] == r[1] == r[2] == [400, 300], r)
    r = J("(()=>{const q=Contact.scales;Contact.scales=()=>false;const a=T9.set(3,true).canvas;rezone.Motion.use(0,0);const b=T9.snap().canvas;Contact.scales=q;rezone.fit();return[a,b]})()"); check('where a browser cannot do it, the old way still works', r[0][0] < 620 and r[1] == [960, 600], r)
    J("Look.quality('light');rezone.fit()"); r = J('T9.snap()'); check('Lighter quality keeps one picture and no shading', not r['active'] and J('Contact.pixels') == 960 * 600, J('Contact.pixels')); check('the canvas leaves smoothing to the picture', not J('rezone.ren.getContext().getContextAttributes().antialias')); check('no page errors', not err, err[:3]); b.close()
s.shutdown(); print(f'{len(fails)} FAILED: ' + '; '.join(fails) if fails else 'All passed.'); sys.exit(bool(fails))
