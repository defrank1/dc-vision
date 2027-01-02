// Checks the built changes: saved pictures, and shadows while walking and turning, against the live version's files.
//   node tools/stills/check.mjs <out folder> <save|walk>
import fs from 'node:fs'; import { execSync } from 'node:child_process'; import { open, ready } from './lib.mjs';
const [out, what] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const log = s => /GL Driver/.test(s) || console.log(s), ok = (name, v, extra = '') => console.log(v ? 'PASS' : 'FAIL', name, extra);
const png = (name, url) => fs.writeFileSync(`${out}/${name}.png`, Buffer.from(url.split(',')[1], 'base64'));
const SHOOT = async o => { const ren = rezone.ren, s = ren.getSize(new THREE.Vector2()), q = ren.getPixelRatio(), on = Contact.on, sizes = [], orig = ren.setSize.bind(ren); ren.setSize = (w, h, u) => { sizes.push(w); orig(w, h, u); }; const t0 = performance.now(), c = await Examples.shoot(o || {}); ren.setSize = orig; const t = ren.getSize(new THREE.Vector2());
  return { size: c && [c.width, c.height], drawnAt: Math.max(...sizes) /* setPixelRatio calls setSize too */, url: c && c.toDataURL(), back: s.x === t.x && s.y === t.y && q === ren.getPixelRatio(), contactKept: Contact.on === on, ms: Math.round(performance.now() - t0) }; };
if (what === 'save') {
  const { page, close } = await open('#example=chevy-chase&view=sidewalk', { log }); await ready(page, 'chevy-chase');
  let r = await page.evaluate(SHOOT, { credit: false }); png('new-save', r.url); ok('desktop: drawn at 3840, saved at 1920 by 1080', r.drawnAt === 3840 && r.size.join() === '1920,1080', `${r.ms} ms here`); ok('canvas and contact setting go back', r.back && r.contactKept);
  r = await page.evaluate(SHOOT); png('new-save-captioned', r.url); ok('with caption', r.size.join() === '1920,1080');
  await page.evaluate(() => Contact.set(false)); r = await page.evaluate(SHOOT); ok('contact shading off stays off', r.contactKept && await page.evaluate(() => Contact.on === false)); await page.evaluate(() => Contact.set(true));
  await page.evaluate(() => { const ren = rezone.ren, gl = ren.getContext(), orig = gl.getError.bind(gl); let calls = 0; gl.getError = () => { calls++; if (calls === 2) { gl.getError = orig; return 1285; } return orig(); }; });
  r = await page.evaluate(SHOOT); ok('when 4K fails, falls back to 1920 by 1080', r.size.join() === '1920,1080' && r.back && r.contactKept);
  // the button itself
  const dl = page.waitForEvent('download'); await page.click('#sexp [data-x=save], [data-x=save]'); const d = await dl; await page.waitForFunction(() => /Saved/.test(Examples.state.note)); ok('Save image button downloads', /\.png$/.test(d.suggestedFilename()), await page.evaluate(() => Examples.state.note));
  await page.evaluate(() => Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, get: () => 5 })); r = await page.evaluate(SHOOT); ok('large touch screen: drawn at 1920', r.drawnAt === 1920 && r.size.join() === '1920,1080' && r.back); await page.evaluate(() => { delete navigator.maxTouchPoints; });
  await page.setViewportSize({ width: 390, height: 780 }); await page.waitForTimeout(3000); await ready(page, 'chevy-chase'); r = await page.evaluate(SHOOT); ok('phone width: drawn at 1920 as before', r.drawnAt === 1920 && r.size.join() === '1920,1080' && r.back); await close();
}
if (what === 'walk') {
  const old = execSync('git show origin/main:site/near.js', { maxBuffer: 1e8 }).toString(), R = {};
  const MOVE = ({ kind, stops }) => {
    const { ren, scene, cam, N, V } = rezone, st = V.st, keep = { ...st }, orig = ren.render.bind(ren); let shadows = 0, frames = 0; const pics = [];
    ren.render = (s, c) => { orig(s, c); if (s === scene && !c.isPerspectiveCamera) shadows++; };
    const grab = () => { Contact.render(ren, scene, cam, V); return ren.domElement.toDataURL ? (() => { const a = document.createElement('canvas'); a.width = ren.domElement.width; a.height = ren.domElement.height; a.getContext('2d').drawImage(ren.domElement, 0, 0); return a.toDataURL(); })() : null; };
    rezone.place(); N.trees(true); N.changed(); N.maps();
    for (let i = 1; i <= 120; i++) { if (kind !== 'turn') { st.x += Math.sin(st.yaw) / 3; st.y += Math.cos(st.yaw) / 3; } if (kind !== 'walk') st.yaw += .03; rezone.place(); N.dome.position.copy(cam.position); const b = shadows; N.trees(); N.maps(0); if (shadows > b) frames++;
      if (stops.includes(i)) { const moving = grab(), n = shadows; N.changed(); N.maps(); const fresh = grab(); shadows = n; pics.push({ i, moving, fresh }); N.changed(); N.maps(); shadows = n; } }
    ren.render = orig; Object.assign(st, keep); return { frames, pics };
  };
  for (const id of ['chevy-chase', 'wisconsin-avenue']) for (const [v, patch] of [['live', { '/near.js': () => old }], ['new', {}]]) {
    const { page, close } = await open(`#example=${id}&view=sidewalk`, { patch, log }); await ready(page, id);
    for (const kind of ['walk', 'turn', 'both']) { await ready(page, id);
      // each stop starts from fresh shadows, so a stop measures at most the movement since the one before
      const r = await page.evaluate(MOVE, { kind, stops: [22, 47, 71, 95, 119] }); for (const p of r.pics) for (const k of ['moving', 'fresh']) png(`${id}-${v}-${kind}-${p.i}-${k}`, p[k]);
      R[`${id} ${v} ${kind}`] = r.frames; console.log(id, v, kind, 'shadow redraws in 120 pictures:', r.frames); fs.writeFileSync(`${out}/redraws.json`, JSON.stringify(R)); }
    await close();
  }
}
