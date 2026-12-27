"""The flight itself: smooth, no jump where the two cameras meet, and it really ends at the showcase camera.
  python3 tests/round7d/path.py [folder] [--shots 9]    pictures along the way go to --out"""
from lib import *
a = args(__doc__, shots=0); c = Map(a.root, 800, 500); c.scene(a); c.mode((a.modes or ['show'])[0])
T_ = c.js('Compare.TOTAL'); N = round(T_ * 40); P = c.js("n=>Array.from({length:n+1},(_,i)=>Compare.pose(i/n))", N); R = c.js("Compare.route()"); print('Route:', R['name'], {k: round(v, 2) for k, v in R['side'].items()})
wrap = lambda d: abs((d + np.pi) % (2 * np.pi) - np.pi)
step = [(np.hypot(q['x'] - p['x'], q['y'] - p['y']) + abs(q['eye'] - p['eye'])) / max(4, p['eye']) for p, q in zip(P, P[1:])]; turn = [max(wrap(q['yaw'] - p['yaw']), abs(q['pitch'] - p['pitch'])) for p, q in zip(P, P[1:])]
acc = [abs(y - x) for x, y in zip(step, step[1:])]
check('no jump in position (per 1/40 s, against height)', max(step) < .08, f'largest {max(step):.4f}'); check('speed changes gradually', max(acc) < .006, f'largest {max(acc):.5f}'); check('no jump in direction', max(turn) < .03, f'largest {max(turn):.4f} rad')
e = c.js("Compare.pose(Compare.SECONDS.approach/Compare.TOTAL)"); s = R['side']; check('approach ends exactly at the sidewalk camera', all(abs(e[k] - s[k]) < 1e-3 for k in ('x', 'y', 'eye', 'pitch', 'fov')) and wrap(e['yaw'] - s['yaw']) < 1e-3)
w = c.js("Compare.pose(28/Compare.TOTAL)"); m = np.hypot(w['x'] - e['x'], w['y'] - e['y']); check('the walk moves at least 3 m', m >= 2.99, f'{m:.1f} m')
i = next(i for i, p in enumerate(P) if p['eye'] <= 12); c.path(P[i]['t'] / T_, 40)
def eye(u): c.path(u); return np.array(c.js("Array.from(rezone.cam.matrixWorld.elements)"))
A, B, Z = (eye(P[j]['t'] / T_) for j in (i - 2, i - 1, i)); d1 = np.abs(A - B).max(); d2 = np.abs(B - Z).max(); check('camera carries straight across at 12 m', d2 < d1 * 1.6 + 1e-3, f'step before {d1:.3f} m, across {d2:.3f} m')
ims = []
for j in (i - 2, i - 1, i, i + 1): c.path(P[j]['t'] / T_); ims.append(c.shot())
f = [diff(x, y, 24)[0] for x, y in zip(ims, ims[1:])]; check('picture carries straight across at 12 m', f[1] < max(f[0], f[2]) * 1.8 + 1, f'pixels changed {f[0]:.1f}% before, {f[1]:.1f}% across, {f[2]:.1f}% after'); cv2.imwrite(str(a.out / 'handover.jpg'), np.hstack(ims[1:3]))
for k in range(a.shots): u = k / max(1, a.shots - 1) * 28 / T_; c.path(u, 45); c.write(a.out / f'path_{k:02d}.jpg'); print('picture', k, 'at', round(u * T_, 1), 's', flush=True)
check('no page errors', not c.errors, c.errors[:3]); c.close(); done()
