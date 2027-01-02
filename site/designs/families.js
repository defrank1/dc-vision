// Work in progress on a development branch (January 2027). Not released.
// Adaptable versions of designs 06 to 10 and a narrow main street family, laid out by rule on whatever outline the engine hands over. The approved files in site/designs are not changed:
// this reads their palettes and shared parts. A picture only: height, floors, homes and shop area are the engine's.
//   compose:  merge the outline into faces -> street faces get the family's modules, party walls stay blank, other faces get the plain garden front
//             -> corners between two street faces are rounded (08, 10) or solid (06, 07, 09) -> courts cut into the main face (07, 09) -> roof.
(root => {
  const { Kit9, Mat9: M, V9, L9, Studies } = root, { mat, shade } = Kit9, D = Studies.D;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const modules = (L, target, min, max) => { let n = Math.max(1, Math.round(L / target)); while (n > 1 && L / n < min) n--; while (L / n > max) n++; return { n, m: L / n }; };
  const at = (F, x, z) => [F.a[0] + F.t[0] * x - F.t[1] * z, F.a[1] + F.t[1] * x + F.t[0] * z];

  // ---------- shared ground floor: shops in every module, one shared door in the middle of the main face ----------
  const ground = (Z, x0, x1, i, n, c, p, o = {}) => {
    const h = 3.35, head = c.y(1) - .35, set = o.set ?? .7, T = Z.sub((x, v, z) => [x, v + .05, z - set]), home = c.main && i === (n >> 1);
    Z.q([x0, head, -set], [x1, head, -set], [x1, head, 0], [x0, head, 0], p.wood);
    for (const x of [x0, x1 - .35]) Z.box(x, x + .35, 0, head, -set - .1, -.02, o.pier || p.stone, 'y', 't');
    if (x1 - x0 < 1.6) return;
    if (home || !c.shops) {
      if (home) { V9.lobby(T, x0 + .4, x1 - .4, head - .05, p, { d: .9, id: 252 }); c.ways.push([...at(c.F, (x0 + x1) / 2, -set), 2.2, 'home']); }
      else { T.wall(x1 - x0, 0, head, [{ x: x0 + .8, y: .9, w: x1 - x0 - 1.6, h: head - 1.5, div: [.33, .67], fy: .1, fh: head - .2 }].map(q => ({ ...q, x: q.x - x0 })), o.pier || p.stone, .15, p.bronze); }
    } else L9.shop(T, c, x0 + .38, x1 - .38, h - .05, head - .05, c.shopNo++, { ...p, kick: p.kick || p.stone }, c.shopList);
  };
  // residential ground floor: a wall with tall windows, for families that have no porch of their own
  const homesGround = (Z, x0, x1, c, p, wall, i, n) => {
    const w = x1 - x0, home = c.main && i === (n >> 1), y1 = c.y(1) - .3, S = Z.sub((x, v, z) => [x0 + x, v, z]);
    if (home) { Z.box(x0, x0 + .5, 0, y1, -.9, 0, wall); Z.box(x1 - .5, x1, 0, y1, -.9, 0, wall); const T = Z.sub((x, v, z) => [x, v + .05, z - .15]); V9.lobby(T, x0 + .5, x1 - .5, y1 - .05, p, { d: .9, id: 252 }); c.ways.push([...at(c.F, (x0 + x1) / 2, -.15), 2.2, 'home']); return; }
    const k = Math.max(1, Math.round(w / 3)), s = w / k, O = [...Array(k)].map((_, j) => ({ x: j * s + (s - 1.5) / 2, y: 1.0, w: 1.5, h: Math.min(2.0, y1 - 1.35), div: [.5], fy: .2, fh: y1 - .3 })); S.wall(w, 0, y1, O, wall, .18, p.bronze); S.box(0, w, 0, .45, -.02, .05, p.stone, 'x');
  };
  const floorY = (c, i) => i ? c.g + (i - 1) * c.f : .2;

  // ---------- 06 The Shelf: one porch per home, tall posts, slats between homes, one deep eave ----------
  const shelf = {
    pal: () => D.V06.pal, target: 8.0, min: 5.6, max: 10.2,
    face(Z, x0, x1, c, p) {
      const { n, m } = modules(x1 - x0, this.target, this.min, this.max), Dp = c.dp, W = Z.sub((x, v, z) => [x, v, z - Dp]), H = c.H, pw = .17, top = i => i === c.n - 1 ? H - .42 : floorY(c, i + 1) - .24, g = c.g;
      for (let k = 0; k < n; k++) {
        const X = x0 + k * m + .1, E = x0 + (k + 1) * m - .1, w = E - X, flip = k % 2;
        for (let i = 1; i < c.n; i++) { const y = floorY(c, i), S = W.sub((x, v, z) => [X - .1 + x, v, z]), F = { y: y + .03, h: Math.min(2.32, top(i) - y - .1), fy: y, fh: top(i) - y, sill: 0 }, mm = w + .2,
          O = mm > 6.6 ? [{ ...F, x: flip ? mm - .45 - 3.5 : .45, w: 3.5, div: [.333, .667], rw: 4.4 }, { ...F, x: flip ? .5 : mm - .5 - 1.75, w: 1.75, div: [.5], rw: 3.2 }] : [{ ...F, x: .45, w: mm - .9, div: mm > 4.4 ? [.333, .667] : [.5], rw: mm }];
          S.wall(mm, y - .24, top(i), O.sort((a, b) => a.x - b.x), p.wood, .1, p.bronze);
          Z.box(X, E, y - .2, y, -.16, -.07, p.slab, 'x'); Z.q([X, y, -.1], [E, y, -.1], [E, y, -Dp], [X, y, -Dp], p.deck); Z.q([X, y - .2, -Dp], [E, y - .2, -Dp], [E, y - .2, -.1], [X, y - .2, -.1], p.beam);
          for (const x of [X + .06, E - .06]) L9.fin(Z, x, y + .05, top(i), -Dp + .02, -.26, p.slat);
          const mx = (X + E) / 2; for (const [a, e] of w > 6.2 ? [[X + pw, mx - pw / 2], [mx + pw / 2, E - pw]] : [[X + pw, E - pw]]) L9.rail(Z, a, e, y, -.11, p.bronze, p.hand);
          if ((i * 2 + k) % 3 === 0 && w > 4.6) { const a = flip ? X + pw + .05 : E - pw - 1.6; Z.screen(a, a + 1.55, y + .04, top(i) - .02, -.17, p.slat, { dir: 'x', pitch: .105, w: .062, d: .03 }); }
          if (Z.F && (i + k) % 2) { Z.chair(X + w * .35, y, -Dp * .55, .5, p.hand); Z.table(X + w * .35 + .7, y, -Dp * .5, .28, p.light); }
          if ((i + k) % 2 === 0 && root.Land && w > 3.5) { const a = X + .3, e = a + Math.min(2.6, w - .6); Z.box(a, e, y + .02, y + .34, -.52, -.2, p.slab, 'x', 't'); for (let x = a + .15; x < e - .1; x += .26) root.Land.put(Z, ['sedge', 'geranium', 'feather', 'catmint'][(x * 1.7 + i | 0) % 4], x, y + .3, -.36, .95); } }
        for (const x of w > 6.2 ? [X, (X + E) / 2 - pw / 2, E - pw] : [X, E - pw]) Z.box(x, x + pw, 0, H - .3, -.24, 0, p.frame);
        if (c.shops || c.main && k === (n >> 1)) ground(Z, X + pw, E - pw, k, n, c, p, { set: Dp * .6 });
        else { const S = W.sub((x, v, z) => [X + x, v, z]); S.wall(w, 0, c.y(1) - .24, [{ x: .5, y: .25, w: w - 1, h: Math.min(2.4, c.y(1) - .8), div: [.34, .67], fy: .2, fh: c.y(1) - .4, sill: 0 }], p.wood, .1, p.bronze); Z.q([X, .2, 0], [E, .2, 0], [E, .2, -Dp], [X, .2, -Dp], p.stone); if (root.Land) for (let x = X + .6; x < E - .4; x += .8) root.Land.bush(Z, x, .18, -.35, .4, .8, root.Land.plants[['viburnum', 'inkberry', 'bay'][(x | 0) % 3]]); }
      }
      // the eave over all of it: rafters carried past the posts
      const o = c.over, y = H - .42; W.box(x0, x1, y - .02, H - .06, -.12, 0, p.wood); Z.box(x0, x1, y, y + .2, -.2, -.05, p.frame, 'x'); const r = Math.round((x1 - x0) / (Z.F ? .62 : 2)); for (let i = 0; i <= r; i++) { const x = x0 + .04 + (x1 - x0 - .08) * i / r; Z.box(x - .035, x + .035, H - .24, H - .06, -Dp, o - .05, p.beam, 'z'); } Z.box(x0, x1, H - .06, H + .04, -Dp - .5, o, p.roof, 'x', 'u'); Z.q([x0, H - .06, -Dp], [x1, H - .06, -Dp], [x1, H - .06, o], [x0, H - .06, o], p.beam);
    },
    // where two porched faces meet: a solid timber corner with windows, so neither porch runs into the other
    corner(Z, x0, x1, c, p) { const w = x1 - x0; Z.sub((x, v, z) => [x0 + x, v, z]).wall(w, 0, c.H - .3, [...Array(c.n)].map((_, i) => ({ x: w * .25, y: floorY(c, i) + .55, w: w * .5, h: Math.min(1.9, c.f - .9), fy: floorY(c, i), fh: c.f - .3, div: [.5] })), p.wood, .14, p.bronze); for (const x of [x0, x1 - .17]) Z.box(x, x + .17, 0, c.H - .3, -.05, .05, p.frame); Z.box(x0, x1, c.H - .06, c.H + .04, -c.dp, c.over, p.roof, 'x', 'u'); }
  };

  // ---------- 07 Garden court: plain brick houses, tall paired windows, open corner rooms, a garden cut out of the middle ----------
  const court = {
    pal: () => D.V07.pal, courtAt: 18, courtEvery: 30,
    face(Z, x0, x1, c, p, o = {}) {
      const L = x1 - x0, H = c.H, open = o.rooms ?? L > 11, lw = open ? clamp(L * .22, 2.2, 2.9) : 0, ends = o.ends ?? [false, true];
      const rooms = ends.map(e => e && open), a = x0 + (rooms[0] ? lw + .7 : 0), b = x1 - (rooms[1] ? lw + .7 : 0), S = Z.sub((x, v, z) => [x0 + x, v, z]), O = [];
      const { n: k, m: s } = modules(b - a, 2.9, 2.3, 3.7), ww = s - .95, pairs = c.shops ? null : true;
      for (let j = 0; j < k; j++) { const x = a - x0 + j * s + (s - ww) / 2; for (let i = 1; i < c.n; i += 2) { const y0 = floorY(c, i) + .32, top = i + 1 < c.n ? Math.min(floorY(c, i + 1) + 2.44, H - .62) : H - .62; O.push({ k: 'open', x, y: y0, w: ww, h: top - y0, rev: .16, sill: 0, f: i }); } }
      for (const e of [0, 1]) if (rooms[e]) { const x = e ? L - lw - .68 : .68; for (let i = 1; i < c.n; i++) { const y = floorY(c, i); O.push({ k: 'open', x, y: y + .02, w: lw, h: (i === c.n - 1 ? H - .62 : floorY(c, i + 1) - .42) - y - .02, rev: .42, sill: 0, room: 1, fl: i }); } }
      const y1 = c.y(1) - .45; S.wall(L, y1, H, O.sort((q, r) => q.x - r.x || q.y - r.y), p.wall, .16, p.bronze);
      const V = S.sub((x, v, z) => [x, v, z - .16]); for (const q of O) { if (q.room) { const y = floorY(c, q.fl) + .02, top = y + q.h, Dp = Math.min(c.dp, 2.1); S.q([q.x, y, -.3], [q.x + q.w, y, -.3], [q.x + q.w, y, -Dp], [q.x, y, -Dp], p.stone); S.q([q.x, top, -Dp], [q.x + q.w, top, -Dp], [q.x + q.w, top, -.3], [q.x, top, -.3], p.beam); S.sub((x, v, z) => [q.x + x, v, z - Dp]).wall(q.w, y, top, [{ x: .15, y: y + .02, w: q.w - .3, h: Math.min(2.28, top - y - .1), div: [.5], fy: y, fh: top - y, sill: 0 }], p.wood, .08, p.bronze); for (const x of [q.x, q.x + q.w]) S.q([x, y, -Dp], [x, y, -.3], [x, top, -.3], [x, top, -Dp], p.wood); L9.rail(S, q.x, q.x + q.w, y, -.2, p.bronze, p.hand); if (root.Land && q.fl % 2) { root.Land.pot(S, q.x + .45, -.75, y, .23, .4, p.cap); root.Land.bush(S, q.x + .45, y + .34, -.75, .34, .9, root.Land.plants.bay); } }
        else { for (let i = q.f, h; i < Math.min(q.f + 2, c.n); i++) { const y = floorY(c, i) + .32; h = Math.min(2.12, q.y + q.h - y); V.win(q.x, y, q.w, h, -.24, p.bronze, { fy: floorY(c, i), fh: c.f - .28, div: [.5], t: .06, p: .1, rw: q.w + 1.4 }); V.box(q.x, q.x + q.w, y - .06, y, -.24, .05, p.cap, 'x'); if (i === q.f && i + 1 < c.n) V.box(q.x, q.x + q.w, y + h, floorY(c, i + 1) + .26, -.24, -.02, p.rib, 'y'); } } }
      S.box(0, L, H - .38, H - .14, 0, .045, p.rib, 'y'); S.box(0, L, H - .14, H, -.3, .09, p.cap, 'x');
      const g = modules(L, 6.5, 4.5, 9); for (let i = 0; i < g.n; i++) c.shops ? ground(Z, x0 + i * g.m, x0 + (i + 1) * g.m, i, g.n, c, p, { set: .35, pier: p.wall }) : homesGround(Z, x0 + i * g.m, x0 + (i + 1) * g.m, c, p, p.wall, i, g.n);
    },
    // a garden open to the sky and the street, cut cd deep into the face
    notch(Z, xa, xb, cd, c, p) {
      const H = c.H - .15, cw = xb - xa, wallFace = (S, len) => { const k = Math.max(1, Math.round(len / 2.6)), s = len / k, O = []; for (let i = 0; i < c.n; i++) for (let j = 0; j < k; j++) O.push({ x: j * s + (s - 1.35) / 2, y: floorY(c, i) + .5, w: 1.35, h: 1.85, fy: floorY(c, i), fh: c.f - .3, div: [.5], rw: 3 }); S.wall(len, 0, H, O, p.wall, .2, p.bronze); S.box(0, len, H - .14, H + .02, -.3, .06, p.cap, 'x'); };
      wallFace(Z.sub((x, v, z) => [xa + z, v, -x]), cd); wallFace(Z.sub((x, v, z) => [xb - z, v, -cd + x]), cd);
      const B = Z.sub((x, v, z) => [x, v, z - cd]); for (let i = 1; i < c.n; i++) { const y = floorY(c, i), top = floorY(c, i + 1) - .3; B.box(xa, xb, y - .3, y + .06, -.1, .06, p.beam, 'x'); B.win(xa, y + .06, cw, Math.min(top, H - .2) - y - .06, -.04, p.bronze, { fy: y, fh: c.f - .2, div: [.2, .4, .6, .8], rw: cw + .6 }); }
      V9.lobby(B.sub((x, v, z) => [x, v + .2, z]), xa + .3, xb - .3, c.y(1) - .5, p, { d: .9, id: 252 }); c.ways.push([...at(c.F, (xa + xb) / 2, 0), 1.9, 'home']);
      Z.q([xa, .12, 0], [xb, .12, 0], [xb, .12, -cd], [xa, .12, -cd], p.stone); const Ld = root.Land; if (Ld) { Ld.tree(Z, xa + .85, .12, -cd * .45, 5.6, 1.4, [140, 156, 92]); Ld.tree(Z, xb - .8, .12, -cd * .22, 4.4, 1.1, [156, 164, 104]); }
    }
  };

  // ---------- 08 The Wave: pier, three-sided bay, outdoor room; mirrored module by module; arched top; round corners ----------
  const wave = {
    pal: () => D.V08.pal, round: 2.6, target: 8.4, min: 5.4, max: 10.4,
    face(Z, x0, x1, c, p) {
      const PW = .8, { n, m } = modules(x1 - x0 - PW, this.target, this.min, this.max), SG = Math.min(1.1, c.dp * .6), y = c.y, top = c.H, soff = y(1) - .3, thick = i => i & 1, glaze = p.gz;
      const pier = x => { if (p.rib && p.fin) { Z.box(x, x + PW, .55, top - .12, -SG - .2, -.98, p.clay, 'y', 'tu'); Z.box(x - .03, x + PW + .03, 0, .55, -SG - .2, -.76, p.stone, 'x', 't'); for (const [a, w, z, h] of [[.03, .1, .06, .34], [.19, .09, .14, .16], [.35, .11, .22, 0], [.52, .09, .14, .16], [.67, .1, .06, .34]]) Z.box(x + a, x + a + w, .55, top - h, -.99, -.98 + z, p.fin, 'y', 'tu'); Z.box(x - .03, x + PW + .03, top - .12, top, -SG - .2, -.74, p.cap, 'x', 'u'); return; } const R = Z.run([[x, -SG - .2], [x, -.95], [x + .04, -.9], [x + PW * .5, -.74], [x + PW - .04, -.9], [x + PW, -.95], [x + PW, -SG - .2]]); R.strip(0, R.len, .55, top - .12, 0, p.cap); R.ledge(0, R.len, 0, .55, -.1, .035, p.stone); Z.box(x - .03, x + PW + .03, top - .12, top, -SG - .2, -.83, p.cap, 'x', 'u'); };
      for (let k = 0; k <= n; k++) pier(x0 + k * m);
      for (let k = 0; k < n; k++) {
        const a = x0 + k * m + PW, free = m - PW, odd = k & 1, lw0 = free - Math.min(5.25, free), lw = lw0 < 1.9 ? 0 : lw0, CH = free - lw, CX = Math.min(1.2, CH * .26), b0 = odd ? a + lw : a, l0 = odd ? a : a + CH, pts = [[b0, -SG], [b0 + CX, 0], [b0 + CH - CX, 0], [b0 + CH, -SG]], R = Z.run(pts), V = R.L;
        const band = (lo, hi) => { R.strip(0, R.len, lo, lo + .07, .06, glaze, 'x'); R.ledge(0, R.len, lo + .07, hi - .09, -.17, .05, p.clay); R.ledge(0, R.len, hi - .09, hi, -.17, .12, p.cap); };
        for (let i = 1; i < c.n; i++) { const fy = y(i), last = i === c.n - 1, y0 = fy + (thick(i) ? .32 : .09), y1 = last ? top - .76 : y(i + 1) - (thick(i + 1) ? .3 : .26);
          if (thick(i)) band(fy - .3, fy + .32); else R.ledge(0, R.len, fy - .26, fy + .09, -.17, .035, p.bronze);
          R.panes(0, R.len, y0, y1, -.07, { fy, fh: c.f - .25, rw: R.len }); for (let q = 0; q <= 3; q++) R.box(V[q] - (q % 3 ? .15 : .06), V[q] + (q % 3 ? .15 : .06), y0, y1, -.11, .075, p.cap, 'y', 'tu'); const mid = (V[1] + V[2]) / 2; R.box(mid - .035, mid + .035, y0, y1, -.11, .01, p.bronze, 'y', 'tu');
          if (last) for (let q = 0; q < 3; q++) { const s0 = V[q] + .16, s1 = V[q + 1] - .16, c0 = (s0 + s1) / 2, r = (s1 - s0) / 2, rise = Math.min(r, .62), ys = y1 - rise - .03; for (let j = 0; j < 10; j++) { const u = c0 - Math.cos(j / 10 * Math.PI) * r, w = c0 - Math.cos((j + 1) / 10 * Math.PI) * r, h = t => ys + rise * Math.sin(t * Math.PI); R.q([u, h(j / 10), .06], [w, h((j + 1) / 10), .06], [w, y1 + .01, .06], [u, y1 + .01, .06], p.cap); } } }
        band(top - .76, top);
        if (lw) { const S = Z.sub((x, v, z) => [x, v, z - SG]), Dp = Math.min(1.7, c.dp); for (let i = 1; i < c.n; i++) { const fy = y(i), last = i === c.n - 1; if (thick(i)) { S.box(l0, l0 + lw, fy - .3, fy - .23, -.1, .13, glaze, 'x'); S.q([l0, fy - .23, .075], [l0 + lw, fy - .23, .075], [l0 + lw, fy + .23, .075], [l0, fy + .23, .075], p.clay); S.box(l0, l0 + lw, fy + .23, fy + .32, -.14, .15, p.cap, 'x'); } else S.box(l0, l0 + lw, fy - .26, fy + .05, -.1, .035, p.bronze, 'x');
              if (!last) Kit9.loggia(S, l0, l0 + lw, fy, y(i + 1) - .27, Dp, p, { win: lw - .45, side: odd ? 1 : 0, rail: 0, pot: (i * 2 + k) % 4 === 1, potm: p.light });
              else { S.q([l0, fy, 0], [l0 + lw, fy, 0], [l0 + lw, fy, -Dp], [l0, fy, -Dp], p.stone); S.sub((x, v, z) => [l0 + x, v, z - Dp]).wall(lw, fy, top - .45, [{ x: .22, y: fy + .02, w: lw - .44, h: 2.1, div: [.5], fy, fh: c.f - .3, sill: 0 }], shade(p.wood, .84), .1, p.bronze); }
              L9.rail(S, l0, l0 + lw, fy + (thick(i) ? .3 : .04), -.02, p.bronze, p.bronze, thick(i) ? .76 : 1.0); } }
        ground(Z, a, a + free, k, n, c, p, { set: SG, pier: p.glz });
        Z.q([b0, soff, -SG], [b0 + CH, soff, -SG], [b0 + CH - CX, soff, 0], [b0 + CX, soff, 0], p.wood);
      }
    },
    // the rounded corner: flat panes on a fine curve, carrying the same bands
    curve(R, c, p) { for (let i = 1; i < c.n; i++) { const fy = c.y(i), last = i === c.n - 1, thick = i & 1; R.ledge(0, R.len, fy - (thick ? .3 : .26), fy + (thick ? .32 : .09), -.3, thick ? .06 : 0, thick ? p.cap : p.bronze); if (thick) R.strip(0, R.len, fy - .3, fy - .23, .075, p.gz, 'x'); R.panes(0, R.len, fy + .1, last ? c.H - .76 : c.y(i + 1) - .26, -.18, { fy, fh: c.f - .25, rw: R.len / 2 }); for (let s = 0; s <= R.len + .01; s += R.len / Math.max(2, Math.round(R.len / 1.1))) R.box(s - .032, s + .032, fy, last ? c.H - .76 : c.y(i + 1), -.22, -.06, p.bronze, 'y', 'tu'); } R.ledge(0, R.len, c.H - .76, c.H, -.4, .06, p.clay); const sf = c.y(1) - .34; R.panes(0, R.len, .35, sf, -1.0, { fy: .1, fh: 3.8, rw: R.len }); R.ledge(0, R.len, 0, .35, -1.05, -.96, p.glz); R.flat(0, R.len, sf, -1.0, 0, p.wood); R.box(R.len / 2 - .17, R.len / 2 + .17, 0, sf, -.46, -.12, p.cap, 'y', 'tu'); R.ledge(0, R.len, sf, c.y(1) - .2, -.4, 0, p.cap); }
  };

  // ---------- 09 Terracotta gables: the ribbed terracotta half of Twin frontages (Andrew's choice, 2027-01-01), on any width; a garden passage splits long fronts ----------
  const twin = {
    pal: () => D.V09.pal, split: 34,
    folded(Z, x0, x1, c, p) {
      const L = x1 - x0, { n: k, m: s } = modules(L - .56, 2.4, 1.9, 2.9), pw = .56, H = c.H, LO = H - .75, HI = H + .1, cr = j => { const u = j % 5; return LO + (HI - LO) * (u < 3 ? u / 3 : (5 - u) / 2); }, dp = Math.min(.5, c.dp * .4);
      for (let j = 0; j <= k; j++) { const x = x0 + j * s, arc = [...Array(Z.F ? 9 : 4)].map((_, q, A) => { const t = Math.PI * (1 - q / (A.length - 1)); return [x + pw / 2 + Math.cos(t) * pw / 2, -.25 + Math.sin(t) * .25]; }), R = Z.run([[x, -dp - .06], ...arc, [x + pw, -dp - .06]], 1); const tone = shade(p.a, .9 + .19 * ((j * 7 % 11) / 10)); R.strip(0, R.len, j % 3 === 0 ? .42 : c.y(1) - .45, cr(j), 0, tone); Z.box(x, x + pw, cr(j), cr(j) + .04, -dp, -.04, p.bronze, 'x'); if (j % 3 === 0) R.strip(0, R.len, 0, .42, .02, p.stone, 'x'); }
      for (let j = 0; j < k; j++) { const a = x0 + j * s + pw, e = x0 + (j + 1) * s, V = Z.sub((x, v, z) => [x, v, z - dp]), bw = e - a; for (let i = 1; i < c.n; i++) { const y0 = c.y(i) + .06, y1 = i === c.n - 1 ? H - 1.3 : c.y(i + 1) - .34; V.box(a - pw, e, i === 1 ? c.y(1) - .45 : c.y(i) - .34, y0, -.05, .38, shade(p.a, .95), 'y'); if ((j + i % 2) % 4 === 1 && c.dp > 1.6) { Kit9.loggia(V, a, e, y0, y1, Math.min(1.9, c.dp), p, { rail: 0, win: bw - .3, side: j % 2, front: .32 }); L9.rail(V, a, e, y0, .28, p.bronze, p.hand); } else V.win(a, y0, bw, y1 - y0, 0, p.bronze, { fy: c.y(i), fh: c.f - .3, div: [.36], rw: bw * 1.5 }); }
        V.q([a, H - 1.3, .38], [e, H - 1.3, .38], [e, cr(j + 1) - .05, .38], [a, cr(j) - .05, .38], shade(p.a, 1)); V.q([a, cr(j) - .05, .4], [e, cr(j + 1) - .05, .4], [e, cr(j + 1), .4], [a, cr(j), .4], p.bronze); V.q([a, cr(j), .4], [e, cr(j + 1), .4], [e, cr(j + 1), .06], [a, cr(j), .06], p.bronze); }
      const g = modules(L, 6.4, 4, 8.5); for (let i = 0; i < g.n; i++) ground(Z, x0 + i * g.m, x0 + (i + 1) * g.m, i, g.n, c, p, { set: Math.min(.75, c.dp * .5), pier: p.a });
    }
  };

  // ---------- 10 Metropolitan frame: slim uprights the full height, an outdoor room every other bay, one round corner ----------
  const metro = {
    pal: () => D.V10.pal, round: 5.2, target: 3.7, min: 2.9, max: 4.6,
    face(Z, x0, x1, c, p, o) {
      const { n, m } = modules(x1 - x0, this.target, this.min, this.max), cw = .17, dep = Math.min(.34, c.dp * .4), top = c.H;
      for (let k = 0; k < n; k++) { const a = x0 + k * m + cw / 2, e = x0 + (k + 1) * m - cw / 2, bw = e - a; for (let i = 1; i < c.n; i++) { const y0 = c.y(i) + .02, y1 = i === c.n - 1 ? top - .3 : c.y(i + 1) - .22, F = { fy: y0, fh: y1 - y0 };
            if (((i - 1 >> 1) + k) % 2 === 0 && c.dp > 1.6) { Kit9.loggia(Z, a, e, y0, y1, Math.min(1.95, c.dp), p, { rail: 0, win: bw - .5, side: k % 2, front: -.06 }); L9.rail(Z, a, e, y0, -.12, p.bronze, p.slat); if ((k + i) % 2 === 0 && root.Land) { Z.box(a + .15, a + Math.min(2.3, bw - .2), y0, y0 + .36, -.58, -.2, p.kick, 'x', 't'); for (let x = a + .3; x < a + Math.min(2.2, bw - .3); x += .3) root.Land.put(Z, 'hakone', x, y0 + .31, -.38, 1); } }
            else { Z.q([a, y0, -.06], [e, y0, -.06], [e, y0, -dep], [a, y0, -dep], p.frame); Z.q([a, y1, -dep], [e, y1, -dep], [e, y1, -.06], [a, y1, -.06], shade(p.frame, .8)); for (const [x, s] of [[a, 1], [e, -1]]) Z.q([x, y0, s > 0 ? -.06 : -dep], [x, y0, s > 0 ? -dep : -.06], [x, y1, s > 0 ? -dep : -.06], [x, y1, s > 0 ? -.06 : -dep], shade(p.frame, .9));
              const two = bw > 3.1, ww = two ? 1.12 : bw - .7, gx = (bw - (two ? 2 : 1) * ww) / (two ? 3 : 2), X = two ? [gx, 2 * gx + ww] : [gx]; Z.sub((x, v, z) => [a + x, v, z - dep]).wall(bw, y0, y1, X.map(x => ({ x, y: y0 + .34, w: ww, h: Math.min(2.12, y1 - y0 - .52), ...F, rx: .1, rw: bw - .2, tr: [.22] })), p.wood, .12, p.bronze); if ((k + i) % 3) Z.screen(a + .06, a + .06 + Math.min(.9, ww * .82), y0 + .26, y1 - .12, -dep + .09, p.slat, { dir: 'x', pitch: .1, w: .06, d: .03 }); } } }
      for (let i = 1; i < c.n; i++) Z.box(x0, x1, c.y(i) - .22, c.y(i) + .02, -.34, -.06, p.frame, 'x'); Z.box(x0, x1, top - .3, top, -.5, .06, p.frame, 'x'); Z.box(x0, x1, top - .06, top - .02, 0, .1, p.brass, 'x');
      for (let k = 0; k <= n; k++) { const x = clamp(x0 + k * m, x0 + cw / 2, x1 - cw / 2), full = k === 0 || k === n || k % 2 === 0; Z.box(x - cw / 2, x + cw / 2, full ? 0 : c.y(1) - .34, top - .02, -.34, .12, p.frame); }
      Z.box(x0, x1, c.y(1) - .34, c.y(1) - .1, -.34, 0, p.frame, 'x');
      const g = modules(x1 - x0, 5.2, 3.4, 7.4); for (let i = 0; i < g.n; i++) ground(Z, x0 + i * g.m, x0 + (i + 1) * g.m, i, g.n, c, p, { set: Math.min(1, c.dp * .5), pier: p.frame });
    },
    curve(R, c, p) { for (let i = 1; i < c.n; i++) { const y0 = c.y(i) + .02, y1 = i === c.n - 1 ? c.H - .3 : c.y(i + 1) - .22; R.panes(0, R.len, y0, y1, -.3, { fy: y0, fh: c.f - .24, rw: R.len / 2 }); R.ledge(0, R.len, y0 - .24, y0, -.34, -.06, p.frame); const m = Math.max(3, Math.round(R.len / .85)); for (let q = 0; q < m; q++) { const s = R.len * (q + .5) / m; R.box(s - .022, s + .022, y0, y1, -.31, -.23, p.bronze, 'y', 'tu'); } R.ledge(0, R.len, y0 + 1.0, y0 + 1.04, -.2, -.14, p.bronze); } R.ledge(0, R.len, c.H - .3, c.H, -.5, .06, p.frame); for (let q = 0; q <= 6; q++) { const s = R.len * q / 6; R.box(s - .06, s + .06, q % 3 ? c.y(1) - .34 : 0, c.H - .02, -.34, .02, p.frame, 'y', 'tu'); } R.panes(0, R.len, .35, c.y(1) - .45, -.9, { fy: .1, fh: 3.8, rw: R.len / 2 }); R.ledge(0, R.len, c.y(1) - .34, c.y(1) - .1, -1, 0, p.frame); }
  };

  // ---------- 11 Bronze bay, main street (new, 2027-01-01): one narrow front or a row of them: brick, a single faceted bronze bay to each, a slot of windows or a porch beside it, a shop and a side door below ----------
  const oriel = {
    pal: () => D.V04.pal.slice(0, 2).map(q => ({ ...q, bay: q.wood, wood: q.lining, bronze: q.frame, back: q.wall, beam: q.lining, kick: q.wood })), target: 8.0, min: 5.6, max: 9.6,
    face(Z, x0, x1, c, p) {
      const { n, m } = modules(x1 - x0, this.target, this.min, this.max), H = c.H, PW = .42, SG = Math.min(.62, c.dp * .45), soff = c.y(1) - .32, S = Z.sub((x, v, z) => [x, v, z - SG]), lo = H - .75, hi = H - .06;
      for (let k = 0; k < n; k++) {
        const a = x0 + k * m, e = a + m, flip = k % 2, free = m - 2 * PW, bw = Math.min(4.6, Math.max(3.2, free * .64)), side = free - bw, b0 = flip ? e - PW - bw : a + PW, s0 = flip ? a + PW : b0 + bw, crown = x => flip ? lo + (hi - lo) * (e - x) / m : lo + (hi - lo) * (x - a) / m;
        for (const [u, v] of [[a, a + PW], [e - PW, e]]) { Z.box(u, v, 0, Math.min(crown(u), crown(v)), -SG - .05, 0, p.wall, 'y', 't'); Z.q([u, Math.min(crown(u), crown(v)), 0], [v, Math.min(crown(u), crown(v)), 0], [v, crown(v), 0], [u, crown(u), 0], p.wall); }
        // the wall behind: windows in the slot beside the bay, a porch on every other floor where there is width for one
        for (let i = 1; i < c.n; i++) { const y = c.y(i), top = i === c.n - 1 ? lo - .1 : c.y(i + 1) - .32; Z.box(a + PW, e - PW, y - .32, y, -SG - .02, -SG + .02, p.wall, 'x'); if (side < .9) { S.q([s0, y, 0], [s0 + side, y, 0], [s0 + side, top + .32, 0], [s0, top + .32, 0], p.wall); continue; }
          if (side > 2.2 && i % 2 === flip && c.dp > 1.6) { Kit9.loggia(S, s0, s0 + side, y, top, Math.min(1.4, c.dp), p, { rail: 0, win: side - .35, side: flip ? 0 : 1 }); L9.rail(S, s0, s0 + side, y, -.06, p.bronze, p.bronze); }
          else { const ww = Math.min(1.5, side - .35); S.sub((x, v, z) => [s0 + x, v, z]).wall(side, y, top, [{ x: (side - ww) / 2, y: y + .42, w: ww, h: Math.min(2.0, top - y - .55), div: [.5], fy: y, fh: top - y, sill: 0 }], p.wall, .14, p.bronze); } }
        S.q([a + PW, lo - .1, 0], [e - PW, lo - .1, 0], [e - PW, crown(e - PW), 0], [a + PW, crown(a + PW), 0], p.wall); Z.q([a, crown(a), .04], [e, crown(e), .04], [e, crown(e) + .07, .04], [a, crown(a) + .07, .04], p.cap);
        // the bay: angled cheeks and a flat face, glass on every floor between bronze bands with slim ribs, one slanted cap
        const cx = Math.min(.75, bw * .2), pts = [[b0, -SG], [b0 + cx, 0], [b0 + bw - cx, 0], [b0 + bw, -SG]], R = Z.run(pts), V = R.L;
        for (let i = 1; i < c.n; i++) { const y = c.y(i), last = i === c.n - 1, y0 = y + .3, y1 = last ? lo - .42 : c.y(i + 1) - .3; R.ledge(0, R.len, y - .3, y0, -.12, .01, p.bay); if (Z.F) for (let s = .14; s < R.len - .1; s += .19) R.box(s - .022, s + .022, y - .27, y0 - .04, 0, .05, p.rib || p.frame, 'y', 'tu'); R.ledge(0, R.len, y0 - .05, y0, -.05, .07, p.bronze); R.panes(0, R.len, y0, y1, -.08, { fy: y, fh: c.f - .25, rw: R.len }); for (const s of [V[0] + .05, V[1], (V[1] + V[2]) / 2, V[2], V[3] - .05]) R.box(s - .05, s + .05, y0, y1, -.11, .04, p.bronze, 'y', 'tu'); }
        const yc = lo - .42; for (let q = 0; q < 3; q++) { const u = pts[q], v = pts[q + 1]; Z.q([u[0], yc, u[1]], [v[0], yc, v[1]], [v[0], crown(v[0]) + .05, v[1]], [u[0], crown(u[0]) + .05, u[1]], p.bay); }
        Z.lid([...pts], soff, p.wood, 'z'); for (const s of [0, R.len]) void s;
        // below: the shop, and in one front of the row the door to the homes beside it
        const home = c.main && k === (n >> 1), dw = home ? 1.7 : 0, sx0 = flip ? a + PW + dw : a + PW, sx1 = flip ? e - PW : e - PW - dw, T = Z.sub((x, v, z) => [x, v + .05, z - SG]);
        Z.q([a + PW, soff, -SG], [e - PW, soff, -SG], [e - PW, soff, 0], [a + PW, soff, 0], p.wood);
        if (c.shops) L9.shop(T, c, sx0, sx1, soff - .45, soff - .05, c.shopNo++, { ...p, kick: p.bay }, c.shopList); else T.sub((x, v, z) => [sx0 + x, v, z]).wall(sx1 - sx0, 0, soff - .05, [{ x: .35, y: .6, w: sx1 - sx0 - .7, h: soff - 1.2, div: [.34, .67], fy: .1, fh: soff - .2 }], p.wall, .16, p.bronze);
        if (home) { const d0 = flip ? a + PW : e - PW - dw; V9.lobby(T, d0 + .05, d0 + dw - .05, soff - .1, p, { d: .9, id: 252 }); c.ways.push([...at(c.F, d0 + dw / 2, -SG), 1.5, 'home']); }
      }
    }
  };

  // ---------- the lighter level, used further off (the same rhythm and colors with the small parts left out) ----------
  const lite = G => { const q = (a, b, c, d, m) => G.q(a, b, c, d, m), win = G.win, wall = G.wall, sub = G.sub, run = G.run;
    G.box = (x0, x1, y0, y1, z0, z1, m, axis = 'y', skip = '') => { if (!skip.includes('f') && (x1 - x0) * (y1 - y0) > .012) q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], m); if (axis === 'x' && !skip.includes('t') && z1 - z0 > .45 && x1 - x0 > 1.5) q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], m); };
    G.win = (x, y, w, h, z, m, o = {}) => win(x, y, w, h, z, m, { ...o, div: w > 2.4 ? [.5] : [], tr: [], pull: 0 });
    G.wall = (L, y0, y1, O, m, rev, fr, o) => wall(L, y0, y1, O.map(a => ({ ...a, sill: 0, div: (a.div || []).length > 1 ? [.5] : [], tr: [] })), m, rev, fr, o);
    G.rail = () => {}; G.leaves = () => {}; G.pot = () => {};
    G.sub = f => lite(sub(f)); G.run = (pts, smooth) => { const R = lite(run(pts, smooth)), ledge = R.ledge; R.ledge = (a, b, y0, y1, z0, z1, m, o = {}) => ledge(a, b, y0, y1, z0, z1, m, { ...o, top: 0, bot: 0, ends: 0 }); return R; };
    return G; };
  const liteRail = (Z, x0, x1, y, z, m, top, h = 1.05) => { if (x1 - x0 < .08) return; Z.q([x0, y + h - .07, z], [x1, y + h - .07, z], [x1, y + h, z], [x0, y + h, z], top); Z.q([x0, y + .07, z], [x1, y + .07, z], [x1, y + .12, z], [x0, y + .12, z], m); };

  // ---------- rear and side walls: windows only, so nothing reaches past the lot ----------
  const back = (Z, L, c, f, p) => { const wall = p.back || p.wall, k = L < 3 ? 0 : Math.max(1, Math.round((L - .8) / 3.6)), s = (L - .8) / (k || 1), O = []; for (let i = 0; i < c.n; i++) for (let j = 0; j < k; j++) { const y = i ? c.g + (i - 1) * f : .1, h = i ? f : c.g - .3; O.push({ x: .4 + j * s + (s - 1.35) / 2, y: y + .62, w: 1.35, h: Math.min(1.75, h - .95), div: [.38], fy: y, fh: h - .3, rx: .5 + j * s, rw: s - .2 }); } Z.wall(L, 0, c.H, O, wall, .2, p.bronze); Z.box(0, L, c.H - .06, c.H, -.3, .05, p.bronze, 'x'); };

  // ---------- the shared layout ----------
  function compose(fam, G, c) {
    let ring = c.ring ? c.ring.map(p => p.slice()) : Kit9.outline(c).ring, kinds = c.kinds ? c.kinds.slice() : Kit9.outline(c).kinds;
    const dir = i => { const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L, L]; };
    for (let i = ring.length - 1; i >= 0 && ring.length > 3; i--) { const h = (i + ring.length - 1) % ring.length, a = dir(h), b = dir(i); if (kinds[h] === kinds[i] && a[0] * b[0] + a[1] * b[1] > .985 || b[2] < .3) { ring.splice(i, 1); kinds.splice(i, 1); } }
    const N = ring.length, depth = c.d, dp = clamp(depth * .25, 1.0, 2.2), p = { ...c.p, metal: c.p.bronze, deck: c.p.deck || c.p.stone, beam: c.p.beam || c.p.wood, kick: c.p.kick || c.p.stone };
    if (typeof p.glaze === 'string') { p.gz = mat(p.glaze, M.glaze); p.glz = p.gz; delete p.glaze; }
    const f = (c.H - c.g) / Math.max(1, c.n - 1), base = { n: c.n, g: c.g, f, H: c.H, y: i => c.g + (i - 1) * f, shops: c.shops, ways: c.ways, dp, over: .3, shopNo: 0, shopList: [] };
    const E = ring.map((a, i) => { const [tx, tz, L] = dir(i); return { a, t: [tx, tz], L, k: kinds[i], x0: 0, x1: L }; });
    let main = -1; E.forEach((e, i) => { if (e.k === 'street' && (main < 0 || e.L > E[main].L)) main = i; });
    // corners between two street faces: round them, or hold a solid pier
    const arcs = [];
    for (let i = 0; i < N; i++) { const u = E[(i + N - 1) % N], v = E[i]; if (u.k !== 'street' || v.k !== 'street') continue; const cr = u.t[0] * v.t[1] - u.t[1] * v.t[0], turn = Math.acos(clamp(u.t[0] * v.t[0] + u.t[1] * v.t[1], -1, 1)); if (turn < .6 || cr >= 0) continue;   // outside corners only
      if (fam.round) { const r = Math.min(fam.round, u.L * .3 / Math.tan(turn / 2), v.L * .3 / Math.tan(turn / 2), depth * .6), tl = r * Math.tan(turn / 2); if (r < 1) continue; u.x1 -= tl; v.x0 += tl; const pts = [], s = at(u, u.x1, 0), cen = at(u, u.x1, -r); const a0 = Math.atan2(s[1] - cen[1], s[0] - cen[0]), e = at(v, v.x0, 0); let da = Math.atan2(e[1] - cen[1], e[0] - cen[0]) - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; for (let q = 0; q <= 18; q++) pts.push([cen[0] + Math.cos(a0 + da * q / 18) * r, cen[1] + Math.sin(a0 + da * q / 18) * r]); arcs.push({ i, pts }); }
      else if (fam.corner) { const w = Math.min(dp + .4, u.L * .35, v.L * .35); u.cEnd = w; v.cStart = w; } }
    const roofPts = [];
    E.forEach((e, i) => {
      const Z = Kit9.edge(G, e.a, ring[(i + 1) % N]), arc = arcs.find(q => q.i === i);
      if (arc) { fam.curve(G.run(arc.pts, 1), base, p); roofPts.push(...arc.pts); } else roofPts.push(e.a);
      const L = e.x1 - e.x0; const cc = { ...base, F: e, main: i === main };
      if (e.k === 'party') { Z.wall(e.L, 0, c.H, [], p.back, 0, p.bronze); Z.box(0, e.L, c.H, c.H + .06, -.3, .02, p.bronze, 'x'); return; }
      if (e.k !== 'street') { back(Z, e.L, c, f, p); return; }
      let x0 = e.x0, x1 = e.x1;
      // at a sharp angle the depth of a porch or eave would pass through the neighboring side, so that end stays a plain wall
      for (const [end, u, v] of [[0, E[(i + N - 1) % N], e], [1, e, E[(i + 1) % N]]]) { const turn = u.t[0] * v.t[1] - u.t[1] * v.t[0], ang = Math.acos(clamp(-(u.t[0] * v.t[0] + u.t[1] * v.t[1]), -1, 1)); if (turn >= 0 || ang > 1.4) continue; const w = Math.min((x1 - x0) * .45, (dp + .5) / Math.tan(Math.max(.35, ang))); const a = end ? x1 - w : x0; Z.sub((x, h, z) => [a + x, h, z]).wall(w, 0, c.H - .1, [], p.wall || p.clay || p.a || p.frame || p.wood, 0, p.bronze); if (end) x1 -= w; else x0 += w; }
      if (e.cStart) { fam.corner(Z, x0, x0 + e.cStart, cc, p); x0 += e.cStart; } if (e.cEnd) { fam.corner(Z, x1 - e.cEnd, x1, cc, p); x1 -= e.cEnd; }
      if (x1 - x0 < 2.4) { Z.wall(x1 - x0, 0, c.H, [], p.wall || p.clay || p.a || p.frame || p.wood, 0, p.bronze); return; }
      if (fam === court) {
        const k = i === main && x1 - x0 >= court.courtAt && depth >= 14 ? Math.max(1, Math.round((x1 - x0) / court.courtEvery)) : 0, cw = 5, cd = Math.min(5.5, depth * .35), house = (x1 - x0 - k * cw) / (k + 1);
        if (k && house >= 5.5) { let x = x0; for (let j = 0; j <= k; j++) { court.face(Z, x, x + house, cc.main && j ? { ...cc, main: false } : cc, p, { ends: [j > 0, j < k] }); x += house; if (j < k) { court.notch(Z, x, x + cw, cd, cc, p); roofPts.push(at(e, x, 0), at(e, x, -cd), at(e, x + cw, -cd), at(e, x + cw, 0)); x += cw; } } }
        else court.face(Z, x0, x1, cc, p, { ends: [false, x1 - x0 > 13] });
      } else if (fam === twin) {
        const len = x1 - x0;
        if (len >= twin.split && depth >= 14) { const pass = 4.8, xa = x0 + (len - pass) / 2, cd = Math.min(5.5, depth * .35); twin.folded(Z, x0, xa, cc, p); court.notch(Z, xa, xa + pass, cd, cc, { ...p, wall: p.a, cap: p.acap }); roofPts.push(at(e, xa, 0), at(e, xa, -cd), at(e, xa + pass, -cd), at(e, xa + pass, 0)); twin.folded(Z, xa + pass, x1, { ...cc, main: false }, p); }
        else twin.folded(Z, x0, x1, cc, p);
      } else fam.face(Z, x0, x1, cc, p, {});
    });
    // courtyards inside the outline: plain walls with windows, and the roof is left open over them
    const holes = (c.holes || []).map(h => { let A = 0; const P = h.filter((q, i) => { const r = h[(i + 1) % h.length]; return Math.hypot(q[0] - r[0], q[1] - r[1]) > .05; }); P.forEach((q, i) => { const r = P[(i + 1) % P.length]; A += q[0] * r[1] - r[0] * q[1]; }); let O = 0; ring.forEach((q, i) => { const r = ring[(i + 1) % ring.length]; O += q[0] * r[1] - r[0] * q[1]; }); if (A * O > 0) P.reverse(); return P; });
    for (const P of holes) P.forEach((a, i) => { const b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); back(Kit9.edge(G, a, b), L, c, f, p); });
    // roof, set down inside the walls, with plant kept well back
    const roofY = fam === shelf ? c.H - .3 : c.H - .35; try { G.lid(roofPts, roofY, mat('#b1aea5', M.render), 'x', holes); } catch (e) { /* an outline too odd to close stays open */ }
    const cx = roofPts.reduce((s, q) => s + q[0], 0) / roofPts.length, cz = roofPts.reduce((s, q) => s + q[1], 0) / roofPts.length; if (c.w > 14 && depth > 12 && !holes.length) G.box(cx - 2.2, cx + 2.2, roofY, c.H, cz - 1.4, cz + 1.4, mat('#8f8c85', M.render), 'x');   // plant kept under the engine's height
  }

  const FAM = { F06: ['06 The Shelf, adaptable', shelf], F07: ['07 Garden court, adaptable', court], F08: ['08 The Wave, adaptable', wave], F09: ['09 Terracotta gables, adaptable', twin], F10: ['10 Metropolitan frame, adaptable', metro], F11: ['11 Bronze bay, main street', oriel] };
  for (const [id, [name, fam]] of Object.entries(FAM)) Studies.add(id, { name, rev: id, pal: fam.pal(), draw(G, c) {
    const was = { mats: V9.mats, rail: L9.rail, put: root.Land && root.Land.put, bush: root.Land && root.Land.bush };
    V9.mats = () => ({ ...was.mats(), shop: M.room });   // the examples' shop glass needs their own light records, which ordinary scenarios do not make
    const fine = G.B.fine; if (fine && root.matchMedia && root.matchMedia('(max-width: 760px)').matches) G.B.fine = false;   // phones always get the lighter level
    if (!G.F) { lite(G); L9.rail = liteRail; if (root.Land) root.Land.put = root.Land.bush = () => {}; }
    try { compose(fam, G, { ...c, g: c.g || 3.35 }); } finally { G.B.fine = fine; V9.mats = was.mats; L9.rail = was.rail; if (root.Land) { root.Land.put = was.put; root.Land.bush = was.bush; } } } });
})(window);
