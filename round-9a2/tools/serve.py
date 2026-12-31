"""Round 9A.2 on this computer: files in round-9a2/src first, then Round 9A.1, then the untouched Round 9A preview.
python3 round-9a2/tools/serve.py [--port N] [--before] [--bar] [--together] [--detail FOLDER]
--bar adds the pilot's own buttons; --before leaves this round's files out, for matched pictures
--detail serves the built data from another folder, such as the public version
--together opens the 9A.1 buildings with the street detail around them"""
import argparse, http.server, io, pathlib, urllib.parse
from page import page, together
HERE = pathlib.Path(__file__).resolve().parent.parent
a = argparse.ArgumentParser(); a.add_argument('--port', type=int, default=8192); a.add_argument('--before', action='store_true'); a.add_argument('--bar', action='store_true'); a.add_argument('--together', action='store_true'); a.add_argument('--detail', type=pathlib.Path); o = a.parse_args()
LAYERS = ([HERE / 'together'] if o.together else []) + ([] if o.before else [HERE / 'src']) + [HERE.parent / 'round-9a1' / 'src', HERE.parent / 'round-9a' / 'preview']
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        rel = urllib.parse.unquote(urllib.parse.urlsplit(path).path).lstrip('/')
        if o.detail and rel.startswith('street/detail/'):
            p = (o.detail / rel[14:]).resolve(); return str(p if p.is_relative_to(o.detail.resolve()) and p.is_file() else LAYERS[-1] / 'missing')
        for root in LAYERS:
            p = (root / rel).resolve()
            if p.is_relative_to(root) and p.exists() and not (p.is_dir() and root is not LAYERS[-1]): return str(p)
        return str(LAYERS[-1] / 'missing')
    def send_head(self):   # the one line this round adds to the page
        p = pathlib.Path(self.translate_path(self.path))
        if o.together and p.name == 'index.html': p = HERE.parent / 'round-9a1/src/review.html'
        if o.before or p.name not in ('index.html', 'review.html') or not p.is_file(): return super().send_head()
        b = (together(p.read_text()) if o.together else page(p.read_text(), o.bar)).encode(); self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Content-Length', str(len(b))); self.end_headers(); return io.BytesIO(b)
    def log_message(self, *a): pass
    def end_headers(self): self.send_header('Cache-Control', 'no-cache'); super().end_headers()
s = http.server.ThreadingHTTPServer(('127.0.0.1', o.port), H)
print(f'http://127.0.0.1:{o.port}/index.html', flush=True)
try: s.serve_forever()
except KeyboardInterrupt: pass
