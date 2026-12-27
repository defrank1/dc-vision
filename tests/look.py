"""Light and surfaces panel, sleeping, and unchanged planning numbers. Run: python3 tests/look.py [folder of Round 6.1 to compare numbers with]"""
import functools, http.server, json, os, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
def serve(root):
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=str(root) + '/site')); threading.Thread(target=s.serve_forever, daemon=True).start(); return f'http://127.0.0.1:{s.server_port}/index.html'
here = Path(__file__).resolve().parents[1]; fails = []
def check(n, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + n, info, flush=True); ok or fails.append(n)
NUM = """async()=>{const $=i=>document.getElementById(i),out=[];$('restore').click();rezone.choose(null);
 const L=[];for(const t of rezone.tiles.values())for(const l of t.lots)L.push(l.k);L.sort();
 for(const [z,step] of [['SIX',97],['RA-2',211],['MU-10',307],['D-5',401]]){const k=L.filter((_,i)=>i%step===0).slice(0,40);rezone.sel.clear();k.slice(1).forEach(q=>rezone.sel.add(q));rezone.choose(rezone.lotOf(k[0]),true);$('zone').value=z;rezone.rezone(z);out.push(z,$('tab').innerText,$('why').innerText);
  for(const s of rezone.sites.values())out.push(JSON.stringify([s.lots,s.zone,s.res&&{g:s.res.gfa,u:s.res.homes,h:s.res.height,f:s.res.far,c:s.res.cover,e:s.res.error}]))}
 for(const v of ['agg','all']){const e=document.querySelector(`input[name=built][value=${v}]`);if(e){e.checked=true;await e.onchange({target:e});out.push(v,$('tab').innerText,rezone.sites.size)}} return out}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    def page(url, still=True):
        g = b.new_page(viewport={'width': 1100, 'height': 700}); g.set_default_timeout(300000); g.err = []; g.on('pageerror', lambda e: g.err.append(str(e)))
        g.add_init_script('window.requestAnimationFrame=()=>0' if still else "let hid=false;Object.defineProperty(document,'hidden',{get:()=>hid});window.__hide=v=>{hid=v;document.dispatchEvent(new Event('visibilitychange'))}")
        g.goto(url); g.wait_for_function("window.rezone&&document.getElementById('load').hidden", polling=200); return g
    u = serve(here); g = page(u)
    check('panel starts closed', not g.evaluate("document.getElementById('lookset').open")); check('all six on, clear afternoon, automatic', g.evaluate("Object.values(Look.state.on).every(Boolean)&&Look.state.preset==='day'&&Look.state.quality==='auto'"))
    g.click('#lookset > summary')
    for k in g.evaluate("Object.keys(Look.PRESETS).filter(k=>k!=='night')"): g.select_option('#lk', k); check('preset ' + k, g.evaluate('Look.state.preset') == k)
    g.select_option('#lk', 'day'); g.uncheck('[data-lk=glass]'); check('one switch changes one uniform', g.evaluate("Look.u.q_glass.value===0&&Look.u.q_light.value===1"))
    g.select_option('#lq', 'light'); check('Lighter is one pixel per point, light shader', g.evaluate("rezone.ren.getPixelRatio()===1&&Look.u.lite.value===1"))
    g.reload(); g.wait_for_function("window.rezone&&document.getElementById('load').hidden", polling=200); check('choices are remembered', g.evaluate("!Look.state.on.glass&&Look.state.quality==='light'"))
    g.click('#lookset > summary'); g.click('#loff'); check('Round 6.1 look turns all off', g.evaluate("Object.values(Look.state.on).every(v=>!v)")); g.click('#lon'); g.select_option('#lq', 'auto'); check('All on brings all back', g.evaluate("Object.values(Look.state.on).every(Boolean)"))
    g.evaluate("()=>{const e=document.getElementById('night');e.checked=true;e.onchange({target:e})}"); check('Night darkens the sun', g.evaluate('Look.u.sunC.value.x<.1')); g.evaluate("()=>{const e=document.getElementById('night');e.checked=false;e.onchange({target:e})}"); check('and day returns', g.evaluate('Look.u.sunC.value.x>1'))
    new = g.evaluate(NUM); check('no page errors', not g.err, g.err[:2]); g.close()
    if len(sys.argv) > 1: g = page(serve(sys.argv[1])); old = g.evaluate(NUM); check('planning numbers match Round 6.1', old == new, f'{len(new)} results compared'); g.close()
    g = page(u, False); g.wait_for_function('rezone.asleep', timeout=290000); f = g.evaluate('rezone.frames'); g.wait_for_timeout(4000); check('at rest it draws nothing', g.evaluate('rezone.frames') == f, f'{f} frames so far')
    g.evaluate("rezone.V.yaw+=.2;rezone.redraw()"); g.wait_for_timeout(9000); f2 = g.evaluate('rezone.frames'); check('a change wakes it', f2 > f, f2 - f)
    g.wait_for_function('rezone.asleep'); g.focus('#c'); g.keyboard.down('q'); g.wait_for_timeout(9000); f3 = g.evaluate('rezone.frames'); check('a key wakes it', f3 > f2, f3 - f2); g.keyboard.up('q')
    g.evaluate('__hide(true)'); g.wait_for_timeout(1500); f = g.evaluate('rezone.frames'); g.evaluate("rezone.redraw()"); g.wait_for_timeout(3000); check('a hidden tab draws nothing', g.evaluate('rezone.frames') == f); g.evaluate('__hide(false)'); g.wait_for_timeout(9000); check('showing it again draws', g.evaluate('rezone.frames') > f)
    check('no page errors in the live loop', not g.err, g.err[:2]); b.close()
print('FAILED: ' + ', '.join(fails) if fails else 'Look test passed.'); sys.exit(bool(fails))
