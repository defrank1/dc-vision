// Only in the hosted preview: a test, not part of the map. "Check freezes" runs the map's own one-minute check twice on this device.
// First as the map works now: at the start of a move the whole canvas changes size. Then "steady": the canvas keeps its size and only the 3D picture
// inside it is drawn smaller, then stretched. Steady is on only while this test runs. Nothing is sent anywhere.
(root => {
  const T = root.THREE, st = root.Steady = { on: false, log: [], result: null, running: false }; let ready = false, box = null;
  function hook() {
    if (ready) return; ready = true; const { ren, Motion: M } = root.rezone, use = M.use, ratio = Object.getOwnPropertyDescriptor(M, 'ratio').value, buf = ren.getDrawingBufferSize.bind(ren);
    const small = () => { const f = root.rezone.full; if (!M.level) return f; const k = Math.min(1, Math.sqrt(M.SIZE[M.level] / Math.max(1, f[0] * f[1]))); return f.map(v => Math.floor(v * k)); };
    st.size = () => st.on ? small() : [ren.domElement.width, ren.domElement.height];
    M.ratio = () => { if (!st.on) return ratio.call(M); const l = M.level; M.level = 0; const r = ratio.call(M); M.level = l; return r; };
    M.use = (level, now) => { const was = M.level; if (!st.on) use.call(M, level, now); else if (was !== level) { M.level = level; M.at = now; M.changes++; M.skip = true; root.rezone.redraw(); } if (was !== level) st.log.push([performance.now(), was, level]); };
    ren.getDrawingBufferSize = v => { if (!st.on) return buf(v); const s = small(); return v.set(s[0], s[1]); };   // what the contact shading and the road markings size themselves by
  }
  // One run: every picture's gap while moving, and for each long one, how long before its end the size last changed.
  async function run(on, o) {
    hook(); const { Motion: M } = root.rezone; M.level && M.use(0, performance.now()); st.on = on; root.rezone.fit(); st.log = []; const long = []; let last = performance.now(), go = true;
    const f = n => { if (n - last > 150) { const c = st.log.filter(e => e[0] <= n && e[0] >= last - 350).pop(); long.push([Math.round(n - last), c ? `${c[1]} to ${c[2]}` : '']); } last = n; if (go) requestAnimationFrame(f); }; requestAnimationFrame(f);
    try { const r = await root.Compare.pan(o); return { valid: r && r.valid, reason: r && r.reason, passes: (r && r.passes || []).filter(p => p.kind === 'on').map(p => p.moving.map(v => Math.round(v * 10) / 10)), long, sizes: st.log.length, deepest: Math.max(0, ...st.log.map(e => e[2])), gpu: r && r.gpu }; }
    finally { go = false; M.level && M.use(0, performance.now()); st.on = false; root.rezone.fit(); }
  }
  const mid = (a, k) => a.length ? a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * k))] : NaN;
  const line = (n, r) => { const a = r.passes.flat(); return `${n}: ${r.valid ? '' : 'NOT VALID, ' + r.reason + '. '}median ${mid(a, .5)} ms, p95 ${mid(a, .95)}, worst ${Math.max(0, ...a)}, ${a.filter(v => v > 250).length} freezes over 250 ms, ${a.filter(v => v > 150).length} over 150 ms, ${a.length} pictures. Pauses over 150 ms at any time: ${r.long.length}, of which at a size change: ${r.long.filter(l => l[1]).length}. Size changes: ${r.sizes}, smallest step ${r.deepest}`; };
  function text() { const r = st.result; return ['DC Vision freeze check', `${r.gpu}, ${r.full.join(' x ')} pixels`, line('As now', r.now), line('Steady canvas', r.steady), line('As now, again', r.again), navigator.userAgent].join('\n'); }
  function show(html) { if (!box) { box = document.createElement('section'); box.setAttribute('aria-label', 'Check freezes'); box.style.cssText = 'position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:#0006;font:16px/1.45 system-ui,sans-serif'; document.body.append(box); } box.hidden = !html; box.style.display = html ? 'grid' : 'none'; box.innerHTML = html ? `<div style="background:#fff;color:#1b1b1b;border-radius:12px;padding:20px;max-width:min(620px,92vw);max-height:86vh;overflow:auto">${html}</div>` : ''; }
  const B = (a, t) => `<button type="button" data-a="${a}" style="font:inherit;min-height:44px;padding:8px 16px;margin:8px 8px 0 0">${t}</button>`;
  st.hook = hook; st.open = () => { show(`<h2 style="margin:0 0 8px">Check freezes</h2><p>This moves over Petworth by itself, three times, for about four minutes in all. It compares how the map changes sharpness now with a steadier way.</p><p>Leave this page in front and don't touch it until the results appear.</p>${B('go', 'Start')}${B('close', 'Close')}`); };
  st.go = async o => {
    if (st.running) return; st.running = true; show(''); st.result = null;
    try { const fails = []; const r = { full: root.rezone.full }; for (const [k, on] of [['now', false], ['steady', true], ['again', false]]) { r[k] = await run(on, o); if (!r[k].passes.length) { fails.push(r[k].reason || 'it could not start'); break; } } r.gpu = r.now && r.now.gpu;
      if (fails.length) show(`<h2>The check did not finish</h2><p></p>${B('go', 'Try again')}${B('close', 'Close')}`), box.querySelector('p').textContent = fails[0]; else { st.result = r; show(`<h2 style="margin:0 0 8px">Freeze check</h2><textarea readonly rows="12" aria-label="Result" style="width:100%;font:13px/1.4 ui-monospace,monospace"></textarea>${B('copy', 'Copy result')}${B('close', 'Close')}<p role="status"></p>`); box.querySelector('textarea').value = text(); } }
    catch (e) { console.error('Freeze check', e); show(`<h2>The check did not finish</h2><p></p>${B('close', 'Close')}`); box.querySelector('p').textContent = String(e.message || e); } finally { st.running = false; }
  };
  document.addEventListener('click', async e => { const b = e.target.closest && e.target.closest('[data-a]'); if (!b || !box || !box.contains(b)) return; const a = b.dataset.a; if (a === 'close') show(''); else if (a === 'go') st.go(); else if (a === 'copy') { const t = box.querySelector('textarea'), s = box.querySelector('[role=status]'); try { await navigator.clipboard.writeText(t.value); s.textContent = 'Copied. Paste it into the chat.'; } catch (x) { t.select(); s.textContent = 'Press Command-C to copy.'; } } });
  // A second button inside "Check speed", and #freezes at the end of the address.
  const S = root.Speed; if (S) { const open = S.open; S.open = () => { open(); const d = document.querySelector('#spd > div'); if (d && !d.querySelector('[data-freeze]')) { const b = document.createElement('button'); b.type = 'button'; b.dataset.freeze = 1; b.textContent = 'Check freezes only'; b.onclick = () => { const c = document.querySelector('#spd [data-a=close]'); if (c) c.click(); st.open(); }; d.append(b); } }; }
  const look = async () => { if (location.hash !== '#freezes') return; for (let i = 0; i < 1200 && !(root.Review && root.Review.ready); i++) await new Promise(r => setTimeout(r, 100)); st.open(); }; addEventListener('hashchange', look); look();
})(window);
