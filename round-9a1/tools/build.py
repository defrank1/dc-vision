"""Puts Round 9A.1 together as one ordinary folder: the Round 9A preview with round-9a1/src laid over it.
python3 round-9a1/tools/build.py OUT"""
import pathlib, shutil, sys
HERE = pathlib.Path(__file__).resolve().parent.parent
if len(sys.argv) != 2: sys.exit(__doc__)
out = pathlib.Path(sys.argv[1]).resolve()
if out.exists(): sys.exit(f'{out} already exists. Choose a new folder.')
if HERE.parent in out.parents: sys.exit('Choose a folder outside the repository.')
shutil.copytree(HERE.parent / 'round-9a' / 'preview', out); shutil.copytree(HERE / 'src', out, dirs_exist_ok=True)
n = [p for p in out.rglob('*') if p.is_file()]; print(len(n), 'files,', round(sum(p.stat().st_size for p in n) / 1e6, 1), 'MB in', out)
