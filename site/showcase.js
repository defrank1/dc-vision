// Round 7D showcase: two real blocks drawn in full depth inside the live map, at their true coordinates.
// This file decides when a scene is present and hands houses over to the map; the parts are in show/build.js and load on demand.
(root => {
  const T = root.THREE, NEAR = 260, FAR = 400, OUT = 700;   // metres from the viewer to load and to release; overhead height that no longer needs it
  const SC = [
    { id: 'dstreet', name: '1902 to 1912 D Street NE', c: [402002, 136339], keep: [401978, 136329.8, 402050, 136340.4], t: { '267_90': [4494, 440, 1029, 6371], '268_90': [320, 631, 346, 336, 463, 14, 528, 32] },
      note: 'Kingman Park. Openings, colors, heights and porches come from dated photos and city measurements. Planting is a drawing.',
      cams: { side: { x: 401984.6, y: 136333.1, yaw: 1.19, pitch: .055, eye: 1.6, fov: 51, near: .12, sight: 0 }, lateral: [0, 1.5, 3, 5].map(d => ({ x: 401992.6 + d, y: 136333.0, yaw: .35, pitch: .03, eye: 1.6, fov: 51, near: .12 })), above: [{ x: 402001, y: 136338, d: 90, pitch: .5, yaw: .35 }, { x: 402001, y: 136338, d: 200, pitch: .62, yaw: .35 }], door: { x: 401994.5, y: 136334.9, yaw: .06, pitch: .08, eye: 1.6, fov: 51, near: .12 }, across: { x: 401997, y: 136321.5, yaw: 0, pitch: .08, eye: 1.6, fov: 51, near: .12, sight: 14 } }, swap: { adr: '1904 D STREET NE', zone: 'R-2' } },
    { id: 'hill', name: '12th Street SE, 316 to 346', c: [400856, 135195], keep: [400850.4, 135150, 400862.3, 135238], t: { '267_90': [4498, 3098, 6344, 5129, 2199, 4817, 3281, 1297, 5908, 2808, 3492, 2675, 4770, 417, 4373] },
      note: 'Capitol Hill, the row in the reference picture. Outlines and heights are measured. The fronts are estimated.',
      cams: { side: { x: 400852.22, y: 135220.69, yaw: 2.63, pitch: .083, eye: 1.67, fov: 56, near: .12, sight: 19 }, lateral: [0, 1.5, 3, 5].map(d => ({ x: 400855.6, y: 135214 - d, yaw: 1.75, pitch: .06, eye: 1.6, fov: 51, near: .12 })), above: [{ x: 400860, y: 135196, d: 90, pitch: .5, yaw: 1.2 }, { x: 400860, y: 135196, d: 200, pitch: .62, yaw: 1.2 }], door: { x: 400857.3, y: 135203.6, yaw: 1.62, pitch: .10, eye: 1.6, fov: 51, near: .12 }, across: { x: 400842.5, y: 135203, yaw: 1.571, pitch: .10, eye: 1.6, fov: 51, near: .12 } }, swap: { adr: '328 12TH STREET SE', zone: 'RA-2' } }
  ];
  let X = null, kit = null, asked = null, live = null, job = null, mats = null; const tileBy = n => { for (const t of X.tiles.values()) if (X.tileName(t) === n) return t; return null; };
  // Code, pictures and their texture arrays, shared by the showcase scenes and the street layer. Each user takes a set of textures and gives
  // it back; one copy of a size exists however many use it, and it is freed when nobody does.
  const script = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.append(s); }), image = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
  function pixels(im, S) { const cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d', { willReadFrequently: true }), D = new Uint8Array(S * S * 32), q = im.width / 4; x.translate(0, S); x.scale(1, -1); for (let i = 0; i < 8; i++) { x.drawImage(im, i % 4 * q, (i >> 2) * q, q, q, 0, 0, S, S); D.set(x.getImageData(0, 0, S, S).data, i * S * S * 4); } return D; }
  // The graphics card keeps these, so the page's own copy is dropped once it has been sent.
  const send = t => { t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; t.needsUpdate = true; return t; };
  function sheet(im, S) {
    const t = new T.DataTexture2DArray(pixels(im, S), S, S, 8); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, X.ren.capabilities.getMaxAnisotropy()); return send(t); }
  const sets = new Map(); let code = null;   // size -> { n users, tex, p }
  const Parts = root.StreetParts = {
    code: () => code = code || script('show/build.js').catch(e => { code = null; throw e; }),
    take(S) { let q = sets.get(S); if (!q) { sets.set(S, q = { n: 0, tex: null }); q.p = Promise.all([image('show/color.webp'), image('show/relief.webp'), image('leaf.webp')]).then(I => { if (!q.n) return null; const leaf = new T.Texture(I[2]); leaf.anisotropy = 4; leaf.needsUpdate = true; return q.tex = { color: sheet(I[0], S), relief: sheet(I[1], S), leaf }; }); q.p.catch(() => { if (sets.get(S) === q) sets.delete(S); }); } q.n++; let held = true;
      return { S, ready: q.p, get tex() { return q.tex; }, give() { if (!held) return; held = false; if (--q.n) return; if (sets.get(S) === q) sets.delete(S); if (q.tex) for (const k in q.tex) q.tex[k].dispose(); q.tex = null; } }; },
    // The graphics card was lost and came back empty: read the pictures again, into the same textures.
    again() { for (const [S, q] of sets) { const x = q.tex; if (x) Promise.all([image('show/color.webp'), image('show/relief.webp')]).then(I => { if (q.tex !== x) return; [x.color, x.relief].forEach((t, k) => { t.image.data = pixels(I[k], S); send(t); }); X.redraw(); }).catch(e => console.error('Showcase pictures', e)); } },
    info: () => [...sets].map(([S, q]) => [S, q.n, !!q.tex])
  };
  const need = () => asked = asked || Promise.all([Parts.code(), fetch('show/scenes.json').then(r => r.json())]).then(([, d]) => { kit = d; X.redraw(); }).catch(e => { console.error('Showcase parts', e); });

  function start(sc) {
    const J = job = { sc, dead: false, low: Look.light() || X.small, it: null, tex: null }; need();
    J.set = Parts.take(J.low ? 512 : 1024); J.set.ready.then(t => { if (J.dead || !t) return; J.tex = t; X.redraw(); }).catch(e => { console.error('Showcase pictures', e); J.dead = true; });
  }
  function stop() { if (job) { job.dead = true; job.set.give(); job = null; } if (!live) return; const L = live; live = null; for (const h of L.houses) { X.disown(h.t, h.i); } for (const m of L.all) { X.scene.remove(m); if (m.dispose) m.dispose(); } for (const g of L.geos) g.dispose(); mats.dispose(); mats = null; L.set.give(); for (const t of new Set(L.houses.map(h => h.t))) if (X.tiles.get(t.ti) === t) X.hideOld(t); refresh(); }
  function refresh() { X.changed(); const N = root.rezone && root.rezone.N; if (N) N.trees(true); X.redraw(); }

  // everything is made off screen first, then swapped in at once
  function finish(J, out) {
    const K = root.ShowKit, o = X.origin(), at = m => { m.position.set(out.o[0] - o[0], 0, -(out.o[1] - o[1])); m.updateMatrixWorld(); return m; }; mats = K.materials(X.U, J.tex); mats.solid.uniforms.org.value.set(Math.floor((out.o[0] - o[0]) / 1.52) * 1.52, -Math.floor((out.o[1] - o[1]) / 1.52) * 1.52);
    const L = live = { sc: J.sc, set: J.set, houses: [], all: [], geos: [], trees: [], out, low: J.low }; J.tex = null; let tris = 0; const see = 0, cast = 1;
    const mesh = (g, m, l) => { const q = at(new T.Mesh(g, m)); L.geos.push(g); q.layers.set(l === 2 ? 0 : l); if (l === 2) q.layers.enable(1); X.scene.add(q); L.all.push(q); if (l !== 1 && g.index) tris += g.index.count / 3; return q; };
    const leaves = (B, k) => { if (!B.i.length) return []; const g = K.G.leafGeo(B); g.computeBoundingSphere(); return [mesh(g, mats.leaf, see), mesh(K.leafShade(g, k, .17), mats.shade, cast)]; };
    for (const h of out.houses) { const t = tileBy(h.tile); if (!t) continue; const m = mesh(K.geo(h.B), mats.solid, 2), own = X.own(t, h.i, m); const e = { t, i: h.i, m, name: h.name, own, plants: leaves(h.L, 2) }; if (own) t.b[h.i].stage = 'showcase'; L.houses.push(e); }
    mesh(K.geo(out.shared), mats.solid, 2); leaves(out.leaves, 2);
    // trees: two shapes a kind, each planted once or more. The drawn copy can step aside for the view; its shade stays.
    const by = {}; out.trees.forEach((t, i) => { const k = t.k + (i % 2); (by[k] = by[k] || []).push(t); });
    for (const k in by) { const kind = k.slice(0, -1), sp = K.G.SPEC[kind], q = K.G.tree({ ...sp, n: Math.round(sp.n * (J.low ? .8 : 3.1)), size: sp.size * (J.low ? 1 : .53) }, k.charCodeAt(1) * 31 + +k.slice(-1) * 977 + 11), wood = K.geo(q.wood), sh = K.leafShade(q.leaf, 3, .11), n = by[k].length, tint = new Float32Array(n * 3), M = by[k].map((t, i) => { const z = Math.abs(Math.sin(t.x * 12.9 + t.y * 78.2) * 43758.5) % 1, u = K.G.HUE[kind], g = .86 + .24 * ((z * 7.3) % 1); tint.set([u[0] * g * (.94 + .14 * z), u[1] * g, u[2] * g * .95], i * 3); return new T.Matrix4().compose(new T.Vector3(t.x, .12, -t.y), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), z * 6.28), new T.Vector3(t.r / 5, t.h / 14, t.r / 5)); });
      q.leaf.setAttribute('tint', new T.InstancedBufferAttribute(tint, 3)); L.geos.push(wood, q.leaf, sh); tris += n * (wood.index.count + q.leaf.index.count) / 3;
      for (const [g, m, l] of [[wood, mats.solid, see], [q.leaf, mats.leaf, see], [wood, mats.shade, cast], [sh, mats.shade, cast]]) { const I = at(new T.InstancedMesh(g, m, n)); I.frustumCulled = false; I.layers.set(l); M.forEach((a, i) => I.setMatrixAt(i, a)); X.scene.add(I); L.all.push(I); if (l === see) L.trees.push({ I, M, at: by[k] }); } }
    const cars = {}; for (const q of out.cars) (cars[q[3]] = cars[q[3]] || []).push(q);
    for (const k in cars) { const Q = cars[k], g = K.geo(K.G.car(k, [255, 255, 255])), I = at(new T.InstancedMesh(g, mats.solid, Q.length)), P = new Float32Array(Q.length * 3); g.setAttribute('paint', new T.InstancedBufferAttribute(P, 3)); Q.forEach((q, i) => { P.set(q[4], i * 3); I.setMatrixAt(i, new T.Matrix4().makeRotationY(q[2]).setPosition(q[0], .055, -q[1])); }); I.frustumCulled = false; I.layers.enable(1); X.scene.add(I); L.all.push(I); L.geos.push(g); tris += g.index.count / 3 * Q.length; }
    L.triangles = Math.round(tris); L.sig = ''; { const s = Stage.get('street'); if (s && s.yieldTo) s.yieldTo(L.houses); } for (const t of new Set(L.houses.map(h => h.t))) X.hideOld(t); layer.sync(); refresh();
  }
  // Trees between a chosen viewpoint and the fronts step aside, as the map's own trees do. Their shade stays on the ground.
  function view() { if (!live) return; const c0 = X.V.st, s = c0 && (c0.clear || c0), back = c0 && c0.clear ? 50 : 0, o = X.origin(), c = live.out.o, sg = s && s.sight ? [s.x.toFixed(1), s.y.toFixed(1), s.yaw.toFixed(2), back].join() : ''; if (sg === live.sig) return; live.sig = sg; const Z = new T.Matrix4().makeScale(0, 0, 0);
    for (const q of live.trees) { q.M.forEach((m, i) => { const t = q.at[i]; let cut = false; if (sg) { const dx = t.x + c[0] - o[0] - s.x, dy = t.y + c[1] - o[1] - s.y, a = dx * Math.sin(s.yaw) + dy * Math.cos(s.yaw), k = Math.abs(dx * Math.cos(s.yaw) - dy * Math.sin(s.yaw)); const A_ = s.axis, a2 = back ? dx * Math.sin(A_) + dy * Math.cos(A_) : 1, k2 = back ? Math.abs(dx * Math.cos(A_) - dy * Math.sin(A_)) : 0; cut = back && a2 <= 0 && a2 > -back && k2 < t.r + 3.5 || a > -t.r && a < s.sight && k < 1.6 + t.r * .55 + Math.max(a, 0) * .3; } q.I.setMatrixAt(i, cut ? Z : m); }); q.I.instanceMatrix.needsUpdate = true; } }

  const layer = {
    name: 'showcase', label: 'Showcase blocks', on: false, credit: 'Showcase: D Street fronts measured from photos by Farragutful, 2018, <a href="https://commons.wikimedia.org/wiki/File:Kingman_Park_DC_row_houses_11.jpg" target="_blank" rel="noopener">CC BY-SA 4.0</a>. Outlines, heights and air photo: DC, CC BY 4.0.',
    init(x) { X = x; }, claims(t) { const n = X.tileName(t), s = new Set(); for (const c of SC) for (const i of c.t[n] || []) s.add(i); return s; },
    drop(t) { const n = X.tileName(t), sc = live ? live.sc : job && job.sc; if (sc && sc.t[n]) stop(); },
    frame() {
      if (!X.city()) return false; const f = X.focus(), o = X.origin(), high = X.V.st ? (X.V.st.eye || 0) > OUT : X.V.d > OUT, d = s => Math.hypot(f[0] + o[0] - s.c[0], f[1] + o[1] - s.c[1]); let best = null; if (!high) for (const s of SC) if (d(s) < NEAR && Object.keys(s.t).every(n => { const t = tileBy(n); return t && t.near; }) && (!best || d(s) < d(best))) best = s;
      const cur = live ? live.sc : job && job.sc; if (cur && (X.V.d > OUT && !X.V.st || d(cur) > FAR || best && best !== cur || live && live.low !== (Look.light() || X.small))) { stop(); return true; }
      if (!cur && best) { start(best); return false; } view(); const J = job; if (!J || J.dead || !kit || !J.tex || !root.ShowKit) return false;
      try { if (!J.it) J.it = root.ShowKit[J.sc.id](kit[J.sc.id], J.low); const end = performance.now() + 14; let r; do { r = J.it.next(); } while (!r.done && performance.now() < end); if (r.done) { job = null; finish(J, r.value); } } catch (e) { console.error('Showcase scene', e); J.dead = true; J.set.give(); J.tex = null; } return true;
    },
    // A rezoned lot takes its house, steps, walk, fence and planting with it. Side fences, sidewalk, trees and neighbors stay.
    sync() { if (!live) return; for (const h of live.houses) { const v = !X.gone(h.t, h.i); if (!h.own) h.m.visible = v; for (const p of h.plants) p.visible = v; } },
    hidesTree(x, y) { if (!live) return false; const o = X.origin(), k = live.sc.keep; x += o[0]; y += o[1]; return x > k[0] && x < k[2] && y > k[1] && y < k[3]; }
  };
  Stage.add(layer);
  root.Showcase = { scenes: SC, ready: () => !!live, busy: () => !!job && !job.dead, get live() { return live; }, get triangles() { return live ? live.triangles : 0; } };
})(window);
