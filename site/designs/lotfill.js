// One citywide rule for rowhouse lots: the houses stand side by side, fill the lot and touch. Works in the page and in Node.
// It runs after the map's own engine (zoning.js) has decided the homes and the floor area, and only moves the pieces. Homes stay the same; a slightly crooked piece is squared off at full width, with its depth trimmed so the floor area stays the same,
// so no count can change. Where the pieces do not fit side by side, the engine's own arrangement is kept.
(root => {
  const FT = 3.28084, REAR = 20, MIN = { 'RF-1': 18, 'RF-4': 18, 'RF-5': 18, 'R-3': 18, 'R-2': 16 }, YARD = { 'R-2': 8 };   // feet. R-2 is semi-detached: a pair touches in the middle and keeps its outer side yards
  const WIDE = 32, DEEP = 100;   // a single part this wide holding two homes is drawn as two houses of one home each; no house deeper than DEEP
  // Q: zoning.js. ring: the lot. r: the engine's result. zone: its rule. front: how far back today's house stands, in meters.
  // Returns { parts: [{ u, v, w, d, homes, gl, gr }], how } in the lot's own frame (u along the street from the lot's left edge, v into the lot), or null.
  function layout(Q, ring, r, zone, front) {
    if (!MIN[zone] || !r || !r.fps || !r.fps.length || !r.frame) return null; const f = r.frame, D = (f.v1 - f.v0) * FT, U = (f.u1 - f.u0) * FT, N = r.fps.length;
    const at = (u, v) => [f.o[0] + f.t[0] * (u / FT + f.u0) + f.n[0] * (v / FT + f.v0), f.o[1] + f.t[1] * (u / FT + f.u0) + f.n[1] * (v / FT + f.v0)];
    const inn = (u, w, v, d, part = .97) => Q.parea(Q.inter([ring], [[at(u, v), at(u + w, v), at(u + w, v + d), at(u, v + d)]])) * FT * FT > part * w * d;
    const B = r.fps.map(P => { const X = P[0].map(a => [((a[0] - f.o[0]) * f.t[0] + (a[1] - f.o[1]) * f.t[1] - f.u0) * FT, ((a[0] - f.o[0]) * f.n[0] + (a[1] - f.o[1]) * f.n[1] - f.v0) * FT]), us = X.map(a => a[0]), vs = X.map(a => a[1]), u = Math.min(...us), v = Math.min(...vs); return { u, v, w: Math.max(...us) - u, d: Math.max(...vs) - v, A: Q.parea(P) * FT * FT, holes: P.length }; }).sort((a, b) => a.v - b.v || a.u - b.u);
    const area = B.reduce((s, b) => s + b.A, 0), back = B.some(b => B.some(c => b.v >= c.v + c.d - 2)), y = YARD[zone] || 0, set = front == null ? 0 : front * FT; let parts = null, how = 'as counted';
    if (back) { // one behind the other: put them side by side when every house keeps a decent width
      let n = N; while (n > 1 && ((U - 2 * y) / n < MIN[zone] || r.homes % n)) n--;   // as many houses as fit, never more than two homes in one
      const w = (U - 2 * y) / n, d = area / (U - 2 * y); if (w >= MIN[zone] && w <= 40 && r.homes / n <= 2 && (!y || n === 2) && d <= DEEP && d <= D - REAR && D <= 170) for (const v of [Math.min(set, D - REAR - d), Math.min(set, D - REAR - d) / 2, 0]) if (inn(y, U - 2 * y, v, d)) { parts = Array.from({ length: n }, (_, i) => ({ u: y + i * w, v, w, d })); how = 'moved side by side'; break; } }
    if (!parts) { if (B.some(b => b.holes > 1 || b.A < .9 * b.w * b.d || b.w < 13.5 || b.d > 105 || b.d < 24 || b.w > 64)) return null; parts = B.map(({ u, v, w, A }) => ({ u, v, w, d: A / w })); if (parts.some(p => !inn(p.u, p.w, p.v, p.d, .95))) return null; if (back) { how = 'front and back'; const F = parts.filter(p => p.v < B[0].v + 2), e = Math.max(...F.map(p => p.v + p.d)), b0 = Math.min(...parts.filter(p => !F.includes(p)).map(p => p.v)), v = Math.min(set, b0 - 25 - (e - B[0].v)), a0 = Math.min(...F.map(p => p.u)), a1 = Math.max(...F.map(p => p.u + p.w)); if (v > B[0].v && inn(a0, a1 - a0, v, e - B[0].v)) F.forEach(p => p.v = v); } else { // only line the row up with today's house
      const u0 = Math.min(...B.map(b => b.u)), u1 = Math.max(...B.map(b => b.u + b.w)), v0 = B[0].v, d = Math.max(...B.map(b => b.v + b.d)) - v0; for (const k of [1, .75, .5, .25]) { const v = Math.min(set, D - REAR - d) * k; if (v > v0 && inn(u0, u1 - u0, v, d)) { parts.forEach(p => p.v += v - v0); break; } } } }
    parts = parts.flatMap(p => p.w >= WIDE && p.w <= 60 && r.homes / parts.length === 2 && !y ? [0, 1].map(i => ({ ...p, u: p.u + i * p.w / 2, w: p.w / 2, homes: 1, two: 1 })) : [{ ...p, homes: r.homes / parts.length }]);
    const open = (u, v) => !parts.some(p => u > p.u - .5 && u < p.u + p.w + .5 && v > p.v && v < p.v + p.d); for (const p of parts) { const m = p.v + p.d / 2; p.gl = p.u > 2.3 && open(p.u - 1.5, m) ? 1 : 0; p.gr = U - p.u - p.w > 2.3 && open(p.u + p.w + 1.5, m) ? 1 : 0; }
    return { parts, how, homes: parts.reduce((s, p) => s + p.homes, 0), area: parts.reduce((s, p) => s + p.w * p.d, 0), was: area, U, D };
  }
  // Which color family a house takes, from where it stands on the street: houses 13 to 64 ft apart get different ones, across lot lines too (it misses about 1 pair in 700, where a street bends), and no list of neighbors is needed.
  // x, y: the middle of its front, in meters from a fixed point near the map's middle. t: the street direction. Returns 0 to 6.
  const family = (x, y, t) => { const step = Math.PI / 16, k = ((Math.round(Math.atan2(t[1], t[0]) / step) % 16) + 16) % 16, s = x * Math.cos(k * step) + y * Math.sin(k * step); return ((Math.floor(s / 4) % 7) + 7) % 7; };
  root.LotFill = { layout, family }; if (typeof module !== 'undefined') module.exports = root.LotFill;
})(globalThis);
// Page only: which approved front each part gets, and the pieces app.js draws. Nothing here is loaded until a rowhouse lot is on the map.
(root => {
  const RH = root.RH, FT = 3.28084; if (!RH || !root.LotFill) return; const mix = k => { let h = k ^ 0x9e3779b9; h = Math.imul(h ^ h >>> 16, 0x45d9f3b); h = Math.imul(h ^ h >>> 16, 0x45d9f3b); return (h ^ h >>> 16) >>> 0; };
  // Seven color families. `family` says which one a spot on the street takes, so neighbors almost never share one.
  const FAMILY = [['redBrick', 'barnRed', 'burgundy', 'plumBrick'], ['pale', 'white'], ['blue', 'navy'], ['orange', 'rose', 'pink'], ['forest', 'sage'], ['butter'], ['coal']];
  // One front for a given width: a door, then a bay of a fixed size or even windows.
  function front(pal, no, w, h, roof, up) {
    const o = { ...RH.slim(pal, no, w, 0), up }; if (w > 5.1 && w < 8.6 && h % 5 < 3) { const free = w - 2.45, bw = Math.min(3.5, free); o.cols = [o.cols[0]]; o.bays = [{ x: 2.05 + (free - bw) / 2, w: bw, s: .54, pj: .85 }]; return RH.roofed(o, pal, roof); }
    const n = Math.max(2, Math.round((w - .6) / 1.95)), a = .55, z = w - 1.5; o.cols = Array.from({ length: n }, (_, i) => ({ x: a + (z - a) * i / (n - 1), w: .95, ...(i ? {} : { skip: [0] }) })); return o;
  }
  // s: a site of one lot with the engine's answer in s.res. zone: its rule. back: today's setback in meters. no: the house number.
  // Returns { pc, fps }: the pieces to draw and their outlines, or null to keep the map's own drawing. Homes, height and floor area stay the engine's.
  root.LotFill.pieces = (Q, s, zone, back, no) => {
    const r = s.res, L = root.LotFill.layout(Q, s.ring, r, zone, back); if (!L || r.floors < 2 || r.floors > 3 || Math.abs(L.homes - r.homes) > 1e-6) return null; const f = r.frame, at = (u, v) => [f.o[0] + f.t[0] * u + f.n[0] * v, f.o[1] + f.t[1] * u + f.n[1] * v];
    const pc = L.parts.map((b, i) => { const h = mix(s.lots[0] * 31 + i * 977), u = b.u / FT + f.u0, v = b.v / FT + f.v0, w = b.w / FT, d = b.d / FT, pool = FAMILY[root.LotFill.family(...at(u + w / 2, v), f.t)], pal = pool[h % pool.length], gl = !!b.gl, gr = !!b.gr; return { fr: f, n: r.floors, q: { u, w, v, d, gl, gr, rh: { city: 1, w, d, gl, gr, o: front(pal, i ? 0 : no, w, h >>> 16, ['flat', 'point', 'flat', 'low', 'flat'][(h >>> 8) % 5], r.floors) } } }; });
    return { pc, fps: pc.map(({ q }) => [[at(q.u, q.v), at(q.u + q.w, q.v), at(q.u + q.w, q.v + q.d), at(q.u, q.v + q.d)]]), how: L.how };
  };
  // What the Advanced panel calls them, and the one color a box of them has from far away.
  const Kit = root.Kit; Kit.STYLES.RH = 'Rowhouse that fills its lot'; Kit.PAL.RH = [{ ...Kit.PAL.lean[0], n: 'Set by place on the street' }];
  RH.hook();
})(globalThis);
