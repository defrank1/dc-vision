"""Street markings in the live map: off is Round 7E, on comes back exactly after every other switch, a rezoning and a tour, nothing leaks, and the
checking overlays stay out of the ordinary page.  python3 tests/round7f/marks.py [folder] --ref ROUND-7E-FOLDER"""
import sys; from pathlib import Path; sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'round7e'))
from lib7e import *
a = args(__doc__, ref='', cams='f1_11th,f6_penn,f6_hst,f5_ri'); Q = {q['name']: q for q in json.loads((Path(__file__).parent / 'cams.json').read_text())}; N = a.cams.split(','); ref = {}
if a.ref:
    r = open7(a.ref); r.mode('street')
    for n in N:
        for v in ('street', 'low', 'air'): cam(r, Q[n][v]); ref[n, v] = r.shot()
    r.close()
c = open7(a.root); I = lambda: c.js("Marks.info()"); c.mode('street')
for n in N:
    for v in ('street', 'low', 'air'):
        if not a.ref: continue
        cam(c, Q[n][v]); e = diff(ref[n, v], c.shot(), 0); check(f'{n} {v}: with the markings off this is Round 7E', e[1] == 0, f'{e[0]:.4f}% differ, largest {e[1]}')
c.mode('roads'); rows = []
for n in N:
    for v in ('street', 'low', 'air'):
        cam(c, Q[n][v]); p = c.shot(); i = I(); rows.append(i); check(f'{n} {v}: drawn', i['ready'] and i['marks'] > 50 and i['drawCalls'] > 0 and i['failed'] == 0, i)
        if a.ref and v == 'street': check(f'{n}: and visible', diff(ref[n, v], p, 12)[0] > .15, f'{diff(ref[n, v], p, 12)[0]:.2f}% of the picture changes')
check('at most 15 draw calls and 400,000 triangles', max(i['drawCalls'] for i in rows) <= 15 and max(i['triangles'] for i in rows) <= 4e5, [max(i[k] for i in rows) for k in ('drawCalls', 'triangles', 'bytes')])
q = Q[N[0]]['street']; cam(c, q); p0 = c.shot(); ch = lambda i, v: c.js("([i,v])=>{const e=document.getElementById(i);e.checked=v;e.onchange({target:e})}", [i, v])
def back(n): c.settle(60); e = diff(p0, c.shot(), 0); check(f'{n}: back to the first picture', e[0] <= .001, f'{e[0]:.4f}% differ, largest {e[1]}')
c.mode('street'); c.settle(30); c.mode('roads'); back('switch'); c.mode('scale'); c.settle(30); c.mode('roads'); back('7D look and back')
ch('night', True); c.settle(30); n = c.shot(); check('night: darker, markings still drawn', n.mean() < p0.mean() * .7 and I()['drawCalls'] > 0); c.write(a.out / 'marks-night.png', n); ch('night', False); back('night')
ch('zcol', True); c.settle(30); c.write(a.out / 'marks-zones.png'); ch('zcol', False); back('zoning colors'); c.js("Look.all(false)"); c.settle(40); c.write(a.out / 'marks-oldlight.png'); c.js("Look.all(true)"); back('old light')
c.js("Look.quality('light')"); c.settle(60); c.write(a.out / 'marks-light.png'); i = I(); check('Lighter: still works', i['failed'] == 0, i); c.js("Look.quality('auto')"); back('Lighter')
k = c.js("D.ahead(45,[0])[0][1]"); print(c.rezone([k], 'RA-2')[:120]); c.settle(30); r = c.shot(); check('a proposal is visible', diff(p0, r, 12)[0] > .3, f'{diff(p0, r, 12)[0]:.2f}%'); c.js("document.getElementById('undo').click();C.clear()"); back('undo')
z = []
for lap in range(4):
    for n in N: cam(c, Q[n]['low'], 40); cam(c, Q[n]['street'], 40)
    c.shot(); z.append({**c.js("D.counts()"), 'tiles7f': I()['tiles'], 'MB': round(I()['bytes'] / 1e6, 1)}); note(f'lap {lap + 1}', z[-1])
check('four tours: nothing piles up', all(z[-1][k] <= z[1][k] * 1.03 + 2 for k in ('geometries', 'textures', 'programs')) and z[-1]['tiles7f'] <= z[1]['tiles7f'], [{k: o[k] for k in ('geometries', 'textures', 'programs')} for o in z])
c.mode('street'); c.settle(20); check('switched off: everything let go', I()['tiles'] == 0 and I()['bytes'] == 0, I()); check('no page errors', not c.errors, c.errors[:3]); c.close()
def fresh(tag, store=None):
    g, close = live(a.root, before=(f"if(!localStorage.getItem('t')){{localStorage.setItem('t',1);localStorage.setItem('rezone-dc.stage.v1',{json.dumps(json.dumps(store))})}}" if store else '')); g.wait_for_timeout(3000)
    o = g.evaluate("()=>({layers:Object.fromEntries(Stage.layers.map(l=>[l.name,Stage.get(l.name).on])),dev:!!(document.getElementById('cmarks')||document.getElementById('cfront')),box:!!document.querySelector('[data-cl=marks]')})"); check(f'{tag}: no page errors', not g.err, g.err[:2]); close(); return o
o = fresh('first visit'); check('first visit: markings on, one switch, no checking overlays', o['layers'].get('marks') is True and o['box'] and not o['dev'], o)
o = fresh('saved 7E settings', {'depth': True, 'showcase': False, 'landmarks': True, 'street': False}); check('saved 7E settings are kept', o['layers']['street'] is False and o['layers']['showcase'] is False and o['layers']['marks'] is True, o)
o = fresh('markings saved off', {'depth': True, 'showcase': True, 'landmarks': True, 'street': True, 'marks': False}); check('markings saved off stay off', o['layers']['marks'] is False, o); done()
