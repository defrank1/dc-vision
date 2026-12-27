# Performance, Round 7B/7C

Low camera at eight places, 1280 x 720, a fresh page each time, December 24, 2026. Times are from a software renderer on two processor cores, with one run per case and visible noise. **They say nothing reliable about an M1.**

| Place | Look | Triangles, main | Draw calls | Triangles, shadow redraw | Trees | Shapes MB | Images MB | Script MB | Software frame, s |
|---|---|--:|--:|--:|--:|--:|--:|--:|--:|
| Eastern Market | Round 6.1 | 3.44 M | 80 | 4.94 M | 1,615 | 187 | 376 | 349 | 3.5 |
| Eastern Market | New, sharpest | 2.99 M | 52 | 5.93 M | 1,615 | 187 | 416 | 382 | 7.3 |
| Eastern Market | New, lighter | 3.04 M | 48 | 4.32 M | 1,347 | 187 | 395 | 361 | 6.0 |
| Dupont Circle | Round 6.1 | 2.83 M | 48 | 3.91 M | 1,422 | 183 | 364 | 355 | 3.8 |
| Dupont Circle | New, sharpest | 2.67 M | 38 | 5.45 M | 1,422 | 183 | 404 | 764 | 6.3 |
| Dupont Circle | New, lighter | 2.76 M | 34 | 3.78 M | 1,350 | 183 | 383 | 357 | 7.2 |
| H Street NE | Round 6.1 | 3.17 M | 70 | 5.39 M | 1,046 | 208 | 388 | 377 | 2.0 |
| H Street NE | New, sharpest | 2.53 M | 46 | 6.59 M | 1,046 | 208 | 428 | 489 | 4.5 |
| H Street NE | New, lighter | 2.61 M | 42 | 4.89 M | 1,046 | 208 | 407 | 494 | 4.7 |
| Navy Yard | Round 6.1 | 1.43 M | 27 | 3.39 M | 1,644 | 101 | 377 | 209 | 2.1 |
| Navy Yard | New, sharpest | 1.42 M | 27 | 4.21 M | 1,644 | 101 | 416 | 280 | 5.2 |
| Navy Yard | New, lighter | 1.46 M | 23 | 3.01 M | 1,350 | 101 | 395 | 261 | 4.7 |
| Downtown, K Street | Round 6.1 | 2.62 M | 28 | 3.51 M | 1,429 | 146 | 345 | 436 | 4.3 |
| Downtown, K Street | New, sharpest | 2.62 M | 29 | 4.78 M | 1,429 | 146 | 416 | 281 | 8.3 |
| Downtown, K Street | New, lighter | 2.71 M | 25 | 3.46 M | 1,350 | 146 | 363 | 319 | 7.9 |
| Capitol Hill houses | Round 6.1 | 4.21 M | 83 | 6.70 M | 1,574 | 235 | 388 | 669 | 5.1 |
| Capitol Hill houses | New, sharpest | 3.49 M | 56 | 8.00 M | 1,574 | 235 | 428 | 460 | 6.5 |
| Capitol Hill houses | New, lighter | 3.55 M | 52 | 5.88 M | 1,350 | 235 | 407 | 760 | 6.8 |
| Georgetown | Round 6.1 | 2.74 M | 69 | 4.34 M | 1,746 | 156 | 341 | 364 | 4.0 |
| Georgetown | New, sharpest | 2.44 M | 57 | 5.06 M | 1,746 | 156 | 380 | 418 | 6.1 |
| Georgetown | New, lighter | 2.47 M | 53 | 3.54 M | 1,349 | 156 | 359 | 320 | 7.1 |
| Chevy Chase, wooded | Round 6.1 | 1.44 M | 65 | 2.60 M | 1,901 | 82 | 365 | 158 | 1.7 |
| Chevy Chase, wooded | New, sharpest | 1.33 M | 47 | 3.39 M | 1,901 | 82 | 404 | 161 | 3.2 |
| Chevy Chase, wooded | New, lighter | 1.32 M | 43 | 2.08 M | 1,350 | 82 | 383 | 160 | 3.0 |

## At rest
- Animation loop with nothing happening: 60 times a second in Round 6.1, 4 now. Neither draws.
- In a tab reporting itself hidden the loop stops. (Browsers usually pause it there anyway.)

## Memory over a long tour
Four laps of the eight places, 640 x 360:

| Lap | Shapes | Images | Shapes MB | Images MB | Script MB | Map tiles |
|--:|--:|--:|--:|--:|--:|--:|
| 1 | 47 | 22 | 71 | 268 | 173 | 9 |
| 2 | 47 | 22 | 71 | 268 | 512 | 9 |
| 3 | 47 | 22 | 71 | 268 | 370 | 9 |
| 4 | 47 | 22 | 71 | 268 | 348 | 9 |

## Measure it on your Mac
1. Open the map in Safari, then again in Chrome.
2. Under **Visual settings**, pick a view and press **Measure**. Under **Light and surfaces**, press **Round 6.1 look** and measure the same view again.
3. Repeat with Quality set to Lighter.
4. Fly around for five minutes and measure the first view once more. A clearly slower result would mean memory is building up.

## Tests run on this copy
- `tests/zoning.test.js`, `tests/modules.test.js`, `tests/frontages.test.js`: passed
- `tests/scenarios.py`, `tests/settings.py`, `tests/smoke.py`, `tests/places.py`: passed
- `tests/look.py` (new): panel, saved choices, sleeping and waking, and 173 zoning and scenario results identical to Round 6.1
- With every switch off, four views match Round 6.1 with no differing pixel
