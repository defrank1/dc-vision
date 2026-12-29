"""Checks a preview made by tools/preview.py: python3 tests/preview_check.py [folder]      (default build/preview; needs Playwright)
1. Every file is an exact copy of the commit, apart from the label.  2. Opens cold, refreshes, and opens from a deep link, all under /dc-vision/, with the background worker running.
3. Then tests/site_smoke.py uses the same preview once, the way the release check does. Drawing is turned off after the map starts, so this says nothing about looks or speed."""
import hashlib, json, os, pathlib, re, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT / 'tools')); sys.dont_write_bytecode = True
from preview import PAGES, PREFIX, unmark
from playwright.sync_api import sync_playwright
D = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / 'build' / 'preview').resolve(); site = D / PREFIX; bad = []
def check(n, v, x=''): print('PASS' if v else 'FAIL', n, x, flush=True); v or bad.append(n)
info = json.loads((D / 'preview.json').read_text()); sha = info['commit']
rows = subprocess.run(['git', 'ls-tree', '-r', '-z', sha + ':site'], cwd=ROOT, capture_output=True, text=True, check=True).stdout
want = {r.split('\t', 1)[1]: r.split()[2] for r in rows.split('\0') if r}; have = {p.relative_to(site).as_posix(): p for p in site.rglob('*') if p.is_file()}; have.pop('preview.json', None)
def blob(name): d = have[name].read_bytes(); d = unmark(d.decode()).encode() if name in PAGES else d; return hashlib.sha1(b'blob %d\0' % len(d) + d).hexdigest()
if info['uncommitted']: print('NOTE  made with uncommitted changes, so it is not compared with a commit')
else: check('every file is the one in the commit, apart from the label', set(want) == set(have) and not [n for n in want if blob(n) != want[n]], f'{len(want)} files, {sha[:7]}')
srv = subprocess.Popen([sys.executable, str(D / 'start-preview.py'), '--no-browser'], stdout=subprocess.PIPE, text=True, env={**os.environ, 'PORT': '0'})
try:
    url = re.search(r'http://\S+', srv.stdout.readline())[0]; host = re.match(r'https?://[^/]+', url)[0]
    with sync_playwright() as w:
        b = w.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); g = b.new_page(viewport=dict(width=1000, height=640)); g.set_default_timeout(120000)
        off, miss, err = [], [], []
        g.on('request', lambda r: r.url.startswith('http') and not r.url.startswith(url) and r.url not in (host + '/', host + '/favicon.ico') and off.append(r.url)); g.on('response', lambda r: r.status >= 400 and not r.url.endswith('/favicon.ico') and miss.append(r.url)); g.on('pageerror', lambda e: err.append(str(e)))
        def still(): g.wait_for_function('window.rezone&&rezone.ren'); g.evaluate('()=>{rezone.ren.render=()=>{}}'); g.wait_for_selector('[data-station]', state='attached')
        def label(): return g.inner_text('#previewmark') if g.is_visible('#previewmark') else ''
        g.goto(host + '/', wait_until='commit'); still(); check('cold start lands on the live web path', g.url.startswith(url), g.url); check('the label shows the commit', sha[:7] in label() and 'not the live site' in label(), label())
        g.evaluate("()=>document.querySelector('[data-station=\"Dupont Circle\"]').click()"); g.wait_for_function("!document.getElementById('sshow').disabled"); check('the background worker runs from the preview', any(x.url.startswith(url) for x in g.workers), [x.url for x in g.workers])
        g.reload(wait_until='commit'); still(); check('refresh', sha[:7] in label())
        def example(): g.wait_for_function("window.Examples&&Examples.state.id==='chevy-chase'&&rezone.simple.state.result&&rezone.simple.state.result.homes>0"); return g.evaluate("[rezone.simple.state.result.homes,Examples.state.note]")
        g.goto('about:blank'); g.goto(url + '#example=chevy-chase&view=sidewalk', wait_until='commit'); still(); r = example(); check('a deep link opens its example', r == [6, ''], r)
        g.reload(wait_until='commit'); still(); r = example(); check('and again after a refresh', r == [6, ''] and 'example=chevy-chase' in g.url, g.url)
        g.goto(url + 'facades.html', wait_until='load'); check('the second page is labeled too', sha[:7] in label())
        check('nothing missing, nothing from outside the web path, no page errors', not (off or miss or err), [off[:3], miss[:3], err[:3]]); b.close()
    r = subprocess.run([sys.executable, str(ROOT / 'tests' / 'site_smoke.py'), url]); check('the release check passes on the preview', r.returncode == 0)
finally: srv.terminate()
print(f'{len(bad)} FAILED: ' + '; '.join(bad) if bad else 'All passed.'); sys.exit(bool(bad))
