// Round 9.3: where the rowhouse buildings stand (rowhouse.js draws them), for two worked examples: seven houses on 32nd Street NW, and two on 1st Street SE.
// These are drawings on real land with LOT LINES REDRAWN BY HAND. They do not come from the zoning engine, and their homes are counted from the drawing.
// Nothing here is loaded, counted or drawn unless one of those two examples is open.
(root => {
  const R = () => root.rezone, FT = 3.28084, RH = root.RH, S = RH.specs;
  // A spec: { host: the lot that carries the drawing, lots: every lot it replaces, o: front left corner, t: along the street, n: into the lot (EPSG:26985), w, depth, b: [{ u, w, v, d, n, H, homes, gl, gr, o }] }
  const o0 = [394457.4, 143635.3], t = [-.3287, -.9444], n = [.9444, -.3287], P = (u, v) => [o0[0] + t[0] * u + n[0] * v, o0[1] + t[1] * u + n[1] * v], V = 8.6;
  // A sixplex two rowhouses wide: two doors, two bays. A true rowhouse: with a bay, or a flat front.
  const wide = (pal, L, Q) => { const one = (x, no, shared) => ({ door: { x: x + .55, w: 1.12, no, bells: shared, id: shared ? 42 : 43 }, col: { x: x + .61, w: 1, skip: [0] }, bay: { x: x + 2.4, w: 3.35, s: .58, pj: .9 } }), h = 6.2, a = one(0, L, 0), b = one(h, Q, 1); return { pal, b: .68, f: 2.98, up: 3, wh: 1.98, sy: .6, tr: [.5], over: 1, doors: [b.door, a.door], cols: [a.col, b.col], bays: [a.bay, b.bay], pipes: [h] }; };
  const slim = (pal, no, w, bay, o = {}) => ({ pal, b: .6, f: 2.95, up: 3, wh: 1.95, sy: .6, tr: [.5], over: 1, doors: [{ x: .52, w: 1.02, no, id: 40 + no % 9, ...(o.door || {}) }], cols: bay ? [{ x: .55, w: .95, skip: [0] }] : [{ x: .55, w: .95, skip: [0] }, { x: 2.2, w: .95 }, { x: 3.75, w: .95 }], bays: bay ? [{ x: 2.05, w: w - 2.45, s: .54, pj: .85 }] : [], ...o });
  const full = (pal, no, w, bay, o) => { const r = slim(pal, no, w, bay, o); if (!bay) { const x = w - 1.68; r.cols = [r.cols[0], { x: (.55 + x) / 2, w: .95 }, { x, w: .95 }]; } return r; };
  // Roofs: 'point', 'low' (a low triangle on both halves), 'low1' (on one half) or 'flat'. Brick and paint take any roof. Metal and glazed bays are always flat.
  const TILE = '#664039', RED = { coal: 1, butter: 1 }, sq = { s: .012, fins: 0 }, tri = { ...sq, peak: 'low', ph: .98 }, pt = { peak: 'point', ph: 2.75, fins: 0 };
  RH.takes = pal => { const c = RH.PAL[pal]; return !c.bay && [1, 11].includes(c.wall.m); };
  const roofed = (o, pal, roof) => { if (!RH.takes(pal)) roof = 'flat'; return { ...o, pal, bays: o.bays.map((q, i) => ({ ...q, ...(roof === 'point' ? { ...pt, tile: RED[pal] ? TILE : 0 } : roof === 'low' || roof === 'low1' && i === o.bays.length - 1 ? tri : roof === 'low1' ? sq : {}) })) }; };
  const site = (host, u0, u1, L) => ({ hood: 'lawn-detached', host, lots: [host], o: P(u0, 0), t, n, w: u1 - u0, depth: 38, ring: [P(u0, 0), P(u0, 38), P(u1, 38), P(u1, 0)].reverse(), codes: [0, 0, 0, 60], b: L.map(([u, w, d, homes, o, gl, gr]) => ({ u: u - u0, w, v: V, d, n: 3, H: 10.2, homes, o, gl, gr })) });
  const six = (pal, L, Q, roof) => roofed(wide(pal, L, Q), pal, roof), one = (o, roof) => roofed(o, o.pal, roof);
  // The east side of the 5300 block of 32nd Street NW, from north to south.
  S.R1 = site(1401748, -12.2, 1.7, [[-10.7, 12.4, 15.4, 6, six('orange', 5359, 5357, 'point'), 1, 0]]);
  S.R2 = site(1400477, 1.7, 12.7, [[1.7, 5.5, 12.5, 1, one(slim('butter', 5355, 5.5, 1), 'low'), 0, 0], [7.2, 5.5, 12.5, 1, slim('pink', 5353, 5.5, 0, { up: 2, door: { hood: 1 } }), 0, 0]]);
  S.R3 = site(1400476, 12.7, 26.2, [[12.7, 12.4, 15.4, 6, six('sage', 5351, 5349, 'low'), 0, 1]]);
  S.R4 = site(1400594, 26.2, 32.7, [[26.2, 6.5, 12.5, 1, full('navy', 5347, 6.5, 0, { door: { wood: 1 } }), 0, 0]]);
  S.R5 = site(1400465, 32.7, 45.1, [[32.7, 12.4, 15.4, 6, six('barnRed', 5345, 5343, 'low1'), 0, 0]]);
  S.R6 = site(1400682, 45.1, 63.6, [[45.1, 6.2, 12.5, 1, one(full('forest', 5341, 6.2, 1), 'point'), 0, 0], [51.3, 6.1, 12.5, 1, full('white', 5339, 6.1, 0, { up: 2 }), 0, 0], [57.4, 6.2, 12.5, 1, full('plumBrick', 5337, 6.2, 1), 0, 0]]);
  S.R7 = site(1400085, 63.6, 77.4, [[63.6, 12.4, 15.4, 6, six('copper', 5335, 5333, 'flat'), 0, 1]]);
  const BLOCK = ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7'];
  // 415 and 417 1st Street SE: one sixplex on two lots, in any finish and roof.
  const PAIR = { hood: 'victorian', host: 5802423, lots: [5802423, 5801514], o: [399472.3, 135176.3], t: [0, 1], n: [-1, 0], w: 12.4, depth: 28 };
  const pair = (pal, roof) => { const id = `S-${pal}-${roof}`; S[id] = S[id] || { ...PAIR, b: [{ u: 0, w: 12.4, v: 0, d: 15.4, n: 3, H: 10.2, homes: 6, o: six(pal, 417, 415, roof) }] }; return id; };

  // What the map should show for an example: lot -> building, in the form simpleMap.show takes. Also puts the hooks in, once.
  RH.plan = (row, pick) => { hook(); RH.on = row === 'block' ? BLOCK : [pair(...pick)]; const m = new Map(); for (const id of RH.on) for (const k of S[id].lots) m.set(k, { z: (R().lotOf(k) || {}).zone || 'RF-1', shops: 'rh:' + id, homes: 0, b: [] }); return m; };
  RH.count = () => ({ homes: RH.on.reduce((a, id) => a + S[id].b.reduce((q, b) => q + b.homes, 0), 0), was: RH.on.flatMap(id => S[id].lots).reduce((a, k) => a + ((R().lotOf(k) || {}).homes || 0), 0), tall: 3 });

  Object.assign(RH, { slim, roofed, hook }); let hooked = false; function hook() {
    if (hooked) return; hooked = true; const SE = root.SimpleEngine, design = SE.design, front = root.Front.site, yard = root.Yard.site, small = root.Kit.small;
    SE.design = (l, z, shops, f) => typeof shops === 'string' && shops.startsWith('rh:') ? put(l, S[shops.slice(3)]) : design(l, z, shops, f);
    root.Kit.small = (B, fr, q, st, col, h, x) => { if (!q.rh) return small(B, fr, q, st, col, h, x); if (!q.rh.city) B.fine = true; RH.now = q.rh; return small(B, fr, q, 'RH', 0, h, x); };
    // The front garden keeps the habit of its street, and a second front door gets a walk of its own.
    root.Front.site = (s, X) => { const P = s && s.pc, city = P && P[0] && P[0].q.rh && P[0].q.rh.city, v0 = city ? Math.min(...P.map(p => p.q.v)) : 0, r = front(city ? { ...s, res: { ...s.res, fps: s.res.fps.filter((_, i) => P[i].q.v < v0 + .5) } } : s, X); if (r && city) r.site = s;   /* the yard is the front row's, never one that lies behind it */ if (r && s.rh) r.hood = s.rh.hood; else if (r && s.pc && s.pc[0] && s.pc[0].q.rh && s.pc[0].q.v - s.pc[0].fr.v0 > .9) r.hood = 'lawn-detached'; return r; };
    root.Yard.site = (s, ...a) => { if (!s.rh) return yard(s, ...a); const { o, t, n, b } = s.rh, more = b.flatMap(q => q.o.doors.slice(1).map(d => { const u = q.u + d.x + d.w / 2, v = q.v; return [o[0] + t[0] * u + n[0] * v, o[1] + t[1] * u + n[1] * v]; })); return yard({ ...s, doors: [...s.doors || [], ...more] }, ...a); };
  }
  function put(l, raw) {
    const [X0, Y0] = root.Stage.X.origin(), sh = p => [p[0] - X0, p[1] - Y0], sp = { ...raw, o: sh(raw.o), ring: raw.ring && raw.ring.map(sh) }, bb = l.ring.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [1e9, 1e9, -1e9, -1e9]);
    const s = { lots: [l.k], zone: l.zone, from: l.zone, ring: sp.ring || l.ring, codes: sp.ring ? sp.codes : l.codes, area: l.sf / 10.7639, bb, calm: true, rh: sp, was: { gfa: l.gfa, homes: l.homes } }, base = { gfa: 0, shopSf: 0, lots: 1, z: {} };
    if (sp.host !== l.k) { s.pc = []; s.res = { ...base, homes: 0, fps: [], floors: 0, height: 0, frame: null }; return s; }
    const fr = { o: sp.o, t: sp.t, n: sp.n, u0: 0, u1: sp.w, v0: 0, v1: sp.depth }, B = sp.b, at = (a, c) => [sp.o[0] + sp.t[0] * a + sp.n[0] * c, sp.o[1] + sp.t[1] * a + sp.n[1] * c];
    s.pc = B.map(b => ({ fr, q: { u: b.u, w: b.w, v: b.v, d: b.d, gl: !!b.gl, gr: !!b.gr, rh: b }, n: b.n })); s.res = { ...base, fps: B.map(b => [[at(b.u, b.v), at(b.u + b.w, b.v), at(b.u + b.w, b.v + b.d), at(b.u, b.v + b.d)]]), floors: 3, height: Math.max(...B.map(b => b.H)) * FT, homes: B.reduce((a, b) => a + b.homes, 0), ground: 10, up: 10, frame: fr }; return s;
  }

  // The city's mapped trees on these lots stay, except where a new building stands (near.js reads `keep`). Called with false on the way out.
  let kept = []; RH.trees = on => {
    for (const q of kept) delete q.keep; kept = []; if (!on) return; const [X0, Y0] = root.Stage.X.origin(), r = R(), L = RH.on.map(i => S[i]), all = new Set(L.flatMap(s => s.lots));
    for (const T of r.tiles.values()) for (const q of T.near && T.near.T || []) { const x = q[0] + T.gx, y = q[1] + T.gy, l = r.lotAt(x, y); if (!l || !all.has(l.k)) continue;
      const hit = L.some(s => { const a = x + X0 - s.o[0], b = y + Y0 - s.o[1], u = a * s.t[0] + b * s.t[1], v = a * s.n[0] + b * s.n[1]; return s.b.some(b => u > b.u - .8 && u < b.u + b.w + .8 && v > b.v - 1.4 && v < b.v + b.d + .8); }); if (!hit) { q.keep = 1; kept.push(q); } }
    r.N.changed();
  };
})(window);
