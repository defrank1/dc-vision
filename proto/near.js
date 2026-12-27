// Realism layer for Rezone DC: sun shadows, sky shading, crisp streets, street trees and detailed houses near the viewer.
(function (root) {
  const T = root.THREE;
  // ---- shared lighting code, included by every material ----
  const GL = `uniform sampler2D shM,hM;uniform mat4 shP;uniform vec4 hB;uniform float shOn,shT,fine;
    float unp(vec4 c){return dot(c,vec4(1.,1./255.,1./65025.,1./16581375.));}
    float sunAt(vec3 w){vec3 p=(shP*vec4(w,1.)).xyz*.5+.5;float e=max(abs(p.x-.5),abs(p.y-.5))*2.;if(shOn<.5||e>=1.||p.z>=1.)return 1.;float s=0.,z=p.z-.0006;
      float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*6.283;float cs=cos(j),sn=sin(j);
      for(int i=0;i<8;i++){float a=float(i)*2.39996,r=sqrt((float(i)+.5)/8.)*1.9;vec2 o=vec2(cos(a),sin(a))*r;o=vec2(o.x*cs-o.y*sn,o.x*sn+o.y*cs);s+=step(z,unp(texture2D(shM,p.xy+o*shT)));}
      return mix(s/8.,1.,smoothstep(.8,1.,e));}
    float skyAt(vec3 w,vec3 n){if(shOn<.5)return 1.;vec2 c=(w.xz-hB.xy)/hB.z;if(max(abs(c.x),abs(c.y))>.96)return 1.;float o=0.;vec2 k=n.xz;
      for(int i=0;i<8;i++){float a=float(i)*.7854+.39;vec2 d=vec2(cos(a),sin(a));if(dot(d,k)<-.2)continue;for(int j=0;j<2;j++){float r=j==0?2.2:8.;vec2 q=(w.xz+d*r+k*.6-hB.xy)/hB.z*.5+.5;float h=unp(texture2D(hM,vec2(q.x,1.-q.y)))*hB.w;o+=clamp((h-w.y-.4)/(r*1.5),0.,1.)*(j==0?.55:.45);}}
      return 1.-clamp(o/8.*(1.+.7*length(k)),0.,.72);}
    vec3 litC(vec3 c,vec3 n,vec3 w,float wrap){float d=dot(n,normalize(vec3(-.45,.62,.64)));d=max(wrap>0.?(d+wrap)/(1.+wrap):d,0.);float s=d>0.?d*sunAt(w+n*.12):0.,a=skyAt(w,n);
      return c*(vec3(.50,.55,.63)*a*(.80+.20*n.y)+vec3(1.02,.94,.79)*s);}`;
  const uniforms = U => ({ shM: U.shM, hM: U.hM, shP: U.shP, hB: U.hB, shOn: U.shOn, shT: U.shT, fine: U.fine });
  const init = U => Object.assign(U, { shM: { value: null }, hM: { value: null }, shP: { value: new T.Matrix4() }, hB: { value: new T.Vector4(0, 0, 1, 200) }, shOn: { value: 0 }, shT: { value: 1 / 2048 }, fine: { value: 1 } });

  function make(ctx) {
    const { Q, Kit, scene, ren, cam, U, tiles, small, undelta, redraw, focus, V, inRing, fogGL, siteOf, key } = ctx; let on = true, dirtySh = true;
    const base = u => ({ night: U.night, sky: U.sky, fogD: U.fogD, ...uniforms(U), ...u });

    // ---- sky ----
    const dome = new T.Mesh(new T.SphereGeometry(20000, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, uniforms: { sky: U.sky, night: U.night }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform vec3 sky;uniform float night;varying vec3 d;void main(){vec3 n=normalize(d);float h=max(n.y,0.);vec3 z=mix(vec3(.33,.53,.76),vec3(.02,.03,.08),night);vec3 c=mix(sky,z,1.-exp(-h*3.2));float g=max(dot(n,normalize(vec3(-.45,.62,.64))),0.);c+=vec3(1.,.9,.7)*(pow(g,24.)*.14+pow(g,900.)*.7)*(1.-night);gl_FragColor=vec4(c,1.);}` }));
    dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);

    // ---- shadow and height maps, redrawn only when the view or the buildings change ----
    const MODE_W = self.TREE_MODE === 'winter', SZ = small ? 2048 : 4096, rt = n => new T.WebGLRenderTarget(n, n, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }), shR = rt(SZ), hR = new T.WebGLRenderTarget(1024, 1024, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false });
    U.shM.value = shR.texture; U.hM.value = hR.texture; U.shT.value = 1 / SZ;
    const leafS = 'float hs(vec3 p){p=fract(floor(p)*vec3(.1031,.1137,.0973));p+=dot(p,p.yzx+33.3);return fract((p.x+p.y)*p.z*9.);}', pack = 'vec4 pack(float v){vec4 e=fract(v*vec4(1.,255.,65025.,16581375.));e-=e.yzww*vec4(1./255.,1./255.,1./255.,0.);return e;}', vs = 'varying float y,tr;varying vec3 vw;void main(){vec4 p=vec4(position,1.);tr=0.;\n#ifdef USE_INSTANCING\ntr=step(.32,position.y);p=instanceMatrix*p;\n#endif\nvec4 w=modelMatrix*p;y=w.y;vw=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
    const mS = self._mS = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: vs, uniforms: { lf: { value: MODE_W ? .85 : .62 } }, fragmentShader: `varying float y,tr;varying vec3 vw;uniform float lf;${leafS}${pack}void main(){if(tr>.5&&hs(vw*2.2)<lf)discard;gl_FragColor=pack(min(gl_FragCoord.z,.99999));}` }), mH = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: vs, fragmentShader: `varying float y;${pack}void main(){gl_FragColor=pack(clamp(y/200.,0.,.9999));}` });
    const cS = new T.OrthographicCamera(-1, 1, 1, -1, 1, 4000), cH = new T.OrthographicCamera(-1, 1, 1, -1, 1, 600); cS.layers.set(1); cH.layers.set(1); cH.up.set(0, 0, -1); const sunDir = new T.Vector3(-.45, .62, .64).normalize(); let last = null;
    function maps() {
      if (!on || U.night.value > .5) { U.shOn.value = 0; return; }
      const st = V.st, d = st ? 60 : V.d, R = st ? 190 : Math.min(2400, Math.max(150, d * 1.15 + 40)), f = focus(), yaw = st ? st.yaw : V.yaw, k = st ? 110 : R * .25 * Math.cos(V.pitch), x = f[0] + Math.sin(yaw) * k, z = -(f[1] + Math.cos(yaw) * k);
      if (!dirtySh && last && Math.hypot(last[0] - x, last[1] - z) < R * .12 && Math.abs(last[2] / R - 1) < .2) return; last = [x, z, R]; dirtySh = false;
      cS.left = cS.bottom = -R; cS.right = cS.top = R; cS.position.set(x, 0, z).addScaledVector(sunDir, 1800); cS.near = 800; cS.far = 2800 + R; cS.lookAt(x, 0, z); cS.updateProjectionMatrix(); cS.updateMatrixWorld();
      cH.left = cH.bottom = -R; cH.right = cH.top = R; cH.position.set(x, 500, z); cH.lookAt(x, 0, z); cH.updateProjectionMatrix(); cH.updateMatrixWorld();
      const old = scene.background, cc = ren.getClearColor(new T.Color()), ca = ren.getClearAlpha(); scene.background = null;
      ren.setRenderTarget(shR); ren.setClearColor(0xffffff, 1); ren.clear(); mS.uniforms.lf.value = MODE_W ? .88 : st ? .76 : .6; scene.overrideMaterial = mS; ren.render(scene, cS); ren.setRenderTarget(hR); ren.setClearColor(0x000000, 0); ren.clear(); scene.overrideMaterial = mH; const tv = TR.map(m => m.visible); if (st || MODE_W) TR.forEach(m => m.visible = false); ren.render(scene, cH); TR.forEach((m, i) => m.visible = tv[i]);
      scene.overrideMaterial = null; ren.setRenderTarget(null); ren.setClearColor(cc, ca); scene.background = old; U.shP.value.multiplyMatrices(cS.projectionMatrix, cS.matrixWorldInverse); U.hB.value.set(x, z, R, 200); U.shOn.value = 1;
    }

    // ---- streets and sidewalks ----
    const GC = { r: [86, 88, 92], p: [112, 113, 114], w: [196, 192, 182], m: [142, 156, 112], x: [222, 221, 214], s: [178, 172, 162] }, GY = { m: .06, p: .05, r: .055, x: .075, w: .16, s: .2 };
    const gmat = new T.ShaderMaterial({ extensions: { derivatives: true }, side: T.DoubleSide, uniforms: base({}), vertexShader: 'attribute vec4 col;varying vec3 vW,vC;varying float k;varying vec2 vU;void main(){vC=col.rgb/255.;k=col.a;vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `precision highp float;uniform float night,fogD;uniform vec3 sky;varying vec3 vW,vC;varying float k;varying vec2 vU;${GL}
        float h2(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
        void main(){vec3 c=vC;vec2 p=vW.xz;float w=length(fwidth(p));float f=1.-smoothstep(.02,.3,w);c*=.93+.14*ns(p*.35)*(.6+.4*ns(p*.06));
          if(k<1.5){c*=1.-.1*f*step(.82,ns(p*vec2(1.7,1.3)));c*=1.+.1*f*(h2(floor(p*22.))-.5);}
          else if(k<2.5){vec2 g=abs(fract(p/1.5)-.5);c*=1.-.16*f*step(.488,max(g.x,g.y));c*=.95+.1*h2(floor(p/1.5));}
          else if(k<3.5){c=mix(vC*.93,vC*1.08,ns(p*2.5));}
          else if(k<4.5){c=mix(vec3(.34,.345,.36),vC*(.88+.12*ns(p*3.)),step(.5,fract(vU.x/1.2)));}
          else{c*=1.-.3*step(.8,fract(vU.x/.32));}
          c=litC(c,vec3(0.,1.,0.),vW,0.);c=mix(c,c*vec3(.13,.16,.26),night);float D=distance(cameraPosition,vW);float fog=1.-exp(-pow(D/fogD,2.));gl_FragColor=vec4(mix(c,sky,fog),1.);}` });
    const KI = { r: 1, p: 1, w: 2, m: 3, x: 4, s: 5 };
    function* ground(t, D) {
      const p = [], c = [], u = [], ix = []; let n = 0, done = 0;
      for (const k of ['m', 'p', 'r', 'x', 'w', 's']) for (const poly of D.g[k] || []) {
        const R = poly.map(undelta), V2 = R.map(r => r.map(q => new T.Vector2(q[0], q[1]))); let F; try { F = T.ShapeUtils.triangulateShape(V2[0], V2.slice(1)); } catch (e) { continue; }
        let ax = 1, ay = 0; if (k === 'x' || k === 's') { let L = 0; R[0].forEach((a, i) => { const b = R[0][(i + 1) % R[0].length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > L) { L = l; ax = (b[0] - a[0]) / l; ay = (b[1] - a[1]) / l; } }); }
        const s = n; for (const r of R) for (const q of r) { p.push(q[0], GY[k], -q[1]); c.push(...GC[k], KI[k]); u.push(q[0] * ax + q[1] * ay, 0); n++; } for (const f of F) ix.push(s + f[0], s + f[1], s + f[2]);
        if (k === 'w') for (const r of R) for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; p.push(a[0], 0, -a[1], b[0], 0, -b[1], b[0], GY.w, -b[1], a[0], GY.w, -a[1]); for (let j = 0; j < 4; j++) { c.push(168, 165, 157, 1); u.push(0, 0); } ix.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }
        if (++done % 140 === 0) yield;
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('col', new T.BufferAttribute(new Uint8Array(c), 4)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(u), 2)); g.setIndex(new T.BufferAttribute(new Uint32Array(ix), 1));
      const m = new T.Mesh(g, gmat); m.frustumCulled = false; m.position.set(0, 0, 0); t.grp.add(m); t.near.gm = m; t.nearU.value = 1; redraw();
    }

    // ---- trees ----
    const MODE = self.TREE_MODE || 'full', seeU = { see: { value: new T.Vector4(0, 0, 0, 0) }, seeP: { value: new T.Vector3() } };
    const leafC = MODE_W ? [[118, 106, 94], [110, 100, 90], [126, 113, 98], [66, 84, 62], [120, 108, 96]] : [[74, 98, 50], [62, 86, 46], [88, 106, 56], [48, 70, 48], [92, 98, 52]];
    function treeGeo(blobs, det, seed) { let s = seed; const R = () => (s = s * 16807 % 2147483647) / 2147483647, P = [], N = [], C = []; const add = (g, m, c, crown) => { if (g.index) g = g.toNonIndexed(); g.applyMatrix4(m); const p = g.attributes.position.array, n = g.attributes.normal.array; for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); if (crown) { let x = p[i] * .9, y = (p[i + 1] - .55) * 1.6, z = p[i + 2] * .9; const l = Math.hypot(x, y, z) || 1; x = x / l * .75 + n[i] * .5; y = y / l * .75 + n[i + 1] * .5; z = z / l * .75 + n[i + 2] * .5; const q = Math.hypot(x, y, z); N.push(x / q, y / q, z / q); const k = c * (.72 + .38 * Math.min(1, Math.max(0, (p[i + 1] - .25) / .7))); C.push(k, 1); } else { N.push(n[i], n[i + 1], n[i + 2]); C.push(1, 0); } } };
      add(new T.CylinderGeometry(.026, .05, .5, det ? 6 : 4, 1, true), new T.Matrix4().makeTranslation(0, .25, 0), 1, 0); if (det) for (let i = 0; i < 4; i++) { const a = i * 1.6 + 1, m = new T.Matrix4().makeRotationFromEuler(new T.Euler(.0, a, .75)); m.premultiply(new T.Matrix4().makeTranslation(-Math.sin(.75) * .12 * Math.cos(a), .5, Math.sin(.75) * .12 * Math.sin(a))); add(new T.CylinderGeometry(.018, .04, .34, 4, 1, true), m, 1, 0); }
      for (let i = 0; i < blobs; i++) { const y = .36 + .54 * (i + .5) / blobs, e = Math.sqrt(Math.max(.05, 1 - Math.pow((y - .6) / .4, 2))), a = i * 2.4 + R(), r = e * .72 * Math.sqrt(.25 + .75 * R()), q = (.16 + .12 * R()) * (blobs < 12 ? 1.9 : blobs < 20 ? 1.4 : 1), m = new T.Matrix4().makeRotationFromEuler(new T.Euler(R() * 3, R() * 3, 0)).premultiply(new T.Matrix4().makeScale(q * 1.3, q * .5, q * 1.3)).premultiply(new T.Matrix4().makeTranslation(Math.cos(a) * r, y, Math.sin(a) * r)); add(new T.IcosahedronGeometry(1, det ? 1 : 0), m, .85 + .3 * R(), 1); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('k', new T.BufferAttribute(new Float32Array(C), 2)); return g; }
    const tm = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: base(seeU), vertexShader: 'attribute vec2 k;attribute vec3 tint;varying vec3 vN,vW,vC;varying float leaf;void main(){leaf=k.y;vC=mix(vec3(.36,.30,.25),tint,k.y)*k.x;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vec3 s=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vN=normalize((instanceMatrix*vec4(normal/(s*s),0.)).xyz);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `#define WINTER ${MODE_W}
#define CUT ${MODE === 'cut'}
precision highp float;uniform float night,fogD;uniform vec3 sky,seeP;uniform vec4 see;varying vec3 vN,vW,vC;varying float leaf;${GL}float h3(vec3 p){p=fract(p*vec3(.1031,.1137,.0973));p+=dot(p,p.yzx+33.3);return fract((p.x+p.y)*p.z*9.);}
        float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+1.),f.x),f.y),f.z);}
        void main(){vec3 n=normalize(vN),c=vC;vec3 e=cameraPosition-vW;float D=length(e);e/=D;
          if(leaf>.5&&see.w>0.){vec3 ax=seeP-cameraPosition;float L=length(ax);ax/=L;float a=dot(-e*D,ax),k=length(-e*D-ax*a),lim=see.w*clamp(a/L,.0,1.)+see.x;float in_=(1.-smoothstep(lim*.8,lim*1.15,k))*(1.-smoothstep(L*see.y,L*see.y+4.,a));if(n3(vW*see.z)>1.-(CUT?smoothstep(.25,.7,in_)*1.05:(see.x>.5?.86:.77)*in_))discard;c*=1.+.5*in_;}
          if(leaf>.5&&WINTER){float q=abs(n3(vW*vec3(1.6,.9,1.6)+7.)-.5),q2=abs(n3(vW*vec3(4.,2.,4.))-.5);if(q>.03+D*.00012&&q2>.05+D*.0002)discard;}if(leaf>.5&&!WINTER){float q=1.-smoothstep(60.,320.,D),a=n3(vW*1.7),b=n3(vW*6.),d=mix(.5,n3(vW*15.),1.-smoothstep(12.,60.,D));float h=a*.4+b*.35+d*.25;float nd=abs(dot(n,e));if(h<.40*q||nd<.6&&h<.66*(1.-nd/.6))discard;c*=1.+(h-.5)*1.1*max(q,.35);n=normalize(n+(vec3(b,d,a)-.5)*.9*q);}vec3 lc=c*vec3(.86,.92,.74);c=litC(c,n,vW,leaf*.45);if(leaf>.5)c=mix(c,lc,.34);c=mix(c,c*vec3(.13,.16,.26),night);float fog=1.-exp(-pow(D/fogD,2.));gl_FragColor=vec4(mix(c,sky,fog),1.);}` });
    const NH = small ? 40 : 170, NL = small ? 600 : 9000, TR = [[treeGeo(46, 1, 11), NH], [treeGeo(13, 0, 5), NL]].map(([g, n]) => { const m = new T.InstancedMesh(g, tm, n); g.setAttribute('tint', new T.InstancedBufferAttribute(new Float32Array(n * 3), 3)); m.count = 0; m.frustumCulled = false; m.layers.enable(1); scene.add(m); return m; });
    let yard = [], treeAt = null, leafy = true, lite = 1;
    function trees(force) {
      if (MODE === 'clear' || MODE === 'cut') { const s = V.st; if (s) { const c = Math.cos(s.pitch), L = Math.max(14, Math.hypot(V.x - s.x, V.y - s.y)) + 4; seeU.seeP.value.set(s.x + Math.sin(s.yaw) * c * L, 1.75 + Math.sin(s.pitch) * L + 1, -s.y - Math.cos(s.yaw) * c * L); seeU.see.value.set(1.2, 1.0, 5., L * (MODE === 'cut' ? 2.2 : .95)); }
        else { const b = self.rezone.selBox && self.rezone.selBox(); if (b) { seeU.seeP.value.set(b[0], 5, -b[1]); seeU.see.value.set(0, .985, 2.4, b[2]); } else seeU.see.value.w = 0; } }
      const f = focus(), cx = cam.position.x, cz = cam.position.z; if (!force && treeAt && Math.hypot(treeAt[0] - cx, treeAt[1] - cz) < Math.max(12, (V.st ? 60 : V.d) * .12)) return; treeAt = [cx, cz]; const show = on && leafy && (V.st || V.d < 2600), L = [], R = V.st ? 420 : Math.min(1500, 350 + V.d * .9), gx = f[0] + Math.sin((V.st || V).yaw) * R * .3, gz = f[1] + Math.cos((V.st || V).yaw) * R * .3;
      if (show) { for (const t of tiles.values()) if (t.near && t.near.T) { if (Math.abs(t.gx + 750 - gx) > 750 + R || Math.abs(t.gy + 750 - gz) > 750 + R) continue; for (const q of t.near.T) { const x = q[0] + t.gx, y = q[1] + t.gy; if (Math.abs(x - gx) < R && Math.abs(y - gz) < R) { const s = MODE === 'small' ? .55 : 1; if (MODE !== 'street' || q[5]) L.push([Math.hypot(x - cx, -y - cz), x, y, q[2] * s, q[3] * s, q[4]]); } } } for (const q of yard) L.push([Math.hypot(q[0] - cx, -q[1] - cz), ...q]); }
      if (V.st) for (let i = L.length; i--;) if (L[i][0] < L[i][4] + 2.2) L.splice(i, 1); L.sort((a, b) => a[0] - b[0]); const M = new T.Matrix4(), qn = new T.Quaternion(), up = new T.Vector3(0, 1, 0), n = [0, 0];
      for (const q of L) { const j = q[0] < 130 && n[0] < NH ? 0 : 1; if (j && n[1] >= NL * lite) break; const h = Math.abs(Math.sin(q[1] * 12.9 + q[2] * 7.7) * 4375.5) % 1, C = leafC[q[5]], k = .88 + .26 * h, i = n[j]++; qn.setFromAxisAngle(up, h * 6.28); const r = q[4] * (q[5] === 3 ? .8 : 1.12); M.compose(new T.Vector3(q[1], 0, -q[2]), qn, new T.Vector3(r, q[3], r)); TR[j].setMatrixAt(i, M); TR[j].geometry.attributes.tint.setXYZ(i, C[0] / 255 * k, C[1] / 255 * k, C[2] / 255 * k); }
      TR.forEach((m, j) => { m.count = n[j]; m.instanceMatrix.needsUpdate = true; m.geometry.attributes.tint.needsUpdate = true; }); dirtySh = true;
    }

    // ---- detailed houses near the viewer ----
    const CS = 90, cells = new Map(); let kitM = null;
    function cellList(t) { const M = new Map(); t.b.forEach((b, i) => { if (b.lot < 0) return; const s = t.near.H.substr(b.lot * 3, 3); if (!s || s[0] === '.' || b.h > 16 || b.h < 3.6) return; const A = Math.abs(Q.area(b.r)); if (A < 32 || A > 420) return; const p = b.r[0], k = Math.floor(p[0] / CS) + ',' + Math.floor(p[1] / CS); let q = M.get(k); if (!q) M.set(k, q = []); q.push(i); }); return M; }
    function buildCell(t, k, ids) {
      const B = Kit.buffer(), P = []; for (const i of ids) { const b = t.b[i], L = t.lots[b.lot], s = B.i.length; B.zc = ctx.zoneCol(L); try { Kit.house(B, b.r.map(p => [p[0] + t.gx, p[1] + t.gy]), b.h, L, t.near.H.substr(b.lot * 3, 3), b.col, key(t.ti, i) % 9973, Q); } catch (e) { B.i.length = s; continue; } P.push([b, s, B.i.length - s]); }
      if (!B.n) { cells.set(t.ti + ':' + k, { t, P: [], m: null }); return; } const g = Kit.geometry(B), m = new T.Mesh(g, ctx.kit()); m.frustumCulled = false; m.layers.enable(1); scene.add(m); const c = { t, P, m, idx: g.index.array.slice() }; for (const [b, s, n] of P) { b.det = true; b.dc = c; b.ds = s; b.dn = n; b.doff = false; } cells.set(t.ti + ':' + k, c); ctx.hideOld(t); dirtySh = true; redraw();
    }
    function dropCell(k) { const c = cells.get(k); if (!c) return; cells.delete(k); for (const [b] of c.P) { b.det = false; b.dc = null; } if (c.m) { scene.remove(c.m); c.m.geometry.dispose(); } if (tiles.has(c.t.ti)) ctx.hideOld(c.t); dirtySh = true; }

    // ---- streaming ----
    let job = null; const loading = new Set();
    async function load(t) { if (loading.has(t.ti)) return; loading.add(t.ti); try { const [x, y] = ctx.city().tiles[t.ti], r = await fetch(`near/${x}_${y}.json`); if (!r.ok) throw 0; const D = await r.json(), L = []; let a = 0, b = 0; for (let i = 0; i < D.t.length; i += 5) { a += D.t[i]; b += D.t[i + 1]; { const c = D.t[i + 4]; let h = Math.min(30, D.t[i + 2] / 2), q = Math.max(D.t[i + 3] / 4, h * .24); L.push([a / 2, b / 2, h, Math.min(q, h * .62), (c & 7) % 5, c >> 3]); } } if (!tiles.has(t.ti)) return; t.near = { T: L, H: D.h, g: D }; t.near.cells = cellList(t); treeAt = null; redraw(); } catch (e) { t.nearFail = (t.nearFail || 0) + 1; } finally { loading.delete(t.ti); } }
    function tick() {
      if (!on || !ctx.city()) return; const f = focus(), d = V.st ? 40 : V.d, end = performance.now() + (small ? 5 : 9);
      if (job) { do { if (job.next().done) { job = null; break; } } while (performance.now() < end); return; }
      const far = t => Math.max(Math.abs(t.gx + 750 - f[0]), Math.abs(t.gy + 750 - f[1])) - 750, A = [...tiles.values()].sort((a, b) => far(a) - far(b));
      if (d < 2600) for (const t of A) { if (!t.near && !loading.has(t.ti) && (t.nearFail || 0) < 3 && far(t) < 700 && loading.size < 2) { load(t); break; } if (t.near && !t.near.gm && !t.near.gj && far(t) < 500) { t.near.gj = true; job = ground(t, t.near.g); return; } }
      const RH = small ? 170 : V.st ? 260 : 380; if (d < 950) { let best = null; const fx = f[0] + Math.sin((V.st || V).yaw) * RH * .35, fy = f[1] + Math.cos((V.st || V).yaw) * RH * .35; for (const t of A) { if (!t.near || far(t) > RH * 1.4) continue; for (const [k, ids] of t.near.cells) { if (cells.has(t.ti + ':' + k)) continue; const [i, j] = k.split(',').map(Number), q = Math.hypot(t.gx + (i + .5) * CS - fx, t.gy + (j + .5) * CS - fy); if (q < RH && (!best || q < best[0])) best = [q, t, k, ids]; } } if (best) buildCell(best[1], best[2], best[3]); }
      if (cells.size > (small ? 24 : 90)) { const L = [...cells].map(([k, c]) => { const [ti, q] = k.split(':'), [i, j] = q.split(',').map(Number); return [Math.hypot(c.t.gx + (i + .5) * CS - f[0], c.t.gy + (j + .5) * CS - f[1]), k]; }).sort((a, b) => b[0] - a[0]); for (const [q, k] of L.slice(0, 4)) if (q > RH * 1.5) dropCell(k); }
    }
    return { tick, maps, trees, dome, busy: () => !!job || loading.size > 0, changed() { dirtySh = true; }, lite() { lite = .4; treeAt = null; dirtySh = true; }, showTrees(v) { leafy = v; treeAt = null; dirtySh = true; redraw(); }, yardTrees(L) { yard = L; treeAt = null; }, dropTile(t) { for (const [k, c] of [...cells]) if (c.t === t) dropCell(k); if (t.near && t.near.gm) t.near.gm.geometry.dispose(); },
      set(v) { on = v; U.fine.value = v ? 1 : 0; treeAt = null; dirtySh = true; if (!v) { for (const k of [...cells.keys()]) dropCell(k); U.shOn.value = 0; } for (const t of tiles.values()) if (t.near && t.near.gm) { t.near.gm.visible = v; t.nearU.value = v ? 1 : 0; } redraw(); }, get cells() { return cells.size; }, get trees_() { return TR.map(m => m.count); } };
  }
  root.Near = { GL, uniforms, init, make };
})(window);
