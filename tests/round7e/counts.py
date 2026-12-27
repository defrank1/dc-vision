"""What each look sends to the graphics card along the same path: triangles, shadow triangles, draw calls, frontages by level, shapes and
images in memory, and how long a cold page takes to finish loading. Times come from software rendering and say nothing about a Mac.
  python3 tests/round7e/counts.py [folder] [--modes scale,street] [--light 1]    writes counts.json to --out"""
from lib7e import *
a = args(__doc__, cams='w1_porchrow,w3_detached,w6_row', light=0); OUT = {}; Q = pick(a.cams)
PATH = [(q['name'] + '_' + k + s, {**q[k], **e}) for q in Q for k, s, e in (('low', '_300m', {'d': 300}), ('low', '_150m', {'d': 150}), ('low', '_75m', {}), ('street', '', {}))]
PATH += [(f"{Q[0]['name']}_walk{d}", {**Q[0]['street'], 'x': Q[0]['street']['x'] + d * np.sin(Q[0]['street']['yaw']), 'y': Q[0]['street']['y'] + d * np.cos(Q[0]['street']['yaw'])}) for d in (20, 40, 60)]
for m in a.modes or MODES7E:
    c = open7(a.root); a.light and c.js("Look.quality('light')"); c.mode(m); R = OUT[m] = {}; t = time.time()
    for i, (n, v) in enumerate(PATH):
        cam(c, v); i or note(f'{m}: cold, first view settled after', f'{time.time() - t:.0f} s on this machine, software rendering, includes the 1.5 to 4 s wait that proves it is quiet'); c.shot(); s = c.js("C.measure(0)"); f = c.js("window.Street&&Stage.get('street').on?Street.info():{}"); k = c.js("D.counts()")
        R[n] = dict(main=s['main']['triangles'], calls=s['main']['calls'], shadow=s['passes']['triangles'], shadowCalls=s['passes']['calls'], geometryMB=s['geometryMB'], textureMB=s['textureMB'], geometries=k['geometries'], textures=k['textures'], n=[f.get('n0', 0), f.get('n1', 0), f.get('n2', 0)], street=f.get('tris', 0), full=f.get('full'))
        print(m, n, R[n], flush=True)
    m == 'street' and note('longest single steps, ms on this machine', c.js("Street.info().slow")); check(f'{m}: no page errors', not c.errors, c.errors[:3]); c.close()
(a.out / ('counts_light.json' if a.light else 'counts.json')).write_text(json.dumps(OUT, indent=1))
if 'scale' in OUT and 'street' in OUT:
    P, Q_ = OUT['scale'], OUT['street']; lim = 5e5 if a.light else 1.3e6; med = lambda f: sorted(f)[len(f) // 2]
    for k in ('main', 'calls', 'shadow', 'shadowCalls', 'geometryMB', 'textureMB', 'geometries', 'textures'): note(f'{k}: median and most', f"7D {med([v[k] for v in P.values()])} / {max(v[k] for v in P.values())}   7E {med([v[k] for v in Q_.values()])} / {max(v[k] for v in Q_.values())}")
    add = [Q_[n]['calls'] - P[n]['calls'] for n in P]; check('fewer than 60 draw calls added to the picture itself', max(add) < 60, add); check('street triangles stay within the limit', max(v['street'] for v in Q_.values()) <= lim * 1.25, max(v['street'] for v in Q_.values()))
done()
