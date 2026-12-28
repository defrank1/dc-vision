"""Opens the site the way GitHub Pages serves it, under a sub-path, and uses it once: python3 tests/site_smoke.py [address]
With no address it serves the site folder itself at http://127.0.0.1/rezone-dc/. It checks that nothing is missing, nothing outside is loaded, a station works, and Advanced opens.
GitHub's computers have no graphics card, so once the map has started this turns drawing off and presses the buttons from inside the page. Otherwise one slow picture can hold up a click for minutes."""
import functools, http.server, pathlib, re, sys, threading
from playwright.sync_api import sync_playwright
SITE = pathlib.Path(__file__).resolve().parents[1] / 'site'; url = sys.argv[1].rstrip('/') + '/' if len(sys.argv) > 1 else None; bad = []
def check(n, v, x=''): print('PASS' if v else 'FAIL', n, x, flush=True); v or bad.append(n)
if not url:
    class H(http.server.SimpleHTTPRequestHandler):
        def translate_path(self, p): return super().translate_path(p[len('/rezone-dc'):]) if p.startswith('/rezone-dc/') else str(SITE / 'no-such-file')
        def log_message(self, *a): pass
    class S(http.server.ThreadingHTTPServer):
        def handle_error(self, *a): pass   # the browser drops downloads when the page is left
    s = S(('127.0.0.1', 0), functools.partial(H, directory=str(SITE))); threading.Thread(target=s.serve_forever, daemon=True).start(); url = f'http://127.0.0.1:{s.server_port}/rezone-dc/'
host = re.match(r'https?://[^/]+', url)[0]
with sync_playwright() as w:
    b = w.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); g = b.new_page(viewport=dict(width=1000, height=640)); g.set_default_timeout(300000); err, miss, out, size = [], [], [], [0]
    g.on('pageerror', lambda e: err.append(str(e))); g.on('request', lambda r: r.url.startswith(('http', '//')) and not r.url.startswith(host) and out.append(r.url)); g.on('response', lambda r: r.status >= 400 and not r.url.endswith('/favicon.ico') and miss.append(r.url)); g.on('requestfinished', lambda r: size.__setitem__(0, size[0] + r.sizes()['responseBodySize']))
    def still(): g.wait_for_function("window.rezone&&rezone.ren"); g.evaluate("()=>{rezone.ren.render=()=>{}}")
    def press(q): g.evaluate("q=>document.querySelector(q).click()", q)
    g.goto(url, wait_until='commit'); still(); g.wait_for_selector('[data-station]'); check('opens in Simple', g.is_visible('#sshow')); press('[data-tab="corridors"]'); g.wait_for_selector('[data-corridor="Bus streets · Georgia Ave NW"]'); check('bus streets and Metrobus routes are listed', g.locator('[data-corridor]').count() > 80, g.locator('[data-corridor]').count()); press('[data-tab="metro"]'); press('[data-station="Dupont Circle"]'); g.wait_for_function("!document.getElementById('sshow').disabled"); press('#sshow'); g.wait_for_function("/lots changed/.test(document.getElementById('sres').textContent)"); t = g.inner_text('#sres').replace('\n', ' '); check('Dupont Circle gives its known result', '+346 net new homes' in t and '25 of 70' in t, t)
    g.goto(url + '#advanced', wait_until='commit'); g.reload(wait_until='commit'); still(); g.wait_for_function("window.rezone&&!rezone.simple"); check('Advanced opens', g.is_visible('#panel')); check('nothing is missing', not miss, miss[:5]); check('nothing is loaded from other sites', not out, out[:5]); check('no page errors', not err, err[:5]); print(f'downloaded {size[0] / 1e6:.0f} MB in this visit'); b.close()
sys.exit(bool(bad))
