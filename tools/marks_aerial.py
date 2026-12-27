"""Round 7F, part E. What paint does the 2025 aerial show? Writes build/marks/aerial.json. See docs/round-07f/aerial.md
  python3 tools/marks_aerial.py fetch CACHE            downloads DC's 2025 orthophoto (8 cm pixels) as 320 m squares that hold a road, about 6 GB. Not shipped, delete afterwards
  python3 tools/marks_aerial.py read CACHE RECORDS OUT [ID,ID...]   finds stripes, surfacing and crosswalk styles. Two processes
  python3 tools/marks_aerial.py soft CACHE RECORDS                keeps weak evidence on a 0.64 m by 8 cm grid for the streets worth a second look (needs a first aerial.json)
  python3 tools/marks_aerial.py joint CACHE RAW RECORDS JOINT     accepts weaker stripes where the record or a found line points; places red and green surfacing
  python3 tools/marks_aerial.py write RAW RECORDS JOINT build/marks/aerial.json [COPY...]   turns it all into the final answer
Imagery is only read here. Nothing but offsets, widths, colours and shares leaves this step."""
import collections, json, math, os, pathlib, sys, time
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parents[1]; SITE = ROOT / 'site'; TS = 1500; SQ = 320; PX = .08; N = 4000
URL = 'https://imagery.dcgis.dc.gov/dcgis/rest/services/Ortho/Ortho_2025/ImageServer/exportImage'

def near():
    for f in sorted((SITE / 'near').glob('*.json')):
        x, y = map(int, f.stem.split('_')); yield f.stem, x * TS, y * TS, json.loads(f.read_text())['g']
def und(r, ox, oy): return np.array(r, float).reshape(-1, 2).cumsum(0) / 10 + [ox, oy]

