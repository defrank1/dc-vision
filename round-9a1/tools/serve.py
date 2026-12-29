"""Round 9A.1 on this computer: files in round-9a1/src first, then the untouched Round 9A preview for everything else.
python3 round-9a1/tools/serve.py [--port N] [--src DIR]      then open /review.html"""
import argparse, http.server, pathlib, urllib.parse
HERE = pathlib.Path(__file__).resolve().parent.parent
a = argparse.ArgumentParser(); a.add_argument('--port', type=int, default=8191); a.add_argument('--src', default=str(HERE / 'src')); o = a.parse_args()
LAYERS = [pathlib.Path(o.src).resolve(), (HERE.parent / 'round-9a' / 'preview').resolve()]
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        rel = urllib.parse.unquote(urllib.parse.urlsplit(path).path).lstrip('/')
        for root in LAYERS:
            p = (root / rel).resolve()
            if p.is_relative_to(root) and p.exists() and not (p.is_dir() and root is LAYERS[0]): return str(p)
        return str(LAYERS[-1] / 'missing')
    def log_message(self, *a): pass
    def end_headers(self): self.send_header('Cache-Control', 'no-cache'); super().end_headers()
s = http.server.ThreadingHTTPServer(('127.0.0.1', o.port), H)
print(f'http://127.0.0.1:{o.port}/review.html', flush=True)
try: s.serve_forever()
except KeyboardInterrupt: pass
