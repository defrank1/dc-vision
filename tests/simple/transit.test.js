const d=require('../../site/simple/transit.json'),t=require('../../site/simple/transit.js'),a=require('node:assert/strict')
let stations=Object.keys(d.metro),corridors=Object.keys(d.corridors)
a.equal(stations.length,98);a.equal(corridors.length,88)
function check(s){for(let k of s)a.ok(k>=0&&k%100000<d.layout[Math.floor(k/100000)][2]);return s}
let active=0
for(let name of stations){
 let prev=[];for(let miles of [.25,.5,1]){
 let s=check(t.select(d,{stations:[name],miles}));for(let k of prev)a.ok(s.has(k));prev=s
 }if(prev.size)active++
}
let m=check(t.select(d,{stations})),b=check(t.select(d,{corridors}))
console.log('Stations reaching a lot at 1 mile',active,'Metro half mile',m.size,'Corridors',b.size)
console.log('Empty corridors',corridors.filter(c=>!t.select(d,{corridors:[c]}).size))
for(let miles of [.25,.5,1])console.log('Dupont',miles,t.select(d,{stations:['Dupont Circle'],miles}).size)
let both=check(t.select(d,{stations,corridors}));a.equal(both.size,new Set([...m,...b]).size)
a.deepEqual(t.rank(both),t.rank([...both].reverse()))
let ranked=t.rank(both),last=[];for(let l of Object.keys(t.levels)){let x=t.take(ranked,l);a.deepEqual(x.slice(0,last.length),last);last=x}
a.equal(last.length,both.size);a.throws(()=>t.select(d,{miles:.75}))
console.log('PASS')
