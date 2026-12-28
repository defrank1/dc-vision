"""Version numbers, notes and tags.
  python3 tools/release.py new simple-6 "One line on what changed"    at the end of a round: sets the version and starts its notes in CHANGELOG.md
  python3 tools/release.py tag                                        run by GitHub after a version is live: adds the tag and the release"""
import datetime, json, pathlib, re, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parents[1]; I = ROOT / 'site' / 'index.html'; C = ROOT / 'CHANGELOG.md'; V = re.compile(r'(<meta name="version" content=")([^"]+)(">)')
def gh(*a, ok=False):
    r = subprocess.run(['gh', *a], cwd=ROOT, capture_output=True, text=True)
    if r.returncode and not ok: sys.exit(r.stderr)
    return r
def notes(v): m = re.search(rf'^## {re.escape(v)}\b[^\n]*\n(.*?)(?=^## |\Z)', C.read_text(), re.M | re.S); return m[1].strip() if m else ''
def new(v, line):
    if not re.fullmatch(r'[a-z0-9][a-z0-9.-]*', v): sys.exit('Use small letters, numbers, dots and dashes, such as simple-6')
    if notes(v): sys.exit(f'{v} already has notes. Every version gets a new name.')
    I.write_text(V.sub(rf'\g<1>{v}\g<3>', I.read_text())); s = C.read_text(); i = s.index('\n## ') + 1; C.write_text(s[:i] + f'## {v} · {datetime.date.today():%B %-d, %Y}\n\n- {line}\n\n' + s[i:]); print('Version is now', v)
def tag():
    have = set(subprocess.run(['git', 'tag'], cwd=ROOT, capture_output=True, text=True).stdout.split()); v = V.search(I.read_text())[2]
    # older versions, in case their tags did not come along with the first upload
    for t, sha in json.loads((ROOT / 'tools' / 'versions.json').read_text()).items():
        if t not in have and subprocess.run(['git', 'cat-file', '-e', sha + '^{commit}'], cwd=ROOT, capture_output=True).returncode == 0: gh('api', 'repos/{owner}/{repo}/git/refs', '-f', f'ref=refs/tags/{t}', '-f', f'sha={sha}'); print('tagged', t)
    if gh('release', 'view', v, ok=True).returncode == 0: print(v, 'is already released'); return
    head = subprocess.run(['git', 'rev-parse', 'HEAD'], cwd=ROOT, capture_output=True, text=True).stdout.strip(); gh('release', 'create', v, '--title', v, '--notes', notes(v) or v, *([] if v in have else ['--target', head])); print('released', v)
if __name__ == '__main__':
    a = sys.argv[1:]
    if len(a) == 3 and a[0] == 'new': new(*a[1:])
    elif a == ['tag']: tag()
    else: sys.exit(__doc__)
