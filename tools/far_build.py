"""One box per building and one point per lot for the whole city: python3 tools/far_build.py site
Writes site/simple/far.bin. Rebuild whenever site/tiles changes.
Layout: uint32 header length, JSON header {tiles:[[x,y,lots,boxes],...]} padded to 4 bytes, then per tile:
  lots  x 2 int16  center of each lot, 0.5 m from the tile corner
  boxes x 7 int16  center x, center y (0.1 m, minus 7500), width, depth (0.1 m), angle (0.01 degree), height (0.1 m), lot index (-1 none)
Boxes are sorted largest first, so a distant view can draw only the first part."""
import json, struct, sys, math, numpy as np
from shapely.geometry import Polygon
S = sys.argv[1].rstrip('/') + '/'; c = json.load(open(S + 'city.json')); head = []; body = []
def und(a):
    x = y = 0; r = []
    for i in range(0, len(a), 2): x += a[i]; y += a[i + 1]; r.append((x / 10, y / 10))
    return r
def P(r):
    try: q = Polygon(r); return q if q.is_valid else q.buffer(0)
    except Exception: return Polygon()
for t in c['tiles']:
    d = json.load(open(f'{S}tiles/{t[0]}_{t[1]}.json')); C = []; B = []
    for l in d['l']:
        r = und(l[12]); q = P(r); p = q.centroid if not q.is_empty else None
        if p is not None and not q.contains(p): p = q.representative_point()
        x, y = (p.x, p.y) if p is not None else r[0]; C.append((max(-32000, min(32000, round(x * 2))), max(-32000, min(32000, round(y * 2)))))
    for b in d['b']:
        q = P(und(b[3])); A = q.area; h = b[1]
        if A < 30 or h < 25: continue
        for h_ in b[4:]: A -= abs(P(und(h_)).area)
        m = q.minimum_rotated_rectangle
        if m.geom_type != 'Polygon': continue
        e = list(m.exterior.coords); w = math.dist(e[0], e[1]); dp = math.dist(e[1], e[2]); a = math.degrees(math.atan2(e[1][1] - e[0][1], e[1][0] - e[0][0])) % 180; k = math.sqrt(min(1, max(.3, A / max(1, w * dp)))); o = q.centroid if k < .85 else m.centroid
        B.append((round(o.x * 10) - 7500, round(o.y * 10) - 7500, min(32000, round(w * k * 10)), min(32000, round(dp * k * 10)), round(a * 100), min(32000, h), b[0]))
    B.sort(key=lambda b: -b[2] * b[3] * (b[5] + 40)); head.append([t[0], t[1], len(C), len(B)]); body += [np.array(C, '<i2').reshape(-1, 2).tobytes(), np.array(B, '<i2').reshape(-1, 7).tobytes()]
h = json.dumps({'tiles': head}, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(S + 'simple/far.bin', 'wb').write(struct.pack('<I', len(h)) + h + b''.join(body)); print(sum(x[2] for x in head), 'lots', sum(x[3] for x in head), 'boxes', 4 + len(h) + sum(map(len, body)), 'bytes')
