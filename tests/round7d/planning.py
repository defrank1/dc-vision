"""The 173 planning and scenario results, with each look switched on, against 7B/7C.
  python3 tests/round7d/planning.py [folder] [--ref FOLDER]    --ref: another copy of the project to compare with. Without it, the
saved 7B/7C results in numbers-7bc.json are used.  --save 1 rewrites that file from --ref."""
from lib import *
a = args(__doc__, ref='', save=0); SAVED = HERE / 'numbers-7bc.json'
EMPTY = "{const f=window.fetch;window.fetch=async(...q)=>{const r=await f(...q);if(!/land\\.json/.test(String(q[0])))return r;const d=await r.json();return new Response(JSON.stringify({...d,stay:{},clip:{}}))}}"
# Simple 4 keeps designs off mapped parks and streets. One lot in these results is touched: 914 Bunker Hill Rd NE (7300000), whose back is under a road
# bridge. The saved numbers stay as they were: all must match with the land list emptied, and only these may differ with it on.
LAND = [1, 27, 29, 66, 68, 113, 115, 166, 168, 171]
def get(root, modes, empty=True):
    out, err = {}, []
    for m in modes:                                        # a fresh page each time, because the 173 results depend on starting clean
        g, close = live(root, 1100, 700, 'window.requestAnimationFrame=()=>0;' + (EMPTY if empty else ''))
        if m: g.evaluate("m=>Stage.mode(m)", m)
        out[m] = g.evaluate(num_js()); err += g.err; close()
    return out, err
if a.ref: ref = get(a.ref, [''])[0]['']; print('compared with', a.ref)
else: ref = json.loads(SAVED.read_text()); print('compared with the saved 7B/7C results')
if a.save: SAVED.write_text(json.dumps(ref))
new, err = get(a.root, a.modes or MODES)
for m, r in new.items(): bad = [i for i, (p, q) in enumerate(zip(ref, r)) if p != q]; check(f'{m}: all planning results the same', len(r) == len(ref) and not bad, f'{len(r) - len(bad)} of {len(ref)} match' + (f'; first difference {ref[bad[0]]!r:.120} / {r[bad[0]]!r:.120}' if bad else ''))
r, e = get(a.root, ['base'], False); err += e; bad = [i for i, (p, q) in enumerate(zip(ref, r['base'])) if p != q]; check('with parks and streets left out: only the results that hold 914 Bunker Hill Rd NE change', bad == LAND, bad)
check('no page errors', not err, err[:3]); done()
