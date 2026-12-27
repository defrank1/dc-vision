"""Checks for the nearby depth layer: python3 tests/depth.py OUTDIR. Uses software rendering, so times are not Mac times."""
import sys, io, base64, json; from pathlib import Path; import numpy as np; from PIL import Image
sys.path.insert(0, str(Path(__file__).parent)); from capture import City
out = Path(sys.argv[1]); out.mkdir(exist_ok=True); part = sys.argv[2] if len(sys.argv) > 2 else 'all'
c = City(w=720, h=450); bad = []
def shot(n): c.save(out / (n + '.png')); return np.asarray(Image.open(out / (n + '.png')).convert('RGB'), int)
def same(a, b, n, tol=0): d = abs(a - b).max(2); q = int((d > tol).sum()); print(n, 'pixels different:', q, 'largest', int(d.max()), flush=True); q > 0 and bad.append(n)
c.js("(()=>{const v=C.view;C.view=o=>{v(o);rezone.redraw()}})()")   # the test page only draws when asked
info = "(q=>({n:q.n,tris:q.tris,busy:q.busy}))(Stage.get('depth').info())"; mem = "({...rezone.ren.info.memory})"
H = dict(street=1, x=401189.5, y=136918, yaw=0, pitch=.09)
on = lambda v: c.js("v=>Stage.set('depth',v)", v)
if part in ('all', 'state'):
    c.view(**H); on(False); c.view(**H); a = shot('off1'); m0 = c.js(mem)
    on(True); c.view(**H); b = shot('on1'); print(c.js(info)); on(False); c.view(**H); same(a, shot('off2'), 'layer off returns the old picture'); m1 = c.js(mem); print('memory', m0, m1); m1['geometries'] != m0['geometries'] and bad.append('geometries left behind')
    on(True); c.view(**H); same(b, shot('on2'), 'layer on again')
    # replace 1322 H Street NE and undo
    print('found', c.js("C.find('1322 H Street NE')")); c.js("window.K=[...rezone.sel][0]"); c.js("C.clear()"); c.view(**H); b = shot('before')
    print(c.js("C.pick([K]),C.zone('MU-10')")); c.js("rezone.sel.clear();C.clear()"); c.view(**H); shot('replaced')
    c.js("document.getElementById('undo').click();rezone.sel.clear();C.clear()"); print('sites', c.js("rezone.sites.size")); c.view(**H); same(b, shot('undone'), 'undo at 1322 H Street NE')
if part in ('all', 'walk'):
    # walk toward and away: count how often each building changes state
    w = c.js("""async()=>{const S=new Map(),L=[],P=new Map();let step=0,soon=1e9;const mark=k=>{S.set(k,(S.get(k)||0)+1);if(P.has(k))soon=Math.min(soon,(step-P.get(k))*3);P.set(k,step)};let last=new Set();const go=async(x,y,yaw)=>{C.view({street:1,x,y,yaw,pitch:.05});for(let i=0;i<60;i++){window.__step();await new Promise(r=>setTimeout(r,4));if(i>4&&!Stage.get('depth').info().busy)break}const now=new Set(Stage.get('depth').info().list.map(a=>a[0]+':'+a[1]));step++;for(const k of now)if(!last.has(k))mark(k);for(const k of last)if(!now.has(k))mark(k);last=now;L.push(now.size)};
      C.view({street:1,x:400980,y:136921,yaw:1.57,pitch:.05});await C.settle(60000);   // start once the area has loaded
      for(let x=400980;x<=401260;x+=3)await go(x,136921,1.57);const a=[...S.values()];const h1=Math.max(...a);for(let x=401260;x>=400980;x-=3)await go(x,136921,1.57);const b=[...S.values()];return {shortest_walk_between_two_changes_m:soon,forward_most_changes:h1,round_trip_most_changes:Math.max(...b),buildings:S.size,held:[Math.min(...L),Math.max(...L)]}}"""); print(json.dumps(w)); w['shortest_walk_between_two_changes_m'] < 20 and bad.append('a building flipped while walking past')
    # rocking back and forth across one threshold must not flip anything
    print('rocking', c.js("""async()=>{let flips=0,last='';for(let i=0;i<24;i++){C.view({street:1,x:401100+(i%2)*5,y:136921,yaw:1.57+(i%2)*.1,pitch:.05});for(let j=0;j<60;j++){window.__step();await new Promise(r=>setTimeout(r,4));if(j>4&&!Stage.get('depth').info().busy)break}const s=Stage.get('depth').info().list.map(a=>a[0]+':'+a[1]).sort().join();if(i>3&&s!==last)flips++;last=s}return flips}"""))
    far = dict(x=401190, y=136930, d=3000, pitch=.9, yaw=0); c.view(**far); c.save(out / 'far.png'); m0 = c.js(mem); print('far', c.js(info), m0)
    for i in range(4): c.view(**H); c.save(out / 'far.png'); c.view(**far); c.save(out / 'far.png'); print('visit', i + 1, c.js(info), c.js(mem), flush=True)
if part in ('all', 'modes'):
    for n, js in (('night', "Look.night(true);rezone.U.night.value=1"), ('day', "Look.night(false);rezone.U.night.value=0"), ('legacy', "Look.all(false)"), ('lighter', "Look.all(true);Look.quality('light')")):
        c.js(js); on(False); c.view(**H); a = shot(n + '_off'); on(True); c.view(**H); b = shot(n + '_on'); print(n, 'mean change', (b - a).mean((0, 1)).round(1), c.js(info), flush=True)
    c.js("Look.quality('auto')"); ts = c.js("""async()=>{Stage.set('depth',false);Stage.set('depth',true);const T=[];for(let i=0;i<400;i++){const a=performance.now();Stage.get('depth').frame();const d=performance.now()-a;T.push(d);if(i>4&&!Stage.get('depth').info().busy)break}T.sort((a,b)=>b-a);return {steps:T.length,worst:T.slice(0,4).map(v=>+v.toFixed(1)),total:+T.reduce((a,b)=>a+b).toFixed(0)}}"""); print('build slices, ms on this machine', ts)
print('errors', c.errors[:4]); c.close(); print('FAILED ' + ', '.join(bad) if bad else 'All depth checks passed')
