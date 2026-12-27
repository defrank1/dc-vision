# Round 7F test results, December 26, 2026

All on the final build, in a workspace with no graphics card (software drawing). No time here says anything about a Mac.

| Check | Result |
|---|---|
| 173 zoning and scenario results, five looks | PASS, 173 of 173 in each |
| zoning, modules, frontages, scenarios, settings, smoke, places, look, path, compare, swap, thresholds, leaks, idle (Round 7D suite) | PASS |
| off, swap, toggles, walk, leaks, handover, counts, counts light, idle, planning, depth (Round 7E suite) | PASS |
| New: markings (switches, night, zoning colors, old light, Lighter, rezone and undo, four tours, first visit, older saved settings) | PASS, 0 pixels differ after each switch |
| New: markings off against Round 7E, 12 views | 0 pixels differ against 7E with the new curb planting rule. Against 7E as released, 3 of 12 differ (up to 1.6%), only in curb planting |
| New: proposal entrances, 232 sites, 343 doors | PASS |
| Live files against the tested files | 464 of 464 identical |
| Updated live page opened in a browser | NOT DONE. The computer was offline |
| Speed, shimmer in motion, Safari | NOT RUN |

`places`, `look`, `settings`, `path`, `compare`, `swap` and `thresholds` (Round 7D suite) ran just before the curb planting change, which touches one line of planting choice. Everything else ran after it.

The "off" test allows 0.005% of pixels to differ from Round 7D. Crosswalk triangles moved to the end of their mesh, so up to 11 of 400,000 pixels can change where two surfaces tie for depth.

| Same views | 7E | 7F |
|---|---|---|
| Triangles, median and most | 3.21 M, 4.13 M | 3.22 M, 4.16 M |
| Draw calls, median and most | 76, 102 | 78, 104 |
| Page memory after four tours | 691 MB | 697 MB |
