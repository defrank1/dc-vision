// node signs.cjs FOLDER   paints every sign face the built data names, on a stand-in canvas: signs.js must not miss a part
const fs=require('fs'),vm=require('vm'),zlib=require('zlib');const ctx=new Proxy({},{get:(t,k)=>k in t?t[k]:()=>({width:1,addColorStop(){}}),set:(t,k,v)=>(t[k]=v,true)});
const g={Path2D:class{}};g.window=g;vm.createContext(g);vm.runInContext(fs.readFileSync(process.argv[2]+'/signs.js','utf8'),g);let n=new Set;
for(const f of fs.readdirSync(process.argv[2]+'/sq')){const b=zlib.gunzipSync(fs.readFileSync(process.argv[2]+'/sq/'+f)),l=b.readUInt32LE(0);for(const k of JSON.parse(b.subarray(4,4+l)).keys)n.add(k)}
for(const k of n){g.StreetSigns.sizeOf(k);g.StreetSigns.paint(ctx,k,4,4,3)}console.log(n.size,'sign faces painted without an error');
