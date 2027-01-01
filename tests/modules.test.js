// Fast checks for the finish rules, the zoning-choice store and the layer packs. No browser needed.
const assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '../site');
const Finish = require('../site/finish.js'), Plans = require('../site/plans.js'), evidence = require('./packs.js')(root + '/evidence');
const city = JSON.parse(fs.readFileSync(root + '/city.json'));

// --- finish: material and color are separate
const red = [168, 101, 79], green = [159, 174, 154], buff = [199, 173, 140], key = 42;
const f = o => Finish.resolve({ key, base: red, ...o });
assert.deepEqual(f({ base: green, material: 'Brick' }), { color: green, basis: 'illustrative paint' }, 'assessed brick must not repaint a painted shop');
assert.deepEqual(f({ base: buff, material: 'Brick' }).color, buff, 'buff brick stays buff');
assert.equal(f({ material: 'Stone' }).basis, 'material tone', 'red brick is not drawn on recorded stone');
assert.deepEqual(f({ base: [205, 196, 178], material: 'Stone' }).color, [205, 196, 178], 'a color that fits the material is left alone');
assert.deepEqual(f({ reviewed: [1, 2, 3], material: 'Brick', mode: 'colorful' }), { color: [1, 2, 3], basis: 'reviewed' });
assert.deepEqual(f({ observed: [4, 5, 6], reviewed: [1, 2, 3] }), { color: [4, 5, 6], basis: 'observed' });
assert.equal(f({ base: green, material: 'Brick', mode: 'minimal' }).basis, 'estimated finish'); assert.ok(!Finish.painted(f({ base: green, material: 'Brick', mode: 'minimal' }).color));
assert.deepEqual(f({ base: green, material: 'Wood Siding', mode: 'minimal' }).color, green, 'siding is normally painted, so Minimal keeps it');
for (const m of ['Brick', 'Common Brick', 'Brick/Siding', 'Face Brick']) assert.equal(Finish.family(m), 'brick'); assert.equal(Finish.family('Typical'), null); assert.equal(Finish.family('Concrete Block'), 'concrete');

// --- finish across the real city: no material may collapse to one color, and reviewed landmarks keep theirs
const by = {}, share = {}; let named = 0, reviewed = 0, places = 0, homes = 0;
for (const [ti, [x, y]] of city.tiles.entries()) {
  const e = evidence(x, y), d = JSON.parse(fs.readFileSync(`${root}/tiles/${x}_${y}.json`)), b = fs.readFileSync(`${root}/shape/${x}_${y}.bin`), n = d.b.length; homes += Object.keys(e.homes).length;
  for (const [i, [ssl, name, kind, color, material]] of Object.entries(e.places)) {
    const o = 8 + n * 6 + i * 4, base = [b[o + 1], b[o + 2], b[o + 3]]; places++; assert.equal(d.l[d.b[i][0]][0], ssl);
    if (!name && !color) assert.equal(b[o] & 15, kind, 'evidence must not change an unreviewed building class');
    if (name) named++; if (color) { reviewed++; assert.deepEqual(Finish.resolve({ base, material, reviewed: color, key: 1 }).color, color); continue; }
    for (const mode of ['minimal', 'standard', 'colorful']) { const r = Finish.resolve({ base, material, key: ti * 100000 + +i, mode, small: kind === 9 }); if (kind === 9 && material === 'Brick') { const q = share[mode] ??= [0, 0]; q[0]++; q[1] += r.basis === 'illustrative paint'; } if (mode === 'standard') (by[material] ??= new Set()).add(r.color.join()); }
  }
}
assert.equal(homes, 63351); assert.equal(places, 6707); assert.equal(named, 195); assert.equal(reviewed, 15);
for (const m of ['Brick', 'Brick Veneer', 'Stone', 'Concrete', 'Concrete Block', 'Stucco', 'Metal Siding']) assert.ok(by[m].size >= 5, m + ' has only ' + by[m].size + ' colors');
assert.equal(share.minimal[1], 0); assert.ok(share.colorful[1] > share.standard[1]);
console.log('Finish: colors per recorded material', Object.fromEntries(['Brick', 'Brick Veneer', 'Stone', 'Concrete', 'Stucco'].map(m => [m, by[m].size])), '| painted brick shops', Object.fromEntries(Object.entries(share).map(([k, v]) => [k, (100 * v[1] / v[0]).toFixed(0) + '%'])));

// --- zoning choices
const p = Plans.make(), a = p.assign([1, 2, 3], 'SIX'); assert.ok(a.area); p.look([1], 'row', 2); p.pick([2]);
const shot = p.snapshot(); const b2 = p.assign([1], 'RF-1'); assert.equal(p.of(1), b2); assert.deepEqual([...a.lots], [2, 3]); assert.equal(b2.looks.get(1).style, 'row', 'a design choice follows its lot'); assert.ok(!b2.area);
p.clear([2, 3]); assert.equal(p.list().length, 1); p.restore(JSON.parse(JSON.stringify(shot))); assert.equal(p.size, 3); assert.ok(p.of(1).area && p.of(2).picks.has(2) && p.of(1).looks.get(1).col === 2);
console.log('Zoning choices: passed');

// --- packs, and how many files the site has
// The first public host stopped at 512 files. GitHub Pages has no such limit. The street detail is one small file per square kilometer, read only when the camera is near, so it has its own limit. So do the fountain and statues (two files a place, read only when the camera is near).
let files = 0, squares = 0, spots = 0; (function walk(q) { for (const e of fs.readdirSync(q, { withFileTypes: true })) e.isDirectory() ? walk(q + '/' + e.name) : q.includes('street/detail') ? squares++ : q.endsWith('landmarks/sites') ? spots++ : files++; })(root);
assert.ok(squares <= 300, squares + ' files of street detail. More than one per square kilometer?');
assert.ok(spots <= 61, spots + ' files of fountains and statues. Thirty places is the most.');
assert.ok(files <= 500, files + ' files. Fewer files start faster.'); console.log(`Packs: ${city.tiles.length} tiles read, ${files} files in site, ${squares} of street detail and ${spots} of fountains and statues`);
