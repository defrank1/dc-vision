// Round 7B/7C: one lighting, sky, material and glass model shared by every surface. Each part has its own switch, and with all of
// them off the page draws Round 6.1 exactly. Light is worked out in linear units; the last step converts to screen color once.
(root => {
  const T = root.THREE, KEY = 'rezone-dc.look.v1';
  const lin = h => { const c = new T.Color(h); return new T.Vector3(c.r ** 2.2, c.g ** 2.2, c.b ** 2.2); }, dir = (az, el) => { az *= Math.PI / 180; el *= Math.PI / 180; return new T.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); };
  // Sun compass bearing and height in degrees; sun strength on a surface facing it; sky light from above; light bounced off the ground; horizon and zenith color; haze per km; cloud amount; shadow blur.
  const PRESETS = {
    day: { name: 'Clear afternoon', az: 222, el: 48, sun: [1.22, 1.125, .97], sky: [.215, .252, .312], gnd: [.135, .126, .11], hor: '#c3d4e2', zen: '#4f83ba', haze: .062, cloud: .62, soft: 1, expo: 1 },
    morning: { name: 'Soft morning', az: 102, el: 27, sun: [1.02, .87, .68], sky: [.255, .285, .335], gnd: [.13, .118, .10], hor: '#dcdcd6', zen: '#7ba0c2', haze: .085, cloud: .5, soft: 1.8, expo: 1.2 },
    golden: { name: 'Golden hour', az: 262, el: 13, sun: [1.30, .86, .50], sky: [.235, .255, .315], gnd: [.13, .105, .08], hor: '#e8d3b4', zen: '#6f94bb', haze: .075, cloud: .55, soft: 1.5, expo: 1.1 },
    overcast: { name: 'Bright overcast', az: 200, el: 58, sun: [.10, .10, .10], sky: [.80, .82, .85], gnd: [.20, .195, .185], hor: '#dfe3e5', zen: '#c3cad0', haze: .095, cloud: 0, soft: 6, expo: 1 },
    // Round 9A.1: low sun a little past southwest, a position the sun really has here on a few afternoons around mid-October and late February.
    late: { name: 'Late afternoon', az: 242, el: 18, sun: [1.42, 1.11, .80], sky: [.245, .272, .330], gnd: [.158, .135, .108], hor: '#ead9bf', zen: '#5f8dbd', haze: .068, cloud: .6, soft: 1.3, expo: 1.06, glow: 1 },
    night: { name: 'Night', az: 215, el: 42, sun: [.030, .036, .052], sky: [.024, .029, .044], gnd: [.020, .016, .011], hor: '#2b303d', zen: '#0a0f1c', haze: .07, cloud: 0, soft: 2.5, expo: 1.25 }
  };
  const SW = { light: 'Natural light and color', shade: 'Finer shadows', air: 'Sky and haze', surf: 'Photographic materials', glass: 'Glass reflections', roof: 'Cleaner roofs' };
  const Q = {}; for (const k in SW) Q['q_' + k] = { value: 1 };
  const u = { ...Q, sunD: { value: new T.Vector3() }, sunC: { value: new T.Vector3() }, skyC: { value: new T.Vector3() }, gndC: { value: new T.Vector3() }, horC: { value: new T.Vector3() }, zenC: { value: new T.Vector3() }, haze: { value: 0 }, soft: { value: 1 }, expo: { value: 1 }, dayL: { value: 1 }, shN: { value: null }, shQ: { value: new T.Matrix4() }, shW: { value: new T.Vector4(1, 1, 1, 0) }, matA: { value: null }, matB: { value: null }, matOn: { value: 0 }, roofH: { value: null }, roofB: { value: new T.Vector4(0, 0, -1, -1) }, near2: { value: 1 }, lite: { value: 0 }, rawR: { value: 0 },
    // Round 9A.1, all off (v91 = 0) unless a design that asks for the new rendering is on view. pb*: the street around it, seen once from its front. sv*: how much open sky each point near it sees. rm9: room brightness, curtains, lamps, shop brightness.
    v91: { value: 0 }, pbC: { value: new T.CubeTexture() }, pbP: { value: new T.Vector3() }, pbR: { value: 22 }, svT: { value: null }, svO: { value: new T.Vector4(0, 0, 0, 0) }, svA: { value: new T.Vector4(1, 0, 0, 1) }, svN: { value: new T.Vector4(1, 1, 1, 1) }, svS: { value: new T.Vector2(1, 1) }, rm9: { value: new T.Vector4(1, .5, .5, 1) }, glo: { value: 0 } };
  const state = { preset: 'day', on: Object.fromEntries(Object.keys(SW).map(k => [k, true])), quality: 'auto' }; let redraw = () => {}, changed = () => {};
  const GL = `
    uniform float lite,rawR,q_light,q_shade,q_air,q_surf,q_glass,q_roof,haze,soft,expo,dayL,matOn;uniform vec3 sunD,sunC,skyC,gndC,horC,zenC;uniform sampler2D shN,roofH;uniform mat4 shQ;uniform vec4 shW,roofB;uniform mediump sampler2DArray matA,matB;
    // v91: 0 the older drawing, 1 the new one while the street picture is still to come, 2 with it. svO.w: 0 no sky record yet, else the size of its cells in meters.
    uniform samplerCube pbC;uniform vec3 pbP;uniform float v91,pbR,glo;uniform sampler2D svT;uniform vec4 svO,svA,svN,rm9;uniform vec2 svS;
    float gSun;                     // sun reaching this point, kept for the overlay colors
    vec3 toL(vec3 c){return pow(max(c,0.),vec3(2.2));}vec3 toS(vec3 c){return pow(max(c,0.),vec3(1./2.2));}
    // The real street in a direction, from the picture taken in front of the building. The offset keeps it in place as you walk past.
    vec3 around(vec3 w,vec3 r,float lod){vec3 k=w+r*(pbR*mix(1.,14.,smoothstep(.12,.45,r.y))/max(.30,length(r.xz)))-pbP;return toL(textureLod(pbC,k,lod).rgb)/max(expo,.5);}
    bool near91(vec3 w){return v91>1.5&&distance(w,pbP)<75.;}
    float wh(vec3 p){p=fract(p*vec3(.1031,.1137,.0973));p+=dot(p,p.yzx+33.3);return fract((p.x+p.y)*p.z*9.);}
    vec3 unq(float q){return vec3(floor(q/16384.),mod(floor(q/128.),128.),mod(q,128.))/127.;}   // one observed roof color, 7 bits a channel
    // clear-sky brightness in a direction. The dome, the haze and window reflections all read it, so they always agree.
    vec3 skyL(vec3 d){float h=max(d.y,0.);vec3 c=mix(horC,zenC,1.-exp(-h*3.1));float g=max(dot(d,sunD),0.);c+=sunC*(.10*pow(g,6.)+.22*pow(g,60.))*(1.-.5*h);return c;}
    vec3 tone(vec3 c){c*=expo;float g_=dot(c,vec3(.2126,.7152,.0722));c*=mix(1.,smoothstep(-.10,.42,g_)*1.09,.42);float p=max(c.r,max(c.g,c.b));if(p>.62){float q=.62+.38*(1.-exp(-(p-.62)/.38));c*=q/p;c=mix(c,vec3(q),.22*(1.-1./(1.+1.4*(p-.62))));}return c;}
    // Distance haze: contrast and warm light fade first, and what replaces them is the sky behind.
    vec3 airL(vec3 c,vec3 w){vec3 r=w-cameraPosition;float D=length(r);vec3 d=r/max(D,.01);float lo=min(cameraPosition.y,w.y),up=abs(cameraPosition.y-w.y);float k=haze*.001*exp(-lo/900.)*(up>1.?(1.-exp(-up/900.))/(up/900.):1.);vec3 e=exp(-D*k*vec3(.82,1.,1.28));e=max(e-vec3(smoothstep(3500.,14500.,D)),0.);return c*e+skyL(normalize(vec3(d.x,max(d.y,.012),d.z)))*(1.-e);}
    vec3 dith(vec3 c){return c+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;}
    // near shadow map first (fine), then the wide one. World-anchored sampling keeps edges still while the camera moves.
    float tap(sampler2D m,vec2 p,float z){return step(z,dot(texture2D(m,p),vec4(1.,1./255.,1./65025.,1./16581375.)));}
    // Round 9A.1: an even 5 by 5 blend, with no random pattern, so slim rails and leaves keep a clean shadow.
    float tent(sampler2D m,vec3 p,float n){vec2 t=p.xy*n-.5,f=fract(t),b=(floor(t)+.5)/n;float s=0.;for(int i=0;i<5;i++)for(int j=0;j<5;j++){float k=(i==0?1.-f.x:i==4?f.x:1.)*(j==0?1.-f.y:j==4?f.y:1.);s+=k*tap(m,b+vec2(float(i-2),float(j-2))/n,p.z);}return s/16.;}
    float shadeOf(sampler2D m,vec3 p,float tx,float wide,float deep,vec3 w){float D_=distance(cameraPosition,w);if(D_>1400.)return tap(m,p.xy,p.z);   // specks from here on: one sample
      bool few=lite>.5||D_>600.;
      float j=wh(floor(w*17.)+.5)*6.283,cs=cos(j),sn=sin(j),far_=0.,n=0.;
      for(int i=0;i<4;i++){float a=float(i)*1.571+j;float d=dot(texture2D(m,p.xy+vec2(cos(a),sin(a))*tx*(few?2.:4.)),vec4(1.,1./255.,1./65025.,1./16581375.));if(d<p.z){far_+=p.z-d;n++;}}
      if(n<.5||n>3.5)return n<.5?1.:0.;   // fully lit or fully shaded: done after four samples
      float N_=few?5.:9.;float r=max(few?1.6:1.15,(n>0.?far_/n*deep:0.)*.011*soft/wide*.5/tx);r=min(r,9.)+ (soft-1.)*.5;float s=0.;
      for(int i=0;i<9;i++){if(float(i)>=N_)break;float a=float(i)*2.39996,q=sqrt((float(i)+.5)/N_)*r;vec2 o=vec2(cos(a),sin(a))*q;s+=tap(m,p.xy+vec2(o.x*cs-o.y*sn,o.x*sn+o.y*cs)*tx,p.z);}return s/N_;}
    `;
  const GL2 = `
    float sunFine(vec3 w,vec3 n){
      vec3 a=w+n*(shW.x*2.2+.03);vec3 p=(shQ*vec4(a,1.)).xyz*.5+.5;float e=max(abs(p.x-.5),abs(p.y-.5))*2.;
      vec3 b=w+n*(shW.y*2.2+.03);vec3 q=(shP*vec4(b,1.)).xyz*.5+.5;float f=max(abs(q.x-.5),abs(q.y-.5))*2.;
      float s=1.;if(f<1.&&q.z<1.&&(e>.86||shW.w<.5)){q.z-=(shW.y*.8+.05)/shW.z;s=mix(shadeOf(shM,q,shT,shW.y/shT*.5,shW.z,w),1.,smoothstep(.82,1.,f));}
      if(shW.w>.5&&e<1.&&p.z<1.){p.z-=(shW.x*.8+.035)/shW.z;float t=v91>.5&&lite<.5&&distance(cameraPosition,w)<70.?tent(shN,p,2048.):shadeOf(shN,p,1./2048.,shW.x*1024.,shW.z,w);s=mix(t,s,smoothstep(.86,1.,e));}
      return s;}
    // open sky above a point, from the height map: a tight ring for contact, a wide one for streets and yards
    float skyTop(vec3 w,vec3 n){if(shOn<.5)return 1.;vec2 c=(w.xz-hB.xy)/hB.z;if(max(abs(c.x),abs(c.y))>.96)return 1.;float o=0.,t=hB.z/512.;bool wide_=lite>.5||distance(cameraPosition,w)>700.;vec2 k=n.xz;float r0=max(1.1,t*1.6);
      for(int i=0;i<8;i++){float a=float(i)*.7854+.39;vec2 d=vec2(cos(a),sin(a));if(dot(d,k)<-.2)continue;for(int j=0;j<2;j++){if(wide_&&j==0)continue;float r=j==0?r0:9.;vec2 q=(w.xz+d*r+k*max(.6,t)-hB.xy)/hB.z*.5+.5;float h=unp(texture2D(hM,vec2(q.x,1.-q.y)))*hB.w;o+=clamp((h-w.y-.25)/(r*1.35),0.,1.)*(wide_?1.:j==0?.42:.58);}}
      return 1.-clamp(o/8.*(1.+.7*length(k)),0.,.70);}
    // Round 9A.1: open sky seen from a point, read from the record made around the building, so porches, recesses and the ground under a canopy shade as they should. Outside the record: the height map, as before.
    vec4 skyCell(float s,vec2 q){vec2 t=vec2(mod(s,svN.w),floor(s/svN.w));return texture2D(svT,(t*svN.xz+clamp(q,vec2(.5),svN.xz-.5))/svS);}
    float skyFine(vec3 w,vec3 n){if(v91<.5||svO.w<=0.||lite>.5)return skyTop(w,n);vec3 a=w+n*svO.w*1.25-svO.xyz;vec3 q=vec3(dot(a.xz,svA.xy),a.y,dot(a.xz,svA.zw))/svO.w;vec3 e=min(q,svN.xyz-q)*svO.w;float k=smoothstep(.2,2.5,min(e.x,e.z))*smoothstep(-.1,1.5,e.y+(q.y<svN.y*.5?9.:0.));if(k<=0.)return skyTop(w,n);
      float y=clamp(q.y-.5,0.,svN.y-1.),i=min(floor(y),svN.y-2.);vec4 c=mix(skyCell(i,q.xz),skyCell(i+1.,q.xz),y-i);float g=clamp((.5*c.a+dot(n,c.rgb-.5)+.04)/(.54+.5*n.y),0.,1.);return k>.999?g:mix(skyTop(w,n),g,k);}
    // light sent back by the sunny street, pavement and houses opposite, felt most where the sky is hidden
    // light off the surroundings, for the share of the view that is not open sky. So it never looks up: a floor or a lawn in a gap gets what the street gives, not a second sky
    vec3 back91(vec3 w,vec3 n,float g){return toL(textureLod(pbC,normalize(vec3(n.x,min(n.y,0.)-.25,n.z)),7.).rgb)/max(expo,.5)*(1.-g)*.85*(1.-smoothstep(45.,75.,distance(w,pbP)));}
    // sky from above, ground bounce from below, sun on top. Returns linear light.
    vec3 litL(vec3 a,vec3 n,vec3 w,float wrap,vec3 gn){float d=dot(n,sunD);d=max(wrap>0.?(d+wrap)/(1.+wrap):d*smoothstep(-.01,.14,dot(gn,sunD)),0.);float g=q_shade>.5?skyFine(w,gn):skyAt(w,gn),s=0.;gSun=1.;if(d>0.){gSun=shOn<.5?1.:q_shade>.5?sunFine(w,gn):sunAt(w+gn*.12);s=d*gSun;}
      float up=clamp(n.y*.5+.5,0.,1.);vec3 amb=mix(gndC*(.45+.55*g),skyC*g,up*up*(3.-2.*up));if(near91(w))amb+=back91(w,gn,g);return a*(amb+sunC*s);}
    vec3 litC(vec3 c,vec3 n,vec3 w,float wrap){if(q_light>.5)return litL(toL(c),n,w,wrap,n);
      float d=dot(n,normalize(vec3(-.45,.62,.64)));d=max(wrap>0.?(d+wrap)/(1.+wrap):d,0.);gSun=1.;if(d>0.)gSun=q_shade>.5&&shOn>.5?sunFine(w,n):sunAt(w+n*.12);float s=d*gSun,a=q_shade>.5&&shOn>.5?skyFine(w,n):skyAt(w,n);
      return c*(vec3(.60,.645,.71)*a*(.82+.18*n.y)+vec3(.84,.76,.62)*s);}
    // Round 6.1's light on an overlay color, so zoning and "new in red" keep exactly the colors they had.
    vec3 overL(vec3 z,vec3 n,vec3 w){return z*(vec3(.60,.645,.71)*skyAt(w,n)*(.82+.18*n.y)+vec3(.84,.76,.62)*max(dot(n,normalize(vec3(-.45,.62,.64))),0.)*gSun);}
    // Last step for every surface: night, window glow, haze, screen color.
    vec4 fin(vec3 c,vec3 glow,vec3 w,vec3 nt){
      if(q_light>.5){c+=toL(glow)*.75;c=q_air>.5?airL(c,w):mix(c,toL(sky),1.-exp(-pow(distance(cameraPosition,w)/fogD,2.)));return vec4(dith(toS(tone(c))),1.);}
      c=mix(c,c*nt,night)+glow;if(q_air>.5)return vec4(toS(airL(toL(c),w)),1.);
      return vec4(mix(c,sky,clamp(1.-exp(-pow(distance(cameraPosition,w)/fogD,2.)),0.,1.)),1.);}
    // --- materials: rgb detail around 1, relief as a tilted normal. A second, larger copy breaks up repeats. ---
    vec3 surf(float la,float m,vec2 uv,float seed,float D){if(D>(lite>.5?420.:900.))return vec3(1.);vec2 o=vec2(fract(seed*7.31),fract(seed*3.77));vec3 a=D<420.?toL(texture(matA,vec3(uv/m+o,la)).rgb)*2.:vec3(1.);float mid=dot(toL(texture(matA,vec3(uv/m*.173+o.yx,la),1.5).rgb)*2.,vec3(.333));float f=1.-smoothstep(60.,420.,D);return mix(vec3(1.),a,f)*mix(1.,mid,.32*(1.-smoothstep(500.,900.,D)));}
    vec3 tilt(float la,float m,vec2 uv,float seed,vec3 n,vec3 tu,vec3 tv,float k){vec2 o=vec2(fract(seed*7.31),fract(seed*3.77));vec2 b=texture(matB,vec3(uv/m+o,la)).rg*2.-1.;return normalize(n+(tu*b.x+tv*b.y)*k);}
    // --- glass: what the pane reflects, plus a simple room behind it. kind 0 homes, 1 shops, 2 curtain wall. g is 0..1 across the pane, S its size in meters ---
    vec3 glassL(vec2 g,vec2 S,float id,float kind,vec3 n,vec3 w,float ao,float sunHere,float D){
      vec3 e=normalize(cameraPosition-w),v=-e;float c0=max(dot(n,e),0.),F0=kind>1.8?.27:kind>1.5?.17:kind>.5?.13:.15,F=F0+(1.-F0)*pow(1.-c0,5.);
      vec3 wob=vec3(wh(vec3(id,3.,1.))-.5,(wh(vec3(id,5.,2.))-.5)*.6,wh(vec3(id,7.,3.))-.5)*(kind>1.5?.035:.02);vec3 r=reflect(v,normalize(n+wob));
      vec3 h=w+r*(26./max(.3,abs(dot(r,n))));float block=wh(vec3(floor(dot(h.xz,vec2(n.z,-n.x))/13.),4.,2.)),line=9.+block*17.;vec3 far_=mix(vec3(.17,.135,.11),vec3(.42,.39,.345),block)*(skyC*1.1+sunC*.45);
      vec3 rs=skyL(normalize(vec3(r.x,max(r.y,.03),r.z)));rs=mix(far_,rs,smoothstep(line-1.2,line+1.2,h.y));if(r.y<0.)rs=mix(gndC*1.5+sunC*.13+skyC*.10,far_,smoothstep(-.6,-.03,r.y));
      if(near91(w))rs=around(w,r,0.);float sp=pow(max(dot(r,sunD),0.),700.)*22.*sunHere;vec3 tint=kind>1.5?vec3(.62,.80,.86):vec3(.88,.92,.90);
      if(D>(lite>.5?90.:320.)){vec3 i2=vec3(.020,.022,.025)*dayL;if(kind>1.8){i2=i2*.8+vec3(.040,.064,.078)*dayL;rs=mix(rs,rs*vec3(.86,.98,1.10),.8)*1.35+vec3(.018,.026,.032)*dayL;}else i2=mix(i2,vec3(.56)*(skyC*ao*.62+gndC*.3+sunC*sunHere*.30),.86*step(.30,wh(vec3(id,11.,4.)))*smoothstep(.5,.55,g.y)*.8);return i2*tint*(1.-F)+rs*F+sunC*sp;}   // too far to see a room
      vec3 t=normalize(cross(vec3(0.,1.,0.),n)+1e-5);vec3 d=vec3(dot(v,t),v.y,max(-dot(v,n),.06));float deep=kind>1.5?7.:kind>.5?6.:3.8;vec3 room=vec3(max(S.x*1.25,3.2),max(S.y*1.2,2.8),deep);
      vec3 o=vec3(room.x*.5+(g.x-.5)*S.x,min(room.y-.1,(g.y)*S.y+(kind<.5?.75:.15)),0.);vec3 q=vec3((d.x>0.?room.x-o.x:o.x)/max(abs(d.x),1e-3),(d.y>0.?room.y-o.y:o.y)/max(abs(d.y),1e-3),room.z/d.z);float m=min(q.x,min(q.y,q.z));vec3 hit=o+d*m;
      float ra=wh(vec3(id,11.,4.)),rb=wh(vec3(id,13.,5.));vec3 wallc=mix(vec3(.55,.52,.46),vec3(.42,.45,.46),ra);vec3 in_=m==q.y?(d.y>0.?vec3(.66):vec3(.20,.14,.09)):m==q.z?wallc*.9:wallc*.75;in_*=exp(-hit.z*.38)*.34+.025;
      in_*=(skyC*ao*.9+gndC*.5)*1.25;if(D>140.)in_=mix(in_,vec3(.020,.022,.025)*dayL,smoothstep(140.,320.,D));
      if(kind<1.5||rb>.55){float s=step(.30,ra)*(kind<.5?1.:.6);float drop=1.-ra*.62;float bl=s*smoothstep(drop-.01,drop+.01,g.y);vec3 cloth=mix(vec3(.62,.60,.55),vec3(.50,.52,.53),rb)*(skyC*ao*.62+gndC*.3+sunC*sunHere*.30);if(kind<.5&&rb>.62){float x=min(g.x,1.-g.x);bl=max(bl,1.-smoothstep(.14,.16,x+.01*sin(g.y*40.)));cloth*=.82+.18*cos(g.x*70.);}in_=mix(in_,cloth,bl*(kind>1.5?.16:.86));}
      if(kind>1.8){in_=in_*.8+vec3(.040,.064,.078)*dayL;rs=mix(rs,rs*vec3(.86,.98,1.10),.8)*1.35+vec3(.018,.026,.032)*dayL;}return in_*tint*(1.-F)+rs*F+sunC*sp;}
    // --- roofs: the city photo decides the color, a clean material supplies the surface ---
    vec3 roofL(vec3 ph,vec3 plow,vec3 w,vec3 n,float seed,float D){
      vec3 p=toL(ph),q=toL(plow);float l=dot(q,vec3(.3,.59,.11));vec3 base=q/max(l,.02);base=mix(vec3(1.),base,mix(.80,.35,smoothstep(.35,.7,l)));
      float white=smoothstep(.36,.72,l),alb=mix(l*.82+.035,.60,white);vec3 c=base*alb;                  // white membranes stop at 60 percent, as weathered ones do
      float rel=clamp(dot(p,vec3(.3,.59,.11))/max(l,.03),.62,1.35);c*=mix(1.,rel,.26*(1.-.45*white));     // keep real patches, softened
      if(n.y>.97&&matOn>.5){float la=l<.30&&seed<.5||l<.13?11.:10.;vec3 a=surf(la,la>10.5?2.:3.,w.xz,seed,D);c*=mix(vec3(1.),a,la>10.5?.75:.8);
        vec2 s=seed<.5?w.xz:w.zx;float px=fwidth(s.x),lap=smoothstep(.055+px,.0,abs(fract(s.x/2.9+seed)-.5)*2.9)*(1.-smoothstep(.05,.5,px));c*=1.-.13*lap*(la<10.5?1.:.35);
        c*=.90+.17*surf(10.,41.,w.xz,seed,0.).r*.8+.03*wh(vec3(floor(s/vec2(2.9,14.)+seed),1.));}
      return c;}
  `;
  const EXTRA = Object.keys(u);
  const uniforms = () => u;
  const blank = (v) => { const t = new T.DataTexture2DArray(new Uint8Array(v), 1, 1, 1); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.needsUpdate = true; return t; };
  const flat1 = () => { const t = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, T.RGBAFormat); t.needsUpdate = true; return t; };
  u.matA.value = blank([187, 187, 187, 255]); u.matB.value = blank([128, 128, 200, 255]); u.shN.value = flat1(); const white_ = u.roofH.value = flat1();
  // One 4 by 4 sheet becomes a 16-layer texture. Only loaded once materials are wanted.
  let asked = false;
  function materials(aniso) {
    if (asked) return; asked = true;
    Promise.all(['color', 'relief'].map(k => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `look/materials-${k}.webp`; }))).then(I => {
      const S = I[0].width / 4, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d', { willReadFrequently: true });
      I.forEach((im, k) => { const D = new Uint8Array(S * S * 4 * 16); for (let i = 0; i < 16; i++) { x.save(); x.translate(0, S); x.scale(1, -1); x.drawImage(im, i % 4 * S, (i >> 2) * S, S, S, 0, 0, S, S); x.restore(); D.set(x.getImageData(0, 0, S, S).data, i * S * S * 4); }
        const t = new T.DataTexture2DArray(D, S, S, 16); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; const old = u[k ? 'matB' : 'matA'].value; u[k ? 'matB' : 'matA'].value = t; old.dispose(); });
      u.matOn.value = 1; redraw();
    }).catch(() => { asked = false; });
  }
  // The surface pictures are dropped from memory once the graphics card has them. If the card was lost and came back, they are read again; plain colors stand in until then.
  function again() { if (!asked) return; asked = false; u.matOn.value = 0; materials(Look.aniso); }
  function apply() { u.lite.value = +Look.light();
    const p = PRESETS[Look.dark ? 'night' : state.preset], v = (k, a) => u[k].value.fromArray(a);
    u.sunD.value.copy(state.on.light ? dir(p.az, p.el) : new T.Vector3(-.45, .62, .64).normalize()); v('sunC', p.sun); v('skyC', p.sky); v('gndC', p.gnd); u.horC.value.copy(lin(p.hor)); u.zenC.value.copy(lin(p.zen)); u.haze.value = p.haze; u.soft.value = p.soft; u.expo.value = p.expo; u.dayL.value = (p.sky[1] * 1.4 + p.sun[1] * .6); Look.cloud.value = p.cloud; u.glo.value = p.glow ?? (Look.dark ? 1 : .35);
    for (const k in SW) Q['q_' + k].value = state.on[k] ? 1 : 0; if (state.on.surf || state.on.roof) materials(Look.aniso); changed(); redraw();
  }
  // observed roof colors: one small file for the whole city
  let rf = null; function roofs(tile) { rf = rf || Promise.all([fetch('look/roofs.json').then(r => r.json()), fetch('look/roofs.bin').then(r => r.arrayBuffer())]).then(([i, b]) => [i, new Uint8Array(b)]).catch(() => null);
    return rf.then(q => { const at = q && q[0][tile]; if (!at) return null; const D = q[1]; return i => i < at[1] ? ((D[at[0] + i * 3] >> 1) * 16384 + (D[at[0] + i * 3 + 1] >> 1) * 128 + (D[at[0] + i * 3 + 2] >> 1)) || 1 : 0; }); }
  // Detailed roofs, in test areas only. One area is held at a time and dropped again when the view leaves it.
  let list = null, cur = null, want = '', gear = null, X = null;
  function pilot(ctx) { if (ctx) X = ctx; if (!X) return; if (!list) { list = {}; fetch('look/roof-pilots.json').then(r => r.json()).then(j => { list = j; redraw(); }).catch(() => {}); return; }
    const V = X.V, f = X.focus(), o = X.origin(), x = f[0] + o[0], y = f[1] + o[1], near = V.st || V.d < 760; let k = ''; if (near && state.on.roof && !Look.light() && !Look.nopilot) for (const n in list) { const a = list[n]; if (x > a.x - 60 && x < a.x + a.s + 60 && y > a.y - 60 && y < a.y + a.s + 60) k = n; }
    if (k === want) return; want = k; clearGear(); if (cur) { cur.dispose(); cur = null; } u.roofB.value.set(0, 0, -1, -1); u.roofH.value = white_; if (!k) { redraw(); return; }
    new T.TextureLoader().load(`look/roof-${k}.webp`, t => { if (want !== k) { t.dispose(); return; } cur = t; t.anisotropy = Look.aniso; u.roofH.value = t; const a = list[k]; u.roofB.value.set(a.x - o[0], -(a.y - o[1]) - a.s, a.s, a.s); equip(); changed(); redraw(); }); }
  function clearGear() { if (gear) { X.scene.remove(gear); gear.geometry.dispose(); gear = null; } }
  // Rooftop units the 2024 laser found above the modeled roof, as plain boxes. They leave with their building.
  function equip() { clearGear(); const a = list && list[want]; if (!a || !a.eq || !X) return; const B = X.Kit.buffer(), o = X.origin(); for (const [ex, ey, w, d, an, z, h, tk, i] of a.eq) { if (X.gone(tk, i)) continue; const r = an * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), px = a.x + ex - o[0], py = a.y + ey - o[1], K = X.Kit.pen(B, (u_, y_, v) => [px + u_ * c - v * s, y_, -(py + u_ * s + v * c)]), g = 150 + (i * 37 + ex * 11 | 0) % 46, col = [g, g + 1, g]; K.box(-w / 2, w / 2, z - .3, z + h, -d / 2, d / 2, col, 13); K.quad([-w / 2, z - .3, -d / 2], [w / 2, z - .3, -d / 2], [w / 2, z + h, -d / 2], [-w / 2, z + h, -d / 2], col, 13); }
    if (!B.n) return; gear = new T.Mesh(X.Kit.geometry(B), X.mat()); gear.frustumCulled = false; gear.layers.enable(1); X.scene.add(gear); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(Look.held ? { ...state, preset: Look.held } : state)); } catch (e) { /* private window */ } };
  function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && PRESETS[s.preset]) { state.preset = s.preset; for (const k in SW) if (s.on && k in s.on) state.on[k] = !!s.on[k]; if (['auto', 'high', 'light'].includes(s.quality)) state.quality = s.quality; } } catch (e) { /* start fresh */ } }
  const Look = root.Look = { GL, GL2, PRESETS, SW, state, u, uniforms, EXTRA, roofs, pilot, equip, get pilotArea() { return want; }, cloud: { value: .6 }, aniso: 4, apply, again, load,
    init(o) { redraw = o.redraw; changed = o.changed; Look.aniso = o.aniso; apply(); },
    dark: false, night(b) { Look.dark = b; apply(); }, set(k, v) { state.on[k] = v; save(); apply(); }, all(v) { for (const k in SW) state.on[k] = v; save(); apply(); }, held: null, preset(k) { state.preset = k; Look.held = null; save(); apply(); }, quality(q) { state.quality = q; save(); u.lite.value = +Look.light(); changed(); redraw(); },
    // Lighter only when a person asks for it. Automatic never turns into it: it lowers the 3D resolution while moving and nothing else.
    light() { return state.quality === 'light'; } };
  load();
})(window);
