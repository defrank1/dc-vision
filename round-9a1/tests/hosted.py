"""Opens a folder made by build.py --page the way a hosted page runs it: inside a sandboxed frame, at a computer's and a phone's size.
It emulates screen size and touch only. It does not show how a real phone or its memory copes.
python3 round-9a1/tests/hosted.py FOLDER [phone|computer] [picture.png]"""
import functools, http.server, pathlib, sys, threading
from playwright.sync_api import sync_playwright
root = pathlib.Path(sys.argv[1]).resolve(); kind = sys.argv[2] if len(sys.argv) > 2 else 'phone'; fails = []
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        if self.path == '/frame': b = b'<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%}iframe{border:0;width:100%;height:100%;display:block}</style><iframe sandbox="allow-scripts allow-same-origin" allow="clipboard-write" src="/index.html"></iframe>'; self.send_response(200); self.send_header('Content-Type', 'text/html'); self.end_headers(); self.wfile.write(b)
        else: super().do_GET()
def check(n, ok, i=''): print('PASS ' if ok else 'FAIL ', n, i, flush=True); ok or fails.append(n)
s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=str(root))); threading.Thread(target=s.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); o = {k: v for k, v in p.devices['iPhone 13'].items() if k != 'default_browser_type'} if kind == 'phone' else dict(viewport=dict(width=1440, height=820))
    c = b.new_context(**o); g = c.new_page(); g.set_default_timeout(900000); err = []; miss = []; g.on('pageerror', lambda e: err.append(str(e)[:300])); g.on('response', lambda r: miss.append(r.url) if r.status >= 400 and 'favicon' not in r.url else None)
    g.goto(f'http://127.0.0.1:{s.server_port}/frame'); f = next(x for x in g.frames if x.url.endswith('/index.html')); f.wait_for_function('window.Review&&Review.ready'); check('the page starts inside a sandboxed frame', True)
    w, h = f.evaluate('[innerWidth,innerHeight]'); f.click('#rev [data-place="chevy-chase"]'); f.wait_for_function("Review.id&&!rezone.N.busy()&&!Street.busy()"); check('a tap opens Garden villa', f.evaluate('Review.id') == 'V01', f.evaluate('Review.id'))
    r = f.evaluate("(()=>{const b=document.getElementById('rev').getBoundingClientRect();return [b.left,b.right,b.top,b.bottom].map(Math.round)})()"); check('the controls stay on screen', r[0] >= 0 and r[1] <= w and r[2] >= 0 and r[3] <= h, [r, w, h]); check('and leave at least a third of the picture free', r[2] >= h / 3, r)
    check('nothing is wider than the screen', f.evaluate('document.documentElement.scrollWidth<=innerWidth')); u = f.evaluate("[...document.querySelectorAll('#rev button')].map(b=>Math.round(b.getBoundingClientRect().height))"); print('NOTE  button heights', min(u), 'to', max(u))
    if len(sys.argv) > 3: g.screenshot(path=sys.argv[3])
    f.click('#rev [data-place="wisconsin-avenue"]'); f.wait_for_function("Review.id==='V08'&&!rezone.N.busy()&&!Street.busy()"); check('a tap then opens The Wave', True)
    if len(sys.argv) > 3: g.screenshot(path=sys.argv[3].replace('.png', '-wave.png'))
    f.evaluate("document.querySelector('#rev [data-save]').click()"); f.wait_for_selector('dialog img'); check('Save picture shows the picture when saving is not offered', True); f.click('dialog button'); f.evaluate('Speed.open()'); check('Check speed opens', f.is_visible('#spd [data-a=go]')); f.click('#spd [data-a=close]')
    check('no page errors', not err, err[:3]); check('no missing files', not miss, miss[:5]); b.close()
s.shutdown(); print(f'{len(fails)} FAILED: ' + '; '.join(fails) if fails else 'All passed.'); sys.exit(bool(fails))
