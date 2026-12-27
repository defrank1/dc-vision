"""Local checks for the notebook, study, story cuts and still exporter.
Run from the handoff root with Playwright and its Chromium installed.
Uses an isolated, temporary browser profile. CHROMIUM can override the binary.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, threading, http.server, tempfile
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
with http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet) as server, sync_playwright() as p, tempfile.TemporaryDirectory() as tmp:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    base='http://127.0.0.1:%d/'%server.server_port
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':1280,'height':800},reduced_motion='reduce')
    g.set_default_timeout(180000)
    errors=[]
    g.on('console',lambda m: errors.append(m.text[:600]) if m.type=='error' else None)
    g.on('pageerror',lambda e: errors.append(str(e)))
    g.on('request',lambda r: errors.append(r.url) if r.url.startswith('http') and not r.url.startswith(base) else None)
    g.goto(base+'site/facades.html')
    g.set_input_files('#photo','site/sky.jpg')
    g.wait_for_selector('#ref:visible')
    g.locator('#ref').click()
    assert g.is_checked('#check-wall')
    g.fill('#address','330 12th Street SE')
    g.fill('#source','Temporary image sample for automated testing')
    g.select_option('#material','brick')
    g.click('#dimensions summary')
    g.select_option('#floors','2')
    g.select_option('#bays','3')
    g.select_option('#porch','none')
    g.click('[type=submit]')
    g.wait_for_function("Facades.catalog.size>0")
    assert g.evaluate("Facades.read('330 12TH STREET SE').wall") == g.input_value('#wall')
    with g.expect_download() as dl:g.click('#exporter')
    records=Path(tmp)/'test.json'
    dl.value.save_as(records)
    g.evaluate('localStorage.clear()')
    g.reload()
    g.wait_for_selector('#check-wall')
    g.set_input_files('#importer',records)
    g.wait_for_function("document.querySelector('#msg').textContent.startsWith('Imported')")
    assert g.evaluate("Facades.read('330 12th STREET SE').material")=='brick'
    assert g.evaluate("JSON.stringify(['floors','bays','porch'].map(k=>Facades.read('330 12th street se')[k]))")=='[2,3,"none"]'
    g.goto(base+'study/facades.json')
    assert g.evaluate('''async()=>{await import('/study/facades.js');await Facades.ready;return !!Facades.read('330 12Th Street SE').wall}''')
    g.evaluate('localStorage.clear()')
    print('PASS sampling, saving, importing, exporting and reading across both paths')
    g.add_init_script('self.HOLD=1')
    g.goto(base+'study/')
    g.wait_for_function('!!self.study')
    g.evaluate("document.querySelector('[value=plan]').click();study.VIEW.alley();self.saved=JSON.stringify(study.V)")
    g.click('#cinema')
    assert g.evaluate('study.story.running')
    g.keyboard.press('Escape')
    assert g.evaluate('!study.story.running && study.S.plan && JSON.stringify(study.V)===self.saved')
    assert g.evaluate('''()=>{let s=study; s.story.seek(6.5);const a=JSON.stringify(s.V);if(s.S.plan)return false;s.story.seek(7);return s.S.plan && a===JSON.stringify(s.V)}''')
    print('PASS start, Escape, camera restore and matched cut')
    g.evaluate("study.VIEW.alley()")
    with g.expect_download(timeout=180000) as dl:g.click('#save')
    target=Path(tmp)/'study.png'
    dl.value.save_as(target)
    assert target.read_bytes().startswith(b'\x89PNG') and target.stat().st_size>40000
    print('PASS study PNG export')
    assert not errors,errors
    b.close()
    server.shutdown()
