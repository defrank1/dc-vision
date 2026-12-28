"""Builds the exact Round 7F site from this folder: python3 release/make-7F.py some-new-folder"""
import hashlib, json, shutil, sys
from pathlib import Path
R = Path(__file__).resolve().parent; S = R.parent / 'site'; want = json.loads((R / '7F-checksums.json').read_text())
if len(sys.argv) < 2: sys.exit(__doc__)
out = Path(sys.argv[1])
if out.exists(): sys.exit('That folder already exists. Give a new name.')
bad = 0
for p, (size, sha) in want.items():
    src = R / 'rollback-7F' / p; src = src if src.exists() else S / p; dst = out / p; dst.parent.mkdir(parents=True, exist_ok=True); shutil.copyfile(src, dst)
    if hashlib.sha256(dst.read_bytes()).hexdigest() != sha: bad += 1; print('DIFFERENT', p)
print(f'{len(want)} files, {bad} different from the live Round 7F'); sys.exit(bool(bad))