def squares():
    S = set()
    for _, ox, oy, g in near():
        for P in g.get('r', []) + g.get('x', []):
            q = und(P[0], ox, oy); a, b = (q.min(0) // SQ).astype(int), (q.max(0) // SQ).astype(int)
            S |= {(i, j) for i in range(a[0], b[0] + 1) for j in range(a[1], b[1] + 1)}
    return sorted(S)

def fetch(cache):
    import requests, concurrent.futures as cf
    (cache / 'o').mkdir(parents=True, exist_ok=True)
    def one(s):
        f = cache / f'o/{s[0]}_{s[1]}.jpg'
        if f.exists(): return 0
        for k in range(6):
            try:
                r = requests.get(URL, params=dict(bbox=f'{s[0]*SQ},{s[1]*SQ},{s[0]*SQ+SQ},{s[1]*SQ+SQ}', size=f'{N},{N}', format='jpg', compressionQuality=85, bandIds='0,1,2', bboxSR=26985, imageSR=26985, interpolation='RSP_NearestNeighbor', f='image'), timeout=120)
                if r.ok and r.headers.get('content-type', '').startswith('image'): t = f.with_suffix('.tmp'); t.write_bytes(r.content); t.rename(f); return len(r.content)
            except requests.RequestException: pass
            time.sleep(2 * 2 ** k)
        print('missed', s, flush=True); return 0
    S = squares(); t0 = time.time(); tot = 0
    with cf.ThreadPoolExecutor(4) as ex:
        for n, b in enumerate(ex.map(one, S)):
            tot += b
            if n % 100 == 99: print(n + 1, len(S), round(tot / 1e9, 2), 'GB', round(time.time() - t0), 's', flush=True)


# ---------- reading ----------
DS, DO, HALF = .16, .08, 20.        # strip step along the street, step across, half width
OFF = np.arange(-HALF, HALF + 1e-6, DO)
class World:
    """Squares of photo, road and crosswalk masks, a few kept in memory at a time."""
    def __init__(s, cache, keep=10):
        s.c, s.keep, s.m = cache, keep, collections.OrderedDict(); s.poly = collections.defaultdict(lambda: ([], [], []))
        for _, ox, oy, g in near():
            for k, n in enumerate('rxm'):
                for P in g.get(n, []):
                    q = und(P[0], ox, oy); a, b = ((q.min(0) - 2) // SQ).astype(int), ((q.max(0) + 2) // SQ).astype(int); R = [q] + [und(h, ox, oy) for h in P[1:]]
                    for i in range(a[0], b[0] + 1):
                        for j in range(a[1], b[1] + 1): s.poly[i, j][k].append(R)
    def sq(s, i, j):
        import cv2
        if (i, j) in s.m: s.m.move_to_end((i, j)); return s.m[i, j]
        f = s.c / f'o/{i}_{j}.jpg'; im = cv2.imread(str(f)) if f.exists() else None
        k = np.zeros((2000, 2000), np.uint8)       # bit 1 road, 2 crosswalk (grown by 0.8 m), 4 median
        for n, bit in ((0, 1), (1, 2), (2, 4)):
            t = np.zeros_like(k)
            for R in s.poly[i, j][n]:
                cv2.fillPoly(t, [np.round(np.c_[(r[:, 0] - i * SQ) / .16, 2000 - (r[:, 1] - j * SQ) / .16] * 8 - 4).astype(np.int32) for r in R], 1, shift=3)
            if bit == 2: t = cv2.dilate(t, np.ones((11, 11), np.uint8))
            k |= t * bit
        s.m[i, j] = (im, k)
        while len(s.m) > s.keep: s.m.popitem(last=False)
        return s.m[i, j]
    def mask(s, X, Y):
        o = np.zeros(X.shape, np.uint8); I, J = (X // SQ).astype(int), (Y // SQ).astype(int)
        for i, j in set(zip(I.ravel().tolist(), J.ravel().tolist())): w = (I == i) & (J == j); o[w] = s.sq(i, j)[1][np.clip(((SQ - Y[w] + j * SQ) / .16).astype(int), 0, 1999), np.clip(((X[w] - i * SQ) / .16).astype(int), 0, 1999)]
        return o
    def sample(s, X, Y):
        import cv2
        im = np.zeros(X.shape + (3,), np.uint8); mk = np.zeros(X.shape, np.uint8); ok = np.zeros(X.shape, bool); I, J = (X // SQ).astype(int), (Y // SQ).astype(int)
        for i in np.unique(I):
            for j in np.unique(J):
                w = (I == i) & (J == j)
                if not w.any(): continue
                a, k = s.sq(i, j); r0, r1 = np.flatnonzero(w.any(1))[[0, -1]]; c0, c1 = np.flatnonzero(w.any(0))[[0, -1]]; z = np.s_[r0:r1 + 1, c0:c1 + 1]; W = w[z]
                u, v = (X[z] - i * SQ).astype(np.float32), (SQ - (Y[z] - j * SQ)).astype(np.float32)
                mk[z][W] = k[np.clip((v / .16).astype(int), 0, 1999), np.clip((u / .16).astype(int), 0, 1999)][W]
                if a is None: continue
                im[z][W] = cv2.remap(a, u / PX - .5, v / PX - .5, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)[W]; ok[z] |= W
        return im, mk, ok

def line(xy, ds=DS):
    """Even points along a polyline with smoothed right-hand normals, so bends don't fan."""
    p = np.array(xy, float)[:, :2]; d = np.hypot(*np.diff(p, axis=0).T); p = p[np.r_[True, d > .01]]; d = d[d > .01]
    if not len(d): return None
    c = np.r_[0, d.cumsum()]; t = np.arange(ds / 2, c[-1], ds); q = np.c_[np.interp(t, c, p[:, 0]), np.interp(t, c, p[:, 1])]; e = 3.
    a = np.c_[np.interp(t - e, c, p[:, 0]), np.interp(t - e, c, p[:, 1])]; b = np.c_[np.interp(t + e, c, p[:, 0]), np.interp(t + e, c, p[:, 1])]; g = b - a; g /= np.maximum(np.hypot(*g.T), 1e-6)[:, None]
    return q, np.c_[g[:, 1], -g[:, 0]], c[-1]

def hits(im, own, d=5):
    """Per pixel: is it on a narrow stripe lighter (or yellower) than the pavement on BOTH sides? And could a stripe be seen here at all?
    Flanks sit d pixels (0.4 m, or 0.56 m for the double line) from the middle; everything is a ratio, so it works in sun and in open shade."""
    import cv2
    a = cv2.blur(im, (1, 5)).astype(np.float32); l = a.mean(2) + 4; y = (a[..., 2] - a[..., 0]) / l          # red minus blue: yellow paint is .5 to 1, white and asphalt near 0
    def sh(z, k): return np.roll(z, k, 1)
    def flank(z): return cv2.blur(z, (3, 1))
    L3, Y3 = cv2.blur(l, (3, 1)), cv2.blur(y, (3, 1)); F = [(sh(flank(l), k), sh(flank(y), k)) for k in (d, -d)]
    lo = np.maximum(F[0][0], F[1][0]); br = L3 / np.maximum(lo, 1); fy = np.maximum(F[0][1], F[1][1])
    sd = np.sqrt(np.maximum(cv2.blur(l * l, (3, 7)) - cv2.blur(l, (3, 7)) ** 2, 0)) / l; rough = np.maximum(sh(sd, d), sh(sd, -d)); same = np.minimum(F[0][0], F[1][0]) / lo
    flat = (rough < .16) & (same > .62) & (fy < .42) & (fy > np.where(lo < 70, -1., -.42)) & (lo > 16) & own
    yel = (Y3 - fy > .22) & (Y3 > .24) & (br > .95) & flat
    whi = (br > 1 + need(lo, .22)) & (np.abs(Y3 - fy) < .2) & (L3 > 34) & flat
    return whi, yel, flat, l, y

def runs(b):
    d = np.flatnonzero(np.diff(np.r_[0, b.astype(np.int8), 0])); return d.reshape(-1, 2)
def close(b, gap):
    b = b.copy(); r = runs(b)
    for (a, c), (e, f) in zip(r[:-1], r[1:]):
        if e - c <= gap: b[c:e] = True
    return b
def drop(b, n):
    b = b.copy()
    for a, c in runs(b):
        if c - a < n: b[a:c] = False
    return b

from numba import njit
@njit(cache=True)
def walk(S, pen):
    n, m = S.shape; best = S[0].copy(); back = np.zeros((n, m), np.int8); new = np.empty(m, np.float32)
    for i in range(1, n):
        for c in range(m):
            b, k = best[c], 0
            if c > 0 and best[c - 1] - pen > b: b, k = best[c - 1] - pen, -1
            if c < m - 1 and best[c + 1] - pen > b: b, k = best[c + 1] - pen, 1
            new[c] = b + S[i, c]; back[i, c] = k
        best[:] = new
    c = 0
    for q in range(m):
        if best[q] > best[c]: c = q
    P = np.zeros(n, np.int64); P[-1] = c
    for i in range(n - 1, 0, -1): c += back[i, c]; P[i - 1] = c
    return P
def track(H, bk=4):
    """The offset path with the most hits, allowed to drift by one pixel per 0.64 m. Returns a column per block."""
    n = H.shape[0] // bk; return walk(H[:n * bk].reshape(n, bk, -1).mean(1, dtype=np.float32), .12)

def profile(l, y, rows, cols):
    """Mean brightness and yellowness across the stripe, lined up on its path, over the rows where it was found."""
    k = np.arange(-14, 15); C = np.clip(cols[:, None] + k, 0, l.shape[1] - 1); A, B = l[rows[:, None], C], y[rows[:, None], C]; b0 = np.median(np.c_[A[:, :7], A[:, -7:]], 1)[:, None]
    return (A / np.maximum(b0, 1)).mean(0) - 1, np.median(B, 0)
def fwhm(q):
    q = q - np.median(np.r_[q[:6], q[-6:]]); m = 14 + int(q[11:18].argmax()) - 3; h = q[m] / 2; a = b = m
    while a > 0 and (q[a - 1] > h or (a > 2 and q[a - 2] > h * 1.3)): a -= 1
    while b < 28 and (q[b + 1] > h or (b < 26 and q[b + 2] > h * 1.3)): b += 1
    z = q[a:b + 1]; two = len(z) >= 4 and z[1:-1].min() < .8 * min(z[:len(z) // 2].max(), z[len(z) // 2:].max()); return (b - a + 1) * DO, bool(two)

def beat(c):
    """Best repeat distance of dash middles, and how well they keep to it (1 = perfectly)."""
    T = np.r_[np.arange(2.2, 8, .05), np.arange(8, 14, .1)]; R = np.abs(np.exp(2j * np.pi * c[None] / T[:, None]).mean(1)); g = np.median(np.diff(c)); R[(T < g * .75) | (T > g * 1.3)] = 0; k = int(R.argmax()); return float(T[k]), float(R[k])

def lane12(c, tl, least=.6, many=3):
    """Lane dashes: about 3 m of paint every 12.2 m. True when most of what was found sits on one such beat."""
    best = 0
    for T in np.arange(11.8, 12.7, .1):
        for ph in np.arange(0, T, .4):
            w = np.abs((c - ph + T / 2) % T - T / 2) < 1.; k = len(set(np.round((c[w] - ph) / T))); best = max(best, (tl[w].sum() / tl.sum()) if k >= many and 1.8 < np.median(tl[w]) < 4.8 else 0)
    return best > least

def stripes(im, own, edge, O):
    import cv2
    w5, y5, f5, l, y = hits(im, own); w7, y7, f7, _, _ = hits(im, own, 7); U = f5 | f7; P = w5 | y5 | w7 | y7
    k3 = np.ones((1, 3), np.uint8); P2 = P & (cv2.morphologyEx(cv2.dilate(P.astype(np.uint8), k3), cv2.MORPH_OPEN, np.ones((5, 1), np.uint8)) > 0); left = P2.copy(); out = []; n, m = P.shape; n4 = n // 4 * 4; rr = np.arange(n4)
    if n4 < 40: return out, U
    Pd = cv2.dilate(P2.astype(np.uint8), np.ones((1, 5), np.uint8)) > 0
    for _ in range(14):
        B = track(cv2.dilate(left.astype(np.uint8), k3)); c = np.repeat(B, 4); LD = cv2.dilate(left.astype(np.uint8), np.ones((1, 5), np.uint8)) > 0; b = drop(close(LD[rr, c], 3), 7)
        r = runs(b)
        if not len(r): break
        # where the path wandered sideways between two finds, they are different lines: keep the longer
        cut = [i + 1 for i in range(len(r) - 1) if abs(int(c[r[i + 1][0]]) - int(c[r[i][1] - 1])) > max(4, (r[i + 1][0] - r[i][1]) * .02 / DO * DS)]; G = [g for g in np.split(np.arange(len(r)), cut)]
        g = max(G, key=lambda g: (r[g, 1] - r[g, 0]).sum()); r = r[g]; tot = (r[:, 1] - r[:, 0]).sum() * DS; a0, a1 = int(r[0, 0]), int(r[-1, 1])
        for i in range(max(0, a0 - 6), min(n, a1 + 6)): q = c[min(i, n4 - 1)]; left[i, max(0, q - 6):q + 7] = False
        if tot < 4: break
        hb = np.zeros(n4, bool)
        for a, e in r: hb[a:e] = True
        c2 = c.copy(); c2[:a0] = c[a0]; c2[a1:] = c[a1 - 1]                 # the line carried on straight past its ends
        for i in range(len(r) - 1): c2[r[i][1]:r[i + 1][0]] = np.round(np.linspace(c[r[i][1] - 1], c[r[i + 1][0]], r[i + 1][0] - r[i][1])).astype(int)
        us = U[rr, c2] | hb; rows = np.flatnonzero(hb); q, yq = profile(l, y, rows, c2[rows]); dy = yq[13:16].max() - np.median(np.r_[yq[:7], yq[-7:]]); side = l[rows, np.clip(c2[rows] - 9, 0, m - 1)]; sun = side > 78; base = float(np.median(side))
        if sun.sum() >= 14: _, yq = profile(l, y, rows[sun], c2[rows][sun]); dy = yq[13:16].max() - np.median(np.r_[yq[:7], yq[-7:]]); base = float(np.median(side[sun]))      # colour is judged in sunlight when there is any
        yellow = dy > (.15 if base > 62 else .27)
        wd, two = fwhm(q); wy, twoy = fwhm(yq); ya = float(yq[12:17].max()); fine = float(np.median(edge[rows, c2[rows]]))
        # dashes or solid
        fill = hb.copy()
        for (a, e), (a2, _) in zip(r[:-1], r[1:]):
            if us[e:a2].mean() < .4 and a2 - e < 90 or a2 - e < 7: fill[e:a2] = True
        R = runs(fill); L = (R[:, 1] - R[:, 0]) * DS; long_ = L[L >= 6].sum() / L.sum(); ext = us[a0:a1].sum() * DS; cov = tot / max(ext, .1); T = Q = 0.
        true = runs(hb); tl = (true[:, 1] - true[:, 0]) * DS
        if len(true) >= 3: T, Q = beat(true.mean(1) * DS)
        kind = None
        sh_ = tl < 5; bare = len(true) >= 3 and cov > .14
        if bare and sh_.sum() >= 4 and long_ > .2 and lane12(true.mean(1)[sh_] * DS, tl[sh_], .75, 4): kind = 'dash'; T = 12.2
        elif long_ > .55 and cov > .5 and tot >= 6: kind = 'solid'
        elif bare and lane12(true.mean(1) * DS, tl): kind = 'dash'; T = 12.2
        elif len(true) >= 3 and Q > .85 and np.median(tl) < .62 * T and np.median(tl) < 5.5 and tot / max(us[a0:a1].sum() * DS, 1) > .5 * np.median(tl) / T: kind = 'dash'
        elif len(true) == 2 and 11.2 < np.diff(true.mean(1))[0] * DS < 13.2 and np.all((tl > 2) & (tl < 4.2)): kind = 'dash'; T = float(np.diff(true.mean(1))[0] * DS)
        elif cov > .35 and tot >= 12: kind = 'worn'
        o = O[c2[rows]]; sn = close(hb, int(10.8 / DS)) if kind == 'dash' else fill
        sol = [[round(a * DS, 1), round(e * DS, 1)] for a, e in R if e - a > 6 / DS] if kind == 'dash' else []
        out.append(dict(solid=sol, runs=[[round(a * DS, 1), round(e * DS, 1)] for a, e in R], off=round(float(np.median(o)), 2), color='yellow' if yellow else 'white', dash=int(kind == 'dash'), seen=round(float((sn & us).sum() / max(us.sum(), 1)), 2), w=round(wd, 2), kind=kind, two=int(two), run=round(tot, 1), at=[round(a0 * DS, 1), round(a1 * DS, 1)], path=[[round(float(t * DS), 1), round(float(O[c2[min(t, n4 - 1)]]), 2)] for t in np.unique(np.r_[np.arange(a0, a1, 38), a1])],
            T=round(T, 1), Q=round(Q, 2), dl=round(float(np.median(tl)), 1), lum=round(base), ya=round(ya, 2), wy=round(wy, 2), twoy=int(twoy), cov=round(float(cov), 2), dy=round(float(dy), 2), up=round(float(q[12:17].max()), 2), edge=round(fine, 2), drift=round(float(np.percentile(o, 95) - np.percentile(o, 5)), 2), us=round(float(us.sum() * DS), 1)))
    return out, U

def mine(q, nrm, tree, ids, me, O):
    """Which cells of the strip lie closer to this street line than to any other. Parallel roadways and cross streets keep their own paint."""
    import cv2
    st = np.arange(0, len(q), 6); of = O[::12]; X = q[st, 0:1] + nrm[st, 0:1] * of; Y = q[st, 1:2] + nrm[st, 1:2] * of; d, k = tree.query(np.c_[X.ravel(), Y.ravel()], workers=1); own = (ids[k] == me).reshape(X.shape)
    return own[np.minimum(np.round(np.arange(len(q)) / 6).astype(int), len(st) - 1)][:, np.minimum(np.round(np.arange(len(O)) / 12).astype(int), len(of) - 1)]

def tint(im, own):
    """Rows with a patch of green or red paint at least 1 m wide (green) or 2.2 m wide (red)."""
    import cv2
    a = cv2.blur(im, (7, 5)).astype(np.float32); l = a.mean(2) + 4; b, g, r = a[..., 0], a[..., 1], a[..., 2]
    # compared with the usual colour of this street in the same light, because open shade is blue
    rg, rb, gb = (r - g) / l, (r - b) / l, (g - b) / l; dark = l < 78
    for q in (rg, rb, gb):
        for w in (dark, ~dark):
            z = own & w
            if z.sum() > 200: q[w] -= np.median(q[z])
    t = np.where(dark, .7, 1.); G = (rg < -.18 * t) & (gb > .04) & (l > 34) & own; R = (rg > .19 * t) & (rb > .15 * t) & (np.abs(gb) < .22) & (l > 34) & own
    return G, R, l

def surfacing(im, own, O):
    import cv2; G, R, l = tint(im, own); o = {}
    for n, Z, w in (('green', G, 13), ('red', R, 27)):
        Z = cv2.morphologyEx(Z.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, w), np.uint8)) > 0; row = drop(close(Z.any(1), 6), 50) & Z.any(1) if n == 'red' else Z.any(1); vis = (own & (l > 24)).sum(1) > 25; c = Z.sum(0)
        o[n] = round(float((row & vis).sum() / max(vis.sum(), 1)), 2)
        if row.sum() * DS >= 2:
            keep = Z & row[:, None]; c = keep.sum(0); o[n + 'At'] = []                       # bands across the street: from, to, share of the length
            for a_, b_ in runs(close(c > max(6, .3 * c.max()), 4)):
                q = float((keep[:, a_:b_].any(1) & vis).sum() / max(vis.sum(), 1))
                if b_ - a_ >= w - 5: o[n + 'At'].append([round(float(O[a_]), 1), round(float(O[b_ - 1]), 1), round(q, 2)])
            R_ = runs(row); o[n + 'Runs'] = [len(R_), round(float(np.median(R_[:, 1] - R_[:, 0]) * DS), 1)]
    return o

def strip_of(W, s, tree, ids, me):
    """The straightened street: photo, which cells are its own road surface, distance to the curb. A string instead says why there is none."""
    import cv2
    q = line(s['xy'])
    if q is None or len(q[0]) < 40: return 'short'
    p, nr, L = q; O = OFF[::5]; z = slice(None, None, 12); road = W.mask(p[z, :1] + nr[z, :1] * O, p[z, 1:] + nr[z, 1:] * O) & 1 > 0; far = np.flatnonzero((road & (cv2.resize(mine(p, nr, tree, ids, me, OFF)[z].astype(np.uint8), (len(O), road.shape[0]), interpolation=cv2.INTER_NEAREST) > 0)).any(0))
    if not len(far): return 'no roadway mapped'
    O = OFF[max(0, far[0] * 5 - 25):far[-1] * 5 + 26]; O = O if len(O) > 60 else OFF; X, Y = p[:, :1] + nr[:, :1] * O, p[:, 1:] + nr[:, 1:] * O; im, mk, ok = W.sample(X, Y)
    if ok.mean() < .3: return 'no photo'
    road = (mk & 1 > 0) & (mk & 4 == 0); near_ = mine(p, nr, tree, ids, me, O); own = road & (mk & 2 == 0) & near_ & ok
    pad = np.pad(road.astype(np.uint8), 1); edge = cv2.distanceTransform(pad, cv2.DIST_L2, 5)[1:-1, 1:-1] * DO        # rows are twice as far apart, so this is a floor near ends only
    return im, mk, own, road, near_, edge, O, L

def segment(W, s, tree, ids, me):
    z = strip_of(W, s, tree, ids, me)
    if isinstance(z, str): return dict(usable=0, why=z)
    im, mk, own, road, near_, edge, O, L = z
    st, U = stripes(im, own & (edge > .5), edge, O)
    # pavement of this street: from the line outwards to the curbs, for a check on offsets
    mid = near_ & road; w = mid.sum(1) * DO; rows = np.flatnonzero((w > 3) & (mk[:, int(np.abs(O).argmin())] & 2 == 0)); lr = [np.nan, np.nan]
    if len(rows): f = np.argmax(mid[rows], 1); e = mid.shape[1] - 1 - np.argmax(mid[rows][:, ::-1], 1); lr = [round(float(np.median(O[f])), 2), round(float(np.median(O[e])), 2)]
    A = own.sum(); body = own & (edge > 1.5); r = dict(len=round(L, 1), usable=round(float((U & body).sum() / max(body.sum(), 1)), 2), curb=None if np.isnan(lr[0]) else lr, raw=st); r.update(surfacing(im, own, O)); return r

# ---------- second look, with the road record ----------
# "soft" keeps, for every 0.64 m of street and every 8 cm across, how much lighter and how much yellower the middle is than BOTH sides, however little.
BK = 4; RW = BK * DS
def soft(im, own):
    import cv2
    a = cv2.blur(im, (1, 5)).astype(np.float32); l = a.mean(2) + 4; y = (a[..., 2] - a[..., 0]) / l; g = np.log(l); sd = np.sqrt(np.maximum(cv2.blur(l * l, (3, 7)) - cv2.blur(l, (3, 7)) ** 2, 0)) / l; sh = lambda z, k: np.roll(z, k, 1)
    def ridge(z, core, d): m, f = cv2.blur(z, (core, 1)), cv2.blur(z, (3, 1)); return m - np.maximum(sh(f, d), sh(f, -d))
    ok = own & (np.maximum(sh(sd, 5), sh(sd, -5)) < .24) & (l > 16); n, m = ok.shape[0] // BK, ok.shape[1]; c = ok[:n * BK].reshape(n, BK, m).sum(1); C = [c >= 2]
    for z in (ridge(g, 3, 5), ridge(g, 5, 7), ridge(y, 5, 7)): z = np.where(ok, np.clip(z, -.15, .45), 0)[:n * BK].reshape(n, BK, m).sum(1) / np.maximum(c, 1); C.append(np.round(z * 100).astype(np.int8))
    L_ = np.where(ok, l, 0)[:n * BK].reshape(n, BK, m).sum(1) / np.maximum(c, 1); return C, np.round(L_ / 2).clip(0, 127).astype(np.uint8)
def jobs(a):
    import cv2, zlib
    s, i, d = a
    try:
        z = strip_of(WORLD, s, TREE, IDS, i)
        if isinstance(z, str): return s['id'], z
        im, mk, own, road, near_, edge, O, L = z; (u, w5, w7, y7), lum = soft(im, own & (edge > .5)); G, R, _ = tint(im, own); G = cv2.morphologyEx(G.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 11), np.uint8)); R = cv2.morphologyEx(R.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 21), np.uint8)); t = np.arange(u.shape[0]) * BK + 1
        A = [u.astype(np.int8), w5, w7, y7, np.minimum(edge[t] * 10, 120).astype(np.int8) * (road & near_)[t], (own & (mk & 2 == 0))[t].astype(np.int8), G[t].astype(np.int8), R[t].astype(np.int8), lum[:, ::4].repeat(4, 1)[:, :u.shape[1]].astype(np.int8)]
        A = np.stack([q[:, :u.shape[1]] if q.shape[1] >= u.shape[1] else np.pad(q, ((0, 0), (0, u.shape[1] - q.shape[1]))) for q in A]); (d / (s['id'] + '.z')).write_bytes(np.array([*A.shape, round(O[0] / DO)], np.int32).tobytes() + zlib.compress(A.tobytes(), 1)); return s['id'], None
    except Exception as e: return s['id'], 'error ' + repr(e)
