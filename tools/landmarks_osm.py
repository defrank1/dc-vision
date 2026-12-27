"""Turn OpenStreetMap "Simple 3D Buildings" parts into a small mesh file for site/landmarks.js.

  python3 tools/landmarks_osm.py EXTRACT.json site/landmarks/capitol-osm.json

EXTRACT.json is an Overpass answer (out meta geom) for building and building:part around 38.8880,-77.0120,38.8918,-77.0060.
Data: (c) OpenStreetMap contributors, ODbL 1.0. The output is an adapted database and stays under ODbL 1.0.
Coordinates out: centimeters from `origin` (EPSG:26985), east, north, up. Every part keeps its OSM id, version and date."""
import json, sys
import numpy as np
from pyproj import Transformer
from shapely.geometry import Point, Polygon
import mapbox_earcut as ec
T = Transformer.from_crs(4326, 26985, always_xy=True)
# Left out on purpose: glass skylights in the plaza, the flat terrace slab and the east stairs, which have no usable shape. The aerial photo already shows them.
SKIP = {722871841, 722871843, 893882692, 893882693, 893882694, 893882696, 893882697, 911437104, 904789847,
        1301380219, 1301380220, 1301380221}   # the last three are the east staircases, recorded as solid 8 m blocks
MAIN = 66418809
num = lambda s, d=0.: float(str(s).split()[0]) if s else d
def tri(ring):
    v = np.asarray(ring, float); return ec.triangulate_float64(v, np.array([len(v)], np.uint32)).reshape(-1, 3)
def mesh(ring, lo, hi, shape, rh):
    P = Polygon(ring); ring = np.array(P.exterior.coords)[:-1]; ring = ring if P.exterior.is_ccw else ring[::-1]; P = Polygon(ring); n = len(ring)
    rh = rh if shape != 'flat' else 0; ev = hi - rh; W, R, F = [], [], []   # walls, roof triangles, and strips that close the gap between a wall top and a sloping roof edge
    for i in range(n):
        a, b = ring[i], ring[(i + 1) % n]
        if ev - lo > .05: W.append([[*a, lo], [*b, lo], [*b, ev], [*a, ev]])
    c = np.array(P.centroid.coords[0])
    if not rh: R += [[[*ring[j], hi] for j in q] for q in tri(ring)]
    elif shape == 'pyramidal': R += [[[*ring[i], ev], [*ring[(i + 1) % n], ev], [*c, hi]] for i in range(n)]
    elif shape == 'dome':
        K = 10; prev = [[*q, ev] for q in ring]
        for k in range(1, K + 1):
            a = np.pi / 2 * k / K; cur = [[*(c + (q - c) * np.cos(a)), ev + rh * np.sin(a)] for q in ring]
            for i in range(n):
                j = (i + 1) % n; R.append([prev[i], prev[j], cur[j]]); 
                if k < K: R.append([prev[i], cur[j], cur[i]])
            prev = cur
    else:   # gabled and hipped: ridge along the long side of the smallest enclosing rectangle
        r = np.array(P.minimum_rotated_rectangle.exterior.coords)[:4]; u, v = r[1] - r[0], r[3] - r[0]
        if np.hypot(*u) < np.hypot(*v): u, v = v, u
        L, S = np.hypot(*u) / 2, np.hypot(*v) / 2; u, v = u / np.hypot(*u), v / np.hypot(*v); o = r.mean(0)
        if ACROSS: u, v, L, S = v, u, S, L
        up = (lambda q: 1 - abs((q - o) @ v) / S) if shape == 'gabled' else (lambda q: min(1, (S - abs((q - o) @ v)) / S, (L - abs((q - o) @ u)) / S))
        X = lambda *q: Polygon([o + a * u * L * 1.001 + b * v * S * 1.001 for a, b in q]); k = max(0, 1 - S / L)
        cells = [((-1, 0), (1, 0), (1, 1), (-1, 1)), ((-1, 0), (1, 0), (1, -1), (-1, -1))] if shape == 'gabled' else [((-1, -1), (-k, 0), (-1, 1)), ((1, -1), (k, 0), (1, 1)), ((-1, 1), (-k, 0), (k, 0), (1, 1)), ((-1, -1), (-k, 0), (k, 0), (1, -1))]
        for q in cells:
            g = P.intersection(X(*q).buffer(0))
            for G in getattr(g, 'geoms', [g]):
                if G.geom_type == 'Polygon' and G.area > .05:
                    e = np.array(G.exterior.coords)[:-1]; R += [[[*e[j], ev + rh * max(0, up(e[j]))] for j in t] for t in tri(e)]
                    if shape == 'hipped':
                        for a, b in zip(e, np.roll(e, -1, 0)):
                            za, zb = (ev + rh * max(0, up(c_)) for c_ in (a, b))
                            if max(za, zb) > ev + .02 and P.exterior.distance(Point((a + b) / 2)) < .01 and P.exterior.distance(Point(a)) < .01 and P.exterior.distance(Point(b)) < .01: F += [[[*a, ev], [*b, ev], [*b, zb]], [[*a, ev], [*b, zb], [*a, za]]]
        if shape == 'gabled':
            for i in range(n):   # close the gable ends
                a, b = ring[i], ring[(i + 1) % n]; sa, sb = (a - o) @ v, (b - o) @ v; m = [a, b]
                if sa * sb < 0: m = [a, a + (b - a) * sa / (sa - sb), b]
                for p, q in zip(m, m[1:]): R.append([[*p, ev], [*q, ev], [*q, ev + rh * max(0, up(q))]]); R.append([[*p, ev], [*q, ev + rh * max(0, up(q))], [*p, ev + rh * max(0, up(p))]])
    return W, R, F
