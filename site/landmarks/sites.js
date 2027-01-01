// Fountains, statues and squares, one by one, from Open DC by Greg Miller and contributors (MIT code, see NOTICE-open-dc.txt). Baked by tools/opendc/sites.mjs, listed in sites/index.json.
// A place loads within 900 m of the camera and goes past 1,200 m. Full detail close by, a simpler shape farther off, the plainest beyond. What the map drew there steps back only while the model is up:
// switched off, or if a file does not arrive, the map draws as it did.
(root => {
  const T = root.THREE, Stage = root.Stage, M = Math, DIR = 'landmarks/sites/', LOAD = 900, DROP = 1200; let X = null, on = true, L = null, state = 0, mat = null; const up = new Map(), failed = new Map();

  const common = () => ({ night: X.U.night, sky: X.U.sky, fogD: X.U.fogD, ...root.Near.uniforms(X.U) });
  const HEAD = () => `precision highp float;uniform float night,fogD;uniform vec3 sky;${root.Near.GL}
    float h2(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}`;
  // kind: 0 stone and paint, 1 metal, 2 water, 3 wood, 4 lamp, 5 leaves, 6 gold
  const solid = () => mat || (mat = new T.ShaderMaterial({ uniforms: common(), side: T.DoubleSide, vertexShader: 'attribute vec4 nm,cl;varying vec3 vW,vN,vC;varying vec2 vK;void main(){vW=position;vN=nm.xyz;vC=cl.rgb;float k=floor(cl.a*255.+.5);vK=vec2(floor(k/16.),mod(k,16.)/15.);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: HEAD() + `varying vec3 vW,vN,vC;varying vec2 vK;void main(){vec3 n=normalize(vN),V=normalize(cameraPosition-vW);if(dot(n,V)<0.&&!gl_FrontFacing)n=-n;float k=floor(vK.x+.5),D=distance(cameraPosition,vW);vec3 c=vC,g=vec3(0.);
      if(k<.5||k>2.5&&k<3.5){vec2 q=vec2(vW.x+vW.z,vW.y*1.3);c*=.95+.05*ns(q*1.7)+.05*ns(vW.xz*3.1+q*5.);if(k<.5&&abs(n.y)<.5)c*=mix(.86,1.,smoothstep(.1,.75,vW.y));}
      if(k>4.5&&k<5.5){vec2 q=abs(n.y)>.6?vW.xz:vec2(vW.x*abs(n.z)+vW.z*abs(n.x),vW.y),e=vec2(.03,0.);float f=1.-smoothstep(18.,70.,D),a=ns(q*9.)*.6+ns(q*23.)*.4;c*=mix(1.,.45+1.05*a,f)*(.88+.24*ns(q*1.3));n=normalize(n+f*1.1*vec3(ns(q*15.)-.5,ns(q*15.+9.)-.5,ns(q*15.+21.)-.5));}
      if(k>1.5&&k<2.5){vec2 p=vW.xz*2.4;float e=.08,a=ns(p)+.5*ns(p*2.7+5.),f=1.-smoothstep(25.,90.,D);n=normalize(vec3((a-ns(p+vec2(e,0.))-.5*ns((p+vec2(e,0.))*2.7+5.))*.9*f,1.,(a-ns(p+vec2(0.,e))-.5*ns((p+vec2(0.,e))*2.7+5.))*.9*f));}
      if(k>3.5&&k<4.5)g=mix(c*.06,vec3(1.,.86,.62)*1.1,night);else g=c*vK.y*night*.55;
      vec3 l=litC(c,n,vW,k>4.5&&k<5.5?.4:0.);
      if(q_light>.5){vec3 r=reflect(-V,n);vec3 R=skyL(normalize(vec3(r.x,max(r.y,.05),r.z)));float w=pow(1.-max(dot(n,V),0.),k>1.5&&k<2.5?5.:3.);
        if(k>1.5&&k<2.5)l=mix(l,R,.05+.75*w)+sunC*pow(max(dot(r,sunD),0.),180.)*1.6*gSun;
        else if(k>.5&&k<1.5)l+=R*toL(c)*(.35+.9*w)+R*.05*w+sunC*(toL(c)*.8+.04)*pow(max(dot(r,sunD),0.),22.)*gSun;
        else if(k>5.5)l+=R*toL(c)*1.1+sunC*toL(c)*pow(max(dot(r,sunD),0.),30.)*2.*gSun;}
      gl_FragColor=fin(l,g,vW,vec3(.13,.16,.26));}` }));
  const lettering = t => new T.ShaderMaterial({ uniforms: { ...common(), tx: { value: t } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'attribute vec3 nm,cl;varying vec3 vW,vN,vC;varying vec2 vU;void main(){vW=position;vN=nm;vC=cl;vU=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: HEAD() + 'uniform sampler2D tx;varying vec3 vW,vN,vC;varying vec2 vU;void main(){float a=texture2D(tx,vU).a;if(a<.02)discard;gl_FragColor=vec4(fin(litC(vC,normalize(vN),vW,0.),vC*.2*night,vW,vec3(.13,.16,.26)).rgb,a*(1.-smoothstep(35.,55.,distance(cameraPosition,vW))));}' });

  // the model's own axes to the map's: z points the way its front faces
  const frame_ = s => { const a = s.front * M.PI / 180, c = M.cos(a), k = M.sin(a), [X0, Y0] = X.origin(), x = s.at[0] - X0, z = -(s.at[1] - Y0); return { p: (o, i, a, b, e) => { o[i] = x - c * a + k * e; o[i + 1] = b; o[i + 2] = z - k * a - c * e; }, n: (o, i, a, b, e) => { o[i] = -c * a + k * e; o[i + 1] = b; o[i + 2] = -k * a - c * e; } }; };
  const unpack = async r => { const b = await new Response((await r.blob()).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); h.levels = h.levels.map(e => { const o = { dry: e.dry }; for (const k of ['P', 'N', 'C', 'I']) { const [c, at, l] = e[k]; o[k] = new { Int16Array, Int8Array, Uint8Array, Uint16Array, Uint32Array }[c](b, 4 + n + at, l); } return o; }); return h; };
  const show = (g, m, order) => { const q = new T.Mesh(g, m); q.name = 'site'; q.matrixAutoUpdate = false; q.renderOrder = order; X.scene.add(q); return q; };
  function shape(s, d, l) {
    const F = frame_(s), { P, N, C, I, dry } = d.levels[l], n = P.length / 3, p = new Float32Array(n * 3), m = new Int8Array(n * 4), t = [0, 0, 0], g = new T.BufferGeometry();
    for (let i = 0; i < n; i++) { const a = i * 3; F.p(p, a, P[a] * d.unit, P[a + 1] * d.unit, P[a + 2] * d.unit); F.n(t, 0, N[a], N[a + 1], N[a + 2]); m[i * 4] = t[0]; m[i * 4 + 1] = t[1]; m[i * 4 + 2] = t[2]; }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('nm', new T.BufferAttribute(m, 4, true)); g.setAttribute('cl', new T.BufferAttribute(C, 4, true)); g.setIndex(new T.BufferAttribute(I, 1)); g.computeBoundingSphere(); g.setDrawRange(0, dry); const q = show(g, solid(), 0); q.layers.enable(1);
    if (dry < I.length) { const w = new T.BufferGeometry(); for (const k of ['position', 'nm', 'cl']) w.setAttribute(k, g.attributes[k]); w.setIndex(g.index); w.boundingSphere = g.boundingSphere; w.setDrawRange(dry, I.length - dry); const f = new T.Mesh(w, solid()); f.name = 'site'; f.matrixAutoUpdate = false; q.add(f); }   // falling water throws no shadow
    return q;
  }
  // Inscriptions: each different word once in a small picture, hung on the stone
  function words(s, d) {
    if (!d.texts.length) return null; const W = 1024, PX = 64, e = document.createElement('canvas'), c = e.getContext('2d'), key = t => [t.s, t.f, t.w].join('|'), at = new Map(); e.width = e.height = W; let x = 4, y = 4; c.textBaseline = 'alphabetic'; c.fillStyle = '#fff';
    for (const t of d.texts) { const k = key(t); if (at.has(k)) continue; const font = f => `${t.w} ${f}px ${t.f === 'serif' ? 'Georgia, "Times New Roman", serif' : 'Arial, Helvetica, sans-serif'}`, sp = (t.sp || 0) * PX; let f = PX * 1.42; c.font = font(f); const len = () => [...t.s].reduce((a, q) => a + c.measureText(q).width + sp, -sp); let w = len(), q = 1; if (w > W - 12) { q = (W - 12) / w; f *= q; c.font = font(f); w = W - 12; } if (x + w + 8 > W) { x = 4; y += PX * 1.9; } if (y + PX * 1.9 > W) break; let u = x; for (const l of t.s) { c.fillText(l, u, y + PX * 1.25); u += c.measureText(l).width + sp * q; } at.set(k, [x - 2, y, w + 4, PX * 1.8, PX * q]); x += w + 12; }
    const T_ = d.texts.filter(t => at.has(key(t))), n = T_.length * 4, p = new Float32Array(n * 3), m = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2), ix = [], F = frame_(s), hue = new T.Color();
    T_.forEach((t, i) => { const [ax, ay, w, h, cap] = at.get(key(t)), k = t.z / cap, o = t.m, base = PX * 1.25, rgb = [1, 3, 5].map(j => parseInt(t.c.slice(j, j + 2), 16) / 255); for (let j = 0; j < 4; j++) { const a = j & 1, b = j >> 1, lx = (a - .5) * w * k, ly = ((base - cap / 2) - b * h) * k, v = i * 4 + j, lz = .008; F.p(p, v * 3, o[0] * lx + o[4] * ly + o[8] * lz + o[12], o[1] * lx + o[5] * ly + o[9] * lz + o[13], o[2] * lx + o[6] * ly + o[10] * lz + o[14]); F.n(m, v * 3, o[8], o[9], o[10]); col.set(rgb, v * 3); uv[v * 2] = (ax + a * w) / W; uv[v * 2 + 1] = 1 - (ay + b * h) / W; } const v = i * 4; ix.push(v, v + 2, v + 3, v, v + 3, v + 1); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('nm', new T.BufferAttribute(m, 3)); g.setAttribute('cl', new T.BufferAttribute(col, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(ix); g.computeBoundingSphere(); const t = new T.CanvasTexture(e); t.anisotropy = 4; return show(g, lettering(t), 2);
  }

  const dist = (s, c) => { const [X0, Y0] = X.origin(); return M.hypot(M.max(0, M.hypot(s.at[0] - X0 - c.x, -(s.at[1] - Y0) - c.z) - s.r), c.y); };
  // the map's own outlines at this spot step back, and come back
  function stand(s, v) { for (const t of X.tiles.values()) { let hit = false; for (const [n, i] of s.hide) { if (X.tileName(t) !== n) continue; const b = t.b[i]; if (!b || (b.up === 'sites') === v) continue; if (v) { if (b.stage === true) Stage.get('depth').yield(t, i); hit = X.raise(t, i, 'sites') || hit; } else { X.lower(t, i); hit = true; } } if (hit) { X.hideOld(t); const d = Stage.get('depth'); if (d) d.sync(); X.changed(); } } }
  const free = m => { for (const c of m.children) c.geometry.dispose(); m.geometry.dispose(); };
  function take(u) { for (const k of ['mesh', 'text']) if (u[k]) { X.scene.remove(u[k]); free(u[k]); if (k === 'text') { u[k].material.uniforms.tx.value.dispose(); u[k].material.dispose(); } u[k] = null; } }
  const replant = u => { if (u.s.notree && root.rezone && root.rezone.N) root.rezone.N.trees(true); };
  function drop(id) { const u = up.get(id); if (!u) return; up.delete(id); take(u); stand(u.s, false); replant(u); X.changed(); if (root.Detail && Detail.refill) Detail.refill(); }
  function place(u, l) { if (u.mesh) { X.scene.remove(u.mesh); free(u.mesh); } else if (root.Detail && Detail.refill) Detail.refill(); const first = !u.mesh; u.mesh = l ? shape(u.s, u.d, l - 1) : shape(u.s, u.n, 0); if (first) replant(u); u.l = l; if (l && u.text) u.text.visible = false; if (!l) { if (!u.text) u.text = words(u.s, u.n); else u.text.visible = true; } stand(u.s, true); layer.sync(); X.changed(); X.redraw(); }
  function get(u, f, k) { const id = u.s.id; fetch(DIR + f + '.bin').then(r => { if (!r.ok) throw Error(f + ' ' + r.status); return unpack(r); }).then(d => { u[k] = d; X.redraw(); }).catch(e => { failed.set(f, (failed.get(f) || 0) + 1); if (k === 'n') u.asked = false; else if (up.get(id) === u) up.delete(id); console.warn('Fountains and statues:', e.message); X.redraw(); }); }
  const layer = { name: 'sites', label: 'Fountains, statues and squares', get on() { return on; }, set on(v) { on = v; if (!v) for (const id of [...up.keys()]) drop(id); if (X) X.redraw(); }, init(x) { X = x; }, attach() { for (const u of up.values()) if (u.mesh) stand(u.s, true); },
    // the tree record, read from above, took a statue and some flagpoles for trees
    hidesTree(x, y) { const [X0, Y0] = X.origin(); for (const u of up.values()) if (u.mesh && u.s.notree) for (const [a, b] of u.s.notree) if (M.hypot(x + X0 - u.s.at[0] - a, y + Y0 - u.s.at[1] - b) < 1.5) return true; return false; },
    frame() {
      if (!X || !X.city() || state < 0) return false; const c = X.cam.position;
      if (!state) { if (c.y > LOAD) return false; state = 1; fetch(DIR + 'index.json').then(r => { if (!r.ok) throw Error('list ' + r.status); return r.json(); }).then(d => { L = d.sites; state = 2; X.redraw(); }).catch(e => { state = -1; console.warn('Fountains and statues did not load:', e.message); }); return false; }
      if (state < 2) return false; const weak = !!root.Look.light() || X.small;
      for (const s of L) { const q = dist(s, c), u = up.get(s.id), k = weak ? .5 : 1, a = s.near * k;
        if (!u) { if (q < LOAD && !(failed.get(s.id) > 2)) { const n = { s, d: null, n: null, asked: false, mesh: null, text: null, l: -1 }; up.set(s.id, n); get(n, s.id, 'd'); } continue; }
        if (q > DROP) { drop(s.id); continue; } if (!u.d) continue;
        if (!u.asked && q < a * 1.5 && !(failed.get(s.id + '-near') > 2)) { u.asked = true; get(u, s.id + '-near', 'n'); }   // full detail is its own file, fetched on the way in
        const l = u.n && q < a * (u.l === 0 ? 1.15 : 1) ? 0 : q < 260 * k * (u.l === 1 ? 1.1 : 1) ? 1 : 2; if (l !== u.l) place(u, l); }
      return false;
    },
    credit: 'Fountains and statues: adapted from <a href="https://github.com/gregmiller00/open-dc" target="_blank" rel="noopener">Open DC</a>, \u00a9 2026 Open DC contributors, <a href="landmarks/NOTICE-open-dc.txt" target="_blank" rel="noopener">MIT license</a>.' };
  // a rezoned spot shows the proposal, not the statue
  layer.sync = () => { for (const u of up.values()) { if (!u.mesh) continue; let gone = false; for (const t of X.tiles.values()) for (const [n, i] of u.s.hide) if (X.tileName(t) === n && t.b[i] && X.gone(t, i)) gone = true; u.mesh.visible = !gone; if (u.text) u.text.visible = !gone && !u.l; } };
  Stage.add(layer);
  // street furniture that a model draws itself, such as the benches around a fountain
  const draws = (kind, x, z) => { if (!on) return false; const [X0, Y0] = X.origin(); for (const u of up.values()) if (u.mesh && u.s.drops) { const r = M.hypot(x + X0 - u.s.at[0], -z + Y0 - u.s.at[1]); for (const [k, a, b] of u.s.drops) if (k === kind && r > a && r < b) return true; } return false; };
  root.Sites = { layer, draws, busy: () => on && state >= 0 && (state === 1 || state === 0 && X.cam.position.y < LOAD || [...up.values()].some(u => !u.mesh || u.asked && !u.n)), info: () => [...up.values()].map(u => [u.s.id, u.l, u.mesh ? u.mesh.geometry.index.count / 3 : 0]) };
})(window);
