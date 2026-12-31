"""Rounds 8 and 9: the four worked examples and their ten buildings. The 3D picture itself is not drawn here (that is slow without a graphics card); everything else is real.
  python3 tests/simple/examples.py [w h]"""
import json, sys, time
from ui import *
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (1440, 900)
STUB = "()=>{const r=rezone.ren;if(!r.real){r.real=r.render;r.render=()=>{}}}"
# In place before the first frame. Otherwise the first few are drawn in software, and on a slow computer the graphics side can be over a minute behind while no frame arrives.
EARLY = "{const n=setInterval(()=>{if(window.rezone&&rezone.ren){clearInterval(n);(" + STUB + ")()}},2)};"
page_ = page
def page(*a, before='', **k): return page_(*a, before=EARLY + before, **k)
bad = []
def ok(name, v, more=''):
    print('PASS' if v else 'FAIL', name, more, flush=True); bad.extend([] if v else [name])
WHY = """()=>{const r=rezone,L=performance.getEntriesByType('resource').map(q=>[q.name.split('/').slice(-2).join('/'),Math.round(q.duration),Math.round(q.responseEnd)]);return JSON.stringify({page_ms:Math.round(performance.now()),frames:r.frames,example:Examples.state,busy:Examples.busy(),waited:Examples.waited,simple:[r.simple&&r.simple.state.busy,r.simple&&r.simple.state.message],map:[r.simpleMap.busy(),r.simpleMap.count()],near:r.N.busy(true),fronts:Street.busy(),detail:!!(window.Detail&&Detail.busy()),tiles:r.loadingTiles,light:!!(window.Probe&&Probe.busy()),slowest:L.sort((a,b)=>b[1]-a[1]).slice(0,4),last:L.sort((a,b)=>b[2]-a[2]).slice(0,3)})}"""
def wait(g, js, s=120):
    """Same limit as before. If it is reached, say what the page was still doing, then fail."""
    try: g.wait_for_function(js, timeout=s * 1000, polling=200)   # by the clock: the usual way asks once per drawn frame, so it goes deaf when none are drawn
    except Exception: print('FAIL waited', s, 's for', js, g.evaluate(WHY), g.err[:3], flush=True); raise
WANT = {'chevy-chase': (1, 6, 3), 'capitol-hill': (2, 5, 4), 'dupont-circle': (16, 31, 5), 'wisconsin-avenue': (0, 69, 6)}
g = page(W, H); g.evaluate(STUB); wait(g, '!!rezone.far&&!!document.querySelector("[data-station]")')
req = []; g.on('request', lambda r: req.append(r.url)); ok('nothing about examples is loaded or shown at the start', g.evaluate('!Examples.on&&!Examples.state.held') and g.locator('#sexp button').count() == 1)
CAM = "JSON.stringify([rezone.V.x,rezone.V.y,rezone.V.d,rezone.V.pitch,rezone.V.yaw,rezone.V.st])"
def st(): return g.evaluate("""()=>{const s=rezone.simple.state;return JSON.stringify([[...s.stations],s.miles,s.lots,s.drawn,s.type,s.share,s.respect,s.shown,s.undo,s.result&&[s.result.homes,s.result.was,s.result.sel.length],rezone.simple.bright,location.hash,rezone.simpleMap.origin&&1,[...document.querySelectorAll('#stabs [aria-checked=true]')].map(b=>b.dataset.tab).join()])}""")
def calm(): wait(g, '!Examples.busy()&&!rezone.simple.state.busy'); g.wait_for_timeout(300)
def click(sel): g.evaluate("s=>document.querySelector(s).click()", sel)
# 1. a scenario of one's own, then all four twice, then out
g.evaluate("()=>{document.querySelector('[data-station=\"Petworth\"],[data-station^=\"Georgia Ave\"]').click()}"); g.wait_for_timeout(500); click('#sshow'); wait(g, 'rezone.simple.state.shown&&!!rezone.simple.state.result&&!rezone.simple.state.busy'); click('#smark'); g.wait_for_timeout(1500)
g.evaluate("()=>{Object.assign(rezone.V,{x:rezone.V.x+40,y:rezone.V.y-25,d:512,pitch:.61,yaw:.4});rezone.redraw()}"); g.wait_for_timeout(1500)
before, cam, mem = st(), g.evaluate(CAM), []
for lap in range(2):
    for i, (was, new, fl) in WANT.items():
        click('#sexp [data-x=list]') if g.locator('#sexp [data-ex]').count() == 0 else None; click(f'#sexp [data-ex="{i}"]'); wait(g, f'Examples.state.id==="{i}"'); calm(); r = g.evaluate('rezone.simple.state.result'); s = g.evaluate('Examples.state')
        ok(f'{i} lap {lap + 1}: {was} to {new} homes, {fl} floors, one lot, preservation on', (r['was'], r['homes'], r['tall'], len(r['sel'])) == (was, new, fl, 1) and r['respect'] and not s['note'], g.inner_text('#sexp .exn').replace('\n', ' | '))
        ok('  its own front is used, no tint', g.evaluate("""()=>{const e=Examples.LIST.find(q=>q.id===Examples.state.id),s=rezone.sites.get(e.lot);return !!s&&Examples.front(s)[0]===Examples.OF[e.id][0].id&&Simple.tint(rezone.V)===0}""")); 
        mem.append(g.evaluate('[rezone.nb.children.length,rezone.sites.size,rezone.ren.info.memory.geometries]'))
        if lap: continue
        c0 = g.evaluate(CAM); click('[data-today="1"]'); a = g.evaluate('[rezone.peek,rezone.nb.visible,Examples.state.today]'); c1 = g.evaluate(CAM); h1 = g.evaluate('location.hash'); click('[data-today="0"]'); b = g.evaluate('[rezone.peek,rezone.nb.visible,Examples.state.today]'); ok('  Today and back, same camera', a == [True, False, True] and b == [False, True, False] and c0 == c1 == g.evaluate(CAM) and h1 == f'#example={i}&today', h1)
        for k in range(20 if i == 'chevy-chase' else 2):
            g.evaluate("()=>{const b=document.querySelector('[data-x=hold]');b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:5}))}"); x = g.evaluate('rezone.peek'); g.evaluate("()=>{const b=document.querySelector('[data-x=hold]');b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:5}))}"); y = g.evaluate('rezone.peek')
            if not x or y: break
        ok('  Hold for before, pressed again and again', x and not y)
        click('[data-view=sidewalk]'); g.wait_for_timeout(700); m = g.evaluate('Examples.state'); click('[data-x=skip]'); e = g.evaluate('Examples.state'); w = g.evaluate("Examples.LIST.find(q=>q.id===Examples.state.id).walk"); ok('  the move runs, and Skip lands exactly on the sidewalk view', m['moving'] and not e['moving'] and [e['cam'][q] for q in ('a', 'b', 'eye', 'ta', 'th', 'ti', 'fov')] == w and 'view=sidewalk' in g.evaluate('location.hash'))
        p = g.evaluate("""async()=>{const s=rezone.ren.getSize(new THREE.Vector2()),q=rezone.ren.getPixelRatio(),c=await Examples.shoot(),t=rezone.ren.getSize(new THREE.Vector2());return [c.width,c.height,s.x===t.x&&s.y===t.y&&q===rezone.ren.getPixelRatio(),Contact.active]}"""); ok('  picture is 1920 by 1080 and the canvas goes back', p[:3] == [1920, 1080, True], p)
