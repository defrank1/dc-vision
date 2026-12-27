# Simple mode: test results, December 26, 2026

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
