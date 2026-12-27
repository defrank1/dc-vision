// One physically based material for everything built: photo textures in an array, picked per vertex.
import * as THREE from 'three';
export async function makeMaterials(base, small, tick, photo = base) {
  const N = 16, S = small ? 512 : 1024, A = new Uint8Array(S * S * 4 * N), B = new Uint8Array(S * S * 4 * N), cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d', { willReadFrequently: true });
  const load = u => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = u; });
  const J = []; for (let i = 0; i < N; i++) for (const [k, D] of [['a', A], ['b', B]]) J.push(load(`${base}/${k}${i}.webp`).then(im => { x.save(); x.translate(0, S); x.scale(1, -1); x.drawImage(im, 0, 0, S, S); x.restore(); D.set(x.getImageData(0, 0, S, S).data, i * S * S * 4); tick(); })); await Promise.all(J);
  const tex = D => { const t = new THREE.DataArrayTexture(D, S, S, N); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = small ? 4 : 12; t.needsUpdate = true; return t; };
  const rt = async (u, a) => { const t = await new THREE.TextureLoader().loadAsync(u); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = a; tick(); return t; };
  const U = { uR: { value: await rt(`${photo}/roof.jpg`, 12) }, uF: { value: await rt(`${photo}/far.jpg`, 8) }, uA: { value: tex(A) }, uB: { value: tex(B) }, uNight: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uCut: { value: new THREE.Vector4(0, 0, 0, 0) }, uCutP: { value: new THREE.Vector3() } };
  // code: [layer, meters per tile, roughness x, metal, normal strength, contrast]
  const T = { 0: [0, 1.1, .85, 0, .5, .6], 1: [1, 1.664, 1, 0, 1, 1], 2: [6, 1.5, .85, 0, 1, .85], 4: [0, 1.2, .6, .35, .3, .5], 6: [6, 1.2, .85, 0, .8, .7], 7: [4, 1.7, .85, 0, 1.3, .9], 8: [2, 1.664, 1, 0, .9, 1], 9: [3, 2.2, .95, 0, .8, .9], 10: [5, 3.4, .95, 0, .7, 1.2], 11: [7, 1.35, .8, 0, 1, .8], 12: [13, 1.7, 1, 0, 1, 1], 13: [0, .6, .55, .55, .25, .4], 14: [0, 1, .35, .55, .1, .2], 15: [0, 1, .16, 0, .0, .0], 16: [0, 1, .4, 0, 0, 0], 17: [8, 3.1, .95, 0, .9, .9], 18: [9, 1.624, 1, 0, 1, 1], 19: [10, 1.9, 1, 0, 1, 1.1], 20: [11, 1.4, 1, 0, 1.4, 1.2], 21: [12, .9, .75, 0, .6, .8], 22: [14, 2, 1, 0, 1, 1], 23: [15, 1.2, 1, 0, 1.2, 1], 24: [0, 1, .18, .2, 0, 0], 26: [0, 1, .05, 0, 0, 0], 28: [3, 1.8, 1, 0, .8, 1], 32: [3, 1.8, 1, 0, .7, 1], 5: [10, .9, 1, 0, 1.6, 1.1], 25: [8, .55, 1, 0, 1.5, 1.5], 30: [5, 3.4, 1, 0, .35, .25], 31: [5, 3.4, 1, 0, .2, .2] };
  const arr = k => `float[33](${[...Array(33)].map((_, i) => ((T[i] || T[0])[k]).toFixed(3)).join(',')})`;
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1, metalness: 0 }); m.shadowSide = THREE.DoubleSide;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 col;attribute vec2 uvm;flat varying vec3 vC;varying vec2 vQ;flat varying float vM;varying vec3 vWp;flat varying float vIn;varying float vLy;uniform vec3 uCutP;uniform vec4 uCut;float treeCut(vec3 o,float r,float h,vec3 cp,vec3 tp,vec4 u){if(u.w<=0.)return 0.;if(u.z>.5){vec2 f=normalize(tp.xz-cp.xz),q=o.xz-cp.xz;float a=dot(q,f),k=abs(q.x*f.y-q.y*f.x);return step(-1.5,a)*step(a,length(tp.xz-cp.xz)+1.)*step(k,1.6+r*.55+max(a,0.)*.62);}vec3 ax=tp-cp;float L=length(ax);ax/=L;vec3 q=o+vec3(0.,h*.55,0.)-cp;float a=dot(q,ax),k=length(q-ax*a);return step(a,L*.995+2.)*step(k,u.w*a/L+r*.5);}').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=col.rgb;vM=col.a;vIn=0.;vLy=position.y;vQ=uvm;vec4 wp_=vec4(position,1.);\n#ifdef USE_INSTANCING\nwp_=instanceMatrix*wp_;if(col.a>22.5&&col.a<23.5)vIn=treeCut(instanceMatrix[3].xyz,5.*length(instanceMatrix[0].xyz),14.*length(instanceMatrix[1].xyz),cameraPosition,uCutP,uCut)*(length(instanceMatrix[1].xyz)<.62?2.:1.);\n#ifdef USE_INSTANCING_COLOR\nif(col.a>14.5&&col.a<15.5&&col.r>100.&&abs(col.r-col.g)<1.5&&abs(col.g-col.b)<1.5)vC=instanceColor.rgb*col.rgb;\n#endif\n#endif\nvWp=(modelMatrix*wp_).xyz;').replace('#include <color_vertex>', '');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray;uniform sampler2DArray uA,uB;uniform sampler2D uR,uF;uniform float uNight;uniform vec3 uSun,uCutP;uniform vec4 uCut;flat varying vec3 vC;varying vec2 vQ;flat varying float vM;varying vec3 vWp;flat varying float vIn;varying float vLy;
      const float LAY[33]=${arr(0)};const float SCL[33]=${arr(1)};const float RGH[33]=${arr(2)};const float MET[33]=${arr(3)};const float NRM[33]=${arr(4)};const float CON[33]=${arr(5)};
      float h1(float n){return fract(sin(n*12.9898)*43758.5453);}float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
      int gM;vec3 gEm;float gR,gMt;vec3 gN;
      mat3 tbn(vec3 p,vec3 n,vec2 uv){vec3 q0=dFdx(p),q1=dFdy(p);vec2 s0=dFdx(uv),s1=dFdy(uv);vec3 a=cross(q1,n),b=cross(n,q0);vec3 t=a*s0.x+b*s1.x,v=a*s0.y+b*s1.y;float d=max(dot(t,t),dot(v,v));float k=d==0.?0.:inversesqrt(d);return mat3(t*k,v*k,n);}
      vec3 room(vec3 V,vec3 T,vec3 Bt,vec3 Nn,vec2 q,vec2 sz,float id,out float lit){
        vec3 d=vec3(dot(V,T),dot(V,Bt),-dot(V,Nn));d.z=max(d.z,.02);vec3 R=vec3(max(3.7,sz.x+.5),2.9,3.6+h1(id)*1.6);vec3 o=vec3(q.x*sz.x+(R.x-sz.x)*h1(id+3.),min(2.86,q.y*sz.y+(sz.y>2.?.08:.74)),0.);
        vec3 t=vec3(((d.x>0.?R.x:0.)-o.x)/(d.x>0.?max(d.x,1e-4):min(d.x,-1e-4)),((d.y>0.?R.y:0.)-o.y)/(d.y>0.?max(d.y,1e-4):min(d.y,-1e-4)),R.z/d.z);float k=min(t.x,min(t.y,t.z));vec3 h=o+d*k;
        vec3 wall=mix(vec3(.80,.77,.70),mix(vec3(.62,.70,.72),vec3(.78,.62,.52),h1(id+5.)),step(.45,h1(id+7.))*.75);vec3 c=wall;
        if(k==t.z){vec2 g=vec2(h.x/R.x,h.y/R.y);if(abs(g.x-.5)<.16&&abs(g.y-.56)<.13)c=mix(vec3(.2,.17,.15),mix(vec3(.75,.68,.5),vec3(.25,.4,.5),h1(id+9.)),step(abs(g.x-.5),.145)*step(abs(g.y-.56),.11));if(g.y<.3&&abs(g.x-.45)<.3)c=mix(vec3(.30,.34,.36),vec3(.5,.33,.22),h1(id+2.));}
        else if(k==t.y)c=d.y>0.?vec3(.9,.89,.86):vec3(.34,.22,.14)*(.8+.3*step(.5,fract(h.x*5.)));else{c*=.86;if(h1(id+33.)>.89&&h.y<1.65&&h.z>1.4&&h.z<2.3)c=mix(vec3(.42,.28,.18),vec3(.7,.3,.2),step(.5,fract(h.y*3.4))*.4);}
        lit=step(.42,h1(id+11.));float f=exp(-h.z*.42);vec3 day=c*(.012+.074*f)*(.36+.64*h1(id+35.));vec3 nt=c*vec3(1.35,.98,.62)*lit*(1.05-.35*length((h-vec3(R.x*.5,R.y,R.z*.5))/R));
        // curtains, shades
        float cu=h1(id+13.);vec2 e=q;float w=.0;vec3 cc=mix(vec3(.86,.84,.79),mix(vec3(.55,.6,.62),vec3(.72,.55,.45),h1(id+15.)),step(.7,h1(id+17.)));
        if(cu<.42){float s=.13+.12*h1(id+19.);w=step(e.x,s)+step(1.-s,e.x);cc*=.72+.28*abs(sin(e.x*sz.x*34.));}else if(cu<.72){float s=1.-(.18+.5*h1(id+21.));w=step(s,e.y);cc*=.94+.06*step(.5,fract(e.y*sz.y*18.));}
        w=min(w,1.);day=mix(day,cc*(.06+.13*h1(id+10.)),w);nt=mix(nt,cc*vec3(1.05,.78,.5)*.62*lit,w);return mix(day,nt,uNight);}
