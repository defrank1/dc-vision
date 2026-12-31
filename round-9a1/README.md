# Round 9A.1, in development

Revised design studies. **Conceptual, not code-compliant or permit-ready.** Not part of the public map: the website is made from `site/` only.

- `src/` holds only the files that differ from Round 9A. Everything else is read from `round-9a/preview/`, which stays untouched.
- `python3 round-9a1/tools/serve.py` opens the two together. `python3 round-9a1/tools/build.py OUT` writes them as one folder.
- Andrew approved the plan on 2026-12-29, 01 and 08 on 2026-12-30, and 02 to 07, 09 and 10 on 2026-12-31. **All ten designs are finished for this round.** That approves the designs only: nothing here is released, merged to `main` or in the citywide map.
- Main materials: 01 warm timber, 04 red brick with dark bronze, 05 larch, 06 dark green frame, 08 clay with smooth round bays, 09 terracotta corner beside pale brick, 10 dark bronze. Other palettes are options. Do not change an approved design; add a new option beside it.
- Private reference pictures never go in this repository.

## Who edits what
| Owner | Files under `src/` |
|---|---|
| Lead (architecture of 01 and 08) | `studies/v01.js`, `studies/v08.js`, `studies/v-common.js` (shared shop and lobby parts), `studies/gallery.js`, `review.html` |
| Rendering | `look.js`, `near.js`, `contact.js`, `buildings.js`, `show/build.js`, `probe.js`, `street/street.js`, `studies/materials.js`, `studies/kit.js`, `studies/common.js`, `studies/host.js`, speed page, new tests. For the freeze fix: `app.js`, `compare.js`, `street/marks.js` |
| Landscape | `studies/landscape.js` |

Need a change in someone else's file: ask its owner. Each person pushes to their own branch, started from the lead's. The lead merges.

## Shared agreements
**New designs have new names.** Round 9A's `d01.js` to `d10.js` stay as they are, as S01 to S10. Revised designs are V01, V08 and so on, so one page can show Round 8, 9A and 9A.1 from the same camera. Changes to shared kit files must leave the S designs drawing exactly as before.

**One switch.** The new rendering is on for ids starting with V and off for everything else, so Round 8 and 9A draw exactly as before. Late light is a new preset, `late`; `review` and `golden` stay as they were.

**Coordinates.** Meters. x runs along the front, y is up, z is toward the street, front line at z = 0, building behind at negative z. In `examples.js`, `n` points into the building.

**Material codes.** Taken: 20 board, 21 beam, 22 flute, 23 seam, 24 satin, 26 room, 27 render. New, drawn by rendering:
| Code | Name in `Mat9` | For | Surface coordinates |
|---|---|---|---|
| 25 | `glaze` | shiny ceramic with fine joints | x across, y up |
| 28 | `cloth` | awnings; light passes through | x across, y down the slope |
| 29 | `stone` | fine-grained stone, precast, paving | meters |
| 30 | `leaf` | planting; light through the leaves | as code 12 |
| 31 | `shop` | a deep, lit, stocked room behind shop glass | as code 26 |
Until a code is drawn, it must fall back to something plain rather than fail.

**Rooms.** `look: { room, linen, shop, lamp }` beside `pal` in `Studies.add`, all numbers around 1: daytime room brightness, how many windows have curtains, shop brightness, strength of lamps.

**Landscape.** `landscape.js` defines `Land.villa(G, c, a)` and `Land.avenue(G, c, a)`. The design calls it at the end of `draw` if it exists, with the drawing tools `G`, the site `c`, and anchors `a`: `door` [x, z], `path` width, `beds` [[x0, x1, z0, z1], ...], `porches` [[x0, x1, y, z], ...], `shops` [{x0, x1, door, z}, ...], `awnings`. The landscape never moves a wall, an existing tree, a neighbor or the public sidewalk.

**Near and far.** `G.F` is true within about 60 m. `B.far9` is the farthest version. Every part must have a cheaper form for each. Budget: about 100,000 triangles for a flagship at its nearest, landscape included.
