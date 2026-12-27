const fs=require('fs');const Q=require(__dirname+'/..'+'/site/zoning.js');global.window=global;require(__dirname+'/..'+'/site/shape.js');
function und(r){let x=0,y=0,A=[];for(let i=0;i<r.length;i+=2)A.push([(x+=r[i])/10,(y+=r[i+1])/10]);return A}
const assert=require('node:assert/strict');
global.THREE=require('three-r128');
const edits=new Map();
global.Facades={catalog:edits,read:adr=>edits.get(adr)||{}};
require('../site/frontages.js');require('../site/buildings.js');
const read=file=>fs.readFileSync(__dirname+'/../site/'+file);
const evidence=require('./packs.js')(__dirname+'/../site/evidence');
const city=JSON.parse(read('city.json')), stats={},times=[];
let total=0,seen=0;
for(const [x,y] of city.tiles){
 const key=x+'_'+y, d=JSON.parse(read('tiles/'+key+'.json'));
 const buf=read('shape/'+key+'.bin'), sh=Shape.read(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength));
 const tile={records:evidence(x,y),gx:0,gy:0,lots:d.l.map(l=>({adr:l[1],ssl:l[0],yr:l[6],use:city.uses[l[7]],ring:und(l[12]),codes:l[13]}))};
 const index=all=>Frontages.index(tile,d.b,sh,Q,x*city.ts,y*city.ts,all);
 const start=performance.now(),all=index(true);
 times.push(performance.now()-start);total+=all.size;
 const pilot=index(false);assert.equal(pilot.size,Object.keys(tile.records.homes).length);if(!pilot.size)continue;
 const H=JSON.parse(read('near/'+key+'.json')).h;
 for(const [i,a] of pilot){
  const b=d.b[i],l=tile.lots[b[0]],s=sh[i],h=H.substr(b[0]*3,3);
  const p=stats[a.area]??={eligible:0,grouped:0,built:0,inset:0,before:0,after:0};
  p.eligible++;if(a.count>1)p.grouped++;
  if(!h||h[0]==='.'||(s?.V?s.top*.9:b[1]/10)>16)continue;
  function make(profile){
   const B=Kit.buffer();
   Kit.house(B,und(b[3]),b[1]/10,l,h,a.color||[153,87,74],i%9973,Q,{profile,R:s&&Shape.roof(s),s,gx:0,gy:0});
   for(const k of ['p','c','u','z','i'])assert(B[k].every(Number.isFinite),l.adr+k);
   assert(B.i.length&&B.i.every(j=>j>=0&&j<B.n),l.adr);
   return B.i.length/3;
  }
  if(a.area!=='City')p.before+=make();p.after+=make(a);p.built++;
  p.painted=(p.painted||0)+Number(!!a.painted);
  p.supported=(p.supported||0)+Number(!!a.record?.floors);
  p.applied=(p.applied||0)+Number(!!a.record?.floors && a.record.floors===a.renderedFloors);
  if(!a.record)throw Error('missing '+l.adr);
  assert(a.record.map.every(Number.isFinite));
  if(a.plane==='inset')p.inset++;
  if(Frontages.areas.some(z=>z.address===l.adr)){
   console.log(l.adr,Frontages.describe(a));seen++;
   if(l.adr.startsWith('212 ')){assert.equal(a.plane,'inset');assert.equal(a.renderedFloors,2);assert.equal(a.record.front,'brick & stone');}
   else {assert(a.porch);assert.equal(a.count,7);assert.equal(a.record.permit,'178789');}
   edits.set(l.adr,{source:'synthetic',floors:2,bays:3,entrance:'right',porch:'none'});
   const test=index(false).get(i);assert.equal(test.porch,0);assert.equal(test.side,'right');assert.equal(test.floors,2);make(test);edits.clear();
  }
 }
}
assert.equal(seen,2);assert.equal(total,63351);
times.sort((a,b)=>a-b);
console.log(stats,{tiles:times.length,total,medianMs:times[Math.floor(times.length*.5)],p95Ms:times[Math.floor(times.length*.95)]});
