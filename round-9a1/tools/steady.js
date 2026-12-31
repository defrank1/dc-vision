// Only in the hosted preview: a test, not part of the map. "Check freezes" runs the map's own one-minute check three times on this device:
// with the fix, the old way (the whole canvas changes size at the start of a move), and with the fix again. Nothing is sent anywhere.
(root => {
  const st = root.Steady = { on: false, log: [], result: null, running: false }; let ready = false, box = null;
  function hook() {
    if (ready) return; ready = true; const M = root.rezone.Motion, use = M.use;
    st.size = () => root.rezone.drawn;
    M.use = (level, now) => { const was = M.level; use.call(M, level, now); if (was !== level) st.log.push([performance.now(), was, level]); };
  }
  // One run: every picture's gap while moving, and for each long one, how long before its end the size last changed.
  async function run(on, o) {
    hook(); const { Motion: M } = root.rezone; M.level && M.use(0, performance.now()); st.on = on; M.steady = on; root.rezone.fit(); st.log = []; const long = []; let last = performance.now(), go = true;
    const f = n => { if (n - last > 150) { const c = st.log.filter(e => e[0] <= n && e[0] >= last - 350).pop(); long.push([Math.round(n - last), c ? `${c[1]} to ${c[2]}` : '']); } last = n; if (go) requestAnimationFrame(f); }; requestAnimationFrame(f);
    try { const r = await root.Compare.pan(o); return { valid: r && r.valid, reason: r && r.reason, passes: (r && r.passes || []).filter(p => p.kind === 'on').map(p => p.moving.map(v => Math.round(v * 10) / 10)), long, sizes: st.log.length, deepest: Math.max(0, ...st.log.map(e => e[2])), gpu: r && r.gpu }; }
    finally { go = false; M.level && M.use(0, performance.now()); st.on = false; M.steady = true; root.rezone.fit(); }
  }
  // What one small picture costs, both ways, taken in turns so that a busy computer slows both alike. Waiting for the graphics chip each time gives real milliseconds, not steps of the screen's refresh.
  async function cost() {
    const R = root.rezone, M = R.Motion, gl = R.ren.getContext(), px = new Uint8Array(4), out = { fix: [], old: [] }, hold = M.hold, no = R.noAuto; M.hold = true; R.noAuto = true; const drain = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    for (let q = 0, t = performance.now(); q < 8 && performance.now() - t < (st.settle || 25000);) { await new Promise(n => setTimeout(n, 250)); q = R.N.busy() || root.Street.busy() || R.simple.busy() ? 0 : q + 1; }   // the map was just put back: let it finish loading
    try { for (let k = 0; k < (st.rounds || 6); k++) for (const w of k % 2 ? ['old', 'fix'] : ['fix', 'old']) { M.level && M.use(0, performance.now()); M.steady = w === 'fix'; R.fit(); M.use(3, performance.now()); for (let i = 0; i < 9; i++) { await new Promise(requestAnimationFrame); M.level !== 3 && M.use(3, performance.now()); drain(); const t = performance.now(); R.place(); root.Contact.render(R.ren, R.scene, R.cam, R.V); drain(); if (i > 2) out[w].push(performance.now() - t); } } }
    finally { M.level && M.use(0, performance.now()); M.steady = true; M.hold = hold; R.noAuto = no; R.fit(); } return out;
  }
  const mid = (a, k) => a.length ? a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * k))] : NaN;
  const line = (n, r) => { const a = r.passes.flat(); return `${n}: ${r.valid ? '' : 'NOT VALID, ' + r.reason + '. '}median ${mid(a, .5)} ms, p95 ${mid(a, .95)}, worst ${Math.max(0, ...a)}, ${a.filter(v => v > 250).length} freezes over 250 ms, ${a.filter(v => v > 150).length} over 150 ms, ${a.length} pictures. Pauses over 150 ms at any time: ${r.long.length}, of which at a size change: ${r.long.filter(l => l[1]).length}. Size changes: ${r.sizes}, smallest step ${r.deepest}`; };
  function text() { const r = st.result; return ['DC Vision freeze check 3, with the lighter fix', `${r.gpu}, ${r.full.join(' x ')} pixels`, line('With the fix', r.now), line('Old way', r.steady), line('With the fix, again', r.again), `One small picture: with the fix ${mid(r.cost.fix, .5).toFixed(1)} ms (middle half ${mid(r.cost.fix, .25).toFixed(1)} to ${mid(r.cost.fix, .75).toFixed(1)}), old way ${mid(r.cost.old, .5).toFixed(1)} ms (${mid(r.cost.old, .25).toFixed(1)} to ${mid(r.cost.old, .75).toFixed(1)}), canvas smoothing ${root.rezone.ren.getContext().getContextAttributes().antialias ? 'on' : 'off'}`, navigator.userAgent].join('\n'); }
  function show(html) { if (!box) { box = document.createElement('section'); box.setAttribute('aria-label', 'Check freezes'); box.style.cssText = 'position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:#0006;font:16px/1.45 system-ui,sans-serif'; document.body.append(box); } box.hidden = !html; box.style.display = html ? 'grid' : 'none'; box.innerHTML = html ? `<div style="background:#fff;color:#1b1b1b;border-radius:12px;padding:20px;max-width:min(620px,92vw);max-height:86vh;overflow:auto">${html}</div>` : ''; }
  const B = (a, t) => `<button type="button" data-a="${a}" style="font:inherit;min-height:44px;padding:8px 16px;margin:8px 8px 0 0">${t}</button>`;
  st.hook = hook; st.open = () => { show(`<h2 style="margin:0 0 8px">Check freezes</h2><p>This moves over Petworth by itself, three times, for about four minutes in all. It compares the fix with the old way of changing sharpness.</p><p>Leave this page in front and don't touch it until the results appear.</p>${B('go', 'Start')}${B('close', 'Close')}`); };
  st.go = async o => {
    if (st.running) return; st.running = true; show(''); st.result = null;
    try { const fails = []; const r = { full: root.rezone.full }; for (const [k, on] of [['now', true], ['steady', false], ['again', true]]) { r[k] = await run(on, o); if (!r[k].passes.length) { fails.push(r[k].reason || 'it could not start'); break; } } r.gpu = r.now && r.now.gpu; if (!fails.length) r.cost = await cost();
      if (fails.length) show(`<h2>The check did not finish</h2><p></p>${B('go', 'Try again')}${B('close', 'Close')}`), box.querySelector('p').textContent = fails[0]; else { st.result = r; show(`<h2 style="margin:0 0 8px">Freeze check</h2><textarea readonly rows="12" aria-label="Result" style="width:100%;font:13px/1.4 ui-monospace,monospace"></textarea>${B('copy', 'Copy result')}${B('close', 'Close')}<p role="status"></p>`); box.querySelector('textarea').value = text(); } }
    catch (e) { console.error('Freeze check', e); show(`<h2>The check did not finish</h2><p></p>${B('close', 'Close')}`); box.querySelector('p').textContent = String(e.message || e); } finally { st.running = false; }
  };
  document.addEventListener('click', async e => { const b = e.target.closest && e.target.closest('[data-a]'); if (!b || !box || !box.contains(b)) return; const a = b.dataset.a; if (a === 'close') show(''); else if (a === 'go') st.go(); else if (a === 'copy') { const t = box.querySelector('textarea'), s = box.querySelector('[role=status]'); try { await navigator.clipboard.writeText(t.value); s.textContent = 'Copied. Paste it into the chat.'; } catch (x) { t.select(); s.textContent = 'Press Command-C to copy.'; } } });
  // A second button inside "Check speed", and #freezes at the end of the address.
  const S = root.Speed; if (S) { const open = S.open; S.open = () => { open(); const d = document.querySelector('#spd > div'); if (d && !d.querySelector('[data-freeze]')) { const b = document.createElement('button'); b.type = 'button'; b.dataset.freeze = 1; b.textContent = 'Check freezes only'; b.onclick = () => { const c = document.querySelector('#spd [data-a=close]'); if (c) c.click(); st.open(); }; d.append(b); } }; }
  const look = async () => { if (location.hash !== '#freezes') return; for (let i = 0; i < 1200 && !(root.Review && root.Review.ready); i++) await new Promise(r => setTimeout(r, 100)); st.open(); }; addEventListener('hashchange', look); look();
})(window);
