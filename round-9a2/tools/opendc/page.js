// Runs in a browser page, bundled by bake.mjs together with Open DC's own model code (MIT). Builds every model and draws every sign face once.
import { buildGeos } from 'opendc/src/models/props/geo.js';
import { Atlas } from 'opendc/src/models/props/atlas.js';
import { PB } from 'opendc/src/models/props/pb.js';
import { sizeOf, paint } from 'opendc/src/models/signs/faces.js';
const S = 4096, USED = ['white', 'black', 'walkman', 'wait', 'digits', 'map', 'hr2b', 'qr'];
window.bake = place => {
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d');
  // Only the cells the kept models use are copied. No Metro mark, advertisement or banner gets into our picture.
  const A = new Atlas({ initTexture() { } }), src = A.tex.image, sq = 2048; let x = 4, y = 4, row = 0; const cell = {}, put = (w, h) => { if (x + w + 4 > S) { x = 4; y += row + 4; row = 0; } if (y + h > S) throw Error('atlas is full'); const q = [x, y]; x += w + 4; row = Math.max(row, h); return q; };
  const from = {}; for (const n of USED) { const r = A.rect(n), solid = n === 'white' || n === 'black', w = solid ? 8 : Math.round(r[2] * sq), h = solid ? 8 : Math.round(r[3] * sq); from[n] = r; const [a, b] = put(w, h); if (solid) { c.fillStyle = n === 'white' ? '#fff' : '#000'; c.fillRect(a, b, 8, 8); cell[n] = [(a + 4) / S, (b + 4) / S, 0, 0]; } else { c.drawImage(src, r[0] * sq, r[1] * sq, w, h, a, b, w, h); cell[n] = [a / S, b / S, w / S, h / S]; } }
  const move = (u, v) => { for (const n of USED) { const r = from[n], e = 1e-5; if (u >= r[0] - e && u <= r[0] + r[2] + e && v >= r[1] - e && v <= r[1] + r[3] + e) return [cell[n][0] + (r[2] ? (u - r[0]) / r[2] : 0) * cell[n][2], cell[n][1] + (r[3] ? (v - r[1]) / r[3] : 0) * cell[n][3]]; } return cell.white; };
  // sign faces, tallest first
  const F = place.keys.map((k, i) => { const [w, h] = sizeOf(k), L = w > h * 1.9, p = L ? Math.min(380 / w, 118 / h) : Math.min(112 / w, 168 / h, 7.4); return { k, i, w, h, p, W: Math.ceil(w * p), H: Math.ceil(h * p) }; }).sort((a, b) => b.H - a.H), face = [], size = [];
  for (const f of F) { const [a, b] = put(f.W, f.H); paint(c, f.k, a, b, f.p); face[f.i] = [a / S, b / S, f.w * f.p / S, f.h * f.p / S]; size[f.i] = [f.w * .0254, f.h * .0254]; }
  // Bus stop flags: our own plain plate with the stop's name and routes. Not Metro's flag design, lettering or logo.
  const FN = '"Liberation Sans",Arial,sans-serif', fit = (t, a, b, s, w, col, wt = 700, al = 'left') => { c.fillStyle = col; c.textAlign = al; c.textBaseline = 'middle'; c.font = `${wt} ${s}px ${FN}`; const k = Math.min(1, w / c.measureText(t).width); c.save(); c.translate(a, b); c.scale(k, 1); c.fillText(t, 0, 0); c.restore(); };
  const flags = place.props.filter(p => p[0] === 'busflag'), flagRect = flags.map(p => { const [, name, id, rs] = p[8].split(':'), W = 216, H = 288, [a, b] = put(W, H), R = (rs || '').split(',').filter(Boolean).map(r => r.split('>'));
    c.save(); c.translate(a, b); c.beginPath(); c.rect(0, 0, W, H); c.clip(); c.fillStyle = '#f5f5f1'; c.fillRect(0, 0, W, H); c.fillStyle = '#1b2f52'; c.fillRect(0, 0, W, 62); fit('BUS STOP', 12, 24, 30, 192, '#fff'); fit(name, 12, 49, 17, 192, '#fff', 400);
    const n = Math.max(1, R.length), two = n > 6, rows = two ? Math.ceil(n / 2) : n, h = Math.min(66, 196 / rows); R.forEach(([r, d], i) => { const X = 10 + (two && i >= rows ? 100 : 0), Y = 70 + h * (i % rows), w = two ? 96 : 196, bw = two ? 40 : 66; c.fillStyle = '#1b2f52'; c.beginPath(); c.roundRect(X, Y + 2, bw, h - 5, 4); c.fill(); fit(r, X + bw / 2, Y + h / 2, Math.min(32, h * .66), bw - 6, '#fff', 700, 'center'); fit(d || '', X + bw + 5, Y + h / 2, Math.min(19, h * .5), w - bw - 7, '#16181c', 600); });
    fit('Stop ' + id, W - 10, H - 11, 13, 100, '#444', 400, 'right'); c.restore(); return [a / S, b / S, W / S, H / S]; });
  const flagModel = l => { const p = new PB(from.white); p.mat('#4a5154', .5, .5); p.lathe([[.034, 0], [.034, 3.15], [0, 3.17]], l ? 5 : 8); if (!l) p.lathe([[.09, 0], [.09, .03], [.05, .08]], 8); p.mat('#ffffff', .4, .05); p.panel(.48, .64, .29, 2.8, .012); p.push().ry(Math.PI).panel(.48, .64, -.29, 2.8, .012).pop(); if (!l) p.mat('#7d8587', .4, .6).box(.5, .03, .03, .29, 3.12, 0).box(.5, .03, .03, .29, 2.45, 0); return p.geometry(); };
  const G = buildGeos(A); G.busflag = [flagModel(0), flagModel(1)];
  const out = { P: [], N: [], C: [], U: [], I: [] }, models = [], glass = [], lin = v => Math.pow(Math.max(0, v), 1 / 2.2) * 255;
  // One finished model: state is what a signal shows, rect a face of its own. e: 0 plain, 1 lamp (lit at night), 2 signal light, 3 lit panel
  const make = (name, geo, o = {}) => { const lod = geo.filter(Boolean).slice(0, 3).map(g => { const p = g.attributes.position.array, n = g.attributes.normal.array, cl = g.attributes.col.array, uv = g.attributes.uv.array, vm = g.attributes.vm.array, v0 = out.P.length / 3, N = p.length / 3, i0 = out.I.length;
      for (let i = 0; i < N; i++) { const k = vm[i * 4 + 2], md = vm[i * 4 + 3]; let u = uv[i * 2], v = uv[i * 2 + 1], q = [cl[i * 4], cl[i * 4 + 1], cl[i * 4 + 2]], e = 0; const L = { 3: [1, .045, .02], 4: [1, .42, .02], 5: [.03, 1, .42] }[k];
        if (k === 1 || k === 2) e = 1; else if (L) { const on = o.state === k; q = L.map(a => lin(on ? a * .9 + .02 : a * .045 + .012)); e = on ? 2 : 0; } else if (k === 11 || k === 15) e = 3;
        if (k === 6) { const r = cell[o.state === 5 ? 'walkman' : 'wait']; u = r[0] + u * r[2]; v = r[1] + v * r[3]; q = [255, 255, 255]; e = 2; } else if (k === 7 || k === 8) { [u, v] = cell.black; } else if (md >= 2) { const r = o.rect || cell.map; u = r[0] + u * r[2]; v = r[1] + v * r[3]; } else[u, v] = move(u, v);
        out.P.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); out.N.push(n[i * 4], n[i * 4 + 1], n[i * 4 + 2], vm[i * 4 + 1] >> 1); out.C.push(q[0], q[1], q[2], e); out.U.push(u, v); }
      const ix = g.index.array; for (let i = 0; i < ix.length; i++) out.I.push(ix[i]); return [v0, N, i0, ix.length]; }); models.push({ n: name, l: lod }); return models.length - 1; };
  const id = {}, inst = [], T0 = 12; let nf = 0;
  for (const p of place.props) { let key = p[0], o = {}; if (key === 'sighead' || key === 'pedhead') { const [cy, of, a, b] = p[7].map(v => v / 10), cyc = Math.max(cy, 1), u = ((T0 - of) % cyc + cyc) % cyc; o.state = key === 'sighead' ? (u < a ? 5 : u < a + b ? 4 : 3) : u < a - b ? 5 : 3; key += o.state; } else if (key === 'busflag') { o.rect = flagRect[nf]; key += nf++; }
    if (id[key] === undefined) id[key] = make(key, G[p[0]], o); inst.push([id[key], p[1], p[2], p[3], p[4], p[5], p[6]]); }
  const g = G.shelterGlass[0], gp = g.attributes.position.array, gi = g.index.array; for (const p of place.props) if (p[0] === 'shelter') { const s = Math.sin(p[4]), k = Math.cos(p[4]); for (const i of gi) glass.push(p[1] + k * gp[i * 3] * p[5] + s * gp[i * 3 + 2] * p[5], p[2] + gp[i * 3 + 1] * p[6], p[3] - s * gp[i * 3] * p[5] + k * gp[i * 3 + 2] * p[5]); }
  // Flexible posts of the bike lanes, after Open DC's src/modules/bikeway.js
  const post = l => { const p = new PB(from.white); if (l) { p.mat('#e6e5df', .6).lathe([[.05, -.02], [.045, .97], [0, .97]], 5); return p.geometry(); } p.mat('#1b1b1c', .8).lathe([[.105, -.03], [.085, .035], [0, .035]], 10); p.mat('#e6e5df', .6).lathe([[.045, .03], [.04, .97], [0, .97]], 10); p.mat('#ffffff', .3); for (const y of [.72, .84]) p.lathe([[.0425, y], [.0425, y + .08]], 10); p.mat('#8d8b84', .6).lathe([[.042, .8], [.042, .84]], 10); return p.geometry(); };
  const pm = make('flexpost', [post(0), post(1)]); for (const b of place.bars) inst.push([pm, b[1], b[2], b[3], b[4], 1, 1]);
  // sign posts: a plain steel channel, or the thicker wood and iron ones
  const TINT = ['#b1b6b6', '#c4c7c7', '#a08a6e', '#6f5a48', '#cfd1d1', '#cccfcf'], THK = [.051, .051, .09, .05, .055, 0], pid = [];
  for (const q of place.posts) { const t = q[4]; if (t === 5) continue; if (pid[t] === undefined) { const mk = () => { const p = new PB(from.white); p.mat(TINT[t] || TINT[0], .55, .45).box(THK[t] || .05, 1, t < 2 ? .03 : THK[t], 0, 0, 0, 'd'); return p.geometry(); }; pid[t] = make('post' + t, [mk(), mk()]); } inst.push([pid[t], q[0], q[1], q[2], q[3], 1, q[6]]); }
  const plates = place.signs.map(([k, X, Y, Z, r]) => [X, Y, Z, r, ...size[k], ...face[k], /^(n|nf|nb|evac)~|^evac/.test(place.keys[k]) ? 1 : 0]);
  return { ...out, models, inst, glass, plates, used: y + row, atlas: cv.toDataURL('image/webp', .9), tris: models.map(m => m.n + ' ' + m.l.map(q => q[3] / 3).join('/')) };
};
