// Rounds 9A.1 and 9A.2 in one private version: the ten approved buildings with the street detail around them.
// The review bar (studies/gallery.js) picks the building. This adds a switch for the street detail and times both on this device. Nothing is sent anywhere.
(root => {
  const wait = ms => new Promise(r => setTimeout(r, ms)), med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
  const CHECK = [['chevy-chase', 'V01', 'Garden villa, 32nd St NW'], ['capitol-hill', 'V04', 'Cedar bay, C St SE'], ['dupont-circle', 'V07', 'Garden court, Q St NW'], ['wisconsin-avenue', 'V08', 'The Wave, Wisconsin Ave NW']];
  let bar = null, busy = false, stop = false, last = '';
  const css = '#tog{position:fixed;z-index:61;right:70px;top:max(12px,env(safe-area-inset-top));background:#fbfaf7;color:#22262a;border-radius:10px;box-shadow:0 6px 28px rgba(20,24,28,.28);font:14px/1.35 system-ui,-apple-system,sans-serif;padding:8px 10px;max-width:min(620px,calc(100vw - 94px));box-sizing:border-box}#tog .r{display:flex;flex-wrap:wrap;gap:6px;align-items:center}#tog button{font:inherit;color:inherit;background:#fff;border:1px solid #cfcabf;border-radius:7px;min-height:36px;padding:4px 11px;cursor:pointer}#tog button[aria-pressed=true]{background:#22405e;color:#fff;border-color:#22405e}#tog button:disabled{opacity:.5}#tog p{margin:8px 0 0;user-select:text}@media(min-width:701px){#tog{top:68px}}';
  // the glass mirrors a record of the street, so the record is made again with or without the lamps and signals
  const set = v => { if (v !== root.Detail.layer.on) root.Probe.free(); root.Detail.layer.on = v; root.rezone.redraw(); paint(); };
  function paint(msg) {
    if (msg !== undefined) last = msg; const v = root.Detail.layer.on, b = (a, t, p) => `<button type="button" data-a="${a}"${p === undefined ? '' : ` aria-pressed="${p}"`}${busy && a !== 'stop' ? ' disabled' : ''}>${t}</button>`;
    bar.innerHTML = `<div class="r"><span>Street detail</span>${b('on', 'On', v)}${b('off', 'Off', !v)}${busy ? b('stop', 'Stop') : b('speed', 'Check speed')}</div><p role="status"${last ? '' : ' hidden'}></p>`; bar.querySelector('p').innerText = last;
  }
  const loading = () => { const R = root.rezone; return R.N.busy() || root.Street.busy() || root.Marks.busy() || R.simple.busy() || root.Examples.busy() || root.Detail.busy() || root.Probe.busy(); };
  async function settle() { const t = performance.now(); let q = 0; while (q < 5 && !stop && performance.now() - t < 120000) { root.rezone.redraw(); await wait(200); q = loading() ? 0 : q + 1; } return q >= 5; }
  const walk = secs => new Promise(ok => { const G = []; let t0 = 0, l = 0; const f = t => { if (!t0) t0 = t; else G.push(t - l); l = t; const u = (t - t0) / 1000 / secs; root.Review.step(Math.min(1, u)); u < 1 && !stop ? requestAnimationFrame(f) : ok(G.slice(3)); }; requestAnimationFrame(f); });
  async function speed() {
    if (busy) return; busy = true; stop = false; const R = root.rezone, st = root.Review, was = root.Detail.layer.on, back = { place: st.place, id: st.id, v: st.v, view: st.view, light: st.light }, T = {}; let n = 0, late = 0, left = 0;
    const hh = () => { if (document.hidden) left++; }; document.addEventListener('visibilitychange', hh);
    try {
      for (const [p, id] of CHECK) for (const v of [false, true, true, false]) {   // there and back, so warming up favors neither
        if (stop) break; paint(`Checking speed, step ${++n} of ${CHECK.length * 4}. Please leave this page in front.`); set(v); await st.set({ place: p, id, v: 0, view: 'corner', light: 'late' }); if (!await settle()) late++; if (stop) break;
        const s = R.stats(20), g = await walk(root.Together.secs), q = T[p + v] = T[p + v] || { still: [], gaps: [] }; q.still.push(s.frameMs); q.gaps.push(...g); q.tri = s.main.triangles; q.calls = s.main.calls;
      }
      if (stop) last = 'Stopped. Nothing was kept.'; else {
        const gl = R.ren.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'), name = x ? String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) : 'graphics chip not reported', row = q => `${med(q.still).toFixed(1)} ms standing still, ${q.gaps.length > 9 ? med(q.gaps).toFixed(1) + ' ms walking, slowest ' + Math.max(...q.gaps).toFixed(0) + ' ms' : 'walking not measured'}, ${(q.tri / 1e6).toFixed(2)} million triangles, ${q.calls} draw calls`;
        root.Together.result = T; const out = ['New buildings with street detail, speed check' + (/swiftshader|software|llvmpipe/i.test(name) ? ' (drawn in software, so this says nothing about a real computer)' : ''), `${name}, ${R.full.join(' x ')} pixels`, ...CHECK.flatMap(([p, , t]) => [t, '  Without: ' + row(T[p + false]), '  With: ' + row(T[p + true])]), left ? 'The page was left during the check, so please run it again.' : '', late ? 'Some views were still loading.' : ''].filter(Boolean).join('\n');
        last = out; try { await navigator.clipboard.writeText(out); last += '\n\nCopied. Paste it into the chat.'; } catch (e) { last += '\n\nSelect this text, copy it and paste it into the chat.'; }
      }
    } catch (e) { last = 'The check could not finish: ' + e.message; console.error(e); }
    document.removeEventListener('visibilitychange', hh); busy = false; stop = false; set(was); await st.set(back); paint();
  }
  // A utility pole the District records in front of Garden villa crosses these two views, so they move a few steps along the street. The pole stays where it is.
  const views = () => { const e = root.Examples.LIST.find(q => q.id === 'chevy-chase'); e.block = [3.5, 14.5, 6.5, 5.4, 4.4, 4, 60]; e.walk = [3.5, 14.5, 1.68, 5.6, 5.2, 4, 62]; };
  root.Together = { set, speed, loading, secs: 6, CHECK, ready: false };
  (async () => {
    while (!(root.Review && root.Review.ready && root.Detail && root.Stage.X)) await wait(200);
    views(); const s = document.createElement('style'); s.textContent = css; document.head.append(s); bar = document.createElement('section'); bar.id = 'tog'; bar.setAttribute('aria-label', 'Street detail'); document.body.append(bar);
    for (const e of ['pointerdown', 'wheel', 'keydown']) bar.addEventListener(e, x => x.stopPropagation());
    bar.onclick = e => { const b = e.target.closest('button'), a = b && b.dataset.a; if (a === 'stop') stop = true; else if (!a || busy) return; else if (a === 'speed') speed(); else set(a === 'on'); };
    let made = root.Probe.made, early = false; setInterval(() => { const b = root.Detail.layer.on && root.Detail.busy(); if (root.Probe.made !== made) { made = root.Probe.made; early = b; } if (early && !b) { early = false; root.Probe.free(); root.rezone.redraw(); } }, 500);   // a record made before the street detail had loaded
    paint(); if (!root.Review.place) root.Review.set({ place: 'chevy-chase', id: 'V01', v: 0, view: 'block', light: 'late' }); root.Together.ready = true;
  })();
})(window);
