# Simple 5, release candidate

December 27, 2026. A separate copy of Simple 4. **Not published.** The live map is still Round 7F. `zoning.js`, `plans.js`, `simple/table.js`, `simple/engine.js` and `simple/land.json` are unchanged, so eligibility, zoning and counts are too.

## 1. The city stays intact
**Cause.** `app.js` had an old fallback. After 15 slow pictures in a row it turned Automatic into Lighter, which cut the trees (3,150 to 1,350 in the test view) and corner shading. After 15 more it switched Fine detail off, which removes streets, sidewalks, markings, trees and detailed houses. Nothing switched them back. Holding Before, or the old speed check, was enough to set it off in a wide window. A controlled run of 130 ms pictures reproduces it in Simple 4 every time.

**Fix.** The fallback is gone, along with `Look.ease()`. Automatic now changes the 3D resolution while moving and nothing else. No code writes to the Fine detail or Trees boxes by itself, with three exceptions, none used by the check: the two street tours and the place bookmarks in Advanced turn Fine detail on when you pick one, and the older automated flight test sets both and puts them back.

**Before.** In Advanced it now hides and shows the new buildings instead of building them again on release. In Simple it already did. `street.js` now also hides the close-up front yards of new buildings while Before is held.

## 2. Movement
- One quality choice, in Simple under Appendix, Movement, and in Advanced under Light and surfaces. They are the same setting. New visitors get Automatic. A saved choice is kept.
- A sentence says how many pixels this window has and whether anything is reduced, or why not.
- 2 million pixels in a slow move, 1.3 million in a fast one, as before. If movement is still slow (over about 45 ms a picture), one more step down each time, to 0.9 million at the least. It steps back up only between movements.
- Not done, because it was not shown to be needed: simpler distant buildings. Shadow redraws already waited for the map to rest.

## 3. The speed check
Appendix, Movement, **Check the speed**. It sets up Petworth, 1/2 mile, Large, Some, preservation on, drives one fixed path five times (one warm-up, then off, on, on, off), and puts your map back.
- It will not start unless Automatic, Fine detail and Trees are on, and offers a button to fix each.
- It writes down what is on the map at every picture. The result is NOT VALID, with the reason, if detail drops, a setting or the scenario changes, the window resizes, the tab hides, the passes do not show the same city, or it is cancelled.
- Only moving pictures are timed. The target, median 33.3 ms and p95 50 ms, is judged only on a valid run in a wide window on real graphics hardware.
- The older ten-minute test is no longer offered on the page.

## 4. Protected land in Advanced
Selected parks, reservations, medians and streets get a thin gray outline and no red. A lot that is partly one of those is red only on the rest. Rules, counts and preservation behavior are unchanged.

## Not verified
Speed on an M1. Everything here was drawn in software.

## Changed for GitHub, December 27, 2026
- **Metro and bus lists** are rebuilt from licensed open data by `tools/transit_build.py`. Of 374,172 station and distance matches, 8 differ. The 140 Petworth and Dupont test cases give the same homes and lots.
- **Corridors** are now Bus streets (71) and Metrobus routes (14). The old group came from a District planning layer with no license. A street now counts wherever a current Metrobus line runs along it, so some reach much farther: 11th St NW, Connecticut Ave NW and Massachusetts Ave NW, for example. New York Ave NE and K St NW reach less. Georgia Ave NW, 14th St NW, 16th St NW and Wisconsin Ave NW are nearly the same as before.
- Dropped: Whitehurst Freeway, Colesville Rd NW and Clermont Dr NE, where no current line runs along the street. Good Hope Rd SE is now Marion Barry Ave SE.
