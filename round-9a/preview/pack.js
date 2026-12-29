// Reads map layers that are stored as area packs: one file per 4 x 4 block of tiles.
// Each tile inside a pack is gzipped on its own, so only the tiles in use are opened.
// Written by tools/pack.py. See docs/PACKING.md for the format.
(function (root) {
  'use strict';
  const SPAN = 4, bad = new Set();
  const name = (tx, ty, span = SPAN) => `r_${Math.floor(tx / span)}_${Math.floor(ty / span)}.bin`;
  function parse(buffer) {
    const d = new DataView(buffer);
    if (d.getUint32(0, false) !== 0x54504b31) throw Error('not a tile pack');   // "TPK1"
    const n = d.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 8, n)));
    return { head, slice: key => { const at = head.tiles[key]; return at ? new Uint8Array(buffer, 8 + n + at[0], at[1]) : null; } };
  }
  const gunzip = bytes => new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')));
  // Returns a function: (tx, ty) -> the tile's JSON, or null when there is none.
  // span: a small layer may use larger areas, so that it takes fewer files.
  function layer(dir, span = SPAN) {
    const packs = new Map();
    return async (tx, ty) => {
      const file = name(tx, ty, span);
      try {
        if (!packs.has(file)) packs.set(file, fetch(dir + '/' + file).then(r => { if (!r.ok) throw Error('pack ' + r.status); return r.arrayBuffer(); }).then(parse));
        const bytes = (await packs.get(file)).slice(tx + '_' + ty);
        return bytes ? await gunzip(bytes).json() : null;
      } catch (e) {
        packs.delete(file);   // try again next time a tile here loads
        if (!bad.has(dir + file)) { bad.add(dir + file); console.warn('Layer pack did not load:', dir + '/' + file, e.message); }
        return null;
      }
    };
  }
  root.Pack = { SPAN, name, parse, layer };
  if (typeof module !== 'undefined') module.exports = root.Pack;
})(typeof window === 'undefined' ? globalThis : window);
