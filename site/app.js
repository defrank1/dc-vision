{
const $ = i => document.getElementById(i), T = THREE, Q = Zoning, FT = Q.FT, SF = Q.SF;
const nf = n => Math.round(n).toLocaleString('en-US'), small = matchMedia('(max-width:760px)').matches || navigator.maxTouchPoints > 1 && innerWidth < 1100;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
let city, X0, Y0, TS, dirty = true, N = null;
const redraw = () => { dirty = true; wake(); };
// The map sleeps when nothing is changing: no frames are drawn, and it looks four times a second for tiles to load. A hidden tab stops fully.
let asleep = 0, idle = 0; const wake = () => { if (!asleep || document.hidden) return; if (asleep > 1) clearTimeout(asleep); asleep = 0; last = performance.now(); requestAnimationFrame(frame); };
for (const e of ['pointermove', 'pointerdown', 'wheel', 'keydown', 'keyup', 'touchstart', 'resize', 'change', 'click']) addEventListener(e, () => wake(), { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { idle = 0; keys.clear(); if (!document.hidden) { asleep = asleep || 1; wake(); redraw(); } });

// ---------- renderer and shared shader ----------
const cv = $('c'); let ren;
// Edges are smoothed in the picture's own targets (contact.js). Asking the canvas to do it as well made every finished picture pay for it twice, at full size. Browsers without WebGL 2 still need it.
const webgl2 = () => { try { const g = document.createElement('canvas').getContext('webgl2'), e = g && g.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); return !!g; } catch (e) { return false; } };
try { ren = new T.WebGLRenderer({ canvas: cv, antialias: !webgl2(), powerPreference: 'high-performance' }); }
catch (e) { $('loadt').textContent = 'This map needs WebGL, which is turned off or missing in this browser.'; $('loadp').hidden = true; throw e; }
ren.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 2));
const scene = new T.Scene(), cam = new T.PerspectiveCamera(42, 1, 1, 40000);
const U = { night: { value: 0 }, zc: { value: 0 }, sky: { value: new T.Color('#c5d6e0') }, fogD: { value: 5000 }, mark: { value: 0 } }; Near.init(U); U.redraw=redraw; Look.init({ redraw, changed: () => N && N.changed(), aniso: Math.min(8, ren.capabilities.getMaxAnisotropy()) });
const FOG = `float fog=1.-exp(-pow(length(cameraPosition-vW)/fogD,2.));gl_FragColor=vec4(mix(c,sky,clamp(fog,0.,1.)),1.);`;
const bmat = (floor, ground, photo) => new T.ShaderMaterial({
  extensions: { derivatives: true }, side: T.DoubleSide,
  uniforms: { night: U.night, zc: U.zc, sky: U.sky, fogD: U.fogD, map: { value: photo || null }, hasMap: { value: photo ? 1 : 0 }, fl: { value: floor }, gr: { value: ground }, ...Near.uniforms(U) },
  vertexShader: `attribute vec4 col,zcol;attribute float along;varying vec3 vP,vW,vC,vZ,vR;varying float vH,vU,vK;
    void main(){vP=position;vU=along;vC=col.rgb;vZ=zcol.rgb;vK=zcol.a*255.;vH=col.a*255.;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vR=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `precision highp float;uniform float night,zc,fogD,fl,gr,hasMap;uniform vec3 sky;uniform sampler2D map;varying vec3 vP,vW,vC,vZ,vR;varying float vH,vU,vK;${Near.GL}
    float hash(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.);}
    void front(float k,float uu,float y,float H,float wu,float wy,float D,float near_,out vec3 wl,out float gl,out float shn,out float spec,out float dk,out vec2 id,out float bay,out float F,out float g0,out float blur){float av;
        wl=vC;gl=0.;shn=.22;spec=.55;dk=0.;float brick=vC.r-vC.b>.13?1.:0.;
        bay=k<1.5?4.2:k<2.5?1.5:k<3.5?2.7:k<4.5?5.4:k<5.5?3.6:k<6.5?4.6:k<7.5?6.:k<8.5?4.8:k<9.5?3.2:k<10.5?3.:k<11.5?8.:3.6;
        F=k<1.5?5.1:k<2.5?3.9:k<3.5?3.3:k<4.5?3.6:k<5.5?3.15:k<6.5?50.:k<7.5?5.:k<8.5?4.1:k<9.5?3.3:k<10.5?4.5:k<11.5?3.2:60.;
        g0=k<1.5?5.4:k<2.5?5.:k<3.5?4.2:k<4.5?4.4:k<5.5?4.6:k<8.5&&k>7.5?1.2:k>8.5&&k<9.5?4.:0.;
        float u=uu/bay,x=fract(u)*bay,yf=(y-g0)/F,v=fract(yf)*F;id=vec2(floor(u),floor(yf));float up=step(g0,y),top=H-y,aw=wu*.75,ah=wy*.75,flat_=0.;
        #define BX(t,a,b,w) (smoothstep((a)-(w),(a)+(w),t)*(1.-smoothstep((b)-(w),(b)+(w),t)))
        float lin=1.-smoothstep(.02,.1,wy);
        if(brick>.5){vec2 q=vec2(uu/.22+mod(floor(y/.075),2.)*.5,y/.075);float bf=1.-smoothstep(.02,.07,max(wu,wy));wl*=1.+(hash(floor(q))-.5)*.18*bf;wl=mix(wl,wl*.65+.28,max(step(.9,fract(q.x))*.7,step(.84,fract(q.y)))*.35*bf);}
        if(k>15.5){ // deep concrete frame with recessed bands
          float h=mod(max(0.,y-5.8),3.85);
          float recess=BX(h,.62,2.95,ah)*BX(mod(uu,4.8),.41,4.39,aw)*step(5.8,y)*step(2.,top);
          float slot=BX(mod(uu,1.2),.08,1.12,aw);
          gl=max(recess*slot,BX(y,.55,4.8,ah)*BX(mod(uu,4.8),.8,4.,aw));
          wl*=1.-.24*recess-.28*BX(h,2.87,3.09,ah);dk=.34;spec=.22;
        }else if(k>14.5){ // steel curtain wall, deep spandrels
          float mull=BX(mod(uu,1.8),.065,1.735,aw)*BX(mod(uu,7.2),.16,7.04,aw);
          float panel=BX(mod(max(0.,y-5.2),4.5),.5,3.55,ah);
          gl=max(BX(y,.18,4.6,ah),panel*step(5.2,y))*mull*step(.75,top);
          wl*=.78;dk=.16;spec=.68;shn=.52;
        }else if(k>13.5){ // repeat arched market hall openings
          float dx=abs(mod(uu,4.2)-2.1), arch=min(5.2,H*.56)+sqrt(max(0.,2.25-dx*dx));
          float opening=(1.-smoothstep(1.46-aw,1.46+aw,dx))*BX(y,.56,arch,ah);
          gl=opening*BX(mod(uu,.7),.044,.656,aw)*BX(mod(y,1.2),.048,1.15,ah)*step(.8,top);
          wl*=1.-.2*opening-.26*BX(top,.38,.62,ah);dk=.22;
        }else if(k>12.5){ // stadium concourses, structure and metal screens
          float rib=BX(mod(uu,7.2),.38,6.82,aw);
          float level=mod(y,5.4),voids=rib*BX(level,.6,4.42,ah)*step(2.4,top);
          float fin=BX(mod(uu,.45),.04,.41,aw)*near_;
          wl*=1.-voids*(.56+.25*fin)-.22*BX(level,4.38,4.74,ah);
          gl=voids*.18;shn=.07;spec=.15;
        }else if(k<1.5){ // government stone: rusticated base, tall windows between pilasters, entablature
          float a=BX(x,1.25,2.95,aw)*BX(v,1.,4.1,ah)*step(2.6,top)*up;float base=(1.-up)*BX(x,1.35,2.85,aw)*BX(y,1.3,4.,ah);gl=max(a,base);
          float sur=BX(x,.95,3.25,aw)*BX(v,.7,4.45,ah)*up*step(2.6,top)-a;wl*=1.+.06*max(sur,0.);
          float pil=up*step(2.2,top)*(1.-BX(x,.42,3.78,aw));wl*=1.+.05*pil;wl*=1.-.20*up*step(2.2,top)*(BX(x,.40,.56,aw)+BX(x,3.64,3.8,aw))*near_;
          wl*=1.-.13*(1.-up)*(1.-BX(fract(y/.62)*.62,.05,.62,ah))*lin;wl*=1.-.2*BX(y,g0-.12,g0+.05,ah);wl*=1.-.24*BX(top,2.05,2.3,ah)+0.;wl*=1.+.07*step(top,2.05);wl*=1.-.16*BX(top,.95,1.1,ah);
          float mu=max(BX(x,2.05,2.15,aw),BX(fract(v/1.)*1.,0.,.06,ah));dk=mu*near_*.6;
        }else if(k<2.5){ // glass curtain wall
          float mull=.8*max(1.-BX(x,.035,1.465,aw),1.-BX(v,.05,3.86,ah));float sp=1.-smoothstep(.95-ah,.95+ah,v);float gf=1.-up;gl=1.-max(mull*near_,0.)*.85;gl*=step(.5,top)*.97;
          wl=mix(wl,wl*.8,sp);shn=.34;spec=.6;dk=sp*.38*up;float tint=hash(vec2(id.x*.37+3.,id.y));dk+=.10*step(.72,tint)*up*near_;
          if(gf>.5){float col=1.-BX(fract(uu/6.)*6.,.3,5.7,aw);gl*=1.-col;dk=.15;}
        }else if(k<3.5){ // prewar masonry: paired sash windows, stone base, belt courses, cornice
          float a=BX(x,.72,1.98,aw)*BX(v,.85,2.65,ah)*up*step(1.1,top);float b0=(1.-up)*BX(x,.5,2.2,aw)*BX(y,.9,3.3,ah);gl=max(a,b0);
          wl=mix(wl,mix(vec3(.80,.77,.70),wl,.15),(1.-up)*.9);float bl=BX(y,g0-.05,g0+.3,ah)+BX(top,3.9,4.15,ah);wl=mix(wl,vec3(.82,.79,.72),clamp(bl,0.,1.)*.8);
          wl=mix(wl,vec3(.83,.80,.73),step(top,.75)*.85);wl*=1.-.35*BX(top,.75,1.05,ah);float sill=BX(x,.6,2.1,aw)*BX(v,.68,.85,ah)*up*step(1.1,top);wl=mix(wl,vec3(.80,.77,.70),sill*.8);
          float li=BX(x,.6,2.1,aw)*BX(v,2.65,2.92,ah)*up*step(1.1,top);wl=mix(wl,wl*1.18,li);dk=max(BX(x,1.31,1.39,aw)*0.,BX(v,1.72,1.79,ah)*a)*near_*.0;
        }else if(k<4.5){ // midcentury: ribbon windows in concrete bands
          float a=BX(v,1.05,2.75,ah)*up*step(.9,top);float fin=1.-BX(x,.16,5.24,aw);gl=a*(1.-fin);float m=1.-BX(fract(uu/1.35)*1.35,.03,1.32,aw);gl*=1.-m*near_*.8;float gf=(1.-up)*BX(y,.4,3.7,ah)*BX(x,.35,5.05,aw);gl=max(gl,gf);
          wl*=1.-.12*BX(v,2.75,3.0,ah)*up;wl*=1.+.06*fin*up;wl*=1.-.10*BX(fract(uu/2.7)*2.7,0.,.05,aw)*near_*(1.-a);
        }else if(k<5.5){ // new apartments and hotels: mostly glass, slab edges, recessed balconies
          float sh=hash(vec2(id.x,floor(id.y/2.)))<.5?0.:.55;float a=BX(x,.18+sh*.6,2.95+sh,aw)*BX(v,.32,2.86,ah)*up*step(.6,top);float bal=step(.62,hash(vec2(floor(id.x/1.)*1.7,3.)));
          gl=a;float m=max(1.-BX(fract((x-.18-sh)/1.38)*1.38,.04,1.34,aw),BX(v,.92,.98,ah));gl*=1.-m*near_*.75;dk=bal*.22*a;wl=mix(wl,vec3(.80,.80,.78),bal*BX(v,0.,.26,ah)*up);wl*=1.-.35*bal*BX(v,2.86,3.15,ah)*up;
          float gf=(1.-up)*BX(y,.3,4.1,ah)*BX(fract(uu/7.2)*7.2,.35,6.85,aw);gl=max(gl,gf);shn=.3;
        }else if(k<6.5){ // churches: tall arched windows between buttresses
          float hh=max(2.4,H*.68),cx=abs(x-2.3),sp=hh-1.;float a=step(1.6,uu)*step(cx,.72)*step(1.9,y)*step(y,sp+sqrt(max(0.,.52-cx*cx)));gl=a*step(4.4,H);shn=.12;spec=.2;float s2=step(cx,.95)*step(1.65,y)*step(y,sp+sqrt(max(0.,.9-cx*cx)))*step(4.4,H)-a;wl=mix(wl,vec3(.80,.77,.70),max(s2,0.)*.55);
          wl*=1.-.12*(BX(x,.42,.6,aw)+BX(x,4.,4.18,aw));wl*=1.+.05*(1.-BX(x,.42,4.18,aw));dk=.25*max(BX(fract(x/.36)*.36,0.,.05,aw),BX(fract(y/.8)*.8,0.,.06,ah))*near_;
        }else if(k<7.5){ // warehouses and plain walls: a high strip of glass, joints
          float a=BX(x,.8,5.2,aw)*BX(top,1.3,2.5,ah)*step(5.,H);gl=a*(1.-.8*near_*(1.-BX(fract(x/.88)*.88,.04,.84,aw)));wl*=1.-.12*(1.-BX(x,.05,5.95,aw))*near_;float door=step(.7,hash(vec2(id.x,9.)))*BX(x,1.3,4.7,aw)*step(y,3.6);wl=mix(wl,vec3(.42,.44,.45)*(1.-.15*step(.5,fract(y/.3))*lin),door);wl*=1.-.10*step(top,.35);
        }else if(k<8.5){ // schools and libraries: wide triple windows in brick
          float a=BX(x,.7,4.1,aw)*BX(v,.8,3.25,ah)*up*step(1.,top);gl=a*(1.-.9*near_*max(1.-BX(fract((x-.7)/1.133)*1.133,.06,1.07,aw),BX(v,2.4,2.5,ah)));float st=BX(x,.5,4.3,aw)*(BX(v,.58,.8,ah)+BX(v,3.25,3.55,ah))*up*step(1.,top);wl=mix(wl,vec3(.80,.77,.69),st*.8);wl=mix(wl,vec3(.76,.73,.66),(1.-up)*.85);wl=mix(wl,vec3(.82,.79,.72),step(top,.5)*.85);
        }else if(k<9.5){ // shop buildings: glass storefront, sign band, sash windows above
          float shop=(1.-up)*BX(y,.55,2.9,ah)*BX(x,.14,3.06,aw);float a=BX(x,1.05,2.15,aw)*BX(v,.75,2.5,ah)*up*step(.9,top);gl=max(shop,a);float sg=(1.-up)*BX(y,2.95,3.75,ah);vec3 sc=mix(vec3(.16,.2,.22),vec3(.42,.16,.14),step(.5,hash(vec2(floor(vC.r*90.),floor(u/2.)))));wl=mix(wl,sc,sg*.75);wl=mix(wl,vec3(.80,.77,.70),(BX(top,.0,.4,ah)+BX(x,.95,2.25,aw)*BX(v,2.5,2.72,ah)*up*step(.9,top))*.7);
        }else if(k<10.5){ // arenas and halls: glass at street level, metal panels above
          float gf=BX(y,.3,8.4,ah);float strip=step(.3,hash(vec2(floor(u/3.),2.)))*step(8.4,y)*step(2.2,top);gl=max(gf,strip);float m=max(1.-BX(fract(uu/1.5)*1.5,.04,1.46,aw),1.-BX(fract(y/2.05)*2.05,.05,2.,ah));gl*=1.-m*near_*.8;wl*=1.-.09*max(1.-BX(x,.04,2.96,aw),1.-BX(fract(y/1.5)*1.5,.04,1.46,ah))*near_;wl*=1.-.10*BX(y,8.4,8.9,ah);shn=.36;
        }else if(k>11.5){ // memorials awaiting a proper model: plain stone, nothing drawn on
          wl*=1.-.10*BX(top,.7,.95,ah);
        }else{ // parking decks: open bands
          float a=BX(v,1.15,2.75,ah)*step(.7,top)*BX(x,.3,7.7,aw);wl=mix(wl,vec3(.13,.14,.15),a*.92);wl*=1.-.05*step(.5,fract(v/.3))*lin;}
        // far away, keep the average tone so patterns don't shimmer
        av=k>15.5?.39:k>14.5?.63:k>13.5?.34:k>12.5?.09:k<1.5?.24:k<2.5?.86:k<3.5?.30:k<4.5?.46:k<5.5?.66:k<6.5?.12:k<7.5?.1:k<8.5?.38:k<9.5?.3:k<10.5?.45:0.;
        blur=smoothstep(.35,.95,max(wu/bay,wy/min(F,8.)));gl=mix(gl,av*step(.5,top),blur);dk=mix(dk,.12,blur);
    }
        void main(){vec3 n=normalize(cross(dFdx(vR),dFdy(vR)));n*=sign(dot(n,-vR));vec3 c;float glow=0.;
      if(vU<-.5){c=vC*1.02;if(hasMap>.5&&vP.x>0.&&vP.x<1500.&&vP.z<0.&&vP.z>-1500.){vec2 q=vec2(vP.x,-vP.z)/1500.0;vec3 t=texture2D(map,q).rgb;c=t*1.05+.02;if(fine>.5){float D=distance(cameraPosition,vW),l=dot(texture2D(map,q,4.5).rgb,vec3(.3,.6,.1));vec3 rf=mix(vec3(.45,.45,.45),vec3(.82,.81,.78),smoothstep(.3,.75,l))*(.985+.03*hash(floor(vP.xz*.8)));rf*=1.-.12*step(.94,fract(vP.x*.3))*(1.-smoothstep(.05,.3,fwidth(vP.x)));c=mix(rf,c,mix(.53,.91,smoothstep(220.,920.,D)));}}vec3 fn=n.y>.985?vec3(0.,1.,0.):n;if(q_light<.5&&q_roof<.5)c=mix(c,vZ,zc*.72);
        if(q_roof>.5){float D=distance(cameraPosition,vW);vec3 ph=vC,lo=vC;float rq=floor(-vU-1.5);if(hasMap>.5&&vP.x>0.&&vP.x<1500.&&vP.z<0.&&vP.z>-1500.){vec2 q=vec2(vP.x,-vP.z)/1500.;ph=texture2D(map,q).rgb;lo=texture2D(map,q,2.6).rgb;}if(rq>=0.)lo=unq(rq);float sd=hash(floor(vC.rg*255.)+floor(vC.b*255.));
          vec3 al=roofL(ph,lo,vW,fn,sd,D);vec3 nn=fn;
          vec2 hq=(vW.xz-roofB.xy)/max(roofB.zw,vec2(1.));if(roofB.z>0.&&hq.x>0.&&hq.x<1.&&hq.y>0.&&hq.y<1.){vec4 hi=texture2D(roofH,vec2(hq.x,1.-hq.y));float edge=smoothstep(0.,.02,min(min(hq.x,hq.y),min(1.-hq.x,1.-hq.y)));al=mix(al,toL(hi.rgb)*mix(vec3(1.),surf(10.,3.,vW.xz,sd,D),.6*(1.-rawR)),edge*max(rawR,mix(.42,1.,smoothstep(38.,130.,D))));}
          else if(fn.y<.97&&q_surf>.5){vec3 fq=normalize(floor(fn*40.+.5)),tu=normalize(cross(vec3(0.,1.,0.),fq)+1e-5),tv=cross(fq,tu);vec2 uv=vec2(dot(vW,tu),dot(vW,tv));al*=mix(vec3(1.),surf(12.,8.,uv,sd,D),dot(al,vec3(.333))>.35?.14:.9);if(D<90.)nn=tilt(12.,8.,uv,sd,fn,tu,tv,(dot(al,vec3(.333))>.35?.2:.7)*(1.-D/90.));}
          c=q_light>.5?litL(al,nn,vW,0.,fn):litC(toS(al),nn,vW,0.);}
        else c=litC(c,fn,vW,0.);
        if(q_light>.5||q_roof>.5){gl_FragColor=fin(c,vec3(0.),vW,vec3(.13,.16,.26));if(zc>.01)gl_FragColor.rgb=mix(gl_FragColor.rgb,overL(vZ,fn,vW),zc*.72*exp(-pow(distance(cameraPosition,vW)/9000.,2.)));return;}}
      else if(vK>.5){
        float k=floor(vK+.5),y=vP.y,H=vH*.5,wu=fwidth(vU),wy=fwidth(y),D=distance(cameraPosition,vW),near_=1.-smoothstep(.05,.22,wu);
        vec3 wl,e=normalize(cameraPosition-vW);float gl,shn,spec,dk,bay,F,g0,blur;vec2 id;front(k,vU,y,H,wu,wy,D,near_,wl,gl,shn,spec,dk,id,bay,F,g0,blur);
        if(q_surf>.5||q_glass>.5||q_shade>.5){
                  float sd=hash(vec2(floor(vC.r*255.)+floor(vC.b*255.)*.37,floor(vC.g*255.)+H)),br=vC.r-vC.b>.13&&vC.r<.80?1.:0.;vec3 tu=normalize(cross(vec3(0.,1.,0.),n)+1e-5),nn=n,al=q_light>.5?toL(wl):wl;
                  float wallK=1.-gl;
                  // the reveal: the opening's own edge, moved by the sun's angle, darkens the glass behind it
                  float cut=0.;if(q_shade>.5&&lite<.5&&near_>.05&&gl>.02&&dot(n,sunD)>.02){float dn=max(dot(n,sunD),.16);vec3 w2;float g2,a2,b2,c2,d2,e2,f2,h2;vec2 i2;front(k,vU+.17*dot(sunD,tu)/dn*1.,y+.17*sunD.y/dn,H,wu,wy,D,near_,w2,g2,a2,b2,c2,i2,d2,e2,f2,h2);cut=clamp(gl-g2,0.,1.)*near_;}
                  float under=q_shade>.5?(1.-smoothstep(.0,.55,abs(H-y-.55)))*step(k,9.5)*.10:0.;
                  if(q_surf>.5){float la,m;if(k<1.5||k>11.5&&k<13.5){la=2.;m=2.4;}else if(k<2.5||k>14.5&&k<15.5||k>9.5&&k<11.){la=6.;m=2.5;}else if(k<3.5||k>7.5&&k<9.5||k>13.5&&k<14.5){la=br>.5?0.:sd<.45&&k>8.5?1.:2.;m=la<.5?1.9:la<1.5?2.:2.4;}else if(k<4.5||k>15.5){la=sd<.5?4.:3.;m=la<3.5?2.71:2.5;}else if(k<5.5){la=br>.5?0.:sd<.4?6.:sd<.6?7.:5.;m=la<.5?1.9:la>6.5?2.105:la>5.5?2.5:1.8;}else if(k<6.5){la=br>.5?0.:2.;m=la<.5?1.9:2.4;}else{la=br>.5?0.:3.;m=la<.5?1.9:2.71;}
                    vec3 tx=surf(la,m,vec2(vU,y),sd,D);if(la<.5){float mo=dot(al,vec3(.3,.59,.11));al=mix(vec3(mo),al,.84);tx=mix(vec3(1.),tx,.85);}al*=q_light>.5?tx:toS(tx);al*=.955+.09*hash(vec2(floor(vU/bay),sd*91.))*near_;
                    al*=1.-.10*(1.-smoothstep(.0,1.6,y))-.05*smoothstep(1.6,.2,H-y);if(D<110.)nn=tilt(la,m,vec2(vU,y),sd,n,tu,vec3(0.,1.,0.),.75*(1.-D/110.));}
                  al*=1.-under;
                  vec3 base=q_light>.5?litL(al,nn,vW,0.,n):litC(al,nn,vW,0.);float ao=q_shade>.5?skyFine(vW,n):skyAt(vW,n);float sh_=max(dot(n,sunD),0.)>0.?gSun:0.;
                  vec3 gc;if(q_glass>.5){float kind=k>1.5&&k<2.5||k>4.5&&k<5.5||k>9.5&&k<11.||k>14.5?2.:y<g0&&k>1.5?1.:k<1.5||k>3.5&&k<4.5?1.6:0.;vec2 S=kind>1.8?vec2(1.45,F*.9):kind>1.?vec2(1.35,1.9):kind>.5?vec2(2.6,2.6):vec2(1.2,1.85);vec2 g=vec2(fract(vU/bay*(kind>1.8?1.:1.)),clamp(fract((y-g0)/F)*1.3-.2,0.,1.));if(kind<.5)g.x=clamp((fract(vU/bay)*bay-.6)/1.45,0.,1.);
                    float pid=hash(id+floor(vC.g*77.));gc=glassL(g,S,pid,kind,n,vW,ao,sh_*(1.-cut),D);if(kind>1.8){float t_=hash(vec2(floor(vC.r*255.)*.7,floor(vH)+floor(vC.b*255.)*.3));vec3 gt=t_<.36?vec3(.84,.92,1.):t_<.62?vec3(1.02,1.,.96):t_<.84?vec3(.86,1.,.95):vec3(.70,.72,.74);gc*=gt*(.86+.30*fract(t_*7.))*mix(1.,.86+.28*pid,near_)*exp(-dk*2.4);}else gc*=1.-.12*dk;gc*=1.-.42*cut;if(q_light<.5)gc=toS(gc);}
                  else{vec3 rf=reflect(-e,n);vec3 skr=mix(vec3(.46,.52,.55),sky*1.04,smoothstep(-.05,.35,rf.y));gc=mix(vec3(.17,.21,.24),skr,clamp(shn+spec*pow(1.-max(dot(n,e),0.),3.),0.,.9))*(1.-dk)*(1.-.4*cut);if(q_light>.5)gc=toL(gc)*dayL*1.1*(.6+.4*ao);else gc*=.7+.3*ao;}
                  c=mix(base,gc,gl);float lit=step(k<2.5&&k>1.5?.45:.6,hash(id+floor(vC.r*91.)));glow=mix(.14,lit,1.-blur)*gl*night;
                  gl_FragColor=fin(c,vec3(1.,.76,.42)*glow*.9,vW,vec3(.13,.16,.26));if(zc>.01)gl_FragColor.rgb=mix(gl_FragColor.rgb,overL(vZ,n,vW),zc*.5*exp(-pow(D/9000.,2.)));return;
                }
        vec3 rf=reflect(-e,n);float Fq=pow(1.-max(dot(n,e),0.),3.);vec3 hit=vW+rf*(20./max(.35,abs(dot(rf,n))));float hs=hash(vec2(floor(dot(hit.xz,vec2(n.z,-n.x))/11.),3.));
        vec3 skr=mix(vec3(.46,.52,.55),sky*1.04,smoothstep(-.05,.35,rf.y));float bld=(1.-smoothstep(9.+hs*13.,10.+hs*13.,hit.y))*(1.-smoothstep(250.,900.,D));skr=mix(skr,mix(vec3(.30,.28,.26),vec3(.52,.49,.45),hs),bld*.75);
        vec3 room=mix(k>1.5&&k<2.5||k>4.5&&k<5.5||k>9.5?vec3(.33,.40,.445):vec3(.15,.185,.21),vec3(.34,.32,.28),step(.78,hash(id+floor(vC.g*77.)))*.6*(1.-blur));vec3 gc=mix(room,skr,clamp(shn+spec*Fq,0.,.9));gc*=1.-dk;
        c=mix(litC(wl,n,vW,0.),q_light>.5?toL(gc)*dayL*1.1*(.6+.4*skyAt(vW,n)):gc*(.7+.3*skyAt(vW,n)),gl);if(q_light<.5)c=mix(c,vZ,zc*.5);
        float lit=step(k<2.5&&k>1.5?.45:.6,hash(id+floor(vC.r*91.)));glow=mix(.14,lit,1.-blur)*gl*night;
      }
      else{float u=vU/2.7,y=vP.y-gr,v=y<0.?vP.y/gr-1.:y/fl;vec2 g=vec2(fract(u),fract(v)),id=vec2(floor(u),floor(v));
        float w=max(fwidth(u),fwidth(v)),a=min(.12,w);float m=smoothstep(.24-a,.24+a,g.x)*(1.-smoothstep(.76-a,.76+a,g.x))*smoothstep(.24-a,.24+a,g.y)*(1.-smoothstep(.8-a,.8+a,g.y));
        m*=step(vP.y,vH*.5-.9)*step(5.,vH*.5+1.5);float fade=clamp(1.4-w*1.6,0.,1.);m=mix(.22,m,fade);
        vec3 e=normalize(cameraPosition-vW);float nr=1.-smoothstep(.02,.09,w);vec3 wl=vC;
        if(vC.r-vC.b>.1){vec2 q=vec2(vU/.22+mod(floor(vP.y/.075),2.)*.5,vP.y/.075);float bf=1.-smoothstep(.02,.07,max(fwidth(vU),fwidth(vP.y)));wl*=1.+(hash(floor(q))-.5)*.18*bf;wl=mix(wl,wl*.65+.28,max(step(.9,fract(q.x))*.7,step(.84,fract(q.y)))*.35*bf);}
        vec2 gq=(g-vec2(.24,.24))/vec2(.52,.56);float fr=nr*max(max(step(gq.x,.07),step(.93,gq.x)),max(max(step(gq.y,.05),step(.95,gq.y)),step(abs(gq.y-.5),.025)));vec3 rf=reflect(-e,n);float Fq=pow(1.-max(dot(n,e),0.),3.);
        vec3 gls=mix(vec3(.17,.215,.25),mix(vec3(.55,.58,.58),sky,smoothstep(-.05,.35,rf.y)),.2+.55*Fq);gls=mix(gls,vec3(.8,.79,.75),fr*.8);float has=step(vP.y,vH*.5-.9)*step(5.,vH*.5+1.5);wl*=1.-.3*nr*has*step(g.x,.77)*step(.23,g.x)*step(g.y,.24)*step(.2,g.y);wl*=1.+.22*nr*has*step(g.x,.8)*step(.2,g.x)*step(.8,g.y)*step(g.y,.86);
        if(q_surf>.5||q_glass>.5){float D=distance(cameraPosition,vW),sd=hash(vec2(floor(vC.r*255.)+floor(vC.b*255.)*.37,floor(vC.g*255.)+floor(vH*2.))),br=vC.r-vC.b>.1&&vC.r<.80?1.:0.;vec3 tu=normalize(cross(vec3(0.,1.,0.),n)+1e-5),al=q_light>.5?toL(wl):wl;
          if(q_surf>.5){float la=br>.5?0.:sd<.4?1.:sd<.72?5.:15.;float mm=la<.5?1.9:la<1.5?2.:la<5.5?1.8:1.35;vec3 tx=surf(la,mm,vec2(vU,vP.y),sd,D);if(br>.5){float mo=dot(al,vec3(.3,.59,.11));al=mix(vec3(mo),al,.84);}al*=q_light>.5?tx:toS(tx);al*=1.-.12*(1.-smoothstep(0.,1.4,vP.y));}
          al*=1.-.16*step(vH*.5-.45,vP.y);float top_=vH*.5-vP.y;al*=q_shade>.5?1.-.16*smoothstep(.45,.5,top_)*(1.-smoothstep(.5,1.15,top_)):1.;
          vec3 base=q_light>.5?litL(al,n,vW,0.,n):litC(al,n,vW,0.),gc;float ao=q_shade>.5?skyFine(vW,n):skyAt(vW,n);
          if(q_glass>.5){gc=glassL(clamp(gq,0.,1.),vec2(1.2,1.75),hash(id+floor(vC.g*77.)),0.,n,vW,ao,dot(n,sunD)>0.?gSun:0.,D);float cut=q_shade>.5?max(smoothstep(.80,.95,gq.y),0.)*.45:0.;gc=mix(gc*(1.-cut),toL(vec3(.86,.85,.81))*(skyC*ao+sunC*.35*gSun),fr*.85);if(q_light<.5)gc=toS(gc);}else gc=q_light>.5?toL(gls)*dayL*(.6+.4*ao):gls*(.7+.3*ao);
          c=mix(base,gc,m*mix(.80,1.,nr));glow=mix(.12,step(.56,hash(id+floor(vH*3.))),fade)*m*night;gl_FragColor=fin(c,vec3(1.,.76,.42)*glow*.9,vW,vec3(.13,.16,.26));if(zc>.01)gl_FragColor.rgb=mix(gl_FragColor.rgb,overL(vZ,n,vW),zc*.5*exp(-pow(D/9000.,2.)));return;}
        c=mix(wl,gls,m*mix(.78,1.,nr));c*=1.-.14*step(vH*.5-.45,vP.y);c*=1.+.14*step(vH*.5-1.1,vP.y)*step(vP.y,vH*.5-.8);if(q_light<.5)c=mix(c,vZ,zc*.5);
        float lit=step(.56,hash(id+floor(vH*3.)));glow=mix(.12,lit,fade)*m*night;
        c=mix(litC(c,n,vW,0.),q_light>.5?toL(c)*dayL*(.6+.4*skyAt(vW,n)):c*(.7+.3*skyAt(vW,n)),m*nr*.8);}
      gl_FragColor=fin(c,vec3(1.,.76,.42)*glow*.9,vW,vec3(.13,.16,.26));if(q_light>.5&&zc>.01)gl_FragColor.rgb=mix(gl_FragColor.rgb,overL(vZ,n,vW),zc*.5);}`
});
const gmat = (photo, flat) => new T.ShaderMaterial({
  uniforms: { night: U.night, sky: U.sky, fogD: U.fogD, map: { value: photo || null }, flat_: { value: new T.Color(flat || '#fff') }, hasMap: { value: photo ? 1 : 0 }, nr: { value: 0 }, ...Near.uniforms(U) },
  vertexShader: `varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `precision highp float;uniform float night,fogD,hasMap;uniform vec3 sky,flat_;uniform float nr;uniform sampler2D map;varying vec2 vU;varying vec3 vW;${Near.GL}
    float h2(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
    void main(){vec3 c=hasMap>.5?texture2D(map,vU).rgb*1.04+.03:flat_;if(hasMap>.5&&min(c.r,min(c.g,c.b))>.97)c=q_air>.5?vec3(.37,.41,.33):vec3(.66,.69,.64);if(q_air>.5&&vW.y<-3.)c=mix(c,vec3(.37,.41,.34)*(.8+.4*ns(vW.xz*.004)),.8*smoothstep(1500.,5000.,distance(cameraPosition,vW)));if(nr>.5){float D=distance(cameraPosition,vW),l=dot(c,vec3(.3,.6,.1));vec2 p=vW.xz;vec3 g=vec3(.54,.60,.42)*(.74+.5*l)*(.86+.28*ns(p*.5)*ns(p*.09+7.)+.12*ns(p*4.));g=mix(g,vec3(.52,.47,.38),.35*smoothstep(.55,.8,ns(p*.13+3.)));c=mix(g,c,mix(.38,.83,smoothstep(55.,1250.,D)));}if(q_light>.5){float g_=dot(c,vec3(.3,.59,.11));c=mix(vec3(g_),c,.86);c*=1.-.16*smoothstep(.7,1.,g_);}if(hasMap<.5&&q_surf>.5){float Dv=distance(cameraPosition,vW);vec2 q=abs(fract(vW.xz/1.52)-.5)*1.52;float pw=fwidth(vW.x)+fwidth(vW.z);c*=.90*(1.-.17*(1.-smoothstep(.01,.03+pw,min(.76-q.x,.76-q.y)))*(1.-smoothstep(.1,.5,pw)));c=toS(toL(c*(.955+.09*h2(floor(vW.xz/1.52))))*surf(4.,2.5,vW.xz,.3,Dv));}c=litC(c,vec3(0.,1.,0.),vW,0.);gl_FragColor=fin(c,vec3(0.),vW,vec3(.13,.16,.26));}`
});
const hex = h => { const c = new T.Color(h); return [c.r * 255 | 0, c.g * 255 | 0, c.b * 255 | 0]; };
const WALL = [['#b07560', '#9c5f4d', '#c08a72', '#a4604c', '#8d5548', '#b98068', '#a86f5b', '#cdb089', '#93594a', '#b3705a', '#a0695a', '#dcd5c5', '#a9b9be', '#d8c99f', '#8f5043', '#9fae9a'], ['#d9d6cb', '#c3cbd0', '#e3dfd2', '#b9c0b4'], ['#ddd0b8', '#e4dcc8', '#cfc0a6'], ['#c9c1b0', '#b9b2a4'], ['#b7b4ad', '#a9a7a2'], ['#8fa3b0', '#9db0ba'], ['#a7adb1'], ['#c2b6a4', '#b5a897', '#cbc3b5', '#a98872']].map(a => a.map(hex));
const BRICK = ['#a5604c', '#9c5f4d', '#b07560', '#c0a27e', '#93594a', '#a86f5b'].map(hex);
const zoneColor = n => { const z = Q.lookup(n); if (!z) return n === 'UNZONED' ? '#b9c4b0' : '#5fa8a0';
  if (z.g === 'House and rowhouse') return z.eq < .5 ? '#fff3b0' : z.eq < .7 ? '#ffe27a' : '#f7c948';
  if (z.g === 'Apartment') return z.h <= 40 ? '#f6b26b' : z.h <= 50 ? '#ec9240' : z.h <= 60 ? '#d97522' : '#b85c12';
  if (z.g === 'Mixed use') return z.h <= 50 ? '#f49cab' : z.h <= 75 ? '#e5627a' : '#c02f55';
  return z.g === 'Downtown' ? '#8a5bb5' : '#8d9bb0'; };

