"""The street layer and the showcase scenes at 12th Street SE and D Street NE, both on: no building and no ground drawn twice, no gap
while one takes over from the other, and one copy of the shared textures. Then the scenes go off again.
  python3 tests/round7e/handover.py [folder]"""
from lib7e import *
a = args(__doc__)
for sid in ('hill', 'dstreet'):
    c = open7(a.root); o = c.js("Stage.X.origin()"); sc = c.js("id=>{const s=Showcase.scenes.find(s=>s.id===id);return {c:s.c,side:s.cams.side,t:s.t,above:s.cams.above[1]}}", sid); ids = [f'{t}#{i}' for t, L in sc['t'].items() for i in L]; x, y = sc['c'][0] - o[0], sc['c'][1] - o[1]
    W = lambda: c.js("([x,y])=>D.owners(x,y,140)", [x, y]); mine = lambda: [k for k in ids if (lambda v: v and v[2])(W().get(k))]; keep = lambda: c.js("Street.keeps()")
    c.mode('street'); cam(c, sc['side']); w = W(); n = [k for k in ids if w.get(k, [0, 0, 0])[2]]; check(f'{sid}: with showcases off this is an ordinary street', len(n) > len(ids) / 2, f'{len(n)} of {len(ids)} drawn by the street layer'); check(f'{sid}: every building once', not once(w), once(w)[:4]); c.write(a.out / f'hand_{sid}_street.jpg')
    c.js("Stage.set('showcase',true)"); bad = []; t0 = time.time()
    while time.time() - t0 < 180:
        c.js("async()=>{for(let i=0;i<3;i++){__step();await new Promise(r=>setTimeout(r,4))}}"); w = once(W()); w and bad.append(w[:3])
        if c.js("Showcase.ready()"): break
    check(f'{sid}: the scene arrives', c.js("Showcase.ready()")); check(f'{sid}: no gap and no double while it takes over', not bad, bad[:3]); check(f'{sid}: the street layer let all of its houses go', not mine(), mine()[:3]); k = keep(); check(f'{sid}: its copy of the ground there is hidden', k[0] == 0, k); c.m = 'full'; c.settle(60); c.write(a.out / f'hand_{sid}_full.jpg'); check(f'{sid}: settled, every building once', not once(W()), once(W())[:4])
    t = c.js("StreetParts.info()"); check(f'{sid}: one shared set of textures', len(t) == 1, t)
    c.js("Stage.set('showcase',false)"); c.js("D.frames(1)"); w = once(W()); check(f'{sid}: scene off: no gap at once', not w, w[:4]); c.m = 'street'; c.settle(60); check(f'{sid}: the street layer takes the houses again', len(mine()) == len(n), f'{len(mine())} of {len(n)}'); k = keep(); check(f'{sid}: ground is back', k[0] == k[1], k); check(f'{sid}: every building once at the end', not once(W()), once(W())[:4]); check(f'{sid}: no page errors', not c.errors, c.errors[:3]); c.close()
done()
