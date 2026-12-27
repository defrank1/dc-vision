# Rezone DC · Round 6.1 technical assessment

Written by Claude, December 24, 2026, to go with the Round 6.1 visual assessment. "Measured" means read from the code, the data or a test run. "My judgment" is marked as such.

**In one paragraph:** the map covers every building in DC with city-surveyed shapes, runs in an ordinary browser, and keeps its zoning sandbox intact. Detached and attached houses look convincing up close. Everything else is a colored surface with windows painted on by a shader, lit by one sun and a simple sky, on flat ground, under one-meter aerial photos. Those are the main reasons it doesn't yet look real, and most of them apply to the whole city at once.

## 1. Engine
| | Live map (`site/`) | Block studies (`study/`) |
|---|---|---|
| Library | three.js r128, WebGL | three.js r170, WebGL 2 |
| Extent | 158,790 buildings, 100 tiles of 1.5 km | Three single blocks |
| Lighting | Custom, in display color space | Physically based, tone-mapped, ambient occlusion |

There is no build step or framework. The live map is plain JavaScript that a static host can serve. The study is a separate program, and its lighting does not reach the live map.

## 2. Rendering and materials
- Every surface in the live map uses a **hand-written shader**, not three.js's physically based materials. There is no roughness or metalness, no light bounce, no tone mapping and no post-processing.
- Lighting math runs directly on display colors, not linear light. That is a cause of the chalky whites and flat shadows.
- Buildings use one of three shader families: a citywide shader with 16 front types, a detailed-house shader with real openings, and one for proposed buildings.
- Antialiasing is the browser's built-in 4x or similar. Fine railings and distant windows can still shimmer.

## 3. Light, shadow, reflection and atmosphere
| Effect | Current state |
|---|---|
| Sun | One fixed mid-afternoon direction. No time of day or season |
| Shadows | One 4096 x 4096 map around the viewer, softened with 8 samples. About 9 cm per texel at street level and 12 cm at 180 m up |
| Sky shading | Darkens near taller neighbors, from a 1024 x 1024 height map |
| Bounced light | None |
| Reflections | Window glass mixes sky color with an invented skyline. Nothing real is reflected |
| Atmosphere | Distance fog to one sky color. Clouds are a fixed photo |
| Night | Darkened day with random lit windows. No streetlights, no shadows, no light on the ground |

## 4. Textures
| Texture | Size | Real scale |
|---|---|---|
| Aerial photo tiles | 1536 x 1536 each | About 1 m per pixel |
| Citywide base photo | 1724 x 2048 | About 14 m per pixel |
| Brick color and relief | 1024 x 1024 each | 1.66 m across, one brick for the whole city |
| Leaves | 2048 x 2048 | Shared by all trees |
| Sky | 4096 x 1146 | Panorama |

Stone, stucco, siding, concrete, metal and asphalt have no texture files in the live map. They are colors with procedural noise. The study has photo-scanned versions of most of them.

## 5. Existing buildings
- Shapes come from the city's 2013 3D survey for **128,185 of 158,790 buildings** (81%), checked against 2024 laser heights. The other buildings are extruded outlines, except 109 that are hidden because the laser survey shows they are gone.
- Small houses near the viewer are rebuilt with real openings, sills, steps, porches, cornices and gardens. About 62,900 homes get the fuller rowhouse treatment from Rounds 4 to 6.
- About 10,800 other buildings (shops, offices, apartments, schools, churches, civic) get a front type from use, age and name. **Those fronts are painted by the shader and stay flat at any distance.**
- Story counts are matched to permits and assessments for about 40,400 homes. Doors, window positions and paint are estimates.
- No borrowed or custom landmark models are installed.

## 6. Proposed buildings
The zoning engine works out size, height, floor area and homes for each lot. A separate generator then draws one of 12 designs: seven small, four large and one courtyard type, in 1 to 15 finishes each. They are full geometry, not flat fronts. They predate the Round 4 to 6 house work and lack its window depth, masonry and trim, so a new building can look plainer than the old one beside it.

Round 6.1 separates your zoning choices from the buildings a scenario produces.

## 7. Detail levels and loading
| Distance | What is drawn |
|---|---|
| Whole view | Surveyed shapes with shader-painted fronts. Up to 22 tiles in memory, within 3.3 km |
| Within about 500 m | Streets, sidewalks and crosswalks as geometry |
| Within 355 m of the point you look at (240 m from street level), and only below 950 m up | Detailed houses, in 90 m cells |
| Trees | 150 near and 3,000 far at most |

- Detailed houses **switch on in one step**. There is no cross-fade and no middle level.
- Past the tree limit, trees simply stop.
- Shapes, streets, photos and lots load per tile. Records load in 10 area packs.

## 8. Terrain
**None.** The whole city is one flat plane at zero elevation, and building heights are measured from the ground. Capitol Hill, Meridian Hill, Georgetown and Anacostia have no slope. The city publishes a one-meter ground model that could supply it. Streets, buildings, trees, picking and the street camera would all have to follow it.

