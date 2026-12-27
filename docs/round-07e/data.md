# Round 7E, part A: what the map now knows about the front of each house

One new file, `site/street/street.bin`, loaded once and opened tile by tile. Written by `tools/street_data.py` (`fetch`, `build`, `look`, `build`). `site/street/front.js` reads it together with the tiles already in the project. Nothing needs a key or an account.

## Sources
City data downloaded December 25, 2026. DC open data, CC BY 4.0 as in `docs/DATA_AND_LICENSES.md`; confirm each layer's own terms before public release.

| Source | Service | Used for |
|---|---|---|
| Roadway Block (DDOT), 13,833 lines | `DCGIS_DATA/Transportation_WebMercator/MapServer/163` | Sidewalk paving type by side; street names beside each lot |
| Ortho 2025, flown March 27, 2025 | `imagery.dcgis.dc.gov .. Ortho/Ortho_2025` | Color of each sidewalk; lead paths in front yards. No picture is stored |
| Hydro-enforced ground model 2024, 1 m | `imagery.dcgis.dc.gov .. Lidar/Hydro_Enforced_DTM_2024` | Rise from the walk to the house |
| 2023 planimetric base map, footprints, tax lots, assessor's row type and storeys, 2013 roof survey, trees | already in `site/near`, `site/tiles`, `site/shape`, `site/canopy` | Everything else |

## What is measured, what is recorded, what is a guess

| Fact | Basis | How |
|---|---|---|
| Front side of a corner lot | documented | The lot edge whose nearest parallel street has the address's name |
| Setback, walk edges, curb, tree strip | measured | Rays from the front wall across the 2023 sidewalk and road polygons |
| Bays, main wall | measured | Steps in the city outline |
| Existing porch | measured, sometimes inferred | A low roof along the front in the 2013 survey. Where only the project's older porch flag exists, its depth is assumed |
| Yard rise, side slope | measured | Ground model. The map stays flat; only a low retaining edge is hinted |
| Paving of the public walk | measured or documented | Aerial color where enough of the walk lies in sun, otherwise the DDOT record |
| Storeys | documented where the height allows it | Assessor |
| Door | mostly inferred | In order: mapped steps (measured), a lead walk across the planting strip, a light strip in the aerial, the recess beside a bay, the nearest neighbors, then a rule |
| Fence, hedge, bed or lawn, gate | inferred | Our own shares by kind of place, varied by street and house. No survey of these exists |
| First-floor height | inferred | By kind and age, lowered when there is no room for steps |

## Checks behind those rules

**Which side of the street the road record means.** "Outbound" is the right-hand side as the line is drawn. Of 116 blocks with brick on one side only and a clear color contrast in the aerial, 96 agree and 20 do not. Seen by eye: 2nd Street NE at 1101, 9th Street NW at 701, 500 block of K Street SE and 1301 A Street SE agree. In the two disagreements looked at (3301 Newark Street NW, 401 14th Street SE), both sides are brick today, so the record looks out of date rather than flipped.

**Brick or not.** A pixel counts as brick when red exceeds green by more than 15% of its brightness and by more than 1.4 times green over blue. That separates brick from tan concrete. The rule was set on 84 crops and then tested on a new random sample of 100 walks in front of homes, drawn so that disagreements are over-represented. 68 of them could be judged by eye; the rest are in shadow or under trees.

| Judged by eye | Table: brick | Table: other | Table: none | Map: brick | Map: other | Map: none |
|---|---|---|---|---|---|---|
| Brick (34) | 17 | 12 | 5 | 32 | 1 | 1 |
| Not brick (34) | 9 | 18 | 7 | 3 | 24 | 7 |

Weighted back to how common each case is, the map's answer is right for about 99% of judged walks and the road record alone for about 96%. The crops were judged by the same agent that wrote the rule, though without seeing its answer. Where a walk has no record and is not red, the map says nothing and draws concrete.

**Rowhouse doors.** Where lead walks show two neighboring doors, 78% are on the same side of the house. Beside a bay, 94% are in the recess. Doors are opposite the rear light court in about 63%.

**Light strips in the aerial.** Kept only when a 1.1 m strip is at least 20% lighter than the ground on both sides over 80% of the yard's depth. Against yards where a mapped lead walk exists, these agree within 0.8 m about 82% of the time, against 27% by chance. Doors placed this way are still called inferred.

## Three different counts

These are kept apart on purpose.

