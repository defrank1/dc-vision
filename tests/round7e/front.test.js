// node tests/round7e/front.test.js   Checks street/front.js on two whole tiles. No browser needed.
const assert = require('assert'), L = require('../../tools/street_lib.js'), Q = require('../../site/zoning.js'), { Front, city } = L; Front.read.strict = true;
const at = k => city.tiles.findIndex(c => c[0] + '_' + c[1] === k), strip = r => { const { t, site, ...q } = r; return q; }, KINDS = ['row', 'porchrow', 'semi', 'detached', 'flat', 'apartment', 'shop', 'other'], BASES = ['measured', 'documented', 'inferred'];
let only = 0, strips = 0, over = 0, party = 0, lone = 0, n = 0, corners = 0, onStreet = 0; const hoods = new Map(), shares = {};
for (const key of ['267_90', '264_97'].filter(k => at(k) >= 0)) {
  const t = L.tile(at(key)), t2 = L.tile(at(key), [city.tiles[0][0] * 1500, 129000]); // same tile, another scene origin
  t.b.forEach((b, i) => {
    const r = Front.read(t, i); if (!r) { assert.strictEqual(typeof Front.why(t, i), 'string'); return; } n++; assert.strictEqual(Front.why(t, i), null); assert.strictEqual(Front.read(t, i), r, 'cached');
    assert(KINDS.includes(r.kind)); for (const k in r.facts) assert(BASES.includes(r.facts[k]), k + ' ' + r.facts[k]); for (const v of [...r.o, ...r.f, ...r.a, r.w0, r.w1, r.L0, r.L1, r.base, r.vWall, r.vLot, r.door.u]) assert(Number.isFinite(v));
    assert(Math.abs(Math.hypot(...r.f) - 1) < 1e-9 && Math.abs(r.a[0] + r.f[1]) < 1e-12 && Math.abs(r.a[1] - r.f[0]) < 1e-12, 'a = [-fy, fx]'); assert(r.door.u >= r.w0 && r.door.u <= r.w1, 'door on its wall'); assert(!r.path === !r.allow.path, 'path and allow.path agree');
    for (const k of ['garden', 'hedge', 'fence', 'wall', 'gate', 'path', 'steps']) assert(r.allow[k] || r.no[k], `${k} is off without a reason: ${t.lots[r.lot].adr}`); if (r.allow.gate) assert(r.allow.fence && r.path); if (r.hood.includes('detached')) assert(!r.allow.fence, 'open lawns');
    if (r.path) assert(r.path.v1 > r.path.v0); if (r.walk) assert(['brick', 'concrete', 'asphalt'].includes(r.walk.pave)); assert.strictEqual(r.sides.length, 2); assert(r.steps >= 1 && Math.abs(r.steps * .18 - r.base) < .002);
    const fc = t.fd.face[r.lot]; if (r.corner && fc < 254) { corners++; if (r.facts.front === 'documented') onStreet++; }
    if (r.only) { only++; assert.strictEqual(r.only, 'building'); assert(!Object.values(r.allow).some(Boolean), 'a home with no street gets a building only'); assert(!r.path && !r.walk && r.facts.front === 'inferred' && r.facts.door === 'inferred'); assert.strictEqual(Front.ground(r).length, 0); }
    else if (i % 7 === 0) for (const g of Front.ground(r)) { assert(g.u1 > g.u0 && g.v1[0] > g.v0 && g.v1[1] > g.v0); const u = (g.u0 + g.u1) / 2, v = (g.v0 + (g.v1[0] + g.v1[1]) / 2) / 2, x = r.o[0] - t.gx + r.a[0] * u + r.f[0] * v, y = r.o[1] - t.gy + r.a[1] * u + r.f[1] * v, I = Front.tools.index(t); strips++; for (const c of ['w', 'r', 'b']) if (Front.tools.hits(I[c], x, y).some(k => c !== 'b' || k !== i)) over++; }
    for (const s of r.sides) if (s.party && s.nb >= 0 && !r.only) { party++; const q = Front.read(t, s.nb); if (q && !q.sides.some(z => z.party && z.nb === i)) lone++; }
    if (i % 40 === 0) { const s = Front.read(t2, i), d = [t2.gx - t.gx, t2.gy - t.gy], u = strip(r), v = strip(s); assert(Math.hypot(s.o[0] - r.o[0] - d[0], s.o[1] - r.o[1] - d[1]) < 1e-3); delete u.o; delete v.o; delete u.f; delete v.f; delete u.a; delete v.a; assert.strictEqual(v.door.u, u.door.u); assert.deepStrictEqual(v.allow, u.allow); assert.strictEqual(v.hood, u.hood); }
    hoods.set(r.hood, (hoods.get(r.hood) || 0) + 1); const s = shares[r.hood] = shares[r.hood] || { n: 0, f: 0 }; s.n++; s.f += r.allow.fence;
  });
  // a proposal on an ordinary lot reads as a site
  let sites = 0; for (let k = 0; k < t.lots.length && sites < 20; k += 97) { const l = t.lots[k], s = { lots: [ti_(t, k)], ring: l.ring, codes: l.codes, area: Q.area(l.ring), from: l.zone }, res = Q.design(s, Q.Z.SIX || Object.values(Q.Z).find(z => z.six), {}); if (!res || res.error || !res.fps) continue; s.res = res; const r = Front.site(s, L.X(new Map([[t.ti, t]]))); if (r) { sites++; assert.strictEqual(r.facts.door, 'inferred'); assert(r.f && r.door); } } assert(sites > 5, 'sites read: ' + sites);
}
function ti_(t, k) { return t.ti * 100000 + k; }
assert(only > 20, 'homes with no street: ' + only); assert(strips > 500 && over / strips < .01, `garden strips over something mapped: ${over} of ${strips}`); assert(lone / party < .03, `party walls only one side knows of: ${lone} of ${party}`);
assert(n > 6000); assert.strictEqual(corners, onStreet, 'every corner with a matched address street uses it'); assert(hoods.size >= 8);
if (shares.victorian && shares.porchrow) assert(shares.victorian.f / shares.victorian.n > 1.5 * shares.porchrow.f / shares.porchrow.n, 'iron fences belong mostly to the older bay-front rows');
console.log('front.test.js passed:', n, 'frontages,', corners, 'corners,', hoods.size, 'kinds of place');
