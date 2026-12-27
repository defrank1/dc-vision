"""Freezes the Round 7E test cameras from map data alone: python3 tests/round7e/make_cams.py
Each sidewalk camera stands on the mapped sidewalk beside a chosen address and looks along the row. No picture was looked at to place them."""
import json, math, sys; from pathlib import Path; from shapely.geometry import Polygon, Point, LineString; from shapely.ops import unary_union
R = Path(__file__).resolve().parents[2]; S = R / 'site'; city = json.loads((S / 'city.json').read_text()); book = {q[0]: q[1] for q in json.loads((S / 'addr.json').read_text())}; W = json.loads((R / 'tests/round7e/wards.json').read_text())
WP = [(w['ward'], unary_union([Polygon(r).buffer(0) for r in w['rings']])) for w in W]
def undelta(a, gx=0, gy=0): x = y = 0; o = []; return [(gx + (x := x + a[i]) / 10, gy + (y := y + a[i + 1]) / 10) for i in range(0, len(a), 2)]
T = {}
def tile(ti):
    if ti not in T: tx, ty = city['tiles'][ti][:2]; T[ti] = (json.loads((S / f'tiles/{tx}_{ty}.json').read_text()), json.loads((S / f'near/{tx}_{ty}.json').read_text()), tx * 1500, ty * 1500)
    return T[ti]
def lot(adr):
    n, st = adr.split(' ', 1); q = [e.split(',') for e in book.get(st, '').split(';') if e.split(',')[0] == n]
    return (int(q[0][1]), int(q[0][2])) if q else None
def cam(adr, name, back=9, turn=.46, edge=None):
    k = lot(adr); assert k, adr; d, nr, gx, gy = tile(k[0]); l = d['l'][k[1]]; r = undelta(l[12], gx, gy); c = l[13]; A = sum(r[i][0] * r[(i + 1) % len(r)][1] - r[(i + 1) % len(r)][0] * r[i][1] for i in range(len(r)))
    E = []
    for i, p in enumerate(r):
        q = r[(i + 1) % len(r)]; L = math.dist(p, q)
        if c[i] >= 10 and L > 2: s = 1 if A > 0 else -1; E.append((L, p, q, ((q[1] - p[1]) / L * s, -(q[0] - p[0]) / L * s)))
    E.sort(key=lambda e: e[0]); e = E[edge if edge is not None else (0 if len(E) > 1 and E[0][0] > 4 else -1)]; L, p, q, n = e; t = (-n[1], n[0]); m = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
    walks = [Polygon(u[0], u[1:]).buffer(0) for u in ([undelta(z, gx, gy) for z in w] for w in nr['g']['w']) if Polygon(u[0]).distance(Point(m)) < 40]; walks = unary_union(walks); best = None
    for sg in (1, -1):
        for b in (back, back - 3, back + 3):
            o = (m[0] - t[0] * b * sg, m[1] - t[1] * b * sg); x = LineString([(o[0] - n[0] * 1, o[1] - n[1] * 1), (o[0] + n[0] * 14, o[1] + n[1] * 14)]).intersection(walks); G = [g for g in getattr(x, 'geoms', [x]) if g.length > .8]
            if G: g = min(G, key=lambda g: Point(o).distance(g)); z = g.interpolate(.5, normalized=True); best = best or (z, sg)
    z, sg = best; dx, dy = t[0] * sg * math.cos(turn) - n[0] * math.sin(turn), t[1] * sg * math.cos(turn) - n[1] * math.sin(turn); ward = next((w for w, P in WP if P.contains(Point(m))), None)
    return dict(name=name, adr=adr, ward=ward, zone=city['zones'][l[2]], year=l[6], use=city['uses'][l[7]], streets=len(E), street=dict(x=round(z.x, 2), y=round(z.y, 2), yaw=round(math.atan2(dx, dy), 3), pitch=.085, eye=1.65, fov=56, near=.12, sight=19), axis=round(math.atan2(t[0] * sg, t[1] * sg), 4), low=dict(x=round(m[0], 1), y=round(m[1], 1), d=75, pitch=.42, yaw=round(math.atan2(-n[0], -n[1]) + .45 * sg, 3)))
if __name__ == '__main__':
    L = json.loads((R / 'tests/round7e/picks.json').read_text()); out = []
    for p in L:
        try: out.append(cam(**p)); print({k: v for k, v in out[-1].items() if k not in ('low',)})
        except AssertionError as e: print('NOT FOUND', e, p)
    (R / 'tests/round7e/cams.json').write_text(json.dumps(out, indent=1))
