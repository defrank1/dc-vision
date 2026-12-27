"""Shared by the Round 7D tests. Every script takes the project folder as its first argument (default: the one it sits in),
prints PASS / FAIL / NOTE lines, and exits 1 if anything failed. Rendering is done in software: slow, and no guide to real speed."""
import argparse, base64, functools, json, os, re, sys, threading, http.server
from pathlib import Path
sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent; REPO = HERE.parents[1]; sys.path.insert(0, str(REPO / 'tests'))
import cv2
import numpy as np
from capture import City, H
from playwright.sync_api import sync_playwright
MODES = ['base', 'scale', 'show']; fails = []; ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info']
def args(doc, **more):
    p = argparse.ArgumentParser(description=doc, formatter_class=argparse.RawDescriptionHelpFormatter); p.add_argument('root', nargs='?', default=str(REPO), help='project folder'); p.add_argument('--modes', default='', help='comma list of base,scale,show,street,full'); p.add_argument('--out', default='', help='folder for pictures'); p.add_argument('--scene', default='', help='showcase block id, default the first')
    for k, v in more.items(): p.add_argument('--' + k.replace('_', '-'), type=type(v), default=v)
    a = p.parse_args(); a.root = str(Path(a.root).resolve()); a.modes = [m for m in a.modes.split(',') if m]; a.out = Path(a.out or REPO / 'tests' / 'out' / 'round7d'); a.out.mkdir(parents=True, exist_ok=True); return a
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name, info, flush=True); ok or fails.append(name); return ok
def note(name, info=''): print('NOTE ' + name, info, flush=True)
def done(): print(f'{len(fails)} FAILED: ' + '; '.join(fails) if fails else 'All passed.', flush=True); sys.exit(bool(fails))
# wait for a showcase block that has started loading at this camera
# the street layer (Round 7E) builds over many frames: wait until it has nothing left to do here
STREET = "async max=>{if((!window.Street||!Stage.get('street').on)&&!(window.Marks&&Stage.get('marks').on))return true;const wait=ms=>new Promise(r=>setTimeout(r,ms)),t0=performance.now();let ok=0;while(performance.now()-t0<max){for(let i=0;i<6;i++){rezone.redraw();__step();await wait(2)}ok=Street.busy()||rezone.N.busy()||(window.Marks&&Marks.busy&&Marks.busy())?0:ok+1;if(ok>3)return true}return false}"
LOADED = "async()=>{const S=window.Showcase;if(!S||!S.busy)return;const wait=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<900;i++){__step();await wait(20);if(i>4&&!S.busy())break}for(let i=0;i<4;i++){__step();await wait(12)}}"
# close-up layers keep building after the map itself is done: wait until nothing drawn has changed for a second and a half
QUIET = "async max=>{const wait=ms=>new Promise(r=>setTimeout(r,ms)),t0=performance.now();let was='',since=t0;while(performance.now()-t0<max){for(let i=0;i<4;i++){rezone.redraw();__step();await wait(12)}const q=D.sig()+JSON.stringify(D.counts());if(q!==was){was=q;since=performance.now()}if(performance.now()-since>1500)return true}return false}"
EXTRA = """()=>{
 window.D={
  // what is drawn for each building near a point: far shell and close-up share, as counts plus a checksum
  state(x,y,r){ const o={}; const sum=(a,s,n)=>{let z=0,h=0;for(let i=s;i<s+n;i++){const v=a[i];if(v)z++;h=(h*31+v)|0}return z+':'+h}; for(const t of rezone.tiles.values())t.b.forEach((b,i)=>{const p=b.r[0],X=p[0]+t.gx,Y=p[1]+t.gy;if(Math.hypot(X-x,Y-y)>r||!b.rg)return;const L=t.lots[b.lot];o[rezone.city.tiles[t.ti].slice(0,2).join('_')+'#'+i]=[sum(t.mesh.geometry.index.array,...b.rg),b.det&&b.dc&&b.dc.m?sum(b.dc.m.geometry.index.array,b.ds,b.dn):'-',L?L.k:-1]});return o},
  counts(){ const i=rezone.ren.info; let n=0; rezone.scene.traverse(()=>n++); return {geometries:i.memory.geometries,textures:i.memory.textures,programs:i.programs.length,tiles:rezone.tiles.size,cells:rezone.N.cells,objects:n} },
  sig(){ const T_=[...rezone.tiles.values()],n=f=>T_.reduce((s,t)=>s+t.b.reduce((m,b)=>m+(f(b)?1:0),0),0); return [T_.length,T_.filter(t=>t.near).length,rezone.N.cells,n(b=>b.det),n(b=>b.stage),Look.pilotArea||'-',window.Stage?[...Stage.fineSet].join('+'):'',rezone.scene.children.length,window.Street?Street.list().map(q=>q.slice(0,3).join(':')).sort().join():''].join('|') },
  // screen outline of a lot, its building and the shadow it throws, grown by g meters
  lotHull(k,h,g){ const l=rezone.lotOf(k),c=l.ring.reduce((a,p)=>[a[0]+p[0]/l.ring.length,a[1]+p[1]/l.ring.length],[0,0]),s=Look.u.sunD.value,out=[],v=new THREE.Vector3(),cv=document.getElementById('c'); for(const p of l.ring){const d=Math.hypot(p[0]-c[0],p[1]-c[1])||1,x=p[0]+(p[0]-c[0])/d*g,y=p[1]+(p[1]-c[1])/d*g; for(const [a,b,e] of [[x,0,-y],[x,h,-y],[x-s.x/s.y*h,0,-y-s.z/s.y*h]]){v.set(a,b,e).applyMatrix4(rezone.cam.matrixWorldInverse);if(v.z>-.5)v.z=-.5;v.applyMatrix4(rezone.cam.projectionMatrix);out.push([(v.x+1)/2*cv.width,(1-v.y)/2*cv.height])}} return out },
  mode(m){ if(window.Stage)Stage.mode(m) }, frames(n){ for(let i=0;i<n;i++)__step() }
 } }"""
