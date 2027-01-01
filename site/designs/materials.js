// Round 9A.1: Materials for the study buildings, added to the map's own building shader, so light, shadow, haze and color handling are
// exactly the map's. Surface coordinates are meters: x across the boards, flutes or seams, y along them.
(root => {
  const M = root.Mat9 = { board: 20, beam: 21, flute: 22, seam: 23, satin: 24, glaze: 25, room: 26, render: 27, cloth: 28, stone: 29, leaf: 30, shop: 31, paver: 32 };   // 25 and 28 on: Round 9A.1
  const LIB = `
    float n9(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
    // the street seen in glass or glaze: sky, a row of houses, street trees
    vec3 street9(vec3 w,vec3 rr){vec3 k=w+rr*(19./max(.22,length(rr.xz)));vec2 a=vec2(dot(k.xz,normalize(vec2(-rr.z,rr.x)+1e-4)),k.y);float b=h2(vec2(floor(a.x/7.),4.)),line=7.5+b*4.;vec3 f=mix(vec3(.24,.15,.11),vec3(.50,.46,.40),b)*(skyC*.95+sunC*.34);vec2 q=abs(fract(a/vec2(2.4,3.2))-.5);f=mix(f,skyC*.40,step(max(q.x*1.4,q.y),.3)*.7);
      vec3 s=mix(f,skyL(normalize(vec3(rr.x,max(rr.y,.02),rr.z)))*1.05,smoothstep(line-.5,line+.5,a.y));float t=n9(a*.33)*.7+n9(a*1.3)*.3;s=mix(s,vec3(.085,.115,.045)*(skyC+sunC*.5),smoothstep(.46,.60,t)*smoothstep(1.5,4.,a.y)*(1.-smoothstep(10.,15.,a.y))*.85);if(a.y<0.)s=vec3(.17)*(skyC+sunC*.5);return s;}
    // A furnished room behind the pane: q is meters from the room's left wall and up from its floor, W and H its width and height. Real depth, so it shifts as you pass.
    vec3 room9(vec3 w,vec2 q,float W,float H,vec3 n,vec3 tu,float id,float ao,float sun,float D){
      vec3 e=normalize(cameraPosition-w),v=-e;vec3 d=vec3(dot(v,tu),v.y,max(-dot(v,n),.06));d.x=abs(d.x)<1e-3?1e-3:d.x;d.y=abs(d.y)<1e-3?-1e-3:d.y;vec3 o=vec3(q,0.);float r1=h2(vec2(id,3.)),r2=h2(vec2(id,7.)),r3=h2(vec2(id,11.)),Z=4.1+1.6*r1;
      vec3 t=vec3(((d.x>0.?W:0.)-o.x)/d.x,((d.y>0.?H:0.)-o.y)/d.y,Z/d.z);float m=min(t.x,min(t.y,t.z));vec3 h=o+d*m,c,wall=mix(vec3(.74,.71,.65),r2<.25?vec3(.60,.64,.60):r2<.45?vec3(.72,.60,.50):vec3(.78,.76,.72),.8);float lamp=0.;
      if(m==t.y){c=d.y>0.?(id>250.5?vec3(.66,.49,.32)*(.9+.12*h2(floor(vec2(h.x/.14,3.)))):vec3(.80,.79,.76)):mix(vec3(.42,.29,.18),vec3(.52,.40,.27),r3)*(.92+.14*h2(floor(vec2(h.x/.16,h.z/1.7))));if(d.y<0.&&abs(h.x-W*.5)<W*.32&&h.z>.7&&h.z<3.)c=mix(vec3(.52,.47,.40),vec3(.45,.30,.25),step(.6,r1))*(.95+.08*sin(h.z*22.));}
      else{c=wall*(m==t.z?1.:.90);float a=m==t.z?h.x-W*.5:h.z-2.2;if(r1<.55&&abs(a)<.62&&abs(h.y-1.55)<.42)c=abs(a)>.57||abs(h.y-1.55)>.37?vec3(.22,.17,.12):mix(vec3(.58,.50,.38),vec3(.24,.34,.38),step(.5,fract(r3*7.)+.25*sin(a*7.+h.y*5.)));if(r1>.55&&m==t.z&&abs(a)<1.15&&h.y<2.1){float s=fract(h.y/.36);c=s<.1?vec3(.55,.41,.26):mix(vec3(.30,.26,.21),mix(vec3(.55,.35,.24),vec3(.60,.56,.46),h2(vec2(floor(a/.06),floor(h.y/.36)))),step(s,.55+.35*h2(vec2(floor(a/.06),7.))));}}
      // a table or a sofa part way in
      float zf=1.15+.7*r2,k=zf/d.z;if(k<m){vec3 p=o+d*k;float x=abs(p.x-W*(.35+.3*r3));if(r3<.5){if(x<.95&&p.y<.80&&p.y>.38){h=p;c=mix(vec3(.46,.45,.40),vec3(.32,.38,.34),step(.25,r3))*(.9+.1*p.y);}}else if(x<.72&&(abs(p.y-.735)<.022||abs(x-.62)<.025&&p.y<.73)){h=p;c=vec3(.50,.35,.21);}else if(abs(x-.9)<.2&&p.y<.85&&p.y>.42){h=p;c=vec3(.34,.24,.16);}}
      if(r2>.7){float g=1.7/d.z;if(g<m+1.){vec3 p=o+d*g;vec2 l=vec2(p.x-W*.5,p.y-(H-.85));float s=length(l*vec2(1.,1.25));if(s<.17){c=vec3(1.,.93,.80);lamp=1.;h.z=1.7;}else if(abs(l.x)<.006&&l.y>0.)c=vec3(.1);}}
      float day=exp(-h.z*.30);vec3 warm=vec3(1.,.80,.56);vec3 L=skyC*mix(.55,1.,ao)*(.30+1.25*day)+gndC*(.35+.9*day)+warm*(.24*dayL+.42*night*step(.35,r2));c=c*L*mix(.80,1.,smoothstep(0.,.5,min(h.x,W-h.x)));if(sun>0.&&m==t.y&&d.y<0.)c+=c*sunC*sun*(1.-smoothstep(.6,1.9,h.z))*1.2;c+=warm*lamp*(.5*dayL+1.4*night);
      // linen: some windows have it drawn to the sides, a few half across
      float cs=r3>.42?(r1>.82?W*.46:.20+.22*r2):0.,x=min(q.x,W-q.x)+ .03*sin(q.y*2.+id);if(cs>0.&&(r1>.82?q.x<cs:x<cs)){float f=.5+.5*sin(q.x*62.+sin(q.y*1.3)*.7),fd=1.-smoothstep(.01,.05,fwidth(q.x));vec3 lin=vec3(.86,.77,.62)*(.80+.20*f*fd);c=mix(c*.6,lin*(skyC*ao*.80+gndC*.55+sunC*sun*.55),.80);}
      vec3 rr=reflect(v,n);float F=.085+.915*pow(1.-max(dot(n,e),0.),4.5);return c*vec3(.90,.95,.92)*(1.-F)*.94+street9(w,rr)*(F+.05);}
  `;
  // Round 9A.1. rm9 holds the design's own settings: x room brightness, y share of windows with linen, z lamps, w shop brightness.
  const LIB91 = `
    vec3 mirror9(vec3 w,vec3 r,float lod){return v91>1.5?around(w,r,lod):street9(w,r);}
    // what the pane itself adds: two sheets of glass, neither quite flat, so the street in it breaks a little from pane to pane
    vec4 pane9(vec3 w,vec3 v,vec3 n,vec3 tu,vec2 q,float id,float F0){float c0=max(-dot(v,n),0.);vec2 b=vec2(n9(q*vec2(1.3,.8)+id)-.5,n9(q*vec2(.9,1.2)+id+9.)-.5)*.011+(vec2(h2(vec2(id,21.)),h2(vec2(id,23.)))-.5)*vec2(.022,.016);
      vec3 r=reflect(v,normalize(n+tu*b.x+vec3(0.,b.y,0.)));float F=F0+(1.-F0)*pow(1.-c0,4.1);vec3 s=mirror9(w,r,0.)*.65+mirror9(w,reflect(v,normalize(n-tu*b.x*1.6+vec3(0.,.004,0.))),1.)*.35;return vec4(s,F);}
    float slab9(vec2 p,vec2 a,vec2 b,float e){vec2 d=smoothstep(a-e,a+e,p)*(1.-smoothstep(b-e,b+e,p));return d.x*d.y;}
    // shared start for a room: the ray, the box it meets, and where
    void box9(vec3 w,vec2 q,float W,float H,float Z,vec3 n,vec3 tu,out vec3 v,out vec3 d,out vec3 o,out vec3 t,out float m){v=normalize(w-cameraPosition);d=vec3(dot(v,tu),v.y,max(-dot(v,n),.05));d.x=abs(d.x)<1e-3?1e-3:d.x;d.y=abs(d.y)<1e-3?-1e-3:d.y;o=vec3(clamp(q,vec2(.01),vec2(W-.01,H-.01)),0.);t=vec3(((d.x>0.?W:0.)-o.x)/d.x,((d.y>0.?H:0.)-o.y)/d.y,Z/d.z);m=min(t.x,min(t.y,t.z));}
    // a leafy plant or a branch in a vase, as a cut-out
    float plant9(vec2 p,float r,float s){float a=atan(p.y,p.x),l=length(p)/r;return step(l,.55+.45*n9(vec2(a*2.6+s,l*2.+s)))*step(.33,n9(p*(9./r)+s));}
    // A home behind the glass. Daylight falls away from the window, the sun reaches the floor where it really would, and each room is furnished differently.
    vec3 home91(vec3 w,vec2 q,float W,float H,vec3 n,vec3 tu,float id,float ao,float s_,float D){
      float a1=h2(vec2(id,3.)),a2=h2(vec2(id,7.)),a3=h2(vec2(id,11.)),a4=h2(vec2(id,17.)),a5=h2(vec2(id,29.)),Z=4.4+1.8*a1;vec3 v,d,o,t;float m;box9(w,q,W,H,Z,n,tu,v,d,o,t,m);vec3 h=o+d*m,c;float e=.004+D*.0011,lamp=0.,on=step(1.-clamp(rm9.z*.55,0.,1.),a4);
      vec3 wall=a2<.55?vec3(.76,.73,.67):a2<.72?vec3(.50,.55,.49):a2<.86?vec3(.62,.47,.36):vec3(.33,.38,.42),oak=vec3(.47,.33,.20);
      if(m==t.y){if(d.y>0.)c=vec3(.80,.79,.76);else{c=mix(oak,vec3(.36,.25,.16),step(.7,a3))*(.90+.18*h2(floor(vec2(h.x/.16,h.z/1.7+.37*floor(h.x/.16)))));vec2 r=vec2(abs(h.x-W*.5),abs(h.z-2.3));if(r.x<W*.32&&r.y<1.15)c=mix(vec3(.58,.53,.45),a3<.5?vec3(.44,.27,.22):vec3(.29,.35,.38),step(.45,fract(a1*9.)))*(.93+.07*sin(h.z*30.));}}
      else{bool bk=m==t.z;float a=bk?h.x:h.z,L=bk?W:Z;c=wall;
        if(bk&&a3<.16){float sh=fract(h.y/.38),r_=floor(h.y/.38),b_=floor(a/.055),k=h2(vec2(b_,r_)+id),top=.45+.45*k;vec3 bk_=k<.3?vec3(.52,.24,.16):k<.5?vec3(.20,.29,.33):k<.75?vec3(.70,.66,.56):vec3(.28,.33,.22);c=h.y>H-.35?wall:sh<.07?oak*1.15:(sh<top&&h2(vec2(floor(a/.6),r_+id))>.16)?mix(bk_,vec3(.44,.38,.30),smoothstep(.02,.06,D*.0016)*.55):oak*.35;if(abs(fract(a/1.05)-.5)>.485)c=oak*1.1;}
        else if(bk&&a3<.42){if(h.y<.92)c=h.y>.88?vec3(.74,.72,.68):mix(vec3(.62,.60,.54),vec3(.27,.34,.31),step(.5,a5))*(1.-.35*slab9(vec2(abs(fract(a/.6)-.5),.5),vec2(.488,0.),vec2(.6,1.),e));else if(h.y<1.5)c=vec3(.72,.71,.67);else if(h.y<2.25&&a<L*.62)c=mix(vec3(.62,.60,.54),oak*1.1,step(.4,a5));if(a>L*.74&&h.y<2.25)c=vec3(.56,.55,.50);if(h.y>1.46&&h.y<1.52&&a<L*.62)lamp=.5*on;}
        else if(bk&&a3<.60){float x=a-L*(.3+.4*a5);c=wall;if(abs(x)<.45&&h.y<2.15){c=vec3(.62,.54,.43)*(.55+.45*h.y/2.15);lamp=.22;}else if(abs(x)<.52&&h.y<2.22)c=vec3(.80,.78,.74);}
        else{float x=a-L*.5;vec2 p=vec2(x,h.y-1.55),z=vec2(.55+.35*a5,.42);float e_=max(abs(p.x)-z.x,abs(p.y)-z.y);if(e_<0.){float g=n9(p*vec2(3.,4.)+id*3.);c=mix(mix(vec3(.80,.40,.18),vec3(.13,.34,.46),step(.5,a5)),vec3(.95,.84,.60),smoothstep(.40,.58,g+.35*p.y));if(e_>-.022)c=oak*1.15;}}
        if(h.y<.10)c=vec3(.78,.76,.72);}
      // furniture, nearest first
      float hz=h.z;bool hit=false;
      if(a5>.62&&!hit){float k=.55/d.z;if(k<m){vec3 p=o+d*k;float x=p.x-(a1<.5?.42:W-.42);vec2 z=vec2(x,p.y-1.05);if(plant9(z,.52,id)>.5){c=mix(vec3(.10,.17,.07),vec3(.20,.27,.11),n9(z*14.));h=p;hit=true;lamp=0.;}else if(abs(x)<.15&&p.y<.42){c=vec3(.64,.52,.42)*(1.-.35*abs(x)/.15);h=p;hit=true;lamp=0.;}else if(abs(x)<.018&&p.y<.8){c=vec3(.2,.15,.1);h=p;hit=true;lamp=0.;}}}
      if(!hit){float k=(1.5+.5*a2)/d.z;if(k<m){vec3 p=o+d*k;float x=p.x-W*(.42+.16*a3);if(a4<.52){float b=abs(x),g=min(W*.36,1.05);if(b<g&&p.y<.44&&p.y>.12||b<g&&p.y<.80&&b>g-.17&&p.y>.12||b<g-.17&&p.y>.44&&p.y<.84){vec3 f=a1<.35?vec3(.55,.51,.44):a1<.6?vec3(.30,.36,.31):a1<.8?vec3(.52,.31,.20):vec3(.33,.37,.42);c=f*(.80+.25*smoothstep(.1,.8,p.y))*(1.-.3*step(.485,abs(fract(x/(g*.66)*.5+.25)-.5)));if(abs(x-g*.45)<.2&&p.y>.46&&p.y<.80)c=vec3(.72,.58,.30);h=p;hit=true;lamp=0.;}}
          else{float b=abs(x);if(b<.95&&abs(p.y-.74)<.032||abs(b-.86)<.025&&p.y<.73){c=oak*1.25;h=p;hit=true;lamp=0.;}else if(abs(b-.42)<.20&&p.y>.40&&p.y<.86||abs(abs(b-.42)-.18)<.016&&p.y<.41){c=p.y<.41?vec3(.20,.16,.12):(a1<.35?vec3(.55,.51,.44):a1<.6?vec3(.30,.36,.31):a1<.8?vec3(.52,.31,.20):vec3(.33,.37,.42))*(.78+.3*smoothstep(.40,.86,p.y));h=p;hit=true;lamp=0.;}else if(length(vec2(x,p.y-.86))<.11){c=vec3(.75,.71,.62);h=p;hit=true;lamp=0.;}}}}
      // a hanging or a standing lamp
      {float k=(a4<.52?2.6:1.7)/d.z;vec3 p=o+d*k;if(k<min(m,length((h-o)/d)*1.)||(k<m&&!hit)){vec2 z=a4<.52?vec2(p.x-W*(a1<.5?.16:.84),p.y-1.42):vec2(p.x-W*(.42+.16*a3),p.y-(H-.95));float s=a4<.52?slab9(vec2(z.x/(1.-.35*z.y/.15),z.y),vec2(-.19,-.14),vec2(.19,.14),e):1.-smoothstep(.17-e,.17+e,length(z*vec2(1.,z.y>0.?1.35:1.9)));if(s>.02){c=mix(c,vec3(1.,.90,.72),s);lamp=max(lamp,s*(.25+.75*on));h=mix(h,p,s);}else if(abs(z.x)<.008&&(a4<.52?z.y<0.:z.y>0.)){c=vec3(.08);h=p;}}}
      float far_=exp(-h.z*.46);vec3 warm=vec3(1.,.74,.44);vec3 L=(skyC*mix(.45,1.,ao)*(.12+.66*far_)+gndC*(.16+.60*far_))*rm9.x*.66;if(m==t.y&&d.y>0.)L*=.90;float ew=min(min(h.x,W-h.x),min(h.y,H-h.y));L*=mix(.68,1.,smoothstep(0.,.55,ew+(hit?.5:0.)));L+=warm*on*glo*.30*(.35+.65*exp(-abs(h.z-2.2)*.6));
      if(s_>0.){float nz=max(dot(sunD,n),.05);vec2 p=h.xy+vec2(dot(sunD,tu),sunD.y)*h.z/nz;float in_=slab9(p,vec2(.12,.06),vec2(W-.12,H-.25),.05+h.z*.02);L+=sunC*s_*in_*((m==t.y&&d.y<0.&&!hit)?sunD.y:.55*nz)*.80;L+=sunC*s_*.055*(1.+far_);}
      c=c*L+warm*lamp*(.20+1.25*glo)*.9;
      // linen on a track just inside: gathered at the sides, half across, or drawn as a sheer
      float cu=h2(vec2(id,37.)),has=step(1.-clamp(rm9.y*.62,0.,1.),h2(vec2(id,31.)));vec2 p=(o+d*(.13/d.z)).xy;float g0=min(.42,W*.13)*(.7+.5*a1),cov=0.;if(has>.5){float a=p.x,b=W-p.x;cov=cu<.66?max(step(a,g0),step(b,g0)):cu<.90?max(step(a1<.5?a:b,W*.40),step(a1<.5?b:a,g0)):.0;float sheer=cu>=.90?.55:0.;float fold=.5+.5*sin(p.x*(52.+14.*a3)+1.2*sin(p.y*.8+id)+.6*sin(p.x*17.)),fd=1.-smoothstep(9.,30.,D);vec3 lin=mix(vec3(.86,.83,.76),vec3(.72,.68,.58),step(.66,a3))*mix(.86,.68+.36*fold,fd);vec3 lt=lin*(vec3(dot(skyC,vec3(.333)))*vec3(1.05,1.,.92)*mix(.6,1.,ao)*.95+gndC*.75+sunC*s_*max(dot(sunD,n),0.)*.50)+lin*warm*on*glo*.10;c=mix(c,lt,max(cov*.94,sheer));}
      vec4 r=pane9(w,v,n,tu,q,id,mix(.17,.31,smoothstep(8.,32.,D)));return c*vec3(.93,.97,.94)*(1.-r.a)*mix(.95,.78,smoothstep(8.,32.,D))+r.rgb*r.a*mix(1.3,1.75,smoothstep(.15,.6,v.y))+sunC*pow(max(dot(reflect(v,n),sunD),0.),700.)*2.6*s_;}
    // The residents' lobby, room 252: timber back wall, letterboxes, a bench, a rug, soft pendants. Always lit a little.
    vec3 lobby91(vec3 w,vec2 q,float W,float H,vec3 n,vec3 tu,float ao,float s_,float D){
      vec3 v,d,o,t;float m;box9(w,q,W,H,5.2,n,tu,v,d,o,t,m);vec3 h=o+d*m,c;float e=.004+D*.0011,lamp=0.;vec3 wood=vec3(.52,.36,.22),brass=vec3(.62,.46,.24);
      if(m==t.y&&d.y>0.)c=vec3(.78,.75,.70);
      else if(m==t.y){vec2 tl=h.xz/.6;c=vec3(.52,.50,.46)*(.93+.12*h2(floor(tl)))*(1.-.25*(1.-smoothstep(.006,.03,e))*step(.49,max(abs(fract(tl.x)-.5),abs(fract(tl.y)-.5))));if(abs(h.x-W*.5)<min(1.1,W*.3)&&abs(h.z-2.6)<1.7)c=vec3(.36,.22,.17);}
      else if(m==t.z){float b=floor(h.x/.11);c=wood*(.86+.24*h2(vec2(b,3.)))*(1.-.45*(1.-smoothstep(.006,.03,e))*step(.44,abs(fract(h.x/.11)-.5)));float x=h.x-W*.70;   // letterboxes, brass, in three rows
        if(abs(x)<min(.78,W*.22)&&h.y>.95&&h.y<1.72){vec2 g=vec2(x/.26,(h.y-.95)/.257),f_=abs(fract(g)-.5);c=brass*(.80+.25*h2(floor(g)));c*=1.-.6*(1.-smoothstep(.008,.035,e))*step(.455,max(f_.x,f_.y));}
        if(h.y<.10)c=vec3(.20,.15,.11);}
      else{c=vec3(.76,.72,.64);if(h.y<.10)c=vec3(.20,.15,.11);}
      bool hit=false;{float k=4.6/d.z;if(k<m){vec3 p=o+d*k;float x=p.x-W*.27;if(abs(x)<min(.8,W*.2)&&(abs(p.y-.45)<.035||abs(abs(x)-min(.7,W*.17))<.03&&p.y<.45)){c=wood*1.45;h=p;hit=true;}else if(plant9(vec2(x+min(1.15,W*.24),p.y-1.0),.42,5.)>.5){c=vec3(.13,.21,.09);h=p;hit=true;}}}
      {float k=2.6/d.z;if(k<m){vec3 p=o+d*k;float P=min(1.3,W/3.),x=(fract((p.x-W*.5)/P+.5)-.5)*P,y=p.y-min(H-.9,2.55);float s=(1.-smoothstep(.13-e,.13+e,length(vec2(x,y))))*step(abs(p.x-W*.5),P*1.5);if(s>.02){c=mix(c,vec3(1.,.90,.74),s);lamp=s;}else if(abs(x)<.007&&y>0.&&abs(p.x-W*.5)<P*1.5)c=vec3(.10);}}
      vec3 warm=vec3(1.,.82,.60),L=(skyC*mix(.5,1.,ao)+gndC)*(.12+.55*exp(-h.z*.42))*.85+warm*(.27+.14*glo)*(.85+.45*exp(-abs(h.z-2.8)*.8));L*=mix(.72,1.,smoothstep(0.,.6,min(min(h.x,W-h.x),min(h.y,H-h.y))+(hit?.6:0.)));
      if(s_>0.){float nz=max(dot(sunD,n),.05);vec2 p=h.xy+vec2(dot(sunD,tu),sunD.y)*h.z/nz;L+=sunC*s_*slab9(p,vec2(.1),vec2(W-.1,H-.2),.06)*(m==t.y&&d.y<0.?sunD.y:.55*nz)*.85;}
      c=c*L+vec3(1.,.86,.66)*lamp*(.55+.45*glo);vec4 r=pane9(w,v,n,tu,q,252.,.075);return c*vec3(.95,.98,.96)*(1.-r.a)*.94+r.rgb*r.a*.92+sunC*pow(max(dot(reflect(v,n),sunD),0.),700.)*2.6*s_;}
    // A shop, open to the street: a lit ceiling, stock on the walls, a counter, a table of goods by the window. Five trades, by id: 0 books, 1 plants, 2 bakery, 3 wine and groceries, 4 clothes, then around again.
    vec3 shop91(vec3 w,vec2 q,float W,float H,vec3 n,vec3 tu,float id,float ao,float s_,float D){
      float a1=h2(vec2(id,3.)),a2=h2(vec2(id,7.)),a3=h2(vec2(id,13.)),k_=mod(id,5.),Z=7.5+2.5*a1;vec3 v,d,o,t;float m;box9(w,q,W,H,Z,n,tu,v,d,o,t,m);vec3 h=o+d*m,c;float e=.004+D*.0011,lamp=0.;vec3 oak=vec3(.50,.36,.22),pal=k_<1.?vec3(.70,.66,.58):k_<2.?vec3(.35,.42,.38):k_<3.?vec3(.74,.70,.64):k_<4.?vec3(.56,.40,.31):vec3(.68,.67,.62);
      if(m==t.y&&d.y>0.){c=mix(vec3(.70,.68,.63),vec3(.22,.21,.20),step(.55,a2));float x=abs(fract(h.x/1.9+.5)-.5)*1.9;lamp=(1.-smoothstep(.045,.05+e*2.,x))*step(.8,h.z)*step(h.z,Z-.6)*(a2<.55?1.:step(.55,fract(h.z/1.1)));if(x<.10)c=vec3(.14);}
      else if(m==t.y){c=mix(vec3(.46,.44,.40),oak*.9,step(.5,a3))*(.92+.14*h2(floor(vec2(h.x/(a3<.5?.9:.18),h.z/(a3<.5?.9:1.8)))));}
      else{float a=m==t.z?h.x:h.z,row=h.y/.44,r_=floor(row),f=fract(row),u=k_<1.?.05:k_<2.?.13:k_<3.?.30:k_<4.?.10:.42,b_=floor(a/u),k=h2(vec2(b_,r_)+id*1.7),fx=abs(fract(a/u)-.5);c=pal;
        if(k_>1.5&&k_<2.5){vec2 tb=vec2(.15,.075),tq=vec2(a/tb.x+.5*mod(floor(h.y/tb.y),2.),h.y/tb.y);float td=1.-smoothstep(.006,.03,e);c=h.y<1.05?mix(vec3(.30,.36,.33),oak*.9,step(.5,a2)):h.y<2.75?vec3(.80,.78,.72)*(1.-.10*td*step(.44,max(abs(fract(tq.x)-.5),abs(fract(tq.y)-.5)))):vec3(.72,.68,.60);
          float bx=a-(m==t.z?W*(.3+.4*a3):Z*.5);if(m==t.z&&abs(bx)<1.25&&h.y>1.95&&h.y<2.7){c=vec3(.09,.10,.09);vec2 l=vec2(abs(bx)-.62,(h.y-2.02)/.095);if(abs(l.x)<.40&&fract(l.y)>.52&&l.y>0.&&l.y<6.&&h2(vec2(floor(bx/.055),floor(l.y)))>.25)c=mix(c,vec3(.62,.59,.52),.7*(1.-smoothstep(.008,.03,e)));}
          else if(h.y>1.05&&h.y<1.95&&abs(fract(a/2.9+a1)-.5)<.36){float y=(h.y-1.05)/.42,j=floor(y),q_=(y-j)*.42,U=.21+.05*mod(j,2.),b=floor(a/U),z=(fract(a/U)-.5)*U,kk=h2(vec2(b,j)+id);vec2 l=vec2(z/(U*(.36+.08*kk)),(q_-.03)/(.085+.05*kk));c=q_<.03?oak*1.15:c*.80;if(q_>.03&&kk>.12&&dot(l,l)<1.)c=mix(vec3(.42,.24,.11),vec3(.74,.50,.26),clamp(l.y*.9+.25*n9(vec2(a*60.,h.y*40.)),0.,1.));}}
        else if(k_>2.5&&k_<3.5&&h.y>.10&&h.y<2.62){vec2 g=vec2(a,h.y-.10)/.115,i_=floor(g),f_=fract(g)-.5,bx=abs(fract(g/6.)-.5)*6.;float r_2=length(f_),kk=h2(i_+id),near_=1.-smoothstep(.010,.040,e);vec3 wood_=vec3(.25,.15,.09),en=kk<.55?vec3(.07,.11,.06):kk<.8?vec3(.22,.05,.06):vec3(.52,.42,.20);en=mix(en,en*2.6+.05,step(r_2,.17));c=mix(mix(wood_,en,.40),r_2<.42&&kk>.10?en:wood_*.45,near_);c=mix(c,oak*1.25,step(2.62,max(bx.x,bx.y))*near_);if(fract(a/4.4+a1)<.22)c=h.y<1.15?oak*1.2:h.y<1.9?mix(vec3(.62,.56,.44),vec3(.36,.12,.10),step(.55,fract(h.y/.25)))*.9:pal;}
        else if(h.y>.10&&h.y<2.62&&fract(a/3.3+a1)>.10){vec3 g=k_<1.?(k<.3?vec3(.58,.24,.15):k<.55?vec3(.18,.30,.36):k<.8?vec3(.76,.70,.56):vec3(.30,.36,.22)):k_<2.?(k<.5?vec3(.16,.25,.10):vec3(.28,.36,.14)):k_<3.?(k<.45?vec3(.74,.54,.30):vec3(.60,.38,.18)):k_<4.?(k<.4?vec3(.20,.10,.07):k<.7?vec3(.14,.20,.10):vec3(.62,.50,.24)):(k<.35?vec3(.72,.68,.60):k<.6?vec3(.30,.36,.42):k<.8?vec3(.56,.36,.27):vec3(.22,.22,.22));float top=k_>3.5?.88:.42+.42*fract(k*7.);vec3 sh=pal*.42;float se=1.-smoothstep(.010,.034,e);c=f<top&&fx<(k_<1.?.47:.40)&&k>.08?g:sh;c=mix(c,mix(sh,g,.55),smoothstep(.10,.35,e*2./u));c=mix(c,oak*1.1,f<.07?se:.07*(1.-se));lamp=mix(.02,f>.90?.20:0.,se);}
        if(h.y>2.70&&h.y<2.76)lamp=.5;}
      bool hit=false;
      // goods in the window
      {float k=(.55+.25*a2)/d.z;if(k<m){vec3 p=o+d*k;float g=p.x/1.75+a1,x=(fract(g)-.5)*1.75,i=floor(g);float r=h2(vec2(i,id));if(r>.22){if(abs(x)<.62&&abs(p.y-.62)<.02||abs(abs(x)-.55)<.018&&p.y<.62){c=oak*1.3;h=p;hit=true;}else if(p.y>.64&&p.y<1.35&&abs(x)<.56){float j=floor(x/.19+3.),z=(fract(x/.19)-.5)*.19,tl=.10+.30*h2(vec2(j+i*7.,id+2.));vec3 g_=h2(vec2(j,i+id))<.5?mix(vec3(.72,.64,.48),vec3(.58,.28,.17),step(.5,r)):mix(vec3(.24,.33,.36),vec3(.80,.77,.70),step(.6,r));bool in_=k_>.5&&k_<1.5?plant9(vec2(x,p.y-.92),.42,id+i)>.5:abs(z)<.062-.03*step(tl*.7,p.y-.64)&&p.y<.64+tl;if(in_){c=k_>.5&&k_<1.5?mix(vec3(.12,.20,.07),vec3(.60,.36,.32),step(.72,n9(p.xy*17.))):g_;h=p;hit=true;}}}}}
      if(k_>1.5&&k_<2.5&&!hit)for(int i=0;i<2;i++){float dz=i==0?1.55:2.45,k=dz/d.z;if(k<m&&!hit){vec3 p=o+d*k;float P=i==0?2.1:2.5,g=p.x/P+a2+float(i)*.4,x=(fract(g)-.5)*P,b=abs(x);if(b<.34&&abs(p.y-.74)<.018){c=vec3(.78,.75,.69);h=p;hit=true;}else if(b<.022&&p.y<.74||b<.2&&p.y<.02){c=vec3(.10);h=p;hit=true;}else if(abs(b-.58)<.19&&abs(p.y-.45)<.02||abs(b-.75)<.018&&p.y<.82||abs(b-.42)<.014&&p.y<.45||abs(b-.72)<.03&&p.y>.66&&p.y<.82){c=oak*1.15;h=p;hit=true;}else if(abs(x-.1)<.04&&p.y>.75&&p.y<.84){c=vec3(.86,.84,.78);h=p;hit=true;}}}
      // the counter, further in
      if(!hit){float k=3.6/d.z;if(k<m){vec3 p=o+d*k;float x=p.x-W*(.3+.4*a3);if(abs(x)<1.45&&p.y<1.02){c=p.y>.97?vec3(.80,.77,.71):oak*(.88+.12*step(.5,fract(p.x/.12)));h=p;hit=true;}else if(abs(x+.7)<.14&&p.y<1.32&&p.y>1.02){c=vec3(.16);h=p;hit=true;}}}
      // a row of hanging lamps
      if(k_<3.5){float k=2.7/d.z;if(k<m){vec3 p=o+d*k;vec2 z=vec2((fract(p.x/1.6)-.5)*1.6,p.y-(H-1.05));float s=1.-smoothstep(.15-e,.15+e,length(z*vec2(1.,z.y>0.?1.2:1.7)));if(s>.02&&(!hit||h.z>2.7)){c=mix(c,vec3(1.,.90,.74),s);lamp=max(lamp,s);h.z=mix(h.z,2.7,s);}else if(abs(z.x)<.009&&z.y>0.&&!hit)c=vec3(.10);}}
      float far_=exp(-h.z*.38);vec3 warm=vec3(1.,.83,.62);vec3 L=(skyC*mix(.5,1.,ao)*(.10+.75*far_)+gndC*(.15+.75*far_))*.85+warm*(.20+.16*glo)*(.75+.25*smoothstep(.2,2.4,h.y))*(m==t.y&&d.y>0.?.6:1.)*(hit?1.15:1.);L*=mix(.72,1.,smoothstep(0.,.7,min(min(h.x,W-h.x),min(h.y,H-h.y))+(hit?.6:0.)));
      if(s_>0.){float nz=max(dot(sunD,n),.05);vec2 p=h.xy+vec2(dot(sunD,tu),sunD.y)*h.z/nz;L+=sunC*s_*slab9(p,vec2(.1,.3),vec2(W-.1,H-.3),.06)*(m==t.y&&d.y<0.&&!hit?sunD.y:.55*nz)*.85;}
      c=(c*L+vec3(1.,.86,.66)*lamp*(.62+.5*glo))*rm9.w;
      vec4 r=pane9(w,v,n,tu,q,id,.075);return c*vec3(.95,.98,.96)*(1.-r.a)*.94+r.rgb*r.a*.92+sunC*pow(max(dot(reflect(v,n),sunD),0.),700.)*2.6*s_;}
    float edge9(float x,float w,float f){return 1.-smoothstep(w,w+f,x);}   // a line w wide, softened over f, thinner than a pixel it just fades
  `;
  const BODY91 = `
      if(v91>.5){
        if(shop_>.5){m=31.;vec2 S=max(vC.gb*255./40.,vec2(.2));q=vec2(mod(vU.x*S.x+floor(vC.r*255.+.5)*3.1,7.2),vW.y);}
        if(abs(n.y)<.9){vec3 dx=dFdx(vR),dy=dFdy(vR),ts=normalize(cross(vec3(0.,1.,0.),n));vec3 raw=dx*dFdy(vU.y)-dy*dFdx(vU.y);if(abs(n.y)<.05)Tu=ts*(dot(raw,ts)*dt>=0.?1.:-1.);else Tu=normalize(raw*(dt<0.?-1.:1.)+1e-7);}   // measured from the camera: far from the map's origin the plain position is too coarse close up
        if(m==26.||m==31.){float id=floor(vC.r*255.+.5),W=shop_>.5?7.2:max(vC.g*255./16.,.6),H=shop_>.5?4.1:max(vC.b*255./60.,1.),ao=skyFine(vW,n),s_=0.;if(dot(n,sunD)>0.)s_=sunFine(vW,n);gSun=s_;vec3 gc=id==252.?lobby91(vW,q,W,H,n,Tu,ao,s_,D):m==31.?shop91(vW,q,W,H,n,Tu,id,ao,s_,D):home91(vW,q,W,H,n,Tu,id,ao,s_,D);
          gl_FragColor=fin(gc,vec3(1.,.74,.42)*step(.35,h2(vec2(id,7.)))*night*.35,vW,vec3(.13,.16,.26));gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.88,.15,.25),mark*.2);if(zc>.01)gl_FragColor.rgb=mix(gl_FragColor.rgb,vZ,zc*.5);return;}
        float sky9=skyFine(vW,n),px=max(f9.x,f9.y);
        if(m==20.||m==21.){ // boards and beams: grain runs along them, each board cut from its own piece
          float P=m==20.?.138:.42,i=floor(q.x/P),g=fract(q.x/P),see=1.-smoothstep(.03,.10,f9.x),fine=1.-smoothstep(.0025,.012,f9.x),mid=1.-smoothstep(.007,.024,f9.x),len=3.2+1.4*h2(vec2(i,5.)),j=floor(q.y/len+h2(vec2(i,2.))),r=h2(vec2(i,j)),r2=h2(vec2(j+3.,i));
          float hue9=mix(.38,1.,smoothstep(.12,.42,1.-min(al.r,min(al.g,al.b))/(max(al.r,max(al.g,al.b))+.001)));al*=1.+(r-.5)*(m==20.?.30:.10)*see*hue9;al=mix(al,al*vec3(1.08,.97,.84),(r2-.45)*.55*see*hue9);float x=(g-.5)*P+r*7.,y=q.y+r2*31.;
          // growth rings cut lengthways: long arches in some boards, straight lines in others
          float bend=(n9(vec2(x*5.,y*.55))-.5)*.10+(n9(vec2(x*2.+9.,y*.18))-.5)*.16,rg=(x+bend*(.25+r2))*(105.+70.*r),ring=.5+.5*sin(rg*6.283*.16+2.*n9(vec2(x*30.,y*1.2)));ring=ring*ring;float fib=n9(vec2(x*420.,y*5.))*.6+n9(vec2(x*900.,y*14.))*.4;
          al*=1.+mid*(ring-.35)*-.19+fine*(fib-.5)*.17+mid*(n9(vec2(x*38.,y*.55))-.5)*.15;al=mix(al,al*vec3(1.05,.95,.82),mid*ring*.40);
          float kn=h2(vec2(i+7.,floor(y/1.7)));if(kn>.88&&m==20.){vec2 k=vec2((g-.5)*P-(kn-.94)*.5,(fract(y/1.7)-.5)*1.7)*vec2(1.,.55);al*=1.-.55*fine*edge9(length(k),.007,.006);}
          if(m==20.){float w_=f9.x,d_=min(g,1.-g)*P,gap=edge9(d_,.0028,w_)*min(1.,.0056/(w_+.0028)),ch=edge9(d_,.011,w_)*see;al*=1.-.62*gap*see;nn=normalize(n+Tu*(g<.5?-1.:1.)*ch*.38);al*=.955+.045*see;float jy=abs(fract(q.y/len+h2(vec2(i,2.)))-.0)*len;al*=1.-.55*edge9(min(jy,len-jy),.0015,f9.y)*(1.-smoothstep(.004,.02,f9.y));}
          else al*=1.+.03*(n9(vec2(q.x*3.,q.y*.35))-.5);
          if(m==20.){float far9=1.-see,f3=1.-smoothstep(.16,.42,f9.x);al*=1.+far9*f3*.34*(n9(vec2(q.x*2.6,q.y*.12))-.5)+far9*.10*(n9(vec2(q.x*.7,q.y*.08))-.5);al*=1.-.045*far9;}   // too shallow or too far for single boards: groups of them, still upright
          float gl9=pow(1.-max(dot(n,e),0.),5.);spec9=mirror9(vW,reflect(-e,nn),6.)*(.018+.16*gl9);}
        else if(m==22.||m==25.){ // fired clay: matt and ribbed, or glazed and smooth
          float P=.092,g=fract(q.x/P)*2.-1.;bool gz=m==25.;float see=gz?0.:1.-smoothstep(.009,.028,max(f9.x*.5,D*.00105)),w9=min(1.,f9.x/P*2.),s=g*.94*smoothstep(0.,w9*1.3+.001,1.-abs(g));nn=normalize(n*sqrt(max(.10,1.-s*s*.90))-Tu*s*see);
          if(!gz){float cs=max(dot(n,sunD),0.);al*=mix(clamp((.22+.60*cs)/max(cs,.2),.82,1.18),1.,see);}   // from far off, the tone the ribs would average to
          vec2 B=gz?vec2(.30,.90):vec2(.552,1.2),c_=q/B;if(gz)c_.x+=.5*mod(floor(c_.y),2.);vec2 cell=floor(c_),jd=(.5-abs(fract(c_)-.5))*B;float t1=h2(cell),t2=h2(cell.yx+4.);
          al*=.93+.14*t1;al=mix(al,al*vec3(1.05,.98,.92),(t2-.5)*.8);al*=1.+.07*(n9(q*vec2(9.,2.3))-.5)+.05*(n9(q*47.)-.5)*(1.-smoothstep(.004,.02,px));
          al*=mix(1.,.62+.46*sqrt(max(min(w9*.8,.7),1.-g*g)),see);float jo=max(edge9(jd.y,.0035,f9.y)*min(1.,.007/(f9.y+.0035)),(gz?1.:.55)*edge9(jd.x,.0025,f9.x)*min(1.,.005/(f9.x+.0025)));al*=1.-.62*jo;
          vec3 wv_=vec3(0.);if(gz){wv_=Tu*(n9(q*vec2(5.,3.)+t1*9.)-.5)*.030+vec3(0.,(n9(q*vec2(4.,6.)+t2*9.)-.5)*.024,0.);float lip=edge9(min(jd.x,jd.y),.010,px);nn=normalize(n+wv_);al*=1.-.16*lip;}
          if(!gz){float far9=1.-see,f3=1.-smoothstep(.05,.12,max(f9.x*.5,D*.00105));al*=1.+far9*f3*.085*cos(q.x*22.77);}
          rv=reflect(-e,normalize(nn+wv_));float F=(gz?.055:.028)+(gz?.80:.30)*pow(1.-max(dot(nn,e),0.),5.);spec9=mirror9(vW,rv,gz?1.6:5.)*F*(1.-.8*jo);float h_=max(dot(rv,sunD),0.);if(dot(n,sunD)>0.)spec9+=sunC*sunFine(vW,n)*(gz?pow(h_,300.)*1.1+pow(h_,40.)*.10:pow(h_,16.)*.10);}
        else if(m==23.||m==24.){ // painted, zinc and bronze metal
          float see=0.;if(m==23.){float P=.40,g=fract(q.x/P),x=min(g,1.-g)*P;see=1.-smoothstep(.03,.12,f9.x);float rb=edge9(x,.010,f9.x);al*=1.+see*.14*rb;float i=floor(q.x/P);al*=.97+.06*h2(vec2(i,5.));nn=normalize(n+Tu*((h2(vec2(i,1.))-.5)*.030+.014*sin(q.y*1.7+i*2.))+Tu*(g<.5?-1.:1.)*rb*.55*see);al*=1.-.35*see*edge9(abs(x-.014),.003,f9.x);}
          al*=.95+.10*n9(vW.xz*1.3+vW.y*1.7);float br=n9(vec2(q.x*160.,q.y*3.))-.5;nn=normalize(nn+Tu*br*.05*(1.-smoothstep(.003,.012,f9.x)));rv=reflect(-e,nn);float hu=max(al.r,max(al.g,al.b))+.001;vec3 F=mix(vec3(.06),al/hu*.42,.75)*(1.-F9)+F9*.75;spec9=mirror9(vW,rv,4.2)*F;if(dot(n,sunD)>0.)spec9+=sunC*sunFine(vW,n)*al/hu*pow(max(dot(rv,sunD),0.),34.)*.42;al*=.62;}
        else if(m==28.){ // cloth: a fine weave, and sun through it from the other side
          float wv9=(sin(q.x*1500.)*sin(q.y*1500.))*.05*(1.-smoothstep(.0005,.002,px));al*=1.+wv9+.05*(n9(q*vec2(3.,.7))-.5);float sm=abs(fract(q.x/1.25+.5)-.5)*1.25;al*=1.-.16*edge9(sm,.006,f9.x)*(1.-smoothstep(.01,.05,f9.x));nn=normalize(n+Tu*.10*(n9(q*vec2(2.2,.5))-.5));float bk=max(-dot(n,sunD),0.);if(bk>0.)spec9=al*al*1.05*sunC*bk*sunFine(vW,-n)*.62;spec9+=al*skyC*skyFine(vW,-n)*.22;}
        else if(m==29.||m==27.){ // stone or precast, and lime render
          float sn_=m==29.?1.:.45;al*=1.+sn_*(.09*(n9(q*1.9)-.5)+.10*(n9(q*23.)-.5)*(1.-smoothstep(.01,.05,px))+.16*(n9(q*140.)-.5)*(1.-smoothstep(.002,.008,px)));if(m==29.)al*=1.-.18*step(.86,n9(q*vec2(90.,75.)+3.))*(1.-smoothstep(.002,.009,px));spec9=mirror9(vW,reflect(-e,n),6.5)*(.014+.12*F9);}
        else if(m==32.){vec2 B=vec2(.60,.30),c_=q/B;c_.x+=.5*mod(floor(c_.y),2.);vec2 cell=floor(c_),jd=(.5-abs(fract(c_)-.5))*B;float t1=h2(cell);al*=.88+.22*t1;al=mix(al,al*vec3(1.05,.99,.92),h2(cell+9.)-.5);al*=1.+.12*(n9(q*7.)-.5)+.12*(n9(q*61.)-.5)*(1.-smoothstep(.004,.02,px));float jo=edge9(min(jd.x,jd.y),.004,px)*min(1.,.008/(px+.004));al*=1.-.55*jo;spec9=mirror9(vW,reflect(-e,n),6.)*(.012+.10*F9);}
        else if(m==30.){vec4 lf=texture2D(gardenTex,vU);if(hasFinish<.5||lf.a<.42)discard;al=toL(c*(lf.rgb*1.30+vec3(.06,.08,.045)));al=mix(vec3(dot(al,vec3(.3,.59,.11))),al,.84);float s_=sunFine(vW+n*.04,n);nn=normalize(vec3(n.x*.55,.75,n.z*.55));float bk=pow(max(dot(-e,sunD),0.),2.)*.5+.5*max(-dot(n,sunD),0.);
          vec3 L=sunC*s_*(.62*max(dot(nn,sunD)*.7+.3,0.)+vec3(.42,.52,.16)*bk*.8)+mix(gndC,skyC,.5+.5*nn.y)*mix(.80,1.50,sky9)*(1.+.85*glo);gl_FragColor=fin(al*L*1.08,vec3(0.),vW,vec3(.13,.16,.26));if(zc>.01)gl_FragColor.rgb=mix(gl_FragColor.rgb,vZ,zc*.5);return;}
        if((m==32.||m==29.)&&n.y>.7&&vW.y<1.2)spec9+=al*(skyC*.86+gndC*.75+sunC*.075)*(1.-clamp(sunFine(vW,n)*max(sunD.y,0.)*1.4,0.,1.))*smoothstep(.45,.95,sky9);   // the lift the city's own sidewalks get in shade, so new paving matches the walk beside it
        if(n.y>.5)al*=mix(vec3(.90,.85,.77),vec3(1.),smoothstep(.10,.42,sky9));   // a floor under cover gets its light by way of warm walls and ceilings, not straight from the blue sky
        spec9*=mix(.40,1.,sky9);float warm9=m==22.?1.:m==27.?.8*smoothstep(.25,.50,1.-al.b/(al.r+.001)):0.;if(warm9>0.){float sh_=1.-(dot(n,sunD)>0.?sunFine(vW,n)*min(1.,dot(n,sunD)*2.):0.);spec9+=al*al*vec3(1.35,1.,.80)*(skyC*.75+gndC*.5+sunC*.06)*sh_*warm9*mix(.5,1.,sky9);}   // fired clay lights itself in shade: what one rib throws back is already clay-colored
        if(abs(n.y)<.3)al*=1.-.12*(1.-smoothstep(0.,.7,vW.y));c=toS(al);kl=1.;
      }else{
  `;
  const BODY = `
    vec3 spec9=vec3(0.);
    if(v91>.5&&m==12.)m=30.;if(v91>.5&&m==5.&&abs(n.y)<.95)c*=1.3;if(m>19.5||v91>.5&&shop_>.5){vec2 q=vU,f9=fwidth(vU);vec3 Tu=dFdx(vW)*dFdy(vU.y)-dFdy(vW)*dFdx(vU.y);float dt=dFdx(vU.x)*dFdy(vU.y)-dFdy(vU.x)*dFdx(vU.y);Tu=normalize(Tu*(dt<0.?-1.:1.)+1e-6);vec3 rv;float F9=pow(1.-max(dot(n,e),0.),5.);
${BODY91}      if(m==26.){float id=floor(vC.r*255.+.5),W=vC.g*255./16.,H=vC.b*255./60.,ao=q_shade>.5?skyFine(vW,n):skyAt(vW,n),s_=0.;if(dot(n,sunD)>0.)s_=q_shade>.5?sunFine(vW,n):sunAt(vW+n*.12);vec3 gc=room9(vW,q,max(W,.6),max(H,1.),n,Tu,id,ao,s_*max(dot(n,sunD),0.),D);
        if(q_light<.5)gc=toS(gc);gl_FragColor=fin(gc,vec3(1.,.74,.42)*step(.35,h2(vec2(id,7.)))*night*.35,vW,vec3(.13,.16,.26));gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.88,.15,.25),mark*.2);if(zc>.01)gl_FragColor.rgb=mix(gl_FragColor.rgb,vZ,zc*.5);return;}
      if(m==20.||m==21.){float P=m==20.?.138:.42,i=floor(q.x/P),g=fract(q.x/P),see=1.-smoothstep(.02,.075,f9.x),gr=1.-smoothstep(.004,.02,f9.x),r=h2(vec2(i,floor(q.y/3.6+h2(vec2(i,2.))*3.)));al*=1.+(r-.5)*(m==20.?.34:.10)*see;al=mix(al,al*vec3(1.07,.98,.88),(h2(vec2(i,9.))-.4)*.6*see);
        float a=n9(vec2(q.x*70.,q.y*1.6+r*40.)),b=n9(vec2(q.x*190.,q.y*4.+r*17.)),wv_=sin((q.x-i*P)*150.+3.5*n9(vec2(q.x*9.+i,q.y*.7)))*.5+.5;al*=1.+gr*((a-.5)*.24+(b-.5)*.16-.07*wv_)+.05*(n9(vec2(q.x*3.,q.y*.35))-.5);
        if(m==20.){float px=f9.x/P,gap=1.-smoothstep(.030,.030+px,min(g,1.-g));al*=1.-.72*gap*see*min(1.,.055/px+.25);nn=normalize(n+Tu*(g-.5)*.13*see*step(.05,min(g,1.-g)));al*=.965+.035*see;}spec9=skyC*F9*.10;}
      else if(m==22.){float P=.092,g=fract(q.x/P)*2.-1.,see=1.-smoothstep(.014,.046,f9.x),s=g*.92;nn=normalize(n*sqrt(max(.12,1.-s*s*.86))-Tu*s*see);float jt=abs(fract(q.y/1.2)-.5)*1.2,jj=1.-smoothstep(.596-.004,.596,jt+f9.y*.0);al*=mix(1.,.80+.26*(1.-g*g),see*.9);al*=1.-.34*(1.-smoothstep(0.,.006+f9.y,.6-jt))*(1.-smoothstep(.02,.08,f9.y));
        float cell=h2(vec2(floor(q.x/.55),floor(q.y/1.2)));al*=.955+.09*cell;al*=1.+.05*(n9(vW.xy*3.+vW.z)-.5);rv=reflect(-e,nn);float F=.045+.5*pow(1.-max(dot(nn,e),0.),4.);spec9=street9(vW,rv)*F*.85+sunC*pow(max(dot(rv,sunD),0.),40.)*.55*(dot(n,sunD)>0.?1.:0.);}
      else if(m==23.||m==24.){float see=0.;if(m==23.){float P=.40,g=fract(q.x/P),x=min(g,1.-g)*P,px=f9.x;see=1.-smoothstep(.03,.12,px);float rb=1.-smoothstep(.008,.014+px,x),sd9=smoothstep(.012,.02,(g<.5?g:g-1.)*P)*(1.-smoothstep(.02,.05+px,(g<.5?g:g-1.)*P));al*=1.+see*(.22*rb-.26*sd9);float i=floor(q.x/P);al*=.975+.05*h2(vec2(i,5.));nn=normalize(n+Tu*((h2(vec2(i,1.))-.5)*.035+.02*sin(q.y*1.7+i*2.))+Tu*(g<.5?1.:-1.)*rb*.35*see);}
        al*=.97+.06*n9(vW.xz*1.3+vW.y*1.7);rv=reflect(-e,nn);spec9=mix(street9(vW,rv),skyC*.7,.55)*(.055+.42*F9)*(al*.6+.45)+sunC*pow(max(dot(rv,sunD),0.),14.)*.10*(al+.15);}
      else if(m==30.){vec4 lf=texture2D(gardenTex,vU);if(hasFinish<.5||lf.a<.42)discard;al=toL(c*(lf.rgb*1.30+vec3(.06,.08,.045)));nn=normalize(vec3(n.x*.55,.75,n.z*.55));} // garden leaves on the citywide buildings: the same cut-out as in an example
      else{al*=mix(vec3(1.),surf(5.,2.2,wv,sd,D),.35);al*=.97+.06*n9(wv*.7);}
      if(abs(n.y)<.3)al*=1.-.10*(1.-smoothstep(0.,.9,vW.y));c=toS(al);kl=1.;}}
    `;
  // Asked for by examples.js while an example is open. Every other building on the map keeps the map's own, smaller material.
  // rooms: the windows of ordinary new rowhouses show the same rooms and curtains as an open example does. Nothing else of the example drawing is turned on.
  root.Kit9Material = function (U, rooms) {
    const m = root.Kit.material(U); let f = m.fragmentShader; const put = (a, b) => { if (f.split(a).length !== 2) throw Error('study material: ' + a.slice(0, 40)); f = f.replace(a, () => b); };
    put('void main(){vec3 n=', LIB + LIB91 + 'void main(){vec3 n='); put('if(q_surf>.5&&(m<=2.', BODY + 'if(q_surf>.5&&(m<=2.');
    put('litL(kl>.5?al:toL(c),nn,vW,m==12.||m==5.?.4:0.,n);', 'litL(kl>.5?al:toL(c),nn,vW,m==12.||m==5.?.4:0.,n);if(m>19.5)o_+=v91>.5?spec9:spec9*mix(.35,1.,skyAt(vW,n));'); if (rooms) put('vec3 gc=room9(vW,q,max(W,.6),max(H,1.),n,Tu,id,ao,s_*max(dot(n,sunD),0.),D);', 'gSun=s_;vec3 gc=home91(vW,q,max(W,.6),max(H,1.),n,Tu,id,ao,s_,D);'); m.fragmentShader = f; return m;
  };
})(window);
