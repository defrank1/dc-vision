"""Move or remove tree trunks that stand in the roadway. Rewrites site/canopy/all.bin and all.json, and lists every change.
python3 tools/trees_fix.py site docs/simple/trees-moved.csv.gz
Surveyed street trees (source 1) and trees estimated from the canopy (source 0) are both checked against the 2023 base map's road polygons.
Medians and islands are holes in those polygons or separate walk/median pieces, so trees there are left alone.
  within REACH m of the curb: the trunk moves just behind it, and the crown still hangs over the street
  deeper, or nowhere to go:   an estimated tree is removed; a surveyed tree is removed from view and listed as uncertain"""
import sys, json, csv, gzip, math, collections, numpy as np
from shapely.geometry import Polygon, Point
from shapely.strtree import STRtree
from shapely.ops import nearest_points
S, OUT = sys.argv[1].rstrip('/') + '/', sys.argv[2]; REACH = 3.2
ix = json.load(open(S + 'canopy/all.json')); B = open(S + 'canopy/all.bin', 'rb').read(); city = json.load(open(S + 'city.json')); DT = np.dtype([('x', '<i2'), ('y', '<i2'), ('h', 'u1'), ('r', 'u1'), ('k', 'u1')])
def und(a):
    x = y = 0; r = []
    for i in range(0, len(a), 2): x += a[i]; y += a[i + 1]; r.append((x / 10, y / 10))
    return r
def poly(p):
    try: q = Polygon(und(p[0]), [und(h) for h in p[1:]]); return q if q.is_valid else q.buffer(0)
    except Exception: return None
C = collections.Counter(); out = []; pos = 0; nix = {}; rows = []
for k, (o, n) in ix.items():
    A = np.frombuffer(B[o:o + n], dtype=DT).copy(); keep = np.ones(len(A), bool)
    try: g = json.load(open(f'{S}near/{k}.json'))['g']
    except FileNotFoundError: g = {}
    def layer(c): return [q for q in (poly(p) for p in g.get(c, [])) if q is not None and not q.is_empty]
    R, H = layer('r'), layer('w') + layer('m')
    if R:
        tr, th = STRtree(R), STRtree(H) if H else None; P = [Point(a['x'] / 2, a['y'] / 2) for a in A]; hit = collections.defaultdict(list)
        for a, b in zip(*tr.query(P, predicate='within')): hit[int(a)].append(int(b))
        ok = set(int(a) for a in th.query(P, predicate='within')[0]) if th else set(); cell = collections.defaultdict(list)
        for i, p in enumerate(P):
            if i not in hit: cell[int(p.x // 4), int(p.y // 4)].append((p.x, p.y))
        bx, by = map(int, k.split('_')); T = city['ts']
        for i, bs in hit.items():
            src = int(A['k'][i] >> 3); p = P[i]
            if i in ok: C[src, 'on an island or median: kept'] += 1; continue
            e = nearest_points(R[bs[0]].boundary, p)[0]; d = e.distance(p); new = None
            if d <= REACH:
                ux, uy = ((e.x - p.x) / d, (e.y - p.y) / d) if d > .05 else (0, 0)
                for more in ((.9, 1.3, 1.8, .6) if d > .05 else ()):
                    x, y = round((e.x + ux * more) * 2) / 2, round((e.y + uy * more) * 2) / 2
                    if not len(tr.query(Point(x, y), predicate='within')): new = (x, y); break
                if new is None:
                    for a in range(16):
                        x, y = round((e.x + 1.2 * math.cos(a * math.pi / 8)) * 2) / 2, round((e.y + 1.2 * math.sin(a * math.pi / 8)) * 2) / 2
                        if not len(tr.query(Point(x, y), predicate='within')): new = (x, y); break
            if new and not src and any(math.hypot(q[0] - new[0], q[1] - new[1]) < 2.5 for a in (-1, 0, 1) for b in (-1, 0, 1) for q in cell[int(new[0] // 4) + a, int(new[1] // 4) + b]): new = None; C[src, 'removed: another tree already stands there'] += 1
            elif new is None: C[src, 'removed: too far into the road'] += 1
            if new: A['x'][i], A['y'][i] = int(new[0] * 2), int(new[1] * 2); C[src, 'moved behind the curb'] += 1; cell[int(new[0] // 4), int(new[1] // 4)].append(new)
            else: keep[i] = False
            rows.append([bx * T + p.x, by * T + p.y, ['estimated', 'surveyed'][src], round(d, 1), 'moved' if new else 'removed', bx * T + new[0] if new else '', by * T + new[1] if new else ''])
    b = A[keep].tobytes(); nix[k] = [pos, len(b)]; out.append(b); pos += len(b)
open(S + 'canopy/all.bin', 'wb').write(b''.join(out)); json.dump(nix, open(S + 'canopy/all.json', 'w'), separators=(',', ':'))
with gzip.open(OUT, 'wt', newline='') as f: w = csv.writer(f); w.writerow(['x_epsg26985', 'y_epsg26985', 'source', 'meters_into_road', 'action', 'new_x', 'new_y']); w.writerows(rows)
for q, v in sorted(C.items()): print(['estimated', 'surveyed'][q[0]], q[1], v)
print('trees', sum(v[1] for v in ix.values()) // 7, '->', pos // 7)
