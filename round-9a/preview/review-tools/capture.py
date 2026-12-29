"""Makes the Round 9A pictures again. usage: python3 review-tools/capture.py <folder> [place ...]
Needs: pip install playwright && playwright install chromium"""
import base64, functools, http.server, json, os, pathlib, sys, threading
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parents[1]; out = pathlib.Path(sys.argv[1]).resolve(); out.mkdir(parents=True, exist_ok=True)
S = {'chevy-chase': ['S01', 'S02', 'S03'], 'capitol-hill': ['S04', 'S05'], 'dupont-circle': ['S06', 'S07'], 'wisconsin-avenue': ['S08', 'S09', 'S10'], 'larger-site': ['S10']}
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=str(root))); threading.Thread(target=srv.serve_forever, daemon=True).start()
def shots(p):
    big = p == 'larger-site'
    for i in ['today', 'r8'] + S[p]:
        for v in ('block', 'sidewalk'): yield i, 0, v, 'review'
    for i in S[p]:
        yield i, 0, 'front', 'review'; yield i, 0, 'corner', 'review'
        if not big: yield i, 1, 'corner', 'review'
    if not big:
        for i in ['today', 'r8'] + S[p]: yield i, 0, 'sidewalk', 'golden'
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader']); g = b.new_page(viewport={'width': 1280, 'height': 720}); g.set_default_timeout(600000)
    g.goto(f'http://127.0.0.1:{srv.server_port}/review.html'); g.wait_for_function('window.Review && Review.ready')
    for p in sys.argv[2:] or S:
        for i, v, view, light in shots(p):
            o = dict(place=p, id=i, v=v, view=view, light=light); g.evaluate('o => Review.set(o)', o); g.wait_for_timeout(1500); g.evaluate('o => Review.set(o)', o)
            u = g.evaluate("async () => { const c = await Examples.shoot({ size: [1920, 1080], credit: false }); return c.toDataURL('image/jpeg', .92) }"); f = out / f'{p}-{i.replace("S", "design-")}-m{v+1}-{view}-{light}.jpg'; f.write_bytes(base64.b64decode(u.split(',')[1])); print(f.name, flush=True)
    b.close()
