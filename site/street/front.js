// Round 7E, part A. Reads the space between one building and its street. See docs/round-07e/CONTRACT.md
// Everything comes from city records already on the map plus street/street.bin (address side of corner lots, sidewalk paving,
// ground rise, and a thin strip of the neighbouring tile). Written by tools/street_data.py, documented in docs/round-07e/data.md.
//
// USING IT: read() needs t.near and that tile's part of street.bin. `await Front.load(t)` (or poll Front.ready(t)) first.
// A read() before that starts the load and returns null with why() = 'loading', and is not cached. A failed download falls back to weaker rules.
// Extra fields beyond the contract, all optional to use:
//   rec.yard   {v0,v1,poly} open ground between the most forward solid thing (wall, bay or porch) and the walk; v1-v0 is the garden depth where it is
//              shallowest. poly [[u,v]..] is its outline: low-u back corner, high-u back corner, then the walk's real inner edge back to low u.
//   rec.sides[j].m  lean of that side lot line, u per metre of v (0 = square to the front). A side fence follows it.
//   rec.cue    what placed the door: 'stairs' 'leadwalk' 'photo' (a path-like strip in the 2025 aerial) 'observed' 'recess' 'row' (nearest neighbours) 'court' (opposite the rear light court) 'centre' 'guess'
//   rec.gaps   [{u0,u1,why}] openings a fence, wall or hedge along the walk must leave ('drive', 'stairs', 'walk' = a mapped walk that already crosses the yard), the path not included
//   rec.ground 'bed' | 'lawn' | 'paved' | 'none'; allow.fence and allow.hedge are already thinned to believable shares, so draw what they say
//   rec.walk.poly  index of that sidewalk polygon in t.near.g.g.w (past the end of that list: a neighbouring tile's)
//   rec.levels [first floor, second floor, .., top of the last storey] heights that fill the front sensibly; what is left up to rec.eave is cornice
//   rec.door.v  0 on the main wall; for an apartment house whose entrance is in its projecting bay, that bay's v
//   rec.steps  number of risers up to rec.base; rec.door.h leaf height; rec.drop how far the ground falls from the front to the lowest corner (roof heights count from there)
//   rec.trees  [[u,v,surveyed]] trunks in the yard or verge; surveyed 1 = city street tree
//   rec.sides[j].party  walls touch;  .nb = building index of that neighbour in the same tile, or -1
//   rec.only   'building' for a home with no street on record: draw the house, nothing outside it. Which way it looks is a guess (facts.front inferred)
//   rec.fit    straightness problems found and handled, for the audit
(root => {
  'use strict';
  const FT = 3.28084, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), abs = Math.abs;
  const hash = s => { let v = 2166136261; for (const x of s) v = Math.imul(v ^ x.charCodeAt(0), 16777619); return v >>> 0; };
  const area = r => { let s = 0; for (let i = 0, n = r.length; i < n; i++) { const a = r[i], b = r[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
  const inside = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const und = a => { const r = []; let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; r.push([x / 10, y / 10]); } return r; };
  const median = a => { if (!a.length) return null; a = a.slice().sort((p, q) => p - q); return a[a.length >> 1]; };
  const loc1 = x => Math.round(x * 1000) / 1000; // back to the tile's own decimetres, so results don't depend on the scene's origin
  const r3 = x => Math.round(x * 1000) / 1000;

  // ---- one small spatial index per tile and class of ground ----
  const G = 24;
  function segs(polys) { // polygons as lists of rings, tile-local meters
    const M = new Map();
    polys.forEach((P, k) => P.forEach(r => { for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], s = [k, a[0], a[1], b[0], b[1]];
      for (let x = Math.floor(Math.min(a[0], b[0]) / G); x <= Math.floor(Math.max(a[0], b[0]) / G); x++) for (let y = Math.floor(Math.min(a[1], b[1]) / G); y <= Math.floor(Math.max(a[1], b[1]) / G); y++) { const q = x + ',' + y; let c = M.get(q); if (!c) M.set(q, c = []); c.push(s); } } }));
    return { polys, M };
  }
  // Where a ray crosses polygons: [[in, out, polygon]], sorted. The ray must start outside them.
  function cross(I, x, y, dx, dy, len) {
    const X = x + dx * len, Y = y + dy * len, hit = new Map(), seen = new Set();
    for (let i = Math.floor(Math.min(x, X) / G); i <= Math.floor(Math.max(x, X) / G); i++) for (let j = Math.floor(Math.min(y, Y) / G); j <= Math.floor(Math.max(y, Y) / G); j++) for (const s of I.M.get(i + ',' + j) || []) {
      if (seen.has(s)) continue; seen.add(s); const ex = s[3] - s[1], ey = s[4] - s[2], d = dx * ey - dy * ex; if (abs(d) < 1e-9) continue;
      const v = ((s[1] - x) * ey - (s[2] - y) * ex) / d, k = ((s[1] - x) * dy - (s[2] - y) * dx) / d; if (v < 0 || v > len || k < 0 || k >= 1) continue;
      let q = hit.get(s[0]); if (!q) hit.set(s[0], q = []); q.push(v); }
    const out = []; for (const [k, v] of hit) { v.sort((a, b) => a - b); for (let i = 0; i < v.length; i += 2) out.push([v[i], v[i + 1] ?? len, k]); }
    return out.sort((a, b) => a[0] - b[0]);
  }
  const merge = L => { const o = []; for (const q of L) { const p = o[o.length - 1]; if (p && q[0] < p[1] + .12) p[1] = Math.max(p[1], q[1]); else o.push(q.slice()); } return o; };
  function hits(I, x, y) { // polygons that hold a point
    const c = I.box || (I.box = I.polys.map(P => { let a = 1e9, b = 1e9, d = -1e9, e = -1e9; for (const p of P[0]) { a = Math.min(a, p[0]); d = Math.max(d, p[0]); b = Math.min(b, p[1]); e = Math.max(e, p[1]); } return [a, b, d, e]; }));
    if (!I.cell) { I.cell = new Map(); c.forEach((q, k) => { for (let i = Math.floor(q[0] / 60); i <= q[2] / 60; i++) for (let j = Math.floor(q[1] / 60); j <= q[3] / 60; j++) { const n = i + ',' + j; let z = I.cell.get(n); if (!z) I.cell.set(n, z = []); z.push(k); } }); }
    const r = []; for (const k of I.cell.get(Math.floor(x / 60) + ',' + Math.floor(y / 60)) || []) { const q = c[k]; if (x < q[0] || x > q[2] || y < q[1] || y > q[3]) continue; let n = false; for (const g of I.polys[k]) if (inside(g, x, y)) n = !n; if (n) r.push(k); } return r;
  }
  function index(t) {
    if (t.fx) return t.fx; const g = t.near.g.g || t.near.g, F = t.fd.f || {}, cls = k => segs([...(g[k] || []), ...(F[k] || [])].map(P => P.map(und)));
    const x = t.fx = { w: cls('w'), r: cls('r'), p: cls('p'), s: cls('s'), nw: (g.w || []).length, trees: new Map() };
    x.b = segs([...t.b.map(b => [b.r]), ...(F.b || []).map(P => P.map(und))]); x.l = segs(t.lots.map(l => [l.ring.map(p => [loc1(p[0] - t.gx), loc1(p[1] - t.gy)])]));
    for (const q of t.near.T || []) { const n = Math.floor(q[0] / G) + ',' + Math.floor(q[1] / G); let c = x.trees.get(n); if (!c) x.trees.set(n, c = []); c.push(q); }
    x.on = new Map(); t.b.forEach((b, i) => { if (b.lot >= 0) { let c = x.on.get(b.lot); if (!c) x.on.set(b.lot, c = []); c.push(i); } });
    return x;
  }

  // ---- loading ----
  let file = null; const busy = new Map();
  async function part(t, X) {
    const c = X && X.city ? X.city().tiles[t.ti] : t.xy;
    try {
      file = file || fetch('street/street.bin').then(r => { if (!r.ok) throw Error('street.bin ' + r.status); return r.arrayBuffer(); }).then(root.Pack.parse);
      const z = (await file).slice(c[0] + '_' + c[1]); t.fd = z ? await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).json() : {};
    } catch (e) { file = null; if (!part.bad) console.warn('Street facts did not load; using simpler rules.', e.message); part.bad = true; t.fd = {}; }
  }
  function load(t, X = root.Stage && root.Stage.X) { if (t.fd) return Promise.resolve(t); let p = busy.get(t); if (!p) { p = part(t, X).then(() => { busy.delete(t); return t; }); busy.set(t, p); } return p; }

  // ---- which side is the front ----
  const PAVE = { b: 'brick', c: 'concrete', a: 'asphalt', B: 'brick', C: 'concrete' };
  function faces(ring, codes) {
    const sg = area(ring) < 0 ? -1 : 1, F = [];
    ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!(codes[i] >= 10) || l < 1) return; const n = [(b[1] - a[1]) / l * sg, -(b[0] - a[0]) / l * sg], e = { i, a, b, l, n, c: codes[i] }, g = F.find(g => g.n[0] * n[0] + g.n[1] * n[1] > .94); if (g) { g.L += l; g.e.push(e); if (l > g.l) { g.l = l; g.n = n; g.a = a; } } else F.push({ L: l, l, n, a, e: [e] }); });
    return F.filter(g => g.L > 2.5);
  }
  function face(F, lot, code, doc, x) {
    if (doc != null && doc < 255) { const g = F.find(g => g.e.some(e => e.i === doc)); if (g) return [g, 'documented']; }
    if (F.length === 1) return [F[0], 'measured'];
    if (x) { const W = F.filter(g => { const e = g.e.slice().sort((p, q) => q.l - p.l)[0]; return cross(x.w, (e.a[0] + e.b[0]) / 2 - e.n[0], (e.a[1] + e.b[1]) / 2 - e.n[1], e.n[0], e.n[1], 13).length; }); if (W.length) F = W; } // no match for the address: a side with a sidewalk before one without
    const s = F.slice().sort((a, b) => a.L - b.L); // the short side of a corner lot is the front of a row; without an address match nothing better is known
    return [s[0].L > 3.4 ? s[0] : s[s.length - 1], 'inferred'];
  }

  // Height of the surveyed roof over a point, or null.
  function roofer(s, x0, y0) {
    if (!s || !s.V) return null; const { V, F } = s, T = []; for (let i = 0; i < F.length; i += 3) { const a = F[i] * 3, b = F[i + 1] * 3, c = F[i + 2] * 3, d = (V[b + 1] - V[c + 1]) * (V[a] - V[c]) + (V[c] - V[b]) * (V[a + 1] - V[c + 1]); if (abs(d) > 1e-4) T.push([a, b, c, d]); }
    return (x, y) => { x -= x0; y -= y0; let z = null; for (const [a, b, c, d] of T) { const p = ((V[b + 1] - V[c + 1]) * (x - V[c]) + (V[c] - V[b]) * (y - V[c + 1])) / d, q = ((V[c + 1] - V[a + 1]) * (x - V[c]) + (V[a] - V[c]) * (y - V[c + 1])) / d; if (p < -.001 || q < -.001 || p + q > 1.001) continue; const h = p * V[a + 2] + q * V[b + 2] + (1 - p - q) * V[c + 2]; if (z === null || h > z) z = h; } return z; };
  }
  // Contiguous runs of samples that pass a test: [[u0,u1]]
  const runs = (S, du, ok) => { const R = []; let s = null; S.forEach((q, i) => { if (ok(q)) { if (!s) R.push(s = [q.u - du / 2, 0]); s[1] = q.u + du / 2; } else s = null; }); return R; };

  // The shape of the front: main wall plane, porch and bay, from the city outline and the surveyed roof.
  function shape(ring, f, a, o0, roof, flag, kind, note) {
    const uv = ring.map(p => [(p[0] - o0[0]) * a[0] + (p[1] - o0[1]) * a[1], (p[0] - o0[0]) * f[0] + (p[1] - o0[1]) * f[1]]), vm = Math.max(...uv.map(q => q[1]));
    const deepU = uv.filter(q => q[1] > vm - 7), E = []; let u0 = Math.min(...deepU.map(q => q[0])), u1 = Math.max(...deepU.map(q => q[0]));
    uv.forEach((p, i) => { const q = uv[(i + 1) % uv.length]; E.push([p[0], p[1], q[0], q[1]]); }); if (u1 - u0 < 2.4) return null;
    const n = clamp(Math.round((u1 - u0) / .15), 12, 160), du = (u1 - u0) / n, S = [];
    for (let i = 0; i < n; i++) { const u = u0 + (i + .5) * du; let v = -1e9; for (const e of E) if (e[0] > u !== e[2] > u) v = Math.max(v, e[1] + (e[3] - e[1]) * (u - e[0]) / (e[2] - e[0])); if (v > vm - 9) S.push({ u, out: v, d: 0 }); }
    if (S.length < 8) return null; u0 = S[0].u - du / 2; u1 = S[S.length - 1].u + du / 2; const W = u1 - u0;
    // a low roof along the front, with the house rising behind it, is a porch (or a one-storey front room, which reads the same from the street)
    let por = null, how = 'none';
    if (roof) { const at = (u, v) => roof(o0[0] + a[0] * u + f[0] * v, o0[1] + a[1] * u + f[1] * v), st = Math.max(1, Math.round(.45 / du)); let last = 0;
      S.forEach((q, i) => { if (i % st) { q.d = last; return; } last = 0; const h0 = at(q.u, q.out - .35) ?? at(q.u, q.out - .6); if (h0 !== null && h0 > 1.6 && h0 < 7.6) for (let d = .9; d < 5.2; d += .2) { const h = at(q.u, q.out - d); if (h !== null && h > h0 + (h0 < 5.4 ? 1.7 : 2.7) && h > 4.6) { // heights count from the lowest ground, so a porch above a raised yard can be 7 m up
          last = d - .1; break; } }
        else if (h0 === null && flag === 1) for (let d = .8; d < 4.2; d += .2) { const h = at(q.u, q.out - d); if (h !== null) { if (d >= 1.4 && h > 4.6) last = d - .1; break; } } // the outline runs past the surveyed roof: the survey left the porch out
        q.d = last >= 1 ? last : last = 0; });
      // close small breaks, then steady each sample by its neighbours: a bay standing behind the porch keeps its own depth
      const gap = Math.ceil(.7 / du); for (let i = 1; i < S.length; i++) if (!S[i].d && S[i - 1].d) { let k = i; while (k < S.length && !S[k].d) k++; if (k < S.length && k - i <= gap) for (; i < k; i++) S[i].d = S[k].d; else i = k; }
      const R = runs(S, du, q => q.d > 0).filter(r => r[1] - r[0] > 1.7).sort((p, q) => q[1] - q[0] - p[1] + p[0])[0], raw = S.map(q => q.d);
      if (R) { por = R; how = 'measured'; const w = Math.round(.6 / du), pv = median(S.filter(q => q.u > R[0] && q.u < R[1]).map(q => q.out)), far = median(raw.filter(d => d > 0));
        for (const [e, k] of [[0, -1], [1, 1]]) { const I = []; let i = e ? S.findIndex(q => q.u > R[1]) : S.findIndex(q => q.u > R[0]) - 1; for (; i >= 0 && i < S.length && S[i].out > pv - .45; i += k) I.push(i); if (!I.length || I.length * du > 1.35) continue; I.forEach(i => { raw[i] = far; }); R[e] = S[I[I.length - 1]].u + (e ? du / 2 : -du / 2); } // the survey often stops short of a porch's end: a sliver of outline beside it, as deep as the porch, is still porch
         S.forEach((q, i) => { q.d = q.u > R[0] && q.u < R[1] ? median(raw.slice(Math.max(0, i - w), i + w + 1).filter(d => d > 0)) || 0 : 0; }); } else S.forEach(q => { q.d = 0; }); }
    if (!por && flag === 1 && roof) note.push('porch-flag-denied'); // the surveyed roof stands at full height over the front edge
    if (!por && flag === 1 && !roof) { const F1 = S.filter(q => q.out > vm - .8); if (F1.length * du > 2.2) { por = [F1[0].u - du / 2, F1[F1.length - 1].u + du / 2]; how = 'flag'; F1.forEach(q => { q.d = 2.15; }); } }
    S.forEach(q => { q.s = q.out - q.d; });
    // main plane: the recessed plane when a bay stands forward of it, otherwise the front itself
    const sorted = S.map(q => q.s).sort((p, q) => q - p), fwd = sorted[Math.min(sorted.length - 1, Math.floor(.4 / du))], lim = kind === 'detached' ? 5.5 : 2.9;
    const planes = []; for (const q of S) { const p = planes.find(p => abs(p.v - q.s) < .33); if (p) { p.n++; p.sum += q.s; p.v = p.sum / p.n; } else planes.push({ v: q.s, n: 1, sum: q.s }); }
    const P = planes.map(p => ({ v: p.v, w: p.n * du })).filter(p => p.w > .9 && p.v > fwd - lim).sort((p, q) => q.v - p.v); if (!P.length) return null;
    let main = P[0]; for (const p of P.slice(1)) if (P[0].v - p.v > .42 && (p.w >= 1 && P[0].v - p.v <= 2.9 || p.w > .5 * W)) { main = p; break; }
    let bay = null; if (main !== P[0] || P[0].v < fwd - .3) { const R = runs(S, du, q => q.s > main.v + .38).filter(r => r[1] - r[0] > .8).sort((p, q) => q[1] - q[0] - p[1] + p[0])[0]; if (R) { const F = S.filter(q => q.u > R[0] && q.u < R[1]).map(q => q.s).sort((p, q) => p - q); bay = { u0: R[0], u1: R[1], v: (por ? F[Math.floor(F.length * .75)] : F[F.length - 1]) - main.v }; } }
    if (bay && bay.u1 - bay.u0 > .86 * W) { main = P[0]; bay = null; }
    const porch = por && { u0: por[0], u1: por[1], v: median(S.filter(q => q.u > por[0] && q.u < por[1]).map(q => q.out)) - main.v }; if (porch && porch.v < .9) { note.push('porch-shallow'); }
    // which side of the rear the light court is on: rowhouse halls and doors usually share that side
    const back = u => { let v = 1e9; for (const e of E) if (e[0] > u !== e[2] > u) v = Math.min(v, e[1] + (e[3] - e[1]) * (u - e[0]) / (e[2] - e[0])); return v; }, bl = back(u0 + .5), br = back(u1 - .5), court = bl - br > 1.5 ? -1 : br - bl > 1.5 ? 1 : 0;
    // Pieces of front wall wide and straight enough for a door: on the main plane (or behind the porch, where the survey is rougher), and the rest as a fallback.
    const lean = r => { const q = S.filter(q => q.u > r[0] && q.u < r[1]), n = q.length; return n < 3 ? 9 : abs(median(q.slice(-Math.ceil(n / 4)).map(q => q.s)) - median(q.slice(0, Math.ceil(n / 4)).map(q => q.s))) / (r[1] - r[0]); };
    const flat = runs(S, du, q => abs(q.s - main.v) < .36 || porch && q.u > porch.u0 && q.u < porch.u1 && q.s - main.v < .36 && q.s - main.v > -.8).filter(r => r[1] - r[0] > 1.12 && (porch || lean(r) < .2));
    const spare = planes.filter(p => p.v - main.v > -2.1).flatMap(p => runs(S, du, q => abs(q.s - p.v) < .3).filter(r => r[1] - r[0] > 1.3 && lean(r) < .12).map(r => ({ u0: r[0], u1: r[1], v: p.v - main.v }))).sort((p, q) => q.u1 - q.u0 - p.u1 + p.u0);
    return { flat, spare, w0: u0, w1: u1, v: main.v, bay, porch: porch && porch.v >= .9 ? porch : null, how, top: Math.max(...S.map(q => q.s)) - main.v, court };
  }

  // ---- the sidewalk, curb and lead walks seen from the front ----
  function street(x, f, a, o, L0, L1, w0, w1, vf) {
    const mid = (w0 + w1) / 2, U = []; for (let u = Math.min(L0, w0) - 1.5; u <= Math.max(L1, w1) + 1.5; u += .25) U.push(u);
    const ray = (I, u, len) => { const s = -1.2; return cross(I, o[0] + a[0] * u + f[0] * s, o[1] + a[1] * u + f[1] * s, f[0], f[1], len + 1.2).map(q => [q[0] + s, q[1] + s, q[2]]); };
    const wide = U.length > 260 ? 3 : 1, S = [];
    for (let i = 0; i < U.length; i += wide) { const u = U[i], w = merge(ray(x.w, u, 45)), r = ray(x.r, u, 48), road = r.length ? r[0][0] : null; S.push({ u, w: w.filter(q => q[1] > Math.max(-.6, vf - 1.6) && (road === null || q[0] < road + .3)), road }); }
    const curb = median(S.filter(q => q.road !== null).map(q => q.road)), C = S.filter(q => q.u > w0 - .2 && q.u < w1 + .2);
    // The public sidewalk is the band that runs past the whole front. Where several do, take the one nearest the house that lies along the street.
    const cand = []; for (const q of C) for (const b of q.w) { if (b[1] - b[0] < .7) continue; const c = cand.find(c => abs(c.v - b[0]) < .9 && c.S[c.S.length - 1][0] < q.u); if (c) { c.n++; c.v = b[0]; c.S.push([q.u, b[0], b[1], b[2]]); } else cand.push({ v: b[0], n: 1, S: [[q.u, b[0], b[1], b[2]]] }); }
    const good = cand.filter(c => c.n >= .5 * C.length).sort((p, q) => p.v - q.v), W = good.find(c => curb !== null && curb - median(c.S.map(q => q[2])) < 9) || good[0]; if (!W) return { walk: null, curb, S };
    const slope0 = (() => { const m = W.S.length >> 1, d = []; for (let i = 0; i < m; i++) d.push((W.S[i + m][1] - W.S[i][1]) / (W.S[i + m][0] - W.S[i][0])); return d.length ? median(d) : 0; })(), res = W.S.map(q => q[1] - slope0 * q[0]), med = median(res), keep = W.S.filter((q, i) => abs(res[i] - med) < .7), n = keep.length, mu = keep.reduce((s, q) => s + q[0], 0) / n, mv = keep.reduce((s, q) => s + q[1], 0) / n, k = keep.reduce((s, q) => s + (q[0] - mu) * (q[1] - mv), 0) / Math.max(1e-6, keep.reduce((s, q) => s + (q[0] - mu) ** 2, 0)), skew = clamp(k, -1, 1), in_ = u => mv + skew * (u - mu), at = u => { let b = null, d = .4; for (const q of W.S) if (abs(q[0] - u) < d) { d = abs(q[0] - u); b = q; } if (b) return b[1]; for (const q of S) if (abs(q.u - u) < .4 * wide) for (const g of q.w) if (abs(g[0] - in_(u)) < 1.5) return g[0]; return in_(u); };
    const outs = W.S.map(q => q[2] - skew * (q[0] - mid)).sort((p, q) => p - q), v1 = outs[Math.floor(outs.length * .3)], cnt = {}; W.S.forEach(q => cnt[q[3]] = (cnt[q[3]] || 0) + 1);
    // short pieces of walk that cross the planting strip to the curb, or reach in toward the house, line up with somebody's path
    const lead = [], find = (ok, how, max = 2.3) => { let s = null; const R = []; for (const q of S) { const b = q.w.find(b => abs(b[0] - in_(q.u)) < 1.2 || b[0] < in_(q.u) && b[1] > in_(q.u) + .3); if (b && ok(b, q.u)) { if (!s) R.push(s = [q.u, q.u]); s[1] = q.u; } else s = null; } for (const r of R) if (r[1] - r[0] > .35 && r[1] - r[0] < max && r[0] > S[0].u + .3 && r[1] < S[S.length - 1].u - .3) lead.push({ u: (r[0] + r[1]) / 2, w: r[1] - r[0] + .25, how }); };
    if (wide === 1) { find((b, u) => b[0] < in_(u) - Math.max(1, Math.min(2.5, .35 * in_(u))), 'in', w1 - w0 > 12 ? 4.5 : 2.3); find((b, u) => b[1] - skew * (u - mid) > v1 + .55, 'out'); }
    return { walk: { v: at, v0: in_(mid), v1, skew, poly: +Object.entries(cnt).sort((p, q) => q[1] - p[1])[0][0] }, curb, S, lead };
  }

  // kind of place: [fence, hedge, plain paved front, planted bed instead of lawn]
  const VARY = { federal: [.5, .3, .22, .6], victorian: [.62, .3, .08, .5], 'old-flat': [.5, .3, .1, .3], porchrow: [.24, .28, .07, .2], 'porchrow-raised': [.18, .3, .05, .25], 'porch-semi': [.16, .28, .05, .18], 'brick-semi': [0, .2, .06, .12], 'colonial-row': [0, .24, .06, .14], 'new-row': [.0, .3, .12, .35], 'porch-detached': [0, .2, .02, .15], 'lawn-detached': [0, .15, .02, .1], 'garden-flat': [0, .2, .03, .1], apartment: [0, .35, .05, .3], new: [0, .45, .1, .4], other: [0, .2, .05, .15] };
  const SHOP = /^Store|Restaurant|^Commercial|Theater|Fast Food|^Commercial-Bank|Mixed Use/i, HOME = /^Residential|^Cooperative|^Condominium|Tourist Homes|Dormitory/i;
  // Local corrections, by address, for a record that leaves out what a building is. Delete a line to undo it. Sources: docs/round-8/evidence.md.
  const FIXES = { '1625 Q STREET NW': { use: 'Residential-Apartment (Walkup)', walkTo: 1 } };   // 16 condominiums: the tax lot has no use of its own, so its front had no door. walkTo: where the city's mapped walk meets the front, m from its middle
  const fixed = l => { const f = l && FIXES[l.adr]; return f && !l.use ? Object.assign(Object.create(l), f) : l; };
  function kindOf(lot, code, A, h, pl, pr) {
    if (SHOP.test(lot.use)) return 'shop'; if (!HOME.test(lot.use) || /Garage/.test(lot.use)) return 'other';
    const apt = /Apartment|Dormitory|Transient|Cooperative/.test(lot.use), multi = /Multi/.test(lot.use) || code === 'M';
    if (apt || multi) { if (A > 420 || h > 13.5) return 'apartment'; if (apt || A > 190 || !pl && !pr) return 'flat'; }
    if (code === 'R') return 'row'; if (code === 'S') return pl && pr ? 'row' : 'semi'; if (code === 'D') return pl && pr ? 'row' : 'detached'; if (code === 'E') return pl || pr ? 'row' : 'semi';
    return pl && pr ? 'row' : pl || pr ? 'semi' : 'detached';
  }

  // A home with no street on record (court and alley houses, units inside a private development). Which way it looks is our guess: toward the nearest
  // mapped walk, road, drive or alley in front of a wall long enough to be a front. Such a home gets a building only: no garden, path or steps to a street.
  function outlook(t, q) {
    const x = index(t), sg = area(q.ring) < 0 ? -1 : 1, D = []; q.ring.forEach((p, i) => { const r = q.ring[(i + 1) % q.ring.length], l = Math.hypot(r[0] - p[0], r[1] - p[1]); if (l < .4) return; const n = [(r[1] - p[1]) / l * sg, -(r[0] - p[0]) / l * sg], g = D.find(g => g.n[0] * n[0] + g.n[1] * n[1] > .97), e = { p, r, l, n }; if (g) { g.L += l; g.e.push(e); if (l > g.l) { g.l = l; g.n = n; } } else D.push({ L: l, l, n, e: [e] }); });
    let best = null; for (const g of D) { if (g.L < 3.2) continue; const e = g.e.slice().sort((a, b) => b.l - a.l)[0], X = (e.p[0] + e.r[0]) / 2 + g.n[0] * .3, Y = (e.p[1] + e.r[1]) / 2 + g.n[1] * .3, near = (I, len) => { const c = cross(I, X, Y, g.n[0], g.n[1], len).filter(k => I !== x.b || k[2] !== q.i); return c.length ? c[0][0] : 99; }, wall = near(x.b, 45), see = Math.min(near(x.w, 45), near(x.r, 45) + 2, near(x.p, 45) + 4); if (wall < 2.5) continue; const s = (see < wall ? see : 60 - Math.min(wall, 40) * .5) - Math.min(g.L, 9) * .4; if (!best || s < best.s) best = { s, g, e }; }
    if (!best) return null; const { g, e } = best; return { L: g.L, l: g.l, n: g.n, a: e.p, e: [{ i: -1, a: e.p, b: e.r, l: e.l, n: g.n, c: 0 }] };
  }
  // What is left of a record when only the building may be drawn.
  function bare(r, why) {
    for (const k in r.allow) { r.allow[k] = false; r.no[k] = why; } r.only = 'building'; r.corner = false; r.path = r.walk = r.verge = null; r.curb = null; r.gaps = []; r.slope = null; r.ground = 'none'; r.vLot = r3(Math.max(0, r.vWall)); r.yard = { v0: r.yard.v0, v1: r.yard.v0, poly: r.yard.poly.slice(0, 2).concat(r.yard.poly.slice(0, 2).reverse()) }; r.sides.forEach(s => { s.k = s.party ? 'party' : 'open'; }); for (const k of ['front', 'door', 'steps', 'walk', 'curb', 'setback', 'path', 'pave', 'slope']) r.facts[k] = 'inferred'; return r;
  }

  // One building against one lot. Everything in tile-local meters until the end.
  function solve(t, q, peek) {
    const x = index(t), { lot, ring, code, flag, roof, h } = q, note = [], facts = {}, no = {}, A = abs(area(ring)), lr = q.lotRing;
    const F = faces(lr, lot.codes); let g, fb; if (q.court) { g = outlook(t, q); fb = 'inferred'; if (!g) return 'closed in on every side'; } else if (!F.length) return 'no street edge on its lot'; else { const same = q.toward ? F.filter(k => k.n[0] * q.toward[0] + k.n[1] * q.toward[1] > .8) : []; [g, fb] = face(same.length ? same : F, lot, code, q.face, x); } facts.front = fb;
    // the building's own front direction, when it is close to the street's
    let f = g.n; { const sg = area(ring) < 0 ? -1 : 1, E = ring.map((p, i) => { const r = ring[(i + 1) % ring.length], l = Math.hypot(r[0] - p[0], r[1] - p[1]) || 1e-6; return { l, n: [(r[1] - p[1]) / l * sg, -(r[0] - p[0]) / l * sg] }; }).filter(e => e.n[0] * f[0] + e.n[1] * f[1] > .82), T = E.map(e => { const s = E.filter(k => k.n[0] * e.n[0] + k.n[1] * e.n[1] > .994); return { L: s.reduce((p, k) => p + k.l, 0), s }; }).sort((p, r) => r.L - p.L)[0]; if (T && T.L > 2) { let X = 0, Y = 0; for (const k of T.s) { X += k.n[0] * k.l; Y += k.n[1] * k.l; } const l = Math.hypot(X, Y); f = [X / l, Y / l]; } }
    const a = [-f[1], f[0]]; let cx = 0, cy = 0; for (const p of ring) { cx += p[0] / ring.length; cy += p[1] / ring.length; }
    const side = (u, v, s, o) => { const k0 = hits(x.b, o[0] + a[0] * u + f[0] * v, o[1] + a[1] * u + f[1] * v).find(k => k !== q.i); if (k0 !== undefined) return [0, 0, k0]; /* houses of a curved or stepped row are drawn overlapping: the next one starts right here */ const r = merge(cross(x.b, o[0] + a[0] * u + f[0] * v, o[1] + a[1] * u + f[1] * v, a[0] * s, a[1] * s, 16).filter(k => k[2] !== q.i)); return r.length ? r[0] : null; };
    // party walls first: they decide the kind when the assessor's code is missing
    const rough = ring.map(p => [(p[0] - cx) * a[0] + (p[1] - cy) * a[1], (p[0] - cx) * f[0] + (p[1] - cy) * f[1]]), ru0 = Math.min(...rough.map(p => p[0])), ru1 = Math.max(...rough.map(p => p[0])), rv = Math.max(...rough.map(p => p[1]));
    const wallAt = (v, s) => { let b = null; rough.forEach((p, i) => { const r = rough[(i + 1) % rough.length]; if (p[1] > v !== r[1] > v) { const u = p[0] + (r[0] - p[0]) * (v - p[1]) / (r[1] - p[1]); if (b === null || u * s > b * s) b = u; } }); return b === null ? (s < 0 ? ru0 : ru1) : b; };
    const touch = s => { let b = null; for (const d of [2.8, 4.6, 6.4]) { const w = wallAt(rv - d, s), r = side(w - s * .12, rv - d, s, [cx, cy]); if (r && (!b || r[0] < b[0])) b = r; } return b; }, NL = touch(-1), NR = touch(1), pl = !!NL && NL[0] < .75, pr = !!NR && NR[0] < .75;
    let kind = q.kind || kindOf(lot, code, A, h, pl, pr); if (kind === 'other') return 'not a home or a shop'; const S = shape(ring, f, a, [cx, cy], roof, flag, kind, note); if (!S) return 'front too narrow or broken to read';
    const mu = (S.w0 + S.w1) / 2, o = [cx + a[0] * mu + f[0] * S.v, cy + a[1] * mu + f[1] * S.v], sh = k => k && { u0: k.u0 - mu, u1: k.u1 - mu, v: k.v }, w0 = S.w0 - mu, w1 = S.w1 - mu, bay = sh(S.bay); let porch = sh(S.porch);
    // front lot line and lot width there
    const e0 = g.e.slice().sort((p, r) => { const m = k => abs(((k.a[0] + k.b[0]) / 2 - o[0]) * a[0] + ((k.a[1] + k.b[1]) / 2 - o[1]) * a[1]) - k.l / 2; return m(p) - m(r); })[0], dn = f[0] * e0.n[0] + f[1] * e0.n[1], vLot = ((e0.a[0] - o[0]) * e0.n[0] + (e0.a[1] - o[1]) * e0.n[1]) / dn;
    if (vLot < -6 || vLot > 60) return 'too far from its street line';
    const luv = lr.map(p => [(p[0] - o[0]) * a[0] + (p[1] - o[1]) * a[1], (p[0] - o[0]) * f[0] + (p[1] - o[1]) * f[1]]), at = v => { const c = []; luv.forEach((p, i) => { const r = luv[(i + 1) % luv.length]; if (p[1] > v !== r[1] > v) c.push(p[0] + (r[0] - p[0]) * (v - p[1]) / (r[1] - p[1])); }); c.sort((p, r) => p - r); for (let i = 0; i + 1 < c.length; i += 2) if (c[i] < 1 && c[i + 1] > -1) return [c[i], c[i + 1]]; return null; };
    let LL = null; for (const v of [vLot - .5, vLot - 1.2, vLot * .5, -.5, -2]) if (LL = at(v)) break; let [L0, L1] = LL || [w0, w1]; // Buildings and lots come from two surveys that differ by up to half a metre. Where walls touch, the gardens divide in the middle of the party wall; elsewhere a lot reaches at least to its own house.
    if (pl) L0 = w0 - clamp(NL[0], 0, .7) / 2; else if (L0 > w0) L0 = w0; if (pr) L1 = w1 + clamp(NR[0], 0, .7) / 2; else if (L1 < w1) L1 = w1;
    // several buildings on one lot (garden apartments, cooperatives) each get the ground up to halfway to the next
    if (q.i >= 0) for (const k of x.on.get(q.lk) || []) { if (k === q.i || abs(area(t.b[k].r)) < 32 || (t.b[k].h0 ?? t.b[k].h) < 3.2) continue; const U = t.b[k].r.map(p => (p[0] - o[0]) * a[0] + (p[1] - o[1]) * a[1]), V = Math.max(...t.b[k].r.map(p => (p[0] - o[0]) * f[0] + (p[1] - o[1]) * f[1])), lo = Math.min(...U), hi = Math.max(...U); if (V < -14) continue; if (lo > w1 - .6) L1 = Math.min(L1, Math.max(w1, (w1 + lo) / 2)); else if (hi < w0 + .6) L0 = Math.max(L0, Math.min(w0, (w0 + hi) / 2)); }
    const vf0 = Math.max(0, bay ? bay.v : 0), Z = street(x, f, a, o, L0, L1, w0, w1, vf0), W = Z.walk;
    if (flag === 2 && !porch && !bay) { const room = (W ? W.v0 : Z.curb !== null ? Z.curb - 1 : vLot) - 0; if (room > 2.6 && w1 - w0 > 2.8) { porch = { u0: w0 + .1, u1: w1 - .1, v: Math.min(2.1, room - .9) }; S.how = 'outside'; } }
    facts.porch = S.how === 'none' ? (flag >= 0 ? 'measured' : 'inferred') : S.how === 'measured' ? 'measured' : 'inferred'; facts.bay = 'measured'; facts.setback = W ? 'measured' : 'inferred';
    if (kind === 'row' && porch) kind = 'porchrow';
    const vWall = vf0, vF = Math.max(vWall, porch ? porch.v : 0), id = hash(lot.ssl + '|' + lot.adr + (q.nth ? '|' + q.nth : '')), yr = lot.yr || null, edge = W ? W.v0 : null, end = W ? edge : Z.curb !== null && Z.curb < 40 ? Z.curb : null;
    facts.walk = W ? 'measured' : 'measured'; facts.curb = Z.curb === null ? 'inferred' : 'measured';

    // ---- entrance ----
    const obs = root.Facades && root.Facades.read ? root.Facades.read(lot.adr) : {}; let du = null, cue = null, dw = kind === 'apartment' ? 1.7 : kind === 'shop' ? 1.1 : .95, stair = null;
    const spanA = kind === 'apartment' || kind === 'flat' ? w0 : Math.max(w0, L0), spanB = kind === 'apartment' || kind === 'flat' ? w1 : Math.min(w1, L1), hw = dw / 2 + .22; let slots = [[w0 + hw, w1 - hw]]; if (bay) { slots = [[w0 + hw, bay.u0 - .55], [bay.u1 + .55, w1 - hw]].filter(s => s[1] >= s[0] - .12).map(s => [Math.min(s[0], s[1]), Math.max(s[0], s[1])]); if (!slots.length) { slots = [[w0 + hw, w1 - hw]]; note.push('no-recess-for-door'); } }
    // An apartment house's narrow projection near the middle, or one that a mapped walk leads to, is its entrance bay: the door is in the bay's own face.
    let dv = 0; if (bay && /apartment|flat/.test(kind) && bay.u1 - bay.u0 < 5 && bay.u1 - bay.u0 > dw + .5) { const m = (bay.u0 + bay.u1) / 2; if (abs(m) < .15 * (w1 - w0) || (Z.lead || []).some(l => l.how === 'in' && l.u > bay.u0 - .3 && l.u < bay.u1 + .3)) { slots = [[m, m]]; dv = bay.v; } }
    // a door needs a front wall to stand in: keep to the parts of the front that lie on the main plane
    if (!dv) { const F_ = S.flat.map(k => [k[0] - mu + hw - .1, k[1] - mu - hw + .1]), cut = slots.flatMap(s => F_.map(k => [Math.max(s[0], k[0]), Math.min(s[1], k[1])])).filter(k => k[1] >= k[0]); if (cut.length) slots = cut.sort((p, r) => p[0] - r[0]); else if (S.spare.length && !(porch && porch.u1 - porch.u0 > 1.5)) { const k = S.spare[0]; slots = [[k.u0 - mu + Math.min(hw, (k.u1 - k.u0) / 2), k.u1 - mu - Math.min(hw, (k.u1 - k.u0) / 2)]]; dv = k.v; note.push('door-on-other-wall'); } else note.push('no-wall-for-door'); }
    const snapTo = u => { let b = null; for (const s of slots) { const k = clamp(u, s[0], s[1]); if (b === null || abs(k - u) < abs(b - u)) b = k; } return b; };
    { // mapped steps in front
      const near = new Set(); for (let u = spanA + .3; u < spanB - .2; u += .5) for (const k of cross(x.s, o[0] + a[0] * u - f[0] * .8, o[1] + a[1] * u - f[1] * .8, f[0], f[1], Math.min(end === null ? 8 : end + 1.6, 14))) near.add(k[2]);
      const R = [...near].map(k => { const p = x.s.polys[k][0].map(p => [(p[0] - o[0]) * a[0] + (p[1] - o[1]) * a[1], (p[0] - o[0]) * f[0] + (p[1] - o[1]) * f[1]]), us = p.map(r => r[0]), vs = p.map(r => r[1]); return { u0: Math.min(...us), u1: Math.max(...us), v0: Math.min(...vs), v1: Math.max(...vs) }; }).filter(r => r.u1 - r.u0 < 5.5 && r.u0 > spanA - 1.2 && r.u1 < spanB + 1.2);
      if (R.length) { R.sort((p, r) => abs(p.v0 - vF) - abs(r.v0 - vF)); stair = R[0]; du = snapTo((stair.u0 + stair.u1) / 2); cue = 'stairs'; } }
    if (du === null && obs.entrance) { const s = obs.entrance === 'left' ? slots[0] : slots[slots.length - 1]; du = obs.entrance === 'left' ? s[0] : s[1]; cue = 'observed'; }
    if (du === null && lot.walkTo != null) { du = lot.walkTo; cue = 'leadwalk'; if (bay && du > bay.u0 && du < bay.u1) dv = bay.v; }
    if (du === null && Z.lead) { const inn = Z.lead.filter(l => l.how === 'in' && l.u > spanA && l.u < spanB), out = Z.lead.filter(l => l.how === 'out' && l.u > spanA && l.u < spanB), c = inn.length === 1 || inn.length && /apartment|flat/.test(kind) ? inn.sort((p, r) => abs(p.u) - abs(r.u))[0] : out.length === 1 ? out[0] : null; if (c) { const s = snapTo(c.u); if (abs(s - c.u) < (Math.min(c.u - L0, L1 - c.u) < .8 ? 1.4 : .7)) { du = s; cue = 'leadwalk'; } } } // one set on the lot line serves both doors beside it
    const photo = !q.look ? null : (q.look[0] - o[0]) * a[0] + (q.look[1] - o[1]) * a[1]; if (du === null && photo !== null && photo > spanA && photo < spanB) { const s = snapTo(photo); if (abs(s - photo) < (kind === 'detached' ? 1.1 : .8)) { du = s; cue = 'photo'; } }
    if (du === null && bay && slots.length === 1) { const s = slots[0], wide = s[1] - s[0]; du = wide < 1.3 ? (s[0] + s[1]) / 2 : s[0] < bay.u0 ? s[0] + .25 : s[1] - .25; cue = dv ? 'centre' : 'recess'; }
    if (peek) return { cue, side: du === null ? 0 : du < -.12 * (w1 - w0) ? -1 : du > .12 * (w1 - w0) ? 1 : 0, L: pl ? NL[2] : -1, R: pr ? NR[2] : -1 };
    const lane = hash((lot.adr || '').replace(/^\d+\S*\s+/, '') + '|' + Math.floor((parseInt(lot.adr) || 0) / 100) + '|' + (parseInt(lot.adr) & 1));
    if (du === null) { const Ws = w1 - w0;
      if (kind === 'apartment' || kind === 'flat' && Ws > 8) { du = snapTo(0); cue = 'centre'; }
      else if (kind === 'detached' && Ws > 6.4) { du = snapTo(porch ? (porch.u0 + porch.u1) / 2 * .6 : 0); cue = 'centre'; }
      else if (kind === 'semi' && pl !== pr) { du = snapTo((pl ? -.42 : .42) * Ws / 2); cue = 'guess'; } // where lead walks show them, doors of a pair sit a little nearer the party wall
      else { const nr = kind === 'semi' || q.i < 0 ? 0 : rowSide(t, q.i, pl ? NL[2] : -1, pr ? NR[2] : -1), c = nr || -S.court || (lane & 1 ? 1 : -1); cue = nr ? 'row' : S.court ? 'court' : 'guess'; const s = c < 0 ? slots[0] : slots[slots.length - 1]; du = c < 0 ? Math.min(s[1], s[0] + .28) : Math.max(s[0], s[1] - .28); } }
    if (porch && (du < porch.u0 + .5 || du > porch.u1 - .5)) { const u = clamp(du, porch.u0 + .75, porch.u1 - .75), k = snapTo(u); if (abs(k - u) < .3) du = k; }
    // The steps go down between a porch's posts: where the path's place is our guess, it keeps clear of the post at the porch's end.
    let pu = du; if (porch && du > porch.u0 - .3 && du < porch.u1 + .3 && !/stairs|leadwalk/.test(cue)) { const a_ = porch.u0 + (pl && porch.u0 < w0 + .5 ? .85 : 1.12), b_ = porch.u1 - (pr && porch.u1 > w1 - .5 ? .85 : 1.12); pu = a_ < b_ ? clamp(du, a_, b_) : (porch.u0 + porch.u1) / 2; if (abs(pu - du) > 1.1) pu = du; }
    facts.door = cue === 'stairs' ? 'measured' : cue === 'observed' ? 'documented' : 'inferred';

    // ---- steps and the first floor ----
    const rise = q.rise == null ? null : q.rise; let base = q.base || (kind === 'shop' || kind === 'apartment' ? .17 : kind === 'porchrow' ? 1.08 : kind === 'row' ? (yr && yr < 1880 ? .72 : yr && yr > 1945 ? .54 : .9) : kind === 'flat' ? .54 : porch ? .9 : yr && yr > 1945 ? .36 : .72);
    // height of the front: the surveyed eave, unless it and the city's own height disagree badly and the assessor's storeys side with the latter
    let eave = q.eave; const st = q.storeys, drop = q.drop == null ? null : q.drop; if (st && eave - h > 2.2 && abs(eave - .9 - st * 3.3) > abs(h - .2 - st * 3.3) + .8) { eave = r3(h + .7); note.push('eave-disagrees'); }
    let floors = Math.max(1, Math.round((eave - Math.max(0, drop || 0) * .65 - base) / 3.15)); facts.floors = 'inferred'; if (st) { const n = Math.max(1, Math.floor(st)), k = (eave - base) / n; if (k > 2.35 && k < 4.4) { floors = n; facts.floors = 'documented'; } }
    // A low house on falling ground: the survey counts heights from the lowest corner, so the front would show one storey in a wall two storeys tall.
    // Its first floor then stands higher, over a raised basement, as such houses are built. The extra height is inferred.
    { const over = eave - base - floors * 3.35 - .3; if (!q.base && over > .5 && (kind === 'detached' || kind === 'semi') && Math.max(drop || 0, (rise || 0) * .5) > .5) { base = Math.min(1.44, base + over); note.push('raised-basement'); } }
    const back0 = porch && du > porch.u0 - .3 && du < porch.u1 + .3 ? porch.v : dv, front = back0; let foot = 0, n = 0; const room = W ? W.v(pu) : end === null ? 9 : end - 1;
    for (n = Math.max(1, Math.round(base / .18)); n > 1; n--) if (front + (back0 ? 0 : .5) + n * .28 + (kind === 'row' ? .15 : .5) <= room) break; if (room - front < 1) n = 1; base = r3(n * .18); foot = front + (n > 1 ? (back0 ? 0 : .5) + (n - 1) * .28 + .28 : .35);
    if (stair && stair.v0 < front + 1.6 && stair.v1 - stair.v0 < 5) { foot = Math.max(foot, Math.min(stair.v1, room)); facts.steps = 'measured'; } else facts.steps = 'inferred';
    // floor lines: an extra-tall front goes into the cornice zone and the first floor, not evenly into every storey
    const spare = Math.max(0, eave - base - floors * 3.05), cor = Math.min(1.1, .3 + spare * .4), up = (eave - base - cor) / (floors + (floors > 1 ? .12 : 0)), levels = [base, ...Array.from({ length: floors }, (_, k) => r3(base + up * (k + 1 + (floors > 1 ? .12 : 0))))];
    const depth = (W ? Math.min(W.v(w0), W.v(w1)) : end === null ? vLot : end - 1) - vF, yard = { v0: vF, v1: vF + Math.max(0, depth) };

    // ---- things in the way ----
    const P = (u, v) => [o[0] + a[0] * u + f[0] * v, o[1] + a[1] * u + f[1] * v], gaps = []; const lineV = room - .15;
    if (depth > .8) { let s = null; for (let u = L0; u <= L1 + .01; u += .3) { const p = P(u, lineV - .3), m = P(u, (vF + lineV) / 2), hit = hits(x.p, p[0], p[1]).length || hits(x.p, m[0], m[1]).length; if (hit) { if (!s) gaps.push(s = { u0: u - .15, u1: u, why: 'drive' }); s.u1 = u + .15; } else s = null; } }
    if (stair && stair.v1 > room - 1) gaps.push({ u0: stair.u0 - .1, u1: stair.u1 + .1, why: 'stairs' });
    for (const l of Z.lead || []) if (l.how === 'in' && l.u > L0 - .5 && l.u < L1 + .5) gaps.push({ u0: r3(l.u - l.w / 2 - .1), u1: r3(l.u + l.w / 2 + .1), why: 'walk' });
    const drive = gaps.filter(k => k.why === 'drive').reduce((s, k) => s + k.u1 - k.u0, 0), trees = []; { const p = P((L0 + L1) / 2, 4), R = Math.ceil((abs(L1 - L0) / 2 + 12) / G); for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) for (const k of x.trees.get(Math.floor(p[0] / G) + i + ',' + (Math.floor(p[1] / G) + j)) || []) { const u = (k[0] - o[0]) * a[0] + (k[1] - o[1]) * a[1], v = (k[0] - o[0]) * f[0] + (k[1] - o[1]) * f[1]; if (u > L0 - .5 && u < L1 + .5 && v > .3 && v < (Z.curb ?? room + 3) + .5) trees.push([r3(u), r3(v), k[5] ? 1 : 0]); } }
    let path = null; if (end !== null && room - foot > .25) { const pw = kind === 'apartment' ? 1.8 : kind === 'detached' ? 1.15 : 1.1; path = { u: pu, w: pw, v0: foot, v1: room }; }
    if (path) { const hitB = () => { for (let v = path.v0 + .1; v < path.v1; v += .4) for (const e of [-.45, 0, .45]) { const p = P(pu + e * path.w, v); if (hits(x.b, p[0], p[1]).some(k => k !== q.i)) return 'another building stands in the way'; if (hits(x.p, p[0], p[1]).length) return 'a drive or parking lies in front'; } return null; }, w = hitB(); if (w) { no.path = w; note.push('path-blocked'); }
      const T = trees.filter(k => abs(k[0] - path.u) < path.w / 2 + .3 && k[1] > foot && k[1] < room); if (T.length && !no.path) { note.push('tree-on-path'); if (T.some(k => k[2])) no.path = 'a surveyed tree stands on the line'; } }
    if (!path) no.path = room - foot <= .25 ? 'the walk reaches the steps' : 'no walk or street edge found'; else if (!W && room - foot > 14) no.path = 'no mapped sidewalk and a deep yard'; else if (room - foot > 32) no.path = 'the walk is too far away';

    // ---- edges ----
    const mids = (vF + Math.min(room, vLot > vF + 1 ? vLot : room)) / 2, sides = [-1, 1].map(s => { const w = s < 0 ? w0 : w1, L = s < 0 ? L0 : L1, N = s < 0 ? NL : NR, party = s < 0 ? pl : pr, vI = Math.min(vLot - .6, -.8), p = P(L + s * .9, vI), m = P(L + s * .9, mids), lots = hits(x.l, p[0], p[1]).filter(k => k !== q.lk), nb = N && N[2] < t.b.length ? N[2] : -1; let k = 'open'; const code_ = edgeCode(luv, lot.codes, s, L);
      if (hits(x.p, m[0], m[1]).length || hits(x.p, p[0], p[1]).length) k = code_ === 1 || !lots.length ? 'alley' : 'drive'; else if (code_ === 1) k = 'alley'; else if (code_ >= 10) k = 'street'; else if (depth < .9 && party) k = 'party'; else if (lots.length && HOME.test(t.lots[lots[0]].use)) k = 'shared'; const o_ = { k, gap: r3(N ? N[0] : 99), nb, party }; if (lots.length) o_.lot = lots[0]; o_.m = r3(edgeSlope(luv, s, L)); return o_; });
    const outline = []; { const vr = Math.min(vLot - .5, yard.v1), sd = (j, v) => { const L = j ? L1 : L0, k = L + sides[j].m * (v - vr); return j ? Math.max(k, pu + .6) : Math.min(k, pu - .6); }, fr = u => W ? W.v(u) - .02 : yard.v1; const lo = sd(0, fr(L0)), hi = sd(1, fr(L1)); outline.push([sd(0, vF), vF], [sd(1, vF), vF]); const n = clamp(Math.ceil((hi - lo) / 1.5), 1, 24); for (let k = n; k >= 0; k--) { const u = lo + (hi - lo) * k / n; outline.push([u, Math.max(vF + .05, fr(u))]); } }

    // ---- what suits this place ----
    const raised = rise !== null && rise > .55, early = yr && yr < 1915, hood = q.hood || (kind === 'shop' ? 'shop' : kind === 'apartment' ? 'apartment' : kind === 'flat' ? (yr && yr > 1932 ? 'garden-flat' : 'old-flat') : kind === 'porchrow' ? (raised ? 'porchrow-raised' : 'porchrow') : kind === 'row' ? (yr && yr >= 1975 ? 'new-row' : yr && yr >= 1928 ? 'colonial-row' : depth < 1.3 ? 'federal' : 'victorian') : kind === 'semi' ? (porch && yr && yr < 1936 ? 'porch-semi' : yr && yr < 1915 ? 'victorian' : 'brick-semi') : porch && yr && yr < 1940 ? 'porch-detached' : 'lawn-detached');
    const useW = L1 - L0 - drive, allow = { steps: n > 1, rail: n > 3, path: !no.path, garden: true, hedge: false, fence: false, wall: false, gate: false, planting: true };
    if (n <= 1) no.steps = room - front < 1 ? 'the walk reaches the wall' : 'entrance near ground level';
    if (depth < .8) { allow.garden = allow.planting = false; no.garden = no.planting = depth < .15 ? 'no front yard' : 'yard under 0.8 m'; } else if (drive > .6 * (L1 - L0)) { allow.garden = allow.planting = false; no.garden = no.planting = 'the front is paved for cars'; } else if (kind === 'shop') { allow.garden = false; no.garden = 'shop front'; } else if (useW < 2) { allow.garden = false; no.garden = 'too narrow'; }
    if (!allow.garden) no.fence = no.hedge = no.wall = no.gate = no.garden; else {
      const suits = { victorian: 'iron', federal: 'iron', porchrow: 'low', 'porchrow-raised': 'low', 'porch-semi': 'low', 'old-flat': 'iron' }[hood];
      if (depth < 1.2) no.fence = 'yard under 1.2 m'; else if (!W) no.fence = no.wall = 'no mapped sidewalk'; else if (!suits) no.fence = 'open lawns are usual here'; else if (depth > 11) no.fence = 'deep open yard'; else allow.fence = true;
      if (depth < 1.6) no.hedge = 'yard under 1.6 m'; else if (hood === 'apartment' && depth < 2.5) no.hedge = 'too tight'; else allow.hedge = true;
      if (rise === null) no.wall = no.wall || 'ground rise unknown'; else if (rise < .45) no.wall = no.wall || 'yard is level with the walk'; else if (rise / Math.max(1, depth) < .13) no.wall = no.wall || 'the yard slopes gently'; else if (!no.wall) allow.wall = true;
      if (!allow.fence) no.gate = no.fence; else if (no.path) no.gate = 'no path'; else if (depth < 2.2) no.gate = 'yard too shallow'; else allow.gate = true; }
    // Not every front is planted, fenced or hedged. Shares by kind of place, shifted street by street, then drawn per house from its id.
    // No survey of fences or hedges exists: these shares are our estimate, not a record.
    const V = VARY[hood] || VARY.other, bs = (hash('yard' + lane) % 1000) / 1000 - .5, dr = k => (hash(k + id) % 1000) / 1000, pick = (k, p, w) => dr(k) < clamp(p + bs * w * Math.min(1, 4 * p * (1 - p)), 0, 1);
    if (allow.garden && depth < 3.2 && W && pick('hard', V[2], .1)) { allow.garden = allow.planting = allow.fence = allow.hedge = allow.gate = false; no.garden = no.planting = no.hedge = 'a plain paved front, as some are'; no.fence = no.fence || no.garden; no.gate = no.garden; }
    if (allow.fence && !pick('fence', V[0], .5)) { allow.fence = allow.gate = false; no.fence = no.gate = 'left open, as many on this kind of street are'; }
    if (allow.hedge && !pick('hedge', V[1], .4)) { allow.hedge = false; no.hedge = 'no hedge here: only some fronts have one'; }
    const ground = !allow.garden ? (depth < .15 ? 'none' : 'paved') : pick('bed', depth < 1.8 ? Math.max(.6, V[3]) : V[3], .3) ? 'bed' : 'lawn';
    const pave = W ? (PAVE[(t.fd.pave || '')[W.poly]] || 'concrete') : null; facts.pave = W && paveHow(t, W.poly) || 'inferred'; facts.path = cue === 'stairs' || cue === 'leadwalk' && Z.lead.some(l => l.how === 'in' && abs(l.u - pu) < .7) ? 'measured' : 'inferred'; facts.slope = rise === null ? 'inferred' : 'measured'; facts.base = 'inferred'; facts.hood = 'inferred';
    if (path) Object.assign(path, { u: r3(path.u), v0: r3(path.v0), v1: r3(path.v1) }); const R = k => k && { u0: r3(k.u0), u1: r3(k.u1), v: r3(k.v) }, vb = W ? W.v1 : null;
    return { t, i: q.i, lot: q.lk, id, kind, o: [o[0] + t.gx, o[1] + t.gy], f, a, w0: r3(w0), w1: r3(w1), L0: r3(L0), L1: r3(L1), yr, h, eave, floors, levels, base, steps: n, drop, porch: R(porch), bay: R(bay), vWall: r3(vWall), vLot: r3(vLot),
      walk: W ? { v0: r3(W.v(du)), v1: r3(vb + W.skew * (du - (w0 + w1) / 2)), skew: r3(W.skew), pave, basis: 'measured', poly: W.poly } : null, curb: Z.curb === null ? null : r3(Z.curb), verge: W && Z.curb !== null && Z.curb - vb > .5 && Z.curb - vb < 12 ? { v0: r3(vb), v1: r3(Z.curb) } : null,
      door: { u: r3(du), v: r3(dv), w: dw, h: hood === 'federal' ? 2.1 : hood === 'victorian' || hood === 'old-flat' ? 2.3 : 2.13 }, path: allow.path ? path : null, sides, slope: rise, allow, no, hood, facts, ground, yard: { v0: r3(yard.v0), v1: r3(yard.v1), poly: outline.map(k => [r3(k[0]), r3(k[1])]) }, cue, gaps, trees, corner: F.length > 1, court: S.court, fit: note };
  }
  // Doors along a row mostly sit on the same side (78% of neighbouring pairs where the lead walks show both). The nearest house with evidence decides.
  function rowSide(t, i, L, R) { const E = t.fe || (t.fe = new Map()), ev = k => { if (k < 0 || k >= t.b.length) return null; let e = E.get(k); if (e === undefined) { const q = input(t, k); e = null; if (typeof q !== 'string') { const s = solve(t, q, true); if (typeof s !== 'string') e = s; } E.set(k, e); } return e; };
    let l = ev(L), r = ev(R); for (let n = 0; n < 8 && (l || r); n++) { const s = (l ? l.side : 0) + (r ? r.side : 0); if (s) return Math.sign(s); l = l && ev(l.L); r = r && ev(r.R); } return 0; }
  // Lean of the side lot line in u per metre of v: 0 when it runs square to the front.
  function edgeSlope(luv, s, L) { let m = 0, best = 1.5; luv.forEach((p, i) => { const q = luv[(i + 1) % luv.length], du = q[0] - p[0], dv = q[1] - p[1]; if (abs(dv) < abs(du) * 1.2 || abs(dv) <= best) return; const a = p[1] > q[1] ? p : q; if (abs(a[0] - L) > 2.5) return; best = abs(dv); m = du / dv; }); return clamp(m, -.8, .8); }
  // Code of the lot edge on one side, near the front: 0 a neighbour, 1 an alley, 10 and up a street.
  function edgeCode(luv, codes, s, L) { let b = 0, best = 0; luv.forEach((p, i) => { const q = luv[(i + 1) % luv.length], du = q[0] - p[0], dv = q[1] - p[1]; if (abs(dv) < abs(du) * 1.5) return; const m = (p[0] + q[0]) / 2; if (abs(m - L) > 2.5) return; const l = abs(dv); if (l > best) { best = l; b = codes[i]; } }); return b; }

  // ---- public ----
  const tileReady = t => !!(t && t.near && t.fd);
  const INNER = new Set(['no street edge on its lot', 'too far from its street line', 'behind another building on its lot']);
  function input(t, i, court) {
    const b = t.b[i]; if (!b) return 'no such building'; if (b.lot < 0) return 'no lot'; const s = b.s, lot = fixed(t.lots[b.lot]); if (!lot) return 'no lot'; if (s && s.gone) return 'demolished'; if (s && s.k && !(s.k === 3 && HOME.test(lot.use) && (b.h0 ?? b.h) < 19)) return 'a landmark or special building'; // class 3 is the ordinary apartment house: the walk-ups among them have fronts like any other if (!HOME.test(lot.use) && !SHOP.test(lot.use) || /Garage/.test(lot.use)) return 'not a home or a shop';
    const A = abs(area(b.r)), h = b.h0 ?? b.h; if (A < 32) return 'under 32 m² (shed or garage)'; if (h < 3.2) return 'under 3.2 m tall (shed or garage)';
    const x = index(t), ids = x.on.get(b.lot); let nth = 0;
    if (ids.length > 1) { // the house is the building nearest its street; sheds, garages and rear cottages are not given a front
      const lr = fixed(t.lots[b.lot]).ring.map(p => [loc1(p[0] - t.gx), loc1(p[1] - t.gy)]), F = faces(lr, lot.codes); if (!F.length || court) { const max = Math.max(...ids.map(k => abs(area(t.b[k].r)))); if (A < .55 * max) return 'outbuilding'; nth = ids.indexOf(i); } else { const code = (t.near.H || '').substr(b.lot * 3, 1), [g] = face(F, lot, code, t.fd.face && t.fd.face[b.lot], x), lead = k => Math.max(...t.b[k].r.map(p => (p[0] - g.a[0]) * g.n[0] + (p[1] - g.a[1]) * g.n[1])), big = ids.filter(k => abs(area(t.b[k].r)) >= 32 && (t.b[k].h0 ?? t.b[k].h) >= 3.2 && !(t.b[k].s && t.b[k].s.gone)), max = Math.max(...big.map(k => abs(area(t.b[k].r)))), me = lead(i), multi = /Apartment|Multi|Cooperative|Mixed/.test(lot.use) || big.length > 2 && lot.sf > 12000;
        const front = big.filter(k => abs(area(t.b[k].r)) > .4 * max).sort((p, q) => lead(q) - lead(p)); if (!multi) { if (front[0] !== i) return A < .55 * max ? 'outbuilding' : 'second building behind another'; } else { nth = front.indexOf(i); if (nth < 0) return 'outbuilding'; const c = t.b[i].r.reduce((s, p) => [s[0] + p[0] / t.b[i].r.length, s[1] + p[1] / t.b[i].r.length], [0, 0]), dist = lead(front[0]) - me; if (dist > 12 && merge(cross(x.b, c[0], c[1], g.n[0], g.n[1], 80).filter(k => k[2] !== i && k[0] > .5)).length) return 'behind another building on its lot'; } } }
    const R = s && root.Shape && root.Shape.roof(s), rise = t.fd.rise ? t.fd.rise[i] : null;
    return { i, lk: b.lot, lot, ring: b.r, lotRing: lot.ring.map(p => [loc1(p[0] - t.gx), loc1(p[1] - t.gy)]), code: (t.near.H || '').substr(b.lot * 3, 1), flag: s && s.seen ? s.porch : -1, roof: roofer(s, 0, 0), h, eave: r3(R ? R.eave : h), face: t.fd.face ? t.fd.face[b.lot] : null, rise: rise == null || rise === 127 ? null : rise / 10, drop: t.fd.drop && t.fd.drop[i] !== 127 ? t.fd.drop[i] / 10 : null, storeys: +(t.near.H || '')[b.lot * 3 + 2] / 2 || null, look: court ? null : lookOf(t.fd, i), nth, court: !!court, ...(court ? { base: .18, face: null, rise: null } : {}) };
  }
  function lookOf(fd, i) { if (!fd.look) return null; if (!fd.lookM) { Object.defineProperty(fd, 'lookM', { value: new Map() }); let k = 0; for (let j = 0; j < fd.look.length; j += 3) fd.lookM.set(k += fd.look[j], [fd.look[j + 1] / 10, fd.look[j + 2] / 10]); } return fd.lookM.get(i) || null; }
  function read(t, i, X) {
    if (!tileReady(t)) { if (t && t.near && root.fetch && root.document) load(t, X); return null; } const M = t.fr || (t.fr = new Map()), c = M.get(i); if (c !== undefined) return typeof c === 'string' ? null : c;
    let r; try { const q = input(t, i); r = typeof q === 'string' ? q : solve(t, q); if (INNER.has(r)) { const q2 = input(t, i, true), r2 = typeof q2 === 'string' ? q2 : solve(t, q2); if (typeof r2 !== 'string' && r2.kind !== 'shop') r = bare(r2, r); else if (root.FRONT_TRACE) root.FRONT_TRACE(r, r2, i); } } catch (e) { r = 'error: ' + e.message; if (read.strict) throw e; } M.set(i, r); return typeof r === 'string' ? null : r;
  }
  function why(t, i) { if (!tileReady(t)) return 'loading'; read(t, i); const c = t.fr.get(i); return typeof c === 'string' ? c : null; }
  // The same record for a proposal's new building.
  function site(s, X) {
    if (!s || !s.res || !s.res.fps || !s.res.fps.length || !s.ring) return null; const k = s.lots[0], t = X.tiles.get(Math.floor(k / 100000)); if (!tileReady(t)) { if (t && t.near && root.document) load(t, X); return null; }
    const lot0 = t.lots[k % 100000], loc = r => r.map(p => [loc1(p[0] - t.gx), loc1(p[1] - t.gy)]), rings = s.res.fps.map(P => loc(P[0])).sort((a, b) => abs(area(b)) - abs(area(a))), ring = rings[0], z = s.res.z || {}, h = (s.res.height || 33) / FT, floors = s.res.floors || Math.round(h / 3), shop = s.res.shopSf > 0, homes = s.res.homes || 1;
    const q = { i: -1, lk: k % 100000, lot: { ...lot0, codes: s.codes, yr: 2026, use: 'Residential' }, ring, lotRing: loc(s.ring), code: '', flag: -1, roof: null, h, eave: h, face: s.lots.length === 1 && t.fd.face ? t.fd.face[k % 100000] : null, rise: null, nth: 0, toward: s.res.frame && s.res.frame.n ? s.res.frame.n.map(v => -v) : null,   /* a new building fronts the street it was designed for */ kind: shop ? 'shop' : homes > 6 || abs(area(ring)) > 420 ? 'apartment' : homes > 2 ? 'flat' : null, hood: 'new', base: shop || homes > 6 ? .17 : .54 };
    let r; try { const own = new Set(s.lots.flatMap(k => { const u = X.tiles.get(Math.floor(k / 100000)); return u === t ? t.lots[k % 100000].b || [] : []; })); r = solveSite(t, q, own); } catch (e) { return null; } if (typeof r === 'string') return null; r.floors = floors; r.site = s; r.facts = Object.fromEntries(Object.keys(r.facts).map(k => [k, ['walk', 'curb', 'slope'].includes(k) ? r.facts[k] : 'inferred'])); return r;
  }
  // Today's buildings on the rezoned lots are gone, so they must not count as obstacles.
  function solveSite(t, q, own) { const x = index(t), keep = x.b, polys = keep.polys.map((P, k) => own.has(k) ? [[[-9e3, -9e3], [-9e3, -9e3 + .1], [-9e3 + .1, -9e3]]] : P), M = new Map(); for (const [k, v] of keep.M) M.set(k, v.filter(s => !own.has(s[0]))); x.b = { polys, M }; try { return solve(t, q); } finally { x.b = keep; } }

  // Paving of one mapped sidewalk polygon (index into t.near.g.g.w). null when the city's record has none.
  const pave = (t, k) => t.fd && t.fd.pave ? PAVE[t.fd.pave[k]] || null : null;

  const paveHow = (t, k) => { const c = t.fd && t.fd.pave && t.fd.pave[k]; return !PAVE[c] ? null : c < 'a' ? 'measured' : 'documented'; };

  // The garden's ground with everything mapped taken out of it: sidewalks and lead walks, roads, drives, steps, other buildings, other people's lots.
  // ground(rec, U0, U1) -> [{u0, u1, v0, v1:[at u0, at u1]}], strips side by side along u, from the house outward. Ask for a wider or narrower garden with U0, U1.
  function ground(r, U0 = r.L0, U1 = r.L1) {
    const key = U0.toFixed(2) + ',' + U1.toFixed(2); if (r._gr && r._gr.key === key) return r._gr.S; const S = [], done = () => { Object.defineProperty(r, '_gr', { value: { key, S }, writable: true, configurable: true, enumerable: false }); return S; }; if (r.only || r.yard.v1 - r.yard.v0 < .1 || U1 - U0 < .3) return done();
    const t = r.t, x = index(t), Y = r.yard.poly.slice(2), o = [r.o[0] - t.gx, r.o[1] - t.gy], f = r.f, a = r.a, vb = r.yard.v0, edge = u => { for (let i = 0; i + 1 < Y.length; i++) { const p = Y[i], q = Y[i + 1]; if (u <= p[0] && u >= q[0]) return q[1] + (p[1] - q[1]) * (u - q[0]) / Math.max(1e-6, p[0] - q[0]); } return u > Y[0][0] ? Y[0][1] : Y[Y.length - 1][1]; };
    const n = clamp(Math.ceil((U1 - U0) / .5), 1, 160), du = (U1 - U0) / n; let run = [];
    const over = (I, X, Z, len) => { const C = cross(I, X, Z, f[0], f[1], len), H = hits(I, X, Z); if (!H.length) return C; const out = C.filter(k => !H.includes(k[2])); for (const h of H) { const v = [0, ...C.filter(k => k[2] === h).flatMap(k => [k[0], k[1]]).filter(q => q < len)]; for (let i = 0; i < v.length; i += 2) out.push([v[i], v[i + 1] ?? len, h]); } return out; }; // like cross(), for a ray that may start inside
    const mine = new Set([r.lot, ...hits(x.l, o[0], o[1]), ...hits(x.l, o[0] - f[0] * 3, o[1] - f[1] * 3)]);
    const gone = r.site && new Set(r.site.lots.flatMap(q => Math.floor(q / 100000) === t.ti ? t.lots[q % 100000].b || [] : []));
    const broad = (u, v) => { let n = 0; for (const s of [-1, 1]) for (let e = s > 0 ? 0 : .3; e < 3; e += .3) { if (!hits(x.w, o[0] + a[0] * (u + s * e) + f[0] * v, o[1] + a[1] * (u + s * e) + f[1] * v).length) break; n++; } return n > 9; };   // 3 m or more across: a public sidewalk, never a house's own walk
    const old = (c, id, u, v, w) => r.site && 'ws'.includes(c) && !(c === 'w' && broad(u, (v + w) / 2)) && ![r.L0 - .35, r.L1 + .35].some(q => abs(q - u) < 1.6 && hits(x[c], o[0] + a[0] * q + f[0] * (v + w) / 2, o[1] + a[1] * q + f[1] * (v + w) / 2).includes(id));   // a proposal: the old house's own walk and steps are gone, one shared with the neighbor stays
    const clear = u => { const v1 = edge(u), X = o[0] + a[0] * u + f[0] * vb, Z = o[1] + a[1] * u + f[1] * vb, L = v1 - vb, away = u < r.w0 - .5 || u > r.w1 + .5; if (L < .1) return []; let free = [[vb, v1]]; const take = (v, w, e) => { v += vb - e; w += vb + e; free = free.flatMap(([p, q]) => w <= p || v >= q ? [[p, q]] : [[p, v], [w, q]].filter(k => k[1] - k[0] > .35)); };
      for (const c of ['w', 'r', 'p', 's']) for (const k of over(x[c], X, Z, L + (c === 'r' ? .3 : 0))) if (c === 'r') take(k[0] - .25, k[1], .03); else if (!old(c, k[2], u, vb + k[0], Math.min(v1, vb + k[1])) && !(c === 's' && k[1] > L - 1.2) && !(k[0] > L - .3)) take(k[0], k[1], .03); for (const k of over(x.b, X, Z, L)) if (k[2] !== r.i && !(gone && gone.has(k[2]))) take(k[0], k[1], .04); if (away) for (const k of over(x.l, X, Z, L)) if (!mine.has(k[2])) take(k[0], k[1], .05);
      return free; };
    for (let i = 0; i < n; i++) { const u0 = U0 + du * i, u1 = u0 + du, A = clear(u0 + du * .06), B = clear(u1 - du * .06), next = []; for (const p of A) for (const q of B) { const v0 = Math.max(p[0], q[0]); if (Math.min(p[1], q[1]) - v0 < .3) continue; const jump = abs(p[1] - q[1]) > .9, e = jump ? [Math.min(p[1], q[1]), Math.min(p[1], q[1])] : [p[1], q[1]], s = run.find(s => abs(s.v0 - v0) < .02 && abs(s.v1[1] - e[0]) < .04 && abs((s.v1[1] - s.v1[0]) / (s.u1 - s.u0) - (e[1] - e[0]) / du) < .04); if (s) { s.u1 = r3(u1); s.v1[1] = r3(e[1]); next.push(s); } else { const k = { u0: r3(u0), u1: r3(u1), v0: r3(v0), v1: e.map(r3) }; S.push(k); next.push(k); } } run = next; }
    return done();
  }

  // What the map knows about each front, drawn on the ground within 200 m of the view: Front.debug(X, true), Front.debug(X, false).
  // Follows the camera and tiles as they load. Turning it off removes the shapes, the legend and the timer. Returns how many fronts are marked.
  const INK = { measured: [.15, .95, .35], documented: [.25, .8, 1], inferred: [1, .85, .1], wall: [1, 1, 1], lot: [1, .45, .75], brick: [.95, .3, .2], concrete: [.75, .75, .75], asphalt: [.35, .35, .4], porch: [1, .6, .1], bay: [.5, .55, 1], garden: [.45, .75, .3], gap: [1, 0, 1], only: [.7, .4, 1],
    party: [.55, .55, .55], shared: [.1, .6, .2], open: [.8, .9, .6], street: [.1, .35, .9], alley: [.6, .4, .2], drive: [1, 0, 1] };
  const LEGEND = [['How we know the door and path'], ['measured', 'Measured'], ['documented', 'City record'], ['inferred', 'Our guess'], ['The front'], ['wall', 'Main wall'], ['porch', 'Porch'], ['bay', 'Bay'], ['lot', 'Lot line at the street'], ['garden', 'Garden ground'], ['gap', 'Drive, steps or walk to keep clear'], ['only', 'Home with no street on record'], ['Sidewalk'], ['brick', 'Brick'], ['concrete', 'Concrete'], ['asphalt', 'Asphalt'], ['Side of the lot'], ['party', 'Shared wall'], ['shared', 'Next garden'], ['open', 'Open'], ['street', 'Side street'], ['alley', 'Alley'], ['drive', 'Drive']];
  let over = null;
  function legend(n) {
    const D = root.document, css = c => 'rgb(' + c.map(v => Math.round(v * 255)).join(',') + ')', e = D.createElement('div'); e.id = 'front-legend'; e.setAttribute('role', 'note'); e.setAttribute('aria-label', 'What the front lines mean');
    e.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:30;max-height:70vh;overflow:auto;padding:10px 12px;border-radius:6px;background:rgba(24,26,28,.9);color:#f2f0ea;font:12px/1.5 system-ui,sans-serif' + (root.innerHeight < 640 ? ';columns:2;column-gap:20px' : '');
    for (const [k, text] of LEGEND) { const r = D.createElement('div'); if (text === undefined) { r.textContent = k; r.style.cssText = 'margin-top:6px;font-weight:600;break-after:avoid'; } else { const b = D.createElement('span'); b.style.cssText = 'display:inline-block;width:18px;height:4px;margin-right:8px;vertical-align:middle;background:' + css(INK[k]); r.append(b, text); } e.append(r); }
    const c = D.createElement('div'); c.className = 'front-count'; c.style.cssText = 'margin-top:6px;opacity:.8'; e.append(c); D.body.append(e); return e;
  }
  function lay() { // (re)build the shapes for where the camera is now
    const { X } = over, T = root.THREE, P = [], C = [], f0 = X.focus(), Y = .42; let n = 0, waiting = 0;
    const line = (r, a, b, c, w = .07) => { const du = b[0] - a[0], dv = b[1] - a[1], l = Math.hypot(du, dv); if (l < .01) return; const x = -dv / l * w, y = du / l * w, q = [[a[0] + x, a[1] + y], [b[0] + x, b[1] + y], [b[0] - x, b[1] - y], [a[0] - x, a[1] - y]].map(([u, v]) => [r.o[0] + r.a[0] * u + r.f[0] * v, Y, -(r.o[1] + r.a[1] * u + r.f[1] * v)]); for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...q[i]); C.push(...c); } }, box = (r, u0, u1, v0, v1, c) => { line(r, [u0, v0], [u1, v0], c); line(r, [u1, v0], [u1, v1], c); line(r, [u1, v1], [u0, v1], c); line(r, [u0, v1], [u0, v0], c); };
    for (const t of X.tiles.values()) { if (!tileReady(t)) { waiting++; if (t.near) load(t, X); continue; } t.b.forEach((b, i) => { if (Math.hypot(b.r[0][0] + t.gx - f0[0], b.r[0][1] + t.gy - f0[1]) > 200) return; const r = read(t, i, X); if (!r || X.gone && X.gone(t, i)) return; n++; marks(r, (...z) => line(r, ...z), (...z) => box(r, ...z)); }); }
    wipe(); if (P.length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); const m = over.mesh = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, depthTest: false, depthWrite: false, transparent: true, opacity: .9, side: T.DoubleSide })); m.name = 'front-debug'; m.renderOrder = 50; m.frustumCulled = false; X.scene.add(m); }
    over.at = f0.slice(); over.waiting = waiting; over.n = n; if (over.el) over.el.querySelector('.front-count').textContent = n + ' fronts within 200 m'; X.redraw(); return n;
  }
  function wipe() { if (over && over.mesh) { over.X.scene.remove(over.mesh); over.mesh.geometry.dispose(); over.mesh.material.dispose(); over.mesh = null; } }
  function debug(X = root.Stage && root.Stage.X, on = !over) {
    if (!on) { if (over) { wipe(); clearInterval(over.timer); if (over.el) over.el.remove(); const x = over.X; over = null; x.redraw(); } return 0; } if (!X || !X.tiles) return 0; if (over) return lay();
    over = { X, mesh: null, el: root.document && root.document.body ? legend() : null, at: null, waiting: 0, sig: '' }; const n = lay(), sig = () => [...X.tiles.values()].map(t => t.ti + (tileReady(t) ? '+' : '-')).join() + (X.sites ? '|' + X.sites.size : ''); over.sig = sig();
    over.timer = setInterval(() => { const f = X.focus(), s = sig(); if (s !== over.sig || Math.hypot(f[0] - over.at[0], f[1] - over.at[1]) > 60) { over.sig = s; lay(); } }, 600); return n;
  }
  // What the overlay draws, shared with the 2D plots of the audit.
  function marks(r, line, box) {
    const K = INK, side = (j, u) => { const s = r.sides[j]; line([u, 0], [u + s.m * (Math.max(r.vLot, .6) - Math.min(r.vLot, 0)), Math.max(r.vLot, .6)], K[s.k] || K.open); };
    line([r.w0, 0], [r.w1, 0], r.only ? K.only : K.wall, .1); if (r.bay) box(r.bay.u0, r.bay.u1, 0, r.bay.v, K.bay); if (r.porch) box(r.porch.u0, r.porch.u1, 0, r.porch.v, K.porch);
    if (!r.only) { line([r.L0, r.vLot], [r.L1, r.vLot], K.lot); side(0, r.L0); side(1, r.L1); if (r.allow.garden) for (const g of ground(r)) { line([g.u0, g.v1[0] - .1], [g.u1, g.v1[1] - .1], K.garden); line([g.u0, g.v0 + .1], [g.u1, g.v0 + .1], K.garden); } }
    if (r.walk) for (const v of [r.walk.v0, r.walk.v1]) line([r.w0, v + r.walk.skew * (r.w0 - r.door.u)], [r.w1, v + r.walk.skew * (r.w1 - r.door.u)], K[r.walk.pave] || K.concrete);
    if (r.path) box(r.path.u - r.path.w / 2, r.path.u + r.path.w / 2, r.path.v0, r.path.v1, K[r.facts.path]); box(r.door.u - r.door.w / 2, r.door.u + r.door.w / 2, r.door.v - .25, r.door.v + .25, K[r.facts.door]); for (const g of r.gaps) line([g.u0, r.yard.v1 - .25], [g.u1, r.yard.v1 - .25], K.gap);
  }
  root.Front = { read, site, why, ground, load, ready: tileReady, debug, marks, pave, paveHow, paveBasis: 'measured from the color of the 2025 aerial where the walk lies in sun; otherwise documented by the DDOT Roadway Block record. paveHow(t, k) tells which', hash, tools: { index, hits, faces } };
  if (typeof module !== 'undefined') module.exports = root.Front;
})(typeof window === 'undefined' ? globalThis : window);
