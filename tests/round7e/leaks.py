"""Four laps of one tour with the street layer on: shapes, images, programs and memory must stop growing. Then the layer goes off and on.
  python3 tests/round7e/leaks.py [folder] [--laps 4]"""
from lib7e import *
a = args(__doc__, laps=4, cams='w1_porchrow,w3_detached,w5,w8'); c = open7(a.root); c.mode('scale'); Q = pick(a.cams)[:4]; cam(c, Q[-1]['street']); z = [c.js("D.counts()")]; c.mode('street'); T_ = []
for lap in range(a.laps):
    for q in Q: cam(c, q['low']); cam(c, q['street'])
    c.shot(); T_.append({**c.js("D.counts()"), 'street': c.js("Street.info().tris"), 'buffersMB': c.js("C.measure(0).geometryMB"), 'heapMB': c.js("()=>Math.round(performance.memory.usedJSHeapSize/1048576)")}); print('lap', lap + 1, T_[-1], flush=True)
for k in ('geometries', 'textures', 'programs', 'tiles', 'objects', 'buffersMB'): s = [t[k] for t in T_]; check(f'{k} settle', max(s[-2:]) <= max(s[:2]) * 1.02 + 2, s)
note('script memory by lap (collected when the browser likes)', [t['heapMB'] for t in T_])
for i in range(3): c.mode('scale'); c.settle(20); c.shot(); z.append(c.js("D.counts()")); c.mode('street'); c.settle(30); c.shot()
c.mode('scale'); c.settle(20); c.shot(); z.append(c.js("D.counts()"))
for k in ('geometries', 'textures', 'objects'): v = [q[k] for q in z]; check(f'layer off: {k} return', v[-1] <= v[1], v)
check('layer off: shared textures freed', c.js("StreetParts.info().length") == 0, c.js("StreetParts.info()")); check('no page errors', not c.errors, c.errors[:3]); c.close(); done()
