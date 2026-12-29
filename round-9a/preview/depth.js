// Round 7D. Real depth on the few larger existing buildings nearest the viewer.
// Every opening sits exactly where front() in app.js paints it: this file repeats those numbers, reads the wall positions, bay
// spacing, height, kind and color back out of the tile's own mesh, and draws with a copy of the tile's own shader. So the switch
// from far to near moves glass back and trim forward and leaves the design, colors and roofs alone.
(root => {
  const T = root.THREE; let X = null;
  const own = new Map();      // tile:index -> { t, i, mesh, tris }
  let queue = [], job = null, ready = [], last = '', stood = null, was7 = null;   // stood: where the camera was at the last choice
  const LIM = low => low ? { n: 12, tris: 3e5, near: 100 } : { n: 24, tris: 6e5, near: 175 };
  const fr = Math.fround, fract = v => v - Math.floor(v);
  const hash = (a, b) => { let x = fr(fract(fr(a * fr(.1031)))), y = fr(fract(fr(b * fr(.1137)))); const d = fr(fr(x * fr(y + 33.33)) + fr(y * fr(x + 33.33))); x = fr(x + d); y = fr(y + d); return fract(fr(fr(fr(x + y) * x) * 7)); };
  const DARK = [44, 47, 50], BRONZE = [74, 66, 58], CREAM = [214, 210, 199], STONE = [202, 195, 178];

  // ---------- material: the tile's own shader, told which surface it is on ----------
  // pt = part (0 as painted, 1 wall, 2 glass, 3 plain color), recess in cm, contact shade, spare. fy = height the painting is read at.
  function material(t) {
    if (t.depthM) return t.depthM; if (!material.after && X.ren) { material.after = true; const S = new T.Scene(), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3)); S.add(new T.Mesh(g, t.roofKit = t.roofKit || root.Kit.material(X.U, t))); if (X.kit) S.add(new T.Mesh(g, X.kit())); try { X.ren.compile(S, X.cam); } catch (e) { /* only an ordering matter */ } g.dispose(); }   // three.js draws in the order shaders were first compiled, and where two walls share a plane the first one wins: houses always come first. The second copy is never thrown away, so the order lasts
    const s = t.mesh.material; let v = s.vertexShader, f = s.fragmentShader;
    const sub = (a, b) => { if (!f.includes(a)) throw Error('depth shader: ' + a.slice(0, 50)); f = f.replace(a, b); };
    v = v.replace('attribute float along;', 'attribute float along,fy;attribute vec4 pt;attribute vec2 nr;varying vec4 vT;varying float vY;varying vec2 vN;').replace('vP=position;', 'vP=position;vT=pt;vY=fy;vN=nr;');
    sub('varying float vH,vU,vK;', 'varying float vH,vU,vK;varying vec4 vT;varying float vY;varying vec2 vN;');
    sub('vec3 c;float glow=0.;', `vec3 c;float glow=0.,P=floor(vT.x*255.+.5);{vec3 wn=vec3(vN.x,0.,vN.y);if(dot(n,wn)>.998)n=normalize(wn);}   // the wall's own direction: steadier than one worked out per pixel
      if(P==3.){vec3 al=q_light>.5?toL(vC):vC;al*=vT.z;c=q_light>.5?litL(al,n,vW,0.,n):litC(al,n,vW,0.);gl_FragColor=fin(c,vec3(0.),vW,vec3(.13,.16,.26));if(zc>.01)gl_FragColor.rgb=mix(gl_FragColor.rgb,overL(vZ,n,vW),zc*.5*exp(-pow(distance(cameraPosition,vW)/9000.,2.)));return;}`);
    sub('y=vP.y,H=vH*.5', 'y=vY,H=vH*.5');
    sub('wl,gl,shn,spec,dk,id,bay,F,g0,blur);\n', 'wl,gl,shn,spec,dk,id,bay,F,g0,blur);if(P==4.){front(k,floor(vU/bay)*bay+mod(vU,.44),y,H,wu,wy,D,near_,wl,gl,shn,spec,dk,id,bay,F,g0,blur);if(k>4.5&&k<5.5)wl=vC;gl=0.;}if(P==1.){gl=0.;}else if(P==2.){gl=1.;}\n');
    sub('vU+.17*dot(', 'vU+(P==2.?vT.y*2.55:.17)*dot('); sub('y+.17*sunD.y', 'y+(P==2.?vT.y*2.55:.17)*sunD.y');
    sub('tx=mix(vec3(1.),tx,.85);}', 'tx=mix(vec3(1.),tx,.85);}else if(la<1.5)tx=mix(vec3(1.),tx,mix(.35,1.,smoothstep(12.,60.,D)));'); sub('n,tu,vec3(0.,1.,0.),.75*(1.-D/110.)', 'n,tu,vec3(0.,1.,0.),(la<.5?.75*smoothstep(38.,62.,D):la<1.5?.3:.75)*(1.-D/110.)');
    sub('float bf=1.-smoothstep(.02,.07,max(wu,wy));', 'float bf=(1.-smoothstep(.02,.07,max(wu,wy)))*smoothstep(38.,62.,D);');
    sub('al*=q_light>.5?tx:toS(tx);', 'if(la<.5&&D<62.&&q_light>.5){float nb=1.-smoothstep(38.,62.,D);float mo=dot(al,vec3(.3,.59,.11));al=mix(al*tx,bondL(mix(vec3(mo),al,mix(1.,.84,nb)),vec2(vU,y),sd,D),nb);}else al*=q_light>.5?tx:toS(tx);');
    sub('void main(){vec3 n=', root.Kit.BOND + SHOP + 'void main(){vec3 n=');
    sub('al*=1.-under;', 'al*=(1.-under)*vT.z;');
    sub('c=mix(base,gc,gl);float lit', `float sf=0.;if(P==2.&&q_glass>.5&&q_light>.5&&k>1.5&&k<11.&&y<g0-.05&&D<95.){sf=1.-smoothstep(45.,95.,D);gc=mix(gc,shopL(vW,dot(vW,tu),y,g0-.05,n,tu,floor(vC.g*77.)+floor(vC.r*31.),ao,sh_),sf);}
      gc*=vT.z;c=mix(base,gc,gl);float lit`);
    sub('glow=mix(.14,lit,1.-blur)*gl*night;', 'glow=mix(.14,lit,1.-blur)*gl*night*(1.-.75*sf);');
    sub('else{float u=vU/2.7,', 'else{float u=P==4.?floor(vU/2.7)+mod(vU,.44)/2.7:vU/2.7,'); sub('float w=max(fwidth(u),fwidth(v)),a=min(.12,w);', 'float w=max(fwidth(vU)/2.7,fwidth(v)),a=min(.12,w);');
    const k = f.indexOf('else{float u=P==4.?'); if (k < 0) throw Error('depth shader: plain fronts');
    f = f.slice(0, k) + f.slice(k).replace(/vP\.y/g, 'vY').replace('m=mix(.22,m,fade);', 'm=mix(.22,m,fade);if(P==1.||P==4.)m=0.;else if(P==2.)m=1.;').replace('float top_=', 'al*=vT.z;float top_=');
    return t.depthM = new T.ShaderMaterial({ extensions: { derivatives: true }, side: T.DoubleSide, uniforms: s.uniforms, vertexShader: v, fragmentShader: f });
  }

  const SHOP = root.Kit.SHOP;

  // ---------- one building ----------
  const sheet = () => ({ p: [], c: [], z: [], u: [], y: [], k: [], m: [], i: [], n: 0 });
  function geometry(B) { const g = new T.BufferGeometry(), at = (n, A, s, o) => g.setAttribute(n, new T.BufferAttribute(new A(B[o]), s, A === Uint8Array)); at('position', Float32Array, 3, 'p'); at('col', Uint8Array, 4, 'c'); at('zcol', Uint8Array, 4, 'z'); at('along', Float32Array, 1, 'u'); at('fy', Float32Array, 1, 'y'); at('pt', Uint8Array, 4, 'k'); g.setAttribute('nr', new T.BufferAttribute(new Int16Array(B.m), 2, true)); g.setIndex(new T.BufferAttribute(new Uint32Array(B.i), 1)); g.computeBoundingSphere(); return g; }

  // Height of a building at one spot. Many have low wings, so its overall height says little about what stands against a wall.
  function topAt(b, x, y) { const s = b.s; if (!s || !s.V) return b.h; const { V, F } = s; let z = 0; for (let j = 0; j < F.length; j += 3) { const a = F[j] * 3, c = F[j + 1] * 3, e = F[j + 2] * 3, d = (V[c + 1] - V[e + 1]) * (V[a] - V[e]) + (V[e] - V[c]) * (V[a + 1] - V[e + 1]); if (Math.abs(d) < 1e-5) continue; const l = ((V[c + 1] - V[e + 1]) * (x - V[e]) + (V[e] - V[c]) * (y - V[e + 1])) / d, m = ((V[e + 1] - V[a + 1]) * (x - V[e]) + (V[a] - V[e]) * (y - V[e + 1])) / d; if (l < -.001 || m < -.001 || l + m > 1.001) continue; z = Math.max(z, V[a + 2] * l + V[c + 2] * m + V[e + 2] * (1 - l - m)); } return z; }

  function* build(t, i, low) {
    const b = t.b[i], B = sheet(), g = t.mesh.geometry, P = g.attributes.position.array, U = g.attributes.along.array, C = g.attributes.col.array, Z = g.attributes.zcol.array, I = t.idx, [s0, n0] = b.rg, lot = t.lots[b.lot];
    // ---------- read the building back: roof triangles as they are, and its walls ----------
    const W = [], roof = [], map = new Map(); let v0 = I[s0];
    for (let j = s0; j < s0 + n0;) {
      const a = I[j]; if (U[a] < -.5) { roof.push(I[j], I[j + 1], I[j + 2]); j += 3; continue; }
      const q = I[j + 1], A = [P[a * 3], -P[a * 3 + 2]], D = [P[q * 3], -P[q * 3 + 2]], L = Math.hypot(D[0] - A[0], D[1] - A[1]); j += 6; v0 = a; if (L < .02) continue;
      W.push({ a: A, b: D, y0: P[a * 3 + 1], za: P[a * 3 + 4], zb: P[q * 3 + 4], w: U[q], L, H: C[a * 4 + 3] / 2, flip: false });
    }
    const wall = [C[v0 * 4], C[v0 * 4 + 1], C[v0 * 4 + 2]], zv = [Z[v0 * 4], Z[v0 * 4 + 1], Z[v0 * 4 + 2]], kd = Z[v0 * 4 + 3], seed = Math.abs(wall[0] * 7 + wall[1] * 13 + wall[2] * 3 + i * 31);
    for (const v of roof) { let m = map.get(v); if (m == null) { map.set(v, m = B.n++); B.p.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); B.c.push(C[v * 4], C[v * 4 + 1], C[v * 4 + 2], C[v * 4 + 3]); B.z.push(Z[v * 4], Z[v * 4 + 1], Z[v * 4 + 2], Z[v * 4 + 3]); B.u.push(U[v]); B.y.push(P[v * 3 + 1]); B.k.push(0, 0, 255, 0); B.m.push(0, 0); } B.i.push(m); }
    // own roof height over a point, and what stands just outside a wall
    const RT = []; for (let j = 0; j < roof.length; j += 3) { const q = [0, 1, 2].map(m => { const v = roof[j + m] * 3; return [P[v], -P[v + 2], P[v + 1]]; }), d = (q[1][1] - q[2][1]) * (q[0][0] - q[2][0]) + (q[2][0] - q[1][0]) * (q[0][1] - q[2][1]); if (Math.abs(d) > 1e-5) RT.push([q, d]); }
    const roofAt = (x, y) => { let z = -1; for (const [q, d] of RT) { const l = ((q[1][1] - q[2][1]) * (x - q[2][0]) + (q[2][0] - q[1][0]) * (y - q[2][1])) / d; if (l < -.001 || l > 1.001) continue; const m = ((q[2][1] - q[0][1]) * (x - q[2][0]) + (q[0][0] - q[2][0]) * (y - q[2][1])) / d; if (m < -.001 || l + m > 1.001) continue; z = Math.max(z, q[0][2] * l + q[1][2] * m + q[2][2] * (1 - l - m)); } return z; };
    const nextTo = (x, y) => { let z = 0; const c = t.grid.get(Math.floor(x / 60) + ',' + Math.floor(y / 60)); if (c) for (const j of c.b) { const o = t.b[j]; if (j !== i && o.h > z && X.inRing(o.r, x, y)) z = Math.max(z, topAt(o, x, y)); } return z; };
    // face every wall outward and mark the ones on the street
    const f = lot ? (lot.fr === undefined ? (lot.fr = X.Q.frame(lot.ring, lot.codes)) : lot.fr) : null, SE = [];
    if (lot) lot.ring.forEach((a, j) => { if (lot.codes[j] < 10) return; const q = lot.ring[(j + 1) % lot.ring.length], l = Math.hypot(q[0] - a[0], q[1] - a[1]); if (l > 1) SE.push([(q[1] - a[1]) / l, -(q[0] - a[0]) / l]); });
    for (const e of W) {
      const m = [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2], top = (e.za + e.zb) / 2, gap = z => z < 0 ? 99 : Math.abs(z - top); let tx = (e.b[0] - e.a[0]) / e.L, ty = (e.b[1] - e.a[1]) / e.L;
      const near = z => gap(z) < 1 ? 1 : 0; let A = 0, D = 0;   // look for the roof this wall holds up, on both sides, at several spots
      for (const k of [.1, .3, .5, .7, .9]) for (const d of [.12, .35]) { const x = e.a[0] + (e.b[0] - e.a[0]) * k, y = e.a[1] + (e.b[1] - e.a[1]) * k; A += near(roofAt(x + ty * d, y - tx * d)); D += near(roofAt(x - ty * d, y + tx * d)); }
      if (A !== D ? A > D : X.inRing(b.r, m[0] + ty * .12, m[1] - tx * .12) && !X.inRing(b.r, m[0] - ty * .12, m[1] + tx * .12)) { [e.a, e.b] = [e.b, e.a]; [e.za, e.zb] = [e.zb, e.za]; e.flip = true; tx = -tx; ty = -ty; }
      e.t = [tx, ty]; e.n = [ty, -tx]; e.s = e.w ? e.L / e.w : 1; e.cov = new Map();
    }
    // The survey often lays two walls of one building on the same line, a tall one and a lower one. Only the taller is drawn where they overlap.
    W.forEach((e, a) => { e.dup = []; W.forEach((o, b_) => { if (o === e || e.t[0] * o.t[0] + e.t[1] * o.t[1] < .995) return; const h = o.za + o.zb - e.za - e.zb; if (h < -.02 || Math.abs(h) <= .02 && b_ < a) return; const at = p => [(p[0] - e.a[0]) * e.t[0] + (p[1] - e.a[1]) * e.t[1], (p[0] - e.a[0]) * e.n[0] + (p[1] - e.a[1]) * e.n[1]], p = at(o.a), q = at(o.b); if (Math.abs(p[1]) > .16 || Math.abs(q[1]) > .16) return; const x0 = Math.max(0, p[0]), x1 = Math.min(e.L, q[0]); if (x1 - x0 > .1) e.dup.push({ x0, x1, z: Math.min(o.za, o.zb) }); }); });
    const cover = (e, x) => { for (const d of e.dup) if (x > d.x0 - .01 && x < d.x1 + .01) return 99; const q = Math.round(x * 4); let z = e.cov.get(q); if (z == null) { const px = e.a[0] + e.t[0] * x + e.n[0] * .25, py = e.a[1] + e.t[1] * x + e.n[1] * .25; e.cov.set(q, z = Math.max(roofAt(px, py), nextTo(px, py))); } return z; };
    const onStreet = e => !SE.length && !f || SE.some(n => n[0] * e.n[0] + n[1] * e.n[1] > .75) || !!f && -(e.n[0] * f.n[0] + e.n[1] * f.n[1]) > .7;
    const node = p => Math.round(p[0] * 10) + ',' + Math.round(p[1] * 10), from = new Map();
    for (const e of W) { const q = node(e.a); if (!from.has(q)) from.set(q, []); from.get(q).push(e); e.out = cover(e, e.L / 2) < Math.min(e.za, e.zb) - .5; e.st = onStreet(e); }
    // corner angles, so moldings meet in a true miter
    const turn = (e, o) => Math.atan2(e.t[0] * o.t[1] - e.t[1] * o.t[0], e.t[0] * o.t[0] + e.t[1] * o.t[1]);
    for (const e of W) { const L = (from.get(node(e.b)) || []).filter(o => o !== e && o.out && Math.abs(o.za - e.zb) < .35); if (!L.length || !e.out) continue; const o = L.sort((p, q) => Math.abs(turn(e, p)) - Math.abs(turn(e, q)))[0], a = turn(e, o); if (Math.abs(a) > 2.3 || o.pv) continue; e.m1 = Math.tan(a / 2); e.nx = o; o.m0 = e.m1; o.pv = e; }
    const many = W.reduce((s, e) => s + (e.out ? e.L * e.za : 0), 0) > 3500;
    yield;

    // ---------- drawing on a wall: x along it, y up, z out ----------
    let E = null, Hb = 0; const un = x => { const u = E.w ? Math.max(0, Math.min(E.w, x / E.s)) : 0; return E.flip ? E.w - u : u; };
    // corner: [x, y, z, across, up, shade]. "across" and "up" are where on the painted front its color is read.
    const vert = (q, part, d, col) => { const e = E, c = col || wall; B.p.push(e.a[0] + e.t[0] * q[0] + e.n[0] * q[2], q[1], -(e.a[1] + e.t[1] * q[0] + e.n[1] * q[2])); B.c.push(c[0], c[1], c[2], Hb); B.z.push(zv[0], zv[1], zv[2], kd); B.u.push(un(q[3])); B.y.push(q[4]); B.k.push(part, Math.min(255, d * 100) | 0, Math.max(0, Math.min(255, q[5] * 255)) | 0, 0); B.m.push(e.n[0] * 32767 | 0, -e.n[1] * 32767 | 0); return B.n++; };
    const quad = (a, b_, c, d, part = 1, dep = 0, col) => { const s = vert(a, part, dep, col); vert(b_, part, dep, col); vert(c, part, dep, col); vert(d, part, dep, col); B.i.push(s, s + 1, s + 2, s, s + 2, s + 3); };
    const face = (x0, x1, y0, y1, z, part = 1, dep = 0, col, ao = 1, at = ao) => quad([x0, y0, z, x0, y0, ao], [x1, y0, z, x1, y0, ao], [x1, y1, z, x1, y1, at], [x0, y1, z, x0, y1, at], part, dep, col);
    // a projecting block. fy says where on the painting to read its color
    const block = (x0, x1, y0, y1, z0, z1, part = 1, col, fy = y => y, under = true) => {
      const a = fy(y0), c = fy(y1);
      quad([x0, y0, z1, x0, a, 1], [x1, y0, z1, x1, a, 1], [x1, y1, z1, x1, c, 1], [x0, y1, z1, x0, c, 1], part, 0, col);
      quad([x1, y0, z1, x1, a, .95], [x1, y0, z0, x1, a, .8], [x1, y1, z0, x1, c, .8], [x1, y1, z1, x1, c, .95], part, 0, col);
      quad([x0, y0, z0, x0, a, .8], [x0, y0, z1, x0, a, .95], [x0, y1, z1, x0, c, .95], [x0, y1, z0, x0, c, .8], part, 0, col);
      quad([x0, y1, z1, x0, c, 1], [x1, y1, z1, x1, c, 1], [x1, y1, z0, x1, c, .9], [x0, y1, z0, x0, c, .9], part, 0, col);
      if (under) quad([x0, y0, z0, x0, a, .5], [x1, y0, z0, x1, a, .5], [x1, y0, z1, x1, a, .75], [x0, y0, z1, x0, a, .75], part, 0, col);
    };
    // a molding along the wall. prof: [z, y, fy] from the bottom up. Ends follow the miter; free ends are closed.
    const mold = (prof, x0, x1, m0, m1, slope, cap) => {
      const e = E, X0 = z => x0 - (m0 || 0) * z, X1 = z => x1 + (m1 || 0) * z, up = x => slope ? (e.zb - e.za) * Math.max(0, Math.min(1, x / e.L)) : 0;
      for (let j = 0; j < prof.length - 1; j++) { const [z, y, v] = prof[j], [Z_, Y, V] = prof[j + 1], ao = Y - y < Math.abs(Z_ - z) * .8 && Z_ > z ? .68 : 1; quad([X0(z), y + up(X0(z)), z, x0, v, ao], [X1(z), y + up(X1(z)), z, x1, v, ao], [X1(Z_), Y + up(X1(Z_)), Z_, x1, V, ao], [X0(Z_), Y + up(X0(Z_)), Z_, x0, V, ao], ...(cap && Z_ < z ? [3, 0, cap] : [])); }
      for (const [free, F, x] of [[m0 == null, X0, x0], [m1 == null, X1, x1]]) if (free) for (let j = 1; j < prof.length - 1; j++) { const k = [prof[0], prof[j], prof[j + 1]].map(o => vert([F(o[0]), o[1] + up(x), o[0], x, o[2], .85], 1, 0)); B.i.push(...k); }
    };
    // a frame bar: its face and the two long edges
    let thin = low;
    const strip = (x0, x1, y0, y1, z0, z1, col, part = 3) => {
      face(x0, x1, y0, y1, z1, part, 0, col); if (thin) return;
      if (x1 - x0 > y1 - y0) { quad([x0, y1, z1, x0, y1, .9], [x1, y1, z1, x1, y1, .9], [x1, y1, z0, x1, y1, .6], [x0, y1, z0, x0, y1, .6], part, 0, col); quad([x0, y0, z0, x0, y0, .5], [x1, y0, z0, x1, y0, .5], [x1, y0, z1, x1, y0, .75], [x0, y0, z1, x0, y0, .75], part, 0, col); }
      else { quad([x1, y0, z1, x1, y0, .9], [x1, y0, z0, x1, y0, .6], [x1, y1, z0, x1, y1, .6], [x1, y1, z1, x1, y1, .9], part, 0, col); quad([x0, y0, z0, x0, y0, .6], [x0, y0, z1, x0, y0, .9], [x0, y1, z1, x0, y1, .9], [x0, y1, z0, x0, y1, .6], part, 0, col); }
    };
    // the sides, head and floor of a recess, darker toward the back
    const reveal = (x0, x1, y0, y1, d, head = true, lo = .58) => {
      const k = Math.min(d, .5);
      quad([x0, y0, -d, x0 - k, y0, lo], [x0, y0, 0, x0, y0, .92], [x0, y1, 0, x0, y1, .92], [x0, y1, -d, x0 - k, y1, lo * .85]);
      quad([x1, y0, 0, x1, y0, .92], [x1, y0, -d, x1 + k, y0, lo], [x1, y1, -d, x1 + k, y1, lo * .85], [x1, y1, 0, x1, y1, .92]);
      if (head) quad([x0, y1, -d, x0, y1 + .05, lo * .75], [x1, y1, -d, x1, y1 + .05, lo * .75], [x1, y1, 0, x1, y1 + .02, .8], [x0, y1, 0, x0, y1 + .02, .8]);
      quad([x0, y0, 0, x0, y0 - .02, 1], [x1, y0, 0, x1, y0 - .02, 1], [x1, y0, -d, x1, y0 - .05, lo + .15], [x0, y0, -d, x0, y0 - .05, lo + .15]);
    };
    const glass = (x0, x1, y0, y1, z, d) => { const m = y1 - Math.min(.35, (y1 - y0) * .3); face(x0, x1, y0, m, z, 2, d, null, 1); face(x0, x1, m, y1, z, 2, d, null, 1, .76); };
    const frame = (x0, x1, y0, y1, z, w, col, part) => { strip(x0, x0 + w, y0, y1, z, z + .05, col, part); strip(x1 - w, x1, y0, y1, z, z + .05, col, part); strip(x0 + w, x1 - w, y0, y0 + w * 1.25, z, z + .05, col, part); strip(x0 + w, x1 - w, y1 - w, y1, z, z + .05, col, part); };

    // ---------- openings: the same numbers as front() ----------
    function openings(e) {
      const O = [], w = e.w, H = e.H, lim_ = Math.min(e.za, e.zb) - .1; if (!w) return O; const bays = (s, fn) => { for (let j = 0; j < w / s - .02; j++) fn(j, j * s); };
      const put = (u0, u1, y0, y1, o) => { const y1_ = Math.max(y0, y1); u0 = Math.max(0, u0); u1 = Math.min(u1, w); y1 = Math.min(y1, lim_); const x0 = (e.flip ? w - u1 : u0) * e.s, x1 = (e.flip ? w - u0 : u1) * e.s; O.push({ x0, x1, y0, y1, ...o, shut: y1 - y0 < .35 || x1 - x0 < .3, full: y1_ }); };
      const floors = (g, F, lim, fn) => { for (let j = 0; j < 40; j++) { const y = g + j * F; if (y > H - lim) break; fn(j, y); } };
      const dk = seed % 3 ? DARK : BRONZE, sash = seed % 5 < 3 ? CREAM : DARK;
      if (kd === 0) { if (H >= 3.5) bays(2.7, (j, u) => { const q = { d: .15, fr: CREAM, rows: 1, sill: { x: .08, h: .12, p: .07, c: STONE } }; put(u + .648, u + 2.052, .864, Math.min(2.88, H - .9), q); floors(3.6, 3.2, .9, (n, y) => put(u + .648, u + 2.052, y + .768, Math.min(y + 2.56, H - .9), q)); }); }
      else if (kd === 1) bays(4.2, (j, u) => { const q = { fr: BRONZE, cols: 2 }; put(u + 1.35, u + 2.85, 1.3, 4, { ...q, d: .28 }); floors(5.4, 5.1, 2.6, (n, y) => put(u + 1.25, u + 2.95, y + 1, Math.min(y + 4.1, H - 2.6), { ...q, d: .32, sur: [.3, .1], trans: [y + 3] })); });
      else if (kd === 2) bays(6, (j, u) => put(u + .3, u + 5.7, .05, 4.9, { d: .7, fr: DARK, pitch: 1.5, trans: [3.1], shop: 1, base: .14 }));
      else if (kd === 3) bays(2.7, (j, u) => { put(u + .5, u + 2.2, .9, 3.3, { d: .24, fr: DARK, cols: 2, trans: [2.6] }); floors(4.2, 3.3, 1.1, (n, y) => put(u + .72, u + 1.98, y + .85, Math.min(y + 2.65, H - 1.1), { d: .18, fr: sash, rows: 1, sill: { x: .12, y0: y + .68, y1: y + .85, p: .09 }, head: { x: .12, y0: y + 2.65, y1: y + 2.92, p: .035 } })); });
      else if (kd === 4) bays(5.4, (j, u) => { put(u + .35, u + 5.05, .06, 3.7, { d: .45, fr: dk, pitch: 1.35, base: .4, trans: [2.85], shop: 1 }); floors(4.4, 3.6, .9, (n, y) => put(u + .16, u + 5.24, y + 1.05, Math.min(y + 2.75, H - .9), { d: .34, fr: null, fw: .05, muls: [u + 1.35, u + 2.7, u + 4.05], })); });
      else if (kd === 5) {
        bays(7.2, (j, u) => put(u + .35, u + 6.85, .06, 4.1, { d: .4, fr: dk, pitch: 1.6, base: .3, trans: [3], shop: 1 }));
        floors(4.6, 3.15, .6, (n, y) => bays(3.6, (j, u) => { const sh = hash(j, Math.floor(n / 2)) < .5 ? 0 : .55, bal = hash(j * 1.7, 3) >= .62, x0 = u + .18 + sh * .6; put(x0, u + 2.95 + sh, y + .32, Math.min(y + 2.86, H - .6), { d: bal ? 1.15 : .17, fr: dk, muls: [x0 + 1.38], trans: bal ? [] : [y + .95], bal: bal ? y : null, sill: bal ? null : { x: .03, h: .07, p: .05, c: null } }); }));
      }
      else if (kd === 6) { const hh = Math.max(2.4, H * .68); if (H >= 4.4) bays(4.6, (j, u) => put(u + 1.58, u + 3.02, 1.9, hh - .99, { d: .34, arch: .72, fr: DARK, cols: 3, sill: { x: .1, h: .16, p: .08, c: STONE } })); }
      else if (kd === 7) bays(6, (j, u) => { if (H >= 5) put(u + .8, u + 5.2, H - 2.5, H - 1.3, { d: .16, fr: DARK, pitch: .88 }); if (hash(j, 9) >= .7) put(u + 1.3, u + 4.7, .02, Math.min(3.6, H - 2.8), { d: .22, door: 1 }); });
      else if (kd === 8) bays(4.8, (j, u) => floors(1.2, 4.1, 1, (n, y) => put(u + .7, u + 4.1, y + .8, Math.min(y + 3.25, H - 1), { d: .22, fr: sash, muls: [u + 1.833, u + 2.967], trans: [y + 2.45], sill: { x: .2, y0: y + .58, y1: y + .8, p: .1 }, head: { x: .2, y0: y + 3.25, y1: y + 3.55, p: .05 } })));
      else if (kd === 9) { const g = [dk, [58, 70, 62], DARK][seed % 3]; bays(3.2, (j, u) => { put(u + .14, u + 3.06, .06, 2.9, { d: .32, fr: g, pitch: 1.35, base: .55, trans: [2.32], shop: 1 }); floors(4, 3.3, .9, (n, y) => put(u + 1.05, u + 2.15, y + .75, Math.min(y + 2.5, H - .9), { d: .17, fr: sash, rows: 1, sill: { x: .1, h: .12, p: .09, c: STONE }, head: { x: .1, y0: y + 2.5, y1: y + 2.72, p: .05 } })); }); }
      else if (kd === 11) bays(8, (j, u) => floors(0, 3.2, .7, (n, y) => put(u + .3, u + 7.7, y + 1.15, Math.min(y + 2.75, H - .7), { d: 2.4, deck: 1 })));
      else if (kd === 14) { const S = Math.min(5.2, H * .56); bays(4.2, (j, u) => put(u + .64, u + 3.56, .56, S + .34, { d: .4, arch: 1.16, fr: DARK, pitch: .7, trans: [1.7, 2.9, 4.1].filter(q => q < S) })); }
      else if (kd === 15) bays(7.2, (j, u) => { const q = { d: .24, fr: DARK, pitch: 1.8 }; put(u + .16, u + 7.04, .18, 4.6, { ...q, trans: [3.2] }); floors(5.2, 4.5, .75, (n, y) => put(u + .16, u + 7.04, y + .5, Math.min(y + 3.55, H - .75), q)); });
      else if (kd === 16) bays(4.8, (j, u) => { put(u + .8, u + 4, .55, 4.8, { d: .5, fr: DARK, pitch: 1.2, trans: [3.4] }); floors(5.8, 3.85, 2, (n, y) => put(u + .41, u + 4.39, y + .62, Math.min(y + 2.95, H - 2), { d: .45, fr: DARK, pitch: 1.2 })); });
      return O;
    }
    const archTop = (e, o) => { if (!o.arch) return o.y1; const r = Math.min(o.arch, Math.min(e.za, e.zb) - .3 - o.y1); return r > .2 ? o.y1 + r : o.y1; };

    // ---------- draw one opening ----------
    function fill(e, o, entry) {
      thin = low || o.y0 > 15 || many && o.y0 > 5; const { x0, x1, y0, y1, d } = o, z = -d, w = x1 - x0, cx = (x0 + x1) / 2, fw = o.fw || Math.min(.065, w * .06), part = o.fr ? 3 : 1, fc = o.fr, yt = archTop(e, o), curve = x => yt > y1 ? y1 + (yt - y1) * Math.sqrt(Math.max(0, 1 - ((x - cx) / (w / 2)) ** 2)) : y1;
      if (o.deck) { reveal(x0, x1, y0, y1, d, true, .22); face(x0, x1, y0, y1, z, 3, 0, [36, 38, 40], .7); strip(x0, x1, y0 + .42, y0 + .5, -.1, -.03, [92, 94, 95]); return; }
      if (o.door) { reveal(x0, x1, y0, y1, d); const n = Math.max(3, Math.round((y1 - y0) / .3)); for (let q = 0; q < n; q++) { const a = y0 + (y1 - y0) * q / n, c = y0 + (y1 - y0) * (q + 1) / n; quad([x0, a, z, x0, a, .8], [x1, a, z, x1, a, .8], [x1, c, z + .03, x1, c, 1], [x0, c, z + .03, x0, c, 1]); quad([x0, c, z, x0, c, .6], [x1, c, z, x1, c, .6], [x1, c, z + .03, x1, c, .6], [x0, c, z + .03, x0, c, .6]); } return; }
      let lights; if (o.muls) lights = o.muls.map(u => (e.flip ? e.w - u : u) * e.s).filter(x => x > x0 + .15 && x < x1 - .15).sort((p, q) => p - q); else { const n = o.pitch ? Math.max(1, Math.round(w / o.pitch)) : Math.max(1, Math.min(o.cols || 1, Math.round(w / .4))); lights = Array.from({ length: n - 1 }, (_, j) => x0 + w * (j + 1) / n); }
      const trans = (o.trans || []).filter(y => y > y0 + .3 && y < y1 - .25), base = o.base || 0;
      if (yt > y1) for (let q = 0; q < 10; q++) { // arched top: wall fills the corners, and the curve gets its own depth
        const at = k => { const a = Math.PI * (1 - k / 10); return [cx + Math.cos(a) * w / 2, y1 + Math.sin(a) * (yt - y1)]; }, [xa, ya] = at(q), [xb, yb] = at(q + 1);
        quad([xa, ya, 0, xa, ya, 1], [xb, yb, 0, xb, yb, 1], [xb, yt, 0, xb, yt, 1], [xa, yt, 0, xa, yt, 1]); quad([xa, ya, z, xa, ya, .5], [xb, yb, z, xb, yb, .5], [xb, yb, 0, xb, yb, .85], [xa, ya, 0, xa, ya, .85]); quad([xa, ya - fw, z + .05, xa, ya, 1], [xb, yb - fw, z + .05, xb, yb, 1], [xb, yb, z + .05, xb, yb, 1], [xa, ya, z + .05, xa, ya, 1], part, 0, fc); }
      reveal(x0, x1, y0, y1, d, yt === y1, o.bal != null ? .5 : .58);
      let gaps = [[x0, x1]];
      if (entry) { // a set-back entrance between two lights: glazed sides, a door with a kick rail, a transom above
        const E_ = [x0, ...lights, x1], off = j => Math.abs((E_[j] + E_[j + 1]) / 2 - cx); let a = 0; for (let j = 1; j < E_.length - 1; j++) if (off(j) < off(a) - .01) a = j;
        const p = E_[a] + .02, q = E_[a + 1] - .02, back = z - Math.min(1, 1.35 - d), dh = Math.min(2.28, y1 - .1), dw = Math.min(1.02, q - p - .12), da = (p + q) / 2 - dw / 2, db = da + dw;
        gaps = [[x0, E_[a]], [E_[a + 1], x1]].filter(g => g[1] - g[0] > .2);
        for (const [xf, xb] of [[p, da - .05], [q, db + .05]]) { quad([xb, base, back, xb, base, .6], [xf, base, z, xf, base, .9], [xf, y1, z, xf, y1, .6], [xb, y1, back, xb, y1, .4], 2, .3); quad([xb, y0, back, xb, y0, .5], [xf, y0, z, xf, y0, .85], [xf, base, z, xf, base, .85], [xb, base, back, xb, base, .5]); for (const g of [[xb, back], [xf, z]]) strip(g[0] - .03, g[0] + .03, y0, y1, g[1] - .02, g[1] + .04, fc); }
        quad([p, y0, z, p, .4, .95], [q, y0, z, q, .4, .95], [db + .05, y0, back, db, .4, .55], [da - .05, y0, back, da, .4, .55], 3, 0, [150, 147, 140]); quad([da - .05, y1 - .01, back, da, y1, .4], [db + .05, y1 - .01, back, db, y1, .4], [q, y1 - .01, z, q, y1, .7], [p, y1 - .01, z, p, y1, .7]);
        face(da, db, y0, y1, back, 2, .5, null, .8, .5); face(da, db, y0, y0 + .26, back + .035, 3, 0, fc, .8); strip(da, da + .09, y0, dh, back, back + .04, fc); strip(db - .09, db, y0, dh, back, back + .04, fc); strip(da, db, dh - .07, dh + .04, back, back + .05, fc); strip(db - .16, db - .13, y0 + .85, y0 + 1.35, back + .04, back + .09, [150, 148, 142]);
      }
      for (const [a, c] of gaps) {
        const by = Math.max(y0, base), ls = lights.filter(x => x > a + .1 && x < c - .1); glass(a, c, by, y1, z, Math.min(d, .4));
        if (base > y0) { // the low wall under a shop window, with sunk panels
          const zb = z + Math.min(.12, d * .35); quad([a, y0, zb, a, y0, .72], [c, y0, zb, c, y0, .72], [c, base, zb, c, base - .02, 1], [a, base, zb, a, base - .02, 1]); quad([a, base, zb, a, base - .02, 1], [c, base, zb, c, base - .02, 1], [c, base, z, c, base - .02, .7], [a, base, z, a, base - .02, .7]);
          if (base > .3 && !low) { const E_ = [a, ...ls, c]; for (let j = 0; j < E_.length - 1; j++) { const p = E_[j] + .09, q = E_[j + 1] - .09, u = y0 + .1, v = base - .08; if (q - p < .25) continue; for (const g of [[p, q, v - .035, v], [p, q, u, u + .035], [p, p + .035, u, v], [q - .035, q, u, v]]) strip(...g, zb, zb + .025, null, 1); } } }
        frame(a, c, by, y1, z, fw, fc, part);
        for (const x of ls) strip(x - fw * .5, x + fw * .5, by, curve(x), z, z + .06, fc, part);
        for (const y of trans) strip(a + fw, c - fw, y - fw * .5, y + fw * .5, z, z + .055, fc, part);
      }
      if (yt > y1) { const s = vert([cx, y1, z, cx, y1, 1], 2, d); for (let q = 0; q <= 10; q++) { const a = Math.PI * q / 10, x = cx + Math.cos(a) * w / 2, y = y1 + Math.sin(a) * (yt - y1); vert([x, y, z, x, y, .75], 2, d); if (q) B.i.push(s, s + q, s + q + 1); } }
      if (o.rows) { const m = (y0 + y1) / 2; strip(x0 + fw, x1 - fw, m - .028, m + .028, z, z + .075, fc, part); }   // meeting rail of a sash
      if (o.bal != null) { block(x0 - .05, x1 + .05, o.bal + .02, o.bal + .3, 0, .16); strip(x0, x1, y0 + 1.02, y0 + 1.07, .075, .125, DARK); strip(x0, x1, y0 + .06, y0 + .09, .085, .115, DARK); const n = Math.round(w / (thin ? .2 : .13)); for (let q = 0; q <= n; q++) { const x = x0 + w * q / n; face(x - .008, x + .008, y0 + .06, y0 + 1.03, .1, 3, 0, DARK); } }
      if (o.sur) { const [s, p] = o.sur, a = x0 - s * e.s, c = x1 + s * e.s; block(a, x0, y0 - .02, y1 + .3, 0, p * .6); block(x1, c, y0 - .02, y1 + .3, 0, p * .6); block(x0, x1, y1, y1 + .3, 0, p * .6); block(a - .06, c + .06, y1 + .3, y1 + .46, 0, p * 1.8, 1, null, () => y1 + .3); block(a - .04, c + .04, y0 - .2, y0 - .02, 0, p * 1.4, 1, null, () => y0 - .1); }
      if (o.sill) { const s = o.sill, a = s.y0 ?? y0 - s.h, c = s.y1 ?? y0; block(x0 - s.x * e.s, x1 + s.x * e.s, a, c, -.02, s.p, s.c ? 3 : 1, s.c, y => Math.max(a + .015, Math.min(c - .015, y))); }
      if (o.head && o.head.y1 < Math.min(e.za, e.zb) - .1 && y1 > o.head.y0 - .02) { const s = o.head; block(x0 - s.x * e.s, x1 + s.x * e.s, s.y0, s.y1, 0, s.p, 1, null, y => Math.max(s.y0 + .015, Math.min(s.y1 - .015, y))); }
    }

    const metal = wall.map(v => Math.min(235, v * .7 + 78) | 0);

    // ---------- one wall ----------
    // [height above the wall top, projection, where the painted top edge is read (meters below its top)]
    const CORNICE = { 9: [[0, -.52, .39], [.07, -.48, .38], [.07, -.36, .34], [.12, -.33, .3], [.24, -.17, .2], [.28, -.15, .15], [.28, .04, .03]], 3: [[0, -1.02, 1], [.09, -.96, .9], [.09, -.76, .72], [.16, -.7, .7], [.34, -.44, .5], [.42, -.4, .4], [.42, -.16, .2], [.47, -.12, .12], [.47, .04, .03]], 8: [[0, -.5, .48], [.08, -.47, .45], [.08, -.2, .2], [.14, -.16, .15], [.14, .05, .03]], 0: [[0, -.5, .44], [.07, -.46, .42], [.07, -.24, .2], [.16, -.14, .1], [.16, .05, .03]] }, COPING = [[0, -.14, .2], [.05, -.13, .15], [.05, .06, .03]];
    function side(e) {
      E = e; Hb = Math.round(e.H * 2); const lo = Math.min(e.za, e.zb), H = e.H;
      // where a lower part of the same building stands in front, the wall starts at that part's roof, or a deep recess would show it
      const hid = [], N_ = Math.max(3, Math.ceil(e.L / .6)); for (let q = 0; q < N_; q++) { const x = e.L * (q + .5) / N_, z = roofAt(e.a[0] + e.t[0] * x + e.n[0] * .15, e.a[1] + e.t[1] * x + e.n[1] * .15), p = hid[hid.length - 1]; if (z < 1) continue; if (p && p.q === q - 1 && Math.abs(p.z - z) < .2) { p.q = q; p.x1 = e.L * (q + 1) / N_; } else hid.push({ q, z, x0: e.L * q / N_, x1: e.L * (q + 1) / N_ }); }
      if (hid.length === 1 && hid[0].x1 - hid[0].x0 > e.L - .01 && hid[0].z > lo - .2) return; const raw = kd === 13 || kd === 10 || kd > 16 || kd === 2 || !e.w, cx0 = e.pv && e.m0 > .2, cx1 = e.nx && e.m1 > .2;
      const all = lo < 2 ? [] : openings(e), O = [], shut = [];
      // a neighbor, or a lower wing of the same building, closes only the openings that lie wholly behind it
      for (const o of all) (o.shut || Math.min(...[.1, .5, .9].map(q => cover(e, o.x0 + (o.x1 - o.x0) * q))) > o.y1 - .1 || e.dup.some(d => d.x0 < o.x1 && d.x1 > o.x0) ? shut : O).push(o);
      for (const o of O) { if (low && o.pitch) o.pitch *= 1.5; if (cx0) o.d = Math.min(o.d, Math.max(.12, o.x0 * .95)); if (cx1) o.d = Math.min(o.d, Math.max(.12, (e.L - o.x1) * .95)); }
      O.sort((p, q) => p.x0 - q.x0);
      // the wall with its openings cut out; pieces overlap by a few millimeters so no light leaks between them
      const cut = O.map(o => ({ x0: o.x0, x1: o.x1, y0: o.y0, y1: archTop(e, o) })).concat(hid.filter(h => h.z > .8).map(h => ({ x0: h.x0, x1: h.x1, y0: e.y0, y1: Math.min(h.z - .3, lo) })), e.dup.map(d => ({ x0: d.x0, x1: d.x1, y0: e.y0, y1: Math.min(d.z, lo) }))).sort((p, q) => p.x0 - q.x0), m = .004, part = raw ? 0 : 1, blank = raw ? [] : shut.filter(o => o.y0 > 3.9 || kd === 0 || kd === 8).map(o => ({ x0: Math.max(0, o.x0 - .32 * e.s), x1: Math.min(e.L, o.x1 + .32 * e.s), y0: Math.max(e.y0, o.y0 - .4), y1: Math.min(lo, Math.max(o.y1, o.full) + .5) })).filter(q => q.y1 - q.y0 > .02), ys = [...new Set([e.y0, lo, ...cut.flatMap(c => [c.y0, c.y1]), ...blank.flatMap(c => [c.y0, c.y1])].map(y => Math.round(y * 1000) / 1000))].filter(y => y >= e.y0 - .001 && y <= lo + .001).sort((p, q) => p - q);
      // over a closed opening the wall is read from the pier beside it, so its painted sill, head and frame go too
      const plain = (a, c, y0, y1) => { let x = a; const my = (y0 + y1) / 2; for (const q of blank.filter(q => q.y0 < my && q.y1 > my && q.x1 > a && q.x0 < c).sort((p, q) => p.x0 - q.x0)) { const l = Math.max(x, q.x0), h = Math.min(c, q.x1); if (h <= l) continue; if (l > x + .001) face(x, l, y0, y1, 0, part); face(l, h, y0, y1, 0, 4); x = h; } if (c > x + .001) face(x, c, y0, y1, 0, part); };
      for (let j = 0; j < ys.length - 1; j++) { const a = ys[j], c = ys[j + 1]; let x = 0; for (const q of [...cut.filter(q => q.y0 < c - .002 && q.y1 > a + .002), { x0: e.L, x1: e.L }]) { if (q.x0 - x > .004) plain(Math.max(0, x - m), Math.min(e.L, q.x0 + m), Math.max(e.y0, a - m), Math.min(lo, c + m)); x = Math.max(x, q.x1); } }
      if (Math.abs(e.za - e.zb) > .01) quad([0, lo - .01, 0, 0, lo, 1], [e.L, lo - .01, 0, e.L, lo, 1], [e.L, e.zb, 0, e.L, e.zb, 1], [0, e.za, 0, 0, e.za, 1], part);
      // one set-back entrance on a street shopfront, kept away from the corners
      const S = e.st ? O.filter(o => o.shop && o.x1 - o.x0 > 2) : [], S1 = S.filter(o => o.x0 > 1.2 && e.L - o.x1 > 1.2), S2 = S1.length ? S1 : cx0 || cx1 ? [] : S, ent = S2[seed % (S2.length || 1)];
      for (const o of O) fill(e, o, !!ent && o === ent);
      if (!e.out || lo < 2) return;
      // ---------- trim that runs along the wall ----------
      const open = y => { let a = 0, c = e.L; const st = Math.min(1, e.L / 6); while (a < c && cover(e, Math.min(e.L, a + .15)) > y) a += st; while (c > a && cover(e, Math.max(0, c - .15)) > y) c -= st; return c - a > .4 ? [a, c] : null; };
      const run = (prof, y, sl) => { const s = open(y); if (!s) return; const [a, c] = s; mold(prof, a, c, a > .01 || !e.pv ? null : e.m0, c < e.L - .01 || !e.nx ? null : e.m1, sl); };
      const band = (y0, y1, z, f0 = y0 + .02, f1 = y1 - .02) => run([[0, y0, f0], [z, y0 + .015, f0], [z, y1 - .02, f1], [0, y1, f1]], y1), steep = Math.abs(e.zb - e.za) / e.L, st = e.st ? 1 : .35;
      const piers = (bay, half, y, fn) => { for (let j = 0; j <= Math.round(e.w / bay); j++) { const x = j * bay * e.s, a = Math.max(0, x - half * e.s), c = Math.min(e.L, x + half * e.s); if (c - a > .06 && cover(e, (a + c) / 2) <= y) fn(a, c, a ? .02 : 0, c < e.L ? .02 : 0); } };
      if (kd === 9) {
        if (lo > 4.3) { const p = .03 + .07 * st, q = .06 + .16 * st; run([[0, 2.94, 2.97], [.06, 2.96, 2.98], [.06, 3.04, 3.05], [p, 3.06, 3.07], [p, 3.64, 3.6], [q, 3.72, 3.7], [q, 3.78, 3.72], [0, 3.84, 3.73]], 3.8); } else if (lo > 3.3) band(2.95, Math.min(3.7, lo - .42), .05);
        if (e.st && e.w) piers(3.2, .13, 1, (a, c, l, r) => { block(a, c, 0, 2.94, 0, .05, 1, null, y => Math.min(y, 2.9), false); block(a - l, c + r, 0, .32, 0, .08, 1, null, y => y, false); block(a - l, c + r, 2.7, 2.82, 0, .085); });
      }
      if (kd === 3 && lo > 6) { band(4.15, 4.5, .09, 4.2, 4.45); if (H > 12) band(H - 4.15, H - 3.9, .07); }
      if (kd === 1 && lo > 7) {
        band(5.26, 5.5, .14); if (e.st && e.w && lo > 9) piers(4.2, .42, 6, (a, c) => { block(a, c, 5.5, H - 2.32, 0, .14, 1, null, y => y, false); block(a - .03, c + .03, 5.5, 5.82, 0, .2); block(a - .03, c + .03, H - 2.75, H - 2.32, 0, .2); });
        run([[0, H - 2.3, H - 2.2], [.2, H - 2.28, H - 2.2], [.2, H - 2.05, H - 1.9], [0, H - 1.98, H - 1.9]], H - 2); run([[0, H - 1.2, H - 1.25], [.12, H - 1.12, H - 1.05], [.45, H - .92, H - .9], [.52, H - .88, H - .88], [.52, H - .7, H - .8], [0, H - .6, H - .6]], H - .8); }
      if (kd === 2 && e.w && lo > 6) { // fins and floor lines on a curtain wall
        for (let j = 0; j <= Math.round(e.w / 1.5); j++) { const x = j * 1.5 * e.s, y = Math.max(5, cover(e, Math.max(.1, Math.min(e.L - .1, x)))); if (lo - .5 - y > .5) block(Math.max(0, x - .025), Math.min(e.L, x + .025), y, lo - .5, 0, .11, 1, null, q => q, false); }
        for (let y = 5; y < lo - .6; y += 3.9) { const c = Math.min(lo - .5, y + .95), s = open(c); if (!s) continue; const [a, b_] = s, j0 = a > .01 || !e.pv ? 0 : e.m0, j1 = b_ < e.L - .01 || !e.nx ? 0 : e.m1, z = .075; quad([a - j0 * z, y, z, a, y, 1], [b_ + j1 * z, y, z, b_, y, 1], [b_ + j1 * z, c, z, b_, c - .01, 1], [a - j0 * z, c, z, a, c - .01, 1], 0); quad([a - j0 * z, y, z, a, y, .6], [b_ + j1 * z, y, z, b_, y, .6], [b_, y, 0, b_, y, .4], [a, y, 0, a, y, .4]); mold([[z, c - .03, c], [.13, c - .02, c], [.13, c + .03, c], [0, c + .05, c]], a, b_, a > .01 || !e.pv ? null : e.m0, b_ < e.L - .01 || !e.nx ? null : e.m1, false, metal); if (y < 6) mold([[0, 4.72, 5.02], [.3, 4.74, 5.02], [.3, 5.0, 5.02], [0, 5.02, 5.02]], a, b_, a > .01 || !e.pv ? null : e.m0, b_ < e.L - .01 || !e.nx ? null : e.m1, false); }
        if (e.L > 5) piers(6, .3, 1, (a, c) => block(a, c, 0, 4.74, -.1, .1, 1, null, y => y, false)); }
      if (kd === 4) for (let y = 4.4; y < H - 1.9; y += 3.6) { band(y + .92, y + 1.05, .13, y + .95, y + 1); if (y + 3.05 < lo) band(y + 2.76, y + 2.99, .16, y + 2.8, y + 2.95); }
      if (kd === 5 && lo > 7) band(4.42, 4.6, .1, 4.5, 4.58);
      if (kd === 6 && e.w && H > 5) piers(4.6, .42, 2, (a, c) => { block(a, c, 0, H * .7, 0, .3, 1, null, y => y, false); block(a, c, H * .7 - .02, H * .7 + .12, 0, .36); });
      // top edge: a cornice toward the street that turns the corner, a plain coping elsewhere
      const own_ = e.st && CORNICE[kd], use = own_ && steep <= .12 && lo > 3 ? own_ : COPING, s = open(lo - .4); if (!s) return; const z = steep > .12 ? .02 : -.22, last_ = use[use.length - 1];
      const cap = wall.map((v, j) => Math.round(kd === 9 || kd === 3 || kd === 8 ? v * .3 + STONE[j] * .7 : v * .94)), full = (o, y) => [...use, [z, last_[1], .03], [z, -.03, .03]].map(q => [q[0], y + q[1], o.H - q[2]]), miter = steep <= .12;
      mold(full(e, steep < .002 ? lo : e.za), s[0], s[1], s[0] > .01 || !e.pv || !miter ? null : e.m0, s[1] < e.L - .01 || !e.nx || !miter ? null : e.m1, steep >= .002, cap);
      if (use === own_) for (const [o, mt, before] of [[e.pv, e.m0, 1], [e.nx, e.m1, 0]]) if (o && !o.st && mt > .3 && o.L > .3) { const l = Math.min(.55, o.L); E = o; Hb = Math.round(o.H * 2); mold([...use, [-.02, last_[1], .03]].map(q => [q[0], (before ? o.zb : o.za) + q[1], o.H - q[2]]), before ? o.L - l : 0, before ? o.L : l, before ? null : mt, before ? mt : null, false, cap); E = e; Hb = Math.round(e.H * 2); }
    }
    let c = 0; for (const e of W) { side(e); if (++c % 2 === 0) yield; }
    const G = geometry(B); yield; return { t, i, g: G, tris: B.i.length / 3 };
  }

  // ---------- choosing which buildings ----------
  const id = (t, i) => t.ti + ':' + i, dist = (t, b, C_) => { const f = b.dq; return Math.hypot(Math.max(f.x0 + t.gx - C_[0], 0, C_[0] - f.x1 - t.gx), Math.max(f.y0 + t.gy - C_[1], 0, C_[1] - f.y1 - t.gy), Math.max(0, C_[2] - b.h)); };
  // Small houses already get their own detailed drawing in near.js.
  const houseLike = (t, b) => { if (b.s && b.s.k) return false; if (!t.near || b.lot < 0) return true; const s = t.near.H.substr(b.lot * 3, 3); if (!s || s[0] === '.' || b.h > 16 || b.h < 3.6) return false; const A = Math.abs(X.Q.area(b.r)); return A >= 32 && A <= 420; };
  function facts(b) { if (b.dq) return b.dq; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, P = 0; b.r.forEach((p, j) => { const q = b.r[(j + 1) % b.r.length]; P += Math.hypot(q[0] - p[0], q[1] - p[1]); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }); return b.dq = { x0, x1, y0, y1, P }; }
  function sight(t, i, C_) { // can any part of this building be seen from the camera?
    const b = t.b[i], q = b.dq, r = b.r, n = r.length, st = Math.max(1, Math.floor(n / 6)), cx = (q.x0 + q.x1) / 2, cy = (q.y0 + q.y1) / 2, h = b.h * .8;
    for (let j = 0; j < n; j += st) { const a = r[j], c = r[(j + 1) % n]; let px = (a[0] + c[0]) / 2, py = (a[1] + c[1]) / 2; const l = Math.hypot(px - cx, py - cy) || 1; px += (px - cx) / l * .4 + t.gx; py += (py - cy) / l * .4 + t.gy; const D = Math.hypot(px - C_[0], py - C_[1]); let clear = true;
      for (let s = 1.5; clear && s < D - 1; s += 2) { const k = s / D, x = C_[0] + (px - C_[0]) * k - t.gx, y = C_[1] + (py - C_[1]) * k - t.gy, z = C_[2] + (h - C_[2]) * k; if (z > 45) continue; const cell = t.grid.get(Math.floor(x / 60) + ',' + Math.floor(y / 60)); if (cell) for (const o of cell.b) if (t.b[o].h > z && X.inRing(t.b[o].r, x, y)) { clear = false; break; } }
      if (clear) return true; }
    return false;
  }
  const reach = V => V.st || V.d < 420;
  // Which buildings get depth depends on the camera and today's city only. A rezoned one keeps its place, hidden by the map, so replacing
  // and undoing never moves its neighbors in or out.
  // Places are kept while the camera moves along. Only while the Round 7E layer is on: after a jump (JUMP metres or more at once) every
  // building has to earn its place again from the new spot. Round 7D let leftovers of the earlier view keep a small claim, and they were
  // dropped, and taken up again, some steps into a walk. With 7E off everything here is Round 7D's, leftovers included.
  const JUMP = 40, SETTLE = 30, seven = () => { const l = root.Stage.get('street'); return !!(l && l.on); };
  function* select(L) {
    const V = X.V, st = V.st, c = X.cam.position, C_ = [c.x, -c.z, c.y], yaw = (st || V).yaw, half = Math.atan(Math.tan(X.cam.fov * Math.PI / 360) * X.cam.aspect) + .12, A = [], s7 = seven(), jump = s7 && (!stood || Math.hypot(C_[0] - stood[0], C_[1] - stood[1], C_[2] - stood[2]) > JUMP); let n = 0; stood = C_;
    if (reach(V)) for (const t of X.tiles.values()) { if (C_[0] < t.gx - L.near || C_[0] > t.gx + 1500 + L.near || C_[1] < t.gy - L.near || C_[1] > t.gy + 1500 + L.near) continue; const done = new Set();
      for (let i = Math.floor((C_[0] - L.near - t.gx) / 60); i <= (C_[0] + L.near - t.gx) / 60; i++) for (let j = Math.floor((C_[1] - L.near - t.gy) / 60); j <= (C_[1] + L.near - t.gy) / 60; j++) { const q = t.grid.get(i + ',' + j); if (!q) continue; for (const m of q.b) {
        if (done.has(m)) continue; done.add(m); const b = t.b[m], mine = own.has(id(t, m)); if (b.det && !mine || b.up || b.s && b.s.gone || b.noDepth || b.h < 2.8 || !b.rg[1] || houseLike(t, b) || Stage.takes(t, m)) continue;
        const f = facts(b), D = dist(t, b, C_); if (f.P < 18 || D > L.near) continue;
        if (!mine && !jump && b.left && D > 10 && Math.hypot(b.left[0] - C_[0], b.left[1] - C_[1]) < 45) continue;   // it just gave up its place: no flickering back
        let inV = D < (mine ? 14 : 6); const wide = half + (mine ? .3 : 0), st_ = Math.max(1, Math.floor(b.r.length / 16));
        for (let q = 0; !inV && q < b.r.length; q += st_) { const p = b.r[q], o = b.r[(q + 1) % b.r.length]; for (const k of [0, .5]) { const a = Math.atan2(p[0] + (o[0] - p[0]) * k + t.gx - C_[0], p[1] + (o[1] - p[1]) * k + t.gy - C_[1]) - yaw; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < wide) { inV = true; break; } } }
        // about how large it looks, with a bonus for one already drawn so two of equal size never trade places
        A.push({ t, i: m, mine, inV, s: Math.sqrt(Math.min(60, f.P / 4) * Math.min(25, b.h + 4)) / (D + 6) * (inV ? 1 : .4) * (!mine || jump ? 1 : s7 && fresh(own.get(id(t, m)), C_) ? 2.6 : 1.7) }); if (++n % 60 === 0) yield; } } }
    for (const o of own.values()) o.rank = 1e9;
    A.sort((p, q) => q.s - p.s); const out = []; let looked = 0;
    A.forEach((a, k) => { const o = own.get(id(a.t, a.i)); if (o) o.rank = k; });
    for (const a of A) { if (out.length >= L.n || looked > L.n * 4) break; if ((!a.mine || jump) && !a.inV) continue; if (++looked % 3 === 0) yield; if (a.mine && !jump || sight(a.t, a.i, C_)) out.push(a); }
    out.jump = jump; return out;
  }
  // one that came in only a few steps ago is not given up for another of about the same size
  const fresh = (o, C_) => !!o.at && Math.hypot(o.at[0] - C_[0], o.at[1] - C_[1]) < SETTLE;

  // ---------- life cycle ----------
  const total = () => { let s = 0; for (const o of own.values()) s += o.tris; for (const r of ready) s += r.tris; return s; };
  function remove(k, S) { const o = own.get(k); if (!o) return; own.delete(k); Stage.disown(o.t, o.i); o.t.grp.remove(o.mesh); o.mesh.geometry.dispose(); if (S) S.add(o.t); }
  const settle = S => { for (const t of S) X.hideOld(t); if (S.size) X.changed(); };
  function flush() { const S = new Set(); for (const r of ready) { const k = id(r.t, r.i); if (X.tiles.get(r.t.ti) !== r.t || own.has(k) || r.t.b[r.i].det || r.t.b[r.i].up) { r.g.dispose(); continue; } const m = new T.Mesh(r.g, material(r.t)); m.layers.enable(1); r.t.grp.add(m); m.updateMatrixWorld(true); if (!Stage.own(r.t, r.i, m)) { r.t.grp.remove(m); r.g.dispose(); continue; } own.set(k, { ...r, mesh: m, at: [X.cam.position.x, -X.cam.position.z] }); S.add(r.t); } ready = []; settle(S); }
  const layer = {
    name: 'depth', label: 'Real depth on nearby buildings', on: true,
    init(x) { X = x; }, attach(t) { for (const b of t.b) b.left = null; last = ''; }, sync() { last = ''; },
    drop(t) { for (const [k, o] of [...own]) if (o.t === t) remove(k); ready = ready.filter(r => r.t !== t || (r.g.dispose(), false)); queue = queue.filter(q => q.t !== t); if (job && (job.sel || job.t === t)) job = null; if (t.depthM) { t.depthM.dispose(); t.depthM = null; } last = ''; },
    frame() {
      if (!X || !X.city()) return false; const V = X.V, c = X.cam.position, low = root.Look.light(), L = LIM(low);
      if (X.U.fine.value < .5) { const S = new Set(); for (const k of [...own.keys()]) remove(k, S); settle(S); for (const r of ready) r.g.dispose(); queue = []; ready = []; job = null; return false; }
      // 7E switched off: start over from this spot, as a page that never had it would. Switched on: too, because its wall colors differ
      const s7 = seven(); if (s7 !== was7) { if (was7 !== null) { const S = new Set(); for (const k of [...own.keys()]) remove(k, S); for (const r of ready) r.g.dispose(); queue = []; ready = []; for (const t of X.tiles.values()) for (const b of t.b) b.left = null; settle(S); } if (job && job.sel) job = null; was7 = s7; stood = null; last = ''; }
      const sig = [Math.round(c.x / 4), Math.round(c.z / 4), Math.round(c.y / 6), Math.round((V.st || V).yaw / .15), X.tiles.size, [...X.tiles.values()].filter(t => t.near).length, low].join();
      if (!job && !queue.length && !ready.length && sig !== last) { last = sig; job = { sel: 1, g: select(L) }; }
      const end = performance.now() + (low ? 2.5 : 4);
      while (performance.now() < end) {
        if (!job) { const q = queue.shift(); if (!q) break; if (X.tiles.get(q.t.ti) !== q.t || q.t.b[q.i].det) continue; job = { t: q.t, i: q.i, g: build(q.t, q.i, low) }; }
        let r; try { r = job.g.next(); } catch (e) { console.error('depth build', job.t && X.tileName(job.t), job.i, e.stack || e); if (job.t) job.t.b[job.i].noDepth = true; job = null; continue; }
        if (!r.done) continue; const was = job, v = r.value; job = null;
        if (was.sel) { // leave a building alone until it is well past the distance it came in at, or its place is needed
          const keep = new Set(v.map(a => id(a.t, a.i))), S = new Set(), C_ = [c.x, -c.z, c.y]; let over = own.size + v.filter(a => !a.mine).length - L.n;
          for (const [k, o] of [...own].sort((p, q) => (q[1].rank ?? 1e9) - (p[1].rank ?? 1e9))) if (!keep.has(k) && (v.jump || over > 0 || V.d > 640 && !V.st || dist(o.t, o.t.b[o.i], C_) > L.near * 1.5)) { if (over > 0 && !v.jump) o.t.b[o.i].left = C_; remove(k, S); over--; }
          settle(S); queue = v.filter(a => !a.mine); }
        else if (total() + v.tris > L.tris) { v.g.dispose(); queue = []; } else ready.push(v);
      }
      if (ready.length && (ready.length >= 5 || !job && !queue.length)) flush();
      return !!(job || queue.length || ready.length) || sig !== last;
    },
    // The street layer (Round 7E) is about to draw this building itself.
    yield(t, i) { remove(id(t, i)); },
    // for tests
    info: () => ({ n: own.size, tris: total(), busy: !!(job || queue.length || ready.length), list: [...own.values()].map(o => [X.tileName(o.t), o.i, o.t.b[o.i].s ? o.t.b[o.i].s.k : 0, o.tris]) })
  };
  const Stage = root.Stage; Stage.add(layer);
})(window);
