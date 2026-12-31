// Runs in a browser page, bundled by bake.mjs together with Open DC's own model code (MIT). Builds every model once for the whole city, and every Metro entrance on its own.
// Sign faces and bus stop flags are not made here: the map paints them itself when they come near (signs.js, from the same Open DC code).
import { buildGeos } from 'opendc/src/models/props/geo.js';
import { Atlas } from 'opendc/src/models/props/atlas.js';
import { PB } from 'opendc/src/models/props/pb.js';
import { buildStreet } from 'opendc/src/models/props/entrance.js';
import { Group } from 'three';
const USED = ['white', 'black', 'walkman', 'wait', 'digits', 'map', 'hr2b', 'qr'];
// Capital Bikeshare: plain panels with the name in ordinary lettering, not its logo
const CB = { cb_tube: [236, 22, '#d0121b', '#f3cf1f'], cb_tubew: [236, 22, '#dfe2e2', '#b3202a'], cb_side: [44, 176, '#c2c6c8', '#a8801a', 1], cb_side2: [44, 176, '#b9bdbf', '#a8801a', 1], cb_front: [60, 176, '#101113'], cb_map: [120, 176, '#121314', '#f3cf1f'], cb_ad: [120, 176, '#d5262c', '#ffffff'] };
const lin = v => Math.pow(Math.max(0, v), 1 / 2.2) * 255;
// a picture that things are put into row by row; places are measured in pixels of a W by W square
function sheet(W, high) { const cv = document.createElement('canvas'); cv.width = W; cv.height = high; const c = cv.getContext('2d'); let x = 4, y = 4, row = 0; return { cv, c, W, put(w, h) { if (x + w + 4 > W) { x = 4; y += row + 4; row = 0; } if (y + h > high) throw Error('the picture is full'); const q = [x, y]; x += w + 4; row = Math.max(row, h); return q; }, url() { const h = y + row + 4, o = document.createElement('canvas'); o.width = W; o.height = h; o.getContext('2d').drawImage(cv, 0, 0); return o.toDataURL('image/webp', .92); } }; }
const pack = o => { const q = { P: [], N: [], C: [], U: [], I: [] }; for (const k in q) q[k] = o[k]; return q; };

