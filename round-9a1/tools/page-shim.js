// Only in the hosted preview (tools/build.py --page). A hosted page may not start a download itself or open a browser prompt, so those two go another way.
(root => {
  const click = HTMLAnchorElement.prototype.click; let save = null; if (root.claude && root.claude.use) root.claude.use('downloads').then(d => { save = d; }).catch(() => {});
  const show = (title, el) => { const d = document.createElement('dialog'), b = document.createElement('button'), p = document.createElement('p'); d.style.cssText = 'max-width:min(900px,92vw);border:0;border-radius:12px;padding:16px;font:16px/1.4 system-ui,sans-serif'; p.textContent = title; b.textContent = 'Close'; b.style.cssText = 'font:inherit;min-height:44px;padding:8px 16px;margin-top:10px'; b.onclick = () => d.close(); d.addEventListener('close', () => d.remove()); d.append(p, el, document.createElement('br'), b); document.body.append(d); d.showModal(); };
  HTMLAnchorElement.prototype.click = function () {
    if (!this.hasAttribute('download')) return click.call(this); const name = this.download || 'picture.png', href = this.href;
    const plain = () => { const i = new Image(); i.src = href; i.alt = name; i.style.cssText = 'max-width:100%;max-height:70vh'; show('Press and hold, or right-click, the picture to save it.', i); };
    fetch(href).then(r => r.blob()).then(b => save ? save.save({ filename: name, data: b }) : plain()).catch(plain);
  };
  root.prompt = (title, text) => { const t = document.createElement('textarea'); t.value = text || ''; t.readOnly = true; t.style.cssText = 'width:min(520px,80vw);height:12em;font:inherit'; show(title, t); t.select(); return null; };
  // On a phone the review bar becomes a short sheet: each group is one row that slides sideways, with buttons big enough for a thumb.
  const st = document.createElement('style'); st.textContent = `@media(max-width:700px){html #rev{bottom:max(6px,env(safe-area-inset-bottom));width:calc(100vw - 12px);max-height:min(42dvh,290px);overflow:auto;-webkit-overflow-scrolling:touch;padding:6px 8px;touch-action:pan-x pan-y}html #rev .r{gap:6px;flex-wrap:wrap}html #rev .r+.r{margin-top:6px;padding-top:6px}html #rev .g{flex-wrap:nowrap;overflow-x:auto;max-width:100%;scrollbar-width:none}html #rev button{min-height:44px;flex:none;white-space:nowrap}html #rev .fold{margin-left:0}html #rev .r:has(>.fold){flex-wrap:nowrap}html #rev .r:has(>.fold)>.g{min-width:0;flex:1}html #panel,html #scard{display:none!important}html body{grid-template-rows:minmax(0,1fr)!important}}`; document.head.append(st);
  const rep = history.replaceState.bind(history); history.replaceState = (...a) => { try { rep(...a); } catch (e) { /* the frame keeps its own address */ } };
})(window);
