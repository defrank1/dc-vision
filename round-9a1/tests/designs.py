"""Opens every 9A.1 design from the review bar of a folder made by build.py --page, and looks for errors. In software: says nothing about speed.
python3 round-9a1/tests/designs.py FOLDER computer|phone [V01,V02,...] [picture folder]"""
import functools, http.server, json, pathlib, sys, threading
from playwright.sync_api import sync_playwright
root = pathlib.Path(sys.argv[1]).resolve(); kind = sys.argv[2]; only = sys.argv[3].split(',') if len(sys.argv) > 3 else None; out = pathlib.Path(sys.argv[4]) if len(sys.argv) > 4 else None; fails = []
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
def check(n, ok, i=''): print('PASS ' if ok else 'FAIL ', n, i, flush=True); ok or fails.append(n)
s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=str(root))); threading.Thread(target=s.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); o = {k: v for k, v in p.devices['iPhone 13'].items() if k != 'default_browser_type'} if kind == 'phone' else dict(viewport=dict(width=1100, height=680))
    g = b.new_context(**o).new_page(); g.set_default_timeout(900000); err = []; g.on('pageerror', lambda e: err.append(str(e)[:300])); g.on('console', lambda m: err.append(m.text[:300]) if m.type == 'error' or 'GL_INVALID' in m.text else None); g.on('response', lambda r: err.append(r.url) if r.status >= 400 and 'favicon' not in r.url else None)
    g.goto(f'http://127.0.0.1:{s.server_port}/index.html'); g.wait_for_function('window.Review&&Review.ready'); D = g.evaluate("Object.entries(Studies.D).filter(q=>q[0][0]==='V'&&/^V\\d\\d$/.test(q[0])).map(q=>[q[0],q[1].site])"); check('all ten designs are listed', len(D) == 10, len(D))
    for i, place in D:
        if only and i not in only: continue
        n = len(err)
        if g.evaluate('Review.place') != place: g.evaluate("p=>document.querySelector(`#rev [data-place=\"${p}\"]`).click()", place); g.wait_for_function("p=>Review.place===p&&!!Review.id", arg=place)
        g.evaluate("i=>document.querySelector(`#rev [data-id=\"${i}\"]`).click()", i); g.wait_for_timeout(600); g.wait_for_function("i=>Review.id===i&&!rezone.N.busy()&&!Street.busy()&&!Examples.busy()", arg=i); g.wait_for_timeout(400)
        r = g.evaluate("()=>{const R=rezone,I=R.ren.info;I.autoReset=false;I.reset();R.place();Contact.render(R.ren,R.scene,R.cam,R.V);const o={triangles:I.render.triangles,calls:I.render.calls,frame:Studies.frame&&Studies.frame.id,rules:Look.u.v91.value,materials:document.querySelectorAll('#rev [data-v]').length,sky:Probe.error||''};I.autoReset=true;return o}")
        check(f'{i} opens and draws, {kind}', r['frame'] == i and r['rules'] == 2 and not r['sky'] and len(err) == n, json.dumps(r) + str(err[n:n + 2]))
        if out: g.evaluate("document.getElementById('rev').style.visibility='hidden'"); g.screenshot(path=str(out / f'{kind}-{i}.png')); g.evaluate("document.getElementById('rev').style.visibility=''")
    b.close()
s.shutdown(); print(f'{len(fails)} FAILED: ' + '; '.join(fails) if fails else 'All passed.'); sys.exit(bool(fails))
