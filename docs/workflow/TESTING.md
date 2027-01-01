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
| Every pull request | "Candidate": protected land and known totals, Before, example links, phone width, the workflow files and notes, and proof that the checks fail on a broken copy | GitHub |
| When there is something to look at | Preview build and its check | Label `preview` |
| Before a release that changes the app | The longer browser checks | Label `full-checks` |
| When the rowhouse lot rule or the zoning engine changes | `tests/simple/lotfill.test.js PART OF` for every part (0 12 to 11 12, about two minutes each, also with `--advanced`), and `tests/simple/lotfill.py` | By hand |
| When the 32nd Street or 1st Street example changes | `tests/simple/rowhouses.py`, about two minutes | By hand |
| When fountains or statues change | `tests/simple/sites.py`, about two minutes | By hand |
| When street signs, lamps or Metro entrances change | `tests/simple/furniture.py`, about four minutes. It draws whole streets in software, and timed out on GitHub's computers on December 31, 2026 | By hand, in a Claude cloud session |
| Before a release that changes Simple | `tests/simple/simple.py`, over 15 minutes. GitHub's computers are too slow for its real clicks: tried December 29, 2026, it timed out waiting for a button, with no wrong result before that | By hand, in a Claude cloud session |
| Before a release that changes Advanced or the street layer | `tests/round7e/toggles.py`. It fails on GitHub's computers: see the audit below | By hand, in a Claude cloud session |
| When you change that part | The suites in `tests/round7d/all.sh` and `tests/round7e/all.sh` | By hand |

"Candidate" runs on pull requests only. When `main` changes, only "Check and deploy" decides whether the site is published, so do not merge while "Candidate" is red.

A check that did not run is **NOT RUN**, never passed. Do not edit an expected number or picture to get a pass. If it should change, say why in the pull request and let Andrew decide.