// S: width of the picture the map keeps; the common cells sit in its top rows
window.bakeCommon = (names, sheds, S) => {
  const { cv, c, put, url } = sheet(S, 700), cell = {};
  // Only the cells the kept models use are copied. No advertisement or banner gets into our picture.
  const A = new Atlas({ initTexture() { } }), src = A.tex.image, sq = 2048;
  const from = {}; for (const n of USED) { const r = A.rect(n), solid = n === 'white' || n === 'black', w = solid ? 8 : Math.round(r[2] * sq), h = solid ? 8 : Math.round(r[3] * sq); from[n] = r; const [a, b] = put(w, h); if (solid) { c.fillStyle = n === 'white' ? '#fff' : '#000'; c.fillRect(a, b, 8, 8); cell[n] = [(a + 4) / S, (b + 4) / S, 0, 0]; } else { c.drawImage(src, r[0] * sq, r[1] * sq, w, h, a, b, w, h); cell[n] = [a / S, b / S, w / S, h / S]; } }
  for (const n in CB) { const [w, h, bg, fg, up] = CB[n], [a, b] = put(w, h); from[n] = A.rect(n); cell[n] = [a / S, b / S, w / S, h / S]; c.save(); c.translate(a, b); c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.fillStyle = bg; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = fg || '#fff'; const say = (x, y, s, mw) => { c.font = `600 ${s}px "Liberation Sans",Arial,sans-serif`; c.fillText('Capital Bikeshare', x, y, mw); };
    if (up) { c.translate(w / 2, h / 2); c.rotate(-Math.PI / 2); say(0, 0, 18, h - 16); } else if (h < 30) say(w / 2, h / 2, 16, w - 12); else if (n === 'cb_front') { c.fillStyle = '#8fb7c9'; c.fillRect(10, 47, 40, 26); c.fillStyle = '#d6202a'; c.fillRect(5, 8, 50, 8); c.fillRect(5, 86, 50, 7); c.fillStyle = '#26292b'; c.fillRect(6, 120, 48, 50); } else { say(w / 2, 20, 14, w - 14); if (n === 'cb_map') { c.fillStyle = '#e9e5d8'; c.fillRect(6, 40, w - 12, 128); c.fillStyle = '#9ccbe4'; c.beginPath(); c.moveTo(6, 112); c.lineTo(46, 168); c.lineTo(6, 168); c.fill(); c.fillStyle = '#cbdcb4'; c.fillRect(46, 104, 52, 9); c.strokeStyle = '#fff'; c.lineWidth = 1.4; for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(18 + i * 8, 44); c.lineTo(18 + i * 8, 150); c.moveTo(10, 48 + i * 9); c.lineTo(112, 48 + i * 9); c.stroke(); } } } c.restore(); }
  USED.push(...Object.keys(CB)); from.M = A.rect('M'); cell.M = [...cell.black.slice(0, 2), 0, 0]; USED.push('M');
  const move = (u, v) => { for (const n of USED) { const r = from[n], e = 1e-5; if (u >= r[0] - e && u <= r[0] + r[2] + e && v >= r[1] - e && v <= r[1] + r[3] + e) return [cell[n][0] + (r[2] ? (u - r[0]) / r[2] : 0) * cell[n][2], cell[n][1] + (r[3] ? (v - r[1]) / r[3] : 0) * cell[n][3]]; } return cell.white; };
  const G = buildGeos(A);
  const out = { P: [], N: [], C: [], U: [], I: [] }, models = [];
  // One finished model: state is what a signal shows. e: 0 plain, 1 lamp (lit at night), 2 signal light, 3 lit panel, 9 the face of a bus stop flag, which the map paints
  const make = (name, geo, o = {}) => { const lod = geo.filter(Boolean).slice(0, 3).map(g => { const p = g.attributes.position.array, n = g.attributes.normal.array, cl = g.attributes.col.array, uv = g.attributes.uv.array, vm = g.attributes.vm.array, v0 = out.P.length / 3, N = p.length / 3, i0 = out.I.length;
      for (let i = 0; i < N; i++) { const k = vm[i * 4 + 2], md = vm[i * 4 + 3]; let u = uv[i * 2], v = uv[i * 2 + 1], q = [cl[i * 4], cl[i * 4 + 1], cl[i * 4 + 2]], e = 0; const L = { 3: [1, .045, .02], 4: [1, .42, .02], 5: [.03, 1, .42] }[k];
        if (k === 1 || k === 2) e = 1; else if (L) { const on = o.state === k; q = L.map(a => lin(on ? a * .9 + .02 : a * .045 + .012)); e = on ? 2 : 0; } else if (k === 11 || k === 15) e = 3;
        if (k === 6) { const r = cell[o.state === 5 ? 'walkman' : 'wait']; u = r[0] + u * r[2]; v = r[1] + v * r[3]; q = [255, 255, 255]; e = 2; } else if (k === 7 || k === 8) { [u, v] = cell.black; } else if (md >= 2) { if (o.face) e = 9; const r = o.face ? [0, 0, 1, 1] : cell.map; u = r[0] + u * r[2]; v = r[1] + v * r[3]; } else[u, v] = move(u, v);
        out.P.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); out.N.push(n[i * 4], n[i * 4 + 1], n[i * 4 + 2], vm[i * 4 + 1] >> 1); out.C.push(q[0], q[1], q[2], e); out.U.push(u, v); }
      const ix = g.index.array; for (let i = 0; i < ix.length; i++) out.I.push(ix[i]); return [v0, N, i0, ix.length]; }); models.push({ n: name, l: lod }); return models.length - 1; };
  // Flexible posts of the bike lanes, after Open DC's src/modules/bikeway.js
  const post = l => { const p = new PB(from.white); if (l) { p.mat('#e6e5df', .6).lathe([[.05, -.02], [.045, .97], [0, .97]], 5); return p.geometry(); } p.mat('#1b1b1c', .8).lathe([[.105, -.03], [.085, .035], [0, .035]], 10); p.mat('#e6e5df', .6).lathe([[.045, .03], [.04, .97], [0, .97]], 10); p.mat('#ffffff', .3); for (const y of [.72, .84]) p.lathe([[.0425, y], [.0425, y + .08]], 10); p.mat('#8d8b84', .6).lathe([[.042, .8], [.042, .84]], 10); return p.geometry(); };
  const TINT = ['#b1b6b6', '#c4c7c7', '#a08a6e', '#6f5a48', '#cfd1d1', '#cccfcf'], THK = [.051, .051, .09, .05, .055, 0];
  // Outdoor dining shelters: a light roof on timber posts, a solid side toward the traffic, open toward the sidewalk. Length runs north and south
  const shed = ([w, L, roof]) => { const mk = l => { const p = new PB(from.white), n = Math.max(2, Math.round(L / 2.4)); p.mat('#8c6f4e', .8).box(w - .1, .11, L - .1, 0, 0, 0); p.mat(roof, .6).box(w, .09, L, 0, 2.72, 0); if (l === 2) { p.mat('#7a6246', .8).box(.08, 1.05, L - .1, -w / 2 + .08, .1, 0); return p.geometry(); }
      p.mat('#7a6246', .8).box(.07, .95, L - .12, -w / 2 + .1, .11, 0); for (const z of [-1, 1]) p.box(w - .3, .95, .07, 0, .11, z * (L / 2 - .1)); p.mat('#5d4a36', .8); for (let i = 0; i <= n; i++) for (const x of [-1, 1]) p.box(.1, 2.62, .1, x * (w / 2 - .12), .1, (i / n - .5) * (L - .24)); for (const x of [-1, 1]) p.box(.07, .16, L - .1, x * (w / 2 - .12), 2.56, 0);
      if (l === 0) { for (let i = 0; i < n; i++) { const z = ((i + .5) / n - .5) * (L - .24); p.mat('#e9e6df', .5).box(.68, .04, .68, 0, .82, z); p.mat('#33373a', .5, .4).box(.06, .72, .06, 0, .11, z).box(.42, .02, .42, 0, .11, z); for (const e of [-1, 1]) p.mat('#3b4046', .6, .3).box(.4, .04, .4, 0, .54, z + e * .68).box(.4, .42, .03, 0, .57, z + e * .88).box(.34, .43, .34, 0, .11, z + e * .68); } } return p.geometry(); };
return [mk(0), mk(1), mk(2)]; };
  for (const n of names) { let m;
    if (m = n.match(/^(sighead|pedhead)(\d)$/)) make(n, G[m[1]], { state: +m[2] }); else if (n === 'flexpost') make(n, [post(0), post(1)]); else if (m = n.match(/^shed(\d+)$/)) make(n, shed(sheds[m[1]]));
    else if (m = n.match(/^post(\d)$/)) { const t = +m[1], p = () => { const p = new PB(from.white); p.mat(TINT[t] || TINT[0], .55, .45).box(THK[t] || .05, 1, t < 2 ? .03 : THK[t], 0, 0, 0, 'd'); return p.geometry(); }; make(n, [p(), p()]); }
    else if (G[n]) make(n, G[n], { face: n === 'busflag' }); else throw Error('no model for ' + n); }
  const g = G.shelterGlass[0], gp = g.attributes.position.array, shelter = !names.includes('shelter') ? [] : [...g.index.array].flatMap(i => [gp[i * 3], gp[i * 3 + 1], gp[i * 3 + 2]]);
  return { ...pack(out), models, shelter, picture: url(), tris: models.map(m => m.n + ' ' + m.l.map(q => q[3] / 3).join('/')) };
};