// ---------- geometry ----------
// Adds a prism to a builder. rings in scene x,z (meters); first ring is the outline.
function builder() { return { p: [], c: [], z: [], u: [], i: [], n: 0 }; }
function prism(B, rings, h, col, zc, y0 = 0, kd = 0) {
  const s = B.i.length, H4 = Math.min(255, Math.round(h * 2));
  const V = rings.map(r => r.map(p => new T.Vector2(p[0], p[1])));
  // Each wall gets its own corners so windows can be spaced along it, centered in whole bays.
  for (const r of rings) for (let k = 0, m = r.length; k < m; k++) { const p = r[k], q = r[(k + 1) % m], a = B.n, L = Math.hypot(q[0] - p[0], q[1] - p[1]), bw = Shape.BAY[kd], w = L < bw * .74 ? 0 : Math.max(1, Math.round(L / bw)) * bw; B.p.push(p[0], y0, p[1], p[0], h, p[1], q[0], y0, q[1], q[0], h, q[1]); B.u.push(0, 0, w, w); for (let j = 0; j < 4; j++) { B.c.push(col[0], col[1], col[2], H4); B.z.push(zc[0], zc[1], zc[2], kd); } B.i.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); B.n += 4; }
  const b = B.n; for (const r of rings) for (const p of r) { B.p.push(p[0], h, p[1]); B.c.push(col[0], col[1], col[2], H4); B.z.push(zc[0], zc[1], zc[2], kd); B.u.push(-1); B.n++; }
  let F = []; try { F = T.ShapeUtils.triangulateShape(V[0], V.slice(1)); } catch (e) { /* a broken outline keeps its walls */ }
  for (const f of F) B.i.push(b + f[0], b + f[1], b + f[2]);
  return [s, B.i.length - s];
}
function geo(B) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(B.p), 3)); g.setAttribute('col', new T.BufferAttribute(new Uint8Array(B.c), 4, true)); g.setAttribute('zcol', new T.BufferAttribute(new Uint8Array(B.z), 4, true)); g.setAttribute('along', new T.BufferAttribute(new Float32Array(B.u), 1)); g.setIndex(new T.BufferAttribute(new Uint32Array(B.i), 1)); return g; }
const undelta = a => { const r = []; let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; r.push([x / 10, y / 10]); } return r; };
const inRing = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
// Clipper output -> [outline, holes...] groups
function groups(P) { const O = [], H = []; for (const r of P) (Q.area(r) > 0 ? O : H).push(r); const G = O.map(o => [o]); for (const h of H) { const g = G.find(g => inRing(g[0], h[0][0], h[0][1])) || G[0]; if (g) g.push(h); } return G; }

