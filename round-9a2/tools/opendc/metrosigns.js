// Stands in for Open DC's src/models/metrosigns.js while entrances are baked: the same picture, Metro's M included, and it keeps hold of it so that page.js can save it.
import { streetAtlas as S, WHITMAN } from 'opendc/src/models/metrosigns.js';
export { WHITMAN };
export function streetAtlas(...a) { return window.streetSigns = S(...a); }
