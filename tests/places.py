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
 for name,d in [('market',133),('mlk',151),('swann',85),('audi',345),('eastern',195),('reagan',380),('hoover',295),('nats',423)]:
  g.select_option('#places',name)
  g.wait_for_function('d=>rezone.V.d===d',arg=d)
  label=g.locator('#frontNote').inner_text()
  print(name,label[:110])
  assert label
  if name in ('mlk','market','swann','audi'):
   g.wait_for_function('!rezone.N.busy()')
   with g.expect_download() as dl:g.locator('#shot').click()
   dl.value.save_as(str(out/(name+'.png')))
 assert not errors,errors
 b.close()
