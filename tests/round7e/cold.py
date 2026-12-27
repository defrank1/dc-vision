"""A cold visit to an ordinary street: what is fetched for the street layer and when things are ready. Real page, real loop, no cache.
Times are from software rendering and are no guide to a Mac.  python3 tests/round7e/cold.py [folder] [--cams w1_porchrow]"""
from lib7e import *
a = args(__doc__, cams='w1_porchrow'); q = pick(a.cams)[0]['street']; T_ = {}
for on in ('street', 'scale'):
    g, close = live(a.root, 800, 500, before="performance.setResourceTimingBufferSize(3000)"); g.evaluate("m=>{Stage.mode(m)}", on); g.evaluate(SET, q); t0 = g.evaluate("performance.now()")
    g.wait_for_function("()=>{const b=[rezone.N.busy(),window.Street?Street.busy():0,rezone.tiles.size,rezone.ren.info.memory.geometries,window.Street?Street.list().length:0];const s=b.join();if(b[0]||b[1]||window.LS!==s){window.LS=s;window.LT=performance.now();return false}return performance.now()-LT>4000}", polling=300, timeout=400000)
    R = g.evaluate("performance.getEntriesByType('resource').map(r=>[r.name.split('/').slice(3).join('/').split('?')[0],r.decodedBodySize||r.encodedBodySize,Math.round(r.startTime),Math.round(r.duration)])")
    kb = lambda f: round(sum(r[1] for r in R if f(r[0])) / 1024); T_[on] = dict(page_shown_ms=round(t0), settled_ms=round(g.evaluate("LT")) - round(t0), files=len(R), all_kb=kb(lambda n: True), street_code_kb=kb(lambda n: n.startswith('street/') and n.endswith('.js')), street_bin_kb=kb(lambda n: n.endswith('street.bin')), parts_kb=kb(lambda n: n.startswith('show/')), street_files=[r for r in R if r[0].startswith(('street/', 'show/'))])
    note(on, T_[on]); check(f'{on}: no page errors', not g.err, g.err[:3]); on == 'street' and check('the street is drawn', g.evaluate("Street.info().drawn") > 0); close()
note('more than the 7D look', {k: T_['street'][k] - T_['scale'][k] for k in ('settled_ms', 'files', 'all_kb')}); done()
