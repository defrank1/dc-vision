"""Round 9.3: the two examples drawn by hand (32nd Street and 1st Street SE). The 3D picture itself is not drawn here; everything else is real.
  python3 tests/simple/rowhouses.py [w h]"""
import json, sys
from ui import *
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (1440, 900)
STUB = "()=>{const r=rezone.ren;if(!r.real){r.real=r.render;r.render=()=>{}}}"; bad = []
def ok(n, v, more=''): print('PASS' if v else 'FAIL', n, more, flush=True); bad.extend([] if v else [n])
def calm(): g.wait_for_timeout(200); g.wait_for_function('!Examples.busy()&&!rezone.simple.state.busy', timeout=120000)
def click(s): g.evaluate('s=>document.querySelector(s).click()', s)
def pick(k, v): g.evaluate("([k,v])=>{const s=document.querySelector(`#sexp [data-pick=${k}]`);s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}))}", [k, v])
STATE = "()=>{const s=rezone.simple.state;return JSON.stringify([[...s.stations],s.miles,s.lots,s.type,s.share,s.respect,s.shown,s.undo,s.result&&[s.result.homes,s.result.was,s.result.sel.length],rezone.V.x,rezone.V.y,rezone.V.d,rezone.V.pitch,rezone.V.yaw,Look.state.preset])}"
KEPT = "()=>{let n=0;for(const t of rezone.tiles.values())for(const q of t.near&&t.near.T||[])if(q.keep)n++;return n}"
g = page(W, H); g.evaluate(STUB); g.wait_for_function('!!rezone.far&&!!document.querySelector("[data-station]")')
ok('nothing about these two is loaded at the start', g.evaluate('!window.RH&&Examples.plan===null'))   # an ordinary rowhouse may load the drawing later: Round 9.4
g.evaluate("""()=>{document.querySelector('[data-station="Petworth"],[data-station^="Georgia Ave"]').click()}"""); g.wait_for_timeout(500); click('#sshow'); g.wait_for_function('rezone.simple.state.shown&&!!rezone.simple.state.result&&!rezone.simple.state.busy'); g.wait_for_timeout(1500); before = g.evaluate(STATE)
g.evaluate("location.hash='#example=32nd-street'"); g.wait_for_function('Examples.state.id==="32nd-street"'); calm(); r = g.evaluate('Examples.state'); text = g.inner_text('#sexp')
ok('32nd Street: 7 homes to 30 on seven lots', [r['result']['was'], r['result']['homes']] == [7, 30] and not r['note'] and g.evaluate("Examples.LIST.find(e=>e.id==='32nd-street').lots.every(k=>rezone.sites.has(k))&&rezone.sites.size===7"), r['result'])
ok('  it says the lot lines are redrawn, before anything is opened', 'lot lines redrawn' in text.lower() or 'lot lines are redrawn' in text.lower()); ok('  no other lot is drawn, and no engine building stands there', g.evaluate('[...rezone.sites.values()].every(s=>!!s.rh)'))
SEEN = "()=>{const e=document.querySelector('#sexp .exz'),r=e&&e.getBoundingClientRect(),c=document.getElementById('scard').getBoundingClientRect();return !!r&&r.height>8&&r.top>=c.top&&r.bottom<=Math.min(c.bottom,innerHeight)&&e.textContent}"
def law(n, words, sheet):
    t = g.evaluate(SEEN); ok(f'{n}: the caution is in view, with nothing opened', t and words in t and 'Current zoning may not allow this' in t and not g.evaluate("document.querySelector('#sexp details').open") and 'compliant' not in g.evaluate("document.querySelector('#sexp').textContent"), t)
    click('#sapp'); t = g.evaluate("document.getElementById('sdlg').innerText"); click('#sdlg [data-x]'); ok('  the Appendix gives the drawing and not the engine\'s answer', all(w in t for w in sheet) and 'did not work it out' in t and 'Eligible lots' not in t and 'What was drawn' not in t, [w for w in sheet if w not in t])
    c = g.evaluate("async()=>{const T=[],f=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t,x,y){const w=this.measureText(t).width;T.push([t,this.textAlign==='right'?x-w:x,this.textAlign==='right'?x:x+w,y]);return f.apply(this,arguments)};const o=[];for(const s of [[1920,1080],[1280,720]]){T.length=0;await Examples.shoot({size:s});o.push([s[0],...T.slice()])}CanvasRenderingContext2D.prototype.fillText=f;return o}")
    ok('  so do saved pictures, wide and narrow, with room for both texts', all(len(q) == 3 and 'Current zoning may not allow this' in q[1][0] and q[1][1] >= 0 and q[2][2] <= q[0] and (q[1][3] != q[2][3] or q[1][2] < q[2][1]) for q in c), c)
