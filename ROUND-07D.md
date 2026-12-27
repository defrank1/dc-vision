# Round 7D: up close

A separate working copy built on Round 7B/7C. Nothing is published. The zoning rules, plans and analysis are byte-for-byte the same.

## What was added
| Layer | What it does | Default | File |
|---|---|---|---|
| Real depth on nearby buildings | Replaces the painted fronts of up to 24 nearby buildings (12 in Lighter) with real recesses, sills, frames, shopfronts, balconies and cornices, in the same places. Proposals and houses near you get the same treatment | on | `site/depth.js`, `site/buildings.js` |
| Soft shade where surfaces meet | Darkens corners under sills, behind posts and where things meet the ground | on | `site/contact.js` |
| Landmark treatments | Capitol and Washington Monument from OpenStreetMap, a drawn Union Station front, and 86 checked places that should not have windows | on | `site/landmarks.js`, `site/landmarks/` |
| Showcase blocks | Two real blocks in full depth, loaded only when you are within 260 m | off | `site/showcase.js`, `site/show/` |
| Compare and measure | Flies the same route in three looks and reports speed | button | `site/compare.js` |

`site/stage.js` is the switchboard. A layer takes a building over by its map id, and the map's own hide-and-restore handles rezoning and undo.

## Where the reference picture came from
It is a view of our own block study (`study/`, 12th Street SE), which runs in a newer engine. Its house, fence and planting shapes are code that uses the same drawing kit as the sandbox. They were moved into the live map and given new materials that follow the map's light. The fronts on that block are **estimates** made from outlines, heights and building dates.

1902 to 1912 D Street NE is the **documented** block. Its windows, doors, colors, porches and heights come from dated photos and city measurements. It is in Kingman Park, not Capitol Hill, and it is a 1920s porch-front row. That is why it doesn't look like the reference picture. `site/show/evidence.json` marks every element as measured, observed, inferred, estimated or artistic.

Round 7A drew that row about 2.3 m too close to the street, because the city's outline includes the porches. It is corrected here.

## Going back
- **In the page:** Up close, then **Round 7B/7C look**. Five test views then match 7B/7C with no differing pixel.
- **One layer at a time:** the check boxes in the same place.
- **For good:** use the Round 7B/7C project folder, which is unchanged. Or remove these lines from `site/index.html`: `depth.js`, `showcase.js`, `landmarks.js`, `compare.js`, `close-panel.js`. Keep `stage.js` and `contact.js`, because the map calls them.

## RFK Stadium
Shown standing, in plain concrete, to match the March 27, 2025 air photo under it. Events DC's May 2026 update says structural demolition is complete. To remove it, set `sites.rfk.state` to `cleared` in `site/landmarks/overrides.json`. The old bowl will still show in the ground photo.

## Read next
- `docs/round-07d/TESTING.md`: the speed test for your Mac
- `docs/round-07d/TEST-RESULTS.md`: what was tested, what failed, what was not run
- `docs/round-07d/landmarks.md` and `landmarks.csv`: landmark work and the model inventory
- `docs/DATA_AND_LICENSES.md`: credits