// ---------- tiles ----------
const tiles = new Map(), loading = new Map(), CELL = 60, MAXT = small ? 9 : 22; let tex = new T.TextureLoader();
const key = (t, i) => t * 100000 + i;
function lotOf(k) { const t = tiles.get(Math.floor(k / 100000)); return t && t.lots[k % 100000]; }
// Evidence is an optional, tile-aligned overlay. The underlying lots remain selectable.
// Reviewed landmark treatments always apply. Assessed materials apply only while evidence is on.
const evidence = Pack.layer('evidence', 8);
function enrich(tile,sh,buildings){
  const out=new Map(); if(!sh||!tile.records)return out;
  for(const [i,[ssl,name,kind,color,material]] of Object.entries(tile.records.places)){
    const lot=tile.lots[buildings[i]?.[0]],s=sh[i];
    if(!s||s.gone||lot?.ssl!==ssl)continue;
    if(name||color)s.k=kind;
    if(name)lot.place=name;
    out.set(+i,{reviewed:color||null,material:Frontages.settings.records?material:null});
  }
  return out;
}
// Reading a tile is split into slices of a few milliseconds, so a drag never waits for one. A tile the view has left behind is dropped half way.
const STALE = new Error('stale'); let sliceAt = 0, lastMove = -1e9, moveFrom = 0, camSig = '', owed = false, farCity = null;
const nextTurn = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
const moving = () => !V.st && performance.now() - lastMove < 220;
// fresh: build the tile again with the current visual settings and swap it in place
// Where the time of each map square goes, in ms: files, reading them, building shapes, and time given back to the page between slices of work.
// draw is the first picture that holds it, including the hand-over to the graphics card as far as a page can see it.
const tileLog = [];
async function loadTile(ti, fresh, stale) {
  if (!fresh && tiles.has(ti)) return tiles.get(ti); if (loading.has(ti)) { if (!fresh) return loading.get(ti); await loading.get(ti).catch(() => {}); }
  const pr = (async () => { const t0_ = performance.now(), tm = { ti, fresh: !!fresh, files: 0, read: 0, build: 0, wait: 0 }; let t1_ = t0_; const lap = k => { const n = performance.now(); tm[k] += n - t1_; t1_ = n; };
    const [tx, ty] = city.tiles[ti], extra = evidence(tx, ty), shp = fetch(`shape/${tx}_${ty}.bin`).then(r => r.ok ? r.arrayBuffer() : null).then(b => b && Shape.read(b)).catch(() => null), res = await fetch(`tiles/${tx}_${ty}.json`); if (!res.ok) throw new Error('tile ' + res.status);
    lap('files'); const d = await res.json(); lap('read'); const sh = await shp, rc_ = await Look.roofs(tx + '_' + ty); lap('files'); const gx = tx * TS - X0, gy = ty * TS - Y0;
    const t = { ti, gx, gy, lots: [], grid: new Map(), used: performance.now(), grp: new T.Group() };
    const put = (r, what) => { let a = 1e9, b = -1e9, c = 1e9, e = -1e9; for (const p of r) { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c = Math.min(c, p[1]); e = Math.max(e, p[1]); } for (let i = Math.floor(a / CELL); i <= b / CELL; i++) for (let j = Math.floor(c / CELL); j <= e / CELL; j++) { const k = i + ',' + j; let q = t.grid.get(k); if (!q) t.grid.set(k, q = { l: [], b: [] }); q[what].push(what === 'l' ? t.lots.length : t.b.length); } };
    t.b = [];
    for (const l of d.l) { const r = undelta(l[12]); put(r, 'l'); const i = t.lots.length;
      t.lots.push({ k: key(ti, i), ssl: l[0], adr: l[1], zone: city.zones[l[2]], fl: l[3], gfa: l[4], homes: l[5], yr: l[6], use: city.uses[l[7]], hd: l[8] < 0 ? '' : city.hd[l[8]], pud: l[9] < 0 ? '' : city.pud[l[9]] || 'yes', h: l[10], sf: l[11], ring: r.map(p => [p[0] + gx, p[1] + gy]), codes: l[13], b: [], cover: 0 }); }
    const slice = async () => { if (performance.now() - sliceAt < (moving() ? 7 : 24)) return; lap('build'); await nextTurn(); lap('wait'); if (stale && stale()) throw STALE; sliceAt = performance.now(); }; sliceAt = performance.now();
    const zc = city.zones.map(z => hex(zoneColor(z))), B = builder();
    lap('build'); t.records=await extra; lap('files'); const facts=enrich(t,sh,d.b);
    const fronts=Frontages.index(t,d.b,sh,Q,tx*TS,ty*TS);
    delete t.records; await slice(); let nb_ = 0;
    for (const b of d.b) { if (!(++nb_ % 24)) await slice(); const rs = b.slice(3).map(undelta), w = WALL[b[2]], q = (b[0] * 7 + rs[0].length * 13 + b[1]) % w.length, h = b[1] / 10;
      put(rs[0], 'b'); const L = t.lots[b[0]]; if (L) { L.b.push(t.b.length); L.cover += Math.abs(rs.reduce((s, r) => s + Q.area(r), 0)); }
      const look = Facades.read(L?.adr), s = sh && sh[t.b.length];
      // porch-front rows were usually built as a set, so most of a row shares one brick; some have since been painted
      const row = s && s.porch && b[2] === 0 && L && (q % 5) ? BRICK[hash((L.adr || '').replace(/^\S+\s/, '').split('').reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, L.yr)) % BRICK.length] : null;
      const profile=fronts.get(t.b.length);
      // Same varied base color as before. The recorded material only overrides it where the two can't both be true.
      const seen = look.wall && h>=3.6 ? hex(look.wall) : null, fact = facts.get(t.b.length), sk = s && Stage.skin(tx + '_' + ty, t.b.length); if (sk != null) s.k = sk; const kind = s ? s.k : 0;
      const material = profile?.record?.wall || fact?.material || (Frontages.settings.records && !kind && Finish.CLASS[b[2]]) || null;
      const finish = !seen && profile?.color ? { color: profile.color, basis: profile.painted ? 'illustrative paint' : 'estimated finish' }
        : Finish.resolve({ base: s && s.col || row || w[Math.abs(q)], material, reviewed: fact?.reviewed, observed: seen, key: key(ti, t.b.length), mode: Frontages.settings.paint, small: !kind || kind === 9 });
      if (L && !(s && s.gone) && Math.abs(Q.area(rs[0])) > (L.wallArea || 0)) { L.wallArea = Math.abs(Q.area(rs[0])); L.material = material; L.finish = finish.basis; }
      const wc = finish.color, zq = L ? zc[city.zones.indexOf(L.zone)] : [200, 200, 200], v0_ = B.n, rg = s && s.gone ? [B.i.length, 0] : s && s.V ? Shape.add(B, s, wc, zq) : prism(B, rs.map(r => r.map(p => [p[0], -p[1]])), h, wc, zq, 0, s ? s.k : 0); t.b.push({ r: rs[0], h: s && s.gone ? 0 : s && s.V ? Math.max(s.top * .9, 2.5) : h, h0: h, rg, lot: b[0], off: false, col: wc, s, profile, rc: rc_ ? rc_(t.b.length) : 0 }); { const q = t.b[t.b.length - 1].rc; if (q) for (let v = v0_; v < B.n; v++) if (B.u[v] === -1) B.u[v] = -2 - q; } }
    await slice(); const ph = tex.load(`photo/${tx}_${ty}.jpg`, () => { bm.uniforms.hasMap.value = gm.uniforms.hasMap.value = 1; pl.visible = true; redraw(); }); ph.anisotropy = 4;
    const bm = bmat(3.2, 3.6, ph), gm = gmat(ph); bm.uniforms.hasMap.value = 0;
    const g = geo(B); g.boundingSphere = new T.Sphere(new T.Vector3(TS / 2, 20, -TS / 2), TS * .95); t.idx = g.index.array.slice(); t.mesh = new T.Mesh(g, bm);
    const pg = new T.PlaneGeometry(TS, TS); pg.rotateX(-Math.PI / 2); pg.translate(TS / 2, 0, -TS / 2); const pl = new T.Mesh(pg, gm); pl.visible = false;
    t.nearU = gm.uniforms.nr; t.mesh.layers.enable(1); if (N) N.changed(); t.ph = ph; t.pl = pl; t.grp.add(pl, t.mesh); t.grp.position.set(gx, 0, -gy); const old = tiles.get(ti); if (old) { t.lots.forEach((l, i) => l.adr = old.lots[i].adr); release(old); } scene.add(t.grp); tiles.set(ti, t); Stage.attach(t); hideOld(t); evict(ti); redraw(); lap('build'); for (const k of ['files', 'read', 'build', 'wait']) tm[k] = Math.round(tm[k]); tm.total = Math.round(performance.now() - t0_); tm.draw = null; tileLog.push(tm); if (tileLog.length > 300) tileLog.shift(); return t;
  })().finally(() => loading.delete(ti));
  loading.set(ti, pr); return pr;
}
const pins = new Set();   // tiles held in memory while a scenario is worked out
function evict(keep) {
  if (tiles.size <= MAXT) return; const f = focus(); const held = new Set(smp ? [] : [...sel].map(k => Math.floor(k / 100000))); held.add(keep); pins.forEach(k => held.add(k));
  const a = [...tiles.values()].filter(t => !held.has(t.ti)).sort((p, q) => far(q, f) - far(p, f));
  while (tiles.size > MAXT && a.length) { release(a.shift()); }
}
function release(t) { Stage.drop(t); tiles.delete(t.ti); if (N) N.dropTile(t); scene.remove(t.grp); if (t.zg) { t.zg.geometry.dispose(); t.zg.material.dispose(); } t.mesh.geometry.dispose(); t.mesh.material.dispose(); t.pl.geometry.dispose(); t.pl.material.dispose(); t.ph.dispose(); }
const far = (t, f) => Math.hypot(t.gx + TS / 2 - f[0], t.gy + TS / 2 - f[1]);
let failed = 0;
async function stream() {
  if (!city || loading.size > 1 || moving() && (loading.size || performance.now() - moveFrom < 1200)) return; const f = focus(), R = small ? 2000 : 3300;
  const w = city.tiles.map((t, i) => [Math.hypot(t[0] * TS - X0 + TS / 2 - f[0], t[1] * TS - Y0 + TS / 2 - f[1]), i]).filter(a => a[0] < R).sort((a, b) => a[0] - b[0]).slice(0, MAXT - 1);
  const n = w.find(a => !tiles.has(a[1]) && !loading.has(a[1])); if (!n || failed > 8) return;
  try { await loadTile(n[1], false, () => { const q = city.tiles[n[1]], g = focus(); return !pins.has(n[1]) && Math.hypot(q[0] * TS - X0 + TS / 2 - g[0], q[1] * TS - Y0 + TS / 2 - g[1]) > R + 1200; }); } catch (e) { if (e === STALE) return; failed++; if (failed === 3) tip('Part of the map did not load. Check your connection and reload the page.'); }
}

