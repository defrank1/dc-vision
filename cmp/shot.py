import sys,json,time
from playwright.sync_api import sync_playwright
def open_(p,w=1280,h=800,port=8123,mode='',**k):
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); c=b.new_context(viewport=dict(width=w,height=h),**k); g=c.new_page(); g.add_init_script(f"self.TREE_MODE='{mode}'") if mode else None
  g.on('console',lambda m: print('LOG',m.type,m.text[:900]) if m.type in('error','warning') and 'GPU stall' not in m.text and 'useProgram' not in m.text and 'ERR_FAILED' not in m.text else None); g.on('pageerror',lambda e: print('ERR',str(e)[:500]))
  g.route('**/three.min.js',lambda r:r.fulfill(path='node_modules/three-r128/build/three.min.js',content_type='text/javascript')); g.route('**/clipper.js',lambda r:r.fulfill(path='node_modules/clipper-lib/clipper.js',content_type='text/javascript')); g.route('**/fonts.googleapis.com/**',lambda r:r.abort())
  g.goto(f'http://localhost:{port}/index.html'); g.wait_for_selector('#load',state='hidden',timeout=90000); return b,g
