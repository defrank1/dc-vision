// Simple mode: where, what, how much. One small card over the map. The rules are in table.js, the arithmetic in engine.js.
(root => {
  const S = root.SimpleTable, TR = root.SimpleTransit, E = root.SimpleEngine, nf = n => Math.round(n).toLocaleString('en-US'), $ = i => document.getElementById(i), LEVELS = Object.keys(TR.levels);
  const pl = (n, a, b) => `${nf(n)} ${n === 1 ? a : b}`, el = (h) => { const d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstElementChild; };
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // little skylines for the seven choices: [x, width, height] in a 44 x 26 box
  const ART = { small: [[5, 9, 8, 1], [18, 9, 8, 1], [31, 9, 8, 1]], moderate: [[6, 14, 12], [24, 14, 12]], medium: [[5, 15, 16], [23, 16, 18]], large: [[5, 14, 24], [22, 17, 22]], neighborhood: [[4, 17, 14, 2], [24, 16, 12, 2]], urban: [[4, 16, 19, 2], [23, 17, 17, 2]], regional: [[3, 12, 23, 2], [17, 11, 26, 2], [30, 11, 21, 2]] };
  const art = k => `<svg viewBox="0 0 44 27" aria-hidden="true">${ART[k].map(([x, w, h, m]) => m === 1 ? `<path d="M${x} 27v-${h - 3}l${w / 2}-5 ${w / 2} 5v${h - 3}z"/>` : `<rect x="${x}" y="${27 - h}" width="${w}" height="${h}"/>${m === 2 ? `<rect class="shop" x="${x}" y="23" width="${w}" height="4"/>` : ''}`).join('')}</svg>`;
  let map, data = null, engine = null, on = false, card = null, look = null;
  const fresh = () => ({ stations: new Set(), allMetro: false, miles: S.miles, corridors: new Set(), lots: new Set(), drawn: new Set(), type: S.type, share: S.share, respect: true, shown: false });
  let st = fresh(), tab = 'metro', group = 'res', hist = [], keys = new Set(), sig = '', job = 0, need = null, progress = null, pending = false, result = null, cache = new Map(), washSig = '', message = '', last = null, drawnSig = '', liveEdit = false, editing = false, bright = true, diff = null, asking = null;
  const ckey = () => st.type + (st.respect ? '|on' : '|off');   // answers are kept per scale and preservation setting
  // The next smaller scale in the same family, for "what did this scale add?".
  const lower = t => { const L = E.family(t); return L.length > 1 ? L[L.length - 2] : null; }, dkey = r => r.type + (r.respect ? '|on' : '|off');
  const cached = t => { let c = cache.get(t); if (!c) { cache.set(t, c = new Map()); while (cache.size > 8) cache.delete(cache.keys().next().value); } else { cache.delete(t); cache.set(t, c); } return c; };
  const copy = s => ({ ...s, stations: new Set(s.stations), corridors: new Set(s.corridors), lots: new Set(s.lots), drawn: new Set(s.drawn) });

  // ---------- area ----------
  const reach = (n, m) => { const r = data.metro[n], k = m === .25 ? 1 : m === .5 ? 2 : 3; let c = 0; for (let i = 0; i < k; i++) c += r[i].length; return c; };
  const stationList = () => Object.keys(data.metro).filter(n => reach(n, st.miles)).sort((a, b) => a.localeCompare(b));
  const activeStations = () => st.allMetro ? stationList() : [...st.stations].filter(n => reach(n, st.miles));
  function area() {
    const k = data ? TR.select(data, { stations: activeStations(), miles: st.miles, corridors: [...st.corridors] }) : new Set(); for (const q of st.lots) k.add(q); for (const q of st.drawn) k.add(q);
    keys = k; sig = [activeStations().sort().join(), st.miles, [...st.corridors].sort().join(), [...st.lots].sort().join(), st.drawn.size, [...st.drawn].slice(0, 40).join()].join('|');
  }
  function moved() { leave(); area(); result = null; message = ''; map.showWash(true); paint(); work(); }     // the area changed: preview it, keep what is on the map until "Show changes"
  let middle = null;
  function aim(x, y, o) { // where to point the camera so that (x, y) lands in the middle of the part of the map the card leaves open
    const m = document.getElementById('map').getBoundingClientRect(), c = document.getElementById('scard').getBoundingClientRect(), low = c.width > m.width * .8, W = m.width, H = m.height, w = low ? W : W - (c.right - m.left), h = low ? c.top - m.top : H, k = Math.tan(21 * Math.PI / 180), f = Math.max(.42, Math.min(1, w / H, h / H * 1.4));
    const u = low ? 0 : (W - w) / H * k, v = low ? (1 - h / H) * k : 0, p = o.pitch, q = Math.sin(p) - v * Math.cos(p), D = d => { const t = d * Math.sin(p) / q, a = t * (Math.cos(p) + v * Math.sin(p)) - d * Math.cos(p), b = t * u, C = Math.cos(o.yaw), S = Math.sin(o.yaw); return { x: x - a * S - b * C, y: y - a * C + b * S }; };
    const d = Math.min(15000, o.d / f); return { ...D(d), d, pitch: p, yaw: o.yaw, f };
  }
  function frame(ks) { // bring the area into view, unless it already is
    if (!map.far || !ks.size) return; let a = 1e9, b = 1e9, c = -1e9, d = -1e9, n = 0; for (const k of ks) { const p = map.far.center(k); if (!p) continue; n++; a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); } if (!n) return;
    const x = (a + c) / 2, y = (b + d) / 2, r = Math.max(130, Math.hypot(c - a, d - b) / 2), V = map.V, to = aim(...(middle = [x, y]), { d: r * 2.3, pitch: r > 4000 ? .95 : .72, yaw: V.st ? 0 : V.yaw }); if (!V.st && Math.hypot(V.x - to.x, V.y - to.y) < V.d * .35 && V.d * to.f > r * 1.3 && V.d * to.f < r * 5) return; map.go({ x: to.x, y: to.y, d: to.d, pitch: to.pitch, yaw: to.yaw });
  }

  // ---------- work ----------
  function work() {
    clearTimeout(work.t); if (!keys.size) { stop(); map.clearWash(); washSig = ''; progress = null; paint(); return; } work.t = setTimeout(start, 90);
  }
  const stop = () => { asking = null; if (engine) engine.send({ stop: 1 }); job++; need = null; progress = null; };
  function start() {
    const c = cached(ckey()), by = new Map(), wash = washSig !== sig; let miss = 0; for (const k of keys) { const t = Math.floor(k / 100000); let q = by.get(t); if (!q) by.set(t, q = [[], []]); q[0].push(k); if (!c.has(k)) { q[1].push(k); miss++; } }
    if (wash) for (let i = 0; i < map.city.tiles.length; i++) if (!by.has(i)) map.wash(i, null);
    if (!miss && !wash) { ready(); return; }
    if (!engine) return;
    const f = map.focus(), [X0, Y0] = map.origin(), TS = map.city.ts, L = [...by].filter(([, q]) => wash || q[1].length).map(([t, q]) => [t, wash ? q[0] : null, q[1]]).sort((a, b) => far(a[0]) - far(b[0]));
    function far(t) { const q = map.city.tiles[t]; return Math.hypot(q[0] * TS - X0 + TS / 2 - f[0], q[1] * TS - Y0 + TS / 2 - f[1]); }
    need = { id: ++job, sig, key: ckey(), wash }; progress = [0, L.length]; engine.send({ id: job, type: st.type, respect: st.respect, tiles: L }); paint();
  }
  function heard(m) {
    if (m.one != null) { detail(m); return; }
    if (!on || !need || m.id !== need.id) return;
    if (m.error && need.extra) { need = null; return; }
    if (m.error) { need = null; progress = null; pending = false; message = 'Part of the map did not load, so nothing was changed. Try again.'; liveEdit = false; paint(); return; }   // never a partial answer
    if (m.done) { if (need.extra) { need = null; if (look && look.open) appendix(); return; } if (need.wash) washSig = need.sig; need = null; progress = null; ready(); return; }
    const c = cached(need.key); for (const [k, r] of m.out) c.set(k, r); if (need.extra) return; if (need.wash) map.wash(m.ti, m.fill); progress[0]++; paint();
  }
  function ready() { progress = null; tally(); if (pending) { pending = liveEdit = false; commit(); } paint(); }

  // Everything the card and the appendix say is counted here, from the buildings themselves.
  function tally() {
    const c = cached(ckey()), ok = [], why = {}; for (const k of keys) { const r = c.get(k); if (!r) return null; if (r.why) why[r.why] = (why[r.why] || 0) + 1; else ok.push([k, r.first, r.old]); }
    const sel = E.allocate(ok, st.share, TR.levels, TR.rank); let homes = 0, was = 0, gfa = 0, tall = 0, shops = 0, pud = 0, est = 0; const forms = {}, tiers = {};
    for (const k of sel) { const r = c.get(k); homes += r.homes; was += r.was; gfa += r.gfa; tall = Math.max(tall, r.floors); if (r.shops) shops++; if (r.pud) pud++; if (r.est) est++; tiers[r.type] = (tiers[r.type] || 0) + 1; const f = forms[r.z] || (forms[r.z] = { n: 0, homes: 0, lo: 99, hi: 0 }); f.n++; f.homes += r.homes; f.lo = Math.min(f.lo, r.floors); f.hi = Math.max(f.hi, r.floors); }
    return { ok: ok.length, sel, why, homes, was, gfa, tall, shops, pud, est, forms, tiers, lots: keys.size, type: st.type, share: st.share, respect: st.respect };
  }
  // The current picture against the next smaller scale: same area, share and preservation setting. Everything is counted from the two sets of buildings.
  function compare() {
    if (!result || !st.shown || sig !== drawnSig) return null; const low = lower(result.type); if (!low) return null; const A = cached(low + (result.respect ? '|on' : '|off')), B = cached(dkey(result)), ok = [];
    for (const k of keys) { const r = A.get(k); if (!r) { if (!need && !pending) extra(low); return { low, wait: true }; } if (!r.why) ok.push([k, r.first, r.old]); }
    const was = new Set(E.allocate(ok, result.share, TR.levels, TR.rank)), d = { low, set: new Set(), fresh: 0, freshHomes: 0, more: 0, moreHomes: 0, taller: 0, tallerHomes: 0, total: 0, top: null, gone: 0 }; let most = 0;
    for (const k of result.sel) { const b = B.get(k), a = was.has(k) ? A.get(k) : null, g = b.homes - (a ? a.homes : b.was); if (a) { was.delete(k); if (a.z === b.z && a.homes === b.homes) continue; d.more++; d.moreHomes += g; if (b.floors > a.floors) { d.taller++; d.tallerHomes += g; } } else { d.fresh++; d.freshHomes += g; } d.set.add(k); d.total += g; if (g > most) { most = g; d.top = k; } }
    d.gone = was.size; return d;
  }
  function extra(type) {   // work out the smaller scale in the background; any change by the user cancels it
    if (!engine) return; const key = type + (st.respect ? '|on' : '|off'), c = cached(key), by = new Map(); for (const k of keys) if (!c.has(k)) { const t = Math.floor(k / 100000); (by.get(t) || by.set(t, []).get(t)).push(k); } need = { id: ++job, sig, key, extra: true }; engine.send({ id: job, type, respect: st.respect, tiles: [...by].map(([t, L]) => [t, null, L]) });
  }
  function only(d) { diff = { set: d.set, total: d.total, low: d.low, type: result.type, top: d.top, home: null }; map.only(d.set); map.highlight(true); if (look && look.open) look.close(); paint(); const b = $('sdone'); if (b) b.focus(); }
  function leave() { if (!diff) return; diff = null; map.only(null); map.highlight(bright); }
  function zoom() { const V = map.V; if (diff.home) { map.go(diff.home); diff.home = null; } else if (diff.top != null) { const p = map.far && map.far.center(diff.top); if (!p) return; const { f, ...to } = aim(p[0], p[1], { d: 210, pitch: .5, yaw: V.st ? 0 : V.yaw }); diff.home = V.st ? null : { x: V.x, y: V.y, d: V.d, pitch: V.pitch, yaw: V.yaw }; map.go(to); } paint(); }
  // What each scale up to the chosen one would put on a clicked lot.
  function detail(m) {
    if (!asking || asking.k !== m.one || !m.rows.some(r => r[1])) return; let last = null; const L = []; for (const [t, r] of m.rows) { const n = S.types[t].name; if (!r) L.push(`${n} none`); else { L.push(`${n} ${nf(r[0])}${last && last[0] === r[0] && last[2] === r[2] ? ' (same building)' : ''}`); last = r; } } map.tip(`${asking.text} Homes by scale: ${L.join(', ')}.`);
  }
  function commit() {
    leave();
    const t = tally(); if (!t) { pending = true; work(); return; } const c = cached(ckey()), next = new Map(); for (const k of t.sel) next.set(k, c.get(k)); result = t; st.shown = true; drawnSig = sig; editing = false; if (map.drawing) map.draw(false); map.showWash(true, true); map.show(next, !commit.quiet); commit.quiet = false; last = copy(st); paint(); if (look) appendix();
  }
  function remember() { hist.push(last ? copy(last) : { ...copy(st), shown: false }); if (hist.length > 40) hist.shift(); }
  function apply() { if (!keys.size || pending) return; if (need && need.extra) stop(); message = ''; liveEdit = false; remember(); if (keys.size === 1) st.share = 'All'; pending = true; if (need || !tally()) { if (!need) work(); paint(); } else ready(); }
  function cancel() { if (liveEdit) { undo(); return; } pending = false; hist.pop(); paint(); }
  // Changing the share, the scale or the preservation setting once something is showing redraws from today's city, in place. The camera and the area stay.
  function change(p) { if (Object.keys(p).every(k => st[k] === p[k])) return; const live = st.shown && result && sig === drawnSig; if (live) remember(); Object.assign(st, p); message = ''; if (live) { if (tally()) commit(); else { pending = liveEdit = true; result = null; } } paint(); if (!live || pending) work(); }
  function undo() {
    const h = hist.pop(); if (!h) return; leave(); stop(); pending = liveEdit = false; st = copy(h); last = h.shown ? copy(h) : null; group = S.types[st.type].group; area(); result = null; message = '';
    if (!st.shown) { map.show(new Map(), false); drawnSig = ''; map.showWash(true); paint(); work(); } else { commit.quiet = true; pending = true; if (tally()) ready(); else work(); if (washSig !== sig) work(); } paint();
  }
  function reset() { leave(); stop(); pending = liveEdit = editing = false; const t = st.type, s = st.share, m = st.miles; st = fresh(); Object.assign(st, { miles: m, type: t, share: s }); hist = []; last = null; result = null; message = ''; drawnSig = ''; area(); map.show(new Map(), false); map.clearWash(); washSig = ''; if (map.drawing) map.draw(false); paint(); }

  // ---------- card ----------
  const seg = (name, list, cur, cls = '') => `<div class="sseg ${cls}" role="radiogroup" aria-label="${name}">${list.map(([v, t, x]) => `<button type="button" role="radio" data-${x || 'v'}="${esc(String(v))}" aria-checked="${v === cur}" tabindex="${v === cur ? 0 : -1}">${t}</button>`).join('')}</div>`;
  function build() {
    card = el(`<section id="scard" aria-label="Rezone DC, Simple">
      <header><h1>Rezone DC</h1><button type="button" id="sadv">Advanced</button></header>
      <div id="sexp"></div>
      <div id="sbody"><div id="ssum" hidden><span></span><button type="button" class="lnk" id="sedit">Edit</button></div><div id="sarea"><h2 id="sq1">Where?</h2><div id="stabs"></div><div id="swhere"></div></div>
      <h2>Allow up to what scale?</h2><div id="sgroup"></div><div id="stypes" role="radiogroup" aria-label="Building scale"></div>
      <h2>How much changes?</h2><div id="sshare"></div><p class="sm" id="spct"></p></div>
      <div id="sgo"><div class="srow"><span id="shl">Respect historic preservation</span><button type="button" id="shist" class="sw" role="switch" aria-labelledby="shl" aria-describedby="shd"></button></div><p class="sm" id="shd">Individual landmarks always stay. Turn off to consider other buildings that contribute to a historic district.</p>
      <button type="button" id="sshow">Show changes</button><p id="sres" role="status" aria-live="polite"></p>
      <div id="sdiff" hidden><span></span><div><button type="button" class="lnk" id="szoom"></button><button type="button" class="lnk" id="sdone">Show all changes</button></div></div><div class="srow" id="sbright" hidden><span id="sbl">Highlight changes</span><button type="button" id="smark" class="sw" role="switch" aria-labelledby="sbl"></button></div><div id="sback" hidden><button type="button" id="sbefore">Hold for before</button><button type="button" id="sundo">Undo</button><button type="button" id="sreset">Reset</button></div></div>
      <footer><span>Illustrative scenario</span><button type="button" id="sapp">Appendix</button></footer></section>`);
    $('map').append(card); if (root.Examples) root.Examples.mount($('sexp'), card);
    card.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.tab) { tab = d.tab; if (map.drawing && tab !== 'draw') map.draw(false); if (tab === 'draw' && !map.drawing) map.draw(true); whereKey = ''; paint(); }
      else if (d.group) { group = d.group; const L = Object.keys(S.types).filter(k => S.types[k].group === group); if (!L.includes(st.type)) change({ type: group === 'mix' ? 'neighborhood' : S.type }); paint(); }
      else if (d.type) change({ type: d.type }); else if (d.share) change({ share: d.share });
      else if (d.miles) { st.miles = +d.miles; whereKey = ''; moved(); frame(keys); }
      else if (d.station) { if (st.allMetro) { st.stations = new Set(activeStations()); st.allMetro = false; } const a = !st.stations.delete(d.station); if (a) st.stations.add(d.station); moved(); if (a) frame(keys); }
      else if (d.corridor) { const a = !st.corridors.delete(d.corridor); if (a) st.corridors.add(d.corridor); moved(); if (a) frame(keys); }
      else if (d.all) { if (d.all === 'metro') { st.allMetro = true; st.stations = new Set(stationList()); } else st.corridors = new Set(Object.keys(data.corridors)); moved(); frame(keys); }
      else if (d.clear) { if (d.clear === 'metro') { st.stations.clear(); st.allMetro = false; } else if (d.clear === 'corridors') st.corridors.clear(); else if (d.clear === 'draw') st.drawn.clear(); else st.lots.clear(); moved(); }
      else if (b.id === 'sdraw') map.draw(!map.drawing);
      else if (b.id === 'shist') change({ respect: !st.respect }); else if (b.id === 'szoom') zoom(); else if (b.id === 'sdone') { leave(); paint(); $('smark').focus(); } else if (b.id === 'smark') { bright = !bright; map.highlight(bright); paint(); } else if (b.id === 'sedit') { editing = true; whereKey = ''; paint(); const f = $('sfind') || card.querySelector('#stabs [aria-checked=true]'); if (f) f.focus(); }
      else if (b.id === 'sshow') { if (pending) cancel(); else apply(); } else if (b.id === 'sundo') undo(); else if (b.id === 'sreset') reset(); else if (b.id === 'sadv') map.toAdvanced(); else if (b.id === 'sapp' || d.why) { openAppendix(); if (d.why) { const h = look.querySelector('#swhy'); if (h) h.scrollIntoView({ block: 'start' }); } }
    });
    // arrow keys inside every row of choices
    card.addEventListener('keydown', e => { const b = e.target.closest('[role=radio]'); if (!b || !/^Arrow/.test(e.key)) return; const L = [...b.closest('[role=radiogroup]').querySelectorAll('[role=radio]')], n = L[(L.indexOf(b) + (/Right|Down/.test(e.key) ? 1 : L.length - 1)) % L.length], k = Object.entries(n.dataset)[0]; e.preventDefault(); n.click(); const again = card.querySelector(`[data-${k[0]}="${CSS.escape(k[1])}"]`); if (again) again.focus(); });
    card.addEventListener('input', e => { if (e.target.id === 'sfind') chips(); });
    const h = $('sbefore'), down = () => { map.before(true); h.setAttribute('aria-pressed', true); h.textContent = 'Today'; }, up = () => { map.before(false); h.setAttribute('aria-pressed', false); h.textContent = 'Hold for before'; };
    h.addEventListener('pointerdown', e => { try { h.setPointerCapture(e.pointerId); } catch (x) { /* synthetic press */ } down(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) h.addEventListener(n, up); h.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); down(); } }); h.addEventListener('keyup', up); h.addEventListener('contextmenu', e => e.preventDefault());
  }
  const TABS = [['parcels', 'Parcels'], ['draw', 'Draw'], ['metro', 'Metro'], ['corridors', 'Corridors']], count = { parcels: () => st.lots.size, draw: () => st.drawn.size ? 1 : 0, metro: () => activeStations().length, corridors: () => st.corridors.size };
  let whereKey = '';
  const chip = (k, v, label, sel) => `<button type="button" class="chip" data-${k}="${esc(v)}" aria-pressed="${sel}">${esc(label)}</button>`;
  function where() {
    const w = $('swhere'); if (!data) { w.innerHTML = '<p class="sm">Loading stations and corridors…</p>'; return; }
    const tools = (k, n, all) => `<div class="stools">${all ? `<button type="button" class="lnk" data-all="${k}">Select all</button>` : ''}<button type="button" class="lnk" data-clear="${k}" ${n ? '' : 'disabled'}>Clear</button></div>`;
    if (tab === 'parcels') w.innerHTML = `<p class="sm">Click lots on the map to add or remove them.</p>${tools('parcels', st.lots.size)}`;
    else if (tab === 'draw') w.innerHTML = `<button type="button" id="sdraw" aria-pressed="${map.drawing}">${map.drawing ? 'Drag a box on the map' : st.drawn.size ? 'Add another box' : 'Draw a box'}</button>${tools('draw', st.drawn.size)}`;
    else { const m = tab === 'metro'; if (whereKey !== tab) { whereKey = tab; w.innerHTML = `${m ? seg('Distance from the station', [[.25, '¼ mile', 'miles'], [.5, '½ mile', 'miles'], [1, '1 mile', 'miles']], st.miles) : '<p class="sm">¼ mile on each side</p>'}<div id="spicked"></div><div class="sfind"><input id="sfind" type="search" placeholder="${m ? 'Find a station' : 'Find a street or route'}" aria-label="${m ? 'Find a station' : 'Find a street or route'}" autocomplete="off"></div><div id="schips"></div><div id="stl"></div>`; } $('stl').innerHTML = tools(tab, m ? activeStations().length : st.corridors.size, true); chips(); }
  }
  const short = n => n.replace('/African-Amer Civil War Memorial', '').replace('-Penn Quarter', '').replace(' 7th St-Convention Center', '');
  function chips() {
    const q = ($('sfind') || {}).value || '', hit = s => q.toLowerCase().split(/\s+/).every(x => s.toLowerCase().includes(x)), box = $('schips'), top = box.scrollTop; let h = '';
    if (tab === 'metro') { const a = new Set(activeStations()), L = stationList().filter(hit); h = L.filter(n => !a.has(n)).map(n => chip('station', n, short(n), false)).join(''); }
    else for (const [g, t] of [['Bus streets', 'Bus streets'], ['Metrobus', 'Metrobus routes']]) { const L = Object.keys(data.corridors).filter(n => n.startsWith(g) && hit(n)), s = n => st.corridors.has(n); if (L.some(n => !s(n))) h += `<h3>${t}</h3>` + L.filter(n => !s(n)).map(n => chip('corridor', n, n.split(' · ')[1].replace(/ BN$/, ''), s(n))).join(''); }
    const P = tab === 'metro' ? activeStations().map(n => ['station', n, short(n)]) : [...st.corridors].map(n => ['corridor', n, n.split(' · ')[1].replace(/ BN$/, '')]); $('spicked').innerHTML = P.slice(-5).reverse().map(p => `<button type="button" class="chip" data-${p[0]}="${esc(p[1])}" aria-pressed="true" aria-label="Remove ${esc(p[2])}">${esc(p[2])} ×</button>`).join('') + (P.length > 5 ? `<span class="sm">and ${nf(P.length - 5)} more</span>` : '');
    box.innerHTML = h || `<p class="sm">${q ? 'No match.' : 'All selected.'}</p>`; box.scrollTop = top;
  }
  // The area in a few words, for the card once something is showing.
  function summary() {
    const a = activeStations(), c = [...st.corridors].map(n => n.split(' · ')[1].replace(/ BN$/, '')), o = [], two = L => L.length < 3 ? L.join(' and ') : null; if (a.length) o.push(`${two(a.map(short)) || pl(a.length, 'station', 'stations')} · ${{ .25: '¼', .5: '½', 1: '1' }[st.miles]} mile`); if (c.length) o.push(two(c) || pl(c.length, 'corridor', 'corridors'));
    if (st.drawn.size) o.push('Drawn area'); if (st.lots.size) o.push(pl(st.lots.size, 'picked lot', 'picked lots')); return o.join(', ');
  }
  function paint() {
    if (!on || !card) return; const act = document.activeElement, keep = act && card.contains(act) ? (Object.entries(act.dataset)[0] || [act.id && 'id', act.id]) : null;
    $('stabs').innerHTML = seg('Where', TABS.map(([v, t]) => [v, `${t}${count[v]() ? `<i>${v === 'draw' ? '✓' : nf(count[v]())}</i>` : ''}`, 'tab']), tab);
    where(); if (tab === 'metro' && whereKey === 'metro') document.querySelectorAll('#swhere [data-miles]').forEach(b => { b.setAttribute('aria-checked', +b.dataset.miles === st.miles); b.tabIndex = +b.dataset.miles === st.miles ? 0 : -1; });
    $('sgroup').innerHTML = seg('Kind of building', [['res', 'Residential', 'group'], ['mix', 'Mixed-use', 'group']], group);
    $('stypes').innerHTML = Object.entries(S.types).filter(([, t]) => t.group === group).map(([k, t]) => `<button type="button" role="radio" data-type="${k}" aria-checked="${k === st.type}" tabindex="${k === st.type ? 0 : -1}" title="${esc(t.says)}">${art(k)}<span>${t.name}</span></button>`).join('');
    $('sshare').innerHTML = seg('Share of lots that change', LEVELS.map(l => [l, l, 'share']), st.share);
    const b = $('sshow'), live = result && sig === drawnSig, shut = drawnSig && sig === drawnSig && !editing && (live || pending); b.hidden = !!live; $('ssum').hidden = !shut; $('sarea').hidden = !!shut; if (shut) $('ssum').firstElementChild.textContent = summary(); card.classList.toggle('shut', !!shut);
    $('spct').textContent = `${st.share} = ${st.share === 'All' ? '' : 'about '}${Math.round(TR.levels[st.share] * 100)}% of eligible lots`; $('shist').setAttribute('aria-checked', st.respect); $('shist').innerHTML = `<i></i>${st.respect ? 'On' : 'Off'}`; $('smark').setAttribute('aria-checked', bright); $('smark').innerHTML = `<i></i>${bright ? 'On' : 'Off'}`; $('sbright').hidden = !drawnSig || !!diff; $('sdiff').hidden = !diff; if (diff) { $('sdiff').firstElementChild.textContent = `Red marks only what ${S.types[diff.type].name} adds to ${S.types[diff.low].name}`; $('szoom').textContent = diff.home ? 'Back to my view' : 'Zoom to the largest'; $('szoom').hidden = diff.top == null; } b.disabled = !keys.size || !data; b.textContent = pending ? 'Cancel' : keys.size === 1 ? 'Preview this lot' : 'Show changes'; $('sback').hidden = !hist.length && !st.shown; $('sundo').disabled = !hist.length || pending; $('sbefore').disabled = !drawnSig; card.classList.toggle('busy', !!progress);
    const t = live ? result : null; let s = '';
    if (message) s = esc(message); else if (pending) s = `Working out buildings${progress ? `, ${Math.round(progress[0] / Math.max(1, progress[1]) * 100)}%` : ''}`;
    else if (t && diff) s = `<b>+${nf(diff.total)} ${diff.total === 1 ? 'home' : 'homes'} vs ${S.types[diff.low].name}</b><span>${pl(diff.set.size, 'lot', 'lots')} affected</span><span>+${nf(t.homes - t.was)} vs today, all ${nf(t.sel.length)} changed lots <button type="button" class="lnk" data-why="1">Why?</button></span>`;
    else if (t) s = t.sel.length ? `<b>+${pl(t.homes - t.was, 'net new home', 'net new homes')}</b><span>${nf(t.sel.length)} of ${pl(t.ok, 'eligible lot', 'eligible lots')} changed <button type="button" class="lnk" data-why="1">Why?</button></span>` : t.ok ? `<b>No lots changed</b><span>${pl(t.ok, 'lot is', 'lots are')} eligible, but ${Math.round(TR.levels[t.share] * 100)}% rounds to none.</span><button type="button" id="sone" data-share="All">${t.ok === 1 ? 'Preview this lot' : `Show all ${t.ok}`}</button>` : `<b>No eligible lots</b><span>${t.lots === 1 ? 'This lot stays as it is.' : `All ${nf(t.lots)} lots here stay as they are.`} <button type="button" class="lnk" data-why="1">Why?</button></span>`;
    else if (keys.size) s = `<span>${pl(keys.size, 'lot', 'lots')} in this area</span>`; else s = `<span>${{ parcels: 'Click a lot to start.', draw: 'Drag a box to start.', metro: 'Pick a station to start.', corridors: 'Pick a street or route to start.' }[tab]}</span>`;
    $('sres').innerHTML = s;
    if (keep && keep[0]) { const n = keep[0] === 'id' ? $(keep[1]) : card.querySelector(`[data-${keep[0]}="${CSS.escape(keep[1])}"]`); if (n && n !== document.activeElement) n.focus({ preventScroll: true }); }
  }

  // ---------- appendix ----------
  function movement() {
    const q = root.Look.state.quality, need = root.Compare.needs().filter(n => n[2]);
    return `<p><label for="smq">Quality</label> <select id="smq">${[['auto', 'Automatic'], ['high', 'Sharpest'], ['light', 'Lighter']].map(([v, n]) => `<option value="${v}" ${v === q ? 'selected' : ''}>${n}</option>`).join('')}</select></p>
      <p><label><input type="checkbox" id="smotion" ${map.motion.on ? 'checked' : ''} ${q === 'auto' ? '' : 'disabled'}> Draw fewer pixels while the map moves. It is sharp again as soon as you stop.</label></p><p class="sm" id="smsay">${esc(map.motion.says())}</p>
      <p><button type="button" id="span" ${need.length ? 'disabled' : ''}>Check the speed</button></p>${need.length ? need.map(n => `<p class="sm">${esc(n[1])} <button type="button" class="lnk" data-fix="${n[0]}">${esc(n[2])}</button></p>`).join('') : '<p class="sm">Takes a little over a minute. It shows Petworth at Large, moves the map by itself, then puts your map back.</p>'}
      <textarea id="spant" readonly rows="12" aria-label="Speed check result" ${panText ? '' : 'hidden'}>${esc(panText)}</textarea><p ${panText ? '' : 'hidden'}><button type="button" id="spcopy">Copy result</button> <span class="sm" id="spsaid" role="status"></span></p>`;
  }
  function moveClick(e) {
    const id = e.target.id, again = f => { $('smove').innerHTML = movement(); const n = $(f); if (n) n.focus(); };
    if (id === 'sfurn') $('furn').click(); /* the same switch as in Advanced */ else if (id === 'smotion') { map.motion.set(e.target.checked); if (root.Look.sync) root.Look.sync(); again(id); } else if (e.target.dataset.fix) { root.Compare.fix(e.target.dataset.fix); again('span'); }
    else if (id === 'span') { look.close(); root.Compare.pan().then(o => { if (!o || !on) return; panText = o.text; openAppendix(); const t = $('spant'); t.scrollIntoView({ block: 'center' }); t.focus(); t.select(); }); }
    else if (id === 'spcopy') { const t = $('spant'), said = ok => { $('spsaid').textContent = ok ? 'Copied.' : 'Press Command-C to copy the selected text.'; }; t.focus(); t.select(); (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(() => said(true), () => { let ok = false; try { ok = document.execCommand('copy'); } catch (x) { /* stays selected */ } said(ok); }); } else return false; return true;
  }
  function openAppendix() { if (!look) { look = document.createElement('dialog'); look.id = 'sdlg'; look.setAttribute('aria-labelledby', 'sdt'); document.body.append(look); look.addEventListener('click', e => { if (moveClick(e)) return; if (e.target.id === 'sonly') { const d = compare(); if (d && !d.wait) only(d); } else if (e.target === look || e.target.closest('[data-x]')) look.close(); }); look.addEventListener('change', e => { if (e.target.id !== 'smq') return; root.Look.quality(e.target.value); root.rezone.quality(); root.Look.sync(); $('smove').innerHTML = movement(); $('smq').focus(); }); } appendix(); look.showModal(); }
  function versus() {
    const d = compare(); if (!d) return ''; const a = S.types[d.low].name, b = S.types[result.type].name, h = `<h3>What ${b} adds to ${a}</h3>`, r = (x, n, q) => `<tr><th scope="row">${x}</th><td>${nf(n)}</td><td>+${nf(q)}</td></tr>`; if (d.wait) return `${h}<p>Working it out…</p>`; if (!d.set.size) return `${h}<p>Nothing here. Every changed lot gets the same building at both scales.</p>`; const same = d.more - d.taller;
    return `${h}<p>Same area, share and preservation setting.</p><table class="wide"><tr><th></th><td>Lots</td><td>Net homes</td></tr>${r(`Lots that change only at ${b}`, d.fresh, d.freshHomes)}${d.taller ? r('Lots with a taller building', d.taller, d.tallerHomes) : ''}${same ? r('More homes, no more floors', same, d.moreHomes - d.tallerHomes) : ''}${r('<b>All together</b>', d.set.size, d.total)}</table><button type="button" id="sonly">Highlight only these ${nf(d.set.size)}</button>`;
  }
  function appendix() {
    const own = root.Examples && root.Examples.sheet(), t = own ? null : result || (keys.size ? tally() : null), cap = s => s[0].toUpperCase() + s.slice(1), Z = root.Zoning.Z, r = (a, b) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`, zn = k => Z[k].name || `${k}, ${Z[k].d}`;
    const caps = Object.values(S.types).map(q => `${q.name} ${q.cap}`).join(', '), rules = `<ul>
        <li><b>Zoning already allows more.</b> A scale is skipped where today’s zone allows a higher floor area ratio than this: ${caps}. The limits were chosen for this tool.</li>
        <li><b>Parks, medians and streets.</b> Mapped parks and reservations, medians, traffic islands, sidewalks and roadways stay whatever the preservation setting is, here and in Advanced. Other federal land with nothing built also stays here. That is a cautious assumption from who owns it, and Advanced does not make it. Where a lot is only partly in one, the building is fitted to the rest or left out. Old reservation outlines with homes or private buildings on them are not treated as parks. District land with a recorded playground, court or field is kept clear too. Some other vacant District lots are in no park or street layer and can still change.</li>
        <li><b>More than one lot.</b> If over ${Math.round(S.shared.share * 100)}% of a building’s outline, and over ${Math.round(S.shared.area * 10.764)} sq ft, stands on a neighbor’s lot, both lots stay.</li>
        <li><b>Not on record.</b> The tax record shows a home or a building, but the city’s home count is zero or missing. The gain cannot be worked out, so the lot stays.</li>
        <li><b>Would lose floor area, or add no home.</b> A replacement needs at least one more home and at least as much floor area as today. There is no other hurdle.</li></ul>`;
    look.innerHTML = `<header><h2 id="sdt">Appendix</h2><button type="button" data-x>Close</button></header><div>
      <h3>This scenario</h3>${own ? `<p>This example is drawn by hand. The zoning rules in this map did not work it out, and nothing under “How lots are chosen” applies to it. ${own.law}</p><table>${r('Lots today', nf(own.lots))}${own.homes ? r('Homes today', nf(own.was)) + r('Homes drawn', nf(own.homes)) + r('Tallest', pl(own.tall, 'floor', 'floors')) : ''}${r('Buildings drawn', own.drawn)}</table>` : t ? `<table>${r('Lots in the area', nf(t.lots))}${r('Eligible lots', nf(t.ok))}${r('Historic preservation', t.respect ? 'On' : 'Off')}${r(`Lots shown changed (${t.share}, ${Math.round(TR.levels[t.share] * 100)}% of eligible lots)`, nf(t.sel.length))}${r('Homes today on the changed lots', nf(t.was))}${r('Homes drawn there', nf(t.homes))}${r('Floor area drawn', nf(t.gfa) + ' sq ft')}${r('Tallest', pl(t.tall, 'floor', 'floors'))}${t.shops ? r('Buildings with ground-floor shops', nf(t.shops)) : ''}</table>` : '<p>Choose an area first.</p>'}
      ${t && t.sel.length ? `<h3>What was drawn</h3><p>Up to ${S.types[t.type].name}: ${Object.keys(S.types).filter(k => t.tiers[k]).map(k => `${nf(t.tiers[k])} ${S.types[k].name}`).join(', ')}.</p><table class="wide"><tr><th>Form</th><td>Buildings</td><td>Homes</td><td>Floors</td></tr>${Object.entries(t.forms).sort((a, b) => b[1].n - a[1].n).map(([k, f]) => `<tr><th scope="row">${esc(zn(k))}</th><td>${nf(f.n)}</td><td>${nf(f.homes)}</td><td>${f.lo === f.hi ? f.lo : f.lo + ' to ' + f.hi}</td></tr>`).join('')}</table>` : ''}
      ${t && Object.keys(t.why).length ? `<div id="swhy"></div>${versus()}<h3>Why these lots</h3><p>${pl(t.lots, 'lot', 'lots')} in the area. ${nf(t.ok)} eligible. ${nf(t.lots - t.ok)} stay, each counted once under the first reason that applies:</p><table>${Object.entries(t.why).sort((a, b) => b[1] - a[1]).map(([k, n]) => r(cap(S.why[k]), nf(n))).join('')}</table>${rules}` : ''}
      <h3>What this shows</h3><ul>
        <li>One picture of what more housing could look like. It is not a forecast, a proposal for any property, or a zoning opinion.</li>
        <li>The names Small to Large and the three centers come from the draft DC 2050 map of March 2026. The map’s own boundaries are not used here. The buildings are stand-ins chosen for this tool. The Office of Planning has not reviewed them.</li>
        <li>The draft has other categories too, such as parks, institutions and industrial land. This tool leaves them out.</li></ul>
      <h3>How lots are chosen</h3><ul>
        <li>${LEVELS.map(l => `${l} is ${Math.round(TR.levels[l] * 100)}%`).join(', ')} of the lots that can change. These shares are examples, not predictions of how many owners would build.</li>
        <li>Each lot has a fixed place in a random-looking order. A larger share adds lots and never swaps any out. Lots that only work at a larger scale get their own share, so bigger sites are not left until last. Every change starts again from today’s city.</li>
        <li><b>Scale is a ceiling.</b> The chosen scale and every smaller one in the same group are tried on each lot, each under its own rules. The one with the most homes is drawn. A tie goes to the smaller. So a larger scale never takes a feasible smaller building away.</li>
        <li><b>Historic preservation.</b> On: landmarks and buildings that contribute to a historic district stay. Off: contributing buildings are tested like any other. Landmarks stay either way. Turning it off keeps every lot that was changing and adds contributing buildings, at about the same share. Being inside a district does not by itself keep a building. Off is an assumption for comparison only. It does not mean demolition would be approved.</li>
        <li>A lot counts as inside an area when its center is. Metro distances are straight lines from the station point, not walking routes from entrances. Corridors reach ¼ mile on each side.</li>
        <li>Each lot is built on its own. Lots are never merged.</li>
                <li>Homes today are the city’s address-based counts. Where a home is on the tax record but no count exists, the lot stays.${t && t.est ? ` For ${nf(t.est)} of the changed lots, today’s floor area is an estimate.` : ''}${t && t.pud ? ` ${nf(t.pud)} changed ${t.pud === 1 ? 'lot is' : 'lots are'} in a planned unit development with its own limits.` : ''}</li></ul>
      <h3>What each choice draws</h3><p>Within a scale, the first form that fits the lot is used, not the biggest.</p><table class="wide">${Object.values(S.types).map(q => `<tr><th scope="row">${q.name}</th><td>${q.steps.map(s => esc(Z[s.zone].name || s.zone)).filter((s, i, a) => a.indexOf(s) === i).join(', ')}</td></tr>`).join('')}</table>
      <p>These use the rules in Advanced: yards, lot coverage, floor area, the inclusionary bonus and the Height Act. Homes average ${S.options.perHome} sq ft including halls. Shops appear only on wide streets, on lots already zoned for them, or where a business is today. Nothing here requires a shop.</p>
      <h3>Street detail</h3><p><label><input type="checkbox" id="sfurn" ${$('furn').checked ? 'checked' : ''}> Show lamps, signals, signs, bus stops and Metro entrances.</label></p><p class="sm">Some are placed by rule and records can be out of date. Do not rely on them for parking, driving or a trip.</p>
      <h3>Movement</h3><div id="smove">${movement()}</div>
      <h3>Sources</h3><ul>
        <li>Lots, zoning, assessments, historic districts and buildings: DC GIS and the Office of Tax and Revenue through Open Data DC, December 23, 2026.</li>
        <li>Parks, reservations, medians, roadways and public ownership: DC GIS (National Parks, DC Parks, Reservations, District Land, Federal Land, Planimetrics 2023 with recreation features), December 23 and 27, 2026.</li>
        <li>Metro stations and Metrobus lines: WMATA, through Open Data DC, December 27, 2026. Bus streets are this map’s own list: main streets, only where a current Metrobus line runs along them. They are not an official transit network or Comprehensive Plan corridors.</li>
        <li>Place Type names: draft Future Land Use Map, March 2026, field PT_Update.</li>
        <li>Far-off buildings are plain blocks at recorded heights. Doors, colors and materials are guesses.</li></ul>
      <h3>Credits and licenses</h3><ul><li>The Dupont Circle fountain, statues and memorials: adapted from <a href="https://github.com/gregmiller00/open-dc" target="_blank" rel="noopener">Open DC</a>, © 2026 Open DC contributors, <a href="landmarks/NOTICE-open-dc.txt" target="_blank" rel="noopener">MIT license</a>.</li><li>Data © City of Washington, DC and WMATA, through <a href="https://opendata.dc.gov" target="_blank" rel="noopener">Open Data DC</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. It has been combined, simplified and changed for this map. The 2024 laser survey is public domain (CC0).</li><li>Capitol and Washington Monument shapes, and building names and types: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>, <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener">ODbL 1.0</a>.</li><li>Street signs, lamps, bus stops, Metro entrances and Bikeshare stations: models from <a href="https://github.com/gregmiller00/open-dc" target="_blank" rel="noopener">Open DC</a> (MIT), positions from District records (CC BY 4.0, changed) and Open DC’s data (ODbL, © OpenStreetMap contributors). No license was found for the sign inventory, the shelter positions, the Metrobus flag design or Metro’s M. Not made or endorsed by Metro, Capital Bikeshare or the District. <a href="street/detail/NOTICE-street-detail.md" target="_blank" rel="noopener">Sources, licenses and what is guessed</a>.</li><li>Union Station: adapted from <a href="https://github.com/gregmiller00/open-dc" target="_blank" rel="noopener">Open DC</a>, <a href="landmarks/NOTICE-open-dc.txt" target="_blank" rel="noopener">MIT license</a>.</li><li>Materials, sky and leaves: Poly Haven and ambientCG (CC0). Software: three.js (MIT), Clipper (Boost).</li><li>An independent project. Not made or endorsed by the District government or WMATA.</li></ul></div>`;
  }

  root.Simple = {
    // Red on new buildings. On: at every zoom, softer up close. Off: natural color.
    tint: V => !bright || root.Examples && root.Examples.on ? 0 : V.st ? .4 : .4 + .4 * Math.max(0, Math.min(1, (V.d - 230) / 450)),
    START: { x: 396325, y: 138060, d: 1500, pitch: .62, yaw: .25 },
    open(m) {
      map = m; on = true; if (!card) build(); card.hidden = false;
      // parks, medians and streets first: without them nothing is worked out
      if (!engine && !asked) { asked = true; map.land().then(d => { engine = E.start({ ...map.city, X0: map.origin()[0], Y0: map.origin()[1] }, d, heard); if (on && keys.size) work(); }).catch(() => { asked = false; message = 'The list of parks and streets did not load, so nothing can be shown. Reload the page to try again.'; paint(); }); }
      if (!data) fetch('simple/transit.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => { if (!fits(d)) throw new Error('layout'); data = d; area(); paint(); }).catch(e => { message = e && e.message === 'layout' ? 'The transit list does not match this map, so Metro and Corridors are off.' : 'The station list did not load. Reload the page to try again.'; paint(); });
      const again = st.shown && last; paint(); if (again) { const now = copy(st); st = copy(last); area(); commit.quiet = true; if (tally()) commit(); else { pending = true; work(); } if (sig !== keyOf(now)) { st = now; area(); result = null; moved(); } } else if (keys.size) work();
      return api;
    }
  };
  let panText = '', asked = false; const fits = d => { const L = d.layout, C = map.city.tiles; return L.length === C.length && L.every((l, i) => l[0] === C[i][0] && l[1] === C[i][1]); };
  const keyOf = s => { const a = st; st = s; area(); const q = sig; st = a; area(); return q; };
  const api = {
    tick: () => map.tick(), busy: () => map.busy(), redo: () => map.redo(), far() { map.farReady(); if (result && st.shown) { commit.quiet = true; commit(); } },
    mode() { if (tab === 'draw') paint(); },
    click(l) { if (!l) return; if (tab === 'parcels') { if (!st.lots.delete(l.k)) st.lots.add(l.k); moved(); return; } const r = drawnSig && result && cached(ckey()).get(l.k), n = l.adr ? map.title(l.adr) : 'This lot'; if (result && result.sel.includes(l.k)) { const text = `${n}: ${pl(r.homes, 'home', 'homes')}, ${pl(r.floors, 'floor', 'floors')}. ${r.was ? `${nf(r.was)} today.` : 'None today.'}`; map.tip(text); if (engine && !need) { asking = { k: l.k, text }; engine.send({ one: l.k, type: result.type, respect: result.respect }); } } else map.tip(n); },
    visit(k, name) { tab = 'parcels'; whereKey = ''; st.lots.add(k); moved(); const p = map.far && map.far.center(k); if (p) { const { f, ...to } = aim(p[0], p[1], { d: 260, pitch: .55, yaw: map.V.st ? 0 : map.V.yaw }); map.go(to); } map.tip(name); },
    box(x0, y0, x1, y1) {
      const Q = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(p => map.ground(p[0], p[1])); if (Q.some(q => !q)) { message = 'Part of that box is above the horizon. Tilt the map down and draw again.'; paint(); return; } if (!map.far) { message = 'The city is still loading. Draw again in a moment.'; paint(); return; }
      const inside = (x, y) => { let c = false; for (let i = 0, j = 3; i < 4; j = i++) { const a = Q[i], b = Q[j]; if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }, xs = Q.map(q => q[0]), ys = Q.map(q => q[1]);
      const L = map.far.within(inside, [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]); if (!L.length) { message = 'No lots in that box.'; paint(); return; } L.forEach(k => st.drawn.add(k)); tab = 'draw'; moved();
    },
    // For the speed check: show one fixed scenario, and hand back a function that puts everything here as it was.
    async scene(ok, spec) {
      const was = { st: copy(st), last: last && copy(last), hist: hist.slice(), tab, group, editing, diff, draw: map.drawing }, idle = async () => { const t0 = performance.now(); while (need || pending || progress || map.busy()) { await new Promise(r => setTimeout(r, 60)); if (performance.now() - t0 > 120000) throw Error('the scenario did not finish loading'); } }, quiet = s => { stop(); pending = liveEdit = false; st = copy(s); group = S.types[st.type].group; area(); result = null; message = ''; commit.quiet = pending = true; if (tally()) ready(); else work(); if (washSig !== sig) work(); };
      const ex = root.Examples, aside = !spec && ex && ex.plan; if (aside) ex.plan = null;   // a hand-drawn example would take the place of the scene to be measured
      const back = async () => { if (aside) ex.plan = aside; leave(); if (was.last) { quiet(was.last); await idle(); } else { stop(); pending = liveEdit = false; map.show(new Map(), false); drawnSig = ''; }
        last = was.last; hist = was.hist; tab = was.tab; whereKey = ''; if (!was.last || keyOf(was.st) !== sig || ['type', 'share', 'respect'].some(k => st[k] !== was.st[k])) { st = copy(was.st); area(); result = null; map.showWash(true); if (keys.size) { work(); await idle(); } else { map.clearWash(); washSig = ''; } }
        group = was.group; editing = was.editing; if (was.diff) { diff = was.diff; map.only(diff.set); map.highlight(true); } if (was.draw) map.draw(true); paint(); };
      try { if (pending || need) await idle(); leave(); if (map.drawing) map.draw(false); quiet({ ...fresh(), ...(spec || { stations: new Set(['Georgia Ave-Petworth']), type: 'large', share: 'Some' }), shown: true }); while (need || pending || progress) { if (ok) ok(); await new Promise(r => setTimeout(r, 60)); } if (!result || !st.shown) throw Error(message || 'the scenario did not load'); return back; } catch (e) { await back(); throw e; }
    },
    aim, get bright() { return bright; },
    compare, close() { leave(); stop(); pending = false; on = false; card.hidden = true; if (look && look.open) look.close(); washSig = ''; },
    get state() { return { ...st, stations: activeStations(), corridors: [...st.corridors], lots: st.lots.size, drawn: st.drawn.size, area: keys.size, result: result && { ...result, sel: result.sel.slice() }, busy: !!(need || pending || progress), engine: engine && engine.where, undo: hist.length, middle, message }; }
  };
})(window);
