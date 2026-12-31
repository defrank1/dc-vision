// Round 7D comparison. One locked flight, timed in three looks: 7B/7C as it was, 7D citywide, and the showcase block.
//   Compare.pose(u)   camera at u (0..1) along the route, without touching the map. City-scene meters, angles in radians.
//   Compare.path(u)   the same, and moves the map there. Deterministic, so tests and the video script can step it.
//   Compare.fly()     the 20-second approach for a person to watch. Dragging, scrolling, a movement key or Escape stops it.
//   Compare.scene     which showcase block the route ends at; set it to a scene's id
//   Compare.pan(o)    the one-minute speed check that Simple offers
//   Compare.run(o)    the older many-flight comparison, for the automated tests. o: { kind: 'matched' | 'matched-light' | 'native', warm, cold, modes, seconds, w, h }
(root => {
  const R = () => root.rezone, T = root.THREE, $ = i => document.getElementById(i), wait = ms => new Promise(r => setTimeout(r, ms));
  const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => { k = clamp(k, 0, 1); return k * k * k * (k * (k * 6 - 15) + 10); };
  const soft01 = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const turn = (a, b, k) => a + (((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) * k;
  const SECONDS = { approach: 20, walk: 8, leave: 14 }, TOTAL = 42, LOW = 12, TOP = 900, FOV = 42;
  const NAMES = { base: '7B/7C as it was', scale: '7D citywide', street: '7E citywide', roads: '7F, with street markings', show: '7D with showcase' }, TARGET = { median: 33, p95: 50, worse: 1.10, stall: 100 };

  // ---------- the route ----------
  // Stand-in until a showcase scene exists: north sidewalk of the 1900 block of D Street NE, looking along the row. EPSG:26985.
  const STANDIN = { id: 'stand-in', name: '1902 to 1912 D Street NE (stand-in camera)', cams: { side: { x: 401980, y: 136329, yaw: 1.05, pitch: .06, eye: 1.6 }, lateral: [{ x: 401986, y: 136329, yaw: 1.05, pitch: .06, eye: 1.6 }] }, axis: Math.PI / 2 };
  // Round 7E: ordinary streets, drawn by rule with the showcases off. Cameras come from map data (tests/round7e/make_cams.py).
  const PLAIN = [
    {"id":"w1_porchrow","name":"1727 Lamont Street NW","note":"Mount Pleasant rowhouses and porches","plain":1,"axis":1.5708,"cams":{"side":{"x":396494.0,"y":140403.54,"yaw":1.111,"pitch":0.085,"eye":1.65,"fov":56,"near":0.12,"sight":19},"lateral":[{"x":396494.0,"y":140403.54,"yaw":0.62,"pitch":0.06,"eye":1.65,"fov":56,"near":0.12},{"x":396497.0,"y":140403.54,"yaw":0.62,"pitch":0.06,"eye":1.65,"fov":56,"near":0.12},{"x":396500.0,"y":140403.54,"yaw":0.62,"pitch":0.06,"eye":1.65,"fov":56,"near":0.12},{"x":396503.0,"y":140403.54,"yaw":0.62,"pitch":0.06,"eye":1.65,"fov":56,"near":0.12}]}},
    {"id":"w6_row","name":"612 A Street NE","note":"Capitol Hill rowhouses","plain":1,"axis":1.5708,"cams":{"side":{"x":400190.55,"y":135906.56,"yaw":1.111,"pitch":0.085,"eye":1.65,"fov":56,"near":0.12,"sight":19},"lateral":[{"x":400190.55,"y":135906.56,"yaw":1.111,"pitch":0.085,"eye":1.65,"fov":56,"near":0.12},{"x":400193.55,"y":135906.56,"yaw":1.111,"pitch":0.085,"eye":1.65,"fov":56,"near":0.12}]}},
    {"id":"w4_porchrow","name":"4818 5th Street NW","note":"Petworth area porch row","plain":1,"axis":-0.0491,"cams":{"side":{"x":398299.25,"y":142343.33,"yaw":-0.509,"pitch":0.085,"eye":1.65,"fov":56,"near":0.12,"sight":19},"lateral":[{"x":398299.25,"y":142343.33,"yaw":-1.107,"pitch":0.05,"eye":1.65,"fov":54,"near":0.12},{"x":398299.1,"y":142346.33,"yaw":-1.107,"pitch":0.05,"eye":1.65,"fov":54,"near":0.12},{"x":398298.96,"y":142349.32,"yaw":-1.107,"pitch":0.05,"eye":1.65,"fov":54,"near":0.12},{"x":398298.81,"y":142352.32,"yaw":-1.107,"pitch":0.05,"eye":1.65,"fov":54,"near":0.12}]}},
    {"id":"w4_detached","name":"1325 Hemlock Street NW","note":"Detached houses, upper Ward 4","plain":1,"axis":1.5708,"cams":{"side":{"x":397222.75,"y":145943.1,"yaw":1.111,"pitch":0.085,"eye":1.65,"fov":56,"near":0.12,"sight":19},"lateral":[{"x":397222.75,"y":145943.1,"yaw":0.513,"pitch":0.05,"eye":1.65,"fov":54,"near":0.12},{"x":397225.75,"y":145943.1,"yaw":0.513,"pitch":0.05,"eye":1.65,"fov":54,"near":0.12},{"x":397228.75,"y":145943.1,"yaw":0.513,"pitch":0.05,"eye":1.65,"fov":54,"near":0.12},{"x":397231.75,"y":145943.1,"yaw":0.513,"pitch":0.05,"eye":1.65,"fov":54,"near":0.12}]}},
    {"id":"w8_apartments","name":"4212 4th Street SE","note":"Garden apartments, Ward 8","plain":1,"axis":3.1416,"cams":{"side":{"x":399958.1,"y":128886.15,"yaw":2.682,"pitch":0.085,"eye":1.65,"fov":56,"near":0.12,"sight":19},"lateral":[{"x":399958.1,"y":128886.15,"yaw":2.085,"pitch":0.05,"eye":1.65,"fov":54,"near":0.12},{"x":399958.1,"y":128883.15,"yaw":2.085,"pitch":0.05,"eye":1.65,"fov":54,"near":0.12},{"x":399958.1,"y":128880.15,"yaw":2.085,"pitch":0.05,"eye":1.65,"fov":54,"near":0.12},{"x":399958.1,"y":128877.15,"yaw":2.085,"pitch":0.05,"eye":1.65,"fov":54,"near":0.12}]}},
    {"id":"f1_11th","name":"11th Street NW at Euclid","note":"Bike lanes and center line","plain":1,"axis":0.0,"cams":{"side":{"x":397660.65,"y":139481.91,"yaw":-0.1,"pitch":-0.1,"eye":1.9,"fov":60,"near":0.12,"sight":0},"lateral":[{"x":397660.65,"y":139481.91,"yaw":-0.1,"pitch":-0.1,"eye":1.9,"fov":60,"near":0.12,"sight":0},{"x":397660.65,"y":139485.91,"yaw":-0.1,"pitch":-0.1,"eye":1.9,"fov":60,"near":0.12,"sight":0},{"x":397660.65,"y":139489.91,"yaw":-0.1,"pitch":-0.1,"eye":1.9,"fov":60,"near":0.12,"sight":0},{"x":397660.65,"y":139493.91,"yaw":-0.1,"pitch":-0.1,"eye":1.9,"fov":60,"near":0.12,"sight":0}]}},
    {"id":"f6_penn","name":"Pennsylvania Avenue SE at 8th","note":"Divided avenue","plain":1,"axis":2.06,"cams":{"side":{"x":400376.49,"y":135168.28,"yaw":1.96,"pitch":-0.1,"eye":1.9,"fov":60,"near":0.12,"sight":0},"lateral":[{"x":400376.49,"y":135168.28,"yaw":1.96,"pitch":-0.1,"eye":1.9,"fov":60,"near":0.12,"sight":0},{"x":400380.02,"y":135166.4,"yaw":1.96,"pitch":-0.1,"eye":1.9,"fov":60,"near":0.12,"sight":0},{"x":400383.55,"y":135164.52,"yaw":1.96,"pitch":-0.1,"eye":1.9,"fov":60,"near":0.12,"sight":0},{"x":400387.08,"y":135162.64,"yaw":1.96,"pitch":-0.1,"eye":1.9,"fov":60,"near":0.12,"sight":0}]}},
    {"id":"f6_hst","name":"H Street NE at 13th","note":"Main street","plain":1,"axis":-1.57,"cams":{"side":{"x":401076.14,"y":136932.99,"yaw":-1.67,"pitch":-0.1,"eye":1.9,"fov":60,"near":0.12,"sight":0},"lateral":[{"x":401076.14,"y":136932.99,"yaw":-1.67,"pitch":-0.1,"eye":1.9,"fov":60,"near":0.12,"sight":0},{"x":401072.14,"y":136932.99,"yaw":-1.67,"pitch":-0.1,"eye":1.9,"fov":60,"near":0.12,"sight":0},{"x":401068.14,"y":136933.0,"yaw":-1.67,"pitch":-0.1,"eye":1.9,"fov":60,"near":0.12,"sight":0},{"x":401064.14,"y":136933.0,"yaw":-1.67,"pitch":-0.1,"eye":1.9,"fov":60,"near":0.12,"sight":0}]}}];
  const origin = () => root.Stage.X.origin();
  function cam(c, like = {}) { if (!c) return null; if (c.st) c = { ...c, ...c.st }; const o = origin(), far = Math.abs(c.x) > 60000 || Math.abs(c.y) > 60000, q = { ...like, ...c }; if (![q.x, q.y, q.yaw].every(Number.isFinite)) return null; return { x: q.x - (far ? o[0] : 0), y: q.y - (far ? o[1] : 0), yaw: q.yaw, pitch: q.pitch || 0, eye: q.eye || 1.6, fov: q.fov || FOV, near: q.near || .3, sight: q.sight || 0 }; }
  let made = null, madeFor = null, chosen = null;
  const scenes = () => [...((root.Showcase && root.Showcase.scenes) || []), ...PLAIN].filter(s => s.cams && s.cams.side && [s.cams.side.x, s.cams.side.y, s.cams.side.yaw].every(Number.isFinite));   // must not need the map: this runs while the page is still loading
  function route() {
    const S = scenes(), sc = S.find(s => s.id === chosen) || S[0] || STANDIN; if (made && madeFor === sc) return made;
    const side = cam(sc.cams.side), L = [].concat(sc.cams.lateral || []).map(c => cam(c, sc.cams.side)).filter(Boolean).map(c => [Math.hypot(c.x - side.x, c.y - side.y), c]).filter(a => a[0] < 25).sort((a, b) => b[0] - a[0]);
    const A = [].concat(sc.cams.lateral || []).map(c => cam(c, sc.cams.side)).filter(Boolean), Z = A[A.length - 1]; let axis = sc.axis, end = L[0] && L[0][0] >= 3 ? L[0][1] : null;                                // walk to the farthest sideways camera
    if (axis == null && Z && Math.hypot(Z.x - A[0].x, Z.y - A[0].y) > 1) axis = Math.atan2(Z.x - A[0].x, Z.y - A[0].y);   // the sideways cameras line up with the street
    if (axis == null) axis = end ? Math.atan2(end.x - side.x, end.y - side.y) : side.yaw;
    if (!end) end = { ...side, x: side.x + Math.sin(axis) * 6, y: side.y + Math.cos(axis) * 6 };
    if (Math.cos(axis - side.yaw) < 0) axis += Math.PI;                                             // arrive from behind the viewer
    madeFor = sc; return made = { id: sc.id, name: sc.name, plain: !!sc.plain, side, end, axis };
  }
  // The approach comes down along the street, over its middle, always looking at one fixed point 25 m ahead of the final camera.
  // At the end that gives exactly the final camera, so nothing has to be blended or snapped.
  function glide(q, e, axis) {
    const K = 6, dh = (TOP - e.eye) * (Math.exp(-K * q) - Math.exp(-K)) / (1 - Math.exp(-K)), back = .9 * dh + 45 * (1 - Math.exp(-dh / 14)), out = 7.5 * soft01((dh - .8) / 5) * Math.exp(-dh / 400);   // over the street until about 5 m up, then in under the tree crowns and over the parked cars
    const s = Math.sin(axis) * Math.cos(e.yaw) - Math.cos(axis) * Math.sin(e.yaw) > 0 ? 1 : -1;      // which side of the street line is away from the houses
    const x = e.x - Math.sin(axis) * back + s * Math.cos(axis) * out, y = e.y - Math.cos(axis) * back - s * Math.sin(axis) * out, h = e.eye + dh;
    const ax = e.x + Math.sin(e.yaw) * 25, ay = e.y + Math.cos(e.yaw) * 25, ah = e.eye + 25 * Math.tan(e.pitch), D = Math.hypot(ax - x, ay - y);
    return { x, y, eye: h, yaw: Math.atan2(ax - x, ay - y), pitch: Math.atan2(ah - h, D), fov: lerp(e.fov, FOV, clamp(dh / (LOW - e.eye), 0, 1)), near: h < LOW ? lerp(e.near, .3, clamp(dh / 3, 0, 1)) : undefined };
  }
  function pose(u) {
    const r = route(), t = clamp(u, 0, 1) * TOTAL, a = SECONDS.approach, w = SECONDS.walk; let p, phase;
    if (t <= a) { phase = 'approach'; p = glide(ease(t / a), r.side, r.axis); }
    else if (t <= a + w) { phase = 'walk'; const j = (t - a) / w, k = soft01(j), m = soft01(j / .42), s = r.side, e = r.end, sx = Math.sin(r.axis), cy = Math.cos(r.axis), along = ((e.x - s.x) * sx + (e.y - s.y) * cy) * k, over = ((e.x - s.x) * cy - (e.y - s.y) * sx) * m;   // step across the sidewalk early, before the first tree
      p = { x: s.x + sx * along + cy * over, y: s.y + cy * along - sx * over, eye: lerp(s.eye, e.eye, k), yaw: turn(s.yaw, e.yaw, k), pitch: lerp(s.pitch, e.pitch, k), fov: lerp(s.fov, e.fov, k), near: lerp(s.near, e.near, k) }; }
    else { phase = 'leave'; p = glide(1 - ease((t - a - w) / SECONDS.leave), r.end, r.axis); }
    return { ...p, phase, t };
  }
  // One free camera all the way down. The map's ordinary camera is parked over the same block, so leaving street view lands nearby.
  function place(p) {
    const V = R().V, s = route().side; Object.assign(V, { x: s.x, y: s.y, d: 170, pitch: .4, yaw: s.yaw }); V.st = { x: p.x, y: p.y, yaw: p.yaw, pitch: p.pitch, eye: p.eye, fov: p.fov, near: p.near, clear: s.sight ? { ...s, axis: route().axis } : null };
    $('street').setAttribute('aria-pressed', p.eye < 12); R().redraw(); return p;
  }
  // Stopped in the air: give the ordinary map camera exactly the same view, so dragging and zooming work as usual.
  function land() { const V = R().V, s = V.st; if (!s || !(s.eye > 2.5) || s.pitch > -.1) return; const d = s.eye / Math.sin(-s.pitch), c = Math.cos(s.pitch) * d; V.st = null; Object.assign(V, { x: s.x + Math.sin(s.yaw) * c, y: s.y + Math.cos(s.yaw) * c, d, pitch: -s.pitch, yaw: s.yaw }); $('street').setAttribute('aria-pressed', false); R().redraw(); }
  const path = u => place(pose(u));

  // ---------- fly there ----------
  let flying = null, running = null;
  function stopFly() { if (!flying) return; flying = null; land(); ui(); }
  async function fly(seconds = SECONDS.approach) {
    if (running || flying) return; const me = flying = {}; ui(); const U1 = SECONDS.approach / TOTAL, V = R().V, st = root.Stage.get('showcase');
    if (route().plain) { if (!root.Stage.get('street').on) root.Stage.set('street', true); if (st && st.on) root.Stage.set('showcase', false); } else if (st && !st.on) { root.Stage.set('showcase', true); }
    if (root.matchMedia('(prefers-reduced-motion:reduce)').matches) { path(U1); return stopFly(); }
    let t0 = null; const step = now => { if (flying !== me) return; t0 = t0 ?? now; const k = (now - t0) / 1000 / seconds; path(Math.min(1, k) * U1); if (k >= 1) return stopFly(); requestAnimationFrame(step); }; requestAnimationFrame(step);
  }
  const MOVE = /^(arrow.*|[wasdqerf])$/i;
  addEventListener('keydown', e => { if (e.key === 'Escape' && (flying || running)) { e.stopImmediatePropagation(); e.preventDefault(); stopFly(); cancel(); } else if (flying && MOVE.test(e.key) && !/input|select|textarea/i.test(e.target.tagName)) stopFly(); }, true);
  for (const n of ['pointerdown', 'wheel', 'touchstart']) $('c').addEventListener(n, e => { if (running) { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); } else stopFly(); }, { capture: true, passive: false });

  // ---------- measuring ----------
  // A showcase scene only loads when the camera is near it, so stand there first and then wait for it.
  const ready = async me => { const S = root.Showcase; if (!S || route().plain) return; path(SECONDS.approach / TOTAL); const t0 = performance.now(); while (performance.now() - t0 < 40000 && !(typeof S.ready === 'function' ? S.ready() === true || S.ready() && S.ready().then : true)) { if (me) check(me); R().redraw(); await wait(100); } };
  const cancel = () => { if (running) running.stop = running.stop || 'Stopped.'; }, check = me => { if (me.stop) throw Error(me.stop); };
  const rank = (a, p) => a.length ? a[Math.min(a.length - 1, Math.max(0, Math.ceil(p * a.length) - 1))] : null, r1 = v => v == null ? null : Math.round(v * 10) / 10;
  const summary = f => { const a = f.slice().sort((x, y) => x - y); return { frames: a.length, median: r1(rank(a, .5)), p95: r1(rank(a, .95)), worst: r1(a[a.length - 1]), stalls: a.filter(v => v > TARGET.stall).length }; };
  const mid = a => rank(a.slice().sort((x, y) => x - y), .5), top_ = a => a.length ? Math.max(...a) : 0;
  const frame = () => new Promise(r => requestAnimationFrame(r));
  async function settle(me, max = 25000) { const t0 = performance.now(); let was = '', since = t0; while (performance.now() - t0 < max) { check(me); if (me.lock) me.lock(); R().redraw(); await wait(120); const N = R().N, q = [R().tiles.size, N.cells, R().ren.info.memory.geometries, [...R().tiles.values()].filter(t => t.near).length].join(); if (q !== was || N.busy() || root.Street && root.Street.busy && root.Street.busy() || root.Showcase && root.Showcase.busy && root.Showcase.busy()) { was = q; since = performance.now(); } if (performance.now() - since > 1500) break; } return Math.round(performance.now() - t0); }
  const quality = () => ({ lighter: root.Look.light(), ratio: R().ren.getPixelRatio(), fine: $('fine').checked });

  // One flight. Every animation frame is timed and every frame is redrawn. Shadow maps are counted apart from the picture.
  async function flight(me, seconds) {
    const { ren, N } = R(), I = ren.info, auto = I.autoReset, maps = N.maps, own = Object.prototype.hasOwnProperty.call(N, 'maps'); let sh = null; const rows = [], main = [], calls = [], shadow = [], shadowCalls = [], events = [];
    I.autoReset = false; N.maps = function () { I.reset(); maps.call(N); sh = [I.render.triangles, I.render.calls]; I.reset(); };
    let q0 = quality(), disturbed = 0, seen = R().frames; const first = q0;
    try {
      path(0); if (me.lock) me.lock(); await frame(); await frame(); let t0 = performance.now(), last = null, phase = 'approach'; t0 = await frame(); last = t0;
      for (;;) {
        const p = path((last - t0) / 1000 / seconds); phase = p.phase; if (me.lock && me.lock()) disturbed++;
        const now = await frame(); check(me); const gap = now - last; last = now; if (gap > 0) rows.push([gap, phase]);
        if (R().frames !== seen) { seen = R().frames; main.push(I.render.triangles); calls.push(I.render.calls); if (sh && sh[1]) { shadow.push(sh[0]); shadowCalls.push(sh[1]); } sh = null; }
        const q = quality(); if (JSON.stringify(q) !== JSON.stringify(q0)) { events.push({ at: r1((now - t0) / 1000), from: q0, to: q }); q0 = q; }
        if ((now - t0) / 1000 >= seconds) break;
      }
    } finally { if (own) N.maps = maps; else delete N.maps; I.autoReset = auto; }
    const f = rows.map(r => r[0]), parts = {}; for (const k in SECONDS) parts[k] = summary(rows.filter(r => r[1] === k).map(r => r[0]));
    return { ...summary(f), parts, drawn: main.length, calls: mid(calls), callsMax: top_(calls), triangles: mid(main), trianglesMax: top_(main), shadowRedraws: shadow.length, shadowTriangles: mid(shadow), shadowTrianglesMax: top_(shadow), shadowCalls: mid(shadowCalls), start: first, end: q0, changes: events, sizeReset: disturbed, intervals: f.map(r1) };
  }

  const BOX = { night: false, zcol: false, mark: false, limit: false, fine: true, trees: true, sight: true, houses: true }, KEY = 'rezone-dc.stage.v1';
  const tick = (i, v) => { const e = $(i); if (e && e.checked !== v) { e.checked = v; if (e.onchange) e.onchange({ target: e }); } };
  const peek = b => $('hold').dispatchEvent(new KeyboardEvent(b ? 'keydown' : 'keyup', { key: 'Enter' }));   // the page's own "see today", so no rezoning is lost
  const keep = fn => { let s = null; try { s = localStorage.getItem(KEY); } catch (e) { /* private window */ } fn(); try { if (s == null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, s); } catch (e) { /* private window */ } };   // the test never changes your saved choices
  const setMode = m => keep(() => root.Stage.mode(m));
  const about = () => { const gl = R().ren.getContext(), d = gl.getExtension('WEBGL_debug_renderer_info'), a = navigator.userAgent, v = n => (a.match(new RegExp(n + '/([\\d.]+)')) || [])[1]; return { gpu: String((d && gl.getParameter(d.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER)), browser: v('Edg') ? 'Edge ' + v('Edg') : v('Firefox') ? 'Firefox ' + v('Firefox') : v('Chrome') ? 'Chrome ' + v('Chrome') : v('Version') ? 'Safari ' + v('Version') : a, screenRatio: devicePixelRatio, window: [innerWidth, innerHeight], userAgent: a }; };

  async function run(o = {}) {
    if (running) return null; stopFly(); o = { kind: 'matched', warm: 3, cold: true, modes: ['scale', 'street', 'roads'], seconds: TOTAL, settle: 25000, w: 1440, h: 900, ...o };
    const me = running = { stop: '' }, { V, ren, cam } = R(), L = root.Look, S = root.Stage, C = root.Contact, matched = o.kind !== 'native', light = o.kind === 'matched-light';
    const was = { V: { ...V, st: V.st && { ...V.st } }, noAuto: R().noAuto, layers: S.layers.map(l => [l.name, !!l.on]), contact: !!(C && C.on), look: { preset: L.state.preset, quality: L.state.quality, on: { ...L.state.on } }, motion: R().Motion.hold, box: {}, fit: $('c').style.objectFit, pressed: $('street').getAttribute('aria-pressed') };
    R().Motion.hold = true;   // these tests keep the size fixed, as before
    for (const i in BOX) was.box[i] = $(i).checked; let peeked = false, out = null, fail = null; ui();
    const hide = () => { if (document.hidden) me.stop = 'Stopped because the tab was hidden. Keep it in front and run again.'; }; document.addEventListener('visibilitychange', hide);
    const total = o.modes.length * (o.warm + (o.cold ? 1 : 0)); let done = 0; const T0 = performance.now(), say = s => { me.text = s; const left = Math.max(1, Math.ceil(((total - done) * (o.seconds + 3) + 5) / 60)); $('cmpMsg').textContent = `${s} About ${left} ${left === 1 ? 'minute' : 'minutes'} left.`; };
    try {
      say('Getting ready.'); await wait(900);
      if (R().sites.size) { peek(true); peeked = true; }
      const fresh = () => { for (const i in BOX) tick(i, BOX[i]); L.state.preset = 'day'; for (const k in L.state.on) L.state.on[k] = true; if (matched) L.state.quality = light ? 'light' : 'auto'; R().noAuto = matched; L.apply(); R().quality(); if (me.lock) me.lock(); };
      if (matched) { $('c').style.objectFit = 'contain'; me.lock = () => { const c = ren.domElement; if (ren.getPixelRatio() === 1 && c.width === o.w && c.height === o.h && Math.abs(cam.aspect - o.w / o.h) < 1e-6) return false; ren.setPixelRatio(1); ren.setSize(o.w, o.h, false); cam.aspect = o.w / o.h; return true; }; }
      fresh(); const r = route(); let a = await frame(), n = R().frames; const gaps = [], T1 = a; while (gaps.length < 40 && a - T1 < 8000) { check(me); const b = await frame(); if (R().frames === n) gaps.push(b - a); n = R().frames; a = b; }   // the screen's own pace, from frames with nothing drawn
      out = { tool: 'Rezone DC comparison, Round 7F', when: new Date().toISOString(), kind: o.kind, ...about(), refresh: r1(mid(gaps)), canvas: matched ? [o.w, o.h, 1] : [ren.domElement.width, ren.domElement.height, ren.getPixelRatio()], light: 'day', quality: L.state.quality, paint: document.querySelector('input[name=paint]:checked')?.value, rezoning: 'hidden', route: r.name, routeId: r.id, seconds: o.seconds, seed: 'tree shapes and colors depend only on position', pageLoadMs: pageLoad, modes: {} };
      for (const m of o.modes) {
        setMode(m); if (m === 'show') { say(`${NAMES[m]}: loading the block.`); await ready(me); } fresh(); const q = out.modes[m] = { name: NAMES[m], warm: [] };
        if (o.cold) { say(`${NAMES[m]}: loading the area again.`); path(0); const t = performance.now(); q.reload = await R().restyle(); q.rebuildMs = Math.round(performance.now() - t); check(me); if (me.lock) me.lock(); say(`${NAMES[m]}: first flight.`); q.cold = await flight(me, o.seconds); done++; }
        for (const u of [SECONDS.approach / TOTAL, (SECONDS.approach + SECONDS.walk) / TOTAL, 0]) { path(u); await settle(me, o.settle); }
        fresh();
        for (let i = 0; i < o.warm; i++) { say(`${NAMES[m]}: flight ${i + 1} of ${o.warm}.`); path(0); await settle(me, Math.min(4000, o.settle)); q.warm.push(await flight(me, o.seconds)); done++; }
        q.all = summary(q.warm.flatMap(w => w.intervals)); for (const k of ['calls', 'triangles', 'shadowTriangles', 'shadowCalls']) q[k] = mid(q.warm.map(w => w[k]).filter(v => v != null)); for (const k of ['callsMax', 'trianglesMax', 'shadowTrianglesMax']) q[k] = top_(q.warm.map(w => w[k]));
        path(SECONDS.approach / TOTAL); await settle(me, o.settle); const s = R().stats(0); if (me.lock) me.lock(); const px = ren.getDrawingBufferSize(new T.Vector2()), on = !!(C && C.active);   // contact shading's own targets: 4x color and depth, their resolved copies, two half-size
        q.atSidewalk = { contact: on, contactMB: on ? Math.round(px.x * px.y * 42 / 1048576) : 0, triangles: s.main.triangles, calls: s.main.calls, shadowTriangles: s.passes.triangles, geometryMB: s.geometryMB, textureMB: s.textureMB, scriptMB: s.heapMB, trees: s.trees, geometries: ren.info.memory.geometries, textures: ren.info.memory.textures, programs: ren.info.programs.length, tiles: s.tiles };
        if (o.after) await o.after(m, me);
      }
      out.minutes = r1((performance.now() - T0) / 60000); out.verdict = verdict(out); Compare.last = out;
    } catch (e) { fail = e; if (!me.stop) console.error('Comparison', e); } finally {
      document.removeEventListener('visibilitychange', hide); const back = [
        () => { keep(() => { for (const [n, v] of was.layers) S.set(n, v); }); if (C && !!C.on !== was.contact) C.set(was.contact); },
        () => { Object.assign(L.state, { preset: was.look.preset, quality: was.look.quality }); Object.assign(L.state.on, was.look.on); R().noAuto = was.noAuto; R().Motion.hold = was.motion; $('c').style.objectFit = was.fit; },
        () => { for (const i in BOX) tick(i, was.box[i]); }, () => { if (peeked) peek(false); }, () => { L.apply(); R().quality(); if (L.sync) L.sync(); },
        () => { delete V.st; Object.assign(V, was.V); $('street').setAttribute('aria-pressed', was.pressed); R().redraw(); }]; for (const f of back) try { f(); } catch (e) { console.error('Comparison restore', e); }
      running = null; ui(); $('cmpMsg').textContent = fail ? (me.stop || 'The comparison failed: ' + fail.message) + ' Your settings and view are back as they were.' : 'Done. Your settings and view are back as they were.';
    }
    if (!fail) show(out); return fail ? null : out;
  }

  // ---------- results ----------
  const soft = g => /swiftshader|llvmpipe|softpipe|software|basic render/i.test(g), M = n => n == null ? '–' : (n / 1e6).toFixed(2) + ' M', nn = v => v == null ? '–' : Number(v).toLocaleString('en-US');
  function verdict(o) {
    const V = [], first = o.modes.base ? 'base' : Object.keys(o.modes)[0], b = o.modes[first] && o.modes[first].all, sw = soft(o.gpu), meet = (v, t) => sw ? 'not judged against' : v <= t ? 'meets' : 'MISSES';
    if (soft(o.gpu)) V.push('SOFTWARE RENDERER. These times say nothing about a Mac. Only the counts are useful.');
    if (!sw && o.refresh > 30) V.push(`The browser only offered a frame every ${o.refresh} ms before the test began. Turn off Low Power Mode, plug in and run again.`);
    if (b) V.push(`Baseline, ${NAMES[first]}: median ${b.median} ms ${meet(b.median, TARGET.median)} ${TARGET.median}, p95 ${b.p95} ms ${meet(b.p95, TARGET.p95)} ${TARGET.p95}.`);
    for (const m of ['scale', 'street', 'roads', 'show']) { const q = o.modes[m] && o.modes[m].all; if (!q || m === first) continue; const k = b ? (q.p95 / b.p95 - 1) * 100 : null; let s = `${NAMES[m]}: median ${q.median} ms ${meet(q.median, TARGET.median)} ${TARGET.median}, p95 ${q.p95} ms ${meet(q.p95, TARGET.p95)} ${TARGET.p95}`; if (b) s += o.kind === 'native' ? `, p95 ${k > 0 ? '+' : ''}${k.toFixed(0)}% against ${NAMES[first]} (quality was free to change, so not a matched comparison)` : `, p95 ${k > 0 ? '+' : ''}${k.toFixed(0)}% against ${NAMES[first]} ${meet(q.p95, b.p95 * TARGET.worse)} the 10% limit`; V.push(s + (m === 'show' ? '. The showcase is allowed to go over.' : '.')); }
    if (!sw && b && (b.median > TARGET.median || b.p95 > TARGET.p95)) V.push('The baseline misses a target by itself, so that miss is not new in 7E.');
    for (const m in o.modes) { const q = o.modes[m], all = [...q.warm, ...(q.cold ? [q.cold] : [])], c = all.flatMap(w => w.changes), z = all.reduce((n, x) => n + x.sizeReset, 0); if (c.length) V.push(`${NAMES[m]}: quality changed during the test, ${c.map(e => `at ${e.at} s to ${e.to.lighter ? 'Lighter' : 'full'}, ratio ${e.to.ratio}${e.to.fine ? '' : ', fine detail off'}`).join('; ')}.`); if (z) V.push(`${NAMES[m]}: the window was resized ${z} times and the test size was put back each time.`); }
    return V;
  }
  const ROWS = [['Median frame, ms', q => q.all.median], ['p95 frame, ms', q => q.all.p95], ['Worst frame, ms', q => q.all.worst], ['Stalls over 100 ms', q => q.all.stalls], ['Frames timed', q => q.all.frames], ['Each flight, median / p95', q => q.warm.map(w => `${w.median}/${w.p95}`).join('  ')], ['First flight, median / p95', q => q.cold ? `${q.cold.median}/${q.cold.p95}` : '–'], ['First flight, stalls', q => q.cold ? q.cold.stalls : '–'], ['Rebuild all loaded squares, s', q => q.rebuildMs == null ? '–' : (q.rebuildMs / 1000).toFixed(1)], ['  squares; files/read/build', q => q.reload ? `${q.reload.squares}; ${[q.reload.files, q.reload.read, q.reload.build].map(v => (v / 1000).toFixed(1)).join('/')}` : '–'], ['  waiting while pictures drew, s', q => q.reload ? (q.reload.wait / 1000).toFixed(1) + (q.reload.resized ? ', resized' : '') : '–'], ['Draw calls, typical / most', q => `${nn(q.calls)} / ${nn(q.callsMax)}`], ['Triangles, typical', q => M(q.triangles)], ['Triangles, most', q => M(q.trianglesMax)], ['Shadow triangles, per redraw', q => M(q.shadowTriangles)], ['Shapes held', q => nn(q.atSidewalk.geometries)], ['Shapes, MB', q => nn(q.atSidewalk.geometryMB)], ['Images held', q => nn(q.atSidewalk.textures)], ['Images, MB', q => nn(q.atSidewalk.textureMB)], ['Contact shading, MB', q => nn(q.atSidewalk.contactMB)], ['Quality at end', q => { const e = q.warm.length ? q.warm[q.warm.length - 1].end : null; return e ? `${e.lighter ? 'Lighter' : 'full'}, ratio ${r1(e.ratio)}${e.fine ? '' : ', fine off'}` : '–'; }]];
  const KIND = { matched: 'Matched', 'matched-light': 'Matched, Lighter quality', native: 'As I use it' };
  function text(o) {
    const ms = Object.keys(o.modes), pad = (s, n) => String(s).padEnd(n), W = 30, lines = [`REZONE DC, ROUND 7F COMPARISON  ${o.when.slice(0, 16).replace('T', ' ')} UTC`, `Test: ${KIND[o.kind]}, ${o.canvas[0]} x ${o.canvas[1]} pixels, ratio ${o.canvas[2]}, quality ${o.quality}`, `Browser: ${o.browser}`, `Graphics: ${o.gpu}`, `Screen ratio ${o.screenRatio}, window ${o.window.join(' x ')}, idle frame ${o.refresh} ms`, `Route: ${o.route}, ${o.seconds} s, clear afternoon, no rezoning shown`, `Opening the page to first map picture: ${o.pageLoadMs == null ? 'not recorded' : (o.pageLoadMs / 1000).toFixed(1) + ' s'}${loadHid ? ' (the tab was hidden for part of it, so do not use this)' : ''}`, '', pad('', W) + ms.map(m => pad(NAMES[m], 26)).join('')];
    for (const [n, f] of ROWS) lines.push(pad(n, W) + ms.map(m => pad(f(o.modes[m]), 26)).join('')); return [...lines.map(l => l.trimEnd()), '', ...o.verdict.map(v => '- ' + v)].join('\n');
  }
  function show(o) {
    const box = $('cmpOut'), ms = Object.keys(o.modes); box.hidden = false; const tb = $('cmpTab'); tb.replaceChildren(); const row = (c, h) => { const tr = tb.insertRow(); c.forEach((v, i) => { const e = document.createElement(i && !h ? 'td' : 'th'); e.scope = h ? 'col' : 'row'; e.textContent = v; tr.append(e); }); };
    row(['', ...ms.map(m => ({ base: '7B/7C', scale: '7D', street: '7E', roads: '7F', show: 'Showcase' })[m])], true); for (const i of [0, 1, 3, 11, 12, 14]) row([ROWS[i][0], ...ms.map(m => ROWS[i][1](o.modes[m]))]);
    $('cmpVerdict').replaceChildren(...o.verdict.map(v => { const li = document.createElement('li'); li.textContent = v; return li; })); $('cmpText').value = text(o);
  }
  async function copy() { const t = $('cmpText'); let ok = false; try { await navigator.clipboard.writeText(t.value); ok = true; } catch (e) { t.focus(); t.select(); try { ok = document.execCommand('copy'); } catch (e2) { /* the text stays selected */ } } $('cmpMsg').textContent = ok ? 'Copied. Paste it into your message.' : 'Press Command-C to copy the selected text.'; }
  function save() { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify(Compare.last)], { type: 'application/json' })); a.href = u; a.download = `rezone-dc-7f-${Compare.last.kind}-${Compare.last.browser.split(' ')[0].toLowerCase()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }

  // ---------- the one-minute check: one fixed drag over Petworth, with fewer pixels while moving off and on ----------
  // Everything but the 3D resolution is the same in every pass, and what was really on the map is written down for every frame. If anything a person would
  // notice changed, the result says it is not valid and why. The scene, the camera and every setting go back afterwards, however it ends.
  const WIDE = 3.5e6, HOME = { x: 397775, y: 141040, d: 640, pitch: .62, yaw: -.12 };   // over Georgia Ave-Petworth, looking north (EPSG:26985)
  // seconds of a 10-second pass: rest, fast sweep there, rest, fast sweep back, rest, slow drift in with a turn, rest
  const LEG = [[.6, 2, 0, 1], [2.8, 4.2, 1, 0], [5, 8.4, 0, 2]];
  function drag(t) {   // t in 0..10 -> where the camera is, and whether it is moving
    let k = 0, on = false; for (const [a, b, p, q] of LEG) if (t >= a) { k = lerp(p, q, soft01((t - a) / (b - a))); on = t < b; if (q === 2 || on) break; } const slow = LEG[2], in_ = t > slow[0], a = in_ ? 0 : k, c = in_ ? k / 2 : 0, r = 330 * a + 90 * c, y = HOME.yaw;
    return { x: HOME.x + Math.cos(y) * r + Math.sin(y) * 70 * c, y: HOME.y - Math.sin(y) * r + Math.cos(y) * 70 * c, d: HOME.d - 60 * c, pitch: HOME.pitch, yaw: y + .35 * c, on };
  }
  const box = i => !!($(i) && $(i).checked);
  // What stops the check from starting, and the one thing that fixes it.
  const needs = () => { const L = [], S = root.Look.state; if (!R().simple) L.push(['simple', 'The check runs in Simple.', '']); if (S.quality !== 'auto') L.push(['auto', `The check needs Automatic quality. It is on ${S.quality === 'high' ? 'Sharpest' : 'Lighter'}.`, 'Use Automatic']); if (!box('fine')) L.push(['fine', 'The check needs Fine detail on, or it would time an emptier city.', 'Turn on Fine detail']); if (!box('trees')) L.push(['trees', 'The check needs Trees on.', 'Turn on Trees']); return L; };
  const fix = k => { if (k === 'auto') { root.Look.quality('auto'); R().quality(); root.Look.sync(); } else if (k === 'fine' || k === 'trees') tick(k, true); };
  // settings a person could notice, and the scenario, as text to compare
  const settings = () => { const L = root.Look; return JSON.stringify([L.state.quality, L.state.preset, L.state.on, !!L.dark, ['fine', 'trees', 'furn', 'sight', 'mark', 'zcol', 'night', 'limit'].map(box), root.Contact.on, root.Stage.layers.map(l => [l.name, !!l.on]), L.light()]); };
  const scenario = () => { const s = R().simple && R().simple.state; return s ? JSON.stringify([s.stations, s.miles, s.corridors, s.lots, s.drawn, s.type, s.share, s.respect, s.result && [s.result.homes, s.result.was, s.result.sel.length], R().nb.visible]) : 'left Simple'; };
  // what is drawn around the camera
  const city = () => { const T_ = [...R().tiles.values()], G = T_.filter(t => t.near && t.near.gm), N = R().N.trees_; return { squares: T_.length, streets: G.filter(t => t.near.gm.visible && t.nearU.value === 1).length, trees: N[0] + N[1], houses: R().N.cells, proposals: R().sites.size, fine: R().U.fine.value }; };
  const sizeNow = () => [$('map').clientWidth, $('map').clientHeight, devicePixelRatio].join();
  async function pan(o = {}) {
    if (running) return null; const stop0 = needs(); if (stop0.length) return { valid: false, reason: stop0[0][1], text: stop0.map(n => n[1]).join(' '), blocked: stop0 }; stopFly(); o = { seconds: 8, quiet: 700, load: 60000, scene: true, ...o };
    const me = running = { stop: '' }, { V, ren, N } = R(), M_ = R().Motion, H = ren.domElement, was = { V: { ...V, st: V.st && { ...V.st } }, on: M_.on, hold: M_.hold, noAuto: R().noAuto, need: M_.need }, passes = [], log = [], why = new Set(), O = origin(), full = R().full[0] * R().full[1], area = () => R().drawn[0] * R().drawn[1], view0 = sizeNow(), T0 = performance.now(); let back = null, fail = null; ui();
    const bar = document.createElement('div'); bar.id = 'chk'; bar.setAttribute('role', 'status'); bar.innerHTML = '<span></span><button type="button">Cancel</button>'; const say = s => { bar.firstChild.textContent = s; }; bar.lastChild.onclick = () => cancel(); $('map').append(bar); bar.lastChild.focus();
    const still_ = ['scard', 'find', 'bar', 'nav', 'panel'].map($).filter(e => e && !e.inert); still_.forEach(e => { e.inert = true; });
    const keysOff = e => { if (e.key !== 'Escape' && !bar.contains(e.target)) { e.stopImmediatePropagation(); if (e.key !== 'Tab') e.preventDefault(); } }; addEventListener('keydown', keysOff, true);
    const hide = () => { if (document.hidden) me.stop = 'the tab was hidden'; }; document.addEventListener('visibilitychange', hide); hide();
    const watch = tag => { if (sizeNow() !== view0) why.add('the window changed size'); if (me.set && settings() !== me.set) why.add('a setting changed'); if (me.scn && scenario() !== me.scn) why.add('the scenario changed'); const c = city(); if (!box('fine') || !c.fine) why.add('Fine detail went off'); if (!box('trees') || me.trees && !c.trees) why.add('the trees went away'); if (me.streets && c.streets < me.streets) why.add('streets and sidewalks went away'); const q = `${tag}: ${c.streets} streets, ${c.houses} house groups, ${c.proposals} proposals, fine ${c.fine}`; if (log[log.length - 1] !== q && log.length < 400) log.push(q); return c; };
    const at = t => { const p = drag(t); Object.assign(V, { x: p.x - O[0], y: p.y - O[1], d: p.d, pitch: p.pitch, yaw: p.yaw, st: null }); R().redraw(); return p; };
    const S_ = o.seconds / 10, rest = async (t, ms, max) => { const a = performance.now(); let q = '', since = a; for (;;) { at(t); await wait(60); check(me); const n = JSON.stringify([city(), ren.info.memory.geometries]) + (N.busy() || root.Street && root.Street.busy && root.Street.busy() || root.Marks && root.Marks.busy && root.Marks.busy() || R().simple && (R().simple.busy() || R().simple.state.busy) ? performance.now() : ''); if (n !== q) { q = n; since = performance.now(); } if (performance.now() - since > ms) return true; if (performance.now() - a > max) return false; } };
    const count = async t => { at(t); await frame(); N.trees(true); return watch(`rest ${t}`); };
    async function pass(kind, timed) {
      M_.on = kind === 'on'; M_.hold = false; M_.need = timed ? me.need || 0 : 0; await rest(0, o.quiet, 8000); const A = await count(0); await frame(); await frame(); const f = [], res = [], tri = [], px = []; let reduced = false; const c0 = M_.changes, low = { ...A }; let t0 = await frame(), last = t0, end = null, seen = R().frames, drew = 0;
      for (;;) {
        const t = (last - t0) / 1000 / S_, p = at(Math.min(10, t)), n = await frame(); check(me); const now = drag(Math.min(10, (n - t0) / 1000 / S_)), s = area(); if (R().frames !== seen) { drew++; seen = R().frames; }
        if (p.on || now.on) { f.push(n - last); px.push(s); if (s < full) reduced = true; end = null; } else if (px.length) { if (end == null) end = (LEG.filter(l => t >= l[1]).pop() || [0, 0])[1] * S_ * 1000 + t0; if (end > 0 && s === full) { if (reduced) res.push(n - end); reduced = false; end = -1; } }
        tri.push(ren.info.render.triangles > 10 ? ren.info.render.triangles : 0); const c = watch(kind); for (const k in low) low[k] = Math.min(low[k], c[k]); last = n; if (n - t0 > o.seconds * 1000) break;
      }
      const sharp = await rest(10, o.quiet, 8000) && area() === full, Z = await count(10); if (!sharp) why.add('the picture was not back at full size at the end'); if (timed) passes.push({ kind, moving: f, back: res, px, tri: top_(tri), start: A, end: Z, low, changes: M_.changes - c0, drew }); else me.need = M_.need;
    }
    let out = null;
    try {
      await wait(300); check(me); M_.hold = false; R().noAuto = false; at(0); if (o.scene) { say('Setting up Petworth, Large…'); back = await R().simple.scene(() => check(me)); }
      me.set = settings(); say('Loading the area…'); const t9 = performance.now(); for (const t of [0, 2.4, 10, 0]) await rest(t, 1500, Math.max(4000, o.load - (performance.now() - t9))); me.scn = scenario(); const c = await count(0); me.streets = 1; me.trees = c.trees; if (!c.proposals) why.add('no new buildings were in view'); if (!c.streets) why.add('the streets had not loaded');
      const plan = [['on', false], ['off', true], ['on', true], ['on', true], ['off', true]]; let i = 0; for (const [k, timed] of plan) { say(`Checking the speed, ${++i} of ${plan.length}. Leave the map alone.`); await pass(k, timed); }
      // the same places must have held the same things in every pass
      const P0 = passes[0]; for (const p of passes) for (const w of ['start', 'end']) for (const k in p[w]) if ((k === 'houses' || k === 'squares' ? Math.abs(p[w][k] - P0[w][k]) > .05 * P0[w][k] : p[w][k] !== P0[w][k])) if (!me.differ) { me.differ = true; why.add(`the passes did not show the same city (${k} ${P0[w][k]} and ${p[w][k]})`); }
      if (passes.some(p => p.low.proposals < .98 * P0.low.proposals)) why.add('fewer new buildings were drawn in one pass');
    } catch (e) { fail = e; if (!me.stop) { console.error('Speed check', e); why.add('the check failed: ' + e.message); } else why.add(me.stop === 'Stopped.' ? 'it was cancelled' : me.stop); }
    finally {
      removeEventListener('keydown', keysOff, true); document.removeEventListener('visibilitychange', hide);
      M_.on = was.on; M_.hold = was.hold; M_.need = was.need; R().noAuto = was.noAuto; if (back) { say('Putting your map back…'); try { await back(); } catch (e) { console.error('Speed check, restoring', e); } }
      delete V.st; Object.assign(V, was.V); still_.forEach(e => { e.inert = false; }); bar.remove(); running = null; ui(); R().redraw();
    }
    const a = about(), of = k => passes.filter(p => p.kind === k), sw = soft(a.gpu), sum = {}; for (const k of ['off', 'on']) { const L = of(k), f = L.flatMap(p => p.moving); if (!f.length) continue; const x = L.flatMap(p => p.px); sum[k] = { ...summary(f), freezes: f.filter(v => v > 250).length, px: [Math.min(...x), Math.max(...x)], recovery: L.flatMap(p => p.back).length ? Math.round(Math.max(...L.flatMap(p => p.back))) : null, tri: Math.max(...L.map(p => p.tri)), each: L.map(p => { const q = summary(p.moving); return `${q.median}/${q.p95}`; }).join(', ') }; }
    const valid = !why.size && !!sum.on && !!sum.off, scaled = sum.on && sum.on.px[0] < full, m = n => (n / 1e6).toFixed(2), wide = full >= WIDE, F = sum.on, met = F && F.median <= 33.3 && F.p95 <= 50, c = passes.length ? passes[0].start : city(), v = view0.split(',');
    const row = (n, s) => s ? `${n}: median ${s.median} ms, p95 ${s.p95}, worst ${s.worst}; ${s.stalls} over 100 ms, ${s.freezes} freezes over 250 ms; ${m(s.px[0])} to ${m(s.px[1])} million pixels; each pass ${s.each}` : `${n}: not finished`;
    out = { valid, reason: valid ? '' : [...why].join('; '), scaled: !!scaled, sum, passes, log, viewport: v, seconds: r1((performance.now() - T0) / 1000), ...a };
    out.text = [`REZONE DC, SIMPLE 5 SPEED CHECK  ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`, `Result: ${valid ? 'VALID' : 'NOT VALID, ' + out.reason}`, `${a.browser}, ${a.gpu}`, `Map ${v[0]} x ${v[1]}, screen ratio ${v[2]}, ${m(full)} million pixels, quality ${JSON.parse(settings())[0] === 'auto' ? 'Automatic' : root.Look.state.quality}`, 'Scene: Georgia Ave-Petworth, 1/2 mile, Large, Some, preservation on', row('Moving, reduction off', sum.off), row('Moving, reduction on', sum.on),
      `Back to full sharpness: ${sum.on && sum.on.recovery != null ? sum.on.recovery + ' ms after stopping, longest' : 'not needed'}`, `Most triangles ${m(Math.max(0, ...passes.map(p => p.tri)))} million; ${nn(c.proposals)} new buildings drawn, ${nn(c.trees)} trees, ${c.streets} street squares`, `Fine detail on throughout: ${why.has('Fine detail went off') ? 'NO' : passes.length === 4 ? 'yes' : 'yes, as far as it got'}`,
      F && !scaled ? 'No reduction happened: this window is already small.' : '', sw ? 'Target not judged: this browser draws in software, which says nothing about a Mac.' : !F ? '' : !valid ? 'Target not judged: the result is not valid.' : !wide ? 'Target is for wide windows (3.5 million pixels or more), so this window is not judged.' : `Wide-window target, median 33.3 ms and p95 50 ms: ${met ? 'MET' : 'MISSED'}${F.freezes ? `, with ${F.freezes} visible ${F.freezes === 1 ? 'freeze' : 'freezes'}` : ''}`].filter(Boolean).join('\n');
    Compare.lastPan = out; return out;
  }

  // ---------- panel ----------
  function ui() { $('cmpGo').hidden = !!running; $('cmpStop').hidden = !running; $('cmpKind').disabled = $('cmpBlock').disabled = !!running; $('cmpFly').disabled = !!running; $('cmpFly').textContent = flying ? 'Stop' : 'Fly down to it'; }
  const host = document.createElement('details'); host.id = 'cmpset'; host.innerHTML = `<summary>Fly down to a block</summary>
    <div id="cmpBlockRow"><label for="cmpBlock">Block</label><select id="cmpBlock"></select></div>
    <p style="margin-top:8px"><button type="button" id="cmpFly">Fly down to it</button></p>
    <p class="small">Drag the map or press Escape to stop.</p>
    <div hidden><select id="cmpKind"><option value="matched">Matched</option><option value="matched-light">Matched, Lighter</option><option value="native">As I use it</option></select><button type="button" id="cmpGo">Run</button><button type="button" id="cmpStop" hidden>Cancel</button></div>
    <p class="small">The one-minute speed check is in Simple: Appendix, then Movement.</p>
    <p id="cmpMsg" class="small" role="status"></p>
    <div id="cmpOut" hidden><table id="cmpTab"></table><ul id="cmpVerdict"></ul>
    <div class="row"><button type="button" id="cmpCopy">Copy results</button><button type="button" id="cmpSave">Save as a file</button></div>
    <textarea id="cmpText" readonly rows="6" aria-label="Results as text" style="width:100%;margin-top:8px;font:12px/1.4 ui-monospace,Menlo,monospace;white-space:pre;background:var(--fill);color:var(--ink);border:1px solid var(--line);border-radius:6px;padding:8px"></textarea></div>`;
  $('vis').after(host); for (const s of scenes()) $('cmpBlock').add(new Option((s.plain ? 'Ordinary street: ' : 'Showcase: ') + s.name, s.id)); $('cmpBlockRow').hidden = $('cmpBlock').options.length < 2; $('cmpBlock').onchange = e => { chosen = e.target.value; }; $('cmpFly').onclick = () => flying ? stopFly() : fly(); $('cmpGo').onclick = () => run({ kind: $('cmpKind').value }); $('cmpStop').onclick = cancel; $('cmpCopy').onclick = copy; $('cmpSave').onclick = save;
  // From the start of the page load until the first map picture.
  let pageLoad = null, loadHid = document.hidden; document.addEventListener('visibilitychange', () => { if (pageLoad == null) loadHid = true; }); const seen = new MutationObserver(() => { if ($('load').hidden && pageLoad == null) { pageLoad = Math.round(performance.now()); seen.disconnect(); } }); seen.observe($('load'), { attributes: true, attributeFilter: ['hidden'] });
  const Compare = root.Compare = { PLAIN, pose, path, route, fly, run, pan, needs, fix, cancel, text, SECONDS, TOTAL, TARGET, last: null, get scene() { return route().id; }, set scene(id) { chosen = id; const b = $('cmpBlock'); if ([...b.options].some(o => o.value === id)) b.value = id; }, get busy() { return !!running; }, get flying() { return !!flying; } };
})(window);
