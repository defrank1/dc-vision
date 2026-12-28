"""Builds site/simple/transit.json: which lots are near each Metro station and each bus corridor.
  python3 tools/transit_build.py CACHE      downloads what is missing into CACHE, then builds
Every source is a DC Open Data layer published under CC BY 4.0 (publisher: WMATA or DDOT). No key is needed.
  Metro Stations Regional   station points
  Metro Bus Lines           current Metrobus lines
  Roadway Block             street centerlines and names
Metro: straight-line distance from the station point to the middle of the lot, in rings of 1/4, 1/2 and 1 mile.
Bus corridors: lots whose middle is within 1/4 mile of (1) the streets named in STREETS, only where a current Metrobus line runs along them, or (2) one of the ROUTES.
STREETS and ROUTES are this project's own list of streets and routes to offer. They are not an official network."""
import collections, json, pathlib, sys, urllib.parse, urllib.request
import numpy as np
from pyproj import Transformer
from shapely import STRtree
from shapely.geometry import LineString, MultiLineString, Polygon
from shapely.ops import unary_union
ROOT = pathlib.Path(__file__).resolve().parents[1]; SITE = ROOT / 'site'; REST = 'https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/'; R = 402.336
LAYERS = dict(stations=('Transportation_Rail_Bus_WebMercator/MapServer/51', 'NAME'), bus=('Transportation_Rail_Bus_WebMercator/MapServer/59', 'ROUTE,DIRECTION,DESCRIPTION'), blocks=('Transportation_WebMercator/MapServer/163', 'STREETNAME,STREETTYPE,QUADRANT'))
QUAD = {1: 'NW', 2: 'NE', 3: 'SE', 4: 'SW', 5: 'BN'}   # the layer's own codes; BN is the quadrant boundary
LISTS = json.loads((ROOT / 'tools' / 'transit_lists.json').read_text())
TO = Transformer.from_crs(4326, 26985, always_xy=True).transform
def meters(g):
    if g and 'x' in g: g['x'], g['y'] = TO(g['x'], g['y'])
    for i, q in enumerate((g or {}).get('paths', [])): g['paths'][i] = [TO(*c[:2]) for c in q]
def fetch(cache, name):
    f = cache / f'transit-{name}.json'
    if f.exists(): return json.loads(f.read_text())
    layer, fields = LAYERS[name]; out = []
    while True:
        q = dict(where='1=1', outFields=fields, returnGeometry='true', outSR=4326, orderByFields='OBJECTID', resultOffset=len(out), resultRecordCount=1000, f='json'); d = json.load(urllib.request.urlopen(REST + layer + '/query?' + urllib.parse.urlencode(q), timeout=180))
        if 'error' in d: raise SystemExit(d['error'])
        out += d['features']
        if not d.get('exceededTransferLimit'): break
    for q in out: meters(q.get('geometry'))
    f.write_text(json.dumps(out)); return out
def lots():
    c = json.loads((SITE / 'city.json').read_text()); ids, xy, layout = [], [], []
    for i, (tx, ty, *_) in enumerate(c['tiles']):
        L = json.loads((SITE / 'tiles' / f'{tx}_{ty}.json').read_text())['l']; layout.append([tx, ty, len(L)])
        for j, l in enumerate(L):
            p = Polygon(np.cumsum(np.array(l[12], float).reshape(-1, 2), 0) / 10); q = p.centroid
            if not p.is_valid or not p.contains(q): q = p.buffer(0).representative_point() if not p.is_valid else p.representative_point()
            ids.append(i * 100000 + j); xy.append((tx * c['ts'] + q.x, ty * c['ts'] + q.y))
    return np.array(ids), np.array(xy), layout
def near(X, Y, lines):
    hit = np.zeros(len(X), bool)
    for line in lines:
        for (x, y), (u, v) in zip(line, line[1:]):
            dx, dy = u - x, v - y
            if dx == dy == 0: continue
            ii = np.where((abs(X - (x + u) / 2) <= R + abs(dx) / 2) & (abs(Y - (y + v) / 2) <= R + abs(dy) / 2) & ~hit)[0]; A, B = X[ii] - x, Y[ii] - y; t = np.clip((A * dx + B * dy) / (dx * dx + dy * dy), 0, 1); hit[ii[np.hypot(A - t * dx, B - t * dy) <= R]] = True
    return hit
def build(cache):
    ids, xy, layout = lots(); X, Y = xy.T; enc = lambda m: np.diff(ids[m], prepend=0).tolist(); names = LISTS['stationNames']
    out = dict(layout=layout, sources='Metro Stations Regional, Metro Bus Lines (WMATA) and Roadway Block (DDOT), DC Open Data, CC BY 4.0', metro={}, corridors={})
    for f in sorted(fetch(cache, 'stations'), key=lambda f: f['attributes']['NAME']):
        n = names.get(f['attributes']['NAME'], f['attributes']['NAME']); g = f['geometry']; ds = np.hypot(X - g['x'], Y - g['y']); assert n not in out['metro'], n
        out['metro'][n] = [enc((ds > a) & (ds <= b)) for a, b in ((-1, R), (R, 2 * R), (2 * R, 4 * R))]
    routes = collections.defaultdict(list)
    for f in fetch(cache, 'bus'): routes[f['attributes']['ROUTE']] += [q for q in f['geometry']['paths'] if len(q) > 1]
    bus = [LineString(q) for v in routes.values() for q in v]; tree = STRtree(bus); street = collections.defaultdict(list)
    for f in fetch(cache, 'blocks'):
        a = f['attributes']; n = f"{a['STREETNAME']} {a['STREETTYPE']} {QUAD.get(a['QUADRANT'])}".upper()
        if n in LISTS['streets']: street[n] += [q for q in (f.get('geometry') or {}).get('paths', []) if len(q) > 1]
    for n, label in LISTS['streets'].items():
        keep = []
        for q in street[n]:   # a block counts when a bus line follows at least 70% of it, 18 m either side
            l = LineString(q); b = l.buffer(18); c = [bus[i].intersection(b) for i in tree.query(b, 'intersects')]
            if c and max(l.intersection(u.buffer(18)).length for u in c) >= .7 * l.length: keep.append(q)
        if keep: out['corridors']['Bus streets · ' + label] = enc(near(X, Y, keep))
        else: print('no bus line on', n, len(street[n]))
    for r, label in LISTS['routes'].items(): out['corridors'][f'Metrobus · {r} {label}'] = enc(near(X, Y, routes[r]))
    return out
if __name__ == '__main__':
    if len(sys.argv) < 2: raise SystemExit(__doc__)
    cache = pathlib.Path(sys.argv[1]); cache.mkdir(parents=True, exist_ok=True); o = build(cache); (SITE / 'simple' / 'transit.json').write_text(json.dumps(o, separators=(',', ':'), ensure_ascii=False)); print(len(o['metro']), 'stations', len(o['corridors']), 'corridors')
