// Checks the rowhouse lot rule (src/rowhouse/lotfill.js) on every lot in the city at Small: homes and floor area must match the map's own count.
// Run from the repository root after `npm ci --ignore-scripts`: node round-9a1/tests/lotfill.js   (add "0 4" to "3 4" to run a quarter each, side by side)
const fs = require('fs'), path = require('path'), S = path.join(__dirname, '../../site/'), E = require(S + 'simple/engine.js'), Q = require(S + 'zoning.js'), LF = require('../src/rowhouse/lotfill.js'), read = f => JSON.parse(fs.readFileSync(S + f)), part = +(process.argv[2] || 0), of = +(process.argv[3] || 1);
const c = read('city.json'); c.X0 = Math.round((c.base[0] + c.base[2]) / 2 / c.ts) * c.ts; c.Y0 = Math.round((c.base[1] + c.base[3]) / 2 / c.ts) * c.ts; E.place(c); E.land(read('simple/land.json'));
const seen = {}, bad = []; let refused = 0;
c.tiles.forEach((t, i) => { if (i % of !== part) return; for (const l of E.parse(i, read(`tiles/${t[0]}_${t[1]}.json`), c).lots) {
  const a = E.assess(l, 'small', false); if (a.why || !['RF-1', 'R-3', 'R-2'].includes(a.z)) continue; const r = E.design(l, a.z, a.shops, a.front).res, L = LF.layout(Q, E.site(l).ring, r, a.z, a.front), n = a.z + ': ' + (L ? L.how : "kept as the map draws it"); seen[n] = (seen[n] || 0) + 1;
  if (!L) continue; if (r.homes !== a.homes) { refused++; continue; } if (Math.abs(L.homes - a.homes) > 1e-6 || L.how === 'moved side by side' && Math.abs(L.area - L.was) > 1) bad.push(l.k); } });
console.log(seen, 'engine gives two answers, so left alone:', refused); console.log(bad.length ? 'FAIL ' + bad.slice(0, 20) : 'pass'); process.exit(bad.length ? 1 : 0);
