"""Draws the two unseen blocks once the rules are frozen: python3 tests/round7e/draw_unseen.py LIST OUT.json
Seed 20261225 was fixed before any 7E rule was written. One rowhouse (row or porchrow) and one home of any other kind, at least 300 m from every camera used before."""
import sys, json, random, math; from pathlib import Path; from make_cams import cam, R
L = [l.rstrip('\n').split('|') for l in open(sys.argv[1])]; L.sort(); used = [(q['street']['x'], q['street']['y']) for q in json.loads((R / 'tests/round7e/cams.json').read_text())] + [(402002, 136339), (400856, 135195)]
far = lambda q: all(math.hypot(float(q[2]) - x, float(q[3]) - y) > 300 for x, y in used); rng = random.Random(20261225); out = []
for name, want in (('unseen_row', lambda k: k in ('row', 'porchrow')), ('unseen_other', lambda k: k not in ('row', 'porchrow'))):
    P = [q for q in L if want(q[0]) and far(q)]; rejected = []
    while True:
        q = rng.choice(P)
        try: c = cam(q[1], name); break
        except Exception as e: rejected.append(q[1] + ': ' + (type(e).__name__))   # no mapped sidewalk or no address to stand by
    c.update(kind=q[0], drawn_from=len(P), rejected=rejected); out.append(c); print(name, q, 'from', len(P), 'rejected', rejected)
Path(sys.argv[2]).write_text(json.dumps(out, indent=1))
