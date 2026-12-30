// V06 The Shelf, Round 9A.1. A stack of front porches. Three homes to a floor, each with its own porch 2.4 m deep between tall posts; slats and climbers in the narrow gaps between homes; one deep eave over all of it.
(root => {
  const { Kit9, Mat9: M, Studies, V9, L9 } = root, { mat, shade } = Kit9;
  const pal = [
    { n: 'Dark bronze frame, warm larch', swatch: [84, 70, 58], frame: mat('#574a40', M.beam), slab: mat('#574a40', M.beam), bar: mat('#3f3832', M.satin), wood: mat('#d9b88c', M.board), beam: mat('#dcbd93', M.beam), slat: mat('#cda87a', M.beam), hand: mat('#c39a6a', M.beam), bronze: mat('#3f3832', M.satin), stone: mat('#b7b0a2', M.render), deck: mat('#a98a66', M.beam), light: mat('#d8d0c0', M.render), back: mat('#a9765c', 1), roof: mat('#5a4f46', M.seam) },
    { n: 'Deep green frame, warm larch', swatch: [52, 82, 68], frame: mat('#41604f', M.beam), slab: mat('#3b5748', M.beam), bar: mat('#2f463b', M.satin), wood: mat('#d9b88c', M.board), beam: mat('#dcbd93', M.beam), slat: mat('#cda87a', M.beam), hand: mat('#c39a6a', M.beam), bronze: mat('#33463c', M.satin), stone: mat('#b7b0a2', M.render), deck: mat('#a98a66', M.beam), light: mat('#d8d0c0', M.render), back: mat('#a9765c', 1), roof: mat('#5c6f63', M.seam) },
    { n: 'Weathered timber frame, dark glass frames', swatch: [170, 158, 138], frame: mat('#a3978a', M.beam), slab: mat('#94897c', M.beam), bar: mat('#4c4a45', M.satin), wood: mat('#cfa97c', M.board), beam: mat('#d4b185', M.beam), slat: mat('#a99c8a', M.beam), hand: mat('#8d8172', M.beam), bronze: mat('#45443f', M.satin), stone: mat('#b2aca0', M.render), deck: mat('#a08a70', M.beam), light: mat('#d8d0c0', M.render), back: mat('#a9765c', 1), roof: mat('#77776f', M.seam) }];
  Studies.add('V06', { name: '06 The Shelf, revised', site: 'dupont-circle', rev: 'S06', pal, look: { room: 1, linen: .9, lamp: 1 }, note: 'Planning figure: 31 homes. These plans: 31.', draw(G, c) {
    const { w, d, H, n } = c, g = c.g || 3.35, f = (H - g) / (n - 1), p = { ...c.p, metal: c.p.bronze }, GY = .2, Y = i => i ? g + (i - 1) * f : GY, D = 2.4, N = 3, gap = .34, hw = (w - gap * (N - 1)) / N, pw = .17, top = i => i === n - 1 ? H - .42 : Y(i + 1) - .24, W = G.sub((x, y, z) => [x, y, z - D]), far = G.B.far9; L9.own();
    const cx = w / 2, dw = 3.6; c.door = cx; c.reach = .8;
    for (let k = 0; k < N; k++) { const X = k * (hw + gap), E = X + hw, flip = k === 2, mx = X + hw * .5, at = (a, l) => flip ? E - a - l : X + a;
      // the wall of the home: upright boards, one wide opening for the living room and one for a bedroom, the same on every floor
      for (let i = 0; i < n; i++) { if (!i && k === 1) continue; const y = Y(i), F = { y: y + .03, h: 2.32, fy: y, fh: top(i) - y, sill: 0 }; W.sub((x, v, z) => [X + x, v, z]).wall(hw, i ? y - .24 : 0, top(i), [{ ...F, x: at(.35, 3.5) - X, w: 3.5, div: [.333, .667], rw: 4.4 }, { ...F, x: at(5.1, 1.75) - X, w: 1.75, div: [.5], rw: 3.2 }].sort((a, b) => a.x - b.x), p.wood, .1, p.bronze); }
      // porch floors: a slim painted edge held behind the posts, boards underneath
      for (let i = 1; i < n; i++) { const y = Y(i); G.box(X, E, y - .2, y, -.16, -.07, p.slab, 'x'); G.q([X, y, -.1], [E, y, -.1], [E, y, -D], [X, y, -D], p.deck, [0, X, 0, E, D, E, D, X]); G.q([X, y - .2, -D], [E, y - .2, -D], [E, y - .2, -.1], [X, y - .2, -.1], p.beam, [0, X, 0, E, D, E, D, X]); }
      // posts from the ground to the eave, a pair at each end of a home and one between its two bays
      for (const x of [X, mx - pw / 2, E - pw]) { if (k === 1 && x === mx - pw / 2) { G.box(x, x + pw, Y(1) - .2, H - .3, -.24, 0, p.frame); continue; } G.box(x, x + pw, 0, H - .3, -.24, 0, p.frame); }
      for (let i = 1; i < n; i++) for (const [a, e] of [[X + pw, mx - pw / 2], [mx + pw / 2, E - pw]]) L9.rail(G, a, e, Y(i), -.11, p.bar, p.hand);
      // slats close the sides of every porch, so neighbors do not look in on each other
      for (let i = 0; i < n; i++) { if (k === 1 && !i) continue; for (const x of [X + .06, E - .06]) L9.fin(G, x, Y(i) + .05, top(i), -D + .02, -.26, p.slat); }
      // a sliding screen for some homes, never in front of the living room door
      for (let i = 1; i < n; i++) if ((i * 2 + k) % 3 === 0) { const a = flip ? X + pw + .05 : E - pw - .05 - 1.55; G.screen(a, a + 1.55, Y(i) + .04, top(i) - .02, -.17, p.slat, { dir: 'x', pitch: .105, w: .062, d: .03 }); }
      // someone lives here
      if (G.F) for (let i = 1; i < n; i++) { const s = (i * 3 + k * 2) % 4, y = Y(i), q = flip ? -1 : 1, bx = flip ? E - 2.0 : X + 2.0; if (s < 2) { G.chair(bx - .55, y, -1.35, .5, p.hand); G.table(bx + .15, y, -1.25, .3, p.light); if (s) G.chair(bx + .8, y, -1.4, -.5, p.hand); } if (s !== 1 && root.Land) { const x = bx + q * 2.6; root.Land.pot(G, x, -.75, y, .24, .42, p.stone); root.Land.bush(G, x, y + .36, -.75, .36, .95, root.Land.plants[s ? 'bay' : 'sweetspire']); } }
      for (let i = 1; i < n; i++) if ((i + k) % 2 && root.Land && !far) { const a = flip ? mx + .3 : X + .35, e = a + 2.6, y = Y(i); G.box(a, e, y + .02, y + .34, -.52, -.2, p.slab, 'x', 't'); for (let x = a + .15; x < e - .1; x += .26) root.Land.put(G, ['sedge', 'geranium', 'feather', 'catmint'][(x * 1.7 + i | 0) % 4], x, y + .3, -.36, .95); } }
    for (let k = 1; k < N; k++) { const x = k * (hw + gap) - gap / 2; W.box(x - gap / 2 - .02, x + gap / 2 + .02, 0, H - .3, -.05, 0, p.wood); L9.vine(G, x, .3, k === 1 ? H * .78 : H * .56, -.12, 1.25); }
    // the eave: rafters carried out past the posts, thin roof on top
    { const o = .75, y = H - .42; W.box(0, w, y - .02, H - .06, -.12, 0, p.wood); G.box(0, w, y, y + .2, -.2, -.05, p.frame, 'x'); const m = Math.round(w / (far ? 2 : .62)); for (let i = 0; i <= m; i++) { const x = .04 + (w - .08) * i / m; G.box(x - .035, x + .035, H - .24, H - .06, -D, o - .05, p.beam, 'z'); } G.box(-.05, w + .05, H - .06, H + .04, -D - .5, o, p.roof, 'x', 'u'); G.q([0, H - .06, -D], [w, H - .06, -D], [w, H - .06, o], [0, H - .06, o], p.beam, [0, 0, 0, w, 3, w, 3, 0]); G.q([0, H - .3, -D - .4], [w, H - .3, -D - .4], [w, H - .3, -d], [0, H - .3, -d], mat('#aeaba2', M.render)); }
    // the shared door: the ground floor of the middle porch, lined in timber
    { const X = hw + gap, E = X + hw, T = W.sub((x, y, z) => [x, y + GY, z]), h = Y(1) - .22 - GY, a = cx - dw / 2, e = cx + dw / 2; V9.lobby(T, a, e, h, { ...p, wood: p.beam }, { d: .7, id: 252 }); for (const [u, v] of [[X, a], [e, E]]) { T.box(u, v, -.2, h, -.08, 0, p.wood); if (G.F) for (const s of [.6, 1.2]) T.box(u + s, u + s + .02, 0, h, 0, .03, p.beam); } if (root.Land) { const L = root.Land; L.bench(T, X + .25, a - .25, 0, .12, { m: p.hand }); L.paving(G, X + .1, E - .1, -D, .0, GY, p.stone); L.number(T, '1625', e + .35, 1.75, .03, .34, p.light); } for (const x of [cx - 1.4, cx + 1.4]) G.lamp(x, Y(1) - .2, -1.2, .09); G.box(e + .3, e + 1.6, GY + .7, GY + 1.35, -D, -D + .1, p.bronze, 'x'); c.ways.push([cx, 0, 2.2, 'home']); }
    // terraces for the ground homes, behind planting
    for (const [a, e, s] of [[0, hw, 0], [w - hw, w, 3]]) { G.q([a, GY, 0], [e, GY, 0], [e, GY, -D], [a, GY, -D], p.stone); G.box(a, e, .0, GY, -.1, 0, p.stone, 'x', 't'); }
    L9.bed(G, .1, cx - 1.35, .05, 4.6, .19, { h: 1.05 }); L9.bed(G, cx + 1.35, w - .1, .05, 4.6, .19, { h: 1.05, shift: 2 });
    L9.rest(G, c, H, p, { from: D });
    c.report = { homes: 31, planned: 31 };
  } });
})(window);
