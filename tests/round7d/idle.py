"""An untouched page with its real loop: does it sleep when still, wake, and stop in a hidden tab, with the 7D layers on?
  python3 tests/round7d/idle.py [folder]"""
from lib import *
a = args(__doc__); g, close = live(a.root, 900, 420, "window.__raf=0;const q=requestAnimationFrame;window.requestAnimationFrame=f=>{window.__raf++;return q(f)};let hid=false;Object.defineProperty(document,'hidden',{get:()=>hid});window.__hide=v=>{hid=v;document.dispatchEvent(new Event('visibilitychange'))}")
F = lambda: g.evaluate("[rezone.frames,__raf]")
def still(what, ms=5000): a_ = F(); g.wait_for_timeout(ms); b = F(); check(what, b[0] == a_[0] and (b[1] - a_[1]) / ms * 1000 < 12, f'{b[0] - a_[0]} drawn, loop {(b[1] - a_[1]) / ms * 1000:.1f} a second')
for m in a.modes or ['scale', 'show']:
    g.evaluate("m=>{Stage.mode(m);Compare.path(Compare.SECONDS.approach/Compare.TOTAL)}", m); g.wait_for_timeout(4000)
    try: g.wait_for_function('rezone.asleep', timeout=240000); check(f'{m}: falls asleep at the sidewalk', True)
    except Exception: check(f'{m}: falls asleep at the sidewalk', False, F()); continue
    g.wait_for_timeout(6000); still(f'{m}: draws nothing while still'); f = F()[0]; g.evaluate("rezone.V.st.yaw+=.1;rezone.redraw()"); g.wait_for_timeout(9000); check(f'{m}: a change wakes it', F()[0] > f)
    g.evaluate("__hide(true)"); g.wait_for_timeout(2500); a_ = F(); g.evaluate("rezone.redraw()"); g.wait_for_timeout(4000); b = F(); check(f'{m}: a hidden tab draws nothing and stops its loop', b[0] == a_[0] and b[1] - a_[1] <= 1, f'{b[0] - a_[0]} drawn, {b[1] - a_[1]} loops'); f = F()[0]; g.evaluate("__hide(false)"); g.wait_for_timeout(9000); check(f'{m}: showing it again draws', F()[0] > f)
check('no page errors', not g.err, g.err[:3]); close(); done()
