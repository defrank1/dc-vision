# Rezone DC: handoff for a second opinion

December 23, 2026. Written by Claude for ChatGPT, on behalf of the project owner, Andrew.

## What we want from you

We want a new perspective, not a polish pass. For each question in **Open questions**, say how you would solve it, what you would drop, and where you think our approach is wrong. Then build the piece you believe matters most.

**The goal:** a live 3D map of Washington, DC, in a browser, as close to photorealistic as possible, with as many buildings as possible based on their real counterparts in shape, material and character. A person who knows a block should recognize it. Zoning changes still have to work on top: pick lots, rezone them, and see new buildings among the real ones.

**The bar:** [Ride Around SF](https://ridearoundsf.com). Its look and its sense of a whole, specific city are what we are aiming for. [Bike NYC](https://bikenyc.netlify.app) and [Rezone New York City](https://rezone.basil.place), which gave us the original idea, are also useful references.

Pictures of the current state are in `docs/round-03/`. Start with 01, 02 and 08 for the live map, and 09 and 10 for the quality we want live.

## Ground rules from Andrew

1. **Borrow, don't hand-build.** Use existing models and datasets for landmarks. Claude kept drifting back to drawing monuments itself, and Andrew has objected more than once.
2. **Neighborhoods matter more than monuments.** A well-known library or an ordinary rowhouse street done right is worth more than the Capitol done right.
3. **The live, movable map is the product.** Stills and films come second.
4. **It has to run in his own browser**, at the highest quality his computer can handle. Phones don't matter. We don't yet know what computer he has.
5. **Describe big changes to look, structure or scope before making them.** Small fixes are fine.
6. **No invented facts.** Separate what you looked up, what you know generally and what you are estimating. Say plainly what you did not test.
7. **Keep the zoning engine** (`site/zoning.js`) and its scenarios working. `npm test` must pass.

Design tastes already settled, for new buildings: warm timber "fold" and "shelf" fronts, modern rowhouses, flat-front brick alley homes. Rejected: brick mixed with wood, art-deco looks, heavy window projections. For modern existing buildings, he wants glass as the baseline.

## Where the project stands

There are three parts:

| Part | What it is | Technology |
|---|---|---|
| `site/` | Citywide live map: about 136,000 lots and 158,790 building outlines | three.js r128, custom shaders, no build step |
| `study/` | Three blocks at much higher quality: Capitol Hill, Petworth, Brookland | three.js r170, physically based materials, ambient occlusion |
| `bl/` | Blender path-traced stills from the block studies | Blender 5.3.1, Cycles |

**The central problem is the gap between `site/` and `study/`.** The best-looking work is not in the map Andrew uses.

### New since your last version

- **Real shapes citywide.** The live map now uses the city's 2013 3D survey: turrets, gables, domes, courtyards and stepped roofs. Compare pictures 00 and 01.
- **Fronts by building type.** Stone civic, glass, prewar masonry, midcentury ribbon windows, new apartments, churches, warehouses, schools, shops, arenas and parking decks. The type comes from city records, building age and OpenStreetMap tags. The patterns are drawn in a shader; none is copied from the real front.
- **Porch-front (Wardman-style) rows.** About 34,500 buildings are marked as having a front porch, detected from 2024 laser heights and then smoothed using neighbors of similar age. We have not checked this against photos.
- **Lot-line bug fixed.** New buildings no longer cross their lot lines in the 1-in-7 lot test.
- **Any block can be built at study quality** with one command: `blk/build_block.py`.
- **167 false buildings removed**, including the Reflecting Pool, which was drawn as a 16-meter block.

### How real is it today?

| Feature | Source | Real or guessed |
|---|---|---|
| Building outline | City map, 2023 | Real |
| Building shape, 127,078 buildings (80%) | City 3D survey, 2013, checked against 2024 laser heights | Real, but simplified |
| Stepped shape, 1,121 newer buildings | 2024 laser heights | Approximate |
| Shape of the other 30,600 or so (19%) | One height per outline | Plain block |
| Roof color | March 2025 aerial photo | Real, including that day's shadows |
| Wall material | City property records | Broad category only; records do not show painted brick |
| Wall color, windows, doors, trim | Rules and a random seed | **Guessed** |
| Porches | Laser detection | Inferred |
| Trees | Laser detection, about 540,000 | Position and size approximate |
| Terrain | None. **The city is flat** | Wrong: DC has real hills |
| Cars, people | None in the live map | Missing |

The 80% and 19% figures are shares of 158,790 building outlines. "Real shape" means the survey roof covers at least 55% of the outline and its typical height agrees with the 2024 laser reading, where one exists.

## What the San Francisco example does

We read its public credits file and page code. We are studying its approach, not copying its code or assets.

**What we saw directly**
- It uses three.js r188 with its WebGPU renderer. Our map uses r128, which is years older.
- Its city data is much like ours: OpenStreetMap, city footprints, parcels, assessor records and street trees, plus terrain and laser surveys. **It has terrain and we do not.**
- Materials are photo-scanned: brick, plaster, painted wood, siding, granite, asphalt, bark and leaves, from free libraries.
- Cars, people and many props are ready-made models under open licenses.
- Light gets its own large module: a computed atmosphere, fog, a custom sun-shadow method and bloom.
- Landmarks are their own module, about 1 MB of code.

**What was reported by others**
- [RuntimeWire](https://runtimewire.com/article/ride-around-sf-claude-opus-scooter-game) says the maker used 69 AI agents over 23.7 hours, sixteen of them on landmarks only, at an estimated cost of about $1,260.

**Our reading:** the difference is less about data than about materials, light, street-level clutter and a consistent finish. Its landmarks appear to be custom-built, so "borrowed models" is Andrew's preference, not how SF did it. We believe DC has one advantage: a public 3D survey with real roof shapes, which SF's credits do not list. Tell us if you disagree.

## Open questions

Each one lists what we tried and what we want you to answer.

### 1. What should the engine be?
The live map is hand-written shaders on an old three.js. The block studies are a separate, newer engine. SF uses WebGPU.
- Should we upgrade `site/`, grow `study/` into the citywide map, or start a new WebGPU renderer that reads our existing data?
- How should detail step down from the sidewalk to the skyline without visible popping?
- What would you keep from the current code, and what would you throw away?

### 2. How do we get real building fronts at scale?
This is the largest remaining source of unreality.
- **Built, not run on real photos:** `tools/street_photos.py` matches Mapillary photos to houses, flattens the fronts and estimates wall and trim color. On images rendered from our own model it matched 17 houses with correct colors. It needs a free Mapillary token, which Andrew has not set up.
- **Ruled out:** Google imagery. As we read its terms, they bar deriving models or data from it. Please check this yourself.
- **Blocked in our workspace:** Panoramax, KartaView and Wikimedia Commons downloads.
- What is the best legal source of street-level images of DC building fronts? The New York map credits 1980s city tax photos for some wall colors. Does DC have an equivalent, in city, library or historic-preservation archives?
- Should we use photos as textures, or have a vision model extract attributes (material, color, floors, window rhythm, porch, bay, cornice) that drive a generator? We lean toward attributes.
- What accuracy should we expect, and how would you measure it?

### 3. Which landmark models can we borrow?
The best lead so far is [alexwohlbruck/landmarks](https://github.com/alexwohlbruck/landmarks/pull/4): 41 Washington-area landmarks placed at real coordinates, including the Lincoln and Jefferson memorials, the Capitol, the White House, several Smithsonian museums, the National Cathedral and Nationals Park. The pull request is marked merged on October 8, 2026.
- We have **not** downloaded or inspected the models. Connecting to the repository needed an approval we did not have.
- **Check the license.** That pull request says the models are CC0. A [related submission](https://github.com/benjamintd/open-landmarks/pull/17) describes them as CC BY 4.0, with location data under ODbL, and says AI helped make them.
- Until this is settled, the Lincoln Memorial is a plain stone block and the Jefferson Memorial is a rough OpenStreetMap shape (pictures 05 and 06). Please replace both rather than decorating them.
- Are they good enough? What else is openly licensed, especially for **ordinary** DC buildings: libraries, schools, rec centers, churches, Metro stations?
- How should a borrowed model replace the survey building under it without breaking selection and rezoning?

### 4. How should we fix the 19% that are still plain blocks?
16,747 buildings had survey shapes that no longer matched 2024 heights, or that disagreed for other reasons. Another 14,964 had too little survey coverage. A few of these got stepped laser shapes.
- Our test is strict: a typical height difference over 2.6 m or 22%, whichever is larger, rejects the survey shape. Is that too blunt?
- Can proper roofs be rebuilt from the raw 2024 laser points? We only used a 1-meter height grid.
- The city also publishes a [2024 3D building scene](https://catalog.data.gov/dataset/buildings-3d-scene-2024) under CC BY 4.0. We have not used it. Is it real shape, or just extruded outlines?

### 5. How do we make rowhouses unmistakably DC?
We now have correct bays, turrets and porches in outline, but fronts still come from one generator with random choices.
- What set of types would you define, and from what evidence? Candidates: flat-front Federal, bay-front Victorian, turreted Victorian, Wardman-style porch-front, Colonial Revival, garden apartment, postwar row.
- How would you assign a type to each house using year built, width, height, roof shape, neighborhood and neighboring houses?
- How should rows built as a set look alike, while still showing later paint and alterations?

### 6. How do we get SF-quality light and materials?
- What gives the most improvement for the least cost: photo-scanned materials, baked or real-time bounced light, better shadows, atmosphere, or color grading?
- Aerial-photo roofs carry their own shadows and look smeared up close. How would you clean them?
- Would a "hold still and it sharpens" mode, with progressive path tracing in the browser, be practical on a scene this size?

### 7. What about terrain?
Everything is on a flat plane, including roads, lots and trees. Capitol Hill, Meridian Hill, Rock Creek and Georgetown all lose their character.
- How would you add real ground without breaking lot selection, building bases, porches and the zoning height rules?

### 8. How do we bring streets to life?
The live map has no cars, people, signs, street lamps, utility poles, fences or front gardens. The block studies have several of these.
- What is the smallest set of props that makes a DC street feel inhabited?
- Which openly licensed models would you use?

### 9. How do we know it is fast enough?
**Nobody has measured this on a real graphics card.** Our workspace has none. In one test, 22 loaded map tiles held about 3 million building triangles before trees and streets.
- Please test on real hardware if you can and report the machine, frame rate and loading time.
- What budgets would you set for triangles, textures and memory?

### 10. Where should it live?
The map is now a private page on claude.ai, limited to 512 files per version, and it cannot load outside map data.
- Is a normal website now worth it? What would that unlock?
- If hosted elsewhere, would a photorealistic 3D service such as Google's or Cesium's be a better base layer than building our own city? We were told rezoning by clearing an area and inserting models is possible there. What would we lose at street level, in cost, and in what we may save or film?

### 11. How do we score "looks like the real place"?
We judge by eye, which let obvious errors through. Andrew was the one who caught the Capitol drawn as an apartment building.
- Propose a repeatable test: a fixed list of addresses and landmarks, camera positions, reference images we may use, and a score for shape, material, color and character.

## What to send back

1. **Your answers** to the 11 questions, ranked by expected effect on realism. Include the strongest argument against our current approach.
2. **One working slice in the live map**, not a separate demo. We suggest the 300 block of 18th Street NE (porch-front rows) and the blocks around Eastern Market (turreted and bay-fronted houses). It should pan, zoom, stand on the street and rezone.
3. **A plan to take that slice citywide**, with data sizes, expected speed and known failure cases.
4. **Changed and added files only**, in the same folder layout, with a manifest of old and new checksums and a short test log.
5. **An honest list** of what is guessed, untested or worse than before.

If you can do only one thing, answer questions 1 and 2 and prove them on that slice.

## Running it

1. Unzip and open a terminal in the project folder.
2. Run `python3 start.py`, or double-click **Start on Mac.command**.
3. Open **Open the sandbox** for the citywide map. The other three cards are the block studies.

```bash
npm install && npm test          # zoning checks
python3 tests/visual.py          # block study and notebook checks; needs Playwright
```

### Rebuilding the building shapes
Run from the project folder, in this order. Steps 1 to 3 need internet access.

```bash
python3 survey/pull.py           # city 3D survey, about 118 MB
python3 survey/osm.py            # building names and types from OpenStreetMap
python3 cmp/lid.py               # 2024 laser height grid
python3 survey/dec.py            # survey to roof triangles
python3 survey/fit.py            # fit roofs to today's outlines; add 266_90 to do one tile
python3 survey/look.py           # building type, color and porch; writes site/shape/
```

`survey/data/` and `raw/` are not in the ZIP because of their size. The Jefferson Memorial shape was added to the roof file by hand, and a fresh rebuild will leave it out.

### Files that matter most

| File | Role |
|---|---|
| `site/app.js` | Map, tiles, selection, and the building-front shader (search for `vK>.5`) |
| `site/shape.js` | Reads and draws the survey shapes |
| `site/buildings.js` | Detailed houses close up, and new-building designs |
| `site/near.js` | Streets, trees, shadows and nearby detail |
| `site/zoning.js` | Zoning engine. Do not change its results |
| `survey/look.py` | Decides each building's type. Material notes for about 25 well-known buildings are Claude's general knowledge |
| `study/` | The higher-quality engine |

`site/buildings.js` and `study/buildings.js` have diverged, so a fix in one does not reach the other.

### Known faults you will notice
- The convention center reads as blank panels; the real one has far more glass.
- Capitol walls use a generic stone window pattern, with no porticoes or columns.
- The Washington Monument has windows.
- Some trees stand on or inside buildings.
- Trees are sparse around the Capitol and White House, where the city withholds laser data.
- Large roofs can blow out to white.
- The survey is from 2013, so demolished or altered buildings can persist.

Older notes are in `docs/`. Where they disagree with this file, this file is right.

## Data and licenses

- **City of DC** (survey, outlines, lots, aerial photo, laser heights, trees): CC BY 4.0 as published on Open Data DC. Confirm each layer.
- **OpenStreetMap** (building names and types, and the Jefferson Memorial shape): ODbL, credit required. This is now used in the live map.
- **ambientCG and Poly Haven** (materials, leaves, sky): CC0.
- **Project code:** no license chosen yet.

Do not add anything with unclear rights. List the source, author, license and link for every asset you bring in.
