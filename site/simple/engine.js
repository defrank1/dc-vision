// Works out Simple mode's buildings from lot records alone, for any lot in the city, loaded on the map or not.
// Runs in a worker when it can (it is its own worker file) and in short slices on the page when it cannot. Uses the same rules (zoning.js) as Advanced.
(root => {
  const inWorker = typeof WorkerGlobalScope !== 'undefined' && root instanceof WorkerGlobalScope;
  if (inWorker) importScripts('../vendor/clipper.js', '../zoning.js', 'table.js');
  const Q = root.Zoning || require('../zoning.js'), S = root.SimpleTable || require('./table.js'), FT = Q.FT;
  // Same list as Advanced: these uses never change in an area rezoning.
  const STAY = /^(Educational|Public Service|Embassy|Recreational|Museums|Special Purpose \(Mem|Medical|Health Care)/;
  const undelta = a => { const r = []; let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; r.push([x / 10, y / 10]); } return r; };
  const bbox = r => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of r) { if (p[0] < a) a = p[0]; if (p[1] < b) b = p[1]; if (p[0] > c) c = p[0]; if (p[1] > d) d = p[1]; } return [a, b, c, d]; };
  const meets = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

  // Public parks, reservations, medians and street space (land.json, built from DC GIS). `stay`: whole lots kept free of proposals whatever the preservation
  // setting. `clip`: lots only partly inside, with the outline of the part that can be built on. Nothing is worked out until this has loaded.
  let stayOff = null, clip = null;
  function land(d) { land.v = d.source + '|' + Object.values(d.stay).map(a => a.length).join() + '|' + Object.keys(d.clip).length; stayOff = new Map(); clip = new Map(); for (const [why, L] of Object.entries(d.stay)) for (const k of L) stayOff.set(k, why); for (const [k, v] of Object.entries(d.clip)) clip.set(+k, v); }
  // The part of a lot a building may stand on. Same lot, same record; only the outline, its street edges and its size differ.
  function site(l) { if (l.site || !clip) return l.site || l; const c = clip.get(l.k); if (!c) return l.site = l; const r = [], [gx, gy] = land.at(Math.floor(l.k / 100000)); for (let i = 0; i < c[0].length; i += 2) r.push([c[0][i] / 10 + gx, c[0][i + 1] / 10 + gy]); return l.site = { ...l, ring: r, codes: c[1], sf: c[2], cut: c[3] }; }
  land.at = () => [0, 0]; const place = c => { land.at = ti => [c.tiles[ti][0] * c.ts - c.X0, c.tiles[ti][1] * c.ts - c.Y0]; };

  // One tile's lots as light records. Coordinates are the map's own (meters from X0, Y0), exactly as app.js reads them.
  function parse(ti, d, city) {
    const [tx, ty] = city.tiles[ti], gx = tx * city.ts - city.X0, gy = ty * city.ts - city.Y0;
    const lots = d.l.map((l, i) => ({ k: ti * 100000 + i, zone: city.zones[l[2]], fl: l[3], gfa: l[4], homes: l[5], use: city.uses[l[7]], pud: l[9] >= 0, h: l[10], sf: l[11], ring: undelta(l[12]).map(p => [p[0] + gx, p[1] + gy]), codes: l[13], b: [] }));
    const C = 60, grid = new Map(), at = (b, fn) => { for (let i = Math.floor(b[0] / C); i <= b[2] / C; i++) for (let j = Math.floor(b[1] / C); j <= b[3] / C; j++) fn(i + ',' + j); };
    for (const l of lots) { l.bb = bbox(l.ring); at(l.bb, k => { const q = grid.get(k); q ? q.push(l) : grid.set(k, [l]); }); }
    for (const b of d.b) { const o = lots[b[0]], r = undelta(b[3]).map(p => [p[0] + gx, p[1] + gy]); if (o) o.b.push(r); const A = Math.abs(Q.area(r)); if (A < 25) continue;
      const bb = bbox(r); if (o && bb[0] > o.bb[0] - .6 && bb[1] > o.bb[1] - .6 && bb[2] < o.bb[2] + .6 && bb[3] < o.bb[3] + .6 && o.ring.length < 6) continue;
      const near = new Set(); at(bb, k => { for (const l of grid.get(k) || []) if (l !== o && meets(bb, l.bb)) near.add(l); });
      for (const l of near) if (Q.parea(Q.inter([r], [l.ring])) > Math.max(S.shared.share * A, S.shared.area)) { l.shared = true; if (o) o.shared = true; } }
    return { lots, gx, gy };
  }
  const form = l => /\(Row|Row\)|Townhouse/i.test(l.use) ? 'row' : /\(Sem|Semi/i.test(l.use) ? 'semi' : /\(Det|Detached/i.test(l.use) ? 'detached' : null;
  function setback(l, f) { let v = 1e9; for (const r of l.b) { if (Math.abs(Q.area(r)) < 28) continue; for (const p of r) v = Math.min(v, (p[0] - f.o[0]) * f.n[0] + (p[1] - f.o[1]) * f.n[1]); } return v < 1e8 ? Math.max(0, v) : null; }
  const ratio = z => !z ? 0 : z.open ? 0 : z.far == null ? (z.eq != null ? z.eq : z.street ? 99 : 0) : z.farIz || z.far;

  // The site a design is worked out for. The page calls this too, so a building drawn up close is the one that was counted.
  function design(whole, zone, shops, front) {
    return make(site(whole), zone, shops, front);
  }
  function make(l, zone, shops, front) {
    const z = Q.Z[zone], a = Q.area(l.ring), s = { lots: [l.k], zone, from: l.zone, ring: l.ring, codes: l.codes, area: a, bb: bbox(l.ring), front: z.six ? front : undefined, was: { gfa: l.gfa, homes: l.homes } };
    s.res = Q.design(s, z, { ...S.options, shops, from: l.zone ? Q.lookup(l.zone) : null, unzoned: l.zone === 'UNZONED', map: l.zone !== zone }); if (s.res.fps) s.res.name = z.name || z.k; return s;
  }
  // Plain blocks for the far view: one per straight stretch of the footprint, always inside it, so nothing leans over a street or a neighbor.
  function boxes(r) {
    const f = r.frame, o = [], an = Math.atan2(f.t[1], f.t[0]), h = r.height / FT, put = (a, b, c, d) => { const u = (a + c) / 2, v = (b + d) / 2; o.push(f.o[0] + f.t[0] * u + f.n[0] * v, f.o[1] + f.t[1] * u + f.n[1] * v, c - a, d - b, an, h); };
    for (const P of r.fps) {
      const R = P.map(g => g.map(p => [(p[0] - f.o[0]) * f.t[0] + (p[1] - f.o[1]) * f.t[1], (p[0] - f.o[0]) * f.n[0] + (p[1] - f.o[1]) * f.n[1]])), b = bbox(R.flat()), full = (b[2] - b[0]) * (b[3] - b[1]), A = Q.parea(P); if (A > .995 * full) { put(...b); continue; }
      let X = [...new Set(R.flat().map(p => Math.round(p[0] * 10) / 10))].sort((x, y) => x - y).filter((x, i, a) => !i || x - a[i - 1] > .8), w = b[2] - b[0]; if (X.length > 9) X = Array.from({ length: 9 }, (_, i) => b[0] + w * i / 8); X[0] = b[0]; X[X.length - 1] = b[2];
      const slant = R.some(g => g.some((p, i) => { const q = g[(i + 1) % g.length]; return Math.abs(q[0] - p[0]) > 1.5 && Math.abs(q[1] - p[1]) > 1.5; })); if (slant) { const Y = [X[0]]; for (let i = 1; i < X.length; i++) { const n = Math.max(1, Math.min(4, Math.round((X[i] - X[i - 1]) / 4))), z = X[i - 1]; for (let k = 1; k <= n; k++) Y.push(z + (X[i] - z) * k / n); } X = Y; }
      const line = u => { const v = []; for (const g of R) for (let i = 0; i < g.length; i++) { const p = g[i], q = g[(i + 1) % g.length]; if (p[0] > u !== q[0] > u) v.push(p[1] + (q[1] - p[1]) * (u - p[0]) / (q[0] - p[0])); } v.sort((x, y) => x - y); const s = []; for (let i = 0; i + 1 < v.length; i += 2) s.push([v[i], v[i + 1]]); return s; };
      const meet = (a, c) => { const s = []; for (const x of a) for (const y of c) { const lo = Math.max(x[0], y[0]), hi = Math.min(x[1], y[1]); if (hi - lo > .6) s.push([lo, hi]); } return s; }, L = [];
      const strips = X => { L.length = 0; for (let i = 0; i + 1 < X.length; i++) { const a = X[i], c = X[i + 1]; if (c - a < .3) continue; for (const s of [.02, .25, .5, .75, .98].map(k => line(a + (c - a) * k)).reduce(meet)) { const q = L.find(q => Math.abs(q[2] - a) < .01 && Math.abs(q[1] - s[0]) < .15 && Math.abs(q[3] - s[1]) < .15); if (q) q[2] = c; else L.push([a, s[0], c, s[1]]); } } }, cover = q => Q.parea(Q.inter([[[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]]], R)) / ((q[2] - q[0]) * (q[3] - q[1]));
      strips(X); if (!L.length || L.some(q => cover(q) < .96)) strips(Array.from({ length: 13 }, (_, i) => b[0] + w * i / 12));
      // a block that still leans out of an odd shape is dropped, unless it is the only one
      if (L.length > 1) { const C = L.map(cover), top = Math.max(...C); for (let i = L.length - 1; i >= 0; i--) if (C[i] < .95 && C[i] < top) L.splice(i, 1); }
      if (L.length) L.forEach(q => put(...q)); else { const k = Math.sqrt(Math.min(1, A / Math.max(1, full))) * .7, u = (b[0] + b[2]) / 2, v = (b[1] + b[3]) / 2, d = (b[3] - b[1]) * k / 2; w *= k / 2; put(u - w, v - d, u + w, v + d); }
    }
    return o;
  }
  // The narrowest side of a footprint, for the too-thin test: its bounding box scaled to its real area.
  function narrow(r) { const f = r.frame; let m = 1e9; for (const P of r.fps) { const b = bbox(P[0].map(p => [(p[0] - f.o[0]) * f.t[0] + (p[1] - f.o[1]) * f.t[1], (p[0] - f.o[0]) * f.n[0] + (p[1] - f.o[1]) * f.n[1]])), w = b[2] - b[0], d = b[3] - b[1]; m = Math.min(m, Math.min(w, d) * Math.sqrt(Math.min(1, Q.parea(P) / Math.max(1, w * d)))); } return m; }

  // The two tests every replacement must pass: at least one more home, and no less floor area. Returns the reason it fails, or null.
  const fails = (was, next, keep = 1) => next.homes <= was.homes ? 'homes' : was.gfa > keep * next.gfa ? 'built' : null;
  const family = type => { const g = S.types[type].group, L = Object.keys(S.types).filter(k => S.types[k].group === g); return L.slice(0, L.indexOf(type) + 1); };
  const further = (a, b) => S.far.indexOf(b) > S.far.indexOf(a) ? b : a;

  // Things about the lot itself that keep it as it is at every scale. Landmarks stay whatever the preservation setting is.
  function stays(l, respect) {
    if (l.fl & 1) return 'landmark';
    const pub = stayOff && stayOff.get(l.k); if (pub) return pub;
    if (l.fl & 2 && respect) return 'contributing';
    if (l.fl & 4 || STAY.test(l.use) || !l.use && l.zone === 'UNZONED') return 'public';
    if (l.shared) return 'shared';
    const home = /^Residential/i.test(l.use) && !/Garage|Parking/i.test(l.use); return !l.homes && (home && l.gfa > 0 || !l.use && l.b.length) ? 'unknown' : null;
  }
  // One scale's candidate: the first form in its list that fits and passes. { z, homes, ... } or { why }.
  function candidate(l, type, f) {
    const t = S.types[type], from = Q.lookup(l.zone); if (ratio(from) > t.cap) return { why: 'zoned' };
    const w = (f.u1 - f.u0) * FT, kind = form(l) || (w < 26 ? 'row' : w < 40 ? 'semi' : 'detached'), front = setback(l, f);
    const shops = t.group === 'mix' && !!(f.W >= S.shops.street || S.shops.zone && from && from.nr && !from.pdr || S.shops.use.test(l.use));
    let why = 'small';
    for (const q of t.steps) {
      if (l.sf < q.sf || w < q.w || q.maxW && w > q.maxW || q.maxSf && l.sf > q.maxSf || q.form && q.form !== kind) continue;
      const r = make(l, q.zone, shops, front).res; if (r.error || !(r.gfa > 0) || !r.fps.length || !(r.homes > 0)) { why = further(why, 'shape'); continue; }
      if (narrow(r) * FT < S.narrowest) { why = further(why, 'shape'); continue; }
      const no = fails(l, r, t.keep); if (no) { why = further(why, no); continue; }
      return { z: q.zone, type, shops, front, homes: r.homes, was: l.homes, old: !!(l.fl & 2), gfa: Math.round(r.gfa), floors: r.floors, h: Math.round(r.height), b: boxes(r), pud: l.pud, est: !(l.fl & 8) && l.gfa > 0 };
    }
    return { why };
  }
  // The building for this lot when anything up to `type` is allowed, or the reason it stays. `first` is the smallest scale that works here (0 = smallest).
  function assess(whole, type, respect = true) {
    const no = stays(whole, respect); if (no) return { why: no }; const l = site(whole); if (l.cut) { const a = plan(l, type); return a.why && !plan(whole, type).why ? { why: 'edge' } : a; } return plan(l, type);
  }
  function plan(l, type) {
    const f = Q.frame(l.ring, l.codes); if (!f) return { why: 'street' };
    let best = null, first = -1, why = 'zoned'; family(type).forEach((t, i) => { const c = candidate(l, t, f); if (c.why) { why = further(why, c.why); return; } if (first < 0) first = i; if (!best || c.homes > best.homes) best = c; });
    return best ? { ...best, first } : { why };
  }

  // Which eligible lots change. lots: [[key, first, contributing], ...]. Lots are grouped by the smallest scale that works on them, and each group gives its
  // share in the supplied fixed order. So a larger share only adds lots, a larger scale only adds lots, and lots that need a big form are not left until last.
  // Counts are rounded on the running total, so the sum is the plain percentage. Where that would drop a lot already shown, the lot stays (one extra at most per group).
  // Buildings that contribute to a historic district are drawn separately, on top of the rest. So turning preservation off keeps every lot it had on and only adds
  // contributing ones. The two parts are each rounded, so the total can differ from the plain percentage by one lot.
  function allocate(lots, share, levels, rank) { return [false, true].flatMap(c => draw(lots.filter(l => !!l[2] === c), share, levels, rank)); }
  function draw(lots, share, levels, rank) {
    const G = []; for (const [k, f] of lots) (G[f] = G[f] || []).push(k); const shares = Object.values(levels).filter(v => v <= levels[share]).sort((a, b) => a - b), n = Array.from(G, g => 0);
    for (const s of shares) { let all = 0, got = 0; for (let j = 0; j < G.length; j++) { const size = G[j] ? G[j].length : 0; all += size; n[j] = Math.min(size, Math.max(n[j], Math.round(all * s + 1e-9) - got)); got += n[j]; } }
    return n.flatMap((c, j) => c ? rank(G[j]).slice(0, c) : []);
  }

  // Ear clipping, for the wash of color over a chosen area. Lots are small, so the simple method is enough.
  function fill(r, out, gx, gy) {
    const P = r.slice(); let n = 0; const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    while (P.length > 3 && n++ < 400) { let cut = -1; for (let i = 0; i < P.length; i++) { const a = P[(i + P.length - 1) % P.length], b = P[i], c = P[(i + 1) % P.length]; if (cr(a, b, c) <= 1e-9) { if (Math.abs(cr(a, b, c)) < 1e-6) { cut = i; break; } continue; } if (!P.some(q => q !== a && q !== b && q !== c && cr(a, b, q) > 0 && cr(b, c, q) > 0 && cr(c, a, q) > 0)) { cut = i; break; } }
      if (cut < 0) return; const a = P[(cut + P.length - 1) % P.length], b = P[cut], c = P[(cut + 1) % P.length]; out.push(a[0] - gx, a[1] - gy, b[0] - gx, b[1] - gy, c[0] - gx, c[1] - gy); P.splice(cut, 1); }
    if (P.length === 3) out.push(P[0][0] - gx, P[0][1] - gy, P[1][0] - gx, P[1][1] - gy, P[2][0] - gx, P[2][1] - gy);
  }

  // ---- jobs: a list of tiles, answered one at a time. A newer job cancels the one before. ----
  let city = null, base = '', job = 0; const held = new Map(), pause = () => new Promise(r => { if (inWorker || typeof MessageChannel === 'undefined') setTimeout(r, 0); else { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); } });
  async function tile(ti) { let t = held.get(ti); if (t) { held.delete(ti); held.set(ti, t); return t; } const [x, y] = city.tiles[ti], r = await fetch(`${base}tiles/${x}_${y}.json`); if (!r.ok) throw new Error('tile ' + r.status); t = parse(ti, await r.json(), city); held.set(ti, t); while (held.size > 24) held.delete(held.keys().next().value); return t; }
  async function run(m, say) {
    const id = job = m.id;
    try {
      for (const [ti, keys, want] of m.tiles) {
        const t = await tile(ti); if (id !== job) return; const out = [], tri = []; let s = performance.now();
        if (keys) for (const k of keys) { const l = t.lots[k % 100000]; if (l) fill(l.ring, tri, t.gx, t.gy); }
        for (const k of want || []) { const l = t.lots[k % 100000]; let r; try { r = l ? assess(l, m.type, m.respect !== false) : { why: 'shape' }; } catch (e) { r = { why: 'shape' }; } out.push([k, r]); if (performance.now() - s > (inWorker ? 40 : 7)) { await pause(); if (id !== job) return; s = performance.now(); } }
        const F = keys ? new Float32Array(tri) : null; say({ id, ti, out, fill: F }, F ? [F.buffer] : []); if (!inWorker) await pause(); if (id !== job) return;
      }
      say({ id, done: true }, []);
    } catch (e) { say({ id, error: String(e && e.message || e) }, []); }
  }
  // One lot at every scale of a family, for the small detail shown when a lot is clicked.
  async function one(m, say) { try { const l = (await tile(Math.floor(m.one / 100000))).lots[m.one % 100000]; say({ one: m.one, rows: family(m.type).map(t => { const r = assess(l, t, m.respect !== false); return [t, r.why ? null : [r.homes, r.floors, r.z, r.type]]; }) }, []); } catch (e) { /* the short tip stays */ } }
  const take = (m, say) => { if (m.city) { city = m.city; place(city); land(m.land); base = m.base; say({ hello: true }, []); } else if (m.one != null) one(m, say); else if (m.stop) job = -1; else run(m, say); };
  if (inWorker) root.onmessage = e => take(e.data, (m, t) => root.postMessage(m, t));

  // Page side. Worker first; the same code on the page if workers are blocked here.
  function start(c, d, onmessage) {
    place(c); land(d);
    const info = { ts: c.ts, X0: c.X0, Y0: c.Y0, zones: c.zones, uses: c.uses, tiles: c.tiles.map(t => [t[0], t[1]]) }; let w = null, live = false, wait = [], where = 'worker';
    const local = () => { if (live) return; live = true; where = 'page'; if (w) { w.terminate(); w = null; } take({ city: info, land: d, base: '' }, () => {}); wait.forEach(m => take(m, onmessage)); wait = []; };
    try { w = new Worker('simple/engine.js'); w.onmessage = e => { if (e.data.hello) { live = true; wait.forEach(m => w.postMessage(m)); wait = []; } else onmessage(e.data); }; w.onerror = () => { if (!live) local(); else onmessage({ id: job, error: 'worker' }); }; w.postMessage({ city: info, land: d, base: '../' }); setTimeout(() => { if (!live) local(); }, 15000); } catch (e) { local(); }
    return { send(m) { if (m.id) job = m.id; if (!live) wait = [m]; else if (w) w.postMessage(m); else take(m, onmessage); }, get where() { return where; } };
  }
  const api = { parse, assess, candidate, stays, why: k => stayOff && stayOff.get(k) || null, cut: k => !!(clip && clip.has(k)), get landV() { return land.v || ""; }, fails, family, allocate, design, site, land, place, start, bbox, STAY }; root.SimpleEngine = api; if (typeof module !== 'undefined') module.exports = api;
})(globalThis);
