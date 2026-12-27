"""Opens both pages in headless Chromium, fails on page errors, saves screenshots to tests/out/.
Needs: pip install playwright && playwright install chromium; npm install. Run from the repo root: python3 tests/smoke.py"""
import os,sys,time,threading,functools,http.server
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); NM=ROOT+'/node_modules/'; os.makedirs(ROOT+'/tests/out',exist_ok=True); bad=[]
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a): pass
def serve(d,port): threading.Thread(target=http.server.ThreadingHTTPServer(('127.0.0.1',port),functools.partial(H,directory=f'{ROOT}/{d}')).serve_forever,daemon=True).start()
def route(r):  # use the pinned npm copies instead of the CDN
  u=r.request.url; f=None
  if u.endswith('three.js/r128/three.min.js'): f='three-r128/build/three.min.js'
  elif 'cdn.jsdelivr.net/npm/' in u: n=u.split('/npm/')[1]; f=n.split('@')[0]+'/'+n.split('/',1)[1]
  elif 'fonts.g' in u: r.abort(); return
  if f and os.path.exists(NM+f): r.fulfill(path=NM+f,content_type='text/javascript')
  else: r.continue_()
def page(b,name,port,ready,act,settle=6):
  serve(name,port); g=b.new_page(viewport=dict(width=1280,height=800)); g.set_default_timeout(280000); g.on('pageerror',lambda e: bad.append(f'{name}: {e}')); g.route('**/*',lambda r: route(r) if '127.0.0.1' not in r.request.url else r.continue_())
  if name=='study': g.add_init_script('self.HOLD=1')   # no draw loop: software rendering is slow
  t=time.time(); g.goto(f'http://127.0.0.1:{port}/index.html'+('#advanced' if name=='site' else '')); g.wait_for_function(ready); print(name,'ready in',round(time.time()-t),'s'); act(g); g.close()
def the_map(g):
  time.sleep(8); g.fill('#q','330 12th street se'); g.wait_for_selector('#hits li'); g.keyboard.press('Enter'); g.wait_for_function("document.getElementById('name').innerText==='330 12th Street SE'"); g.select_option('#zone','SIX'); time.sleep(6); t=g.inner_text('#tab'); print(t); g.screenshot(path=ROOT+'/tests/out/map.png')
  if 'omes' not in t or 'Homes\t1\t2\t5' not in t: bad.append('map: rezoning 330 12th Street SE should show 1, 2 and 5 homes')
def the_study(g):
  import base64
  for v,js in(('today','s.VIEW.w12()'),('rezoned',"document.querySelector('[value=plan]').click();s.VIEW.alley()")):
    d=g.evaluate("js=>{const s=study;eval(js);s.go();s.draw();return document.getElementById('c').toDataURL('image/jpeg',.9)}",js); open(f'{ROOT}/tests/out/study_{v}.jpg','wb').write(base64.b64decode(d.split(',')[1])); print('study',v,'drawn')
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  page(b,'site',8391,"document.getElementById('load').hidden",the_map); page(b,'study',8392,"!!self.study",the_study); b.close()
print('\n'.join(bad) or 'Smoke test passed.'); sys.exit(bool(bad))
