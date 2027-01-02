// Still-photograph comparison: node tools/stills/capture.mjs <out folder> <job>...   job = example:view[:golden][:pair]
// Variants, all 1920x1080 with the example's own camera: A the current save, B 4 samples, C drawn at 3840x2160 and reduced, D 16 samples.
import fs from 'node:fs'; import { open, ready } from './lib.mjs';
const [out, ...jobs] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const t0 = Date.now(), log = s => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(5) + 's ' + s);

// Runs in the page. Examples.shoot does all the setting up and putting back; only its one drawing call is replaced.
async function capture({ size, grid }) {
  const C = Contact, orig = C.render; let result = null, times = null, failed = null;
  const dec = new Float32Array(256); for (let i = 0; i < 256; i++) { const c = i / 255; dec[i] = c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }
  const enc = v => 255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055);
  C.render = function (ren, scene, cam, V) {
    const cv = ren.domElement, w = cv.width, h = cv.height, gl = ren.getContext(), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true });
    const sum = new Float32Array(w * h * 3), P = cam.projectionMatrix.clone(), I = cam.projectionMatrixInverse.clone(); times = { draw: 0, read: 0 };
    try {
      for (let j = 0; j < grid; j++) for (let i = 0; i < grid; i++) {
        const e = cam.projectionMatrix.copy(P).elements; if (grid > 1) { e[8] += 2 * ((i + .5) / grid - .5) / w; e[9] += 2 * ((j + .5) / grid - .5) / h; } cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
        let t = performance.now(); orig.call(C, ren, scene, cam, V); gl.finish(); x.drawImage(cv, 0, 0); times.draw += performance.now() - t;
        t = performance.now(); const a = x.getImageData(0, 0, w, h).data; for (let p = 0, q = 0; p < a.length; p += 4, q += 3) { sum[q] += dec[a[p]]; sum[q + 1] += dec[a[p + 1]]; sum[q + 2] += dec[a[p + 2]]; } times.read += performance.now() - t;
        if (gl.isContextLost()) throw Error('context lost');
      }
    } catch (e) { failed = String(e); throw e; } finally { cam.projectionMatrix.copy(P); cam.projectionMatrixInverse.copy(I); }
    const W = 1920, H = 1080, k = w / W; if (k !== 1 && k !== 2) throw Error('size ' + w);
    const o = document.createElement('canvas'); o.width = W; o.height = H; const ox = o.getContext('2d'), im = ox.createImageData(W, H), n = grid * grid * k * k;
    for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) for (let ch = 0; ch < 3; ch++) { let s = 0; for (let dy = 0; dy < k; dy++) for (let dx = 0; dx < k; dx++) s += sum[((y * k + dy) * w + X * k + dx) * 3 + ch]; const q = (y * W + X) * 4; im.data[q + ch] = Math.round(enc(s / n)); im.data[q + 3] = 255; }
    ox.putImageData(im, 0, 0); result = o;
  };
  const t = performance.now(); let shot; try { shot = await Examples.shoot({ size, credit: false }); } finally { C.render = orig; }
  if (!shot || !result) throw Error('no picture ' + failed);
  return { png: result.toDataURL('image/png'), ms: Math.round(performance.now() - t), draw: Math.round(times.draw), read: Math.round(times.read), buffer: size, contactOn: C.on };
}
const VARIANTS = { A: { size: [1920, 1080], grid: 1 }, B: { size: [1920, 1080], grid: 2 }, C: { size: [3840, 2160], grid: 1 }, D: { size: [1920, 1080], grid: 4 } };
const info = fs.existsSync(`${out}/info.json`) ? JSON.parse(fs.readFileSync(`${out}/info.json`)) : {};
for (const job of jobs) {
  const [id, view, ...flags] = job.split(':'), golden = flags.includes('golden'), name = `${id}-${view}${golden ? '-golden' : ''}`;
  const { page, close } = await open(`#example=${id}${view === 'sidewalk' ? '&view=sidewalk' : ''}`, { log });
  await ready(page, id); log(name + ' ready');
  if (golden) { await page.evaluate(() => { Look.state.preset = 'golden'; Look.apply(); rezone.redraw(); }); await page.waitForTimeout(8000); await ready(page, id); log(name + ' golden light ready'); }
  const save = async (v, which) => { const r = await page.evaluate(capture, VARIANTS[v]); fs.writeFileSync(`${out}/${name}-${which || v}.png`, Buffer.from(r.png.split(',')[1], 'base64')); delete r.png; info[`${name}-${which || v}`] = r; fs.writeFileSync(`${out}/info.json`, JSON.stringify(info, null, 1)); log(`${name} ${which || v} ${JSON.stringify(r)}`); };
  await save('A', 'A0');   // the first picture settles anything still arriving; A is taken again and compared with it
  const list = (flags.find(f => f.startsWith('v=')) || 'v=ABCD').slice(2);
  for (const v of list) await save(v);
  if (flags.includes('pair')) { await page.evaluate(() => Examples.show(true)); await page.waitForTimeout(3000); await ready(page, id); for (const v of list) await save(v, v + '-today'); }
  info[name + '-state'] = await page.evaluate(() => ({ state: Examples.state, probe: window.Probe && { on: Probe.on, made: Probe.made, error: Probe.error }, light: Look.state.preset })); fs.writeFileSync(`${out}/info.json`, JSON.stringify(info, null, 1));
  await close();
}