law('32nd Street', 'Lot lines are redrawn', ['30', '4 sixplexes and 6 rowhouses'])
click('[data-today="1"]'); a = g.evaluate('rezone.nb.visible'); click('[data-today="0"]'); ok('  Today and back', a is False and g.evaluate('rezone.nb.visible')); ok('  trees clear of the new buildings stay', g.evaluate(KEPT) > 0, g.evaluate(KEPT))
g.evaluate("location.hash='#example=1st-street'"); g.wait_for_function('Examples.state.id==="1st-street"'); calm(); r = g.evaluate('Examples.state'); ok('1st Street: 2 homes to 6 on two lots, in morning light', [r['result']['was'], r['result']['homes']] == [2, 6] and g.evaluate('Look.state.preset') == 'morning', r['result'])
law('1st Street', 'Two lots are joined', ['1 sixplex'])
g.evaluate("Look.quality('high')"); kept = g.evaluate("Object.values(localStorage).map(v=>{try{return JSON.parse(v)}catch(e){}}).find(v=>v&&v.preset&&v.quality)"); ok('  another setting saved here keeps the visitor\'s own light', kept and kept['preset'] == 'day' and kept['quality'] == 'high' and g.evaluate("Look.state.preset") == 'morning', kept); g.evaluate("Look.quality('auto')")
g.evaluate("async()=>{window.back_=await rezone.simple.scene(()=>{})}"); m = g.evaluate("rezone.simpleMap.count().changed"); g.evaluate("async()=>{await back_()}"); ok('  the speed check gets its own scene, and the example comes back', m > 500 and g.evaluate("rezone.simpleMap.count().changed") == g.evaluate("Examples.plan.size"), m)
n = 0
for f, _ in g.evaluate('Examples.FINISH'):
    pick('finish', f); calm(); roofs = g.evaluate("[...document.querySelectorAll('#sexp [data-pick=roof] option')].map(o=>o.value)")
    for q in roofs[-1:]:
        pick('roof', q); calm(); s = g.evaluate("[Examples.state.pick,Examples.state.result.homes,[...rezone.sites.values()].filter(s=>s.res.fps.length)[0].rh.b[0].o.pal]"); n += s == [[f, q], 6, f]
    if f in ('bronze', 'redBronze', 'redGlaze', 'copper') and roofs != ['flat']: ok(f'{f} is offered a roof other than flat', False)
ok('every finish draws, with its furthest roof', n == 19, n); ok('  the link names both', g.evaluate('location.hash') == '#example=1st-street&finish=forest&roof=point', g.evaluate('location.hash'))
g.evaluate("location.hash='#example=1st-street&finish=copper&roof=point'"); g.wait_for_function("Examples.state.pick&&Examples.state.pick[0]==='copper'"); calm(); ok('  a link to a pointed copper roof gives the flat one', g.evaluate('Examples.state.pick') == ['copper', 'flat'])
g.evaluate("location.hash='#example=chevy-chase'"); g.wait_for_function('Examples.state.id==="chevy-chase"'); calm(); ok('on to an ordinary example: its own building, light and trees', g.evaluate("Examples.study.join()==='V01,0'&&rezone.sites.size===1&&Look.state.preset!=='morning'&&Examples.plan===null") and g.evaluate(KEPT) == 0 and g.evaluate('rezone.simple.state.result.homes') == 6)
g.evaluate("location.hash='#example=1st-street'"); g.wait_for_function('Examples.state.id==="1st-street"'); calm()
ok('no step waited until its limit', g.evaluate('Examples.waited.every(w=>w[2])'), g.evaluate('JSON.stringify(Examples.waited.filter(w=>!w[2]))')); click('[data-x=exit]'); g.wait_for_function('!Examples.state.held'); g.wait_for_timeout(1500); after = g.evaluate(STATE); ok('leaving puts back the scenario, camera and light', after == before, '' if after == before else before + ' NOW ' + after); ok('  and the trees', g.evaluate(KEPT) == 0); ok('no errors', not g.err, g.err[:3]); close(g)
g = page(W, H, before="const f0=fetch;window.fetch=(u,...a)=>/designs\\//.test(u)?Promise.reject(Error('blocked')):f0(u,...a)", hash='#example=32nd-street'); g.evaluate(STUB); g.wait_for_function('Examples.state.id==="32nd-street"'); calm(); ok('if the files do not load, it says so and draws nothing', 'did not load' in g.evaluate('Examples.state.note') and g.evaluate('rezone.sites.size') == 0, g.evaluate('Examples.state.note')); close(g)
print('All passed.' if not bad else f'{len(bad)} failed: {bad}'); sys.exit(bool(bad))
