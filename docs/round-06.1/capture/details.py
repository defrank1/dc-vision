"""Lighting settings, close-ups and weaknesses. python3 details.py OUT W H [filter]"""
import sys, json, math, os; sys.path.insert(0, '../../../tests'); from capture import City
A = lambda x, y, d, p, w: dict(x=x, y=y, d=d, pitch=p, yaw=w)
out, W, H = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); only = sys.argv[4].split(',') if len(sys.argv) > 4 else None; os.makedirs(out, exist_ok=True); c = City(w=W, h=H); log = {}; want = lambda i: not only or any(i.startswith(o) for o in only)
def shot(i, cam):
    if not want(i): return
    s = c.view(**cam); c.save(f'{out}/{i}.png'); log[i] = cam; print(i, s, flush=True)
def by(a, ahead=0, side=0, pitch=None, turn=0):   # stand at an address, then step toward it (ahead) and along it (side), meters
    assert c.js('a=>C.find(a)', a), a; s = c.js('C.stand()'); c.js("rezone.V.st&&document.getElementById('street').click();C.clear()"); w = s['yaw']; s['x'] += math.sin(w) * ahead + math.cos(w) * side; s['y'] += math.cos(w) * ahead - math.sin(w) * side; s['yaw'] = w + turn; s['sight'] = 0 if ahead else s['sight']
    if pitch is not None: s['pitch'] = pitch
    return s
H1 = A(401040, 136925, 180, .40, .3)
if want('4-1'):
    st = by('1320 H Street NE'); st = dict(street=1, x=400960, y=136921, yaw=1.32, pitch=.10, sight=0)
    shot('4-1a-day', H1); shot('4-1b-day-street', st)
    c.js("C.check('night',true)"); shot('4-1c-night', H1); shot('4-1d-night-street', st); c.js("C.check('night',false)")
    for k, e, i in (('no-trees', 'trees', 'e'), ('fine-detail-off', 'fine', 'f'), ('detailed-houses-off', 'houses', 'g')): c.js("e=>C.check(e,false)", e); shot(f'4-1{i}-{k}', H1); c.js("e=>C.check(e,true)", e)
    c.js("C.check('zcol',true)"); shot('4-1h-zoning-colors', H1); c.js("C.check('zcol',false)")
    for k, n, v, i in (('paint-minimal', 'paint', 'minimal', 'i'), ('paint-colorful', 'paint', 'colorful', 'j')): c.js("([n,v])=>C.set(n,v)", [n, v]); shot(f'4-1{i}-{k}', H1)
    c.js("C.set('paint','standard')"); c.js("C.set('evid','off')"); shot('4-1k-evidence-off', H1); c.js("C.set('evid','on')")
if want('4-2'):
    shot('4-2a-windows-rowhouse', by('213 8th Street SE', 14, 0, .22)); shot('4-2b-windows-curtain-wall', by('1717 K Street NW', 12, 0, .34, .25)); shot('4-2c-brick', by('213 8th Street SE', 19, 7, .16, .1)); shot('4-2d-roofs-rowhouse', A(401842, 136240, 48, .75, 2.35)); shot('4-2e-roofs-office', A(396640, 137230, 130, .7, 1.2))
    shot('4-2f-trees', by('1717 Q Street NW', 2, -9, .12, .5)); shot('4-2g-intersection', A(394553, 137473, 80, .60, .4)); shot('4-2h-storefronts', by('3213 M Street NW', 13, 3, .08, .15)); shot('4-2i-entrance', by('213 8th Street SE', 21, 3.4, .06)); shot('4-2j-ground-contact', by('319 18th Street NE', 9, 4, -.12, .75))
if want('5'):
    shot('5-01-flat-storefronts', by('1320 H Street NE', 11, -4, .10, .2))
    shot('5-02a-capitol', A(399330, 135778, 300, .22, math.pi / 2)); shot('5-02b-monument', A(396943, 135738, 330, .10, .5)); shot('5-02c-cathedral', A(393859, 140302, 210, .22, .1))
    shot('5-03-roofs', A(401190, 136925, 75, .62, 1.2))
    D = A(401842, 136240, 120, .42, 2.35); c.js("C.check('houses',false)"); shot('5-04a-before-detail-loads', D); c.js("C.check('houses',true)"); shot('5-04b-after-detail-loads', D)
    shot('5-05-camera-in-wall', dict(street=1, x=394560.1, y=137624.1, yaw=-2.291, pitch=.149, sight=29.7))
    shot('5-06a-no-hills', A(397000, 139230, 260, .22, .05)); shot('5-06b-river-like-lawn', A(399560, 133900, 300, .35, -2.6))
    shot('5-07-trees-stop', A(394250, 140900, 1100, .45, .5))
    shot('5-08a-misread-mansion', by('1 Logan Circle NW')); shot('5-08b-box-in-road', by('521 8th Street SE')); shot('5-08c-misread-building', by('300 Tingey Street SE'))
    shot('5-09a-empty-street', by('1625 K Street NW', 8, 0, .06, 1.35)); c.js("C.check('night',true)"); shot('5-09b-no-streetlights', by('1625 K Street NW', 8, 0, .06, 1.35)); c.js("C.check('night',false)")
    c.js("(async()=>{await C.find('319 18th Street NE');C.zone('SIX')})()"); c.g.wait_for_timeout(6000); shot('5-10-new-beside-old', by('319 18th Street NE', 6, -3, .16, .1))
json.dump(log, open(f'{out}/details_{only[0] if only else "all"}.json', 'w'), indent=1); print(c.errors); c.close()
