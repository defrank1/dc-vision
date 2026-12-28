"""Copies a finished round into this repository folder, ready to look at in GitHub Desktop: python3 tools/apply_round.py ROUND.zip
It adds, changes and removes files so the folder matches the round exactly. It never touches the git history, and it stops if you have changes that are not committed."""
import pathlib, shutil, subprocess, sys, zipfile
ROOT = pathlib.Path(__file__).resolve().parents[1]; git = lambda *a: subprocess.run(['git', *a], cwd=ROOT, capture_output=True, text=True, check=True).stdout
if len(sys.argv) != 2: sys.exit(__doc__)
try: dirty = git('status', '--porcelain').strip()
except FileNotFoundError: sys.exit('Git is not installed for Terminal. Run: xcode-select --install')
if dirty: sys.exit('Some changes here are not committed yet. Commit or discard them in GitHub Desktop first.')
with zipfile.ZipFile(sys.argv[1]) as z:
    names = [n for n in z.namelist() if not n.endswith('/') and not n.startswith('__MACOSX')]; top = names[0].split('/')[0] + '/'
    if any(not n.startswith(top) or '..' in n.split('/') or n[len(top):].startswith('.git/') for n in names) or top + 'site/index.html' not in names or top + '.github/workflows/deploy.yml' not in names: sys.exit('This does not look like a complete Rezone DC round.')
    want = {n[len(top):]: n for n in names}; gone = [f for f in git('ls-files', '-z').split('\0') if f and f not in want]
    for f in gone: (ROOT / f).unlink(missing_ok=True)
    for f, n in want.items():
        p = ROOT / f; p.parent.mkdir(parents=True, exist_ok=True)
        with z.open(n) as a, open(p, 'wb') as b: shutil.copyfileobj(a, b)
n = [l for l in git('status', '--porcelain').splitlines() if l]
print(f'{len(n)} files changed. Open GitHub Desktop to look at them, then commit and push.')
