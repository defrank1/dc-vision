"""Rowhouses that fill their lots, on the real page (site/designs/lotfill.js). The 3D picture itself is not drawn; everything else is real.
  python3 tests/simple/lotfill.py [w h]"""
import sys
from ui import *
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (1440, 900)
STUB = "()=>{const r=rezone.ren;if(!r.real){r.real=r.render;r.render=()=>{}}}"; bad = []
ROWS = "()=>{const S=[...rezone.sites.values()],R=S.filter(s=>s.pc&&s.pc[0]&&s.pc[0].q.rh);return {sites:S.length,rows:R.length,homes:S.reduce((a,s)=>a+s.res.homes,0),kept:R.every(s=>s.pc.length===s.res.fps.length)}}"
def ok(n, v, more=''): print('PASS' if v else 'FAIL', n, more, flush=True); bad.extend([] if v else [n])
def click(s): g.evaluate('s=>document.querySelector(s).click()', s)
def calm(): g.wait_for_timeout(300); g.wait_for_function('!rezone.simple.state.busy&&!rezone.simpleMap.busy()&&!Examples.busy()', timeout=120000, polling=200)
def show(kind): click(f'[data-type={kind}]'); g.wait_for_function("!document.getElementById('sshow').disabled", polling=200); click('#sshow'); g.wait_for_function('rezone.simple.state.shown&&!!rezone.simple.state.result&&!rezone.simple.state.busy', timeout=120000, polling=200); calm(); return g.evaluate('rezone.simple.state.result.homes')
def near(): g.evaluate("()=>{const o=Stage.X.origin();Object.assign(rezone.V,{x:401226-o[0],y:140671-o[1],d:170,pitch:.7,st:null});rezone.redraw()}"); g.wait_for_timeout(700); calm()   # the 1400 block of Newton Street NE: fronts are drawn only close by
def start(before=''):
    global g; g = page(W, H, before=before); g.evaluate(STUB); g.wait_for_function('!!rezone.far&&!!document.querySelector("[data-station]")', polling=200); click('[data-station^="Brookland"]')
start(); ok('nothing about it is loaded at the start', g.evaluate('!window.LotFill&&!window.RH')); g.evaluate("()=>{window.SEEN=[];setInterval(()=>{for(const s of rezone.sites.values())if(s.pc&&s.pc[0]&&['RF-1','R-3'].includes(s.zone)&&s.res.homes>1)SEEN.push(!!s.pc[0].q.rh)},40)}")
homes = show('small'); near(); g.wait_for_function('!!window.LotFill', timeout=60000, polling=200); g.wait_for_timeout(1500); calm(); r = g.evaluate(ROWS); ok('Small near Brookland: rowhouses fill their lots', r['rows'] > 20 and r['kept'], r)
ok('  they come first time, with no older fronts before them', g.evaluate('SEEN.length>50&&SEEN.filter(v=>v).length/SEEN.length>.7'), g.evaluate('[SEEN.length,SEEN.filter(v=>v).length]')); ok('  the total is still the engine\'s', g.evaluate('rezone.simple.state.result.homes') == homes, homes); one = g.evaluate("()=>JSON.stringify([...rezone.sites.values()].filter(s=>s.pc&&s.pc[0]&&s.pc[0].q.rh).map(s=>[s.lots[0],s.pc.map(p=>[p.q.u,p.q.rh.o.pal])]).sort((a,b)=>a[0]-b[0]))")
show('medium'); show('small'); near(); ok('  the same houses and colors after another scale and back', g.evaluate("()=>JSON.stringify([...rezone.sites.values()].filter(s=>s.pc&&s.pc[0]&&s.pc[0].q.rh).map(s=>[s.lots[0],s.pc.map(p=>[p.q.u,p.q.rh.o.pal])]).sort((a,b)=>a[0]-b[0]))") == one)
g.evaluate("location.hash='#example=chevy-chase'"); g.wait_for_function('Examples.state.id==="chevy-chase"', polling=200); calm(); ok('an ordinary example keeps its own building', g.evaluate("[...rezone.sites.values()].every(s=>!(s.pc&&s.pc[0]&&s.pc[0].q.rh))") and g.evaluate('Examples.study.join()') == 'V01,0')
click('[data-x=exit]'); g.wait_for_function('!Examples.state.held', polling=200); near(); r = g.evaluate(ROWS); ok('  and leaving it brings the rowhouses back', r['rows'] > 20, r)
click('#sadv'); g.wait_for_function('!rezone.simple&&rezone.sites.size>0', timeout=120000, polling=200); g.evaluate("()=>{const o=Stage.X.origin();Object.assign(rezone.V,{x:401226-o[0],y:140671-o[1],d:170,pitch:.7,st:null});rezone.redraw()}"); g.wait_for_timeout(2500)
n = g.evaluate("""()=>{const o=Stage.X.origin(),x=401226-o[0],y=140671-o[1];rezone.sel.clear();let n=0;for(const t of rezone.tiles.values())for(const l of t.lots||[]){if(!l||!/^14\\d\\d NEWTON/.test(l.adr||''))continue;rezone.sel.add(l.k);n++}return n}""")
pick = lambda i, v: g.evaluate("([i,v])=>{const s=document.getElementById(i);s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}))}", [i, v])
ROW = "()=>{const S=[...rezone.sites.values()].filter(s=>rezone.sel.has(s.lots[0]));return [S.length,S.filter(s=>s.pc&&s.pc[0]&&s.pc[0].q.rh).length,S.reduce((a,s)=>a+s.res.homes,0)]}"
pick('zone', 'RF-1'); g.wait_for_timeout(2500); a = g.evaluate(ROW); ok('Advanced: lots rezoned to RF-1 fill too', n > 8 and a[1] > 4, [n, a])
st = g.evaluate("[...document.querySelectorAll('#style option')].map(o=>o.value).filter(Boolean)"); pick('style', st[0]); g.wait_for_timeout(1500); b = g.evaluate(ROW); ok('  choosing a style there gives that style instead, with the same homes', b[1] == 0 and b[2] == a[2], [st[0], b]); pick('style', ''); g.wait_for_timeout(1500); ok('  and choosing none brings them back', g.evaluate(ROW) == a, g.evaluate(ROW))
g.evaluate("()=>{const k=[...rezone.sites.values()].find(s=>s.pc&&s.pc[0]&&s.pc[0].q.rh).lots[0];rezone.sel.clear();rezone.sel.add(k)}"); pick('zone', 'RF-1'); g.wait_for_timeout(1200); ok('  one lot alone: the panel names it', 'Rowhouse that fills its lot' in g.evaluate("document.getElementById('style').options[0].text"), g.evaluate("document.getElementById('style').options[0].text+' / '+document.getElementById('col').options[0].text"))
ok('no page errors', not g.err, g.err[:4]); close(g)
start("const f0=fetch;window.fetch=(u,...a)=>/designs\\//.test(u)?Promise.reject(Error('blocked')):f0(u,...a)"); b = show('small'); near(); r = g.evaluate(ROWS); ok('if the files do not load, the older fronts stay and the total is the same', b == homes and r['rows'] == 0 and r['sites'] > 100, [b, r]); close(g)
print('All passed.' if not bad else f'{len(bad)} failed: {bad}'); sys.exit(bool(bad))