`).replace('#include <map_fragment>', `
      gM=int(vM+.5);if(gM==23&&vIn>.5)discard;gEm=vec3(0.);vec3 base=vC/255.;base=base*base*(base*.305306+.682171)+base*.012523;gR=.8;gMt=0.;gN=vec3(0.,0.,1.);float dist=length(vWp-cameraPosition);
      if(gM==3||gM==27){vec3 dp1=dFdx(vWp),dp2=dFdy(vWp);vec3 Ng=normalize(cross(dp1,dp2));vec3 Vw=normalize(vWp-cameraPosition);if(dot(Ng,Vw)>0.)Ng=-Ng;vec3 Tw=normalize(cross(vec3(0.,1.,0.),Ng)+vec3(1e-5));vec3 Bw=cross(Ng,Tw);
        vec2 sz=gM==27?vC.gb/50.:vC.gb/40.;float id=vC.r;vec2 q=gM==27?vQ:fract(vQ);float lit;vec3 r=room(Vw,Tw,Bw,Ng,q,max(sz,vec2(.3)),id+(gM==3?floor(vQ.x)*.0:0.),lit);float fr=0.;
        if(gM==3){vec2 w=.035/max(sz,vec2(.2)),aa=fwidth(vQ);vec2 g=1.-smoothstep(max(w-aa,0.),w+aa,min(q,1.-q));fr=max(g.x,g.y);}
        diffuseColor.rgb=mix(vec3(.012),vec3(.022,.024,.026),fr);gEm=r*(1.-fr);gR=mix(.026,.45,fr);gMt=.13*(1.-fr);}
      else{float sc=SCL[gM],la=LAY[gM];vec2 uv=vQ/sc;if(gM==24)uv=vQ;vec4 a=texture(uA,vec3(uv,la)),b=texture(uB,vec3(uv,la));vec3 r=a.rgb*2.;r=mix(vec3(1.),r,CON[gM]);
        if(gM==17||gM==19||gM==10||gM==20||gM==18){float big=n2(vWp.xz*.23)*.6+n2(vWp.xz*.9)*.4;r*=.86+.28*big;vec3 r2=texture(uA,vec3(uv*.31+.37,la)).rgb*2.;r=mix(r,r2,gM==18?0.:.35);}
        base*=r;gR=clamp(b.b*RGH[gM],.04,1.);gMt=MET[gM];gN=vec3((b.rg*2.-1.)*NRM[gM],1.);
        float up=abs(normalize(cross(dFdx(vWp),dFdy(vWp))).y);
        if(gM==1||gM==8||gM==9||gM==12||gM==11||gM==2){float h=vWp.y;float d=smoothstep(1.1,.05,h)*.28+smoothstep(.52,.95,n2(vec2(vQ.x*1.7,vQ.y*.16)))*.10;d*=.6+.8*n2(vQ*2.3);base*=1.-d*(1.-up);if(gM==1)base*=.93+.14*n2(vQ*.45);}
        if(gM==17){float crack=smoothstep(.035,.0,abs(n2(vWp.xz*.55+n2(vWp.xz*2.)*.35)-.5))*step(.45,n2(vWp.xz*.12));base*=1.-.35*crack;float oil=smoothstep(.62,.85,n2(vWp.xz*.8+9.));base*=1.-.22*oil;gR=mix(gR,.55,oil*.5);}
        if(gM==4){float w=fwidth(vQ.x);float s=smoothstep(.03+w,.0,abs(fract(vQ.x/.42)-.5)*.42);gN.x+=(fract(vQ.x/.42)-.5>0.?1.:-1.)*s*.8;base*=1.-.2*s;}
        if(gM==6){float w=clamp(fwidth(vQ.x)/.08,.0,1.);float g=smoothstep(.10,.16,abs(fract(vQ.x/.085)-.5));base*=mix(1.-.75*(1.-g),.75,w);}
        if(gM==32){vec2 p=vWp.xz;vec2 g=abs(fract(p/1.52)-.5)*1.52,jw=max(fwidth(p),vec2(.002));vec2 j2=smoothstep(.76-.008-jw,vec2(.757),g)*clamp(.011/jw,0.,1.);float jt=max(j2.x,j2.y);vec2 ce=floor(p/1.52+.5);base*=.93+.13*h2(ce+3.);base*=1.-.42*jt;base*=.86+.2*n2(p*.7)+.08*n2(p*4.3);float st=smoothstep(.66,.8,n2(p*.33+9.));base*=1.-.13*st;float gum=smoothstep(.985,.99,h2(floor(p*9.)));base*=1.-.22*gum;gR=clamp(gR,.7,1.);}
        if(gM==0){base*=.93+.13*n2(vQ*1.1+vWp.xz*.3)*n2(vQ*6.)+.03*n2(vQ*23.);}
        if(gM==2||gM==6){float pt=gM==6?.085:.142,bi=floor(vQ.x/pt),tn=h1(bi*1.7+3.),jl=2.4+1.2*h1(bi+8.),yy=vQ.y/jl+h1(bi*2.3)*7.,by=floor(yy);tn=fract(tn+h1(by*3.1+bi));vec3 hu=mix(vec3(1.10,.98,.84),vec3(.93,1.,1.10),h1(bi*4.7+by));float fw=clamp(fwidth(vQ.x)/pt,0.,1.);base*=mix(mix(vec3(1.),hu,.55)*(.74+.46*tn),vec3(.97),fw*.8);float jt=smoothstep(.006,.002,abs(fract(yy)-.5+.5-step(.5,fract(yy)))*jl);base*=1.-.6*jt*(1.-fw);float gy=n2(vec2(vQ.x*1.3,vQ.y*.35))*.6+n2(vQ*vec2(9.,.8))*.4;base=mix(base,vec3(dot(base,vec3(.3,.6,.1)))*vec3(1.05,1.03,1.),.34*smoothstep(.35,.8,gy));base*=1.-.28*smoothstep(.55,.9,n2(vec2(vQ.x*3.7,vQ.y*.22)))*smoothstep(0.,1.,n2(vQ*.6));}
        if(gM==5){float p=n2(vWp.xz*.85),q=n2(vWp.xz*2.3+7.),f=n2(vWp.xz*19.);vec3 g1=vec3(.085,.115,.035),g2=vec3(.20,.21,.06),g3=vec3(.19,.075,.05),g4=vec3(.13,.17,.12);base=mix(g1,g2,smoothstep(.35,.7,p));base=mix(base,g3,smoothstep(.58,.76,q)*.85);base=mix(base,g4,smoothstep(.62,.8,n2(vWp.xz*1.6+31.))*.8);base*=(.55+.9*f)*mix(vec3(1.),r,.8);gR=1.;}
        if(gM==30||gM==31){vec3 o=gM==30?texture2D(uR,vec2((vWp.x+168.)/336.,(168.-vWp.z)/336.)).rgb:texture2D(uF,vec2((vWp.x+612.)/1224.,(612.-vWp.z)/1224.)).rgb;float L=dot(o,vec3(.3,.6,.1));float hot=smoothstep(.62,.98,L);o=o/(1.+.72*hot);o=mix(o,o*vec3(1.,.985,.955),hot);float grime=n2(vWp.xz*.55)*.5+n2(vWp.xz*2.3)*.3+n2(vWp.xz*11.)*.2;o*=1.-.24*hot*smoothstep(.32,.75,grime);float sm=fwidth(vWp.x)+.012;float lap=1.-smoothstep(sm*.5,sm*1.5,abs(fract(vWp.x/1.83)-.5)*1.83);o*=1.-.13*lap*hot*(gM==30?1.:0.);base=o*r*(gM==30?1.0:.95);gR=vC.r<30.?.12:mix(.9,.62,hot);}
        if(gM==18){
          vec2 p=vWp.xz;
          float patina=n2(p*.65)+.28*n2(p*3.35);
          base*=.71+.4*patina;
          float sand=smoothstep(.76,.85,n2(p*.9+.16*n2(p*3.1)));
          base=mix(base,base*vec3(1.09,1.19,1.21),sand*.68);
          gR=clamp(gR*(.72+.45*patina),.25,1.);
        }
        if(gM==1||gM==8){
          float age=n2(vQ*vec2(.92,.23))*.64+n2(vQ*vec2(3.,1.))*.36;
          base*=.79+.39*age;
          base*=.76+.24*smoothstep(-.04,.59,vWp.y);
        }
        if(gM==24){vec2 g=abs(fract(vQ*vec2(6.,6.))-.5);float l=step(.47,max(g.x,g.y));vec2 e=min(vQ,vec2(1.,1.66)-vQ);l=max(l*.35,step(min(e.x,e.y),.025));base=mix(base,vec3(.42,.45,.5),l);}
        if(gM==26){base=vec3(.012,.016,.018);gEm=vec3(.012,.015,.017)*(1.-uNight);gR=.04;}
        if(gM==29){vec2 q=vec2(vQ.x/2.6,vQ.y/3.2);vec2 f=fract(q),w=fwidth(q);float k=smoothstep(.30-w.x,.30+w.x,f.x)*(1.-smoothstep(.70-w.x,.70+w.x,f.x))*smoothstep(.28-w.y,.28+w.y,f.y)*(1.-smoothstep(.82-w.y,.82+w.y,f.y));k=mix(k,.2,smoothstep(.3,1.,max(w.x,w.y)));base*=.9+.2*n2(vQ*.7);gEm+=vec3(1.3,.9,.5)*k*step(.6,h2(floor(q)))*uNight*.5;base=mix(base,vec3(.05,.065,.075),k);gR=mix(.9,.15,k);}
        if(gM==16){gEm=base*(uNight*5.5+.10);}
        base=mix(vec3(dot(base,vec3(.2126,.7152,.0722))),base,gM==19?.8:.83);if(gM==19)base*=vec3(.82,.94,.56);diffuseColor.rgb=base;}`)
      .replace('#include <color_fragment>', '').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMt;')
      .replace('#include <normal_fragment_maps>', `if(gM!=3&&gM!=27&&gM!=26&&gM!=15){mat3 M_=tbn(-vViewPosition,normal,vQ);float fade=1.-smoothstep(25.,140.,length(vViewPosition));normal=normalize(M_*vec3(gN.xy*fade*faceDirection,1.));}`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gEm;')
      .replace('#include <opaque_fragment>',`
        if(gM==3||gM==27){
          float fres=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
          outgoingLight+=reflectedLight.indirectSpecular*(1.55-.95*fres);
        }
        #include <opaque_fragment>`); };
  // leaves
  const lt = await new THREE.TextureLoader().loadAsync(`${base}/leaf.webp`); tick(); lt.colorSpace = THREE.SRGBColorSpace; lt.anisotropy = small ? 2 : 8;
  const leaf = new THREE.MeshStandardMaterial({ map: lt, alphaTest: .42, side: THREE.DoubleSide, vertexColors: true, roughness: .85, metalness: 0, envMapIntensity: .7 });
  leaf.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;flat varying float vTree;uniform vec3 uCutP;uniform vec4 uCut;float treeCut(vec3 o,float r,float h,vec3 cp,vec3 tp,vec4 u){if(u.w<=0.)return 0.;if(u.z>.5){vec2 f=normalize(tp.xz-cp.xz),q=o.xz-cp.xz;float a=dot(q,f),k=abs(q.x*f.y-q.y*f.x);return step(-1.5,a)*step(a,length(tp.xz-cp.xz)+1.)*step(k,1.6+r*.55+max(a,0.)*.62);}vec3 ax=tp-cp;float L=length(ax);ax/=L;vec3 q=o+vec3(0.,h*.55,0.)-cp;float a=dot(q,ax),k=length(q-ax*a);return step(a,L*.995+2.)*step(k,u.w*a/L+r*.5);}').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 wp_=vec4(position,1.);vTree=0.;\n#ifdef USE_INSTANCING\nwp_=instanceMatrix*wp_;vTree=treeCut(instanceMatrix[3].xyz,5.*length(instanceMatrix[0].xyz),14.*length(instanceMatrix[1].xyz),cameraPosition,uCutP,uCut);\n#endif\nvWp=(modelMatrix*wp_).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;flat varying float vTree;uniform vec3 uSun;uniform float uNight;').replace('#include <map_fragment>', `if(vTree>.5)discard;
      #include <map_fragment>
      diffuseColor.a*=1.+max(0.,length(vWp-cameraPosition)-14.)*.018;`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS>0
      {vec3 Vv=normalize(vViewPosition);vec3 Ld=directionalLights[0].direction;float b=pow(max(dot(-Vv,Ld),0.),3.)*.9+.16;reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*vec3(1.1,1.25,.55)*b*.17*(1.-uNight);}
      #endif`); };
  const dep = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: lt, alphaTest: .5, side: THREE.DoubleSide });
  const geo = K => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(K.p, 3)); g.setAttribute('col', new THREE.BufferAttribute(new Uint8Array(K.c), 4)); g.setAttribute('uvm', new THREE.Float32BufferAttribute(K.u, 2)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(K.i), 1)); g.computeVertexNormals(); return g; };
  return { solid: m, leaf, dep, geo, U };
}
