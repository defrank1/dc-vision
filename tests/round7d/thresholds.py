"""Crossing the loading distances in both directions, in each look. At every stop the view is drawn as it arrives and again once
everything has loaded, so a late pop shows as a difference. Then: does it flip back and forth while hovering at a loading distance,
and is the end state the same whichever way it was reached?  7B/7C is measured the same way, and 7D fails only where it is worse.
  python3 tests/round7d/thresholds.py [folder] [--w 560] [--h 350]"""
from lib import *
a = args(__doc__, w=560, h=350); errors = []; E = {}; modes = a.modes or MODES
STOPS = [1050, 800, 460, 300, 190, 120, 75]; PLACE = dict(x=401990, y=136340, pitch=.5, yaw=.35)
def hover(name, views, n=6):
    """swing around one distance; count how often the drawn set changes after the first two swings"""
    S = []
    for i in range(n): c.js("o=>C.view(o)", views[i % 2]); c.js("D.frames(3)"); c.js("new Promise(r=>setTimeout(r,250))"); c.js("D.frames(3)"); S.append(c.js("D.sig()"))
    return sum(p != q for p, q in zip(S[2:], S[3:]))
for m in modes:
    c = Map(a.root, a.w, a.h); c.scene(a); c.mode(m); c.view(wait=60, **PLACE, d=1300);   # a new page each time, so the way in really is a first arrival
    R = {}; IN = {}
    for way, L in (('in', STOPS), ('out', STOPS[::-1])):
        for d in L:
            c.js("o=>C.view(o)", {**PLACE, 'd': d}); c.js("D.frames(2)"); p = c.shot(); c.settle(30); q = c.shot(); s = c.js("D.sig()"); R[way, d] = (diff(p, q, 24)[0], s)
            if way == 'in': IN[d] = q
            else: R['both', d] = (diff(IN[d], q, 24)[0], s == R['in', d][1])
    H = {d: hover('d', [{**PLACE, 'd': d * .985}, {**PLACE, 'd': d * 1.015}]) for d in (950, 760, 700, 420, 170)}
    H['walk'] = hover('walk', [dict(street=1, x=401950 + i * 1.5, y=136329, yaw=1.05, pitch=.06) for i in (0, 1)]); calm = []
    for d in (300, 75): c.view(wait=40, **PLACE, d=d); g0 = c.js("()=>{const a=new Set();for(let i=0;i<30;i++){__step();a.add(D.sig())}return a.size}"); calm.append(g0)
    E[m] = dict(pop=R, hover=H); show = lambda w: '  '.join(f'{d}:{R[w, d][0]:.1f}' for d in STOPS); print(f'{m}: late change % arriving inward  {show("in")}\n{m}: late change % arriving outward {show("out")}\n{m}: in against out %                {show("both")}\n{m}: changes while hovering          {H}', flush=True)
    check(f'{m}: standing still never changes what is drawn', calm == [1, 1], calm)
    errors += c.errors; c.close()
    if m == 'base' or 'base' not in E:
        if m == 'base': check('this test can see a pop at all', max(R['in', d][0] for d in STOPS) > .2); note('base numbers above are the 7B/7C yardstick', '' if not any(H.values()) else 'and 7B/7C itself flips while hovering')
        continue
    B = E['base']; w = [(k, round(R[k][0], 1), round(B['pop'][k][0], 1)) for k in R if k[0] != 'both' and R[k][0] > B['pop'][k][0] * 1.5 + 2]; check(f'{m}: no larger late pops than 7B/7C', not w, w)
    w = [(d, round(R['both', d][0], 1), round(B['pop']['both', d][0], 1)) for d in STOPS if R['both', d][0] > B['pop']['both', d][0] * 1.5 + 1.5]; check(f'{m}: same picture whichever way it was reached', not w, w)
    w = [(k, v, B['hover'][k]) for k, v in H.items() if v > B['hover'][k]]; check(f'{m}: no added flip-flop at a loading distance', not w, w)
check('no page errors', not errors, errors[:3]); done()
