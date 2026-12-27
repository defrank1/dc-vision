"""Build a separate, runnable preview from an extracted full Round 3, 4 or 5 project."""
import hashlib
import json
from pathlib import Path
import shutil
import sys

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest() if path.is_file() else None

def main():
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python3 preview-round-06.py /path/to/full/rezone-dc")
    patch = Path(__file__).resolve().parent
    base = Path(sys.argv[1]).resolve()
    dest = base.with_name('rezone-dc-round-06')
    if dest.exists():
        raise SystemExit(f"Output already exists. No changes made. {dest}")
    if not (base/'site/tiles/266_90.json').is_file() or not (base/'site/shape/267_90.bin').is_file():
        raise SystemExit("Choose the full extracted Round 3, 4 or 5 folder containing site and study.")
    manifest = 'ROUND-06-CHECKSUMS.json'
    records = json.loads((patch/manifest).read_text())['files']
    for name, record in records.items():
        if Path(name).is_absolute() or '..' in Path(name).parts:
            raise SystemExit('Invalid update path')
        if digest(base/name) not in (record["old_sha256"],record["round4_sha256"],record["round5_sha256"]) or digest(patch/name) != record['new_sha256']:
            raise SystemExit(f"Different file version. No changes made. {name}")
    shutil.copytree(base, dest, ignore=shutil.ignore_patterns('.git','node_modules','__pycache__'))
    for name in [*records,manifest]:
        out = dest/name
        out.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(patch/name,out)
        if digest(out)!=digest(patch/name):
            raise SystemExit(f"Copy failed for {name}. Original project remains intact.")
    print(f"Preview created at {dest}. Run python3 start.py from that folder.")

if __name__ == '__main__':
    main()
