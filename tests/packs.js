// Reads site layer packs in Node: require('./packs.js')('site/evidence')(tx, ty) -> tile JSON or null. span matches tools/pack.py
const fs = require('fs'), zlib = require('zlib'), Pack = require('../site/pack.js');
module.exports = (dir, span = 8) => { const open = new Map(); return (x, y) => { const f = Pack.name(x, y, span); if (!open.has(f)) { const b = fs.readFileSync(dir + '/' + f); open.set(f, Pack.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))); } const s = open.get(f).slice(x + '_' + y); return s && JSON.parse(zlib.gunzipSync(s)); }; };
