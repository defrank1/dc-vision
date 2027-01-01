// Round 8: four worked examples. Each is one real lot run through the same scenario engine as everything else in Simple; only the choice of front and the
// cameras are set by hand. Nothing here loads or runs until someone opens one. Links: #example=<id>, with &view=sidewalk and &today if wanted.
// Round 9: each place offers two or three buildings designed for that lot (designs/), asked for when an example first opens. If they do not arrive, the Round 8
// front is drawn. A building is a picture only: homes, floors and shops come from the engine and are the same for every one. Links add &building=<name>&material=2.
(root => {
  // o, t, n: a corner of the lot, the street's direction and the way into the lot, EPSG:26985. w: width of the front. Cameras: a along the street from the
  // middle of the front, b out from the lot line, eye height; then what they look at: along, height, into the lot; and the lens.
  const LIST = [
    { id: 'chevy-chase', name: 'Chevy Chase', what: 'Six homes on one lot', adr: '5435 32nd St NW', lot: 1400037, type: 'moderate', front: ['porch', 0], o: [394473.1, 143869.3], t: [0, -1], n: [1, 0], w: 12.2, block: [3.5, 14.5, 6.5, 1.5, 4.4, 4, 60], walk: [3.5, 14.5, 1.68, 1.8, 5.2, 4, 62] /* between the street tree and the utility pole the District records in front */,
      more: 'Three floors on an ordinary house lot. The 1931 house here today has one home. Moderate is a Simple mode setting, not a zoning district.' },
    { id: 'capitol-hill', name: 'Capitol Hill', what: 'Five homes in a row', adr: '1112 C St SE', lot: 7004083, type: 'medium', front: ['bay', 0], o: [400789.2, 135367], t: [1, 0], n: [0, 1], w: 6.8, block: [7, 11.5, 8, .5, 5, 1, 66], via: [7, 11.5, 2], walk: [6, 18, 1.68, .3, 5.4, 1, 56],
      more: 'Four floors between two neighbors. The 1972 building here today has two homes. The city lists it as not contributing to the Capitol Hill Historic District. New work would still need historic review.' },
    { id: 'dupont-circle', name: 'Dupont Circle', what: '31 homes, one entrance', adr: '1625 Q St NW', lot: 3200356, type: 'medium', front: ['avenue', 5], o: [396704.1, 138154.5], t: [1, 0], n: [0, 1], w: 25, block: [-3, 19.8, 8, 1.5, 6.4, 2, 63], via: [-3.5, 19.6, 5], walk: [-4, 19.4, 1.68, .5, 7, 2, 67] /* past the street lamp */,
      more: 'A five-story apartment building with one shared entrance. Today there are 16 condominium homes here, listed as not contributing to the Dupont Circle Historic District.' },
    { id: 'wisconsin-avenue', name: 'Wisconsin Avenue', what: 'Homes over shops', adr: '4849 Wisconsin Ave NW', lot: 800654, type: 'urban', front: ['avenue', 1], o: [392923.6, 142813], t: [.37695, -.92623], n: [.92623, .37695], w: 55.8, block: [-28, 41, 14, -3, 7.4, 4, 48], via: [-33, 26, 10], walk: [-46, 17, 1.68, -15, 8.6, 1, 63],
      more: 'Six floors with shops along the avenue. The site today is a one-story bank from 2009 with a drive-through. The shop names, tenants and awnings are not real proposals. The new buildings are drawn as if the bank’s driveway were closed, which is our assumption.' },
    // Round 9.3. own: drawn by hand (designs/rowblock.js), not worked out by the engine, so the card says so and the homes come from the drawing.
    { id: '32nd-street', name: '32nd Street', what: 'A block with lot lines redrawn', adr: '5300 block of 32nd St NW, east side', own: 'block', lots: [1401748, 1400477, 1400476, 1400594, 1400465, 1400682, 1400085], lot: 1400476, type: 'moderate', o: [394461.41, 143646.82], t: [-.3287, -.9444], n: [.9444, -.3287], w: 89.6, block: [21.4, 12, 3.5, -2.6, 4.5, 9, 68], walk: [21.4, 12, 1.68, -2.6, 4.5, 9, 68],
      law: 'Lot lines are redrawn. Current zoning may not allow this.', drawn: '4 sixplexes and 6 rowhouses',
      say: 'Four sixplexes and six rowhouses, in the shapes and colors of older DC rows. Lot lines are redrawn for this illustration.',
      more: 'Seven detached houses stand here today. The block is zoned R-1B, and current zoning may not allow this. The seven real lots would have to be divided again: six are about 40 feet wide, and the new ones are about 21 to 61 feet. The homes are counted from the drawing, not worked out by the zoning rules in this map.' },
    { id: '1st-street', name: '1st Street SE', what: 'A sixplex like a rowhouse', adr: '415 and 417 1st St SE', own: 'pair', lots: [5802423, 5801514], lot: 5802423, type: 'moderate', o: [399472.3, 135176.3], t: [0, 1], n: [-1, 0], w: 12.4, light: 'morning', lift: [.12, .24] /* on a phone, up and along to where the roofs are */, block: [6.3, 9, 3.6, -.5, 6.6, 1, 82], walk: [6.3, 9, 1.68, -.5, 6.4, 1, 84] /* between the two street trees */,
      law: 'Two lots are joined. Current zoning may not allow this.', drawn: '1 sixplex',
      say: 'Six homes in a building two rowhouses wide, with two front doors.',
      more: 'Two houses from 1961 stand here today, on two lots that would be joined. This is a concept drawing. The homes are counted from the drawing, not worked out by the zoning rules in this map. The site is in the Capitol Hill Historic District, so new work would need historic review.' }
  ];
  // The finishes and roofs for the 1st Street building. Metal and glazed fronts always have a flat roof.
  const FINISH = [['redBronze', 'Red brick, bronze bays'], ['bronze', 'Dark bronze'], ['redGlaze', 'Red terracotta'], ['copper', 'Aged copper'], ['redBrick', 'Red brick'], ['pale', 'Pale brick'], ['coal', 'Charcoal brick'], ['orange', 'Burnt orange brick'], ['rose', 'Dusty rose brick'], ['plumBrick', 'Plum brown brick'], ['sage', 'Sage paint'], ['butter', 'Yellow paint'], ['navy', 'Navy paint'], ['blue', 'Slate blue paint'], ['barnRed', 'Barn red paint'], ['burgundy', 'Burgundy paint'], ['pink', 'Rose pink paint'], ['white', 'White paint'], ['forest', 'Deep green paint']];
  const ROOF = [['flat', 'Flat, with a cornice'], ['low1', 'One low triangle'], ['low', 'Two low triangles'], ['point', 'Shingled points']], slug = s => s.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
  // The buildings for each place, first one first. pal: which of a design's materials are offered. plans: what the drawn floor plans hold where that differs from the engine's figure.
  const SHOPS = 'The drawn plans hold about 65 homes and 7,500 sq ft of shops, fewer than the calculation.';
  const OF = { 'chevy-chase': [
      { id: 'V01', slug: 'garden-villa', name: 'Garden villa', pal: [0, 1, 2, 3], say: 'A timber house with a long pitched roof whose eave lines up with its neighbors.' },
      { id: 'V02', slug: 'carved-house', name: 'Carved house', pal: [0, 1], say: 'One clay shape under one long slope, with a tall cut for the shared door and two balconies.' },
      { id: 'V03', slug: 'corner-rooms', name: 'Corner rooms', pal: [0, 1], say: 'A calm brick house with one corner opened on two sides at every floor.' }],
    'capitol-hill': [
      { id: 'V04', slug: 'bronze-bay', name: 'Bronze bay', pal: [0, 1], say: 'A narrow brick rowhouse with one tall dark bronze bay.' },
      { id: 'V05', slug: 'folded-front', name: 'Folded front', pal: [0, 1], say: 'One timber front folded like paper, so the living rooms turn toward the afternoon sun.' }],
    'dupont-circle': [
      { id: 'V06', slug: 'the-shelf', name: 'The Shelf', pal: [0, 1], say: 'A stack of front porches, one for every home that faces the street.' },
      { id: 'V07', slug: 'garden-court', name: 'Garden court', pal: [0, 1], plans: 'The drawn plans hold 29 homes, two fewer than the calculation.', say: 'Two brick houses with an open garden between them that everyone walks through to get home.' }],
    'wisconsin-avenue': [
      { id: 'V08', slug: 'the-wave', name: 'The Wave', pal: [0, 1, 2], plans: SHOPS, say: 'Rounded bays along the avenue and a round corner, over shops.' },
      { id: 'V09', slug: 'twin-frontages', name: 'Twin frontages', pal: [0, 1], plans: SHOPS, say: 'Two buildings side by side: rounded terracotta at the corner and pale brick beside it.' },
      { id: 'V10', slug: 'metropolitan-frame', name: 'Metropolitan frame', pal: [0, 1], plans: SHOPS, say: 'A slim bronze frame that turns the corner in one curve, with an outdoor room for each home.' }] };
  const OWN = ['rowhouse', 'rowblock'], FILES = ['materials', 'kit', 'host', 'common', 'v-common', 'landscape', 'v-large', 'v-small', 'v01', 'v02', 'v03', 'v04', 'v05', 'v06', 'v07', 'v08', 'v09', 'v10', 'probe'];
  const R = () => root.rezone, wait = ms => new Promise(r => setTimeout(r, ms)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * k * (k * (k * 6 - 15) + 10), nf = n => Math.round(n).toLocaleString('en-US'), calm = () => root.matchMedia('(prefers-reduced-motion:reduce)').matches;
  let box = null, card = null, open_ = false, cur = null, was = null, chain = Promise.resolve(), ticket = 0, view = 'block', today = false, orb = null, move = null, note = '', loading = false, result = null, hold = null, info = false, pick = null, kit = null, plain = null;
  const SECONDS = 9;

  // ---------- cameras ----------
  // A view is kept as a point looked at and a camera around it, so dragging turns about the building and never through it.
  const spot = (e, a, b) => { const [X0, Y0] = root.Stage.X.origin(), m = e.w / 2; return [e.o[0] - X0 + e.t[0] * (m + a) - e.n[0] * b, e.o[1] - Y0 + e.t[1] * (m + a) - e.n[1] * b]; };
  const from = (e, c) => ({ a: c[0], b: c[1], eye: c[2], ta: c[3], th: c[4], ti: c[5], fov: c[6] });
  // From one view to the other, bent through `via` where a straight line would pass through a tree.
  const blend = (p, q, k, m) => { const o = {}; for (const i in p) o[i] = mix(p[i], q[i], k); if (m) ['a', 'b', 'eye'].forEach((i, j) => o[i] = (1 - k) * (1 - k) * p[i] + 2 * k * (1 - k) * m[j] + k * k * q[i]); return o; };
  // The card covers part of the map, so the view turns a little to bring the building to the middle of what is left. Saved pictures use the plain view.
  function pose(e, c, plain) {
    const [x, y] = spot(e, c.a, c.b), [tx, ty] = spot(e, c.ta, -c.ti), d = Math.hypot(tx - x, ty - y); let yaw = Math.atan2(tx - x, ty - y), pitch = Math.atan2(c.th - c.eye, d), fov = c.fov;
    if (!plain) { const m = document.getElementById('map').getBoundingClientRect(), k = card.getBoundingClientRect(), W = m.width, H = m.height, low = k.width > W * .8, free = low ? W : W - (k.right - m.left), asp = (low ? W / Math.max(120, k.top - m.top) : free / H), half = v => Math.tan(v * Math.PI / 360);
      const want = half(fov) * Math.min(1.5, Math.max(1, 1.5 / asp)) * (low ? H / Math.max(120, k.top - m.top) : 1); fov = clamp(2 * Math.atan(want) * 180 / Math.PI, 20, 96); const h = half(fov); if (low) { pitch -= Math.atan((1 - (k.top - m.top) / H) * h); if (e.lift) { yaw += e.lift[0]; pitch += e.lift[1]; } } else yaw -= Math.atan((k.right - m.left) / H * h); }
    return { x, y, yaw, pitch, eye: c.eye, fov, near: .3 };
  }
  const put = () => { if (!cur || !orb) return; const V = R().V, [x, y] = spot(cur, 0, 0); Object.assign(V, { x, y, d: 90, pitch: .5, yaw: Math.atan2(cur.n[0], cur.n[1]) }); V.st = pose(cur, orb); R().redraw(); };
  function stopMove(end) { if (!move) return; const m = move; move = null; if (end) { orb = { ...m.to }; put(); } paint(); }
  // One slow move between the two views, along the street and down to eye level. Any key, click or drag ends it at once.
  function go(v, quick) {
    if (!cur) return; if (move) { stopMove(true); if (v === view) return; } const to = from(cur, cur[v === 'block' ? 'block' : 'walk']), a = { ...orb }; view = v; link();
    if (quick || calm()) { orb = to; put(); paint(); return; }
    const me = move = { to }; let t0 = null; const step = now => { if (move !== me) return; t0 = t0 ?? now; const k = clamp((now - t0) / 1000 / SECONDS, 0, 1); orb = blend(a, to, ease(k), cur.via); put(); if (k >= 1) { move = null; paint(); return; } requestAnimationFrame(step); }; requestAnimationFrame(step); paint();
  }

  // ---------- the buildings ----------
  // All files are asked for at once, then run in order. One that failed is asked for again the next time an example opens; one that ran never runs twice.
  const ran = new Set(); let line = Promise.resolve();
  const get = list => line = line.catch(() => {}).then(async () => {
    const L = list.filter(f => !ran.has(f)); await Promise.all(L.map(async f => { const r = await fetch(`designs/${f}.js`); if (!r.ok) throw Error(f + ' ' + r.status); await r.text(); }));
    for (const f of L) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = `designs/${f}.js`; s.onload = ok; s.onerror = () => no(Error(f)); document.head.append(s); }).then(() => ran.add(f));
  }), load = own => get([...FILES, ...own ? OWN : []]);
  // The 1st Street front faces east, so it is shown in morning light. The light a visitor had comes back. Look.held keeps it, so other settings saved meanwhile save that one. If they pick a light themselves while here, theirs stays.
  let lit = false; const light = k => { const L = root.Look, to = k || lit && L.held; if (k && !lit) { L.held = L.state.preset; lit = true; } if (!k) { lit = false; L.held = null; } if (to && L.state.preset !== to) { L.state.preset = to; L.apply(); R().redraw(); } };
  const design = () => cur && !cur.own && pick && OF[cur.id].find(d => d.id === pick[0]) || null;
  const choose = (e, slug, n) => { const L = OF[e.id], d = L.find(q => q.slug === slug) || L[0]; return [d.id, d.pal[clamp((n | 0) - 1, 0, d.pal.length - 1)]]; };
  // For the two drawn by hand: a finish and a roof.
  const mixed = (e, f, r) => { const a = FINISH.find(q => slug(q[0]) === f) || FINISH[0], b = ROOF.find(q => q[0] === r) || ROOF[0]; return [a[0], root.RH && !root.RH.takes(a[0]) ? 'flat' : b[0]]; };
  const lay = () => { E.plan = root.RH.plan(cur.own, pick); R().simpleMap.show(E.plan, false); root.RH.trees(true); result = root.RH.count(); };
  async function remix(f, r) { if (!cur || !cur.own || !E.plan) return; const q = mixed(cur, slug(f), r); if (q.join() === pick.join()) { paint(); return; } stopMove(true); if (hold) hold(false); const me = ticket; pick = q; note = ''; loading = true; placed = false; if (today) show(false); lay(); link(); paint(); await settle(me); }
  // The new buildings need more materials than the map's own, so while one is on view the map builds with a larger set. It gets its own back on the way out.
  const dress = on => { const r = R(); if (on && plain === null) { kit = kit || root.Kit9Material(r.U); plain = r.useKit(kit) || 0; } else if (!on && plain !== null) { r.useKit(plain || null); plain = null; } };
  async function build(id, v) {
    if (!cur || !E.study || pick[0] === id && pick[1] === v) return; stopMove(true); if (hold) hold(false); const me = ticket; E.study = pick = [id, v]; note = ''; loading = true; placed = false; if (today) show(false); link(); paint(); R().simpleMap.redo(); await settle(me); }
  // First the map's own work, then the light on the new building (probe.js), which starts only when the first is over: placed says so. Each part gives up after 30 seconds, and waited records it.
  // Only time in which the browser is drawing counts. In a hidden tab, or while the graphics are far behind, no frame arrives and nothing here can move on; `still` is how long that was.
  let placed = true; const waited = [];
  async function settle(me) {
    const r = R(), p = pick, mine = () => me === ticket && p === pick, until = async (n, f) => { const t0 = performance.now(); let q = 0, seen = -1, at = t0, spent = 0, last = t0, heard = t0, beat = 0, gone = -1, on = true; const pulse = () => { beat++; if (on) requestAnimationFrame(pulse); }; requestAnimationFrame(pulse); while (mine() && q < n && spent < 30000) { await wait(150); { const now = performance.now(); if (beat !== gone) { heard = now; gone = beat; } if (now - heard < 2000) spent += Math.min(now - last, 1000); last = now; } /* slow frames count in full */ if (!f()) { q++; continue; } q = 0; if (r.frames !== seen) { seen = r.frames; at = performance.now(); } else if (performance.now() - at > 1000) { at = performance.now(); r.redraw(); } /* some of the work is done only while the map draws */ } on = false; if (mine()) waited.push([n > 1 ? 'map' : 'light', Math.round(performance.now() - t0), q >= n, q >= n ? '' : f() || 'only just done', Math.round(performance.now() - t0 - spent)]); };
    placed = false; await until(4, () => r.N.busy(true) ? 'near' : r.simple.busy() ? 'simple' : root.Street && Street.busy() ? 'fronts' : root.Detail && Detail.busy() ? 'street detail' : r.loadingTiles ? 'tiles' : ''); if (!mine()) return;
    if (cur.own && E.plan && root.RH) root.RH.trees(true); placed = true; r.redraw(); await until(1, () => root.Probe && root.Probe.busy() ? 'light' : ''); if (mine()) { loading = false; paint(); }
  }

  // ---------- in and out ----------
  const link = () => { if (cur) history.replaceState(null, '', `#example=${cur.id}${view === 'sidewalk' ? '&view=sidewalk' : ''}${today ? '&today' : ''}${asLink()}`); };
  // The first building in its first material is what a plain link opens, so only another choice is written down.
  const asLink = () => { if (cur.own) return cur.own === 'pair' && pick && pick.join() !== mixed(cur).join() ? `&finish=${slug(pick[0])}&roof=${pick[1]}` : ''; const d = E.study && design(); if (!d) return ''; const n = d.pal.indexOf(pick[1]); return (n || d !== OF[cur.id][0] ? `&building=${d.slug}` : '') + (n ? `&material=${n + 1}` : ''); };
  function show(t) { today = t; if (cur) R().simpleMap.before(t); link(); paint(); }
  const queue = f => chain = chain.then(f, f);
  async function enter(id, o = {}) {
    const e = LIST.find(q => q.id === id); if (!e) return; const me = ++ticket; move = null; open_ = true; note = ''; loading = true; placed = false; if (hold) hold(false);
    await queue(async () => {
      if (me !== ticket) return; const r = R();
      if (!was) { const adv = !document.body.classList.contains('simple'); if (adv) r.toSimple(); for (let i = 0; !r.simple && i < 200; i++) await wait(50); const { st, ...v } = r.V; was = { adv, V: v, st: st ? { ...st } : null, hash: adv ? '#advanced' : /example=/.test(location.hash) ? '' : location.hash, back: null, dup: LIST.some(q => r.sites.has(q.lot)) }; }
      if (today) { r.simpleMap.before(false); today = false; }
      const same = cur === e; E.on = true; E.study = null; dress(false); if (root.RH) root.RH.trees(false); E.plan = null; cur = e; light(e.light); pick = e.own ? null : choose(e, o.building, o.material); result = null; view = o.view === 'sidewalk' ? 'sidewalk' : 'block'; orb = from(e, view === 'sidewalk' ? e.walk : e.block); info = false; paint(); put();
      try { await load(e.own); if (me !== ticket) return; dress(true); if (e.own) pick = mixed(e, o.finish, o.roof); E.study = e.own ? ['RH', 0] : pick; if (e.own) E.plan = root.RH.plan(e.own, pick); } catch (x) { console.warn('Designs', x); if (e.own) E.plan = new Map(); }
      try { const back = await r.simple.scene(null, { lots: new Set(e.lots || [e.lot]), type: e.type, share: 'All', respect: true }); if (!was.back) was.back = back; result = null; if (me !== ticket) return; if (e.own) { if (!E.study) throw Error('no drawing'); for (let i = 0; !e.lots.every(r.simpleMap.lotOf) && i < 400 && me === ticket; i++) { r.redraw(); await wait(50); } if (me !== ticket) return; lay(); } else { result = r.simple.state.result; if (!result || !result.homes) throw Error('no building'); } }
      catch (x) { console.warn('Example', x); note = 'This example did not load. Check your connection and try again.'; }
      if (me !== ticket) return; if (was.dup || same) r.simpleMap.redo(); r.simpleMap.highlight(false); put(); if (o.today) show(true); link(); paint();
      await settle(me);
    });
  }
  async function exit() {
    ticket++; move = null; open_ = false; if (hold) hold(false);
    await queue(async () => {
      if (!was) { paint(); return; } const r = R(), w = was; r.simpleMap.before(false); today = false; E.on = false; E.study = pick = E.plan = null; if (root.RH) root.RH.trees(false); light(null); dress(false); cur = null; orb = null; result = null; loading = false; placed = true; note = '';
      if (w.back) await w.back(); if (w.dup) r.simpleMap.redo(); Object.assign(r.V, w.V); r.V.st = w.st; was = null; history.replaceState(null, '', location.pathname + location.search + w.hash); r.simpleMap.highlight(r.simple.bright); paint(); r.redraw(); if (w.adv) await r.toAdvanced();
    });
  }

  // ---------- picture ----------
  // Drawn by the map itself without the card, then the canvas goes straight back to its own size. The picture is 1920 by 1080; where the device can, it is drawn
  // at twice that and averaged down, which smooths thin lines and leaves. Small screens may not have the memory for it and draw at 1920 by 1080 as before.
  function halve(src) {
    const W = src.width, H = src.height, w = W / 2, h = H / 2, a = document.createElement('canvas'); a.width = W; a.height = H; const from = a.getContext('2d', { willReadFrequently: true }); from.drawImage(src, 0, 0);
    // averaged as light, not as screen values, so thin dark lines keep their weight
    const dec = new Float32Array(256), enc = new Uint8Array(4097); for (let i = 0; i < 256; i++) { const c = i / 255; dec[i] = c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; } for (let i = 0; i <= 4096; i++) { const v = i / 4096; enc[i] = Math.round(255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055)); }
    const c = document.createElement('canvas'); c.width = w; c.height = h; const to = c.getContext('2d'), out = to.createImageData(w, h), q = out.data, BAND = 120;
    for (let top = 0; top < h; top += BAND) { const n = Math.min(BAND, h - top), p = from.getImageData(0, top * 2, W, n * 2).data; for (let y = 0; y < n; y++) for (let x = 0; x < w; x++) { const i = (y * 2 * W + x * 2) * 4, j = i + W * 4, o = ((top + y) * w + x) * 4; for (let k = 0; k < 3; k++) q[o + k] = enc[(dec[p[i + k]] + dec[p[i + 4 + k]] + dec[p[j + k]] + dec[p[j + 4 + k]]) * 1024 + .5 | 0]; q[o + 3] = 255; } }
    to.putImageData(out, 0, 0); a.width = a.height = 0; return c;
  }
  async function shoot(o = {}) {
    if (!cur) return null; stopMove(true); const r = R(), { ren, cam, V, N, scene } = r, max = ren.capabilities.maxTextureSize, keep = V.st, gl = ren.getContext(), shade = root.Contact.on; let out = null;
    const small = root.matchMedia('(max-width:760px)').matches || navigator.maxTouchPoints > 1 /* a tablet short of memory may reload the page instead of refusing */, big = !small && Math.min(max, gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)) >= 3840;
    const sizes = o.size ? [[...o.size, 1]] : [...big ? [[1920, 1080, 2]] : [], [1920, 1080, 1], [1280, 720, 1]];
    for (const [w, h, k] of sizes) { const W = w * k, H = h * k; if (Math.max(W, H) > max) continue;
      try { ren.setPixelRatio(1); ren.setSize(W, H, false); if (gl.drawingBufferWidth !== W || gl.drawingBufferHeight !== H) throw Error('size'); cam.aspect = w / h; V.st = pose(cur, orb, true); r.place(); N.dome.position.copy(cam.position); N.trees(true); N.changed(); N.maps(); if (k > 1) gl.getError(); /* forget older errors */ root.Contact.render(ren, scene, cam, V); if (gl.isContextLost()) throw Error('lost'); if (k > 1 && gl.getError()) throw Error('too large for this device');
        const c = k > 1 ? halve(ren.domElement) : document.createElement('canvas'); if (k === 1) { c.width = w; c.height = h; } const x = c.getContext('2d'); if (k === 1) x.drawImage(ren.domElement, 0, 0); if (o.credit !== false) { const f = Math.round(h / 60), a = `DC Vision · ${cur.adr} · ${today ? 'Today' : cur.law ? cur.law + ' Not a proposal.' : 'Illustrative scenario, not a proposal'}`, b = 'City data and air photo: DC, CC BY 4.0. Fronts are drawings, not surveys.'; const A = `600 ${f}px system-ui,sans-serif`, B = `${f * .86}px system-ui,sans-serif`; x.font = A; const wa = x.measureText(a).width; x.font = B; const two = wa + x.measureText(b).width > w - f * 4, k = two ? 3.6 : 2; /* two lines where one would run together */ x.fillStyle = 'rgba(20,22,24,.72)'; x.fillRect(0, h - f * k, w, f * k); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.font = A; x.fillText(a, f, h - f * (k - 1), w - f * 2); x.font = B; if (!two) x.textAlign = 'right'; x.fillText(b, two ? f : w - f, h - f, w - f * 2); }
        out = c; } catch (e) { console.warn('Picture', w, h, e); }
      V.st = keep; root.Contact.set(false); root.Contact.set(shade); /* lets the large targets go; the visitor's choice stays */ r.fit(); r.place(); N.trees(true); r.redraw(); if (out) break; }
    return out;
  }
  let saving = false;
  async function save() { if (saving) return; saving = true; const b = box.querySelector('[data-x=save]'); if (b) b.disabled = true; try { if (move) stopMove(true); const at = cur; for (let i = 0; loading && cur === at && i < 400; i++) await wait(150); /* the finished light, not the one on the way */ if (cur !== at) return; note = 'Making the picture…'; paint(); await wait(60); /* lets the note show before the page is busy drawing */ if (cur !== at) return; const c = await shoot(); if (!c) throw Error('no picture'); const name = `DC-Vision-${cur.id}-${cur.own ? (cur.own === 'pair' && pick ? pick.map(slug).join('-') + '-' : '') : E.study ? design().slug + '-' : ''}${view}-${today ? 'today' : 'with-new-homes'}.png`; /* named now: the example may change while the file is made */ const blob = await new Promise(r => c.toBlob(r, 'image/png')); if (!blob) throw Error('no picture'); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); note = `Saved, ${c.width} by ${c.height} pixels.`; } catch (e) { note = 'The picture could not be made on this device.'; } finally { saving = false; } paint(); }
  async function share() { link(); try { await navigator.clipboard.writeText(location.href); note = 'Link copied.'; } catch (e) { note = 'Copy the address from the address bar.'; } paint(); }

  // ---------- card ----------
  const seg = (name, L, now, k) => `<div class="sseg" role="radiogroup" aria-label="${name}">${L.map(([v, t]) => `<button type="button" role="radio" data-${k}="${v}" aria-checked="${v === now}" tabindex="${v === now ? 0 : -1}">${t}</button>`).join('')}</div>`;
  const four = () => `<div class="exl">${LIST.map(e => `<button type="button" data-ex="${e.id}" ${cur === e ? 'aria-current="true"' : ''}><b>${e.name}</b><span>${e.what}</span></button>`).join('')}</div>`;
  const drop = (n, k, L, now) => `<label>${n}<select data-pick="${k}">${L.map(([v, t]) => `<option value="${v}" ${v === now ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
  const choices = () => { if (cur.own) return (cur.own === 'pair' ? `<div class="exd">${drop('Finish', 'finish', FINISH, pick[0])}${drop('Roof', 'roof', root.RH.takes(pick[0]) ? ROOF : ROOF.slice(0, 1), pick[1])}</div>` : '') + `<p class="sm exs">${about()}</p>`; const d = design(), P = root.Studies.D[d.id].pal, name = i => P[i].n.replace(/^\d+\. /, ''); return `<div class="exd"><label>Building<select data-pick="building">${OF[cur.id].map(q => `<option value="${q.id}" ${q === d ? 'selected' : ''}>${q.name}</option>`).join('')}</select></label><label>Material<select data-pick="material">${d.pal.map(i => `<option value="${i}" ${i === pick[1] ? 'selected' : ''}>${name(i)}</option>`).join('')}</select></label></div><p class="sm exs">${about()}</p>`; };
  const about = () => { if (cur.own) return cur.say; const d = design(); return d.say + (d.plans ? ' ' + d.plans : ''); };
  function paint() {
    if (!box) return; const act = document.activeElement, f = act && box.contains(act) ? Object.entries(act.dataset)[0] : null; card.classList.toggle('ex', !!cur);
    if (!cur) box.innerHTML = `<button type="button" class="exo" data-x="list" aria-expanded="${open_}">Explore examples</button>${open_ ? four() : ''}`;
    else { const t = result;
      box.innerHTML = `<div class="exh"><h2>${cur.name}</h2><button type="button" class="lnk" data-x="exit">Exit examples</button></div><p class="exw">${cur.what}, ${cur.adr}</p>${cur.law ? `<p class="sm exz">${cur.law}</p>` : ''}
      ${note && !t ? '' : t ? `<p class="exn"><b>+${nf(t.homes - t.was)} homes</b><span>${nf(t.was)} today, ${nf(t.homes)} with new homes · ${t.tall} floors</span></p>` : '<p class="exn"><b>Loading</b><span>Drawing the block</span></p>'}
      ${E.study ? choices() : ''}
      ${seg('Show', [['1', 'Today'], ['0', 'With new homes']], today ? '1' : '0', 'today')}${seg('View', [['block', 'Block view'], ['sidewalk', 'Sidewalk view']], view, 'view')}
      <div class="exb">${move ? '<button type="button" data-x="skip">Skip to the end</button>' : '<button type="button" data-x="hold" aria-pressed="false">Hold for before</button>'}<button type="button" data-x="save" ${t ? '' : 'disabled'}>Save image</button><button type="button" data-x="share">Copy link</button></div>
      <p class="sm" role="status" aria-live="polite">${note || (loading && t ? 'Adding detail' : '')}</p>
      <details ${info ? 'open' : ''}><summary>About this example</summary>${E.study ? `<p class="sm exm">${about()}</p>` : ''}<p class="sm">${cur.more}</p><p class="sm">An illustrative scenario on a possible location, not a proposal by anyone. ${cur.own ? 'The new buildings are drawings.' : `It uses the ${root.SimpleTable.types[cur.type].name} scale with historic preservation respected. The new front is a drawing.`} Neighboring buildings follow city outlines and heights; their doors, windows and colors are partly estimated.</p></details>
      <h3>Other examples</h3>${four()}`; }
    if (f) { const n = box.querySelector(`[data-${f[0]}="${f[1]}"]`); if (n) n.focus({ preventScroll: true }); }
  }
  function mount(el, c) {
    box = el; card = c; paint();
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.x !== 'skip' && move && !d.view) stopMove(true); if (d.ex) { if (!cur || cur.id !== d.ex) enter(d.ex); } else if (d.today) show(d.today === '1'); else if (d.view) go(d.view); else if (d.x === 'list') { open_ = !open_; paint(); } else if (d.x === 'exit') exit(); else if (d.x === 'skip') stopMove(true); else if (d.x === 'save') save(); else if (d.x === 'share') share(); });
    box.addEventListener('change', e => { const k = e.target.dataset.pick; if (!k || !cur) return; const v = e.target.value; k === 'finish' ? remix(v, pick[1]) : k === 'roof' ? remix(pick[0], v) : k === 'building' ? build(v, OF[cur.id].find(d => d.id === v).pal[0]) : build(pick[0], +v); });
    box.addEventListener('toggle', e => { if (e.target.tagName === 'DETAILS') info = e.target.open; }, true);
    box.addEventListener('keydown', e => { const b = e.target.closest('[role=radio]'); if (b && /^Arrow/.test(e.key)) { e.preventDefault(); e.stopPropagation(); const o = [...b.parentNode.children].find(q => q !== b), k = Object.entries(o.dataset)[0]; o.click(); const n = box.querySelector(`[data-${k[0]}="${k[1]}"]`); if (n) n.focus(); } });
    hold = v => { const b = box.querySelector('[data-x=hold]'); if (!cur || hold.v === v) return; hold.v = v; R().simpleMap.before(v || today); if (b) { b.setAttribute('aria-pressed', v); b.textContent = v ? 'Today' : 'Hold for before'; } };
    box.addEventListener('pointerdown', e => { const b = e.target.closest('[data-x=hold]'); if (b) { try { b.setPointerCapture(e.pointerId); } catch (x) { /* synthetic press */ } hold(true); } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(n, () => hold(false)); box.addEventListener('focusout', () => hold(false));
    box.addEventListener('keydown', e => { if (e.target.dataset && e.target.dataset.x === 'hold' && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); hold(true); } }); box.addEventListener('keyup', () => hold(false));
    card.addEventListener('click', e => { if (cur && e.target.id === 'sadv') { e.stopImmediatePropagation(); exit().then(() => R().toAdvanced()); } }, true);
  }

  // ---------- turning about the building ----------
  const cv = document.getElementById('c'), P = new Map(); let gap = 0;
  const turn = (dx, dy) => { const c = orb, x = c.a - c.ta, y = c.b + c.ti, d = Math.hypot(x, y), h = Math.atan2(x, y) - dx * .005, az = clamp(h, -1.2, 1.2); orb = { ...c, a: c.ta + Math.sin(az) * d, b: Math.max(2, Math.cos(az) * d - c.ti), eye: clamp(c.eye + dy * d * .006, 1.68, Math.max(9, d * 1.1)) }; put(); };
  const zoom = k => { const c = orb, x = c.a - c.ta, y = c.b + c.ti, d = Math.hypot(x, y), n = clamp(d * k, 11, 95) / d; orb = { ...c, a: c.ta + x * n, b: Math.max(2, y * n - c.ti), eye: c.eye <= 1.7 ? c.eye : clamp(c.eye * n, 1.68, 95) }; put(); };
  const mine = (n, f) => cv.addEventListener(n, e => { if (!cur || !orb) return; e.stopImmediatePropagation(); f(e); }, { capture: true, passive: false });
  mine('pointerdown', e => { stopMove(false); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* synthetic press */ } P.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; });
  mine('pointermove', e => { const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) turn(dx, dy); else { const [a, b] = [...P.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(gap / g); gap = g; } });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) mine(n, e => { P.delete(e.pointerId); gap = 0; }); mine('click', () => {}); mine('dblclick', () => {});
  mine('wheel', e => { e.preventDefault(); stopMove(false); zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 20 : 1), -60, 60) * .0025)); });
  root.addEventListener('keydown', e => { if (cur && move && !/^(Shift|Control|Alt|Meta|Tab)$/.test(e.key) && !(e.target.closest && e.target.closest('#sexp button'))) { stopMove(true); e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  document.getElementById('nav').addEventListener('click', e => { const n = cur && orb && e.target.dataset.n; if (!n) return; e.stopImmediatePropagation(); stopMove(false); if (n === 'in' || n === 'out') zoom(n === 'in' ? .8 : 1.25); else turn(n === 'l' ? -40 : n === 'r' ? 40 : 0, n === 'up' ? -14 : n === 'dn' ? 14 : 0); }, true);
  root.addEventListener('resize', () => { if (cur) setTimeout(put, 60); });

  // ---------- links ----------
  const asked = () => { const q = new URLSearchParams(location.hash.slice(1)), id = q.get('example'); return id && LIST.some(e => e.id === id) ? { id, view: q.get('view'), today: q.has('today'), building: q.get('building'), material: q.get('material'), finish: q.get('finish'), roof: q.get('roof') } : null; };
  async function follow() { const q = asked(); if (!q) return; for (let i = 0; i < 1200 && !(R() && document.getElementById('load').hidden && (R().simple || !document.body.classList.contains('simple'))); i++) await wait(100); if (!cur || cur.id !== q.id || E.study && (cur.own ? mixed(cur, q.finish, q.roof) : choose(cur, q.building, q.material)).join() !== pick.join()) enter(q.id, q); }
  root.addEventListener('hashchange', follow);

  // For the Appendix: what a hand-drawn example shows. The engine's own answer for these lots is not on the map, so it is not given.
  const sheet = () => cur && cur.own ? { lots: cur.lots.length, drawn: cur.drawn, law: cur.law, ...(result || {}) } : null;
  const E = root.Examples = { LIST, sheet, get, on: false, mount, enter, exit, go, show, shoot, stop: () => stopMove(true), front: s => cur && E.on ? cur.own ? s.rh ? ['RH', 0] : null : s.lots[0] === cur.lot ? E.study || cur.front : null : null, study: null, plan: null, FINISH, ROOF, mix: remix, OF, build,
    get state() { return { id: cur && cur.id, pick: pick && pick.slice(), result, view, today, moving: !!move, loading, note, cam: orb && { ...orb }, held: !!was }; }, busy: () => loading || !!move, placing: () => !placed || !!move, waited, spot, from, set(c) { orb = { ...orb, ...c }; put(); } };
  follow();
})(window);
