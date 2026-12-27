"""Round 7E, part A. Writes site/street/street.bin: facts about street edges that the tiles don't hold. See docs/round-07e/data.md
  python3 tools/street_data.py fetch CACHE     downloads Roadway Blocks, the 2024 ground model and the sidewalk colours into CACHE
  python3 tools/street_data.py look CACHE      looks for front paths in the 2025 aerial (needs a first build). Then build again
  python3 tools/street_data.py build CACHE     writes site/street/street.bin and CACHE/street-report.json
Everything is DC open data, no key needed. One file, TPK1 layout (docs/PACKING.md), one gzipped JSON per tile:
  pave  one letter per sidewalk polygon in near/<tile>.json g.w (then f.w): b brick, c concrete, a asphalt, - not recorded; capital = read from the 2025 aerial, small = road record
  face  one number per lot: index of the lot edge on the address street; 255 unknown; 254 no lot edge faces the address street
  rise  one number per building: ground at the front of the house above the ground at the walk, decimetres; 127 unknown
  drop  one number per building: ground at the front above the lowest ground along its outline, decimetres; 127 unknown
  look  triples: step in building index, x, y (decimetres in the tile) of a path-like strip seen in the front yard in the 2025 aerial
  f     strips of the neighbouring tiles: w r p s within 45 m, b (outlines) within 16 m. Same delta coding as near/<tile>.json
"""
import collections, gzip, json, math, pathlib, re, struct, subprocess, sys, time
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parents[1]; SITE = ROOT / 'site'; CITY = json.loads((SITE / 'city.json').read_text()); TS = CITY['ts']; TILES = [tuple(t[:2]) for t in CITY['tiles']]
REST = 'https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/'; IMG = 'https://imagery.dcgis.dc.gov/dcgis/rest/services/'

def image(svc, q, dst):
    import requests
    for k in range(4):
        r = requests.get(IMG + svc + '/ImageServer/exportImage', params=dict(bboxSR=26985, imageSR=26985, interpolation='RSP_BilinearInterpolation', f='image', **q), timeout=300)
        if r.ok and r.headers.get('content-type', '').startswith('image'): dst.write_bytes(r.content); return
        time.sleep(2)
    raise SystemExit(f'{svc} {dst.name}: {r.status_code}')

def fetch(cache):
    import requests, cv2
    out, o = [], 0; F = 'ROUTEID,STREETNAME,STREETTYPE,QUADRANT,SIDEWALK_IB_PAVTYPE,SIDEWALK_OB_PAVTYPE,SUMMARYDIRECTION,ADDRESS_RANGE_RIGHT_LOW,ADDRESS_RANGE_LEFT_LOW'
    while not (cache / 'blocks.json').exists():
        d = requests.get(REST + 'Transportation_WebMercator/MapServer/163/query', params=dict(where='1=1', outFields=F, returnGeometry='true', outSR=26985, geometryPrecision=1, orderByFields='OBJECTID', resultOffset=o, resultRecordCount=2000, f='json'), timeout=120).json(); f = d.get('features', []); out += f; o += len(f)
        if not f or not d.get('exceededTransferLimit'): (cache / 'blocks.json').write_text(json.dumps(out))
    (cache / 'dtm').mkdir(exist_ok=True); red = {}
    for x, y in TILES:
        f = cache / f'dtm/{x}_{y}.tif'
        if not f.exists(): image('Lidar/Hydro_Enforced_DTM_2024', dict(bbox=f'{x*TS-10},{y*TS-10},{x*TS+TS+10},{y*TS+TS+10}', size=f'{TS+20},{TS+20}', format='tiff', pixelType='F32'), f)
    if (cache / 'red.json').exists(): return
    for x, y in TILES:
        f = cache / 'ortho.jpg'; N = 4000; image('Ortho/Ortho_2025', dict(bbox=f'{x*TS},{y*TS},{x*TS+TS},{y*TS+TS}', size=f'{N},{N}', format='jpg', compressionQuality=90, bandIds='0,1,2'), f)
        red[f'{x}_{y}'] = colours(cv2.GaussianBlur(cv2.imread(str(f)), (3, 3), 0), json.loads((SITE / f'near/{x}_{y}.json').read_text())['g'].get('w', []), N); f.unlink(); print(x, y)
    (cache / 'red.json').write_text(json.dumps(red))

