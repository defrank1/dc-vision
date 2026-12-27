"""Four laps of the same tour in each look: shapes, images, shader programs and map tiles must stop growing after the first lap.
Then every close-up layer is switched on and off three times, and the count has to come back to where it started.
  python3 tests/round7d/leaks.py [folder] [--laps 4]"""
from lib import *
a = args(__doc__, laps=4); c = Map(a.root, 480, 300); PLACES = [dict(x=401190, y=136945, d=60, pitch=.38, yaw=.3), dict(x=396681, y=137025, d=200, pitch=.36, yaw=.35), dict(x=399580, y=134050, d=220, pitch=.4, yaw=-.6), dict(x=400430, y=135800, d=1500, pitch=.8, yaw=.2)]
KEY = ('geometries', 'textures', 'programs', 'tiles')
for m in a.modes or ['scale', 'show']:
    c.mode(m); L = []
    for lap in range(a.laps):
        for u in (0, .3, .5, 28 / c.js("Compare.TOTAL"), .8): c.path(u, 25)
        for v in PLACES: c.view(wait=30, **v)
        c.view(wait=45, x=401990, y=136340, d=60, pitch=.4, yaw=.3); L.append(c.js("D.counts()")); print(m, 'lap', lap + 1, L[-1], flush=True)
    for k in KEY: s = [q[k] for q in L]; check(f'{m}: {k} settle', max(s[-2:]) <= max(s[:2]) * 1.02 + 2 and not (len(s) > 3 and s[1] < s[2] < s[3] and s[3] > s[1] * 1.02 + 2), s)
c.mode('base'); c.settle(30); c.shot(); s = [c.js("D.counts()")]
for i in range(3): c.mode('show'); c.settle(30); c.shot(); on = c.js("D.counts()"); c.mode('base'); c.settle(30); c.shot(); s.append(c.js("D.counts()")); print('switched on', on, 'off', s[-1], flush=True)
for k in ('geometries', 'textures', 'objects'): v = [q[k] for q in s]; check(f'layers off: {k} return to the start', v[-1] <= v[1] and v[-1] <= v[0] + 2, v)
check('no page errors', not c.errors, c.errors[:3]); c.close(); done()
