import sys,time,json
from playwright.sync_api import sync_playwright
from shot import open_
AREA="""async([x,y,r,z,o])=>{const R=rezone,T=await 0;const X0=Math.round((R.city.base[0]+R.city.base[2])/2/1500)*1500,Y0=Math.round((R.city.base[1]+R.city.base[3])/2/1500)*1500;
 for(const s of [...R.sites.keys()]){R.sites.delete(s)} R.sel.clear(); x-=X0;y-=Y0; const ti=R.city.at.get(Math.floor((x+X0)/1500)+','+Math.floor((y+Y0)/1500)); R.V.x=x;R.V.y=y; await R.loadTile(ti);
 let n=0;for(const t of R.tiles.values())for(const l of t.lots){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const p of l.ring){a=Math.min(a,p[0]);b=Math.min(b,p[1]);c=Math.max(c,p[0]);d=Math.max(d,p[1])}if(Math.hypot((a+c)/2-x,(b+d)/2-y)<r&&(!o.min||l.sf>o.min)){R.sel.add(l.k);n++}}
 if(o.one){const k=[...R.sel].sort((p,q)=>R.lotOf(q).sf-R.lotOf(p).sf)[0];R.sel.clear();R.sel.add(k)}
 document.getElementById('zone').disabled=false;document.getElementById('zone').value=z;const t0=performance.now();R.rezone(z);const ms=performance.now()-t0;Object.assign(R.V,{d:o.d||200,pitch:o.p||.4,yaw:o.yaw||0});
 return {n,sites:R.sites.size,ms:Math.round(ms),tri:R.nb.children.map(m=>m.geometry.index.count/3)}}"""
def run(g,name,x,y,r,z,**o):
  print(name,g.evaluate(AREA,[x,y,r,z,o])); time.sleep(o.get('w',3)); g.screenshot(path=name+'.png',clip=dict(x=0,y=0,width=1116,height=840))
if __name__=='__main__':
  with sync_playwright() as p:
    b,g=open_(p,1500,900); time.sleep(3)
    g.evaluate("()=>Object.assign(rezone.V,{d:75,pitch:.2,yaw:-.5,x:rezone.V.x+10,y:rezone.V.y-18})"); g.keyboard.press('Shift'); g.evaluate("()=>rezone.buildNew()"); g.mouse.wheel(0,1); time.sleep(1.5); g.screenshot(path='w1.png',clip=dict(x=0,y=0,width=1116,height=840))
    run(g,'w2',398149,144237,60,'SIX',d=130,p=.35,yaw=.6)
    run(g,'w3',397124,140833,90,'MU-10',min=5000,d=330,p=.42,yaw=.7)
    run(g,'w4',400300,138300,130,'MU-9B',min=9000,d=420,p=.4,yaw=-.6)
    b.close()
