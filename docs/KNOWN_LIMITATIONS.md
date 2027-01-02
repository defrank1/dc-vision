# Known limitations

> **Current on December 29, 2026, for version `round-8`.** The list below this box dates from the first handoff. Some of it is fixed: the citywide map has real roof shapes, the Reflecting Pool is fixed, automated tests and version history exist.
>
> - **Speed on a real computer is unknown.** Every check was drawn in software. See [issue 7](https://github.com/defrank1/dc-vision/issues/7).
> - **Safari, Firefox and real phones are untested.** Phone width was tried only in a desktop browser.
> - **Neighbors' doors, windows and colors are estimates.** Shapes, heights, ages and materials come from city records.
> - **The zoning rules have not been checked by a zoning professional.**
> - **Open planning questions:** 67 District lots that may be parks, and some reservations that may be over-protected. See [SIMPLE-4.md](../SIMPLE-4.md).
> - Known gaps by round: [Simple 2](../SIMPLE-2.md), [Simple 3](../SIMPLE-3.md), [7E](../ROUND-07E.md). What no test covers: [TESTING.md](workflow/TESTING.md#not-covered).

## Defects
1. **Fixed in round 02: footprints crossing lot lines.** `fitRect()` now rejects any footprint that leaves the lot. In the sixplex sample of 17,488 lots, homes fell from 91,138 to 89,313, and 30 lots that used to draw now do not.
2. **The Reflecting Pool on the National Mall is drawn as a 16 m building.** Buildings without a usable height get a guess. Laser heights would fix this and similar cases.
3. **About 2,250 larger buildings use estimated heights.**
4. **Flat roofs on detached houses** in some parts of the citywide map. The block studies now use the city survey's real roof slopes; the citywide map does not yet.
5. **`study/buildings.js` and `site/buildings.js` have diverged.** Fixes to one do not reach the other.

## What is guessed, not known
- **House fronts, in both products.** Doors, window layout, porches, cornices and paint colors come from rules and a random seed, not from the real house. City records say "brick" but not whether it is painted.
- Yard surfaces, fences, plants, parked cars and interiors.
- The 48-home layout in the block study is an illustration on two lots the city data does not list as contributing. It was **not** run through the zoning engine and is not a feasibility study.

## Zoning model
- Not legal advice. The rules were read and typed by an AI and have **not been checked by a zoning professional**.
- The tests compare designs with the project's own zone table. They do **not** show that the table matches the law.
- Not modeled: planned developments, parking, courts, transition setbacks, downtown sub-area rules, credits, flood rules, side-street setbacks, lots split between zones, building code, financing, historic review and tenant protections.
- Where limits vary by parcel in a special-purpose zone, the highest is used.
- Zone suffixes such as /DC and /TS can add rules the model ignores.
- Street width is measured between lot lines, so lots near a Height Act cutoff may be wrong.
- Lots marked UNZONED, roughly 700, have no model.
- Pending zones had no final order found as of December 18, 2026.
- The realistic scenarios are simple rates and rankings, not a market model.

## Visuals
- The citywide map looks much less realistic than the block study.
- There are no people or moving traffic. Cars look weak up close.
- Party walls, backs and side walls are simpler than fronts.
- Lawns are flat color. Trees repeat a small set of shapes.
- Aerial-photo roofs contain that day's shadows, so roof shadows can disagree with the scene's sun.
- Trees are shown in summer leaf; the aerial photo is from March.
- In the block studies, a house whose survey roof is incomplete can show a patched gable or a flat section.
- Some repeated bookcases are visible through windows in the Blender stills.

## Performance and testing
- **Never tested on a real graphics card by the builder.** All checks used software rendering, so speed is unknown.
- The block study draws about 3.5 million triangles and downloads about 16 MB.
- Tested only in Chromium. Safari and Firefox are untested.
- Automated tests did not exist before this handoff and cover little: engine invariants and a page-load check.
- No Blender video or graphics-card render has been made.

## Code quality
- Very long lines and one-letter names make the code hard to read. There are no types.
- Script and folder names (`blk`, `bl`, `cmp`) are terse, and most scripts assume the repo root.
- Libraries load from CDNs without integrity hashes.
- There is no version history. Files were edited in place, and `pipeline_history/` holds some of the patches.

## Adaptable design families (round 9.8)
- Buildings drawn by rule are approximations of the approved designs. Courts and corner rooms draw less floor area than the counted figure; homes and floor area shown are the engine's, unchanged.
- Rear walls and roofs are plain. Rowhouse roofs with points rise a little above the counted height, as in the rowhouse rule.
- Speed on a real computer or phone has not been measured.

