// Visual settings for Round 7B/7C, tucked into the panel's visual section.
(() => {
  const host = document.createElement('details'); host.id = 'lookset'; host.innerHTML = `<summary>Light and surfaces</summary>
    <label for="lk">Light</label><select id="lk">${Object.entries(Look.PRESETS).filter(([k]) => k !== 'night' && k !== 'late').map(([k, p]) => `<option value="${k}">${p.name}</option>`).join('')}</select>
    <p class="small">For looks, not a shadow study. The Night box is at the bottom of the map.</p>
    <label for="lq">Quality</label><select id="lq"><option value="auto">Automatic</option><option value="high">Sharpest</option><option value="light">Lighter, for smoother movement</option></select>
    <label class="ck"><input type="checkbox" id="lm">Fewer pixels while moving, with Automatic</label><p class="small" id="lmsay"></p>
    <fieldset><legend>Improvements over Round 6.1</legend>${Object.entries(Look.SW).map(([k, n]) => `<label class="ck"><input type="checkbox" data-lk="${k}">${n}</label>`).join('')}</fieldset>
    <div class="row"><button type="button" id="lon">All on</button><button type="button" id="loff">Round 6.1 look</button></div>`;
  document.getElementById('vis').before(host); const $ = i => document.getElementById(i), sync = () => { $('lk').value = Look.state.preset; $('lq').value = Look.state.quality; $('lm').checked = !self.rezone || rezone.Motion.on; $('lm').disabled = Look.state.quality !== 'auto'; $('lmsay').textContent = self.rezone ? rezone.Motion.says() : ''; $('lk').disabled = !Look.state.on.light; host.querySelectorAll('[data-lk]').forEach(e => { e.checked = Look.state.on[e.dataset.lk]; }); };
  $('lk').onchange = e => Look.preset(e.target.value); $('lq').onchange = e => { Look.quality(e.target.value); rezone.quality(); sync(); }; $('lm').onchange = e => { rezone.Motion.set(e.target.checked); sync(); }; host.addEventListener('toggle', sync);
  host.addEventListener('change', e => { const k = e.target.dataset.lk; if (k) { Look.set(k, e.target.checked); sync(); } }); $('lon').onclick = () => { Look.all(true); sync(); }; $('loff').onclick = () => { Look.all(false); sync(); }; sync(); Look.sync = sync;
})();