def colours(im, polys, N):
    """Per sidewalk polygon: pixels, share in sunlight, then for sunlit and shaded pixels: count, share that is brick-coloured. Brick is red, tan concrete is yellow:
    brick-coloured = red over green by more than .15 of the brightness and by more than 1.4 times green over blue."""
    import cv2; out = []; R = TS / N
    for P in polys:
        Q = [np.round(np.c_[a[:, 0] / R, N - a[:, 1] / R] * 8).astype(np.int32) for a in (np.array(r).reshape(-1, 2).cumsum(0) / 10 for r in P)]
        lo = np.clip(np.min(np.vstack(Q) >> 3, 0) - 1, 0, N - 1); hi = np.clip(np.max(np.vstack(Q) >> 3, 0) + 2, 1, N); w, h = hi - lo
        if w < 1 or h < 1: out.append(None); continue
        m = np.zeros((h, w), np.uint8); cv2.fillPoly(m, [q - (lo * 8).astype(np.int32) for q in Q], 1, shift=3); m = cv2.erode(m, np.ones((3, 3), np.uint8), borderValue=0) if m.sum() > 60 else m
        v = im[lo[1]:hi[1], lo[0]:hi[0]][m > 0].astype(float)
        if len(v) < 12: out.append(None); continue
        l = v.mean(1); rg = (v[:, 2] - v[:, 1]) / np.maximum(l, 20); gb = (v[:, 1] - v[:, 0]) / np.maximum(l, 20); b = (rg > .15) & (rg > 1.4 * gb); lit = l > 115; dim = (l > 45) & (l < 95); green = (-rg > .03) & (gb > .05)
        out.append([len(v), round(float(lit.mean()), 2), int((lit & ~green).sum()), round(float(b[lit & ~green].mean()), 3) if (lit & ~green).sum() else None, int(dim.sum()), round(float(b[dim].mean()), 3) if dim.sum() else None])
    return out

