// Only in the hosted pilot (tools/build.py --page). A hosted page takes a limited number of files, so tiles/, near/ and shape/ travel in groups of four squares, in tiles-N.bin, and the street detail's squares in groups of nine, in detail-N.bin.
// The zoning engine (simple/engine.js) reads tiles from a worker, with ../ in front; build.py loads this file there too.
(root => {
  const up = typeof WorkerGlobalScope !== 'undefined' && root instanceof WorkerGlobalScope ? '../' : '';
  const get = root.fetch.bind(root), files = new Map(); let index = null;
  const pack = n => { if (!files.has(n)) files.set(n, get(up + 'pack/' + n).then(r => { if (!r.ok) throw Error(n + ' ' + r.status); return r.arrayBuffer(); }).catch(e => { files.delete(n); throw e; })); return files.get(n); };
  root.fetch = async (url, o) => {
    if (typeof url === 'string' && up && url.startsWith(up)) { if (!/^\.\.\/(tiles|near|shape|street\/detail\/sq)\//.test(url)) return get(url, o); url = url.slice(3); }
    if (typeof url !== 'string' || !/^(tiles|near|shape|street\/detail\/sq)\//.test(url)) return get(url, o);
    index = index || get(up + 'pack/index.json').then(r => { if (!r.ok) throw Error('pack index ' + r.status); return r.json(); }).catch(e => { index = null; throw e; });
    const at = (await index)[url]; if (!at) return new Response('', { status: 404 });
    if (at[3]) return new Response(new Uint8Array(await pack(at[0]), at[1], at[2]));   // stored as it is
    return new Response(new Blob([new Uint8Array(await pack(at[0]), at[1], at[2])]).stream().pipeThrough(new DecompressionStream('gzip')));
  };
})(globalThis);
