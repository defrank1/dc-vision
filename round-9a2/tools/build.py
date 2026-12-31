"""Puts the street detail pilot together as one ordinary folder: Round 9A preview, Round 9A.1 over it, Round 9A.2 over that, with the pilot's bar.
python3 round-9a2/tools/build.py OUT          OUT must not exist yet and must be outside the repository
python3 round-9a2/tools/build.py OUT --page   the same with the map squares in fewer files, for a hosted page
... --together         the 9A.1 buildings with the street detail around them, in place of the pilot (also works with --page)"""
import gzip, json, pathlib, shutil, sys
from page import page, together
HERE = pathlib.Path(__file__).resolve().parent.parent; R = HERE.parent; out = pathlib.Path(sys.argv[1]).resolve(); both = '--together' in sys.argv
if out.exists() or R in out.parents: raise SystemExit('Choose a new folder outside the repository.')
shutil.copytree(R / 'round-9a/preview', out); shutil.copytree(R / 'round-9a1/src', out, dirs_exist_ok=True); shutil.copytree(HERE / 'src', out, dirs_exist_ok=True)
if both: shutil.copytree(HERE / 'together', out, dirs_exist_ok=True); review = (out / 'review.html').read_text()
for x in ('review-tools', 'READ ME FIRST.txt', 'start.py', 'review.html') + (() if both else ('studies',)):   # not part of the page; the pilot leaves the building studies out too
    p = out / x; shutil.rmtree(p) if p.is_dir() else p.unlink(missing_ok=True)
shutil.copy(R / 'round-9a1/tools/page-shim.js', out); t = together(review) if both else page((out / 'index.html').read_text()); assert t.count('</head>') == 1
import re; t = re.sub('<title>.*?</title>', '<title>' + ('New buildings and street detail' if both else 'Street detail pilot') + '</title>', t, count=1)
bad = [p for p in out.rglob('*') if p.suffix.lower() in ('.pdf', '.zip', '.heic') or 'reference' in p.name.lower()]
if bad: raise SystemExit(f'Not for a hosted page: {bad}')
(out / 'index.html').write_text(t.replace('</head>', '<script src="page-shim.js"></script>\n</head>')); shutil.copy(HERE / 'NOTICE.md', out / 'NOTICE-street-detail.md')
if '--page' in sys.argv:
    groups = {}
    for d in ('tiles', 'near', 'shape'):
        for p in sorted((out / d).iterdir()): x, y = map(int, p.stem.split('_')); groups.setdefault((x // 2, y // 2), []).append(p)
    index = {}; (out / 'pack').mkdir()
    # street detail: squares of a kilometer in groups of nine, and each Metro entrance's two files, already compressed or pictures, so stored as they are
    more = {}
    for p in sorted((out / 'street/detail/sq').iterdir()): e, n = map(int, p.stem.split('_')); more.setdefault(('sq', e // 3, n // 3), []).append(p)
    for i, ps in enumerate(more[k] for k in sorted(more)):
        b = b''
        for p in ps: z = p.read_bytes(); index[str(p.relative_to(out))] = [f'detail-{i}.bin', len(b), len(z), 1]; b += z
        (out / f'pack/detail-{i}.bin').write_bytes(b)
    shutil.rmtree(out / 'street/detail/sq')
    for i, ps in enumerate(groups[k] for k in sorted(groups)):
        b = b''
        for p in ps: z = gzip.compress(p.read_bytes(), 6, mtime=0); index[str(p.relative_to(out))] = [f'tiles-{i}.bin', len(b), len(z)]; b += z
        (out / f'pack/tiles-{i}.bin').write_bytes(b)
    (out / 'pack/index.json').write_text(json.dumps(index, separators=(',', ':')))
    for d in ('tiles', 'near', 'shape'): shutil.rmtree(out / d)
    shutil.copy(HERE / 'tools/bundle.js', out); e = out / 'simple/engine.js'; q = e.read_text(); w = "importScripts('../vendor/clipper.js'"; assert q.count(w) == 1; e.write_text(q.replace(w, "importScripts('../bundle.js', '../vendor/clipper.js'"))   # the zoning engine's worker needs the packed files too
    t = (out / 'index.html').read_text(); (out / 'index.html').write_text(t.replace('<script src="page-shim.js">', '<script src="bundle.js"></script>\n<script src="page-shim.js">'))
f = [p for p in out.rglob('*') if p.is_file()]; print(len(f), 'files,', round(sum(p.stat().st_size for p in f) / 1e6, 1), 'MB')
