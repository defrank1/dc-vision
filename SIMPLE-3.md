# Simple 3, working prototype

December 27, 2026. A separate copy of Simple 2. **Not on the live map**, which is still Round 7F. `zoning.js`, `plans.js`, the seven scales and Advanced's results are unchanged. `SIMPLE-2.md` still holds for the ceiling rule and the shares.

## 1. Parks, medians and streets stay clear
`site/simple/land.json` lists the lots, built by `tools/public-land/` from DC GIS layers: National Parks, DC Parks, Reservations, District Land, Federal Land, and Planimetrics 2023 (roads, medians, traffic islands, sidewalks). It is read by the worker and by the page fallback before anything is counted, ranked or drawn. If it does not load, nothing is shown.

| Rule | Lots citywide |
|---|---|
| Park or reservation over more than half the lot, no homes and no private building | 2,482 |
| Median, traffic island, roadway or sidewalk over more than half, nothing built | 504 |
| Federal, vacant, unbuilt, in none of those layers | 289 |
| Partly inside one: the building is fitted to the rest of the lot, or left out | 1,225 |

- 93,896 lots were eligible at some scale in Simple 2 with preservation off. 92,487 are now.
- No answer changed for any other lot.
- All nine diagnostic keys on Pennsylvania Ave SE fall inside mapped reservations and are federal. No key is written into the rules.
- The draft DC 2050 land use map was not in this workspace, so it was not used as a cross-check.
- Far-off blocks used to be one box per building, scaled to its area. On 27,067 lots that box reached more than 4 sq m past the lot. They now follow the footprint in strips.

### Unresolved
`docs/simple/public-land-review.csv` lists every judgment call: 904 District-owned vacant lots in no park or street layer (left eligible; a few are likely open space, such as the old trolley strip along Potomac Ave NW), 289 federal ones (kept clear), and 219 lots with homes, private buildings or private land inside old reservation outlines (left eligible).

### Advanced has the same problem
Not changed here. Advanced has no public land check beyond recorded use, so rezoning an area there can still put a building on these lots. The fix would be to apply `land.json` in `site/app.js` where Advanced picks sites, and would change its totals.

## 2. Buildings rise with their full detail
Close to the camera, the finished building is prepared out of sight while today's stays up. Then they swap at ground level, and the finished building rises for 0.9 seconds. Texture size is fixed. Paths, lawns and fences stay at ground level. Only new or changed buildings move. Work goes out in small batches, what is on screen first, and a newer choice, Before, Undo or Reset cancels the rest. Cells of the city beyond the close range, and any view from more than about 2.2 km out, still use the light blocks, which rise as before.

## 3. Preservation off keeps everything on had
Contributing buildings are now drawn as their own group on top. Each group is rounded by itself, so a total can be one lot off the exact percentage. The card says "about". Checked lot by lot in all 70 on/off pairs.

## 4. What a scale adds
Under **Why?**: lots that change only at the larger scale, lots with a taller building, and lots with more homes but no more floors. One button highlights only those. Clicking a changed lot lists its homes at each scale.

## 5. Fronts
Simple mode has two new fronts, an infill rowhouse and masonry apartments with structural bays, and a narrower range of brick, terracotta and stone. A lot keeps its color at every scale. Walls on a lot line stay blank, with floor lines, joints and a cap. Shopfronts have sign bands, low panels, transoms and set-back doors. Rooftop machines sit behind a screen. Sizes, floors and homes are untouched.

## Known gaps
- Richer planting on the nearest lots can still arrive a moment after the building.
- Flying in from far away still swaps a block for its finished building, without movement.
- A lot whose large scale uses another form changes its front when the scale changes.
- Nine oddly shaped lots still have far-off blocks 50 to 173 sq m past their edge (Large and Regional added together). In Simple 2 the worst was 67,746 sq m.
- Up to 1.5 m of overlap along a mapped street or park edge is treated as drawing error, not as protected land. 109 lots reach more than 4 sq m into one that way, 105 sq m at most.
- With the scene at 1240 Upshur Street NW, the new fronts and walls take about 45% more triangles than Simple 2 (648,000 against 448,000), and on the rowhouse block about 4% more.
- Speed was not measured on a real graphics card.

The pictures of the reveal were taken before a last color adjustment, so two fronts there differ slightly from the build.

## Counts that moved, and why
Only public land and the preservation rule changed them. ½ mile, Some:

| | Simple 2 | Simple 3 |
|---|---|---|
| Petworth, Medium, on | 1,059 lots, +4,815 | 1,055 lots, +4,677 |
| Petworth, Large, on | 1,064 lots, +5,617 | 1,061 lots, +5,567 |
| Dupont, Medium, on | 25 lots, +346 | 25 lots, +346 |
| Dupont, Medium, off | 192 lots, +1,047 | 192 lots, +1,049 |
| Every station, Medium, on | 8,733 lots, +152,685 | 8,554 lots, +119,312 |

Large over Medium in Petworth is now +890: 6 lots that change only at Large (+289), 32 with a taller building (+574), 11 with more homes and no more floors (+27). The brief's +802 was measured before public land was left out.
