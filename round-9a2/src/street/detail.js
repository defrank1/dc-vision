// Round 9A.2 pilot: street furniture, signs, bike lanes and a cleaner road in two places: Dupont Circle with 17th Street, and Wisconsin Avenue at Albemarle Street.
// Models and sign faces, and the placement at Dupont, come from Open DC by Greg Miller and contributors (MIT code, ODbL data). See round-9a2/NOTICE.md.
// The layer owns everything it draws and edits no other file. While it is on, it adds a few lines to two materials that are already there (ground and
// markings), each behind the switch dtOn. Off, or if anything fails to load, the map draws exactly as it did.
//   near    everything within reach of the camera, joined into one mesh and refilled as the camera moves
//   far     the simplest shape of lamps and signals, one fixed mesh; only its index list changes
//   plates  every sign face, two triangles each; same
//   paint   markings read off the aerial photo, one fixed mesh. Our own markings step aside where a mask says so, and stay everywhere else
// One place is loaded at a time. Its box is in map meters: x = E - 399000, z = 138000 - N.
(root => {
  const T = root.THREE, Stage = root.Stage, M = Math, DIR = 'street/detail/';
  let X = null, on = true, state = 0, D = null, near = null, far = null, plates = null, paint = null, glass = null, at = null, seen = '', A_ = null, turn = 0, shAt = null;
  const AREAS = [{ id: 'dupont', box: [-3080, -533, -2056, 235] }, { id: 'wisconsin', box: [-6150, -4600, -5650, -3900] }, { id: 'chevychase', box: [-5850, -6550, -5350, -5850] }, { id: 'cleveland', box: [-4350, -3400, -3850, -2700] }, { id: 'capitolhill', box: [1050, 2550, 1650, 3100] }, { id: 'woodley', box: [-3800, -2000, -3300, -1400] }];
  // meters: full model within n, simple model within m, simplest shape within f (0: gone after m)
  const REACH = { lamp: [26, 120, 750], signal: [26, 110, 420], small: [16, 75, 0], mid: [22, 120, 0], big: [34, 150, 420], metro: [80, 170, 330], bike: [11, 38, 170], post: [30, 130, 0] }, HIGH = 330;
  const KIND = n => /^(globe|tear|cobra)/.test(n) ? 'lamp' : /^(sig|mast)/.test(n) ? 'signal' : /^ped/.test(n) ? 'mid' : /^metro/.test(n) ? 'metro' : /^(e?bike$|dock|cb)/.test(n) ? 'bike' : /^(meter|rack|hydrant)/.test(n) ? 'small' : /^(she|lift)/.test(n) ? 'big' : /^post/.test(n) ? 'post' : 'mid';
  // groups that can be left out on their own: some rest on records whose license is not settled, or on guessed positions
  const GROUP = n => /^busflag/.test(n) ? 'flags' : /^shelter/.test(n) ? 'shelters' : /^post/.test(n) ? 'signs' : /^(trash|recycle)/.test(n) ? 'bins' : /^hydrant/.test(n) ? 'hydrants' : /^flexpost/.test(n) ? 'barriers' : /^shed/.test(n) ? 'sheds' : /^(metro|lift)/.test(n) ? 'metro' : /^(e?bike$|dock|cb)/.test(n) ? 'bikeshare' : 'other', hidden = new Set();
  const U = { dtOn: { value: 0 }, dtBox: { value: new T.Vector4(0, 0, 1, 1) }, dtMask: { value: null }, dtSigns: { value: null }, dtH: { value: Array.from({ length: 8 }, () => new T.Vector4()) } };

  // ---------- materials ----------
  const mats = {}, common = () => ({ night: X.U.night, sky: X.U.sky, fogD: X.U.fogD, ...root.Near.uniforms(X.U), ...U });
  // The quick shadow test looks a little to each side of a point and misses thin poles. While the layer is on, its own parts, the ground and the markings use the map's smooth test nearby, which the 9A.1 buildings already use.
  // An even 3 by 3 blend: 9 readings where the buildings' own test takes 25.
  const TENT = 'uniform float dtOn;float tent3(sampler2D m,vec3 p,float n){vec2 t=p.xy*n-.5,f=fract(t),b=(floor(t)+.5)/n;float s=0.;for(int i=0;i<3;i++)for(int j=0;j<3;j++){float k=(i==0?1.-f.x:i==2?f.x:1.)*(j==0?1.-f.y:j==2?f.y:1.);s+=k*tap(m,b+vec2(float(i-1)+.0,float(j-1))/n,p.z);}return s/4.;}';
  const FINE = ['float t=v91>.5&&lite<.5&&', 'float dd_=distance(cameraPosition,w),t=v91<.5&&dtOn>.5&&lite<.5&&dd_<45.?tent3(shN,p,2048.):v91>.5&&lite<.5&&'], fine = s => s.split(FINE[0]).length === 2 && s.split('float sunFine(').length === 2 ? s.replace('float sunFine(', TENT + 'float sunFine(').replace(FINE[0], FINE[1]) : null;
  const HEAD = () => `precision highp float;uniform float night,fogD;uniform vec3 sky;${fine(root.Near.GL) || root.Near.GL}
    float h2(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}`;
  function material(k) {
    if (mats[k]) return mats[k]; const u = common();
    if (k === 'solid') return mats[k] = new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide, vertexShader: 'attribute vec4 nm,cl;varying vec3 vW,vN,vC;varying vec2 vU,vE;void main(){vW=position;vN=nm.xyz;vC=cl.rgb;vE=vec2(cl.a*255.,nm.w*2.);vU=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader: HEAD() + `uniform sampler2D dtSigns;varying vec3 vW,vN,vC;varying vec2 vU,vE;void main(){vec3 n=normalize(vN),V=normalize(cameraPosition-vW);if(dot(n,V)<0.&&!gl_FrontFacing)n=-n;vec4 tx=texture2D(dtSigns,vU);if(tx.a<.4)discard;vec3 c=vC*tx.rgb;float e=floor(vE.x+.5);
        c*=.93+.12*ns(vec2(vW.x+vW.z,vW.y)*2.7);if(e<.5)c*=mix(.72,1.,smoothstep(0.,.35,vW.y-.12));
        vec3 g=e<.5?vec3(0.):e<1.5?vec3(1.,.86,.62)*night*1.1:e<2.5?c*1.25:c*(.10+.6*night),l=litC(c,n,vW,0.);
        if(q_light>.5&&e<.5){vec3 r=reflect(-V,n);l+=skyL(normalize(vec3(r.x,max(r.y,.05),r.z)))*(.03+.22*vE.y)*(.25+.75*pow(1.-max(dot(n,V),0.),3.))+sunC*pow(max(dot(r,sunD),0.),40.)*.25*gSun;}
        gl_FragColor=fin(l,g,vW,vec3(.13,.16,.26));}` });
    if (k === 'plate') return mats[k] = new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide, vertexShader: 'attribute vec4 nm;varying vec3 vW,vN;varying vec3 vU;void main(){vW=position;vN=nm.xyz;vU=vec3(uv,nm.w);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader: HEAD() + `uniform sampler2D dtSigns;varying vec3 vW,vN,vU;void main(){vec3 n=normalize(vN);bool back=dot(n,cameraPosition-vW)<0.;if(back)n=-n;vec4 t=texture2D(dtSigns,vU.xy);if(t.a<.5)discard;vec3 c=back&&vU.z<.5?vec3(.62,.63,.635):t.rgb/max(t.a,.6);gl_FragColor=fin(litC(c*.95,n,vW,0.),c*.05*night,vW,vec3(.16,.19,.28));}` });
    if (k === 'glass') return mats[k] = new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide, transparent: true, depthWrite: false, vertexShader: 'varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', extensions: { derivatives: true },
      fragmentShader: HEAD() + 'varying vec3 vW;void main(){vec3 V=normalize(cameraPosition-vW),n=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(n,V)<0.)n=-n;float f=pow(1.-max(dot(n,V),0.),4.);vec3 r=reflect(-V,n);vec3 c=q_light>.5?skyL(normalize(vec3(r.x,max(r.y,.05),r.z))):toS(vec3(.5));gl_FragColor=vec4(fin(c,vec3(0.),vW,vec3(.2)).rgb,.14+.6*f);}' });
    return mats[k] = new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide, transparent: true, depthWrite: false, vertexShader: 'attribute float kd;varying vec3 vW;varying float vK;void main(){vW=position;vK=kd;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader: HEAD() + `varying vec3 vW;varying float vK;void main(){vec2 p=vW.xz;float D=distance(cameraPosition,vW),w=ns(p*2.3)*.6+ns(p*9.)*.4;vec3 c=vK<.5?vec3(.90,.897,.88):vK<1.5?vec3(.87,.67,.20):vK<2.5?vec3(.25,.56,.33):vK<3.5?vec3(.52,.44,.70):vK<4.5?vec3(.36,.52,.80):vK<5.5?vec3(.55,.80,.88):vK<6.5?vec3(.42,.66,.42):vK<7.5?vec3(.93,.82,.38):vK<8.5?vec3(.92,.62,.34):vK<9.5?vec3(.86,.38,.40):vK<10.5?vec3(.60,.435,.435):vK<11.5?vec3(.83,.82,.76):vec3(.83,.67,.61);
        float a=(vK>1.5?.93:.97)-.16*smoothstep(.62,.88,w)*(1.-smoothstep(50.,200.,D));if(q_surf>.5&&D<200.)c*=mix(vec3(1.),surf(8.,4.04,p,.37,D),.3);gl_FragColor=vec4(fin(litC(c,vec3(0.,1.,0.),vW,0.),vec3(0.),vW,vec3(.13,.16,.26)).rgb,a);}` });
  }

  // ---------- two materials of the map, while this layer is on ----------
  const IN = 'uniform vec4 dtH[8];bool dtHole(vec3 w){if(dtOn<.5)return false;for(int i=0;i<4;i++){vec4 a=dtH[i*2],b=dtH[i*2+1];if(b.x<.1)continue;vec2 d=w.xz-a.xy,q=vec2(a.z*d.x-a.w*d.y,a.w*d.x+a.z*d.y);if(dot(d,d)<900.&&(abs(q.x)<b.x&&q.y>b.y&&q.y<b.z||length(q+vec2(0.,b.w-.1))<b.w)&&distance(cameraPosition,w)<78.)return true;}return false;}uniform vec4 dtBox;uniform sampler2D dtMask;float dtIn(vec2 p){vec2 a=min(p-dtBox.xy,dtBox.zw-p);return dtOn*smoothstep(0.,50.,min(a.x,a.y));}bool dtBike(vec2 p){if(dtOn<.5)return false;vec2 q=(p-dtBox.xy)/(dtBox.zw-dtBox.xy);return all(greaterThan(q,vec2(0.)))&&all(lessThan(q,vec2(1.)))&&texture2D(dtMask,q).r>.5;}\n';
  const EDITS = {
    // the aerial photo under the map, cut open where a Metro entrance goes down
    photo: [['void main(){vec3 c=hasMap>.5?texture2D(map,vU)', 'void main(){if(dtHole(vW))discard;vec3 c=hasMap>.5?texture2D(map,vU)']],
    // lighter, even asphalt with fine grain and a few long soft streaks, in place of the large worn blotches and patches
    ground: [['void main(){float k=kv>6.5?2.:kv;', 'void main(){if(dtHole(vW))discard;float k=kv>6.5?2.:kv;'], ['c*=1.-.10*patch_;', 'c*=1.-.10*patch_;float dk=dtIn(p);if(dk>0.){vec3 a=vec3(.545,.545,.548);a=toS(toL(a)*mix(vec3(1.),surf(8.,4.04,p,sd,Dv),.50));a*=.972+.05*ns(p*.05)+.02*ns(p*.6+7.);c=mix(c,a,dk);}']],
    marks: [['a=clamp(a,0.,1.); if(a<.004)discard;', 'a=clamp(a,0.,1.); if(a<.004||dtBike(vW.xz))discard;'], ['a*=1.-wear*(.48*', 'a*=1.-wear*(1.-.72*dtIn(p))*(.48*']]
  };
  function edit(m, k) { if (!m || m.dt) return; m.dt = 1; let s = m.fragmentShader; for (const [a, b] of EDITS[k]) { if (s.split(a).length !== 2) { console.warn('Street detail: the ' + k + ' material has changed, so it is left as it is.'); return; } s = s.replace(a, () => b); }
    const i = s.indexOf('void main'); if (i < 0) return; const q = fine(s); if (q) { s = q; } else s = 'uniform float dtOn;\n' + s; const j = s.indexOf('void main'); m.fragmentShader = s.slice(0, j) + IN + s.slice(j); Object.assign(m.uniforms, { dtOn: U.dtOn, dtBox: U.dtBox, dtMask: U.dtMask, dtH: U.dtH }); m.needsUpdate = true; m.dt = 2; }
  function edits() { for (const t of X.tiles.values()) { const g = t.near && t.near.gm; if (g) edit(g.material, 'ground'); if (t.grp) for (const c of t.grp.children) c.name === 'marks' ? edit(c.material, 'marks') : photo(c); } for (const c of X.scene.children) photo(c); }
  const photo = c => c.material && !c.material.dt && /void main\(\)\{vec3 c=hasMap>/.test(c.material.fragmentShader || '') && edit(c.material, 'photo');

  // ---------- loading ----------
  const tex = (f, o) => new Promise((ok, no) => new T.TextureLoader().load(DIR + f, t => { Object.assign(t, { flipY: false, needsUpdate: true }, o); ok(t); }, undefined, () => no(Error(f + ' did not load'))));
  async function load(id, my) {
    const r = await fetch(DIR + id + '.bin'); if (!r.ok) throw Error(id + '.bin ' + r.status);
    const [b, signs, mask] = await Promise.all([new Response((await r.blob()).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), tex(id + '-signs.webp', { anisotropy: 8 }), tex(id + '-bikes.png', { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false })]);
    const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), A = {}; for (const k in h.bufs) { const [c, o, l] = h.bufs[k]; A[k] = new { Float32Array, Int16Array, Int8Array, Uint8Array, Uint16Array }[c](b, 4 + n + o, l); }
    if (my !== turn) { signs.dispose(); mask.dispose(); return; }   // the camera has gone elsewhere meanwhile
    U.dtSigns.value = signs; U.dtMask.value = mask; U.dtBox.value.set(...h.box); U.dtH.value.forEach((v, i) => { const q = (h.holes || [])[i >> 1]; q ? v.set(...q.slice(i % 2 * 4, i % 2 * 4 + 4)) : v.set(0, 0, 0, 0); }); D = { ...A, box: h.box, hide: h.hide || [], models: h.models.map(m => ({ ...m, r: REACH[KIND(m.n)], g: GROUP(m.n) })), n: A.inst.length / 7, q: A.plates.length / 11 }; build();
  }
  const mesh = (g, m, order, shadow) => { const q = new T.Mesh(g, m); q.name = 'detail'; q.frustumCulled = false; q.matrixAutoUpdate = false; q.renderOrder = order; if (shadow) q.layers.enable(1); X.scene.add(q); return q; };
  function room(nv, ni, dyn) { const g = new T.BufferGeometry(), a = (n, A, s, norm) => { const b = new T.BufferAttribute(A, s, norm); if (dyn) b.setUsage(T.DynamicDrawUsage); g.setAttribute(n, b); return A; }; const o = { p: a('position', new Float32Array(nv * 3), 3), n: a('nm', new Int8Array(nv * 4), 4, true), c: a('cl', new Uint8Array(nv * 4), 4, true), u: a('uv', new Uint16Array(nv * 2), 2, true), nv, ni, v: 0, i: 0, g }; const ix = new T.BufferAttribute(new Uint32Array(ni), 1); ix.setUsage(T.DynamicDrawUsage); g.setIndex(ix); o.x = ix.array; g.setDrawRange(0, 0); return o; }
  // one item, at one level, appended to a buffer
  function add(B, k, l) {
    const o = k * 7, I = D.inst, L = D.models[I[o]].l[l], [v0, n, i0, ni] = L; if (B.v + n > B.nv || B.i + ni > B.ni) { full++; return; } const x = I[o + 1], y = I[o + 2], z = I[o + 3], s = M.sin(I[o + 4]), c = M.cos(I[o + 4]), sx = I[o + 5] / 2048, sy = I[o + 6] / 2048, { P, N } = D;
    for (let i = 0, a = v0 * 3, b = v0 * 4, p = B.v * 3, q = B.v * 4; i < n; i++, a += 3, b += 4, p += 3, q += 4) { const X_ = P[a] * sx, Z_ = P[a + 2] * sx, nx = N[b], nz = N[b + 2]; B.p[p] = x + c * X_ + s * Z_; B.p[p + 1] = y + P[a + 1] * sy; B.p[p + 2] = z - s * X_ + c * Z_; B.n[q] = c * nx + s * nz; B.n[q + 1] = N[b + 1]; B.n[q + 2] = c * nz - s * nx; B.n[q + 3] = N[b + 3]; }
    B.c.set(D.C.subarray(v0 * 4, (v0 + n) * 4), B.v * 4); B.u.set(D.U.subarray(v0 * 2, (v0 + n) * 2), B.v * 2); for (let i = 0; i < ni; i++) B.x[B.i + i] = D.I[i0 + i] + B.v; B.v += n; B.i += ni;
  }
  let full = 0;
  function build() {
    if (!near) { near = room(150000, 420000, true); near.m = mesh(near.g, material('solid'), 0, true); }
    let nv = 0, ni = 0; D.far = []; for (let k = 0; k < D.n; k++) { const m = D.models[D.inst[k * 7]]; if (m.r[2] && m.l[2]) { nv += m.l[2][1]; ni += m.l[2][3]; } }
    far = room(nv, ni, false); for (let k = 0; k < D.n; k++) { const m = D.models[D.inst[k * 7]]; if (m.r[2] && m.l[2]) { const a = far.i; add(far, k, 2); D.far[k] = [a, far.i - a]; } } far.all = far.x.slice(); far.m = mesh(far.g, material('solid'), 0, false);
    plates = room(D.q * 4, D.q * 6, false); const Q = D.plates; for (let k = 0; k < D.q; k++) { const o = k * 11, s = M.sin(Q[o + 3]), c = M.cos(Q[o + 3]), w = Q[o + 4], h = Q[o + 5]; for (let i = 0; i < 4; i++) { const a = i & 1, b = i >> 1, v = k * 4 + i, x = (a - .5) * w; plates.p.set([Q[o] + c * x, Q[o + 1] + (.5 - b) * h, Q[o + 2] - s * x], v * 3); plates.n.set([s * 127, 0, c * 127, Q[o + 10] ? 127 : 0], v * 4); plates.u.set([(Q[o + 6] + a * Q[o + 8]) * 65535, (Q[o + 7] + b * Q[o + 9]) * 65535], v * 2); } } plates.m = mesh(plates.g, material('plate'), 0, false);
    const g = new T.BufferGeometry(), n = D.paintKind.length, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = D.paint[i * 2]; p[i * 3 + 1] = D.paintKind[i] > 9 ? .076 : D.paintKind[i] === 2 ? .0785 : .0815; p[i * 3 + 2] = D.paint[i * 2 + 1]; }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('kd', new T.BufferAttribute(D.paintKind, 1)); g.computeBoundingSphere(); paint = { m: mesh(g, material('paint'), 1, false), n: n / 3 }; paint.m.frustumCulled = true;
    const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.BufferAttribute(D.glass, 3)); gg.computeBoundingSphere(); glass = { m: mesh(gg, material('glass'), 3, false), n: D.glass.length / 9 }; glass.m.frustumCulled = true;
    show(false); state = 2; at = null;   // hidden until the layer is asked for
  }
  // leave one place for another: its fixed meshes and pictures go, the shared buffer stays
  function drop() { if (D) show(false); for (const B of [far, plates, paint, glass]) if (B) { X.scene.remove(B.m); B.m.geometry.dispose(); } for (const k of ['dtSigns', 'dtMask']) if (U[k].value) { U[k].value.dispose(); U[k].value = null; } D = far = plates = paint = glass = at = null; state = 0; turn++; }
  // buildings of the map that this layer draws better (dining shelters it had as brick boxes) step back while the layer is on
  function swap(v) { for (const t of X.tiles.values()) { const N_ = X.tileName(t), L = D.hide.filter(h => h[0] === N_); if (!L.length || !!t.dtHid === v) continue; for (const [, i] of L) v ? X.raise(t, i, 'detail') : t.b[i] && t.b[i].up === 'detail' && X.lower(t, i); t.dtHid = v; X.hideOld(t); X.changed(); } }

  // ---------- what the camera needs ----------
  const send = (B, n) => { for (const k in B.g.attributes) { const a = B.g.attributes[k]; a.updateRange.offset = 0; a.updateRange.count = B.v * a.itemSize; a.needsUpdate = true; } };
  function fill(c) {
    near.v = near.i = 0; full = 0; let fi = 0, pi = 0; const I = D.inst, high = c.y > HIGH, k_ = X.small ? .7 : 1, order = [];
    for (let k = 0; k < D.n; k++) { const m = D.models[I[k * 7]]; if (hidden.has(m.g)) continue; const d = M.hypot(I[k * 7 + 1] - c.x, I[k * 7 + 3] - c.z, c.y - I[k * 7 + 2]) / k_, [a, b, f] = m.r; if (d < b) order.push([d, k, d < a || m.l.length < 2 ? 0 : 1]); else if (d < f && !high && D.far[k]) { const [s, n] = D.far[k]; far.x.set(far.all.subarray(s, s + n), fi); fi += n; } }
    order.sort((a, b) => a[0] - b[0]); for (const [, k, l] of order) add(near, k, l);
    if (!hidden.has('signs')) for (let k = 0; k < D.q; k++) { const o = k * 11; if (M.hypot(D.plates[o] - c.x, D.plates[o + 2] - c.z, c.y - D.plates[o + 1]) < 150 * k_) { const v = k * 4; plates.x[pi] = v; plates.x[pi + 1] = v + 2; plates.x[pi + 2] = v + 3; plates.x[pi + 3] = v; plates.x[pi + 4] = v + 3; plates.x[pi + 5] = v + 1; pi += 6; } }
    send(near); near.g.index.updateRange.count = near.i; near.g.index.needsUpdate = true; near.g.setDrawRange(0, near.i);
    for (const [B, n] of [[far, fi], [plates, pi]]) { B.g.index.updateRange.count = n; B.g.index.needsUpdate = true; B.g.setDrawRange(0, n); B.i = n; }
    if (full) console.warn('Street detail: no room for ' + full + ' items'); near.m.visible = near.i > 0; far.m.visible = fi > 0; plates.m.visible = pi > 0; glass.m.visible = !hidden.has('shelters') && c.y < 200;
  }
  const away = (c, b) => M.hypot(M.max(b[0] - c.x, 0, c.x - b[2]), M.max(b[1] - c.z, 0, c.z - b[3]));
  function show(v) { for (const B of [near, far, plates, paint, glass]) if (B) B.m.visible = v; U.dtOn.value = v ? 1 : 0; if (D) swap(v && !hidden.has('sheds')); const N = root.rezone && root.rezone.N; if (N && U.dtH.value[1].x) N.trees(true); }
  const layer = {
    name: 'detail', label: 'Street signs, lamps and bike lanes (pilot)', get on() { return on; }, set on(v) { on = v; if (D) { show(v); at = null; if (X) X.changed(); } }, init(x) { X = x; },
    // no street tree stands in an open Metro entrance
    hidesTree(x, y) { if (!U.dtOn.value) return false; const H = U.dtH.value; for (let i = 0; i < 8; i += 2) { const a = H[i], b = H[i + 1]; if (b.x < .1) continue; const dx = x - a.x, dz = -y - a.y, p = a.z * dx - a.w * dz, q = a.w * dx + a.z * dz; if (M.abs(p) < b.x + .6 && q > b.y - .6 && q < b.z + 2 || M.hypot(p, q + b.w) < b.w + .6) return true; } return false; },
    frame() {
      if (!X || !X.city() || state < 0) return false; const c = X.cam.position; let d = A_ ? away(c, A_.box) : 1e9; if (d > 0) for (const a of AREAS) { const e = away(c, a.box); if (a !== A_ && e < 1500 && e + 150 < d) { drop(); A_ = a; d = e; } }
      if (!state) { if (d > 1500) return false; state = 1; const my = turn; load(A_.id, my).then(() => X.redraw()).catch(e => { if (my !== turn) return; state = -1; show(false); console.warn('Street detail did not load:', e.message); }); return false; }
      if (state < 2) return false; if (d > 1500 || c.y > 1500) { if (U.dtOn.value) { show(false); at = null; } return false; } edits(); if (U.dtOn.value) swap(!hidden.has('sheds'));
      const s = [...hidden].join(); if (!at || s !== seen || at.distanceTo(c) > M.max(4, c.y * .06)) { const fresh = !at || s !== seen; if (!U.dtOn.value) show(true); at = c.clone(); seen = s; const t = performance.now(); fill(c); layer.ms = performance.now() - t; if (fresh || !shAt || shAt.distanceTo(c) > 24) { shAt = c.clone(); X.changed(); } }   // the map redraws its shadows by itself every 23 m; more often costs time and shows nothing
      return false;
    }
  };
  Stage.add(layer);
  root.Detail = { layer, groups: ['flags', 'signs', 'shelters', 'bins', 'hydrants', 'barriers', 'sheds', 'metro', 'bikeshare', 'other'], show(g, v) { v ? hidden.delete(g) : hidden.add(g); if (X) X.redraw(); }, busy: () => on && state === 1,
    info: () => ({ on, state, place: A_ && A_.id, ms: +(layer.ms || 0).toFixed(1), items: D && D.n, near: near && near.i / 3, far: far && far.i / 3, plates: plates && plates.i / 3, paint: paint && paint.n, glass: glass && glass.n, drawCalls: [near, far, plates, paint, glass].filter(b => b && b.m.visible).length }) };
})(window);
