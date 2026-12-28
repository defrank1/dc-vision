// Landmarks. Two jobs, both undone completely when the layer is switched off:
// 1. overrides.json: buildings that were given windows they do not have become plain stone, low basins or nothing. A stopgap, not a model.
// 2. models: real reusable geometry that takes over one building of the map: the US Capitol and the Washington Monument from OpenStreetMap (ODbL), Union Station from Open DC (MIT).
(root => {
  const T = root.THREE, STONE = 12, IN = 2600, OUT = 3300, FULL = 1100;   // a model loads within 2.6 km of the camera's focus and goes at 3.3 km; the drawn detail is only there within 1.1 km
  // `always`: a skyline landmark, 12 triangles, there whenever its tile is.
  // `mesh`: a finished two-level mesh in one gzipped file (tools: build.py of the Open DC pilot; format in its header). Kept to its own, shorter distances so the opening view never asks for it. Until it is there, or if it fails, the plain station with our own front stays.
  const MODELS = { station: { file: 'landmarks/unionstation-opendc.bin', tile: '266_91', index: 1168, mesh: true, in: 1800, out: 2300, full: 900 }, monument: { file: 'landmarks/monument-osm.json', tile: '264_90', index: 90, always: true }, capitol: { file: 'landmarks/capitol-osm.json', tile: '266_90', index: 3647, colonnade: { part: 'way/507459321', count: 36 }, taper: { part: 'way/507832690', to: .3 }, roofs: { 'way/657315658': '#aab5b1' },
    // Where the measured outline steps out for a portico: [part, first and last wall of the front, the two return walls, columns, pediment].
    // Column counts: Society of Architectural Historians, "United States Capitol" (sah-archipedia.org/buildings/DC-01-CH01). Eight on the three east fronts, ten on the wings' other fronts. The west center is described as sets of double columns flanking two single ones; four pairs is my reading of that.
    porticoes: [['way/657315658', 12, 16, 11, 17, 8, 0], ['way/657315658', 39, 43, 38, 44, 'ddddssdddd', 0], ['way/311181726', 4, 6, 3, 7, 10, 0], ['way/311181726', 11, 12, 10, 13, 10, 0], ['way/311181726', 22, 28, 21, 29, 8, 1], ['way/311181727', 31, 31, 30, 32, 10, 0], ['way/311181727', 25, 26, 24, 27, 10, 0], ['way/311181727', 8, 14, 7, 15, 8, 1]] } };
  // Union Station's street front in the tile's own meters: the five measured runs of its outline. Arch counts and sizes, and the Ionic columns: National Register nomination 80004523.
  const FRONTS = { '266_91:1168': [[[358.1, 108.1], [374.1, 103.1], 'end'], [[377.9, 104], [422.2, 92.5], 'arcade'], [[421.9, 86.8], [476.7, 71.2], 'center'], [[479.5, 77], [523.5, 63.9], 'arcade'], [[525.9, 59.5], [538.8, 55.8], 'end']] };
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  const TONE = { marble: rgb('#e9e6de'), bronze: rgb('#5d625c'), copper: rgb('#a9c3be'), shade: rgb('#4b4a47'), trim: rgb('#f0ede6') };
  let X = null, D = null; const byTile = new Map(), work = new Map(), files = new Map();
  const ready = fetch('landmarks/overrides.json').then(r => { if (!r.ok) throw Error('overrides ' + r.status); return r.json(); }).then(d => {
    D = d; for (const e of d.entries) { const o = e.site && d.sites[e.site].state === 'cleared' ? { ...e, treatment: 'hide' } : e; if (!byTile.has(e.tile)) byTile.set(e.tile, []); byTile.get(e.tile).push(o); }
    if (X && layer.on) { X.recell(); for (const t of X.tiles.values()) attach(t); X.changed(); X.redraw(); } return d;
  }).catch(e => { console.warn('Landmark list did not load:', e.message); });

  const listOf = t => byTile.get(X.tileName(t)) || [];
  const scene = t => (x, y, z) => [x + t.gx, y, z - t.gy];

  // ---- 1. treatments, written straight into the tile's own mesh and remembered so they can be taken back ----
  function paint(t, b, e) {
    const [s, n] = b.rg; if (!n) return null; const g = t.mesh.geometry, z = g.attributes.zcol, c = g.attributes.col, p = g.attributes.position, u = g.attributes.along, seen = [...new Set(t.idx.subarray(s, s + n))], col = e.wall && rgb(e.wall);
    const old = { b, seen, k: b.s ? b.s.k : null, h: b.h, z: seen.map(v => z.array[v * 4 + 3]), c: seen.map(v => [...c.array.subarray(v * 4, v * 4 + 4)]), y: seen.map(v => p.array[v * 3 + 1]) }, low = e.treatment === 'low' ? e.height : 0;
    for (const v of seen) { z.array[v * 4 + 3] = STONE; if (col && u.array[v] > -.5) c.array.set(col, v * 4); if (low) { if (p.array[v * 3 + 1] > low) p.array[v * 3 + 1] = low; c.array[v * 4 + 3] = Math.max(1, Math.round(low * 2)); } }
    if (b.s) b.s.k = STONE; if (low) b.h = low; z.needsUpdate = c.needsUpdate = p.needsUpdate = true; return old;
  }
  function unpaint(t, o) {
    const g = t.mesh.geometry, z = g.attributes.zcol, c = g.attributes.col, p = g.attributes.position;
    o.seen.forEach((v, i) => { z.array[v * 4 + 3] = o.z[i]; c.array.set(o.c[i], v * 4); p.array[v * 3 + 1] = o.y[i]; }); if (o.b.s) o.b.s.k = o.k; o.b.h = o.h; z.needsUpdate = c.needsUpdate = p.needsUpdate = true;
  }
  // A run of molding along one wall edge. n is the outward normal; ends are extended so corners meet.
  function ledge(K, a, b, n, y0, y1, d, c) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .4) return; const ux = (b[0] - a[0]) / L * d, uz = (b[1] - a[1]) / L * d, P = (q, s, o, y) => [q[0] + ux * s + n[0] * o, y, -(q[1] + uz * s + n[1] * o)];
    K.quad(P(a, -1, d, y0), P(b, 1, d, y0), P(b, 1, d, y1), P(a, -1, d, y1), c, 0); K.quad(P(a, -1, d, y1), P(b, 1, d, y1), P(b, 0, 0, y1), P(a, 0, 0, y1), c, 0); if (y0 > .1) K.quad(P(a, 0, 0, y0), P(b, 0, 0, y0), P(b, 1, d, y0), P(a, -1, d, y0), c, 0);
    K.quad(P(a, -1, 0, y0), P(a, -1, d, y0), P(a, -1, d, y1), P(a, -1, 0, y1), c, 0); K.quad(P(b, 1, d, y0), P(b, 1, 0, y0), P(b, 1, 0, y1), P(b, 1, d, y1), c, 0);
  }
  const course = (K, a, b, n, h, c, ground) => { if (ground) ledge(K, a, b, n, 0, 1.1, .18, c); ledge(K, a, b, n, h - 1.5, h - .55, .16, c); ledge(K, a, b, n, h - .55, h, .42, c); };
  // Base course and top molding for a surveyed building: its own outer wall edges, no invented bays.
  function trim(t, b, e) {
    const s = b.s; if (!s || !s.V || !s.E) return null; const B = X.Kit.buffer(), K = X.Kit.pen(B, scene(t)), V = s.V, c = rgb(e.wall).map(v => Math.min(255, v * 1.04 | 0)), out = (x, y) => !X.inRing(b.r, x, y); let flip = 0;
    const E = []; for (let i = 0; i < s.E.length; i += 2) { const p = s.E[i] * 3, q = s.E[i + 1] * 3, a = [V[p], V[p + 1]], d = [V[q], V[q + 1]], L = Math.hypot(d[0] - a[0], d[1] - a[1]), za = V[p + 2], zb = V[q + 2]; if (L < .4 || Math.abs(za - zb) > .4 || Math.min(za, zb) < 4) continue; const n = [(d[1] - a[1]) / L, -(d[0] - a[0]) / L], m = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2], R = out(m[0] + n[0] * .4, m[1] + n[1] * .4), Q = out(m[0] - n[0] * .4, m[1] - n[1] * .4); if (R !== Q) flip += R ? 1 : -1; E.push([a, d, n, Math.min(za, zb), R !== Q]); }
    const runs = FRONTS[e.id] || [], atFront = (a, d) => runs.some(([p, q]) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L, x = (a[0] + d[0]) / 2 - p[0], y = (a[1] + d[1]) / 2 - p[1], k = x * ux + y * uy; return Math.abs(y * ux - x * uy) < 1.2 && k > 0 && k < L; });
    for (const [a, d, n, h, rim] of E) if (!atFront(a, d)) course(K, a, d, flip < 0 ? n.map(v => -v) : n, h, c, rim); if (!B.n) return null;
    for (const [a, d, kind] of FRONTS[e.id] || []) station(K, a, d, kind, rgb(e.wall));
    const m = new T.Mesh(X.Kit.geometry(B), stone(t)); m.geometry.computeBoundingSphere(); m.layers.enable(1); X.scene.add(m); return m;
  }
  const stone = t => { const w = work.get(t); return w.mat || (w.mat = X.Kit.material(X.U, t)); };
  function hide(t, i) { const g = new T.BufferGeometry(); g.setIndex(new T.BufferAttribute(new Uint32Array(0), 1)); const m = new T.Mesh(g); return Stage.own(t, i, m, 0, 0, new Uint32Array(0), 'landmarks'); }   // an empty mesh stands in, so the usual hide-and-restore still works

  function attach(t) {
    if (!D || work.has(t)) return; const L = listOf(t); if (!L.length) return; const w = { old: [], trims: [], own: [], mat: null, models: new Map() }; work.set(t, w);
    for (const e of L) { const b = t.b[e.index]; if (!b || !b.rg[1] && !(b.s && b.s.gone)) continue; if (e.treatment === 'hide') { if (hide(t, e.index)) w.own.push(e.index); continue; }
      const o = paint(t, b, e); if (o) w.old.push(o); if (e.trim) { const m = trim(t, b, e); if (m) w.trims.push([e.index, m]); } }
    X.hideOld(t); sync();
  }
  function drop(t) {
    const w = work.get(t); if (!w) return; work.delete(t); for (const i of w.own) Stage.disown(t, i); for (const k of [...w.models.keys()]) unload(t, w, k);
    for (const [, m] of w.trims) { X.scene.remove(m); m.geometry.dispose(); } for (const o of w.old) unpaint(t, o); if (w.mat) w.mat.dispose();
  }
  function sync() { for (const [t, w] of work) for (const [i, m] of w.trims) { const b = t.b[i]; m.visible = !X.gone(t, i) && !b.det; } }

  // ---- our own coarse drawing: kept apart from any acquired shape ----
  // Local frame of a wall seen from outside: x along it, y up, z out.
  const face = (K, a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [u[1], -u[0]], W = K.sub((x, y, z) => [a[0] + u[0] * x + n[0] * z, y, -(a[1] + u[1] * x + n[1] * z)]); W.L = L; return W; };
  function column(W, x, z, y0, y1, r, c, k = 8) { W.box(x - r * 1.35, x + r * 1.35, y0, y0 + .35, z - r * 1.35, z + r * 1.35, c); W.box(x - r * 1.35, x + r * 1.35, y1 - r * 1.7, y1, z - r * 1.35, z + r * 1.35, c); for (let j = 0; j < k; j++) { const u = j / k * 2 * Math.PI, v = (j + 1) / k * 2 * Math.PI, q = (e, y, s) => [x + Math.cos(e) * r * s, y, z + Math.sin(e) * r * s]; W.quad(q(u, y0 + .35, 1), q(v, y0 + .35, 1), q(v, y1 - r * 1.7, .86), q(u, y1 - r * 1.7, .86), c); } }
  function station(K, a, b, kind, c) {
    const W = face(K, a, b), L = W.L, D = .8, S = W.sub((x, y, z) => [x, y, z + D]), lit = c.map(v => Math.min(255, v * 1.05 | 0)), [w, h, n, H] = kind === 'center' ? [9, 14.9, 3, 20.4] : kind === 'end' ? [6.7, 11.7, 1, 16.6] : [3.76, 7.5, 7, 13.6];
    const pier = kind === 'center' ? 4.4 : 0, step = kind === 'arcade' ? L / n : w + pier, x0 = kind === 'arcade' ? (step - w) / 2 : (L - n * w - (n - 1) * pier) / 2, X_ = [...Array(n)].map((_, i) => x0 + i * step);
    S.wall([L, H], X_.map(x => ({ x, y: .02, w, h, k: 'open', arch: 1, rev: D - .06 })), c, 0); for (const x of X_) W.quad([x, 0, .05], [x + w, 0, .05], [x + w, h, .05], [x, h, .05], TONE.shade);
    W.quad([0, H, D], [L, H, D], [L, H, 0], [0, H, 0], c); W.quad([0, 0, 0], [0, 0, D], [0, H, D], [0, H, 0], c); W.quad([L, 0, D], [L, 0, 0], [L, H, 0], [L, H, D], c); S.box(0, L, H - .7, H, 0, .5, lit); S.box(0, L, H - 2.6, H - 2.25, 0, .22, lit);
    if (kind === 'arcade') { for (let i = 0; i <= n; i++) { const x = Math.min(L - .55, Math.max(.55, i * step)); S.box(x - .5, x + .5, 0, H - 2.6, 0, .22, lit); } return; }
    const top = H - 2.6, r = kind === 'center' ? .85 : .6, at = kind === 'center' ? [x0 / 2 - 1.9, x0 / 2 + 1.9, x0 + w + pier / 2, L - x0 - w - pier / 2, L - x0 / 2 - 1.9, L - x0 / 2 + 1.9] : [x0 * .28, x0 * .72, L - x0 * .72, L - x0 * .28];
    for (const x of at) { column(S, x, 1.1, 0, top, r, lit, 10); S.box(x - r * 1.5, x + r * 1.5, top, H, 0, 1.1 + r * 1.4, lit); }
  }
  // The Capitol's long walls. Documented: rusticated ground floor, two-story pilasters between window bays, deep entablature, balustrade. Heights, spacing and window sizes are estimates.
  const BASE = 6.6, MAIN = 18.7;
  function capWall(K, a, b, h, c, o = {}) {
    const W = face(K, a, b), L = W.L, t = TONE.trim, line = c.map(v => v * .72 | 0); if (L < .25) return; const y0 = o.skip ? MAIN : 0;
    if (!o.skip) { for (let y = .9; y < BASE - .3; y += .95) W.quad([0, y, .012], [L, y, .012], [L, y + .09, .012], [0, y + .09, .012], line); W.box(-.15, L + .15, 0, .7, 0, .22, t); W.box(-.12, L + .12, BASE - .35, BASE + .1, 0, .22, t); }
    W.box(-.12, L + .12, MAIN, MAIN + .9, 0, .16, t); W.box(-.45, L + .45, h - .75, h, 0, .55, t); if (!o.pediment) { W.box(0, L, h, h + .28, -.4, 0, t); W.box(0, L, h + .95, h + 1.15, -.42, .02, t); }
    const n = Math.max(1, Math.round(L / 4.3)), g = L / n; if (!o.pediment) for (let i = 0; i <= n; i++) { const x = Math.min(L - .3, Math.max(.3, i * g)); W.box(x - .3, x + .3, h + .28, h + .95, -.42, .02, t); if (i < n) for (let k = 1; k < 6; k++) { const q = i * g + g * k / 6; W.box(q - .1, q + .1, h + .28, h + .95, -.3, -.1, t); } }
    if (o.skip || L < 1.4) return;
    for (let i = 0; i <= n; i++) { const x = Math.min(L - .42, Math.max(.42, i * g)); W.box(x - .42, x + .42, BASE + .1, MAIN, 0, .24, t); }
    if (g > 3) for (let i = 0; i < n; i++) bay(W, i * g + g / 2, 0);
  }
  function bay(W, x, z) { const t = TONE.trim; W.box(x - 1, x + 1, 8, 8.2, z, z + .2, t); W.box(x - 1.05, x + 1.05, 12.1, 12.5, z, z + .32, t); W.box(x - .95, x + .95, 14.2, 14.35, z, z + .14, t); W.pane(x - .7, 8.2, 1.4, 3.8, z + .03, { nx: 2, ny: 3 }); W.pane(x - .65, 14.35, 1.3, 2.3, z + .03, { nx: 2, ny: 2 }); W.pane(x - .55, 2.3, 1.1, 2, z + .03, { nx: 2, ny: 2 }); }
  function portico(K, a, b, d, h, c, cols, ped) {
    const W = face(K, a, b), L = W.L, t = TONE.trim, B = K.sub((x, y, z) => [x, y, z]), r = .55, pad = 1.1; let X_;
    if (typeof cols === 'number') X_ = [...Array(cols)].map((_, i) => pad + (L - 2 * pad) * i / (cols - 1)); else { const m = [...cols.matchAll(/dd|s/g)].map(q => q[0]), s = (L - 2 * pad) / (m.length - 1); X_ = m.flatMap((q, i) => q === 'dd' ? [pad + i * s + (i ? -.8 : 0) + (i === m.length - 1 ? -.8 : 0), pad + i * s + (i ? .8 : 1.6) + (i === m.length - 1 ? -.8 : 0)] : [pad + i * s]); }
    // ground floor: an arcade between the columns
    const gaps = X_.slice(1).map((x, i) => [X_[i], x]).filter(q => q[1] - q[0] > 2.2), O = gaps.map(([p, q]) => { const w = Math.min(2.2, (q - p) * .62); return { x: (p + q) / 2 - w / 2, y: .02, w, h: 5, k: 'open', arch: 1, rev: 1.2 }; }); W.wall([L, BASE], O, c, 0); for (const o of O) W.quad([o.x, 0, -1.2], [o.x + o.w, 0, -1.2], [o.x + o.w, 5, -1.2], [o.x, 5, -1.2], TONE.shade);
    W.box(-.12, L + .12, BASE - .35, BASE + .1, 0, .22, t); W.quad([0, BASE, 0], [L, BASE, 0], [L, BASE, -d], [0, BASE, -d], c); W.quad([0, MAIN, 0], [L, MAIN, 0], [L, MAIN, -d], [0, MAIN, -d], c.map(v => v * .8 | 0));
    W.quad([0, BASE, -d], [L, BASE, -d], [L, MAIN, -d], [0, MAIN, -d], c); W.quad([0, MAIN, 0], [L, MAIN, 0], [L, h, 0], [0, h, 0], c); capWall(K, a, b, h, c, { skip: true, pediment: ped }); for (const [p, q] of gaps) bay(W, (p + q) / 2, -d);
    for (const x of X_) column(W, x, -r * 1.4, BASE + .1, MAIN, r, t);
    if (ped) { const e = .55, H = 2.9, D = -23; W.fan([[-e, h, e], [L + e, h, e], [L / 2, h + H, e]], c); W.quad([-e, h, e + .02], [L / 2, h + H, e + .02], [L / 2, h + H, D], [-e, h, D], TONE.copper, 4); W.quad([L / 2, h + H, e + .02], [L + e, h, e + .02], [L + e, h, D], [L / 2, h + H, D], TONE.copper, 4); for (const s of [0, 1]) { const x0 = s ? L + e : -e; W.quad([x0, h, e + .3], [L / 2, h + H, e + .3], [L / 2, h + H - .6, e + .3], [x0 + (s ? -1.6 : 1.6), h, e + .3], t); W.quad([x0, h, e], [L / 2, h + H, e], [L / 2, h + H, e + .3], [x0, h, e + .3], t); } }
  }

  // ---- 2. models ----
  const lite = () => !!root.Look.light();
  function build(t, M, d, low) {
    const B = X.Kit.buffer(), [X0, Y0] = X.origin(), K = X.Kit.pen(B, (x, y, z) => [x + d.origin[0] - X0, y, z - (d.origin[1] - Y0)]);
    const bodies = d.parts.filter(p => !p.min && p.h > 15 && p.walls.length > 80).map(p => ({ id: p.id, r: [...Array(p.walls.length / 4)].map((_, i) => { const v = p.walls[i * 4] * 3; return [p.v[v] / 100, p.v[v + 1] / 100]; }) }));
    for (const p of d.parts) {
      const P = i => [p.v[i * 3] / 100, p.v[i * 3 + 1] / 100, p.v[i * 3 + 2] / 100], S = q => [q[0], q[2], -q[1]], wall = TONE[p.tone], roof = M.roofs && M.roofs[p.id] ? rgb(M.roofs[p.id]) : p.cap ? TONE[p.cap] : wall, corner = i => P(p.walls[i * 4]), end = i => P(p.walls[i * 4 + 1]), body = bodies.some(q => q.id === p.id), front = new Map(), side = new Map();
      if (p.free) { for (let i = 0; i < p.walls.length; i += 4) K.quad(S(P(p.walls[i])), S(P(p.walls[i + 1])), S(P(p.walls[i + 2])), S(P(p.walls[i + 3])), wall, 0); for (let i = 0; i < p.roofs.length; i += 3) K.fan([S(P(p.roofs[i])), S(P(p.roofs[i + 1])), S(P(p.roofs[i + 2]))], wall, 0); continue; }
      if (p.id === M.taper.part) { spire(K, p, P, M.taper.to, wall); continue; }
      for (let i = 0; i < p.roofs.length; i += 3) K.fan([S(P(p.roofs[i])), S(P(p.roofs[i + 1])), S(P(p.roofs[i + 2]))], roof, p.cap && p.roof !== 'flat' ? 4 : 0);
      for (let i = 0; i < p.fill.length; i += 3) K.fan([S(P(p.fill[i])), S(P(p.fill[i + 1])), S(P(p.fill[i + 2]))], wall, 0);
      if (p.id === M.colonnade.part && !low) { colonnade(K, p, P, M.colonnade.count, wall); continue; }
      if (body && !low) for (const q of M.porticoes) if (q[0] === p.id) { for (let i = q[1]; i <= q[2]; i++) front.set(i, q); side.set(q[3], q); side.set(q[4], q); const a = corner(q[1]), b = end(q[2]), e = corner(q[3]), g = end(q[3]); portico(K, a, b, Math.hypot(g[0] - e[0], g[1] - e[1]) * (q[3] === 21 || q[3] === 7 && q[1] === 8 ? 3.3 / 1.7 : 1), P(p.walls[q[1] * 4 + 2])[2], wall, q[5], q[6]); }
      for (let i = 0; i < p.walls.length / 4; i++) {
        if (front.has(i)) continue; const a = corner(i), b = end(i), h = P(p.walls[i * 4 + 2])[2], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L], quad = (y0, y1) => K.quad([a[0], y0, -a[1]], [b[0], y0, -b[1]], [b[0], y1, -b[1]], [a[0], y1, -a[1]], wall, 0);
        if (side.has(i)) { quad(0, BASE); quad(MAIN, h); capWall(K, a, b, h, wall, { skip: true, pediment: true }); continue; }
        quad(a[2], h); if (low || !body) continue; const mx = (a[0] + b[0]) / 2 + n[0] * .6, my = (a[1] + b[1]) / 2 + n[1] * .6; if (!bodies.some(q => q.id !== p.id && X.inRing(q.r, mx, my))) capWall(K, a, b, h, wall);
      }
    }
    return B;
  }
  // The Statue of Freedom is a straight post in the source; narrowing it upward reads as a figure from afar.
  function spire(K, p, P, to, c) { const N = p.walls.length / 4, q = []; for (let i = 0; i < N; i++) q.push(P(p.walls[i * 4])); const cx = q.reduce((s, a) => s + a[0], 0) / N, cy = q.reduce((s, a) => s + a[1], 0) / N, S = (a, k, y) => [cx + (a[0] - cx) * k, y, -(cy + (a[1] - cy) * k)]; for (let i = 0; i < N; i++) { const a = q[i], b = q[(i + 1) % N]; K.quad(S(a, 1, p.min), S(b, 1, p.min), S(b, to, p.h), S(a, to, p.h), c, 0); } }
  // The dome's column ring. OpenStreetMap has one solid drum here. The count of 36 is the Architect of the Capitol's figure; sizes are my estimate.
  function colonnade(K, p, P, count, c) {
    const y0 = p.min, y1 = p.h, N = p.walls.length / 4, ring = []; for (let i = 0; i < N; i++) ring.push(P(p.walls[i * 4])); const cx = ring.reduce((s, q) => s + q[0], 0) / N, cy = ring.reduce((s, q) => s + q[1], 0) / N, R = ring.reduce((s, q) => s + Math.hypot(q[0] - cx, q[1] - cy), 0) / N;
    const at = (r, a, y) => [cx + Math.cos(a) * r, y, -(cy + Math.sin(a) * r)], G = 72, tube = (r, a, b, k = G, s = 0) => { for (let i = 0; i < k; i++) { const u = i / k * 2 * Math.PI + s, v = (i + 1) / k * 2 * Math.PI + s; K.quad(at(r, u, a), at(r, v, a), at(r, v, b), at(r, u, b), c, 0); } }, flat = (r, q, y) => { for (let i = 0; i < G; i++) { const u = i / G * 2 * Math.PI, v = (i + 1) / G * 2 * Math.PI; K.quad(at(r, u, y), at(r, v, y), at(q, v, y), at(q, u, y), c, 0); } };
    tube(R, y0, y0 + .8); flat(R, R * .8, y0 + .8); tube(R * .82, y0 + .8, y1 - 1.6); flat(R, R * .8, y1 - 1.6); tube(R, y1 - 1.6, y1);
    for (let i = 0; i < count; i++) { const a = i / count * 2 * Math.PI, x = cx + Math.cos(a) * R * .945, z = cy + Math.sin(a) * R * .945, r = .5; for (let j = 0; j < 8; j++) { const u = j / 8 * 2 * Math.PI, v = (j + 1) / 8 * 2 * Math.PI, q = (e, y, k) => [x + Math.cos(e) * r * k, y, -(z + Math.sin(e) * r * k)]; K.quad(q(u, y0 + .8, 1), q(v, y0 + .8, 1), q(v, y1 - 1.6, .86), q(u, y1 - 1.6, .86), c, 0); } }
  }
  async function unpackMesh(r) {
    let b = await r.arrayBuffer(); const h = new Uint8Array(b, 0, 2); if (h[0] === 0x1f && h[1] === 0x8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const v = new DataView(b); if (v.getUint32(0, false) !== 0x55534d31) throw Error('not a landmark mesh'); const n = v.getUint32(4, true), d = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))); let o = 8 + n;   // "USM1"
    d.levels = d.levels.map(({ vertices: q, triangles: c }) => { const l = { q, xyz: new Int16Array(b, o, q * 3), idx: new Uint16Array(b, o + q * 6, c * 3), pal: new Uint8Array(b, o + q * 6 + c * 6, q) }; o += q * 7 + c * 6 + q % 2; return l; }); return d;
  }
  function meshGeometry(d, low) {
    const { q, xyz, idx, pal } = d.levels[low ? 1 : 0], [X0, Y0] = X.origin(), ox = d.origin[0] - X0, oy = d.origin[1] - Y0, C = d.palette.map(rgb), p = new Float32Array(q * 3), c = new Uint8Array(q * 4), g = new T.BufferGeometry();
    for (let i = 0; i < q; i++) { p[i * 3] = xyz[i] * d.unit + ox; p[i * 3 + 1] = xyz[i + 2 * q] * d.unit; p[i * 3 + 2] = -(xyz[i + q] * d.unit + oy); c.set(C[pal[i]], i * 4); }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('col', new T.BufferAttribute(c, 4)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(q * 2), 2)); g.setAttribute('zcol', new T.BufferAttribute(new Uint8Array(q * 3), 3, true)); g.setIndex(new T.BufferAttribute(new Uint32Array(idx), 1)); return g;
  }
  function place(t, w, k, d, low) {
    const M = MODELS[k], q = w.models.get(k), m = new T.Mesh(M.mesh ? meshGeometry(d, low) : X.Kit.geometry(build(t, M, d, low)), stone(t)); m.geometry.computeBoundingSphere(); m.layers.enable(1); m.name = d.name; q.mesh = null;
    if (!Stage.own(t, M.index, m, 0, m.geometry.index.count, m.geometry.index.array.slice(), 'landmarks')) { m.geometry.dispose(); return; }
    Object.assign(q, { mesh: m, low, d }); X.scene.add(m); X.hideOld(t); sync(); X.changed(); X.redraw();
  }
  function load(t, w, k) {
    const M = MODELS[k]; w.models.set(k, { mesh: null }); if (!files.has(k)) files.set(k, fetch(M.file).then(r => { if (!r.ok) throw Error(M.file + ' ' + r.status); return M.mesh ? unpackMesh(r) : r.json(); }).catch(e => { files.delete(k); throw e; }));
    files.get(k).then(d => { const q = w.models.get(k); if (q && work.get(t) === w && !q.mesh) place(t, w, k, d, lite() || dist(t, M) > (M.full || FULL)); }).catch(e => console.warn('Landmark model did not load, plain stone stays:', e.message));
  }
  const dist = (t, M) => { const f = X.focus(), r = t.b[M.index].r[0]; return Math.hypot(r[0] + t.gx - f[0], r[1] + t.gy - f[1]); };
  function unload(t, w, k) { const q = w.models.get(k); w.models.delete(k); if (!q || !q.mesh) return; Stage.disown(t, MODELS[k].index); X.scene.remove(q.mesh); q.mesh.geometry.dispose(); }
  function frame() {
    for (const k in MODELS) { const M = MODELS[k]; for (const [t, w] of work) {
      if (X.tileName(t) !== M.tile) continue; const far = dist(t, M), q = w.models.get(k); if (!q) { if (M.always || far < (M.in || IN)) load(t, w, k); continue; } if (!q.mesh || M.always) continue;
      const low = lite() || far > (M.full || FULL) + (q.low ? 0 : 200);
      if (far > (M.out || OUT)) { unload(t, w, k); X.hideOld(t); sync(); X.changed(); X.redraw(); } else if (low !== q.low) { const d = q.d; unload(t, w, k); w.models.set(k, { mesh: null }); place(t, w, k, d, low); }
    } }
  }
  const claims = t => new Set(listOf(t).map(e => e.index));
  const layer = Stage.add({ name: 'landmarks', label: 'Landmark treatments', on: true, init(x) { X = x; }, claims, attach, drop, frame, sync,
    credit: 'US Capitol and Washington Monument shapes: \u00a9 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>, <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener">ODbL 1.0</a>. The monument\u2019s taper is computed from published dimensions. The Capitol\u2019s columns, porticoes, windows, moldings and colors are our own coarse drawing. Union Station: adapted from <a href="https://github.com/gregmiller00/open-dc" target="_blank" rel="noopener">Open DC</a>, \u00a9 2026 Open DC contributors, <a href="landmarks/NOTICE-open-dc.txt" target="_blank" rel="noopener">MIT license</a>; its shape follows District of Columbia footprints and heights (DC OCTO, CC BY 4.0, changed). From farther away the station front is our own drawing, from its National Register description. Other landmarks in plain stone are placeholders. RFK Stadium is shown as it stood in March 2025 and has since been demolished.' });
  root.Landmarks = { ready, models: MODELS, stats: () => [...work.values()].flatMap(w => [...w.models].map(([k, q]) => [k, q.mesh ? q.mesh.geometry.index.count / 3 : 0])), get data() { return D; } };
})(window);
