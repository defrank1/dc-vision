"""Every switch that touches the street layer: off or changed, then back, must give the first picture again. With fine detail off, or the old
light, the layer stands down and the map is the one Round 7D draws there.  python3 tests/round7e/toggles.py [folder]"""
from lib7e import *
a = args(__doc__, cams='w1_porchrow'); c = open7(a.root); c.mode('street'); q = pick(a.cams)[0]['street']; cam(c, q); p0 = c.shot(); s0 = c.js("Street.shares()"); I = lambda: c.js("Street.info()"); ch = lambda i, v: c.js("([i,v])=>{const e=document.getElementById(i);e.checked=v;e.onchange({target:e})}", [i, v])
# up to 4 pixels of 400,000 may differ: where two surfaces meet in one plane, the one drawn first wins, and rebuilt cells join in another order
def back(n): c.settle(60); p = c.shot(); e = diff(p0, p, 0); check(f'{n}: back to the first picture', e[0] <= .001, f'{e[0]:.4f}% differ, largest {e[1]}')
def alone(n):                                       # the same switch in the 7D look
    c.settle(60); x = c.shot(); i = I(); check(f'{n}: the street layer stands down', i['drawn'] == 0 and i['meshes'] == 0, i['drawn']); c.mode('scale'); c.settle(60); y = c.shot(); e = diff(x, y, 0); check(f'{n}: same as Round 7D there', e[1] == 0, f'{e[0]:.4f}% differ, largest {e[1]}'); c.mode('street')
ch('fine', False); alone('fine detail off'); ch('fine', True); back('fine detail')
c.js("Look.all(false)"); alone('old light and materials'); c.js("Look.all(true)"); back('old light')
ch('night', True); c.settle(30); n = c.shot(); check('night: darker, still drawn here', n.mean() < p0.mean() * .7 and I()['drawn'] > 0); cv2.imwrite(str(a.out / 'night.jpg'), n); ch('night', False); back('night')
ch('zcol', True); c.settle(30); z = c.shot(); cv2.imwrite(str(a.out / 'zones.jpg'), z); check('zoning colors show on these buildings', diff(p0, z, 12)[0] > 15, f'{diff(p0, z, 12)[0]:.0f}% of the picture changes'); ch('zcol', False); back('zoning colors')
c.js("Look.quality('light')"); c.settle(60); i = I(); check('Lighter: fewer frontages, small textures, one set', i['drawn'] <= 165 and [t[0] for t in i['textures']] == [512] and i['tris'] <= 6.3e5, i); c.js("Look.quality('auto')"); back('Lighter')
c.js("STUBK=D.ahead(40,[0])[0][1]"); k = c.js("STUBK"); c.rezone([k], 'RA-2'); c.settle(30); r = c.shot(); c.js("()=>{const h=document.getElementById('hold');h.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))}"); c.js("D.frames(2)"); t = c.shot(); e = diff(p0, t, 8); check('holding "today": the old street is back', e[0] < 1, f'{e[0]:.2f}% differ visibly'); check('and the proposal was visible before', diff(p0, r, 12)[0] > .3)
c.js("()=>{const h=document.getElementById('hold');for(const n of ['pointerup','pointerleave','pointercancel'])h.dispatchEvent(new PointerEvent(n,{bubbles:true}));dispatchEvent(new PointerEvent('pointerup'))}"); c.settle(20); e = diff(r, c.shot(), 0); check('let go: the proposal again', e[1] == 0, f'{e[0]:.4f}% differ'); c.js("document.getElementById('undo').click();C.clear()"); back('undo')
check('nothing in the layer failed', I()['failed'] == 0, I()['failed']); check('no page errors', not c.errors, c.errors[:3]); c.close(); done()
