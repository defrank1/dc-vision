"""The things people do most, tried once in a real browser: python3 tests/core_use.py      (needs only Playwright)
Before in both modes really brings back today and then the same proposal; preservation starts on; every example link opens its scene, new homes and today; a phone-width page keeps its buttons.
Drawing is turned off, so this says nothing about how anything looks or how fast it is."""
import functools, http.server, pathlib, sys, threading
from playwright.sync_api import sync_playwright
SITE = pathlib.Path(__file__).resolve().parents[1] / 'site'; bad = []
def check(n, v, x=''): print('PASS' if v else 'FAIL', n, x, flush=True); v or bad.append(n)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class S(http.server.ThreadingHTTPServer):
    def handle_error(self, *a): pass   # the browser drops downloads when a page is left
s = S(('127.0.0.1', 0), functools.partial(H, directory=str(SITE))); threading.Thread(target=s.serve_forever, daemon=True).start(); url = f'http://127.0.0.1:{s.server_port}/'
EXAMPLES = {'chevy-chase': (1, 6), 'capitol-hill': (2, 5), 'dupont-circle': (16, 31), 'wisconsin-avenue': (0, 69)}   # homes today and new, version round-8
# what the map holds: is today showing, are the new buildings on, which lots have a proposal, and how many of today's buildings on those lots are hidden.
# b.up: the street layer has a closer drawing of that building ready to stand in. It can arrive while Before is held, so then the building is showing, not missing
STATE = "()=>{const L=new Set([...rezone.sites.values()].flatMap(s=>s.lots));let off=0,all=0,missing=0;for(const t of rezone.tiles.values())for(const b of t.b){const l=b.lot>=0&&t.lots[b.lot];if(!l||!L.has(l.k))continue;all++;if(b.det?b.doff:b.off){off++;if(!b.up)missing++}}return {today:rezone.peek,shown:rezone.nb.visible,off,all,missing,lots:JSON.stringify([...rezone.sites].map(([k,s])=>[k,s.zone,s.res&&s.res.homes]).sort((a,b)=>a[0]-b[0]))}}"
with sync_playwright() as w:
    b = w.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); err = []
    def page(hash='', size=(1000, 640)):
        g = b.new_page(viewport=dict(width=size[0], height=size[1])); g.set_default_timeout(60000); g.on('pageerror', lambda e: err.append(str(e))); g.goto(url + hash, wait_until='commit'); g.wait_for_function('window.rezone&&rezone.ren'); g.evaluate('()=>{rezone.ren.render=()=>{}}'); hash == '#advanced' or g.wait_for_selector('[data-station]', state='attached'); return g
    def before(g, button, mode):
        def press(kind): g.evaluate("([q,k])=>document.querySelector(q).dispatchEvent(new PointerEvent(k,{bubbles:true,pointerId:5}))", [button, kind]); g.wait_for_timeout(400); return g.evaluate(STATE)
        a = g.evaluate(STATE); h = press('pointerdown'); z = press('pointerup')
        check(f'{mode}: Before hides the new buildings and brings back today', not a['today'] and a['shown'] and h['today'] and not h['shown'] and a['off'] == a['all'] > 0 and h['missing'] == 0, f"{a['off']} of {a['all']} of today's buildings hidden, {h['missing']} missing during Before"); same = lambda s: {k: s[k] for k in ('today', 'shown', 'off', 'all', 'lots')}; check(f'{mode}: letting go gives the same proposal again', same(z) == same(a) and len(a['lots']) > 5, len(z['lots']))
    g = page(); check('preservation is on at the start', g.get_attribute('#shist', 'aria-checked') == 'true' and g.evaluate('rezone.simple.state.respect') is True)
    g.evaluate("()=>document.querySelector('[data-station=\"Dupont Circle\"]').click()"); g.wait_for_function("!document.getElementById('sshow').disabled"); g.evaluate("()=>document.getElementById('sshow').click()"); g.wait_for_function("/lots changed/.test(document.getElementById('sres').textContent)")
    g.evaluate("async()=>{let was='',same=0;while(same<8){await new Promise(r=>setTimeout(r,150));const V=rezone.V,q=[V.x,V.y,V.d,V.yaw,V.pitch].join();same=q===was&&!rezone.moving?same+1:0;was=q}}")   # the camera flies to the area first
    g.evaluate("()=>{Object.assign(rezone.V,{d:620,pitch:.62,st:null});rezone.redraw()}"); g.wait_for_function("rezone.sites.size>0&&rezone.nb.children.length>0&&!rezone.simple.busy()&&!rezone.N.busy()"); g.wait_for_timeout(1500); before(g, '#sbefore', 'Simple'); g.close()
    g = page('#advanced'); g.wait_for_function('!rezone.simple&&rezone.sites.size>0'); g.wait_for_timeout(1500); check('Advanced starts with historic buildings staying', g.evaluate("document.querySelector('input[name=hist]:checked').value") == 'stay'); before(g, '#hold', 'Advanced'); g.close()
    for i, (was, new) in EXAMPLES.items():
        for end, today in (('', False), ('&view=sidewalk&today', True)):
            g = page(f'#example={i}{end}'); g.wait_for_function("i=>window.Examples&&Examples.state.id===i&&!Examples.busy()", arg=i); r = g.evaluate("[rezone.simple.state.result.was,rezone.simple.state.result.homes,rezone.peek,Examples.state.note]"); check(f'link #example={i}{end}', r == [was, new, today, ''], r); g.close()
    g = page(size=(390, 844)); r = g.evaluate("()=>['#sshow','#shist','#sshare','[data-tab=metro]'].map(q=>{const e=document.querySelector(q),r=e&&e.getBoundingClientRect();return !!r&&r.width>0&&r.left>=0&&r.right<=innerWidth}).concat(document.documentElement.scrollWidth<=innerWidth)"); check('phone width: main controls inside the screen, no sideways scrolling', all(r), r); g.close()
    check('no page errors', not err, err[:3]); b.close()
print(f'{len(bad)} FAILED: ' + '; '.join(bad) if bad else 'All passed.'); sys.exit(bool(bad))
