"""Clean in-engine captures: the map's own renderer, no interface, everything loaded. Used by the baseline and the visual review.
  from capture import City;  c = City(root, 1920, 1080);  c.view(x=..., y=..., d=..., pitch=..., yaw=...);  c.save('a.png')
Coordinates are EPSG:26985 meters. yaw 0 looks north, pi/2 east. Drawing is switched off while tiles stream, because software rendering is slow."""
import base64, functools, http.server, os, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
INIT = """
let cb=null; window.requestAnimationFrame=f=>{cb=f;return 1}; window.__skip=true; window.__img=0;
window.__step=()=>{const f=cb;cb=null;if(f)f(performance.now())};
for(const P of [window.WebGLRenderingContext,window.WebGL2RenderingContext])if(P)for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const o=P.prototype[k];if(o)P.prototype[k]=function(){if(!window.__skip)return o.apply(this,arguments)}}
{const g=WebGLRenderingContext.prototype.getExtension;WebGLRenderingContext.prototype.getExtension=function(n){const e=g.call(this,n);if(e&&n==='ANGLE_instanced_arrays'&&!e.__w){e.__w=1;for(const k of ['drawElementsInstancedANGLE','drawArraysInstancedANGLE']){const o=e[k].bind(e);e[k]=(...a)=>{if(!window.__skip)o(...a)}}}return e}}
{const d=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');Object.defineProperty(HTMLImageElement.prototype,'src',{...d,set(v){window.__img++;const n=()=>{window.__img--;this.removeEventListener('load',n);this.removeEventListener('error',n)};this.addEventListener('load',n);this.addEventListener('error',n);d.set.call(this,v)}})}
"""
CSS = "#find,#bar,#nav,#panel,#tip,#box{display:none!important}body{grid-template-columns:minmax(0,1fr)!important}"
JS = """
const $=i=>document.getElementById(i), R=window.rezone, wait=ms=>new Promise(r=>setTimeout(r,ms)); const b0=R.city.base, X0=Math.round((b0[0]+b0[2])/2/1500)*1500, Y0=Math.round((b0[1]+b0[3])/2/1500)*1500;
window.C={
 view(o){ const V=R.V, x=o.x-X0, y=o.y-Y0; if(o.street){V.x=x;V.y=y;V.d=170;V.st={sight:o.sight||0,x,y,yaw:o.yaw,pitch:o.pitch}} else {V.st=null;Object.assign(V,{x,y,d:o.d,pitch:o.pitch,yaw:o.yaw})} },
 async settle(max){ const t0=performance.now(); let last='', since=t0; while(performance.now()-t0<max){ for(let i=0;i<8;i++){window.__step();await wait(12)} const q=[R.tiles.size,R.N.cells,R.N.busy(),window.__img,[...R.tiles.values()].filter(t=>t.near).length].join(); if(q!==last||R.N.busy()||window.__img>0){last=q;since=performance.now()} if(performance.now()-since>2200)return last; } return 'timeout '+last; },
 shot(){ window.__skip=false; try{ R.stats(0); return $('c').toDataURL('image/png') } finally { window.__skip=true } },
 measure(n){ window.__skip=false; try{ return R.stats(n) } finally { window.__skip=true } },
 async find(a){ $('q').value=a; $('find').requestSubmit(); for(let i=0;i<300;i++){ await wait(100); if(R.sel.size>=1&&$('name').innerText.toUpperCase()===a.toUpperCase())return true; const l=R.lotOf([...R.sel][0]); if(i>30&&l&&l.adr===a.toUpperCase())return true } return false; },
 stand(){ $('street').click(); const s=R.V.st; return s&&{street:1,x:+(s.x+X0).toFixed(1),y:+(s.y+Y0).toFixed(1),yaw:+s.yaw.toFixed(3),pitch:+s.pitch.toFixed(3),sight:+s.sight.toFixed(1)} },
 front(){ const l=R.lotOf([...R.sel][0]), f=Zoning.frame(l.ring,l.codes), xs=l.ring.map(p=>p[0]), ys=l.ring.map(p=>p[1]); return {x:(Math.min(...xs)+Math.max(...xs))/2+X0,y:(Math.min(...ys)+Math.max(...ys))/2+Y0,yaw:f?Math.atan2(f.n[0],f.n[1]):0,h:l.h} },
 clear(){ R.choose(null) }, check(i,v){ const e=$(i); if(e.checked!==v){e.checked=v;e.onchange({target:e})} }, set(n,v){ const e=document.querySelector(`input[name=${n}][value=${v}]`); e.checked=true; return e.onchange({target:e}) },
 lots(f){ const out=[]; for(const t of R.tiles.values())for(const l of t.lots){ const c=l.ring.reduce((a,p)=>[a[0]+p[0]/l.ring.length,a[1]+p[1]/l.ring.length],[0,0]); if(f(l,c[0]+X0,c[1]+Y0))out.push(l.k) } return out },
 pick(keys){ const last=keys[keys.length-1]; R.sel.clear(); keys.slice(0,-1).forEach(k=>R.sel.add(k)); R.choose(R.lotOf(last),true) }, zone(z){ $('zone').value=z; if($('zone').value!==z)throw Error('no zone '+z); $('zone').onchange({target:$('zone')}); return $('tot').innerText+' | '+$('why').innerText }
};"""
class City:
    def __init__(self, root=None, w=1920, h=1080):
        root = Path(root or Path(__file__).resolve().parents[1]) / 'site'; self.errors = []
        self.server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=root)); threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.p = sync_playwright().start(); self.b = self.p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info'])
        g = self.g = self.b.new_page(viewport={'width': w, 'height': h}, reduced_motion='reduce'); g.set_default_timeout(600000); g.add_init_script(INIT)
        g.on('pageerror', lambda e: self.errors.append(str(e)[:300])); g.on('console', lambda m: self.errors.append(' | '.join(l[:200] for l in m.text.splitlines() if 'ERROR:' in l) or m.text[:300]) if m.type == 'error' else None)
        g.goto(f'http://127.0.0.1:{self.server.server_port}/index.html#advanced'); g.add_style_tag(content=CSS); g.wait_for_function("window.rezone&&document.getElementById('load').hidden", polling=200); g.evaluate('rezone.noAuto=true'); g.evaluate(JS); g.wait_for_timeout(300)
        self.js("document.getElementById('restore').click();C.clear()")   # clear the opening example
    def js(self, code, arg=None): return self.g.evaluate(code, arg)
    def view(self, wait=60, **o): self.js('o=>C.view(o)', o); return self.js('m=>C.settle(m)', wait * 1000)
    def save(self, path): Path(path).write_bytes(base64.b64decode(self.js('C.shot()').split(',')[1]))
    def close(self): self.b.close(); self.p.stop(); self.server.shutdown()
