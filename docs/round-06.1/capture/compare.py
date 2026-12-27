"""Existing versus proposed, same cameras. python3 compare.py OUT W H [A,B,..]"""
import sys, json, time, os; sys.path.insert(0, '../../../tests'); from capture import City
from math import pi
A = lambda x, y, d, p, w: dict(x=x, y=y, d=d, pitch=p, yaw=w); ST = lambda x, y, w, p=.07: dict(street=1, x=x, y=y, yaw=w, pitch=p, sight=0)
HOUSE = "/^Residential-Single/.test(l.use)&&!(l.fl&3)"
CASES = {
 'A': dict(title='One rowhouse becomes a sixplex', where='319 18th Street NE', zone='SIX', pace='all', lots="l.adr==='319 18TH STREET NE'", aerial=A(401838, 136244, 90, .62, 2.35), street='tour'),
 'B': dict(title='Several neighbors rebuild separately', where='18th Street NE, 307 to 331', zone='SIX', pace='all', lots="/^3(07|11|13|19|21|27|31) 18TH STREET NE$/.test(l.adr)", aerial=A(401842, 136236, 120, .58, 2.35), street='tour'),
 'C': dict(title='A low commercial street gets mixed-use apartments', where='H Street NE, 1200 to 1400 blocks', zone='MU-7B', pace='all', lots="/^1[234]\\d\\d H STREET NE$/.test(l.adr)&&l.h<45", aerial=A(401080, 136930, 330, .48, .35), street=ST(400960, 136921, 1.32, .12)),
 'D': dict(title='Gentle change on detached-house blocks', where='American University Park, Yuma Street area', zone='FOUR', pace='all', lots="X>391980&&X<392420&&Y>141920&&Y<142330&&"+HOUSE+"&&l.k%6===0", aerial=A(392200, 142100, 240, .55, .4), street='built'),
 'E': dict(title='A major corridor goes to mid-rise', where='Wisconsin Avenue NW, 4400 to 5100 blocks', zone='MU-8A/WA', pace='all', lots="/^(4[4-9]|50|51)\\d\\d WISCONSIN AVENUE NW$/.test(l.adr)", aerial=A(393000, 142420, 620, .50, -.45), street='built'),
 'F': dict(title='Ten years of scattered change in a large neighborhood', where='Petworth, about 1 km square, aggressive realistic pace', zone='SIX', pace='agg', lots="X>397500&&X<398500&&Y>141100&&Y<142100&&/^Residential/.test(l.use)", aerial=A(398000, 141560, 620, .55, .4), street='built')}
if __name__ == '__main__':
    out, W, H = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); only = sys.argv[4].split(',') if len(sys.argv) > 4 else list(CASES); os.makedirs(out, exist_ok=True); log = {}
    for k in only:
        C = CASES[k]; c = City(w=W, h=H); c.view(**C['aerial']); c.save(f'{out}/2-{k}-aerial-existing.png')
        keys = c.js("f=>C.lots(new Function('l','X','Y','return '+f))", C['lots']); c.js("v=>C.set('built',v)", C['pace']); c.js('k=>C.pick(k)', keys); note = c.js('z=>C.zone(z)', C['zone'])
        built = c.js("[...rezone.sites.values()].map(s=>{const f=Zoning.frame(s.ring,s.codes),r=s.ring,l=rezone.lotOf(s.lots[0]);return {adr:l.adr,homes:s.res.homes,height:s.res.height,ok:!!f&&!!s.res.fps,W:f?f.frontW:0}})"); print(k, len(keys), 'lots;', note[:420], '| built', len(built), flush=True)
        st = C['street']
        if st in ('tour', 'built'):
            a = '319 18TH STREET NE' if st == 'tour' else sorted([b for b in built if b['ok']], key=lambda b: abs(b['W'] - 60))[len(built) // 2 % max(1, len(built))]['adr'] if C.get('at') is None else C['at']
            c.js('a=>C.find(a)', a); st = c.js('C.stand()'); st['sight'] = 0 if k in 'CDEF' else st['sight']; c.js("document.getElementById('street').click()"); print('  street at', a, st)
            if C['street'] == 'tour': st = {'street': 1, 'x': 2816.052352 + 0, 'y': 0, **st}; 
        c.js('C.clear()'); c.view(**C['aerial']); c.save(f'{out}/2-{k}-aerial-proposed.png'); 
        if k in 'DF': c.js("C.check('mark',true)"); c.save(f'{out}/2-{k}-aerial-marked.png'); c.js("C.check('mark',false)")
        c.view(**st); c.save(f'{out}/2-{k}-street-proposed.png')
        c.js('k=>C.pick(k)', keys); c.js("document.getElementById('restore').click();C.clear()"); assert c.js('rezone.sites.size') == 0; c.view(**st); c.save(f'{out}/2-{k}-street-existing.png')
        log[k] = dict(title=C['title'], where=C['where'], zone=C['zone'], lots=len(keys), note=note, built=len(built), homes=sum(b['homes'] or 0 for b in built), aerial=C['aerial'], street=st); print('  ', c.errors, flush=True); c.close(); json.dump(log, open(f'{out}/compare_{k}.json', 'w'), indent=1)
