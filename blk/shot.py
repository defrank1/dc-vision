import sys,time,base64,threading,http.server,functools,os
from playwright.sync_api import sync_playwright
NP=os.path.abspath('node_modules')+'/'
class Q(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a): pass
def serve(port):
  s=http.server.ThreadingHTTPServer(('127.0.0.1',port),functools.partial(Q,directory=os.path.abspath('study'))); threading.Thread(target=s.serve_forever,daemon=True).start()
def open_(p,w=1280,h=800,port=8200,mobile=False,hold=True):
  serve(port); b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); c=b.new_context(viewport=dict(width=w,height=h),**(dict(is_mobile=True,has_touch=True,device_scale_factor=2) if mobile else {})); g=c.new_page()
  g.on('console',lambda m: print('LOG',m.type,m.text[:1500]) if m.type in('error','warning') and not any(s in m.text for s in('GPU stall','ERR_FAILED','useProgram')) else None); g.on('pageerror',lambda e: print('ERR',str(e)[:900]))
  def r(rt):
    u=rt.request.url
    if 'cdn.jsdelivr.net/npm/' in u:
      n=u.split('/npm/')[1]; k=n.split('@')[0]; f=NP+k+'/'+n.split('/',1)[1]; rt.fulfill(path=f,content_type='text/javascript') if os.path.exists(f) else rt.continue_()
    else: rt.abort()
  g.route('**/cdn.jsdelivr.net/**',r); g.route('**/fonts.g*/**',lambda r:r.abort())
  if hold: g.add_init_script('self.HOLD=1')
  g.goto(f'http://127.0.0.1:{port}/index.html'+globals().get('QS','')); t=time.time(); g.wait_for_function('self.study||document.getElementById("say").textContent.startsWith("This page")',timeout=280000); print('boot',round(time.time()-t,1),g.evaluate('self.study?study.tris:document.getElementById("say").textContent')); return b,g
def shot(g,out,js='',q=.93):
  t=time.time(); d=g.evaluate("([js,q])=>{const s=study;eval(js);s.go();s.draw();return document.getElementById('c').toDataURL('image/jpeg',q)}",[js,q]); open(out,'wb').write(base64.b64decode(d.split(',')[1])); print(out,round(time.time()-t,1),flush=True)
