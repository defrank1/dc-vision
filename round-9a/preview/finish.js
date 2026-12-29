// What a wall is built of and what it looks like today are kept apart.
//   material: the construction material in city assessment records, or null. Never says whether a wall is painted.
//   finish:   the color drawn, with a basis that says how much to trust it:
//     observed           entered in the facade notebook from a photo or visit
//     reviewed           set by hand for a named landmark
//     material tone      the estimate contradicted the recorded material, so a tone of that material is used
//     illustrative paint a guessed paint color
//     estimated finish   any other guessed color
(function (root) {
  'use strict';
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), T = a => a.map(rgb);
  // Paint colors in the base palettes. Buff brick is a brick, so it isn't listed.
  const PAINT = new Set(['#dcd5c5', '#a9b9be', '#d8c99f', '#9fae9a', '#d8d2c4', '#8fa3b0'].map(h => rgb(h).join()));
  const BRICK = T(['#a8654f', '#9a5a48', '#b07560', '#8c5546', '#c0a27e', '#a5705c', '#b9826a', '#93594a']);
  const COLORS = T(['#dcd5c5', '#a9b9be', '#d8c99f', '#9fae9a', '#d8d2c4', '#8fa3b0', '#c9b7a0', '#b9c0b4', '#c79f86', '#e3dfd2']);
  const TONES = {
    stone: T(['#d3c9b6', '#c7bca8', '#ddd4c3', '#b9b0a0', '#cdc4b2']),
    concrete: T(['#c9c5ba', '#b7b4ad', '#d2cec4', '#a9a7a2', '#bfb9ac']),
    stucco: T(['#ddd0b8', '#e4dcc8', '#cfc0a6', '#d9d6cb', '#d6c7b4']),
    metal: T(['#a7adb1', '#929a9f', '#b9bec0', '#8d8f8f']),
    siding: T(['#d9d6cb', '#c3cbd0', '#e3dfd2', '#b9c0b4', '#cfc8b8'])
  };
  const CLASS = ['Brick', 'Siding', 'Stucco', 'Stone', 'Concrete', 'Glass', 'Metal'];   // the broad class stored with every building
  function family(name) {
    const s = (name || '').toLowerCase();
    if (!s || s === 'typical' || s === 'no data') return null;
    if (/brick/.test(s)) return 'brick';
    if (/stone/.test(s)) return 'stone';
    if (/stucco|plaster|adobe/.test(s)) return 'stucco';
    if (/concrete|block/.test(s)) return 'concrete';
    if (/metal/.test(s)) return 'metal';
    if (/siding|shingle|aluminum|hardboard|plywood|log/.test(s)) return 'siding';
    return null;
  }
  const painted = c => PAINT.has(c.join());
  const brickTone = c => c[0] - c[2] > 50 && c[0] < 200;
  const mix = n => { let h = n ^ 0x9e3779b9; h = Math.imul(h ^ h >>> 16, 0x45d9f3b); h = Math.imul(h ^ h >>> 16, 0x45d9f3b); return (h ^ h >>> 16) >>> 0; };
  // base: the varied color this building already had. key: any stable number. small: a house or shop, where paint is common.
  function resolve({ base, material, reviewed, observed, key, mode = 'standard', small }) {
    if (observed) return { color: observed, basis: 'observed' };
    if (reviewed) return { color: reviewed, basis: 'reviewed' };
    const f = family(material), h = mix(key), pick = (a, s) => a[(h >>> s) % a.length];
    if (f && f !== 'brick' && brickTone(base)) return { color: pick(TONES[f], 3), basis: 'material tone' };
    const paint = painted(base), masonry = f === 'brick' || !f;
    if (mode === 'minimal' && paint && masonry) return { color: pick(BRICK, 5), basis: 'estimated finish' };
    if (mode === 'colorful' && f === 'brick' && small && !paint && h % 100 < 60) return { color: pick(COLORS, 7), basis: 'illustrative paint' };
    return { color: base, basis: paint ? 'illustrative paint' : 'estimated finish' };
  }
  root.Finish = { resolve, family, painted, CLASS };
  if (typeof module !== 'undefined') module.exports = root.Finish;
})(typeof window === 'undefined' ? globalThis : window);
