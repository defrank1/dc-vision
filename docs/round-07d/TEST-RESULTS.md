# Round 7D test results

Run on the integrated build on December 25, 2026, with software rendering. That means no speed result here applies to a Mac.

| Suite | Result | Time to run |
|---|---|---|
| zoning | PASS | 22s |
| modules | PASS | 0s |
| frontages | PASS | 57s |
| scenarios | PASS | 13s |
| settings | PASS | 9s |
| smoke | PASS | 117s |
| places | PASS | 435s |
| look | PASS | 214s |
| planning | PASS | 6s |
| path | PASS | 33s |
| compare | PASS | 417s |
| swap | PASS | 241s |
| thresholds | PASS | 392s |
| leaks | PASS | 446s |
| idle | PASS | 249s |
| stills | UNRUN | made separately |
| video | UNRUN | made separately |

## Separate checks

| Check | Result |
|---|---|
| 328 12th Street SE replaced and undone five times, integrated build | Pass, 0 pixels differ |
| "Round 7B/7C look" against the untouched 7B/7C copy (`tests/base7bc.py`) | Pass, 0 pixels differ at five views |
| Walking 280 m on H Street without needless detail changes (`tests/depth.py`) | **Fails our own limit.** A building changed detail twice within 18 m; the limit was 20 m. Some buildings change up to four times along the walk |
| Undo after moving to another view and back | 30 or fewer of 1.6 million pixels differ |

## Load along the D Street flight, counts only

| | 7B/7C | 7D citywide | 7D with showcase |
|---|---|---|---|
| Triangles, typical | 1.88 M | 2.25 M | 2.56 M |
| Shadow triangles per redraw | 3.42 M | 4.05 M | 5.30 M |
| Draw calls, typical / most | 28 / 42 | 40 / 50 | 94 / 100 |
| Shapes in memory | 183 MB | 192 MB | 226 MB |
| Images in memory | 455 MB | 467 MB | 499 MB |

These come from a short, small run (320 x 200 pixels, 6 seconds), which is enough for counts and not for timing.

## Not run

- Any real Mac, including yours. Use **Compare and measure**; steps are in `TESTING.md`.
- Safari.
- A full-size 1440 x 900 comparison run.
- A true first download over the internet.
- A check for shimmer while moving.