def greens(cache, rec):
    """Green paint again, for streets with a recorded bike lane, with a rule that also takes faded paint: greener than red AND than blue."""
    import cv2, zlib
    cv2.setNumThreads(1); S = json.loads(rec.read_text())['seg']; setup(cache, S); WORLD.keep = 3; d = cache / 'soft'; t0 = time.time()
    for i in order(S):
        if not any((S[i].get('bike') or {}).get(q) for q in 'lru') or not (d / (S[i]['id'] + '.z')).exists() or (d / (S[i]['id'] + '.g')).exists(): continue
        z = strip_of(WORLD, S[i], TREE, IDS, i)
        if isinstance(z, str): continue
        im, mk, own = z[:3]; a = cv2.blur(im, (5, 3)).astype(np.float32); l = a.mean(2) + 4; rg, gb = (a[..., 2] - a[..., 1]) / l, (a[..., 1] - a[..., 0]) / l; dark = l < 78
        for q in (rg, gb):
            for w in (dark, ~dark):
                k = own & w
                if k.sum() > 200: q[w] -= np.median(q[k])
        G = ((gb - rg > np.where(dark, .2, .26)) & (rg < -.07) & (gb > .07) & (l > 34) & own).astype(np.uint8); G = cv2.morphologyEx(G, cv2.MORPH_OPEN, np.ones((3, 9), np.uint8)); n = G.shape[0] // BK; (d / (S[i]['id'] + '.g')).write_bytes(np.array([n, G.shape[1]], np.int32).tobytes() + zlib.compress(np.packbits(G[:n * BK].reshape(n, BK, -1).sum(1) >= 2).tobytes(), 1))
    print('greens', round(time.time() - t0), 's')
def green(d, i, m):
    import zlib
    f = d / (i + '.g')
    if not f.exists(): return None
    b = f.read_bytes(); n, w = np.frombuffer(b[:8], np.int32); return np.unpackbits(np.frombuffer(zlib.decompress(b[8:]), np.uint8))[:n * w].reshape(n, w)