class Map(City):
    """capture.City with the 7D modes. Drawing stays off until a picture is taken."""
    def __init__(self, root, w=960, h=600): super().__init__(root, w, h); self.m = ''; self.js(EXTRA); self.has = self.js("!!(window.Stage&&window.Compare)")
    def mode(self, m):
        self.m = m; self.js("m=>D.mode(m)", m)
    def settle(self, seconds=30):
        s = self.js('m=>C.settle(m)', seconds * 1000)
        if self.m in ('show', 'full'): self.js(LOADED)
        if not self.js(STREET, max(seconds, 60) * 4000): note('street layer still busy after the wait', self.js('Street.info()'))
        self.js(QUIET, seconds * 1000); return s
    def view(self, wait=60, **o): self.js('o=>C.view(o)', o); return self.settle(wait)
    def scene(self, a):
        if a.scene: self.js("id=>{Compare.scene=id}", a.scene)
        return self.js("()=>((window.Showcase&&Showcase.scenes)||[]).find(s=>s.id===Compare.scene)||null") or {}
    def shot(self): return cv2.imdecode(np.frombuffer(base64.b64decode(self.js('C.shot()').split(',')[1]), np.uint8), 1)
    def write(self, path, im=None): Path(path).parent.mkdir(parents=True, exist_ok=True); im = self.shot() if im is None else im; cv2.imwrite(str(path), im); return im
    def path(self, u, wait=0):
        p = self.js("u=>Compare.path(u)", u)
        if wait: self.settle(wait)
        else: self.js("D.frames(3)")
        return p
    def lots_at(self, adr): return self.js("a=>C.lots(l=>l.adr.replace(' STREET ',' ST ')===a)", adr.upper().replace(' STREET ', ' ST '))
    def rezone(self, keys, z): out = self.js("([k,z])=>{C.pick(k);return C.zone(z)}", [keys, z]); self.js("C.clear()"); return out
def diff(a, b, over=6): d = np.abs(a.astype(np.int16) - b.astype(np.int16)).max(2); return float((d > over).mean() * 100), int(d.max())   # percent of pixels that differ visibly, largest difference
def live(root, w=900, h=420, before=''):
    """An untouched page with its real animation loop. Returns (page, close)."""
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=str(Path(root) / 'site'))); threading.Thread(target=s.serve_forever, daemon=True).start()
    p = sync_playwright().start(); b = p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None, args=ARGS); g = b.new_page(viewport=dict(width=w, height=h)); g.set_default_timeout(500000); g.err = []
    g.on('pageerror', lambda e: g.err.append(str(e)[:300])); g.on('console', lambda m: g.err.append(m.text[:300]) if m.type == 'error' else None); g.add_init_script(before or 'void 0'); g.goto(f'http://127.0.0.1:{s.server_port}/index.html#advanced'); g.wait_for_function("window.rezone&&document.getElementById('load').hidden", polling=200)
    def close(): b.close(); p.stop(); s.shutdown()
    return g, close
def num_js(): return re.search(r'NUM = """(.*?)"""', (REPO / 'tests' / 'look.py').read_text(), re.S).group(1)