// ---------- camera ----------
const FOV = cam.fov; const V = { x: 0, y: 0, d: 900, yaw: -.35, pitch: .82, st: null }; let fly = null;
// A camera in flight looks ahead of itself; one standing in the street loads what is around it.
const focus = () => { const s = V.st; if (!s) return [V.x, V.y]; const h = s.eye || 0; if (h <= 12) return [s.x, s.y]; const k = Math.min(1, (h - 12) / 30) * Math.min(h * 3, h / Math.tan(Math.max(.1, -s.pitch))); return [s.x + Math.sin(s.yaw) * k, s.y + Math.cos(s.yaw) * k]; };
function place() {
  if (V.st) { const s = V.st, c = Math.cos(s.pitch), h = s.eye || 1.75; cam.fov = s.fov || FOV; cam.near = s.near || (h > 12 ? Math.max(1, h * .02) : .3); cam.position.set(s.x, h, -s.y); cam.lookAt(s.x + Math.sin(s.yaw) * c, h + Math.sin(s.pitch), -s.y - Math.cos(s.yaw) * c); U.fogD.value = h > 12 ? 5200 + h * 3 : 3500; }
  else { const c = Math.cos(V.pitch), s = Math.sin(V.pitch); cam.fov = FOV; cam.near = Math.max(1, V.d * .02); cam.position.set(V.x - Math.sin(V.yaw) * c * V.d, s * V.d, -V.y + Math.cos(V.yaw) * c * V.d); cam.lookAt(V.x, 0, -V.y); U.fogD.value = 5200 + V.d * 1.6; }
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
function go(to, ms = 700) { V.st = null; if (still) { Object.assign(V, to); fly = null; redraw(); return; } const a = {}; for (const k in to) a[k] = V[k]; if (to.yaw != null) a.yaw = to.yaw + ((a.yaw - to.yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; fly = { a, b: to, t: performance.now(), ms }; redraw(); }
const clampV = () => { V.pitch = Math.max(.12, Math.min(1.54, V.pitch)); V.d = Math.max(35, Math.min(16000, V.d)); };
const ray = new T.Raycaster();
function shoot(px, py) { const r = cv.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((px - r.left) / r.width * 2 - 1, 1 - (py - r.top) / r.height * 2), cam); return ray.ray; }
function ground(px, py) { const r = shoot(px, py), t = -r.origin.y / r.direction.y; return t > 0 && t < 30000 ? [r.origin.x + r.direction.x * t, -(r.origin.z + r.direction.z * t)] : null; }
function tileAt(x, y) { const tx = Math.floor((x + X0) / TS), ty = Math.floor((y + Y0) / TS); return tiles.get(city.at.get(tx + ',' + ty)); }
// Walk along the view ray until it meets a building or the ground.
function pick(px, py) {
  const r = shoot(px, py), o = r.origin, d = r.direction; if (d.y > .15) return null;
  let t = Math.max(0, o.y > 60 && d.y < 0 ? (60 - o.y) / d.y : 0); const end = d.y < -1e-4 ? -o.y / d.y : 1500, st = Math.max(.7, (Math.min(end, 4000) - t) / 1500);
  const at = (x, y, h) => { for (const T_ of near(x, y)) { const c = T_.grid.get(Math.floor((x - T_.gx) / CELL) + ',' + Math.floor((y - T_.gy) / CELL)); if (!c) continue; for (const i of c.b) { const b = T_.b[i]; if (!b.off && b.h > h && b.lot >= 0 && inRing(b.r, x - T_.gx, y - T_.gy)) return T_.lots[b.lot]; } } return null; };
  for (let n = 0; t < end && t < 5000 && n < 6000; t += st, n++) { const x = o.x + d.x * t, y = -(o.z + d.z * t), h = o.y + d.y * t; const s = newAt(x, y, h); if (s) return s; const L = at(x, y, h); if (L) return L; }
  if (end >= 5000 && d.y > -1e-4) return null; return lotAt(o.x + d.x * end, -(o.z + d.z * end));
}
const near = (x, y) => { const a = []; for (const t of tiles.values()) if (x > t.gx - 90 && x < t.gx + TS + 90 && y > t.gy - 90 && y < t.gy + TS + 90) a.push(t); return a; };
function lotAt(x, y) { let best = null; for (const t of near(x, y)) { const c = t.grid.get(Math.floor((x - t.gx) / CELL) + ',' + Math.floor((y - t.gy) / CELL)); if (c) for (const i of c.l) { const L = t.lots[i]; if (inRing(L.ring, x, y) && (!best || L.sf < best.sf)) best = L; } } return best; }
function newAt(x, y, h) { for (const s of sites.values()) { const r = s.res; if (!r || !r.fps || h > r.height / FT || x < s.bb[0] || x > s.bb[2] || y < s.bb[1] || y > s.bb[3]) continue; if (r.fps.some(p => p.reduce((c, q) => c !== inRing(q, x, y), false))) return lotOf(s.lots[0]) || null; } return null; }

// ---------- state: selection, zoning choices and what gets built ----------
// plans holds the zone you picked for each lot. sites holds the buildings that follow from it under the current scenario.
const plans = Plans.make();
const sel = new Set(), sites = new Map(), siteOf = new Map(), hist = []; let peek = false, adding = false, picking = false, curZone = '', skipped = null, groupsSel = null;
const SEG = n => (document.querySelector(`input[name=${n}]:checked`) || {}).value, built = () => SEG('built'), histStay = () => SEG('hist') !== 'go';
const opt = () => ({ iz: $('iz').checked, shops: $('shops').checked, perHome: Math.max(400, Math.min(3000, +$('per').value || 930)) });
const STAY = /^(Educational|Public Service|Embassy|Recreational|Museums|Special Purpose \(Mem|Medical|Health Care)/;
// Public parks, reservations, medians and streets: the same list Simple uses (simple/land.json). No design is ever worked out on them, whatever the
// other settings are. Ownership alone ('federal') is Simple's own cautious assumption and does not count here. If the list is missing, nothing is designed.
const NOT = { park: 'This is a mapped public park, so nothing is proposed here.', reserve: 'This is a mapped public reservation, so nothing is proposed here.', way: 'This is mapped street space (a median, island, sidewalk or roadway), so nothing is proposed here.', data: 'The list of parks and streets did not load, so nothing can be rezoned. Reload the page to try again.', split: 'A park or street runs between these lots, so they cannot be one site.' };
let landed = null; const landing = () => landed = landed || fetch('simple/land.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => { const L = d.layout, C = city.tiles; if (L.length !== C.length || L.some((l, i) => l[0] !== C[i][0] || l[1] !== C[i][1])) throw 0; SimpleEngine.place({ ts: TS, X0, Y0, tiles: C }); SimpleEngine.land(d); return d; });
const landV = () => SimpleEngine.landV, open_ = k => { const w = SimpleEngine.why(k); return !w || w === 'federal'; }, shut = k => open_(k) ? null : SimpleEngine.why(k), plot = l => SimpleEngine.site(l);
// Why this site may not be built, or null. A site saved before the list existed gets the outline that can be built on now.
function guard(s) {
  if (!landV()) return NOT.data; for (const k of s.lots) if (!open_(k)) return NOT[shut(k)]; if (s.safe === landV()) return null;
  if (s.lots.some(SimpleEngine.cut)) { if (s.court) return NOT.split; const L = s.lots.map(lotOf); if (L.some(l => !l)) return 'This part of the map is not loaded.'; const m = L.length > 1 ? merged(L) : mkSite(L, ''); if (!m) return merged.why || NOT.split; Object.assign(s, { ring: m.ring, codes: m.codes, area: m.area, bb: m.bb, front: undefined }); }
  s.safe = landV(); return null;
}
// Zoning choices kept from before are cleared on land that is now off limits.
const clean = () => { for (const p of plans.list()) { const bad = [...p.lots].filter(k => !open_(k)); if (bad.length) plans.clear(bad); } };
const zoneOf = s => s.zone === 'SAME' ? Q.lookup(s.from) : Q.Z[s.zone];
// One switch: where it is on, the Height Act and the zone's own height limit rise together.
function liftOf(s) {
  const w = $('hw').value, H = +$('hh').value; if (!w) return 0; if (w === 'all') return H; if (w === 'pick') return s.pick ? H : 0; if (w === 'dt') return /^D-/.test(s.from) ? H : 0;
  const x = (s.bb[0] + s.bb[2]) / 2 + X0, y = (s.bb[1] + s.bb[3]) / 2 + Y0; if (w === 'out') return inRing(city.lenfant, x, y) ? 0 : H; return city.metro.some(m => Math.hypot(m[0] - x, m[1] - y) < 805) ? H : 0;
}
// Courtyard blocks: a whole group of lots rebuilt as point-access buildings around one yard.
function runCourt(s) { const o = opt(), z = Q.Z[s.zone], f = Q.lookup(s.from); s.lift = liftOf(s); s.br = null; s.pc = null; s.res = Q.court(s.court.B, s.area, z, { ...o, shops: o.shops && f && f.nr && !f.pdr, lift: s.lift, from: f, unzoned: s.from === 'UNZONED' }); }
const top1 = a => { const c = {}; a.forEach(x => c[x] = (c[x] || 0) + 1); return Object.entries(c).sort((p, q) => q[1] - p[1])[0][0]; };
function rezoneCourt(L, zone, many, p) {
  const ok = [], b = built(); L = L.filter(l => open_(l.k)); if (!landV()) return; for (const l of L) { const ex = siteOf.get(l.k); if (ex != null) drop(ex); }
  for (const l of L) { let why = ''; if (many) { if (histStay() && l.fl & 3) why = 'hist'; else if (l.fl & 4 || STAY.test(l.use) || !l.use && l.zone === 'UNZONED') why = 'inst'; else if ($('keepb').checked && l.gfa > 1.8 * l.sf && l.gfa > 6000) why = 'dense'; } if (why) skipped[why] = (skipped[why] || 0) + 1; else ok.push(l); }
  if (!ok.length) return; const S = new Set(ok.map(l => l.k)), bx = ok.reduce((q, l) => { const c = bbox(l.ring); return [Math.min(q[0], c[0]), Math.min(q[1], c[1]), Math.max(q[2], c[2]), Math.max(q[3], c[3])]; }, [1e9, 1e9, -1e9, -1e9]), keep = [];
  for (const t of tiles.values()) for (const l of t.lots) { if (S.has(l.k)) continue; const p = l.ring[0]; if (p[0] > bx[0] - 150 && p[0] < bx[2] + 150 && p[1] > bx[1] - 150 && p[1] < bx[3] + 150) keep.push(l.ring); }
  for (const l of ok) if (plot(l) !== l) keep.push(...Q.diff([l.ring], [plot(l).ring]).filter(r => Q.area(r) > 1));   // the park or street part of a lot is never bridged
  const P = Q.blocks(ok.map(l => ({ k: l.k, ring: plot(l).ring, codes: plot(l).codes })), keep); let used = 0; skipped.blocks = 0; skipped.blds = 0;
  for (const q of P) {
    let B = q.B, ks = q.lots, pads = [q.ring], land = Q.area(q.ring); const F = top1(ks.length ? ks.map(k => lotOf(k).zone) : [ok[0].zone]);
    if (b !== 'all' && many) { const fz = Q.lookup(F), house = fz && (fz.per || fz.ra1), one = B.map(x => { const r = Q.court([x], x.a, Q.Z[zone], { ...opt(), shops: false, from: fz }), w = x.lots.map(lotOf); return { x, g: r.gfa, h: r.homes, eg: w.reduce((s, l) => s + l.gfa, 0), eh: w.reduce((s, l) => s + l.homes, 0) }; }).filter(o => o.x.lots.length).sort((m, n) => m.eg / m.g - n.eg / n.g); const want = PACE[b] * ks.length; let add = 0; if (house) skipped.exp += want;
      B = one.filter(o => { if (!house) return o.eg < SOFT[b] * o.g; const n = o.h - o.eh; if (n <= 0 || add + n / 2 > want) return false; add += n; return true; }).map(o => o.x); skipped.pace += one.length - B.length; if (!B.length) continue; ks = [...new Set(B.flatMap(x => x.lots))]; pads = ks.map(k => plot(lotOf(k)).ring); land = pads.reduce((s, r) => s + Q.area(r), 0); }
    const W = ks.map(lotOf).filter(Boolean); if (!W.length) continue; const s = mkSite(W, zone); Object.assign(s, { from: F, ring: q.ring, codes: q.codes, bb: bbox(q.ring), area: land, merged: true, pick: W.some(l => p.picks.has(l.k)), ...(p.looks.get(W[0].k) || {}), court: { B, pads, E: q.E } }); runCourt(s); setSite(s); used += W.length; skipped.blocks++; skipped.blds += B.length;
  }
  skipped.street = ok.length - used - (b === 'all' ? 0 : 1e9) > 0 ? ok.length - used : 0; if (!P.length) tip('No street frontage wide enough for a courtyard building here. Select more lots on the block.');
}
function run(s) { const no = guard(s); if (no) { s.res = { error: no, land: 1 }; return; } if (s.court) { runCourt(s); return; } const o = opt(), z = zoneOf(s); if (!z) { s.res = { error: 'This zone is not modeled, so pick a new zone for it.' }; return; } if (z.six && s.front == null) s.front = frontOf(s); s.lift = liftOf(s); s.pc = undefined; s.res = Q.design(s, z, { ...o, lift: s.lift, from: s.from ? Q.lookup(s.from) : null, unzoned: s.from === 'UNZONED', map: s.zone !== 'SAME' && s.from !== s.zone }); if (s.res.fps) s.res.name = z.name || z.k; if (s.res.error && s.lots.some(SimpleEngine.cut)) s.res.error += ' Only the part outside the mapped park or street was used.'; }
// How far back today's building sits, so new ones keep the block's line where they can.
function frontOf(s) { const f = Q.frame(s.ring, s.codes); if (!f) return null; let v = 1e9; for (const k of s.lots) { const t = tiles.get(Math.floor(k / 100000)), l = lotOf(k); if (!l) continue; for (const i of l.b) { const b = t.b[i]; if (Math.abs(Q.area(b.r)) < 28) continue; for (const p of b.r) v = Math.min(v, (p[0] + t.gx - f.o[0]) * f.n[0] + (p[1] + t.gy - f.o[1]) * f.n[1]); } } return v < 1e8 ? Math.max(0, v) : null; }
function byRight(s) { if (guard(s)) return null; if (s.court) { if (!s.br) { const R = s.lots.map(lotOf).filter(Boolean).map(l => { const r = byRight(mkSite([l], '')); return r && !r.error ? { ...r, a: r.cover * Q.area(l.ring) } : { homes: l.homes, izHomes: 0, gfa: l.gfa, height: l.h, a: l.cover, floors: 0 }; }); const S = k => R.reduce((q, r) => q + (r[k] || 0), 0); s.br = { homes: S('homes'), izHomes: S('izHomes'), gfa: S('gfa'), height: Math.max(...R.map(r => r.height)), floors: Math.max(...R.map(r => r.floors)), cover: S('a') / s.area }; } return s.br; }  const z = s.from && Q.lookup(s.from); return z && !z.open ? Q.design(s, z, { ...opt(), from: z, map: false }) : null; }
const bbox = r => r.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [1e9, 1e9, -1e9, -1e9]);
function mkSite(L, zone) { const q = plot(L[0]); return { lots: L.map(l => l.k), zone, from: L[0].zone, ring: q.ring, codes: q.codes, area: Q.area(q.ring), bb: bbox(q.ring), safe: landV(), was: { gfa: L.reduce((s, l) => s + l.gfa, 0), homes: L.reduce((s, l) => s + l.homes, 0) } }; }
function merged(L) {
  merged.why = ''; if (!landV()) { merged.why = NOT.data; return null; } const bad = L.find(l => !open_(l.k)); if (bad) { merged.why = `${/\d/.test(bad.adr || '') ? name(bad) : 'One of these lots'} is ${{ park: 'a mapped public park', reserve: 'a mapped public reservation', way: 'mapped street space' }[shut(bad.k)]}, so it cannot be part of a combined site.`; return null; }
  const all = L; L = L.map(plot);
  const P = Q.offset(Q.union(Q.offset(L.map(l => l.ring), .35)), -.35).filter(r => Q.area(r) > 0); if (P.length !== 1) { if (all.some((l, i) => l !== L[i])) merged.why = NOT.split; return null; }
  const ring = P[0].filter((p, i, a) => { const q = a[(i + 1) % a.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > .3; });
  const E = []; for (const l of L) l.ring.forEach((a, i) => { const b = l.ring[(i + 1) % l.ring.length], n = Math.hypot(b[0] - a[0], b[1] - a[1]); if (n > .5) E.push({ a, b, n, c: l.codes[i] }); });
  const codes = ring.map((a, i) => { const b = ring[(i + 1) % ring.length], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], tl = Math.hypot(b[0] - a[0], b[1] - a[1]); let best = 1.2, c = 0; for (const e of E) { const ux = (e.b[0] - e.a[0]) / e.n, uy = (e.b[1] - e.a[1]) / e.n, k = Math.max(0, Math.min(e.n, (m[0] - e.a[0]) * ux + (m[1] - e.a[1]) * uy)), d = Math.hypot(m[0] - e.a[0] - ux * k, m[1] - e.a[1] - uy * k); if (Math.abs(ux * (b[0] - a[0]) + uy * (b[1] - a[1])) / tl > .9 && d < best) { best = d; c = e.c; } } return c; });
  const big = L.slice().sort((a, b) => b.sf - a.sf)[0], s = mkSite([all.find(l => l.k === big.k)], ''); s.lots = L.map(l => l.k); s.ring = ring; s.codes = codes; s.area = Q.area(ring); s.bb = bbox(ring); s.was = { gfa: L.reduce((q, l) => q + l.gfa, 0), homes: L.reduce((q, l) => q + l.homes, 0) }; s.merged = true; return s;
}
const save = () => { hist.push({ sites: [...sites.values()].map(s => ({ ...s })), plans: plans.snapshot() }); if (hist.length > 40) hist.shift(); };
function drop(id) { const s = sites.get(id); if (!s) return; s.lots.forEach(k => siteOf.delete(k)); sites.delete(id); }
function setSite(s) { s.lots.forEach(k => { const o = siteOf.get(k); if (o != null) drop(o); }); const id = s.lots[0]; sites.set(id, s); s.lots.forEach(k => siteOf.set(k, id)); }
const chosen = () => [...sel].map(lotOf).filter(Boolean);

// Pace of building on house lots, in added homes per lot over ten years.
// Aggressive: DC Policy Center's estimate of 4,500 homes in ten years, over the city's 53,938 single-family lots. Moderate: Portland's inner-neighborhood rate, about 3.5 homes per 1,000 lots a year.
const PACE = { agg: 4500 / 53938, mod: .035 }, SOFT = { agg: .35, mod: .2 };
// A zoning action by the user. It records the choice, then works out what the scenario builds.
function rezone(zone) {
  let L = chosen(); if (!L.length) return; if (zone) { if (!landV()) { tip(NOT.data); return; } const bad = L.filter(l => !open_(l.k)); if (bad.length === L.length) { tip(L.length > 1 ? 'All of these lots are mapped parks or street space, so nothing is proposed here.' : NOT[shut(bad[0].k)]); panel(); return; } if (!groupsSel) L = L.filter(l => open_(l.k)); }
  const site = zone && groupsSel && !(Q.Z[zone] && Q.Z[zone].court) ? groupsSel : null;
  if (site) { const s = { ...site, zone }; run(s); if (s.res.error) { tip(s.res.error); return; } } else if (zone && Q.Z[zone] && Q.Z[zone].court) groupsSel = null;
  save(); curZone = zone; const keys = site ? site.lots : L.map(l => l.k);
  if (!zone) { plans.clear(keys); for (const l of L) { const i = siteOf.get(l.k); if (i != null) drop(i); } after(); return; }
  const p = plans.assign(keys, zone, site ? { site: { ...site } } : {}); if ($('hw').value === 'pick') p.picks = new Set(keys); build(p, true); after();
}
// Works out the buildings for one zoning action under the current scenario and options.
function build(p, loud) {
  const zone = p.zone, L = [...p.lots].map(lotOf).filter(Boolean), many = p.area, done = new Set(), b = built(), cand = []; skipped = p.skipped = { hist: 0, inst: 0, big: 0, street: 0, pace: 0, exp: 0 };
  const pick = l => p.picks.has(l.k), styled = l => p.looks.get(l.k) || {}; if (!L.length) return;
  if (Q.Z[zone] && Q.Z[zone].court) { rezoneCourt(L, zone, many, p); return; }
  if (p.site) { const s = { ...p.site, zone, pick: pick(L[0]), ...styled(L[0]) }; run(s); if (s.res.error) { const i = siteOf.get(L[0].k); if (i != null) drop(i); } else setSite(s); return; }
  for (const l of L) {
    const ex = sites.get(siteOf.get(l.k)); if (ex && done.has(ex)) continue; if (!open_(l.k)) { if (ex) drop(siteOf.get(l.k)); continue; }
    if (ex && ex.court) drop(siteOf.get(l.k)); const s = ex && ex.merged && !ex.court ? { ...ex, zone, pick: pick(l) } : { ...mkSite([l], zone), pick: pick(l), ...styled(l) }; run(s); done.add(s);
    if (many && !s.merged) {
      let why = ''; if (histStay() && l.fl & 3) why = 'hist'; else if (l.fl & 4 || STAY.test(l.use) || !l.use && l.zone === 'UNZONED') why = 'inst'; else if (s.res.error || !(s.res.gfa > 0)) why = 'street'; else if ($('keepb').checked && l.gfa > .6 * s.res.gfa && !(zoneOf(s) || {}).six) why = 'big'; else if ((zoneOf(s) || {}).six && l.homes >= s.res.homes) why = 'big';
      if (ex) drop(siteOf.get(l.k)); if (why) { skipped[why]++; continue; }
      if (b === 'all') setSite(s); else cand.push([s, l]);
    } else if (s.res.error) { if (ex) drop(siteOf.get(l.k)); skipped.street++; if (loud) tip(s.res.error); continue; } else setSite(s);
  }
  if (cand.length) {
    const house = cand.filter(([s]) => { const z = zoneOf(s); return z.six || z.per || z.ra1; }), big = cand.filter(c => !house.includes(c));
    house.sort((p, q) => q[0].res.gfa / Math.max(400, q[1].gfa) - p[0].res.gfa / Math.max(400, p[1].gfa)); const want = PACE[b] * house.length; skipped.exp = want; let add = 0;
    for (const [s, l] of house) { const g = Math.max(1, s.res.homes - l.homes); if (add + g / 2 <= want) { setSite(s); add += g; } else skipped.pace++; }
    for (const [s, l] of big) { if (l.gfa < SOFT[b] * s.res.gfa) setSite(s); else skipped.pace++; }
  }
}
// A scenario or option changed. Every zoning choice stays as it is; only the buildings are worked out again.
let pass = 0;
function reapply() {
  const n = ++pass, wait = [], redo = new Set(); for (const p of plans.list()) if ([...p.lots].every(lotOf)) { [...p.lots].forEach(k => redo.add(k)); } else wait.push(p);
  for (const s of sites.values()) if (!s.lots.some(k => redo.has(k))) { s.pc = undefined; run(s); if (s.res && s.res.land) drop(s.lots[0]); }
  for (const p of plans.list()) if (!wait.includes(p)) build(p); after(); if (wait.length) catchUp(wait, n);
}
// Choices made in parts of the city that have since been unloaded are fetched and brought up to date one by one.
async function catchUp(list, n) {
  for (const p of list) {
    const T_ = [...new Set([...p.lots].map(k => Math.floor(k / 100000)))]; T_.forEach(t => pins.add(t));
    try { for (const t of T_) await loadTile(t); if (n !== pass) return; if (p.lots.size && [...p.lots].every(lotOf)) { build(p); after(); } } catch (e) { tip('Part of your rezoned area did not load, so it still shows the last scenario.'); } finally { T_.forEach(t => pins.delete(t)); }
  }
}
function after() { for (const t of tiles.values()) hideOld(t); if (farCity) farCity.sync(); Look.equip(); buildNew(); Stage.sync(); rebuild(); panel(); snap(); redraw(); }

// ---------- drawing the changes ----------
function hideOld(t) {
  const ix = t.mesh.geometry.index; let ch = false;
  const dc = new Set(); for (const b of t.b) { const rz = !peek && b.lot >= 0 && siteOf.has(key(t.ti, b.lot)), off = rz || !!b.det || !!b.up, cl = rz || !!b.up; if (b.det && b.doff !== cl) { b.doff = cl; const g = b.dc.m.geometry.index; if (cl) g.array.fill(0, b.ds, b.ds + b.dn); else g.array.set(b.dc.idx.subarray(b.ds, b.ds + b.dn), b.ds); dc.add(g); } if (off === b.off) continue; b.off = off; ch = true; const [s, n] = b.rg; if (off) ix.array.fill(0, s, s + n); else ix.array.set(t.idx.subarray(s, s + n), s); }
  dc.forEach(g => g.needsUpdate = true); if (ch) ix.needsUpdate = true; if ((ch || dc.size) && N) N.changed();
}
const ov = new T.Group(), nb = new T.Group(); scene.add(ov, nb); let kitM = null, builtAt = [0, 0], partial = false; const padM = gmat(null, '#d9d4c8');
const flat = P => P.map(p => [p[0], -p[1]]);
function clearOv() { for (const m of ov.children) m.geometry.dispose(); ov.clear(); }
const hash = k => { let h = k ^ 0x9e3779b9; h = Math.imul(h ^ h >>> 16, 0x45d9f3b); h = Math.imul(h ^ h >>> 16, 0x45d9f3b); return (h ^ h >>> 16) >>> 0; };
const mats = {}, HOUSEY = ['twin', 'porch', 'villa', 'eave', 'corner', 'porch', 'fold', 'villa', 'shelf'], ROWY = ['row', 'bay', 'recess', 'bay', 'shelf', 'stone', 'fold'], TALL = ['twinw', 'avenue', 'avenue', 'wave'], MIDR = ['avenue', 'twinw', 'avenue', 'grid'];
// Rowhouse lots, one rule for the whole city (designs/lotfill.js): the houses stand side by side, fill the lot and touch. It moves the pieces after the engine has decided
// homes and floor area, so no count changes. Its files are asked for the first time such a lot is drawn; until they are here, or if they never come, the older fronts stay.
const ROWS = ['RF-1', 'RF-4', 'RF-5', 'R-3', 'R-2'], rows = { on: false, asked: false, mat: null, wait: false };
function askRows() {
  if (rows.asked || !self.Examples || !Examples.get) return; rows.asked = rows.wait = true; const go = () => { if (rows.wait) { rows.wait = false; redraw(); } }; setTimeout(go, 8000);   // Simple holds its new buildings back this long at most, so the older fronts do not flash by first
  Examples.get(['materials', 'kit', 'host', 'common', 'v-common', 'landscape', 'v-small', 'v01', 'v02', 'v03', 'v04', 'v05', 'v-large', 'v06', 'v07', 'v08', 'v09', 'v10', 'families', 'rowhouse', 'lotfill']).then(() => { rows.mat = Kit9Material(U, true); rows.on = true; go(); for (const s of sites.values()) if (!s.calm) s.pc = undefined; buildNew(); rebuild(); redraw(); }).catch(e => { go(); console.warn('Rowhouse fronts', e); setTimeout(() => rows.asked = false, 20000); });
}
// Five of the Round 9A.1 buildings, across the city. Each was drawn for one lot, so a design is used only where the floors match, the height is close and the width is within 20%
// of that lot's, with enough depth and front yard; its drawing is then stretched or narrowed to fit. Simple only, and not on phones. Everywhere else the older fronts stay. A picture only: no count changes. The five apartment
// designs (V06 to V10) were drawn for wide lots that the scenarios almost never produce, so they stay at the worked examples.
// at: width drawn for. n: floors. H: height range, m. d: shallowest. sides: how many must be open (0 = at most one). v: least front yard, m.
const FIVE = [
  { ids: ['V01', 'V02', 'V03'], at: 10.4, n: 3, H: [10, 11.6], d: 16, sides: 2, v: 2.5 },
  { ids: ['V04', 'V05'], at: 6.8, n: 4, H: [11, 13], d: 12, sides: 0, v: 0 }];
const COLORS = { V01: 4, V02: 2, V03: 2, V04: 2, V05: 2 };   // the approved materials, as offered in the examples
function five(s, p, h) {
  if (!p || small || p.q.rh || s.court || s.style || s.rh || self.Examples && Examples.on) return null; const H = s.res.height / FT, { w, d, v, gl, gr } = p.q, open = (gl ? 1 : 0) + (gr ? 1 : 0);
  for (const T of FIVE) {
    const k = w / T.at; if (p.n !== T.n || H < T.H[0] || H > T.H[1] || d < T.d || k < .8 || k > 1.2 || (T.sides ? open < T.sides : open > 1) || v < T.v) continue;
    if (!rows.on) { askRows(); return null; } const st = T.ids[h % T.ids.length]; const l = lotOf(s.lots[0]); return { st, h, col: hash(h + 11) % COLORS[st], p, sx: k, no: String(parseInt(l && l.adr) || '') };   // the door carries this lot's own number, not the example's
  }
  return null;
}
// The adaptable families (designs/families.js): every other apartment or mixed-use building, laid out by rule on the outline the engine gives. Simple and Advanced; phones get the lighter level.
// The choice goes by what the building is (shops, floors, street frontage, corner), then by the lot, so it is the same whatever scale is picked. A picture only: no count changes.
const FAMCOL = { F06: 2, F07: 2, F08: 3, F09: 2, F10: 3, F11: 2 };
function family(s) {
  const r = s.res; if (!r || !r.fps || s.style || s.rh || r.fps.some(g => g.length > 1) || self.Examples && Examples.on || r.floors < 3 || !(r.shopSf > 0 || (r.homes || r.units || 0) >= 5)) return null;
  let F = 0, sides = 0; s.ring.forEach((a, i) => { const b = s.ring[(i + 1) % s.ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s.codes[i] >= 10 && L > 3) { F = Math.max(F, L); sides++; } }); if (F < 6) return null;   // no usable street face: the older fronts stay
  const shop = r.shopSf > 0, n = r.floors, L = F < 10 ? ['F11'] : n >= 7 ? ['F10', 'F10', 'F09'] : shop ? (F < 19 ? ['F11', 'F08', 'F10', 'F09'] : sides > 1 ? ['F08', 'F10', 'F08', 'F09'] : ['F08', 'F09', 'F10']) : n === 6 ? ['F06', 'F07', 'F09', 'F10'] : ['F06', 'F07', 'F06', 'F07', 'F09'];
  if (!rows.on) { askRows(); return null; } const h = hash(s.lots[0] * 31 + 5), st = L[h % L.length]; return { st, h, col: hash(h + 11) % FAMCOL[st], p: null };
}
// These fronts need a few more materials than the map's own. Everything else looks the same in either.
const rowMat = () => { if (rows.on && rows.mat && kitM !== rows.mat && !(self.Examples && Examples.on)) kitM = rows.mat; };
function rowed(s) {
  const z = s.zone === 'SAME' ? s.from : s.zone; if (!ROWS.includes(z) || s.court || s.style || s.rh || s.lots.length > 1 || s.res.shopSf || !s.res.fps || self.Examples && Examples.on) return null; if (!rows.on) { askRows(); return null; }
  const l = lotOf(s.lots[0]), q = LotFill.pieces(Q, s, z, frontOf(s), parseInt(l && l.adr) || 0); if (!q) return null; s.res = { ...s.res, fps: q.fps, fps0: s.res.fps }; return q.pc;
}
// Pieces of a site that suit a small-building design: near-rectangular, up to 4 floors, house-width.
function pieces(s) {
  if (s.res.fps0) s.res = { ...s.res, fps: s.res.fps0, fps0: null }; const own = rowed(s); if (own) return own;
  const r = s.res, f = r.frame; if (r.rect) return [{ fr: f, q: r.rect, n: r.floors }]; if (r.shopSf || r.floors > 4 || r.z && r.z.pdr) return null; const out = [];
  for (const p of r.fps) { if (p.length !== 1) return null; const U = p[0].map(a => [(a[0] - f.o[0]) * f.t[0] + (a[1] - f.o[1]) * f.t[1], (a[0] - f.o[0]) * f.n[0] + (a[1] - f.o[1]) * f.n[1]]), u0 = Math.min(...U.map(a => a[0])), u1 = Math.max(...U.map(a => a[0])), v0 = Math.min(...U.map(a => a[1])), v1 = Math.max(...U.map(a => a[1])), w = u1 - u0, d = v1 - v0; if (w < 3.8 || w > 15 || d < 5 || d > 30 || Q.area(p[0]) < .9 * w * d) return null;
    const flip = r.lots > 1 && (v0 + v1) / 2 > (f.v0 + f.v1) / 2 && v0 - f.v0 > d * .8; const gl = r.fps.length === 1 ? u0 - f.u0 > .7 : false, gr = r.fps.length === 1 ? f.u1 - u1 > .7 : false;
    if (flip) { const o = [f.o[0] + f.t[0] * u1 + f.n[0] * v1, f.o[1] + f.t[1] * u1 + f.n[1] * v1]; out.push({ fr: { o, t: [-f.t[0], -f.t[1]], n: [-f.n[0], -f.n[1]], v0: v1 - f.v1, v1: d + 6 }, q: { u: 0, w, v: 0, d, gl, gr }, n: r.floors }); } else out.push({ fr: f, q: { u: u0, w, v: v0, d, gl, gr }, n: r.floors }); }
  return out.length ? out : null;
}
// Simple mode: masonry first, a small range of quiet colors, and the same choice for a lot whatever scale is picked.
function calmLook(s, i) {
  const h = hash(s.lots[0] * 31 + i * 977), P = s.pc === undefined ? (s.pc = pieces(s)) : s.pc, p = P && P[i % P.length], n = hash(h + 7) % 10, pick = L => L[hash(h) % L.length], red = [0, 1, 2, 4, 1, 3, 5, 0, 2, 3];
  if (p && p.q.rh && p.q.rh.city) return { st: 'RH', h, col: 0, p }; const own = self.Examples && Examples.front(s); if (own) return { st: own[0], h, col: own[1], p };   // the four curated examples, only while one is shown
  const t = five(s, p, h); if (t) return t; const fm = family(s); if (fm) return fm;
  const f8 = front8(p, P, n, pick, h); if (f8) return { st: f8, h, col: hash(h + 5) % Kit.PAL[f8].length, p };
  if (p) { const w = p.q.w; if (w > 8.2 && p.n === 3 && n < 4 && P.length < 3) return { st: pick(['lean', 'eave', 'corner']), h, col: hash(h + 3) % 2, p }; if (w <= 8.2 && n > 4) return { st: 'row', h, col: pick([0, 0, 3, 12, 14, 6]), p }; return { st: 'infill', h, col: pick(red), p }; }
  if (n < 8 || s.res.shopSf > 0) return { st: 'mason', h, col: pick(red), p }; if (n < 9) return { st: 'grid', h, col: pick([0, 1, 3]), p }; return { st: 'twinw', h, col: pick([0, 2]), p };
}
// Round 8: which of the new fronts suits this piece, by width, floors, side yards and room in front; null keeps an earlier design.
function fits8(st, p) { const { w, v, gl, gr } = p.q, free = gl || gr, n = p.n; return st === 'porch' ? w > 8.2 && w < 13.5 && free && n <= 3 && n > 1 && v > 3.6 : st === 'villa' ? w > 8.2 && w < 15 && free && n <= 3 && n > 1 && v > 2.7 : st === 'bay' ? w > 4.9 && w < 13 && n > 1 : st === 'recess' ? w > 4.4 && w < 12 && n > 1 : st === 'stone' ? w > 5.8 && w < 10.6 && n > 2 : true; }
function front8(p, P, n, pick, h) {
  if (!p) return h % 10 < 7 ? 'avenue' : null; if (n === 9) return null; const free = (p.q.gl || p.q.gr) && p.q.w > 8.2 && p.n <= 3, L = (free ? ['porch', 'villa', 'porch', 'villa', 'porch'] : ['bay', 'recess', 'bay', 'stone', 'bay', 'recess', 'bay']), st = pick(L); return fits8(st, p) ? st : L.find(q => fits8(q, p)) || null;
}
function look(s, i = 0) {
  if (s.calm) return calmLook(s, i);
  if (s.court) { const h = hash(s.lots[0] * 31 + i * 977), st = Kit.COURT.includes(s.style) ? s.style : ['haus', 'haus', 'haus', 'grid', 'haus', 'twinw'][h % 6]; return { st, h, col: s.col != null ? s.col : hash(h) % Kit.PAL[st].length, p: null }; }
  const h = hash(s.lots[0] * 31 + i * 977), P = s.pc === undefined ? (s.pc = pieces(s)) : s.pc, p = P && P[i % P.length]; if (p && p.q.rh) return { st: 'RH', h, col: 0, p }; let st = s.style;
  if (!st) { const fm = family(s); if (fm) return s.col != null ? { ...fm, col: s.col } : fm; } else if (FAMCOL[st] && rows.on && s.res.fps) return { st, h, col: s.col != null ? s.col : hash(h) % FAMCOL[st], p: null };
  if (p) { const ok = q => Kit.SMALL.includes(q) && (p.q.w > 8.2 || ['row', 'fold', 'shelf', 'bay', 'recess', 'stone'].includes(q) || p.q.w > 6.5 && q === 'lean') && fits8(q, p) && (p.n === 3 || !['lean', 'twin', 'eave'].includes(q)); if (!ok(st)) { const pool = (/^R-[12]/.test(s.from) && P.length < 3 && s.res.frame.u1 - s.res.frame.u0 > 9 ? HOUSEY : ROWY).filter(ok); st = pool[h % pool.length] || 'row'; } }
  else if (!Kit.BIG.includes(st)) { const pool = s.res.floors >= 7 ? TALL : MIDR; st = pool[h % pool.length]; }
  return { st, h, col: s.col != null ? s.col : hash(h) % Kit.PAL[st].length, p };
}
function edges(s) { const E = s.ring.map((a, i) => { const b = s.ring[(i + 1) % s.ring.length], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { a, n, t: [(b[0] - a[0]) / n, (b[1] - a[1]) / n], c: s.codes[i] }; }); return (x, y, tx, ty) => { let best = 9, k = 'other'; for (const e of E) { if (Math.abs(tx * e.t[0] + ty * e.t[1]) < .9) continue; const d = Math.abs((x - e.a[0]) * -e.t[1] + (y - e.a[1]) * e.t[0]), q = (x - e.a[0]) * e.t[0] + (y - e.a[1]) * e.t[1]; if (q < -2 || q > e.n + 2) continue; if (d < best) { best = d; k = e.c >= 10 ? 'street' : e.c === 0 && d < .7 ? 'party' : 'other'; } } return k; }; }
function drawCourt(B, s) {
  const { pads, E } = s.court, D = s.res.blds, bb = D.map(b => bbox(b.fp)), hit = (x, y, no) => D.some((b, i) => i !== no && x > bb[i][0] && x < bb[i][2] && y > bb[i][1] && y < bb[i][3] && inRing(b.fp, x, y));
  const street = (x, y, tx, ty) => E.some(e => Math.abs(tx * e.t[0] + ty * e.t[1]) > .93 && Math.abs((x - e.a[0]) * -e.t[1] + (y - e.a[1]) * e.t[0]) < 2.2 && (q => q > -4 && q < e.n + 4)((x - e.a[0]) * e.t[0] + (y - e.a[1]) * e.t[1]));
  s.doors = []; D.forEach((b, i) => { const k = look(s, i), kind = (x, y, tx, ty) => hit(x + ty * .5, y - tx * .5, i) ? 'party' : street(x, y, tx, ty) ? 'street' : pads.some(r => inRing(r, x + ty * .6, y - tx * .6)) ? 'other' : 'party'; s.doors.push(...Kit.big(B, [[b.fp]], b.h / FT, b.n, b.g / FT, k.st, k.col, kind, s.res.shopSf > 0)); });
  let yard = Q.diff(pads.length > 1 ? Q.union(pads) : pads, D.map(b => b.fp)); Kit.slab(B, groups(yard), .1, Kit.C.grass, Kit.M.leaf); let seed = hash(s.lots[0]); const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const a = Q.offset(yard, -3), c = Q.offset(a, -1.5); if (a.length) Kit.slab(B, groups(Q.diff(a, c)), .16, Kit.C.pave, 0);
  const pts = []; for (const r of c) { const q = bbox(r), n = Math.min(60, Math.abs(Q.area(r)) / 95); if (Q.area(r) < 40) continue; for (let i = 0, g = 0; i < n && g < 400; g++) { const x = q[0] + R() * (q[2] - q[0]), y = q[1] + R() * (q[3] - q[1]); if (!Q.inPoly(c, x, y) || pts.some(p => Math.hypot(p[0] - x, p[1] - y) < 5.5)) continue; pts.push([x, y]); i++; } } Kit.grove(B, pts, seed % 97);
}
// One new building with its real front, its yard and its doors.
function drawSite(B, G, s, zc) {
  const r = s.res; B.bare = !!(self.Examples && Examples.front(s)); B.calm = !!s.calm; B.zc = zc; B.fine = Stage.fineSet.has(s.lots[0]); B.front7 = !!self.Street && Street.layer.yardOf(s); if (s.court) drawCourt(B, s); else if (s.pc && !(look(s).st[0] === 'F' && FAMCOL[look(s).st])) { const lone = !r.rect && s.pc.length === 1 && Stage.get('depth').on; s.pc.forEach((p, i) => { const k = look(s, i); B.sx = k.sx; B.no = k.no; const bare = B.bare; if (k.sx) B.bare = true; const D = Kit.small(B, p.fr, p.q, k.st, k.col, k.h, { n: p.n, H: r.height / FT, homes: r.homes || r.units || 0 }), F = p.fr; (i ? s.doors : s.doors = []).push([F.o[0] + F.t[0] * (p.q.u + D) + F.n[0] * (p.q.v - B.reach), F.o[1] + F.t[1] * (p.q.u + D) + F.n[1] * (p.q.v - B.reach)]); if (!i) s.out = Object.entries(B.out).filter(e => e[1]).map(([k, q]) => [k, ...[q[0], q[1]].map(x => [F.o[0] + F.t[0] * (p.q.u + x) + F.n[0] * (p.q.v - q[2]), F.o[1] + F.t[1] * (p.q.u + x) + F.n[1] * (p.q.v - q[2])])]); const y0 = B.n; if (r.rect || lone) Kit.yard(B, s.ring, p.fr, p.q, k.h, D, r.rect ? s.codes.map(c => c >= 10) : null, !r.rect); if (B.n > y0) (B.flat = B.flat || []).push([y0, B.n]); B.sx = 0; B.no = undefined; B.bare = bare; }); if (!r.rect && !lone) prism(G, [flat(s.ring)], .1, [0, 0, 0], [0, 0, 0]); }
      else { const kind = edges(s); s.doors = []; s.out = null; r.fps.forEach((p, i) => { const k = look(s, i); s.doors.push(...Kit.big(B, groups(p), r.height / FT, r.floors, r.ground / FT, k.st, k.col, kind, r.shopSf > 0, r.frame && r.frame.n)); }); prism(G, [flat(s.ring)], .1, [0, 0, 0], [0, 0, 0]); }
}
let stale = false, newTrees = [];   // changed while Before was held: built when it is let go
function buildNew() {
  if (smp) { smp.redo(); return; }
  if (peek) { stale = true; nb.visible = false; if (N) N.yardTrees([]); return; } stale = false; nb.visible = true; newTrees = [];
  for (const m of nb.children) m.geometry.dispose(); nb.clear(); partial = false; const f = focus(); builtAt = f.slice(); if (N) { N.yardTrees([]); N.changed(); } if (peek || !sites.size) return; Stage.fine(sites, f, V.st ? !(V.st.eye > 260) : V.d < 420);
  rowMat(); kitM = kitM || Kit.material(U); const B = Kit.buffer(), G = builder(), by = {}, max = small ? 1.6e6 : 5e6;
  const L = [...sites.values()].filter(s => s.res && s.res.fps).map(s => [Math.hypot((s.bb[0] + s.bb[2]) / 2 - f[0], (s.bb[1] + s.bb[3]) / 2 - f[1]), s]).sort((a, b) => a[0] - b[0]);
  for (const [d, s] of L) {
    const r = s.res, zc = hex(zoneColor(s.zone === 'SAME' ? s.from : s.zone)), k0 = look(s);
    if (d < 2600 && B.i.length < max) {
      drawSite(B, G, s, zc);
    } else { partial = true; const k = r.up + '_' + r.ground, b = by[k] || (by[k] = builder()), w = Kit.PAL[k0.st][k0.col % Kit.PAL[k0.st].length].wall; for (const p of r.fps) for (const g of groups(p)) prism(b, g.map(flat), r.height / FT, w, zc); prism(G, [flat(s.ring)], .1, [0, 0, 0], [0, 0, 0]); }
  }
  if (B.n) { const m = new T.Mesh(Kit.geometry(B), kitM); m.frustumCulled = false; m.layers.enable(1); nb.add(m); newTrees = B.trees || []; if (N) N.yardTrees(newTrees); }
  for (const k in by) { const [u, g] = k.split('_').map(Number); const m = mats[k] || (mats[k] = bmat(u / FT, g / FT, null)); const q = new T.Mesh(geo(by[k]), m); q.layers.enable(1); nb.add(q); }
  if (G.n) { padM.side = T.DoubleSide; nb.add(new T.Mesh(geo(G), padM)); }
}
function rebuild() {
  clearOv(); if (smp) return;
  const L = chosen();
  if (L.length) {
    // Red means "can be proposed here". Parks, reservations, medians and streets get a quiet gray outline and nothing else; a lot that is partly one of those is red only on the rest.
    const pts = [], calm = [], loop = (P, r) => r.forEach((a, i) => { const b = r[(i + 1) % r.length]; P.push(a[0], .5, -a[1], b[0], .5, -b[1]); }), can = l => !landV() || open_(l.k), part = l => landV() ? plot(l) : l;
    for (const l of L) { if (!can(l)) { loop(calm, l.ring); continue; } if (L.length < 3 || peek || !siteOf.has(l.k)) { loop(pts, part(l).ring); if (part(l) !== l) loop(calm, l.ring); } }
    if (calm.length) line(calm, '#8b9096'); if (pts.length) line(pts, '#c8102e'); const F = builder(); for (const l of L) if (can(l) && (peek || !siteOf.has(l.k))) prism(F, [flat(part(l).ring)], .2, [0, 0, 0], [0, 0, 0]);
    const m = new T.Mesh(geo(F), new T.MeshBasicMaterial({ color: '#c8102e', transparent: true, opacity: .3, side: T.DoubleSide, depthWrite: false })); m.renderOrder = 2; if (F.n) ov.add(m);
    if ($('limit').checked && !peek && L.length <= 60) {
      const E = [], W = builder(), seen = new Set(); for (const l of L) { const s = sites.get(siteOf.get(l.k)); if (!s || seen.has(s) || !s.res.envelope) continue; seen.add(s); const h = s.res.limH / FT; for (const p of s.res.envelope) for (const g of groups(p)) { prism(W, g.map(flat), h, [0, 0, 0], [0, 0, 0]); for (const r of g) r.forEach((a, i) => { const b = r[(i + 1) % r.length]; E.push(a[0], h, -a[1], b[0], h, -b[1], a[0], 0, -a[1], a[0], h, -a[1]); }); } }
      if (E.length) { line(E, '#1d4ed8', 1); const w = new T.Mesh(geo(W), new T.MeshBasicMaterial({ color: '#3b82f6', transparent: true, opacity: .13, side: T.DoubleSide, depthWrite: false })); w.renderOrder = 3; ov.add(w); }
    }
  }
}
function line(p, c) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); const l = new T.LineSegments(g, new T.LineBasicMaterial({ color: c })); l.renderOrder = 4; ov.add(l); }

// ---------- panel ----------
const title = s => s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase()).replace(/\b(Nw|Ne|Sw|Se)\b/g, c => c.toUpperCase()).replace(/(\d)(St|Nd|Rd|Th)\b/g, (m, a, b) => a + b.toLowerCase());
const useName = u => ({ '': 'No assessment record' }[u] || u.replace(/\(([^)]*)$/, '($1)').replace(/Residential-Single Family \(Row\)/, 'Rowhouse').replace(/Residential-Single Family \(Det\)/, 'Detached house').replace(/Residential-Single Family \(Sem\)/, 'Semi-detached house').replace(/^Residential-/, '').replace(/Vacant-.*/, 'Vacant').replace(/ \((Elevato|Walkup|3 to|2 Unit|Miscellaneo|Miscell|Condominium|Vertical)\)/, '').replace('Parking Lot-Special Purpose', 'Parking lot').replace(/Vehicle Service Station.*/, 'Gas station'));
const name = l => l.adr ? title(l.adr) : 'Lot ' + l.ssl.replace(/\s+/g, ' ');
function agg() {
  const L = chosen(), seen = new Set(), a = { t: [0, 0, 0, 0], n: [0, 0, 0, 0], r: [0, 0, 0, 0], area: 0, new: 0, izU: false, nU: false, cov: [0, 0, 0], est: false }; // homes, izHomes, gfa, h
  for (const l of L) {
    const s = sites.get(siteOf.get(l.k)); if (s && seen.has(s)) continue; if (s) seen.add(s);
    const ls = s ? s.lots.map(lotOf).filter(Boolean) : [l], A = s ? s.area * SF : l.sf, w = s ? s.was : l, h = Math.max(...ls.map(x => x.h)); a.area += A;
    if (ls.some(x => !(x.fl & 8) && x.gfa)) a.est = true;
    const site = s || groupsSel || mkSite([l], ''), n = !groupsSel || s ? byRight(site) : null, cv0 = ls.reduce((q, x) => q + x.cover, 0);
    a.t[0] += w.homes; a.t[2] += w.gfa; a.t[3] = Math.max(a.t[3], h); a.cov[0] += cv0;
    const stays = L.length > 1 && !groupsSel && (sites.size || plans.of(l.k)) && !s && $('zone').value;
    if (n && !n.error && !stays) { a.n[0] += n.homes; a.n[1] += n.izHomes || 0; a.n[2] += n.gfa; a.n[3] = Math.max(a.n[3], n.height); a.cov[1] += n.cover * site.area; a.nr = n; } else if (L.length > 1 && !groupsSel) { a.n[0] += w.homes; a.n[2] += w.gfa; a.n[3] = Math.max(a.n[3], h); a.cov[1] += cv0; if (!n) a.un = (a.un || 0) + 1; } else a.nU = true;
    if (s && s.res && s.res.fps) { const r = s.res; a.new++; a.one = r; a.r[0] += r.homes; if (r.izHomes == null) a.izU = true; a.r[1] += r.izHomes || 0; a.r[2] += r.gfa; a.r[3] = Math.max(a.r[3], r.height); a.cov[2] += r.cover * s.area; }
    else { a.r[0] += w.homes; a.r[2] += w.gfa; a.r[3] = Math.max(a.r[3], h); a.cov[2] += cv0; }
  }
  a.sites = seen.size + L.filter(l => !siteOf.has(l.k)).length; return a;
}
// What the records say about today's building, and separately how far to trust the color drawn.
const BASIS={observed:'from your facade notebook',reviewed:'reviewed by hand for this landmark','material tone':'an estimate in keeping with the recorded material','illustrative paint':'a guessed paint color, not recorded','estimated finish':'an estimate, not recorded'};
function buildingNote(l){
  const box=$('frontNote'), info=l&&Frontages.describe(l.frontage), r=info?.records; box.hidden=!l||!l.finish; if(box.hidden)return;
  const report=[]; if(l.place)report.push(title(l.place)); if(info&&info.area!=='City')report.push(info.area);
  report.push(l.material?'Construction: '+l.material.toLowerCase()+' (city assessment)':'Construction material: '+(Frontages.settings.records?'not recorded':'evidence is off'));
  if(r?.permit)report.push('Permit '+r.permit+(r.date?' ('+r.date.slice(0,4)+')':''));
  if(r?.front)report.push('Historic front: '+r.front);
  if(r?.tax)report.push('Assessment: '+r.tax+' stories');
  if(r?.historic && r.tax && r.historic!==r.tax)report.push('Historic record: '+r.historic+' stories');
  if(info?.observed.length)report.push('Notebook: '+info.observed.join(', '));
  report.push('Color shown: '+BASIS[l.finish]);
  box.textContent=report.join(' · ');
  if(r?.map){
    const [lat,lng]=r.map, link=document.createElement('a');
    link.href='https://www.mapillary.com/app/?lat='+lat+'&lng='+lng+'&z=18';
    link.textContent='View nearby Mapillary imagery ↗';
    link.target='_blank';link.rel='noopener noreferrer';
    link.style.color='inherit';
    box.append(document.createElement('br'),link);
  }
}
function panel() {
  const L = chosen(), n = L.length, tb = $('tab').tBodies[0]; $('zone').disabled = !n; $('areaopts').hidden = n < 2; $('merge').disabled = n < 2 || n > 40;
  $('restore').disabled = !L.some(l => siteOf.has(l.k) || plans.of(l.k)); $('undo').disabled = !hist.length; $('hold').disabled = !sites.size; looks(); $('flags').replaceChildren(); tb.replaceChildren(); $('why').textContent = '';
  buildingNote(n===1 && (peek||!siteOf.has(L[0].k)) ? L[0] : null);
  const flag = t => { const li = document.createElement('li'); li.textContent = t; $('flags').append(li); };
  if (!n) { $('name').textContent = 'Click a lot'; $('facts').textContent = 'Pick a lot on the map, then choose a new zone for it.'; $('tabh').textContent = 'This lot'; $('zd').textContent = ''; $('zone').value = ''; totals(); return; }
  const zoned = l => (plans.of(l.k) || sites.get(siteOf.get(l.k)) || {}).zone || '', z = new Set(L.map(zoned)), p0 = plans.of(L[0].k), planned = n > 1 && L.some(zoned);
  if (!groupsSel) $('zone').value = z.size === 1 ? [...z][0] : curZone; else if (!L.some(l => siteOf.has(l.k))) $('zone').value = '';
  skipped = p0 && p0.area && !p0.site && p0.lots.size === L.filter(l => open_(l.k)).length && L.every(l => !open_(l.k) || plans.of(l.k) === p0) ? p0.skipped : null;
  const zz = $('zone').value === 'SAME' ? n === 1 && Q.lookup(L[0].zone) : Q.Z[$('zone').value]; $('zd').textContent = $('zone').value === 'SAME' && !zz ? 'Each lot keeps its zone and is built out under it.' : zz ? describe(zz) : 'Pick a zone to see a stand-in building.';
  const a = agg(), one = n === 1 || a.sites === 1;
  if (n === 1) { const l = L[0], cz = Q.lookup(l.zone); $('name').textContent = name(l); $('facts').textContent = [l.zone === 'UNZONED' ? 'Unzoned' : `Zoned ${l.zone}${l.fl & 16 ? ' (IZ+)' : ''}`, `${nf(l.sf)} sq ft lot`, useName(l.use), l.yr > 1700 ? 'built ' + l.yr : ''].filter(Boolean).join(', ');
    if (l.fl & 1) flag('Landmark. Demolition needs historic preservation review and is rarely approved.'); else if (l.fl & 2) flag(`Contributing building in the ${l.hd || 'historic district'}. Demolition is rarely approved.`); else if (l.hd) flag(`In the ${l.hd}, so new buildings need design review.`);
    if (l.pud) flag('Covered by a planned unit development, which sets its own limits.'); if (l.fl & 4) flag('Federal or District reservation, usually parkland.'); if (cz && cz.approx) flag(`"Allowed now" uses base ${l.zone.split('/')[0]} rules. The /${l.zone.split('/').slice(1).join('/')} suffix can add limits.`); if (!cz) flag(l.zone === 'UNZONED' ? 'Unzoned, which usually means federal land.' : `${l.zone} is not modeled here.`); if (cz && cz.sp === 2) flag(`Limits vary inside ${l.zone}. "Allowed now" uses the highest, so check the code for this parcel.`);
    { const s = sites.get(siteOf.get(l.k)); if (s && s.res && s.res.alley) flag('Alley lot, so it follows the alley rules in effect since July 17, 2026.'); if (s && s.lift && s.res && s.res.z && s.res.z.lifted) flag(`Height Act and zoning height both lifted to ${s.lift} ft here.`); }
  } else { const c = {}; L.forEach(l => c[l.zone] = (c[l.zone] || 0) + 1); $('name').textContent = a.sites === 1 ? `One site from ${n} lots` : `${nf(n)} lots`; $('facts').textContent = `${nf(a.area)} sq ft (${(a.area / 43560).toFixed(1)} acres), zoned ` + Object.entries(c).sort((p, q) => q[1] - p[1]).slice(0, 4).map(e => e[0]).join(', ') + (Object.keys(c).length > 4 ? ' and others' : '');
    const h = L.filter(l => l.fl & 3).length; if (h) flag(`${nf(h)} ${h === 1 ? 'lot has a' : 'lots have a'} landmark or contributing historic building.`); if (a.un) flag(`${nf(a.un)} ${a.un === 1 ? 'lot is' : 'lots are'} in zones this page does not model. "Allowed now" counts what is there today for those.`); }
  $('tabh').textContent = one ? (n > 1 ? 'This site' : 'This lot') : 'These lots';
  const sN = groupsSel && !a.new, dash = '\u2013', rz = a.new || planned && !sN, x = (v, f, ok) => ok ? f(v) : dash, F = v => nf(v), rowsT = [
    ['Homes', F(a.t[0]), x(a.n[0], F, !a.nU), x(a.r[0], F, rz)], ['Affordable homes required', dash, x(a.n[1], F, !a.nU), a.izU ? 'n/a' : x(a.r[1], F, rz)],
    ['Floor area, sq ft', F(a.t[2]) + (a.est && one ? ' est.' : ''), x(a.n[2], F, !a.nU), x(a.r[2], F, rz)], ['Floor area ratio', (a.t[2] / a.area).toFixed(2), x(a.n[2] / a.area, v => v.toFixed(2), !a.nU), x(a.r[2] / a.area, v => v.toFixed(2), rz)],
    [one ? 'Height, ft' : 'Tallest, ft', a.t[3] ? F(a.t[3]) : dash, x(a.n[3], F, !a.nU), x(a.r[3], F, rz)]];
  if (one) rowsT.push(['Floors', dash, a.nr && !a.nU ? F(a.nr.floors) : dash, a.new ? F(a.one.floors) : dash]);
  rowsT.push(['Lot covered', F(Math.min(100, a.cov[0] * SF / a.area * 100)) + '%', x(a.cov[1] * SF / a.area * 100, v => F(v) + '%', !a.nU), x(a.cov[2] * SF / a.area * 100, v => F(v) + '%', rz)]);
  for (const r of rowsT) { const tr = tb.insertRow(); r.forEach((c, i) => { const e = document.createElement(i ? 'td' : 'th'); if (!i) e.scope = 'row'; e.textContent = c; tr.append(e); }); }
  const off = L.filter(l => !open_(l.k)); if (skipped) skipped.land = off.length;
  if (off.length) $('why').textContent = one || off.length === n ? NOT[shut(off[0].k)] : '';
  if (one && a.new && !(skipped && skipped.blds && n > 1 && built() !== 'all')) $('why').textContent = why(a.one); else if (!one && skipped && $('zone').value) {
    const cz = Q.Z[$('zone').value] && Q.Z[$('zone').value].court, p = [cz ? (skipped.blds ? `${nf(skipped.blds)} buildings in ${nf(skipped.blocks)} ${skipped.blocks === 1 ? 'group' : 'groups'}.` : 'No courtyard buildings here.') : `${nf(a.new)} of ${nf(a.sites)} lots get a new building.`], s = skipped; const w = (k, t) => s[k] && p.push(`${nf(s[k])} ${s[k] === 1 ? 'stays' : 'stay'}: ${t}.`); w('land', 'mapped park, reservation or street space'); w('hist', 'landmark or contributing building'); w('inst', 'park, school, embassy or public building'); w('dense', 'already built densely'); w('big', 'already has as many homes, or over 60% of the new floor area'); w('street', 'no street or alley frontage, too small or irregular'); if (built() !== 'all') { const B = built() === 'agg' ? 'aggressive' : 'moderate'; p.push(s.pace ? `${nf(s.pace)} more ${cz ? 'buildings ' : ''}could be built but aren't at the ${B} realistic pace${s.exp ? `, which means about ${s.exp < 10 ? s.exp.toFixed(1) : nf(s.exp)} added homes on these house lots in ten years` : ''}.` : ''); } if (built() === 'all') p.push(cz ? 'The rest of the land becomes shared yard, including alleys. Read the total as a ceiling, not a forecast.' : 'Every eligible lot is built, each on its own. Read the total as a ceiling, not a forecast.'); $('why').textContent = p.join(' '); }
  totals();
}
function describe(z) { if (z.court) return `Rebuilds the lots you select as separate point-access buildings around one shared yard. Each is about 60 ft wide, 40 ft deep and up to ${z.st === 4 ? 'four' : 'six'} stories, built wall to wall along the street with one stair and about two homes a floor. Based on Courtyard Urbanist. Works best on a whole block.`; if (z.six) return `Up to ${z.six === 6 ? 'six' : 'four'} homes by right, three stories, up to 40 ft and ${Math.round(z.occ * 100)}% of the lot. No floor area ratio, front or side setback, or parking minimum. ${z.six === 6 ? 'Based on proposals from Greater Greater Washington and DC YIMBYs.' : 'A gentler version in the spirit of the D.C. Policy Center handbook, with a 1,400 sq ft minimum lot.'}`; const b = []; b.push(z.far == null ? (z.per ? `${z.per === 1 ? 'One home' : ['', '', 'Two', 'Three', 'Four'][z.per] + ' homes'} per ${nf(z.min)} sq ft lot` : 'No set floor area ratio') : `Floor area ratio ${z.far}${z.farIz ? `, or ${z.farIz} with the inclusionary bonus` : ''}` + (z.per ? `, ${['', '', 'two', 'three', 'four'][z.per]} homes per ${nf(z.min)} sq ft lot` : '')); b.push(`height ${z.street ? 'up to 130 ft by street width' : z.hIz ? `${z.h} ft, or ${z.hIz} with the bonus` : z.h + ' ft'}${z.st ? `, ${z.st} stories` : ''}`); b.push(`${Math.round(z.occ * 100)}% of the lot`); return b.join('. ').replace(/\. h/, '. H') + '.'; }
function why(r) { if (r.bind === 'court') return `${nf(r.lots)} ${r.lots === 1 ? 'building' : 'buildings'} covering ${Math.round(r.cover * 100)}% of the land, averaging ${nf(r.res / r.homes)} sq ft per home including stairs.${r.capped ? ` The Height Act lowers some buildings, because ${r.W ? `a street here is about ${Math.round(r.W)} ft wide` : 'a street here is narrow'}.` : ''}${r.izHomes ? ' Affordable homes are counted in buildings of 10 or more homes.' : ''}`; if (r.bind === 'six') return `Homes and building size are set by the form rules: three stories and up to ${Math.round(r.z.occ * 100)}% of the lot, at ${nf(r.gfa / r.homes)} sq ft per home including halls. ${r.rect.gl || r.rect.gr ? '' : 'It fills the lot from side to side, so homes run front to back.'}`; if (r.bind === 'alley') return `Alley lots here allow ${r.limH} ft and ${r.floors} stories, penthouse included.`;
  const z = r.z, w = r.W ? `${Math.round(r.W)} ft wide` : ''; let s = '';
  if (r.actBinds && r.bind !== 'far') s = `The Height Act sets the size here. The street is about ${w}, which caps the building at ${Math.floor(r.limH)} ft instead of ${z.k}'s ${r.zoneH} ft.`;
  else if (r.bind === 'far') s = `The ${r.farMax} floor area ratio sets the size. It is used up before the ${Math.floor(r.limH)} ft height limit.` + (r.actBinds ? ` The Height Act also lowers that limit from ${r.zoneH} ft, because the street is about ${w}.` : '');
  else if (r.bind === 'homes') s = r.lots > 1 ? `The site divides into ${r.lots} lots. The limit is homes per lot, not building size.` : 'The limit is homes per lot, not building size.' + (r.actBinds ? ` The Height Act caps height at ${Math.floor(r.limH)} ft.` : '');
  else s = `Height, stories and lot coverage set the size. ${z.street && r.W ? `${z.k} ties height to street width, and this street is about ${w}.` : r.farMax && r.far < r.farMax * .98 ? `The building runs out of height at a ratio of ${r.far.toFixed(2)}, under the ${r.farMax} allowed.` : ''}`;
  if (r.izRule && !z.pdr) s += r.izHomes ? ` ${r.izRule} sets aside ${(r.izShare * 100).toFixed(1)}% of the residential floor area.` : ` ${r.izRule}.`; if (z.pdr) s += ' New housing is not allowed in this zone.'; return s.replace(/\.\./g, '.');
}
function totals() { let h = 0, w = 0, z = 0, g = 0; for (const s of sites.values()) { h += s.res.homes || 0; w += s.was.homes; z += s.res.izHomes || 0; g += (s.res.gfa || 0) - s.was.gfa; } const idle = plans.list().reduce((q, p) => q + [...p.lots].filter(k => !siteOf.has(k)).length, 0), rest = idle ? ` ${sites.size ? nf(idle) + (idle === 1 ? ' more lot keeps' : ' more lots keep') : nf(idle) + (idle === 1 ? ' lot keeps' : ' lots keep')} your new zoning but ${idle === 1 ? 'gets' : 'get'} no new building in this scenario.` : '';
  $('total').hidden = !sites.size && !idle; if (!sites.size) { $('tot').textContent = rest.trim(); return; } const d = h - w, sg = v => (v >= 0 ? '+' : '\u2212') + nf(Math.abs(v)); $('tot').textContent = `${nf(sites.size)} ${sites.size === 1 ? 'site' : 'sites'} rezoned: ${sg(d)} homes (${nf(h)} new, ${nf(w)} there today), ${nf(z)} required to be affordable, ${sg(g)} sq ft.${rest}`; }
