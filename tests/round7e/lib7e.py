"""Shared by the Round 7E tests: the Round 7D helpers, the frozen cameras, and a view of what the street layer draws."""
import sys, json, time
from pathlib import Path
sys.dont_write_bytecode = True
HERE7 = Path(__file__).resolve().parent; sys.path.insert(0, str(HERE7.parent / 'round7d'))
from lib import *
MODES7E = ['scale', 'street']; CAMS = json.loads((HERE7 / 'cams.json').read_text())
SET = "v=>{const o=Stage.X.origin(),V=rezone.V;V.st=null;const x=v.x-o[0],y=v.y-o[1];Object.assign(V,{x,y});if(v.d)Object.assign(V,{d:v.d,pitch:v.pitch,yaw:v.yaw});else V.st={...v,x,y};rezone.redraw()}"
MORE = """()=>{
 // one entry per building near a point: is the far shell, the near or depth copy, and the street layer's copy visible?
 D.owners=(x,y,r)=>{const o={},n=(a,s,c)=>{let z=0;for(let i=s;i<s+c;i++)if(a[i])z++;return z};const up=new Map(window.Street?Street.list().map(q=>[q[0]+'#'+q[1],q]):[]);for(const t of rezone.tiles.values())t.b.forEach((b,i)=>{const p=b.r[0];if(Math.hypot(p[0]+t.gx-x,p[1]+t.gy-y)>r||!b.rg||!b.rg[1])return;const k=Stage.X.tileName(t)+'#'+i,q=up.get(k);o[k]=[+(n(t.mesh.geometry.index.array,...b.rg)>0),+(!!(b.det&&b.dc&&b.dc.m)&&n(b.dc.m.geometry.index.array,b.ds,b.dn)>0),+!!(q&&q[4]&&!q[5]),b.lot>=0?t.lots[b.lot].k:-1]});return o};
 // [building, lot key, kind, level, distance] for frontages in front of the camera, nearest first
 D.ahead=(deep,lods)=>{const V=rezone.V.st,o=[];for(const t of rezone.tiles.values())for(const f of (t.sf?t.sf.by.values():[]))if(f.part&&f.part.body&&lods.includes(f.cur)){const c=rezone.cam.position,yaw=(V||rezone.V).yaw,dx=f.m[0]-c.x,dy=f.m[1]+c.z,a=dx*Math.sin(yaw)+dy*Math.cos(yaw);if(a>3&&a<deep)o.push([Stage.X.tileName(t)+'#'+f.i,t.lots[f.lot].k,f.rec.kind,f.cur,+a.toFixed(1),+Math.atan2(dx*Math.cos(yaw)-dy*Math.sin(yaw),a).toFixed(2)])}return o.sort((a,b)=>a[4]-b[4])}
}"""
def open7(root, w=800, h=500):
    """w must stay above 760: anything narrower counts as a small screen and gets the Lighter limits."""
    c = Map(root, w, h); c.js(MORE); return c
def cam(c, v, wait=60): c.js(SET, v); return c.settle(wait)
def pick(names): return [q for q in CAMS if not names or any(n in q['name'] for n in names.split(',') if n)]
def once(o): return [k for k, v in o.items() if sum(v[:3]) != 1]     # buildings not drawn exactly once
