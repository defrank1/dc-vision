// Round 9A.1: Lets the map draw a study in place of its own front for one building. The engine's outline, height, floors, homes and shops go
// in; only a picture comes out. Nothing here feeds back into the calculations.
(root => {
  const Kit = root.Kit, K9 = root.Kit9, D = root.Designs = {}, small = Kit.small, big = Kit.big;
  root.Studies = { D, last: {}, frame: null, add(id, d) { D[id] = d; Kit.PAL[id] = d.pal.map(p => ({ n: p.n, wall: p.swatch, trim: p.swatch, door: p.swatch })); Kit.STYLES[id] = d.name; } };
  // Same light for Today, Round 8 and every study: a little later than the map's default afternoon, so fronts facing west and south both get sun.
  root.Look.PRESETS.review = { ...root.Look.PRESETS.day, name: 'Neutral afternoon', az: 240, el: 38, sun: [1.20, 1.09, .92], sky: [.24, .278, .338], gnd: [.150, .140, .122] };
  const begin = (B, st, col, c) => { const d = D[st], v = col % d.pal.length; K9.reseed(st.charCodeAt(1) * 977 + st.charCodeAt(2) * 131 + 7); return { d, n0: B.n, i0: B.i.length, c: Object.assign(c, { p: d.pal[v], v, out: {}, reach: 0, door: c.w / 2, ways: [] }) }; };
  // Round 9A.1: where the last study stands and how far it reaches, in the map's own meters, for the records in probe.js.
  const frame = (B, st, n0, at) => { const o = at(0, 0, 0), p = at(1, 0, 0), q = at(0, 0, 1), t = [p[0] - o[0], p[2] - o[2]], n = [q[0] - o[0], q[2] - o[2]], F = { id: st, o: [o[0], o[2]], t, n, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, H: 0 }; for (let i = n0 * 3; i < B.n * 3; i += 3) { const x = B.p[i] - o[0], z = B.p[i + 2] - o[2], a = x * t[0] + z * t[1], b = x * n[0] + z * n[1]; F.x0 = Math.min(F.x0, a); F.x1 = Math.max(F.x1, a); F.z0 = Math.min(F.z0, b); F.z1 = Math.max(F.z1, b); F.H = Math.max(F.H, B.p[i + 1]); } F.z1 = Math.min(F.z1, 7); return F; };
  const end = (B, st, s, at) => { if (B.n > s.n0) root.Studies.frame = frame(B, st, s.n0, at); root.Studies.last[st] = { triangles: (B.i.length - s.i0) / 3, corners: B.n - s.n0, fine: !!B.fine }; };
  Kit.small = function (B, fr, q, st, col, h, x) {
    if (!D[st]) return small(B, fr, q, st, col, h, x); const k = B.sx || 1, s = begin(B, st, col, { w: q.w / k, d: q.d, H: x.H, n: x.n, front: q.v, gl: q.gl, gr: q.gr, homes: x.homes, no: B.no, city: k !== 1 || B.no !== undefined });
    const to = (a, y, z) => { const u = q.u + a * k, v = q.v - z; return [fr.o[0] + fr.t[0] * u + fr.n[0] * v, y, -(fr.o[1] + fr.t[1] * u + fr.n[1] * v)]; }, K = Kit.pen(B, to); s.d.draw(K9.tools(K), s.c); end(B, st, s, to); B.reach = s.c.reach; B.out = k === 1 ? s.c.out : Object.fromEntries(Object.entries(s.c.out).map(([n, p]) => [n, p && [p[0] * k, p[1] * k, p[2]]])); return s.c.door * k;
  };
  // Larger outlines: the longest side on a street is the front; the outline is handed over in local coordinates, starting at the front's left end.
  Kit.big = function (B, G, H, n, g, st, col, kind, shops, inward) {
    if (!D[st]) return big(B, G, H, n, g, st, col, kind, shops, inward); const R0 = G[0][0].map(p => [p[0], p[1]]), P = R0.filter((p, i) => { const q = R0[(i + 1) % R0.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > .05; }); let A = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; A += p[0] * q[1] - q[0] * p[1]; }); if (A < 0) P.reverse();   // counterclockwise: the outside is on the right of each side
    const N = P.length, side = P.map((a, i) => { const b = P[(i + 1) % N], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return { L, t, k: kind((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, t[0], t[1]) }; }); let m = 0; side.forEach((s, i) => { const v = q => (q.k === 'street' ? 1e4 : 0) + q.L; if (v(s) > v(side[m])) m = i; });
    const o = P[m], t = side[m].t, nrm = [-t[1], t[0]], loc = p => { const x = p[0] - o[0], y = p[1] - o[1]; return [x * t[0] + y * t[1], -(x * nrm[0] + y * nrm[1])]; }, ring = P.map((_, i) => loc(P[(m + i) % N])), kinds = side.map((_, i) => side[(m + i) % N].k), at = (a, z) => [o[0] + t[0] * a - nrm[0] * z, o[1] + t[1] * a - nrm[1] * z];
    const s = begin(B, st, col, { w: side[m].L, d: -Math.min(...ring.map(p => p[1])), H, n, g, f: (H - g) / Math.max(1, n - 1), ring, kinds, shops, front: 0, holes: G[0].slice(1).map(h => h.map(q => loc([q[0], q[1]]))) }), to = (a, y, z) => { const p = at(a, z); return [p[0], y, -p[1]]; }, K = Kit.pen(B, to); s.d.draw(K9.tools(K), s.c); end(B, st, s, to); return s.c.ways.map(([a, z, w, what]) => [...at(a, z), w, what]);
  };
})(window);
