// V02 Carved house, Round 9A.1. One fired-clay shape, walls and roof alike, under a single long slope. One tall cut runs from the garden to just under the ridge: the shared door at its foot, two balconies above.
// Inside the cut the clay is glazed, the way a cut fruit shows another color. No timber room, no trim, one window size.
(root => {
  const { Kit9, Mat9: M, Studies, S9 } = root, { mat, shade } = Kit9, W0 = 10.2;
  const pal = [
    { n: 'Pale clay, sea-green glaze', swatch: [216, 204, 184], wall: mat('#d9cdb8', 1), roof: mat('#cfc2ac', 7), glaze: mat('#7fa596', M.glaze), slab: mat('#a9c0b2', M.render), frame: mat('#8a6442', M.beam), lining: mat('#cfc2ab', M.render), metal: mat('#3f5a50', M.satin), hand: mat('#c39a6a', M.beam), stone: mat('#bcb5a7', M.render), light: mat('#efe8da', M.render), door: mat('#b5532f', M.satin) },
    { n: 'Rose clay, cream glaze', swatch: [188, 134, 112], wall: mat('#bd8570', 1), roof: mat('#b27a66', 7), glaze: mat('#e6d8b8', M.glaze), slab: mat('#e3d8c0', M.render), frame: mat('#6d4a33', M.beam), lining: mat('#b07c68', M.render), metal: mat('#6b4a3c', M.satin), hand: mat('#c39a6a', M.beam), stone: mat('#bcb5a7', M.render), light: mat('#efe8da', M.render), door: mat('#35584c', M.satin) }];
  Studies.add('V02', { name: '02 Carved house, revised', site: 'chevy-chase', rev: 'S02', pal, look: { room: 1, linen: 1, lamp: 1 }, note: 'Early look, not finished. Planning figure: 6 homes; two on each floor, one bedroom and a study.', draw(G, c) {
    const { d, H, p } = c, x0 = (c.w - W0) / 2, x1 = x0 + W0, zf = -.85, b = .2, f = 3.05, Y = i => b + i * f, top = H - .06, xr = 8.15, hl = 7.3, hr = top - (W0 - xr) * .72, h = x => x < xr ? hl + (top - hl) * x / xr : top - (x - xr) * .72, F = G.sub((x, y, z) => [x0 + x, y, z + zf]);
    const a = 5.8, e = 9.0, dep = 2.2, t = x => h(x) - .8, ww = 1.2, W = (x, i, o = {}) => ({ x, y: Y(i) + .4, w: ww, h: 2.3, fy: Y(i), fh: 2.75, ...o });
    // the front on either side of the cut, and the clay carried over it
    F.wall(a, 0, [[0, 0], [a, 0], [a, h(a)], [0, h(0)]], [W(.85, 0), W(2.45, 0), W(4.05, 0), W(.85, 1), W(2.45, 1), W(4.05, 1), W(4.05, 2, { h: 1.95 })], p.wall, .36, p.frame, { line: p.lining });
    const R = F.sub((x, y, z) => [x + e, y, z]); R.wall(W0 - e, 0, [[0, 0], [W0 - e, 0], [W0 - e, h(W0)], [0, h(e)]], [], p.wall, 0, p.frame);
    for (const [u, v] of [[a, xr], [xr, e]]) { F.q([u, t(u), 0], [v, t(v), 0], [v, h(v), 0], [u, h(u), 0], p.wall, [u, t(u), v, t(v), v, h(v), u, h(u)]); F.q([u, t(u), -dep], [v, t(v), -dep], [v, t(v), 0], [u, t(u), 0], p.glaze, [u, 0, v, 0, v, dep, u, dep]); }
    // inside the cut
    F.q([a, 0, 0], [a, 0, -dep], [a, t(a), -dep], [a, t(a), 0], p.glaze, [0, 0, dep, 0, dep, t(a), 0, t(a)]); F.q([e, 0, -dep], [e, 0, 0], [e, t(e), 0], [e, t(e), -dep], p.glaze, [0, 0, dep, 0, dep, t(e), 0, t(e)]);
    const cw = e - a, K = F.sub((x, y, z) => [x + a, y, z - dep]), y1 = Y(1) - .28; K.wall(cw, y1, [[0, y1], [cw, y1], [cw, t(e)], [xr - a, t(xr)], [0, t(a)]], [1, 2].map(i => ({ x: .4, y: Y(i) + .02, w: cw - .8, h: 2.35, div: [.5], fy: Y(i), fh: 2.75, sill: 0 })), p.glaze, .1, p.frame);
    S9.entry(F, a, e, b, y1 - b, dep, p, { no: '5435' }); F.box(a + .08, a + .5, b + .42, b + .48, -1.85, -.5, p.hand, 'z'); F.box(a + .1, a + .46, b, b + .42, -1.7, -.65, p.glaze, 'z');
    for (const i of [1, 2]) { const y = Y(i); F.box(a, e, y - .28, y, -dep, -.16, p.slab, 'x'); const z = -.24; F.box(a, e, y + 1.02, y + 1.065, z - .035, z + .035, p.hand, 'x'); F.box(a, e, y + .08, y + .11, z - .012, z + .012, p.metal, 'x'); if (!G.B.far9) { const n = Math.round(cw / (G.F ? .1 : .3)); for (let k = 1; k < n; k++) { const x = a + cw * k / n; F.box(x - .008, x + .008, y + .11, y + 1.02, z - .02, z + .02, p.metal, 'y', 'tu'); } } F.lamp((a + e) / 2, (i === 1 ? Y(2) - .28 : t(6.9)) - .01, -1.2, .09); }
    F.chair(a + .8, Y(1), -1.2, .5, p.hand); F.table(a + 1.4, Y(1), -1.0, .28, p.light); F.chair(e - .8, Y(2), -1.1, -.6, p.hand); F.pot(a + .45, Y(2), -.7, p.stone, 1.1);
    // the roof is the same clay, folded once; no fascia, a hidden gutter
    const zb = -(d + zf); for (const [u, v] of [[0, xr], [xr, W0]]) { const s = Math.hypot(v - u, h(v) - h(u)); F.q([u, h(u) + .015, .012], [v, h(v) + .015, .012], [v, h(v) + .015, zb], [u, h(u) + .015, zb], p.roof, [0, 0, 0, s, -zb, s, -zb, 0]); F.q([u, h(u) - .05, .012], [v, h(v) - .05, .012], [v, h(v) + .015, .012], [u, h(u) + .015, .012], shade(p.wall, .97)); }
    for (const z of [-6.4, -10.2, -14]) { const u = 4.4, v = 5.8; F.q([u, h(u) + .08, z], [v, h(v) + .08, z], [v, h(v) + .08, z - 1.3], [u, h(u) + .08, z - 1.3], { c: [60, 40, 160], m: M.room }, [0, 0, 1, 0, 1, 1.4, 0, 1.4]); F.box(u - .05, u, h(u), h(u) + .1, z - 1.3, z, p.metal, 'z'); }
    S9.sides(G, x0, x1, zf, d, [h(0), h(W0)], Y, 3, p); S9.rear(G, x0, x1, d, [[0, h(W0)], [W0 - xr, top], [W0, h(0)]], Y, 3, p);
    G.box(x0, x1, 0, b, zf - .3, zf, p.stone, 'x', 'f'); S9.yard(G, c, p, x0, x1, x0 + (a + e) / 2, { one: 1, bench: 0 }); c.report = { homes: 6 };
  } });
})(window);
