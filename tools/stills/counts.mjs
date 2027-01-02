// What one drawing is made of: triangles and draw calls, which do not depend on the computer. Times from this machine are not a Mac's and are not reported.
//   node tools/stills/counts.mjs <out.json>
import fs from 'node:fs'; import { open, ready } from './lib.mjs';
const out = process.argv[2], R = {}, log = s => /GL Driver/.test(s) || console.log(s);

// Records every render call of the map for one function.
const INSTALL = () => {
  const ren = rezone.ren, orig = ren.render.bind(ren); window.__log = null;
  ren.render = (s, c) => { orig(s, c); if (window.__log && s === rezone.scene) window.__log.push({ pass: c.isPerspectiveCamera ? 'picture' : 'shadow', tris: ren.info.render.triangles, calls: ren.info.render.calls, over: s.overrideMaterial ? 1 : 0 }); };
};
// One full picture with shadows redrawn, then the same picture split by what is in it.
const ONE = () => {
  const { ren, scene, cam, N, V } = rezone, T = THREE; rezone.place(); N.dome.position.copy(cam.position); N.trees(true); N.changed(); window.__log = []; const auto = ren.info.autoReset; ren.info.autoReset = true; N.maps(); Contact.render(ren, scene, cam, V); const passes = window.__log; window.__log = null; ren.info.autoReset = auto;
  cam.updateMatrixWorld(); const F = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)), nb = new Set(); rezone.nb.traverse(q => nb.add(q));
  const kinds = {}; scene.traverseVisible(q => { if (!q.isMesh || !q.layers.test(cam.layers)) return; const g = q.geometry; if (q.frustumCulled && !F.intersectsObject(q)) return; const n = g.index ? g.index.count : g.attributes.position.count, drawn = Math.min(n, g.drawRange.count === Infinity ? n : g.drawRange.count), inst = q.isInstancedMesh ? q.count : g.isInstancedBufferGeometry ? g.instanceCount : 1; if (!inst) return;
    const k = nb.has(q) ? 'proposed buildings' : q.isInstancedMesh ? 'trees and other repeats' : q.name === 'detail' ? 'street detail' : g.attributes.position.count > 0 && q.parent !== scene ? 'today\'s buildings and ground' : 'near houses, streets and the rest'; const e = kinds[k] || (kinds[k] = { tris: 0, meshes: 0, alwaysDrawn: 0 }); e.tris += Math.round(drawn / 3 * inst); e.meshes++; if (!q.frustumCulled) e.alwaysDrawn++; });
  const groups = rezone.nb.children.map(c => c.children.map(m => ({ culled: m.frustumCulled, tris: (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3 | 0, inView: !m.frustumCulled || F.intersectsObject(m) }))).flat();
  return { passes, kinds, proposed: { meshes: groups.length, alwaysDrawn: groups.filter(g => !g.culled).length, tris: groups.reduce((a, g) => a + g.tris, 0), trisInView: groups.filter(g => g.inView).reduce((a, g) => a + g.tris, 0) }, canvas: [ren.domElement.width, ren.domElement.height], mode: document.body.classList.contains('simple') ? 'Simple' : 'Advanced' };
};
// Walk forward 40 m in 120 steps of a third of a meter (9 m/s at 30 pictures a second, the map's walking speed), running the same two calls the map's frame runs.
const WALK = () => {
  const { ren, scene, cam, N, V } = rezone, st = V.st; let shadowFrames = 0, shadowTris = 0, shadowPasses = 0, picTris = 0; const auto = ren.info.autoReset; ren.info.autoReset = true; const x0 = st.x, y0 = st.y;
  for (let i = 0; i < 120; i++) { st.x += Math.sin(st.yaw) / 3; st.y += Math.cos(st.yaw) / 3; rezone.place(); N.dome.position.copy(cam.position); window.__log = []; N.trees(); N.maps(0); Contact.render(ren, scene, cam, V); const s = window.__log.filter(p => p.pass === 'shadow'); if (s.length) { shadowFrames++; shadowPasses += s.length; shadowTris += s.reduce((a, p) => a + p.tris, 0); } picTris += window.__log.filter(p => p.pass === 'picture').reduce((a, p) => a + p.tris, 0); window.__log = null; }
  st.x = x0; st.y = y0; ren.info.autoReset = auto; return { frames: 120, shadowFrames, shadowPassesPerRedraw: shadowPasses / Math.max(1, shadowFrames), shadowTrisPerRedraw: Math.round(shadowTris / Math.max(1, shadowFrames)), pictureTrisPerFrame: Math.round(picTris / 120) };
};
const save = () => fs.writeFileSync(out, JSON.stringify(R, null, 1));
if (process.argv[3] !== 'petworth') for (const [name, hash] of [['garden villa', '#example=chevy-chase&view=sidewalk'], ['the wave', '#example=wisconsin-avenue&view=sidewalk']]) {
  const { page, close } = await open(hash, { width: 1920, height: 1080, log }); await ready(page, name === 'the wave' ? 'wisconsin-avenue' : 'chevy-chase'); await page.evaluate(INSTALL);
  R[name] = { view: await page.evaluate(ONE), walk: await page.evaluate(WALK) }; save(); console.log(name, JSON.stringify(R[name])); await close();
}
else Object.assign(R, JSON.parse(fs.readFileSync(out)));
// Petworth at the Large scale, the scene of the real Mac measurement.
{ const { page, close } = await open('', { width: 1920, height: 1080, log }); await page.waitForSelector('[data-station]', { state: 'attached' });
  await page.evaluate(() => document.querySelector('[data-station="Georgia Ave-Petworth"]').click()); await page.waitForTimeout(1500); await page.evaluate(() => document.querySelector('[data-type=large]').click()); await page.waitForFunction(() => !document.getElementById('sshow').disabled); await page.evaluate(() => document.getElementById('sshow').click()); await page.waitForFunction(() => rezone.simple.state.result);
  const rest = async () => { for (let i = 0; i < 18; i++) { const q = await page.evaluate(() => { const m = rezone.simpleMap.count(); return { ...m, sites: rezone.sites.size, engine: rezone.simple.busy(), map: rezone.simpleMap.busy(), near: rezone.N.busy() }; }); console.log('waiting', JSON.stringify(q)); if (q.sites > 0 && !q.engine && !q.map && !q.near) return; await page.evaluate(() => rezone.redraw()); await page.waitForTimeout(10000); } console.log('NOT SETTLED'); };
  const unused = () => page.waitForFunction(() => { const m = rezone.simpleMap.count(); return rezone.sites.size > 0 && !rezone.simple.busy() && !rezone.simpleMap.busy() && !rezone.N.busy() && !rezone.moving && m.waiting === 0; }, null, { polling: 1000 });
  await page.waitForTimeout(8000); await page.evaluate(INSTALL);
  await page.evaluate(() => { Object.assign(rezone.V, { d: 620, pitch: .62, st: null }); rezone.redraw(); }); await page.waitForTimeout(15000); await rest();
  R['petworth large, from above'] = { view: await page.evaluate(ONE), result: await page.evaluate(() => rezone.simpleMap.count()) }; save(); console.log(JSON.stringify(R['petworth large, from above']));
  await page.evaluate(() => { const V = rezone.V; V.st = { x: V.x, y: V.y, yaw: V.yaw, pitch: 0, eye: 1.7, fov: 62, near: .3 }; rezone.redraw(); }); await page.waitForTimeout(20000); await rest();
  R['petworth large, street level'] = { view: await page.evaluate(ONE), walk: await page.evaluate(WALK) }; save(); console.log(JSON.stringify(R['petworth large, street level'])); await close(); }
