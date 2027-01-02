// Realism layer for Rezone DC: sun shadows, sky shading, crisp streets, street trees and detailed houses near the viewer.
(function (root) {
  const T = root.THREE;
  // ---- shared lighting code, included by every material ----
  const GL = root.Look.GL+`uniform sampler2D shM,hM;uniform mat4 shP;uniform vec4 hB;uniform float shOn,shT,fine;
    float unp(vec4 c){return dot(c,vec4(1.,1./255.,1./65025.,1./16581375.));}
    float sunAt(vec3 w){vec3 p=(shP*vec4(w,1.)).xyz*.5+.5;float e=max(abs(p.x-.5),abs(p.y-.5))*2.;if(shOn<.5||e>=1.||p.z>=1.)return 1.;float s=0.,z=p.z-.0006;
      float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*6.283;float cs=cos(j),sn=sin(j);
      for(int i=0;i<8;i++){float a=float(i)*2.39996,r=sqrt((float(i)+.5)/8.)*1.9;vec2 o=vec2(cos(a),sin(a))*r;o=vec2(o.x*cs-o.y*sn,o.x*sn+o.y*cs);s+=step(z,unp(texture2D(shM,p.xy+o*shT)));}
      return mix(s/8.,1.,smoothstep(.8,1.,e));}
    float skyAt(vec3 w,vec3 n){if(shOn<.5)return 1.;vec2 c=(w.xz-hB.xy)/hB.z;if(max(abs(c.x),abs(c.y))>.96)return 1.;float o=0.;vec2 k=n.xz;
      for(int i=0;i<8;i++){float a=float(i)*.7854+.39;vec2 d=vec2(cos(a),sin(a));if(dot(d,k)<-.2)continue;for(int j=0;j<2;j++){float r=j==0?2.2:8.;vec2 q=(w.xz+d*r+k*.6-hB.xy)/hB.z*.5+.5;float h=unp(texture2D(hM,vec2(q.x,1.-q.y)))*hB.w;o+=clamp((h-w.y-.4)/(r*1.5),0.,1.)*(j==0?.55:.45);}}
      return 1.-clamp(o/8.*(1.+.7*length(k)),0.,.72);}
`+root.Look.GL2;
  const uniforms = U => ({ shM: U.shM, hM: U.hM, shP: U.shP, hB: U.hB, shOn: U.shOn, shT: U.shT, fine: U.fine, ...root.Look.uniforms() });
  const init = U => Object.assign(U, { shM: { value: null }, hM: { value: null }, shP: { value: new T.Matrix4() }, hB: { value: new T.Vector4(0, 0, 1, 200) }, shOn: { value: 0 }, shT: { value: 1 / 2048 }, fine: { value: 1 } });

  function make(ctx) {
    const { Q, Kit, scene, ren, cam, U, tiles, small, undelta, redraw, focus, V, inRing, fogGL, siteOf, key } = ctx; let on = true, dirtySh = true;
    const base = u => ({ night: U.night, sky: U.sky, fogD: U.fogD, ...uniforms(U), ...u });

    // ---- sky ----
    const cloud = new T.TextureLoader().load('sky.jpg',redraw);
    const dome = new T.Mesh(new T.SphereGeometry(20000, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, uniforms: { sky: U.sky, night: U.night, cloud:{value:cloud}, cloudK: root.Look.cloud, fogD:U.fogD, ...uniforms(U) }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `precision highp float;uniform sampler2D cloud;uniform vec3 sky;uniform float night,fogD,cloudK;varying vec3 d;${GL}void main(){vec3 n=normalize(d);float h=max(n.y,0.);vec3 z=mix(vec3(.33,.53,.76),vec3(.02,.03,.08),night);vec3 c=mix(sky,z,1.-exp(-h*3.2));float g=max(dot(n,normalize(vec3(-.45,.62,.64))),0.);c+=vec3(1.,.9,.7)*(pow(g,24.)*.14+pow(g,900.)*.7)*(1.-night);vec3 ray=normalize(d);vec2 uv=vec2(.5+atan(ray.z,ray.x)/6.283185,1.-min(acos(clamp(ray.y,-1.,1.))/(3.141592*.56),.999));vec3 cc=texture2D(cloud,uv).rgb;if(q_air>.5){vec3 s=skyL(n);float g2=max(dot(n,sunD),0.);s+=sunC*(smoothstep(.99955,.99985,g2)*6.+pow(g2,900.)*.8);float cl=dot(cc,vec3(.333));vec3 body=toL(vec3(.42)+cl*.95)*(skyC*1.9+sunC*.50);float cover=smoothstep(.20,.52,cl)*cloudK*smoothstep(.015,.16,h);s=mix(s,body,cover);if(cloudK<.01)s*=1.-.10*smoothstep(.3,.6,cl)*smoothstep(.05,.5,h);gl_FragColor=vec4(dith(toS(tone(s))),1.);return;}cc=clamp(cc*2.52,0.,1.);gl_FragColor=vec4(mix(c,cc,.78*smoothstep(.012,.14,h)*(1.-night)),1.);}` }));
    dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);

    // ---- shadow and height maps, redrawn only when the view or the buildings change ----
    const SZ = small ? 2048 : 4096, rt = n => new T.WebGLRenderTarget(n, n, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }), shR = rt(SZ), hR = new T.WebGLRenderTarget(1024, 1024, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false });
    U.shM.value = shR.texture; U.hM.value = hR.texture; U.shT.value = 1 / SZ;
    const pack = 'vec4 pack(float v){vec4 e=fract(v*vec4(1.,255.,65025.,16581375.));e-=e.yzww*vec4(1./255.,1./255.,1./255.,0.);return e;}', vs = 'varying float y;void main(){vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\nvec4 w=modelMatrix*p;y=w.y;gl_Position=projectionMatrix*viewMatrix*w;}';
    const mS = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: vs, fragmentShader: `varying float y;${pack}void main(){gl_FragColor=pack(min(gl_FragCoord.z,.99999));}` }), mH = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: vs, fragmentShader: `varying float y;${pack}void main(){gl_FragColor=pack(clamp(y/200.,0.,.9999));}` });
    const cS = new T.OrthographicCamera(-1, 1, 1, -1, 1, 4000), cH = new T.OrthographicCamera(-1, 1, 1, -1, 1, 600); cS.layers.set(1); cH.layers.set(1); const L_=root.Look.u, cN=new T.OrthographicCamera(-1,1,1,-1,1,4000); cN.layers.set(1); let shR2=small?null:rt(2048); if(shR2)L_.shN.value=shR2.texture; cH.up.set(0, 0, -1); const sunDir = new T.Vector3(-.45, .62, .64).normalize(); let last = null;
    // when: 2 while the view is moving, 1 when it rests, nothing = now. Returns true if a redraw is still owed.
    let mapsAt = 0, shadowAt = null, owedShadow = false, movedAt = 0, seenAt = '';   // shadowAt: where the camera stood when the shadows were last drawn
    function maps(when) { if (root.Probe) root.Probe.sync();   // Round 9A.1: which drawing rules this picture uses
      // Small screens have only the wide shadow map, whose squares are about 19 cm: too coarse for a porch. A 9.1 design on view gets the fine one too, and it is let go afterwards.
      if (small) { const want = L_.v91.value > .5 && !root.Look.light(); if (want !== !!shR2) { if (want) { shR2 = rt(2048); L_.shN.value = shR2.texture; } else { L_.shN.value = null; L_.shW.value.w = 0; shR2.dispose(); shR2 = null; } dirtySh = true; } }
      const fineSh=root.Look.state.on.shade; if (!on || U.night.value > .5 && !root.Look.state.on.light) { U.shOn.value = 0; return; }
      const st = V.st && !(V.st.eye > 12) ? V.st : null, d = st ? 60 : V.st ? V.st.eye * 1.5 : V.d, R = st ? 190 : Math.min(2400, Math.max(150, d * 1.15 + 40)), f = focus(), yaw = (V.st || V).yaw, k = st ? 110 : V.st ? R * .3 : R * .25 * Math.cos(V.pitch), x = f[0] + Math.sin(yaw) * k, z = -(f[1] + Math.cos(yaw) * k);
      const near_ = last && Math.hypot(last[0] - x, last[1] - z) < R * .12 && Math.abs(last[2] / R - 1) < .2; if (!dirtySh && near_) return;
      if (when === 2 && last && Math.hypot(last[0] - x, last[1] - z) < R * 2.5 && last[2] / R < 4 && last[2] / R > .25 || when === 1 && near_ && performance.now() - mapsAt < 350) return true; mapsAt = performance.now(); last = [x, z, R]; dirtySh = false; shadowAt = [cam.position.x, cam.position.z]; owedShadow = false;
      cS.left = cS.bottom = -R; cS.right = cS.top = R; const sd=root.Look.u.sunD.value, snap=(c,r,n)=>{ // hold the map still in steps of one pixel, so edges do not crawl while the view moves
        const t=2*r/n, m=new T.Matrix4().lookAt(sd,new T.Vector3(),new T.Vector3(0,1,0)), p=new T.Vector3(x,0,z).applyMatrix4(m.clone().invert()); p.x=Math.round(p.x/t)*t; p.y=Math.round(p.y/t)*t; return p.applyMatrix4(m); };
      const ctr=fineSh?snap(cS,R,SZ):new T.Vector3(x,0,z); cS.position.copy(ctr).addScaledVector(sd, 1800); cS.near = fineSh?1800-R*1.6-230:800; cS.far = fineSh?1800+R*1.6:2800 + R; if(fineSh)cS.near=Math.max(1,cS.near); cS.lookAt(ctr); cS.updateProjectionMatrix(); cS.updateMatrixWorld();
      cH.left = cH.bottom = -R; cH.right = cH.top = R; cH.position.set(x, 500, z); cH.lookAt(x, 0, z); cH.updateProjectionMatrix(); cH.updateMatrixWorld();
      const old = scene.background, cc = ren.getClearColor(new T.Color()), ca = ren.getClearAlpha(); scene.background = null;
      ren.setRenderTarget(shR); ren.setClearColor(0xffffff, 1); ren.clear(); scene.overrideMaterial = mS; ren.render(scene, cS); ren.setRenderTarget(hR); ren.setClearColor(0x000000, 0); ren.clear(); scene.overrideMaterial = mH; ren.render(scene, cH);
      L_.shW.value.set(2*R/SZ, 2*R/SZ, cS.far-cS.near, 0);
      if (fineSh && shR2 && !root.Look.light()) { const Rn = st ? 46 : Math.max(38, Math.min(700, R * .30)), k2 = st ? 34 : k * .55 - (st ? 0 : R * .02), nx = f[0] + Math.sin(yaw) * k2, nz = -(f[1] + Math.cos(yaw) * k2), t = 2 * Rn / 2048, m = new T.Matrix4().lookAt(sd, new T.Vector3(), new T.Vector3(0, 1, 0)), p = new T.Vector3(nx, 0, nz).applyMatrix4(m.clone().invert()); p.x = Math.round(p.x / t) * t; p.y = Math.round(p.y / t) * t; p.applyMatrix4(m);
        cN.left = cN.bottom = -Rn; cN.right = cN.top = Rn; cN.near = cS.near; cN.far = cS.far; cN.position.copy(p).addScaledVector(sd, 1800); cN.lookAt(p); cN.updateProjectionMatrix(); cN.updateMatrixWorld();
        ren.setRenderTarget(shR2); ren.setClearColor(0xffffff, 1); ren.clear(); scene.overrideMaterial = mS; ren.render(scene, cN); L_.shQ.value.multiplyMatrices(cN.projectionMatrix, cN.matrixWorldInverse); L_.shW.value.set(2*Rn/2048, 2*R/SZ, cS.far-cS.near, 1); }
      scene.overrideMaterial = null; ren.setRenderTarget(null); ren.setClearColor(cc, ca); scene.background = old; U.shP.value.multiplyMatrices(cS.projectionMatrix, cS.matrixWorldInverse); U.hB.value.set(x, z, R, 200); U.shOn.value = 1;
    }

    // ---- streets and sidewalks ----
    const GC = { r: [86, 88, 92], p: [112, 113, 114], w: [196, 192, 182], m: [142, 156, 112], x: [222, 221, 214], s: [178, 172, 162] }, GY = { m: .06, p: .05, r: .055, x: .075, w: .16, s: .2 };
    // Round 7E: brick or concrete sidewalks and real grass near the camera. stK is 0 when the street layer is off, and then nothing here runs.
    const blankA = (() => { const t = new T.DataTexture2DArray(new Uint8Array([128, 128, 128, 255]), 1, 1, 1); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.needsUpdate = true; return t; })(), streetOn = () => on && root.Stage && Stage.get('street') && Stage.get('street').on && root.Look.state.on.light ? 1 : 0;
    const SU = { stK: { get value() { return streetOn(); } }, wOn: { value: 0 }, wA: { value: blankA }, wB: { value: blankA } }, SG = 'uniform float stK,wOn;uniform mediump sampler2DArray wA,wB;vec3 lay(float l,float m,vec2 q){return wOn<.5?vec3(1.):texture(wA,vec3(q/m,l)).rgb*2.;}';
    const gmat = new T.ShaderMaterial({ extensions: { derivatives: true }, side: T.DoubleSide, uniforms: base(SU), vertexShader: 'uniform float stK;attribute vec4 col;varying vec3 vW,vC;varying float kv;varying vec2 vU;void main(){vC=col.rgb/255.;kv=col.a;vU=uv;vec4 w=modelMatrix*vec4(position,1.);if(stK>.5&&col.a>4.5&&col.a<5.5)w.y-=.06;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `precision highp float;uniform float night,fogD;uniform vec3 sky;varying vec3 vW,vC;varying float kv;varying vec2 vU;${GL}${SG}
        float h2(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
        // a sidewalk seen close: the showcase's own paving, laid along the walk
        void paving(bool brick,vec2 p,float D){vec2 q=vU;float m=brick?1.624:1.8,la=brick?3.:2.;vec3 b=toL(brick?vec3(.706,.533,.471):vec3(.725,.706,.659)),nn=vec3(0.,1.,0.),r=lay(la,m,q);float big=ns(p*.23)*.6+ns(p*.9)*.4,rough=.6;r*=.86+.28*big;
          if(!brick)r=mix(r,wOn<.5?vec3(1.):lay(la,m,q*.31+.37),.35);b*=r;
          if(wOn>.5&&D<140.){vec3 p0=dFdx(vW),p1=dFdy(vW);vec2 s0=dFdx(q),s1=dFdy(q);vec3 A_=cross(p1,nn),B_=cross(nn,p0),t=A_*s0.x+B_*s1.x,v=A_*s0.y+B_*s1.y;float d=max(dot(t,t),dot(v,v));if(d>0.){vec3 z=texture(wB,vec3(q/m,la)).rgb;rough=z.b;float i=inversesqrt(d);vec2 e=(z.rg*2.-1.)*(brick?1.:.7)*(1.-smoothstep(25.,140.,D));nn=normalize(nn+t*i*e.x+v*i*e.y);}}
          if(brick){b=mix(b,vec3(dot(b,vec3(.3,.59,.11))),.10)*vec3(1.27,1.40,1.62);vec2 bq=vec2(q.x/.203,q.y/.1015);bq.x+=mod(floor(bq.y),2.)*.5;float n_=1.-smoothstep(20.,45.,D);b*=mix(vec3(1.),mix(vec3(1.10,.96,.90),vec3(.93,1.,1.03),h2(floor(bq)+91.)),n_);
            if(wOn<.5){vec2 g=abs(fract(bq)-.5)*vec2(.203,.1015);float fw=max(fwidth(q.x),fwidth(q.y));b*=mix(1.,(.75+.5*h2(floor(bq)+17.))*(1.-.4*max(smoothstep(.0985-fw,.1,g.x),smoothstep(.0478-fw,.0495,g.y))),n_);}
            float n=ns(p*.65)+.28*ns(p*3.35);b*=.74+.40*n;b=mix(b,b*vec3(1.12,1.2,1.2),smoothstep(.72,.85,ns(p*.9+.16*ns(p*3.1)))*.2);}
          else{vec2 e=abs(fract(q/1.52)-.5)*1.52,jw=max(fwidth(q),vec2(.002)),j=smoothstep(vec2(.75)-jw,vec2(.757),e)*clamp(.016/jw,0.,1.);b*=.90+.16*h2(floor(q/1.52)+37.);b*=1.-.55*max(j.x,j.y);b*=.86+.2*ns(p*.7)+.10*ns(p*4.3);b*=1.-.22*smoothstep(.62,.8,ns(p*.33+9.));}
          vec3 u=vec3(0.,1.,0.),c=litL(b,nn,vW,0.,u);float sg=gSun;c+=b*(skyC*.86+gndC*.75+sunC*.075)*(1.-clamp(sg*max(sunD.y,0.)*1.4,0.,1.));vec3 V=normalize(vW-cameraPosition),rr=reflect(V,nn);float F=.04+.5*pow(1.-max(dot(-V,nn),0.),5.);
          c+=sunC*pow(max(dot(rr,sunD),0.),10.)*.05*sg*(1.-rough*.6)+skyL(normalize(vec3(rr.x,max(rr.y,.05),rr.z)))*F*.10*(1.-rough*.5);gl_FragColor=fin(c,vec3(0.),vW,vec3(1.));}
        void main(){float k=kv>6.5?2.:kv;if(stK>.5&&k>1.5&&k<2.5){paving(kv>6.5,vW.xz,distance(cameraPosition,vW));return;}vec3 c=vC;vec2 p=vW.xz;float w=length(fwidth(p));float f=1.-smoothstep(.02,.3,w);vec3 nn=vec3(0.,1.,0.);
          if(q_surf>.5){float Dv=distance(cameraPosition,vW),sd=.37;vec3 tu=vec3(1.,0.,0.),tv=vec3(0.,0.,-1.);
            if(k<1.5){c=k<.5?vec3(.505,.498,.486):vec3(.48,.477,.472);vec3 worn=surf(9.,30.,p,.2,Dv*.25);c=toS(toL(c)*surf(8.,4.04,p,sd,Dv)*mix(vec3(1.),worn,.62));c*=.94+.12*ns(p*.021);float patch_=smoothstep(.70,.73,ns(floor(p*.09)*.7+3.));c*=1.-.10*patch_;if(Dv<70.)nn=tilt(8.,4.04,p,sd,nn,tu,tv,.55*(1.-Dv/70.));}
            else if(k<2.5){c=toS(toL(vec3(.735,.715,.675))*mix(vec3(1.),surf(4.,2.5,p,sd,Dv),.7));vec2 g=abs(fract(p/1.52)-.5);float ln=smoothstep(.5-.010-w*.5,.5,max(g.x,g.y))*clamp(.03/max(w,.004),0.,1.);c*=1.-.30*ln;c*=.965+.055*h2(floor(p/1.52))*f+.05*ns(p*.23);if(Dv<60.)nn=tilt(4.,2.5,p,sd,nn,tu,tv,.4*(1.-Dv/60.));}
            else if(k<3.5){float a=ns(p*.11),b=ns(p*.8+4.),e=ns(p*6.);c=mix(vec3(.455,.505,.33),vec3(.56,.555,.40),smoothstep(.35,.8,a*.65+b*.35));c*=.84+.30*e*f+.10*ns(p*21.)*f;}
            else if(k>5.5){c=vec3(.70,.685,.65)*(.93+.1*ns(vec2(dot(p,vec2(1.)),vW.y*20.)));}
            else if(k<4.5){float worn=ns(p*2.3)*.6+ns(p*9.)*.4;c=mix(vec3(.43,.427,.42),vec3(.90,.895,.875)*(.90+.1*ns(p*3.)),step(.5,fract(vU.x/1.2))*(1.-.55*smoothstep(.62,.85,worn)));c*=mix(vec3(1.),surf(8.,4.04,p,sd,Dv),.5);}
            else c*=1.-.3*step(.8,fract(vU.x/.32));
            c=litC(c,nn,vW,0.);gl_FragColor=fin(c,vec3(0.),vW,vec3(.13,.16,.26));return;}
          c*=.93+.14*ns(p*.35)*(.6+.4*ns(p*.06));
          if(k<1.5){c*=1.-.1*f*step(.82,ns(p*vec2(1.7,1.3)));c*=1.+.23*f*(h2(floor(p*36.))-.5);
          float repair=smoothstep(.74,.78,ns(p*.41+ns(p*1.9)*.085));
          c*=1.-.18*repair*f;
          c+=vec3(.04,.034,.028)*ns(p*5.)*f;}
          else if(k<2.5){vec2 g=abs(fract(p/1.5)-.5);c*=1.-.16*f*step(.488,max(g.x,g.y));c*=.95+.1*h2(floor(p/1.5));}
          else if(k<3.5){c=mix(vC*.93,vC*1.08,ns(p*2.5));}
          else if(k>5.5){float a=dot(p,vec2(.7,.72));c*=.90+.12*ns(vec2(a*5.,vW.y*24.));c*=1.-.35*step(.985,fract(a/1.8));}
          else if(k<4.5){c=mix(vec3(.34,.345,.36),vC*(.88+.12*ns(p*3.)),step(.5,fract(vU.x/1.2)));}
          else{c*=1.-.3*step(.8,fract(vU.x/.32));}
          c=litC(c,vec3(0.,1.,0.),vW,0.);gl_FragColor=fin(c,vec3(0.),vW,vec3(.13,.16,.26));}` });
    const KI = { r: 1, p: 1, w: 2, m: 3, x: 4, s: 5 };
    function* ground(t, D) {
      const p = [], c = [], u = [], ix = [], walks = [], xr = [0, 0]; let n = 0, done = 0;
      for (const k of ['m', 'p', 'r', 'x', 'w', 's']) for (const poly of D.g[k] || []) {
        const R = poly.map(undelta), V2 = R.map(r => r.map(q => new T.Vector2(q[0], q[1]))); let F; try { F = T.ShapeUtils.triangulateShape(V2[0], V2.slice(1)); } catch (e) { continue; }
        let ax = 1, ay = 0; if (k === 'x' || k === 's' || k === 'w') { let L = 0; R[0].forEach((a, i) => { const b = R[0][(i + 1) % R[0].length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > L) { L = l; ax = (b[0] - a[0]) / l; ay = (b[1] - a[1]) / l; } }); }
        // The pattern of a sidewalk is laid out from the map's own origin in steps of 3 degrees, both ways round alike. Two pieces of one walk then share the same
        // courses and joints, also across the edge of a tile, where each piece used to start its own.
        const same = k === 'w'; if (same) { const st = Math.PI / 60; let A = Math.round(Math.atan2(ay, ax) / st) * st; A = ((A % Math.PI) + Math.PI) % Math.PI; if (A > Math.PI - .01) A = 0; ax = Math.cos(A); ay = Math.sin(A); } const X_ = same ? t.gx : 0, Y_ = same ? t.gy : 0;
        const s = n; for (const r of R) for (const q of r) { p.push(q[0], GY[k], -q[1]); c.push(...GC[k], KI[k]); u.push((q[0] + X_) * ax + (q[1] + Y_) * ay, same ? (q[1] + Y_) * ax - (q[0] + X_) * ay : 0); n++; } if (k === 'w') walks.push([s, n - s, D.g.w.indexOf(poly)]); if (k === 'x' && !xr[1]) xr[0] = ix.length;for (const f of F) ix.push(s + f[0], s + f[1], s + f[2]); if (k === 'x') xr[1] = ix.length - xr[0];
        if (k === 'w') for (const r of R) for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; p.push(a[0], 0, -a[1], b[0], 0, -b[1], b[0], GY.w, -b[1], a[0], GY.w, -a[1]); for (let j = 0; j < 4; j++) { c.push(168, 165, 157, 6); u.push(0, 0); } ix.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }
        if (++done % 140 === 0) yield;
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('col', new T.BufferAttribute(new Uint8Array(c), 4)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(u), 2)); g.setIndex(new T.BufferAttribute(new Uint32Array(ix), 1));
      g.computeBoundingSphere(); const m = new T.Mesh(g, gmat); m.position.set(0, 0, 0); t.grp.add(m); t.near.gm = m; m.walks = walks; m.xr = xr /* where the crosswalks sit in the index: the street markings layer draws them itself while it is on */; m.paved = false; t.nearU.value = 1; lawn(t); redraw();
    }
    // The city's record says which sidewalks are brick. It arrives on its own, so the sidewalks are marked when both are here.
    function pave(t) { const m = t.near.gm, F = root.Front; if (!F || !F.pave) return; if (F.ready && !F.ready(t)) { if (!m.asked && F.load) { m.asked = true; F.load(t); } return; } m.paved = true; const a = m.geometry.attributes.col; let ch = false; for (const [s, n, i] of m.walks) if (F.pave(t, i) === 'brick') { ch = true; for (let v = s; v < s + n; v++) a.array[v * 4 + 3] = 7; } if (ch) { a.needsUpdate = true; redraw(); } }
    // The air photo is one pixel to 30 cm at best. Close by, where it is green or in shade, the ground is drawn as grass in the photo's own tone.
    function lawn(t) { const m = t.pl.material; if (m.lawned) return; m.lawned = true; const at = 'if(q_light>.5){float g_='; if (!m.fragmentShader.includes(at) || !m.fragmentShader.includes('varying vec2 vU;')) return; Object.assign(m.uniforms, SU); m.fragmentShader = m.fragmentShader.replace('varying vec2 vU;', SG + 'varying vec2 vU;').replace(at, `if(stK>.5&&nr>.5&&hasMap>.5){float D_=distance(cameraPosition,vW),nk=1.-smoothstep(70.,260.,D_);if(nk>0.){vec2 p=vW.xz;vec3 ph=texture2D(map,vU,1.5).rgb,sm=texture2D(map,vU,4.).rgb;float l=dot(ph,vec3(.3,.59,.11)),gr=max(smoothstep(-.012,.03,ph.g-max(ph.r,ph.b)),1.-smoothstep(.30,.52,l));
      vec3 ga=vec3(.424,.459,.314)*(.86+.5*clamp(dot(sm,vec3(.33))-.2,0.,.6));vec3 b=toL(ga)*mix(vec3(1.),lay(4.,1.9,p),.95);float n1=ns(p*2.1+5.);vec2 g_=mat2(.8,.6,-.6,.8)*p;b*=mix(vec3(1.),lay(4.,3.45,g_),.32);b=mix(b*vec3(.80,.90,.78),b*vec3(1.17,1.08,1.02),smoothstep(.28,.72,ns(p*.05+3.)*.6+ns(g_*.19+9.)*.4));b=mix(b,b*vec3(1.42,1.18,1.05),smoothstep(.60,.80,ns(g_*.41+31.)*.6+ns(p*1.3+7.)*.4)*.75);b=mix(b,b*vec3(.78,.96,.72),smoothstep(.66,.8,ns(p*.83+57.))*.7);b*=.82+.34*ns(p*6.7);b=mix(b,toL(vec3(.42,.35,.27))*lay(5.,1.4,p),smoothstep(.66,.80,ns(p*.31+11.)*.7+n1*.3)*.75);
      vec3 hard=toL(min(mix(ph,vec3(l),.35)*.88+.02,.55+.3*ph))*mix(vec3(1.),lay(2.,1.8,p),.8);c=mix(c,toS(mix(hard,b,gr)),nk);}}` + at); m.needsUpdate = true; }
    // One copy of the paving pictures, shared with the street layer and the showcase.
    let held = null; function sheets(want) { if (held && held.S !== want) { SU.wOn.value = 0; SU.wA.value = SU.wB.value = blankA; held.give(); held = null; redraw(); } if (want && !held && root.StreetParts) { const h = held = StreetParts.take(want); h.ready.then(t => { if (held !== h || !t) return; SU.wA.value = t.color; SU.wB.value = t.relief; SU.wOn.value = 1; redraw(); }).catch(() => {}); } }

    // ---- trees ----
    const leafC = [[112, 130, 82], [94, 114, 72], [132, 145, 92], [76, 98, 74], [126, 138, 98]];
    function treeGeo(blobs, det, seed) { let s = seed; const R = () => (s = s * 16807 % 2147483647) / 2147483647, P = [], N = [], C = []; const add = (g, m, c, crown) => { if (g.index) g = g.toNonIndexed(); g.applyMatrix4(m); const p = g.attributes.position.array, n = g.attributes.normal.array; for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); if (crown) { let x = p[i] * .9, y = (p[i + 1] - .55) * 1.6, z = p[i + 2] * .9; const l = Math.hypot(x, y, z) || 1; x = x / l * .75 + n[i] * .5; y = y / l * .75 + n[i + 1] * .5; z = z / l * .75 + n[i + 2] * .5; const q = Math.hypot(x, y, z); N.push(x / q, y / q, z / q); const k = c * (.72 + .38 * Math.min(1, Math.max(0, (p[i + 1] - .25) / .7))); C.push(k, 1); } else { N.push(n[i], n[i + 1], n[i + 2]); C.push(1, 0); } } };
      add(new T.CylinderGeometry(.045, .09, .5, det ? 6 : 4, 1, true), new T.Matrix4().makeTranslation(0, .25, 0), 1, 0); if (det) for (let i = 0; i < 4; i++) { const a = i * 1.6 + 1, m = new T.Matrix4().makeRotationFromEuler(new T.Euler(.0, a, .75)); m.premultiply(new T.Matrix4().makeTranslation(-Math.sin(.75) * .12 * Math.cos(a), .5, Math.sin(.75) * .12 * Math.sin(a))); add(new T.CylinderGeometry(.018, .04, .34, 4, 1, true), m, 1, 0); }
      for (let i = 0; i < blobs; i++) { const y = .36 + .54 * (i + .5) / blobs, e = Math.sqrt(Math.max(.05, 1 - Math.pow((y - .6) / .4, 2))), a = i * 2.4 + R(), r = e * .72 * Math.sqrt(.25 + .75 * R()), q = (.16 + .12 * R()) * (blobs < 12 ? 1.9 : blobs < 20 ? 1.4 : 1), m = new T.Matrix4().makeRotationFromEuler(new T.Euler(R() * 3, R() * 3, 0)).premultiply(new T.Matrix4().makeScale(q * 1.3, q * .5, q * 1.3)).premultiply(new T.Matrix4().makeTranslation(Math.cos(a) * r, y, Math.sin(a) * r)); add(new T.IcosahedronGeometry(1, det ? 1 : 0), m, .85 + .3 * R(), 1); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('k', new T.BufferAttribute(new Float32Array(C), 2)); return g; }
    const tm = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: base({}), vertexShader: 'attribute vec2 k;attribute vec3 tint;varying vec3 vN,vW,vC;varying float leaf;void main(){leaf=k.y;vC=mix(vec3(.36,.30,.25),tint,k.y)*k.x;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vec3 s=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vN=normalize((instanceMatrix*vec4(normal/(s*s),0.)).xyz);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `precision highp float;uniform float night,fogD;uniform vec3 sky;varying vec3 vN,vW,vC;varying float leaf;${GL}float h3(vec3 p){p=fract(p*vec3(.1031,.1137,.0973));p+=dot(p,p.yzx+33.3);return fract((p.x+p.y)*p.z*9.);}
        float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+1.),f.x),f.y),f.z);}
        void main(){vec3 n=normalize(vN),c=vC;vec3 e=cameraPosition-vW;float D=length(e);e/=D;if(leaf>.5){float q=1.-smoothstep(60.,320.,D),a=n3(vW*1.7),b=n3(vW*6.),d=mix(.5,n3(vW*15.),1.-smoothstep(12.,60.,D));float h=a*.4+b*.35+d*.25;float nd=abs(dot(n,e));if(h<.40*q||nd<.6&&h<.66*(1.-nd/.6))discard;c*=1.+(h-.5)*1.1*max(q,.35);n=normalize(n+(vec3(b,d,a)-.5)*.9*q);}vec3 lc=c*vec3(.86,.92,.74);if(q_light>.5){vec3 al=toL(c);if(leaf>.5)al=mix(vec3(dot(al,vec3(.3,.59,.11))),al,.66)*vec3(1.2,1.12,1.0);c=litL(al,n,vW,leaf*.55,n);}else{c=litC(c,n,vW,leaf*.45);if(leaf>.5)c=mix(c,lc,.34);}gl_FragColor=fin(c,vec3(0.),vW,vec3(.13,.16,.26));}` });
    const NH = small ? 40 : 150, NL = small ? 600 : 3000, TR = [[treeGeo(16, 0, 11), NH], [treeGeo(13, 0, 5), NL]].map(([g, n]) => { const m = new T.InstancedMesh(g, tm, n); g.setAttribute('tint', new T.InstancedBufferAttribute(new Float32Array(n * 3), 3)); m.count = 0; m.frustumCulled = false; m.layers.enable(1); scene.add(m); return m; });
    const close=Canopy.make(scene,base,NH,()=>{treeAt=null;redraw()});
    const distant=Canopy.make(scene,base,NL,()=>{treeAt=null;redraw()},true);
    let clearSight=true;
    let yard = [], treeAt = null, leafy = true, lite = 1;
    // During a flight, trees standing in the camera's own path step aside from the start, so nothing vanishes on the way.
    const inWay = (s, x, y, r) => { const c = s.clear, dx = x - c.x, dy = y - c.y, a = dx * Math.sin(c.axis) + dy * Math.cos(c.axis), k = dx * Math.cos(c.axis) - dy * Math.sin(c.axis); return a < 2 && a > -46 && Math.abs(k) < Math.min(9, 3 + r) + Math.max(0, -a) * .16; };
    // Round 7E: a tree that steps aside for the view keeps its shade, so light does not blink as you walk past it. With 7E off, it goes entirely, as in 7D.
    const stays = () => { const l = root.Stage && Stage.get('street'); return !!(l && l.on && close.ready && root.Look.state.on.light && ctx.U.fine.value > .5); };
    // Notes when the view last changed. Asked on both sides of a frame, so a slow one is not mistaken for standing still.
    function moved() { const s = V.st || V, here = [s.x, s.y, s.yaw].map(v => v.toFixed(3)).join(); if (here === seenAt) return false; seenAt = here; movedAt = performance.now(); return true; }
    function trees(force) {
      const kept = stays(), LO = V.st && !(V.st.eye > 12), D_ = V.st ? (LO ? 0 : V.st.eye * 1.5) : V.d, f = focus(), cx = cam.position.x, cz = cam.position.z; moved(); if (!force && treeAt && treeAt[2]===!!LO && treeAt[4]===kept && Math.abs(treeAt[3]-(V.st||V).yaw)<.05 && Math.hypot(treeAt[0] - cx, treeAt[1] - cz) < (LO?1:Math.max(6,D_*.12))) return; const anew = force || !treeAt || treeAt[2] !== !!LO || treeAt[4] !== kept /* something other than the place changed */; treeAt = [cx,cz,!!LO,(V.st||V).yaw,kept]; const show = on && leafy && (LO || D_ < 2600), L = [], R = LO ? 420 : Math.min(1500, 350 + D_ * .9), gx = f[0] + Math.sin((V.st || V).yaw) * R * .3, gz = f[1] + Math.cos((V.st || V).yaw) * R * .3;
      if (show) { for (const t of tiles.values()) if (t.near && t.near.T) { if (Math.abs(t.gx + 750 - gx) > 750 + R || Math.abs(t.gy + 750 - gz) > 750 + R) continue; for (const q of t.near.T) { const x = q[0] + t.gx, y = q[1] + t.gy; if (Math.abs(x - gx) < R && Math.abs(y - gz) < R && (q[5]||q.keep||!ctx.replaced(x,y)) && !Stage.hidesTree(x,y) && !(V.st && V.st.clear && inWay(V.st, x, y, q[3]))) {
          const depth=(x-cx)*Math.sin((V.st||V).yaw)+(y+cz)*Math.cos((V.st||V).yaw);
          const side=Math.abs((x-cx)*Math.cos((V.st||V).yaw)-(y+cz)*Math.sin((V.st||V).yaw));
          // Keep shadow casters on either side of the frustum.
          if(depth < -32 || side>Math.max(0,depth+cam.position.y*.7)*cam.aspect*Math.tan(cam.fov*Math.PI/360)+36)continue;
          L.push([Math.hypot(x - cx, -y - cz), x, y, q[2], q[3]*(q[5]?1:.81), q[4]]);
        } } } for (const q of yard) L.push([Math.hypot(q[0] - cx, -q[1] - cz), ...q]); }
      close.clear(); distant.clear();
      const useDistant=distant.ready && lite===1 && !small;
      TR[1].layers.set(useDistant?1:0); TR[1].layers.enable(1);
      TR[0].layers.set(close.ready ? 1 : 0); TR[0].layers.enable(1);
      if (LO) for (let i = L.length; i--;) {
        const [dist,tx,ty,h,r]=L[i],view=V.st;
        const dx=tx-cx,dy=ty+cz;
        const along=dx*Math.sin(view.yaw)+dy*Math.cos(view.yaw);
        const cross=Math.abs(dx*Math.cos(view.yaw)-dy*Math.sin(view.yaw));
        if(dist<1.1 || (clearSight && view.sight && ((dist<Math.max(3.5,r*1.24)) || (along>0 && along<view.sight && cross<Math.min(2.2+along*.04,r*.9))))){if(kept)L[i].aside=1;else L.splice(i,1);}
      } L.sort((a, b) => a[0] - b[0]); const M = new T.Matrix4(), qn = new T.Quaternion(), up = new T.Vector3(0, 1, 0), n = [0, 0];
      for (const q of L) { const j = q[0] < (LO?145:Math.max(165,D_*1.45)) && n[0] < (LO?Math.min(100,NH):NH) ? 0 : 1; if (j && n[1] >= NL * lite) break; const h = Math.abs(Math.sin(q[1] * 12.9 + q[2] * 7.7) * 4375.5) % 1, C = leafC[q[5]], k = .88 + .26 * h, i = n[j]++; qn.setFromAxisAngle(up, h * 6.28); const r = q[4] * (q[5] === 3 ? .78 : .96); M.compose(new T.Vector3(q[1], 0, -q[2]), qn, new T.Vector3(r, q[3], r)); if(j===0 && close.ready) {if(!q.aside)close.add(q,M,h);} else if(j===1 && useDistant)distant.add(q,M,h); TR[j].setMatrixAt(i, M); TR[j].geometry.attributes.tint.setXYZ(i, C[0] / 255 * k, C[1] / 255 * k, C[2] / 255 * k); }
      close.finish(); distant.finish(); TR.forEach((m, j) => { m.count = n[j]; m.instanceMatrix.needsUpdate = true; m.geometry.attributes.tint.needsUpdate = true; });
      // Walking lists the trees again every meter. Redrawing every shadow map each time cost more than the picture itself, so on foot they wait for 8 m,
      // and are brought up to date as soon as the view rests (tick).
      if (anew || !LO || !shadowAt || Math.hypot(shadowAt[0] - cx, shadowAt[1] - cz) > 8) dirtySh = true; else owedShadow = true;
    }

    // ---- detailed houses near the viewer ----
    const CS = 90, cells = new Map(); let kitM = null, houses = true;
    function cellList(t) { const M = new Map(); t.b.forEach((b, i) => { if (b.lot < 0 || root.Stage && Stage.takes(t, i)) return; const s = t.near.H.substr(b.lot * 3, 3); if (!s || s[0] === '.' || b.s && b.s.k || b.h > 16 || b.h < 3.6) return; const A = Math.abs(Q.area(b.r)); if (A < 32 || A > 420) return; const p = b.r[0], k = Math.floor(p[0] / CS) + ',' + Math.floor(p[1] / CS); let q = M.get(k); if (!q) M.set(k, q = []); q.push(i); }); return M; }
    function buildCell(t, k, ids) {
      const B = Kit.buffer(), P = []; for (const i of ids) { const b = t.b[i], L = t.lots[b.lot], s = B.i.length, v0_ = B.n; B.zc = ctx.zoneCol(L); try { const R = b.s && Shape.roof(b.s); Kit.house(B, b.r.map(p => [p[0] + t.gx, p[1] + t.gy]), b.h0 ?? b.h, L, t.near.H.substr(b.lot * 3, 3), b.col, key(t.ti, i) % 9973, Q, { R, profile:b.profile, s: b.s, gx: t.gx, gy: t.gy }); } catch (e) { if(b.profile)console.error("Frontage build",L.adr,e); B.i.length = s; continue; } P.push([b, s, B.i.length - s]); if (b.rc) for (let v = v0_; v < B.n; v++) if (B.c[v * 4 + 3] === 8) { B.u[v * 2] = b.rc; B.u[v * 2 + 1] = -7; } }
      if (!B.n) { cells.set(t.ti + ':' + k, { t, P: [], m: null }); return; } if(!t.roofKit)t.roofKit=Kit.material(U,t);
      const g = Kit.geometry(B), m = (g.computeBoundingSphere(), new T.Mesh(g, t.roofKit)); m.layers.enable(1); scene.add(m); const c = { t, P, m, idx: g.index.array.slice() }; for (const [b, s, n] of P) { b.det = true; b.dc = c; b.ds = s; b.dn = n; b.doff = false; } cells.set(t.ti + ':' + k, c); ctx.hideOld(t); dirtySh = true; redraw();
    }
    function dropCell(k) { const c = cells.get(k); if (!c) return; cells.delete(k); for (const [b] of c.P) { b.det = false; b.dc = null; } if (c.m) { scene.remove(c.m); c.m.geometry.dispose(); } if (tiles.has(c.t.ti)) ctx.hideOld(c.t); dirtySh = true; }

    // ---- streaming ----
    let job = null; const loading = new Set();
    async function load(t) { if (loading.has(t.ti)) return; loading.add(t.ti); try { const [x, y] = ctx.city().tiles[t.ti], r = await fetch(`near/${x}_${y}.json`); if (!r.ok) throw 0; const D = await r.json(), L = []; let a = 0, b = 0; for (let i = 0; i < D.t.length; i += 5) { a += D.t[i]; b += D.t[i + 1]; { let h = Math.min(17, D.t[i + 2] / 2 * .82), q = Math.min(5.2, D.t[i + 3] / 4 * .86); h = Math.min(h, 4 + q * (D.t[i + 4] === 3 ? 2.6 : 1.75)); q = Math.max(q, h / (D.t[i + 4] === 3 ? 4 : 2.5)); h = Math.max(h, q * 1.7); L.push([a / 2, b / 2, h, q, D.t[i + 4]]); } } if (!tiles.has(t.ti)) return; const measured=await Canopy.load(x+'_'+y,L);
      if (tiles.get(t.ti)!==t) return;
      t.near = { T: measured, H: D.h, g: D }; t.near.cells = cellList(t); treeAt = null; redraw(); } catch (e) { t.nearFail = (t.nearFail || 0) + 1; } finally { loading.delete(t.ti); } }
    function tick() { if (owedShadow && !moved() && performance.now() - movedAt > 300) { owedShadow = false; dirtySh = true; redraw(); } if (root.Probe && root.Probe.tick({ ren, scene, tick: tick_, quiet: !job && !loading.size, sig: cells.size, trees: () => { trees(true); }, maps: () => { dirtySh = true; maps(); }, dome, redraw })) return; tick_(); }
    function tick_() {
      if (!on || !ctx.city()) return; const LO = V.st && !(V.st.eye > 12), f = focus(), d = V.st ? (LO ? 40 : V.st.eye * 1.5) : V.d, end = performance.now() + (small ? 5 : 9);
      if (job) { do { if (job.next().done) { job = null; break; } } while (performance.now() < end); return; }
      sheets(streetOn() && d < 1500 ? root.Look.light() || small ? 512 : 1024 : 0); if (streetOn()) for (const t of tiles.values()) if (t.near && t.near.gm && !t.near.gm.paved) pave(t);
      const far = t => Math.max(Math.abs(t.gx + 750 - f[0]), Math.abs(t.gy + 750 - f[1])) - 750, A = [...tiles.values()].sort((a, b) => far(a) - far(b));
      if (d < 2600) for (const t of A) { if (!t.near && !loading.has(t.ti) && (t.nearFail || 0) < 3 && far(t) < 700 && loading.size < 2) { load(t); break; } if (t.near && !t.near.gm && !t.near.gj && far(t) < 500) { t.near.gj = true; job = ground(t, t.near.g); return; } }
      const RH = small ? 170 : LO ? 240 : 355; if (houses && d < 950) { let best = null; const fx = f[0] + Math.sin((V.st || V).yaw) * (V.st ? (V.st.sight||32) : 0), fy = f[1] + Math.cos((V.st || V).yaw) * (V.st ? (V.st.sight||32) : 0); for (const t of A) { if (!t.near || far(t) > RH * 1.4) continue; for (const [k, ids] of t.near.cells) { if (cells.has(t.ti + ':' + k)) continue; const [i, j] = k.split(',').map(Number), q = Math.hypot(t.gx + (i + .5) * CS - fx, t.gy + (j + .5) * CS - fy); if (q < RH && (!best || q < best[0])) best = [q, t, k, ids]; } } if (best) buildCell(best[1], best[2], best[3]); }
      if (cells.size > (small ? 24 : 90)) { const L = [...cells].map(([k, c]) => { const [ti, q] = k.split(':'), [i, j] = q.split(',').map(Number); return [Math.hypot(c.t.gx + (i + .5) * CS - f[0], c.t.gy + (j + .5) * CS - f[1]), k]; }).sort((a, b) => b[0] - a[0]); for (const [q, k] of L.slice(0, 4)) if (q > RH * 1.5) dropCell(k); }
    }
    return { tick, maps, trees, dome, busy: map => !!job || loading.size > 0 || !map && !!root.Probe && root.Probe.busy() /* map: only the map's own work, without the light on an example's building */, changed() { dirtySh = true; }, lite(v = .4) { lite = v; treeAt = null; dirtySh = true; }, sight(v){clearSight=v;treeAt=null;redraw()}, showTrees(v) { leafy = v; treeAt = null; dirtySh = true; redraw(); }, yardTrees(L) { yard = L; treeAt = null; }, dropTile(t) { if (t.roofKit)t.roofKit.dispose(); for (const [k, c] of [...cells]) if (c.t === t) dropCell(k); if (t.near && t.near.gm) t.near.gm.geometry.dispose(); },
      recell() { for (const t of tiles.values()) if (t.near) { const q = cellList(t); for (const [k, c] of [...cells]) if (c.t === t) dropCell(k); t.near.cells = q; } },
      houses(v) { houses = v; if (!v) for (const k of [...cells.keys()]) dropCell(k); redraw(); },
      set(v) { on = v; U.fine.value = v ? 1 : 0; treeAt = null; dirtySh = true; if (!v) { for (const k of [...cells.keys()]) dropCell(k); U.shOn.value = 0; } for (const t of tiles.values()) if (t.near && t.near.gm) { t.near.gm.visible = v; t.nearU.value = v ? 1 : 0; } redraw(); }, get closeTrees(){return close.models.reduce((n,m)=>n+m.count,0)}, get cells() { return cells.size; }, get trees_() { return TR.map(m => m.count); } };
  }
  root.Near = { GL, uniforms, init, make };
})(window);
