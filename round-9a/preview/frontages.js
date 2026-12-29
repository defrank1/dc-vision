// The footprint and survey remain authoritative. Apply this layer only to a
// street-facing residential building. Coordinates use Maryland State Plane, m.
(function (root) {
  'use strict';
  // Set from the visual settings panel. ?paint= and ?records=0 still set the starting values on a local copy.
  const params=new URLSearchParams(root.location?.search||'');
  const settings={paint:{bare:'minimal',minimal:'minimal',colorful:'colorful'}[params.get('paint')]||'standard',records:params.get('records')!=='0'};
  const paints=[[230,219,197],[212,202,183],[173,184,169],[138,160,167],[216,180,135],[214,198,157],[141,154,136],[126,148,159],[184,161,145],[181,120,99],[108,130,132],[223,217,205],[165,169,169],[106,117,131],[199,156,142],[209,188,137],[149,163,150],[179,190,199]];
  const areas = [
    {name:'18th Street NE', x:401830, y:136240, r:155, address:'319 18TH STREET NE'},
    {name:'Eastern Market', x:400408, y:135464, r:225, address:'212 8TH STREET SE'}
  ];
  const hash = s => {let v=2166136261;for(const x of s)v=Math.imul(v^x.charCodeAt(0),16777619);return v>>>0};
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const dark=[49,50,48],ivory=[229,222,202],stone=[182,171,149];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
  const uv=(p,f)=>{const q=[p[0]-f.o[0],p[1]-f.o[1]];return [dot(q,f.t),dot(q,f.n)]};
  const names=['straight front','porch row','projecting bay','angled bay'];
  function index(tile, buildings, shapes, Q, ox, oy, all=false){
    const result=new Map(), picks=new Map();
    if(!tile.records&&!all&&!root.Facades.catalog?.size&&!areas.some(z=>Math.abs(ox+750-z.x)<750+z.r && Math.abs(oy+750-z.y)<750+z.r))return result;
    // Find the first substantial dwelling from the street, not its rear garage.
    buildings.forEach((b,i)=>{
      const l=tile.lots[b[0]], s=shapes?.[i];
      if(!l?.adr || !/^Residential|^Cooperative|^Condominium/i.test(l.use)||s?.k||s?.gone||b[1]<48||b[1]>138)return;
      const area=areas.find(a=>Math.hypot(l.ring[0][0]-tile.gx+ox-a.x,l.ring[0][1]-tile.gy+oy-a.y)<a.r);
      if(!tile.records&&!area&&!all&&!root.Facades.read(l.adr).source)return;
      const f=Q.frame(l.ring,l.codes);
      if(!f||f.front/3.28084>10.6||f.front<11.2)return;
      const ring=[];let x=0,y=0;
      for(let j=0;j<b[3].length;j+=2)ring.push([tile.gx+(x+=b[3][j])/10,tile.gy+(y+=b[3][j+1])/10]);
      const size=Math.abs(Q.area(ring));if(size<32||size>420)return;
      const local=ring.map(p=>uv(p,f)), base=Math.min(...local.map(p=>p[1]));
      const width=Math.max(...local.map(p=>p[0]))-Math.min(...local.map(p=>p[0]));
      if(base>14||width<3.4||width>10.8)return;
      const prior=picks.get(b[0]); if(prior&&prior.base<=base)return;
      const obs=root.Facades.read(l.adr);
      const porch=obs.porch==='none'?0:obs.porch==='inside'?1:obs.porch==='outside'?2:s?.seen?s.porch:0;
      const mid=(f.u0+f.u1)/2, center=f.o.map((v,k)=>v+mid*f.t[k]);
      const id=hash(l.ssl+'|'+l.adr);
      const raw=tile.records?.homes?.[i];
      const packed=raw && raw[0]===id ? raw:null;
      const record=settings.records && packed ? decode(packed):null;
      const permit=record?.permit && record.date ? l.ssl.slice(0,4)+'/'+record.date+'/'+record.permit : null;
      picks.set(b[0],{i,l,year:l.yr,block:l.ssl.slice(0,4)+'|'+l.adr.replace(/^\d+\s+/,''),compiled:record&&!obs.porch?packed.slice(1,4):null,record,permit,area:area?.name||'City',id,base,center,f,width,porch,obs,material:b[2],h:b[1]/10,
        measured:!!s?.V,side:obs.entrance||((id&8)?'right':'left'),family:porch?1:0});
    });
    if(tile.collect){
      for(const a of picks.values()){
        a.center[0]+=ox-tile.gx;a.center[1]+=oy-tile.gy;
        a.local=a.i;a.i=tile.collect.length;tile.collect.push(a);
      }
      return result;
    }
    return finish(picks.values());
  }
  function finish(candidates){
    const rows=[], result=new Map();
    // Adjacent frontage centers and similar construction, never the whole street.
    // Stable components give repeated dimensions even across house cell boundaries.
    const buckets=new Map();
    function head(o){while(o.parent)o=o.parent;return o}
    for(const a of candidates){
      const [x,y]=a.center.map(k=>Math.floor(k/12));
      for(let u=x-1;u<=x+1;u++)for(let v=y-1;v<=y+1;v++)for(const b of buckets.get(u+','+v)||[]){
        if(!a.year||!b.year||Math.abs(a.year-b.year)>4||!!a.porch!==!!b.porch||dot(a.f.n,b.f.n)<.98)continue;
        // A property missing its permit cannot bridge two documented rows.
        if(a.permit!==b.permit)continue;
        const d=a.center.map((q,j)=>q-b.center[j]);
        if(Math.abs(dot(a.f.n,d))>1.5||Math.abs(a.width-b.width)>1.25||Math.abs(a.h-b.h)>1.35||
           Math.abs(Math.abs(dot(a.f.t,d))-(a.width+b.width)/2)>1.35)continue;
        const m=head(a),n=head(b);if(m!==n)m.parent=n;
      }
      const key=x+','+y;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(a);rows.push(a);
    }
    const groups=new Map();
    for(const a of rows){const k=head(a);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(a)}
    for(const group of groups.values()){

      const seed=Math.min(...group.map(a=>a.id));
      const heights=group.map(a=>a.h).sort((a,b)=>a-b);
      for(const a of group){
        delete a.parent;
        const [family,count,height]=a.compiled||[seed,group.length,heights[Math.floor(heights.length/2)]];
        a.group=family;a.count=count;a.median=height;
        a.trim=family%6===4&&!a.porch?[61,66,63]:ivory;
        a.floors=Number(a.obs.floors)||a.record?.floors||clamp(Math.round((height-(a.porch?1.05:.63))/(a.porch?3.28:3.1)),1,4);
        // Brick describes the substrate. Never use a permit as evidence of exposed brick today.
        if((a.material===0||a.obs.material==='paint') && a.obs.material!=='siding'){
          const brick=[[154,82,60],[138,70,53],[164,93,70],[137,77,61],[150,88,67],[158,91,74]][family%6];
          const block=hash(a.block);
          const density=settings.paint==='minimal'?0:settings.paint==='colorful'?.72:
             clamp((a.year && a.year<1918?.48:a.porch?.25:.29)+((block%101)-50)*.004,.08,.72);
          const paint=a.obs.material==='paint'||(!a.obs.material&&!a.obs.wall&&hash('coat'+a.id)%1000<density*1000);
          const color=paint?paints[hash('hue'+a.id)%paints.length]:brick;
          if(!a.obs.wall)a.color=color.map(v=>Math.round(v*(.94+(a.id%17)/135)));
          a.painted=paint;
        }
        result.set(a.i,a);a.l.frontage=a;delete a.l;
      }
    }
    return result;
  }
  function decode(r){
    const [id,group,count,height,permit,date,floors,tax,historic,front,wall,lat,lng]=r;
    return {permit,date,floors,tax,historic,front,wall,map:[lat,lng]};
  }
  function resolve(a,E,v0,old){
    const cand=E.map((e,i)=>({e,i})).filter(({e})=>!e.p && e.fr>.86 && e.v<v0+2.85 && e.L>=1.23);
    let main=old;
    if(!a.porch && cand.length>1){
      const rear=cand.filter(({e})=>e.v>v0+.52 && e.L<=3.85);
      const angles=E.some(e=>e.fr>.27 && e.fr<.86 && e.L>.73 && e.v<v0+2.6);
      if(rear.length){
        a.family=angles?3:2;
        main=rear.sort((x,y)=>y.e.L-x.e.L)[0].i;
      }
    }
    if(a.obs.entrance && cand.length>1){
      const pos=({e})=>uv(e.a,a.f)[0]+e.L*.5;
      cand.sort((x,y)=>pos(x)-pos(y));main=cand[a.side==='left'?0:cand.length-1].i;
    }
    if(main<0 || !E[main] || E[main].p || E[main].L<1.22)main=cand[0]?.i??-1;
    a.plane=main<0?'unknown':E[main].v-v0>.52?'inset':'front';
    return main;
  }
  function opening(a,e,main,c,ww){
    if(e.p||e.fr<.26)return {c,ww};
    const L=e.L;
    if(main && a.obs.bays && L/+a.obs.bays>=1.22)c=+a.obs.bays;
    else if(main&&a.porch)c=clamp(Math.round(L/1.86),2,5);
    else if(!main && L>=1.04)c=clamp(Math.round(L/1.72),1,5);
    else if(main&&L>=1.22)c=Math.max(c,1);
    ww=clamp(L/Math.max(1,c)*(a.porch?.7:.64),.53,1.15);
    return {c,ww};
  }
  function reveal(K,o,frame,trim,style){
    const x=o.x,X=x+o.w,h=o.y,H=h+o.h,w=.052;
    for(const u of [x,X-w])K.box(u,u+w,h,H,-.135,-.018,frame,0);
    for(const v of [h,h+o.h*.47,H-w])K.box(x,X,v,v+w,-.135,-.023,frame,0);
    if(o.w>1.08)K.box(x+o.w*.5-.022,x+o.w*.5+.022,h,H,-.125,-.033,frame,0);
    if(style==='arch'){
      for(let j=0;j<11;j++){
        const v=i=>Math.PI*i/11, pt=(i,r)=>[x+o.w/2+Math.cos(v(i))*(o.w/2+r),H-o.w*.175+Math.sin(v(i))*(o.w*.175+r),.036];
        K.quad(pt(j,.003),pt(j+.97,.003),pt(j+.97,.125),pt(j,.125),trim,0);
      }
    }else if(style==='jack'){
      for(let j=0;j<9;j++){
        const pt=(i,r)=>[x+o.w*i/9+(i/9-.5)*r,H+r,.035];
        K.quad(pt(j,0),pt(j+.93,0),pt(j+.93,.17),pt(j,.17),trim,0);
      }
    }else K.box(x-.06,X+.06,H,H+.117,.001,.045,trim,0,1);
    K.box(x-.071,X+.071,h-.104,h-.075,.045,.105,trim,0,1);
  }
  function portal(K,x,b,h,trim,a){
    const y=b+h;
    for(const u of [x-.57,x+.48])K.box(u,u+.09,b,y,-.02,.09,trim,0);
    K.box(x-.61,x+.61,y-.045,y+.078,.01,.125,trim,0,1);
    if(h>2.24){
      K.pane(x-.438,y-.3,.876,.246,-.088,{nx:a.porch?3:1});
      K.box(x-.5,x+.5,y-.33,y-.296,-.092,.006,trim,0);
    }
    K.box(x-.54,x+.54,b-.025,b+.018,-.15,.13,stone,0);
  }
  function dress(K,a,e,b,dp,F,wall,m,trim){
    const W=e.L,x=e.door,y=b+Math.min(2.65,F-.1);
    if(dp>0){
      const pier=a.group%3!==2;
      const pc=pier?wall:trim;
      // Full-width porch. Keep the run clear of a center post in the doorway.
      K.box(0,W,b-.095,b+.008,0,dp+.045,stone,0,1);
      K.box(.02,W-.02,y-.13,y-.065,.035,dp-.08,[119,123,115],0,1);
      for(const u of [.19,W-.19]){
        K.box(u-.178,u+.178,b,b+.76,dp-.38,dp-.023,pc,pier?m:0);
        K.box(u-.197,u+.197,b+.72,b+.795,dp-.4,dp,stone,0,1);
        K.box(u-.103,u+.103,b+.794,y-.04,dp-.30,dp-.095,trim,0);
        K.box(u-.14,u+.14,y-.31,y-.16,dp-.34,dp-.062,trim,0,1);
      }
      K.box(0,W,y-.18,y-.12,dp+.106,dp+.171,trim,0,1);
      K.box(0,W,y-.121,y-.074,dp+.118,dp+.145,dark,0);
      for(const [l,r] of [[.25,x-.69],[x+.69,W-.25]])if(r-l>.1){
        for(const h of [b+.12,b+.87])K.box(l,r,h,h+.043,dp-.149,dp-.09,trim,0);
        for(let u=l+.075;u<r;u+=.134)K.quad([u,b+.13,dp-.102],[u+.036,b+.13,dp-.102],[u+.036,b+.88,dp-.102],[u,b+.88,dp-.102],trim,0);
        if(r-l>1.6)K.box((l+r)/2-.46,(l+r)/2+.46,.36,.64,dp+.008,dp+.017,dark,0);
      }
    }
    const reach=dp+e.st*.28+(dp?0:.5);
    for(let i=0;i<e.st;i++){
      const z=reach-i*.28,h=b*(i+1)/e.st;
      K.box(x-.704,x+.704,h-.049,h+.005,z-.27,z+.019,[203,193,176],0,1);
    }
    for(const u of [x-.645,x+.645]){
      const z=dp+(dp?0:.5);
      for(let i=0;i<=e.st;i+=1){
        const t=i/e.st,p=z+t*(reach-z),h=b*(1-t);
        K.box(u-.015,u+.015,Math.max(.11,h-.012),h+.901,p-.016,p+.016,dark,0);
      }
      for(const j of [-.024,.024])K.quad([u+j,b+.88,z],[u+j,b+.934,z],[u+j,.934,reach],[u+j,.88,reach],dark,0);
      K.quad([u-.024,b+.934,z],[u+.024,b+.934,z],[u+.024,.934,reach],[u-.024,.934,reach],dark,0);
    }
    if(!dp || a.f.corner || W<3.5)return;
    const end=Math.min(10,e.v-a.f.v0-.13);
    if(end<reach+.64)return;
    let seed=a.id;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const z0=dp+.05;
    K.box(x-.615,x+.615,.072,.173,reach-.08,end+.14,[181,171,153],0);
    for(let z=reach+.86;z<end;z+=1.09)K.box(x-.61,x+.61,.173,.178,z,z+.012,[109,104,97],0);
    for(const [l,r] of [[.06,x-.78],[x+.78,W-.06]]){
      if(r-l<.54)continue;
      K.box(l,r,.061,.139,z0,end,[102,115,65],14);
      K.box(l,r,.138,.148,z0,z0+.87,[84,64,46],14);
      const hedge=random()>.36;
      for(let u=l+.34;u<r-.08;u+=.57){
        shrub(K,u,z0+.45,.34,.59+.45*random(),random);
        if(hedge)shrub(K,u,end-.35,.33,.48+.21*random(),random);
      }
      if(!hedge&&r-l>1){
        const z=end-.02;
        for(const h of [.29,.89])K.box(l,r,h,h+.032,z-.014,z+.014,dark,0);
        for(let u=l;u<r;u+=.14)K.quad([u,.18,z],[u+.016,.18,z],[u+.016,.98,z],[u,.98,z],dark,0);
        for(const u of [l,r])K.box(u-.027,u+.027,.13,1.02,z-.028,z+.028,dark,0);
      }
    }
  }
  function shrub(K,x,z,r,h,rand){
    for(let j=0;j<15;j++){
      const a=j*2.4,co=Math.cos(a),si=Math.sin(a),s=r*(.64+.3*rand()),X=x+co*r*.56,Z=z+si*r*.56;
      const y=.14+(j%3)*h*.18,H=y+h*(.42+.3*rand());
      const u=rand()>.5?.5:0, v=rand()>.5?.5:0;
      const color=j%3===2?[83,85,81]:[54,63,69];
      K.quad([X-s*si,y,Z+s*co],[X+s*si,y,Z-s*co],[X+s*si+co*.11,H,Z-s*co+si*.11],[X-s*si+co*.11,H,Z+s*co+si*.11],color,12,[u,v,u+.5,v,u+.5,v+.5,u,v+.5]);
    }
  }
  function describe(a){
    if(!a)return null;
    const observed=Object.keys(a.obs).filter(k=>k!=='source'&&k!=='address');
    return {area:a.area,records:a.record,paint:a.obs.wall?'observed color':a.painted?'illustrative paint':'estimated finish',form:names[a.family],similar:a.count,floors:a.renderedFloors||a.floors,entry:a.plane||'pending',observed};
  }
  root.Frontages={settings,areas,index,finish,resolve,opening,reveal,portal,dress,describe};
})(typeof window==='undefined'?globalThis:window);
