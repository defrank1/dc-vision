# Rowhouse-style sixplex: concept study

Six homes in a building a passerby would take for a rowhouse, and one block of detached houses shown with some replaced by rowhouses and such sixplexes. **A concept study.** On December 31, 2026 Andrew approved nine styles as a concept, to be used as mix and match. Of six bricks added later he kept burnt orange, dusty rose and plum brown; buff, cool gray and near-black are out (`buff`, `gray`, `ink` stay in `draw.js`, unused). The same day he chose nine paints: navy, slate blue, barn red, burgundy, rose pink, yellow, white, deep green and sage. Pale blue, pale yellow, gold and mint are out (`sky`, `lemon`, `mustard`, `mint` stay in `draw.js`; older blocks still use some of them). None of it is used by the public map or tied to the planning figures.

| File | What it holds |
|---|---|
| `rh.js` | Puts a named building on a named lot, keeps the mapped trees, and takes pictures from fixed places |
| `draw.js` | The building: brick, bay, windows, door, steps, cornice, slate roof, and its colors |
| `sites.js` | Version A (324 G St SE, 24.9 ft wide) and version B (415 and 417 1st St SE, 40.7 ft wide) |
| `block.js` | The block: 5343, 5347, 5355 and 5359 32nd St NW become four rowhouses and two sixplexes |
| `row.js` | Second round: the whole east side of the 5300 block of 32nd St NW (`RH.row`), the same block with two new roofs (`RH.row2`), version B in ten colors and materials (`B1` to `B10`; `B5`, `B6` and `B10` use the shared dark bronze), version B with other roofs (`P1` folded and `P2` sharp gable, both turned down; `Q1` glass lantern, `Q3` twin brick gables, both turned down; `S1` and `S2` a low triangle over a square bay, after the brick fronts of 616 to 626 3rd St NE, and `RH.row3` the block with it; `T1` and `T2` a shingled point with no finial). `RH.final` was the block with all three roofs mixed, before the rowhouses were widened; use `RH.block`. The nine approved styles: `T1`, `T2`, `S1`, `S2` (pale brick), `B2`, `B5`, `B8`, `B9`, `B10`. Green terracotta (`B7`) was dropped and stays only for the older blocks. Also here: version A in metal (`A1`) and terracotta (`A2`), not pursued |

New files only. No shared file was changed, and the review page does not load these by itself.

## To draw it
Run `python3 round-9a1/tools/serve.py --port 8193` and open `/review.html`. When it is ready, load `rowhouse/rh.js`, `draw.js`, `sites.js`, `block.js` and `row.js`, in that order. Then, in the console:

```js
await RH.goto([394428.3, 143588.2, 3.5, 394456, 143604, 4.5, 68]);  // go there first: x, y, eye, target x, y, height, lens
await RH.show(RH.block);                                            // or ['A'], ['B'], or [] for today
await RH.shoot({ cam: [...], size: [1800, 1100] });                 // returns a canvas
```

`show` waits for the whole scene, which takes about two minutes without a graphics card.

## Assumptions to keep visible
- Each design has six homes on three floors. The plans are sketches, not code-checked drawings.
- **Lot lines are redrawn for this illustration.** The city maps seven lots here, six about 12.2 m (40 ft) wide and one irregular. The block divides the same land into seven strips from 6.5 to 18.5 m wide. The rowhouses fill those redrawn lots, not today's.
- 32nd Street is zoned R-1B (city map data). The block is an illustration; current zoning may not allow it.
- Both sixplex sites for A and B are in the Capitol Hill Historic District, so the design would need historic review.

**Mix and match (December 31, 2026).** `RH.mix(finish, roof)` puts any finish on any roof: `'point'`, `'low'` (both halves), `'low1'` (one half) or `'flat'`. Brick and paint take every roof; anything with a metal or terracotta skin or bays always comes out flat. Ready-made ids are `M-<finish>-<roof>`, such as `M-sage-low`. Brick: `coal`, `redBrick`, `pale`, `orange`, `rose`, `plumBrick`. Paint: `sage`, `butter`, `barnRed`, `burgundy`, `pink`, `forest`, `blue`, `navy`, `white`. The paint colors were matched by eye to photos of painted rows in the city's Emerald Street and Bloomingdale historic district guidelines (planning.dc.gov). They are not measured, and no survey says how common each one is. **`RH.block` is now the block to use** (it replaces `RH.final`): the single-family rowhouses fill their lots from side to side, and the sixplexes keep their own width.

Light: the finished 1st Street pictures use the `morning` light. In neutral daylight that front is in shade and dark bricks lose detail.

Known flaw: a faint dotted line shows up close where a painted low triangle meets the wall below. A backing strip did not hide it, and a cover piece lost the brick texture; both were taken out.

**Rowhouses that fill any lot (trial, December 31, 2026).** `lotfill.js` is one rule for the whole city. The map's own engine first decides the homes and floor area; the rule then only moves the pieces, so no count changes. Houses stand side by side and touch, line up with today's front yards where the lot is deep enough, and a wide single part with two homes is drawn as two houses. In R-2 the outer side yards stay. Lots where this does not fit keep the map's own drawing. `fill.js` puts an approved front on each piece: load it after `row.js` and `lotfill.js`, then `RH.fill(name, plan)` and `RH.show(RH.fills[name])`. Unlike `RH.block`, it keeps the city's lot lines. Test on every lot: `round-9a1/tests/lotfill.js`. It is not in the live map; slow-picture, phone and real-computer speed tests are not run. Colors come from a house's position on the street (`LotFill.family`), so houses that touch almost never share a color family, across lot lines too (about 1 pair in 700 does, where a street bends).

**Connecting the lot rule to the live map.** After `SimpleEngine.design(lot, zone, shops, front)`, call `LotFill.layout(Zoning, SimpleEngine.site(lot).ring, result, zone, front)` before the pieces are drawn. `null` means keep the map's own drawing. Otherwise draw one house per entry in `parts`: `u, v, w, d` are in FEET from the lot's front left corner (`frame.u0, frame.v0`), where the map's own pieces use meters; `gl` and `gr` say whether the left and right walls are open. Homes per part add up to the engine's count, so the totals shown on the page must keep coming from the engine. `front` is today's setback in meters; without it the houses stay at the lot line. `LotFill.family(x, y, t)` gives the color family from 0 to 6.

Drawing cost, one street view each, 1800 by 1100, counted by the renderer over every pass (not a speed): 32nd Street, today 775 draw calls and 16.8 million triangles; the map's own rowhouses 932 and 17.9 million; these fronts 912 and 17.5 million. S Street SE: 506 and 9.2; 717 and 10.1; 721 and 10.0. The new fronts keep more separate shapes in memory: 301 against 202, and 318 against 185.
