"""Builds a preview of one exact version, clearly marked, at the same web path as the live site (/dc-vision/). It never publishes anything.
  python3 tools/preview.py                 build the last commit into build/preview
  python3 tools/preview.py --ref abc1234   build another commit, branch or tag
  python3 tools/preview.py --working       build the files as they are now, committed or not
  python3 tools/preview.py --serve         build, then open it in the browser. Control-C stops it
Every file is an exact copy, except that the two pages get a "PREVIEW" label. preview.json records the commit. Only Python 3 and git are needed."""
import argparse, datetime, io, json, pathlib, re, shutil, subprocess, sys, tarfile
ROOT = pathlib.Path(__file__).resolve().parents[1]; PREFIX = 'dc-vision'; PAGES = ('index.html', 'facades.html')
OPEN, CLOSE = '<!--preview-->', '<!--/preview-->'


def git(*a, text=True):
    r = subprocess.run(['git', *a], cwd=ROOT, capture_output=True, text=text)
    if r.returncode: sys.exit(r.stderr if text else r.stderr.decode())
    return r.stdout.strip() if text else r.stdout


def mark(html, label):
    """Adds the label just inside <head> and at the end of <body>. unmark() takes it out again, so a test can prove nothing else changed."""
    head = f'{OPEN}<meta name="robots" content="noindex">{CLOSE}'
    bar = (f'{OPEN}<style>#previewmark{{position:fixed;bottom:0;left:50%;transform:translateX(-50%);z-index:99999;pointer-events:none;background:#7a1f12;color:#fff;font:600 12px/1.3 system-ui,sans-serif;'
           f'padding:3px 12px;border-radius:7px 7px 0 0;white-space:nowrap}}@media(max-width:760px){{#previewmark{{bottom:auto;top:0;left:0;transform:none;border-radius:0 0 7px 0}}}}</style>'
           f'<div id="previewmark">PREVIEW {label} · not the live site</div>{CLOSE}')
    out, a = re.subn(r'(<head[^>]*>)', lambda m: m[1] + head, html, count=1)
    i = out.rfind('</body>')
    if not a or i < 0: sys.exit('A page has no <head> or </body>, so it cannot be labeled.')
    return out[:i] + bar + out[i:]


def unmark(html): return re.sub(re.escape(OPEN) + '.*?' + re.escape(CLOSE), '', html, flags=re.S)


START = '''"""Opens this preview on your own computer: python3 start-preview.py   (Control-C stops it)
Nothing is sent anywhere. --no-browser only starts it. PORT=8150 picks another port."""
import functools, http.server, os, pathlib, sys, threading, webbrowser
HERE = pathlib.Path(__file__).resolve().parent
class H(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path == '/': self.send_response(302); self.send_header('Location', '/dc-vision/'); self.end_headers()
        else: super().do_GET()
    def log_message(self, *a): pass
    def end_headers(self): self.send_header('Cache-Control', 'no-cache'); super().end_headers()
class S(http.server.ThreadingHTTPServer):
    def handle_error(self, *a): pass   # the browser drops downloads when a page is left
make = functools.partial(H, directory=str(HERE))
try: s = S(('127.0.0.1', int(os.environ.get('PORT', '8140'))), make)
except OSError: s = S(('127.0.0.1', 0), make)   # that port is taken: use any free one
url = f'http://127.0.0.1:{s.server_port}/dc-vision/'
print('The preview is at', url, flush=True); print('Keep this window open. Press Control-C to stop.', flush=True)
if '--no-browser' not in sys.argv: threading.Timer(.4, webbrowser.open, args=[url]).start()
try: s.serve_forever()
except KeyboardInterrupt: pass
'''


def build(ref='HEAD', out=None, working=False):
    out = pathlib.Path(out or ROOT / 'build' / 'preview').resolve(); note = out / 'preview.json'
    if out.exists() and any(out.iterdir()) and not note.exists(): sys.exit(f'{out} holds something else. Choose an empty folder with --out.')
    sha = git('rev-parse', '--verify', ref + '^{commit}'); dirty = working and bool(git('status', '--porcelain', '--', 'site'))
    if not working and ref == 'HEAD' and git('status', '--porcelain', '--', 'site'): print('NOTE  site has changes that are not committed. They are left out. Use --working to include them.')
    if out.exists(): shutil.rmtree(out)
    out.mkdir(parents=True); site = out / PREFIX
    if working: shutil.copytree(ROOT / 'site', site, ignore=shutil.ignore_patterns('.DS_Store'))
    else:
        with tarfile.open(fileobj=io.BytesIO(git('archive', sha, 'site', text=False))) as t: t.extractall(out, filter='data') if hasattr(tarfile, 'data_filter') else t.extractall(out)
        (out / 'site').rename(site)
    label = sha[:7] + (' + uncommitted changes' if dirty else ''); v = re.search(r'<meta name="version" content="([^"]+)">', (site / 'index.html').read_text())
    for p in PAGES:
        if (site / p).exists(): (site / p).write_bytes(mark((site / p).read_bytes().decode(), label).encode())
    info = dict(preview=True, commit=sha, uncommitted=dirty, version=v[1] if v else None, built=datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'))
    for f in (note, site / 'preview.json'): f.write_text(json.dumps(info, indent=1) + '\n')
    (out / 'start-preview.py').write_text(START)
    (out / 'READ ME.txt').write_text(f'DC Vision preview of commit {sha}\n\nThis is not the live website, and opening it changes nothing online.\n\n1. Unzip this folder.\n2. Open Terminal. Type  cd  and a space, drag this folder in, press Return.\n3. Type  python3 start-preview.py  and press Return. The map opens in your browser.\n4. Press Control-C in Terminal to stop.\n')
    print(f'Preview of {label} is in {out}'); return out


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('--ref', default='HEAD'); p.add_argument('--out'); p.add_argument('--working', action='store_true'); p.add_argument('--serve', action='store_true'); p.add_argument('--no-browser', action='store_true'); a = p.parse_args()
    if a.working and a.ref != 'HEAD': p.error('--working and --ref cannot be used together')
    o = build(a.ref, a.out, a.working)
    if a.serve:
        try: subprocess.run([sys.executable, str(o / 'start-preview.py'), *(['--no-browser'] if a.no_browser else [])])
        except KeyboardInterrupt: pass
