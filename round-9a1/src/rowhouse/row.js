// Second round. The whole east side of the 5300 block of 32nd St NW, seven houses, as four wide sixplexes (version B) and six true rowhouses in many colors.
// Also version B in other colors and materials on 1st St SE, and version A in one modern skin on G St SE. Illustrations only.
(root => { const { RH } = root, S = RH.specs, o0 = [394457.4, 143635.3], t = [-.3287, -.9444], n = [.9444, -.3287], P = (u, v) => [o0[0] + t[0] * u + n[0] * v, o0[1] + t[1] * u + n[1] * v], V = 8.6;
  // version B: two rowhouses wide, two doors, two bays. caps: height of an old-style slate point on each bay; none now, because they looked like an old rowhouse. The modern ones are P1 and P2 below
  const wide = (pal, L, Q, caps = [0, 0], o = {}) => { const h = 6.2, one = (x, no, shared, cap) => ({ door: { x: x + .55, w: 1.12, no, bells: shared, id: shared ? 42 : 43 }, col: { x: x + .61, w: 1, skip: [0] }, bay: { x: x + 2.4, w: 3.35, s: .58, pj: .9, cap } }), a = one(0, L, 0, caps[0]), b = one(h, Q, 1, caps[1]); return { pal, b: .68, f: 2.98, up: 3, top: 'cornice', wh: 1.98, sy: .6, tr: [.5], over: 1, doors: [b.door, a.door], cols: [a.col, b.col], bays: [a.bay, b.bay], pipes: [h], ...o }; };
  // a true rowhouse: with a bay, or a flat front
  const slim = (pal, no, w, k, o = {}) => ({ pal, b: .6, f: 2.95, up: 3, top: 'cornice', wh: 1.95, sy: .6, tr: [.5], over: 1, doors: [{ x: .52, w: 1.02, no, id: 40 + no % 9, ...(o.door || {}) }], cols: k ? [{ x: .55, w: .95, skip: [0] }] : [{ x: .55, w: .95, skip: [0] }, { x: 2.2, w: .95 }, { x: 3.75, w: .95 }], bays: k ? [{ x: 2.05, w: w - 2.45, s: .54, pj: .85, cap: k > 1 ? k : 0 }] : [], ...o });
  const site = (host, u0, u1, L) => ({ hood: 'lawn-detached', host, lots: [host], o: P(u0, 0), t, n, w: u1 - u0, depth: 38, ring: [P(u0, 0), P(u0, 38), P(u1, 38), P(u1, 0)].reverse(), codes: [0, 0, 0, 60], b: L.map(([u, w, d, homes, o, gl, gr]) => ({ u: u - u0, w, v: V, d, n: 3, H: 10.2, homes, o, gl, gr })) });
  S.R1 = site(1401748, -12.2, 1.7, [[-10.7, 12.4, 15.4, 6, wide('greenGlaze', 5359, 5357), 1, 0]]);
  S.R2 = site(1400477, 1.7, 12.7, [[1.7, 5.5, 12.5, 1, slim('sage', 5355, 5.5, 1), 0, 0], [7.2, 5.5, 12.5, 1, slim('cream', 5353, 5.5, 0, { up: 2, door: { hood: 1 } }), 0, 0]]);
  S.R3 = site(1400476, 12.7, 26.2, [[12.7, 12.4, 15.4, 6, wide('redBronze', 5351, 5349), 0, 1]]);
  S.R4 = site(1400594, 26.2, 32.7, [[27.3, 5.4, 12.5, 1, slim('navy', 5347, 5.4, 0, { door: { wood: 1 } }), 1, 0]]);
  S.R5 = site(1400465, 32.7, 45.1, [[32.7, 12.4, 15.4, 6, wide('copper', 5345, 5343), 0, 0]]);
  S.R6 = site(1400682, 45.1, 63.6, [[45.1, 5.6, 12.5, 1, slim('butter', 5341, 5.6, 1), 0, 0], [50.7, 5.6, 12.5, 1, slim('sky', 5339, 5.6, 0, { up: 2 }), 0, 1], [58.4, 5.2, 12.5, 1, slim('pale', 5337, 5.2, 1), 1, 0]]);
  S.R7 = site(1400085, 63.6, 77.4, [[63.6, 12.4, 15.4, 6, wide('redGlaze', 5335, 5333), 0, 1]]);
  RH.row = ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7'];
  // version B on 1st St SE, four ways
  const B = S.B, re = (id, o) => { S[id] = { ...B, b: [{ ...B.b[0], o }] }; };
  re('B1', wide('sage', 417, 415)); re('B2', wide('butter', 417, 415)); re('B3', wide('bone', 417, 415)); re('B4', wide('coal', 417, 415));
  // dark bronze, with slim upright ribs running the full height of each bay. The shared bronze of all the designs (v08.js, palette 2).
  re('B5', wide('bronze', 417, 415));
  // fourth round: bronze on the bays only, three more materials, and two modern pointed roofs
  re('B6', wide('paleBronze', 417, 415)); re('B7', wide('greenGlaze', 417, 415)); re('B8', wide('copper', 417, 415)); re('B9', wide('redGlaze', 417, 415));
  const top = (pal, k) => { const o = wide(pal, 417, 415); return { ...o, bays: o.bays.map(q => ({ ...q, ...k })) }; };
  // sixth round: the low brick triangle of 3rd St NE. S1 on both halves in red brick, S2 on one half only in pale brick (it was green terracotta, dropped by Andrew on December 31, 2026: it looked cheap)
  const sq = { s: .012, fins: 0 }, tri = { ...sq, peak: 'low', ph: .98 }; re('S1', top('redBrick', tri)); { const o = top('pale', sq); o.bays[1] = { ...o.bays[1], ...tri }; re('S2', o); }
  // fifth round: bronze with a warm dark red brick, and two other ways to end the bay
  re('B10', wide('redBronze', 417, 415));
  re('Q1', top('redBronze', { peak: 'lantern', ph: 1.0 })); re('Q3', top('redBronze', { peak: 'twin', ph: 2.35, hi: 2 }));
  re('P1', top('bronze', { peak: 'fold', ph: 3.1 })); re('P2', top('paleBronze', { peak: 'gable', ph: 2.8 }));
  // version A on G St SE: the same shape in one modern skin, with larger windows
  const A = S.A, mod = pal => ({ ...RH.oA, pal, tr: [], wh: 2.2, sy: .4, doors: [{ x: .62, w: 1.12, no: 324, wood: 1, bells: 1, id: 41 }], cols: [{ x: .68, w: 1.0, skip: [0] }, { x: 2.32, w: .92 }], bays: [{ x: 3.72, w: 3.55, s: .62, pj: .92, two: 0, m: .16 }], dorm: [[.8, 1.9], [4.45, 2.1]], dh: 1.75 });
  for (const [id, pal] of [['A1', 'zinc'], ['A2', 'terra']]) S[id] = { ...A, b: [{ ...A.b[0], o: mod(pal) }] };
  // the same block with the two new roofs on two of the sixplexes
  const swap = (id, o) => { S[id + 'b'] = { ...S[id], b: [{ ...S[id].b[0], o: { ...S[id].b[0].o, bays: S[id].b[0].o.bays.map(q => ({ ...q, ...o })) } }] }; };
  swap('R3', { peak: 'twin', ph: 2.35, hi: 2 }); swap('R5', { peak: 'lantern', ph: 1.0 }); RH.row2 = RH.row.map(i => S[i + 'b'] ? i + 'b' : i);
  // the same block with the low brick triangle: both halves of the red one and one half of the pale one. Copper keeps a flat top: no metal triangles
  { const lowOn = (id, pal, on) => { const e = S[id], b0 = e.b[0]; S[id + 'c'] = { ...e, b: [{ ...b0, o: { ...b0.o, pal, bays: b0.o.bays.map((q, i) => ({ ...q, ...(on[i] ? tri : sq) })) } }] }; }; lowOn('R3', 'redBrick', [1, 1]); lowOn('R5', 'pale', [1, 0]); S.R1c = { ...S.R1, b: [{ ...S.R1.b[0], o: { ...S.R1.b[0].o, pal: 'copper' } }] }; RH.row3 = RH.row.map(i => S[i + 'c'] ? i + 'c' : i); }
  // final round: every roof on one block. Pointed: T1 sage with slate, T2 charcoal brick with red tile
  const TILE = '#664039', pt = { peak: 'point', ph: 2.75, fins: 0 }; re('T1', top('sage', pt)); re('T2', top('coal', { ...pt, tile: TILE }));
  { const alt = (id, f) => { S[id + 'd'] = { ...S[id], b: S[id].b.map((b, i) => ({ ...b, o: f(b.o, i) })) }; }, bay = (o, k) => ({ ...o, bays: o.bays.map(q => ({ ...q, ...k })) });
    alt('R1', o => ({ ...bay(o, { ...pt, tile: TILE }), pal: 'coal' })); alt('R2', (o, i) => i ? o : { ...bay(o, pt), pal: 'plum' }); S.R3d = S.R3c; S.R4d = S.R4; S.R5d = S.R5c;
    alt('R6', (o, i) => i === 0 ? bay(o, { ...pt, tile: TILE }) : i === 1 ? o : { ...o, pal: 'copper' }); alt('R7', o => ({ ...o, pal: 'redBronze' })); RH.final = RH.row.map(i => i + 'd'); }
  // Mix and match. RH.mix(finish, roof): 'point', 'low' (both halves), 'low1' (one half) or 'flat'. Brick and paint take any roof; metal and glazed bays stay flat.
  // buff, cool gray and near-black ('buff', 'gray', 'ink') were turned down or left out on December 31, 2026. So were four paints: 'sky', 'lemon', 'mustard', 'mint'. Their colors stay in draw.js
  const SOLID = ['coal', 'sage', 'redBrick', 'pale', 'butter', 'orange', 'rose', 'plumBrick', 'barnRed', 'burgundy', 'forest', 'blue', 'navy', 'pink', 'white'], RED = { coal: 1, butter: 1 };
  const roofed = (o, pal, roof) => { const c = RH.PAL[pal]; if (c.bay || ![1, 11].includes(c.wall.m)) roof = 'flat'; return { ...o, pal, bays: o.bays.map((q, i) => ({ ...q, cap: 0, ...(roof === 'point' ? { ...pt, tile: RED[pal] ? TILE : 0 } : roof === 'low' || (roof === 'low1' && i === o.bays.length - 1) ? tri : roof === 'low1' ? sq : {}) })) }; };
  Object.assign(RH, { slim, roofed, SOLID });   // for fill.js
  RH.mix = (pal, roof) => roofed(wide(pal, 417, 415), pal, roof);
  for (const p of SOLID) for (const r of ['point', 'low', 'low1', 'flat']) re('M-' + p + '-' + r, RH.mix(p, r));
  // The block again. Single-family rowhouses now fill their lots from side to side, so the row touches; the sixplexes keep their own width.
  const full = (pal, no, w, k, o) => { const r = slim(pal, no, w, k, o); if (!k) { const x = w - 1.68; r.cols = [r.cols[0], { x: (.55 + x) / 2, w: .95 }, { x, w: .95 }]; } return r; };
  const re2 = (id, pal, roof) => ({ ...S[id], b: [{ ...S[id].b[0], o: roofed(S[id].b[0].o, pal, roof) }] });
  S.R1e = re2('R1', 'orange', 'point');
  S.R2e = site(1400477, 1.7, 12.7, [[1.7, 5.5, 12.5, 1, roofed(slim('butter', 5355, 5.5, 1), 'butter', 'low'), 0, 0], [7.2, 5.5, 12.5, 1, slim('pink', 5353, 5.5, 0, { up: 2, door: { hood: 1 } }), 0, 0]]);
  S.R3e = re2('R3', 'sage', 'low');
  S.R4e = site(1400594, 26.2, 32.7, [[26.2, 6.5, 12.5, 1, full('navy', 5347, 6.5, 0, { door: { wood: 1 } }), 0, 0]]);
  S.R5e = re2('R5', 'barnRed', 'low1');
  S.R6e = site(1400682, 45.1, 63.6, [[45.1, 6.2, 12.5, 1, roofed(full('forest', 5341, 6.2, 1), 'forest', 'point'), 0, 0], [51.3, 6.1, 12.5, 1, full('white', 5339, 6.1, 0, { up: 2 }), 0, 0], [57.4, 6.2, 12.5, 1, full('plumBrick', 5337, 6.2, 1), 0, 0]]);
  S.R7e = re2('R7', 'copper', 'flat');
  RH.block = RH.row.map(i => i + 'e');
})(window);
