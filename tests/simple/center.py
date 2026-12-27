# The chosen area must land in the middle of the part of the map the card leaves open.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ui import *
rezone_on = lambda g: g.evaluate('rezone.simple.state.stations.length') > 0
P = """([x,y])=>{const c=rezone.cam,m=document.getElementById('map').getBoundingClientRect(),b=document.getElementById('scard').getBoundingClientRect(),low=b.width>m.width*.8;c.updateMatrixWorld();const p=new THREE.Vector3(x,0,-y).project(c);return {at:[Math.round((p.x+1)/2*m.width),Math.round((1-p.y)/2*m.height)],want:low?[m.width/2,Math.round((b.top-m.top)/2)]:[Math.round((b.right+m.width)/2),m.height/2],d:Math.round(rezone.V.d)}}"""
bad = 0
for w, h in ((390, 780), (1280, 800)):
    g = page(w, h); g.evaluate("rezone.noAuto=true"); g.wait_for_selector('[data-station]')
    for st in ('Georgia Ave-Petworth', 'Dupont Circle'):
        if g.is_visible('#sedit'): g.click('#sedit')
        if g.locator('[data-clear="metro"]').count() and rezone_on(g): g.click('[data-clear="metro"]')
        g.click(f'[data-station="{st}"]'); g.wait_for_timeout(1500); g.wait_for_function("!rezone.simple.state.busy", timeout=300000); g.wait_for_timeout(1500)
        r = g.evaluate(P, g.evaluate("rezone.simple.state.middle")); ok = abs(r['at'][0] - r['want'][0]) < 12 and abs(r['at'][1] - r['want'][1]) < 40; bad += not ok; print('PASS' if ok else 'FAIL', w, st, r, flush=True)
    g.click('#sshow'); g.wait_for_timeout(700); g.wait_for_function("!rezone.simple.state.busy", timeout=300000); settle(g, 150); g.screenshot(path=f'/tmp/center{w}.png'); print(g.err[:3]); close(g)
print('All passed.' if not bad else f'FAILED {bad}')
