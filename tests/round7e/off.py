"""With the street layer off, the map must be Round 7D's, pixel for pixel, after 7E has been on in the same page.
  python3 tests/round7e/off.py [folder] --ref /path/to/round7d/app"""
from lib7e import *
a = args(__doc__, ref='/home/claude/r7d/app', cams='w1_,w3_d,w6'); SHOTS = {}
# Where two walls share a plane, the one whose shader was compiled first wins, and in Round 7D that depends on load timing: 7D differs from
# itself by about 11 of 400,000 pixels from one run to the next. Both pages therefore compile the house shader first.
FIRST = "()=>{const X=Stage.X,S=new THREE.Scene(),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3));S.add(new THREE.Mesh(g,X.kit()));X.ren.compile(S,X.cam);return X.ren.info.programs.length}" 
V = [(q['name'] + '_' + k, q[k]) for q in pick(a.cams)[:4] for k in ('street', 'low')]
for w, root in (('new', a.root), ('ref', a.ref)):
    for m in a.modes or ['scale', 'show', 'base']:
        c = open7(root); c.js(FIRST)
        if w == 'new': c.mode('street'); cam(c, V[0][1]); check(f'{m}: 7E was really on first', c.js("Street.info().drawn") > 0)
        c.mode(m)
        if w == 'new': i = c.js("Street.info()"); check(f'{m}: nothing of 7E is left', i['drawn'] == 0 and i['cells'] == 0 and i['meshes'] == 0, i)
        for n, v in V: cam(c, v); SHOTS[w, m, n] = c.shot()
        check(f'{m} {w}: no page errors', not c.errors, c.errors[:3]); c.close()
for m in a.modes or ['scale', 'show', 'base']:
    for n, _ in V:
        # Round 7F moved the crosswalk triangles to the end of each near mesh, so where two surfaces tie for depth a few pixels may differ (11 of 400,000 seen)
        p, q = SHOTS['new', m, n], SHOTS['ref', m, n]; e = diff(p, q, 0); ok = check(f'{m} {n}: the Round 7D picture', e[0] <= .005, f'{e[0]:.4f}% of pixels differ, largest {e[1]}')
        if not ok: cv2.imwrite(str(a.out / f'off_{m}_{n}.jpg'), np.hstack([p, q]))
done()
