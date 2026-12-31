// Round 7D contact shading. The finished picture and its depth are kept for a moment, and corners where surfaces meet are darkened a little:
// under sills and cornices, behind porch posts, where steps, fences and trunks meet the ground. Works on everything in view, old or new.
(root => {
  const T = root.THREE; let rt = null, a = null, b = null, c = null, quad, qs, qc, mA, mB, mC, mD, bad = false, using = false, W = 0, H = 0;
  const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', M = (f, u) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: 'precision highp float;varying vec2 v;' + f, uniforms: u, depthTest: false, depthWrite: false });
  function make(ren) {
    qs = new T.Scene(); qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad = new T.Mesh(new T.PlaneGeometry(2, 2), null); quad.frustumCulled = false; qs.add(quad);
    const D = { zt: { value: null }, nf: { value: new T.Vector2() }, pr: { value: new T.Vector2() }, px: { value: new T.Vector2() }, rad: { value: new T.Vector3() } }, Z = 'uniform sampler2D zt;uniform vec2 nf,pr,px;uniform vec3 rad;vec2 sn(vec2 q){return (floor(q/px+.001)+.5)*px;}float lin(vec2 q){float d=texture2D(zt,sn(q)).x;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}vec3 pos(vec2 q){q=sn(q);float z=lin(q);return vec3((q*2.-1.)*pr*z,z);}';
    mA = M(Z + `
      void main(){ vec2 v0=(floor(gl_FragCoord.xy)*2.+.5)*px; vec3 p=pos(v0); if(p.z>rad.z){gl_FragColor=vec4(1.);return;}
        // the flatter of the two neighbors on each side gives the true surface at an edge
        vec3 r=pos(v0+vec2(px.x,0.))-p,l=p-pos(v0-vec2(px.x,0.)),u=pos(v0+vec2(0.,px.y))-p,d=p-pos(v0-vec2(0.,px.y));
        vec3 dx=abs(r.z)<abs(l.z)?r:l,dy=abs(u.z)<abs(d.z)?u:d,n=normalize(cross(dx,dy)); if(n.z>0.)n=-n;
        float R=clamp(p.z*rad.x,rad.y,rad.y*16.),k=R/(p.z*pr.y)*.5,j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,o=0.;
        k=min(k,.16); float bias=.012+p.z*.0009;
        for(int i=0;i<12;i++){ float f=(float(i)+.5)/12.,t=float(i)*2.39996+j,s=f*sqrt(f)*k; vec2 q=v0+vec2(cos(t)*pr.y/pr.x,sin(t))*s; if(min(q.x,q.y)<0.||max(q.x,q.y)>1.)continue; vec3 e=pos(q)-p; float L=length(e)+1e-4,c=max(dot(e,n)-bias,0.)/L; o+=c*(1.-smoothstep(R*.45,R*1.15,L)); }
        gl_FragColor=vec4(clamp(1.-o/12.*3.3,0.,1.),0.,0.,1.); }`, D);
    const blur = `uniform sampler2D t;uniform vec2 st;` + Z + `void main(){float z=lin(v),s=0.,w=0.;for(int i=-3;i<=3;i++){vec2 q=v+st*float(i);float g=exp(-float(i*i)*.16)*max(0.,1.-abs(lin(q)-z)/(.05+z*.02));s+=texture2D(t,q).x*g;w+=g;}gl_FragColor=vec4(w>0.?s/w:1.,0.,0.,1.);}`;
    mB = M(blur, { ...D, t: { value: null }, st: { value: new T.Vector2() } });
    mC = M(`uniform sampler2D c,t;uniform float amt,far_;uniform vec2 h;` + Z + `
      void main(){ vec4 q=texture2D(c,v); float z=lin(v); float s=0.,w=1e-4; for(int i=0;i<4;i++){vec2 o=v+(vec2(mod(float(i),2.),floor(float(i)*.5))-.5)*h;float g=max(1e-3,1.-abs(lin(o)-z)/(.04+z*.015));s+=texture2D(t,o).x*g;w+=g;}
        float ao=mix(1.,s/w,amt*(1.-smoothstep(far_*.6,far_,z))),l=dot(q.rgb,vec3(.3,.59,.11));
        // skylight is what a corner loses; full sun mostly still arrives
        ao=mix(ao,1.,.45*smoothstep(.45,.9,l)); vec3 k=mix(vec3(ao),vec3(1.)-(1.-ao)*vec3(1.,.97,.90),.7);
        gl_FragColor=vec4(q.rgb*k,1.); }`, { ...D, c: { value: null }, t: { value: null }, amt: { value: 1 }, far_: { value: 100 }, h: { value: new T.Vector2() } });
    mD = M('uniform sampler2D c;void main(){gl_FragColor=vec4(texture2D(c,v).rgb,1.);}', { c: { value: null } });
  }
  // While the map moves, app.js asks for a smaller picture (Contact.small). It is drawn and shaded at that size, then stretched over the canvas by one cheap copy.
  // The canvas itself never changes size, because changing it makes the browser wait: on an M1 that was a freeze of a third of a second at the start of every move.
  const little = ren => { const q = C.small, c = ren.domElement; return q && c.width === q.of[0] && c.height === q.of[1] ? q : null; };   // a saved picture sets its own canvas size, and is never drawn small
  function goal(ren, v) { const q = little(ren); return q ? v.set(q.w, q.h) : ren.getDrawingBufferSize(v); }
  // The set for full size is kept while moving (otherwise the one used just before), so going from full size to the moving size and back does not build targets each time.
  let spare = null;
  function size(ren) {
    const s = goal(ren, new T.Vector2()); if (rt && s.x === W && s.y === H) return; const cur = rt && { rt, a, b, c, W, H }, hit = spare && spare.W === s.x && spare.H === s.y ? spare : null; let keep = cur; if (spare && !hit) { const F = root.rezone && root.rezone.full, full = q => F && q.W === F[0] && q.H === F[1]; if (cur && full(spare) && !full(cur)) { keep = spare; toss(cur); } else toss(spare); } spare = keep; if (hit) { ({ rt, a, b, c, W, H } = hit); return; } rt = c = null; W = s.x; H = s.y;
    const o = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat, generateMipmaps: false, stencilBuffer: false };
    rt = new T.WebGLMultisampleRenderTarget(W, H, o); rt.samples = Math.min(4, ren.capabilities.maxSamples || 4); rt.depthTexture = new T.DepthTexture(W, H, T.UnsignedIntType); rt.depthTexture.minFilter = rt.depthTexture.magFilter = T.NearestFilter;
    const h = { ...o, depthBuffer: false }; a = new T.WebGLRenderTarget(W + 1 >> 1, H + 1 >> 1, h); b = new T.WebGLRenderTarget(W + 1 >> 1, H + 1 >> 1, h);
  }
  const toss = q => { q.rt.depthTexture.dispose(); q.rt.dispose(); q.a.dispose(); q.b.dispose(); if (q.c) q.c.dispose(); };
  function free() { if (spare) { toss(spare); spare = null; } if (!rt) return; toss({ rt, a, b, c }); rt = c = null; W = H = 0; }
  // At rest without shading: let the full-size set go, keep the small one so that the next move does not build it again.
  function trim() { const F = root.rezone && root.rezone.full, full = q => !F || q.W === F[0] && q.H === F[1]; if (spare && full(spare)) { toss(spare); spare = null; } if (rt && full({ W, H })) { toss({ rt, a, b, c }); rt = c = null; W = H = 0; if (spare) { ({ rt, a, b, c, W, H } = spare); spare = null; } } }
  // Whether the canvas smooths edges itself. Asked once and kept: a browser that has just lost the graphics card answers null, and an error here would stop the map for good.
  let aa = null; const smooths = ren => { if (aa === null) { const q = ren.getContext().getContextAttributes(); if (q) aa = !!q.antialias; } return !!aa; };
  const C = {
    on: true, set(v) { C.on = v; if (!v) free(); if (root.rezone) root.rezone.redraw(); }, get active() { return using && !!rt; }, small: null, goal, scales: ren => !bad && ren.capabilities.isWebGL2 && !!T.WebGLMultisampleRenderTarget, get pixels() { return rt ? W * H + (spare ? spare.W * spare.H : 0) : 0; }, amount: .9,
    // Draws the scene to the screen. Falls back to a plain draw whenever the effect is off, unsupported or out of range.
    render(ren, scene, cam, V) {
      const d = V.st ? Math.max(20, (V.st.eye || 1.75) * 1.4) : V.d, use = C.on && !bad && ren.capabilities.isWebGL2 && T.WebGLMultisampleRenderTarget && d < 900 && !root.Look.light() && root.Look.state.on.shade;
      const can = C.scales(ren), tiny = can ? little(ren) : null, own = can && !smooths(ren); using = !!use;   // own: the canvas does not smooth edges, so every picture goes through the smoothed target
      if (!use && !tiny && !own) { if (rt) root.Look.light() ? free() : trim(); ren.render(scene, cam); return; }
      if (!qs) make(ren); size(ren); if (spare && root.Look.light()) { toss(spare); spare = null; }
      ren.setRenderTarget(rt); ren.render(scene, cam); const auto = ren.info.autoReset; ren.info.autoReset = false;
      const near = !!V.st && d < 40, u = mA.uniforms, t = Math.tan(cam.fov * Math.PI / 360); u.zt.value = rt.depthTexture; u.nf.value.set(cam.near, cam.far); u.pr.value.set(t * cam.aspect, t); u.px.value.set(1 / W, 1 / H); u.rad.value.set(near ? .035 : .03, near ? .55 : .9, near ? 170 : d * 4 + 60);
      const pass = (m, to) => { quad.material = m; ren.setRenderTarget(to); ren.render(qs, qc); }, show = t => { mD.uniforms.c.value = t; pass(mD, null); };
      if (!use) show(rt.texture); else {
      pass(mA, a); const st = mB.uniforms.st.value; mB.uniforms.t.value = a.texture; st.set(2 / W, 0); pass(mB, b); mB.uniforms.t.value = b.texture; st.set(0, 2 / H); pass(mB, a);
      const q = mC.uniforms; q.c.value = rt.texture; q.t.value = a.texture; q.amt.value = C.amount; q.far_.value = u.rad.value.z; q.h.value.set(2 / W, 2 / H); if (tiny && !c) c = new T.WebGLRenderTarget(W, H, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat, generateMipmaps: false, stencilBuffer: false, depthBuffer: false }); pass(mC, tiny ? c : null); if (tiny) show(c.texture); }
      ren.info.autoReset = auto;
      if (C.checked !== true) { C.checked = true; const e = ren.getContext().getError(); if (e) { bad = true; console.warn('Contact shading is off on this device, code ' + e); free(); ren.render(scene, cam); } }
    }
  };
  root.Contact = C;
})(window);
