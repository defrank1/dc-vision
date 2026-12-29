"""Do the safety checks really stop a bad version? Breaks throwaway copies, one fault in each, and expects the check to fail; then puts the fault right and expects it to pass.
  python3 tests/workflow/gate.test.py      (first: npm ci)     The project itself is never changed."""
import concurrent.futures as cf, json, pathlib, re, shutil, subprocess, sys, tempfile
ROOT = pathlib.Path(__file__).resolve().parents[2]
FILES, RULES = [sys.executable, 'tools/check_site.py'], ['node', 'tests/simple/rules.test.js']
PINNED = ['node', 'tests/simple/pinned.test.js']
def fewer_parks(t): d = json.loads(t); d['stay']['park'] = d['stay']['park'][:-300]; return json.dumps(d)
FAULTS = [  # what is wrong, the file, how it is broken, the check that must notice, what that check must say
    ('a key left in the code', 'site/app.js', lambda t: t + '\n// ' + 'AKIA' + 'A' * 16, FILES, 'key or token'),
    ('an address that breaks on GitHub Pages', 'site/index.html', lambda t: t.replace('href="style.css"', 'href="/style.css"'), FILES, 'would break'),
    ('a version with no notes', 'site/index.html', lambda t: re.sub(r'(name="version" content=")[^"]+', r'\1no-notes-1', t), FILES, 'has no notes'),
    ('300 parks quietly dropped from the list', 'site/simple/land.json', fewer_parks, PINNED, 'FAIL the protected-land list'),
    ('a scale rule changed, so Petworth totals move', 'site/simple/table.js', lambda t: t.replace("zone: 'RA-4', sf: 5000", "zone: 'RA-4', sf: 5500"), PINNED, 'FAIL Petworth and Dupont'),
    ('the protected part of a partly protected lot ignored', 'site/simple/engine.js', lambda t: t.replace('return l.site = { ...l, ring: r, codes: c[1], sf: c[2], cut: c[3] };', 'return l.site = { ...l, cut: c[3] };'), PINNED, 'FAIL partly protected lots'),
    ('landmarks no longer protected', 'site/simple/engine.js', lambda t: t.replace("if (l.fl & 1) return 'landmark';", ''), RULES, 'FAIL')]
names = [f for f in subprocess.run(['git', 'ls-files', '-z'], cwd=ROOT, capture_output=True, text=True, check=True).stdout.split('\0') if f.startswith(('site/', 'tools/', 'tests/', 'docs/simple/', 'CHANGELOG.md')) and (ROOT / f).is_file()]
def one(job):
    (what, path, change, cmd, says), tmp = job; c = pathlib.Path(tempfile.mkdtemp(dir=tmp))
    for f in names: (c / f).parent.mkdir(parents=True, exist_ok=True); shutil.copyfile(ROOT / f, c / f)
    (c / 'node_modules').symlink_to(ROOT / 'node_modules'); (c / '.gitignore').write_text('node_modules\n'); subprocess.run(['git', 'init', '-q'], cwd=c, check=True)
    def run(): r = subprocess.run(cmd, cwd=c, capture_output=True, text=True); return r.returncode, r.stdout + r.stderr
    p = c / path; keep = p.read_bytes(); new = change(keep.decode()).encode()
    if new == keep: return [(f'{what}: the copy did not change, so this proves nothing', False, '')]
    p.write_bytes(new); r, out = run(); a = (f'stopped: {what}', r != 0 and bool(re.search(says, out)), '' if r else 'the check passed on a broken copy')
    p.write_bytes(keep); r, out = run(); return [a, (f'  put right, and {cmd[-1]} passes', r == 0, '' if r == 0 else out[-300:])]
with tempfile.TemporaryDirectory() as tmp, cf.ThreadPoolExecutor(3) as ex: done = [x for r in ex.map(one, [(f, tmp) for f in FAULTS]) for x in r]
for n, v, x in done: print('PASS' if v else 'FAIL', n, x)
bad = [n for n, v, _ in done if not v]; print(f'{len(bad)} FAILED: ' + '; '.join(bad) if bad else 'All passed.'); sys.exit(bool(bad))
