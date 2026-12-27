"""Round 7D and Round 7E side by side along the same path: frozen street and air views, then the flight down to 12th Street SE.
  python3 tests/round7e/table.py [folder] --out DIR [--modes scale,street] [--part views|flight] [--light 1]   adds to table.json in --out"""
from lib7e import *
a = args(__doc__, part='views', light=0, cams='w1_porchrow,w3_detached,w6_row'); m = (a.modes or ['street'])[0]; F = a.out / 'table.json'; J = json.loads(F.read_text()) if F.exists() else {}
c = open7(a.root); a.light and c.js("Look.quality('light')"); c.mode(m); R = J.setdefault(m + ('_light' if a.light else ''), {})
if a.part == 'views': P = [(f"{q['name']}_{k}", lambda q=q, k=k: cam(c, q[k])) for q in pick(a.cams) for k in ('street', 'low')]
else: c.js("Compare.scene='hill'"); P = [(f'flight_{t:02d}s', lambda t=t: c.path(t / 42, 40)) for t in (4, 8, 12, 16, 20, 28)]
for n, go in P:
    go(); c.shot(); s = c.js("C.measure(0)"); f = c.js("window.Street&&Stage.get('street')&&Stage.get('street').on?Street.info():{}"); k = c.js("D.counts()")
    R[n] = dict(main=s['main']['triangles'], shadow=s['passes']['triangles'], calls=s['main']['calls'], shadowCalls=s['passes']['calls'], lod=[f.get('n0', 0), f.get('n1', 0), f.get('n2', 0)], street=f.get('tris', 0), cast=round(f.get('shade', 0)), full=f.get('full'), geometries=k['geometries'], textures=k['textures'], programs=k['programs'], geometryMB=s['geometryMB'], textureMB=s['textureMB'], heapMB=s.get('heapMB')); print(m, n, R[n], flush=True); F.write_text(json.dumps(J, indent=1))
check(f'{m}: no page errors', not c.errors, c.errors[:3]); c.close(); done()
