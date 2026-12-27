# Simple 4: test results, December 27, 2026

Run in a workspace with no graphics card. Nothing here is a speed test of a real computer.

| Check | Result |
|---|---|
| `tests/simple/land.py`, Advanced: Eastern Market median, triangular park, a second divided road, a park, areas, joined sites, scenario changes, undo, old saved plans, private infill, a missing list | PASS |
| `tests/round7d/planning.py`: 173 of 173 with the land list emptied; exactly the ten that hold 914 Bunker Hill Rd NE differ with it on | PASS |
| `tests/simple/motion.py`: starts, stops, uneven speed, very slow frames, resizing, framing and picking, manual quality choices, locked tests | PASS |
| `tests/simple/rules.test.js`: the 140 cases, all equal to Simple 3 | PASS |
| `tests/simple/simple.py`: real clicks, with Before, Undo, single lots, the new headline and Advanced left alone | PASS, except the flight check, which needed a longer wait on this slow machine. Run again on its own: PASS |
| Advanced: zoning, modules, frontages, scenarios, settings, smoke, planning, idle, swap, leaks, toggles, proposals | PASS |

Not tested: courtyard blocks, which no zone offers at present, and a real graphics card.

# Simple 3: test results, December 27, 2026

Run in a workspace with no graphics card. Nothing here is a speed test of a real computer.

| Check | Result |
|---|---|
| `tests/simple/rules.test.js`: the 140 cases, preservation on against off by lot ID in 70 pairs, nine Pennsylvania Ave SE lots, 500 street lots, 1,225 partly protected lots, ordinary vacant infill | PASS |
| `tests/simple/simple.py`: real clicks, now with no protected lot under Metro, Corridors, Draw and every station; the scale comparison; no stale or doubled buildings after quick changes, Before and Undo | PASS, except one check that compared camera positions to the last decimal. Rounded and run again on its own: PASS |
| Citywide: every lot at all seven scales against Simple 2 | Only protected or partly protected lots changed |
| Advanced: zoning, modules, frontages, scenarios, settings, smoke, planning, idle, swap, leaks, toggles, proposals | PASS |
| `zoning.js` and `plans.js` | Not edited |

One supplied figure was rebaselined: Dupont, Medium alone, preservation off is 187 lots and +1,056 homes, from 188 and +1,062, because public land is left out.

Every station, Medium, Some took 102 s here, the same as Simple 2 (101 s).

# Simple 2: test results, December 27, 2026

Run in a workspace with no graphics card. Nothing here is a speed test of a real computer.

| Check | Result |
|---|---|
| Before-edit counts match the ones supplied (Petworth Medium and Large, Dupont Medium) | PASS |
| `tests/simple/rules.test.js`: thresholds, four landmark/contributing combinations, ceiling, ties, shares, nesting, size balance, one narrow and one large lot, and the matrix (2 stations, 7 scales, 5 shares, preservation on and off: 140 cases) | PASS |
| `tests/simple/simple.py`: real clicks. Preservation on, off, on; Undo; Reset; rapid switching; Medium to Large; Highlight; one lot; keyboard; 390 px screen | PASS |
| `tests/simple/center.py`: the area lands in the open part of the map, 390 and 1,280 px wide | PASS |
| Same totals with the background worker switched off (Dupont, Medium, Some, off) | PASS |
| Advanced: zoning, modules, frontages, scenarios, settings, smoke, planning, idle, swap, leaks, toggles, proposals | PASS |
| `zoning.js` and `plans.js` | Not edited |

# First prototype: test results, December 26, 2026

The counts below are from before Simple 2.

Run in a workspace with no graphics card. Nothing here is a speed test of a real computer.

| Check | Result |
|---|---|
| `node tests/simple/transit.test.js` (supplied test) | PASS |
| Lookup against the 7F tiles: order, coordinates, lot counts | 100 of 100 match |
| `tests/simple/simple.py`: real clicks through the acceptance list below | PASS |
| 173 zoning and scenario results against 7F | PASS, all the same |
| 7F checks on Advanced: zoning, modules, frontages, scenarios, settings, smoke, planning, idle, swap, leaks, toggles, proposals | PASS |

## The acceptance list
| Step | Result |
|---|---|
| Dupont Circle, 1/2 mile, Medium, Some | 15 lots, +294 homes. 42 of 2,282 lots can change |
| Same, All | 42 lots, +642 homes. The first 15 are kept, the camera does not move |
| Before, then Undo | Before shows today and returns exactly. Undo gives the same 15 lots and totals |
| Dupont plus Farragut North | 2,642 lots, none counted twice |
| Those two at 1/4, 1/2, 1 mile | 856, 2,642 and 9,074 lots |
| 14th St NW, Medium, Some | 1,334 lots, +16,246 homes, from 8,992 |
| Every station, 1/2 mile, Medium, Some | 6,984 lots, +146,241 homes, from 53,535. Every lot was checked |
| Pan 7 km away and back | Same changes |
| Farragut West, Regional Center, All | 14 lots, +1,531 homes, from 710 |
| Draw a box in Petworth, Moderate, All | 61 lots, +158 homes, from 89 |
| One rowhouse, Moderate, All | 1 lot, +3 homes |
| Keyboard, 390 px wide screen, Reset | PASS |
| Advanced after using Simple | Unchanged: lots, designs, selection and totals |

## The same aerial pan, 7F and this build
A 2.9 km drag at 1,500 m, on a simulated 30 frames a second clock.
| | 7F | This build |
|---|---|---|
| Shadow maps redrawn while moving | 28 times | Once |
| Triangles sent to the graphics card | 534 million | 201 million |
| Slowest frame, software drawing | 5.4 s | 3.3 s |

The main cause was shadows: each redraw costs about 9 million triangles, and every arriving tile forced one. They now wait until the view rests. Tiles also build in slices of a few milliseconds, and tiles left behind are dropped.