let tt; function tip(s) { $('tip').textContent = s; $('tip').hidden = !s; clearTimeout(tt); if (s) tt = setTimeout(() => $('tip').hidden = true, 6000); }

// ---------- input ----------
function choose(l, plus) { if (smp) { smp.click(l); return; } groupsSel = null; skipped = null; if (!plus) sel.clear(); if (l) { const s = sites.get(siteOf.get(l.k)), ks = s ? s.lots : [l.k]; if (plus && sel.has(l.k)) ks.forEach(k => sel.delete(k)); else ks.forEach(k => sel.add(k)); } rebuild(); panel(); redraw(); }
const P = new Map(); let drag = null;
const mode = b => { picking = b; $('area').setAttribute('aria-pressed', b); cv.classList.toggle('sel', b); if (b) tip('Drag a box around the lots you want.'); else tip(''); if (smp) smp.mode(b); };
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); fly = null; const boxy = (picking || e.shiftKey) && !V.st && e.button === 0 && P.size === 1; drag = { x: e.clientX, y: e.clientY, moved: false, turn: e.button === 2 || e.button === 1 || e.ctrlKey || e.metaKey, boxy, shift: e.shiftKey, two: P.size === 2 ? pinch() : null }; });
const pinch = () => { const [a, b] = [...P.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), a: Math.atan2(b[1] - a[1], b[0] - a[0]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; };
cv.addEventListener('pointermove', e => {
  if (!P.has(e.pointerId) || !drag) return; const o = P.get(e.pointerId), dx = e.clientX - o[0], dy = e.clientY - o[1]; P.set(e.pointerId, [e.clientX, e.clientY]);
  if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5) drag.moved = true; if (!drag.moved) return;
  if (P.size === 2) { const n = pinch(), p = drag.two || n; if (!V.st) { V.d *= p.d / n.d; V.yaw -= ((n.a - p.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; pan(n.x - p.x, n.y - p.y); clampV(); } drag.two = n; drag.moved = true; }
  else if (drag.boxy) { const r = cv.getBoundingClientRect(), b = $('box').style; $('box').hidden = false; b.left = Math.min(drag.x, e.clientX) - r.left + 'px'; b.top = Math.min(drag.y, e.clientY) - r.top + 'px'; b.width = Math.abs(e.clientX - drag.x) + 'px'; b.height = Math.abs(e.clientY - drag.y) + 'px'; }
  else if (V.st) { V.st.yaw -= dx * .004; V.st.pitch = Math.max(-1, Math.min(1.4, V.st.pitch + dy * .004)); }
  else if (drag.turn) { V.yaw += dx * .005; V.pitch += dy * .005; clampV(); } else pan(dx, dy); redraw();
});
function pan(dx, dy) { const k = V.d * 2 * Math.tan(cam.fov * Math.PI / 360) / cv.clientHeight, fx = -dx * k, fy = dy * k / Math.max(.35, Math.sin(V.pitch)); V.x += fx * Math.cos(V.yaw) + fy * Math.sin(V.yaw); V.y += -fx * Math.sin(V.yaw) + fy * Math.cos(V.yaw); }
const up = e => { if (!P.delete(e.pointerId) || !drag) return; if (P.size) { drag.two = null; drag.moved = true; return; } const d = drag; drag = null; if (e.type === 'pointercancel') { $('box').hidden = true; return; }
  if (d.boxy && d.moved) { $('box').hidden = true; boxSel(d.x, d.y, e.clientX, e.clientY, adding); mode(false); } else if (!d.moved && !d.turn) { const l = pick(e.clientX, e.clientY); if (l || !adding) choose(l, adding || d.shift); } };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); if (V.st) return; fly = null; const g = ground(e.clientX, e.clientY), o = V.d; V.d *= Math.exp(Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 20 : 1))) * .003); clampV(); if (g) { const k = 1 - V.d / o; if (Math.hypot(g[0] - V.x, g[1] - V.y) < o * 3) { V.x += (g[0] - V.x) * k; V.y += (g[1] - V.y) * k; } } redraw(); }, { passive: false });