## 9. Data on hand
Tax lots, zoning, historic districts and landmarks; building footprints; the 2013 3D survey; 2024 laser heights; the 2023 street base map; street trees and estimated canopy; residential, commercial and condo assessments; historic building permits; address points; the March 2025 aerial photo; OpenStreetMap names and types. Sources and licenses: `docs/DATA_AND_LICENSES.md`.

**Not on hand:** street-level photos with usable rights, real paint colors, landmark models, and terrain in the map.

## 10. Performance
| Camera | Triangles, main | Triangles, shadows | Draw calls | Buildings loaded | Trees |
|---|--:|--:|--:|--:|--:|
| Eastern Market, from above | 3.96 M | 6.94 M | 78 | 35,845 | 2,840 |
| Eastern Market, 8th Street SE | 2.76 M | 3.78 M | 51 | 35,845 | 835 |
| Dupont Circle, from above | 3.74 M | 5.15 M | 51 | 33,753 | 3,150 |
| Dupont Circle, Q Street NW | 1.95 M | 3.27 M | 48 | 40,485 | 572 |
| Navy Yard, from above | 3.33 M | 5.21 M | 47 | 35,980 | 3,150 |
| Navy Yard, Van Street SE | 1.53 M | 1.61 M | 33 | 28,670 | 266 |
| Downtown, from above | 3.46 M | 5.55 M | 32 | 39,405 | 3,150 |
| Downtown, H Street NW | 1.64 M | 1.53 M | 29 | 30,799 | 338 |
| Petworth, from above | 3.73 M | 7.10 M | 72 | 52,908 | 2,372 |
| Petworth, 7th Street NW | 2.52 M | 4.77 M | 51 | 52,908 | 683 |

Recorded without a graphics card, so **real frame rates are unknown**. Counts are reliable. Full notes: `docs/round-06.1/BASELINE.md`.

Known bottlenecks, in the order I'd address them:
1. Whole tiles are drawn even when most of a tile is off screen.
2. Shadow passes usually send more triangles than the picture.
3. House generation runs on the main thread, about 1.2 ms per house here, so moving fast can stutter.
4. Hidden plain versions of detailed buildings are still sent.

## 11. Hosting and size
- Host limit: 512 files per version. The map uses 440.
- Site size: 130 MB, of which photos are 41 MB, shapes 36 MB, tiles 27 MB and street geometry 18 MB. A session downloads only the areas visited.
- Pages on claude.ai can't call outside map or tile services, which rules out streaming third-party 3D there. A separate host would lift that.
- A sharper aerial photo is a storage question: 25 cm pixels would take about 16 times today's pixels, on the order of 650 MB at the same compression. That is my estimate, and it needs a different host or only selected areas.

## 12. Built but off, or not connected
- **Block study lighting and materials** work, but only in the separate study.
- **Facade notebook** accepts observed colors, doors and floors for any address. It holds almost no entries.
- **Mapillary fitting tool** (`tools/street_photos.py`) is written and has never been run on real photos. It needs an access token.
- **Courtyard blocks** remain in the code as a side project.
- **Detailed existing buildings, evidence and paint variation** can now be switched for comparison. All are at their full defaults.

## 13. What could block further realism
1. **No photos of fronts.** Without them, houses can look real but can't look like themselves.
2. **One-meter roof imagery.** No shader fixes that up close.
3. **Unknown speed.** Every idea below adds work for a graphics card that has never been measured.
4. **Flat ground** gives away any hill, river bank or long view.
5. **The claude.ai host** limits files and blocks outside 3D sources.
6. **Survey errors.** Some shapes are ten years out of date or misread, and each needs a rule or a manual fix.

## 14. The five biggest opportunities
My judgment, ranked by how much more real the map would look across the whole city.

1. **Fix the light.** Move to linear color with tone mapping, then add softer shadows, light bounced from the ground and nearby walls, and real haze. It changes every pixel, needs no new data, and the study already shows most of it.
2. **Give every building real front depth, not only houses.** Shops, apartments and offices are what you see on H Street, K Street and in Navy Yard, and they are flat. Recessed windows, storefronts, cornices and entrances near the viewer, then the same depth stored in textures for the middle distance. This also removes the pop when detail loads.
3. **Replace the roofs.** Use the photo only to choose each roof's color, then draw clean membrane, metal, gravel or shingle with edges and equipment. Roofs fill most of every aerial and are the least convincing surface there.
4. **Add the ground.** Terrain, water that looks like water, lane markings, curbs, streetlights and parked cars. Terrain is the hardest item on this list and could follow the rest.
5. **Bring in a small set of real landmark models**, about ten to fifteen, with clear licenses. They are few buildings, but they decide whether a skyline reads as Washington.

The proposed buildings should get items 1 and 2 at the same time, since comparing old and new is the point of the tool.

I would not start with paint variation, more tree types or more house rules. They were the focus of the last three rounds, and each further step there returns less than the five above.

**A sensible first test:** items 1 to 3 on one block of 18th Street NE and one block of H Street NE, measured on your computer before anything goes citywide.