ok('no opening and no switch waited until its limit', g.evaluate('Examples.waited.length>0&&Examples.waited.every(w=>w[2])'), g.evaluate('JSON.stringify({limit:Examples.waited.filter(w=>!w[2]),longest_ms:Math.max(...Examples.waited.map(w=>w[1])),without_a_frame_ms:Math.max(...Examples.waited.map(w=>w[4]))})')); click('[data-x=exit]'); wait(g, '!Examples.state.held'); g.wait_for_timeout(1500); ok('after eight openings the earlier scenario is back', st() == before, '' if st() == before else before + ' ' + st()); ok('and the camera, exactly', g.evaluate(CAM) == cam, g.evaluate(CAM) + cam if g.evaluate(CAM) != cam else ''); ok('no custom front is left on', g.evaluate('!Examples.on&&Examples.front({lots:[1400037]})===null')); ok('one lot drawn each time, nothing piles up', all(m[1] == 1 for m in mem) and max(m[0] for m in mem) <= 4 and mem[-1][2] <= mem[3][2] * 1.35, mem)
click('#sundo'); g.wait_for_timeout(1500); ok('Undo still works', g.evaluate('rezone.simple.state.shown') is False)
# 2. links: straight in, refreshed, by moving between them, and from Advanced
close(g)
for i in WANT:
    g = page(W, H, hash=f'#example={i}&view=sidewalk'); g.evaluate(STUB); wait(g, f'Examples.state.id==="{i}"'); calm(); ok(f'link opens {i}', g.evaluate('Examples.state.view') == 'sidewalk' and g.evaluate('rezone.simple.state.result.homes') == WANT[i][1])
    if i == 'chevy-chase': g.evaluate("location.hash='#example=dupont-circle'"); wait(g, 'Examples.state.id==="dupont-circle"'); calm(); ok('changing the address moves to another example', True); click('[data-x=exit]'); wait(g, '!Examples.state.held'); ok('leaving clears the link', 'example' not in g.evaluate('location.href'))
    if g.err: ok('no errors', False, g.err[:3])
    close(g)