1. **Has a front.** The rules can read a street front for it. Run on every building in the city: `node tools/street_audit.js`, results in `audit.csv` and `audit.json`.
2. **Built in the audit.** The drawing code (`facade.js`, `yard.js`) ran for it in Node and wrote shapes without an error. Run on every home in the city: `node tools/street_build.js --lod 2 --nocheck`, results in `built.json`. It does not mean the map drew it at that moment: distance, the triangle budget, landmarks and showcases still decide that.
3. **Seen by a person in a picture.** Only the test views, listed with the pictures. Neither count above says anything about how a front looks.

## 1. Which homes have a front

| | Buildings |
|---|---|
| On the map | 158,790 |
| Not on a residential lot and not a readable shop | 25,057 |
| Sheds, garages and rear buildings | 21,436 |
| **Homes and apartment buildings considered** | **111,889** |
| .. with a front | 105,926 (94.7%) |
| .. building only | 4,649 (4.2%) |
| .. left out | 1,314 (1.2%) |
| Shops with a front, counted besides | 408 |

**Building only.** Court and alley houses, homes on private roads and homes behind others have no street on record, so no street front is invented for them. The record says `only: 'building'`, everything in `allow` is false, and the side the house looks to (nearest mapped walk, road or drive) and its door are marked as our guess.

**Walk-up apartment houses** under 19 m were counted as special buildings before. 1,059 of the 1,825 now have an ordinary front.

Reasons for leaving a home out:

| Reason | Homes |
|---|---|
| a landmark or special building | 766 |
| behind another building on its lot | 259 |
| front too narrow or broken to read | 244 |
| too far from its street line | 32 |
| no street edge on its lot | 13 |

## 2. What was built in the audit

Every frontage in all 100 tiles, at the coarsest level of detail. Rerun on the final rules, tag `rules-frozen`. Shops keep their old building, so "Building drawn" is 0 there. "With a front yard" means at least a path, garden ground, fence, wall or plants came out; a plain paved front does not count.

| Kind | Has a front | Built without error | Building drawn | With a front yard | With a fence, wall or plants | No room for a yard | No yard, other reason | Errors |
|---|---|---|---|---|---|---|---|---|
| Detached | 30,793 | 30,793 | 30,793 | 30,633 | 30,266 | 79 | 81 | 0 |
| Row | 29,369 | 29,369 | 29,369 | 28,003 | 27,080 | 1,012 | 354 | 0 |
| Porch row | 22,049 | 22,049 | 22,049 | 21,977 | 21,447 | 54 | 18 | 0 |
| Semi-detached | 18,889 | 18,889 | 18,889 | 18,566 | 18,056 | 275 | 48 | 0 |
| Small flats | 3,826 | 3,826 | 3,826 | 3,543 | 3,329 | 187 | 96 | 0 |
| Apartment house | 1,000 | 1,000 | 1,000 | 835 | 759 | 133 | 32 | 0 |
| Shop | 408 | 408 | 0 | 207 | 19 | 149 | 52 | 0 |
| **All** | 106,334 | 106,334 | 105,926 | 103,764 | 100,956 | 1,889 | 681 | 0 |

| Ward | Has a front | Built without error | Building drawn | With a front yard | With a fence, wall or plants | No room for a yard | No yard, other reason | Errors |
|---|---|---|---|---|---|---|---|---|
| Ward 1 | 8,201 | 8,201 | 8,152 | 7,786 | 7,449 | 328 | 87 | 0 |
| Ward 2 | 6,732 | 6,732 | 6,569 | 5,636 | 5,247 | 892 | 204 | 0 |
| Ward 3 | 13,737 | 13,737 | 13,724 | 13,646 | 13,485 | 16 | 75 | 0 |
| Ward 4 | 20,357 | 20,357 | 20,340 | 20,278 | 19,948 | 47 | 32 | 0 |
| Ward 5 | 17,416 | 17,416 | 17,393 | 17,237 | 16,833 | 126 | 53 | 0 |
| Ward 6 | 12,158 | 12,158 | 12,038 | 11,890 | 11,545 | 185 | 83 | 0 |
| Ward 7 | 18,051 | 18,051 | 18,041 | 17,825 | 17,310 | 145 | 81 | 0 |
| Ward 8 | 9,682 | 9,682 | 9,669 | 9,466 | 9,139 | 150 | 66 | 0 |

Building only: 4,649 considered, 4,649 drawn.

By ward and kind, "has a front / built with a front yard":

