"""Replace and undo, five times, on a rowhouse and on another building type on ordinary blocks, showcases off. Neighbors, shared
fences, sidewalk and every restored detail must be identical, and no building may be drawn twice or left out.
  python3 tests/round7e/swap.py [folder] [--cycles 5]"""
from lib7e import *
a = args(__doc__, cycles=5, cams='w1_porchrow,w3_detached,w8_apartments', zone='RA-2', area_zone='RA-2'); c = open7(a.root); c.mode('street')
for q in pick(a.cams):
    cam(c, q['street']); L = c.js("D.ahead(40,[0])"); g = [x for x in L if x[4] > 6 and abs(x[5]) < .4] or [x for x in L if x[4] > 6] or L
    if not check(q['name'] + ': a detailed frontage ahead', bool(g)): continue
    k = g[0]; tag = f"{q['name']}, {k[2]} {k[0]}: "; o = c.js("Stage.X.origin()"); x, y = q['street']['x'] - o[0], q['street']['y'] - o[1]
    S = lambda: c.js("Street.shares()"); W = lambda: c.js("([x,y])=>D.owners(x,y,150)", [x, y]); C_ = lambda: c.js("D.counts()"); K = lambda: c.js("JSON.stringify([rezone.V,Array.from(rezone.cam.matrixWorld.elements)])")
    c.js("D.frames(2)"); p0, s0, w0, n0, k0 = c.shot(), S(), W(), C_(), K(); check(tag + 'every building drawn once before', not once(w0), once(w0)[:4]); bad = []; own = [i for i, v in w0.items() if v[3] == k[1]]
    for i in range(a.cycles):
        c.rezone([k[1]], a.zone); s1, w1 = S(), W(); f = [i_ for i_ in own if any(w1[i_][:3])]
        if f: bad.append(f'{i + 1}: old building still there')
        ch = [j for j in s0 if s0[j] != s1.get(j)]; away = [j for j in ch if j.split('own')[0] not in own]
        if away: bad.append(f'{i + 1}: changed elsewhere {away[:3]}')
        if [j for j in w0 if j not in own and w0[j] != w1[j]]: bad.append(f'{i + 1}: a neighbor changed owner')
        if i == 0:
            c.settle(20); p1 = c.shot(); s1b = S(); check(tag + 'replaced, once settled: only this lot changed', not [j for j in s0 if s0[j] != s1b.get(j) and j.split('own')[0] not in own]); check(tag + 'its own part was taken away', bool(ch)); check(tag + 'edges and sidewalk stay', all(s0[j] == s1b[j] for j in s0 if 'edge' in j or 'public' in j)); check(tag + 'the picture changes there', diff(p0, p1, 12)[0] > .3)
        c.js("document.getElementById('undo').click();C.clear()"); s2, w2 = S(), W()
        if s2 != s0: bad.append(f'{i + 1}: shapes not restored at once')
        if w2 != w0: bad.append(f'{i + 1}: owners not restored at once')
        if K() != k0: bad.append(f'{i + 1}: camera moved')
    check(tag + f'{a.cycles} replace and undo cycles leave everything else alone', not bad, bad[:4]); c.settle(20); p2 = c.shot(); e = diff(p0, p2, 0); check(tag + 'the first picture comes back exactly', e[1] == 0, f'{e[0]:.4f}% differ, largest {e[1]}'); n1 = C_(); check(tag + 'nothing left behind', n1['geometries'] <= n0['geometries'] + 1 and n1['textures'] <= n0['textures'] and n1['objects'] <= n0['objects'], f'{n0} then {n1}'); cv2.imwrite(str(a.out / f"swap_{q['name']}.jpg"), np.hstack([p0, p1, p2]))
    # several lots at once, some of them side by side
    ks = list(dict.fromkeys(z[1] for z in c.js("D.ahead(60,[0,1])") if not isinstance(z[1], int) or z[1] >= 0))[:6]; mine = {i for i, v in w0.items() if v[3] in ks}; bad = []
    if len(ks) > 2:
        # the map keeps historic and nearly full-size buildings by default in an area; switch both off so that several houses really go
        c.js("()=>{const k=document.getElementById('keepb');k.checked=false;k.onchange&&k.onchange({target:k});const h=document.querySelector('input[name=hist][value=go]');h.checked=true;h.dispatchEvent(new Event('change',{bubbles:true}));h.onchange&&h.onchange({target:h})}")
        c.settle(5); p0, s0, w0 = c.shot(), S(), W()
        for i in range(2):
            said = c.rezone(ks, a.area_zone); s1, w1 = S(), W(); done_ = set(c.js("[...rezone.sites.values()].flatMap(s=>s.lots)")); mine = {i_ for i_, v in w0.items() if v[3] in ks and v[3] in done_}; away = [j for j in s0 if s0[j] != s1.get(j) and 'edge' not in j and j.split('own')[0] not in mine]; away and bad.append(f'{i + 1}: changed elsewhere {away[:3]}'); [j for j in mine if any(w1[j][:3])] and bad.append(f'{i + 1}: an old building is still there'); len(done_) < 2 and bad.append('fewer than two sites came of it'); [j for j in w0 if j not in mine and w0[j] != w1[j]] and bad.append(f'{i + 1}: a neighbor changed owner')
            if [j for j in s0 if 'public' in j and s0[j] != s1.get(j)]: bad.append(f'{i + 1}: sidewalk or street pieces changed')
            if i == 0: c.settle(20); p1 = c.shot(); s1b = S(); [j for j in s0 if s0[j] != s1b.get(j) and 'edge' not in j and j.split('own')[0] not in mine] and bad.append('changed elsewhere once settled')
            c.js("document.getElementById('undo').click();C.clear()"); S() != s0 and bad.append(f'{i + 1}: shapes not restored at once'); W() != w0 and bad.append(f'{i + 1}: owners not restored at once')
        c.settle(20); e = diff(p0, c.shot(), 0); note(tag + 'area', said.split('|')[0]); check(tag + f'{len(ks)} lots rezoned at once ({len(done_)} of them get a project), twice: the rest stays and all of it returns', not bad and e[1] == 0, [bad[:4], f'{e[0]:.4f}% differ, largest {e[1]}']); cv2.imwrite(str(a.out / f"area_{q['name']}.jpg"), np.hstack([p0, p1]))
    else: note(tag + 'fewer than three lots in view')
    # the edge between two lots stays with one lot gone and leaves with both
    e2 = c.js("""()=>{for(const t of rezone.tiles.values())for(const f of (t.sf?t.sf.by.values():[]))if(f.part&&f.D<60)for(const r of f.part.R)if(r.lots.length===2&&(r.s[1]||r.l[1])&&r.lots.every(l=>t.lots[l].b.length))return [Stage.X.tileName(t)+'#'+f.i+'edge',r.lots.map(l=>t.lots[l].k)];return null}""")
    if not e2: note(tag + 'no shared edge between two built lots here'); continue
    vis = lambda: [v.split(':')[0] != '0' for j, v in S().items() if j.startswith(e2[0])]; A = vis(); c.rezone([e2[1][0]], a.zone); B = vis(); c.rezone([e2[1][1]], a.zone); D_ = vis(); c.js("document.getElementById('undo').click();document.getElementById('undo').click();C.clear()"); c.settle(15); check(tag + 'shared edge stays for one lot, goes with both, returns', any(A) and B == A and sum(D_) < sum(A) and vis() == A, [A, B, D_, vis()])
check('no page errors', not c.errors, c.errors[:3]); c.close(); done()
