"""Is the live site exactly this version? Compares what the web address serves with the site folder at one commit or tag. Reads only.
  python3 tools/verify_live.py round-8                      pages, code and small data
  python3 tools/verify_live.py round-8 --all                every file, about 150 MB
  python3 tools/verify_live.py <commit> --url http://...    another address"""
import argparse, concurrent.futures as cf, hashlib, pathlib, subprocess, sys, time, urllib.parse, urllib.request
ROOT = pathlib.Path(__file__).resolve().parents[1]
p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); p.add_argument('ref'); p.add_argument('--url', default='https://defrank1.github.io/dc-vision/'); p.add_argument('--all', action='store_true'); a = p.parse_args()
tree = lambda: subprocess.run(['git', 'ls-tree', '-r', '-l', '-z', a.ref + ':site'], cwd=ROOT, capture_output=True, text=True)
r = tree()
if r.returncode: subprocess.run(['git', 'fetch', '-q', '--tags', 'origin'], cwd=ROOT); r = tree()   # version tags do not come with every copy
if r.returncode: sys.exit(r.stderr)
files = []
for row in filter(None, r.stdout.split('\0')):
    meta, name = row.split('\t', 1); _, _, blob, size = meta.split()
    if a.all or int(size) < 300_000 and not name.startswith(('tiles/', 'near/', 'shape/', 'photo/')): files.append((name, blob))
stamp = str(int(time.time()))   # asks for a fresh copy, not one kept by a cache
def one(f):
    name, blob = f
    try:
        with urllib.request.urlopen(a.url.rstrip('/') + '/' + urllib.parse.quote(name) + '?check=' + stamp, timeout=60) as q: d = q.read()
    except Exception as e: return f'{name}: {e}'
    return None if hashlib.sha1(b'blob %d\0' % len(d) + d).hexdigest() == blob else f'{name}: differs'
with cf.ThreadPoolExecutor(6) as ex: bad = [b for b in ex.map(one, files) if b]
print('\n'.join('DIFFERENT  ' + b for b in bad[:20]) or f'Match: {len(files)} files at {a.url} are the ones in {a.ref}' + ('' if a.all else ' (large map data not compared; add --all)'))
if len(bad) > 20: print(f'... and {len(bad) - 20} more')
sys.exit(bool(bad))
