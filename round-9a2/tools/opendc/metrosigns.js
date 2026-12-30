// Stands in for Open DC's src/models/metrosigns.js while entrances are baked: the same letters and station names, but Metro's M is painted over with a plain word.
import { streetAtlas as S, WHITMAN } from 'opendc/src/models/metrosigns.js';
export { WHITMAN };
export function streetAtlas(...a) { const r = S(...a), cv = r.tex.image, c = cv.getContext('2d'); for (const k in r.rect) if (k.startsWith('P:')) { const q = r.rect[k], x = q[0] * cv.width - .5, y = q[1] * cv.height - .5; c.fillStyle = '#17130f'; c.fillRect(x, y, 128, 135); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 34px "Liberation Sans",Arial,sans-serif'; c.fillText('METRO', x + 64, y + 68, 112); } window.streetSigns = r; return r; }