function boxSel(x0, y0, x1, y1, plus) {
  if (smp) { smp.box(x0, y0, x1, y1); return; }
  const r = cv.getBoundingClientRect(), a = Math.min(x0, x1) - r.left, b = Math.max(x0, x1) - r.left, c = Math.min(y0, y1) - r.top, d = Math.max(y0, y1) - r.top, v = new T.Vector3(), hit = []; place();
  for (const t of tiles.values()) for (const l of t.lots) { const q = bbox(l.ring); v.set((q[0] + q[2]) / 2, 0, -(q[1] + q[3]) / 2).project(cam); if (v.z > 1) continue; const X = (v.x + 1) / 2 * r.width, Y = (1 - v.y) / 2 * r.height; if (X > a && X < b && Y > c && Y < d) hit.push(l); }
  if (hit.length > 4000) { tip(`That is ${nf(hit.length)} lots. Pick an area with fewer than 4,000.`); return; } if (!hit.length) { tip('No lots in that box.'); return; }
  groupsSel = null; skipped = null; if (!plus) sel.clear(); hit.forEach(l => { const s = sites.get(siteOf.get(l.k)); (s ? s.lots : [l.k]).forEach(k => sel.add(k)); }); rebuild(); panel(); redraw();
}
const keys = new Set();
cv.addEventListener('keydown', e => { const k = e.key.toLowerCase(); if ('wasdqerf'.includes(k) && k.length === 1 && !e.ctrlKey && !e.metaKey || k.startsWith('arrow')) { keys.add(k); fly = null; e.preventDefault(); redraw(); } });
addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());
addEventListener('keydown', e => { if (e.key === 'Escape') { if (picking) mode(false); else if (V.st && !smp) leave(); } });
function walk(dt) {
  const f = (keys.has('w') || keys.has('arrowup')) - (keys.has('s') || keys.has('arrowdown')), s = (keys.has('d') || keys.has('arrowright')) - (keys.has('a') || keys.has('arrowleft')), q = keys.has('e') - keys.has('q'), t = keys.has('r') - keys.has('f'), o = V.st || V, v = V.st ? 9 : V.d * .7;
  o.x += (Math.sin(o.yaw) * f + Math.cos(o.yaw) * s) * v * dt; o.y += (Math.cos(o.yaw) * f - Math.sin(o.yaw) * s) * v * dt; o.yaw += q * dt * 1.2; o.pitch += t * dt * (V.st ? .8 : -.8); clampV();
}
const mid = () => { const L = chosen(); if (!L.length) return null; const b = L.reduce((q, l) => { const c = bbox(l.ring); return [Math.min(q[0], c[0]), Math.min(q[1], c[1]), Math.max(q[2], c[2]), Math.max(q[3], c[3])]; }, [1e9, 1e9, -1e9, -1e9]); return { x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2, r: Math.hypot(b[2] - b[0], b[3] - b[1]) }; };
function lookAt() { const m = mid(); if (!m) { tip('Click a lot first.'); return; } const l = chosen()[0], f = Q.frame(l.ring, l.codes); go({ x: m.x, y: m.y, d: Math.max(170, m.r * 3), pitch: .55, ...(f ? { yaw: Math.atan2(f.n[0], f.n[1]) + .5 } : {}) }); }
function stand(offset) {
  const l = chosen()[0]; if (!l) { tip('Click a lot first.'); return; } const s = sites.get(siteOf.get(l.k)) || l, f = Q.frame(s.ring, s.codes); if (!f) { tip('This lot has no street frontage to stand on.'); return; }
  // stand across the widest street the lot faces
  let best = 0, a = f.o, tt_ = f.t, nn = f.n, W = f.frontW, len = 0; s.ring.forEach((p, i) => { const q = s.ring[(i + 1) % s.ring.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), c = s.codes[i]; if (c >= 10 && c < 225 && L > 5 && c * 10 + Math.min(L, 60) > best) { best = c * 10 + Math.min(L, 60); a = p; len = L; tt_ = [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; nn = [-tt_[1], tt_[0]]; W = c; } });
  const F = { t: tt_, n: nn }, w = Math.max(13, Math.min(W, 160) / FT * .88), h = s.res ? s.res.height / FT : l.h / FT; fly = null; const x = a[0] + F.t[0] * len / 2 - F.n[0] * w, y = a[1] + F.t[1] * len / 2 - F.n[1] * w;
  V.x = x; V.y = y; const o = offset ?? Canopy.compose(tiles,x,y,F,w,len,h);
  V.st = { sight: Math.hypot(o,w), x: x - F.t[0] * o, y: y - F.t[1] * o, yaw: Math.atan2(F.n[0] * w + F.t[0] * o, F.n[1] * w + F.t[1] * o), pitch: Math.min(.45, Math.atan(Math.max(1,h*.47-1.7) / (Math.hypot(o,w)+2))) }; $('street').setAttribute('aria-pressed', true); tip('Drag to look around. W A S D to walk. Esc to leave.'); cv.focus({ preventScroll: true }); redraw();
}
function leave() { V.st = null; $('street').setAttribute('aria-pressed', false); tip(''); lookAt(); }
$('area').onclick = () => { if (V.st) leave(); mode(!picking); }; $('simplego').onclick = toSimple; $('over').onclick = () => { $('street').setAttribute('aria-pressed', false); go({ d: 2600, pitch: .85, yaw: 0 }); }; $('look').onclick = () => { $('street').setAttribute('aria-pressed', false); lookAt(); }; $('street').onclick = () => V.st ? leave() : stand();
$('add').onclick = () => { adding = !adding; $('add').setAttribute('aria-pressed', adding); if (adding) tip('Click lots to add or remove them.'); };
$('merge').onclick = () => { const L = chosen(), s = merged(L); if (!s) { tip(merged.why || 'Those lots do not all touch. Combine only works for lots that share a lot line.'); return; } const z = $('zone').value; groupsSel = s; if (z) rezone(z); else { panel(); tip('Now choose a zone for the combined site.'); } };
$('undo').onclick = () => { const h = hist.pop(); if (!h) return; sites.clear(); siteOf.clear(); plans.restore(h.plans); clean(); h.sites.forEach(s => { sites.set(s.lots[0], s); s.lots.forEach(k => siteOf.set(k, s.lots[0])); }); groupsSel = null; skipped = null; reapply(); };
$('restore').onclick = () => { save(); const L = chosen(); plans.clear(L.map(l => l.k)); L.forEach(l => { const i = siteOf.get(l.k); if (i != null) drop(i); }); groupsSel = null; skipped = null; curZone = ''; $('zone').value = ''; after(); };
const hold = b => { if (peek === b) return; peek = b; for (const t of tiles.values()) hideOld(t); if (farCity) farCity.sync(); Look.equip(); if (!b && stale) buildNew(); else { nb.visible = !b; if (N) { N.yardTrees(b ? [] : newTrees); N.changed(); } } Stage.sync(); rebuild(); redraw(); }, hb = $('hold');
hb.addEventListener('pointerdown', () => hold(true)); for (const n of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) hb.addEventListener(n, () => hold(false)); hb.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') hold(true); }); hb.addEventListener('keyup', () => hold(false)); hb.addEventListener('contextmenu', e => e.preventDefault());
$('zone').onchange = e => rezone(e.target.value);
for (const i of ['iz', 'shops', 'per']) $(i).onchange = () => { const o = opt(); if (i === 'per') $('per').value = o.perHome; reapply(); };
$('keepb').onchange = reapply;
for (const n of ['built', 'hist']) document.querySelectorAll(`input[name=${n}]`).forEach(e => e.onchange = reapply);
for (const i of ['hw', 'hh']) $(i).onchange = () => { $('hh').disabled = !$('hw').value; if ($('hw').value === 'pick') for (const l of chosen()) { const s = sites.get(siteOf.get(l.k)); if (s) s.pick = true; plans.pick([l.k]); } reapply(); };
$('fine').onchange = e => { N.set(e.target.checked); $('trees').disabled = !e.target.checked; }; $('trees').onchange = e => N.showTrees(e.target.checked); $('furn').onchange = e => { Detail.layer.on = e.target.checked; if (self.Probe) Probe.free(); /* the glass mirrors the street */ redraw(); }; $('sight').onchange=e=>N.sight(e.target.checked);
$('mark').onchange = e => { U.mark.value = e.target.checked ? 1 : 0; redraw(); };
const mySites = () => [...new Set(chosen().map(l => sites.get(siteOf.get(l.k))).filter(Boolean))];
$('style').onchange = e => { save(); for (const s of mySites()) { s.style = e.target.value || undefined; s.col = undefined; s.pc = undefined; plans.look(s.lots, s.style, s.col); } after(); }; $('col').onchange = e => { save(); for (const s of mySites()) { s.col = e.target.value === '' ? undefined : +e.target.value; plans.look(s.lots, s.style, s.col); } after(); };
function looks() { const S = mySites(), one = S.length === 1; $('looks').hidden = !S.length; if (!S.length) return; const ct = S.every(s => s.court), sm = S.some(s => look(s).p), bg = !ct && S.some(s => !look(s).p), k = look(S[0]); $('style').replaceChildren(new Option(one && !ct ? `Automatic (${Kit.STYLES[k.st]})` : 'Automatic mix', '')); for (const q of [...(sm ? Kit.SMALL : []), ...(bg ? [...Kit.BIG, ...(rows.on ? Object.keys(FAMCOL) : [])] : []), ...(ct ? Kit.COURT : [])]) $('style').add(new Option(Kit.STYLES[q], q)); const st = [...new Set(S.map(s => s.style || ''))]; $('style').value = st.length === 1 ? st[0] : ''; const same = [...new Set(S.flatMap(s => s.court ? s.res.blds.map((b, i) => look(s, i).st) : look(s).st))]; $('col').replaceChildren(new Option(one && !ct ? `Automatic (${Kit.PAL[k.st][k.col].n})` : 'Automatic mix', '')); if (same.length === 1) Kit.PAL[same[0]].forEach((p, i) => $('col').add(new Option(p.n, i))); $('col').disabled = same.length > 1 || Kit.PAL[same[0]].length < 2; const c = [...new Set(S.map(s => s.col == null ? '' : s.col))]; $('col').value = c.length === 1 ? c[0] : ''; }
$('limit').onchange = () => { rebuild(); redraw(); }; $('zcol').onchange = e => { U.zc.value = e.target.checked ? 1 : 0; for (const t of tiles.values()) zoneGround(t); redraw(); };
$('night').onchange = e => { Look.night(e.target.checked); U.night.value = e.target.checked ? 1 : 0; U.sky.value.set(e.target.checked ? '#101828' : '#c5d6e0'); scene.background = U.sky.value; N.changed(); redraw(); };
function zoneGround(t) { const on = $('zcol').checked; if (on && !t.zg) { const B = builder(); for (const l of t.lots) { const c = hex(zoneColor(l.zone)); try { prism(B, [l.ring.map(p => [p[0] - t.gx, -(p[1] - t.gy)])], .2, c, c); } catch (e) { /* skip */ } } const g = geo(B), m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { night: U.night }, vertexShader: 'attribute vec4 col;varying vec3 c;void main(){c=col.rgb;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float night;varying vec3 c;void main(){gl_FragColor=vec4(c*mix(1.,.4,night),.62);}' }); t.zg = new T.Mesh(g, m); t.zg.frustumCulled = false; t.zg.renderOrder = 1; t.grp.add(t.zg); } if (t.zg) t.zg.visible = on; }
$('nav').onclick = e => { const n = e.target.dataset.n; if (!n) return; if (V.st) { if (n === 'l') V.st.yaw -= .4; if (n === 'r') V.st.yaw += .4; if (n === 'up') V.st.pitch += .15; if (n === 'dn') V.st.pitch -= .15; redraw(); return; } const to = { d: V.d, yaw: V.yaw, pitch: V.pitch }; if (n === 'in') to.d = Math.max(35, V.d * .6); if (n === 'out') to.d = Math.min(16000, V.d / .6); if (n === 'l') to.yaw -= .5; if (n === 'r') to.yaw += .5; if (n === 'up') to.pitch = Math.max(.12, V.pitch - .2); if (n === 'dn') to.pitch = Math.min(1.54, V.pitch + .2); go(to, 260); };

