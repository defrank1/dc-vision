"""Matched full-size stills, the same cameras in every look: aerial, low oblique, sidewalk, close detail, two in-between frames,
today and proposed, and ordinary places outside the eight detailed-roof areas.
  python3 tests/round7d/stills.py [folder] [--only side,door] [--w 1600] [--h 1000] [--modes base,scale,show]
Pictures already in --out are skipped, so a stopped run can be started again. --fresh 1 redraws them."""
from lib import *
a = args(__doc__, only='', w=1600, h=1000, fresh=0, sheet=1); c = Map(a.root, a.w, a.h); E = lambda q: dict(street=1, **q)
AP, WALK, TOT = c.js("[Compare.SECONDS.approach,Compare.SECONDS.walk,Compare.TOTAL]"); SC = c.scene(a); cams = {k: (v[0] if isinstance(v, list) and k == 'above' else v) for k, v in SC.get('cams', {}).items()}
SH = {'01_aerial': 0, '02_descending': 6.5 / TOT, '03_transition_high': 9 / TOT, '04_low_oblique': 10.6 / TOT, '05_transition_low': 13 / TOT, '06_sidewalk': AP / TOT, '07_walk_middle': (AP + WALK / 2) / TOT, '08_walk_end': (AP + WALK) / TOT}
VIEW = {'11_hst_low': dict(x=401092, y=136945, d=110, pitch=.38, yaw=.3), '12_hst_street': dict(street=1, x=401076, y=136929, yaw=1.05, pitch=.12)}
# ordinary places, none inside a detailed-roof test area (checked below)
PLAIN = {'21_petworth': dict(x=398100, y=141540, d=190, pitch=.40, yaw=.8), '22_columbia_heights': dict(x=397080, y=139700, d=190, pitch=.40, yaw=.5), '23_anacostia': dict(x=400820, y=132920, d=190, pitch=.40, yaw=.4), '24_brookland': dict(x=400990, y=140890, d=190, pitch=.40, yaw=.3), '25_petworth_street': dict(street=1, x=398115.8, y=141538.4, yaw=1.819, pitch=.086)}
for k, v in PLAIN.items(): P = json.loads((Path(a.root) / 'site/look/roof-pilots.json').read_text()); assert not any(p['x'] - 60 < v['x'] < p['x'] + p['s'] + 60 and p['y'] - 60 < v['y'] < p['y'] + p['s'] + 60 for p in P.values()), k + ' is inside a detailed-roof area'
SETS = [(k, lambda u=u: c.path(u, 60)) for k, u in SH.items()] + [(n, lambda v=cams[k]: c.js("async v=>{const o=Stage.X.origin(),f=v.x>60000,V=rezone.V;V.st=null;const x=v.x-(f?o[0]:0),y=v.y-(f?o[1]:0);if(v.d)Object.assign(V,{x,y,d:v.d,pitch:v.pitch,yaw:v.yaw});else V.st={eye:1.6,pitch:0,...v,x,y};rezone.redraw()}", v) or c.settle(60)) for n, k in (('09_door_close', 'door'), ('10_above', 'above'), ('10b_across', 'across')) if cams.get(k)] + [(k, lambda v=v: c.view(wait=60, **v)) for k, v in {**VIEW, **PLAIN}.items()]
if not cams.get('door'): r = c.js("()=>{const s=Compare.route().end,o=Stage.X.origin();return {x:s.x+o[0]+4,y:s.y+o[1]+1,yaw:s.yaw-.75,pitch:.02}}"); SETS.insert(8, ('09_door_close', lambda: c.view(wait=60, **E(r))))
only = [q for q in a.only.split(',') if q]; made = {}
sw = SC.get('swap', {})
PROPOSED = [('06_sidewalk', sw.get('adr', '1906 D STREET NE'), sw.get('zone', 'RA-2')), ('04_low_oblique', sw.get('adr', '1906 D STREET NE'), sw.get('zone', 'RA-2')), ('11_hst_low', '1322 H STREET NE', 'MU-10'), ('12_hst_street', '1322 H STREET NE', 'MU-10')]
def take(name, m, go):
    f = a.out / f'{name}_{m}.png'; made.setdefault(name, []).append(f)
    if f.exists() and not a.fresh: print('kept', f.name, flush=True); return
    go(); c.write(f); print('saved', f.name, flush=True)
want = lambda n: not only or any(q in n for q in only)
for m in a.modes or MODES:
    c.mode(m)
    for n, go in SETS:
        if want(n): take(n, m, go)
    for n, adr, z in PROPOSED:
        t = n + '_proposed'
        if not want(t): continue
        if (a.out / f'{t}_{m}.png').exists() and not a.fresh: made.setdefault(t, []).append(a.out / f'{t}_{m}.png'); continue
        dict(SETS)[n](); k = c.lots_at(adr)
        if len(k) != 1: check(f'{t}: {adr} found', False, k); continue
        print(' ', c.rezone(k[:1], z)[:120]); take(t, m, dict(SETS)[n]); c.js("document.getElementById('undo').click();C.clear()")
if a.sheet:
    for n, F in made.items():
        I = [cv2.imread(str(f)) for f in F if f.exists()]
        if len(I) > 1: cv2.imwrite(str(a.out / f'sheet_{n}.jpg'), np.hstack([cv2.resize(i, (800, 500), interpolation=cv2.INTER_AREA) for i in I]), [1, 88])
check('no page errors', not c.errors, c.errors[:3]); c.close(); done()
