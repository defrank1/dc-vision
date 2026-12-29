// Round 9A, design review only. Materials for the study buildings, added to the map's own building shader, so light, shadow, haze and color handling are
// exactly the map's. Surface coordinates are meters: x across the boards, flutes or seams, y along them.
(root => {
  const M = root.Mat9 = { board: 20, beam: 21, flute: 22, seam: 23, satin: 24, room: 26, render: 27 };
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
  const BODY = `
    vec3 spec9=vec3(0.);
    if(m>19.5){vec2 q=vU,f9=fwidth(vU);vec3 Tu=dFdx(vW)*dFdy(vU.y)-dFdy(vW)*dFdx(vU.y);float dt=dFdx(vU.x)*dFdy(vU.y)-dFdy(vU.x)*dFdx(vU.y);Tu=normalize(Tu*(dt<0.?-1.:1.)+1e-6);vec3 rv;float F9=pow(1.-max(dot(n,e),0.),5.);
      if(m==26.){float id=floor(vC.r*255.+.5),W=vC.g*255./16.,H=vC.b*255./60.,ao=q_shade>.5?skyFine(vW,n):skyAt(vW,n),s_=0.;if(dot(n,sunD)>0.)s_=q_shade>.5?sunFine(vW,n):sunAt(vW+n*.12);vec3 gc=room9(vW,q,max(W,.6),max(H,1.),n,Tu,id,ao,s_*max(dot(n,sunD),0.),D);
        if(q_light<.5)gc=toS(gc);gl_FragColor=fin(gc,vec3(1.,.74,.42)*step(.35,h2(vec2(id,7.)))*night*.35,vW,vec3(.13,.16,.26));gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.88,.15,.25),mark*.2);if(zc>.01)gl_FragColor.rgb=mix(gl_FragColor.rgb,vZ,zc*.5);return;}
      if(m==20.||m==21.){float P=m==20.?.138:.42,i=floor(q.x/P),g=fract(q.x/P),see=1.-smoothstep(.02,.075,f9.x),gr=1.-smoothstep(.004,.02,f9.x),r=h2(vec2(i,floor(q.y/3.6+h2(vec2(i,2.))*3.)));al*=1.+(r-.5)*(m==20.?.34:.10)*see;al=mix(al,al*vec3(1.07,.98,.88),(h2(vec2(i,9.))-.4)*.6*see);
        float a=n9(vec2(q.x*70.,q.y*1.6+r*40.)),b=n9(vec2(q.x*190.,q.y*4.+r*17.)),wv_=sin((q.x-i*P)*150.+3.5*n9(vec2(q.x*9.+i,q.y*.7)))*.5+.5;al*=1.+gr*((a-.5)*.24+(b-.5)*.16-.07*wv_)+.05*(n9(vec2(q.x*3.,q.y*.35))-.5);
        if(m==20.){float px=f9.x/P,gap=1.-smoothstep(.030,.030+px,min(g,1.-g));al*=1.-.72*gap*see*min(1.,.055/px+.25);nn=normalize(n+Tu*(g-.5)*.13*see*step(.05,min(g,1.-g)));al*=.965+.035*see;}spec9=skyC*F9*.10;}
      else if(m==22.){float P=.092,g=fract(q.x/P)*2.-1.,see=1.-smoothstep(.014,.046,f9.x),s=g*.92;nn=normalize(n*sqrt(max(.12,1.-s*s*.86))-Tu*s*see);float jt=abs(fract(q.y/1.2)-.5)*1.2,jj=1.-smoothstep(.596-.004,.596,jt+f9.y*.0);al*=mix(1.,.80+.26*(1.-g*g),see*.9);al*=1.-.34*(1.-smoothstep(0.,.006+f9.y,.6-jt))*(1.-smoothstep(.02,.08,f9.y));
        float cell=h2(vec2(floor(q.x/.55),floor(q.y/1.2)));al*=.955+.09*cell;al*=1.+.05*(n9(vW.xy*3.+vW.z)-.5);rv=reflect(-e,nn);float F=.045+.5*pow(1.-max(dot(nn,e),0.),4.);spec9=street9(vW,rv)*F*.85+sunC*pow(max(dot(rv,sunD),0.),40.)*.55*(dot(n,sunD)>0.?1.:0.);}
      else if(m==23.||m==24.){float see=0.;if(m==23.){float P=.40,g=fract(q.x/P),x=min(g,1.-g)*P,px=f9.x;see=1.-smoothstep(.03,.12,px);float rb=1.-smoothstep(.008,.014+px,x),sd9=smoothstep(.012,.02,(g<.5?g:g-1.)*P)*(1.-smoothstep(.02,.05+px,(g<.5?g:g-1.)*P));al*=1.+see*(.22*rb-.26*sd9);float i=floor(q.x/P);al*=.975+.05*h2(vec2(i,5.));nn=normalize(n+Tu*((h2(vec2(i,1.))-.5)*.035+.02*sin(q.y*1.7+i*2.))+Tu*(g<.5?1.:-1.)*rb*.35*see);}
        al*=.97+.06*n9(vW.xz*1.3+vW.y*1.7);rv=reflect(-e,nn);spec9=mix(street9(vW,rv),skyC*.7,.55)*(.055+.42*F9)*(al*.6+.45)+sunC*pow(max(dot(rv,sunD),0.),14.)*.10*(al+.15);}
      else{al*=mix(vec3(1.),surf(5.,2.2,wv,sd,D),.35);al*=.97+.06*n9(wv*.7);}
      if(abs(n.y)<.3)al*=1.-.10*(1.-smoothstep(0.,.9,vW.y));c=toS(al);kl=1.;}
    `;
  const base = root.Kit.material;
  root.Kit.material = function (U, tile) {
    const m = base(U, tile); let f = m.fragmentShader; const put = (a, b) => { if (f.split(a).length !== 2) throw Error('study material: ' + a.slice(0, 40)); f = f.replace(a, () => b); };
    put('void main(){vec3 n=', LIB + 'void main(){vec3 n='); put('if(q_surf>.5&&(m<=2.', BODY + 'if(q_surf>.5&&(m<=2.');
    put('litL(kl>.5?al:toL(c),nn,vW,m==12.||m==5.?.4:0.,n);', 'litL(kl>.5?al:toL(c),nn,vW,m==12.||m==5.?.4:0.,n);if(m>19.5)o_+=spec9*mix(.35,1.,skyAt(vW,n));'); m.fragmentShader = f; return m;
  };
})(window);
