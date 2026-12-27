// Illustrative, deterministic site dressing. The two buffer pairs keep new
// street furniture and all its vegetation attached to the proposal switch.
export function addLife({props=true,sites=new Set(),G,H,Kit,Gd,PDetail,D,NB,LB,LP,near,EV,plan,add}){
  const {c,IRON,M,rnd}=H, R=rnd(1419);
  const world=B=>Kit.pen(B,(x,h,y)=>[x,h,-y]), P=world(PDetail), K=world(Gd);
  const cedar=c('#946a45'), zinc=c('#717874'), clay=c('#ad593b'), black=c('#282d2b');
  function pot(k,leaves,x,y,h,r,tall,paint=clay){
    const ring=(z,s,i)=>[x+s*Math.cos(i*Math.PI/8),z,y+s*Math.sin(i*Math.PI/8)];
    const top=h+1.75*r;
    for(let i=0;i<16;i++){
      for(const [a,b,u,v] of [[h,top-.05,r*.69,r*.95],[top-.05,top,r,r],[top,top-.015,r,r*.86]]){
        k.quad(ring(a,u,i),ring(a,u,i+1),ring(b,v,i+1),ring(b,v,i),paint,M.plain);
      }
      k.quad(ring(top-.015,.86*r,i),ring(top-.015,.86*r,i+1),[x,top-.015,y],[x,top-.015,y],c('#433228'),M.soil);
    }
    G.shrub(leaves,x,top-.05,-y,r*1.4,tall,2,[.57,.77,.55],64,R);
    G.shrub(leaves,x,top+.41*tall,-y,r*.95,tall*.66,3,[.88,.99,.67],32,R);
    if(R()<.35)G.shrub(leaves,x+.05,top+.62*tall,-y,r*.68,.16,0,[1.7,.62,.92],12,R);
  }
  function seat(k,x,y,h){
    for(const a of [-.56,.56]){
      for(const b of [-.16,.16])k.box(x+a-.025,x+a+.025,h,h+.43,y+b-.026,y+b+.026,black,M.iron);
      k.box(x+a-.027,x+a+.027,h+.35,h+.41,y-.22,y+.22,black,M.iron);
    }
    for(let b=-.2;b<.19;b+=.086)k.box(x-.76,x+.76,h+.41,h+.455,y+b,y+b+.074,cedar,M.board,1);
  }
  // Use each lot's long dimension, rejecting angled lots, occupied cells,
  // alley space and the two sites that will change in the proposed view.
  const seen=new Set();
  for(const b of NB){
    if(b.s||!b.main||b.near>24||seen.has(b.l)||!D.lots[b.l]||sites.has(b.l)||/330 Adolf|1253 C /.test(b.a))continue;
    seen.add(b.l);
    const r=D.lots[b.l].r, f=b.f, t=[-f[1],f[0]];
    if(r.length!==8||Math.max(...f.map(Math.abs))<.999)continue;
    const u=[],v=[];
    for(let i=0;i<8;i+=2){u.push(t[0]*r[i]+t[1]*r[i+1]);v.push(f[0]*r[i]+f[1]*r[i+1]);}
    const side=Math.min(...u)+.09,back=Math.min(...v),width=Math.max(...u)-side;
    if(width<3.5||width>10||b.main.v0-back>22)continue;
    const pt=(a,d)=>[(side+a)*t[0]+d*f[0],(side+a)*t[1]+d*f[1]];
    const pen=Kit.pen(Gd,(a,h,d)=>{const [x,y]=pt(a,d);return [x,h,-y]});
    const boards=R()<.54?cedar:c('#796455'), high=1.45+.45*R();
    for(let d=back+.65;d<b.main.v0-1.1;d+=1.05){
      const [x,y]=pt(.22,d+.5);
      if(near(x,y,.6)||EV(x,y))continue;
      pen.box(-.024,.024,.09,high,d,d+1.04,boards,M.slat);
      pen.box(-.051,.051,.08,high+.065,d,d+.09,boards,M.plain);
      pen.box(-.041,.041,high,high+.045,d,d+1.055,boards,M.plain);
      const [i,j]=pt(.72,d+.5);
      if(!near(i,j,.5)&&R()<.74)G.shrub(LB,i,.09,-j,.52,.69+R()*1.1,2,[.65,.84,.6],28,R);
    }
    const [x,y]=pt(width*.53,(b.main.v0+back)*.5);
    if(!near(x,y,1.6)&&!EV(x,y)&&R()<.65){
      K.box(x-1.38,x+1.38,.091,.143,y-1.36,y+1.36,c('#937668'),M.pave);
      seat(K,x,y-.97,.145);
      pot(K,LB,x+1.02,y+.86,.145,.27,.75);
      K.box(x-.36,x+.36,.69,.74,y-.3,y+.34,cedar,M.board,1);
      K.box(x-.056,x+.056,.14,.69,y-.06,y+.06,IRON,M.iron);
    }
    if(b.fy>2.1&&b.door&&R()<.68){
      const a=b.door, u=(a.dx+a.dw/2)/a.L;
      const end=[a.a[0]+(a.q[0]-a.a[0])*u,a.a[1]+(a.q[1]-a.a[1])*u];
      const sideOfPath=(end[0]*t[0]+end[1]*t[1]-side>width/2?-1:1)*1.04;
      const x=end[0]+f[0]*(b.fy-.74)+t[0]*sideOfPath, y=end[1]+f[1]*(b.fy-.74)+t[1]*sideOfPath;
      if(!near(x,y,.3)&&!EV(x,y))pot(K,LB,x,y,.13,.2,.58,R()<.5?clay:zinc);
    }
  }
  // One bicycle, including the spokes, fork, saddle, bars and rear rack.
  function bike(k,x,y,h){
    const B=k.sub((a,b,d)=>[x+.973*a+.23*d,h+b,y-.23*a+.973*d]);
    function tube(p,q,r,col=IRON){
      const [a,b]=p,[u,v]=q,angle=Math.atan2(v-b,u-a),co=Math.cos(angle),si=Math.sin(angle);
      B.sub((l,t,z)=>[a+l*co-t*si,b+l*si+t*co,z]).box(0,Math.hypot(u-a,v-b),-r,r,-r,r,col,M.iron,1);
    }
    for(const o of [-.52,.52]){
      const circle=(i,r)=>[o+r*Math.cos(i*Math.PI/16),.35+r*Math.sin(i*Math.PI/16)];
      for(let i=0;i<32;i++){
        tube(circle(i,.33),circle(i+1,.33),.021,black);
        tube(circle(i,.303),circle(i+1,.303),.008,zinc);
        if(i%2===0)tube([o,.35],circle(i,.3),.003,zinc);
      }
    }
    const A=[-.52,.35],E=[-.11,.3],C=[-.25,.8],D=[.31,.78],F=[.52,.35];
    for(const [a,b] of [[A,C],[C,E],[E,A],[E,D],[D,C],[D,F],[C,[-.29,.94]],[D,[.28,1.02]]])
      tube(a,b,.018,c('#186762'));
    tube([-.42,.94],[-.18,.94],.03,black);tube([.28,1.02],[.39,1.02],.019,zinc);
    B.box(.37,.41,1,1.04,-.26,.26,black,M.iron);
    tube([-.83,.74],[-.32,.74],.013);tube(A,[-.77,.74],.01);
  }
  if(!props){add(PDetail,plan);return;}
  bike(P,-9.45,-4.26,.05);
  seat(P,-15.96,-5.93,.12);
  for(const [x,y,r,h,t] of [[-3.29,-5.12,.24,.86,zinc],[-3.82,-5.02,.17,.31,clay],
      [-12.58,-5.15,.3,1.22,black],[-15.06,-5.86,.21,.65,clay],[-20.8,-5.75,.35,.91,zinc],
      [-22,-5.12,.22,.58,clay],[11.3,4.35,.32,1.21,black],[11.91,4.4,.19,.41,clay],
      [15.3,4.36,.25,.79,zinc],[19,4.34,.28,.83,clay],[24.1,4.39,.29,.73,black],[29.75,4.42,.2,.45,clay]])
    pot(P,LP,x,y,y>0?.126:.114,r,h,t);
  for(const [x,h] of [[-15.8,3.15],[-17.75,6.3],[-19.49,6.3]])pot(P,LP,x,-6.03,h,.215,.68,zinc);
  P.box(-18.01,-16.87,.112,.13,-6.69,-6.12,c('#725134'),M.plain);
  add(PDetail,plan);
}
