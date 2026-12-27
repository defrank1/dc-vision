import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files'])
  for v in sys.argv[1:]:
    g=b.new_page(viewport=dict(width=1400,height=940)); g.on('pageerror',lambda e:print(v,'ERR',e)); g.on('console',lambda m:print(v,m.text[:200]) if m.type=='error' else None)
    g.goto(f'file:///PATH/TO/sketch/i.html?v={v}'); g.wait_for_function('window.done',timeout=120000); g.screenshot(path=f'{v}.png'); g.close()
