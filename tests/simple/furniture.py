"""Street signs, lamps, bus stops and Metro entrances on the real page. Drawn in software: about what is drawn, never about speed.
python3 tests/simple/furniture.py [--save DIR]      a few minutes
1. They arrive, nothing fails, and nothing is left waiting. 2. Switched off, or when their files do not arrive, the map is the one without them.
3. They come back after the browser loses the graphics card. Needs the same packages as tests/site_smoke.py."""
import argparse, base64, sys; sys.dont_write_bytecode = True
from ui import *
a = argparse.ArgumentParser(); a.add_argument('--save'); o = a.parse_args(); bad = []
def ok(n, v, info=''): print('PASS ' if v else 'FAIL ', n, info, flush=True); v or bad.append(n)
# a spot on 17th Street NW near Q with lamps, signals, signs and a bus stop
AT = "()=>{const q=Stage.X.origin(),x=396664-q[0],y=138128-q[1];Object.assign(rezone.V,{x,y,d:90,pitch:.5,yaw:-.0438,st:{x,y,yaw:-.0438,pitch:-.07,eye:4,fov:58,near:.3}});rezone.redraw()}"
def start(before=''):
    g = page(960, 600, before=before); g.wait_for_selector('[data-station]'); g.evaluate("rezone.noAuto=true"); g.evaluate(AT); return g
def shot(g, name=''):
    settle(g, 150); g.wait_for_function("!window.Detail||!Detail.busy()", timeout=150000); g.wait_for_timeout(600)
    s = g.evaluate("(()=>{const R=rezone;R.place();Stage.frame();R.N.trees(true);R.N.changed();R.N.maps();Contact.render(R.ren,R.scene,R.cam,R.V);return R.ren.domElement.toDataURL('image/png')})()"); m = cv2.imdecode(np.frombuffer(base64.b64decode(s.split(',')[1]), np.uint8), 1)
    if o.save: cv2.imwrite(f'{o.save}/{name}.png', m)
    return m.astype(int)
diff = lambda x, y: float((np.abs(x - y).max(2) > 24).mean() * 100)
g = start()
A = shot(g, 'on'); i = g.evaluate('Detail.info()'); ok('it arrives, with signs painted and room for all', i['state'] == 2 and i['items'] > 500 and i['plates'] > 20 and not i['waiting'] and not i['noRoom'], {k: i[k] for k in ('squares', 'items', 'near', 'plates', 'faces', 'drawCalls')})
g.evaluate("document.getElementById('furn').click()"); B = shot(g, 'off'); g.evaluate("document.getElementById('furn').click()"); C = shot(g, 'again'); ok('off and on again gives the same picture', diff(A, C) < .02 < diff(A, B), [diff(A, C), diff(A, B)])
g.evaluate("window.L_=rezone.ren.getContext().getExtension('WEBGL_lose_context');L_.loseContext()"); g.wait_for_timeout(1000); g.evaluate("L_.restoreContext()"); g.wait_for_timeout(3000)
for _ in range(8):
    D = shot(g, 'back')
    if diff(A, D) < .1: break
ok('after a lost graphics card it looks the same', diff(A, D) < .1, f'{diff(A, D):.3f}%'); ok('no errors', not [e for e in g.err if 'CONTEXT_LOST' not in e and 'Context Lost' not in e and 'does not belong to this context' not in e], g.err[:3]); close(g)
g = start("const f0=fetch;window.fetch=(u,...a)=>/street\\/detail\\//.test(u)?Promise.reject(Error('blocked')):f0(u,...a)"); E = shot(g, 'blocked'); ok('without its files the map is the one with it off', diff(B, E) < .02 and g.evaluate('Detail.info().state') == -1, f'{diff(B, E):.3f}%, largest {np.abs(B - E).max()}'); close(g)
print('All passed.' if not bad else f'{len(bad)} failed: {bad}'); sys.exit(bool(bad))
