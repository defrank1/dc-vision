# Architecture

Everything runs in the browser as plain JavaScript with no bundler, framework or server. Data is precomputed by Python scripts into JSON and images. Lines are long and dense by habit; a formatter such as Prettier makes the code much easier to read.

## Citywide map (`site/`)
Uses three.js r128 (UMD) and clipper-lib 6.4.2, with custom shaders.

| File | Role |
|---|---|
| `index.html`, `style.css` | Page, controls and the explanatory notes shown to users |
| `zoning.js` | **Zoning engine**, no rendering. Zone tables `Z` (offered) and `X` (today only), `lookup()` for zone suffixes, `heightAct()`, `frame()` (finds a lot's front, depth, corner, alley), `plex()` (sixplex and fourplex), `alley()`, `design()`/`core()` (main fit), `blocks()`/`court()` (parked courtyard blocks). Works in Node too |
| `buildings.js` | **Building designs** ("Kit"). A `pen` writes boxes, walls with openings and windows into a mesh buffer. `S` holds small designs (lean, twin, eave, corner, row, fold, shelf), `FA` large facades (steel, wave, twinw, grid, haus), `house()` draws today's houses |
| `designs/` | Ten buildings for the four worked examples, loaded when one opens. See [Round 9.1](round-9/README.md). `rowhouse.js` and `rowblock.js` are the two hand-drawn examples, and `lotfill.js` lays every new rowhouse out across its lot: [Rounds 9.3 and 9.4](round-9/ROWHOUSES.md) |
| `street/detail.js`, `street/detail/` | Lamps, signals, signs, bus stops, Metro entrances, Bikeshare, bike and bus lane paint, a lighter road. One file per square kilometer, loaded within 600 m of the camera. See [street detail](round-9/STREET-DETAIL.md) |
| `landmarks/sites.js`, `landmarks/sites/` | The Dupont fountain and 23 statues and memorials. Each loads within 900 m, full detail in a second file on the way in. Rebuild with `tools/opendc/sites.mjs`; per-place settings in `sites.json` |
| `near.js` | Close-up layer: sun shadows, sky shading, crisp streets, trees, detailed houses near the camera |
| `app.js` | Tile streaming, camera, picking, selection, rezoning and scenarios, results table, search, undo |
| `city.json` | Zone, use and historic district names, tile index, water, Metro points, L'Enfant boundary |
| `tiles/X_Y.json` | Lots and buildings in 1,500 m tiles |
| `near/X_Y.json` | Streets, sidewalks, street trees and house type codes |
| `photo/` | 2025 aerial photo per tile |
| `addr.json` | Address search index |

**Lot record** (`tiles/*.json`, key `l`), in order: tax lot id, address, zone index, flags, floor area today (sq ft), homes today, year built, use index, historic district index, planned-development index, tallest height (ft), lot area (sq ft), outline, edge codes. Flags are bits: 1 landmark, 2 contributing, 4 reserved land, 8 floor area from assessments, 16 IZ+ designation. Outlines are delta-coded decimeters from the tile corner.

**Edge codes**: 0 neighbor, 1 alley, 2 other, 10 or more = street, with the value being street width in feet between lot lines.

**Building record** (key `b`): lot index or -1, height in decimeters, wall material, then outline rings.

**Flow**: choosing a zone calls `rezone()`, which filters lots by the scenario, makes a site per lot, calls `Zoning.design()`, hides old buildings, then draws new ones with `buildNew()`. Far away they are plain blocks.

## Block study (`study/`)
Uses three.js 0.170 ES modules through an import map, and n8ao for contact shading.

| File | Role |
|---|---|
| `main.js` | Loads everything, builds the scene, the rezoned plan, light, cameras and controls. `self.study` exposes internals for tests; `self.HOLD=1` stops the draw loop |
| `houses.js` | Existing rowhouses drawn from footprint, height, age and wall record, and `alleyRow()`, the new flat-front alley building |
| `things.js` | Ground, curbs, trees, cars, lamps, bins, shrubs |
| `materials.js` | One physically based material. Each vertex carries a **material code** in `col.a`, which picks a texture layer and special effects. Rooms behind glass are faked in the shader |
| `buildings.js` | A patched copy of the citywide building designs, with real window frames. **It has diverged from `site/buildings.js`** |
| `block.json` | The block: buildings split into parts by height, with street front direction, age, wall material and rooftop objects; plus streets, trees, lamps and lots |
| `far.json` | About 3,250 simpler buildings and 1,350 trees around the block |
| `tex/` | 16 material layers (`a*` color ratio, `b*` normal and roughness), leaves, sky, aerial photo for roofs |

Material codes: 0 plain, 1 brick, 2 board, 4 seam metal, 5 planted roof, 6 slats, 8 painted brick, 9 stone, 11 siding, 13 iron, 14 chrome, 15 car paint, 16 lamp, 17 asphalt, 18 brick paving, 19 grass, 24 solar, 25 gravel, 27 window, 28 concrete, 30 and 31 aerial-photo roof (near, far). The full list is at the top of `houses.js`.

Axes: `block.json` uses meters from EPSG:26985 (400932, 135211), x east, y north. In three.js that is (x, height, -y).

## Blender (`bl/`)
`blk/exp.py` opens the page headless and dumps every mesh to `bl/plan.npz`. `bl/r.py` rebuilds it in Blender, converts material codes to Cycles materials, and renders. `surf.osl` holds surface weathering and board variation; `pane.osl` is the rooms-behind-glass shader. `oslquery.py` is a stand-in for a module missing from the `bpy` package.

## Hosting
Both pages are hosted privately as Claude artifacts. That host blocks outside map tiles and data, which is why all city data is bundled. Any static web host works.
