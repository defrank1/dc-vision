import fs from 'node:fs'; import {execSync} from 'node:child_process'; import {open,ready} from './lib.mjs';
// FAST=1 leaves out the picture itself while moving, so frames come quickly, as on a real computer, and shadows really are held back.
// What stays on screen after the visitor walks or turns and stops, through the map's own drawing loop: golden hour and plain light.
//   node tools/stills/rest.mjs <live|new> [phone] ; pictures go to OUT (default /tmp/rest)
const OUT=process.env.OUT||'/tmp/rest';fs.mkdirSync(OUT,{recursive:true});
const ver=process.argv[2],phone=process.argv[3]==='phone',old=execSync('git show origin/main:site/near.js',{maxBuffer:1e8}).toString();
const {page,close}=await open('#example=chevy-chase&view=sidewalk',{log:s=>/SH/.test(s)&&console.log(ver,s),patch:ver==='live'?{'/near.js':()=>old}:{},...(phone?{width:390,height:780}:{})}); await ready(page,'chevy-chase');
const S0=await page.evaluate(()=>({...rezone.V.st}));
const RUN=async({S0,pre,step,n,yaw,sight,fast})=>{const {ren,scene,cam,N,V}=rezone;V.st={...S0,pitch:.05,eye:1.7,fov:62,sight};const st=V.st,mv=(f,s,w)=>{const a=S0.yaw+yaw;st.x+=Math.sin(a)*f+Math.cos(a)*s;st.y+=Math.cos(a)*f-Math.sin(a)*s;st.yaw+=w};st.yaw+=yaw;mv(pre,0,0);
 const go=()=>{rezone.place();N.dome.position.copy(cam.position)};const fr=async k=>{for(let i=0;i<k;i++){rezone.redraw();const f=rezone.frames;while(rezone.frames===f)await new Promise(r=>setTimeout(r,20))}};
 await fr(2);await new Promise(r=>setTimeout(r,2500));for(let i=0;i<100&&(N.busy()||rezone.simple.busy());i++){await fr(1);await new Promise(r=>setTimeout(r,200))}
 N.trees(true);N.changed();await fr(3);let sh=0;const o=ren.render.bind(ren);let quick=fast;ren.render=(s,c)=>{if(!(quick&&s===scene&&c.isPerspectiveCamera))o(s,c);if(s===scene&&c.isOrthographicCamera)sh++};
 for(let i=0;i<n;i++){mv(...step);await fr(1);}
 const walking=sh/3;quick=false;
 for(let i=0;i<3;i++){rezone.redraw();const f=rezone.frames;while(rezone.frames===f)await new Promise(r=>setTimeout(r,50));await new Promise(r=>setTimeout(r,700))}
 ren.render=o;console.warn('SH',walking,'walking,',sh/3,'after resting');go();Contact.render(ren,scene,cam,V);const a=document.createElement('canvas');a.width=ren.domElement.width;a.height=ren.domElement.height;a.getContext('2d').drawImage(ren.domElement,0,0);return a.toDataURL()};
const J={fwd:{pre:0,step:[1.1,0,0],n:7,yaw:0},back:{pre:7.7,step:[-1.1,0,0],n:7,yaw:0},turn:{pre:0,step:[0,0,.051],n:4,yaw:0},turnb:{pre:0,step:[0,0,.051],n:4,yaw:1.57},side:{pre:0,step:[0,1.1,0],n:7,yaw:1.57},turnc:{pre:0,step:[0,0,.051],n:4,yaw:1.1}};
const all=async(t,sight,keys)=>{for(const k of keys){console.log(ver,t,k);const u=await page.evaluate(RUN,{S0,sight,fast:!!process.env.FAST,...J[k]});fs.writeFileSync(`${OUT}/rest_${phone?'phone_':''}${t}_${k}_${ver}.png`,Buffer.from(u.split(',')[1],'base64'))}};
if(phone){await all('day',0,['fwd','turnb']);}
else{await page.evaluate(()=>{Look.state.on.light=false;Look.apply();rezone.redraw()});await page.waitForTimeout(3000);await all('lightoff_sight',25,['back','side','turnb']);
await page.evaluate(()=>{Look.state.on.light=true;Look.state.preset='golden';Look.apply();rezone.redraw()});await page.waitForTimeout(5000);await all('golden',0,Object.keys(J));}
await close();console.log('done',ver);
