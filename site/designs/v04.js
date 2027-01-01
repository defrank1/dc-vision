// V04 Cedar bay, Round 9A.1. A narrow brick rowhouse with one cedar bay, drawn as a single piece from above the shop-high ground floor to the roof. Its cheeks are angled and its corners turned softly, like the
// bays along the rest of the street. Brick and bay share one slanted roofline. Every floor has the same window in the same place.
// No stacked boxes, no set-back metal top floor, the slanted roofline of Round 9A back.
(root => {
  const { Kit9, Mat9: M, Studies, S9 } = root, { mat, shade, arc } = Kit9;
  const pal = [
    // The shared dark bronze, on red or pale brick
    { n: 'Red brick, dark bronze', swatch: [87, 74, 64], wall: mat('#b06e59', 1), wood: mat('#574a40', M.render), rib: mat('#7a604a', M.satin), lining: mat('#b8976f', M.beam), frame: mat('#3f3832', M.satin), metal: mat('#3f3832', M.satin), stone: mat('#b3aca0', M.render), cap: mat('#b9b0a2', M.render), light: mat('#efe8da', M.render), door: mat('#a08050', M.satin), roof: mat('#574a40', M.seam) },
    { n: 'Pale brick, dark bronze', swatch: [122, 96, 74], wall: mat('#e6dccb', 1), wood: mat('#574a40', M.render), rib: mat('#7a604a', M.satin), lining: mat('#b8976f', M.beam), frame: mat('#3f3832', M.satin), metal: mat('#3f3832', M.satin), stone: mat('#b3aca0', M.render), cap: mat('#b9b0a2', M.render), light: mat('#efe8da', M.render), door: mat('#a08050', M.satin), roof: mat('#574a40', M.seam) },
    // the earlier cedar bay, kept as spare colors
    { n: 'Red brick, honey cedar', swatch: [176, 108, 88], wall: mat('#b06e59', 1), wood: mat('#dfb487', M.board), lining: mat('#dcb084', M.beam), frame: mat('#6b4a35', M.satin), metal: mat('#54443a', M.satin), stone: mat('#b3aca0', M.render), cap: mat('#b9b0a2', M.render), light: mat('#efe8da', M.render), door: mat('#3f6a5c', M.satin), roof: mat('#8a8378', M.seam) },
    { n: 'Pale brick, honey cedar', swatch: [222, 211, 192], wall: mat('#e6dccb', 1), wood: mat('#d9a877', M.board), lining: mat('#d9ab7c', M.beam), frame: mat('#6b4f3a', M.satin), metal: mat('#5b5046', M.satin), stone: mat('#b3aca0', M.render), cap: mat('#cfc7b8', M.render), light: mat('#efe8da', M.render), door: mat('#a8482c', M.satin), roof: mat('#9b9588', M.seam) }];
  Studies.add('V04', { name: '04 Cedar bay, revised', site: 'capitol-hill', rev: 'S04', pal, look: { room: 1, linen: 1, lamp: 1 }, note: 'Planning figure: 5 homes.', draw(G, c) {
    const { w, d, H, p, n } = c, b = .18, f = (H - .85 - b) / n, Y = i => b + i * f, T0 = H - 1.12, T1 = H - .06, tp = x => T0 + (T1 - T0) * x / w, wh = 2.05, sill = .42, bw = 3.66, bx = w - .42 - bw, pj = .9, ex = .42, ew = 1.72, sx = .63, sw = 1.3;
    const O = [{ x: ex, y: b, w: ew, h: 2.45, k: 'open', rev: 1.15, line: p.lining, sill: 0 }, { x: bx + .4, y: b + sill, w: bw - .8, h: 1.92, div: [.34, .67], fy: b, fh: 2.6 }]; for (let i = 1; i < n; i++) O.push({ x: sx, y: Y(i) + sill, w: sw, h: i === n - 1 ? Math.min(wh, tp(sx) - .32 - Y(i) - sill) : wh, fy: Y(i), fh: f - .28 });
    G.wall(w, 0, [[0, 0], [w, 0], [w, tp(w)], [0, tp(0)]], O, p.wall, .32, p.frame, { line: p.lining }); S9.entry(G, ex, ex + ew, b, 2.45, 1.15, p, { no: c.no ?? '1112' });
    // the bay, one skin of upright boards: angled cheek, soft corner, broad front, soft corner, angled cheek
    const ct = .52, th = Math.atan2(pj, ct), r = .42, t = r * Math.tan(th / 2), deg = th * 180 / Math.PI, k = G.F ? 18 : 8, xl = bx + ct, xr = bx + bw - ct, L = arc(xl + t, pj - r, r, 90 + deg, 90, k), Rr = arc(xr - t, pj - r, r, 90, 90 - deg, k), pts = [[bx, 0], ...L, ...Rr, [bx + bw, 0]], R = G.run(pts), y0 = Y(1) - .32, top = s => tp(R.at(s).x), a1 = R.L[1], a2 = R.L[1 + k], a3 = R.L[2 + k], a4 = R.L[2 + 2 * k];
    for (const [s0, s1] of [[a1, a2], [a3, a4]]) R.strip(s0, s1, y0, top, 0, p.wood);
    for (const [q, front] of [[0, 0], [1 + k, 1], [2 + 2 * k, 0]]) { const S = R.seg(q), l = S.len, A = tp(pts[q][0]), E = tp(pts[q + 1][0]), Q = []; for (let i = 1; i < n; i++) { const h = Math.min(wh, Math.min(A, E) - .32 - Y(i) - sill), m = front ? .09 : .16; Q.push({ x: m, y: Y(i) + sill, w: l - 2 * m, h, div: front ? [.5] : [], fy: Y(i), fh: f - .28, rw: 4.2 }); } S.wall(l, 0, [[0, y0], [l, y0], [l, E], [0, A]], Q, p.wood, .14, p.frame, { line: p.lining, lipz: .03 }); if (p.rib) S9.finned(S, .015, l - .015, y0, x => A + (E - A) * x / l - .03, Q, p.rib, { pitch: .15 }); }
    if (p.rib) for (const [s0, s1] of [[a1, a2], [a3, a4]]) { const m = Math.max(2, Math.round((s1 - s0) / .13)); for (let i = 0; i <= m; i++) { const s = s0 + (s1 - s0) * i / m, e = i === 0 || i === m; const q = R.at(s), l = Math.hypot(q.nx, q.nz), nx = q.nx / l, nz = q.nz / l; G.sub((x, y, z) => [q.x + nz * x + nx * z, y, q.z - nx * x + nz * z]).box(-.028, .028, y0, tp(q.x) - .03, .002, e ? .15 : .07, p.rib, 'y', 'tu'); } }
    G.lid(pts, y0, p.lining); R.strip(0, R.len, y0 - .015, y0 + .05, .012, p.metal, 'x'); for (const x of [1.0, bw - 1.0]) G.lamp(bx + x, y0 - .005, .5, .06);
    // one slanted roof over brick and bay, with a thin edge that follows both
    G.lid(pts, x => tp(x) + .05, p.roof, 'x'); R.ledge(0, R.len, s => top(s) - .03, s => top(s) + .06, -.02, p.rib ? .17 : .035, p.metal, { ends: 1 }); for (const [u, v] of [[0, bx], [bx + bw, w]]) { G.q([u, tp(u) - .03, .035], [v, tp(v) - .03, .035], [v, tp(v) + .06, .035], [u, tp(u) + .06, .035], p.metal); G.q([u, tp(u) + .06, .035], [v, tp(v) + .06, .035], [v, tp(v) + .06, -.02], [u, tp(u) + .06, -.02], p.metal); }
    G.q([0, T0 + .05, 0], [w, T1 + .05, 0], [w, T1 + .05, -d], [0, T0 + .05, -d], p.roof, [0, 0, 0, w, d, w, d, 0]);
    G.q([0, 0, -d], [0, 0, 0], [0, T0, 0], [0, T0, -d], p.wall, [0, 0, d, 0, d, T0, 0, T0]); G.q([w, 0, 0], [w, 0, -d], [w, T1, -d], [w, T1, 0], p.wall, [0, 0, d, 0, d, T1, 0, T1]);
    S9.rear(G, 0, w, d, [[0, T1], [w, T0]], Y, n, p, { bays: [[.5, 2.7], [w - 2.4, 1.7]] });
    S9.row(G, c, p, ex + ew / 2, { path: 1.5, yd: b, reach: 1.0, clear: () => .32 }); c.out.bay = [bx, bx + bw, pj]; c.report = { homes: 5 };
  } });
})(window);
