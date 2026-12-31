// The licensed-only version's stand-in for Open DC's src/models/metrosigns.js: station names and line colors stay; Metro's M becomes the plain word METRO, and the bronze seal of two welcome walls becomes a plain disc.
import { streetAtlas as S, WHITMAN } from 'opendc/src/models/metrosigns.js';
export { WHITMAN };
export function streetAtlas(...a) {
  const r = S(...a), cv = r.tex.image, c = cv.getContext('2d'); c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const k in r.rect) { const q = r.rect[k], x = q[0] * cv.width - .5, y = q[1] * cv.height - .5;
    if (k.startsWith('P:')) { c.fillStyle = '#17130f'; c.fillRect(x, y, 128, 135); c.fillStyle = '#fff'; c.font = '700 34px "Liberation Sans",Arial,sans-serif'; c.fillText('METRO', x + 64, y + 68, 112); }
    if (k.startsWith('welcome:')) { c.fillStyle = '#b08a45'; c.beginPath(); c.arc(x + 380, y + 182, 85, 0, 7); c.fill(); } }
  return window.streetSigns = r;
}
