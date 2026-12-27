"""Road cameras for the frozen Round 7F streets, from record geometry alone: python3 tests/round7f/make_cams.py SITES-TRUTH RECORDS OUT [extra id:x,y ...]
street: standing near the right curb, eye 1.9 m, looking along the street over the paint. low: 80 m up the slope. air: nearly straight down."""
import sys, json, math
T = json.load(open(sys.argv[1]))['sites']; R = json.load(open(sys.argv[2]))['seg']; B = {s['id']: s for s in R}; out = []
MAIN = dict(f3_conn='CONNECTICUT', f6_12th='12TH', f1_14th='14TH', f2_dupont='CONNECTICUT', f8_mlk='MARTIN')     # the street the site was picked for
P = [(k, v['xy'], v.get('seg')) for k, v in T.items()] + [(a.split(':')[0], [float(z) for z in a.split(':')[1].split(',')], None) for a in sys.argv[4:]]
def near(q):
    def d(s): return min(math.hypot(x - q[0], y - q[1]) for x, y in s['xy'])
    return min(R, key=d)
def along(xy, m):
    for a, b in zip(xy, xy[1:]):
        l = math.dist(a, b)
        if m <= l and l: return a[0] + (b[0] - a[0]) * m / l, a[1] + (b[1] - a[1]) * m / l, math.atan2(b[0] - a[0], b[1] - a[1])
        m -= l
    a, b = xy[-2], xy[-1]; return b[0], b[1], math.atan2(b[0] - a[0], b[1] - a[1])
for k, q, seg in P:
    S = [B[i] for i in seg or [] if i in B and (k not in MAIN or MAIN[k] in B[i]['st'])] or [near(q)]; s = max(S, key=lambda s: ((s.get('lanes') or {}).get('f') or 0) + ((s.get('lanes') or {}).get('b') or 0) + min(1, s['len'] / 200)); L = s['len']; xy = s['xy']
    if math.dist(xy[0], q) < math.dist(xy[-1], q): xy = xy[::-1]                              # look toward the site
    x, y, a = along(xy, max(4, L - 62) if L > 70 else L * .15); w = (s.get('width') or 10) / 2 - 2.6; w = max(1.5, w); cx, cy, ca = along(xy, L * .75)
    out.append(dict(name=k, seg=s['id'], st=s['st'], street=dict(x=round(x + math.cos(a) * w, 2), y=round(y - math.sin(a) * w, 2), yaw=round(a - .10, 3), pitch=-.13, eye=1.9, fov=60, near=.12), low=dict(x=round(cx, 1), y=round(cy, 1), d=85, pitch=.52, yaw=round(a + .25, 3)), air=dict(x=round(cx, 1), y=round(cy, 1), d=190, pitch=1.15, yaw=round(a, 3))))
json.dump(out, open(sys.argv[3], 'w'), indent=1); print(len(out), [o['name'] + ' ' + o['st'] for o in out])