// ---------- address search ----------
let book; const AB = { ST: 'STREET', AVE: 'AVENUE', AV: 'AVENUE', RD: 'ROAD', PL: 'PLACE', CT: 'COURT', DR: 'DRIVE', BLVD: 'BOULEVARD', TER: 'TERRACE', LN: 'LANE', PKWY: 'PARKWAY', CIR: 'CIRCLE', SQ: 'SQUARE' };
async function getBook() { if (!book) book = fetch('addr.json').then(r => r.json()).catch(e => { book = null; throw e; }); return book; }
$('q').onfocus = () => getBook().catch(() => {});
async function lookup() {
  const v = $('q').value.toUpperCase().replace(/[.,#]/g, ' ').trim(), ul = $('hits'); const m = v.match(/^(\d+)\s+(.+)$/); if (!m) { ul.hidden = true; return []; }
  let B; try { B = await getBook(); } catch (e) { tip('The address list did not load. Try again.'); return []; } const w = m[2].split(/\s+/).map((s, i) => i && AB[s] || s), out = [];
  for (const [st, list] of B) { const sw = st.split(' '); let i = 0; if (!w.every((x, n) => { if (!n) return sw[0].startsWith(x) && (i = 1); while (i < sw.length && !sw[i].startsWith(x)) i++; return i++ < sw.length; })) continue; const nums = list.split(';').map(s => s.split(',')); const ex = nums.find(q => q[0] === m[1]) ; const near = ex || nums.filter(q => q[0].startsWith(m[1]))[0]; if (near) out.push([ex ? 0 : 1, near[0] + ' ' + st, +near[1], +near[2]]); if (out.length > 60) break; }
  out.sort((a, b) => a[0] - b[0] || a[1].length - b[1].length); const top = out.slice(0, 7);
  ul.replaceChildren(...top.map(o => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.textContent = title(o[1]); b.onclick = () => visit(o); li.append(b); return li; })); if (!top.length) { const li = document.createElement('li'); li.textContent = 'No match. Try a number and street, such as 1350 Connecticut Ave NW.'; ul.append(li); } ul.hidden = false; return top;
}
async function visit(o) { $('hits').hidden = true; $('q').value = title(o[1]); if (smp) { smp.visit(o[2] * 100000 + o[3], title(o[1])); return; } try { const t = await loadTile(o[2]); t.lots[o[3]].adr = o[1]; choose(t.lots[o[3]]); lookAt(); } catch (e) { tip('That part of the map did not load. Try again.'); } }
let qt; $('q').oninput = () => { clearTimeout(qt); qt = setTimeout(lookup, 120); }; $('find').onsubmit = async e => { e.preventDefault(); const t = await lookup(); if (t[0]) visit(t[0]); };
document.addEventListener('pointerdown', e => { if (!$('find').contains(e.target)) $('hits').hidden = true; });

// ---------- keep work across a page update ----------
const hot = self.claude && self.claude.hot;
function snap() { try { hot && hot.snapshot && hot.snapshot(() => ({ v: { x: V.x, y: V.y, d: V.d, yaw: V.yaw, pitch: V.pitch }, a: advStarted, m: smp ? 1 : 0, s: (stash ? stash.sites.map(e => e[1]) : [...sites.values()]).map(({ res, pc, ...s }) => s), p: plans.snapshot(), sel: (q => q.length < 400 ? q : [])(stash ? stash.sel : [...sel]), o: { iz: $('iz').checked, shops: $('shops').checked, per: $('per').value, built: built(), hist: SEG('hist'), hw: $('hw').value, hh: $('hh').value, paint: SEG('paint'), evid: SEG('evid') } })); } catch (e) { /* not available */ } }

// ---------- start ----------
// Quality: Lighter draws one pixel per point, fewer shadow samples and nearer trees only. Sharpest never steps down.
const native = () => Look.light() ? 1 : Math.min(devicePixelRatio || 1, small ? 1.5 : 2);
// Smoother motion (Automatic quality only): while the view moves, the 3D picture is drawn with fewer pixels and stretched to the same place on the page.
// Buttons and text are not part of it. It starts after a short sustained move, has two levels so a changing speed does not flip it back and forth, and
// goes back to full sharpness a quarter second after the view rests. The speed tests and Sharpest hold it off.
// If frames stay slow while moving, it uses still fewer pixels, and that is all it ever does: the page never switches streets, trees, houses or a saved choice off by itself.
// The canvas keeps its size: only the picture inside it is drawn smaller (Contact.small). Where a browser cannot do that, or steady is off, the canvas itself is resized as before.
const Motion = { on: true, hold: false, steady: true, level: 0, SIZE: [0, 2e6, 1.3e6, .9e6], need: 0, ema: 20, n: 0, ease: false, changes: 0, log: [], at: 0, last: -1e9, from: 0, v: 0, was: null, rest: true,
  get ready() { return Motion.on && !Motion.hold && !(self.rezone && self.rezone.noAuto) && Look.state.quality === 'auto'; },
  ratio() { const b = native(), w = $('map').clientWidth, h = $('map').clientHeight; return Motion.level && !Motion.inside ? Math.min(b, Math.sqrt(Motion.SIZE[Motion.level] / Math.max(1, w * h))) : b; },
  get inside() { return Motion.steady && Contact.scales(ren); },
  // The size of the picture inside the canvas while moving, or null for the whole canvas.
  small() { if (!Motion.level || !Motion.inside) return null; const f = self.rezone.full, k = Math.sqrt(Motion.SIZE[Motion.level] / Math.max(1, f[0] * f[1])); return k < 1 ? { w: Math.floor(f[0] * k), h: Math.floor(f[1] * k), of: f } : null; },
  set(v) { Motion.on = !!v; try { localStorage.setItem('rezone-dc.motion', v ? 'on' : 'off'); } catch (e) { /* private window */ } redraw(); },
  // Called with the time between two drawn pictures. Only slow movement counts. The size goes down one step at once, and back up only between movements.
  pace(gap) { if (!Motion.level) return; Motion.ema = Motion.ema * .85 + gap * .15; if (Motion.ema > 45) { Motion.ease = false; if (++Motion.n > 6 && Motion.level < 3) { Motion.need = Motion.level + 1; Motion.n = 0; Motion.ema = 30; } } else { Motion.n = 0; if (Motion.ema < 20 && Motion.level === Motion.need) Motion.ease = true; } },
  // In words, for both modes' settings.
  says() { const M = v => (v / 1e6).toFixed(1), b = native(), full = $('map').clientWidth * $('map').clientHeight * b * b, q = Look.state.quality; return q === 'high' ? 'Sharpest draws every pixel all the time, so nothing is reduced while the map moves. Choose Automatic for smoother movement.' : q === 'light' ? 'Lighter keeps one size and simpler shadows all the time, so nothing more is reduced while the map moves.' : !Motion.on ? 'Automatic, with this switched off: every pixel is drawn while the map moves.' : full <= Motion.SIZE[2] ? `Not needed in this window: ${M(full)} million pixels is already small.` : `This window has ${M(full)} million pixels. While the map moves, the 3D picture uses at most ${M(Math.min(full, Motion.SIZE[1]))} million, or as few as 0.9 million if movement is slow. Streets, trees and buildings all stay.`; },
  use(level, now) { if (Motion.level === level) return; Motion.level = level; Motion.at = now; const r = Motion.ratio(), p = Contact.small, q = Contact.small = Motion.small(), same = Math.abs(ren.getPixelRatio() - r) < 1e-4; if (same && (p && p.w) === (q && q.w) && (p && p.h) === (q && q.h)) return; if (!same) ren.setPixelRatio(r); Motion.changes++; Motion.log.push([Math.round(now), level, ...self.rezone.drawn]); if (Motion.log.length > 200) Motion.log.shift(); Motion.skip = dirty = true; },
  step(now) {
    const s = V.st || V, q = [s.x, s.y, s.yaw, s.pitch, V.st ? s.eye || 1.75 : V.d, V.st ? 1 : 0], p = Motion.was; Motion.was = q; if (!Motion.ready) { Motion.use(0, now); return false; }
    if (p && p[5] === q[5]) { const far = Math.max(8, q[4]), d = Math.hypot(q[0] - p[0], q[1] - p[1]) / far + Math.abs(q[4] - p[4]) / far + (Math.abs(Math.atan2(Math.sin(q[2] - p[2]), Math.cos(q[2] - p[2]))) + Math.abs(q[3] - p[3])) * 1.2; if (d <= 1e-5) { if (now - Motion.last > 350) Motion.rest = true; } else { if (Motion.rest) { Motion.rest = false; Motion.from = now; Motion.v = 0; Motion.n = 0; Motion.ema = 20; if (Motion.ease) { Motion.ease = false; Motion.need = Math.max(0, Motion.need - 1); } } const dt = Math.max(8, Math.min(2000, now - Motion.last)) / 1000; Motion.v = Motion.v * .7 + d / dt * .3; Motion.last = now; } }
    const going = now - Motion.last < 260; let want = going && (Motion.level || Motion.last - Motion.from > 60) ? Math.max(Motion.need, Motion.v > (Motion.level > 1 ? .3 : .5) ? 2 : 1) : 0;
    if (want && Motion.level && want !== Motion.level && Motion.need <= Motion.level && now - Motion.at < 600) want = Motion.level; Motion.use(want, now); return Motion.level > 0 || going;
  } };
try { if (localStorage.getItem('rezone-dc.motion') === 'off') Motion.on = false; } catch (e) { /* private window */ }
const fit = () => { const r = Motion.ratio(); if (ren.getPixelRatio() !== r) ren.setPixelRatio(r); size(); if (N) N.lite(Look.light() ? .4 : 1); };
let resized = 0;
function size() { const w = $('map').clientWidth, h = $('map').clientHeight; if (!w || !h) return; resized++; const r = Motion.ratio(); if (Motion.level && Math.abs(ren.getPixelRatio() - r) > 1e-4) ren.setPixelRatio(r); ren.setSize(w, h, false); Contact.small = self.rezone ? Motion.small() : null; cam.aspect = w / h; redraw(); }
const ro = new ResizeObserver(size); ro.observe($('map'));
let last = performance.now(), tick = 0, tick2 = 0, drawn = 0, frames = 0;
function frame(now) {
  if (document.hidden) { asleep = 1; return; }
  const busy = dirty || owed || fly || keys.size || !N || N.busy() || loading.size || smp && smp.busy(); idle = busy ? 0 : idle + 1;
  const dt = Math.min(.1, (now - last) / 1000); last = now; if (keys.size) { walk(dt); dirty = true; }
  // New buildings are tinted red so they can be found, unless Highlight changes is off.
  if (smp) { simpleMap.grow(now, moving()); const m = Simple.tint(V); if (Math.abs(U.mark.value - m) > .004) { U.mark.value = m; dirty = true; } }
  if (fly) { const k = Math.min(1, (now - fly.t) / fly.ms), e = 1 - (1 - k) ** 3; for (const n in fly.b) V[n] = fly.a[n] + (fly.b[n] - fly.a[n]) * e; if (k >= 1) fly = null; dirty = true; }
  // While an aerial view is moving, close-up building work and shadow maps wait. They come back as soon as it rests.
  { const q = V.st ? 'st' : [V.x.toFixed(2), V.y.toFixed(2), V.d.toFixed(1), V.yaw.toFixed(4), V.pitch.toFixed(4)].join(); if (q !== camSig) { if (now - lastMove > 400) moveFrom = now; camSig = q; lastMove = now; } }
  if (Motion.step(now)) idle = 0; const mv = moving(); if (owed && !mv) { owed = false; dirty = true; }
  if (now - tick2 > 30 && N) { tick2 = now; if (!mv && (!drag && !fly || now % 3 < 1)) N.tick(); } if (dirty && !(rebuilding && !mv && !drag && !fly && performance.now() - drewAt < Math.max(700, 3 * drewFor))) { const gap = now - drawn; drawn = now; if (Motion.skip) Motion.skip = false; else if (gap < 700) Motion.pace(gap); dirty = false; place(); if (Stage.frame()) dirty = true; Look.pilot(); N.dome.position.copy(cam.position); if (!mv || !(frames % 6)) N.trees(); if (!(smp && simpleMap.low()) && N.maps(V.st ? 0 : mv ? 2 : 1)) owed = true; if (farCity) farCity.frame(cam); const up = tileLog.find(t => t.draw == null), t9 = up && performance.now(); Contact.render(ren, scene, cam, V); drewAt = performance.now(); drewFor = drewAt - now; if (up) { const ms = Math.round(performance.now() - t9); for (const t of tileLog) if (t.draw == null) t.draw = t === up ? ms : 0; } frames++; } if (now - tick > 200) { tick = now; stream(); if (smp) { if (!mv && !drag) smp.tick(); } else if (sites.size && !peek && !drag && !fly && Stage.fine(sites, focus(), V.st ? !(V.st.eye > 260) : V.d < 420)) { buildNew(); redraw(); } if (partial && !fly && !drag) { const f = focus(); if (Math.hypot(f[0] - builtAt[0], f[1] - builtAt[1]) > 350) { buildNew(); redraw(); } } } if (idle > 45 && !self.rezone.noAuto) { asleep = setTimeout(() => { wake(); idle = 46; }, 250); } else requestAnimationFrame(frame);
}
async function start(d) {
  d = d || {};
  const g = {}; for (const k in Q.Z) (g[Q.Z[k].g] = g[Q.Z[k].g] || []).push(Q.Z[k]); $('zone').add(new Option('Choose a zone', '')); $('zone').add(new Option('Same zone, built out', 'SAME')); for (const n in g) { const o = document.createElement('optgroup'); o.label = n; g[n].forEach(z => o.append(new Option(`${z.name || z.k}: ${z.d}`, z.k))); $('zone').append(o); }
  scene.background = U.sky.value; panel(); size();
  try {
    await Facades.ready; const r = await fetch('city.json'); city = await r.json(); TS = city.ts; X0 = Math.round((city.base[0] + city.base[2]) / 2 / TS) * TS; Y0 = Math.round((city.base[1] + city.base[3]) / 2 / TS) * TS; city.at = new Map(city.tiles.map((t, i) => [t[0] + ',' + t[1], i])); $('loadp').value = .2;
    const [a, b, c, e] = city.base, base = tex.load('photo/base.jpg', redraw), pg = new T.PlaneGeometry(c - a, e - b); pg.rotateX(-Math.PI / 2); pg.translate((a + c) / 2 - X0, -4, -((b + e) / 2 - Y0)); const bg = gmat(base); bg.uniforms.shOn = { value: 0 }; scene.add(new T.Mesh(pg, bg));
    if (d.o) { $('iz').checked = d.o.iz; $('shops').checked = d.o.shops; $('per').value = d.o.per; for (const n of ['built', 'hist']) { const e = document.querySelector(`input[name=${n}][value=${d.o[n]}]`); if (e) e.checked = true; } if (d.o.hw != null) { $('hw').value = d.o.hw; $('hh').value = d.o.hh; $('hh').disabled = !d.o.hw; } for (const n of ['paint', 'evid']) { const e = document.querySelector(`input[name=${n}][value=${d.o[n]}]`); if (e) e.checked = true; } Frontages.settings.paint = SEG('paint'); Frontages.settings.records = SEG('evid') !== 'off'; }
    const S = START, ti = city.at.get(Math.floor(S[0] / TS) + ',' + Math.floor(S[1] / TS)); Object.assign(V, { x: S[0] - X0, y: S[1] - Y0 }, d.v || {}); $('loadt').textContent = 'Drawing buildings';
    Look.pilot({ V, focus, scene, Kit, origin: () => [X0, Y0], mat: () => (kitM = kitM || Kit.material(U)), gone: (tk, i) => { const t = [...tiles.values()].find(t => { const c = city.tiles[t.ti]; return c[0] + '_' + c[1] === tk; }); if (!t || !t.b[i]) return false; const b = t.b[i]; return !peek && b.lot >= 0 && siteOf.has(key(t.ti, b.lot)); } });
    N = Near.make({ replaced:(x,y)=>{
      if(peek||!sites.size)return false;
      const lot=lotAt(x,y);return lot && siteOf.has(lot.k);
    },zoneCol: l => hex(zoneColor(l.zone)),  Q, Kit, scene, ren, cam, U, tiles, small, undelta, redraw, focus, V, inRing, siteOf, key, hideOld, city: () => city, kit: () => (kitM = kitM || Kit.material(U)) });
    Stage.init({ V, focus, cam, scene, ren, Kit, U, Q, tiles, key, siteOf, sites, lotOf, redraw, hideOld, small, inRing, origin: () => [X0, Y0], city: () => city, kit: () => (kitM = kitM || Kit.material(U)), gone: (t, i) => { const b = t.b[i]; return !peek && b.lot >= 0 && siteOf.has(key(t.ti, b.lot)); }, changed: () => N && N.changed(), recell: () => N.recell(), after: () => { buildNew(); Look.equip(); Stage.sync(); } });
    advStarted = !!(d.s && d.a !== false); const simpleFirst = self.Simple && (d.v ? d.m === 1 : !/advanced|dev/.test(location.hash)); if (simpleFirst && !d.v) Object.assign(V, { x: Simple.START.x - X0, y: Simple.START.y - Y0, d: Simple.START.d, pitch: Simple.START.pitch, yaw: Simple.START.yaw });
    if (self.Far) Far.make({ scene, city, X0, Y0, U, photo: base, tiles, changed: k => !peek && siteOf.has(k), redraw }).then(f => { farCity = f; f.sync(); if (smp) smp.far(); redraw(); }).catch(e => console.warn('Far city not drawn:', e.message));
    fit(); const t = await loadTile(simpleFirst && !d.v ? city.at.get(Math.floor(Simple.START.x / TS) + ',' + Math.floor(Simple.START.y / TS)) : d.v ? city.at.get(Math.floor((V.x + X0) / TS) + ',' + Math.floor((V.y + Y0) / TS)) ?? ti : ti); try { await landing(); } catch (e) { tip(NOT.data); } $('loadp').value = 1; $('load').hidden = true; requestAnimationFrame(frame);
    if (simpleFirst && !advStarted) { toSimple(); return; }
    if (d.s) { plans.restore(d.p); clean(); let old = false; d.s.forEach(s => { if (s.safe !== landV()) old = true; run(s); if (!(s.res && s.res.land)) setSite(s); }); if (old) reapply(); (d.sel || []).forEach(k => lotOf(k) && sel.add(k)); after(); if (simpleFirst) toSimple(); }
    else { demo(); }
  } catch (e) { console.error(e); $('load').hidden = false; $('loadt').textContent = 'The map data did not load. Check your connection and reload the page.'; $('loadp').hidden = true; }
}
const START = [401200, 140500, 'SIX', 85, -.5];
// Advanced opens on its usual example the first time it is shown.
function demo() { advStarted = true; const S = START; const x = S[0] - X0, y = S[1] - Y0; for (const T_ of tiles.values()) for (const l of T_.lots) { const q = bbox(l.ring); if (Math.hypot((q[0] + q[2]) / 2 - x, (q[1] + q[3]) / 2 - y) < S[3]) sel.add(l.k); }
      $('zone').value = S[2]; rezone(S[2]); hist.length = 0; $('undo').disabled = true; Object.assign(V, { x, y, d: 210, pitch: .4, yaw: S[4] }); redraw(); }

// ---------- two modes over one map ----------
// Each mode keeps its own changes, selection, history and camera. Only one of them is on the map at a time.
let smp = null, stash = null, advStarted = false, camOf = {};
const keepCam = () => { const { st, ...v } = V; return { ...v, st: st ? { ...st } : null }; };
function toSimple() {
  if (smp) return; if (picking) mode(false); adding = false; $('add').setAttribute('aria-pressed', false); if (peek) hold(false); pass++;
  if (advStarted) camOf.adv = keepCam(); stash = { sites: [...sites], siteOf: [...siteOf], sel: [...sel], groupsSel, skipped, curZone }; sites.clear(); siteOf.clear(); sel.clear(); groupsSel = null; fly = null;
  if (camOf.simple) Object.assign(V, camOf.simple); document.body.classList.add('simple'); smp = Simple.open(simpleMap); size(); after();
}
async function toAdvanced() {
  if (!smp) return; if (peek) simpleMap.before(false); if (picking) mode(false); camOf.simple = keepCam(); U.mark.value = $('mark').checked ? 1 : 0; smp.close(); simpleMap.clear(); smp = null; sites.clear(); siteOf.clear(); fly = null; document.body.classList.remove('simple');
  const q = stash; stash = null; q.sites.forEach(([k, v]) => sites.set(k, v)); q.siteOf.forEach(([k, v]) => siteOf.set(k, v)); sel.clear(); q.sel.forEach(k => sel.add(k)); groupsSel = q.groupsSel; skipped = q.skipped; curZone = q.curZone; size();
  if (!advStarted) { const ti = city.at.get(Math.floor(START[0] / TS) + ',' + Math.floor(START[1] / TS)); try { await loadTile(ti); } catch (e) { tip('Part of the map did not load. Check your connection and reload the page.'); return; } if (smp || advStarted) return; demo(); }
  else { Object.assign(V, camOf.adv || {}); if ([...plans.list()].some(p => [...p.lots].some(k => !lotOf(k))) || !sites.size && plans.size) reapply(); else after(); }
  redraw();
}

// What Simple mode may do to the map. Changed lots live in siteOf (hides today's building everywhere). Real fronts are drawn only for cells near the view;
// every other new building is one of Far's boxes. sites holds just the ones drawn up close.
const simpleMap = (() => {
  // A cell holds what is on the map now (cur) and, close by, what is to replace it (want). The new fronts are finished out of sight first. Then today's
  // buildings leave and the new ones rise out of the ground, fully detailed, between two pictures. Far cells switch at once to Far's boxes.
  const CW = 250, RISE = 900, cells = new Map(), made = new Map(), NONE = new Map(); let plan = new Map(), grow0 = 0, later = 0, washes = new Map(), washOn = true, ready = [], waves = [], sent = 0, begun = 0, turn = 0, held = null, only = null;
  const cellOf = c => Math.floor(c[0] / CW) + ',' + Math.floor(c[1] / CW), washM = new T.MeshBasicMaterial({ color: '#23507a', transparent: true, opacity: .34, side: T.DoubleSide, depthWrite: false, depthTest: false });
  const same = (a, b) => a && b && (a === b || a.z === b.z && a.shops === b.shops), tileOf = k => Math.floor(k / 100000), toss = g => { if (g) { g.children.forEach(m => m.geometry.dispose()); nb.remove(g); } };
  const undraw = c => { if (!c.grp) return; toss(c.grp); c.grp = null; c.trees = []; for (const k of c.cur.keys()) { sites.delete(k); if (farCity) farCity.plan(k, true); } };
  const site = (k, p) => { let m = made.get(k); if (!m || !same(m.p, p) || m.rows !== rows.on) { const l = lotOf(k); if (!l) return null; made.set(k, m = { p, rows: rows.on, s: SimpleEngine.design(l, p.z, p.shops, p.front) }); m.s.calm = true; look(m.s); } return m.s; };
  // The finished meshes for one cell. `from`: what stood there before; sites that differ from it are marked to rise.
  function make(c, L, from) {
    rowMat(); kitM = kitM || Kit.material(U); const B = Kit.buffer(), G = builder(), grp = new T.Group(), S = [], R = [];
    for (const [k, p] of L) { const s = site(k, p); if (!s || !s.res.fps) continue; const n = B.n, i = B.i.length; B.flat = null; drawSite(B, G, s, hex(zoneColor(p.z))); S.push([k, s, n, B.n]); if (from && !same(from.get(k), p)) R.push([n, B.n, i, B.i.length, B.flat]); }
    let rising = null; if (B.n) { const g = Kit.geometry(B), m = new T.Mesh(g, kitM); g.computeBoundingSphere(); m.layers.enable(1); grp.add(m);
      if (R.length) { const up = new Float32Array(B.n); for (const [n0, n1, i0, i1, flat] of R) { let H = 0; for (let v = n0; v < n1; v++) H = Math.max(H, B.p[v * 3 + 1]); up.fill(H + .4, n0, n1);
        for (let i = i0; i < i1; i += 3) { const a = B.i[i], b = B.i[i + 1], d = B.i[i + 2]; if (Math.max(B.p[a * 3 + 1], B.p[b * 3 + 1], B.p[d * 3 + 1]) < .5) up[a] = up[b] = up[d] = 0; } for (const [a, b] of flat || []) up.fill(0, a, b); }   // paths, lawns and fences are there from the start
        g.setAttribute('up', new T.BufferAttribute(up, 1)); rising = m; } }
    if (B.n) grp.S = S; if (only) mute(grp);
    if (G.n) { padM.side = T.DoubleSide; const m = new T.Mesh(geo(G), padM); m.frustumCulled = false; grp.add(m); }
    return { c, L, grp, trees: B.trees || [], S, rising, fine: S.map(a => a[0]).filter(k => Stage.fineSet.has(k)).join() };
  }
  // Only the chosen sites keep the red tint; the rest show their natural color.
  function mute(grp) { const g = grp.S && grp.children[0].geometry; if (!g) return; const a = new Float32Array(g.attributes.position.count); if (only) for (const [k, , n0, n1] of grp.S) if (!only.has(k)) a.fill(1, n0, n1); if (g.attributes.off) { g.attributes.off.array.set(a); g.attributes.off.needsUpdate = true; } else g.setAttribute('off', new T.BufferAttribute(a, 1)); }
  function place(d) { const c = d.c; toss(c.grp); for (const k of c.cur.keys()) { sites.delete(k); siteOf.delete(k); } c.cur = d.L; c.grp = d.grp; c.trees = d.trees; c.fine = d.fine; c.old = false; c.want = null; for (const k of d.L.keys()) siteOf.set(k, k); for (const [k, s] of d.S) sites.set(k, s); nb.add(d.grp); }
  const drawn = tls => { if (farCity) for (const c of cells.values()) if (c.grp) for (const k of c.cur.keys()) if (!tls || tls.has(tileOf(k))) farCity.plan(k, false); };
  function boxes(fresh, tls) { if (!farCity) return; const L = []; for (const c of cells.values()) for (const [k, p] of c.cur) if (!tls || tls.has(tileOf(k))) L.push([k, p.b]); farCity.plans(L, fresh, tls); if (only) farCity.only(only); drawn(tls); farCity.showPlans(!peek); }
  const yards = () => { if (N) N.yardTrees(peek ? [] : [...cells.values()].flatMap(c => c.grp ? c.trees : [])); };
  const settle = () => { if (N) N.changed(); Look.equip(); Stage.sync(); redraw(); };
  const waiting = () => [...cells.values()].filter(c => c.want), drop = () => { for (const d of ready) toss(d.grp); ready = []; }, finish = () => { for (const w of waves) for (const m of w.ms) m.material = kitM; waves = []; };
  const span = () => V.st ? 600 : V.d < 2200 ? Math.min(1500, 500 + V.d * .7) : 0;
  // nearest first, what is on screen before what is not
  const rank = L => { const f = focus(), p = new T.Vector3(); for (const c of L) { c.at = Math.hypot(c.x - f[0], c.y - f[1]); p.set(c.x, 0, -c.y).project(cam); c.pr = c.at + (Math.abs(p.x) < 1.1 && Math.abs(p.y) < 1.2 && p.z < 1 || c.at < 180 ? 0 : 1e4); } return L.sort((a, b) => a.pr - b.pr); };
  function send() {   // everything finished so far arrives together
    const T_ = new Set(), ms = []; for (const d of ready) { for (const L of [d.c.cur, d.L]) for (const k of L.keys()) T_.add(tileOf(k)); place(d); if (d.rising) ms.push(d.rising); } ready = []; sent = performance.now();
    boxes(null, T_); for (const i of T_) { const t = tiles.get(i); if (t) hideOld(t); } if (farCity) farCity.sync(); yards();
    if (ms.length && !still) { const lift = { value: 1 }, mat = new T.ShaderMaterial({ extensions: { derivatives: true }, side: kitM.side, uniforms: { ...kitM.uniforms, lift }, vertexShader: kitM.vertexShader, fragmentShader: kitM.fragmentShader }); for (const m of ms) m.material = mat; waves.push({ ms, lift, mat, t: 0, n: 0 }); }
    settle();
  }
  // While something waits: build for a few milliseconds a frame, send it off in small batches.
  function step(now, mv) {
    if (peek || !cells.size || rows.wait) return; let W = waiting(); if (!W.length) return; if (mv && ++turn % 4) return; if (!begun) { begun = now; sent = now;
      // choose the full-depth fronts for the finished scene, so none is redrawn after it has risen
      const f = focus(), low = V.st ? !(V.st.eye > 260) : V.d < 420; if (low) { const A = new Map(); for (const c of cells.values()) if (Math.hypot(c.x - f[0], c.y - f[1]) < 360) for (const [k, p] of c.want || c.cur) { const s = lotOf(k) && site(k, p); if (s) A.set(k, s); } Stage.fine(A, f, true); } }
    const has = new Set(ready.map(d => d.c)), t0 = performance.now(); W = rank(W.filter(c => !has.has(c)));
    for (const c of W) { ready.push(make(c, c.want, c.rise && !still ? c.cur : null)); if (performance.now() - t0 > 12) break; }
    const left = W.length && ready.length < has.size + W.length; if (!left || now - sent > (sent === begun ? 160 : 420)) { send(); if (!left) begun = 0; } else redraw();
  }
  const M = {
    land: landing, motion: Motion, V, focus, redraw, tip, lotOf, tiles, go, ground, title, get far() { return farCity; }, get city() { return city; }, origin: () => [X0, Y0], toAdvanced, draw: b => mode(b), get drawing() { return picking; }, view: () => { const r = cv.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; },
    // Show these buildings and nothing else. Whatever does not change keeps its drawing and stays still. A newer call drops what an older one had not shown yet.
    show(next, rise) {
      if (self.Examples && Examples.plan) next = Examples.plan;   // two of the examples stand on hand-drawn lots, not on what the engine worked out
      if (!rows.on && !(self.Examples && Examples.on)) for (const p of next.values()) if (ROWS.includes(p.z)) { askRows(); break; }
      drop(); begun = 0; plan = next; for (const k of [...made.keys()]) if (!next.has(k)) made.delete(k);
      const by = new Map(), fresh = new Set(), now = [], close = []; for (const [k, p] of next) { const c = farCity ? farCity.center(k) : (l => l && l.ring[0])(lotOf(k)); if (!c) continue; const q = cellOf(c); (by.get(q) || by.set(q, new Map()).get(q)).set(k, p); }
      for (const q of by.keys()) if (!cells.has(q)) { const [x, y] = q.split(',').map(Number); cells.set(q, { x: (x + .5) * CW, y: (y + .5) * CW, cur: new Map(), want: null, grp: null, trees: [], old: false }); }
      for (const [q, c] of cells) { const w = by.get(q) || NONE; c.want = null; if (w.size === c.cur.size && [...w].every(([k, p]) => same(c.cur.get(k), p))) { if (w.size) c.cur = w; else cells.delete(q); continue; } c.id = q; (w.size ? close : now).push(c); c.next = w; }
      let n = 0; const R = peek ? 0 : span(); for (const c of rank(close)) { n += c.next.size; if (c.at < R && n <= 1100 && [...c.next.keys()].every(lotOf)) { c.want = c.next; c.rise = rise; } else now.push(c); }
      for (const c of now) { undraw(c); for (const k of c.cur.keys()) siteOf.delete(k); for (const [k, p] of c.next) { siteOf.set(k, k); if (!same(c.cur.get(k), p)) fresh.add(k); } c.cur = c.next; if (!c.cur.size) cells.delete(c.id); }
      if (now.length) { boxes(rise && !still ? fresh : null); for (const t of tiles.values()) hideOld(t); if (farCity) farCity.sync(); if (rise && !still && farCity && fresh.size) { grow0 = performance.now(); farCity.grow.value = .02; } } yards(); settle();
    },
    // One cell a turn, nearest first, once its map tile is here. For places the camera has just come to; no movement.
    tick() {
      if (peek || begun || waves.length || waiting().length) return; const st = V.st, f = focus(), reach = span(), near = []; let n = 0;
      for (const c of cells.values()) { c.at = Math.hypot(c.x - f[0], c.y - f[1]); if (c.grp && c.at > reach + 450) { undraw(c); later = 1; } else if (c.at < reach) near.push(c); }
      near.sort((a, b) => a.at - b.at); const t0 = performance.now(), again = c => { place(make(c, c.cur, null)); for (const k of c.cur.keys()) if (farCity) farCity.plan(k, false); later = 1; };
      for (const c of near) { n += c.cur.size; if (n > 1100) { if (c.grp) { undraw(c); later = 1; } continue; } if (c.grp && !c.old || ![...c.cur.keys()].every(lotOf)) continue; again(c); if (performance.now() - t0 > 14) { redraw(); return; } }
      if (Stage.fine(sites, f, st ? !(st.eye > 260) : V.d < 420)) for (const c of cells.values()) if (c.grp && c.fine !== [...c.cur.keys()].filter(k => Stage.fineSet.has(k)).join()) again(c);
      if (later) { later = 0; yards(); for (const t of tiles.values()) hideOld(t); settle(); }
    },
    busy: () => !!grow0 || waves.length > 0 || !peek && (waiting().length > 0 || later > 0 || [...cells.values()].some(c => c.old && c.grp)), count: () => ({ changed: plan.size, drawn: sites.size, cells: cells.size, built: [...cells.values()].filter(c => c.grp).length, waiting: waiting().length, rising: waves.length, groups: nb.children.length, shown: siteOf.size }),
    grow(now, mv) {
      step(now, mv); if (grow0) { const k = Math.min(1, (now - grow0) / 750); if (farCity) farCity.grow.value = Math.max(.02, 1 - (1 - k) ** 3); if (k >= 1) grow0 = 0; redraw(); }
      for (const w of [...waves]) { if (!w.t) { if (++w.n > 1) w.t = now; redraw(); continue; } const k = held != null ? held : Math.min(1, (now - w.t) / RISE); w.lift.value = (1 - k) ** 3; if (k >= 1) { for (const m of w.ms) m.material = kitM; w.mat.dispose(); waves.splice(waves.indexOf(w), 1); } redraw(); }
    },
    only(set) { only = set; for (const c of cells.values()) if (c.grp) mute(c.grp); if (farCity) farCity.only(set); redraw(); },
    low: () => waves.some(w => w.lift.value > .3),   // still mostly underground: its shadow waits
    pose(k) { held = k; redraw(); },   // for tests and pictures: hold the rise at k (0 to 1), or null to let it run
    before(b) { if (peek === b) return; peek = b; if (b) finish(); nb.visible = !b; for (const t of tiles.values()) hideOld(t); if (farCity) { farCity.showPlans(!b); farCity.sync(); } yards(); settle(); },
    redo() { for (const c of cells.values()) if (c.grp) c.old = true; redraw(); }, farReady() { boxes(); },
    wash(ti, a) { const o = washes.get(ti); if (o) { scene.remove(o); o.geometry.dispose(); washes.delete(ti); } if (!a || !a.length) return; const c = city.tiles[ti], p = new Float32Array(a.length / 2 * 3); for (let i = 0, j = 0; i < a.length; i += 2) { p[j++] = a[i]; p[j++] = 0; p[j++] = -a[i + 1]; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); const m = new T.Mesh(g, washM); m.position.set(c[0] * TS - X0, .35, -(c[1] * TS - Y0)); m.renderOrder = 2; m.visible = washOn; scene.add(m); washes.set(ti, m); redraw(); },
    clearWash() { for (const m of washes.values()) { scene.remove(m); m.geometry.dispose(); } washes.clear(); redraw(); }, highlight(v) { washM.visible = v || !washM.quiet; redraw(); },
    // quiet: a light tint for the chosen area while changes are showing. Red is kept for the changes themselves.
    showWash(v, quiet) { washOn = v; washM.quiet = !!quiet; washM.opacity = quiet ? .18 : .34; washM.visible = !quiet || Simple.tint({ st: 1 }) > 0; for (const m of washes.values()) m.visible = v; redraw(); },
    clear() { drop(); finish(); begun = 0; only = null; for (const c of cells.values()) undraw(c); cells.clear(); made.clear(); plan = new Map(); boxes(); M.clearWash(); yards(); nb.visible = true; peek = false; if (farCity) farCity.grow.value = 1; grow0 = 0; }
  };
  return M;
})();
$('shot').onclick=()=>{
  place(); N.dome.position.copy(cam.position); N.trees(true); N.maps();
  const was=ov.visible; ov.visible=false;
  try{Contact.render(ren,scene,cam,V);Facades.frame(cv,'Rezone-DC-'+(chosen()[0]?.adr||'overview'));}
  finally {ov.visible=was;redraw();}
};
$('survey').onclick=()=>window.open('facades.html?address='+encodeURIComponent(chosen()[0]?.adr||''),'_blank','noopener');
let tourRequest=0;
async function tour(index){
  const ticket=++tourRequest;
  try{
    const a=Frontages.areas[index].address, split=a.indexOf(' '), num=a.slice(0,split),street=a.slice(split+1);
    const row=(await getBook()).find(q=>q[0]===street);
    const [,ti,li]=row[1].split(';').map(s=>s.split(',')).find(q=>q[0]===num);
    const tile=await loadTile(+ti);
    if(ticket!==tourRequest)return;
    if(picking)mode(false);
    $('hits').hidden=true;$('q').value=title(a);
    const lot=tile.lots[+li];choose(lot);
    if(!$('fine').checked)$('fine').click();
    if(V.st)leave();
    lookAt();
    const until=performance.now()+8000;
    function arrive(){
      if(ticket!==tourRequest||!sel.has(lot.k))return;
      if((fly||!tile.near)&&performance.now()<until){requestAnimationFrame(arrive);return}
      // Use the reviewed camera on both visits regardless of tree tile arrival.
      stand(index===0 ? -14.65 : -9.8);
    }
    arrive();
  }catch(e){console.warn(e);tip('Could not load this street. Try searching by address.')}
}
$('tour18').onclick=()=>tour(0);$('tour8').onclick=()=>tour(1);
// Camera bookmarks refer to an existing footprint and include its lot check.
const bookmarks={
  swann:[264,92,118,'0177    0123',85,0,.43],
  mlk:[265,91,612,'0375    0128',151,-.59,.4],
  market:[266,90,1252,'0872    0063',133,1.1,.42],
  eastern:[267,90,34,'1095    0800',195,-.36,.42],
  reagan:[264,90,47,'0257    0824',380,2.7,.66],
  hoover:[265,90,87,'0378    0852',295,.62,.56],
  audi:[265,88,74,'0665    0027',345,-.64,.94],
  nats:[266,89,15,'0705    0804',423,2.65,1.1]
};
$('places').onchange=async function(){
  const key=this.value, mark=bookmarks[key];this.value='';if(!mark||!city)return;
  const [tx,ty,i,ssl,d,yaw,pitch]=mark,ticket=++tourRequest;
  try{
    const t=await loadTile(city.tiles.findIndex(([x,y])=>x===tx&&y===ty));
    if(ticket!==tourRequest)return;
    const b=t.b[i],lot=t.lots[b.lot];
    if(lot.ssl!==ssl)throw Error('Bookmark data version mismatch');
    if(picking)mode(false);
    if(V.st)leave();
    $('hits').hidden=true;$('q').value=title(lot.adr);choose(lot);
    if(!$('fine').checked)$('fine').click();
    const xs=b.r.map(p=>p[0]),ys=b.r.map(p=>p[1]);
    go({x:t.gx+(Math.min(...xs)+Math.max(...xs))/2,y:t.gy+(Math.min(...ys)+Math.max(...ys))/2,d,yaw,pitch});
  }catch(e){console.warn(e);tip('This view is unavailable. Try the address search.')}
};

// ---------- visual settings and measurements, for development ----------
let lookPass=0;
let rebuilding=0, drewAt=0, drewFor=0;   // while every loaded square is rebuilt, a resting map is drawn less often, so the work is not kept waiting
async function restyle(){ rebuilding++; try { return await restyle_(); } finally { rebuilding--; redraw(); } }
async function restyle_(){
  const n=++lookPass, f=focus(), T0=performance.now(), at=tileLog.length, sz=resized; let hid=document.hidden; const hh=()=>{ hid=true; }; document.addEventListener('visibilitychange',hh); $('visMsg').textContent='Redrawing…';
  for(const ti of [...tiles.values()].sort((a,b)=>far(a,f)-far(b,f)).map(t=>t.ti)){ if(n!==lookPass)return; if(tiles.has(ti))try{await loadTile(ti,true)}catch(e){/* the old tile stays */} }
  document.removeEventListener('visibilitychange',hh); if(n!==lookPass)return; after(); $('visMsg').textContent='';
  const L=tileLog.slice(-tiles.size).filter(t=>t.fresh), S=k=>L.reduce((s,t)=>s+(t[k]||0),0); return restyle.last={ squares:L.length, wall:Math.round(performance.now()-T0), files:S('files'), read:S('read'), build:S('build'), wait:S('wait'), draw:S('draw'), hidden:hid, resized:resized-sz };
}
function visuals(){
  const paint=SEG('paint'), records=SEG('evid')!=='off', S=Frontages.settings, change=S.paint!==paint||S.records!==records; S.paint=paint; S.records=records; return change?restyle():Promise.resolve();
}
for(const n of ['paint','evid'])document.querySelectorAll(`input[name=${n}]`).forEach(e=>{ e.checked=e.value===(n==='paint'?Frontages.settings.paint:Frontages.settings.records?'on':'off'); e.onchange=visuals; });
$('houses').onchange=e=>N.houses(e.target.checked);
// Fixed cameras in the city's own coordinates (EPSG:26985, meters), shared by the panel and tests/baseline.py.
const VIEWS={
  marketAir:{name:'Eastern Market, from above',x:400408,y:135464,d:300,pitch:.45,yaw:1.1}, marketStreet:{name:'Eastern Market, 8th Street SE',street:1,x:400424.8,y:135490.2,yaw:1.816,pitch:.076,sight:28.2},
  dupontAir:{name:'Dupont Circle, from above',x:396231,y:137975,d:420,pitch:.5,yaw:.3}, dupontStreet:{name:'Dupont Circle, Q Street NW',street:1,x:396633.2,y:138151.2,yaw:-2.864,pitch:.156,sight:25.4},
  navyAir:{name:'Navy Yard, from above',x:399900,y:134450,d:420,pitch:.5,yaw:-.3}, navyStreet:{name:'Navy Yard, Van Street SE',street:1,x:399191.6,y:134143,yaw:1.801,pitch:.349,sight:43},
  downtownAir:{name:'Downtown, from above',x:396900,y:137300,d:700,pitch:.45,yaw:.3}, downtownStreet:{name:'Downtown, H Street NW',street:1,x:397668.3,y:136851.7,yaw:-1.255,pitch:.45,sight:31.6},
  petworthAir:{name:'Petworth, from above',x:398100,y:141540,d:300,pitch:.45,yaw:.8}, petworthStreet:{name:'Petworth, 7th Street NW',street:1,x:398115.8,y:141538.4,yaw:1.819,pitch:.086,sight:24.9}
};
for(const k in VIEWS)$('bview').add(new Option(VIEWS[k].name,k));
function view(k){ const v=VIEWS[k]; if(!v)return false; fly=null; const x=v.x-X0,y=v.y-Y0; if(v.street){ V.x=x; V.y=y; V.st={sight:v.sight,x,y,yaw:v.yaw,pitch:v.pitch}; } else { V.st=null; Object.assign(V,{x,y,d:v.d,pitch:v.pitch,yaw:v.yaw}); } $('street').setAttribute('aria-pressed',!!V.st); redraw(); return true; }
$('bview').onchange=e=>view(e.target.value);
// One full frame, counted. Hidden far shells of detailed or rezoned buildings stay in the totals, because they are still sent to the GPU.
function stats(runs=0){
  const I=ren.info, gl=ren.getContext(), px=new Uint8Array(4), auto=I.autoReset, read=()=>({triangles:I.render.triangles,calls:I.render.calls});
  I.autoReset=false; place(); N.dome.position.copy(cam.position); N.trees(true); N.changed(); I.reset(); N.maps(); const passes=read(); I.reset(); Contact.render(ren,scene,cam,V); const main=read(); I.autoReset=auto;
  const time=redo=>{ const ms=[]; for(let i=0;i<runs;i++){ const t=performance.now(); if(redo)N.changed(); N.maps(); Contact.render(ren,scene,cam,V); gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px); ms.push(performance.now()-t); } ms.sort((a,b)=>a-b); return runs?+ms[ms.length>>1].toFixed(1):null; }; time(false);
  const frameMs=time(false), shadowFrameMs=time(true);
  const seenG=new Set(), seenT=new Set(); let geometry=0, texture=0;
  const add=t=>{ if(!t)return; if(t.isWebGLRenderTarget){add(t.texture);add(t.depthTexture);return} if(Array.isArray(t)){t.forEach(add);return} if(!t.isTexture||seenT.has(t))return; seenT.add(t); const i=t.image; if(i&&i.width)texture+=i.width*i.height*4*(t.generateMipmaps&&!t.isDepthTexture?4/3:1); };
  scene.traverse(o=>{ const g=o.geometry; if(g&&!seenG.has(g)){ seenG.add(g); for(const a of [...Object.values(g.attributes),g.index])if(a){ const q=a.array||a.data?.array; if(q)geometry+=q.byteLength; } } if(o.instanceMatrix)geometry+=o.instanceMatrix.array.byteLength; for(const m of [].concat(o.material||[]))for(const u of Object.values(m.uniforms||{}))add(u.value); });
  let buildings=0, detailed=0, lots=0; for(const t of tiles.values()){ lots+=t.lots.length; for(const b of t.b){ if(b.s&&b.s.gone)continue; buildings++; if(b.det)detailed++; } }
  const dbg=gl.getExtension('WEBGL_debug_renderer_info'), MB=n=>Math.round(n/1048576);
  return { main, passes, tiles:tiles.size, buildings, detailed, lots, trees:N.trees_.reduce((a,b)=>a+b,0), rezoned:sites.size, geometryMB:MB(geometry), textureMB:MB(texture), heapMB:performance.memory?MB(performance.memory.usedJSHeapSize):null,
    frameMs, shadowFrameMs, size:[cv.width,cv.height], gpu:dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):'not reported', settled:!N.busy()&&!loading.size };
}
$('measure').onclick=()=>{ const q=stats(20), M=n=>(n/1e6).toFixed(2)+' million', k=$('bview').value;
  $('measured').textContent=[(k?VIEWS[k].name:'Current view')+(q.settled?'':' (still loading, so measure again)'),`${q.frameMs} ms per frame (${Math.round(1000/q.frameMs)} per second), or ${q.shadowFrameMs} ms when shadows are redrawn`,`${M(q.main.triangles)} triangles in ${nf(q.main.calls)} draw calls, plus ${M(q.passes.triangles)} in ${nf(q.passes.calls)} for shadows`,`${nf(q.buildings)} buildings loaded, ${nf(q.detailed)} in full detail`,`About ${nf(q.geometryMB)} MB of shapes and ${nf(q.textureMB)} MB of images`,`${q.size.join(' × ')} pixels on ${q.gpu}`].join('\n'); };
