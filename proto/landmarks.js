// Landmarks: shapes from OpenStreetMap contributors and the city's 2013 3D building survey, drawn with their own materials.
(root => {
  const T = root.THREE;
  root.Landmarks = async function (ctx) {
    const D = await (await fetch('landmarks.json')).json(), U = ctx.U, X0 = ctx.X0, Y0 = ctx.Y0;
    const mat = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { night: U.night, sky: U.sky, fogD: U.fogD, ...root.Near.uniforms(U) },
      vertexShader: 'attribute vec4 col;attribute vec3 normal2;varying vec3 vC,vW,vN;varying float vM;void main(){vC=col.rgb/255.;vM=col.a;vN=normal2;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `precision highp float;uniform float night,fogD;uniform vec3 sky;varying vec3 vC,vW,vN;varying float vM;${root.Near.GL}
        float bx(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}
        void main(){vec3 n=normalize(vN);vec3 e=normalize(cameraPosition-vW);n*=sign(dot(n,e));vec3 c=vC;float gl=0.;float up=abs(n.y);
          vec2 tg=normalize(vec2(-n.z,n.x)+1e-5);float u=dot(vW.xz,tg),y=vW.y,wu=fwidth(u),wy=fwidth(y);
          if(vM>.5&&up<.4){
            if(vM<1.5||(vM>4.5&&vM<5.5)){float P=vM<1.5?3.6:5.2,F=vM<1.5?6.4:8.5;vec2 g=vec2(fract(u/P),fract(y/F));float a=clamp(wu/P,.01,.3),b=clamp(wy/F,.01,.3);float m=bx(g.x,.33,.67,a)*bx(g.y,.24,.76,b);if(vM>4.5)m*=.55;gl=m*step(1.2,y);
              float pl=bx(g.x,.0,.16,a)+bx(g.x,.84,1.,a);c*=1.+.07*pl;c*=1.-.10*bx(g.y,.0,.07,b);c*=1.-.05*step(.5,fract(y/.9))*(1.-smoothstep(.1,.4,wy));}
            else if(vM<2.5){float P=1.55,F=4.6;vec2 g=vec2(fract(u/P),fract(y/F));float a=clamp(wu/P,.01,.4),b=clamp(wy/F,.01,.3);gl=mix(.72,bx(g.x,.07,.93,a),1.-smoothstep(.3,.8,wu/P))*mix(.8,bx(g.y,.16,.97,b),1.-smoothstep(.3,.8,wy/F));float big=bx(fract(u/12.4),.0,.09,wu/12.4);gl*=1.-big;}
            else if(vM>5.5){float P=2.7,F=3.3;vec2 g=vec2(fract(u/P),fract(y/F));float a=clamp(wu/P,.01,.3),b=clamp(wy/F,.01,.3);gl=bx(g.x,.33,.67,a)*bx(g.y,.27,.8,b)*step(.6,y)*.95;c*=1.+.05*sin(floor(y/.075)*7.)*(1.-smoothstep(.02,.07,wy));}else if(vM>3.5){float a=atan(n.z,n.x);c*=1.-.10*smoothstep(.75,1.,abs(sin(a*18.)));}
          } else if(vM>3.5&&vM<4.5){float a=atan(n.z,n.x);c*=1.-.10*smoothstep(.75,1.,abs(sin(a*18.)));}
          vec3 r=reflect(-e,n);float Fq=pow(1.-max(dot(n,e),0.),3.);vec3 gls=mix(vec3(.16,.21,.245),mix(vec3(.5,.55,.57),sky,smoothstep(-.05,.35,r.y)),(vM>1.5&&vM<2.5?.38:.2)+.5*Fq);
          float id=fract(sin(dot(floor(vec2(u/3.6,y/4.6)),vec2(12.99,78.2)))*43758.5);
          c=mix(litC(c,n,vW,0.),gls*(.7+.3*skyAt(vW,n)),gl*.92);c=mix(c,c*vec3(.13,.16,.26),night);c+=vec3(1.,.8,.5)*gl*night*step(.45,id)*.7;c+=vC*night*.16*(1.-gl);
          float d=distance(cameraPosition,vW);gl_FragColor=vec4(mix(c,sky,1.-exp(-pow(d/fogD,2.))),1.);}` });
    for (const L of D) { const n = L.p.length / 3, P = new Float32Array(n * 3), C = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { P[i * 3] = L.x - X0 + L.p[i * 3] / 100; P[i * 3 + 1] = L.p[i * 3 + 2] / 100; P[i * 3 + 2] = -(L.y - Y0 + L.p[i * 3 + 1] / 100); C.set(L.c[i / 3 | 0], i * 4); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('col', new T.BufferAttribute(C, 4)); g.computeVertexNormals(); g.setAttribute('normal2', g.attributes.normal); const m = new T.Mesh(g, mat); m.layers.enable(1); ctx.scene.add(m); L.m = m; g.computeBoundingBox(); L.b = g.boundingBox; L.P = P; }
    const inside = (L, x, z) => { if (x < L.b.min.x || x > L.b.max.x || z < L.b.min.z || z > L.b.max.z) return false; const P = L.P; for (let i = 0; i < P.length; i += 9) { const a = (P[i + 3] - P[i]) * (z - P[i + 2]) - (P[i + 5] - P[i + 2]) * (x - P[i]), b = (P[i + 6] - P[i + 3]) * (z - P[i + 5]) - (P[i + 8] - P[i + 5]) * (x - P[i + 3]), c = (P[i] - P[i + 6]) * (z - P[i + 8]) - (P[i + 2] - P[i + 8]) * (x - P[i + 6]); if ((a > 0 && b > 0 && c > 0) || (a < 0 && b < 0 && c < 0)) return true; } return false; };
    return { D, hides(t, b) { let k = 0, n = 0; const q = b.r, cx = q.reduce((s, p) => s + p[0], 0) / q.length, cy = q.reduce((s, p) => s + p[1], 0) / q.length, S = [[cx, cy], ...q.map(p => [p[0] * .8 + cx * .2, p[1] * .8 + cy * .2])]; for (const p of S) { n++; const x = p[0] + t.gx, z = -(p[1] + t.gy); if (D.some(L => inside(L, x, z))) k++; } if (D.some(L => L.o && L.o.length && ctx.inRing([L.o[0] - X0 - t.gx, L.o[1] - Y0 - t.gy], q))) return true; return k / n > .45; } };
  };
})(self);
