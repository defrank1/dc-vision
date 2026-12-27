"""Replace and undo, five times, on a showcase house and at 1322 H Street NE: same picture and same drawn shapes afterward,
neighbors and camera untouched, shadows back, nothing left behind and nothing drawn twice.
  python3 tests/round7d/swap.py [folder] [--modes base,scale,show] [--cycles 5] [--house "1906 D STREET NE"] [--zone RA-2] [--sites house|hst]
--house auto uses the showcase scene's own replaceable address when it names one (scene.swap.adr)."""
from lib import *
a = args(__doc__, cycles=5, house='auto', zone='', w=800, h=500, sites='both'); c = Map(a.root, a.w, a.h); J = {}
SC = c.scene(a); sc = SC.get('swap'); house = a.house if a.house != 'auto' else (sc or {}).get('adr', '1906 D STREET NE'); hz = a.zone or (sc or {}).get('zone', 'RA-2')
SITES = [(house, hz, None), ('1322 H STREET NE', 'MU-10', dict(x=401092, y=136945, d=85, pitch=.42, yaw=.3))]
if a.sites != 'both': SITES = [SITES[0 if a.sites == 'house' else 1]]
def full(k, x, y): return c.js("([x,y])=>D.state(x,y,170)", [x, y])
for m in a.modes or MODES:
    c.mode(m)
    for adr, z, v in SITES:
        tag = f'{m}, {adr.title()}: '
        # lots carry an address only after a search in some tiles, so fetch the tile through the address book when needed
        mid = SC.get('c', [401990, 136340]); near = v or dict(x=mid[0], y=mid[1], d=70, pitch=.42, yaw=.35); c.view(wait=60, **near); k = c.lots_at(adr)
        if len(k) != 1: check(tag + 'lot found', False, k); continue
        k = k[0]; q = c.js("([k])=>{const r=rezone.lotOf(k).ring,o=Stage.X.origin(),X=r.map(p=>p[0]),Y=r.map(p=>p[1]);return [(Math.min(...X)+Math.max(...X))/2+o[0],(Math.min(...Y)+Math.max(...Y))/2+o[1]]}", [k]); cam = {**near, 'x': q[0], 'y': q[1]}; c.view(wait=60, **cam)
        x, y = q; ox = c.js("Stage.X.origin()"); S = lambda: full(k, x - ox[0], y - ox[1]); K = lambda: c.js("JSON.stringify([rezone.V,Array.from(rezone.cam.matrixWorld.elements)])"); N_ = lambda: c.js("()=>[rezone.nb.children.length,rezone.sites.size,rezone.scene.children.length,rezone.ren.info.memory.geometries]")
        c.js("D.frames(2)"); p0 = c.shot(); s0, k0, n0, t0 = S(), K(), N_(), c.js("C.measure(0).passes.triangles"); own = [i for i, b in s0.items() if b[2] == k]
        why = c.rezone([k], z); c.settle(15); p1 = c.shot(); s1 = S(); info = c.js("k=>{const s=[...rezone.sites.values()].find(s=>s.lots.includes(k));return s&&s.res&&!s.res.error?s.res.height*.3048:0}", k)
        if not check(tag + f'{z} puts a building there', info > 0, why[:110]): c.js("document.getElementById('undo').click()"); continue
        gone = lambda s: s.split(':')[0] in ('0', '-'); check(tag + 'the old building is fully gone', bool(own) and all(gone(s1[i][0]) and gone(s1[i][1]) for i in own), f'{len(own)} on the lot')
        ch = [i for i in s0 if i not in own and s0[i] != s1.get(i)]; once = lambda s: [i for i, b in s.items() if i not in own and gone(b[0]) == gone(b[1])]; o0 = once(s0); check(tag + 'every neighbor is still drawn, once', once(s1) == o0, [i for i in once(s1) if i not in o0][:4])
        tier = [i for i in ch if gone(s0[i][1]) != gone(s1[i][1])]; check(tag + 'no neighbor changes shape', not [i for i in ch if i not in tier], ch[:4]); tier and note(tag + 'neighbors that gained or lost close-up detail because this lot changed', tier)
        hull = cv2.convexHull(np.array(c.js("([k,h])=>D.lotHull(k,h,9)", [k, info + 3]), np.float32)).astype(np.int32); keep = np.ones(p0.shape[:2], np.uint8); cv2.fillConvexPoly(keep, hull, 0); keep = cv2.erode(keep, np.ones((9, 9))) > 0; d = np.abs(p0.astype(int) - p1).max(2); out_ = float((d[keep] > 12).mean() * 100) if keep.any() else 0; check(tag + 'picture unchanged away from the lot and its shadow', out_ < .5, f'{out_:.2f}% of {keep.mean() * 100:.0f}% of the picture'); check(tag + 'the lot itself does change', diff(p0, p1, 12)[0] > .3)
        ok = 0; bad = []; last = None
        for i in range(a.cycles):
            c.js("document.getElementById('undo').click()"); c.js("C.clear()"); s2 = S(); back = all(gone(s2[j][0]) != gone(s2[j][1]) or s0[j][:2] == s2[j][:2] for j in own) and once(s2) == o0
            if back and K() == k0: ok += 1
            else: bad.append(f'undo {i + 1}')
            if i in (0, a.cycles - 1):
                c.settle(12); s2 = S(); n_ = [j for j in s0 if s0[j] != s2.get(j)]; check(tag + f'undo {i + 1}: every building back exactly as it was, once loaded', not n_, n_[:5]); last = c.shot(); e = diff(p0, last, 3); check(tag + f'undo {i + 1} gives the first picture back', e[0] < .02, f'{e[0]:.3f}% differ, largest {e[1]}')
            if i < a.cycles - 1:
                c.rezone([k], z); s3 = S()
                if not all(gone(s3[j][0]) and gone(s3[j][1]) for j in own) or once(s3) != o0: bad.append(f'redo {i + 1}')
        check(tag + f'{a.cycles} undos: the building returns at once, neighbors stay, the camera never moves', ok == a.cycles and not bad, bad[:4]); n1 = N_(); check(tag + 'nothing left behind', n1[:2] == [0, 0] and n1[2] == n0[2] and n1[3] <= n0[3] + 1, f'{n0} then {n1}')
        t1 = c.js("C.measure(0).passes.triangles"); check(tag + 'shadow casters are back', t0 == t1, f'{t0} then {t1}'); dbl = [i for i, b in S().items() if not gone(b[0]) and not gone(b[1])]; check(tag + 'no building is drawn twice', not dbl, dbl[:4])
        t = tag.split(',')[0] + '_' + adr.split()[0]; cv2.imwrite(str(a.out / f'swap_{t}.jpg'), np.hstack([p0, p1, last])); cv2.polylines(p1, [hull], True, (0, 0, 255), 1); cv2.imwrite(str(a.out / f'swapmask_{t}.jpg'), p1)
check('no page errors', not c.errors, c.errors[:3]); c.close(); done()
