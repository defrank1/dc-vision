// Round 9A.1, for designs that ask for the new rendering (they carry `look` in Studies.add). Two records are made once the view has settled, a small
// step at a time, and kept until the design, the light or the place changes:
//   the street: what the glass, glaze and metal of the building really face, drawn by the map itself from in front of it;
//   the sky: for each point in a box around the building, how much open sky it sees and from which side.
// Everything else on the map draws as before. With no such design on view, both records are released and the older drawing is used exactly.
(root => {
  const T = root.THREE, u = root.Look.u, blank = u.pbC.value, DIRS = 32, TILE = 512, COLS = 8, S = { made: 0, log: [], error: null };
  let cube = null, cc = null, sky = null, skyKey = '', key = '', want = '', still = 0, sig = -1, plan = null, tidy = null;
  const study = () => { const E = root.Examples; return E && E.on && E.study && root.Studies && root.Studies.D[E.study[0]] || null; };
  const wanted = d => d && d.look && !root.Look.light() && root.Look.state.on.light && root.Look.state.on.shade && !(root.Studies.off91) ? d : null;
  const pack = 'vec4 pack(float v){vec4 e=fract(v*vec4(1.,255.,65025.,16581375.));e-=e.yzww*vec4(1./255.,1./255.,1./255.,0.);return e;}';
  // leaves let about half the sky through; everything else is solid
  const depth = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: 'varying vec3 w;varying float soft;void main(){vec4 p=vec4(position,1.);soft=0.;\n#ifdef USE_INSTANCING\np=instanceMatrix*p;soft=1.;\n#endif\np=modelMatrix*p;w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: `precision highp float;varying vec3 w;varying float soft;${pack}void main(){if(soft>.5){vec3 q=fract(floor(w*2.7)*vec3(.1031,.1137,.0973));q+=dot(q,q.yzx+33.3);if(fract((q.x+q.y)*q.z*9.)<.5)discard;}gl_FragColor=pack(min(gl_FragCoord.z,.99999));}` });
  const fill = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { dm: { value: null }, O: { value: new T.Vector3() }, A: { value: new T.Vector4() }, N: { value: new T.Vector4() }, h: { value: 1 }, M: { value: [...Array(DIRS)].map(() => new T.Matrix4()) }, D: { value: [...Array(DIRS)].map(() => new T.Vector3()) } }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `precision highp float;uniform sampler2D dm;uniform vec3 O;uniform vec4 A,N;uniform float h;uniform mat4 M[${DIRS}];uniform vec3 D[${DIRS}];const vec2 G=vec2(${COLS}.,${DIRS / COLS}.);
      float t(vec2 p,float z,vec2 c){vec2 q=(c+clamp(p,.002,.998))/G;return step(z,dot(texture2D(dm,q),vec4(1.,1./255.,1./65025.,1./16581375.)));}
      void main(){vec2 g=floor(gl_FragCoord.xy),k=floor(g/N.xz);vec3 q=vec3(mod(g.x,N.x),k.x+k.y*N.w,mod(g.y,N.z))+.5;if(q.y>N.y){gl_FragColor=vec4(.5,1.,.5,1.);return;}
        vec3 w=O+vec3(A.x,0.,A.y)*q.x*h+vec3(A.z,0.,A.w)*q.z*h+vec3(0.,q.y*h,0.),m=vec3(0.);float a=0.;
        for(int i=0;i<${DIRS};i++){vec3 p=(M[i]*vec4(w,1.)).xyz*.5+.5;vec2 c=vec2(mod(float(i),G.x),floor(float(i)/G.x)),e=vec2(.6/${TILE}.);float z=p.z-.0009,v=1.;if(min(p.x,p.y)>.0&&max(p.x,p.y)<1.)v=.25*(t(p.xy+e*vec2(-1.,-1.),z,c)+t(p.xy+e*vec2(1.,-1.),z,c)+t(p.xy+e*vec2(-1.,1.),z,c)+t(p.xy+e,z,c));a+=v;m+=v*D[i];}
        gl_FragColor=vec4(m/${DIRS}.+.5,a/${DIRS}.);}` });
  const qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2), fill); quad.frustumCulled = false; qs.add(quad);
  // Evenly spread over the sky by area, so an unblocked point adds up to a full, level sky.
  const dirs = [...Array(DIRS)].map((_, i) => { const y = (i + .5) / DIRS, a = i * 2.399963 + .4, s = Math.sqrt(1 - y * y); return new T.Vector3(Math.cos(a) * s, y, Math.sin(a) * s); });
  function free() { if (tidy) { tidy(); tidy = null; } plan = null; if (cube) { cube.dispose(); cube = null; } if (sky) { sky.dispose(); sky = null; } u.pbC.value = blank; u.svT.value = null; u.svO.value.w = 0; key = skyKey = ''; }
  function sync() {
    if (S.busyNow) return; const d = wanted(study()); if (!d) { if (key || plan || cube) free(); u.v91.value = 0; want = ''; return; }
    const st = root.Look.state, e = root.Examples; want = [e.state.id, e.study.join(), st.preset, root.Look.dark].join('|'); const k = { room: 1, linen: 1, lamp: 1, shop: 1, ...d.look }; u.rm9.value.set(k.room, k.linen, k.lamp, k.shop); if (u.v91.value < 1) u.v91.value = 1;
  }
  // a renderer state that is always put back, even if a step fails
  function into(ren, scene, f) { const bg = scene.background, col = ren.getClearColor(new T.Color()), al = ren.getClearAlpha(), au = ren.autoClear, sh = scene.overrideMaterial; S.busyNow = true; try { f(); } finally { S.busyNow = false; scene.background = bg; scene.overrideMaterial = sh; ren.autoClear = au; ren.setRenderTarget(null); ren.setClearColor(col, al); } }
  // Where to look from: near the middle of the front, but clear of every tree crown, or the glass would mirror nothing but leaves.
  function spot(F, at) {
    const T_ = [], mid = (F.x0 + F.x1) / 2, c = at(mid, 0, 6); for (const t of root.rezone.tiles.values()) if (t.near && t.near.T) for (const q of t.near.T) { const X = q[0] + t.gx - c.x, Y = -(q[1] + t.gy) - c.z; if (X * X + Y * Y < 2500) T_.push([X + c.x, Y + c.z, q[3] || 3]); }
    let best = null, bs = -1e9; for (let o = Math.max(4, F.z1 + 1.5); o <= 17; o += 1.5) for (const l of [0, 3, -3, 6, -6, 10, -10]) { if (Math.abs(l) > (F.x1 - F.x0) / 2) continue; const p = at(mid + l, 6, o); let k = 5; for (const t of T_) k = Math.min(k, Math.hypot(t[0] - p.x, t[1] - p.z) - t[2]); const v = Math.min(k, 3) * 2 - o * .10 - Math.abs(l) * .06; if (v > bs) { bs = v; best = p; S.clear = +k.toFixed(1); } }
    return best || at(mid, 6, 6);
  }
  function* make(x) {
    const F = root.Studies.frame, { ren, scene } = x, R = root.rezone, { V, cam } = R, L0 = performance.now(), info = { triangles: 0, calls: 0 }, sk = JSON.stringify([root.Examples.state.id, F.id, F.x0, F.x1, F.z0, F.z1, F.H].map(v => v.toFixed ? +v.toFixed(1) : v));
    const at = (a, y, z) => new T.Vector3(F.o[0] + F.t[0] * a + F.n[0] * z, y, F.o[1] + F.t[1] * a + F.n[1] * z);
    if (!sky || sk !== skyKey) {   // --- the sky --- the same in every light, so it is made once for each design
    const m = 3.5, a0 = F.x0 - m, z0 = F.z0 - 2, W = F.x1 + m - a0, Z = F.z1 + 5 - z0, H = F.H + 3.5; let h = .2, nx, ny, nz, nc; for (; ; h *= 1.04) { nx = Math.ceil(W / h); ny = Math.ceil(H / h); nz = Math.ceil(Z / h); nc = Math.floor(2048 / nx); if (nc && Math.ceil(ny / nc) * nz <= 2048) break; }
    const mid = at(a0 + W / 2, H / 2, z0 + Z / 2), rad = Math.hypot(W, H, Z) / 2 + .5, oc = new T.OrthographicCamera(-rad, rad, rad, -rad, 1, 200 + rad); oc.layers.set(2);
    const lay = [], bs = new T.Sphere(); const mark = () => { scene.updateMatrixWorld(); scene.traverse(q => { if (!q.isMesh || !(q.layers.mask & 2)) return; const g = q.geometry; if (q.isInstancedMesh) { if (q.count && q.count <= 150) { q.layers.enable(2); lay.push(q); } return; } if (!g.boundingSphere) g.computeBoundingSphere(); bs.copy(g.boundingSphere).applyMatrix4(q.matrixWorld); if (bs.radius < 130 && bs.center.distanceTo(mid) < 60 + rad + bs.radius) { q.layers.enable(2); lay.push(q); } }); }, unmark = () => { for (const q of lay.splice(0)) q.layers.disable(2); };
    const dm = new T.WebGLRenderTarget(TILE * COLS, TILE * DIRS / COLS, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }), next = new T.WebGLRenderTarget(nc * nx, Math.ceil(ny / nc) * nz, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false, depthBuffer: false }); tidy = () => { dm.dispose(); if (next !== sky) next.dispose(); };
    for (let i = 0; i < DIRS; i++) {
      into(ren, scene, () => { mark(); scene.background = null; scene.overrideMaterial = depth; ren.autoClear = false; ren.setClearColor(0xffffff, 1); dm.viewport.set(i % COLS * TILE, (i / COLS | 0) * TILE, TILE, TILE); dm.scissor.copy(dm.viewport); dm.scissorTest = true; ren.setRenderTarget(dm); ren.clear(); const d = dirs[i]; oc.position.copy(mid).addScaledVector(d, 199); oc.up.set(0, d.y > .95 ? 0 : 1, d.y > .95 ? 1 : 0); oc.lookAt(mid); oc.updateMatrixWorld(); ren.render(scene, oc); info.triangles += ren.info.render.triangles; info.calls += ren.info.render.calls; fill.uniforms.M.value[i].multiplyMatrices(oc.projectionMatrix, oc.matrixWorldInverse); fill.uniforms.D.value[i].copy(d); unmark(); });
      yield;
    }
    const f = fill.uniforms; f.dm.value = dm.texture; f.O.value.copy(at(a0, 0, z0)); f.A.value.set(F.t[0], F.t[1], F.n[0], F.n[1]); f.N.value.set(nx, ny, nz, nc); f.h.value = h;
    for (let b = 0, n = 8; b < n; b++) { into(ren, scene, () => { const w = next.width, y0 = Math.round(next.height * b / n), y1 = Math.round(next.height * (b + 1) / n); next.scissor.set(0, y0, w, y1 - y0); next.scissorTest = true; ren.autoClear = false; ren.setRenderTarget(next); ren.render(qs, qc); }); yield; }
    next.scissorTest = false; if (sky) sky.dispose(); sky = next; dm.dispose(); tidy = null; u.svT.value = sky.texture; u.svO.value.set(...at(a0, 0, z0).toArray(), h); u.svA.value.copy(f.A.value); u.svN.value.copy(f.N.value); u.svS.value.set(next.width, next.height); S.skyMs = performance.now() - L0; S.cells = [nx, ny, nz]; S.cell = +h.toFixed(3); skyKey = sk; x.maps(); x.redraw(); yield; }
    // --- the street --- seen from a little in front of the middle of the building, with the trees opposite in place
    const L1 = performance.now(), p = spot(F, at), nc_ = new T.WebGLCubeRenderTarget(640, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); tidy = () => { if (nc_ !== cube) nc_.dispose(); }; cc = new T.CubeCamera(.3, 30000, nc_);
    into(ren, scene, () => { const old = u.v91.value, st = V.st, fov = cam.fov, as = cam.aspect, p0 = cam.position.clone(), q0 = cam.quaternion.clone(); u.v91.value = Math.min(old, 1); try { V.st = { ...(st || {}), x: p.x, y: -p.z, yaw: Math.atan2(F.n[0], -F.n[1]), pitch: 0, clear: null, sight: 0, eye: 4.5 }; cam.position.copy(p); cam.fov = 150; cam.aspect = 3; x.trees(); x.dome.position.copy(p); x.maps(); cc.position.copy(p); cc.updateMatrixWorld(); cc.update(ren, scene); } finally { V.st = st; cam.fov = fov; cam.aspect = as; cam.position.copy(p0); cam.quaternion.copy(q0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); x.dome.position.copy(p0); u.v91.value = old; } });
    x.trees(); x.maps(); if (cube) cube.dispose(); cube = nc_; tidy = null; u.pbC.value = cube.texture; u.pbP.value.copy(p); u.v91.value = 2; S.made++; S.log.push({ skyMs: Math.round(info.calls ? S.skyMs : 0), streetMs: Math.round(performance.now() - L1), skyTriangles: info.triangles, skyCalls: info.calls, cells: S.cells, cell: S.cell, MB: +((sky.width * sky.height * 4 + 640 * 640 * 6 * 4 * 1.33) / 1048576).toFixed(1) }); x.redraw();
  }
  // Called between pictures, never while the view moves. True while a step was taken, so the map's own building work waits its turn.
  function tick(x) {
    sync(); if (!want) return false; if (want === key && !plan) return false;
    if (plan && plan.for !== want) { if (tidy) { tidy(); tidy = null; } plan = null; still = 0; }
    if (!plan) { const F = root.Studies.frame; if (!F || F.id !== root.Examples.study[0] || !x.quiet || x.sig !== sig || root.Examples.busy() || root.rezone.simple && root.rezone.simple.busy && root.rezone.simple.busy()) { sig = x.sig; still = 0; return false; } if (++still < 8) return false; plan = { for: want, it: make(x) }; }
    try { if (plan.it.next().done) { key = plan.for; plan = null; still = 0; } } catch (e) { S.error = String(e); console.warn('Street record', e); key = plan.for; plan = null; if (tidy) { tidy(); tidy = null; } }
    return true;
  }
  root.Probe = Object.defineProperty(Object.assign(S, { sync, tick, busy: () => !!want && want !== key, free }), 'on', { get: () => u.v91.value });
  // Both records live on the graphics card. If the browser loses the card and gets it back, they are empty, so they are made again.
  document.getElementById('c').addEventListener('webglcontextrestored', free);
})(window);
