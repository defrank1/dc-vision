// Fountains, statues and squares for this map, from the MIT-licensed models of Open DC (https://github.com/gregmiller00/open-dc).
//   node tools/opendc/sites.mjs OPENDC [id ...]
// OPENDC: a downloaded copy with its npm packages three, earcut and esbuild. Reads only its code: landmarks/*.mjs, src/kit, src/core. None of its data files.
// Writes site/landmarks/sites/ID.bin (two simpler levels), ID-near.bin (full detail and inscriptions), both gzip, and index.json. What each place replaces here, and what is changed, is in sites.json beside this file.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import zlib from 'node:zlib'; import { createRequire } from 'node:module'; import { execFileSync } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';
const [src_, ...only] = process.argv.slice(2), src = path.resolve(src_), here = path.dirname(fileURLToPath(import.meta.url)), OUT = path.resolve(here, '../../site/landmarks/sites'), LIST = JSON.parse(fs.readFileSync(here + '/sites.json')), { build } = createRequire(src + '/package.json')('esbuild');
const commit = execFileSync('git', ['-C', src, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(); fs.mkdirSync(OUT, { recursive: true });
// kinds the page's material knows: 0 stone and paint, 1 metal, 2 water, 3 wood, 4 lamp, 5 leaves, 6 gold
const KIND = { bronze: 1, copper: 1, seam: 1, glass: 1, iron: 1, castiron: 1, water: 2, wood: 3, emissive: 4, grass: 5, hedge: 5, flowers: 5, mulch: 5, gold: 6 };
// Their ground follows the survey and ours is flat: the heights around a site become one level, by replacing its tables with their mean.
function flatten(s, c, file) { for (const [f, from, to] of c.patch || []) { if (f !== file) continue; if (s.split(from).length !== 2) throw Error(c.id + ': the model has changed, not found once: ' + from); s = s.replace(from, () => to); } return s; }
async function model(c) {
  const f = path.join(os.tmpdir(), `site-${c.id}-${process.pid}.mjs`), L = src + '/landmarks/';
  await build({ stdin: { contents: `export * from ${JSON.stringify(L + c.id + '.mjs')};export {Kit} from ${JSON.stringify(src + '/src/kit/kit.mjs')};export {MAT} from ${JSON.stringify(src + '/src/core/surfaces.glsl.js')};export {ll} from ${JSON.stringify(src + '/src/core/frame.js')};`, resolveDir: src }, bundle: true, format: 'esm', platform: 'node', outfile: f, logLevel: 'error',
    plugins: [{ name: 'flat', setup(b) { b.onLoad({ filter: /landmarks\/\w+\.mjs$/ }, a => ({ contents: flatten(fs.readFileSync(a.path, 'utf8'), c, path.basename(a.path)), loader: 'js', resolveDir: L })); } }] });
  const m = await import(pathToFileURL(f).href); fs.unlinkSync(f); return m;
}
const SPRAY = [233, 242, 244];   // falling water: thin threads, drawn last and left out of the shadows, which would only speckle
// Open DC hangs its flags while the page runs. Here each is a still one: a fly of 1.9 times the hoist, 13 stripes and a canton, standing out in a light wind. No stars: they would be 10 cm.
function cloth(k) {
  for (const [x, y, z, w] of k.flags) { const h = w / 1.9, nx = k.lod ? 6 : 20, ny = k.lod > 1 ? 1 : 13, at = (i, j) => { const u = i / nx, v = j / ny; return [x + .06 + u * w * .94, y - v * h - u * u * h * .16 + .02 * Math.sin(u * 9) * u, z + Math.sin(u * 7.5 + v * .8) * .11 * w / 2.4 * Math.min(1, u * 3)]; };
    k.glow(0).solid(false); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { k.mat('paint', ny === 1 ? '#b9868a' : i / nx < .4 && j < 7 ? '#2f3b63' : j % 2 ? '#e9e6df' : '#a8323c'); k.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)); } }
}
function level(k, up, names, unit) {
  const map = new Map(), P = [], N = [], C = [], I = [], W = []; let cut = 0;
  for (let t = 0; t < k.S.length; t++) {
    const o = t * 9; if (Math.max(k.P[o + 1], k.P[o + 4], k.P[o + 7]) + up < .02) { cut++; continue; }   // wholly under our ground
    const q = []; for (let j = 0; j < 3; j++) { const v = t * 3 + j, p = [0, 1, 2].map(i => Math.round((k.P[v * 3 + i] + (i === 1 ? up : 0)) / unit)), n = [0, 1, 2].map(i => Math.round(k.N[v * 3 + i] * 127)), c = [...k.C.slice(v * 4, v * 4 + 3), (KIND[names[k.C[v * 4 + 3]]] || 0) * 16 + Math.round(k.X[v * 4] / 255 * 15)], key = p.join() + '|' + n.map(a => a >> 2).join() + '|' + c.join(); let i = map.get(key); if (i === undefined) { i = map.size; map.set(key, i); P.push(...p); N.push(...n); C.push(...c); } q.push(i); }
    if (q[0] !== q[1] && q[1] !== q[2] && q[0] !== q[2]) (SPRAY.every((v, i) => v === k.C[t * 12 + i]) ? W : I).push(...q);
  }
  const dry = I.length; for (const v of W) I.push(v);
  const n = P.length / 3; return { n, cut, dry, P: Int16Array.from(P), N: Int8Array.from(N), C: Uint8Array.from(C), I: n > 65535 ? Uint32Array.from(I) : Uint16Array.from(I) };
}
function pack(name, head, V) {
  const bufs = []; let o = 0; head.levels = [];
  for (const v of V) { const e = { dry: v.dry }; for (const n of ['P', 'N', 'C', 'I']) { const a = v[n], b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = Buffer.alloc((4 - b.length % 4) % 4); e[n] = [a.constructor.name, o, a.length]; bufs.push(b, pad); o += b.length + pad.length; } head.levels.push(e); }
  let j = Buffer.from(JSON.stringify(head)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]); const L = Buffer.alloc(4); L.writeUInt32LE(j.length); const gz = zlib.gzipSync(Buffer.concat([L, j, ...bufs]), { level: 9 }); gz[9] = 255; fs.writeFileSync(`${OUT}/${name}.bin`, gz); return Math.round(gz.length / 1024);
}
const was = fs.existsSync(OUT + '/index.json') ? JSON.parse(fs.readFileSync(OUT + '/index.json')) : { sites: [] }, kept = new Map(was.sites.map(s => [s.id, s]));
for (const c of LIST.sites) {
  if (only.length && !only.includes(c.id)) continue;
  const m = await model(c), M = m.meta, [x, z] = M.x !== undefined ? [M.x, M.z] : m.ll(M.lon, M.lat), names = Object.fromEntries(Object.entries(m.MAT).map(a => a.reverse())), up = c.up, K = [];
  for (const lod of [0, 1, 2]) { const k = new m.Kit({ lod }); k.glow(M.glow ?? 0); await m.build(k); cloth(k); K.push(k); }
  let ext = 1, r = 0, h = 0; for (const k of K) for (let i = 0; i < k.P.length; i++) { ext = Math.max(ext, Math.abs(k.P[i]) + 1); if (i % 3 === 0) r = Math.max(r, Math.hypot(k.P[i], k.P[i + 2])); if (i % 3 === 1) h = Math.max(h, k.P[i] + up); }
  const unit = ext / 32700, V = K.map(k => level(k, up, names, unit)), texts = K[0].texts.map(t => { const a = t.m.slice(); a[13] += up; return { s: t.s, z: t.z, c: t.c, f: t.f, w: t.w, sp: t.sp, m: a.map(v => +v.toFixed(4)) }; });
  const kb = [pack(c.id, { unit }, V.slice(1)), pack(c.id + '-near', { unit, texts }, V.slice(0, 1))];
  const E = +(396943 + x).toFixed(2), Nn = +(135739 - z).toFixed(2); kept.set(c.id, { id: c.id, name: M.name, at: [E, Nn], front: M.front || 0, r: +r.toFixed(1), h: +h.toFixed(1), near: M.lod ? M.lod[0] : 60, hide: c.hide || [], ...(c.drops ? { drops: c.drops } : {}), ...(c.notree ? { notree: c.notree } : {}) });
  console.log(c.id, 'triangles', V.map(v => v.I.length / 3).join('/'), 'under ground', V[0].cut, 'letters', texts.length, 'KB far, near', kb.join(', '), 'flags', K[0].flags.length, 'panes', K[0].panes.length);
}
fs.writeFileSync(OUT + '/index.json', JSON.stringify({ source: 'https://github.com/gregmiller00/open-dc', commit, license: 'MIT, see ../NOTICE-open-dc.txt', sites: LIST.sites.map(c => kept.get(c.id)).filter(Boolean) }, null, 1));
