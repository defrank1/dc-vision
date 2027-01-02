// Study tools only: they open the unchanged site/ folder in a browser. Nothing here is published.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../site');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png' };
export async function open(hash, { width = 1280, height = 720, log = () => {}, patch = {} } = {}) {
  const server = http.createServer((q, r) => { const url = q.url.split('?')[0], f = path.join(SITE, decodeURIComponent(url).replace(/\/$/, '/index.html'));
    if (patch[url]) { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(patch[url](fs.readFileSync(f, 'utf8'))); }
    if (!f.startsWith(SITE) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 }); page.setDefaultTimeout(0);
  page.on('pageerror', e => log('PAGE ERROR ' + e.message)); page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') log('console: ' + m.text().slice(0, 200)); });
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html${hash}`, { waitUntil: 'commit' });
  return { page, close: async () => { await browser.close(); server.close(); } };
}
// Waits until the example has its building, light and reflections, and the map has nothing left to load.
export const ready = (page, id) => page.waitForFunction(id => window.Examples && Examples.state.id === id && !Examples.busy() && !(window.Probe && Probe.busy()) && !rezone.N.busy() && !(rezone.simple && rezone.simple.busy()), id, { polling: 500, timeout: 0 });
