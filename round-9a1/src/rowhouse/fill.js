// Trial: draws an approved rowhouse on every part that lotfill.js lays out. Design review only; not used by the public map.
// RH.fill leaves a lot as it is today if the homes drawn would differ from the homes counted by the map's own engine.
(root => {
  const RH = root.RH, FT = 3.28084, S = RH.specs, hash = k => { let h = k ^ 0x9e3779b9; h = Math.imul(h ^ h >>> 16, 0x45d9f3b); h = Math.imul(h ^ h >>> 16, 0x45d9f3b); return (h ^ h >>> 16) >>> 0; };
  // Seven color families. lotfill.js says which one a spot on the street takes, so neighbors almost never share one.
  const FAMILY = [['redBrick', 'barnRed', 'burgundy', 'plumBrick'], ['pale', 'white'], ['blue', 'navy'], ['orange', 'rose', 'pink'], ['forest', 'sage'], ['butter'], ['coal']];
  // One front for a given width: a door, then a bay of a fixed size or even windows.
  function front(pal, no, w, h, roof) {
    const o = RH.slim(pal, no, w, 0); if (w > 5.1 && w < 8.6 && h % 5 < 3) { const free = w - 2.45, bw = Math.min(3.5, free); o.cols = [o.cols[0]]; o.bays = [{ x: 2.05 + (free - bw) / 2, w: bw, s: .54, pj: .85, cap: 0 }]; return RH.roofed(o, pal, roof); }
    const n = Math.max(2, Math.round((w - .6) / 1.95)), a = .55, z = w - 1.5; o.cols = Array.from({ length: n }, (_, i) => ({ x: a + (z - a) * i / (n - 1), w: .95, ...(i ? {} : { skip: [0] }) })); return o;
  }
  // plan: [{ k, z, shops, front, homes, no }] in street order, as the engine's worker hands it to the page
  RH.fill = (name, plan) => {
    const Q = root.Zoning, E = root.SimpleEngine, [X0, Y0] = root.Stage.X.origin(), ids = [], log = []; let want = 0, got = 0;
    for (const p of plan) {
      const l = root.rezone.lotOf(p.k), r = E.design(l, p.z, p.shops, p.front).res, f = r.frame, L = root.LotFill.layout(Q, E.site(l).ring, r, p.z, p.front), ok = L && L.homes === p.homes && r.homes === p.homes; want += p.homes;
      log.push([p.no, ok ? L.how : 'left', ok ? L.parts.map(b => b.w.toFixed(1)).join(' + ') : '', ok ? 'back ' + Math.round(L.parts[0].v) + ', deep ' + Math.round(L.parts[0].d) : '', p.homes]); if (!ok) continue; got += L.homes;
      const B = L.parts.map((b, i) => { const q = hash(p.k * 31 + i * 977), m = (b.u + b.w / 2) / FT + f.u0, v = b.v / FT + f.v0, pool = FAMILY[root.LotFill.family(f.o[0] + f.t[0] * m + f.n[0] * v, f.o[1] + f.t[1] * m + f.n[1] * v, f.t)], pal = pool[q % pool.length]; return { u: b.u / FT, w: b.w / FT, v: b.v / FT, d: b.d / FT, n: 3, H: 10.2, homes: b.homes, gl: b.gl, gr: b.gr, o: front(pal, i ? 0 : p.no, b.w / FT, q >>> 16, ['flat', 'point', 'flat', 'low', 'flat'][(q >>> 8) % 5]) }; });
      const o = [f.o[0] + f.t[0] * f.u0 + f.n[0] * f.v0, f.o[1] + f.t[1] * f.u0 + f.n[1] * f.v0], id = 'F-' + name + '-' + p.k; S[id] = { hood: B[0].v > 3 ? 'lawn-detached' : undefined, host: p.k, lots: [p.k], o: [o[0] + X0, o[1] + Y0], t: f.t, n: f.n, w: f.u1 - f.u0, depth: f.v1 - f.v0, b: B }; ids.push(id);
    }
    RH.fills = { ...(RH.fills || {}), [name]: ids }; return { ids: ids.length, counted: want, drawn: got, log };
  };
})(window);