// One Metro entrance, at its place in the map: Open DC's own builder. Daylight in the pit is painted into the colors.
window.bakeStation = ({ x: X, z: Z, yaw, wide, e }, S) => {
  const { c, put, url } = sheet(S, 1024), out = { P: [], N: [], C: [], U: [], I: [] }, glass = [], [wx, wy] = put(8, 8), white = [(wx + 4) / S, (wy + 4) / S], cell = { white }; c.fillStyle = '#fff'; c.fillRect(wx, wy, 8, 8);
    const M = { app: { shadow: { add() { }, invalidate() { } }, colliders: { add() { } }, byName: {} }, surf: new Group }; buildStreet(M, { entrances: [e], elevators: [] }); const at = window.streetSigns, im = at.tex.image, W = im.width, H = im.height, got = {};
    const find = (u, v) => { for (const k in at.rect) { const r = at.rect[k], q = 2e-4; if (u >= r[0] - q && u <= r[0] + r[2] + q && v >= r[1] - q && v <= r[1] + r[3] + q) { if (!got[k]) { const w = Math.round(r[2] * W), h = Math.round(r[3] * H), f = k[0] === 'P' ? .5 : Math.min(1, 1100 / w), [a, b] = put(Math.ceil(w * f), Math.ceil(h * f)); c.drawImage(im, r[0] * W, r[1] * H, w, h, a, b, w * f, h * f); got[k] = [r, [a / S, b / S, w * f / S, h * f / S]]; } const [s, d] = got[k]; return [d[0] + (u - s[0]) / s[2] * d[2], d[1] + (v - s[1]) / s[3] * d[3]]; } } return cell.white.slice(0, 2); };
    const part = []; M.surf.traverse(m => { if (m.isMesh && m.renderOrder !== -19) part.push(m); }); const lod = [], C3 = Math.cos(yaw), S3 = Math.sin(yaw), h0 = e.w / 2 - .012, SC = 3, Y0 = .16;
    for (const only of [0, 1, 1]) { if (lod.length === 2) { lod.push(lod[1]); break; } const v0 = out.P.length / 3, i0 = out.I.length; for (const m of part) { const g = m.geometry, p = g.attributes.position.array, n = g.attributes.normal.array, ns = g.attributes.normal.itemSize, ix = g.index.array;
        if (m.renderOrder === 5) { if (!only) for (const i of ix) { const x = p[i * 3], z = p[i * 3 + 2]; glass.push(X + C3 * x + S3 * z, Y0 + p[i * 3 + 1], Z - S3 * x + C3 * z); } continue; } if (only && m.renderOrder < 0) continue;
        const cl = g.attributes.col.array, cs = g.attributes.col.itemSize, uv = g.attributes.uv.array, vm = g.attributes.vm.array, ab = g.attributes.ab.array, b0 = out.P.length / 3 - v0, div = cl.some(v => v > 1.01) ? 1 : 255;
        for (let i = 0; i < p.length / 3; i++) { const k = Math.round(vm[i * 4 + 2]), x = p[i * 3], tx = k === 5 || k === 6 || k === 15, sh = Math.pow(Math.min(1, ab[i * 2] + (m.renderOrder < 0 ? .3 * ab[i * 2 + 1] : 0)), 1 / 2.2); let q = [cl[i * cs] * div, cl[i * cs + 1] * div, cl[i * cs + 2] * div], E = 0; if (k === 9) q = [84, 108, 52]; if (k === 7) q = [198, 192, 181]; if (k === 4) E = 3; else if (k === 15) E = 3; if (k === 5 || k === 15) q = [255, 255, 255];
          out.P.push((x + (Math.abs(x) > h0 && m.renderOrder < 1 && p[i * 3 + 2] < .02 ? Math.sign(x) * wide : 0)) / SC, p[i * 3 + 1] / SC, p[i * 3 + 2] / SC); const f = 127 / (Math.hypot(n[i * ns], n[i * ns + 1], n[i * ns + 2]) || 1); out.N.push(n[i * ns] * f, n[i * ns + 1] * f, n[i * ns + 2] * f, (k === 3 ? 200 : 20) >> 1); out.C.push(...q.map(v => E ? v : v * sh), E); out.U.push(...(tx ? find(uv[i * 2], uv[i * 2 + 1]) : cell.white.slice(0, 2))); }
        for (const i of ix) out.I.push(i + b0); } const N = out.P.length / 3 - v0; if (N > 65535) throw Error('entrance too large'); lod.push([v0, N, i0, out.I.length - i0]); }
  const bowl = e.style === 'bowl';
  return { ...pack(out), models: [{ n: 'metro', l: lod }], glass, hole: e.len ? [X, Z, C3, S3, e.w / 2 + wide + .1, bowl ? -3 : -e.len - .1, .02, bowl ? e.R + .1 : 0] : null, inst: [0, X, Y0, Z, yaw, SC, SC], picture: url() };
};
