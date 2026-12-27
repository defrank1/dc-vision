"""Walking along and across the street layer's distances, both ways. At every step each building nearby is drawn exactly once, standing
still changes nothing, rocking at a threshold does not flip anything, and the same spot looks alike whichever way it was reached.
  python3 tests/round7e/walk.py [folder] [--steps 40]"""
from lib7e import *
a = args(__doc__, steps=40, cams='w1_porchrow'); c = open7(a.root); c.mode('street'); q = pick(a.cams)[0]['street']; o = c.js("Stage.X.origin()"); at = lambda d, turn=0: {**q, 'x': q['x'] + d * np.sin(q['yaw'] + .46 * 0), 'y': q['y'] + d * np.cos(q['yaw']), 'yaw': q['yaw'] + turn}
own = lambda v: c.js("([x,y])=>D.owners(x,y,330)", [v['x'] - o[0], v['y'] - o[1]]); L = lambda: {t + '#' + str(i): l for t, i, l, *_ in c.js("Street.list()")}
cam(c, at(0)); bad = []; ch = {}; prev = L(); moves = 0; path = [i * 4 for i in range(a.steps)]; path += path[::-1]; seen = {}
for n, d in enumerate(path):
    c.js(SET, at(d))
    for r in range(3):                                      # in the middle of building, too: no gap and no double at any moment
        c.js("async()=>{for(let i=0;i<5;i++){__step();await new Promise(r=>setTimeout(r,3))}}"); w = once(own(at(d))); w and bad.append((d, r, w[:3]))
    c.js(STREET, 60000); now = L(); moves += 1
    for k in set(now) | set(prev):
        if now.get(k) != prev.get(k): ch.setdefault(k, []).append((n * 4, prev.get(k), now.get(k)))
    prev = now
check('every building nearby drawn exactly once at every moment of the walk', not bad, bad[:4])
flip = [(k, e[i], e[i + 1]) for k, e in ch.items() for i in range(len(e) - 1) if e[i][1] == e[i + 1][2] and e[i + 1][0] - e[i][0] < 16 and e[i][0] // (a.steps * 4) == e[i + 1][0] // (a.steps * 4)]; check('nothing changes level and back within 16 m of walking', not flip, flip[:4]); note('most level changes for one frontage, there and back', max([len(e) for e in ch.values()] or [0]))
def rock(name, A, B):
    S = []
    for i in range(10): cam(c, [A, B][i % 2], 4); S.append(L())
    check(f'rocking {name}: nothing flips after the first swings', all(s == S[4] for s in S[5:]), sum(s != S[4] for s in S[5:]))
rock('4 m along the walk', at(40), at(44)); rock('a quarter turn', at(40), at(40, .4))
low = pick(a.cams)[0]['low']; rock('height near the top limit', {**low, 'd': 440, 'pitch': 1.2}, {**low, 'd': 470, 'pitch': 1.2})
cam(c, at(20)); s = c.js("()=>{const a=new Set();for(let i=0;i<30;i++){__step();a.add(D.sig())}return a.size}"); check('standing still changes nothing', s == 1, s)
# the distances from the air, both ways
P = {}
for way, D_ in (('in', [700, 420, 260, 150, 90]), ('out', [90, 150, 260, 420, 700])):
    for d in D_: cam(c, {**low, 'd': d}); P[way, d] = c.shot(); w = once(own({**low})); check(f'{way} at {d} m: every building once', not w, w[:3]); note(f'{way} at {d} m', {k: v for k, v in c.js("Street.info()").items() if k in ('n', 'n0', 'n1', 'n2', 'tris', 'meshes', 'full')})
for d in (420, 260, 150, 90): e = diff(P['in', d], P['out', d], 24)[0]; check(f'{d} m: alike whichever way it was reached', e < 3, f'{e:.2f}% differ visibly')
# the same, gliding there in small steps as a flight does (above, each distance is a jump, and after a jump nothing drawn before has a claim)
G = {}
for way, D_ in (('in', np.geomspace(620, 260, 14)), ('out', np.geomspace(100, 260, 14))):
    cam(c, {**low, 'd': float(D_[0])}, 10)
    for d in D_[1:]: c.js(SET, {**low, 'd': float(d)}); c.js(STREET, 60000)
    c.settle(20); G[way] = c.shot(); note(f'glide {way} to 260 m', {k: v for k, v in c.js("Street.info()").items() if k in ('n', 'n0', 'n1', 'n2')})
e = diff(G['in'], G['out'], 24)[0]; check('260 m reached by gliding: alike from above and below', e < 3, f'{e:.2f}% differ visibly')
check('no page errors', not c.errors, c.errors[:3]); c.close(); done()