g = page(W, H, hash='#advanced'); g.evaluate(STUB); wait(g, 'rezone.sites.size>0'); g.wait_for_timeout(1500); A = "JSON.stringify([[...rezone.sites].map(([k,s])=>[k,s.zone,s.res&&s.res.homes]),[...rezone.sel],rezone.V])"; a0 = g.evaluate(A); ok('#advanced still opens Advanced', not g.evaluate("document.body.classList.contains('simple')"))
g.evaluate("location.hash='#example=capitol-hill'"); wait(g, 'Examples.state.id==="capitol-hill"'); calm(); click('[data-x=exit]'); wait(g, "!Examples.state.held&&!document.body.classList.contains('simple')"); g.wait_for_timeout(1500); ok('work in Advanced is as it was', g.evaluate(A) == a0, '' if g.evaluate(A) == a0 else g.evaluate(A)[:300] + ' WAS ' + a0[:300]); ok('no errors', not g.err, g.err[:3]); close(g)
# 3. the ten buildings: same numbers for all, links that hold, the map's own drawing back afterwards, and the older front if the files do not arrive
ALL = {'chevy-chase': 'garden-villa carved-house corner-rooms', 'capitol-hill': 'bronze-bay folded-front', 'dupont-circle': 'the-shelf garden-court', 'wisconsin-avenue': 'the-wave twin-frontages metropolitan-frame'}
g = page(W, H); g.evaluate(STUB); wait(g, '!!rezone.far&&!!document.querySelector("[data-station]")'); own = g.evaluate("window.K0=rezone.useKit(null),rezone.useKit(K0),!!window.Studies"); ok('no building file is loaded at the start', not own)
for i, L in ALL.items():
    g.evaluate("i=>{location.hash='#example='+i}", i); wait(g, f'Examples.state.id==="{i}"'); calm(); ok(f'{i} offers its buildings', g.evaluate("Examples.OF[Examples.state.id].map(d=>d.slug).join(' ')") == L and g.locator('#sexp [data-pick=building] option').count() == len(L.split()))
    for d in g.evaluate("Examples.OF[Examples.state.id].map(d=>[d.id,d.slug,d.pal])"):
        for n, v in enumerate(d[2]):
            g.evaluate("([q,v])=>{for(const [k,x] of [['building',q],['material',v]]){const s=document.querySelector(`#sexp [data-pick=${k}]`);if(s.value!==String(x)){s.value=x;s.dispatchEvent(new Event('change',{bubbles:true}))}}}", [d[0], v]); calm(); r = g.evaluate("[rezone.simple.state.result.was,rezone.simple.state.result.homes,rezone.simple.state.result.tall,Examples.study.join(),Studies.frame.id,location.hash,Studies.D[Examples.study[0]].site]"); ok(f'  {d[1]}, material {n + 1}: drawn, numbers unchanged', r[:3] == list(WANT[i]) and r[3] == f'{d[0]},{v}' and r[4] == d[0] and (f'material={n + 1}' in r[5]) == (n > 0) and r[6] == i, r)
g.evaluate("location.hash='#example=chevy-chase&building=corner-rooms&material=2'"); wait(g, 'Examples.study&&Examples.study.join()==="V03,1"'); calm(); g.evaluate("location.hash='#example=chevy-chase'"); wait(g, 'Examples.study&&Examples.study.join()==="V01,0"'); calm(); ok('a link names a building and a material, and a plain link opens the first', g.evaluate('Studies.frame.id') == 'V01')
ok('no opening and no switch waited until its limit', g.evaluate('Examples.waited.length>0&&Examples.waited.every(w=>w[2])'), g.evaluate('JSON.stringify({limit:Examples.waited.filter(w=>!w[2]),longest_ms:Math.max(...Examples.waited.map(w=>w[1])),without_a_frame_ms:Math.max(...Examples.waited.map(w=>w[4]))})')); click('[data-x=exit]'); wait(g, '!Examples.state.held'); g.wait_for_timeout(800); ok('leaving puts back the material the map had', g.evaluate("(()=>{const m=rezone.useKit(null);rezone.useKit(m);return Examples.study===null&&(!m||!m.fragmentShader.includes('home91'))})()")); ok('no errors', not g.err, g.err[:3]); close(g)
g = page(W, H, before="const f0=fetch;window.fetch=(u,...a)=>/designs\\//.test(u)?Promise.reject(Error('blocked')):f0(u,...a)", hash='#example=dupont-circle'); g.evaluate(STUB); wait(g, 'Examples.state.id==="dupont-circle"'); calm(); ok('if the buildings do not load, the Round 8 front is drawn', g.evaluate("(()=>{const e=Examples.LIST.find(q=>q.id==='dupont-circle');return Examples.study===null&&Examples.front(rezone.sites.get(e.lot))[0]==='avenue'&&rezone.simple.state.result.homes===31&&!document.querySelector('#sexp [data-pick]')})()")); close(g)
print('All passed.' if not bad else f'{len(bad)} failed: {bad}'); sys.exit(bool(bad))
