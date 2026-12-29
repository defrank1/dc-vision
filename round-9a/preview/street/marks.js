// Round 7F. Street markings: crossings, stop lines, center and lane lines, bike lanes, parking edges, arrows, bus lanes.
// All decisions are made beforehand by tools/marks_build.js. This file only turns finished lines into triangles, one mesh per map tile.
// Every line is widened in the shader until it covers its pixel and then painted at its true share of that pixel, so thin paint
// fades with distance instead of flickering. The file format is described in docs/round-07f/marks.md.
(root => {
  const T = root.THREE, Stage = root.Stage, M = Math; let X = null, pack = null, asked = false, failed = 0, mat = null, dots = null, dbg = false, box = null, last = null, on = true;
  const live = new Map();     // tile index -> { t, d, mesh, near, n, tris }
  const res = { value: new T.Vector2(1, 1) }, dbgU = { value: 0 };
  const EV = ['observed', 'recorded', 'inferred', 'observed with the record'], KX = ['bars', 'ladder', 'lines', 'brick'];
  // type: [half width in cm, what it is]. The numbers are shared with tools/marks_build.js.
  const TYPE = { 1: [15, 'double yellow center line'], 2: [5, 'single yellow line'], 3: [5, 'broken yellow line'], 4: [15, 'center turn lane line'], 5: [5, 'white lane line, broken'], 6: [5, 'white lane line, solid'], 7: [6, 'bike lane line'], 8: [50, 'bike lane buffer'], 9: [5, 'parking edge line'], 10: [23, 'stop line'], 11: [75, 'green bike lane surface'], 12: [150, 'red bus lane surface'], 13: [5, 'bus lane line'], 14: [5, 'dotted bike line'], 15: [15, 'double broken yellow line'], 16: [15, 'double white line'], 17: [75, 'green blocks'], 18: [150, 'red blocks'], 20: [6, 'symbol'], 21: [0, 'symbol'], 30: [0, 'marked crossing'] };

  const vs = `attribute vec2 nrm;attribute vec4 k;uniform vec2 res;varying vec3 vW;varying vec2 vU;varying vec4 vK;
    void main(){ vec4 w=modelMatrix*vec4(position,1.); vK=k; float hw=k.y*.01; vU=uv;
      if(k.x<20.5){ vec3 n=vec3(nrm.x,0.,nrm.y); vec4 c=projectionMatrix*viewMatrix*w,d=projectionMatrix*viewMatrix*vec4(n,0.); float z=max(c.w,.3);
        float px=length((d.xy*z-c.xy*d.w)/(z*z)*res*.5); float side=uv.y; float e=hw+min(.65/max(px,1e-4),2.); vU.y=side*e; w.xyz+=n*side*e; }
      vW=w.xyz; vec3 e=cameraPosition-w.xyz; float D=length(e); w.xyz+=e/D*min(.015+D*.004,D*.3);   // toward the eye: same place on screen, safely in front of the road
      gl_Position=projectionMatrix*viewMatrix*w; }`;
  const fs = () => `precision highp float;uniform float night,fogD,dbg;uniform vec3 sky;varying vec3 vW;varying vec2 vU;varying vec4 vK;${root.Near.GL}
    float h2(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
    float band(float x,float c,float h,float w){return max(0.,min(x+w*.5,c+h)-max(x-w*.5,c-h))/w;}                              // share of a pixel of width w inside a line
    float F(float x,float P,float D){float q=x/P;return floor(q)*D+min(fract(q)*P,D);}float dash(float x,float P,float D,float w){return (F(x+w*.5,P,D)-F(x-w*.5,P,D))/w;}
    void main(){ float t=floor(vK.x+.5),hw=vK.y*.01,u=vU.x,v=vU.y,wu=max(length(vec2(dFdx(u),dFdy(u))),1e-4),wv=max(length(vec2(dFdx(v),dFdy(v))),1e-4),a=0.,Dv=distance(cameraPosition,vW); vec3 c=vec3(.88,.875,.855); float wear=1.;
      vec3 yel=vec3(.86,.66,.20);
      if(t<1.5){a=band(v,-.1,.05,wv)+band(v,.1,.05,wv);c=yel;}
      else if(t<2.5){a=band(v,0.,.05,wv);c=yel;}
      else if(t<3.5){a=band(v,0.,.05,wv)*dash(u,12.19,3.05,wu);c=yel;}
      else if(t<4.5){a=band(v,-.1,.05,wv)*dash(u,12.19,3.05,wu)+band(v,.1,.05,wv);c=yel;}
      else if(t<5.5)a=band(v,0.,hw,wv)*dash(u,12.19,3.05,wu);
      else if(t<7.5||t>8.5&&t<10.5||t>12.5&&t<13.5||t>19.5&&t<20.5)a=band(v,0.,hw,wv);
      else if(t<8.5)a=band(v,0.,hw,wv)*dash(u+v,4.6,.42,length(vec2(dFdx(u+v),dFdy(u+v)))+1e-4);
      else if(t<11.5){a=band(v,0.,hw,wv)*.82;c=vec3(.30,.55,.36);wear=.8;}
      else if(t<12.5){a=band(v,0.,hw,wv)*.80;c=vec3(.60,.27,.22);wear=.8;}
      else if(t<14.5)a=band(v,0.,hw,wv)*dash(u,1.83,.61,wu);
      else if(t<15.5){a=(band(v,-.1,.05,wv)+band(v,.1,.05,wv))*dash(u,12.19,3.05,wu);c=yel;}
      else if(t<16.5)a=band(v,-.1,.05,wv)+band(v,.1,.05,wv);
      else if(t<18.5){a=band(v,0.,hw,wv)*dash(u,2.4,.024*vK.w,wu)*.8;c=t<17.5?vec3(.30,.55,.36):vec3(.60,.27,.22);wear=.8;}
      else if(t<21.5)a=1.;
      else { float kind=floor(vK.z+.5),H=vK.y*.04,bars=dash(u,1.22,.61,wu),side=band(v,H-.16,.15,wv)+band(v,-H+.16,.15,wv);
        a=kind<.5?bars:kind<1.5?max(bars,side):side;
        if(kind>2.5){ vec2 q=vec2(u/.203,v/.1015);q.x+=mod(floor(q.y),2.)*.5;float n_=1.-smoothstep(20.,50.,Dv);vec3 b=vec3(.545,.375,.315)*mix(1.,.86+.28*h2(floor(q)),n_);c=mix(b,c,clamp(side,0.,1.));a=1.; } }
      if(t>19.5&&t<21.5)a*=1.-smoothstep(150.,320.,Dv);
      a=clamp(a,0.,1.); if(a<.004)discard;
      vec2 p=vW.xz; float n1=ns(p*2.3)*.6+ns(p*9.)*.4,n2=ns(p*.06+vK.w*.37); a*=1.-wear*(.48*smoothstep(.60,.86,n1)*mix(.35,1.,n2)+.10)*(1.-smoothstep(60.,240.,Dv)*.45)-.06*n2;
      c*=.93+.08*ns(p*3.); if(q_surf>.5&&Dv<200.)c*=mix(vec3(1.),surf(8.,4.04,p,.37,Dv),.45);
      if(dbg>.5){float e=vK.z;if(t>29.5)e=floor(vK.w/64.);c=e<.5?vec3(.1,.85,.3):e<1.5?vec3(.15,.55,1.):e<2.5?vec3(1.,.55,.1):vec3(.1,.85,.85);gl_FragColor=vec4(c,max(a,.35));return;}
      gl_FragColor=vec4(fin(litC(c,vec3(0.,1.,0.),vW,0.),vec3(0.),vW,vec3(.13,.16,.26)).rgb,a); }`;
  const material = () => mat = mat || new T.ShaderMaterial({ extensions: { derivatives: true }, side: T.DoubleSide, transparent: true, depthWrite: false, uniforms: { night: X.U.night, sky: X.U.sky, fogD: X.U.fogD, ...root.Near.uniforms(X.U), res, dbg: dbgU }, vertexShader: vs, fragmentShader: fs() });

  // ---------- shapes of symbols, in meters, x to the right and y the way traffic goes ----------
  const ring = (x, y, r, n = 9) => Array.from({ length: n + 1 }, (_, i) => [x + r * M.cos(i / n * 2 * M.PI), y + r * 1.25 * M.sin(i / n * 2 * M.PI)]);
  const head = (x, y, a, w = .3, l = .75) => { const c = M.cos(a), s = M.sin(a), q = (u, v) => [x + u * c + v * s, y - u * s + v * c]; return [q(-w, 0), q(w, 0), q(0, l)]; };
  const SYM = {
    bike: { s: [[.05, ring(-.42, -.15, .30)], [.05, ring(.42, -.15, .30)], [.045, [[-.42, -.15], [-.18, .42], [.26, .42], [.42, -.15]]], [.045, [[-.18, .42], [.02, -.12], [.26, .42]]], [.045, [[-.24, .58], [-.02, .58]]], [.045, [[.26, .42], [.24, .66], [.42, .66]]]], t: [] },
    arrow: { s: [[.055, [[0, 1.1], [0, 1.9]]]], t: [head(0, 1.9, 0, .24, .6)] },
    chev: { s: [[.06, [[-.45, 1.05], [0, 1.45], [.45, 1.05]]], [.06, [[-.45, 1.5], [0, 1.9], [.45, 1.5]]]], t: [] },
    S: { s: [[.075, [[0, -1.45], [0, .55]]]], t: [head(0, .5, 0, .28, .95)] },
    L: { s: [[.075, [[.15, -1.2], [.15, .1], [.05, .42], [-.2, .55]]]], t: [head(-.18, .55, -M.PI / 2, .42, .62)] },
    R: { s: [[.075, [[-.15, -1.2], [-.15, .1], [-.05, .42], [.2, .55]]]], t: [head(.18, .55, M.PI / 2, .42, .62)] },
    SL: { s: [[.075, [[.12, -1.45], [.12, .75]]], [.075, [[.12, -.55], [0, -.2], [-.22, -.05]]]], t: [head(.12, .7, 0, .26, .8), head(-.2, -.05, -M.PI / 2, .38, .55)] },
    SR: { s: [[.075, [[-.12, -1.45], [-.12, .75]]], [.075, [[-.12, -.55], [0, -.2], [.22, -.05]]]], t: [head(-.12, .7, 0, .26, .8), head(.2, -.05, M.PI / 2, .38, .55)] },
    LR: { s: [[.075, [[0, -1.2], [0, .15]]], [.075, [[-.3, .5], [0, .15], [.3, .5]]]], t: [head(-.26, .48, -M.PI / 2, .38, .55), head(.26, .48, M.PI / 2, .38, .55)] }
  };
  const LIST = ['', 'bikeway', 'sharrow', 'S', 'L', 'R', 'SL', 'SR', 'LR'], PARTS = { bikeway: ['bike', 'arrow'], sharrow: ['bike', 'chev'] };

  // ---------- one tile ----------
  const Y = .078; // over the road at .055
  function buffer() { return { p: [], n: [], u: [], k: [], i: [], v: 0 }; }
  function strip(B, P, type, hw, phase, a, b) { // P: points of a line; two corners per point, on the line itself, pushed apart by the shader
    const N = P.length; let s = phase, d = null; const v0 = B.v; if (N < 2) return;
    for (let i = 0; i < N; i++) { const q = P[i], e = i < N - 1 ? [P[i + 1][0] - q[0], P[i + 1][1] - q[1]] : null, l = e ? M.hypot(e[0], e[1]) || 1e-6 : 0; let f = e ? [e[0] / l, e[1] / l] : d, m = 1; if (d && e) { let x = d[0] + f[0], y = d[1] + f[1]; const h = M.hypot(x, y) || 1; x /= h; y /= h; m = 1 / M.max(.5, x * f[0] + y * f[1]); d = f; f = [x, y]; } else if (e) d = f;
      for (const o of [-1, 1]) { B.p.push(q[0], Y, -q[1]); B.n.push(f[1] * m, f[0] * m); B.u.push(s, o); B.k.push(type, hw, a, b); B.v++; } s += l; }   // right of the direction is (fy, -fx); on screen z is -y
    for (let i = 0; i < N - 1; i++) { const a = v0 + i * 2; B.i.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  }
  function tri(B, P, a, b) { for (const q of P) { B.p.push(q[0], Y, -q[1]); B.n.push(0, 0); B.u.push(0, 0); B.k.push(21, 0, a, b); B.i.push(B.v++); } }
  function symbol(B, kind, x, y, ang, a, b) { const c = M.cos(ang), s = M.sin(ang), at = q => [x + q[0] * s + q[1] * c, y - q[0] * c + q[1] * s]; for (const k of PARTS[LIST[kind]] || [LIST[kind]]) { const S = SYM[k]; if (!S) continue; for (const [h, P] of S.s) strip(B, P.map(at), 20, h * 100, 0, a, b); for (const q of S.t) tri(B, q.map(at), a, b); } }
  function crossing(B, R, x, ev) { // the city's own outline; the pattern runs along the travel direction worked out beforehand
    const V = R.map(r => r.map(q => new T.Vector2(q[0], q[1]))); let F; try { F = T.ShapeUtils.triangulateShape(V[0], V.slice(1)); } catch (e) { return; }
    let [, kind, au, u0, av, v0, H] = x || [0, 0]; if (!x) { let L = 0, ax = 1, ay = 0; R[0].forEach((a, i) => { const b = R[0][(i + 1) % R[0].length], l = M.hypot(b[0] - a[0], b[1] - a[1]); if (l > L) { L = l; ax = (b[0] - a[0]) / l; ay = (b[1] - a[1]) / l; } }); au = M.atan2(ay, ax); u0 = 0; av = au + M.PI / 2; v0 = 0; H = 150; } else { au /= 1000; av /= 1000; u0 /= 100; v0 /= 100; }
    const cu = M.cos(au), su = M.sin(au), cv = M.cos(av), sv = M.sin(av), s = B.v, h = M.min(255, M.round(H / 4)); for (const r of R) for (const q of r) { B.p.push(q[0], Y, -q[1]); B.n.push(0, 0); B.u.push(q[0] * cu + q[1] * su - u0, q[0] * cv + q[1] * sv - v0); B.k.push(30, h, kind, M.min(3, ev) * 64 + s % 61); B.v++; } for (const f of F) B.i.push(s + f[0], s + f[1], s + f[2]);
  }
  const dec = a => { const r = []; let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; r.push([x / 10, y / 10]); } return r; };
  const line = a => { const r = []; let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; r.push([x / 100, y / 100]); } return r; };
  function* build(t, d) {
    const B = buffer(), by = new Map((d.X || []).map(x => [x[0], x])), G = t.near.g.g.x || []; let n = 0, w = 0; const ev = m => (d.M[m] || [2])[0];
    // surfaces first, then crossings, lines on top. Symbols last: from far above they are not drawn at all.
    const L = d.L || [], under = q => q[0] === 11 || q[0] === 12 || q[0] === 17 || q[0] === 18, put = q => { const T_ = TYPE[q[0]]; if (!T_) return; strip(B, line(q[4]), q[0], q[3] || T_[0], q[2] / 100, ev(q[1]), q[0] > 16 && q[5] ? q[5] : n % 97); n++; };
    for (const q of L) if (under(q)) put(q); for (let i = 0; i < G.length; i++) { const x = by.get(i); if (x && x[1] < 0) continue; crossing(B, G[i].map(dec), x, x ? ev(x[7]) : 1); n++; if (++w % 60 === 0) yield; } for (const y of d.Y || []) { crossing(B, [dec(y[0])], y, ev(y[7])); n++; if (++w % 60 === 0) yield; }
    for (const q of L) { if (!under(q)) put(q); if (++w % 200 === 0) yield; }
    const far = B.i.length; for (const s of d.S || []) { symbol(B, s[0], s[2] / 100, s[3] / 100, s[4] / 1000, ev(s[1]), n % 97); n++; if (++w % 60 === 0) yield; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(B.p), 3)); g.setAttribute('nrm', new T.BufferAttribute(new Float32Array(B.n), 2)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(B.u), 2)); g.setAttribute('k', new T.BufferAttribute(new Uint8Array(B.k), 4)); g.setIndex(new T.BufferAttribute(B.v < 65536 ? new Uint16Array(B.i) : new Uint32Array(B.i), 1)); g.computeBoundingSphere(); if (g.boundingSphere) g.boundingSphere.radius += 3;
    const m = new T.Mesh(g, material()); m.name = 'marks'; m.renderOrder = 1; return { t, d, mesh: m, near: far, all: B.i.length, n, tris: B.i.length / 3 };
  }
  // The map's own crosswalk shapes step aside while this layer draws them, and come back exactly as they were.
  function cut(t, v) { const g = t.near && t.near.gm; if (!g || !g.xr || !!g.xcut === v) return; const a = g.geometry.index.array, [s, n] = g.xr; if (v) { g.xcut = a.slice(s, s + n); a.fill(0, s, s + n); } else { a.set(g.xcut, s); g.xcut = null; } g.geometry.index.needsUpdate = true; }
  function drop(t) { const m = live.get(t.ti); if (job && job.t === t) job = null; if (!m || m.t !== t) return; live.delete(t.ti); if (m.mesh) { t.grp.remove(m.mesh); m.mesh.geometry.dispose(); } cut(t, false); }
  function clear() { job = null; for (const m of [...live.values()]) drop(m.t); if (mat) { mat.dispose(); mat = null; } if (dots) { X.scene.remove(dots); dots.geometry.dispose(); dots.material.dispose(); dots = null; } }

  let job = null; const opening = new Set();
  function open() { if (asked || failed > 2) return; asked = true; fetch('street/marks.bin').then(r => { if (!r.ok) throw Error('marks.bin ' + r.status); return r.arrayBuffer(); }).then(b => { pack = root.Pack.parse(b); X.redraw(); }).catch(e => { asked = false; if (failed++ === 2 || failed === 1) console.warn('Street markings did not load:', e.message); X.redraw(); }); }
  async function read(t) { opening.add(t); try { const z = pack.slice(X.tileName(t)), d = z ? await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).json() : { M: [], L: [], X: [] }; t.mkd = d; } catch (e) { t.mkd = { M: [], L: [], X: [] }; console.warn('Street markings, one area did not open:', e.message); } opening.delete(t); X.redraw(); }
  const layer = {
    name: 'marks', label: 'Street markings', get on() { return on; }, set on(v) { on = v; if (!v && X) clear(); }, init(x) { X = x; }, drop(t) { drop(t); t.mkd = null; },
    frame() {
      if (!X || !X.city()) return false; if (!pack) { open(); return false; } let more = false; X.ren.getDrawingBufferSize(res.value); const high = X.cam.position.y > 420;
      for (const t of X.tiles.values()) { const g = t.near && t.near.gm; if (!g) continue; const m = live.get(t.ti); if (m) { if (m.mesh.visible !== g.visible) m.mesh.visible = g.visible; const c = high ? m.near : m.all; if (m.mesh.geometry.drawRange.count !== c) m.mesh.geometry.setDrawRange(0, c); continue; } if (!t.mkd) { if (!opening.has(t)) read(t); continue; } if (!job) job = { t, g: build(t, t.mkd) }; more = true; }
      const end = performance.now() + 4; while (job && performance.now() < end) { let r; try { r = job.g.next(); } catch (e) { console.error('Street markings', e.stack || e); r = { done: true, value: null }; job.t.mkd = { M: [], L: [], X: [] }; if (failed++ > 5) { job = null; return false; } } if (r.done) { const t = job.t, m = r.value; job = null; if (m && X.tiles.get(t.ti) === t) { live.set(t.ti, m); t.grp.add(m.mesh); m.mesh.visible = t.near.gm.visible; cut(t, true); if (dbg) spots(); X.redraw(); } else if (m) m.mesh.geometry.dispose(); break; } }
      return more || !!job;
    }
  };

  // ---------- for developers: what each mark rests on ----------
  function near(x, y, r = 6) { let best = null; for (const { t, d } of live.values()) { const px = x - t.gx, py = y - t.gy; if (px < -r || py < -r || px > 1500 + r || py > 1500 + r) continue; const see = (q, what, m) => { if (!best || q < best.d) best = { d: q, what, m: d.M[m], S: d.D }; };
      for (const q of d.L || []) { const P = line(q[4]); for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], e = [b[0] - a[0], b[1] - a[1]], l = e[0] * e[0] + e[1] * e[1] || 1, k = M.max(0, M.min(1, ((px - a[0]) * e[0] + (py - a[1]) * e[1]) / l)), D = M.hypot(a[0] + e[0] * k - px, a[1] + e[1] * k - py); if (D < r) see(D, TYPE[q[0]][1], q[1]); } }
      for (const s of d.S || []) { const D = M.hypot(s[2] / 100 - px, s[3] / 100 - py); if (D < r) see(D * .5, LIST[s[0]] + ' symbol', s[1]); }
      for (const q of d.X || []) { const R = dec((t.near.g.g.x[q[0]] || [[]])[0]); if (q[1] >= 0 && R.length && X.inRing(R, px, py)) see(0, 'marked crossing, ' + KX[q[1]], q[7]); } for (const q of d.Y || []) if (X.inRing(dec(q[0]), px, py)) see(0, 'marked crossing, ' + KX[q[1]], q[7]); }
    if (!best) return null; const m = best.m || []; return { what: best.what, away: +best.d.toFixed(2), evidence: EV[m[0]], source: best.S && best.S.src[m[1]], date: m[2], side: m[3], confidence: m[4] / 100, reason: best.S && best.S.why[m[5]], segment: m[6] }; }
  function left(x, y, r = 60) { let best = null; for (const { t, d } of live.values()) for (const o of d.O || []) { const D = M.hypot(o[0] / 10 + t.gx - x, o[1] / 10 + t.gy - y); if (D < r && (!best || D < best.D)) best = { D, segment: o[2], omitted: o[3].map(q => [d.D.type[q[0]], d.D.why[q[1]]]) }; } return best; }
  function spots() { if (dots) { X.scene.remove(dots); dots.geometry.dispose(); dots.material.dispose(); dots = null; } if (!dbg) return; const p = []; for (const { t, d } of live.values()) for (const o of d.O || []) p.push(o[0] / 10 + t.gx, 1.2, -(o[1] / 10 + t.gy)); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); dots = new T.Points(g, new T.PointsMaterial({ color: 0xff2ad4, size: 6, sizeAttenuation: false })); dots.frustumCulled = false; X.scene.add(dots); }
  function hover(e) { const c = document.getElementById('c'), b = c.getBoundingClientRect(), v = new T.Vector3((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2, .5).unproject(X.cam).sub(X.cam.position); if (v.y > -1e-4) return; const k = -X.cam.position.y / v.y; tell(X.cam.position.x + v.x * k, -(X.cam.position.z + v.z * k)); }
  function tell(x, y) { const m = near(x, y), o = left(x, y); last = { mark: m, omitted: o }; if (!box) return last; box.textContent = (m ? `${m.what}\n${m.evidence}, confidence ${m.confidence}\n${m.source || ''} ${m.date || ''}\nside: ${m.side || 'both'}\n${m.reason || ''}\nsegment ${m.segment}` : 'No mark here.') + (o ? `\n\nNot drawn on ${o.segment}:\n` + o.omitted.map(q => q.join(': ')).join('\n') : ''); return last; }
  function debug(x, v = true) { if (x && x.tiles) X = x; if (typeof x === 'boolean') v = x; dbg = !!v; dbgU.value = dbg ? 1 : 0; const c = document.getElementById('c'); if (dbg && !box) { box = document.createElement('pre'); box.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:50;margin:0;padding:8px 10px;max-width:420px;white-space:pre-wrap;font:11px/1.35 monospace;background:#111c;color:#fff;border-radius:6px;pointer-events:none'; box.textContent = 'Green: observed. Blue: recorded. Orange: inferred. Teal: observed with the record. Pink dots: something was left out here.'; document.body.append(box); c.addEventListener('mousemove', hover); } if (!dbg && box) { box.remove(); box = null; c.removeEventListener('mousemove', hover); } spots(); if (X) X.redraw(); }

  Stage.add(layer);
  root.Marks = { layer, debug, near, left, tell, get last() { return last; }, TYPE,
    busy: () => !!(on && X && failed < 3 && (!pack && asked || pack && (job || opening.size || [...X.tiles.values()].some(t => t.near && t.near.gm && !live.has(t.ti))))),
    info: () => { let n = 0, tris = 0, calls = 0, bytes = 0; const f = new T.Frustum(), s = new T.Sphere(); if (X) { X.cam.updateMatrixWorld(); f.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(X.cam.projectionMatrix, X.cam.matrixWorldInverse)); } for (const m of live.values()) { n += m.n; tris += m.tris; const g = m.mesh.geometry; for (const k in g.attributes) bytes += g.attributes[k].array.byteLength; bytes += g.index.array.byteLength; m.mesh.updateMatrixWorld(); s.copy(g.boundingSphere).applyMatrix4(m.mesh.matrixWorld); if (m.mesh.visible && f.intersectsSphere(s)) calls++; } return { on, marks: n, triangles: tris, drawCalls: calls, tiles: live.size, bytes, ready: !!pack, failed }; } };
})(window);
