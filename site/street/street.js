// Round 7E, part D. Chooses which frontages are drawn close up, builds them over several frames and owns every resource they use.
// What is chosen depends on the camera and today's city only, never on what has been rezoned, so replacing and undoing moves no neighbor.
//   row    the lots along one block face, found from the lots' own front lines. A row arrives and leaves as a whole.
//   F      one frontage in a row: a building and its yard, at level 0, 1 or 2
//   part   the finished shapes of one F, or of the public space in one 90 m cell. Parts never change; a new level is a new part.
//   cell   90 m of map. All its parts are joined into three meshes (solid, leaf, leaf shade), each part keeping its own index ranges.
(root => {
  const T = root.THREE, Stage = root.Stage, CS = 90, TILE = 1500, M = Math; let X = null;
  // enter and leave distances per level, from the camera to the middle of a lot's front line. tris counts what is drawn, without shadows.
  const LIM = low => low ? { n: 150, n0: 8, n1: 32, tris: 5e5, in: [30, 80, 150], out: [38, 92, 168] } : { n: 460, n0: 26, n1: 120, tris: 1.3e6, in: [45, 110, 240], out: [54, 124, 264] };
  const TOP = 420, TOP_OUT = 480, LOW = 25;            // camera height: nothing above TOP, full detail (level 0) only below LOW
  const cells = new Map(), avg = [14000, 5000, 1200], made = [0, 0, 0]; const slow = [[0, ''], [0, ''], [0, ''], [0, ''], [0, '']]; let step_ = '', set = null, mats = null, was = null, job = null, sig = '', last = '-', high = false, liveSig = '', failed = 0, moved = 0, tick = 0, spent = 0, spot = '';
  const code = t => X.tileName(t), sum = () => { let s = 0; for (const c of cells.values()) s += c.tris; return s; };

  // ---------- rows ----------
  function* rowsOf(t) { step_ = 'rows';
    const E = [], alone = [], grid = new Map(), at = (x, y) => M.floor(x / 9) + ',' + M.floor(y / 9); let n = 0;
    for (let l = 0; l < t.lots.length; l++) { const L = t.lots[l]; if (++n % 60 === 0) yield; if (!L.b.length) continue; const f = L.fr === undefined ? (L.fr = X.Q.frame(L.ring, L.codes)) : L.fr; if (!f) { const c = L.ring.reduce((c, p) => [c[0] + p[0] / L.ring.length, c[1] + p[1] / L.ring.length], [0, 0]); alone.push({ l, p: c, q: c, f: [0, 1], a: [-1, 0], m: c, up: null, next: null, solo: true }); continue; }   // no street on record: a home there is read on its own later
      const P = u => [f.o[0] + f.t[0] * u + f.n[0] * f.v0, f.o[1] + f.t[1] * u + f.n[1] * f.v0], out = [-f.n[0], -f.n[1]], a = [-out[1], out[0]]; let p = P(f.u0), q = P(f.u1); if ((q[0] - p[0]) * a[0] + (q[1] - p[1]) * a[1] < 0) [p, q] = [q, p];
      const e = { l, p, q, f: out, a, m: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], up: null, next: null }; E.push(e); const k = at(...p); let g = grid.get(k); if (!g) grid.set(k, g = []); g.push(e); }
    // the next lot along the same front line, across a gap no wider than an alley
    for (const e of E) { if (++n % 60 === 0) yield; let best = null; const i = M.floor(e.q[0] / 9), j = M.floor(e.q[1] / 9); for (let x = i - 1; x <= i + 1; x++) for (let y = j - 1; y <= j + 1; y++) for (const o of grid.get(x + ',' + y) || []) { if (o === e || o.up || o.f[0] * e.f[0] + o.f[1] * e.f[1] < .93) continue; const dx = o.p[0] - e.q[0], dy = o.p[1] - e.q[1], u = dx * e.a[0] + dy * e.a[1], v = M.abs(dx * e.f[0] + dy * e.f[1]); if (u < -1.5 || u > 8 || v > 4) continue; const d = M.abs(u) + v; if (!best || d < best[0]) best = [d, o]; } if (best) { e.next = best[1]; best[1].up = e; } }
    const rows = [], seen = new Set(), start = e => { const q = new Set(); while (e.up && !q.has(e)) { q.add(e); e = e.up; } return e; };
    for (const e0 of E) { if (seen.has(e0)) continue; let e = start(e0), r = null; while (e && !seen.has(e)) { seen.add(e); if (!r || r.L.length >= 40) rows.push(r = { t, L: [], F: null, x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }); r.L.push(e); for (const p of [e.p, e.q]) { r.x0 = M.min(r.x0, p[0]); r.x1 = M.max(r.x1, p[0]); r.y0 = M.min(r.y0, p[1]); r.y1 = M.max(r.y1, p[1]); } e = e.next; } }
    for (const e of alone) rows.push({ t, L: [e], F: null, x0: e.m[0], y0: e.m[1], x1: e.m[0], y1: e.m[1] });
    return { rows, by: new Map() };
  }
  // Read every frontage of a row (part A), once.
  const isOn = r => !!r.F && r.F.some(f => f.part);
  function* read(r) {
    const t = r.t, F = []; for (const e of r.L) { for (const i of t.lots[e.l].b) { const b = t.b[i]; if (!b.rg || !b.rg[1] || b.s && b.s.gone) continue; let rec = null; step_ = 'read'; try { rec = root.Front.read(t, i, X); } catch (x) { oops('front', t, i, x); } if (rec) { const f = { t, i, lot: e.l, row: r, rec, m: rec.o ? [rec.o[0] + rec.a[0] * (rec.w0 + rec.w1) / 2 + rec.f[0] * M.max(0, rec.vLot || 0), rec.o[1] + rec.a[1] * (rec.w0 + rec.w1) / 2 + rec.f[1] * M.max(0, rec.vLot || 0)] : e.m, cur: -1, part: null, D: 0 }; f.ck = cellKey(t, rec.o || e.m); F.push(f); t.sf.by.set(i, f); } } yield; }
    r.F = F;
  }
  function oops(what, t, i, e) { if (failed++ < 6) console.error('Street ' + what, code(t), i, e && e.stack || e); }

  // ---------- cells ----------
  const cellKey = (t, p) => { const n = v => M.max(0, M.min(M.floor(TILE / CS), M.floor(v / CS))); return t.ti + ':' + n(p[0] - t.gx) + ',' + n(p[1] - t.gy); };
  function cellAt(t, k) { let c = cells.get(k); if (c) return c; const [i, j] = k.split(':')[1].split(',').map(Number), x0 = t.gx + i * CS, y0 = t.gy + j * CS, x1 = M.min(x0 + CS, t.gx + TILE), y1 = M.min(y0 + CS, t.gy + TILE), o = X.origin();
    c = { k, t, i, j, x0, y0, x1, y1, o: [x0 + CS / 2, y0 + CS / 2], parts: new Set(), pub: null, m: null, tris: 0, keep: null }; for (const s of root.Showcase ? Showcase.scenes : []) { const q = s.keep; if (q[0] - o[0] < x1 && q[2] - o[0] > x0 && q[1] - o[1] < y1 && q[3] - o[1] > y0) c.keep = { id: s.id, r: [q[0] - o[0], q[1] - o[1], q[2] - o[0], q[3] - o[1]] }; } cells.set(k, c); return c; }
  const cellDist = (c, C) => M.hypot(M.max(c.x0 - C[0], 0, C[0] - c.x1), M.max(c.y0 - C[1], 0, C[1] - c.y1), C[2]);

  // ---------- parts ----------
  const run = function* (r) { return r && typeof r.next === 'function' ? yield* r : r; };
  const mark = (B, L) => [B.i.length, L.i.length];
  // Lots just beyond a side of this frontage, so a shared edge can stay while either lot is still there.
  function beyond(f, s) { const known = f.rec.sides[s] && f.rec.sides[s].lot; if (known != null && known >= 0 && known !== f.lot) return known; const r = f.rec, u = s ? r.L1 + .4 : r.L0 - .4, t = f.t, v0 = M.max(0, r.vLot || 0); for (const v of [v0 * .5, v0 - .3, -1, -4]) { const x = r.o[0] + r.a[0] * u + r.f[0] * v, y = r.o[1] + r.a[1] * u + r.f[1] * v, g = t.grid.get(M.floor((x - t.gx) / 60) + ',' + M.floor((y - t.gy) / 60)); if (g) for (const l of g.l) if (l !== f.lot && X.inRing(t.lots[l].ring, x, y)) return l; } return -1; }
  function mine(f, s) { const sd = f.rec.sides && f.rec.sides[s]; if (!sd || sd.k === 'street' || sd.k === 'alley') return null; const l = beyond(f, s); if (l < 0) return [f.lot]; for (const o of f.row.F) if (o.lot === l && (o.rec.id < f.rec.id || o.rec.id === f.rec.id && o.i < f.i)) return null; return [f.lot, l]; }
  // the zone color of a lot, read back from the map's own far shell
  function zone(t, l) { const i = t.lots[l].b.find(i => t.b[i].rg && t.b[i].rg[1]); if (i == null) return [0, 0, 0]; const v = t.idx[t.b[i].rg[0]] * 4, z = t.mesh.geometry.attributes.zcol.array; return [z[v], z[v + 1], z[v + 2]]; }
  function* build(f, lod, low, c) {
    const K = root.ShowKit, B = K.Kit ? K.Kit.buffer() : { p: [], c: [], u: [], z: [], i: [], n: 0, zc: [0, 0, 0] }, L = K.G.leafBuf(), k = { K, lod, low, X, o: c.o }, S = []; B.zc = zone(f.t, f.lot); let body = false, a = mark(B, L);
    const undo = n => { for (const q of ['p', 'c', 'u', 'z']) B[q].length = n[0][q]; B.i.length = n[0].i; B.n = n[0].n; for (const q of ['p', 'n', 'u', 'c', 'i']) L[q].length = n[1][q]; }, save = () => [{ p: B.p.length, c: B.c.length, u: B.u.length, z: B.z.length, i: B.i.length, n: B.n }, { p: L.p.length, n: L.n.length, u: L.u.length, c: L.c.length, i: L.i.length }];
    const go = function* (what, fn) { const s = save(); step_ = what; try { return yield* run(fn()); } catch (e) { oops(what, f.t, f.i, e); undo(s); return false; } };
    if (!f.t.b[f.i].stage || f.t.b[f.i].stage === true) { const s = save(), ok = yield* go('facade', () => root.Facade.build(f.rec, B, L, k)); body = ok !== false && B.i.length > s[0].i; if (!body) undo(s); }
    yield; if (!f.rec.only) yield* go('yard', () => root.Yard.own(f.rec, B, L, k)); let b = mark(B, L); S.push({ lots: [f.lot], a, b, tint: 1 });
    B.zc = [0, 0, 0]; for (const s of f.rec.only ? [] : [0, 1]) { const own = mine(f, s); if (!own) continue; a = mark(B, L); yield* go('edge', () => root.Yard.shared(f.rec, s, B, L, k)); b = mark(B, L); if (b[0] > a[0] || b[1] > a[1]) S.push({ lots: own, a, b, keep: 1 }); }
    yield; return yield* pack(B, L, S, lod, body, f, c);
  }
  // The age of every built lot in a cell, whether its house is drawn up close yet or not. The planting along the curb follows it, so it must
  // not depend on how someone got here.
  const ages = t => { if (t.sfa) return t.sfa; const o = t.sfa = new Map(); for (const l of t.lots) { if (!l.yr || !l.b || !l.b.length || !l.ring || !l.ring.length) continue; let x = 0, y = 0; for (const p of l.ring) { x += p[0]; y += p[1]; } const k = cellKey(t, [x / l.ring.length, y / l.ring.length]); let a = o.get(k); if (!a) o.set(k, a = []); a.push({ yr: l.yr }); } return o; };
  function* publicPart(c, lod, low) {
    const K = root.ShowKit, B = K.Kit ? K.Kit.buffer() : { p: [], c: [], u: [], z: [], i: [], n: 0, zc: [0, 0, 0] }, L = K.G.leafBuf(); const recs = ages(c.t).get(c.k) || [];
    step_ = 'public'; try { yield* run(root.Yard.street(c.t, { i: c.i, j: c.j, x0: c.x0, y0: c.y0, x1: c.x1, y1: c.y1, o: c.o, recs }, B, L, { K, lod, low, X, o: c.o })); } catch (e) { oops('street', c.t, c.k, e); B.i.length = 0; L.i.length = 0; }
    return yield* pack(B, L, B.i.length || L.i.length ? [{ lots: null, a: [0, 0], b: mark(B, L), keep: 1 }] : [], lod, false, null, c);
  }
  // Number lists to compact arrays, with normals, leaf shade and the index ranges of each owner. Anything inside a showcase block's own
  // ground (its keep box) goes in a range of its own, so it can step aside while that block is drawn.
  const CAST = [.004, .06, .08];
  function* pack(B, L, S, lod, body, f, c) { step_ += '+pack';
    const nv = B.n, p = new Float32Array(B.p), ix = new Uint32Array(B.i), nn = new Float32Array(nv * 3), n = new Int8Array(nv * 4), col = new Uint8Array(B.c), z = new Uint8Array(nv * 4);
    for (let i = 0; i < ix.length; i += 3) { const a = ix[i] * 3, b = ix[i + 1] * 3, d = ix[i + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[d] - p[a], vy = p[d + 1] - p[a + 1], vz = p[d + 2] - p[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, w = ux * vy - uy * vx; for (const q of [a, b, d]) { nn[q] += x; nn[q + 1] += y; nn[q + 2] += w; } if (i % 24000 === 23997) yield; }
    for (let i = 0; i < nv; i++) { const a = i * 3, l = M.hypot(nn[a], nn[a + 1], nn[a + 2]) || 1; n[i * 4] = nn[a] / l * 127; n[i * 4 + 1] = nn[a + 1] / l * 127; n[i * 4 + 2] = nn[a + 2] / l * 127; }
    for (const s of S) if (s.tint) for (let j = s.a[0]; j < s.b[0]; j++) { const v = ix[j]; if (z[v * 4 + 3]) continue; z[v * 4] = B.z[v * 3]; z[v * 4 + 1] = B.z[v * 3 + 1]; z[v * 4 + 2] = B.z[v * 3 + 2]; z[v * 4 + 3] = 255; }
    yield; const ln = L.p.length / 3, lp = new Float32Array(L.p), lx = new Uint32Array(L.i), lnn = new Int8Array(ln * 4), lc = new Uint8Array(ln * 4); for (let i = 0; i < ln; i++) for (let j = 0; j < 3; j++) { lnn[i * 4 + j] = L.n[i * 3 + j] * 127; lc[i * 4 + j] = M.min(255, L.c[i * 3 + j] * 127.5); }
    const R = [], half = (A, P, a, b, step) => { // sort one range into outside, then inside the keep box; returns where it splits
      if (!c.keep) return b; const q = c.keep.r, O = [], I = []; for (let j = a; j < b; j += step) { let x = 0, y = 0; for (let m = 0; m < step; m++) { x += P[A[j + m] * 3]; y -= P[A[j + m] * 3 + 2]; } x = x / step + c.o[0]; y = y / step + c.o[1]; const to = x > q[0] && x < q[2] && y > q[1] && y < q[3] ? I : O; for (let m = 0; m < step; m++) to.push(A[j + m]); } A.set(O, a); A.set(I, a + O.length); return a + O.length; };
    for (const s of S) { const m0 = s.keep ? half(ix, p, s.a[0], s.b[0], 3) : s.b[0], m1 = s.keep ? half(lx, lp, s.a[1], s.b[1], 6) : s.b[1]; R.push({ lots: s.lots, s: [s.a[0], m0 - s.a[0]], l: [s.a[1], m1 - s.a[1]] }); if (m0 < s.b[0] || m1 < s.b[1]) R.push({ lots: s.lots, keep: c.keep.id, s: [m0, s.b[0] - m0], l: [m1, s.b[1] - m1] }); }
    // What throws a shadow is a list of its own: flat things on the ground never do, and farther off neither do pieces thinner than the shadow
    // map can hold (a pixel of it is about 9 cm at street level): pickets, window bars, glazing, moldings.
    const cast = [], thin = CAST[lod]; for (const r of R) { const x0 = cast.length; for (let j = r.s[0]; j < r.s[0] + r.s[1]; j += 3) { const a = ix[j] * 3, b = ix[j + 1] * 3, d = ix[j + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[d] - p[a], vy = p[d + 1] - p[a + 1], vz = p[d + 2] - p[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, w = ux * vy - uy * vx, A = M.hypot(x, y, w), h = A / (M.sqrt(M.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, (ux - vx) ** 2 + (uy - vy) ** 2 + (uz - vz) ** 2)) || 1); if (h < thin || M.max(p[a + 1], p[b + 1], p[d + 1]) < .22 && (h < .06 || M.abs(y) > A * .9)) continue; cast.push(ix[j], ix[j + 1], ix[j + 2]); } r.h = [x0, cast.length - x0]; if (lod > 1) r.w = [0, 0]; }
    // leaf cards are cut out by their picture, which the shadow camera cannot see: each casts one or two leaf-sized triangles instead
    let wp = new Float32Array(0); const q = lod ? 1 : 2, tri = lod > 1 ? 0 : R.reduce((s, r) => s + r.l[1], 0) / 6; if (tri) { yield; const cards = new Float32Array(tri * 12); let o = 0, w = 0; for (const r of R) { r.w = [w * q * 3, r.l[1] / 6 * q * 3]; for (let j = r.l[0]; j < r.l[0] + r.l[1]; j += 6) { const a = lx[j], P = [a, lx[j + 1], lx[j + 2], lx[j + 5]]; for (const v of P) { cards[o++] = lp[v * 3]; cards[o++] = lp[v * 3 + 1]; cards[o++] = lp[v * 3 + 2]; } w++; } } wp = root.ShowKit.leafShade({ attributes: { position: { array: cards } } }, q, lod ? .24 : .17).attributes.position.array; } else for (const r of R) r.w = [0, 0];
    yield; const out = { f, c, lod, body, R, tris: ix.length / 3 + lx.length / 3, s: { nv, p, n, c: col, z, u: new Float32Array(B.u), i: ix, h: new Uint32Array(cast), base: 0 }, l: { nv: ln, p: lp, n: lnn, c: lc, u: new Float32Array(L.u), i: lx, base: 0 }, w: { nv: wp.length / 3, p: wp } }; for (const o of [B, L]) for (const q in o) if (Array.isArray(o[q]) && q !== 'zc') o[q].length = 0; return out;   // everything is copied; a house keeps its yard plan, and that would hold these lists too
  }

  // ---------- joining parts and swapping them in ----------
  const KEYS = { s: [['p', 3, Float32Array, 'position'], ['n', 4, Int8Array, 'normal', 1], ['c', 4, Uint8Array, 'col'], ['z', 4, Uint8Array, 'zcol', 1], ['u', 2, Float32Array, 'uv']], l: [['p', 3, Float32Array, 'position'], ['n', 4, Int8Array, 'normal', 1], ['c', 4, Uint8Array, 'color', 1], ['u', 2, Float32Array, 'uv']], w: [['p', 3, Float32Array, 'position']] };
  // Everything a cell will show, as finished meshes that are not in the scene yet. The parts then look into the joined arrays, so each shape is held once.
  function* join(c, P) {
    step_ = 'join'; const out = { P, m: {}, tris: 0, V: [] }; let bytes = 0;
    for (const k of ['s', 'l', 'w']) { let nv = 0, ni = 0; for (const p of P) { nv += p[k].nv; ni += k === 'w' ? p.w.nv : p[k].i.length; } if (!ni) continue; const g = new T.BufferGeometry(), A = {}, Ix = nv < 65536 ? Uint16Array : Uint32Array, ix = new Ix(ni); let v = 0, i = 0; for (const [q, w, Type, name, norm] of KEYS[k]) { A[q] = new Type(nv * w); g.setAttribute(name, new T.BufferAttribute(A[q], w, !!norm)); }
      for (const p of P) { const s = p[k]; for (const [q, w] of KEYS[k]) A[q].set(s[q], v * w); if (k === 'w') for (let j = 0; j < s.nv; j++) ix[i + j] = v + j; else { const d = v - s.base; for (let j = 0; j < s.i.length; j++) ix[i + j] = s.i[j] + d; } const n = k === 'w' ? s.nv : s.i.length; out.V.push([p, k, v, i, n, s.nv, A, ix]); v += s.nv; i += n; bytes += n; if (bytes > 60000) { bytes = 0; yield; } }
      g.setIndex(new T.BufferAttribute(ix.slice(), 1)); g.computeBoundingSphere(); const m = new T.Mesh(g, k === 's' ? mats.solid : k === 'l' ? mats.leaf : mats.shade); m.name = 'street'; m.position.set(c.o[0], 0, -c.o[1]); m.layers.set(k === 'w' ? 1 : 0); m.updateMatrixWorld(); m.matrixAutoUpdate = false; out.m[k] = { m, ix, at: new Map() }; yield;
      if (k === 's') { let nh = 0; for (const p of P) nh += p.s.h.length; if (!nh) continue; const hx = new Ix(nh), hg = new T.BufferGeometry(); hg.setAttribute('position', g.attributes.position); let v = 0, i = 0; for (const p of P) { const d = v - p.s.base, H = p.s.h; for (let j = 0; j < H.length; j++) hx[i + j] = H[j] + d; out.V.push([p, 'h', v, i, H.length, 0, null, hx]); v += p.s.nv; i += H.length; }   // same corners, fewer triangles, seen by the sun only
        hg.setIndex(new T.BufferAttribute(hx.slice(), 1)); hg.boundingSphere = g.boundingSphere; const q = new T.Mesh(hg, mats.shade); q.name = 'street'; q.position.copy(m.position); q.layers.set(1); q.updateMatrixWorld(); q.matrixAutoUpdate = false; out.m.h = { m: q, ix: hx, at: new Map() }; yield; } }
    return out;
  }
  // The old meshes leave and the new ones arrive between two pictures.
  function commit(list, F) { // list: [cell, joined]; F: [frontage, new part or null]
    const T_ = new Set(); let free = false; for (const [f, p] of F) { const b = f.t.b[f.i]; if (p && p.body) { if (b.stage === true) Stage.get('depth').yield(f.t, f.i); if (!b.up && !b.stage) Stage.raise(f.t, f.i, 'street'); } else if (b.up) { Stage.lower(f.t, f.i); free = true; } f.part = p; f.cur = p ? p.lod : -1; T_.add(f.t); }
    for (const [c, j] of list) { discard(c); c.tris = 0; c.parts = new Set(j.P); for (const p of j.P) c.tris += p.tris; for (const [p, k, v, i, n, nv, A, ix] of j.V) { if (k === 'h') { p.s.h = ix.subarray(i, i + n); j.m.h.at.set(p, i); continue; } const s = p[k], w = {}; for (const [q, d] of KEYS[k]) w[q] = A[q].subarray(v * d, (v + nv) * d); Object.assign(s, w, { base: v }); if (k !== 'w') s.i = ix.subarray(i, i + n); j.m[k].at.set(p, i); } c.m = j.m; for (const k in j.m) X.scene.add(j.m[k].m); c.off = new Set(); show(c); if (!c.parts.size) cells.delete(c.k); T_.add(c.t); }
    for (const t of T_) if (X.tiles.get(t.ti) === t) X.hideOld(t); if (free) again(); X.changed(); X.redraw();
  }
  const again = () => { const d = Stage.get('depth'); if (d && d.on) d.sync(); };   // the depth layer may want a building this layer gave back
  function discard(c) { for (const k in c.m || {}) { X.scene.remove(c.m[k].m); c.m[k].m.geometry.dispose(); } c.m = null; }
  // Which ranges are visible: a lot's own things go when it is rezoned, an edge when both its lots are, public things never.
  function show(c) {
    if (!c.m) return false; const live = root.Showcase && Showcase.live ? Showcase.live.sc.id : '', D = {}; let ch = false; const gone = l => { const i = c.t.lots[l].b[0]; return i != null && X.gone(c.t, i); };
    for (const p of c.parts) for (const r of p.R) { const off = r.keep && r.keep === live || p.f && p.f.taken && !r.keep && r.lots.length === 1 || r.lots && r.lots.every(gone); if (off === c.off.has(r)) continue; ch = true; off ? c.off.add(r) : c.off.delete(r); for (const k of ['s', 'l', 'w', 'h']) { if (!r[k][1]) continue; const q = c.m[k], a = q.at.get(p) + r[k][0], g = q.m.geometry.index; if (off) g.array.fill(0, a, a + r[k][1]); else g.array.set(q.ix.subarray(a, a + r[k][1]), a); D[k] = g; } }
    for (const k in D) D[k].needsUpdate = true; return ch;
  }
  const showAll = () => { let ch = false; for (const c of cells.values()) ch = show(c) || ch; if (ch) { X.changed(); X.redraw(); } };

  // ---------- choosing ----------
  // Everything is judged from one spot, the stand: where the camera was when it last moved STEP metres (9% of its height in the air) or turned
  // TURN from the stand before. Within that nothing is chosen again, so swaying at a limit flips nothing, and the limits themselves can be
  // nearly the same coming and going: what is drawn depends on the place, not on the way there.
  // After a jump (another place at once, not a walk or a flight) nothing already drawn has any claim at all. While moving, a row that has just
  // been taken up or given up stays that way for the next HOLD metres.
  const STEP = 6, TURN = .5, JUMP = 40, HOLD = 24, eye = () => { const c = X.cam.position; return [c.x, -c.z, c.y]; }; let stand = null;
  function stance() { const C = eye(), yaw = (X.V.st || X.V).yaw, half = M.atan(M.tan(X.cam.fov * M.PI / 360) * X.cam.aspect), d = stand && yaw - stand.yaw, go = stand ? M.hypot(C[0] - stand.C[0], C[1] - stand.C[1], C[2] - stand.C[2]) : 1e9; if (go > M.max(STEP, C[2] * .09) || M.abs(M.atan2(M.sin(d), M.cos(d))) > TURN || M.abs(half - stand.half) > .15) { const jump = go > M.max(JUMP, C[2] * .25); stand = { C, yaw, half, jump, j: (stand ? stand.j : 0) + jump, n: stand ? stand.n + 1 : 1 }; } return stand; }
  // in view, or a turn away from it
  const claim = (r, st) => { if (st.jump) return 1; const on = isOn(r); return r.at && r.j === st.j && M.hypot(r.at[0] - st.C[0], r.at[1] - st.C[1], r.at[2] - st.C[2]) < M.max(HOLD, st.C[2] * .15) ? on ? .5 : 1.6 : on ? .93 : 1; };
  const seen = (s, p) => { const x = p[0] - s.C[0], y = p[1] - s.C[1]; if (M.hypot(x, y) < M.max(30, s.C[2] * .8)) return true; const a = M.atan2(x, y) - s.yaw; return M.abs(M.atan2(M.sin(a), M.cos(a))) < s.half + TURN * .7; };
  const reach = (L, C, exact) => { const h = C[2] > LOW ? C[2] : 0, k = L.n > 200 ? 1 : .6; const Q = { in: [h ? 0 : L.in[0], M.max(L.in[1], h && 130 * k), M.max(L.in[2], h * 1.35 * k + 140 * k)], out: [h > LOW + 10 ? 0 : L.out[0], M.max(L.out[1], h && 142 * k), M.max(L.out[2], h * 1.45 * k + 156 * k)] }; return exact ? { in: Q.in, out: Q.in } : Q; };
  const taken = t => { const s = new Set(); for (const l of Stage.layers) if (l.on && l.claims && l !== layer) for (const i of l.claims(t)) s.add(i); return s; };
  // A tile's street facts (part A) load on their own; its rows wait for them.
  const loading = new Set(), facts = t => { if (!t.near) return false; const F = root.Front; if (!F.ready || !F.load || F.ready(t)) return true; if (!loading.has(t)) { loading.add(t); Promise.resolve(F.load(t, X)).finally(() => { loading.delete(t); last = '-'; if (on) X.redraw(); }); } return false; };
  // One pass from the nearest row outward. Each row is read, given its levels and, if anything changed, built and swapped in before the next.
  function* pass(L, low, mySig) {
    const st = stand, C = st.C, Q = reach(L, C, st.jump), rows = [], was_ = new Set(), tk = new Map(), far = Q.out[2]; let c = 0;
    for (const t of [...X.tiles.values()].sort((a, b) => off(a, C) - off(b, C))) { if (off(t, C) > far) { if (t.sf) for (const r of t.sf.rows) if (isOn(r)) { r.D = 1e9; rows.push(r); } continue; } if (!facts(t)) continue; if (!t.sf) t.sf = yield* rowsOf(t); tk.set(t, taken(t));
      for (const r of t.sf.rows) { const box = M.hypot(M.max(r.x0 - C[0], 0, C[0] - r.x1), M.max(r.y0 - C[1], 0, C[1] - r.y1), C[2]); if (box > far) { r.D = 1e9; if (isOn(r)) rows.push(r); continue; } let D = 1e9, see = false, face = 0; for (const e of r.L) { const d = e.D = M.hypot(e.m[0] - C[0], e.m[1] - C[1], C[2]); if (d < D) { D = d; face = e.solo ? 1 : (C[0] - e.m[0]) * e.f[0] + (C[1] - e.m[1]) * e.f[1]; } if (!see) see = seen(st, e.m); } if (++c % 12 === 0) yield; r.D = D; r.see = see; if (isOn(r)) was_.add(r); if (D < (isOn(r) && !st.jump ? Q.out[2] : Q.in[2]) || isOn(r)) { r.pr = D * (see ? 1 : 1.6) * (face > 0 || D < 30 || C[2] > LOW ? 1 : 1.7) * claim(r, st); rows.push(r); } } }
    const note = () => { for (const r of rows) if (was_.has(r) !== isOn(r)) { r.at = C; r.j = st.j; } };
    // rows well past their distance go first, which also makes room
    const gone = rows.filter(r => r.D > Q.out[2]); if (gone.length) yield* change(gone.flatMap(r => r.F.filter(f => f.part).map(f => [f, -1])), low, C, Q);
    const A = rows.filter(r => r.D <= Q.out[2]).sort((a, b) => a.pr - b.pr); let n = 0, n0 = 0, n1 = 0, tris = 0, full = false; const keep = new Set();
    for (const r of A) {
      if (!r.F) yield* read(r); const T0 = tk.get(r.t), W = []; let need = 0, k0 = n0, k1 = n1, k = 0;
      for (const f of r.F) { const D = f.D = M.hypot(f.m[0] - C[0], f.m[1] - C[1], C[2]); if (T0.has(f.i)) { if (f.part && !f.taken) { k++; need += f.part.tris; } else if (f.part) W.push([f, -1]); continue; } f.taken = false; const u = f.cur; let l = D < (u === 0 ? Q.out[0] : Q.in[0]) && k0 < L.n0 + (u === 0 && !st.jump ? 3 : 0) ? 0 : D < (u === 0 || u === 1 ? Q.out[1] : Q.in[1]) && k1 < L.n1 + (u === 1 && !st.jump ? 6 : 0) ? 1 : 2; if (f.fix != null && l < f.fix) l = f.fix; if (l === 0) k0++; else if (l === 1) k1++; k++; need += u === l ? f.part.tris : f.tn && f.tn[l] || avg[l]; if (u !== l) W.push([f, l]); }
      const slack = isOn(r) && !st.jump ? 1.03 : 1; if (n + k > L.n * slack || tris + need > L.tris * slack) { full = true; break; } keep.add(r); n += k; n0 = k0; n1 = k1; tris += need;
      if (W.length) { if (sum() + need > L.tris * 1.25) { const out = A.filter(q => isOn(q) && !keep.has(q)).slice(-3); if (out.length) yield* change(out.flatMap(q => q.F.filter(f => f.part).map(f => [f, -1])), low, C, Q); } yield* change(W, low, C, Q); if (sig !== mySig) { note(); return false; } }
    }
    // what found no place this time
    const out = A.filter(r => isOn(r) && !keep.has(r)); if (out.length) yield* change(out.flatMap(r => r.F.filter(f => f.part).map(f => [f, -1])), low, C, Q);
    note();
    yield* publics(low, C, Q); yield* proposals(low); state = { n, n0, n1, n2: n - n0 - n1, tris: M.round(tris), full, reach: Q }; return true;
  }
  let state = { n: 0 }; const off = (t, C) => M.hypot(M.max(t.gx - C[0], 0, C[0] - t.gx - TILE), M.max(t.gy - C[1], 0, C[1] - t.gy - TILE));
  const pubLod = (c, C, Q) => { const D = cellDist(c, C), u = c.pub ? c.pub.lod : -1; return D < (u === 0 ? Q.out[0] : Q.in[0]) * .6 ? 0 : D < (u === 0 || u === 1 ? Q.out[1] : Q.in[1]) ? 1 : 2; };
  // Build new parts for a set of frontages, join every cell they touch, then swap it all at once.
  function* change(W, low, C, Q) {
    if (!W.length) return; const P = new Map(), touch = new Map(), old = []; for (const [f] of W) { const c = cellAt(f.t, f.ck); if (!touch.has(c.k)) touch.set(c.k, c); }
    for (const [f, l] of W) { const p = l < 0 ? null : yield* build(f, l, low, touch.get(f.ck)); if (p) { made[l]++; (f.tn = f.tn || [])[l] = p.tris; avg[l] = avg[l] * .9 + p.tris * .1; } P.set(f, p); yield; }
    const J = []; for (const c of touch.values()) { const L = [...c.parts].filter(p => p.f && !P.has(p.f)); for (const [f, p] of P) if (p && f.ck === c.k) L.push(p); L.sort((a, b) => a.f.i - b.f.i); let pub = c.pub; const l = pubLod(c, C, Q); if (L.length && (!pub || pub.lod !== l)) pub = yield* publicPart(c, l, low); if (!L.length && cellDist(c, C) > Q.in[1]) pub = null; if (pub) L.push(pub); const j = yield* join(c, L); j.pub = pub; J.push([c, j]); }
    for (const [c, j] of J) c.pub = j.pub; commit(J, [...P]);
  }
  // Public space close by, also where no building qualifies, and level changes of cells whose rows stayed as they were.
  function* publics(low, C, Q) {
    const J = []; for (const t of X.tiles.values()) { if (!t.sf || off(t, C) > Q.in[1]) continue; for (let i = M.floor((C[0] - Q.in[1] - t.gx) / CS); i <= (C[0] + Q.in[1] - t.gx) / CS; i++) for (let j = M.floor((C[1] - Q.in[1] - t.gy) / CS); j <= (C[1] + Q.in[1] - t.gy) / CS; j++) if (i >= 0 && j >= 0 && i * CS < TILE && j * CS < TILE) { const k = t.ti + ':' + i + ',' + j; if (!cells.has(k) && cellDist({ x0: t.gx + i * CS, y0: t.gy + j * CS, x1: t.gx + i * CS + CS, y1: t.gy + j * CS + CS }, C) < Q.in[1]) cellAt(t, k); } }
    for (const c of [...cells.values()]) { const l = pubLod(c, C, Q), body = [...c.parts].filter(p => p.f), D = cellDist(c, C); if (!body.length && D > (c.pub ? Q.out[1] : Q.in[1])) { if (c.pub || c.m) J.push([c, { P: [], m: {}, V: [], pub: null }]); else cells.delete(c.k); continue; } if (c.pub && c.pub.lod === l) continue; const pub = yield* publicPart(c, l, low), j = yield* join(c, [...body, pub]); j.pub = pub; J.push([c, j]); if (J.length > 3) { for (const [c, j] of J) c.pub = j.pub; commit(J.splice(0), []); } }
    if (J.length) { for (const [c, j] of J) c.pub = j.pub; commit(J, []); }
  }

  // ---------- front yards of proposals ----------
  // The nearest proposed sites (the set Stage.fine picks for full depth) get a front yard from part B. Until one is ready the map draws its
  // plain yard; the moment it is, buildNew() runs again, asks yardOf() and leaves its own front out.
  const props = new Map(); let shown = '';
  const wanted = s => !!(on && mats && s.res && s.res.fps && Stage.fineSet.has(s.lots[0])), yardOf = s => { const p = props.get(s.lots[0]); return !!(p && p.res === s.res && p.m && wanted(s)); };
  function toss(k) { const p = props.get(k); if (!p) return; props.delete(k); for (const n in p.m || {}) { X.scene.remove(p.m[n].m); p.m[n].m.geometry.dispose(); } }
  function siteShow() { let ch = false; if (!props.size) return; const map = root.rezone, there = map && map.nb.visible && map.nb.children.length > 0; for (const [k, p] of [...props]) { const s = X.sites.get(p.id); if (!s || s.res !== p.res) { toss(k); ch = true; continue; } const v = there && yardOf(s); for (const n in p.m || {}) if (p.m[n].m.visible !== v) { p.m[n].m.visible = v; ch = true; } } if (ch) { X.changed(); X.redraw(); } }
  // where the new building's doors are drawn; another design moves them, and the walk with them
  const doorsOf = s => (s.doors || []).map(d => d.map(v => typeof v === 'number' ? v.toFixed(1) : v)).join(';') + '|' + (s.out || []).map(q => q.flat().map(v => typeof v === 'number' ? v.toFixed(1) : v)).join(';');   // 9A.1: porch and bays too, or two designs with one door shared a front garden
  function* proposals(low) {
    let any = false; for (const [id, s] of [...X.sites]) { const k = s.lots[0], had = props.get(k), dk = doorsOf(s); if (!wanted(s) || had && had.res === s.res && had.dk === dk) continue; const rec = root.Front.site && root.Yard.site ? root.Front.site(s, X) : null, t = X.tiles.get(M.floor(k / 100000)); if (!rec) { if (!t || facts(t)) { toss(k); props.set(k, { id, res: s.res, dk, m: null }); } continue; }
      const K = root.ShowKit, B = K.Kit ? K.Kit.buffer() : { p: [], c: [], u: [], z: [], i: [], n: 0, zc: [0, 0, 0] }, L = K.G.leafBuf(), c = { o: rec.o.slice(), k: 'site', keep: null }; step_ = 'proposal'; B.zc = lotOf(s); try { yield* run(root.Yard.site(s, rec, B, L, { K, lod: low || Stage.fineSet.size > 10 ? 1 : 0, low, X, o: c.o })); } catch (e) { oops('proposal', t || { ti: 0 }, k, e); B.i.length = L.i.length = 0; }
      if (!B.i.length) { toss(k); props.set(k, { id, res: s.res, dk, m: null }); continue; } const part = yield* pack(B, L, [{ lots: [0], a: [0, 0], b: mark(B, L), tint: 1 }], 0, false, null, c), j = yield* join(c, [part]); if (X.sites.get(id) !== s || !wanted(s)) { for (const n in j.m) j.m[n].m.geometry.dispose(); continue; } toss(k); props.set(k, { id, res: s.res, dk, m: j.m }); for (const n in j.m) X.scene.add(j.m[n].m); any = true; yield; }
    if (any && root.rezone) { root.rezone.buildNew(); siteShow(); X.changed(); X.redraw(); }
  }
  const lotOf = s => { const l = X.lotOf(s.lots[0]), t = X.tiles.get(M.floor(s.lots[0] / 100000)); return l && t ? zone(t, s.lots[0] % 100000) : [0, 0, 0]; };

  // ---------- resources ----------
  // The same texture arrays the showcase uses (StreetParts keeps one copy). The materials read them and the map's own lights; the solid one also knows the zone colors.
  function materials(tex) {
    const m = root.ShowKit.materials(X.U, tex), s = m.solid, l = m.leaf, one = (S, a, b) => { if (!S.includes(a)) throw Error('street shader: ' + a); return S.replace(a, b); };
    s.uniforms.zc = X.U.zc; s.vertexShader = one(one(s.vertexShader, 'attribute vec4 col;', 'attribute vec4 col,zcol;varying vec4 vZ;'), 'vC=col.rgb;', 'vC=col.rgb;vZ=zcol;'); s.fragmentShader = one(one(s.fragmentShader, 'uniform float night,', 'varying vec4 vZ;uniform float zc,night,'), 'void main(){', 'void main_();void main(){main_();if(zc>.01)gl_FragColor.rgb=mix(gl_FragColor.rgb,vZ.rgb,zc*.5*vZ.a);}void main_(){');
    l.vertexShader = one(l.vertexShader, 'vC=color;', 'vC=color*2.;'); return m;
  }
  let asked = null;
  function ready(low) { if (mats) return true; if (!root.StreetParts || failed > 60) return false; if (!asked) { const a = asked = { dead: false, set: StreetParts.take(low ? 512 : 1024) }; Promise.all([StreetParts.code(), a.set.ready]).then(([, tex]) => { if (a.dead || !tex) return; set = a.set; mats = materials(tex); last = '-'; X.redraw(); }).catch(e => { console.error('Street parts', e); a.failed = true; }); } return false; }
  function clear(t) { job = null; const T_ = new Set(); for (const c of [...cells.values()]) if (!t || c.t === t) { for (const p of c.parts) if (p.f) { p.f.part = null; p.f.cur = -1; Stage.lower(p.f.t, p.f.i); } discard(c); cells.delete(c.k); T_.add(c.t); } last = '-'; return T_; }
  function empty() { const T_ = clear(), had = props.size; for (const k of [...props.keys()]) toss(k); if (had && root.rezone) root.rezone.buildNew(); for (const t of T_) if (X.tiles.get(t.ti) === t) X.hideOld(t); if (T_.size) { again(); X.changed(); } state = { n: 0 }; }
  function release() { if (asked) { asked.dead = true; asked.set.give(); asked = null; } if (mats) { mats.dispose(); mats = null; } set = null; }

  // which proposals want a yard now; it restarts the pass when they change
  let resId = new WeakMap(), resN = 0; const sites = () => { let o = ''; for (const s of X.sites.values()) if (wanted(s)) { if (!resId.has(s.res)) resId.set(s.res, ++resN); o += s.lots[0] + ':' + resId.get(s.res) + ':' + doorsOf(s) + ','; } if (o !== shown) { shown = o; siteShow(); } return o; };

  // The far city takes the wall colors this layer uses (part C), so a house keeps its color as it arrives. Exactly undone when the layer stands down.
  let toned = false; const dye = (t, v) => { if (root.Facade && root.Facade.retone) root.Facade.retone(t, v); };
  function tint(v) { if (toned === v) return; toned = v; for (const t of X.tiles.values()) dye(t, v); X.recell(); X.changed(); X.redraw(); }
  let on = true; const layer = {
    name: 'street', label: 'Real fronts and gardens citywide (7E)', get on() { return on; }, set on(v) { on = v; if (!v && X) { toned = false; for (const t of X.tiles.values()) dye(t, false); clear(); for (const k of [...props.keys()]) toss(k); release(); } },
    init(x) { X = x; }, attach(t) { last = '-'; if (toned) dye(t, true); }, drop(t) { clear(t); t.sf = null; },
    sync() { showAll(); siteShow(); }, yardOf,
    frame() {
      if (!X || !X.city()) return false; const y = X.cam.position.y, low = root.Look.light() || X.small; if (X.U.fine.value < .5 || !root.Look.state.on.light) { if (cells.size) empty(); release(); tint(false); return false; } tint(true);   // the older looks have no light these materials can use
      if (was !== low) { if (cells.size) empty(); release(); was = low; } high = y > (high ? TOP : TOP_OUT); if (high) { if (cells.size || job) empty(); if (y > 1500) release(); last = '-'; return false; } if (!ready(low)) return false;
      const lv = root.Showcase && Showcase.live ? Showcase.live.sc.id : ''; if (lv !== liveSig) { liveSig = lv; showAll(); }
      const C = eye(); sig = [stance().n, [...X.tiles.values()].filter(t => t.near).map(t => t.ti).join(), Stage.layers.map(l => +!!l.on).join(''), lv, sites()].join('|');
      const here = C.map(v => v.toFixed(2)).join(), now = performance.now(); if (here !== spot) { spot = here; moved = now; } if (!job && sig !== last) { const s = sig; job = { sig: s, g: pass(LIM(low), low, s) }; }
      const gap = M.min(1000, now - tick); tick = now;   // where pictures come slowly anyway, an eighth of the time goes to building, or it would take minutes
      const end = now + M.max((low ? 2.5 : 4) * (now - moved > 400 ? 2.5 : 1), gap * .12); while (job && performance.now() < end) { let r; const t0 = performance.now(); try { r = job.g.next(); const d = performance.now() - t0; spent += d; if (d > slow[0][0]) { slow.push([+d.toFixed(1), step_]); slow.sort((a, b) => a[0] - b[0]); slow.shift(); } } catch (e) { console.error('Street pass', e.stack || e); failed++; last = sig; job = null; break; } if (r.done) { if (r.value) last = job.sig; job = null; if (r.value && sig === last || failed > 60) break; const s = sig; job = { sig: s, g: pass(LIM(low), low, s) }; } }
      return !!job || sig !== last;
    },
    // A showcase block is ready: its houses, and this layer's copy of its ground, step aside in the same moment.
    yieldTo(H) { for (const h of H) { const f = h.t.sf && h.t.sf.by.get(h.i); if (!f || !f.part) continue; f.taken = true; Stage.lower(h.t, h.i); } liveSig = root.Showcase && Showcase.live ? Showcase.live.sc.id : ''; for (const c of cells.values()) show(c); last = '-'; }
  };
  Stage.add(layer);
  const count = f => [...cells.values()].reduce((s, c) => s + (c.m ? f(c) : 0), 0);
  const Street = root.Street = { layer, LIM,
    busy: () => !!(on && X && X.U.fine.value > .5 && root.Look.state.on.light && !high && (asked && !asked.failed && !mats || mats && (job || sig !== last || loading.size))),
    cells: () => cells.values(),
    info: () => ({ on, ...state, drawn: Street.list().length, cells: cells.size, tris: sum(), solid: count(c => c.m.s ? c.m.s.ix.length / 3 : 0), leaf: count(c => c.m.l ? c.m.l.ix.length / 3 : 0), shade: count(c => (c.m.h ? c.m.h.ix.length / 3 : 0) + (c.m.w ? c.m.w.ix.length / 3 : 0)), meshes: count(c => Object.keys(c.m).length), made: made.slice(), avg: avg.map(M.round), textures: root.StreetParts ? StreetParts.info() : [], failed, spent: M.round(spent), slow: slow.slice().reverse(), busy: Street.busy() }),
    // [tile, building, level, kind, whether the building itself is drawn here, whether it is hidden now]
    list: () => { const o = []; for (const c of cells.values()) for (const p of c.parts) if (p.f) o.push([code(c.t), p.f.i, p.lod, p.f.rec.kind, p.body, c.off.has(p.R[0])]); return o; },
    // count and checksum of the visible triangles of each owner in a cell, for the tests
    shares() { const o = {}; for (const c of cells.values()) for (const p of c.parts) p.R.forEach((r, j) => { let n = 0, h = 0; for (const k of ['s', 'l', 'w', 'h']) { if (!r[k][1]) continue; const a = c.m[k].at.get(p) + r[k][0], g = c.m[k].m.geometry.index.array, b = p[k === 'h' ? 's' : k].base || 0; for (let q = a; q < a + r[k][1]; q++) { if (g[q]) n++; h = h * 31 + (g[q] ? g[q] - (k === 'w' ? a : b) : 0) | 0; } } o[code(c.t) + '#' + (p.f ? p.f.i : c.k.split(':')[1]) + (p.f ? r.lots.length > 1 ? 'edge' : 'own' : 'public') + j] = n + ':' + h; }); return o; },
    // ranges on a showcase block's own ground: [visible, all]
    keeps: () => { let a = 0, n = 0; for (const c of cells.values()) for (const p of c.parts) for (const r of p.R) if (r.keep) { n++; if (!c.off.has(r)) a++; } return [a, n]; },
    // why one building has no close drawing of its own
    why(t, i) { const f = t.sf && t.sf.by.get(i); if (f && f.part) return f.part.body ? 'drawn at level ' + f.cur : 'yard only: the building part declined'; if (f) return f.taken || Stage.takes(t, i) ? 'another layer has it' : 'too far, or no room'; const w = root.Front.why && root.Front.why(t, i); return w || (t.sf ? 'its row has not been read' : 'its tile has not been read'); }
  };
})(window);
