// Round 7D to 7F switches, and the way in to the ordinary streets and the showcase scenes.
(() => {
  const host = document.createElement('details'), $ = i => document.getElementById(i); host.id = 'closeset'; const KEY = 'rezone-dc.contact.v1'; try { if (localStorage.getItem(KEY) === '0') Contact.on = false; } catch (e) { /* private window */ }
  const dev = location.hash === '#dev';   // the two checking overlays appear only at ...#dev
  const rows = [...Stage.layers.map(l => [l.name, l.label]), ['contact', 'Soft shade where surfaces meet']];
  host.innerHTML = `<summary>Up close</summary><div id="scenes"></div>
    <fieldset><legend>Close-range detail</legend>${rows.map(([k, n]) => `<label class="ck"><input type="checkbox" data-cl="${k}">${n}</label>`).join('')}</fieldset>
    ${dev ? '<fieldset><legend>For checking</legend><label class="ck"><input type="checkbox" id="cfront">Show how each front was read</label><label class="ck"><input type="checkbox" id="cmarks">Show where each street marking came from</label></fieldset>' : ''}
    <div class="row"><button type="button" id="cbase">Round 7B/7C look</button><button type="button" id="cscale">Round 7D look</button><button type="button" id="cstreet">Round 7E look</button><button type="button" id="croads">Round 7F look</button></div><div id="closecredit" class="small"></div>`;
  $('lookset').after(host);
  const sync = () => host.querySelectorAll('[data-cl]').forEach(e => { e.checked = e.dataset.cl === 'contact' ? Contact.on : Stage.get(e.dataset.cl).on; });
  const contact = v => { Contact.set(v); try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) { /* private window */ } };
  host.addEventListener('change', e => { const k = e.target.dataset.cl; if (!k) return; k === 'contact' ? contact(e.target.checked) : Stage.set(k, e.target.checked); sync(); });
  $('cbase').onclick = () => { Stage.mode('base'); sync(); }; $('cscale').onclick = () => { Stage.mode('scale'); sync(); }; $('cstreet').onclick = () => { Stage.mode('street'); sync(); }; $('croads').onclick = () => { Stage.mode('roads'); sync(); };
  if (dev) { $('cfront').onchange = e => { Front.debug(Stage.X, e.target.checked); rezone.redraw(); }; $('cmarks').onchange = e => { Marks.debug(Stage.X, e.target.checked); rezone.redraw(); }; }
  const S = self.Showcase && Showcase.scenes || []; const P = Compare.PLAIN; $('scenes').innerHTML = '<p><b>Ordinary streets</b>, drawn by rule from city data</p>' + P.map((s, i) => `<div class="row"><span>${s.name}<br><span class="small">${s.note}</span></span><button type="button" data-fly="${s.id}">Fly down</button></div>`).join('') + (S.length ? '<p><b>Hand-built blocks</b>, for comparison</p>' + S.map((s, i) => [s, i]).sort((a, b) => (b[0].id === 'hill') - (a[0].id === 'hill')).map(([s, i]) => `<p><b>${s.name}</b></p><div class="row"><button type="button" data-fly="${s.id}">Fly down to it</button><button type="button" data-sc="${i}">Stand there</button></div><p class="small">${s.note || ''}</p>`).join('') : '');
  host.addEventListener('click', e => { const fl = e.target.dataset.fly; if (fl) { Compare.scene = fl; Compare.fly(); setTimeout(sync, 50); return; } const i = e.target.dataset.sc; if (i == null) return; const c = S[i].cams.side, [X0, Y0] = Stage.X.origin(); Stage.set('showcase', true); sync(); const V = rezone.V; V.x = c.x - X0; V.y = c.y - Y0; V.st = { sight: c.sight || 0, x: V.x, y: V.y, yaw: c.yaw, pitch: c.pitch, eye: c.eye || 1.6, fov: c.fov, near: c.near }; $('street').setAttribute('aria-pressed', true); rezone.redraw(); });
  const credit = Stage.layers.map(l => l.credit).filter(Boolean); $('closecredit').innerHTML = credit.map(c => `<p>${c}</p>`).join('');
  host.addEventListener('toggle', sync); sync(); Stage.panel = sync;
})();
