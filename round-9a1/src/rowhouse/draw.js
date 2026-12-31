// Rowhouse-style buildings, design review only. One small set of builder's parts (standard brick, a few window sizes, real bays, plain cornices) put together
// differently for each front, so a row varies the way a real street does. Local x runs along the front, y up, z out to the street, in meters.
(root => {
  const { Kit9, Mat9, Studies, RH } = root, { mat, shade } = Kit9, M = Mat9, BR = 1;
  const pal = (brick, trim, metal, door, x = {}) => ({ wall: mat(brick, BR), trim: mat(trim, M.stone ?? M.render), metal: mat(metal, M.satin), frame: mat(x.frame || metal, M.satin), door: mat(door, M.satin), base: mat(x.base || trim, M.stone ?? M.render), wood: mat(x.wood || '#8a6242', M.beam), roof: mat(x.roof || '#50545a', 7), dorm: x.dorm ? mat(x.dorm, M.render) : mat(metal, M.satin), flat: mat('#8f9089', M.render), stoop: mat(x.stoop || '#a9a297', M.stone ?? M.render), swatch: [150, 90, 70] });
  RH.PAL = {
    ember: pal('#8c4a3a', '#b9ab97', '#33322f', '#22433a', { roof: '#474b4f', wood: '#7d5638' }),
    russet: pal('#a2583f', '#cfc3ae', '#3a3936', '#1f3442', { base: '#b5a994', wood: '#8a6242' }),
    umber: pal('#74503f', '#b3a48f', '#2f2e2c', '#7a3426', { roof: '#4d4a47' }),
    wheat: pal('#b59674', '#d6cbb6', '#3d3b36', '#2c4438', { roof: '#55575a', dorm: '#d9d2c2' }),
    ash: pal('#8b8078', '#c3bbae', '#2f3032', '#8a5a2c', { roof: '#45484c' }),
    cherry: pal('#96503f', '#d3c7b3', '#38362f', '#2a3a4c', { roof: '#4c5158', dorm: '#d6cebf' }),
    lime: { ...pal('#d8d1c3', '#c4bbaa', '#3a3a38', '#31493f', { roof: '#4a4e55' }), wall: mat('#d8d1c3', 11) }
  };

  // Painted brick, and newer materials. bay: the bays alone in something else. mod: no brick details, one skin over wall and roof.
  const paint = (c, trim, metal, door, x) => ({ ...pal(c, trim, metal, door, x), wall: mat(c, 11) }), W1 = '#ece7dc', K1 = '#2e2f31';
  Object.assign(RH.PAL, {
    blue: paint('#6a8493', W1, K1, '#c8a24a', { frame: W1, roof: '#484c52' }),
    sage: paint('#97a190', W1, K1, '#5b2f2a', { roof: '#4a4d4c' }),
    butter: paint('#d8b970', W1, K1, '#2f4a4a', { frame: W1, roof: '#54524e' }),
    coral: paint('#c47e66', '#efe6d8', K1, '#26434d', { roof: '#4a4a4d' }),
    navy: paint('#35475a', '#e6e0d4', '#23272c', '#b8603c', { roof: '#3f4247' }),
    plum: paint('#855c66', '#e4d9cc', K1, '#c9b27c', { roof: '#46454a' }),
    cream: paint('#e6dfcf', '#cfc6b4', K1, '#2d5146', { roof: '#4b4e52' }),
    sky: paint('#a3bcc4', W1, '#3b4146', '#7c3a30', { frame: W1, roof: '#4d5157' }),
    // unpainted, but not red: pale brick with bronze bays, charcoal brick
    bone: { ...pal('#cdc2ac', '#ddd6c6', '#4b3d31', '#6b4a33', { roof: '#4f4d4a' }), bay: mat('#8a765c', M.seam) },
    pale: pal('#cdc2ac', '#ddd6c6', '#4b3d31', '#6b4a33', { roof: '#4f4d4a' }),
    coal: pal('#6b6965', '#a39f97', '#26272a', '#c08a3e', { roof: '#393b3f' }),
    bronze: { ...pal('#574a40', '#7b6a58', '#3f3832', '#8a6234', { roof: '#3c3733', base: '#5f554b' }), bay: mat('#574a40', M.seam), fin: mat('#7a604a', M.satin) },
    // the same idea in other materials: bays with slim upright ribs, a quiet brick behind
    paleBronze: { ...pal('#cdc2ac', '#d8d0bf', '#3f3832', '#5d4026', { roof: '#4f4d4a' }), bay: mat('#574a40', M.seam), fin: mat('#7a604a', M.satin) },
    redBronze: { ...pal('#823f31', '#94705e', '#3f3832', '#4a2f22', { roof: '#3f3a37', base: '#7d6455' }), bay: mat('#574a40', M.seam), fin: mat('#7a604a', M.satin) },
    redBrick: pal('#823f31', '#8a6656', '#3f3832', '#4a2f22', { roof: '#3f3a37', base: '#7d6455' }),
    // more brick, all unpainted
    buff: pal('#b89a6c', '#d6c7a6', '#3a332b', '#2f4a4a', { roof: '#4a4640' }),
    orange: pal('#a8603c', '#c9a585', '#33302e', '#26434d', { roof: '#45423f' }),
    rose: pal('#a8786c', '#d2bdb0', '#38322f', '#3b4a3d', { roof: '#4a484a' }),
    plumBrick: pal('#5a3f42', '#8d7672', '#2a2526', '#b98a52', { roof: '#3c393c' }),
    gray: pal('#8d9092', '#c4c5c3', '#2b2e31', '#a8542f', { roof: '#43474b' }),
    ink: pal('#3b3c40', '#77777a', '#1f2022', '#c08a3e', { roof: '#33353a' }),
    // painted brick in colors seen on real DC rowhouses: photos in the city's Emerald Street and Bloomingdale historic district guidelines
    barnRed: paint('#8f463c', W1, K1, '#26343f', { frame: W1, roof: '#4a4c4e' }),
    burgundy: paint('#693b43', W1, K1, '#c8a24a', { frame: W1, roof: '#46464a' }),
    lemon: paint('#e3d08e', W1, K1, '#2f4a86', { frame: W1, roof: '#54544f' }),
    mustard: paint('#a8935f', W1, K1, '#5a2a2c', { frame: W1, roof: '#4c4a46' }),
    forest: paint('#566e60', W1, K1, '#8a3a2c', { frame: W1, roof: '#474b4a' }),
    mint: paint('#a5b9ad', W1, K1, '#33475a', { frame: W1, roof: '#50565a' }),
    pink: paint('#b98f8e', W1, K1, '#2f3f4a', { frame: W1, roof: '#4c4b4e' }),
    white: paint('#e9e5da', '#d6d0c2', K1, '#26505a', { roof: '#4a4e52' }),
    greenGlaze: { ...pal('#8f857a', '#a79d8f', '#2b2a26', '#8a6234', { roof: '#3c3b38' }), bay: mat('#2f5143', M.glaze), fin: mat('#3a6251', M.glaze) },
    copper: { ...pal('#625e5a', '#8d8a83', '#2a2b2c', '#8a5a34', { roof: '#3a3b3d' }), bay: mat('#74877c', M.seam), fin: mat('#7f9287', M.satin) },
    redGlaze: { ...pal('#6a4a40', '#8b6f60', '#2c2624', '#2d3a3c', { roof: '#3b3634' }), bay: mat('#7a2f28', M.glaze), fin: mat('#8c3a31', M.glaze) },
    // version A again: one modern skin
    zinc: { ...pal('#66736f', '#7d8783', '#2b2f30', '#b98a52', { roof: '#66736f', wood: '#a97a4c' }), wall: mat('#66736f', M.seam), roof: mat('#66736f', M.seam), dorm: mat('#2b2f30', M.satin), metal: mat('#2b2f30', M.render), mod: 1 },
    terra: { ...pal('#b5694c', '#8f523c', '#33302e', '#2f3b3c', { roof: '#b5694c', wood: '#b08355' }), wall: mat('#b5694c', M.flute), roof: mat('#b5694c', M.flute), dorm: mat('#33302e', M.satin), metal: mat('#33302e', M.render), mod: 1 }
  });

  // --- parts ---
  // bricks on end over an opening, flush with the wall
  const head = (Z, q, p, h = .215) => { const x0 = q.x - .075, x1 = q.x + q.w + .075, y = q.y + q.h, m = shade(p.wall, .90); Z.q([x0, y, .006], [x1, y, .006], [x1, y + h, .006], [x0, y + h, .006], m); if (!Z.F) return; const n = Math.round((x1 - x0) / .075), j = shade(p.wall, 1.28); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; Z.q([x - .0045, y, .010], [x + .0045, y, .010], [x + .0045, y + h, .010], [x - .0045, y + h, .010], { c: j.c, m: M.render }); } };
  const sill = (Z, q, p) => Z.box(q.x - .06, q.x + q.w + .06, q.y - .075, q.y + .012, -.05, .06, p.trim, 'x');
  // a brick wall with its windows: deep reveals, slim frames, brick heads, thin sills
  const wall = (Z, L, y0, y1, O, p, o = {}) => { Z.wall(L, y0, y1, O, p.wall, o.rev || .19, p.frame, { line: shade(p.wall, .92), lipz: -.02 }); for (const q of O) if (q.k !== 'open' && !q.bare) { if (p.mod) Z.box(q.x - .02, q.x + q.w + .02, q.y - .035, q.y + .01, -.05, .05, p.metal, 'x'); else { head(Z, q, p); sill(Z, q, p); } } };
  // a panel of upright brick ribs: the one place the brickwork plays
  const ribs = (Z, x0, x1, y0, y1, p) => { if (!Z.F || p.mod) return; const m = shade(p.wall, .97), n = Math.round((x1 - x0) / .115), s = (x1 - x0) / n; for (let i = 0; i < n; i++) Z.box(x0 + i * s, x0 + i * s + s * .5, y0, y1, 0, .032, m); };
  // front line of the whole building, bays included
  const outline = (w, bays) => { const P = [[0, 0]]; for (const b of bays) P.push([b.x, 0], [b.x + b.s, b.pj], [b.x + b.w - b.s, b.pj], [b.x + b.w, 0]); P.push([w, 0]); return P.filter((q, i, a) => !i || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > .02); };
  const cornice = (R, y, p, k) => { const L = R.len; if (p.mod) { R.ledge(0, L, y - .05, y + .02, -.25, .05, p.metal); return; } if (k === 'slim') { R.ledge(0, L, y - .30, y - .22, 0, .045, p.wall); R.ledge(0, L, y - .15, y - .07, 0, .07, p.wall); R.ledge(0, L, y - .07, y + .02, -.25, .13, p.metal); return; }
    R.ledge(0, L, y - .62, y - .55, 0, .05, p.trim); R.ledge(0, L, y - .24, y - .15, 0, .13, p.metal); R.ledge(0, L, y - .15, y + .02, -.25, .24, p.metal); R.ledge(0, L, y + .02, y + .05, -.27, .27, p.metal); if (R.F) { const n = Math.round(L / .34); for (let i = 0; i < n; i++) { const a = L * (i + .3) / n, b = L * (i + .7) / n; if (R.L.some(s => s > a - .02 && s < b + .02)) continue; R.box(a, b, y - .46, y - .24, 0, .085, p.wall); } } };
  const steps = (G, x, w, b, p, o = {}) => { const dl = o.land || .95; G.box(x, x + w, 0, b, 0, dl, p.stoop, 'x'); const n = Math.max(1, Math.round(b / .17)), r = b / n; for (let i = 1; i < n; i++) G.box(x, x + w, 0, b - i * r, dl + (i - 1) * .29, dl + i * .29, p.stoop, 'x'); const z1 = dl + (n - 1) * .29; if (o.rail !== 0) for (const X of [x + .05, x + w - .05]) { G.rail([X, .06], [X, dl], b, p.metal, .92, { nopost: 1 }); if (n > 1) { const k = (b - r) / Math.max(.29, z1 - dl); G.sub((u, y, z) => [X + z, y - k * u, dl + u]).rail([0, 0], [z1 - dl + .02, 0], b, p.metal, .92, {}); } G.box(X - .02, X + .02, r * .0, r + .95, z1 - .02, z1 + .02, p.metal); } return z1; };
  // a pointed roof over a bay: a wide flat front face, two cheeks, and a back that dies into the roof
  const spire = (G, q, y, p) => { const o = .16, h = q.cap, B = [[q.x - o, .06], [q.x + q.s - o * .5, q.pj + o + .06], [q.x + q.w - q.s + o * .5, q.pj + o + .06], [q.x + q.w + o, .06], [q.x + q.w + o, -1.35], [q.x - o, -1.35]], A = [q.x + q.w / 2, y + h, -.32];
    for (let i = 0; i < 6; i++) { const a = B[i], b = B[(i + 1) % 6], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], k = (A[0] - a[0]) * t[0] + (A[2] - a[1]) * t[1], v = Math.hypot(h, (A[0] - a[0]) * t[1] - (A[2] - a[1]) * t[0]), at = 0; G.K.fan([[a[0], y, a[1]], [b[0], y, b[1]], A], p.roof.c, p.roof.m, (S => { let n = 0; return S2 => { const d = Math.abs(S2[1] - y) < .001; return d ? [(S2[0] - a[0]) * t[0] + (S2[2] - a[1]) * t[1], 0] : [k, v]; }; })());
      for (const [P, w] of [[a, .045]]) if (i < 4) { const d = [A[0] - P[0], A[2] - P[1]]; G.q([P[0] - w, y + .02, P[1] + .03], [P[0] + w, y + .02, P[1] + .03], [A[0] + .012, A[1] + .02, A[2] + .03], [A[0] - .012, A[1] + .02, A[2] + .03], p.metal); } }
    G.box(A[0] - .05, A[0] + .05, A[1] - .12, A[1] + .06, A[2] - .05, A[2] + .05, p.metal); G.box(A[0] - .018, A[0] + .018, A[1], A[1] + .42, A[2] - .018, A[2] + .018, p.metal); };
  // The pointed roof again, made modern. No slate, no overhang, no finial, no cornice across the bay: the bay's own skin and ribs carry on up.
  // 'fold': the three faces of the bay lean in to a point. 'gable': the bay's front rises to a sharp gable with one window in it.
  const tri = (G, P, m) => { const a = P[0], b = P[1], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), t = [0, 1, 2].map(i => (b[i] - a[i]) / L); G.K.fan(P, m.c, m.m, q => { const d = [0, 1, 2].map(i => q[i] - a[i]), u = d[0] * t[0] + d[1] * t[1] + d[2] * t[2]; return [u, Math.sqrt(Math.max(0, d[0] ** 2 + d[1] ** 2 + d[2] ** 2 - u * u))]; }); };
  const stick = (G, a, b, w, m) => { G.q([a[0] - w, a[1], a[2] + .05], [a[0] + w, a[1], a[2] + .05], [b[0] + w * .6, b[1], b[2] + .05], [b[0] - w * .6, b[1], b[2] + .05], m); for (const s of [-1, 1]) { const A = [a[0] + s * w, a[1]], C = [b[0] + s * w * .6, b[1]], P = [[A[0], A[1], a[2] - .06], [A[0], A[1], a[2] + .05], [C[0], C[1], b[2] + .05], [C[0], C[1], b[2] - .06]]; G.q(...(s > 0 ? [P[1], P[0], P[3], P[2]] : P), m); } };
  const peak = (G, q, T, p, b) => { const m = p.bay || p.wall, f = p.fin || p.metal, h = q.ph, x0 = q.x, x1 = q.x + q.w, a = x0 + q.s, e = x1 - q.s, xc = (x0 + x1) / 2, z = q.pj;
    if (q.peak === 'fold') { const A = [xc, T + h, -.42], B = [[x0, 0], [a, z], [e, z], [x1, 0], [x1, -1.7], [x0, -1.7]].map(([x, d]) => [x, T, d]); for (let i = 0; i < 6; i++) tri(G, [B[i], B[(i + 1) % 6], A], m); const c = (a + e) / 2, S0 = G.sub((x, y, d) => [x, y, z + d]); for (const u of [a + .05, a + .18, c - .03, c + .03, e - .18, e - .05]) S0.box(u - .024, u + .024, T - .3, T + .02, 0, .15, f), stick(G, [u, T, z + .1], [xc + (u - xc) * .05, T + h - .1, A[2] + .06], .024, f); return; }
    const hs = h * q.s / (q.w / 2), Y = T + h, zb = -3, S = G.sub((x, y, d) => [a + x, y, z + d]), L = e - a, ww = q.gw || .86, wy = T + .12, wh = q.gh || 1.5;
    S.wall(L, T, [[0, T], [L, T], [L, T + hs], [L / 2, Y], [0, T + hs]], [{ x: (L - ww) / 2, y: wy, w: ww, h: wh, fy: T - 1, fh: 3, tr: [], div: [] }], m, .15, p.frame, {});
    tri(G, [[x0, T, 0], [a, T, z], [a, T + hs, z]], m); tri(G, [[e, T, z], [x1, T, 0], [e, T + hs, z]], m);
    G.K.fan([[x0, T, zb], [x0, T, 0], [a, T + hs, z], [xc, Y, z], [xc, Y, zb]], m.c, m.m, v => [v[2], (v[0] - x0) * 1.9]); G.K.fan([[x1, T, 0], [x1, T, zb], [xc, Y, zb], [xc, Y, z], [e, T + hs, z]], m.c, m.m, v => [v[2], (x1 - v[0]) * 1.9]); tri(G, [[x1, T, zb], [x0, T, zb], [xc, Y, zb]], m);
    // a slim folded edge along the gable, and the ribs running up to it
    for (const [u, y] of [[a, T + hs], [e, T + hs]]) { const P = [[u, y - .09, z + .07], [xc, Y - .13, z + .07], [xc, Y + .03, z + .07], [u, y + .03, z + .07]], R = u < xc ? P : [P[1], P[0], P[3], P[2]]; G.q(...R, f); const V = [[u, y + .03, z + .07], [xc, Y + .03, z + .07], [xc, Y + .03, z - .1], [u, y + .03, z - .1]]; G.q(...(u < xc ? V : [V[1], V[0], V[3], V[2]]), f); }
    if (p.fin) for (const u of [L / 2 - .03, L / 2 + .03]) S.box(u - .024, u + .024, T - .3, wy - .04, 0, .15, f);
    if (p.fin) for (const u of [.05, .18, L - .18, L - .05]) { const k = Math.min(u, L - u), y = T + hs + (Y - T - hs) * k / (L / 2) - .1; S.box(u - .024, u + .024, T - .3, y, 0, .15, f); } };
  // Fifth round. 'lantern': a band of glass on top of the bay under a thin, low pointed lid.
  // 'twin': the brick front itself rises in one broad gable over each half; the bay stops a floor lower. (A crown of open ribs was tried and dropped: it looked like a fence.)
  const crest = (G, q, T, p, half) => { const m = p.bay || p.wall, f = p.fin || p.metal, x0 = q.x, x1 = q.x + q.w, xc = (x0 + x1) / 2, a = x0 + q.s, e = x1 - q.s, z = q.pj, R = G.run([[x0, 0], [a, z], [e, z], [x1, 0]]);
    if (q.peak === 'lantern') { const hb = 1.12, Y = T + hb, o = .2; R.ledge(0, R.len, T - .06, T + .02, -.2, .06, p.metal); G.box(x0 + .02, x1 - .02, T - .02, Y, -1.7, -.02, m);
      for (let k = 0; k < 3; k++) { const S = R.seg(k), L = S.len, n = k === 1 ? 2 : 1, g = .12, ww = (L - g * (n + 1)) / n, O = []; for (let i = 0; i < n; i++) O.push({ x: g + i * (ww + g), y: T + .06, w: ww, h: hb - .12, fy: T - 1.6, fh: 2.9, tr: [], div: [] }); S.wall(L, T, Y, O, f, .06, p.metal, {}); }
      const B = [[x0 - o, .04], [a - o * .45, z + o], [e + o * .45, z + o], [x1 + o, .04], [x1 + o, -1.9], [x0 - o, -1.9]], A = [xc, Y + q.ph, -.35]; G.lid(B, Y, p.metal);
      for (let i = 0; i < 6; i++) { const u = B[i], v = B[(i + 1) % 6], y = Y + .07; G.q([u[0], Y, u[1]], [v[0], Y, v[1]], [v[0], y, v[1]], [u[0], y, u[1]], p.metal); tri(G, [[u[0], y, u[1]], [v[0], y, v[1]], A], m); } return; }
    const [h0, h1] = half, c = (h0 + h1) / 2, W = h1 - h0, S = G.sub((x, y, d) => [h0 + x, y, d]), Y = T + q.ph, ww = .9, wy = T + .05, wh = 1.35, zb = -5;
    if (q.hi) { const y0 = q.y0, g = .55, w3 = 1.0, u = (q.w - g - 2 * w3) / 2, O = [u, u + w3 + g].map(x => ({ x, y: q.y3 + .6, w: w3, h: 1.98, fy: q.y3, fh: 2.7, tr: [.5], div: [] })); wall(G.sub((x, y, d) => [x0 + x, y, d]), q.w, y0, T, O, p); }
    S.wall(W, T - .01, [[0, T - .01], [W, T - .01], [W, T + .02], [W / 2, Y], [0, T + .02]], [{ x: (W - ww) / 2, y: wy, w: ww, h: wh, fy: T - 1, fh: 3, tr: [], div: [] }], p.wall, .19, p.frame, {});
    G.q([c, Y, .02], [h0, T, .02], [h0, T, zb], [c, Y, zb], p.roof, [0, 0, 0, 3.6, 5, 3.6, 5, 0]); G.q([h1, T, .02], [c, Y, .02], [c, Y, zb], [h1, T, zb], p.roof, [0, 3.6, 0, 0, 5, 0, 5, 3.6]); tri(G, [[h1, T, zb], [h0, T, zb], [c, Y, zb]], p.wall);
    for (const s of [-1, 1]) { const u = s < 0 ? h0 : h1, P = [[u, T - .10, .05], [c, Y - .12, .05], [c, Y + .05, .05], [u, T + .07, .05]], V = [[u, T + .07, .05], [c, Y + .05, .05], [c, Y + .05, -.25], [u, T + .07, -.25]], k = X => s < 0 ? X : [X[1], X[0], X[3], X[2]]; G.q(...k(P), p.metal); G.q(...k(V), p.metal); } };
  // Sixth round. 'low': after the brick fronts of 616 to 626 3rd St NE (1892), where a broad, low triangle sits over the bay with three windows tucked under it.
  // Square bay, same material to the top, a thin plain coping, and the middle window a little taller. Pitch about 30 degrees.
  const low = (G, q, y3, T, p, sy, wh) => { const m = p.bay || p.wall, W = q.w - 2 * q.s, x0 = q.x + q.s, S = G.sub((x, y, d) => [x0 + x, y, q.pj + d]), c = W / 2, Y = T + q.ph, g = .16, e = .27, ww = (W - 2 * e - 2 * g) / 3, zb = -3.4, y = y3 + sy, O = [0, 1, 2].map(i => ({ x: e + i * (ww + g), y, w: ww, h: wh + (i === 1 ? .46 : 0), fy: y3, fh: 3.1, tr: [], div: [] }));
    S.wall(W, y3, [[0, y3], [W, y3], [W, T], [c, Y], [0, T]], O, m, .17, p.frame, {}); S.box(e - .05, W - e + .05, y - .08, y, -.02, .06, p.trim, 'x');
    const R = (a, b, z) => [x0 + a, b, z]; G.q(R(c, Y, q.pj), R(0, T, q.pj), R(0, T, zb), R(c, Y, zb), p.roof, [0, 0, 0, 2, 4, 2, 4, 0]); G.q(R(W, T, q.pj), R(c, Y, q.pj), R(c, Y, zb), R(W, T, zb), p.roof, [0, 2, 0, 0, 4, 0, 4, 2]); tri(G, [R(W, T, zb), R(0, T, zb), R(c, Y, zb)], p.wall);
    for (const s of [-1, 1]) { const u = s < 0 ? -.05 : W + .05, z = q.pj + .07, k = X => s < 0 ? X : [X[1], X[0], X[3], X[2]], t = .15; G.q(...k([R(u, T - .06, z), R(c, Y - .03, z), R(c, Y + t, z), R(u, T + t - .03, z)]), p.trim); G.q(...k([R(u, T + t - .03, z), R(c, Y + t, z), R(c, Y + t, z - .34), R(u, T + t - .03, z - .34)]), p.trim); G.q(...k([R(c, Y - .03, z), R(u, T - .06, z), R(u, T - .06, q.pj), R(c, Y - .03, q.pj)]), p.trim); G.q(...k([R(u, T - .06, z - .34), R(u, T - .06, z), R(u, T + t - .03, z), R(u, T + t - .03, z - .34)]), p.trim); } };
  // Final round. 'point': the shingled point of the painted rows, over an angled bay. Tile red or slate, a crisp dark eave, thin hips, and a small plain cap instead of a finial.
  const point = (G, q, T, p) => { const o = .27, h = q.ph, y = T + .05, xc = q.x + q.w / 2, m = q.tile ? mat(q.tile, 7) : p.roof, hip = shade(m, .72), B = [[q.x - o, .1], [q.x + q.s - o * .45, q.pj + o], [q.x + q.w - q.s + o * .45, q.pj + o], [q.x + q.w + o, .1], [q.x + q.w + o, -1.5], [q.x - o, -1.5]], A = [xc, y + h, -.22];
    for (let i = 0; i < 6; i++) { const u = B[i], v = B[(i + 1) % 6]; tri(G, [[u[0], y, u[1]], [v[0], y, v[1]], A], m); if (i < 4) { const k = .035, d = i < 2 ? -1 : 1; G.q([u[0] - k, y + .015, u[1] + .035], [u[0] + k, y + .015, u[1] + .035], [xc + .012, A[1] + .015, A[2] + .035], [xc - .012, A[1] + .015, A[2] + .035], hip); } }
    G.box(xc - .07, xc + .07, A[1] - .16, A[1] + .015, A[2] - .07, A[2] + .07, hip); };
  // the way in: a deep reveal, a solid door with one tall pane, glass over it, a number, a lamp
  function entry(G, d, b, p) { const z = -(d.dep || .5), h = d.h || 2.62, dh = 2.13, x0 = d.x, x1 = d.x + d.w, F = { fy: b, fh: 2.9, rw: 2.4, id: d.id || 40 }; const lm = d.wood ? p.wood : p.trim;
    G.q([x0, b + .005, z], [x1, b + .005, z], [x1, b + .005, .02], [x0, b + .005, .02], p.stoop); G.win(x0, b + dh + .05, d.w, h - dh - .05, z, p.frame, F); G.box(x0, x1, b + dh, b + dh + .07, z - .02, z + .08, p.frame, 'x'); const lw = Math.min(1.0, d.w - .1), a = x0 + (d.w - lw) / 2; for (const [u, v] of [[x0, a], [a + lw, x1]]) if (v - u > .01) G.box(u, v, b, b + dh, z - .02, z + .07, p.frame);
    G.box(a, a + lw, b + .01, b + dh, z - .01, z + .045, p.door); if (G.F) { G.win(a + lw * .5 - .17, b + .95, .34, .98, z + .032, p.door, { ...F, t: .025, p: .03 }); G.box(a + .14, a + lw - .14, b + .22, b + .72, z + .045, z + .056, shade(p.door, 1.12)); G.box(a + lw - .11, a + lw - .08, b + .92, b + 1.22, z + .06, z + .10, mat('#b99a62', M.satin)); }
    if (d.surround !== 0) { const t = .16; for (const [u, v] of [[x0 - t, x0], [x1, x1 + t]]) G.box(u, v, b, b + h, -.02, .055, lm); G.box(x0 - t, x1 + t, b + h, b + h + .24, -.02, .075, lm, 'x'); if (d.hood) { G.box(x0 - .26, x1 + .26, b + h + .24, b + h + .31, -.02, .62, p.metal, 'x'); G.lamp((x0 + x1) / 2, b + h + .235, .3, .05); } }
    if (G.F) { G.box(x1 + .27, x1 + .37, b + 1.72, b + 2.0, 0, .10, p.metal); G.lamp(x1 + .32, b + 1.72, .05, .035); root.V9.text(G, String(d.no || ''), (x0 + x1) / 2 - root.V9.textWidth(String(d.no || ''), .13) / 2, b + h + .055, .076, .13, p.metal); }
    if (d.bells && G.F) { G.box(x0 - .115, x0 - .035, b + 1.22, b + 1.50, .05, .075, p.metal); } }

  // --- a whole front ---
  // o: b floor level, f floor height, up brick floors, top 'cornice' | 'slim' | 'mansard', bays [{x,w,s,pj,lo,hi,two}], cols [{x,w,skip}] windows between, doors
  function build(G, c, o) {
    const p = RH.PAL[o.pal], { w, d } = c, b = o.b, f = o.f, n = o.up, Y = i => b + i * f, T_ = Y(n) + (o.top === 'mansard' ? .30 : .52), bays = o.bays || [], wh = o.wh || 1.95, sy = o.sy || .62, tr = o.tr || [.5], run = G.run(outline(w, bays)), W = (x, ww, i, h) => ({ x, y: Y(i) + sy, w: ww, h: Math.min(h || wh, f - sy - .30), fy: Y(i), fh: f - .3, tr }); c.door = o.doors[0].x + o.doors[0].w / 2; c.reach = 1.3; if (bays.length) c.out.bay = [bays[0].x, bays[bays.length - 1].x + bays[bays.length - 1].w, bays[0].pj];
    // flat parts of the front, between the bays
    const E = [0]; for (const q of bays) E.push(q.x, q.x + q.w); E.push(w); for (let k = 0; k < E.length; k += 2) { const a = E[k], e = E[k + 1]; if (e - a < .02) continue; const O = []; for (const q of o.doors) if (q.x > a - .01 && q.x < e) O.push({ x: q.x - a, y: b, w: q.w, h: q.h || 2.62, k: 'open', rev: q.dep || .5, line: q.wood ? p.wood : shade(p.wall, .92), sill: 0 });
      for (const q of o.cols || []) if (q.x > a - .01 && q.x < e) for (let i = 0; i < n; i++) if (!(q.skip || []).includes(i)) O.push({ ...W(q.x - a, q.w, i), div: q.div || [] }); wall(G.sub((x, y, z) => [a + x, y, z]), e - a, 0, T_, O, p); if (o.ribs !== 0) for (const q of o.doors) if (q.x > a - .01 && q.x < e && n > 1 && o.over) ribs(G, q.x + .02, q.x + q.w - .02, Y(1) + .1, Y(1) + sy - .1, p); }
    // the bays: a wide flat front, firm brick corners, one narrow window in each cheek
    for (const q of bays) { const pb = p.bay ? { ...p, wall: p.bay, trim: p.metal, mod: 1 } : p, B = G.run([[q.x, 0], [q.x + q.s, q.pj], [q.x + q.w - q.s, q.pj], [q.x + q.w, 0]]), hi = q.hi || n, y0 = q.lo ? Y(q.lo) - .3 : 0, y1 = hi === n ? T_ : Y(hi) + .15; for (let k = 0; k < 3; k++) { const S = B.seg(k), O = []; if (S.len < .3) continue; const cutTop = q.peak === 'low' && k === 1; for (let i = q.lo || 0; i < hi - (cutTop ? 1 : 0); i++) { if (k === 1) { const m = q.m || .26, g = .20; if (q.two !== 0) { const ww = (S.len - 2 * m - g) / 2; O.push(W(m, ww, i), W(m + ww + g, ww, i)); } else O.push({ ...W(m, S.len - 2 * m, i), div: p.mod ? [] : [.5] }); } else if (S.len > .78 && q.cheek !== 0) { const ww = Math.min(.62, S.len - .40); O.push({ ...W((S.len - ww) / 2, ww, i), bare: q.s < .1 }); } }
        wall(S, S.len, y0, cutTop ? Y(n - 1) : y1, O, pb, { rev: .15 }); if (k === 1) for (let i = (q.lo || 0) + 1; i < hi; i++) ribs(S, .27, S.len - .27, Y(i) - .02, Y(i) + sy - .16, pb); }
      if (p.fin && q.fins !== 0) { const S = B.seg(1), m = q.m || .26, c = S.len / 2; for (const u of [.05, m - .08, c - .03, c + .03, S.len - m + .08, S.len - .05]) S.box(u - .024, u + .024, b, y1 - (q.peak ? .28 : .24), 0, .15, p.fin); }
      G.lid([[q.x, 0], [q.x + q.s, q.pj], [q.x + q.w - q.s, q.pj], [q.x + q.w, 0]], y1 - .02, p.flat); if (y0 > 0) G.lid([[q.x, 0], [q.x + q.s, q.pj], [q.x + q.w - q.s, q.pj], [q.x + q.w, 0]], y0, p.trim); if (hi < n) B.ledge(0, B.len, y1 - .12, y1 + .03, -.2, .07, p.metal); }
    // base course and cornice follow the bays round
    { const cut = [0, ...o.doors.flatMap(q => [q.x - .17, q.x + q.w + .17]).map(x => sAt(run, x)), run.len]; for (let k = 0; k < cut.length; k += 2) if (cut[k + 1] - cut[k] > .03) { run.strip(cut[k], cut[k + 1], 0, b - .02, .03, p.base, 'x'); run.ledge(cut[k], cut[k + 1], b - .03, b + .06, 0, .055, p.trim); } }
    if (bays.some(q => q.peak === 'twin')) { bays.forEach((q, i) => crest(G, { ...q, y0: Y(q.hi || n) - .1, y3: Y(q.hi || n) }, T_, p, [w * i / bays.length, w * (i + 1) / bays.length])); }
    else if (bays.some(q => q.peak)) { for (let k = 0; k < E.length; k += 2) if (E[k + 1] - E[k] > .05) cornice(G.run([[E[k], 0], [E[k + 1], 0]]), T_, p, 'full'); for (const q of bays) if (q.peak === 'point') { cornice(G.run([[q.x, 0], [q.x + q.s, q.pj], [q.x + q.w - q.s, q.pj], [q.x + q.w, 0]]), T_, p, 'full'); point(G, q, T_, p); } else if (q.peak === 'low') low(G, q, Y(n - 1), T_, p, sy, wh); else if (q.peak === 'lantern') crest(G, q, T_, p); else if (q.peak) peak(G, q, T_, p, b); else cornice(G.run([[q.x, 0], [q.x + q.s, q.pj], [q.x + q.w - q.s, q.pj], [q.x + q.w, 0]]), T_, p, 'full'); }
    else cornice(run, T_, p, o.top === 'slim' ? 'slim' : o.top === 'mansard' ? 'slim' : 'full');
    if (o.top !== 'mansard') for (const q of bays) if (q.cap) spire(G, q, T_ + .05, p);
    for (const x of o.pipes || []) { G.box(x - .04, x + .04, .1, T_ - .5, .02, .10, p.metal); G.box(x - .11, x + .11, T_ - .62, T_ - .36, .01, .16, p.metal); }
    for (const q of o.doors) { entry(G, q, b, p); steps(G, q.x - .16, q.w + .32, b, p, q); }
    // top
    let H = T_; if (o.top === 'mansard') { const y0 = T_ - .04, y1 = Y(n + 1) + .12, z0 = p.mod ? -.03 : -.32, z1 = p.mod ? -.75 : -1.02, R = z => p.roof, L = Math.hypot(y1 - y0, z1 - z0); H = y1; G.q([0, y0, z0], [w, y0, z0], [w, y1, z1], [0, y1, z1], p.roof, [0, 0, w, 0, w, L, 0, L]); G.q([0, y0, 0], [w, y0, 0], [w, y0, z0], [0, y0, z0], p.metal); G.box(0, w, y1 - .05, y1 + .10, z1 - .12, z1 + .08, p.metal, 'x');
      for (const [x, ww] of o.dorm) { const yb = Y(n) + .72, h = o.dh || 1.62, zf = z0 + .02, t = .09, yt = yb + h; for (const X of [x - t, x + ww]) { G.box(X, X + t, yb - .1, yt + .04, z1 - .1, zf - .07, p.roof); G.box(X, X + t, yb - .1, yt + .04, zf - .07, zf, p.dorm); } G.box(x - t - .06, x + ww + t + .06, yt + .02, yt + .13, z1 - .1, zf + .10, p.dorm, 'x'); G.box(x - t - .02, x + ww + t + .02, yb - .12, yb, z0 - .3, zf + .05, p.dorm, 'x'); G.win(x, yb, ww, h, zf - .09, p.frame, { fy: Y(n), fh: 2.5, tr: tr, div: ww > 1.2 && !p.mod ? [.5] : [] }); }
      for (const x of [0, w - .22]) { const prof = [[.03, 0], [.03, y0 + .15], [z0 + .12, y0 + .15], [z1 + .12, y1 + .22], [-d, y1 + .22], [-d, 0]]; for (const X of [x, x + .22]) G.K.fan(prof.map(([z, y]) => [X, y, z]), p.wall.c, p.wall.m, s => [s[2], s[1]]); const top = prof.slice(1, 5); for (let i = 0; i < 3; i++) G.q([x - .02, top[i][1] + .01, top[i][0]], [x + .24, top[i][1] + .01, top[i][0]], [x + .24, top[i + 1][1] + .01, top[i + 1][0]], [x - .02, top[i + 1][1] + .01, top[i + 1][0]], p.metal); G.q([x, y0 - .1, .03], [x + .22, y0 - .1, .03], [x + .22, y0 + .15, .03], [x, y0 + .15, .03], p.wall); }
      G.lid([[0, z1], [w, z1], [w, -d], [0, -d]], y1 - .05, p.flat); }
    else { G.lid([[0, 0], [w, 0], [w, -d], [0, -d]], T_ - .35, p.flat); for (const x of [0, w - .22]) { G.box(x, x + .22, T_ - .36, T_ + .02, -d, -.05, p.wall); G.box(x - .01, x + .23, T_ + .02, T_ + .05, -d, -.2, p.metal, 'z'); } }
    // side walls: plain against a neighbor, a few small windows where the side is open
    for (const s of [0, 1]) { const open = s ? c.gr : c.gl, Z = G.sub(s ? (x, y, z) => [w + z, y, -x] : (x, y, z) => [-z, y, -d + x]), nn = o.top === 'mansard' ? n + 1 : n, O = []; if (open) for (let i = 0; i < nn; i++) for (const u of o.side || [2.6, 6.2, 11.2, 14.2]) if (u + 1 < d) O.push({ x: s ? u : d - u - .8, y: Y(i) + .95, w: .8, h: 1.45, fy: Y(i), fh: f - .3, tr }); const y1 = o.top === 'mansard' ? T_ : T_ - .02; wall(Z, d, 0, y1, [], p); if (open) for (const q of O) { Z.win(q.x, q.y, q.w, q.h, .012, p.frame, q); sill(Z, q, p); } if (open) { Z.strip; Z.box(0, d, 0, b, -.01, .03, p.base, 'x'); } }
    // garden side
    { const Z = G.sub((x, y, z) => [w - x, y, -d - z]), nn = o.top === 'mansard' ? n + 1 : n, O = [], k = Math.max(2, Math.round(w / 2.4)), top = o.top === 'mansard' ? H + .1 : T_; for (let i = 0; i < nn; i++) for (let j = 0; j < k; j++) { const x = .4 + (w - .8) * (j + .5) / k - .6; O.push({ x, y: Y(i) + (j ? .62 : .05), w: 1.2, h: j ? 1.85 : 2.3, fy: Y(i), fh: f - .3, tr: j ? tr : [] }); } wall(Z, w, 0, top, O, p); }
    G.box(w * .35, w * .35 + .95, H - .3, H + .55, -d * .55, -d * .55 + .95, p.flat); G.box(w * .35 + 1.4, w * .35 + 2.1, H - .3, H + .45, -d * .55, -d * .55 + .8, p.flat);
    return { b, f, Y, T: T_, H };
  }
  // distance along the front line at which it reaches x on a flat part
  const sAt = (R, x) => { for (let i = 0; i < R.pts.length - 1; i++) { const a = R.pts[i], b = R.pts[i + 1]; if (Math.abs(a[1]) < .001 && Math.abs(b[1]) < .001 && x >= a[0] - .5 && x <= b[0] + .001) return R.L[i] + Math.max(0, x - a[0]); } return R.len; };
  RH.build = build;
  Studies.add('RH', { name: 'Rowhouse sixplex', site: 'rowhouse', pal: [{ n: 'Study', swatch: [150, 90, 70] }], look: { room: 1, linen: .75, lamp: .9 }, draw(G, c) { const s = RH.now; build(G, { ...c, gl: s.gl, gr: s.gr, out: c.out, get door() { return c.door; }, set door(v) { c.door = v; }, get reach() { return c.reach; }, set reach(v) { c.reach = v; } }, s.o); } });
})(window);
