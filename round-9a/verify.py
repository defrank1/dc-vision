"""Checks that round-9a/preview is exactly the original Round 9A. usage: python3 round-9a/verify.py
Every file must match preview.sha256, with none missing and none extra."""
import hashlib, pathlib, sys
here = pathlib.Path(__file__).resolve().parent; root = here / 'preview'
want = {p.lstrip('*'): h for h, p in (l.split(None, 1) for l in (here / 'preview.sha256').read_text(encoding='utf-8').splitlines() if l)}
have = {f.relative_to(root).as_posix(): f for f in root.rglob('*') if f.is_file()}
bad = [f'MISSING  {p}' for p in sorted(want.keys() - have.keys())] + [f'EXTRA    {p}' for p in sorted(have.keys() - want.keys())]
bad += [f'CHANGED  {p}' for p in sorted(want.keys() & have.keys()) if hashlib.sha256(have[p].read_bytes()).hexdigest() != want[p]]
print('\n'.join(bad) or f'All {len(want)} files match.'); sys.exit(bool(bad))
