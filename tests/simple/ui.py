import sys; from pathlib import Path; sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'round7d'))
from lib import *
def page(w=1440,h=900,root=str(Path(__file__).resolve().parents[2]),hash='',before=''):
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=root+'/site')); threading.Thread(target=s.serve_forever,daemon=True).start()
    p=sync_playwright().start(); b=p.chromium.launch(args=ARGS); g=b.new_page(viewport=dict(width=w,height=h)); g.set_default_timeout(300000); g.err=[]
    g.on('pageerror',lambda e:g.err.append(str(e)[:400])); g.on('console',lambda m:g.err.append(m.text[:300]) if m.type in('error','warning') and 'GPU stall' not in m.text else None); g.add_init_script(before or 'void 0')
    g.goto(f'http://127.0.0.1:{s.server_port}/index.html'+hash); g.wait_for_function("window.rezone&&document.getElementById('load').hidden"); g.b_=(b,p,s); return g
def settle(g,t=120):
    g.evaluate("""async t=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),a=performance.now();let q=0;while(performance.now()-a<t*1000&&q<6){await w(300);const R=rezone,S=R.simple&&R.simple.state;q=(R.N.busy()||Street.busy()||Marks.busy()||(S&&S.busy)||R.moving||(R.simple&&R.simple.busy()))?0:q+1}}""",t)
def close(g): g.b_[0].close(); g.b_[1].stop(); g.b_[2].shutdown()
