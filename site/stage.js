// Round 7D. One small switchboard for everything drawn close up: nearby depth, showcase scenes and landmarks.
// A layer never edits the map's own buildings. It takes a building over with own(), and the map's hide-and-restore does the rest.
(root => {
  const T = root.THREE, layers = [], KEY = 'rezone-dc.stage.v1'; let X = null, fineSig = '';
  let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* private window */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(layers.map(l => [l.name, l.on])))); } catch (e) { /* private window */ } };
  const each = (fn, ...a) => { let r = false; for (const l of layers) if (l.on && l[fn]) { try { r = l[fn](...a) || r; } catch (e) { if (!l.bad) console.error('Stage ' + l.name + ' ' + fn, e); l.bad = true; } } return r; };
  const name = t => { const c = X.city().tiles[t.ti]; return c[0] + '_' + c[1]; };

  // Take building i of tile t over. mesh is already in the scene; start/count is its share of that mesh's index.
  function own(t, i, mesh, start = 0, count = mesh.geometry.index.count, idx = mesh.geometry.index.array.slice(), by = '') {
    const b = t.b[i]; if (!b || b.det) return false;
    b.det = true; b.dc = { t, m: mesh, idx }; b.ds = start; b.dn = count; b.doff = false; b.stage = by || true; return true;
  }
  function disown(t, i) { const b = t.b[i]; if (!b || !b.stage) return; b.det = false; b.dc = null; b.stage = null; b.doff = false; }

  // Round 7E. A closer drawing stands in for building i, whoever draws it now (far shell or house cell). hideOld() clears those shares
  // while b.up is set and puts them back when it is not. The caller shows and hides its own mesh, and calls X.hideOld(t) after a batch.
  function raise(t, i, by) { const b = t.b[i]; if (!b || b.up || b.stage) return false; b.up = by || true; return true; }
  function lower(t, i) { const b = t.b[i]; if (b) b.up = null; }

  const Stage = {
    // layer: { name, label, on, claims(t)->Set of building indexes, attach(t), drop(t), frame()->true to draw again, sync(), hidesTree(x,y), skin(tileName,i)->kind }
    add(l) { if (l.name in saved) l.on = saved[l.name]; layers.push(l); if (X && l.init) l.init(X); return l; },
    get: n => layers.find(l => l.name === n), layers, own, disown, raise, lower,
    init(ctx) { X = Stage.X = { ...ctx, T, own, disown, raise, lower, tileName: name }; for (const l of layers) if (l.init) l.init(X); },
    set(n, v) { const l = Stage.get(n); if (!l || l.on === v) return; if (!v && X) for (const t of X.tiles.values()) l.drop && l.drop(t); l.on = v; l.bad = false; if (X) { X.recell(); if (v) for (const t of X.tiles.values()) l.attach && l.attach(t); for (const t of X.tiles.values()) X.hideOld(t); X.after(); X.changed(); X.redraw(); } save(); },
    // the looks the comparison uses: base = 7B/7C, scale = 7D citywide, show = 7D with its showcase, street = 7E citywide with showcases off, full = 7E and showcases, roads = 7F citywide (7E plus street markings), all = 7F and showcases
    mode(m) { Stage.set('marks', m === 'roads' || m === 'all'); Stage.set('street', m === 'street' || m === 'full' || m === 'roads' || m === 'all'); Stage.set('depth', m !== 'base'); Stage.set('landmarks', m !== 'base'); Stage.set('sites', m !== 'base'); Stage.set('showcase', m === 'show' || m === 'full' || m === 'all'); if (root.Contact) root.Contact.set(m !== 'base'); },
    takes: (t, i) => layers.some(l => l.on && l.claims && l.claims(t).has(i)),
    attach: t => each('attach', t), drop: t => each('drop', t), sync: () => each('sync'), frame: () => each('frame'),
    hidesTree: (x, y) => layers.some(l => l.on && l.hidesTree && l.hidesTree(x, y)),
    skin: (tn, i) => { for (const l of layers) if (l.on && l.skin) { const k = l.skin(tn, i); if (k != null) return k; } return null; },
    // Up to 24 proposed sites within 170 m are drawn with full front depth. Returns true when that set changes.
    fine(sites, f, low) { const l = Stage.get('depth'); if (!l || !l.on || !low) { const c = fineSig !== ''; fineSig = ''; Stage.fineSet = new Set(); return c; }
      const near = [...sites.values()].filter(s => s.bb).map(s => [Math.hypot((s.bb[0] + s.bb[2]) / 2 - f[0], (s.bb[1] + s.bb[3]) / 2 - f[1]) - (Stage.fineSet.has(s.lots[0]) ? 25 : 0), s.lots[0]]).filter(a => a[0] < 170).sort((a, b) => a[0] - b[0]).slice(0, 24).map(a => a[1]).sort(); const g = near.join(); if (g === fineSig) return false; fineSig = g; Stage.fineSet = new Set(near); return true; },
    fineSet: new Set()
  };
  root.Stage = Stage;
})(window);
