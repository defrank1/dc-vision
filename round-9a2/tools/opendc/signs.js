// Bundled by bake.mjs into street/detail/signs.js: paints one sign face, or one bus stop flag, when the map asks for it. All drawing is Open DC's (MIT).
import { sizeOf, paint } from 'opendc/src/models/signs/faces.js';
import { Atlas } from 'opendc/src/models/props/atlas.js';
const flag = (c, e, key) => Atlas.prototype.paint.call({ canv: { s: { e, c, tx: {} } }, r: { copyTextureToTexture() { } } }, { x: 4, y: 4, w: 256, h: 256 }, key, 's');   // the flag stands 4 pixels in from the corner
window.StreetSigns = { sizeOf, paint, flag };