def look(cache):
    """In each front yard, the 1.1 m strip that is lighter than both sides over at least 80% of the depth. Kept when it is lighter by 20% or more."""
    import requests, cv2; N, H = 4000, TS / 2; R = H / N; Y = json.loads(subprocess.run(['node', str(ROOT / 'tools/street_audit.js'), '--yards'], capture_output=True, text=True, check=True).stdout); out = {}; f = cache / 'quarter.jpg'
    def strip(im, h, ox, oy):
        _, x, y, fx, fy, L0, L1, v0, v1 = h[:9]; ax, ay = -fy, fx; us = np.arange(L0 + .05, L1, .12); vs = np.linspace(v0 + .2, v1 - .15, max(5, min(40, int((v1 - v0) / .22)))); n, k, fl = len(us), 9, 7
        if n < 14: return None
        U, V = np.meshgrid(us, vs); g = cv2.remap(im, ((x + ax * U + fx * V - ox) / R).astype(np.float32), (N - (y + ay * U + fy * V - oy) / R).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype(float) + 3; l = np.log(g.mean(2)); c = np.cumsum(np.pad(l, ((0, 0), (1, 0))), 1); best = None
        for i in range(n - k + 1):
            m = (c[:, i + k] - c[:, i]) / k; S = ([(c[:, i - 1] - c[:, i - 1 - fl]) / fl] if i - fl - 1 >= 0 else []) + ([(c[:, i + k + 1 + fl] - c[:, i + k + 1]) / fl] if i + k + 1 + fl <= n else [])
            if S: d = np.min([m - s for s in S], 0); q = (float(np.median(d)), float((d > .06).mean()), float(us[i] + k * .06)); best = q if best is None or q[0] * q[1] > best[0] * best[1] else best
        return best
    for x, y in TILES:
        L, q = Y[f'{x}_{y}'], {}; o, last = [], 0
        for a in (0, 1):
            for b in (0, 1):
                if L: image('Ortho/Ortho_2025', dict(bbox=f'{x*TS+a*H},{y*TS+b*H},{x*TS+a*H+H},{y*TS+b*H+H}', size=f'{N},{N}', format='jpg', compressionQuality=92, bandIds='0,1,2'), f); q[a, b] = cv2.imread(str(f))
        for h in L:
            a, b = (int(np.clip((h[1 + j] + h[3 + j] * h[8] * .6 - (x, y)[j] * TS) // H, 0, 1)) for j in (0, 1)); s = strip(q[a, b], h, x * TS + a * H, y * TS + b * H)
            if s and keep(s[0], s[1]): v = (h[7] + h[8]) / 2; o += [h[0] - last, round((h[1] - h[4] * s[2] + h[3] * v - x * TS) * 10), round((h[2] + h[3] * s[2] + h[4] * v - y * TS) * 10)]; last = h[0]
        out[f'{x}_{y}'] = o; print(x, y, len(o) // 3, flush=True)
    (cache / 'look.json').write_text(json.dumps(out))
def keep(light, share): return light >= .2 and share >= .8

def und(a, gx=0., gy=0.): q = np.array(a, float).reshape(-1, 2).cumsum(0) / 10; return q + [gx, gy]
def enc(r, ox, oy):
    a = np.round((np.asarray(r)[:-1] - [ox, oy]) * 10).astype(int)
    return np.vstack([a[:1], np.diff(a, axis=0)]).flatten().tolist() if len(a) > 2 else None
def street(adr): # '1006 EAST CAPITOL STREET NE' -> 'EAST CAPITOL', 'ST'
    m = re.match(r'^\d+\S*\s+(?:1/2\s+)?(.+?)\s+(STREET|AVENUE|ROAD|PLACE|COURT|DRIVE|TERRACE|LANE|CIRCLE|BOULEVARD|PARKWAY|WAY|SQUARE|ALLEY|CRESCENT|GREEN|WALK|MEWS|ROW|PLAZA|KEYS|EXPRESSWAY|FREEWAY|BRIDGE)\s+(NW|NE|SW|SE)$', adr or '')
    return m.groups() if m else None
TYPE = dict(STREET='ST', AVENUE='AVE', ROAD='RD', PLACE='PL', COURT='CT', DRIVE='DR', TERRACE='TER', LANE='LN', CIRCLE='CIR', BOULEVARD='BLVD', PARKWAY='PKWY', SQUARE='SQ', CRESCENT='CRES')

def build(cache):
    from shapely.geometry import LineString, Point, Polygon, box; from shapely.strtree import STRtree; from PIL import Image
    B = [b for b in json.loads((cache / 'blocks.json').read_text()) if b.get('geometry', {}).get('paths')]; red = json.loads((cache / 'red.json').read_text())
    L = [LineString(max(b['geometry']['paths'], key=len)) for b in B]; LT = STRtree(L); QD = {1: 'NW', 2: 'NE', 3: 'SE', 4: 'SW'}
    cls = lambda v: {'12': 'b', '3 ': 'c', '2 ': 'a'}.get((v or '')[:2], '-')
    data = {}; votes = []; rep = collections.Counter(); T, N = {}, {}
    for x, y in TILES: T[x, y] = json.loads((SITE / f'tiles/{x}_{y}.json').read_text()); N[x, y] = json.loads((SITE / f'near/{x}_{y}.json').read_text())
    def tangent(l, p): k = l.project(p); a, b = l.interpolate(max(0, k - 2)), l.interpolate(min(l.length, k + 2)); d = math.hypot(b.x - a.x, b.y - a.y) or 1; return (b.x - a.x) / d, (b.y - a.y) / d, l.interpolate(k)
    for x, y in TILES:
        gx, gy = x * TS, y * TS; pave = []
        for k, P in enumerate(N[x, y]['g'].get('w', [])):
            r = und(P[0], gx, gy); ring = np.vstack([r, r[:1]]); vote = collections.Counter(); any_ = collections.Counter()
            for a, b in zip(ring[:-1], ring[1:]):
                l = math.dist(a, b)
                if l < 1: continue
                for q in np.arange(.5, max(1, l // 8) + .5) / max(1, l // 8):
                    p = Point(a + (b - a) * q); near = [(L[j].distance(p), j) for j in LT.query(p.buffer(28))]; near = [n for n in near if n[0] < 28]
                    for d, j in sorted(near)[:3]:
                        tx, ty, c = tangent(L[j], p); par = abs(tx * (b[0] - a[0]) + ty * (b[1] - a[1])) / l
                        if par < .85: continue
                        right = tx * (p.y - c.y) - ty * (p.x - c.x) < 0; A = B[j]['attributes']; vote[cls(A['SIDEWALK_OB_PAVTYPE' if right else 'SIDEWALK_IB_PAVTYPE'])] += l / max(1, l // 8); any_[cls(A['SIDEWALK_OB_PAVTYPE'])] += 1; any_[cls(A['SIDEWALK_IB_PAVTYPE'])] += 1; break
            rec, seen, out = decide(vote, any_, (red.get(f'{x}_{y}') or {k: None})[k], rep); pave.append(out); votes.append([f'{x}_{y}', k, rec, seen, out])
        face = []
        for l in T[x, y]['l']:
            s = street(l[1]); r = und(l[12], gx, gy); n = len(r); A = sum(r[i][0] * r[(i + 1) % n][1] - r[(i + 1) % n][0] * r[i][1] for i in range(n)); sg = 1 if A > 0 else -1; best = []
            F = []
            for i in range(n):
                a, b = r[i], r[(i + 1) % n]; d = math.dist(a, b)
                if l[13][i] < 10 or d < 1: continue
                nn = ((b[1] - a[1]) / d * sg, -(b[0] - a[0]) / d * sg); g = next((g for g in F if g['n'][0] * nn[0] + g['n'][1] * nn[1] > .94), None)
                if g: g['L'] += d; g.update(l=d, i=i, m=(a + b) / 2, n=nn) if d > g['l'] else None
                else: F.append(dict(n=nn, L=d, l=d, i=i, m=(a + b) / 2))
            F = [g for g in F if g['L'] > 2.5]
            if not F or not s: face.append(255); rep['face: no street edge' if not F else 'face: no address'] += 1; continue
            seen = 0
            for g in F:
                p = Point(g['m'][0] + g['n'][0] * 8, g['m'][1] + g['n'][1] * 8); C = []
                for j in LT.query(p.buffer(40)):
                    d = L[j].distance(p); tx, ty, c = tangent(L[j], p)
                    if d > 40 or abs(tx * g['n'][1] - ty * g['n'][0]) < .8 or (c.x - g['m'][0]) * g['n'][0] + (c.y - g['m'][1]) * g['n'][1] < 1: continue
                    C.append((d, j))
                if not C: continue
                seen = 1; d0 = min(C)[0]
                for d, j in C:
                    A_ = B[j]['attributes']
                    if d < d0 + 14 and A_['STREETNAME'] == s[0] and (A_['STREETTYPE'] or '') == TYPE.get(s[1], s[1]): best.append((d, -g['L'], g['i'])); break
            multi = len(F) > 1
            if best: face.append(min(best)[2] if len(best) == 1 or min(best)[0] < sorted(best)[1][0] - 6 else sorted(best, key=lambda q: q[1])[0][2]); rep['face: matched, ' + ('several sides' if multi else 'one side')] += 1
            else: face.append(254 if seen else 255); rep['face: ' + ('address street not at the lot' if seen else 'no centre line near') + (', several sides' if multi else ', one side')] += 1
        data[x, y] = dict(pave=''.join(pave), face=face, f={})
    (cache / 'votes.json').write_text(json.dumps(votes))
    # strips of the neighbours
    for x, y in TILES:
        gx, gy = x * TS, y * TS; f = data[x, y]['f']; extra = ''; me = box(gx, gy, gx + TS, gy + TS); big, small = me.buffer(45, join_style=2), me.buffer(16, join_style=2)
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                k = (x + dx, y + dy)
                if k == (x, y) or k not in T: continue
                ox, oy = k[0] * TS, k[1] * TS
                for c in 'wrps':
                    for i, P in enumerate(N[k]['g'].get(c, [])):
                        R = [und(r, ox, oy) for r in P]
                        if R[0][:, 0].max() < gx - 45 or R[0][:, 0].min() > gx + TS + 45 or R[0][:, 1].max() < gy - 45 or R[0][:, 1].min() > gy + TS + 45: continue
                        try: q = Polygon(R[0], [r for r in R[1:]]).buffer(0).intersection(big)
                        except Exception: continue
                        for g in getattr(q, 'geoms', [q]):
                            if g.geom_type != 'Polygon' or g.area < 1: continue
                            e = [enc(r.coords, gx, gy) for r in [g.exterior, *g.interiors]]
                            if e[0]: f.setdefault(c, []).append([r for r in e if r]); extra += data[k]['pave'][i] if c == 'w' else ''
                for b in T[k]['b']:
                    r = und(b[3], ox, oy)
                    if r[:, 0].max() < gx - 16 or r[:, 0].min() > gx + TS + 16 or r[:, 1].max() < gy - 16 or r[:, 1].min() > gy + TS + 16: continue
                    f.setdefault('b', []).append([enc(np.vstack([r, r[:1]]), gx, gy)])
        data[x, y]['pave2'] = extra
    for d in data.values(): d['pave'] += d.pop('pave2')
    look = json.loads((cache / 'look.json').read_text()) if (cache / 'look.json').exists() else {}
    write(data)
    # ground rise: ask front.js where each house meets its yard and its walk, then read the ground model there
    P = json.loads(subprocess.run(['node', str(ROOT / 'tools/street_audit.js'), '--points'], capture_output=True, text=True, check=True).stdout)
    for (x, y) in TILES:
        Z = np.array(Image.open(cache / f'dtm/{x}_{y}.tif')); H = Z.shape[0]; rise = [127] * len(T[x, y]['b']); drop = rise[:]
        def at(p):
            i, j = H - (p[1] - (y * TS - 10)), p[0] - (x * TS - 10); w = Z[max(0, int(i) - 1):int(i) + 1, max(0, int(j) - 1):int(j) + 1]; w = w[(w > -20) & (w < 200)]; return float(np.median(w)) if w.size else None
        for i, hs, wk in P[f'{x}_{y}']:
            a, b = [[z for z in map(at, q) if z is not None] for q in (hs, wk)]
            if a: g = [z for z in (at((p[0], p[1])) for p in und(T[x, y]['b'][i][3], x * TS, y * TS)) if z is not None]; drop[i] = max(0, min(120, round((np.median(a) - min(g)) * 10))) if g else 127
            if a and b: rise[i] = max(-60, min(120, round((np.median(a) - np.median(b)) * 10))); rep['rise: read'] += 1
        data[x, y].update(rise=rise, drop=drop, look=look.get(f'{x}_{y}', []))
    write(data); rep['bytes'] = (SITE / 'street/street.bin').stat().st_size; (cache / 'street-report.json').write_text(json.dumps(rep, indent=1)); print(json.dumps(rep, indent=1))

def decide(vote, any_, col, rep):
    """The 2025 aerial first, where enough of the walk lies in sun and it is clearly red or clearly not; otherwise the road record. Capital letter = seen in the aerial."""
    rec = vote.most_common(1)[0][0] if vote else '-'; ok = col and col[2] >= 40 and col[2] > .12 * col[0]; seen = 'b' if ok and col[3] > .42 else 'g' if ok and col[3] < .12 else '?'
    out = 'B' if seen == 'b' else ('C' if rec in 'b-c' else rec) if seen == 'g' else rec
    if seen == 'g' and rec == '-': out = '-'      # grey, but asphalt, gravel and concrete look alike from above
    rep[f'pave: record {rec}, aerial {dict(b="red", g="not red").get(seen, "unclear")} -> {out}'] += 1; return rec, seen, out

def write(data):
    body, index = b'', {}
    for (x, y), d in sorted(data.items()): z = gzip.compress(json.dumps(d, separators=(',', ':')).encode(), 9, mtime=0); index[f'{x}_{y}'] = [len(body), len(z)]; body += z
    head = json.dumps({'layer': 'street', 'version': 1, 'tiles': index}, separators=(',', ':')).encode(); (SITE / 'street/street.bin').write_bytes(b'TPK1' + struct.pack('<I', len(head)) + head + body)

if __name__ == '__main__':
    if len(sys.argv) != 3 or sys.argv[1] not in ('fetch', 'look', 'build'): sys.exit(__doc__)
    globals()[sys.argv[1]](pathlib.Path(sys.argv[2]))
