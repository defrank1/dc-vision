# Round 8: new homes that belong on the block

**What changed in the picture, not in the numbers.** `zoning.js`, `simple/engine.js`, `simple/table.js` and the lists of protected land are untouched. The 12 candidate sites give the same homes, floors and shop area as Simple 5.

## Fronts (`site/homes.js`)
| Name | For | What it is |
|---|---|---|
| `porch` | Detached, up to 3 floors | Brick below, boards above, one shared porch, paired bays under gables, a real eave |
| `villa` | Detached, up to 3 floors | Symmetrical brick with one common entrance |
| `bay` | Row, 2 to 4 floors | Brick bay, stone heads and sills, cornice; a slate top floor with dormers when there are four |
| `recess` | Row, 2 to 4 floors | Deep windows with metal liners, darker set-back top floor |
| `stone` | Row, 3 to 4 floors | Cut-stone base, bronze window bay |
| `avenue` | Anything larger, with or without shops | Parts of about 15 m, paired windows, metal bays, balconies, unequal shopfronts, a lobby, and a taller corner where two streets meet |

Which one a lot gets depends on width, floors, side yards, room in front and the lot number, so it never changes between visits (`front8` and `fits8` in `app.js`). About three in ten larger buildings keep an earlier design. Walls a neighbor may build against stay plain. Close-up parts are added only for buildings near the viewer. No new pictures are downloaded.

## Examples (`site/examples.js`)
Four fixed scenarios, one lot each, All, preservation on, run through the normal engine. Only the front and cameras are set by hand. Links: `#example=chevy-chase`, `capitol-hill`, `dupont-circle`, `wisconsin-avenue`; add `&view=sidewalk` or `&today`.

Two studies were compared from one camera for the first two. Chevy Chase: `porch` beat `villa`, because the porch and gables read as a house. Capitol Hill: `bay` beat `recess`, because it carries on the row's bays and heads.

Cameras were placed by working out how much of each front the mapped trees hide. No tree is removed for a view. In the examples the extra yard tree a new building would get is left out, so both pictures have the same trees, apart from any the city's data places on the lot itself.

## Neighbors
See `evidence.md`. No openly licensed street photo was found, so neighbors still follow city outlines, heights, ages and materials, and their doors, windows and colors remain estimates. None was corrected by hand.

## Union Station (`tools/opendc/`)
Adapted from Open DC, MIT, commit 49e8492. 97.6% overlap with the District's outline. 245 KB, asked for only within 1.8 km. The plain station returns if it fails to load. Flat colors; no inscriptions.

## Tests
`tests/simple/examples.py`, `tests/round7f/proposals.test.js` (now also checks height and how far bays reach) and the earlier suites. Results: `TEST-RESULTS.md`.
