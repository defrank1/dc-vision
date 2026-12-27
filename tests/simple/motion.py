"""Fewer pixels while moving: when it starts, what it keeps, and that it always comes back sharp. Software drawing, so no speeds here mean anything for a real computer.
python3 tests/simple/motion.py"""
from ui import *
from lib import check, note, done
g = page(3056, 1323, before="Object.defineProperty(window,'devicePixelRatio',{get:()=>1})"); g.wait_for_selector('[data-station]'); g.wait_for_timeout(1500)
g.evaluate("""()=>{const R=rezone;window.requestAnimationFrame=()=>0;window.M_={
 // render nothing, only step the frame clock: this checks the rule, not the picture
 px:()=>{const c=R.ren.domElement;return c.width*c.height}, asp:()=>{const c=R.ren.domElement,r=c.getBoundingClientRect();return Math.abs(c.width/c.height/(r.width/r.height)-1)},
 run:(n,dt,fn,t=performance.now()+1e6)=>{const o=[];for(let i=0;i<n;i++){fn(i);R.Motion.step(t);o.push(M_.px());t+=dt}M_.t=t;return o}}}"""); g.wait_for_timeout(1500)
W = g.evaluate("document.getElementById('map').clientWidth*document.getElementById('map').clientHeight"); full = g.evaluate("M_.px()"); note('window', [W, full])
o = g.evaluate("M_.run(120,16,i=>{rezone.V.x+=18})"); check('a fast pan goes to about 1.3 million pixels', abs(o[-1] / 1.3e6 - 1) < .01 and o[0] == full, [o[0], o[-1]]); check('in one step, not one size after another', len(set(o)) == 2 or len(set(o)) == 3, sorted(set(o)))
c = g.evaluate("rezone.Motion.changes"); check('the picture keeps its shape', g.evaluate("M_.asp()") < .002); g.evaluate("M_.run(90,16,i=>{rezone.V.x+=i%6<3?14:5},M_.t)"); check('uneven speed does not flip the size back and forth', g.evaluate("rezone.Motion.changes") - c <= 1, g.evaluate("rezone.Motion.changes") - c)
o = g.evaluate("M_.run(120,16,i=>{rezone.V.x+=1.2},M_.t)"); check('a slow drift uses about 2 million', abs(o[-1] / 2e6 - 1) < .01, o[-1]); o = g.evaluate("M_.run(30,16,i=>{},M_.t)"); k = next(i for i, v in enumerate(o) if v == full) * 16; check('full size again about a quarter second after stopping', o[-1] == full and 200 <= k <= 330, f'{k} ms')
o = g.evaluate("(()=>{let o=[];for(let j=0;j<12;j++){o=o.concat(M_.run(2,16,i=>{rezone.V.x+=9},M_.t),M_.run(26,16,i=>{},M_.t))}return o})()"); check('tiny nudges never change the size', set(o) == {full}, sorted(set(o)))
o = g.evaluate("M_.run(5,900,i=>{rezone.V.x+=200},M_.t)"); check('it also starts when every frame is very slow', o[-1] < 2.1e6, o); g.evaluate("M_.run(40,16,i=>{},M_.t)")
c = g.evaluate("rezone.Motion.changes"); g.evaluate("(()=>{for(let j=0;j<10;j++){M_.run(20,16,i=>{rezone.V.x+=16},M_.t);M_.run(30,16,i=>{},M_.t)}})()"); check('ten starts and stops: two changes each, sharp at the end', g.evaluate("rezone.Motion.changes") - c == 20 and g.evaluate("M_.px()") == full, g.evaluate("rezone.Motion.changes") - c)
for q, name in (("Look.quality('high')", 'Sharpest'), ("Look.quality('light')", 'Lighter'), ("Look.quality('auto');rezone.Motion.on=false", 'switched off'), ("rezone.Motion.on=true;rezone.Motion.hold=true", 'held by a speed test'), ("rezone.Motion.hold=false;rezone.noAuto=true", 'locked for tests')):
    g.evaluate(f"(()=>{{{q}}})()"); o = g.evaluate("M_.run(40,16,i=>{rezone.V.x+=18},M_.t)"); check(f'{name}: size never changes', set(o) == {full}, sorted(set(o)))
g.evaluate("rezone.noAuto=false"); P = "(()=>{const l=rezone.lotOf([...rezone.tiles.values()][0].lots[5].k),v=new THREE.Vector3(l.ring[0][0],0,-l.ring[0][1]).project(rezone.cam),h=rezone.simpleMap.ground(900,700);return [v.x,v.y,...h].map(x=>+x.toFixed(6)).join()})()"
a = g.evaluate("(()=>{M_.run(1,16,()=>{},M_.t);rezone.cam.updateMatrixWorld();return " + P + "})()"); b = g.evaluate("(()=>{const x=rezone.V.x;M_.run(20,16,i=>{rezone.V.x+=16},M_.t);const low=M_.px();rezone.V.x=x;const p=" + P + ";return [low,p]})()"); check('framing and picking are the same at the lower size', a == b[1] and b[0] < 1.4e6, b)
g.set_viewport_size({'width': 1200, 'height': 700}); g.wait_for_timeout(2500); s = g.evaluate("[M_.px(),document.getElementById('map').clientWidth*document.getElementById('map').clientHeight,M_.asp()]"); check('resized while small, then sharp at the new size', s[0] == s[1] and s[2] < .002, s)
o = g.evaluate("M_.run(40,16,i=>{rezone.V.x+=18},M_.t+1e5)"); check('a small window is never reduced', set(o) == {s[0]}, sorted(set(o))); check('no page errors', not g.err, g.err[:4]); close(g); done()