src, out = sys.argv[1:3]; D = json.load(open(src)); parts = []; O = None
for e in D['elements']:
    t = e['tags']
    if e['id'] == MAIN: main = e
for e in D['elements']:
    t = e['tags']
    if t.get('building:part') in (None, 'no') or e['id'] in SKIP or not t.get('height'): continue
    ring = np.array([T.transform(q['lon'], q['lat']) for q in e['geometry']])[:-1]
    if O is None: O = np.array([399212.9, 135773.4])
    ACROSS = t.get('roof:orientation') == 'across'; sh = t.get('roof:shape', 'flat'); W, R, F = mesh(ring - O, num(t.get('min_height')), num(t['height']), sh, num(t.get('roof:height')))
    V, ix = [], {}
    def put(p):
        k = tuple(int(round(c * 100)) for c in p)
        if k not in ix: ix[k] = len(ix); V.extend(k)
        return ix[k]
    w = [put(p) for q in W for p in q]; r = [put(p) for q in R for p in q]; f = [put(p) for q in F for p in q]
    parts.append(dict(id=f"way/{e['id']}", version=e['version'], date=e['timestamp'][:10], name=t.get('name', ''), min=num(t.get('min_height')), h=num(t['height']), roof=sh, tone='bronze' if t.get('building:material') == 'bronze' else 'marble', cap='copper' if t.get('roof:material') == 'copper' and t.get('building:material') != 'bronze' else '', v=V, walls=w, roofs=r, fill=f))
doc = dict(name='United States Capitol', kind='acquired data', source='OpenStreetMap building:part elements', attribution='\u00a9 OpenStreetMap contributors', license='ODbL 1.0', license_url='https://opendatacommons.org/licenses/odbl/1-0/', copyright_url='https://www.openstreetmap.org/copyright',
    outline=f"way/{MAIN}", outline_version=main['version'], outline_date=main['timestamp'][:10], data_as_of=D['osm3s']['timestamp_osm_base'], crs='EPSG:26985', origin=[float(x) for x in O], unit='cm',
    changes='Projected, triangulated and trimmed to the building. Ground-level skylights, the 1 m terrace slab and the east staircases (recorded as solid blocks) left out. Strips closing the wing eaves were added. Columns, porticoes, windows, moldings and colors are drawn by site/landmarks.js and are not OpenStreetMap data.', left_out=sorted(f'way/{i}' for i in SKIP), parts=parts)
json.dump(doc, open(out, 'w'), separators=(',', ':'), ensure_ascii=False); print(len(parts), 'parts', sum(len(p['walls']) // 2 + len(p['roofs']) for p in parts) // 1 // 3 * 1, 'approx triangles')
