// Loads map tiles in Node the same way app.js and near.js do, without drawing. Used by the Round 7E audit, data step and tests.
const fs = require('fs'), path = require('path'), zlib = require('zlib'), R = path.resolve(__dirname, '..'), S = path.join(R, 'site');
global.window = global; global.Facades = global.Facades || { read: () => ({}) }; require('../site/shape.js'); const Pack = require('../site/pack.js'), Front = require('../site/street/front.js');
const J = f => JSON.parse(fs.readFileSync(path.join(S, f))), city = J('city.json'), TS = city.ts;
const und = a => { const r = []; let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; r.push([x / 10, y / 10]); } return r; };
let canopy = null, facts = null;
function trees(key) { canopy = canopy || [J('canopy/all.json'), fs.readFileSync(path.join(S, 'canopy/all.bin'))]; const at = canopy[0][key]; if (!at) return []; const d = canopy[1].subarray(at[0], at[0] + at[1]), T = [];
  for (let i = 0; i + 6 < d.length; i += 7) { const k = d[i + 6], h = Math.min(31, d[i + 4] / 2), r = Math.min(h * .59, Math.max(h * .19, d[i + 5] / 4)); if (h >= 2) T.push([d.readInt16LE(i) / 2, d.readInt16LE(i + 2) / 2, h, r, (k & 7) % 5, k >> 3]); } return T; }
function street(key) { const f = path.join(S, 'street/street.bin'); if (!fs.existsSync(f)) return {}; if (!facts) { const b = fs.readFileSync(f); facts = Pack.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); } const z = facts.slice(key); return z ? JSON.parse(zlib.gunzipSync(Buffer.from(z))) : {}; }
function tile(ti, origin = [0, 0], fd) {
  const [tx, ty] = city.tiles[ti], key = tx + '_' + ty, d = J(`tiles/${key}.json`), N = J(`near/${key}.json`), b = fs.readFileSync(path.join(S, `shape/${key}.bin`)), sh = Shape.read(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), gx = tx * TS - origin[0], gy = ty * TS - origin[1];
  const t = { ti, xy: [tx, ty], key, gx, gy, grid: new Map(), lots: d.l.map((l, i) => ({ k: ti * 100000 + i, ssl: l[0], adr: l[1], zone: city.zones[l[2]], fl: l[3], gfa: l[4], homes: l[5], yr: l[6], use: city.uses[l[7]], hd: l[8] < 0 ? '' : city.hd[l[8]], h: l[10], sf: l[11], ring: und(l[12]).map(p => [p[0] + gx, p[1] + gy]), codes: l[13], b: [] })) };
  t.b = d.b.map((q, i) => { const s = sh[i], h = q[1] / 10; if (t.lots[q[0]]) t.lots[q[0]].b.push(i); return { r: und(q[3]), h: s && s.gone ? 0 : s && s.V ? Math.max(s.top * .9, 2.5) : h, h0: h, lot: q[0], mc: q[2], s }; });
  t.near = { T: trees(key), H: N.h, g: N }; t.fd = fd || street(key); return t;
}
const X = tiles => ({ tiles, city: () => city, origin: () => [0, 0] });
module.exports = { R, S, city, TS, tile, und, X, Front, Pack };
