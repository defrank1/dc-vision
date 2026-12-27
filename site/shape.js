// Real building shapes: roofs from the city's 2013 3D survey (checked against 2024 laser heights), split by today's footprints.
// shape/<tile>.bin: header, then per building [vertices, triangles, open edges] counts, then [kind|porch, r, g, b], then meshes at 5 cm.
(root => {
  const S = .05;
  function read(buf) {
    const D = new DataView(buf), n = D.getUint32(4, true), out = new Array(n); let o = 8 + n * 10;
    for (let i = 0; i < n; i++) {
      const h = 8 + i * 6, nv = D.getUint16(h, true), nt = D.getUint16(h + 2, true), ne = D.getUint16(h + 4, true), l = 8 + n * 6 + i * 4, k = D.getUint8(l);
      const s = out[i] = { k: k & 15, porch: k >> 4 & 3, seen: k >> 6 & 1, gone: k >> 7, col: k & 15 ? [D.getUint8(l + 1), D.getUint8(l + 2), D.getUint8(l + 3)] : null, V: null }; if (!nv) continue;
      const V = new Float32Array(nv * 3); for (let j = 0; j < nv * 3; j++) V[j] = D.getInt16(o + j * 2, true) * S; o += nv * 6;
      const w = nv < 256 ? 1 : 2, m = nt * 3 + ne * 2, I = new Uint16Array(m); for (let j = 0; j < m; j++) I[j] = w === 1 ? D.getUint8(o + j) : D.getUint16(o + j * 2, true); o += m * w;
      s.V = V; s.F = I.subarray(0, nt * 3); s.E = I.subarray(nt * 3); let z = 0; for (let j = 2; j < V.length; j += 3) z = Math.max(z, V[j]); s.top = z;
    }
    return out;
  }
  // Width of one window bay for each kind of front, in meters.
  const BAY = [2.7, 4.2, 1.5, 2.7, 5.4, 3.6, 4.6, 6, 4.8, 3.2, 3, 8, 3.6, 7.2, 4.2, 7.2, 4.8];
  const push = (B, x, y, z, u, c, H, zc, k) => { B.p.push(x, y, z); B.u.push(u); B.c.push(c[0], c[1], c[2], H); B.z.push(zc[0], zc[1], zc[2], k); return B.n++; };
  function add(B, s, col, zc) {
    const st = B.i.length, { V, F, E } = s, bay = BAY[s.k] || 2.7, base = B.n; for (let i = 0; i < V.length; i += 3) push(B, V[i], V[i + 2], -V[i + 1], -1, col, 0, zc, s.k);
    for (const i of F) B.i.push(base + i);
    for (let e = 0; e < E.length; e += 2) { const a = E[e] * 3, b = E[e + 1] * 3, za = V[a + 2], zb = V[b + 2]; if (Math.max(za, zb) < .4) continue; const L = Math.hypot(V[b] - V[a], V[b + 1] - V[a + 1]); if (L < .06) continue;
      const w = L < bay * .7 ? 0 : Math.max(1, Math.round(L / bay)) * bay, H = Math.min(255, Math.round(Math.min(za, zb) * 2)), q = [[a, 0, 0], [a, za, 0], [b, 0, w], [b, zb, w]].map(v => push(B, V[v[0]], v[1], -V[v[0] + 1], v[2], col, H, zc, s.k)); B.i.push(q[0], q[2], q[1], q[2], q[3], q[1]); }
    return [st, B.i.length - st];
  }
  // Roof facts a detailed house needs: where its walls stop, and the sloped surfaces above that.
  function roof(s) {
    if (s.R !== undefined) return s.R; if (!s.V) return s.R = null; const { V, F } = s, fl = [], sl = [];
    for (let i = 0; i < F.length; i += 3) { const [a, b, c] = [F[i] * 3, F[i + 1] * 3, F[i + 2] * 3], ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], vx = V[c] - V[a], vy = V[c + 1] - V[a + 1], vz = V[c + 2] - V[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, A = Math.abs(nz) / 2, l = Math.hypot(nx, ny, nz); if (A < .02) continue; const lo = Math.min(V[a + 2], V[b + 2], V[c + 2]); (Math.abs(nz) / l < .96 ? sl : fl).push([lo, A, i]); }
    const sum = a => a.reduce((q, r) => q + r[1], 0), Af = sum(fl), As = sum(sl), at = (a, f) => { a.sort((p, q) => p[0] - q[0]); let k = 0; const t = sum(a) * f; for (const q of a) { k += q[1]; if (k >= t) return q[0]; } return 0; };
    const pitched = As > .45 * (Af + As), hi = sl.filter(q => q[0] > 2.6), eave = pitched ? at(hi.length ? hi : sl, .3) : at(fl.filter(q => q[0] > 2.6).length ? fl.filter(q => q[0] > 2.6) : fl, .55);
    if (!(eave > 2.4 && eave < 16)) return s.R = null; const T = []; for (let i = 0; i < F.length; i += 3) { const z = [0, 1, 2].map(j => V[F[i + j] * 3 + 2]); if (Math.max(...z) > eave + .3) T.push(i); }
    return s.R = { pitched, eave, T };
  }
  root.Shape = { read, add, roof, BAY };
})(window);
