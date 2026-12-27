from playwright.sync_api import sync_playwright
import http.server,threading,sys,os,functools,time,json
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
from pathlib import Path
import tempfile
path=Path(__file__).resolve().parents[1]
out=Path(sys.argv[1] if len(sys.argv)>1 else tempfile.mkdtemp(prefix='dc-frontages-'))
out.mkdir(parents=True,exist_ok=True)
print('Render folder',out)
tag=str(out/'street')
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=path))
threading.Thread(target=server.serve_forever,daemon=True).start()
errors=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
 g=b.new_page(viewport={'width':1450,'height':675},reduced_motion='reduce')
 g.set_default_timeout(180000)
 def log(m):
  if m.type=='error':errors.append(m.text[:720]);print(m.text[:950])
 g.on('console',log);g.on('pageerror',lambda e:(errors.append(str(e)),print('ERR',str(e),e.stack[:420])))
 t=time.monotonic()
 g.goto('http://127.0.0.1:%d/site/'%server.server_port)
 g.wait_for_function("window.rezone && document.getElementById('load').hidden")
 print('start',time.monotonic()-t)
 g.evaluate('rezone.noAuto=true')
 def shot(key):
  print('capture',key,round(time.monotonic()-t,2),g.evaluate('''()=>{let r=rezone;return [r.frames,r.N.cells,r.N.trees_,r.V.st,r.sites.size,document.querySelector("#fine").checked,r.frontage?.()] }'''))
  with g.expect_download() as dl:g.locator('#shot').click()
  dl.value.save_as(tag+'-'+key+'.png')
 for a in (['319 18th Street NE','212 8th Street SE']):
  name=a.split()[0]
  g.click('#tour18' if name=='319' else '#tour8')
  g.wait_for_function('a=>document.querySelector("#name").innerText.toUpperCase().startsWith(a)',arg=a.upper())
  print('picked',a)
  g.wait_for_function('''()=>{let r=rezone;let l=r.lotOf([...r.sel][0]);return l && [...r.tiles.values()].some(t=>t.lots.includes(l)&&l.b.some(i=>t.b[i].det&&t.b[i].h>5))}''')
  g.wait_for_function('!!rezone.V.st && !rezone.N.busy()')
  g.wait_for_timeout(1200)
  info=g.evaluate('rezone.frontage()')
  assert abs(g.evaluate("rezone.V.st.yaw")-(.76084332 if name=="319" else 1.22683318))<.0001
  assert info and (info['form']=='porch row' if name=='319' else info['entry']=='inset'), info
  shot(name)
  g.select_option('#zone','SIX')
  g.wait_for_function('''()=>{let r=rezone,l=r.lotOf([...r.sel][0]);return [...r.tiles.values()].some(t=>t.lots.includes(l)&&l.b.some(i=>t.b[i].det&&t.b[i].doff&&t.b[i].h>5))}''')
  shot(name+'-six')
  g.click('#undo')
  g.wait_for_function('''()=>{let r=rezone,l=r.lotOf([...r.sel][0]);return [...r.tiles.values()].some(t=>t.lots.includes(l)&&l.b.some(i=>t.b[i].det&&!t.b[i].doff&&t.b[i].h>5))}''')
  print('undo passed')
  g.click('#street')
  cv=g.locator('#c')
  v=g.evaluate('JSON.stringify(rezone.V)')
  box=cv.bounding_box();g.mouse.move(400,260);g.mouse.down();g.mouse.move(475,300,steps=3);g.mouse.up()
  assert g.evaluate('JSON.stringify(rezone.V)')!=v
  d=g.evaluate('rezone.V.d')
  g.mouse.wheel(0,-160);g.wait_for_function('d=>rezone.V.d!==d',arg=d)
  print('pan zoom passed')
 assert not errors,errors
 b.close()