| | Detached | Row | Porch row | Semi-detached | Small flats | Apartment house | Shop | Building only, drawn | Left out |
|---|---|---|---|---|---|---|---|---|---|
| Ward 1 | 126 / 122 | 4,004 / 3,760 | 3,121 / 3,110 | 499 / 468 | 194 / 156 | 208 / 147 | 49 / 23 | 80 | 129 |
| Ward 2 | 470 / 413 | 4,834 / 4,115 | 361 / 336 | 629 / 487 | 171 / 139 | 104 / 82 | 163 / 64 | 556 | 185 |
| Ward 3 | 9,777 / 9,721 | 1,223 / 1,210 | 866 / 863 | 1,655 / 1,652 | 107 / 97 | 96 / 92 | 13 / 11 | 665 | 153 |
| Ward 4 | 8,690 / 8,677 | 1,227 / 1,218 | 6,453 / 6,448 | 3,581 / 3,568 | 230 / 223 | 159 / 139 | 17 / 5 | 251 | 90 |
| Ward 5 | 4,814 / 4,807 | 4,340 / 4,242 | 4,100 / 4,096 | 3,669 / 3,644 | 395 / 374 | 75 / 65 | 23 / 9 | 1,221 | 127 |
| Ward 6 | 129 / 128 | 8,688 / 8,521 | 2,303 / 2,298 | 562 / 521 | 305 / 293 | 51 / 46 | 120 / 83 | 309 | 136 |
| Ward 7 | 5,257 / 5,248 | 2,599 / 2,521 | 3,686 / 3,668 | 5,240 / 5,227 | 1,138 / 1,059 | 121 / 100 | 10 / 2 | 654 | 231 |
| Ward 8 | 1,530 / 1,517 | 2,454 / 2,416 | 1,159 / 1,158 | 3,054 / 2,999 | 1,286 / 1,202 | 186 / 164 | 13 / 10 | 913 | 263 |

## Geometry checks on what was built

`node tools/street_build.js --sample 100`, results in `built_checks.json`. Checking every frontage was started and stopped: it would have taken well over half an hour on a machine shared with three other jobs. So this is a sample: about 100 frontages for each ward and kind (all of them where there are fewer), drawn by a fixed hash of tile and building number, at the middle level of detail, with their neighbors built beside them. n = 4,948. Rates are weighted back to the city. The table is the final build of December 25; gates are left out of the check because a gate is meant to stand across the path.

The shapes themselves are tested, not the rules: points on every triangle of the yard against the mapped sidewalks, roads, buildings and trees.

| Fault | Found in the sample | Per 1,000 frontages |
|---|---|---|
| Path crossed by a fence | 8 | 1.43 |
| Path crossed by a garden wall | 5 | 1.06 |
| Path crossed by a shrub or hedge | 14 | 2.81 |
| Door or steps barred by a fence | 2 | 0.07 |
| Door or steps barred by a garden wall | 0 | 0 |
| Door or steps barred by a plant | 3 | 0.07 |
| Steps blocked by a post, rail or bay | 25 | 7.5 |
| Door drawn more than 0.6 m from its path | 25 | 9.87 |
| Fence on the public sidewalk | 1 | 0.06 |
| Garden wall on the public sidewalk | 7 | 3.06 |
| Plant on the public sidewalk | 2 | 0.11 |
| Garden ground on the public sidewalk | 7 | 0.23 |
| Fence on the roadway | 0 | 0 |
| Garden wall on the roadway | 0 | 0 |
| Plant on the roadway | 3 | 0.04 |
| Garden ground on the roadway | 18 | 5.26 |
| Fence across a mapped walk in the yard | 14 | 2.27 |
| Plant on a mapped walk in the yard | 70 | 3.26 |
| Fence inside a neighboring building | 0 | 0 |
| Fence inside its own building | 8 | 2.24 |
| Plant inside a neighboring building | 4 | 0.49 |
| Plant inside its own building | 25 | 8.38 |
| Plant inside its own porch | 7 | 1.5 |
| Garden ground under a neighboring building | 2 | 0.17 |
| Yard object with nothing under it | 31 | 6.02 |
| Building floats | 0 | 0 |
| Building sunk | 0 | 0 |
| Two surfaces at one height (flicker) | 42 | 4.87 |
| Plant on a tree trunk | 34 | 4.46 |

