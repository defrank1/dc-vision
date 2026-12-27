"""Shot list for the Round 6.1 visual assessment. python3 shots.py OUT W H [filter,filter]"""
import sys, json, time, os; sys.path.insert(0, '../../../tests'); from capture import City
from math import pi
S = []   # (id, section, label, perspective, camera or address, setup)
def n(i, place, about, air, low, street):
    S.append((f'1-{i:02d}a', 'neighborhood', place, 'Aerial', air, about)); S.append((f'1-{i:02d}b', 'neighborhood', place, 'Low oblique', low, about)); S.append((f'1-{i:02d}c', 'neighborhood', place, 'Street level', street, about))
A = lambda x, y, d, p, w: dict(x=x, y=y, d=d, pitch=p, yaw=w)
n(1, 'Eastern Market', 'Rowhouses, shops and the market hall', A(400380, 135440, 430, .56, .5), A(400330, 135400, 190, .40, 1.1), '213 8th Street SE')
n(2, 'Dupont Circle', 'The circle, mansions, apartments, Connecticut Avenue', A(396231, 137995, 450, .55, .15), A(396219, 138130, 210, .42, .1), '1717 Q Street NW')
n(3, 'Logan Circle', 'Victorian houses, turrets, streetscape', A(397430, 137985, 420, .55, .35), A(397430, 137995, 170, .38, .6), '1423 Q Street NW')
n(4, 'H Street NE', 'Storefronts and mixed-use buildings', A(400980, 136930, 430, .54, .3), A(401040, 136925, 180, .40, .3), '1320 H Street NE')
n(5, 'Navy Yard', 'Modern apartments, offices, waterfront', A(399760, 134230, 520, .50, -.35), A(399887, 134010, 300, .42, .2), '1221 Van Street SE')
n(6, 'Downtown, K Street', 'Office buildings and the wide street', A(396650, 137180, 480, .54, .4), A(396617, 137184, 260, .42, 1.2), '1625 K Street NW')
n(7, 'Georgetown', 'Historic shops and houses', A(394553, 137500, 430, .54, .25), A(394560, 137560, 190, .40, .4), '3213 M Street NW')
n(8, 'Columbia Heights', 'Dense homes and shops', A(397156, 140092, 460, .54, .4), A(397156, 140060, 230, .42, .35), '1430 Newton Street NW')
n(9, 'Cleveland Park', 'Detached houses and mature trees', A(394250, 140900, 420, .56, .5), A(394180, 140850, 180, .42, .6), '3411 Newark Street NW')
n(10, 'Anacostia', 'Historic houses and shops', A(400929, 132909, 430, .56, .5), A(400929, 132870, 190, .42, .7), '1326 Valley Place SE')
for i_, p_, a_ in ((7, 'Georgetown', '3311 N Street NW'), (10, 'Anacostia', '2010 Martin Luther King Jr Avenue SE')): S.append((f'1-{i_:02d}d', 'neighborhood', p_, 'Street level', a_, ''))
L = [('U.S. Capitol', A(399330, 135778, 430, .33, pi / 2 + .25)), ('Washington Monument', A(396943, 135738, 520, .30, .5)), ('Union Station', A(399445, 136640, 330, .36, .15)), ('Nationals Park', A(399490, 134100, 423, .75, 2.65)), ('Audi Field', None), ('Capital One Arena', A(398190, 136698, 330, .45, -.5)), ('Eastern Market', None), ('MLK Memorial Library', A(397790, 136610, 210, .36, -.35)), ('Eastern High School', None), ('Washington National Cathedral', A(393859, 140302, 330, .34, .9)), ('Kennedy Center', A(395151, 136433, 380, .38, -1.0)), ('J. Edgar Hoover Building', None)]
BOOK = {'Audi Field': ('audi', dict(d=330, pitch=.62)), 'Eastern Market': ('market', dict(pitch=.36)), 'Eastern High School': ('eastern', dict(pitch=.36)), 'J. Edgar Hoover Building': ('hoover', dict(pitch=.40, d=260)), 'Nationals Park': ('nats', dict(pitch=.7)), 'MLK Memorial Library': ('mlk', dict(pitch=.62, d=200, yaw=-.35))}
for i, (name, cam) in enumerate(L, 1): S.append((f'3-{i:02d}', 'landmark', name, 'Context view', ('book',) + BOOK[name] if name in BOOK else cam, ''))
S.append(('3-08s', 'landmark', 'MLK Memorial Library', 'Street level', '901 G Street NW', ''))
if __name__ == '__main__':
    out, W, H = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); only = sys.argv[4].split(',') if len(sys.argv) > 4 else None; os.makedirs(out, exist_ok=True); log = {}
    c = City(w=W, h=H); t0 = time.time()
    for id_, sec, place, persp, cam, about in S:
        if only and not any(id_.startswith(o) for o in only): continue
        if isinstance(cam, str):
            ok = c.js('a=>C.find(a)', cam); cam = c.js('C.stand()'); c.js("rezone.V.st&&document.getElementById('street').click()"); c.js('C.clear()')
            if not ok or not cam: print('NO', id_, place, ok, cam); continue
        elif isinstance(cam, tuple):
            c.js("async k=>{const e=document.getElementById('places');e.value=k;await e.onchange.call(e)}", cam[1]); q = c.js("(()=>{const V=rezone.V,b=rezone.city.base;return {x:V.x+Math.round((b[0]+b[2])/2/1500)*1500,y:V.y+Math.round((b[1]+b[3])/2/1500)*1500,d:V.d,pitch:V.pitch,yaw:V.yaw}})()"); cam = {**q, **cam[2]}; c.js('C.clear()')
        s = c.view(**cam); c.save(f'{out}/{id_}.png'); log[id_] = cam; print(id_, place, persp, s, round(time.time() - t0), flush=True)
    json.dump(log, open(f'{out}/cams_{only and only[0] or "all"}.json', 'w'), indent=1); print(c.errors); c.close()
