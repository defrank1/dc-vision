import sys,time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files'])
  for a in sys.argv[1:]:
    t=time.time(); v,k=a[:2],a[2:]; W,H=(2000,560) if v in('sc','sr') else (1300,1040)
    g=b.new_page(viewport=dict(width=W,height=H)); g.on('pageerror',lambda e:print(a,'ERR',e))
    g.goto(f'file:///PATH/TO/sketch/j.html?v={v}&p={k}')
    try: g.wait_for_function('window.done',timeout=90000); g.screenshot(path=f'n_{a}.png',timeout=90000)
    except Exception as e: print(a,str(e)[:80])
    g.close(); print(a,round(time.time()-t),flush=True)
