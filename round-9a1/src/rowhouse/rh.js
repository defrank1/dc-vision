// Rowhouse-style sixplex study, design review only. Puts named buildings on named lots, and takes pictures from fixed places in the city.
// Nothing here is used by the public map or by the planning figures: the buildings are handed straight to the drawing code.
(root => {
  const R = () => root.rezone, wait = ms => new Promise(r => setTimeout(r, ms)), FT = 3.28084, RH = root.RH = root.RH || { specs: {} };
  // A spec: { host: lot that carries the drawing, lots: every lot it replaces, o: front left corner, t: along the street, n: into the lot (all EPSG:26985), depth, b: [{ u, w, v, d, n, H, homes, id, x }] }
  // Give each front garden the habit of its street (lawns on 32nd Street), instead of the bed a new apartment house gets.
  const garden = () => { if (root.Front.site.rh) return; const own = root.Front.site; root.Front.site = (s, X) => { const r = own(s, X); if (r && s.rh && s.rh.hood) r.hood = s.rh.hood; return r; }; root.Front.site.rh = 1;
    // A second front door gets a walk of its own too.
    const yard = root.Yard.site; root.Yard.site = (s, ...a) => { if (!s.rh) return yard(s, ...a); const { o, t, n, b } = s.rh, more = b.flatMap(q => q.o.doors.slice(1).map(d => { const u = q.u + d.x + d.w / 2, v = q.v; return [o[0] + t[0] * u + n[0] * v, o[1] + t[1] * u + n[1] * v]; })); return yard({ ...s, doors: [...s.doors || [], ...more] }, ...a); }; };
  const simple = () => { const SE = root.SimpleEngine; garden(); if (SE.design.rh) return; const keep = SE.design; SE.design = (l, z, shops, front) => typeof shops === 'string' && shops.startsWith('rh:') ? RH.site(l, RH.specs[shops.slice(3)]) : keep(l, z, shops, front); SE.design.rh = 1;
    const own = root.Examples.front; root.Examples.front = s => s.rh ? ['RH', 0] : own(s);
    const small = root.Kit.small; root.Kit.small = (B, fr, q, st, col, h, x) => { if (!q.rh) return small(B, fr, q, st, col, h, x); B.fine = B.fine || !RH.coarse; RH.now = q.rh; return small(B, fr, q, 'RH', 0, h, x); }; };
  RH.site = (l, raw) => {
    const [X0, Y0] = root.Stage.X.origin(), sh = p => [p[0] - X0, p[1] - Y0], sp = { ...raw, o: sh(raw.o), ring: raw.ring && raw.ring.map(sh) };
    const bb = l.ring.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [1e9, 1e9, -1e9, -1e9]), s = { lots: [l.k], zone: l.zone, from: l.zone, ring: sp.ring || l.ring, codes: sp.ring ? sp.codes : l.codes, area: l.sf / 10.7639, bb, calm: true, rh: sp, was: { gfa: l.gfa, homes: l.homes } }; if (sp.host !== l.k) { s.pc = []; s.res = { homes: 0, fps: [], floors: 0, height: 0, gfa: 0, shopSf: 0, lots: 1, frame: null, z: {} }; return s; }
    const fr = { o: sp.o, t: sp.t, n: sp.n, u0: 0, u1: sp.w, v0: 0, v1: sp.depth }, P = sp.b, fps = P.map(b => [[[b.u, b.v], [b.u + b.w, b.v], [b.u + b.w, b.v + b.d], [b.u, b.v + b.d]].map(([a, c]) => [sp.o[0] + sp.t[0] * a + sp.n[0] * c, sp.o[1] + sp.t[1] * a + sp.n[1] * c])]);
    s.pc = P.map(b => ({ fr, q: { u: b.u, w: b.w, v: b.v, d: b.d, gl: !!b.gl, gr: !!b.gr, rh: b }, n: b.n })); s.res = { fps, floors: 3, height: Math.max(...P.map(b => b.H)) * FT, homes: P.reduce((a, b) => a + b.homes, 0), ground: 10, up: 10, gfa: 0, shopSf: 0, lots: 1, frame: fr, z: {} }; return s;
  };
  const busy = () => { const r = R(); return r.N.busy() || r.simple.busy() || root.Street.busy() || r.simpleMap.busy() || r.loadingTiles; };
  RH.settle = async (secs = 200) => { const t = performance.now(); let q = 0; while (q < 5 && performance.now() - t < secs * 1000) { R().redraw(); await wait(200); q = busy() ? 0 : q + 1; } return Math.round((performance.now() - t) / 1000); };
  // Show these specs (ids) and nothing else; an empty list is today.
  RH.show = async ids => { simple(); const m = new Map(); for (const id of ids) { const s = RH.specs[id]; for (const k of s.lots) m.set(k, { z: (R().lotOf(k) || {}).zone || 'RF-1', shops: 'rh:' + id, homes: 0, b: [] }); } const M = R().simpleMap; M.before(false); M.show(new Map(), false); await wait(300); if (ids.length) M.show(m, false); RH.on = ids; root.Examples.on = true; if (!RH.st) { RH.st = 1; const g = Object.getOwnPropertyDescriptor(root.Examples, 'state').get; Object.defineProperty(root.Examples, 'state', { configurable: true, get() { const s = g.call(root.Examples); return { ...s, id: s.id || 'rh-' + RH.on.join() }; } }); } root.Examples.study = ['RH', 0]; const tr = RH.keepTrees(); await RH.settle(); return { ...tr, ...M.count() }; };
  // camera: [x, y, eye, target x, target y, target height, lens]
  RH.cam = c => { const [X0, Y0] = root.Stage.X.origin(), V = R().V, d = Math.hypot(c[3] - c[0], c[4] - c[1]); const yaw = Math.atan2(c[3] - c[0], c[4] - c[1]); Object.assign(V, { x: c[3] - X0, y: c[4] - Y0, d: 90, pitch: .5, yaw }); V.st = { x: c[0] - X0, y: c[1] - Y0, yaw, pitch: Math.atan2(c[5] - c[2], d), eye: c[2], fov: c[6], near: .3 }; RH.c = c; R().redraw(); };
  RH.goto = async (c, light) => { root.Look.preset(light || 'review'); RH.cam(c); await wait(1500); await RH.settle(); RH.cam(c); await RH.settle(); return root.Stage.X.origin(); };
  // The city's mapped trees on these lots stay, except where a new building stands.
  RH.keepTrees = () => { const [X0, Y0] = root.Stage.X.origin(); let kept = 0, cut = 0; for (const T of R().tiles.values()) for (const q of T.near && T.near.T || []) { if (q[5] && !q.rh) continue; const x = q[0] + T.gx + X0, y = q[1] + T.gy + Y0, l = R().lotAt(x - X0, y - Y0); if (!l) continue; const S = RH.on.map(i => RH.specs[i]), s = S.find(s => s.lots.includes(l.k)); if (!s) continue;
    const hit = S.some(s => { const u = (x - s.o[0]) * s.t[0] + (y - s.o[1]) * s.t[1], v = (x - s.o[0]) * s.n[0] + (y - s.o[1]) * s.n[1]; return s.b.some(b => u > b.u - .8 && u < b.u + b.w + .8 && v > b.v - 1.4 && v < b.v + b.d + .8); }); q.rh = 1; q[5] = hit ? 0 : 1; hit ? cut++ : kept++; } R().N.changed(); return { kept, cut }; };
  RH.shoot = async a => {
    if (a.light) root.Look.preset(a.light); if (a.cam) { RH.cam(a.cam); await wait(300); } await RH.settle(); if (a.cam) RH.cam(a.cam);
    const r = R(), { ren, cam, V, N, scene } = r, [w, h] = a.size || [1280, 800]; ren.setPixelRatio(1); ren.setSize(w, h, false); cam.aspect = w / h; r.place(); N.dome.position.copy(cam.position); N.trees(true); N.changed(); N.maps(); root.Contact.render(ren, scene, cam, V);
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(ren.domElement, 0, 0); root.Contact.set(false); root.Contact.set(true); r.fit(); r.place(); N.trees(true); r.redraw(); return c;
  };
})(window);
