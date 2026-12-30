"""Puts the Dupont pilot together as one ordinary folder: Round 9A preview, Round 9A.1 over it, Round 9A.2 over that, with the pilot's bar.
python3 round-9a2/tools/build.py OUT          OUT must not exist yet and must be outside the repository"""
import pathlib, shutil, sys
from page import page
HERE = pathlib.Path(__file__).resolve().parent.parent; R = HERE.parent; out = pathlib.Path(sys.argv[1]).resolve()
if out.exists() or R in out.parents: raise SystemExit('Choose a new folder outside the repository.')
shutil.copytree(R / 'round-9a/preview', out); shutil.copytree(R / 'round-9a1/src', out, dirs_exist_ok=True); shutil.copytree(HERE / 'src', out, dirs_exist_ok=True)
for x in ('review-tools', 'READ ME FIRST.txt', 'start.py', 'review.html', 'studies'):   # not part of the pilot, and the building studies stay private to their own page
    p = out / x; shutil.rmtree(p) if p.is_dir() else p.unlink(missing_ok=True)
shutil.copy(R / 'round-9a1/tools/page-shim.js', out); t = page((out / 'index.html').read_text()); assert t.count('</head>') == 1
(out / 'index.html').write_text(t.replace('</head>', '<script src="page-shim.js"></script>\n</head>')); shutil.copy(HERE / 'NOTICE.md', out / 'NOTICE-street-detail.md')
f = [p for p in out.rglob('*') if p.is_file()]; print(len(f), 'files,', round(sum(p.stat().st_size for p in f) / 1e6, 1), 'MB')
