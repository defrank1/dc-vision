// Round 7F. Geometry for the street markings: mapped pavement, medians, intersections and crossings, and sections cast across each road segment.
// The pavement is the city's 2023 base map (raw/roads.json, raw/walk.json). Its "Intersection" shapes say where a junction starts, and its
// "Hidden Road" shapes say where another road passes above, so no marking is guessed there.
const fs = require('fs'), path = require('path'), M = Math;
const CELL = 40;
class Shapes {
  constructor() { this.P = []; this.g = new Map(); }
  add(rings, tag) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const r of rings) for (const p of r) { x0 = M.min(x0, p[0]); x1 = M.max(x1, p[0]); y0 = M.min(y0, p[1]); y1 = M.max(y1, p[1]); } const o = { R: rings, b: [x0, y0, x1, y1], tag }, i = this.P.push(o) - 1; for (let a = M.floor(x0 / CELL); a <= x1 / CELL; a++) for (let b = M.floor(y0 / CELL); b <= y1 / CELL; b++) { const k = a * 1e5 + b; let q = this.g.get(k); if (!q) this.g.set(k, q = []); q.push(i); } return o; }
  near(x0, y0, x1, y1) { const s = new Set(); for (let a = M.floor(x0 / CELL); a <= x1 / CELL; a++) for (let b = M.floor(y0 / CELL); b <= y1 / CELL; b++) for (const i of this.g.get(a * 1e5 + b) || []) { const q = this.P[i].b; if (q[0] <= x1 && q[2] >= x0 && q[1] <= y1 && q[3] >= y0) s.add(i); } return [...s].map(i => this.P[i]); }
  at(x, y) { for (const i of this.g.get(M.floor(x / CELL) * 1e5 + M.floor(y / CELL)) || []) { const q = this.P[i]; if (x >= q.b[0] && x <= q.b[2] && y >= q.b[1] && y <= q.b[3] && inside(q.R, x, y)) return q; } return null; }
  // Where the line (x,y)+(nx,ny)*v, |v| <= r, lies inside the shapes: merged [v0, v1] spans.
  spans(x, y, nx, ny, r, join = .15) {
    const out = []; for (const q of this.near(M.min(x - nx * r, x + nx * r), M.min(y - ny * r, y + ny * r), M.max(x - nx * r, x + nx * r), M.max(y - ny * r, y + ny * r))) {
      const c = []; for (const R of q.R) for (let i = 0, n = R.length, j = n - 1; i < n; j = i++) { const a = R[j], b = R[i], da = (a[0] - x) * -ny + (a[1] - y) * nx, db = (b[0] - x) * -ny + (b[1] - y) * nx; if ((da > 0) === (db > 0)) continue; const t = da / (da - db); c.push((a[0] + (b[0] - a[0]) * t - x) * nx + (a[1] + (b[1] - a[1]) * t - y) * ny); }
      c.sort((a, b) => a - b); for (let i = 0; i + 1 < c.length; i += 2) { const a = M.max(-r, c[i]), b = M.min(r, c[i + 1]); if (b > a) out.push([a, b]); } }
    out.sort((a, b) => a[0] - b[0]); const o = []; for (const s of out) { const l = o[o.length - 1]; if (l && s[0] <= l[1] + join) l[1] = M.max(l[1], s[1]); else o.push(s); } return o; }
}
function inside(R, x, y) { let c = false; for (const r of R) for (let i = 0, n = r.length, j = n - 1; i < n; j = i++) { const a = r[i], b = r[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
const minus = (A, B) => { let o = A.map(s => s.slice()); for (const b of B) { const n = []; for (const s of o) { if (b[1] <= s[0] || b[0] >= s[1]) { n.push(s); continue; } if (b[0] - s[0] > .05) n.push([s[0], b[0]]); if (s[1] - b[1] > .05) n.push([b[1], s[1]]); } o = n; } return o; };
const close = r => { const n = r.length; return n > 1 && r[0][0] === r[n - 1][0] && r[0][1] === r[n - 1][1] ? r.slice(0, -1) : r; };

// Only the shapes that matter, kept beside the other intermediate files so that a rebuild needs little memory.
function slim(raw, keep) { if (fs.existsSync(keep)) return JSON.parse(fs.readFileSync(keep)); const o = []; for (const q of JSON.parse(fs.readFileSync(path.join(raw, 'roads.json')))) { const k = (q.attributes.DESCRIPTION || '').trim().toLowerCase(); if (!/road|intersection|median|traffic island/.test(k) || !q.geometry) continue; const R = q.geometry.rings.filter(r => r.length > 3).map(r => close(r).map(p => [+p[0].toFixed(2), +p[1].toFixed(2)])); if (R.length) o.push([k, R]); } fs.mkdirSync(path.dirname(keep), { recursive: true }); fs.writeFileSync(keep, JSON.stringify(o)); return o; }
function load(raw, keep) {
  const road = new Shapes(), inter = new Shapes(), med = new Shapes(), hid = new Shapes(), all = new Shapes();
  for (const [k, R] of slim(raw, keep)) {
    if (k === 'road') { road.add(R); all.add(R); } else if (k === 'intersection') { inter.add(R); all.add(R); } else if (k.startsWith('hidden') && !k.includes('median')) hid.add(R); else if (k.includes('median') || k.includes('traffic island')) med.add(R, k.startsWith('paved') ? 'paved' : 'unpaved'); }
  return { road, inter, med, hid, all };
}
const median = a => { const b = a.filter(v => v != null && isFinite(v)).sort((x, y) => x - y); return b.length ? b[b.length >> 1] : null; };
const quant = (a, q) => { const b = a.filter(v => v != null && isFinite(v)).sort((x, y) => x - y); return b.length ? b[M.min(b.length - 1, M.floor(q * b.length))] : null; };

// A line laid along the record, every ds meters: position, direction, and distance from the start.
function lay(xy, ds = 3) {
  const P = xy.filter((p, i) => !i || M.hypot(p[0] - xy[i - 1][0], p[1] - xy[i - 1][1]) > .02), S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + M.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const len = S[S.length - 1] || 0;
  const at = s => { if (s <= 0 || P.length < 2) return P[0]; if (s >= len) return P[P.length - 1]; let a = 0, b = S.length - 1; while (b - a > 1) { const m = a + b >> 1; if (S[m] <= s) a = m; else b = m; } const t = (s - S[a]) / (S[b] - S[a] || 1); return [P[a][0] + (P[b][0] - P[a][0]) * t, P[a][1] + (P[b][1] - P[a][1]) * t]; };
  const dir = s => { const a = at(M.max(0, s - 3)), b = at(M.min(len, s + 3)), l = M.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const n = M.max(1, M.ceil(len / ds)), q = []; for (let i = 0; i <= n; i++) { const s = len * i / n, p = at(s), d = dir(s); q.push({ s, x: p[0], y: p[1], d }); }
  // nearest place on the line: [distance along, meters to the right]
  const find = (x, y) => { let best = null; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], ex = b[0] - a[0], ey = b[1] - a[1], l = ex * ex + ey * ey || 1, t = M.max(0, M.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / l)), D = M.hypot(a[0] + ex * t - x, a[1] + ey * t - y); if (!best || D < best[2]) best = [S[i - 1] + M.sqrt(l) * t, ((x - a[0]) * ey - (y - a[1]) * ex) / M.sqrt(l), D]; } return best; };
  return { P, S, len, at, dir, q, find };
}

// Sections: for each place, the roadway the line runs in, curb to curb, and what lies across a median.
function sections(G, line, twoway, other) {
  for (const q of line.q) {
    const nx = q.d[1], ny = -q.d[0]; q.n = [nx, ny]; q.jn = !!G.inter.at(q.x, q.y); const paved = G.all.spans(q.x, q.y, nx, ny, 32), M_ = G.med.spans(q.x, q.y, nx, ny, 32), free = minus(paved, M_).filter(s => s[1] - s[0] > 2);
    q.hid = !!G.hid.at(q.x, q.y); let me = free.find(s => s[0] <= 0 && s[1] >= 0); q.med = null;
    if (!me) { // the line runs along a median, or just off the pavement
      const l = free.filter(s => s[1] <= 0).pop(), r = free.find(s => s[0] >= 0); if (l && r && r[0] - l[1] < 24 && twoway) { q.L = l[0]; q.R = r[1]; q.med = [l[1], r[0]]; continue; } const c = [l, r].filter(Boolean).sort((a, b) => M.min(M.abs(a[0]), M.abs(a[1])) - M.min(M.abs(b[0]), M.abs(b[1])))[0]; if (c && M.min(M.abs(c[0]), M.abs(c[1])) < 2.5) me = c; else { q.L = q.R = null; continue; } }
    q.L = me[0]; q.R = me[1];
    if (twoway && M_.length) for (const s of free) { if (s === me) continue; const gap = s[0] > me[1] ? [me[1], s[0]] : [s[1], me[0]]; if (gap[1] - gap[0] > 14) continue; if (!M_.some(m => m[0] < gap[1] && m[1] > gap[0])) continue; const mid = (s[0] + s[1]) / 2; if (other(q.x + nx * mid, q.y + ny * mid, q.d, (s[1] - s[0]) / 2 + 1)) continue; q.L = M.min(q.L, s[0]); q.R = M.max(q.R, s[1]); if (!q.med || M.abs(gap[0] + gap[1]) < M.abs(q.med[0] + q.med[1])) q.med = gap; }
  }
}
// Running median, then a running mean, over places that count.
function smooth(q, key, ok, k = 4) { const v = q.map((p, i) => ok(p) ? p[key] : null), m = v.map((_, i) => median(v.slice(M.max(0, i - k), i + k + 1))); return m.map((a, i) => { let s = 0, n = 0; for (let j = M.max(0, i - 2); j <= M.min(m.length - 1, i + 2); j++) if (m[j] != null) { s += m[j]; n++; } return n ? s / n : null; }); }
function thin(P, e = .03) { if (P.length < 3) return P; const keep = new Uint8Array(P.length), st = [[0, P.length - 1]]; keep[0] = keep[P.length - 1] = 1; while (st.length) { const [a, b] = st.pop(), ex = P[b][0] - P[a][0], ey = P[b][1] - P[a][1], l = M.hypot(ex, ey) || 1; let w = e, k = -1; for (let i = a + 1; i < b; i++) { const d = M.abs((P[i][0] - P[a][0]) * ey - (P[i][1] - P[a][1]) * ex) / l; if (d > w) { w = d; k = i; } } if (k > 0) { keep[k] = 1; st.push([a, k], [k, b]); } } return P.filter((_, i) => keep[i]); }
// Split a line at tile edges. Each piece knows how far along the whole line it starts.
function split(P, TS) { const o = new Map(); let s = 0, cur = null, key = ''; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = M.hypot(b[0] - a[0], b[1] - a[1]), T = [0, 1]; for (const k of [0, 1]) { const lo = M.min(a[k], b[k]), hi = M.max(a[k], b[k]); for (let g = M.ceil(lo / TS); g * TS < hi; g++) if (g * TS > lo) T.push((g * TS - a[k]) / (b[k] - a[k])); } T.sort((x, y) => x - y); for (let j = 1; j < T.length; j++) { if (T[j] - T[j - 1] < 1e-7) continue; const at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], m = at((T[j] + T[j - 1]) / 2), k = M.floor(m[0] / TS) + '_' + M.floor(m[1] / TS); if (k !== key || !cur) { cur = { k, s: s + l * T[j - 1], P: [at(T[j - 1])] }; key = k; if (!o.has(k)) o.set(k, []); o.get(k).push(cur); } cur.P.push(at(T[j])); } s += l; } return [...o.values()].flat(); }
module.exports = { Shapes, inside, minus, load, lay, sections, smooth, median, quant, thin, split };