Some plants do still stand where they should not, mostly on private walks at apartment houses. Limits. A rate near 1 per 1,000 rests on a handful of cases. Trees known only from canopy height have no exact trunk position, so some "on a trunk" cases are not real. "Mapped walk in the yard" includes private walks beside apartment houses. A wall that is drawn but looks wrong passes every test here.

First pass against the second pass (before the last fixes), same 8 tiles, every frontage, per 1,000: path crossed 8.4 to 1.5; door beside its path 46.1 to 11.8; steps blocked by the building 74.3 to 6.8; ground under a neighbor 70.6 to 0.2; plants inside the house 63.1 to 9.1; ground on the roadway 16.4 to 6.6; plants on a mapped walk 16.1 to 4.9; flicker 25.4 to 19.3. Three got worse: plants on trunks 3.0 to 7.0; yard objects with nothing under them 0.9 to 5.5; plants inside the porch 1.3 to 3.2. (n = 4,646 and 4,725.)

## Errors in the rules

Counted against all 106,334 fronts.

| Check | First pass | Now |
|---|---|---|
| Garden over a mapped sidewalk | 1,673 (1.59%) | 52 (0.05%) |
| Garden over a building | 1,196 (1.14%) | 0 |
| Garden on another lot | 714 (0.68%) | 8 (0.01%) |
| Door away from the sidewalk | 420 (0.40%) | 3 (0.00%) |
| Front not on the address street | 455 (0.43%) | see below |
| Corner lot with no side on the address street | 82 (0.08%) | 85 (0.08%) |
| Fence over a drive or steps | 48 (0.05%) | 79 (0.07%) |

Three of these fell at least partly because the check changed, not the map:

- **Garden checks** now test `Front.ground()`, the garden with everything mapped cut out of it, which is what the drawing code uses.
- **Door away from the sidewalk** now counts only fronts we guessed where another side of the lot has a walk. 428 fronts face their address street and that side simply has no mapped walk.
- **Front not on the address street.** 464 lots touch one street and it is not the one in their address. There is no other side to choose, so they are counted but not called errors.

**Twenty of these cases looked at** against the 2025 aerial (7 door away, 8 not on the address street, 5 random corners, fixed seed): 14 face the right way, 3 look wrong (4344 Varnum Place NE, 3036 Klingle Road NW, 4630 Fieldstone Lane NW), 3 can't be told from above. All five random corners look right.

## What changed in the rules this time

- Doors stand only where a front wall at least 1.1 m wide really is; if the main wall has none, the nearest other front wall is used and `door.v` says how far out or back it is.
- A porch reaches the end of its own outline. Before, the last strip was often read as a bay as deep as the porch.
- A guessed path keeps clear of the post at the porch's end. A measured one stays where it is.
- Party walls: where two outlines overlap, as in curved rows, the houses now count as touching. About 1 in 12 party sides was missed in the nine tiles compared, and such houses were read as semi-detached.
- Gardens divide in the middle of a party wall, not at the lot line, because lots and buildings come from surveys up to half a meter apart.
- Several buildings on one lot each get the ground up to halfway to the next.
- A low house on falling ground stands on a raised basement (first floor up to 1.44 m). The extra height is inferred.

## The mix along the street

| Kind | Fronts | Garden | Fence | Hedge | Planted bed | Low wall fits | Porch | Path | Brick walk | No mapped walk |
|---|---|---|---|---|---|---|---|---|---|---|
| Detached | 30,793 | 99% | 0% | 16% | 12% | 23% | 44% | 96% | 2% | 16% |
| Row | 29,369 | 92% | 36% | 25% | 39% | 20% | 0% | 94% | 38% | 1% |
| Porch row | 22,049 | 99% | 21% | 28% | 23% | 39% | 100% | 100% | 7% | 0% |
| Semi-detached | 18,889 | 97% | 6% | 21% | 15% | 26% | 45% | 98% | 6% | 3% |
| Small flats | 3,826 | 91% | 7% | 18% | 14% | 20% | 6% | 87% | 7% | 2% |
| Apartment house | 1,000 | 80% | 0% | 22% | 26% | 2% | 3% | 79% | 11% | 4% |
| Shop | 408 | 0% | 0% | 0% | 0% | 0% | 8% | 62% | 47% | 3% |

Fences, hedges and beds are our estimate of a believable mix, not a survey.

## The overlay

`Front.debug(Stage.X, true)` draws what the map knows about each front within 200 m, with a legend, and follows the camera. `Front.debug(Stage.X, false)` removes all of it.
