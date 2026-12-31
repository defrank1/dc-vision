"""Puts Round 9A.1 together as one ordinary folder: the Round 9A preview with round-9a1/src laid over it.
python3 round-9a1/tools/build.py OUT          the same files the local server shows
python3 round-9a1/tools/build.py OUT --page   the private hosted preview: opens on the review, leaves out what it never loads"""
import argparse, pathlib, shutil
HERE = pathlib.Path(__file__).resolve().parent.parent
a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); a.add_argument('out'); a.add_argument('--page', action='store_true'); o = a.parse_args(); out = pathlib.Path(o.out).resolve()
if out.exists(): raise SystemExit(f'{out} already exists. Choose a new folder.')
if HERE.parent in out.parents: raise SystemExit('Choose a folder outside the repository.')
shutil.copytree(HERE.parent / 'round-9a' / 'preview', out); shutil.copytree(HERE / 'src', out, dirs_exist_ok=True)
if o.page:
    for x in ('review-tools', 'READ ME FIRST.txt', 'start.py'):
        p = out / x; shutil.rmtree(p) if p.is_dir() else p.unlink(missing_ok=True)
    t = (out / 'review.html').read_text(); assert t.count('</head>') == 1; (out / 'review.html').unlink()
    (out / 'index.html').write_text(t.replace('</head>', '<script src="page-shim.js"></script>\n</head>').replace('</body>', '<script src="steady.js"></script>\n</body>')); shutil.copy(HERE / 'tools' / 'steady.js', out); shutil.copy(HERE / 'tools' / 'page-shim.js', out)
    bad = [p for p in out.rglob('*') if p.suffix.lower() in ('.pdf', '.zip', '.heic') or 'reference' in p.name.lower()]
    if bad: raise SystemExit(f'Not for a preview: {bad}')
n = [p for p in out.rglob('*') if p.is_file()]; s = [p.stat().st_size for p in n]
print(len(n), 'files,', round(sum(s) / 1e6, 1), 'MB, largest', round(max(s) / 1e6, 1), 'MB, in', out)
