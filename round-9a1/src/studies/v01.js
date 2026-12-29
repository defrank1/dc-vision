// V01 Garden villa, Round 9A.1. A pale timber house on three floors. Three-sided porches with solid balcony bands, like a pair of rowhouse bays, either side of a plain glass stair; the top floor steps back
// behind planted terraces, one under a pergola. Boards stand upright on the walls and lie flat on the bands, so one material does all the work.
(root => {
  const { Kit9, Mat9, Studies, V9 } = root;
  const { mat, shade, arc } = Kit9, M = Mat9;
  const pal = [
    { n: 'Pale larch, straw awnings', swatch: [214, 190, 152], wall: mat('#dccbb1', M.board), band: mat('#e5d8c1', M.board), beam: mat('#dcc8a8', M.beam), slat: mat('#dfcdaf', M.beam), frame: mat('#9c7146', M.beam), lining: mat('#cfa772', M.beam), pale: mat('#eee6d8', M.render), metal: mat('#7a6a52', M.satin), stone: mat('#bcb5a7', M.render), deck: mat('#b9a486', M.beam), awning: '#dfc27c', door: mat('#4d6a57', M.satin), roof: mat('#a9aa9e', M.render) },
    { n: 'Silvered cedar, ochre awnings', swatch: [172, 167, 156], wall: mat('#b5afa2', M.board), band: mat('#c0bbae', M.board), beam: mat('#b9b1a1', M.beam), slat: mat('#a9a294', M.beam), frame: mat('#86603d', M.beam), lining: mat('#c49a66', M.beam), pale: mat('#ebe5da', M.render), metal: mat('#4b4a47', M.satin), stone: mat('#aeaaa1', M.render), deck: mat('#a39a89', M.beam), awning: '#c79a5c', door: mat('#8a4b34', M.satin), roof: mat('#a2a49d', M.render) }];
  Studies.add('V01', { name: '01 Garden villa, revised', site: 'chevy-chase', rev: 'S01', pal, look: { room: 1, linen: 1, lamp: 1 }, note: 'Planning figure: 6 homes. These plans: 6, mostly one bedroom and a study.', draw(G, c) {
    const { d, H, p, n } = c, B = G.B, x0 = (c.w - 10.2) / 2, x1 = x0 + 10.2, mid = c.w / 2, tw = 2.3, t0 = mid - tw / 2, t1 = mid + tw / 2, b = .22, f = 3.27, Y = i => b + i * f, D = 2.3, roof = Y(n), par = roof + .34, flat3 = (root.BAYS || 'round') === 'flat', CO = flat3 ? 1.0 : 1.9, CI = flat3 ? 1.0 : .5, PX = flat3 ? 1.06 : .82, PZ = flat3 ? -.15 : -.80, tt = roof - .04, TZ = .6, BK = D + .58, F0 = { fh: f - .32 };
    p.awn = mat(p.awning, M.render); p.flat = [1, .955, 1.03].map(k => shade(Kit9.as(p.band, M.beam), k)); c.door = mid; c.reach = .95; c.out.porch = [x0, x1, .3];
    const awn = (Z, a, e, y, z, out, drop) => V9.awning(Z, a, e, y, z, out, drop, p.awning, p.metal);
    const W = G.sub((x, y, z) => [x, y, z - D]);

    // --- the house behind the porches: upright boards, tall doors in warm frames
    for (const [a, e, s] of [[x0, t0, 0], [t1, x1, 1]]) { const L = e - a, Z = W.sub((x, y, z) => [a + x, y, z]), O = []; for (let i = 0; i < n; i++) { const o = { fy: Y(i), ...F0, sill: 0, y: Y(i) + .015, h: 2.5 }; O.push({ ...o, x: s ? .32 : L - .32 - 2.7, w: 2.7, div: [1 / 3, 2 / 3], pull: .36, rx: .1, rw: L - .2 }); }
      Z.wall(L, b, roof, O, p.wall, .15, p.frame, { line: p.lining }); if (G.F) for (let i = 0; i < n; i++) { const x = s ? L - .5 : .38; G.box(a + x, a + x + .1, Y(i) + 2.02, Y(i) + 2.24, -D, -D + .09, p.metal); G.lamp(a + x + .05, Y(i) + 2.02, -D + .05, .035); } }

    // --- balcony bands: flat boards, solid to .66 m, a thin rail above, one generous rounded corner each
    const half9 = m => { const e = G.F ? 1 : .6, q = (cx, cz, r, a, b) => arc(cx, cz, r, a, b, Math.round((r > 1 ? 36 : 18) * e)); return flat3 ? [[x0, -D], [x0, -CO], [x0 + CO, 0], [t0 - CI, 0], [t0, -CI], [t0, -D]] : [[x0, -D], ...q(x0 + CO, -CO, CO, 180, 90), ...q(t0 - CI, -CI, CI, 90, 0), [t0, -D]]; };
    const plans = [half9(), half9().map(q => [x0 + x1 - q[0], q[1]]).reverse()], porches = [];
    plans.forEach((P, s) => { const E = G.run(P), wallSide = s ? [x1, -D] : [x0, -D], out = P;
      for (let i = 0; i < n; i++) { const y = Y(i); G.lid(out, y, p.deck, 'z'); if (!i) { E.strip(0, E.len, 0, y, 0, p.stone, 'x'); continue; }
        const lo = y - .26, hi = y + .50; G.lid(out, lo + .03, p.lining, 'z'); if (G.F) { E.strip(0, E.len, lo, hi, .002, shade(p.band, .66), 'x'); for (let k = 0; k < 5; k++) { const h6 = (hi - lo - .03) / 5, u = lo + k * h6; E.ledge(0, E.len, u + .006, u + h6 - .006, .002, .024, p.flat[k * 5 % 3], { bot: shade(p.band, .7) }); } } else E.strip(0, E.len, lo, hi, .02, p.band, 'x'); E.flat(0, E.len, hi, -.10, .045, p.beam); E.strip(0, E.len, hi - .03, hi, .045, p.beam, 'x'); E.flat(0, E.len, lo, -.06, .02, p.beam); E.strip(0, E.len, lo, lo + .035, -.06, p.beam, 'x');
        if (B.far9) continue; { const Q = P.map(q => q).reverse(), I = G.run(Q); I.strip(0, I.len, y, hi, .10, p.band, 'x'); }
        // a planting trough inside the band, along the front and round the corner
        const l0 = s ? 1.2 : 1.05, l1 = s ? E.len - 1.05 : E.len - 1.2, iz = -.42; { const c9 = [l0, ...E.L.filter(l => l > l0 + .01 && l < l1 - .01), l1].map(l => { const q = E.at(l); return [q.x + q.nx * iz, q.z + q.nz * iz]; }).reverse(), I = G.run(c9); I.strip(0, I.len, y, hi - .02, 0, p.beam, 'x'); } E.flat(l0, l1, hi - .09, iz, -.10, mat('#4b4032')); for (const l of [l0, l1]) E.box(l - .015, l + .015, y, hi - .02, iz, -.10, p.beam, 'x');
        porches.push({ run: E, s0: l0, s1: l1, y: hi - .09, z0: iz, z1: -.10, floor: i, side: s });
        // three thin rods and small uprights complete the guard
        for (const k of G.F ? [.18, .36, .555] : [.36, .555]) { const t = k > .5 ? .013 : .005; E.strip(0, E.len, hi + k - t, hi + k + t, -.02 + t, p.metal, 'x'); E.flat(0, E.len, hi + k + t, -.02 - t, -.02 + t, p.metal); if (G.F) E.flat(0, E.len, hi + k - t, -.02 - t, -.02 + t, p.metal); } const np = Math.round(E.len / 1.15); for (let k = 0; k <= np; k++) { const l = .02 + (E.len - .04) * k / np; E.box(l - .007, l + .007, hi, hi + .555, -.035, -.005, p.metal); } }
      // round: one slim post near the corner carries both balconies. Three-sided: a post at every fold, and a corner board on each band, so the faces read as faces
      if (flat3) { P.slice(1, -1).forEach(([px, pz], k) => { const L = E.L[k + 1], q = E.at(L), X = q.x - q.nx * .10, Z_ = q.z - q.nz * .10; for (let i = 0; i < 2; i++) G.box(X - .075, X + .075, Y(i) + (i ? .5 : 0), Y(i + 1) - .23, Z_ - .075, Z_ + .075, p.beam); for (let i = 1; i < n; i++) { E.strip(L - .085, L + .085, Y(i) - .27, Y(i) + .505, .045, p.beam); } }); }
      else { const px = s ? x1 - .82 : x0 + .82; for (let i = 0; i < 2; i++) G.box(px - .05, px + .05, Y(i), Y(i + 1) - .23, -.87, -.77, p.beam); } });

    // sliding slat screens, left where each home wants them; cloth lowered on the sunny afternoons
    const scr = [[0, t0 - 1.32, 1.25], [1, x0 + 1.75, 1.2], [1, t1 + .06, 1.2], [0, x1 - 3.0, 1.2]]; for (const [i, x, l] of scr) G.screen(x, x + l, Y(i) + .03, Y(i + 1) - .30, -.50, p.slat, { frame: p.beam, pitch: .085, w: .032, d: .05 }); if (G.F) for (let i = 0; i < 2; i++) for (const [a, e] of [[x0 + 1.2, t0], [t1, x1 - 1.2]]) G.box(a, e, Y(i + 1) - .29, Y(i + 1) - .23, -.57, -.48, p.metal, 'x');
    awn(G, x0 + 1.55, t0 - CI, Y(2) - .29, -.02, .50, .34); awn(G, t1 + CI, x1 - 1.55, Y(1) - .29, -.02, .50, .34); awn(W, x0 + .75, t0 - .25, Y(2) + 2.86, .02, 1.35, .44);

    // --- pergola over the south terrace, its rafters cut to the curve of the balcony
    { const y = Y(2) + 2.74, a = t1 + .05, zc = x => { const e = CO - (x1 - x); return e <= 0 ? -.32 : flat3 ? -.32 - e : -.32 - CO + Math.sqrt(Math.max(0, CO * CO - e * e)); }, k = G.F ? 11 : 5; for (let i = 0; i <= k; i++) { const x = a + .06 + (x1 - .35 - a) * i / k, z = zc(x); G.box(x - .025, x + .025, y, y + .15, -D, z, p.slat, 'z'); } { const bz = flat3 ? -.4 : PZ; G.box(a, x1 - PX + .1, y - .14, y, bz - .04, bz + .04, p.beam, 'x'); G.box(x1 - PX - .045, x1 - PX + .045, Y(2), y, bz - .045, bz + .045, p.beam); } c.pergola = { x0: a, x1: x1 - .4, y, z0: -D, z1: -.4, post: [x1 - PX, flat3 ? -.4 : PZ] }; }

    // --- roof: a quiet edge in the same flat boards, with grasses behind it
    const zr = -D + .55, RP = [[x0 - .04, -d - .04], [x0 - .04, zr], [x1 + .04, zr], [x1 + .04, -d - .04]]; G.lid(RP, par - .12, p.roof); G.lid([[x0, -D], [x0, zr], [t0, zr], [t0, -D]], roof - .1, p.lining, 'z'); G.lid([[t1, -D], [t1, zr], [x1, zr], [x1, -D]], roof - .1, p.lining, 'z');
    G.lid([[t0, -D], [t0, zr], [t1, zr], [t1, -D]], roof - .1, p.lining, 'z');
    for (const [a, e] of [[x0 - .04, x1 + .04]]) { G.q([a, roof - .1, zr], [e, roof - .1, zr], [e, par, zr], [a, par, zr], p.band, [roof - .1, a, roof - .1, e, par, e, par, a]); G.box(a, e, par, par + .03, zr - .16, zr + .025, p.metal, 'x'); }

    // --- the stair: plain glass in timber frames, set back between the porches and behind the building restriction line, with the shared door at its foot
    (G => { const zg = TZ - .22, zb = -5.3, base = 2.62, r = .32, dz = -.75;
      for (const [x, s] of [[t0, -1], [t1, 1]]) { const Z = G.sub(s < 0 ? (u, y, z) => [x - z, y, -5.4 + u] : (u, y, z) => [x + z, y, TZ - r - u]), L = TZ - r + 5.4; Z.q([0, 0, 0], [L, 0, 0], [L, tt, 0], [0, tt, 0], p.wall); }
      const front = [[t0, TZ - r], ...arc(t0 + r, TZ - r, r, 180, 90, 12).slice(1), ...arc(t1 - r, TZ - r, r, 90, 0, 12)], T = G.run(front, 1); G.box(t0, t1, tt - .42, tt, TZ - .3, TZ + .015, p.flat[0], 'x'); T.strip(0, T.len, base - .12, base + .16, .015, p.band, 'x'); T.flat(0, T.len, tt, -.3, .03, p.metal); T.flat(0, T.len, base - .12, -.3, .015, p.lining);
      G.lid([[t0, -5.4], ...front, [t1, -5.4]], tt - .1, p.roof); const q0 = r * .75, q1 = T.len - r * .75; for (const [a, e] of [[0, q0], [q1, T.len]]) T.strip(a, e, 0, base - .1, 0, p.wall);
      // glass and floor edges
      const gx0 = t0 + .16, gx1 = t1 - .16; G.lid([[gx0, zb], [gx0, zg], [gx1, zg], [gx1, zb]], base, p.pale); const pale = p.pale; G.q([gx0, b, zb], [gx1, b, zb], [gx1, tt, zb], [gx0, tt, zb], pale); G.q([gx0, b, zg], [gx0, b, zb], [gx0, tt - .1, zb], [gx0, tt - .1, zg], shade(p.lining, 1.0), [0, 0, 5, 0, 5, 9, 0, 9]); G.q([gx1, b, zb], [gx1, b, zg], [gx1, tt - .1, zg], [gx1, tt - .1, zb], pale);
      { const lo = base + .16, hi = tt - .42, z0 = TZ - .16; for (const [a, e] of [[0, q0], [q1, T.len]]) T.strip(a, e, lo, hi, 0, p.wall); const L = t0 + r * .75, Rr = t1 - r * .75;
        for (let k = 0; k <= 3; k++) { const x = L + (Rr - L) * k / 3; G.box(x - .03, x + .03, lo, hi, z0, TZ - .02, p.frame); } for (const y of [Y(1) + 1.05, Y(2) + 1.05, hi - .06]) G.box(L, Rr, y - .025, y + .025, z0, TZ - .03, p.frame, 'x'); for (const y of [Y(1), Y(2)]) if (y < hi) G.box(L, Rr, y - .26, y + .06, z0 - .04, TZ + .01, p.flat[0], 'x'); }
      for (const x of [gx0 - .05, gx1 + .01]) G.box(x, x + .04, base + .16, tt - .4, zg - .03, zg + .02, p.metal);
      for (const y of [Y(1) - .2, Y(2) - .2]) G.box(gx0, gx1, y, y + .22, zg - .02, zg + .04, p.metal, 'x');
      // floor landings are at the front, in the light, with each home's door on them; the turn is at the back, clear of the entrance
      const zl = -1.75, zh = zb + 1.15, wd = (gx1 - gx0) / 2 - .05; for (let i = 0; i < n; i++) { const yy = Y(i), hh = Math.min(tt - .15, yy + f - .2); if (i) { G.box(gx0, gx1, yy - .2, yy, zl, zg - .03, p.beam, 'x'); G.rail([gx0 + .04, zg - .12], [gx1 - .04, zg - .12], yy, p.metal, 1.05, { nopost: 1 }); for (const [x, s] of [[gx0, 1], [gx1, -1]]) { const z0 = zl + .2, X = x + s * .02; G.q([X, yy, s > 0 ? z0 + .95 : z0], [X, yy, s > 0 ? z0 : z0 + .95], [X, yy + 2.1, s > 0 ? z0 : z0 + .95], [X, yy + 2.1, s > 0 ? z0 + .95 : z0], p.door); } }
        G.lamp(mid, hh, -.6, .16); G.lamp(mid, hh, zl - 1.4, .12); if (i === n - 1) break; const m = yy + f / 2; G.flight(gx0, wd, yy, m, zl, zh, p.beam); G.box(gx0, gx1, m - .18, m, zb, zh, p.beam, 'x'); G.flight(gx1 - wd, wd, m, Y(i + 1), zh, zl, p.beam); }
      // shared entrance: a timber-lined recess at garden level, door and side light, seat, letterboxes and number
      for (const [x, s] of [[t0 + r * .75, 1], [t1 - r * .75, -1]]) G.q([x, 0, s > 0 ? TZ : dz], [x, 0, s > 0 ? dz : TZ], [x, base, s > 0 ? dz : TZ], [x, base, s > 0 ? TZ : dz], p.lining, [0, 0, 1.3, 0, 1.3, 2.6, 0, 2.6]); const ex0 = t0 + r * .75, ex1 = t1 - r * .75; G.q([ex0, base - .1, dz], [ex1, base - .1, dz], [ex1, base - .1, TZ], [ex0, base - .1, TZ], p.lining, [dz, ex0, dz, ex1, TZ, ex1, TZ, ex0]); G.box(ex0, ex1, 0, b, dz, TZ + .1, p.stone, 'x');
      const dx = ex0 + .66, dw = 1.06; G.win(ex0, b, .62, base - b - .1, dz, p.frame, { fy: b, fh: 3, rw: 2.6, id: 40 }); G.box(dx - .05, dx, b, base - .1, dz - .02, dz + .1, p.frame); G.box(dx, dx + dw, b + .01, 2.32, dz, dz + .055, p.door); G.win(dx, 2.34, dw, base - .1 - 2.34, dz, p.frame, { fy: b, fh: 3 }); if (G.F) { G.win(dx + .16, b + .5, .26, 1.45, dz + .03, p.door, { fy: b, fh: 3, t: .02, p: .03 }); G.box(dx + dw - .14, dx + dw - .105, b + .75, b + 1.45, dz + .1, dz + .135, p.frame); for (const y of [.8, 1.38]) G.box(dx + dw - .135, dx + dw - .11, b + y, b + y + .03, dz + .05, dz + .1, p.metal);
        for (let i = 0; i < 6; i++) { const y = 1.02 + (i % 3) * .19, z = .02 + (i / 3 | 0) * .30 - .32; G.box(ex1 - .06, ex1 - .0, y, y + .17, z, z + .28, p.metal, 'x'); } G.box(ex1 - .36, ex1, .50, .555, -.42, .42, p.beam, 'z'); G.box(ex1 - .30, ex1 - .02, b, .50, -.36, -.30, p.beam); G.box(ex1 - .30, ex1 - .02, b, .50, .30, .36, p.beam); }
      const CP = [[ex0 - .1, TZ - .1], [ex0 - .1, TZ + .55], ...arc(ex0 + .2, TZ + .55, .3, 180, 90, flat3 ? 1 : 10), ...arc(ex1 - .2, TZ + .55, .3, 90, 0, flat3 ? 1 : 10), [ex1 + .1, TZ - .1]], C = G.run(CP, 1); G.lid(CP, base - .10, p.lining, 'z'); G.lid(CP, base + .015, p.metal); C.strip(0, C.len, base - .11, base + .02, .01, p.metal, 'x'); for (const x of [mid - .5, mid + .5]) G.lamp(x, base - .1, TZ + .1, .05);
      V9.text(G, '5435', dx + .5, b + 1.62, dz + .058, .15, p.pale); })(G.sub((x, y, z) => [x, y, z - BK]));
    G.box(t0, t1, 0, b, TZ - BK, .1, p.stone, 'x');

    // --- sides: the same boards, floors marked by flat ones, narrow tall windows with a few small awnings on the south
    for (const s of [-1, 1]) { const Z = G.sub(s < 0 ? (x, y, z) => [x0 - z, y, -d + x] : (x, y, z) => [x1 + z, y, -D - x]), L = d - D, X = (u, ww) => s < 0 ? L - u - ww : u, q = []; for (let i = 0; i < n; i++) { const F = { fy: Y(i), ...F0, h: 2.06, y: Y(i) + .52, w: .92 }; for (const u of [1.3, 6.2, 11.3, 16.9]) q.push({ ...F, x: X(u + (i === 1 ? .5 : 0), .92), y9: i, div: [] }); }
      Z.wall(L, 0, roof, q, p.wall, .14, p.frame, { line: p.lining, lip: .03 }); for (let i = 1; i <= n; i++) { const lo = Y(i) - .30, hi = i === n ? par : Y(i) + .16; Z.box(0, L, lo, hi, -.02, .035, p.flat[0], 'x'); Z.box(-.02, L + .02, hi, hi + .022, -.02, .055, i === n ? p.metal : p.beam, 'x'); } Z.box(0, L, 0, b + .06, -.02, .03, p.stone, 'x');
      if (s > 0) for (const k of [0, 1, 4, 8, 9]) { const o = q[k]; if (o) awn(Z, o.x - .06, o.x + o.w + .06, o.y + o.h + .02, .01, .44, .30); } }
    // --- garden side
    { const Z = G.sub((x, y, z) => [x1 - x, y, -d - z]), L = x1 - x0, q = []; for (let i = 0; i < n; i++) { for (const x of [.6, L - .6 - 2.7]) q.push({ x, y: Y(i) + .015, w: 2.7, h: 2.4, div: [1 / 3, 2 / 3], fy: Y(i), ...F0, sill: 0 }); q.push({ x: L / 2 - .46, y: Y(i) + .52, w: .92, h: 2.06, fy: Y(i), ...F0 }); } Z.wall(L, 0, roof, q, p.wall, .15, p.frame, { line: p.lining }); for (let i = 1; i <= n; i++) Z.box(0, L, Y(i) - .30, i === n ? par : Y(i) + .16, -.02, .035, p.flat[0], 'x');
      for (let i = 1; i < n; i++) for (const x of [.4, L - .4 - 3.1]) { Z.box(x, x + 3.1, Y(i) - .2, Y(i), 0, 1.5, p.lining, 'x'); for (const [a, e] of [[[x, 1.47], [x + 3.1, 1.47]], [[x + .02, .02], [x + .02, 1.47]], [[x + 3.08, .02], [x + 3.08, 1.47]]]) Z.rail(a, e, Y(i), p.metal, 1.05); } }

    // a life lived out here, kept to a few things
    G.chair(x0 + 1.5, Y(1), -1.35, .5, p.slat); G.table(x0 + 2.2, Y(1), -1.3, .28, p.pale); G.chair(x1 - 1.5, Y(2), -1.45, -.5, p.slat); G.chair(x1 - 2.5, Y(2), -1.4, .5, p.slat); G.table(x1 - 2.0, Y(2), -1.15, .3, p.pale); G.chair(t0 - 1.2, Y(0), -1.4, .3, p.slat); G.chair(x1 - 1.6, Y(0), -1.4, -.4, p.slat);
    c.report = { homes: 6, lost: 0 };
    if (root.Land && root.Land.villa) root.Land.villa(G, c, { p, x0, x1, door: [mid, 0], path: 1.5, y: b, floor: b, terraces: [[x0, t0, -D, 0], [t1, x1, -D, 0]], beds: [[x0, t0 - .1, .05, 2.4], [t1 + .1, x1, .05, 2.4]], porches, pergola: c.pergola, roof: { y: par - .12, x0, x1, z0: -d, z1: zr } });
  } });
})(window);
