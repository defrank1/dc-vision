"""Fountains, statues and squares on the real page. Drawn in software: about what is drawn, never about speed.
python3 tests/simple/sites.py [--save DIR]      about two minutes
1. They arrive at Dupont Circle, full detail close by, simpler ones far off, and nothing fails. 2. Switched off, or when the files do not arrive, the map is the one without them, benches included.
3. On again gives the same picture. 4. The one tree that was really a statue is gone while the statue stands. 5. Every file in the list opens. Needs the same packages as tests/site_smoke.py."""
import argparse, base64, gzip, struct, sys; sys.dont_write_bytecode = True
from ui import *
a = argparse.ArgumentParser(); a.add_argument('--save'); o = a.parse_args(); bad = []; D = Path(__file__).resolve().parents[2] / 'site' / 'landmarks' / 'sites'
def ok(n, v, info=''): print('PASS ' if v else 'FAIL ', n, info, flush=True); v or bad.append(n)
L = json.loads((D / 'index.json').read_text())['sites']
def opens(f):
    b = gzip.decompress(f.read_bytes()); n = struct.unpack('<I', b[:4])[0]; h = json.loads(b[4:4 + n]); w = {'Int16Array': 2, 'Int8Array': 1, 'Uint8Array': 1, 'Uint16Array': 2, 'Uint32Array': 4}
    return len(h['levels']) and all(4 + n + at + l * w[c] <= len(b) and l for e in h['levels'] for c, at, l in (e[k] for k in 'PNCI'))
ok('every file opens, and none is left over', all(opens(D / (s['id'] + k)) for s in L for k in ('.bin', '-near.bin')) and {f.name for f in D.glob('*.bin')} == {s['id'] + k for s in L for k in ('.bin', '-near.bin')}, f'{len(L)} places')
far = lambda s: [t for t, i in s['hide'] if not (D.parents[1] / 'tiles' / f'{t}.json').exists() or i >= len(json.loads((D.parents[1] / 'tiles' / f'{t}.json').read_text())['b'])]
ok('every outline it stands in for is in the map, once', not [s['id'] for s in L if far(s)] and len({tuple(h) for s in L for h in s['hide']}) == sum(len(s['hide']) for s in L))
AT = "([E,N,yaw,pitch,eye])=>{const q=Stage.X.origin();Object.assign(rezone.V,{x:E-q[0],y:N-q[1],d:90,pitch:.5,yaw,st:{x:E-q[0],y:N-q[1],yaw,pitch,eye,fov:58,near:.3}});rezone.redraw()}"
DUP, THO = [396226, 137962.7, .42, .07, 1.7], [397222, 137548, 2.75, .2, 1.7]
def start(before=''): g = page(800, 500, before=before); g.wait_for_selector('[data-station]'); g.evaluate("rezone.noAuto=true"); return g
def shot(g, at, name):
    g.evaluate(AT, at); settle(g, 90); g.wait_for_function("!Detail.busy()&&!Sites.busy()", timeout=90000); g.wait_for_timeout(500)
    s = g.evaluate("(()=>{const R=rezone;R.place();Stage.frame();R.N.trees(true);R.N.changed();R.N.maps();Contact.render(R.ren,R.scene,R.cam,R.V);return R.ren.domElement.toDataURL('image/png')})()"); m = cv2.imdecode(np.frombuffer(base64.b64decode(s.split(',')[1]), np.uint8), 1)
    if o.save: cv2.imwrite(f'{o.save}/{name}.png', m)
    return m.astype(int)
diff = lambda x, y: float((np.abs(x - y).max(2) > 24).mean() * 100)
g = start(); A = shot(g, DUP, 'on'); i = {k: (l, n) for k, l, n in g.evaluate('Sites.info()')}
ok('the fountain is there in full, places farther off in a simpler shape', i.get('dupont', (9, 0))[0] == 0 and i['dupont'][1] > 30000 and i.get('scott', (0, 0))[0] == 2 and all(n for _, n in i.values()), i)
ok('its own benches stand in for the plain ones', g.evaluate("Sites.draws('benchwood',396232.45-399000+17,138000-137976.7)") and not g.evaluate("Sites.draws('benchwood',396232.45-399000+30,138000-137976.7)"))
g.evaluate("Stage.set('sites',false)"); B = shot(g, DUP, 'off'); g.evaluate("Stage.set('sites',true)"); C = shot(g, DUP, 'again'); ok('off and on again gives the same picture', diff(A, C) < .05 < 2 < diff(A, B), [diff(A, C), diff(A, B)])
T = shot(g, THO, 'thomas'); q = g.evaluate("(()=>{const o=Stage.X.origin();return [Stage.hidesTree(397228.5-o[0],137531.5-o[1]),Stage.hidesTree(397228.5-o[0],137540-o[1])]})()"); ok('the tree that was General Thomas is gone, and only that one', q == [True, False], q); ok('no errors', not g.err, g.err[:3]); close(g)
g = start("const f0=fetch;window.fetch=(u,...a)=>/landmarks\\/sites\\//.test(u)?Promise.reject(Error('blocked')):f0(u,...a)"); E = shot(g, DUP, 'blocked'); ok('without its files the map is the one with it off', diff(B, E) < .05, f'{diff(B, E):.3f}%'); ok('and says so once', len(g.err) == 1, g.err[:3]); close(g)
print('All passed.' if not bad else f'{len(bad)} failed: {bad}'); sys.exit(bool(bad))
