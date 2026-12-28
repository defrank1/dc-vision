"""Checks that must pass before the site goes live. Run by GitHub on every push, and by hand with: python3 tools/check_site.py
Looks for credentials, files that may not be shared, files too large for GitHub, web addresses that would break under a sub-path, and a version with no notes."""
import json, pathlib, re, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parents[1]; SITE = ROOT / 'site'; bad = []
files = [ROOT / f for f in subprocess.run(['git', 'ls-files', '-z', '--cached', '--others', '--exclude-standard'], cwd=ROOT, capture_output=True, text=True, check=True).stdout.split('\0') if f and (ROOT / f).is_file()]
KEYS = re.compile('|'.join([r'MLY\|\d+\|', r'AIza[0-9A-Za-z_-]{30}', r'sk-ant-[A-Za-z0-9_-]{10}', r'gh[pousr]_[A-Za-z0-9]{30}', r'github_pat_[A-Za-z0-9_]{30}', r'pk\.eyJ[A-Za-z0-9_-]{20}', r'AKIA[0-9A-Z]{16}', r'-----BEGIN [A-Z ]*PRIVATE KEY-----']).encode())
RULES = json.loads((ROOT / 'tools' / 'not-for-sharing.json').read_text())
for f in files:
    p = f.relative_to(ROOT).as_posix(); n = f.stat().st_size
    if n > 50e6: bad.append(f'{p} is {n / 1e6:.0f} MB. Keep files under 50 MB.')
    if KEYS.search(f.read_bytes()): bad.append(f'{p} looks like it holds a key or token.')
    for r in RULES:
        if re.search(r['path'], p): bad.append(f"{p}: {r['why']}")
total = sum(f.stat().st_size for f in files if SITE in f.parents)
if total > 900e6: bad.append(f'site is {total / 1e6:.0f} MB. GitHub Pages stops at 1 GB.')
for f in files:
    if SITE in f.parents and f.suffix in ('.js', '.html', '.css') and 'vendor' not in f.parts:
        for m in re.finditer(r'''(?:fetch\(|src=|href=|url\(|new Worker\()\s*["'`]?(/(?!/)[^"'`)\s>]*)''', f.read_text()): bad.append(f'{f.relative_to(ROOT)}: "{m[1]}" starts at the top of the web address and would break on GitHub Pages.')
t = json.loads((SITE / 'simple' / 'transit.json').read_text())
if any(not k.startswith(('Bus streets · ', 'Metrobus · ')) for k in t['corridors']) or 'CC BY 4.0' not in t.get('sources', ''): bad.append('site/simple/transit.json is not the list built by tools/transit_build.py from licensed layers.')
v = re.search(r'<meta name="version" content="([a-z0-9.-]+)">', (SITE / 'index.html').read_text())
if not v: bad.append('site/index.html has no version.')
elif not re.search(rf'^## {re.escape(v[1])}\b', (ROOT / 'CHANGELOG.md').read_text(), re.M): bad.append(f'CHANGELOG.md has no notes for {v[1]}.')
print('\n'.join('PROBLEM  ' + b for b in bad) or f'All clear: {len(files)} files, site {total / 1e6:.0f} MB, version {v[1]}'); sys.exit(bool(bad))