## What protects what
| Risk | Check | On every pull request? |
|---|---|---|
| Protected-land list shortened or changed | `tests/simple/pinned.test.js` | Yes |
| Building on any protected lot or landmark, or the protected part of a lot, Simple, every scale | `pinned.test.js`, against the outlines in `land.json` | Yes |
| Building on parks or streets, Advanced, with undo, joined lots and old plans | `tests/simple/land.py`, at sample places | `full-checks` |
| Preservation switch, Simple | `rules.test.js`, `tests/core_use.py` for the start; clicks in `simple.py` | Yes; clicks by hand |
| A larger scale or share only adds | `rules.test.js`, Petworth and Dupont | Yes |
| Petworth and Dupont totals | `pinned.test.js`: all 140 results against `docs/simple/simple-3.csv` | Yes |
| Before, both modes | `core_use.py` for what is shown and hidden; `detail.py` (Simple) and `toggles.py` (Advanced) for the picture | Yes; pictures `full-checks` for Simple, by hand for Advanced |
| Streets, trees or houses disappearing | `tests/simple/detail.py`, Petworth in Simple | `full-checks` |
| Freezing when the map starts to move: the canvas keeps its size and only the picture inside it gets smaller | `tests/simple/motion.py` for the rule; `tests/simple/steady.py` for the picture | `full-checks` for `motion.py`; `steady.py` by hand |
| Black streets or a stopped map after the browser loses the graphics card and gets it back | `tests/simple/steady.py --lost` | By hand |
| Example links | `core_use.py`; more in `examples.py` | Yes |
| Phone layout | `core_use.py`, main controls in Simple; more in `simple.py`. Advanced has none | Yes |
| Advanced planning results | `tests/round7d/planning.py`, 173 recorded results | `full-checks` |
| Missing files, broken web paths, outside requests | `check_site.py`, `site_smoke.py` | Yes |
| Speed | **No automatic check can answer this.** See [issue 7](https://github.com/defrank1/dc-vision/issues/7) | No |

If a pinned number should change, change it in the same pull request and say why.

Recorded results belong to the version and settings they were made with: [Simple 2 to 5](../../TEST-RESULTS-SIMPLE.md), [Round 8](../round-8/TEST-RESULTS.md), [7D](../round-07d/TEST-RESULTS.md), [7E](../round-07e/TEST-RESULTS.md), [7F](../round-07f/TEST-RESULTS.md).

## Audit of `round-8` (`a4dd4da`), December 29, 2026
By a separate read-only session, on a cloud computer without a graphics card.

- **Passed:** `check_site.py`, `zoning`, `modules`, `transit`, `rules`, `proposals`, `frontages` and `front` Node tests, `site_smoke`, `detail`, `land`, `examples` at desktop and phone width, `motion`, `center`, `speed`, `closeup`, `scenarios`, `settings`, `planning`, `toggles`, `simple`.
- **Cannot pass as they stand:** `tests/fine.test.js` needs an old commit that is not in this repository. `npm run check:files` applies the old host's 472-file limit; the site has 476 and GitHub Pages has no such limit. `tools/check_places.py` was not completed, for want of a package.
- **Fails on GitHub, passes in a Claude cloud session:** `tests/round7e/toggles.py`, on the same app files. [The run](https://github.com/defrank1/dc-vision/actions/runs/52460188413/job/162287055528), commit `2e13776`: 16 of 18 checks passed. "Fine detail off: same as Round 7D there" and "let go: the proposal again" each differed by 0.0005%, about 2 pixels in 400,000. The test allows none for those two and up to 4 for the rest. The cause is not established. The test was not loosened; it moved to the hand-run list. On GitHub, `core_use.py` still checks Before in Advanced for what is shown and hidden, not for the picture.
- **Pass whatever happens:** `center.py` and `closeup.py` never report failure. Read their output; do not rely on a green result.
- **Not run:** `smoke`, `visual`, `places`, `frontages.py`, `look`, `depth`, the rest of `round7d` and `round7e` including `swap` and `leaks`, and the zoning test on every lot. `depth` has a recorded failure on H Street from Round 7D.
- **Three faults put in on purpose got past every check GitHub ran then:** 300 parks dropped from the list, a changed scale rule that moved Petworth's total, and Before leaving new buildings on. `pinned.test.js` and `core_use.py` were added for these, and each was seen to fail on its fault. `core_use.py` first gave one false alarm on GitHub: it counted houses as missing during Before in Advanced when the closer street drawing had taken over from the map's own. Corrected, and it still fails when today's houses really do not come back. The independent review then found a fourth fault that got through, building on the protected part of a partly protected lot. `pinned.test.js` now fails on that too.

**The live site.** The same day, all 476 files at the public address matched `round-8` (`verify_live.py round-8 --all`), and `site_smoke.py` passed against it.

## Not covered
In order of harm if missed. The order is a judgment.
1. Speed, and anything else that needs a real graphics card.
2. Whether a picture still looks right. Checks compare a scene with itself, before and after a switch. None compares with an approved picture.
3. Whether the closer street drawing of a house is really visible while Before is held. `core_use.py` assumes it is; only the hand-run `toggles.py` would notice if not.
4. What Advanced does with a landmark. Waiting for Andrew: see [open questions](../PRODUCT.md#open-questions).
5. Safari, Firefox, touch and a real phone. Advanced at phone width.
6. Whether the zoning table matches the law.

## Fifteen minutes with your own eyes
On your Mac, in your usual browser. Open the preview and the live site in two tabs of one window, so the size is the same. Leave the light setting alone. Note anything odd with its link and a screenshot. You need not work out why.

**Examples.** Add each ending to the address: `#example=chevy-chase`, `#example=capitol-hill`, `#example=dupont-circle`, `#example=wisconsin-avenue`.
- [ ] Homes go from 1 to 6, 2 to 5, 16 to 31 and 0 to 69.
- [ ] **Today** and **With new homes** keep the camera still, and only one building changes.
- [ ] In the sidewalk view, the door, steps and ground floor look right.
- [ ] The new building belongs beside its neighbors. Only you can judge this.

**Petworth, in Simple.** Georgia Ave-Petworth, ½ mile, Medium, Some, preservation On. Then Large. Do not move the map.
- [ ] Medium reads +4,677 homes, and Large reads +5,567.
- [ ] Every lot that changed at Medium is still changed at Large.
- [ ] Hold **Hold for before**: today returns at once. Let go: the same new buildings return.

**Preservation and parks.**
- [ ] After a reload, preservation is On without your touching it.
- [ ] At Dupont Circle, turn it Off and On. The first set of buildings comes back.
- [ ] Along Pennsylvania Ave SE near Eastern Market, in both modes, nothing new stands on a park, triangle or median.

**Streets and trees.**
- [ ] In Petworth, move slowly, then quickly, for a minute. Streets, trees and houses stay. A softer picture while moving is expected.
- [ ] Stop. It sharpens, and nothing is missing.

**Advanced.**
- [ ] Rezone one ordinary house and press **Hold to see today**. The old house returns, with no new yard or fence left behind.
- [ ] Press **Undo**. The street is as it was.

**Your phone.**
- [ ] Simple opens, the buttons are in reach, and the map follows your finger. One example works.

**Speed, on the M1.** Simple, Appendix, Movement, **Check the speed**. Large window, tab in front.
- [ ] Copy the whole result, including whether it says valid, into [issue 7](https://github.com/defrank1/dc-vision/issues/7).
