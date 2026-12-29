"""Runs the "Check speed" page once in software and saves what it reports. Tests that the tool works and records triangles, draw calls and memory.
The times it saves are from a computer without a graphics chip: never quote them as the speed of a real computer.
python3 round-9a1/tests/speed.py OUT.json [chevy-chase or wisconsin-avenue: only that place]"""
import functools, http.server, json, pathlib, sys, threading, urllib.parse
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parents[1]; LAYERS = [HERE / 'src', HERE.parent / 'round-9a' / 'preview']; ONLY = sys.argv[2] if len(sys.argv) > 2 else None
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def translate_path(self, path):
        rel = urllib.parse.unquote(urllib.parse.urlsplit(path).path).lstrip('/') or 'index.html'; return next((str(r / rel) for r in LAYERS if (r / rel).is_file()), str(HERE / 'missing'))
s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=s.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); g = b.new_page(viewport=dict(width=1280, height=800)); g.set_default_timeout(3000000); err = []
    g.on('pageerror', lambda e: err.append(str(e)[:300])); g.goto(f'http://127.0.0.1:{s.server_port}/' + 'review.html' + '#speed'); g.wait_for_selector('#spd [data-a=go]'); g.evaluate('o=>{Speed.SECS=12;Speed.STILL=2;Speed.only=o}', ONLY); g.click('#spd [data-a=go]')
    was = ''
    while True:
        g.wait_for_timeout(3000); t = g.inner_text('#spd'); n = t.split('\n')[2] if t.startswith('Checking') and len(t.split('\n')) > 2 else ''
        n += ' ' + g.evaluate("Speed.at+' '+[rezone.N.busy(),Street.busy(),rezone.simple.busy(),Examples.busy()].map(Number).join('')")
        if n != was: print(n, flush=True); was = n
        if g.evaluate('!!Speed.failed'): print('FAILED', g.evaluate('Speed.failed')); sys.exit(1)
        if g.evaluate('!!Speed.result&&!Speed.running'): break
    r = g.evaluate('Speed.result'); r['errors'] = err; pathlib.Path(sys.argv[1]).write_text(json.dumps(r, indent=1)); print(g.evaluate('Speed.text()')); print('errors', err); b.close()
s.shutdown(); sys.exit(bool(err) or not r['software'])