def load(d, i):
    import zlib
    b = (d / (i + '.z')).read_bytes(); k, n, m, o = np.frombuffer(b[:16], np.int32); return np.frombuffer(zlib.decompress(b[16:]), np.int8).reshape(k, n, m), (o + np.arange(m)) * DO
def worth(S, A):
    """Streets where a second look can pay: a line was found, or the record has more than two lanes, a bike or bus lane or a double yellow, or it is not a local street. The rest are quiet two-lane blocks."""
    for s in S:
        n = sum(v or 0 for v in (s['lanes'] or {}).values()); b = any((s[k] or {}).get(q) for k in ('bike', 'bus') for q in 'lru')
        if A[s['id']].get('lines') or n > 2 or b or (s['cls'] or 19) <= 17 or s['raw'].get('DOUBLEYELLOW_LINE') == 'Yes': yield s['id']
def softly(cache, rec):
    import multiprocessing as mp, cv2, gc
    cv2.setNumThreads(1); S = json.loads(rec.read_text())['seg']; W_ = set(worth(S, json.loads((ROOT / 'build/marks/aerial.json').read_text())['seg'])); S = [dict(id=s['id'], xy=s['xy']) for s in S]; setup(cache, S); WORLD.keep = 3; d = cache / 'soft'; d.mkdir(exist_ok=True); gc.collect(); gc.freeze(); t0 = time.time(); J = [(S[i], i, d) for i in order(S) if S[i]['id'] in W_ and not (d / (S[i]['id'] + '.z')).exists()]
    with mp.get_context('fork').Pool(2) as pool:
        for n, (i, e) in enumerate(pool.imap_unordered(jobs, J, 20)):
            if e and e.startswith('err'): print(i, e, flush=True)
            if n % 1000 == 999: print(n + 1, len(J), round(time.time() - t0), 's', flush=True)
    print('done', round(time.time() - t0), 's')

# ---------- crosswalks ----------
def need(lo, t): return np.clip(t * (.4 + (lo - 35) / 60), t * .5, t)      # haze flattens contrast in shade, so less is asked there
def crossing(W, rings):
    """One mapped polygon. A polygon that covers several arms of a junction (L shapes, rings) is cut up by nearest street first; the answer for the whole is the one with most area."""
    import cv2
    P = rings[0]; lo = P.min(0) - 1; n = np.ceil((P.max(0) + 1 - lo) / .2).astype(int)
    if max(n) > 600: return dict(kind=None, usable=0, why='size')
    m = np.zeros((n[1], n[0]), np.uint8); cv2.fillPoly(m, [np.round((r - lo) / .2).astype(np.int32) for r in rings], 1); area = m.sum() * .04; (_, _), (w, h), _ = cv2.minAreaRect((P - lo).astype(np.float32))
    if len(rings) < 2 and area > .62 * w * h or w * h < 60: return arm(W, P)
    yy, xx = np.nonzero(m); q = np.c_[xx, yy] * .2 + lo; _, k = TREE.query(q); who = IDS[k]; A = []
    for g in np.unique(who):
        t = np.zeros_like(m); w_ = who == g; t[yy[w_], xx[w_]] = 1; t = cv2.morphologyEx(t, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8)); c, lab, st, _ = cv2.connectedComponentsWithStats(t)
        for i in range(1, c):
            if st[i, 4] * .04 < 8: continue
            o = max(cv2.findContours((lab == i).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0], key=cv2.contourArea)[:, 0] * .2 + lo
            if len(o) > 3: r = arm(W, o); r['seg'] = NAMES[g]; r['area'] = round(float(st[i, 4] * .04), 1); r['mid'] = np.round(o.mean(0), 1).tolist(); A.append(r)
    if not A: return arm(W, P)
    T = collections.Counter()
    for r in A: T[r['kind']] += r['area']
    k = T.most_common(1)[0][0]; Z = [r for r in A if r['kind'] == k]; big = max(Z, key=lambda r: r['area']); tot = sum(r['area'] for r in A)
    return dict(big, usable=round(sum(r['usable'] * r['area'] for r in A) / tot, 2), seen=round(sum(r.get('seen', 0) * r['area'] for r in Z) / sum(r['area'] for r in Z), 2), arms=A)

def arm(W, P):
    """P: outline in metres. Straighten along the walking direction, then ask for bars across it, lines along it, or brick."""
    import cv2
    (cx, cy), (w, h), ang = cv2.minAreaRect((P - P[0]).astype(np.float32)); cx += P[0][0]; cy += P[0][1]; t = math.radians(ang)
    if w < h: w, h, t = h, w, t + math.pi / 2
    if w < 2.5 or h < .8 or w > 60: return dict(kind=None, usable=0, why='size')
    u = np.arange(-w / 2 + .3, w / 2 - .3, .08); v = np.arange(-h / 2 - 1.2, h / 2 + 1.2, .08); c, s = math.cos(t), math.sin(t); V, U_ = np.meshgrid(v, u, indexing='ij'); im, mk, ok = W.sample(cx + U_ * c - V * s, cy + U_ * s + V * c)
    if ok.mean() < .9: return dict(kind=None, usable=0, why='no photo')
    a = cv2.GaussianBlur(im, (3, 3), 0).astype(np.float32); l = a.mean(2) + 4; road = mk & 1 > 0; core = np.abs(v) < h / 2 - .1
    inn = np.zeros(l.shape, np.uint8); q = P - [cx, cy]; q = np.c_[(q @ [c, s] - u[0]) / .08, (q @ [-s, c] - v[0]) / .08]; cv2.fillPoly(inn, [np.round(q).astype(np.int32)], 1); inn = inn > 0
    if inn.sum() < 200: return dict(kind=None, usable=0, why='size')
    # paint = clearly lighter than the darkest pavement within a metre, same light; shade edges are wider than that
    k = 15; lo = cv2.erode(cv2.blur(l, (3, 3)), np.ones((k, k), np.uint8)); lo = cv2.blur(lo, (k, k)); hi = cv2.blur(cv2.dilate(l, np.ones((k, k), np.uint8)), (k, k)); x = np.clip((l / np.maximum(lo, 8) - 1 - need(lo, .3)) / np.where(lo < 50, .3, .5), 0, 1); sat = (a[..., 2] - a[..., 0]) / l
    vis = (lo > 13) & ok; use = float(vis[inn].mean()); x = np.where(vis, x, np.nan)
    # bars: the best slant, columns across the walk averaged along travel
    n, m = l.shape; best = None; zc = np.where(inn & vis, x, np.nan)
    for sl in np.arange(-.9, .91, .1):
        idx = np.round(np.arange(m)[None] + (np.arange(n) - n / 2)[:, None] * sl).astype(int); good = (idx >= 0) & (idx < m); z = np.where(good, np.take_along_axis(zc, np.clip(idx, 0, m - 1), 1), np.nan); cnt = (~np.isnan(z)).sum(0); pr = np.where(cnt > max(6, .35 * h / .08), np.nansum(z, 0) / np.maximum(cnt, 1), np.nan); val = np.nanstd(pr) if (~np.isnan(pr)).sum() > 20 else 0
        if best is None or val > best[0]: best = (val, sl, pr)
    val, sl, pr = best; g = np.nan_to_num(pr, nan=0.); R = runs(g > .5); wd = (R[:, 1] - R[:, 0]) * .08 if len(R) else np.array([]); w_ok = (wd > .15) & (wd < 1.1); R = R[w_ok]; ctr = R.mean(1) * .08 if len(R) else np.array([]); d = np.diff(ctr); nb = len(R); sp = float(np.median(d)) if nb > 1 else 0
    reg = float((np.abs(d - sp) < .3 * sp).mean()) if nb > 2 else 0; valley = float(np.median([g[R[i][1]:R[i + 1][0]].min() for i in range(nb - 1)])) if nb > 1 else 1.
    span = (ctr[-1] - ctr[0]) if nb > 1 else 0; bars = nb >= 4 and .5 < sp < 2.6 and reg >= .5 and valley < .3
    cover = min(1., nb * sp / max((~np.isnan(pr)).sum() * .08, .1)) if bars else 0.
    # lines along the walk: rows, read only between the bars
    gap = np.ones(m, bool)
    if bars:
        for r in R: gap[max(0, r[0] - 2):r[1] + 2] = False
    import warnings; warnings.simplefilter('ignore', RuntimeWarning)
    if bars and abs(sl) > .05: rows = np.array([np.nanmean(np.where(gap[np.clip(np.round(np.arange(m) - (i - n / 2) * sl).astype(int), 0, m - 1)] & road[i], x[i], np.nan)) if road[i].any() else np.nan for i in range(n)])
    else: M = road & gap[None]; rows = np.nansum(np.where(M, np.nan_to_num(x), 0), 1) / np.maximum((M & vis).sum(1), 1)
    rows = np.nan_to_num(rows); inner = np.median(rows[np.abs(v) < h / 2 - .8]) if h > 2.2 else rows[np.abs(v) < .4].min(); E = []
    for sg in (-1, 1):                                                        # one line near each long edge, narrow, lighter than the middle
        z = np.flatnonzero((sg * v > h / 2 - .9) & (sg * v < h / 2 + .7)); k_ = z[rows[z].argmax()]; near_k = rows[max(0, k_ - 7):k_ + 8]; E.append((float(rows[k_]), float(v[k_]), float(rows[k_] - near_k.min())))
    lim = .3 if bars else .4; pair = all(e[0] > lim and e[0] - inner > .2 and e[2] > .2 for e in E)
    red = (a[..., 2] - a[..., 1]) / l > .16; z = inn & vis; brick = float((red & (x < .5))[z].mean()) if z.any() else 0.
    paint = float(np.nanmean(x[z])) if z.any() else 0.
    if bars: kind, seen = ('ladder' if pair else 'bars'), cover
    elif brick > .45: kind, seen = 'brick', brick
    elif pair: kind, seen = 'lines', min(E[0][0], E[1][0])
    elif use > .6 and paint < .12 and nb < 3: kind, seen = 'none', 0.
    else: kind, seen = None, 0.
    r = dict(kind=kind, seen=round(seen, 2), usable=round(use, 2), n=nb, sp=round(sp, 2), bw=round(float(np.median(R[:, 1] - R[:, 0]) * .08), 2) if nb else 0, reg=round(reg, 2), val=round(float(val), 2), valley=round(valley, 2), brick=round(brick, 2), paint=round(paint, 2), edges=[[round(q, 2) for q in e] for e in E], size=[round(w, 1), round(h, 1)], lum=round(float(np.median(lo[inn]))), grain=round(float(np.median(np.abs(im.mean(2) - cv2.blur(im, (5, 5)).mean(2))[inn])), 2))
    if bars or pair: o_ = (E[0][1] + E[1][1]) / 2 if pair else 0.; r['rect'] = [round(cx - o_ * s, 1), round(cy + o_ * c, 1), round(w, 1), round(E[1][1] - E[0][1] if pair else h, 1), round(math.degrees(t) % 180), round(float(sl), 1)]
    if kind == 'brick' and pair: r['edge'] = 1
    return r

