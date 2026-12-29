"""Runs the "Check speed" page once in software and saves what it reports. Tests that the tool works and records triangles, draw calls and memory.
The times it saves are from a computer without a graphics chip: never quote them as the speed of a real computer.
python3 round-9a1/tests/speed.py OUT.json [folder made by build.py]"""
import functools, http.server, json, pathlib, sys, threading, urllib.parse
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parents[1]; LAYERS = [pathlib.Path(sys.argv[2])] if len(sys.argv) > 2 else [HERE / 'src', HERE.parent / 'round-9a' / 'preview']
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def translate_path(self, path):
        rel = urllib.parse.unquote(urllib.parse.urlsplit(path).path).lstrip('/') or 'index.html'; return next((str(r / rel) for r in LAYERS if (r / rel).is_file()), str(HERE / 'missing'))
s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=s.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); g = b.new_page(viewport=dict(width=1280, height=800)); g.set_default_timeout(3000000); err = []
    g.on('pageerror', lambda e: err.append(str(e)[:300])); g.goto(f'http://127.0.0.1:{s.server_port}/' + ('index.html' if len(sys.argv) > 2 else 'review.html') + '#speed'); g.wait_for_selector('#spd [data-a=go]'); g.evaluate('Speed.SECS=3,Speed.STILL=2'); g.click('#spd [data-a=go]')
    was = ''
    while True:
        g.wait_for_timeout(3000); t = g.inner_text('#spd'); n = t.split('\n')[2] if t.startswith('Checking') and len(t.split('\n')) > 2 else ''
        if n and n != was: print(n, flush=True); was = n
        if g.evaluate('!!Speed.failed'): print('FAILED', g.evaluate('Speed.failed')); sys.exit(1)
        if g.evaluate('!!Speed.result&&!Speed.running'): break
    r = g.evaluate('Speed.result'); r['errors'] = err; pathlib.Path(sys.argv[1]).write_text(json.dumps(r, indent=1)); print(g.evaluate('Speed.text()')); print('errors', err); b.close()
s.shutdown(); sys.exit(bool(err) or not r['software'])
