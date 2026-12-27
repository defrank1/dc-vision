// Writes build/evidence/X_Y.json. Then run: python3 tools/pack.py pack build/evidence site/evidence
const fs=require('fs'),Q=require('../site/zoning.js');
global.window=global;global.Facades={read:()=>({})};require('../site/shape.js');require('../site/frontages.js');
function und(r){let x=0,y=0,A=[];for(let i=0;i<r.length;i+=2)A.push([(x+=r[i])/10,(y+=r[i+1])/10]);return A}
const read=f=>fs.readFileSync(f), city=JSON.parse(read('site/city.json')),collect=[],tiles={},join=process.argv[2]&&JSON.parse(read(process.argv[2]));
const special=join?JSON.parse(read('tools/places.json')):{};
for(const [x,y] of city.tiles){
 const key=x+'_'+y, d=JSON.parse(read('site/tiles/'+key+'.json'));
 const buf=read('site/shape/'+key+'.bin'), sh=Shape.read(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength));
 const tile={gx:0,gy:0,collect,lots:d.l.map(l=>({adr:l[1],ssl:l[0],yr:l[6],use:city.uses[l[7]],ring:und(l[12]),codes:l[13]}))};
 const old=collect.length;
 Frontages.index(tile,d.b,sh,Q,x*city.ts,y*city.ts,true);
 const data=tiles[key]={homes:{},places:{}};
 for(let j=old;j<collect.length;j++){
  const a=collect[j];a.tile=key;
  if(!join){console.log(JSON.stringify([key,a.local,a.l.ssl,a.l.adr,a.h,...a.center]));continue}
  a.extra=join.homes[key+':'+a.local];const [permit,date]=a.extra;
  if(permit&&date)a.permit=a.l.ssl.slice(0,4)+'/'+date+'/'+permit;
 }
 if(join)d.b.forEach((b,i)=>{
  const s=sh[i],l=tile.lots[b[0]];if(!l||s.gone)return;
  const item=special[key+':'+i],wall=join.commercial[l.ssl];
  if(item&&item[0]!==l.ssl)throw Error('lot mismatch '+key+':'+i);
  if(item)data.places[i]=item;
  else if(wall&&[3,4,7,8,9].includes(s.k))data.places[i]=[l.ssl,null,s.k,null,wall];
 });
}
if(join){
 Frontages.finish(collect);
 const groups=new Map();
 for(const a of collect){
  if(!groups.has(a.group))groups.set(a.group,new Set());groups.get(a.group).add(a.tile);
  tiles[a.tile].homes[a.local]=[a.id,a.group,a.count,a.median,...a.extra];
 }
 console.log('cross-tile groups',[...groups.values()].filter(s=>s.size>1).length);
 for(const [key,tile] of Object.entries(tiles)){fs.mkdirSync('build/evidence',{recursive:true});fs.writeFileSync('build/evidence/'+key+'.json',JSON.stringify(tile));}
 console.log('places',Object.values(tiles).reduce((n,t)=>n+Object.keys(t.places).length,0));
}