def crossings():
    for t, ox, oy, g in near():
        for i, P in enumerate(g.get('x', [])): yield f'{t}|{i}', [und(r, ox, oy) for r in P]
def jobx(a):
    try: return a[0], crossing(WORLD, a[1])
    except Exception as e: return a[0], dict(kind=None, usable=0, why='error ' + repr(e))

def job(a):
    try: return a[0]['id'], segment(WORLD, a[0], TREE, IDS, a[1])
    except Exception as e: return a[0]['id'], dict(usable=0, why='error ' + repr(e))
def setup(cache, S):
    global WORLD, TREE, IDS, NAMES
    from scipy.spatial import cKDTree
    WORLD = World(cache, 8); P, I = [], []
    for i, s in enumerate(S):
        q = line(s['xy'], 1.)
        if q: P.append(q[0]); I.append(np.full(len(q[0]), i))
    NAMES = [s['id'] for s in S]; TREE = cKDTree(np.vstack(P)); IDS = np.concatenate(I)
def order(S):
    def k(i): x, y = np.array(S[i]['xy'])[:, :2].mean(0) // SQ; return (y, x if y % 2 else -x)
    return sorted(range(len(S)), key=k)

def have(cache, p): return all((cache / f'o/{i}_{j}.jpg').exists() for i, j in {tuple(q) for q in (np.array(p, float)[:, :2] // SQ).astype(int).tolist()})
def read(cache, rec, raw):
    """Everything measured, before any decision. Adds to what is already there, so it can follow the download."""
    import multiprocessing as mp, cv2
    cv2.setNumThreads(1); S = json.loads(rec.read_text())['seg']; setup(cache, S); D = json.loads(raw.read_text()) if raw.exists() else dict(seg={}, x={}); t0 = time.time()
    def save(): t = raw.with_suffix('.tmp'); t.write_text(json.dumps(D, default=float)); t.rename(raw)
    J = [(S[i], i) for i in order(S) if S[i]['id'] not in D['seg'] and have(cache, S[i]['xy'])]; Xs = [x for x in crossings() if x[0] not in D['x'] and have(cache, x[1][0])]; Xs.sort(key=lambda x: tuple((x[1][0][0] // SQ)[::-1]))
    with mp.get_context('fork').Pool(2) as pool:
        for f, K, o in ((job, J, D['seg']), (jobx, Xs, D['x'])):
            for n, (k, r) in enumerate(pool.imap(f, K, 20)):
                o[k] = r
                if n % 1000 == 999: save(); print(f.__name__, n + 1, len(K), round(time.time() - t0), 's', flush=True)
    save(); print('read', len(D['seg']), 'segments', len(D['x']), 'crosswalks', round(time.time() - t0), 's')

# ---------- deciding ----------
FLOWN = '2025-03-27'
def isyellow(l):
    """Colour is judged in sunlight. In open shade everything is blue, so there the line has to be much yellower than its surroundings."""
    u = l['lum']; return (l['dy'] + l['ya']) / 2 > (.12 if u >= 100 else .1 if u >= 80 else .04 if u >= 62 else .02 if u >= 45 else 9)
def keepline(l, y):
    if y and l['dy'] > .24 and l['ya'] > .2 and l['edge'] > 1.9 and .16 <= l['wy'] <= .9 and l['run'] >= 5 and (l['cov'] > .4 or l['run'] > 12): return True      # nothing else on a road is that yellow
    if not l['kind'] or l['run'] < 6: return False
    if l['edge'] < (.9 if not y or l['dy'] < .25 or l['w'] > .45 or l['run'] < 12 else .6) or l['w'] > (.9 if y else .55): return False              # curb tops and gutters
    if l['kind'] == 'worn' and (l['run'] < 12 or l['cov'] < .4 or l['dl'] < 2): return False
    if l['kind'] == 'solid' and l['dl'] < 1.6 and l['run'] < 12: return False
    if l['kind'] == 'dash' and (l['cov'] < .15 or l['dl'] < 1.8 and l['T'] > 5 or l['edge'] < 1.85 and not y): return False          # glints on a row of parked cars
    if l['up'] < .22: return False
    return l['seen'] >= .08 or l['run'] >= 10
def thin(P):
    """Drops points that a straight line would put within 6 cm."""
    if len(P) < 3: return P
    q = np.array(P, float); d = np.abs(q[:, 1] - np.interp(q[:, 0], q[[0, -1], 0], q[[0, -1], 1])); k = int(d.argmax()); return [P[0], P[-1]] if d[k] <= .06 else thin(P[:k + 1])[:-1] + thin(P[k:])
def overlap(a, b): return min(a['at'][1], b['at'][1]) - max(a['at'][0], b['at'][0])
def finish(r, rail=None):
    L = []
    for l in sorted(r.get('raw', []), key=lambda l: -l['run']):
        y = isyellow(l)
        if not keepline(l, y) or not y and rail and rail(l) or any(abs(l['off'] - k['off']) < .5 and overlap(l, k) > .3 * (l['at'][1] - l['at'][0]) for k in L): continue
        P = l['path']; o = dict(off=l['off'], color='yellow' if y else 'white', dash=int(l['kind'] == 'dash'), seen=l['seen'], w=l['wy' if y else 'w'], at=l['at'], run=l['run'], edge=l['edge'], sure=round(min(1., .4 + l['run'] / 60 + .3 * min(l['cov'] * (3 if l['kind'] == 'dash' else 1), 1) - (.2 if l['kind'] == 'worn' else 0)), 2), y2=y and (l['wy'] >= .36 or l['twoy'] == 1))
        if l['drift'] > .25 or abs(P[0][1] - P[-1][1]) > .25: o['path'] = thin(P)
        if l['solid']: o['solid'] = l['solid']
        if o['dash'] and l['T']: o['beat'] = [l['T'], l['dl']]
        if l['lum'] < 62: o['shade'] = 1
        L.append(o)
    # what each line most likely is, from its place in the street alone
    W_ = [l for l in L if l['color'] == 'white']
    for l in W_:
        e = l['edge']; near_ = [(abs(l['off'] - k['off']), k['edge']) for k in W_ if k is not l and overlap(l, k) > .4 * min(l['at'][1] - l['at'][0], k['at'][1] - k['at'][0]) and not (l['dash'] and k['dash'])]
        pair = any(.5 < g < 2.25 and min(e, k) < 3.4 for g, k in near_); beat = l['dash'] and abs(l.get('beat', [0])[0] - 12.2) < .5
        l['as'] = 'bike' if pair and not (beat and e > 3.1) else 'lane' if e >= 2.75 else 'bike' if 1.2 <= e < 1.85 and not l['dash'] else 'park' if 1.85 <= e < 2.75 else 'edge'
        if l['as'] == 'bike' and 1.85 <= e < 3.1 and any(.5 < g < 2.25 and k > e for g, k in near_): l['park'] = 1          # outer line of a bike lane beside parked cars
    cb = r.get('curb'); mid = sum(cb) / 2 if cb else 0; mdl = lambda l: l['edge'] > 1.9 and (not cb or abs(l['off'] - mid) < max(2.2, .3 * (cb[1] - cb[0])))
    Y = sorted([l for l in L if l['color'] == 'yellow' and mdl(l)], key=lambda l: -l['run'])
    for l in L:
        if l['color'] == 'yellow': l['as'] = 'center' if mdl(l) else 'edge'
    if Y: c = dict(seen=Y[0]['seen'], kind='yellow2' if Y[0]['y2'] else 'yellow1', off=Y[0]['off'], dash=Y[0]['dash'])
    else:
        Z = [l for l in W_ if abs(l['off'] - mid) < .9 and l['as'] == 'lane']; c = dict(seen=Z[0]['seen'], kind='white', off=Z[0]['off'], dash=Z[0]['dash']) if Z else dict(seen=0, kind='none', off=None, dash=0)
    for l in L: l.pop('y2')
    o = dict(center=c, lines=sorted(L, key=lambda l: l['off']), green=r.get('green', 0), red=r.get('red', 0), usable=r['usable'])
    for k in ('curb', 'greenAt', 'redAt', 'why'):
        if r.get(k): o[k] = r[k]
    if r.get('len'): o['len'] = r['len']
    # red-leaved trees, red trucks and green trucks: keep bands as wide as a bus lane or a bike lane, and long enough
    for c, ok in (('red', lambda a, b, q: 2.2 <= b - a <= 4.2 and q * r['len'] >= 12 or b - a <= 8 and q * r['len'] >= 30), ('green', lambda a, b, q: b - a <= 2.1 and q * r['len'] >= 2 and (r['greenRuns'][0] > 1 or r['greenRuns'][1] > 7))):
        k = [z for z in o.get(c + 'At', []) if ok(*z)]          # green also needs a white line beside it: a bike lane has one, a green car has not
        if c == 'green': k = [z for z in k if any(l['color'] == 'white' and z[0] - .9 < l['off'] < z[1] + .9 for l in L)]
        o[c] = round(max((z[2] for z in k), default=0), 2); o.pop(c + 'At', None)
        if k: o[c + 'At'] = k
    return o
def rails(rec):
    """Streetcar rails look like thin pale stripes 0.72 m either side of the track line. Returns, per street, a test for them."""
    from scipy.spatial import cKDTree
    q = [line(t, 1.)[0] for t in rec.get('streetcar') or [] if line(t, 1.)]
    if not q: return {}
    tree = cKDTree(np.vstack(q)); out = {}
    for s in rec['seg']:
        z = line(s['xy'], 1.)
        if z is None or not len(z[0]) or tree.query(z[0][::10])[0].min() > 20: continue
        def test(l, z=z):
            P = np.array(l['path'], float); t = np.clip(np.arange(l['at'][0], l['at'][1], 2.).astype(int), 0, len(z[0]) - 1); d = tree.query(z[0][t] + z[1][t] * np.interp(t, P[:, 0], P[:, 1])[:, None])[0]; return l['up'] < .5 and np.median(np.abs(d - .72)) < .3
        out[s['id']] = test
    return out
def finishx(r):
    r = dict(r)
    if r.get('edges') and r.get('grain') is not None:
        (a, _, _), (b, _, _) = r['edges']; three = r['n'] >= 3 and r['reg'] >= .99 and .9 < r['sp'] < 2 and r['valley'] < .25 and r['size'][0] < 9; k = r['kind']
        if k in ('bars', 'ladder') or k in ('lines', None) and three: k = 'ladder' if max(a, b) >= .5 or min(a, b) >= .25 else 'bars'; r['seen'] = max(r['seen'], .5)
        elif k == 'lines' and (min(a, b) < .5 or r['paint'] >= .25): k = None
        # an empty-looking crossing is NOT called unpainted: in two hand checks only 11 of 36 such answers were right (pale concrete, worn hatching, shade, blurred areas)
        elif k == 'none': k = None
        if k is None: r['seen'] = 0; r['why'] = 'unclear'
        r['kind'] = k
    o = {k: r[k] for k in ('kind', 'seen', 'usable', 'why', 'rect', 'edge') if r.get(k) is not None or k == 'kind'}
    if r.get('kind') in ('bars', 'ladder'): o.update(bars=[r['sp'], r['bw']])
    if 'arms' in r:
        o['arms'] = [dict(finishx(a), seg=a['seg'], mid=a['mid']) for a in r['arms']]; T = collections.Counter()
        for a, b in zip(o['arms'], r['arms']):
            if a['kind']: T[a['kind']] += b['area']
        if o['kind'] is None and T: o['kind'] = T.most_common(1)[0][0]; o['seen'] = max(a.get('seen', 0) for a in o['arms'] if a['kind'] == o['kind']); o.pop('why', None)
    return o
def build(D, C, T): return {s['id']: finish(D['seg'].get(s['id']) or dict(usable=0, why='no photo'), T.get(s['id'])) for s in C['seg']}
def write(raw, rec, extra, outs):
    D = json.loads(raw.read_text()); C = json.loads(rec.read_text()); T = rails(C); [D['seg'].setdefault(s['id'], dict(usable=0, why='no photo')) for s in C['seg']]; o = dict(made=time.strftime('%Y-%m-%dT%H:%M'), flown=FLOWN, source='DC Office of the Chief Technology Officer, Ortho_2025, imagery.dcgis.dc.gov, 8 cm pixels. Only measurements are kept, no imagery',
        method='Each street straightened along its record line; stripes are narrow ridges lighter or yellower than the pavement on both sides that hold one offset. See docs/round-07f/aerial.md. off and path are metres right of xy, at and solid are metres along xy',
        seg={k: finish(v, T.get(k)) for k, v in D['seg'].items()}, x={k: finishx(v) for k, v in D['x'].items()})
    for i, r in (json.loads(extra.read_text()) if extra.exists() else {}).items():
        q = o['seg'][i]; J = r.pop('lines', []); [l.update(seen=round(min(1, (l['at'][1] - l['at'][0]) / q['len']), 2)) for l in J]; q['lines'] = sorted(q['lines'] + J, key=lambda l: l['off']); q.update(r)
        c = [l for l in q['lines'] if l['as'] == 'center' and l.get('how')]
        if q['center']['kind'] == 'none' and c: c = max(c, key=lambda l: l['run']); q['center'] = dict(seen=round(min(1, (c['at'][1] - c['at'][0]) / q['len']), 2), kind='yellow1', off=c['off'], dash=c['dash'], how='joint')
    for p in outs: p.parent.mkdir(parents=True, exist_ok=True); t = p.with_suffix('.tmp'); t.write_text(json.dumps(o, separators=(',', ':'))); t.rename(p)
    return o

# ---------- second look: weak stripes at the places the record and the first look point to ----------
@njit(cache=True)
def follow(S, pen):
    n, m = S.shape; best = S[0].copy(); back = np.zeros((n, m), np.int8); new = np.empty(m, np.float32)
    for i in range(1, n):
        for c in range(m):
            b, k = best[c], 0
            if c > 0 and best[c - 1] - pen > b: b, k = best[c - 1] - pen, -1
            if c < m - 1 and best[c + 1] - pen > b: b, k = best[c + 1] - pen, 1
            new[c] = b + S[i, c]; back[i, c] = k
        best[:] = new
    c = int(best.argmax()); P = np.zeros(n, np.int64); P[-1] = c
    for i in range(n - 1, 0, -1): c += back[i, c]; P[i - 1] = c
    return P
@njit(cache=True)
def solid(r, u, tau):
    """Best stretch: where the paint stands above tau most. Rows that cannot be read neither help nor hurt, but over 40 unreadable rows end it."""
    best, ba, bb, cur, a, gap = 0., 0, 0, 0., 0, 0
    for i in range(len(r)):
        if not u[i]:
            gap += 1
            if gap > 40: cur = 0.; a = i + 1
            continue
        gap = 0; cur += r[i] - tau
        if cur <= 0: cur = 0.; a = i + 1
        elif cur > best: best, ba, bb = cur, a, i + 1
    return best, ba, bb
@njit(cache=True)
def dashes(r, u, W, lo, hi):
    """3 m of paint every 12.2 m, best start and repeat. Per period: paint minus gap."""
    n = len(r); best = (-9., 0., 0., 0, 0.); out = np.zeros(64); 
    for ti in range(5):
        T = 18.86 + .1 * ti; K = int(n / T) + 2
        for ph in range(19):
            s = 0.; s2 = 0.; k = 0; pos = 0
            for j in range(K):
                a = ph + j * T; d = 0.; nd = 0; g = 0.; ng = 0
                for q in range(int(round(a)), int(round(a)) + 4):
                    if 0 <= q < n and u[q]: d += r[q]; nd += 1
                for q in range(int(round(a)) + 6, int(round(a)) + 17):
                    if 0 <= q < n and u[q]: g += r[q]; ng += 1
                if nd >= 3 and ng >= 5: c = d / nd - g / ng; s += min(c, .25); k += 1; pos += c > .04
            if k >= 3:
                z = s / k * math.sqrt(k)
                if z > best[0]: best = (z, float(ph), T, k, pos / k)
    return best
@njit(cache=True)
def beats(r, u, ph, T):
    n = len(r); K = int(n / T) + 2; C = np.full(K, np.nan)
    for j in range(K):
        a = int(round(ph + j * T)); d = 0.; nd = 0; g = 0.; ng = 0
        for q in range(a, a + 4):
            if 0 <= q < n and u[q]: d += r[q]; nd += 1
        for q in range(a + 6, a + 17):
            if 0 <= q < n and u[q]: g += r[q]; ng += 1
        if nd >= 3 and ng >= 5: C[j] = min(d / nd - g / ng, .25)
    return C
def trim(C, ph, T, n):
    """The part of the street where the beat holds."""
    ok = ~np.isnan(C); tau = max(.03, .45 * float(np.mean(np.sort(C[ok])[-max(3, ok.sum() // 2):]))); v, a, b = solid(np.nan_to_num(C), ok, tau)
    if b - a < 3: return None
    q = C[a:b][ok[a:b]]
    return (int(max(0, ph + a * T)), int(min(n, ph + (b - 1) * T + 5)), float(q.mean()), len(q), float((q > .04).mean())) if len(q) >= 3 else None
def layouts(s, curb, mid, known):
    """Where lines should sit, from the recorded lanes, parking and bike lanes laid out between the measured curbs. Returns [offset, role, colour, dashed?]."""
    groups = []; seen = []
    P = [s['lanes'] or {}] + [p['lanes'] for p in s.get('parts') or [] if p.get('lanes')]; pk = s.get('park') or {}; pw = s.get('parkw') or {}; bk = s.get('bike') or {}
    def side(k): 
        o = []; p = pk.get(k) == 1; u_ = bk.get('u'); b = bk.get(k) or (u_[0] if isinstance(u_, list) and u_ else u_ or None); w = min(max(pw.get(k) or 2.3, 2.1), 2.6)
        A = [[]]
        if p: A = [[('park', w)]]
        elif s.get('parkn') == 1 or pk.get(k) is None: A = [[], [('park', w)]]
        nb = not bk.get(k)
        if b:
            bw = b.get('w') or 1.5; bf = b.get('buf') or (.8 if b['t'] in ('buffered', 'protected') else 0); A = [x + [('bike', bw)] + ([('bike', bf)] if bf else []) for x in A] + (A if nb else []) + ([[('bike', bw), ('bike', bf or .9), ('park', w)]] if b['t'] == 'protected' and p else [])
        return A
    for ln in P:
        f, b, c = ln.get('f') or 0, ln.get('b') or 0, ln.get('c') or 0
        for sl in side('l'):
            for sr in side('r'):
                key = (f, b, c, tuple(sl), tuple(sr))
                if key in seen: continue
                seen.append(key); L, R = curb; out = []; groups.append(out)
                for sg, S_ in ((1, sl), (-1, sr)):
                    x = L if sg > 0 else R
                    for i, (k, w) in enumerate(S_): x += sg * w; out.append((x, 'bike' if k == 'bike' or any(q[0] == 'bike' for q in S_[:i + 2]) else 'park', 'white'))
                    if sg > 0: a = x
                    else: e = x
                n = f + b + c
                if not n or e - a < 2.2 * n: continue
                if mid and f and b:
                    for (x0, x1, k) in ((a, mid[0] - .3, b), (mid[1] + .3, e, f)): out += [(x0 + (x1 - x0) * j / k, 'lane', 'white') for j in range(1, k)]
                    continue
                if s['oneway'] == 0 and f and b:
                    base = list(out)
                    for cen in {round(a + (e - a) * b / n, 1), round((L + R) / 2, 1) if f == b else round(a + (e - a) * b / n, 1)} | ({s['_y']} if s.get('_y') is not None else set()):
                        if s.get('_y') is not None and cen != s['_y']: continue
                        out = base + ([(cen, 'center', 'yellow')] if s.get('_y') is None else []); groups.append(out); out += [(a + (cen - a) * j / b, 'lane', 'white') for j in range(1, b)] + [(e - (e - cen) * j / f, 'lane', 'white') for j in range(1, f)]
                else: out += [(a + (e - a) * j / n, 'lane', 'white') for j in range(1, n)]
    # the arrangements that explain most of the lines already found, and only those
    if not groups: return []
    fit = [sum(min((abs(o - k) for o, _, _ in g), default=9) < .5 for k in known) - .34 * sum(min((abs(o - k) for k in known), default=9) >= .5 for o, _, _ in g) * (len(known) > 1) for g in groups]; top = max(fit)
    return [q for g, v in zip(groups, fit) if v >= top - .4 for q in g]
def look(A, O, s, f):
    """All weak stripes on one street, with what is known about each. No decision yet."""
    if not s.get('lanes'): s = dict(s, lanes={})
    u, w5, w7, y7, edge, own, G, R, lum = A; n, m = u.shape; ed = edge / 10.; U = (u > 0) & (ed > .9); W5 = np.where(U, w5, 0).astype(np.float32) / 100; W7 = np.where(U, w7, 0).astype(np.float32) / 100; Y7 = np.where(U, y7, 0).astype(np.float32) / 100; lm = np.where(lum < 0, lum.astype(int) + 256, lum) * 2
    if n < 12 or U.sum() < 60: return []
    curb = f.get('curb') or ([-(s.get('width') or 9) / 2, (s.get('width') or 9) / 2]); t = np.arange(n) * RW + RW / 2
    # a raised median: columns in the middle that are no roadway
    dead = (ed <= 0).mean(0); k = (O > curb[0] + 2.5) & (O < curb[1] - 2.5) & (dead > .6); mid = (float(O[k].min()), float(O[k].max())) if k.sum() >= 5 else None
    ys = [l for l in f['lines'] if l['as'] == 'center' and l['color'] == 'yellow' and l['run'] > 15]; s['_y'] = max(ys, key=lambda l: l['run'])['off'] if ys else None
    if s['_y'] is not None and not curb[0] + 2 < s['_y'] < curb[1] - 2: s['_y'] = None
    lay = layouts(s, curb, mid, [l['off'] for l in f['lines'] if l['as'] != 'edge']) if s['lanes'] else []
    # mask lines already found
    seen = np.zeros((n, m), bool); known = np.zeros((n, m), bool)
    for l in f['lines']:
        P = np.array(l.get('path') or [[0, l['off']], [1, l['off']]], float); o = np.interp(t, P[:, 0], P[:, 1]); near = np.abs(O[None] - o[:, None]) < .5; known |= near; seen |= near & ((t > l['at'][0] - 1) & (t < l['at'][1] + 1))[:, None]
    U = U & ~seen; ks = np.ones(5) / 5
    def ns(Z): q = np.apply_along_axis(np.convolve, 0, Z, ks, 'same')[2:-2:3]; w = U[2:-2:3]; q = q[w]; return max(.012, 1.4826 * float(np.median(np.abs(q - np.median(q))))) if len(q) > 50 else .03
    sg = {'5': ns(W5), '7': ns(W7), 'y': ns(Y7)}; C = []
    ex = [(l, np.array(l.get('path') or [[0, l['off']], [1, l['off']]], float)) for l in f['lines'] if l['as'] != 'edge']
    # where the dashes of the lines already found begin: neighbouring lane lines are often painted in step
    beatsAt = []; full = (u > 0) & (ed > .9)
    for l, P in ex:
        if not l['dash']: continue
        c0 = np.clip(np.round((np.interp(t, P[:, 0], P[:, 1]) - O[0]) / .08).astype(int), 1, m - 2); q = np.maximum(np.maximum(w5[np.arange(n), c0], w5[np.arange(n), c0 - 1]), w5[np.arange(n), c0 + 1]) / 100.; in_ = (t > l['at'][0] - 1) & (t < l['at'][1] + 1); z, ph, T, kk, pos = dashes(q, full[np.arange(n), c0] & in_, 0, 0, 0)
        if z > .1: beatsAt.append((ph, T, l['at']))
    kl = [l for l in f['lines'] if l['as'] != 'edge']
    tries = [('grid', o, None) for o in np.arange(curb[0] + 1.1, curb[1] - 1., .4)] + [('ext', z, e) for e in ex for z in (0, 1)]
    for typ, o0, e in tries:
        if typ == 'grid': c0 = np.full(n, int(np.abs(O - o0).argmin())); hw = 4
        else: c0 = np.clip(np.round((np.interp(t, e[1][:, 0], e[1][:, 1]) - O[0]) / .08).astype(int), 0, m - 1); hw = 4
        cols = np.clip(c0[:, None] + np.arange(-hw, hw + 1), 0, m - 1); row = np.arange(n)[:, None]; Ub = U[row, cols] if typ == 'grid' else ((u > 0) & (ed > .9))[row, cols]
        if typ == 'ext': Ub = Ub & (t < e[0]['at'][0] if o0 == 0 else t > e[0]['at'][1])[:, None]
        if Ub.any(1).sum() < 10: continue
        for ch, Z in (('5', W5), ('7', W7), ('y', Y7)):
            if typ == 'ext' and (ch == 'y') != (e[0]['color'] == 'yellow'): continue
            S = np.where(Ub, Z[row, cols], -.02).astype(np.float32); p = follow(S, .04); r = S[np.arange(n), p].astype(np.float64); ur = Ub[np.arange(n), p]; cc = cols[np.arange(n), p]
            v, a, b = solid(r, ur, max(.045, 1.3 * sg[ch]))
            if b - a >= 8:
                k = np.arange(a, b)[ur[a:b]]; nn = len(k)
                if nn >= 8: C.append(dict(par=e[0] if e else None, typ=typ, ch=ch, kind='solid', a=a, b=b, n=nn, m=float(r[k].mean()), z=float(v / sg[ch] / math.sqrt(nn)), pos=float((r[k] > .03).mean()), cols=cc))
            if ch == '5':
                z, ph, T, kk, pos = dashes(r, ur, 0, 0, 0)
                q = trim(beats(r, ur, ph, T), ph, T, n) if z > 0 else None
                if q: C.append(dict(par=e[0] if e else None, typ=typ, ch=ch, kind='dash', a=q[0], b=q[1], n=q[3], m=q[2], z=q[2] * math.sqrt(q[3]) / sg[ch], pos=q[4], ph=ph, T=T, cols=cc))
    rl = float(np.median(lm[(u > 0) & (ed > .9)]))
    for c in C:
        a, b, cc = c['a'], c['b'], c['cols']; k = np.arange(a, b); w = U[k, cc[k]] if U[k, cc[k]].any() else np.ones(len(k), bool)
        c['off'] = float(np.median(O[cc[k]])); c['edge'] = float(np.median(ed[k, cc[k]])); c['lum'] = float(np.median(lm[k, cc[k]][w])); c['y'] = float(Y7[k, cc[k]][w].mean()); c['w'] = float(np.maximum(W5, W7)[k, cc[k]][w].mean()); q_ = W5[k, cc[k]][w]; c['w5'] = float(q_.mean()); c['w7'] = float(W7[k, cc[k]][w].mean()); c['sd'] = float(q_.std()); c['lo'] = float(np.percentile(q_, 25)); sl = np.minimum(lm[k, np.clip(cc[k] - 10, 0, m - 1)], lm[k, np.clip(cc[k] + 10, 0, m - 1)])[w]; c['side'] = float(np.median(sl)) / max(rl, 1); c['drift'] = float(np.ptp(O[cc[k]]))
        c['gap'] = min((abs(l['off'] - c['off']) for l in kl if min(l['at'][1], b * RW) - max(l['at'][0], a * RW) > .3 * (b - a) * RW), default=9.); mc = (a + b) / 2
        c['step'] = min((abs((c['ph'] + round((mc - c['ph']) / c['T']) * c['T'] - p_ + T_ / 2) % T_ - T_ / 2) * RW for p_, T_, _ in beatsAt), default=9.) if c['kind'] == 'dash' else 9.;  q = sorted((abs(o - c['off']), r_, col) for o, r_, col in lay); c['near'] = q[0][0] if q else 9.; c['role'] = q[0][1] if q else None; c['hasrec'] = bool(lay); c['kn'] = float(np.abs(np.array([l['off'] for l in f['lines']]) - c['off']).min()) if f['lines'] else 9.
    return C

def kindof(c):
    c['role2'] = c['role'] if c['near'] < .6 else 'space'
    if c['typ'] == 'ext': return 'ext ' + c['par']['as']
    if c['near'] < .6: return c['role']
    return 'space' if 2.8 <= c['gap'] < 3.75 else None
def score(c):
    """One number for how paint-like a weak stripe is. The weights are set by hand; only the cut-offs below were tuned."""
    out = c['typ'] != 'ext'; n = c['n']; s = -1.5 * (c['kn'] < .9 and out); g = c['gap']
    if out and c['role2'] in ('lane', 'park', 'space'): s += 1.5 if 2.8 <= g < 3.75 else -1. if 1. <= g < 2.7 or 3.9 <= g < 5.2 else 0             # one lane width from a line already found, or in the middle of a lane
    if c['kind'] == 'dash': return s - 1.2 * (n < 5 and out) + min(c['m'], .2) * 25 + .9 * math.log2(n / 3) + 2 * (c['pos'] - .5) + .8 * (c['step'] < .9) - 1.5 * (c['edge'] < 1.9) - .3 * (c['lum'] < 62)
    s += min(c['m'], .22) * 20 + .6 * math.log2(n / 8) + .5 * (c['pos'] > .75) - (n < 14) - 1.5 * (c['side'] > 1.35 and n < 40) - 1.5 * (c['edge'] < 1.6) - .5 * (c['lum'] < 62)
    return s + 1.5 if c['ch'] == 'y' else s - .7 * (c['w7'] < .1 * c['w5']) - .7 * (c['w7'] > 1.1 * c['w5']) - .6 * (c['ch'] == '7')
# dashed bike lines and dashed parking edges are left out: under 87% right on the half kept for checking. Otherwise the lowest score accepted, by what points to the place (a found line it continues, the record, or one lane width from a found line) and by pattern
CUT = {('ext center', 'solid'): 1.8, ('ext lane', 'solid'): 3., ('ext bike', 'solid'): 2.8, ('ext park', 'solid'): 4., ('ext center', 'dash'): 4.2, ('ext lane', 'dash'): 4.2, ('center', 'solid'): 2.2, ('bike', 'solid'): 4.1, ('lane', 'solid'): 5.75, ('lane', 'dash'): 4.8, ('park', 'solid'): 7., ('space', 'solid'): 6.2, ('space', 'dash'): 5.5}
def second(A, O, s, f, rail=None, cut=CUT):
    K = []
    for c in look(A, O, s, f):
        c['k'] = kindof(c)
        if c['edge'] < .95 or not c['k']: continue
        t = np.arange(c['a'], c['b']) * RW + RW / 2; c['path'] = np.c_[t, O[c['cols'][c['a']:c['b']]]]; c['at'] = [float(t[0]), float(t[-1])]; c['s'] = score(c)
        if rail and c['ch'] != 'y' and rail(dict(up=.3, at=c['at'], path=c['path'])): continue
        if c['k'] == 'center' and c['ch'] != 'y' and c['lum'] >= 80 and c['y'] < .04: continue                  # sunlit and not yellow
        K.append(c)
    out = []
    for _ in range(3):                                                    # a line accepted now can vouch for its neighbour a lane away
        new = []
        for c in sorted(K, key=lambda c: -c['s'] - 3 * (c['typ'] == 'ext')):
            if c['s'] < cut.get((c['k'], c['kind']), 99) or any(abs(c['off'] - q['off']) < .6 and overlap(c, q) > .3 * (c['at'][1] - c['at'][0]) for q in out + new): continue
            new.append(c)
        out += new
        if not new: break
        for c in K:
            g = [abs(c['off'] - q['off']) for q in new if overlap(c, q) > .3 * (c['at'][1] - c['at'][0]) and abs(c['off'] - q['off']) > .6]
            if any(2.8 <= z < 3.75 for z in g) and not 2.8 <= c['gap'] < 3.75 and c['s'] > 2: c['gap'] = 3.2; c['k'] = kindof(c); c['s'] = score(c)
    L = []
    for c in out:
        par = c.get('par'); P = thin([[round(float(a), 1), round(float(b), 2)] for a, b in c['path'][::4]] + [[round(float(c['path'][-1][0]), 1), round(float(c['path'][-1][1]), 2)]])
        l = dict(off=round(c['off'], 2), color=par['color'] if par else 'yellow' if c['k'] == 'center' else 'white', dash=int(c['kind'] == 'dash'), seen=None, w=par['w'] if par else None, at=[round(z, 1) for z in c['at']], run=round(c['n'] * (3 if c['kind'] == 'dash' else RW), 1), edge=round(c['edge'], 2), sure=round(min(.95, .5 + c['s'] / 15), 2), how='joint', by='line' if par else 'spacing' if c['k'] == 'space' else 'record')
        l['as'] = par['as'] if par else ('lane' if c['edge'] >= 2.75 else 'park') if c['k'] == 'space' else c['k']
        if par and par.get('park'): l['park'] = 1
        if max(abs(q[1] - l['off']) for q in P) > .12: l['path'] = P
        if c['lum'] < 62: l['shade'] = 1
        L.append(l)
    return L
def patches(A, O, s, f, L, G=None, red=False):
    """Red and green surfacing as rectangles along the street: [from, to] metres along xy, [left, right] metres right of xy, share painted. Nothing is said when the shape does not fit a bus lane or a bike lane."""
    import cv2
    out = {}; W = [l for l in L if l['color'] == 'white']; rec = lambda k: any((s.get(k) or {}).get(z) for z in 'lru')
    def beside(a, b, m0, m1): return any(min(abs(np.interp((m0 + m1) / 2, *np.array(l['path'], float).T) - e if l.get('path') else l['off'] - e) for e in (a, b)) < .9 and min(m1, l['at'][1]) - max(m0, l['at'][0]) > min(4., .3 * (m1 - m0)) for l in W)
    for name, Z, gap in (('red', A[7], 13), ('green', A[6] * 0 if G is None else G[:A.shape[1], :A.shape[2]], 5)):
        Z = (Z > 0).astype(np.uint8); C = cv2.morphologyEx(np.pad(Z, ((8, 8), (3, 3))), cv2.MORPH_CLOSE, np.ones((gap, 3), np.uint8))[8:-8, 3:-3]; n, lab, st, _ = cv2.connectedComponentsWithStats(C, connectivity=4); R = []
        for i in range(1, n):
            y0, h = st[i, 1], st[i, 3]
            if h * RW < (8 if name == 'red' else 1.2): continue
            m = lab[y0:y0 + h] == i; rows = np.flatnonzero(m.any(1)); a = np.argmax(m[rows], 1); b = m.shape[1] - 1 - np.argmax(m[rows][:, ::-1], 1); A0, B0 = np.median(a), np.median(b); wd = (B0 - A0 + 1) * DO; wob = max(np.median(np.abs(a - A0)), np.median(np.abs(b - B0))) * DO; fill = float(Z[y0:y0 + h, int(A0):int(B0) + 1].mean()); L_ = h * RW; r = [round(y0 * RW, 1), round((y0 + h) * RW, 1), round(float(O[int(A0)]), 1), round(float(O[int(B0)]), 1), round(fill, 2)]; side = beside(r[2], r[3], r[0], r[1])
            if name == 'red': ok = 2.2 <= wd <= 4.4 and wob < .4 and fill > .45 and L_ >= 10 and (rec('bus') or red and s['cls'] not in (11, 12) and side and wd >= 2.4 and L_ >= 14)
            else: both = beside(r[2], r[2], r[0], r[1]) and beside(r[3], r[3], r[0], r[1]); ok = .9 <= wd <= 2.2 and wob < .35 and L_ >= 1.8 and (both or fill < .75 and L_ >= 4 or side and L_ >= 8)         # a parked green car is short, solid and has a line on one side at most
            if ok: R.append(r)
        if R: out[name + 'Areas'] = sorted(R)
    return out
def joint(cache, raw, rec, out):
    """Reads what softly() saved. One process, little memory."""
    C = json.loads(rec.read_text()); T = rails(C); F = build(json.loads(raw.read_text()), C, T); d = cache / 'soft'; o = {}; t0 = time.time()
    reds = collections.Counter(s['st'] for s in C['seg'] if any((s.get('bus') or {}).get(z) for z in 'lru') or F[s['id']]['red'] >= .1)       # red without a record counts only on a street that shows it on several blocks
    for n, s in enumerate(C['seg']):
        f = F[s['id']]
        if not (d / (s['id'] + '.z')).exists() or not f.get('len'): continue
        A, O = load(d, s['id']); L = second(A, O, dict(s), f, T.get(s['id'])); r = patches(A, O, s, f, f['lines'] + L, green(d, s['id'], 0), reds[s['st']] >= 3)
        if L: r['lines'] = L
        if r: o[s['id']] = r
    t = out.with_suffix('.tmp'); t.write_text(json.dumps(o)); t.rename(out); print(len(o), sum(len(v.get('lines', [])) for v in o.values()), round(time.time() - t0), 's')

if __name__ == '__main__':
    c = pathlib.Path(sys.argv[2])
    if sys.argv[1] == 'fetch': fetch(c)
    if sys.argv[1] == 'greens': greens(c, pathlib.Path(sys.argv[3]))
    if sys.argv[1] == 'joint': joint(c, *[pathlib.Path(p) for p in sys.argv[3:6]])
    if sys.argv[1] == 'soft': softly(c, pathlib.Path(sys.argv[3]))
    if sys.argv[1] == 'write': write(c, pathlib.Path(sys.argv[3]), pathlib.Path(sys.argv[4]), [pathlib.Path(p) for p in sys.argv[5:]])
    if sys.argv[1] == 'read': read(c, pathlib.Path(sys.argv[3]), pathlib.Path(sys.argv[4]))
