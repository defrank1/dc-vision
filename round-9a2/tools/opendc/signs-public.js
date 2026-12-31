// The public version's signs.js: paints street-name signs and nothing else. bake.mjs --public hands it Open DC's faces.js (MIT) with every other face taken out.
import { sizeOf, paint } from 'opendc/src/models/signs/faces.js';
window.StreetSigns = { sizeOf, paint };
