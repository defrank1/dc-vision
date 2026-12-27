"""Regression test: a scenario decides what gets built, and never erases the zoning you chose.
Before Round 7, a realistic pace that built nothing cleared the zone, and going back to All restored nothing.
Needs: pip install playwright && playwright install chromium. Run: python3 tests/scenarios.py [site folder]"""
import functools, http.server, json, os, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[1] / 'site'
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=root)); threading.Thread(target=server.serve_forever, daemon=True).start()
JS = """
const $=i=>document.getElementById(i), R=window.rezone, wait=ms=>new Promise(r=>setTimeout(r,ms));
window.T={
 async find(a){ const top=[...document.querySelectorAll('#hits button')]; $('q').value=a; $('find').requestSubmit(); for(let i=0;i<300;i++){ await wait(100); if(R.sel.size===1&&$('name').innerText.toUpperCase()===a.toUpperCase())return R.lotOf([...R.sel][0]); } throw Error('not found: '+a); },
 // select the n nearest house lots to an address, the way Select an area does
 async area(a,n){ const l=await this.find(a), c=l.ring[0]; const L=[]; for(const t of R.tiles.values())for(const q of t.lots)if(/^Residential-Single/.test(q.use))L.push([Math.hypot(q.ring[0][0]-c[0],q.ring[0][1]-c[1]),q.k]); L.sort((p,q)=>p[0]-q[0]); this.pickOnly(L.slice(0,n).map(q=>q[1])); return [...R.sel]; },
 pickOnly(keys){ const last=keys[keys.length-1]; R.sel.clear(); keys.slice(0,-1).forEach(k=>R.sel.add(k)); R.choose(R.lotOf(last),true); },
 zone(z){ $('zone').value=z; $('zone').onchange({target:$('zone')}); },
 set(n,v){ const e=document.querySelector(`input[name=${n}][value=${v}]`); e.checked=true; e.onchange({target:e}); },
 sel(i,v){ $(i).value=v; $(i).onchange({target:$(i)}); },
 at(keys){ return { zone:$('zone').value, table:$('tab').innerText, sites:keys.map(k=>{ for(const s of R.sites.values()) if(s.lots.includes(k)) return [s.zone,s.res.homes,Math.round(s.res.gfa),s.style||'']; return null; }), total:$('tot').innerText }; }
};"""
fails = []
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name, '' if ok else info, flush=True)
    if not ok: fails.append(name)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    g = b.new_page(viewport={'width': 1200, 'height': 700}); g.set_default_timeout(180000); errors = []
    g.on('pageerror', lambda e: errors.append(str(e))); g.add_init_script('window.requestAnimationFrame=()=>0')   # logic only, no drawing
    g.goto(f'http://127.0.0.1:{server.server_port}/index.html#advanced'); g.wait_for_function("window.rezone&&document.getElementById('load').hidden", polling=200); g.evaluate(JS)
    def press(i):
        if g.is_enabled(i): g.click(i)
        else: check('button ' + i + ' is available', False)
    ev = g.evaluate; n = lambda s: sum(x is not None for x in s['sites'])
    press('#restore')   # clear the opening example
    A = ev("T.area('332 18th Street NE',8)"); ev("T.zone('SIX')"); all1 = ev('k=>T.at(k)', A)
    check('area rezoning builds something under All', n(all1) >= 4, n(all1))
    ev("T.set('built','mod')"); mod = ev('k=>T.at(k)', A)
    check('moderate pace builds nothing on this small area', n(mod) == 0, n(mod))
    check('the chosen zone is still selected when nothing is built', mod['zone'] == 'SIX', repr(mod['zone']))
    check('the panel says the zoning is kept', 'keep' in mod['total'], mod['total'])
    ev("T.set('built','agg')"); ev("T.set('built','all')"); back = ev('k=>T.at(k)', A)
    check('going back to All restores exactly the same buildings', back['sites'] == all1['sites'] and back['table'] == all1['table'], [all1['sites'], back['sites']])
    ev("T.set('hist','go')"); ev("T.set('hist','stay')"); check('historic switch there and back changes nothing', ev('k=>T.at(k)', A)['sites'] == all1['sites'])
    ev("T.sel('hw','all')"); ev("T.sel('hw','')"); check('Height Act switch there and back changes nothing', ev('k=>T.at(k)', A)['sites'] == all1['sites'])
    # design choice survives a scenario that removes the building
    built = next(k for k, s in zip(A, all1['sites']) if s); ev('k=>T.pickOnly([k])', built)
    style = ev("[...document.getElementById('style').options].map(o=>o.value).filter(Boolean)[0]"); ev("v=>T.sel('style',v)", style)
    ev("T.set('built','mod')"); ev("T.set('built','all')"); s = ev('k=>T.at(k)', [built])['sites'][0]; check('a building design you picked comes back too', s and s[3] == style, s)
    # a second area far away: a scenario switch must reach areas that are not selected
    B = ev("T.area('4121 7th Street NW',8)"); ev("T.zone('FOUR')"); zb = 'FOUR'
    b1 = ev('k=>T.at(k)', B); a1 = ev('k=>T.at(k)', A); ev("T.set('built','mod')"); g.wait_for_timeout(2500)
    check('switching reaches areas that are not selected', n(ev('k=>T.at(k)', A)) == 0, n(ev('k=>T.at(k)', A))); check('second area keeps its zone', ev("document.getElementById('zone').value") == zb)
    ev("T.set('built','all')"); g.wait_for_timeout(2500); check('both areas return', ev('k=>T.at(k)', A)['sites'] == a1['sites'] and ev('k=>T.at(k)', B)['sites'] == b1['sites'])
    # a single lot is always built, whatever the pace
    ev("T.find('1320 H Street NE')"); one = ev("[...rezone.sel]"); ev("T.zone('MU-5A')"); o1 = ev('k=>T.at(k)', one)['sites']; ev("T.set('built','mod')"); check('a single lot is built at any pace', o1[0] and ev('k=>T.at(k)', one)['sites'] == o1, o1)
    # undo and restore under a scenario that hides the buildings
    press('#undo'); check('undo removes only the last action', ev('k=>T.at(k)', one)['sites'] == [None]); ev("T.set('built','all')"); g.wait_for_timeout(2500); check('undo leaves earlier choices in place', ev('k=>T.at(k)', B)['sites'] == b1['sites'])
    ev('k=>{T.pickOnly(k)}', A); press('#restore'); ev("T.set('built','agg')"); ev("T.set('built','all')"); g.wait_for_timeout(1500); r = ev('k=>T.at(k)', A); check('Restore really clears the choice', n(r) == 0 and r['zone'] == '', r['zone'])
    # combined site
    C = ev("""async()=>{const l=await T.find('332 18th Street NE'); const t=[...rezone.tiles.values()].find(t=>t.lots.includes(l)); for(const q of t.lots)if(q!==l&&/^Residential-Single/.test(q.use)&&q.ring.some(a=>l.ring.some(b=>Math.hypot(a[0]-b[0],a[1]-b[1])<.4))){T.pickOnly([l.k,q.k]);document.getElementById('merge').disabled=false;document.getElementById('merge').click();if(document.getElementById('tabh').innerText==='This site'||document.getElementById('name').innerText.startsWith('One site'))break;}return [...rezone.sel]}"""); ev("T.zone('RA-2')"); c1 = ev('k=>T.at(k)', C)
    ev("T.set('built','mod')"); ev("T.set('built','all')"); check('a combined site stays combined', c1['sites'][0] and ev('k=>T.at(k)', C)['sites'] == c1['sites'], c1['sites'])
    check('no page errors', not errors, errors); b.close()
print('Scenario test passed.' if not fails else f'{len(fails)} failed'); sys.exit(bool(fails))
