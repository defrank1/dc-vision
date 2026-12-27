# Round 7E test results

Run December 25 and 26, 2026 with software rendering. No time here says anything about a Mac's speed.

| Check | Result |
|---|---|
| Original 7D walking test on H Street, 280 m, 20 m limit unchanged (`tests/depth.py`) | **Pass, 39 m.** Round 7D managed 18 m |
| Residential walk of the street layer (`walk.py`) | Pass. No level change and back within 16 m, every building drawn once |
| Replace and undo, five cycles: porch row, detached house, flat (`swap.py`) | Pass, 0 pixels differ. Neighbors, shared fences and sidewalk unchanged |
| Area rezoning of 4 to 6 lots, twice, then undo | Pass, 0 pixels differ. The map's "keep" options are switched off here, or historic houses would stay |
| Night, zoning colors, Lighter, fine detail, old light (`toggles.py`) | Pass |
| Four tours (`leaks.py`) | Pass. Shapes, pictures and buffers settle at the same numbers each lap |
| Hand-built blocks and landmarks first, nothing drawn twice (`handover.py`) | Pass |
| Idle and hidden tab | Pass |
| 7E switched off against an untouched 7D copy, 24 pictures (`off.py`) | Pass, 0 pixels, in the last run. In earlier runs two pictures differed by up to 11 of 400,000 pixels. 7D compared with itself differs by the same pixels, depending on load order |
| 173 zoning and scenario results | All match |
| Older suites: zoning, modules, fronts, scenarios, settings, smoke, places, look, path, compare, swap, thresholds, leaks, idle | Pass |
| Drawing code run over all 106,334 fronts in Node | No errors |

## Failures found and fixed on the way
- `modules` stopped at 475 site files against a limit of 472. The evidence layer now takes 5 files in place of 10, with the same bytes. The limit was not changed.
- `toggles` caught tree shade that stayed on in the old light. Fixed.
- `places` failed once because files were swapped under it while it ran. It passed when run again.
- The street layer held about 300 MB of finished drawing lists. They are now dropped.
- After the last full run, four small changes went in: tree shade, the walk to a new building's door, the file packing and the old-light fix. `off`, `swap`, `toggles`, `walk`, `modules`, `frontages`, `scenarios`, `smoke`, `places` and `planning` were run again after the first three, and `toggles` again after the last.

## Load, fifteen matched views, showcases off
| | 7D median / highest | 7E median / highest |
|---|---|---|
| Triangles, main view | 2.85 M / 3.83 M | 3.20 M / 4.13 M |
| Shadow triangles per redraw | 6.31 M / 10.69 M | 7.35 M / 11.37 M |
| Draw calls, main | 57 / 70 | 76 / 102 |
| Draw calls, shadow | 132 / 170 | 185 / 248 |
| Shapes in memory, MB | 326 / 397 | 369 / 469 |
| Pictures in memory, MB | 467 / 467 | 499 / 499 |
| Shape count | 143 / 160 | 200 / 214 |
| Picture count | 33 / 37 | 35 / 39 |

- Fronts active: up to about 460 at once, of which about 20 at the finest level.
- Lighter quality: 2.96 M triangles and 60 calls against 2.85 M and 49 in 7D (medians).
- Page memory after forced cleanup, three places toured four times: 691 MB against 543 MB, flat from lap to lap.
- Cold load from this machine: 1.5 MB more to fetch than 7D.
- Longest single building step here: 0.16 s.

## Not run
- Any real Mac, Safari, a true first download over the internet, a check for shimmer in motion.
- By eye, only the streets in the comparison PDF and a few more were looked at.
