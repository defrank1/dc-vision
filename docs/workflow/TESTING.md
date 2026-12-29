# Testing

## Set up
```bash
npm ci --ignore-scripts
python3 -m venv .venv && .venv/bin/pip install playwright==1.63.0 numpy==2.5.3 opencv-python-headless==5.0.0.93 pillow pyyaml==6.0.3
.venv/bin/playwright install chromium      # not in Claude's cloud sessions, which have it already
```
Run browser checks from the repository root with `.venv/bin/python`.

## Which checks, when
| When | What | Started by |
|---|---|---|
| Every pull request | "Check and deploy": files and licenses, zoning, housing rules, transit, new fronts, one browser visit | GitHub |
| Every pull request | "Candidate": workflow setup and notes, and proof that the checks fail on a broken copy | GitHub |
| When there is something to look at | Preview build and its check | Label `preview` |
| Before a release that changes the app | The longer browser checks | Label `full-checks` |
| When you change that part | The suites in `tests/round7d/all.sh` and `tests/round7e/all.sh` | By hand |

A check that did not run is **NOT RUN**, never passed. Do not edit an expected number or picture to get a pass. If it should change, say why in the pull request and let Andrew decide.

## What protects what
| Risk | Check | On every pull request? |
|---|---|---|
| Building on parks, medians or streets, Simple | `tests/simple/rules.test.js` | Yes |
| The same, Advanced, with undo, joined lots and old plans | `tests/simple/land.py` | `full-checks` |
| Preservation switch and landmarks | `rules.test.js`; clicks in `simple.py` | Rules yes, clicks `full-checks` |
| A larger scale or share only adds | `rules.test.js` | Yes |
| Petworth and Dupont totals | `rules.test.js`; `site_smoke.py` for Dupont | Yes |
| Before, Simple | `simple.py`, `closeup.py`, `detail.py` | `full-checks` |
| Before, Advanced | `tests/round7e/toggles.py` | By hand |
| Streets, trees or houses disappearing | `tests/simple/detail.py` | `full-checks` |
| Example links | `tests/simple/examples.py` | `full-checks` |
| Phone layout | Parts of `simple.py` and `examples.py` | `full-checks` |
| Advanced planning results | `tests/round7d/planning.py`, 173 recorded results | `full-checks` |
| Missing files, broken web paths, outside requests | `check_site.py`, `site_smoke.py` | Yes |
| Speed | **Nothing automatic can answer this.** See [issue 7](https://github.com/defrank1/dc-vision/issues/7) | No |

Recorded results belong to the version and settings they were made with: [Simple 2 to 5](../../TEST-RESULTS-SIMPLE.md), [Round 8](../round-8/TEST-RESULTS.md), [7D](../round-07d/TEST-RESULTS.md), [7E](../round-07e/TEST-RESULTS.md), [7F](../round-07f/TEST-RESULTS.md). `tests/fine.test.js` cannot run: it needs an old commit that is not in this repository.

## Run on `round-8` (`a4dd4da`), December 29, 2026
In a cloud computer without a graphics card. No app file changed since, so these describe the live version.

| Check | Result |
|---|---|
| `check_site.py`, `zoning.test.js`, `modules.test.js`, `transit.test.js`, `rules.test.js`, `proposals.test.js`, `frontages.test.js`, `round7e/front.test.js` | PASS |
| `site_smoke.py` | PASS |
| `simple/land.py` | PASS, 26 checks |
| `simple/examples.py` | PASS, 47 checks |
| `simple/simple.py` | 45 checks passed, then stopped by hand at 10 minutes. **Not a complete run** |

## Not covered
- Speed, and anything else that needs a real graphics card.
- Safari, Firefox and a real phone.
- Whether a picture still looks right. The checks compare a scene with itself, before and after a switch. None compares with an approved picture.
- Whether the zoning table matches the law.

## Ten minutes with your own eyes
Same window size and the same views each time. Compare the preview with the live site side by side.
1. **First look.** Opens in Simple. Preservation is on. Nothing is blank or flickering.
2. **Petworth, ½ mile, Large, Some.** Hold Before, let go. Same camera, and everything comes back.
3. **Preservation off, then on.** The first result returns exactly. Landmarks never change.
4. **Medium, then Large.** Nothing that was new at Medium disappears.
5. **A park and a median,** such as Pennsylvania Ave SE by Eastern Market. Nothing new stands on them.
6. **Drag slowly for 20 seconds, then stop.** Streets, trees and houses stay. The picture sharpens.
7. **Explore examples.** All four, both views, Today and With new homes. Do the new homes belong on that block?
8. **Stand on a street** of rowhouses, then of detached houses. Doors, roofs and trees look right.
9. **Advanced.** Rezone one lot. Hold to see today. Undo.
10. **Your phone.** The card fits, buttons work, the map moves.

Write down the place and what you saw. A screenshot with the address bar showing helps most.