// After sleep or a driver reset the browser can lose the graphics card and get it back empty. What the page no longer holds is made again here.
cv.addEventListener('webglcontextrestored', () => { Look.again(); if (self.StreetParts) StreetParts.again(); if (self.Detail) Detail.again(); if (self.Probe) Probe.free(); if (N) N.changed(); redraw(); });
self.rezone = { useKit: m => { const was = kitM; kitM = m; return was; }, Motion, get drawn() { const q = Contact.small; return q ? [q.w, q.h] : [cv.width, cv.height]; }, place, fit: () => fit(), get peek() { return peek; }, get full() { const b = native(); return [Math.floor($('map').clientWidth * b), Math.floor($('map').clientHeight * b)]; }, tileLog, get resized() { return resized; }, redraw, quality: () => { Motion.need = 0; fit(); }, get asleep() { return !!asleep; }, U, ren, scene, cam, plans, reapply, stats, restyle, view, VIEWS, visuals, frontage:()=>Frontages.describe(chosen()[0]?.frontage), get N() { return N; }, buildNew, nb, V, tiles, sites, sel, loadTile, choose, rezone, lotOf, lotAt, simpleMap, toSimple, toAdvanced, get simple() { return smp; }, get far() { return farCity; }, get moving() { return moving(); }, get frames() { return frames; }, get city() { return city; } };
hot && hot.ready ? hot.ready(start) : start(hot && hot.data);
}
if (Look.sync) Look.sync();
