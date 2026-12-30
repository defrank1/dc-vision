"""Round 9A.2 on this computer: files in round-9a2/src first, then Round 9A.1, then the untouched Round 9A preview.
python3 round-9a2/tools/serve.py [--port N] [--before] [--bar]
--bar adds the pilot's own buttons; --before leaves this round's files out, for matched pictures"""
import argparse, http.server, io, pathlib, urllib.parse
from page import page
HERE = pathlib.Path(__file__).resolve().parent.parent
a = argparse.ArgumentParser(); a.add_argument('--port', type=int, default=8192); a.add_argument('--before', action='store_true'); a.add_argument('--bar', action='store_true'); o = a.parse_args()
LAYERS = ([] if o.before else [HERE / 'src']) + [HERE.parent / 'round-9a1' / 'src', HERE.parent / 'round-9a' / 'preview']
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        rel = urllib.parse.unquote(urllib.parse.urlsplit(path).path).lstrip('/')
        for root in LAYERS:
            p = (root / rel).resolve()
            if p.is_relative_to(root) and p.exists() and not (p.is_dir() and root is not LAYERS[-1]): return str(p)
        return str(LAYERS[-1] / 'missing')
    def send_head(self):   # the one line this round adds to the page
        p = pathlib.Path(self.translate_path(self.path))
        if o.before or p.name != 'index.html' or not p.is_file(): return super().send_head()
        b = page(p.read_text(), o.bar).encode(); self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Content-Length', str(len(b))); self.end_headers(); return io.BytesIO(b)
    def log_message(self, *a): pass
    def end_headers(self): self.send_header('Cache-Control', 'no-cache'); super().end_headers()
s = http.server.ThreadingHTTPServer(('127.0.0.1', o.port), H)
print(f'http://127.0.0.1:{o.port}/index.html', flush=True)
try: s.serve_forever()
except KeyboardInterrupt: pass
