"""Checks the visual settings panel: defaults, each switch, that it leaves zoning alone, and that repeated switching does not leak tiles.
Run: python3 tests/settings.py"""
import functools, http.server, os, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parents[1] / 'site'
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=root)); threading.Thread(target=server.serve_forever, daemon=True).start()
fails = []
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name, info, flush=True)
    if not ok: fails.append(name)
COUNT = """()=>{let homes=0,painted=0,records=0,shops=0,shopPaint=0,named={};for(const t of rezone.tiles.values())for(const b of t.b){const l=t.lots[b.lot];if(b.profile){homes++;painted+=!!b.profile.painted;records+=!!b.profile.record}else if(b.s&&b.s.k===9&&l&&/brick/i.test(l.material||'')){shops++;shopPaint+=l.finish==='illustrative paint'}if(l&&l.finish==='reviewed')named[l.place]=b.col.join()}return{tiles:rezone.tiles.size,homes,painted,records,shops,shopPaint,named,sites:JSON.stringify([...rezone.sites.values()].map(s=>[s.lots,s.zone,s.res.homes]))}}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    g = b.new_page(viewport={'width': 1200, 'height': 760}); g.set_default_timeout(180000); errors = []
    g.on('pageerror', lambda e: errors.append(str(e))); g.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    g.on('requestfailed', lambda r: errors.append(r.url)); g.add_init_script('window.requestAnimationFrame=()=>0')
    g.goto(f'http://127.0.0.1:{server.server_port}/index.html#advanced'); g.wait_for_function("window.rezone&&document.getElementById('load').hidden", polling=200)
    check('panel is collapsed by default', not g.evaluate("document.getElementById('vis').open"))
    val = lambda n: g.evaluate("n=>document.querySelector(`input[name=${n}]:checked`).value", n)
    check('Standard paint and evidence are the defaults', val('paint') == 'standard' and val('evid') == 'on' and g.is_checked('#houses'))
    ti = g.evaluate("rezone.city.tiles.map((t,i)=>[t[0]+'_'+t[1],i]).filter(q=>['266_90','267_91','264_90'].includes(q[0])).map(q=>q[1])"); g.evaluate('async L=>{for(const i of L)await rezone.loadTile(i)}', ti)
    def set_(n, v): g.evaluate("async([n,v])=>{const e=document.querySelector(`input[name=${n}][value=${v}]`);e.checked=true;await e.onchange({target:e})}", [n, v]); return g.evaluate(COUNT)
    std = g.evaluate(COUNT); mini = set_('paint', 'minimal'); col = set_('paint', 'colorful'); back = set_('paint', 'standard')
    check('Minimal removes guessed paint from houses and shops', mini['painted'] == 0 and mini['shopPaint'] == 0)
    check('Colorful paints more than Standard', col['painted'] > std['painted'] and col['shopPaint'] > std['shopPaint'], [mini['painted'], std['painted'], col['painted'], mini['shopPaint'], std['shopPaint'], col['shopPaint']])
    check('going back to Standard gives the same city', back == std)
    off = set_('evid', 'off'); check('evidence off drops every record', off['records'] == 0 and off['shops'] == 0); check('reviewed landmarks keep their treatment in every setting', std['named'] == off['named'] == mini['named'] == col['named'] and len(std['named']) >= 2, list(std['named']))
    on = set_('evid', 'on'); check('evidence back on gives the same city', on == std); check('rezoning is untouched throughout', len({q['sites'] for q in (std, mini, col, off, on)}) == 1)
    marks = g.evaluate("(()=>{const m=document.getElementById('mark');m.checked=true;m.onchange({target:m});const U={mark:{value:1}},t={gx:0,gy:0,ph:null,mesh:{material:{uniforms:{hasMap:{value:0}}}}};const r=[Kit.material({...U}).uniforms.mark.value,Kit.material({...U},t).uniforms.mark.value];m.checked=false;m.onchange({target:m});return r})()")
    check('New in red marks new buildings only', marks == [1, 0], marks)
    kids = g.evaluate("rezone.stats().tiles"); check('no tiles are leaked', kids == std['tiles'], kids); check('no page errors', not errors, errors); b.close()
print('Settings test passed.' if not fails else f'{len(fails)} failed'); sys.exit(bool(fails))
