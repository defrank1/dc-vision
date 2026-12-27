(function(root){
 const levels={'Very few':.05,'A few':.15,Some:.35,Most:.7,All:1};
 function mix(x){x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);return (x^(x>>>16))>>>0}
 function rank(eligible){return [...new Set(eligible)].sort((a,b)=>mix(a)-mix(b)||a-b)}
 function take(ranked,level){if(!Object.hasOwn(levels,level))throw Error('Unknown share');return ranked.slice(0,Math.round(ranked.length*levels[level]))}
 function select(data,{stations=[],miles=.5,corridors=[]}={}){
  let r=[.25,.5,1].indexOf(miles);if(r<0)throw Error('Unsupported Metro radius');
  const keys=new Set();function add(deltas){let k=0;for(const n of deltas){k+=n;keys.add(k)}}
  for(const name of stations){const rings=data.metro[name];if(!rings)throw Error(name);for(let i=0;i<=r;i++)add(rings[i])}
  for(const name of corridors)add(data.corridors[name]);
  return keys
 }
 const api={levels,rank,take,select};
 if(typeof module!='undefined')module.exports=api;else root.SimpleTransit=api;
})(globalThis);
