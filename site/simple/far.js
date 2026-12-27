// The city beyond the loaded tiles: one box per building, roofs colored from the aerial photo, fading into haze.
// It fills in at once and costs one draw per 1.5 km square, so nothing ends at a hard edge while real detail is still loading.
// The same boxes stand for new buildings that are too far off to need their real fronts.
(root => {
  const T = root.THREE;
  const VS = `attribute vec4 iA,iB;attribute vec3 iC;uniform float grow;varying vec3 vW,vN,vC;varying vec2 vS;varying float vH,vO;
    void main(){vO=step(1.5,iC.x);float c=iB.x,s=iB.y,h=iB.z*(iB.w>1.5?grow:1.)*min(iB.w,1.);vec3 p=position;vec2 q=p.xz*iA.zw*min(iB.w,1.);vec3 w=vec3(iA.x+c*q.x+s*q.y,h*p.y+base_,-(iA.y+s*q.x-c*q.y));
      vN=normalize(vec3(c*normal.x+s*normal.z,normal.y,-(s*normal.x-c*normal.z)));vW=w;vC=iC-vec3(2.*vO,0.,0.);vH=h;vS=vec2(abs(normal.x)>.5?p.z*iA.w:p.x*iA.z,h*p.y);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
  const FS = photo => `precision highp float;uniform float night,fogD,mark;uniform vec3 sky;uniform sampler2D photo;uniform vec4 area;varying vec3 vW,vN,vC;varying vec2 vS;varying float vH,vO;${root.Near.GL}
    void main(){vec3 n=normalize(vN),c=vC;if(n.y>.5){${photo ? 'vec3 a=texture2D(photo,vec2((vW.x-area.x)/area.z,(-vW.z-area.y)/area.w)).rgb;c=mix(a,vec3(dot(a,vec3(.33))),.25)*.9+.06;' : 'c=mix(c,vec3(.74,.73,.70),.72);'}}
      else{vec2 q=vec2(vS.x/2.9,vS.y/3.1),w=fwidth(q),f=abs(fract(q)-.5),k=smoothstep(vec2(.30)+w,vec2(.30)-w,f);float near_=1.-smoothstep(.25,.8,max(w.x,w.y)),g=mix(.30,k.x*k.y,near_)*step(vS.y,vH-.7);c=mix(c,mix(vec3(.26,.31,.36),vec3(1.,.80,.48),night*.6),g*.62);}
      if(q_light>.5)c=litL(toL(c),n,vW,.1,n);else c=litC(c,n,vW,0.);gl_FragColor=fin(c,vec3(0.),vW,vec3(.15,.17,.27));${photo ? '' : 'gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.86,.13,.22)*(.62+.38*max(n.y,0.)+.22*max(n.x*-.45+n.z*.64,0.)),mark*.8*(1.-vO));'}}`;
  const unit = () => { const g = new T.BoxGeometry(1, 1, 1), ix = []; g.translate(0, .5, 0); for (let i = 0; i < 36; i += 6) if (i !== 18) for (let j = 0; j < 6; j++) ix.push(g.index.array[i + j]); return { p: g.attributes.position, n: g.attributes.normal, i: new T.BufferAttribute(new Uint16Array(ix), 1) }; };
  const WALL = ['#a07a66', '#8f6a58', '#b59a80', '#c4b6a0', '#a8a39a', '#93877b', '#bfa58c', '#7f6e64'], NEW = ['#c98f6c', '#b8735a', '#d8c6a4', '#cfae86', '#b9806a', '#dccfb8'];
  const tint = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };

  async function make(o) {   // o: { scene, city, X0, Y0, U, photo, tiles, changed(k), redraw }
    const r = await fetch('simple/far.bin'); if (!r.ok) throw new Error('far ' + r.status); const buf = await r.arrayBuffer(), n0 = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n0))).tiles; let at = 4 + n0;
    if (head.length !== o.city.tiles.length || head.some((h, i) => h[0] !== o.city.tiles[i][0] || h[1] !== o.city.tiles[i][1])) throw new Error('far.bin was built for other tiles');
    const [a, b, c, e] = o.city.base, U = { night: o.U.night, sky: o.U.sky, fogD: o.U.fogD, ...root.Near.uniforms(o.U), photo: { value: o.photo }, area: { value: new T.Vector4(a - o.X0, b - o.Y0, c - a, e - b) } }, grow = { value: 1 }, box = unit();
    const mat = (photo, base) => new T.ShaderMaterial({ extensions: { derivatives: true }, side: T.DoubleSide, uniforms: { ...U, mark: o.U.mark, grow: photo ? { value: 1 } : grow }, vertexShader: VS.replace('base_', base), fragmentShader: FS(photo) });
    const M = mat(true, '-3.9'), MN = mat(false, '0.05'), W = WALL.map(tint), NW = NEW.map(tint);
    const mesh = (n, m, i) => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', box.p); g.setAttribute('normal', box.n); g.setIndex(box.i); for (const [k, s] of [['iA', 4], ['iB', 4], ['iC', 3]]) g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(n * s), s)); g.instanceCount = n; const h = head[i]; g.boundingSphere = new T.Sphere(new T.Vector3(h[0] * o.city.ts - o.X0 + 750, 30, -(h[1] * o.city.ts - o.Y0 + 750)), 1130); const q = new T.Mesh(g, m); o.scene.add(q); return q; };
    const put = (g, i, x, y, w, d, an, h, c) => { const A = g.attributes; A.iA.setXYZW(i, x, y, w, d); A.iB.setXYZW(i, Math.cos(an), Math.sin(an), h, 1); A.iC.setXYZ(i, c[0], c[1], c[2]); };
    const S = head.map((h, i) => { const lots = new Int16Array(buf, at, h[2] * 2); at += h[2] * 4; const D = new Int16Array(buf, at, h[3] * 7); at += h[3] * 14; return { i, lots, D, n: h[3], gx: h[0] * o.city.ts - o.X0, gy: h[1] * o.city.ts - o.Y0, m: null, plans: null }; });
    function old(s) { const m = s.m = mesh(s.n, M, s.i), g = m.geometry, D = s.D; for (let i = 0, j = 0; i < s.n; i++, j += 7) put(g, i, s.gx + (D[j] + 7500) / 10, s.gy + (D[j + 1] + 7500) / 10, D[j + 2] / 10, D[j + 3] / 10, D[j + 4] * Math.PI / 18000, D[j + 5] / 10, W[(D[j] * 7 + D[j + 1] * 13 + D[j + 6] >>> 0) % W.length]); hide(s); }
    function hide(s) { if (!s.m) return; const A = s.m.geometry.attributes.iB, D = s.D; let ch = false; for (let i = 0; i < s.n; i++) { const l = D[i * 7 + 6], v = l >= 0 && o.changed(s.i * 100000 + l) ? 0 : 1; if (A.array[i * 4 + 3] !== v) { A.array[i * 4 + 3] = v; ch = true; } } if (ch) A.needsUpdate = true; }
    const F = {
      ready: true, center: k => { const s = S[Math.floor(k / 100000)], i = k % 100000 * 2; return s && [s.gx + s.lots[i] / 2, s.gy + s.lots[i + 1] / 2]; },
      within(inside, bb) { const out = []; for (const s of S) { if (s.gx > bb[2] || s.gy > bb[3] || s.gx + 1500 < bb[0] || s.gy + 1500 < bb[1]) continue; for (let i = 0; i < s.lots.length; i += 2) { const x = s.gx + s.lots[i] / 2, y = s.gy + s.lots[i + 1] / 2; if (inside(x, y)) out.push(s.i * 100000 + i / 2); } } return out; },
      grow, sync() { for (const s of S) hide(s); },
      // new buildings: [[key, [x,y,w,d,angle,height,...]], ...]. `fresh`: keys that rise with `grow`; the rest stand still. `only`: the tiles to rebuild, or all.
      plans(L, fresh, only) { const by = new Map(); for (const p of L) { const t = Math.floor(p[0] / 100000); let q = by.get(t); if (!q) by.set(t, q = []); q.push(p); }
        for (const s of S) { if (only && !only.has(s.i)) continue; const seen = s.plans ? s.plans.m.visible : true; if (s.plans) { o.scene.remove(s.plans.m); s.plans.m.geometry.dispose(); s.plans = null; } const q = by.get(s.i); if (!q) continue; const n = q.reduce((a, p) => a + p[1].length / 6, 0), m = mesh(n, MN, s.i), at = new Map(); m.visible = seen; let i = 0; for (const [k, b] of q) { at.set(k, [i, b.length / 6]); for (let j = 0; j < b.length; j += 6) { put(m.geometry, i, b[j], b[j + 1], b[j + 2], b[j + 3], b[j + 4], b[j + 5], NW[(k * 2654435761 >>> 0) % NW.length]); if (fresh && fresh.has(k)) m.geometry.attributes.iB.array[i * 4 + 3] = 2; i++; } } s.plans = { m, at }; } },
      // a new building gets its real front, or loses it again
      plan(k, on) { const s = S[Math.floor(k / 100000)], q = s && s.plans && s.plans.at.get(k); if (!q) return; const A = s.plans.m.geometry.attributes.iB; for (let i = q[0]; i < q[0] + q[1]; i++) A.array[i * 4 + 3] = on ? 1 : 0; A.needsUpdate = true; },
      // highlight only these keys (null: all). A color above 1 marks a block that keeps its natural color.
      only(set) { for (const s of S) if (s.plans) { const A = s.plans.m.geometry.attributes.iC; for (const [k, [i, n]] of s.plans.at) for (let j = i; j < i + n; j++) A.array[j * 3] = A.array[j * 3] % 2 + (set && !set.has(k) ? 2 : 0); A.needsUpdate = true; } },
      showPlans(v) { for (const s of S) if (s.plans) s.plans.m.visible = v; },
      frame(cam) { let made = 0; for (const s of S) { const t = o.tiles.get(s.i), on = !t; if (on && !s.m) { if (made++ > 7) { o.redraw(); continue; } old(s); } if (!s.m) continue; s.m.visible = on; if (on) { const d = Math.hypot(s.gx + 750 - cam.position.x, s.gy + 750 + cam.position.z); s.m.geometry.instanceCount = Math.max(1, Math.round(s.n * (d < 5000 ? 1 : d < 8000 ? .6 : d < 12000 ? .35 : .2))); } } }
    };
    return F;
  }
  root.Far = { make };
})(window);
