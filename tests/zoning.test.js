// Invariant checks for site/zoning.js over the real city lots. Run: npm install && npm test   (add a number to sample every Nth lot)
const fs = require('fs'), path = require('path'), Q = require('../site/zoning.js'), root = path.join(__dirname, '../site');
const step = +process.argv[2] || 7, city = JSON.parse(fs.readFileSync(root + '/city.json')), eps = .02;
const und = a => { const r = []; let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; r.push([x / 10, y / 10]); } return r; };
const O = (from, map) => ({ iz: true, shops: true, perHome: 930, lift: 0, from, map, unzoned: false });
let bad = {}, runs = 0, drawn = 0, crash = 0, noDraw = {}, unz = {}, n = 0; const fail = (k, m) => { (bad[k] = bad[k] || []).push(m); };
function check(l, z, o, tag) {
  runs++; const site = { ring: l.ring, codes: l.codes, area: Q.area(l.ring) }; let r;
  try { r = Q.design(site, z, o); } catch (e) { crash++; fail('threw', tag + ' ' + e.message); return; }
  if (r.error) { noDraw[r.error.replace(/[\d,]+/g, 'N')] = (noDraw[r.error.replace(/[\d,]+/g, 'N')] || 0) + 1; return; }
  drawn++; const id = `${tag} ${l.ssl}`;
  for (const k of ['height', 'gfa', 'homes', 'far', 'cover']) if (!Number.isFinite(r[k]) || r[k] < 0) fail('bad number: ' + k, id);
  if (!r.alley && !z.six && r.height > r.limH + eps) fail('taller than limit', `${id} ${r.height} > ${r.limH}`);
  if (!o.lift && !r.alley && !z.six && r.limH > Q.heightAct(z, r.W) + eps) fail('over Height Act', `${id} ${r.limH}`);
  if (r.farMax != null && r.far > r.farMax * 1.01 + eps) fail('over FAR', `${id} ${r.far.toFixed(2)} > ${r.farMax}`);
  if (!r.alley && r.cover > Math.max(z.occ, z.occIz || 0) + .02) fail('over lot coverage', `${id} ${r.cover.toFixed(2)}`);
  if (z.six && r.homes > z.six) fail('too many homes', `${id} ${r.homes}`);
  if (z.per && !r.alley && r.homes > r.lots * z.per) fail('too many homes', `${id} ${r.homes}`);
  if (r.izHomes != null && r.izHomes > r.homes) fail('more IZ homes than homes', id);
  const out = r.fps.reduce((s, p) => s + Math.max(0, Q.parea(p) - Q.parea(Q.inter(p, [l.ring]))), 0); if (out > Math.max(1.5, .015 * site.area)) fail('outside its lot', `${id} ${out.toFixed(1)} sq m`);
}
for (const [x, y] of city.tiles) for (const l of JSON.parse(fs.readFileSync(`${root}/tiles/${x}_${y}.json`)).l) {
  if (n++ % step) continue; const L = { ssl: l[0], ring: und(l[12]), codes: l[13] }, name = city.zones[l[2]], z = Q.lookup(name); if (L.ring.length < 3 || l[3] & 4) continue;
  if (!z) unz[name] = (unz[name] || 0) + step; else check(L, z, O(z, false), 'today ' + name);
  for (const t of ['SIX', 'FOUR', 'RA-2', 'MU-10']) check(L, Q.Z[t], O(z, true), t);
}
// Fixed cases
const R = (w, d) => { const M = 1 / Q.FT; return { ssl: 'test', ring: [[0, 0], [w * M, 0], [w * M, d * M], [0, d * M]], codes: [60, 0, 1, 0] }; }, sz = (w, d, k) => { const l = R(w, d); return Q.design({ ring: l.ring, codes: l.codes, area: Q.area(l.ring) }, Q.Z[k], O(Q.Z['RF-1'], true)); };
const is = (a, b, m) => { if (Math.abs(a - b) > 1e-6) fail('fixed case', `${m}: got ${a}, expected ${b}`); };
is(Q.heightAct(Q.Z['RF-1'], 60), 60, 'residence street 60 ft wide'); is(Q.heightAct(Q.Z['RF-1'], 90), 80, 'residence street 90 ft wide'); is(Q.heightAct(Q.Z['MU-10'], 90), 110, 'business street 90 ft wide'); is(Q.heightAct(Q.Z['D-6'], 160), 130, 'business street cap');
is(sz(18, 100, 'RF-1').homes, 2, 'RF-1 on an 18 x 100 ft lot'); is(sz(40, 100, 'SIX').homes, 6, 'sixplex on a 40 x 100 ft lot');
console.log(JSON.stringify({ lotsInCity: n, sampledEvery: step, designs: runs, drawn, crashes: crash }, null, 1)); console.log('Not drawn, by message:', noDraw); console.log('Zones with no model (approx. lots):', unz);
const k = Object.keys(bad); for (const q of k) console.log(`\nCHECK ${q}: ${bad[q].length}\n  ` + bad[q].slice(0, 6).join('\n  ')); console.log(k.length ? '\nSome checks need review.' : '\nAll checks passed.'); process.exit(k.length ? 1 : 0);
