# Round 9A.1, in development

Revised design studies. **Unapproved, conceptual, not code-compliant or permit-ready.** Not part of the public map: the website is made from `site/` only.

- `src/` holds only the files that differ from Round 9A. Everything else is read from `round-9a/preview/`, which stays untouched.
- `python3 round-9a1/tools/serve.py` opens the two together. `python3 round-9a1/tools/build.py OUT` writes them as one folder.
- Andrew approved the plan on 2026-12-29. **01 Garden villa and 08 The Wave come first, with landscape and the shared rendering work. The other eight wait for his visual approval of those two.**
- Private reference pictures never go in this repository.

## Who edits what
| Owner | Files under `src/` |
|---|---|
| Lead (architecture of 01 and 08) | `studies/d01.js`, `studies/d08.js`, `studies/shop.js` (shared shop and lobby parts), `studies/gallery.js`, `review.html` |
| Rendering | `look.js`, `near.js`, `contact.js`, `buildings.js`, `show/build.js`, `probe.js`, `studies/materials.js`, `studies/kit.js`, `studies/common.js`, `studies/host.js`, speed page, new tests |
| Landscape | `studies/landscape.js` |

Need a change in someone else's file: ask its owner. Each person pushes to their own branch, started from the lead's. The lead merges.

## Shared agreements
**One switch.** The new rendering is off for Round 8 and Round 9A, so those draw exactly as before. Late light is a new preset, `late`; `review` and `golden` stay as they were.

**Coordinates.** Meters. x runs along the front, y is up, z is toward the street, front line at z = 0, building behind at negative z. In `examples.js`, `n` points into the building.

**Material codes.** Taken: 20 board, 21 beam, 22 flute, 23 seam, 24 satin, 26 room, 27 render. New, drawn by rendering:
| Code | Name in `Mat9` | For | Surface coordinates |
|---|---|---|---|
| 25 | `glaze` | smooth glazed ceramic with fine vertical and horizontal joints | x across, y up |
| 28 | `leaf` | planting; soft light through leaves | as code 12 |
| 29 | `cloth` | awnings, curtains outside glass; light passes through | x across, y down the slope |
| 30 | `paver` | stone or brick paving on the ground | x, z in meters |
| 31 | `shop` | a deep, lit, stocked room behind shop glass | as code 26 |
Until a code is drawn, it must fall back to something plain rather than fail.

**Rooms.** A design may set `look: { room, curtain, lamp }` beside `pal` in `Studies.add`. `room` is daytime brightness behind glass (1 = Round 9A), `curtain` the share of windows with linen drawn (0 to 1), `lamp` the share with a lamp on. Rendering makes these reach the shader.

**Landscape.** `landscape.js` defines `Land.villa(G, c, a)` and `Land.avenue(G, c, a)`. The design calls it at the end of `draw` if it exists, with the drawing tools `G`, the site `c`, and anchors `a`: `door` [x, z], `path` width, `beds` [[x0, x1, z0, z1], ...], `porches` [[x0, x1, y, z], ...], `shops` [{x0, x1, door, z}, ...], `awnings`. The landscape never moves a wall, an existing tree, a neighbor or the public sidewalk.

**Near and far.** `G.F` is true within about 60 m. `B.far9` is the farthest version. Every part must have a cheaper form for each. Budget: about 100,000 triangles for a flagship at its nearest, landscape included.
