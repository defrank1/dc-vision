# Round 7E: showcase layers on ordinary streets, by rule

A separate working copy built on Round 7D. Nothing is published. `site/zoning.js` and `site/plans.js` are byte-for-byte the same as in Round 7D.

## What it does
When you come down to a street of homes anywhere in the city, the map reads how each building meets the street, then draws the layers between the curb and the cornice: tree strip, walk, garden edge, planting, path, steps, rails, door, windows and roofline. It uses the same rules everywhere. No address has its own exception.

| Part | What it decides or draws | File |
|---|---|---|
| Frontage reader | Entrance side, setback, porch, bay, path, walk, curb, neighbors, and what safely fits | `site/street/front.js`, `site/street/street.bin` |
| Yards and sidewalks | Paths, beds, fences, gates, hedges, low walls, tree boxes, curbs, paving | `site/street/yard.js`, `site/near.js` |
| Buildings | Fronts, sides, porches, stoops, doors, windows, cornices; entrances of proposals | `site/street/facade.js`, `site/buildings.js` |
| Scheduling | What is drawn, how finely, and when it is let go | `site/street/street.js` |

## Measured, documented or guessed
Each front records where every fact came from. In short: setbacks, bays, walks and curbs are measured. Which side of a corner lot is the front, and the storeys, are documented. Doors are mostly inferred. **Fences, hedges, beds, paint and trim are our own believable mix, not a record of what is there.** `docs/round-07e/data.md` has the full table and the city audit.

## See how a front was read
Up close, **Show how each front was read** draws the door, path, lot front, walk and side lines over the ground, colored by how sure the map is.

## Known limits
- Paint, fences, planting and trim are guesses. The kind of house is right more often than the particular house.
- Trees are the 7D trees. They hide fronts, and the camera can pass through a crown on the way down.
- Storefronts keep their 7D fronts.
- The street layer keeps about 150 MB more in memory than 7D at the three places measured.
- On this workspace the longest single building step was about 0.16 s, which could show as a small hitch.

## Going back
- **In the page:** Up close, then **Round 7D look**, or untick **Real fronts and gardens citywide (7E)**. The hand-built blocks still have their own box.
- **For good:** use your Round 7D folder, which is unchanged. Or remove the four `street/` lines from `site/index.html`.

## Read next
- `docs/round-07e/TEST-RESULTS.md`: what passed, what failed, what was not run
- `docs/round-07e/data.md`: data sources, coverage and the audit
- `docs/round-07e/CHANGED-FILES.txt`: every file that differs from Round 7D
- `docs/round-07e/CONTRACT.md`: how the parts fit together
