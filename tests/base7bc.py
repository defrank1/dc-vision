"""Base mode against the untouched 7B/7C copy: python3 tests/base7bc.py /path/to/7bc/app OUTDIR. Every picture must match exactly."""
import sys; from pathlib import Path; import numpy as np; from PIL import Image
here = Path(__file__).resolve().parents[1]; sys.path[:0] = [str(here / 'tests')]; from capture import City
old, out = sys.argv[1], Path(sys.argv[2]); out.mkdir(exist_ok=True, parents=True)
V = dict(caphill_near=dict(x=400607.3, y=135628.7, d=60, pitch=.45, yaw=.7), hst_low=dict(x=401179.7, y=136922, d=170, pitch=.36, yaw=.45), georgetown_low=dict(x=394493, y=137682, d=170, pitch=.36, yaw=-.5), sidewalk=dict(street=1, x=400604, y=135663, yaw=-.6, pitch=.1), hst_sidewalk=dict(street=1, x=401176, y=136927, yaw=1.05, pitch=.1))
bad = []
for w, root in (('old', old), ('new', here)):
    c = City(root, 960, 600)
    if w == 'new': c.js("()=>{Stage.mode('show');rezone.redraw()}"); c.view(**V['hst_low']); c.js("Stage.mode('base')")   # base after the other modes have been on
    for k, v in V.items(): c.js('rezone.redraw()'); print(w, k, c.view(wait=70, **v), flush=True); c.js('rezone.redraw()'); c.view(**v); c.save(out / f'{k}_{w}.png')
    print(c.errors[:3]); c.close()
for k in V: a, b = [np.asarray(Image.open(out / f'{k}_{w}.png').convert('RGB'), int) for w in ('old', 'new')]; d = abs(a - b).max(2); n = int((d > 0).sum()); print(k, 'pixels different', n, 'largest', int(d.max())); n and bad.append(k)
print('FAILED ' + ', '.join(bad) if bad else 'Base mode is the 7B/7C picture')
