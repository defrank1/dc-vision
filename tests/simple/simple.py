"""Simple mode, end to end, with real clicks: python3 tests/simple/simple.py [folder]. Software drawing, so the times say nothing about a real computer."""
from ui import *
import time; T0 = time.time()
_c, _n = check, note
def check(a, b, c=''): return _c(f'[{time.time()-T0:4.0f}s] ' + a, b, c)
def note(a, b=''): return _n(f'[{time.time()-T0:4.0f}s] ' + a, b)
root = sys.argv[1] if len(sys.argv) > 1 else str(Path(__file__).resolve().parents[2]); D = json.loads((Path(root) / 'site/simple/transit.json').read_text())
def mem(names, miles, cor=()):
    s = set(); r = {.25: 1, .5: 2, 1: 3}[miles]
    for a in [D['metro'][n][i] for n in names for i in range(r)] + [D['corridors'][c] for c in cor]:
        k = 0
        for d in a: k += d; s.add(k)
    return s
g = page(1100, 760, root); g.evaluate("rezone.noAuto=true"); S = lambda: g.evaluate("rezone.simple.state"); res = lambda: g.inner_text('#sres').replace('\n', ' | ')
def wait(t=200): g.wait_for_timeout(500); g.wait_for_function("!rezone.simple.state.busy", timeout=t * 1000); g.wait_for_timeout(300)
def tab(n): g.click(f'[data-tab="{n}"]')
def clear(): g.click('[data-clear]')
def show(): g.click('#sshow'); wait()
def sums(s): return g.evaluate("()=>{const s=rezone.simple.state.result;let h=0,w=0,n=0;for(const k of s.sel){const l=rezone.lotOf(k);if(!l)continue;n++;w+=l.homes}return [n,w]}")
g.wait_for_selector('[data-station]'); check('opens in Simple, Advanced hidden', g.is_visible('#scard') and not g.is_visible('#panel') and not g.is_visible('#bar'))
n = g.locator('#schips [data-station]').count(); want = sum(1 for v in D['metro'].values() if v[0] or v[1]); check('only stations reaching a DC lot at 1/2 mile', n == want, (n, want))
g.fill('#sfind', 'dup'); check('station search', g.locator('#schips [data-station]').count() == 1); g.click('[data-station="Dupont Circle"]'); wait(); check('Dupont, 1/2 mile', S()['area'] == 2282, S()['area']); g.fill('#sfind', '')
show(); a = S(); cam = g.evaluate("JSON.stringify([rezone.V.x,rezone.V.y,rezone.V.d,rezone.V.yaw])"); some = a['result']['sel']; note('Some', res())
g.click('[data-share="All"]'); wait(); b = S(); check('All keeps every earlier lot', set(some) < set(b['result']['sel'])); check('area and camera stay', b['area'] == 2282 and cam == g.evaluate("JSON.stringify([rezone.V.x,rezone.V.y,rezone.V.d,rezone.V.yaw])")); note('All', res())
q = sums(b); check('homes today match the lot records', q[0] < len(b['result']['sel']) or q[1] == b['result']['was'], q)
g.focus('#sbefore'); g.keyboard.down(' '); g.wait_for_timeout(300); check('before: today shown while held', g.evaluate("!rezone.nb.visible")); g.keyboard.up(' '); g.wait_for_timeout(300); check('and back on release', g.evaluate("rezone.nb.visible"))
g.click('#sundo'); wait(); c = S(); check('undo: same lots, share and totals', c['result']['sel'] == some and c['share'] == 'Some' and c['result']['homes'] == a['result']['homes'], res())
g.click('[data-type="large"]'); wait(); L = S(); g.click('[data-type="medium"]'); wait(); check('changing the scale starts again from today', S()['result']['sel'] == some and S()['result']['homes'] == a['result']['homes']); note('Large', L['result']['sel'].__len__())
g.click('[data-station="Farragut North"]'); wait(); u = mem(['Dupont Circle', 'Farragut North'], .5); check('Dupont and Farragut North: no lot counted twice', S()['area'] == len(u) and len(u) < 2282 + len(mem(['Farragut North'], .5)), (S()['area'], len(u)))
for m in (.25, 1, .5): g.click(f'[data-miles="{m}"]'); wait(); check(f'{m} mile', S()['area'] == len(mem(['Dupont Circle', 'Farragut North'], m)), S()['area'])
clear(); check('Clear', S()['area'] == 0 and g.is_disabled('#sshow')); tab('corridors'); check('two groups, named', g.eval_on_selector_all('#schips h3', 'e=>e.map(x=>x.textContent)') == ['moveDC streets', 'WMATA routes'])
g.fill('#sfind', '14th St NW'); g.click('[data-corridor="moveDC · 14th St NW"]'); wait(); check('14th St NW', S()['area'] == len(mem([], .5, ['moveDC · 14th St NW'])), S()['area']); show(); note('14th St NW, Medium, Some', res()); x = S(); check('all of it was checked, loaded on the map or not', x['result']['ok'] + sum(x['result']['why'].values()) == x['area'], g.evaluate("rezone.simpleMap.count()"))
P = g.evaluate("JSON.stringify([rezone.V.x,rezone.V.y,rezone.V.d])"); g.evaluate("(()=>{const V=rezone.V;V.x+=6000;V.y-=4000;V.d=900;rezone.redraw()})()"); g.wait_for_timeout(6000); g.evaluate("p=>{const V=rezone.V,q=JSON.parse(p);V.x=q[0];V.y=q[1];V.d=q[2];rezone.redraw()}", P); g.wait_for_timeout(4000); settle(g, 60); check('pan away and back: same changes', S()['result']['sel'] == x['result']['sel'] and g.evaluate("rezone.simpleMap.count().changed") == len(x['result']['sel']))
clear(); tab('metro'); t0 = time.time(); g.click('[data-all="metro"]'); wait(400); check('Select all stations', S()['area'] == len(mem(D['metro'], .5)), S()['area']); show(); wait(600); x = S(); note('every station, Medium, Some', f'{res()} in {time.time() - t0:.0f} s here'); check('complete: every lot answered', x['result']['ok'] + sum(x['result']['why'].values()) == x['area'] and not x['message'])
g.click('[data-clear="metro"]'); g.click('[data-station="Farragut West"]'); wait(); g.click('[data-group="mix"]'); g.click('[data-type="regional"]'); g.click('[data-share="All"]'); wait(); show(); note('Farragut West, Regional Center, All', res()); clear()
tab('draw'); check('Draw asks for a box', S()['area'] == 0 and g.evaluate("rezone.simpleMap.drawing")); g.evaluate("(()=>{const V=rezone.V,o=Stage.X.origin();V.x=398100-o[0];V.y=141540-o[1];V.d=600;V.pitch=.9;V.yaw=0;rezone.redraw()})()"); g.wait_for_timeout(2500); g.mouse.move(560, 250); g.mouse.down(); g.mouse.move(700, 350); g.mouse.move(860, 480); g.mouse.up(); wait(); n1 = S()['area']; check('Draw selects lots', n1 > 20, n1); g.click('[data-group="res"]'); g.click('[data-type="moderate"]'); wait(); show(); note('drawn box in Petworth, Moderate, All', res()); clear()
tab('parcels'); k = g.evaluate("(()=>{for(const t of rezone.tiles.values())for(const l of t.lots){const r=l.ring;if(l.adr&&/Row/.test(l.use)&&!(l.fl&7)&&Math.hypot(r[0][0]-rezone.V.x,r[0][1]-rezone.V.y)<150){const v=new THREE.Vector3(r.reduce((s,p)=>s+p[0]/r.length,0),6,-r.reduce((s,p)=>s+p[1]/r.length,0)).project(rezone.cam);return [l.k,(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]}}})()"); g.mouse.click(k[1], k[2]); wait(); check('one click, one lot', S()['area'] == 1, S()['lots']); show(); note('single lot', res()); g.mouse.click(k[1], k[2]); wait(); check('click again removes it', S()['area'] == 0)
g.click('#sapp'); check('appendix opens with its table', g.is_visible('#sdlg') and g.locator('#sdlg table').count() >= 1); g.keyboard.press('Escape'); check('and closes with Escape', not g.is_visible('#sdlg'))
g.focus('[data-share][aria-checked=true]'); g.keyboard.press('ArrowLeft'); check('arrow keys move the share', S()['share'] == 'Most' and g.evaluate("document.activeElement.dataset.share") == 'Most')
g.click('#sreset'); check('Reset clears Simple', S()['area'] == 0 and S()['undo'] == 0 and g.evaluate("rezone.simpleMap.count().changed") == 0)
g.set_viewport_size({'width': 390, 'height': 780}); g.wait_for_timeout(800); tab('metro'); r = g.evaluate("(()=>{const b=document.getElementById('scard').getBoundingClientRect(),q=document.getElementById('sshow').getBoundingClientRect();return [b.left,b.right,b.top,q.bottom,document.documentElement.scrollWidth]})()"); check('phone width: card fits, button on screen', r[0] >= 0 and r[1] <= 390 and r[2] > 250 and r[3] <= 780 and r[4] <= 390, r); g.screenshot(path='/tmp/phone.png'); g.set_viewport_size({'width': 1100, 'height': 760})
# Advanced keeps its own changes
g.click('#sadv'); g.wait_for_function("!rezone.simple&&rezone.sites.size>0", timeout=200000); A = "()=>JSON.stringify([rezone.plans.snapshot(),[...rezone.sites].map(([k,s])=>[k,s.zone,s.res.homes,Math.round(s.res.gfa)]).sort(),[...rezone.sel].sort(),document.getElementById('tot').textContent])"; one = g.evaluate(A); note('Advanced', g.inner_text('#tot'))
g.click('#simplego'); g.wait_for_timeout(500); g.click('[data-station="Dupont Circle"]') if g.locator('#schips [data-station="Dupont Circle"]').count() else None; wait(); show(); g.click('#sreset'); g.click('#sadv'); g.wait_for_timeout(1500); check('Advanced is untouched by Simple', g.evaluate(A) == one); check('no page errors', not g.err, g.err[:4]); close(g); done()
