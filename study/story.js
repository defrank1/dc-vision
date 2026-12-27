// Edit the shot list here. Coordinates are east and north in local meters.
// The plan cut deliberately holds the exact camera for two seconds.
const ease=u=>u*u*(3-2*u);
function walk(x,y,yaw,pitch,travel,fov=50){
  return {st:{x:x+Math.sin(yaw)*travel,y:y+Math.cos(yaw)*travel,yaw,pitch,fov}};
}
const hill=[
  [0, false,'12th Street SE  ·  Today',u=>walk(-79.6,9,2.62,.09,2*u)],
  [3.4,false,'Adolf Cluss Court  ·  Today',u=>{
    const k=ease(Math.min(1,u*1.42));
    return {st:null,x:-4,y:-6,d:115-41*k,yaw:.52-.17*k,pitch:.6-.1*k,focus:[-4,-8,24]};
  }],
  [6.8,true,'Adolf Cluss Court  ·  Eight possible buildings',u=>({st:null,x:-4,y:-6,d:74-9*ease(Math.max(0,1.55*u-.55)),yaw:.35,pitch:.5,focus:[-4,-8,24]})],
  [9.6,true,'Looking west  ·  New front doors',u=>walk(-3.5,1.2,-2.05,.145,2.2*u)],
  [13.2,true,'Across the alley  ·  A brick frontage',u=>walk(10.5,-2.3,.50-.18*u,.28,.75*u,55)]
];
const shot=s=>[s.at,!!s.plan,s.label,u=>{
  // Each shot runs from `a` to `b`; street shots carry st:[x,y,yaw,pitch,fov], overhead shots x,y,d,yaw,pitch.
  const mix=(p,q)=>p+(q-p)*(s.ease===false?u:ease(u));
  if(s.a.st){const v=s.a.st.map((p,i)=>mix(p,(s.b?.st||s.a.st)[i]));return {st:{x:v[0],y:v[1],yaw:v[2],pitch:v[3],fov:v[4]||50}};}
  const o={st:null,focus:s.a.focus||null};for(const k of ['x','y','d','yaw','pitch'])o[k]=mix(s.a[k],s.b?s.b[k]:s.a[k]);return o;
}];
export function director({name='Capitol-Hill',shots=null,V,S,cv,go,draw,stopMotion}){
  const scenes=shots?shots.map(shot):hill, length=shots?shots.length_||shots.at(-1).until:17;
  const el=id=>document.getElementById(id);
  const setPlan=on=>{if(!!S.plan!==on)document.querySelector('input[name=when][value='+(on?'plan':'today')+']').click()};
  let origin=null,frame=0,t=0,prev=0;
  function seek(time){
    time=Math.max(0,Math.min(length,time));
    let i=scenes.length-1;
    while(time<scenes[i][0])i--;
    const [start,on,label,camera]=scenes[i];
    setPlan(on);
    const u=(time-start)/((scenes[i+1]?.[0]||length)-start);
    Object.assign(V,camera(ease(u)));
    if(el('sceneName').textContent!==label)el('sceneName').textContent=label;
    go();
  }
  function stop(){
    if(!origin)return;
    cancelAnimationFrame(frame);stopMotion();
    setPlan(origin.plan);Object.assign(V,origin.V);origin=null;
    el('watch').hidden=true;document.body.classList.remove('showing');go();
    el('cinema').focus({preventScroll:true});
  }
  function advance(now){
    if(!origin)return;
    if(prev&&!document.hidden)t+=Math.min(.15,(now-prev)/1000);
    prev=now;
    if(t>=length){stop();return}
    seek(t);frame=requestAnimationFrame(advance);
  }
  function play(){
    if(origin)return;
    origin={V:{...V},plan:!!S.plan};stopMotion();prev=t=0;
    document.body.classList.add('showing');el('watch').hidden=false;el('stop').focus();
    seek(0);frame=requestAnimationFrame(advance);
  }
  el('cinema').onclick=play;el('stop').onclick=stop;
  el('save').onclick=()=>{go();draw();Facades.frame(cv,name+'-'+(S.plan?'proposal':'today'))};
  addEventListener('keydown',e=>{if(e.key==='Escape')stop()});
  return {get running(){return !!origin},play,stop,seek,length};
}
