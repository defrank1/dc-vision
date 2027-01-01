// Round 9A.2: street furniture, signs, bus stops, Metro entrances, bike lanes and a cleaner road, for the whole District.
// Models, sign faces and flags come from Open DC by Greg Miller and contributors (MIT code). Positions come from the District's records. See detail/NOTICE-street-detail.md.
// The layer owns everything it draws and edits no other file. While it is on, it adds a few lines to materials that are already there (ground, markings and
// aerial photo), each behind the switch dtOn. Off, or if anything fails to load, the map draws exactly as it did.
//   square  one square kilometer: what stands where, and which signs hang there. Loaded within 600 m of the camera, dropped beyond 900 m
//   near    everything within reach of the camera, joined into one mesh and refilled as the camera moves
//   far     the simplest shape of lamps and signals, one fixed mesh to a square; only its index list changes
//   plates  every sign face close by, two triangles each. Faces are painted into one shared picture as they come near, and make room again when they are gone
//   paint   lanes read off the aerial photo (three places). Our own markings step aside where a mask says so, and stay everywhere else
// Map meters: x = E - 399000, z = 138000 - N.
(root => {
  const T = root.THREE, Stage = root.Stage, M = Math, DIR = 'street/detail/', NEAR = 150, HIGH = 330, LOAD = 600, DROP = 900, S = 4096;
  let base = null, X = null, on = true, state = 0, I = null, C = null, near = null, plates = null, glass = null, lanes = null, at = null, seen = '', shAt = null, was = null, movedAt = 0, full = 0, k_ = 1, job = 0;
  const sq = new Map(), metro = new Map(), LANES = [{ id: 'dupont', box: [-3080, -533, -2056, 235] }, { id: 'wisconsin', box: [-6150, -4600, -5650, -3900] }, { id: 'capitolhill', box: [1050, 2550, 1650, 3100] }];
  // meters: full model within n, simple model within m, simplest shape within f (0: gone after m)
  const REACH = { lamp: [26, 120, 750], signal: [26, 110, 420], small: [16, 75, 0], mid: [22, 120, 0], big: [34, 150, 420], metro: [80, 170, 330], bike: [11, 38, 170], post: [30, 130, 0] };
  const KIND = n => /^(globe|tear|cobra)/.test(n) ? 'lamp' : /^(sig|mast)/.test(n) ? 'signal' : /^ped/.test(n) ? 'mid' : /^metro/.test(n) ? 'metro' : /^(e?bike$|dock|cb)/.test(n) ? 'bike' : /^(meter|rack|hydrant)/.test(n) ? 'small' : /^(she|lift)/.test(n) ? 'big' : /^post/.test(n) ? 'post' : 'mid';
  // groups that can be left out on their own: some rest on records whose license is not settled, or on guessed positions
  const GROUP = n => /^busflag/.test(n) ? 'flags' : /^shelter/.test(n) ? 'shelters' : /^post/.test(n) ? 'signs' : /^(trash|recycle)/.test(n) ? 'bins' : /^hydrant/.test(n) ? 'hydrants' : /^flexpost/.test(n) ? 'barriers' : /^shed/.test(n) ? 'sheds' : /^(metro|lift)/.test(n) ? 'metro' : /^(e?bike$|dock|cb)/.test(n) ? 'bikeshare' : 'other', hidden = new Set();
  const U = { dtOn: { value: 0 }, dtMove: { value: 0 }, dtBox: { value: new T.Vector4(0, 0, 1, 1) }, dtMask: { value: null }, dtSigns: { value: null }, dtH: { value: Array.from({ length: 8 }, () => new T.Vector4()) } };

  // ---------- materials ----------
  const mats = {}, common = () => ({ night: X.U.night, sky: X.U.sky, fogD: X.U.fogD, ...root.Near.uniforms(X.U), ...U });
  // The quick shadow test looks a little to each side of a point and misses thin poles. While the layer is on and the camera rests, its own parts, the ground and the markings use the map's smooth test nearby, which the 9A.1 buildings already use.
  // An even 3 by 3 blend: 9 readings where the buildings' own test takes 25. Not while the camera moves: every pixel of the street would pay for it.
  const TENT = 'uniform float dtOn,dtMove;float tent3(sampler2D m,vec3 p,float n){vec2 t=p.xy*n-.5,f=fract(t),b=(floor(t)+.5)/n;float s=0.;for(int i=0;i<3;i++)for(int j=0;j<3;j++){float k=(i==0?1.-f.x:i==2?f.x:1.)*(j==0?1.-f.y:j==2?f.y:1.);s+=k*tap(m,b+vec2(float(i-1)+.0,float(j-1))/n,p.z);}return s/4.;}';
  const FINE = ['float t=v91>.5&&lite<.5&&', 'float dd_=distance(cameraPosition,w),t=v91<.5&&dtOn>.5&&dtMove<.5&&lite<.5&&dd_<45.?tent3(shN,p,2048.):v91>.5&&lite<.5&&'], fine = s => s.split(FINE[0]).length === 2 && s.split('float sunFine(').length === 2 ? s.replace('float sunFine(', TENT + 'float sunFine(').replace(FINE[0], FINE[1]) : null;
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
      fragmentShader: HEAD() + `uniform sampler2D dtSigns;varying vec3 vW,vN,vU;void main(){vec3 n=normalize(vN);bool back=dot(n,cameraPosition-vW)<0.;if(back&&vU.z>.5)discard;if(back)n=-n;vec4 t=texture2D(dtSigns,vU.xy);if(t.a<.5)discard;vec3 c=back&&vU.z<.5?vec3(.62,.63,.635):t.rgb/max(t.a,.6);gl_FragColor=fin(litC(c*.95,n,vW,0.),c*.05*night,vW,vec3(.16,.19,.28));}` });
    if (k === 'glass') return mats[k] = new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide, transparent: true, depthWrite: false, vertexShader: 'varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', extensions: { derivatives: true },
      fragmentShader: HEAD() + 'varying vec3 vW;void main(){vec3 V=normalize(cameraPosition-vW),n=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(n,V)<0.)n=-n;float f=pow(1.-max(dot(n,V),0.),4.);vec3 r=reflect(-V,n);vec3 c=q_light>.5?skyL(normalize(vec3(r.x,max(r.y,.05),r.z))):toS(vec3(.5));gl_FragColor=vec4(fin(c,vec3(0.),vW,vec3(.2)).rgb,.14+.6*f);}' });
    return mats[k] = new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide, transparent: true, depthWrite: false, vertexShader: 'attribute float kd;varying vec3 vW;varying float vK;void main(){vW=position;vK=kd;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader: HEAD() + `varying vec3 vW;varying float vK;void main(){vec2 p=vW.xz;float D=distance(cameraPosition,vW),w=ns(p*2.3)*.6+ns(p*9.)*.4;vec3 c=vK<.5?vec3(.90,.897,.88):vK<1.5?vec3(.87,.67,.20):vK<2.5?vec3(.25,.56,.33):vK<3.5?vec3(.52,.44,.70):vK<4.5?vec3(.36,.52,.80):vK<5.5?vec3(.55,.80,.88):vK<6.5?vec3(.42,.66,.42):vK<7.5?vec3(.93,.82,.38):vK<8.5?vec3(.92,.62,.34):vK<9.5?vec3(.86,.38,.40):vK<10.5?vec3(.60,.435,.435):vK<11.5?vec3(.83,.82,.76):vec3(.83,.67,.61);
        float a=(vK>1.5?.93:.97)-.16*smoothstep(.62,.88,w)*(1.-smoothstep(50.,200.,D));if(q_surf>.5&&D<200.)c*=mix(vec3(1.),surf(8.,4.04,p,.37,D),.3);gl_FragColor=vec4(fin(litC(c,vec3(0.,1.,0.),vW,0.),vec3(0.),vW,vec3(.13,.16,.26)).rgb,a);}` });
  }

  // ---------- materials of the map, while this layer is on ----------
  // Openings for Metro entrances are cut with depth alone: near things, pits included, are drawn first, then an invisible lid just above the pavement, and the ground and the aerial photo stay hidden behind the lid.
  // (A stencil does not work here: the still picture is drawn into a target without one, in contact.js.)
  // The shaders stay free of "discard", which would cost the graphics chip more on every bit of ground, near an entrance or not.
  const BIKE = 'uniform vec4 dtBox;uniform sampler2D dtMask;bool dtBike(vec2 p){if(dtOn<.5)return false;vec2 q=(p-dtBox.xy)/(dtBox.zw-dtBox.xy);return all(greaterThan(q,vec2(0.)))&&all(lessThan(q,vec2(1.)))&&texture2D(dtMask,q).r>.5;}\n';
  const EDITS = {
    // lighter, even asphalt with fine grain and a few long soft streaks, in place of the large worn blotches and patches
    ground: [['c*=1.-.10*patch_;', 'c*=1.-.10*patch_;if(dtOn>.5){vec3 a=vec3(.545,.545,.548);a=toS(toL(a)*mix(vec3(1.),surf(8.,4.04,p,sd,Dv),.50));a*=.972+.05*ns(p*.05)+.02*ns(p*.6+7.);c=a;}']],
    marks: [['a=clamp(a,0.,1.); if(a<.004)discard;', 'a=clamp(a,0.,1.); if(a<.004||dtBike(vW.xz))discard;'], ['a*=1.-wear*(.48*', 'a*=1.-wear*(1.-.72*dtOn)*(.48*']]
  };
  const swapIn = (s, k) => { for (const [a, b] of EDITS[k]) { if (s.split(a).length !== 2) { console.warn('Street detail: the ' + k + ' material has changed, so it is left as it is.'); return null; } s = s.replace(a, () => b); } return s; };
  const before = (s, add) => { const i = s.indexOf('void main'); return i < 0 ? null : s.slice(0, i) + add + s.slice(i); };
  function edit(m, k) {
    if (!m || m.dt) return; m.dt = 1; if (k === 'photo') return; let s = swapIn(m.fragmentShader, k); if (!s) return; s = fine(s) || 'uniform float dtOn,dtMove;\n' + s; if (k === 'marks') s = before(s, BIKE); if (!s) return;
    Object.assign(m.uniforms, { dtOn: U.dtOn, dtMove: U.dtMove, dtBox: U.dtBox, dtMask: U.dtMask }); m.fragmentShader = s; m.needsUpdate = true;
  }
  const isPhoto = c => c.material && /void main\(\)\{vec3 c=hasMap>/.test(c.material.fragmentShader || '');
  function edits() { for (const t of X.tiles.values()) { const g = t.near && t.near.gm; if (g) edit(g.material, 'ground'); if (t.grp) for (const c of t.grp.children) c.name === 'marks' ? edit(c.material, 'marks') : c.material && !c.material.dt && isPhoto(c) && edit(c.material, 'photo'); } for (const c of X.scene.children) c.material && !c.material.dt && isPhoto(c) && edit(c.material, 'photo'); }
  const masks = new T.Group(), maskM = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide });
  // openings: the nearest four
  function openings(c, v) {
    const L = v ? [...metro.values()].filter(m => m.hole).map(m => [M.hypot(m.hole[0] - c.x, m.hole[1] - c.z), m.hole]).sort((a, b) => a[0] - b[0]).slice(0, 4) : [], key = L.map(q => q[1][0]).join();
    if (key !== openings.key) { openings.key = key; U.dtH.value.forEach((w, i) => { const q = L[i >> 1]; q ? w.set(...q[1].slice(i % 2 * 4, i % 2 * 4 + 4)) : w.set(0, 0, 0, 0); }); if (root.rezone && root.rezone.N) root.rezone.N.trees(true);
      for (const m of masks.children.slice()) { masks.remove(m); m.geometry.dispose(); } if (!masks.parent) X.scene.add(masks);
      for (const [, h] of L) { const [x, z, k, s, w_, a0, a1, R] = h, w = w_ - .12, z0 = a0 + M.sign(a1 - a0) * .12, z1 = a1 - M.sign(a1 - a0) * .12 /* the lid's edge stays inside the walls */, p = [], put = (a, b) => p.push(x + k * a + s * b, .18, z - s * a + k * b), tri = (...q) => { for (const [a, b] of q) put(a, b); }; tri([-w, z0], [w, z0], [w, z1], [-w, z0], [w, z1], [-w, z1]); if (R) for (let i = 0; i < 48; i++) { const f = i / 24 * M.PI, g = (i + 1) / 24 * M.PI; tri([0, .1 - R], [M.cos(f) * R, .1 - R + M.sin(f) * R], [M.cos(g) * R, .1 - R + M.sin(g) * R]); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); const m = new T.Mesh(g, maskM); m.renderOrder = -1; m.frustumCulled = false; m.at = h; masks.add(m); } }
    let any = false; for (const m of masks.children) { m.visible = M.hypot(m.at[0] - c.x, m.at[1] - c.z, c.y) < 85; any = any || m.visible; }
    openings.any = any;
  }

  // ---------- the shared picture ----------
  // 4096 wide (half that on a phone): the models' own cells on top, two Metro entrances, bus stop flags, wide sign faces, small sign faces
  const Q = () => X.small ? .5 : 1, slots = {}, held = new Map(), scratch = {};
  function picture(img) {
    const q = Q(), t = U.dtSigns.value = new T.DataTexture(null, S * q, S * q, T.RGBAFormat); Object.assign(t, { flipY: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, anisotropy: 8 }); t.needsUpdate = true;
    const row = (k, x, y, w, h, nx, ny) => { slots[k] = slots[k] || []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) slots[k].push({ x: x + i * w, y: y + j * h, w, h, key: null }); };
    row('metro', 0, 208, 1024, 800, 2, 1); row('wide', 2048, 208, 384, 124, 5, 6); row('flag', 0, 1008, 264, 264, 15, 2); row('wide', 0, 1536, 384, 124, 10, 4); row('small', 0, 2032, 116, 172, 35, 12);
    for (const [k, w, h] of [['flag', 264, 264], ['wide', 384, 124], ['small', 116, 172]]) { const e = document.createElement('canvas'); e.width = w; e.height = h; scratch[k] = { e, c: e.getContext('2d') }; if (q < 1) { const s = document.createElement('canvas'); s.width = w * q; s.height = h * q; scratch[k].s = s; } }
    stamp(base = img, 0, 0, true);
  }
  // the graphics card was lost and came back empty: the shared picture is laid out and painted again
  function again() { if (state !== 2) return; for (const k in slots) delete slots[k]; for (const m of metro.values()) m.slot = null; held.clear(); picture(base); at = null; X.redraw(); }
  const src = e => { const t = new T.Texture(e); Object.assign(t, { flipY: false, generateMipmaps: false, minFilter: T.LinearFilter }); return t; }, spot = new T.Vector2();
  // last: small versions are worked out once, after the last picture of a frame
  function stamp(e, x, y, last) { const q = Q(), t = U.dtSigns.value; if (q < 1 && !e.dtHalf) { const s = document.createElement('canvas'); s.width = M.round(e.width * q); s.height = M.round(e.height * q); s.getContext('2d').drawImage(e, 0, 0, s.width, s.height); e = s; } const a = src(e); t.generateMipmaps = !!last; X.ren.copyTextureToTexture(spot.set(x * q, y * q), a, t); t.generateMipmaps = true; a.dispose(); }
  const CLASS = k => { if (k.startsWith('B:')) return ['flag']; const [w, h] = root.StreetSigns.sizeOf(k); return w > h * 1.9 ? ['wide', w, h, M.min(376 / w, 116 / h)] : ['small', w, h, M.min(108 / w, 164 / h, 7.4)]; };
  function face(k, last) {   // paints one face; false when there is no room
    const [n, w, h, p] = CLASS(k), sl = slots[n].find(s => !s.key) || slots[n].reduce((a, s) => held.get(s.key).used < tick_ && (!a || held.get(s.key).used < held.get(a.key).used) ? s : a, null); if (!sl) return false;
    if (sl.key) held.delete(sl.key); sl.key = k; const { e, c, s } = scratch[n]; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, e.width, e.height); let r;
    if (n === 'flag') { root.StreetSigns.flag(c, e, k); r = [sl.x + 4, sl.y + 4, 256, 256]; } else { root.StreetSigns.paint(c, k, 4, 4, p); r = [sl.x + 4, sl.y + 4, w * p, h * p]; }
    stamp(e, sl.x, sl.y, last); held.set(k, { r: r.map(v => v / S), used: tick_ }); return true;
  }
  let tick_ = 0, want = [], short = 0;
  // a few faces a frame, so that no frame waits for them
  function paintFaces(ms) { if (!want.length) return false; const t0 = performance.now(); let n = 0; while (want.length && n < 24) { const k = want.shift(), last = !want.length || performance.now() - t0 > ms || n === 23; if (!held.has(k) && !face(k, last)) short++; n++; if (last) break; } if (U.dtSigns.value.generateMipmaps === false) U.dtSigns.value.generateMipmaps = true; return true; }

  // ---------- loading ----------
  const gun = async f => { const r = await fetch(DIR + f); if (!r.ok) throw Error(f + ' ' + r.status); const b = await new Response((await r.blob()).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(b).getUint32(0, true); return [JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), b, 4 + n]; };
  const arrays = ([h, b, o0]) => { const A = { ...h }; for (const k in h.bufs) { const [c, o, l] = h.bufs[k]; A[k] = new { Float32Array, Int16Array, Int8Array, Uint8Array, Uint16Array }[c](b, o0 + o, l); } return A; };
  const image = f => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(Error(f + ' did not load')); i.src = DIR + f; });
  const models = L => L.map(m => ({ ...m, r: REACH[KIND(m.n)], g: GROUP(m.n) }));
  async function start() {
    if (!root.StreetSigns) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = DIR + 'signs.js'; s.onload = ok; s.onerror = () => no(Error('signs.js did not load')); document.head.append(s); });
    const [i, c, img] = await Promise.all([fetch(DIR + 'index.json').then(r => { if (!r.ok) throw Error('index ' + r.status); return r.json(); }), gun('common.bin').then(arrays), image('common.webp')]);
    I = i; I.has = new Set(i.sq); C = c; C.models = models(c.models); C.of = i.names.map(n => C.models.findIndex(m => m.n === n)); C.flag = C.models.findIndex(m => m.n === 'busflag'); C.shelterM = C.models.findIndex(m => m.n === 'shelter'); C.blank = [128, 128] /* the white cell */; picture(img);
    near = room(150000, 420000, true); near.m = mesh(near.g, material('solid'), -2, true); plates = room(1600 * 4, 1600 * 6, true); plates.m = mesh(plates.g, material('plate'), 0, false);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(36000 * 3), 3).setUsage(T.DynamicDrawUsage)); g.setDrawRange(0, 0); glass = { g, a: g.attributes.position, m: mesh(g, material('glass'), 3, false), n: 0 };
    U.dtMask.value = new T.DataTexture(new Uint8Array(4), 1, 1); U.dtMask.value.needsUpdate = true; show(false); state = 2;
  }
  async function loadSquare(n) {
    const [h, b, o] = await gun('sq/' + n + '.bin'), a = new Int16Array(b, o, h.n * 8), p = new Int16Array(b, o + h.n * 16, h.q * 5), N = h.n, F = new Float32Array(N * 7), [x0, z0] = h.at, W = 2 * M.PI / 65536;
    for (let k = 0; k < N; k++) { F[k * 7] = C.of[a[k]]; F[k * 7 + 1] = x0 + a[N + k] / 64; F[k * 7 + 2] = a[2 * N + k] / 200; F[k * 7 + 3] = z0 + a[3 * N + k] / 64; F[k * 7 + 4] = (a[4 * N + k] + 32768) * W; F[k * 7 + 5] = a[5 * N + k] / 1000; F[k * 7 + 6] = a[6 * N + k] / 1000; }
    const P = new Float32Array(h.q * 4), size = h.keys.map(k => root.StreetSigns.sizeOf(k).map(v => v * .0254)); for (let k = 0; k < h.q; k++) { P[k * 4] = x0 + p[h.q + k] / 64; P[k * 4 + 1] = p[2 * h.q + k] / 200; P[k * 4 + 2] = z0 + p[3 * h.q + k] / 64; P[k * 4 + 3] = (p[4 * h.q + k] + 32768) * W; }
    const D = { geo: C, inst: F, n: N, flag: a.slice(7 * N, 8 * N), texts: h.texts, keys: h.keys, both: h.keys.map(k => /^(n|nf|nb|evac)(~|$)/.test(k)), size, key: Uint16Array.from(p.subarray(0, h.q)), plate: P, q: h.q, box: [x0 - 500, z0 - 500, x0 + 500, z0 + 500], far: [] };
    let nv = 0, ni = 0; for (let k = 0; k < N; k++) { const m = C.models[F[k * 7]]; if (m.r[2] && m.l[2]) { nv += m.l[2][1]; ni += m.l[2][3]; } }
    if (ni) { const f = D.mesh = room(nv, ni, false); for (let k = 0; k < N; k++) { const m = C.models[F[k * 7]]; if (m.r[2] && m.l[2]) { const s = f.i; add(f, D, k, 2); D.far[k] = [s, f.i - s]; } } f.all = f.x.slice(); f.m = mesh(f.g, material('solid'), 0, false); f.m.visible = false; }
    if (h.p) {   // green bike paint and red bus lanes
      const o1 = o + h.n * 16 + h.q * 10, v = new Int16Array(b, o1, h.p * 6), kd = new Uint8Array(b, o1 + h.p * 12, h.p), n = h.p * 3, q = new Float32Array(n * 3), ks = new Uint8Array(n), g = new T.BufferGeometry();
      for (let i = 0; i < n; i++) { const k = ks[i] = kd[i / 3 | 0]; q[i * 3] = x0 + v[i * 2] / 64; q[i * 3 + 1] = k > 9 ? .076 : .0785; q[i * 3 + 2] = z0 + v[i * 2 + 1] / 64; }
      g.setAttribute('position', new T.BufferAttribute(q, 3)); g.setAttribute('kd', new T.BufferAttribute(ks, 1)); g.computeBoundingSphere(); D.paint = mesh(g, material('paint'), 1, false); D.paint.frustumCulled = true; D.paint.visible = U.dtOn.value > 0; D.pn = h.p;
    }
    return D;
  }
  async function loadMetro(i) {
    const [a, img] = await Promise.all([gun('m/' + i + '.bin').then(arrays), image('m/' + i + '.webp')]), D = { geo: a, inst: a.inst, n: 1, far: [], hole: a.hole, glass: a.glass, img, slot: null }; a.models = models(a.models); return D;
  }
  // an entrance's own lettering takes one of two places in the shared picture while it is one of the nearest two
  function lettering(c) { const L = [...metro.values()].filter(m => m.img).sort((a, b) => dist(a, c) - dist(b, c)); L.slice(2).forEach(m => { if (m.slot) { m.slot.key = null; m.slot = null; } }); let ch = false; for (const m of L.slice(0, 2)) if (!m.slot) { m.slot = slots.metro.find(s => !s.key); m.slot.key = 'm'; stamp(m.img, m.slot.x, m.slot.y, true); ch = true; } return ch; }
  const dist = (m, c) => M.hypot(m.inst[1] - c.x, m.inst[3] - c.z);
  async function loadLanes(a) {
    const [h, img] = await Promise.all([gun('lanes/' + a.id + '.bin').then(arrays), new Promise((ok, no) => new T.TextureLoader().load(DIR + 'lanes/' + a.id + '.png', t => { Object.assign(t, { flipY: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false, needsUpdate: true }); ok(t); }, undefined, () => no(Error('lane mask did not load'))))]);
    const g = new T.BufferGeometry(), n = h.paintKind.length, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = h.paint[i * 2]; p[i * 3 + 1] = h.paintKind[i] > 9 ? .076 : h.paintKind[i] === 2 ? .0785 : .0815; p[i * 3 + 2] = h.paint[i * 2 + 1]; }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('kd', new T.BufferAttribute(h.paintKind, 1)); g.computeBoundingSphere(); if (lanes) { X.scene.remove(lanes.m); lanes.m.geometry.dispose(); } if (U.dtMask.value) U.dtMask.value.dispose(); lanes = { a, m: mesh(g, material('paint'), 1, false), n: n / 3 }; lanes.m.frustumCulled = true; lanes.m.visible = U.dtOn.value > 0; U.dtMask.value = img; U.dtBox.value.set(...a.box);
  }
  const mesh = (g, m, order, shadow) => { const q = new T.Mesh(g, m); q.name = 'detail'; q.frustumCulled = false; q.matrixAutoUpdate = false; q.renderOrder = order; if (shadow) q.layers.enable(1); X.scene.add(q); return q; };
  function room(nv, ni, dyn) { const g = new T.BufferGeometry(), a = (n, A, s, norm) => { const b = new T.BufferAttribute(A, s, norm); if (dyn) b.setUsage(T.DynamicDrawUsage); g.setAttribute(n, b); return A; }; const o = { p: a('position', new Float32Array(nv * 3), 3), n: a('nm', new Int8Array(nv * 4), 4, true), c: a('cl', new Uint8Array(nv * 4), 4, true), u: a('uv', new Uint16Array(nv * 2), 2, true), nv, ni, v: 0, i: 0, g }; const ix = new T.BufferAttribute(new Uint32Array(ni), 1); ix.setUsage(T.DynamicDrawUsage); g.setIndex(ix); o.x = ix.array; g.setDrawRange(0, 0); return o; }
  // one item, at one level, appended to a buffer
  function add(B, D, k, l) {
    const G = D.geo, o = k * 7, J = D.inst, m = G.models[J[o]], [v0, n, i0, ni] = m.l[l]; if (B.v + n > B.nv || B.i + ni > B.ni) { full++; return; } const x = J[o + 1], y = J[o + 2], z = J[o + 3], s = M.sin(J[o + 4]), c = M.cos(J[o + 4]), sx = J[o + 5] / 2048, sy = J[o + 6] / 2048, { P, N } = G;
    for (let i = 0, a = v0 * 3, b = v0 * 4, p = B.v * 3, q = B.v * 4; i < n; i++, a += 3, b += 4, p += 3, q += 4) { const X_ = P[a] * sx, Z_ = P[a + 2] * sx, nx = N[b], nz = N[b + 2]; B.p[p] = x + c * X_ + s * Z_; B.p[p + 1] = y + P[a + 1] * sy; B.p[p + 2] = z - s * X_ + c * Z_; B.n[q] = c * nx + s * nz; B.n[q + 1] = N[b + 1]; B.n[q + 2] = c * nz - s * nx; B.n[q + 3] = N[b + 3]; }
    B.c.set(G.C.subarray(v0 * 4, (v0 + n) * 4), B.v * 4); B.u.set(G.U.subarray(v0 * 2, (v0 + n) * 2), B.v * 2); for (let i = 0; i < ni; i++) B.x[B.i + i] = G.I[i0 + i] + B.v;
    if (D.hole !== undefined) { const t = D.slot, kx = t ? 1024 / S : 0, ox = t ? t.x * 16 : 0, oy = t ? t.y * 16 : 0; for (let i = B.v * 2, e = i + n * 2; i < e; i += 2) { B.u[i] = ox + B.u[i] * kx; B.u[i + 1] = oy + B.u[i + 1] * kx; } }   // an entrance's picture is 1024 wide
    else if (J[o] === C.flag) { const h = held.get('B:' + D.texts[D.flag[k]].slice(2)), r = h && h.r; for (let i = 0; i < n; i++) if (G.C[(v0 + i) * 4 + 3] === 9) { const u = (B.v + i) * 2; B.c[(B.v + i) * 4 + 3] = 0; if (r) { B.u[u] = (r[0] + B.u[u] / 65535 * r[2]) * 65535; B.u[u + 1] = (r[1] + B.u[u + 1] / 65535 * r[3]) * 65535; } else { B.u[u] = C.blank[0]; B.u[u + 1] = C.blank[1]; } } }
    B.v += n; B.i += ni;
  }

  // ---------- what the camera needs ----------
  const away = (c, b) => M.hypot(M.max(b[0] - c.x, 0, c.x - b[2]), M.max(b[1] - c.z, 0, c.z - b[3]));
  // one thing at a time, nearest first
  function stream(c) {
    for (const [n, D] of sq) if (away(c, D.box) > DROP) { if (D.mesh) { X.scene.remove(D.mesh.m); D.mesh.g.dispose(); } if (D.paint) { X.scene.remove(D.paint); D.paint.geometry.dispose(); } sq.delete(n); at = null; }
    for (const [i, D] of metro) if (dist(D, c) > 600) { if (D.slot) D.slot.key = null; metro.delete(i); at = null; }
    stream.left = 0; if (job || c.y > 900) return; const L = [], e = M.floor((c.x + 399000) / 1000), n = M.floor((138000 - c.z) / 1000);
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = (e + i) + '_' + (n + j), b = [(e + i) * 1000 - 399000, 137000 - (n + j) * 1000]; if (I.has.has(k) && !sq.has(k)) L.push([away(c, [b[0], b[1], b[0] + 1000, b[1] + 1000]), () => loadSquare(k).then(D => sq.set(k, D)), k]); }
    I.metro.forEach(([x, z], i) => { if (!metro.has(i)) { const d = M.hypot(x - c.x, z - c.z); if (d < 420) L.push([d * .8, () => loadMetro(i).then(D => { metro.set(i, D); }), 'm' + i]); } });
    for (const a of LANES) if (!lanes || lanes.a !== a) { const d = away(c, a.box); if (d < 500 && (!lanes || away(c, lanes.a.box) > d)) L.push([d, () => loadLanes(a), a.id]); }
    const q = L.filter(q => q[0] < LOAD && !(bad.get(q[2]) > 2)).sort((a, b) => a[0] - b[0])[0]; stream.left = q ? 1 : 0; if (!q) return;
    job = 1; q[1]().catch(e => { bad.set(q[2], (bad.get(q[2]) || 0) + 1); console.warn('Street detail:', e.message); }).then(() => { job = 0; at = null; X.redraw(); });
  }
  const bad = new Map();
  // buildings of the map that are really Metro canopies, lifts or dining shelters step back while the camera is close and the real thing is drawn
  function swap(c) { let ch = false; for (const t of X.tiles.values()) { const N_ = X.tileName(t), L = I.hide[N_]; if (!L) continue; let hit = false; for (const [i, x, z, g] of L) { const b = t.b[i]; if (!b) continue; const up = b.up === 'detail', d = c ? M.hypot(x - c.x, z - c.z, c.y) : 1e9, v = !hidden.has(g) && d < (up ? 330 : 300) && (g === 'metro' ? [...metro.values()].some(m => dist(m, { x, z }) < 30) || sq.size > 0 && !I.metro.some(m => M.hypot(m[0] - x, m[1] - z) < 30) : sq.size > 0); if (v !== up) { if (v) { if (b.stage === true) Stage.get('depth').yield(t, i); X.raise(t, i, 'detail'); } else X.lower(t, i); hit = true; } } if (hit) { X.hideOld(t); ch = true; } } if (ch) { const dp = Stage.get('depth'); if (dp) dp.sync(); X.changed(); } }   // sync: the map gives a building that comes back its cornice again
  const send = B => { for (const k in B.g.attributes) { const a = B.g.attributes[k]; a.updateRange.offset = 0; a.updateRange.count = B.v * a.itemSize; a.needsUpdate = true; } B.g.index.updateRange.count = B.i; B.g.index.needsUpdate = true; B.g.setDrawRange(0, B.i); B.m.visible = B.i > 0; };
  function fill(c) {
    near.v = near.i = 0; full = 0; const high = c.y > HIGH, order = []; tick_++; k_ = X.small ? .7 : 1; lettering(c); const flags = [];
    for (const D of [...sq.values(), ...metro.values()]) { let fi = 0; const J = D.inst, ms = D.geo.models, f = D.mesh, close = !D.box || away(c, D.box) < 420;
      if (f && high || !close && !f) { if (f) f.m.visible = false; continue; }
      for (let k = 0; k < D.n; k++) { const o = k * 7, m = ms[J[o]]; if (hidden.has(m.g) || root.Sites && m.g === 'other' && Sites.draws(m.n, J[o + 1], J[o + 3])) continue; const [a, b, r] = m.r; if (f ? !D.far[k] && !close : 0) continue; const d = M.hypot(J[o + 1] - c.x, J[o + 3] - c.z, c.y - J[o + 2]) / k_; if (d < b || !f && d < r) { const l = d < a || m.l.length < 2 ? 0 : d < b ? 1 : 2; order.push([d, D, k, M.min(l, m.l.length - 1)]); if (J[o] === C.flag && D.texts && d < 60) flags.push([d, 'B:' + D.texts[D.flag[k]].slice(2)]); } else if (d < r && D.far[k]) { const [s, n] = D.far[k]; f.x.set(f.all.subarray(s, s + n), fi); fi += n; } }
      if (f) { f.g.index.updateRange.count = fi; f.g.index.needsUpdate = true; f.g.setDrawRange(0, fi); f.i = fi; f.m.visible = fi > 0; } }
    const L = []; if (!hidden.has('signs') && c.y < NEAR) for (const D of sq.values()) if (away(c, D.box) < NEAR * k_) for (let k = 0; k < D.q; k++) { const o = k * 4, d = M.hypot(D.plate[o] - c.x, D.plate[o + 2] - c.z, c.y - D.plate[o + 1]); if (d < NEAR * k_) L.push([d, D, k]); }
    L.sort((a, b) => a[0] - b[0]); fill.L = L; const W = new Map(); for (const [d, k] of flags) W.set(k, d); for (const [d, D, k] of L) { const n = D.keys[D.key[k]]; if (!W.has(n)) W.set(n, d); }
    want = []; short = 0; for (const k of W.keys()) { const h = held.get(k); h ? h.used = tick_ : want.push(k); } want.sort((a, b) => W.get(a) - W.get(b)); fill.faces = W.size;
    order.sort((a, b) => a[0] - b[0]); for (const [, D, k, l] of order) add(near, D, k, l); send(near); hang();
    let gi = 0; const A = glass.a.array; if (c.y < 200) { const put = (P, x, y, z, s, k, sx, sy) => { if (gi + P.length > A.length) return; for (let i = 0; i < P.length; i += 3) { A[gi++] = x + k * P[i] * sx + s * P[i + 2] * sx; A[gi++] = y + P[i + 1] * sy; A[gi++] = z - s * P[i] * sx + k * P[i + 2] * sx; } };
      for (const [d, D, k] of order) { const J = D.inst, o = k * 7; if (D.hole !== undefined) put(D.glass, 0, 0, 0, 0, 1, 1, 1); else if (J[o] === C.shelterM) put(C.shelter, J[o + 1], J[o + 2], J[o + 3], M.sin(J[o + 4]), M.cos(J[o + 4]), J[o + 5], J[o + 6]); } }
    glass.a.updateRange.count = gi; glass.a.needsUpdate = true; glass.g.setDrawRange(0, gi / 3); glass.n = gi / 9; glass.m.visible = gi > 0;
    if (full) console.warn('Street detail: no room for ' + full + ' items');
  }
  // the sign plates whose faces are painted
  // Street names read the right way round from both sides: two faces back to back, each seen from its own side
  function hang() { const B = plates; B.v = B.i = 0; for (const [, D, k] of fill.L) { const n = D.key[k], h = held.get(D.keys[n]); if (!h) continue; const both = D.both[n]; if (B.v + (both ? 8 : 4) > B.nv) break; h.used = tick_; const o = k * 4, [w, g] = D.size[n], r = h.r;
    for (let e = both ? -1 : 1; e < 2; e += 2) { const s = e * M.sin(D.plate[o + 3]), c = e * M.cos(D.plate[o + 3]), v = B.v, f = both ? .01 : 0; for (let i = 0; i < 4; i++) { const a = i & 1, b = i >> 1, x = (a - .5) * w, p = (v + i) * 3, q = (v + i) * 4, u = (v + i) * 2; B.p[p] = D.plate[o] + c * x + s * f; B.p[p + 1] = D.plate[o + 1] + (.5 - b) * g; B.p[p + 2] = D.plate[o + 2] - s * x + c * f; B.n[q] = s * 127; B.n[q + 1] = 0; B.n[q + 2] = c * 127; B.n[q + 3] = both ? 127 : 0; B.u[u] = (r[0] + a * r[2]) * 65535; B.u[u + 1] = (r[1] + b * r[3]) * 65535; }
    B.x.set([v, v + 2, v + 3, v, v + 3, v + 1], B.i); B.v += 4; B.i += 6; } } send(B); }
  function show(v) { for (const B of [near, plates, glass]) if (B) B.m.visible = v; if (lanes) lanes.m.visible = v; for (const D of sq.values()) if (D.paint) D.paint.visible = v; if (!v) for (const D of sq.values()) if (D.mesh) D.mesh.m.visible = false; U.dtOn.value = v ? 1 : 0; if (!v && X && I) { swap(null); openings({ x: 0, z: 0 }, false); } }
  const layer = {
    name: 'detail', label: 'Street signs, lamps, bus stops and Metro entrances', get on() { return on; }, set on(v) { on = v; if (state === 2) { show(v); at = null; if (X) X.changed(); } }, init(x) { X = x; }, attach() { at = null; if (X) X.redraw(); },   // a map square that arrives late still gets its brick boxes put aside
    // no street tree stands in an open Metro entrance
    hidesTree(x, y) { if (!U.dtOn.value) return false; const H = U.dtH.value; for (let i = 0; i < 8; i += 2) { const a = H[i], b = H[i + 1]; if (b.x < .1) continue; const dx = x - a.x, dz = -y - a.y, p = a.z * dx - a.w * dz, q = a.w * dx + a.z * dz; if (M.abs(p) < b.x + .6 && q > b.y - .6 && q < b.z + 5 || M.hypot(p, q + b.w) < b.w + .6) return true; } return false; },
    frame() {
      if (!X || !X.city() || state < 0) return false; const c = X.cam.position, t = performance.now();
      if (!state) { if (c.y > 1500) return false; state = 1; start().then(() => X.redraw()).catch(e => { state = -1; console.warn('Street detail did not load:', e.message); }); return false; }
      if (state < 2) return false; edits(); if (c.y > 1500) { if (at) { for (const B of [near, plates, glass]) B.m.visible = false; for (const D of sq.values()) if (D.mesh) D.mesh.m.visible = false; swap(null); at = null; } U.dtOn.value = 1; stream.left = 0; return false; }
      if (!was || was.distanceTo(c) > .01) { if (was) movedAt = t; was = c.clone(); } const mv = t - movedAt < 200 ? 1 : 0; if (mv) { clearTimeout(rest); rest = setTimeout(() => X.redraw(), 260); } U.dtMove.value = mv; U.dtOn.value = 1; stream(c);
      const s = [...hidden].join(); if (!at || s !== seen || at.distanceTo(c) > M.max(4, c.y * .06)) { const fresh = !at || s !== seen; at = c.clone(); seen = s; const t1 = performance.now(); openings(c, !hidden.has('metro')); swap(c); fill(c); if (lanes) lanes.m.visible = true; layer.ms = performance.now() - t1; if (fresh || !shAt || shAt.distanceTo(c) > 24) { shAt = c.clone(); X.changed(); } }   // the map redraws its shadows by itself every 23 m; more often costs time and shows nothing
      if (want.length) { const f = want.some(k => k[0] === 'B'); paintFaces(mv ? 1.5 : 8); if (f && !want.some(k => k[0] === 'B')) at = null; hang(); X.redraw(); }
      return false;
    }
  };
  let rest = 0;
  Stage.add(layer);
  root.Detail = { layer, again, refill() { at = null; }, groups: ['flags', 'signs', 'shelters', 'bins', 'hydrants', 'barriers', 'sheds', 'metro', 'bikeshare', 'other'], show(g, v) { v ? hidden.delete(g) : hidden.add(g); if (X) X.redraw(); }, busy: () => on && state >= 0 && !(!state && X.cam.position.y > 1500) && (state < 2 || !!job || !!stream.left || want.length > 0 || !at && X.cam.position.y < 1500),
    info: () => ({ on, state, squares: [...sq.keys()], metro: [...metro.keys()], ms: +(layer.ms || 0).toFixed(1), items: [...sq.values()].reduce((n, d) => n + d.n, 0), near: near && near.i / 3, far: [...sq.values()].reduce((n, d) => n + (d.mesh && d.mesh.m.visible ? d.mesh.i / 3 : 0), 0), plates: plates && plates.i / 6, faces: fill.faces, waiting: want.length, noRoom: short, openings: !!openings.any, glass: glass && glass.n, drawCalls: [near, plates, glass, lanes, ...[...sq.values()].map(d => d.paint && { m: d.paint }), ...[...sq.values()].map(d => d.mesh)].filter(b => b && b.m.visible).length }) };
})(window);
