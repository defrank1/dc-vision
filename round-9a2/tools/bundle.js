// Only in the hosted pilot (tools/build.py --page). A hosted page takes a limited number of files, so tiles/, near/ and shape/ travel in groups of four squares, in tiles-N.bin.
(root => {
  const get = root.fetch.bind(root), files = new Map(); let index = null;
  const pack = n => { if (!files.has(n)) files.set(n, get('pack/' + n).then(r => { if (!r.ok) throw Error(n + ' ' + r.status); return r.arrayBuffer(); }).catch(e => { files.delete(n); throw e; })); return files.get(n); };
  root.fetch = async (url, o) => {
    if (typeof url !== 'string' || !/^(tiles|near|shape)\//.test(url)) return get(url, o);
    index = index || get('pack/index.json').then(r => { if (!r.ok) throw Error('pack index ' + r.status); return r.json(); }).catch(e => { index = null; throw e; });
    const at = (await index)[url]; if (!at) return new Response('', { status: 404 });
    return new Response(new Blob([new Uint8Array(await pack(at[0]), at[1], at[2])]).stream().pipeThrough(new DecompressionStream('gzip')));
  };
})(window);
