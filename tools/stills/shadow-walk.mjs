// Experiment, in memory only (site/ is not changed): while walking, redraw shadows after 8 m instead of every 1 m the trees are re-listed.
// Counts the shadow redraws, and compares pictures along the walk with the same pictures drawn with fresh shadows.
//   node tools/stills/shadow-walk.mjs <out folder>
import fs from 'node:fs'; import { open, ready } from './lib.mjs';
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const FROM = 'TR.forEach((m, j) => { m.count = n[j]; m.instanceMatrix.needsUpdate = true; m.geometry.attributes.tint.needsUpdate = true; }); dirtySh = true;';
const TO = 'TR.forEach((m, j) => { m.count = n[j]; m.instanceMatrix.needsUpdate = true; m.geometry.attributes.tint.needsUpdate = true; }); if (force || !LO || !shTrees || Math.hypot(shTrees[0] - cx, shTrees[1] - cz) > 8) { dirtySh = true; shTrees = [cx, cz]; }';
const patch = { '/near.js': s => { if (!s.includes(FROM) || !s.includes('let yard = [], treeAt = null')) throw Error('near.js has changed'); return s.replace(FROM, TO).replace('let yard = [], treeAt = null', 'let shTrees = null, yard = [], treeAt = null'); } };
const WALK = ({ stops }) => {
  const { ren, scene, cam, N, V } = rezone, st = V.st, x0 = st.x, y0 = st.y, orig = ren.render.bind(ren); let shadows = 0, frames = 0; const pics = [];
  ren.render = (s, c) => { orig(s, c); if (s === scene && !c.isPerspectiveCamera) shadows++; };
  const grab = () => { Contact.render(ren, scene, cam, V); const a = document.createElement('canvas'); a.width = ren.domElement.width; a.height = ren.domElement.height; a.getContext('2d').drawImage(ren.domElement, 0, 0); return a.toDataURL('image/png'); };
  N.changed(); N.maps();
  for (let i = 1; i <= 120; i++) { st.x += Math.sin(st.yaw) / 3; st.y += Math.cos(st.yaw) / 3; rezone.place(); N.dome.position.copy(cam.position); const before = shadows; N.trees(); N.maps(0); if (shadows > before) frames++;
    if (stops.includes(i)) { const moving = grab(), n = shadows; N.changed(); N.maps(); const fresh = grab(); shadows = n; pics.push({ i, moving, fresh }); } }
  ren.render = orig; st.x = x0; st.y = y0; return { shadowFrames: frames, pics };
};
const R = {};
for (const [name, id] of [['villa', 'chevy-chase'], ['wave', 'wisconsin-avenue']]) for (const variant of ['now', 'trial']) {
  const { page, close } = await open(`#example=${id}&view=sidewalk`, { width: 1280, height: 720, patch: variant === 'trial' ? patch : {} }); await ready(page, id);
  const r = await page.evaluate(WALK, { stops: [22, 47, 71, 95, 119] });
  for (const p of r.pics) for (const k of ['moving', 'fresh']) fs.writeFileSync(`${out}/${name}-${variant}-${p.i}-${k}.png`, Buffer.from(p[k].split(',')[1], 'base64'));
  R[`${name} ${variant}`] = { frames: 120, shadowFrames: r.shadowFrames }; console.log(name, variant, r.shadowFrames); fs.writeFileSync(`${out}/walk.json`, JSON.stringify(R)); await close();
}
