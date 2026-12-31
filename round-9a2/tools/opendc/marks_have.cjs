// The green bike lanes and red bus lanes our own markings already draw, so that they are not painted twice: node marks_have.cjs PREVIEW_DIR > CITY_DIR/paint-have.json   -> [type, half width in m, [[E,N], ...]]
const fs = require('fs'), path = require('path'), zlib = require('zlib'), vm = require('vm'), D = process.argv[2], w = { TextDecoder }; w.window = w; vm.runInNewContext(fs.readFileSync(path.join(D, 'pack.js'), 'utf8'), w);
const b = fs.readFileSync(path.join(D, 'street/marks.bin')), pack = w.Pack.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), out = [];
for (const f of fs.readdirSync(path.join(D, 'tiles'))) { const n = f.replace('.json', ''), z = pack.slice(n); if (!z) continue; const [x0, y0] = n.split('_').map(v => v * 1500), d = JSON.parse(zlib.gunzipSync(Buffer.from(z)));
  for (const q of d.L || []) if (q[0] === 11 || q[0] === 12) { let x = 0, y = 0; const P = []; for (let i = 0; i < q[4].length; i += 2) { x += q[4][i]; y += q[4][i + 1]; P.push([x0 + x / 100, y0 + y / 100]); } out.push([q[0], (q[3] || (q[0] === 11 ? 75 : 150)) / 100, P]); } }
process.stdout.write(JSON.stringify(out));
