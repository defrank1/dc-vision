# Simple 4, working prototype

December 27, 2026. A separate copy of Simple 3. **Not on the live map**, which is still Round 7F. `zoning.js` and `plans.js` are unchanged. `SIMPLE-3.md` still holds for the reveal, the preservation switch and the fronts.

## 1. One public-space rule in both modes
Both modes read `site/simple/land.json`. Advanced checks it before it designs, counts, joins, draws or saves anything: single lots, areas, joined sites, scenario changes, undo and old saved plans. If the list does not load, nothing can be rezoned and the page says so. Lots keep their full outline on screen.

| Reason | Lots | Simple | Advanced |
|---|---|---|---|
| Mapped public park | 2,183 | kept clear | kept clear |
| Mapped reservation, in no park layer | 319 | kept clear | kept clear |
| Median, island, sidewalk or roadway | 505 | kept clear | kept clear |
| Partly in one: only the rest is used | 1,224 | fitted | fitted |
| Federal, unbuilt, in no such layer. An assumption from ownership | 289 | kept clear | **can be rezoned** |

A joined site is refused if it takes in a park lot or if a park or street would split it.

**The 173 comparisons.** The saved numbers were not changed. All 173 match with the land list emptied. With it on, ten differ, all because of one lot: 914 Bunker Hill Rd NE, whose back is under a road bridge (4,997 to 4,165 sq ft).

## 2. What the audits changed
- The supplied baseline (24,440 / 8,554 / +119,312) reproduces exactly. Simple 4 gives 24,438 / 8,553 / **+119,291**.
- 21 vacant District lots are now kept clear: 20 with a playground, court or field in DC's 2023 survey on more than 20% of the lot, and the Wharf promenade. No draft-plan figure is used or shipped.
- Of the 72 lots the draft plan flags, 5 are among those 21. The other 67 are unresolved and left as they were; 20 of them can still get a building. That includes the wooded Potomac Ave NW strips (74 and its neighbors), where no trail or facility is recorded. Key 52 gets no building anyway. See a table kept out of this repository, because the draft plan states no license.
- The largest exclusions were checked against the layers. Two cautions. Tilden St NW (1301570, 1,593 homes) and 15th St SE (6901855, 998) are ownership only. Some reservation-only lots are places the city plans to build, such as four lots zoned for Hill East, so they may be over-protected in both modes.
- The road layer includes some private lanes, so a few house lots off MacArthur Blvd NW lose their driveway arm.

## 3. Smoother motion
With Automatic quality, the 3D picture uses about 1.3 million pixels in a fast move and 2 million in a slow one, never more than the window has. Text and buttons stay sharp. It starts after a short sustained move and returns to full size about a quarter second after you stop. Turn it off in the Appendix under Movement, or in Advanced under Light and surfaces. Sharpest, Lighter and the fixed speed tests never change size.

The same Appendix has **Check the speed**: a one-minute pan over what is on screen, with it off and on, and a result to copy.

Same 3056 x 1323 pan over an active Petworth scenario, drawn in software here. **This says nothing about an M1.**

| | Off | On |
|---|---|---|
| Pixels while moving | 4.04 million | 2.00 million |
| Median / p95 / worst picture | 10.9 / 11.5 / 12.1 s | 7.5 / 11.0 / 11.7 s |
| Memory for corner shading at peak | 174 MB | 242 MB |
| Size at the end | full | full |

Pictures this slow all count as stalls, so stall counts mean nothing here.

## 4. What the reload time measures
"Reload area" was not a page load. It rebuilds every loaded map square, one after another, while the map keeps drawing. Here 16 squares took 299 s, of which 4.0 s was building shapes. The rest was files, reading and timers waiting behind pictures. So 159.6 s probably reflects slow pictures more than slow loading. That is an inference until the Mac shows the same split.
- The test now lists files, reading, building and waiting separately, and flags resizing or a hidden tab.
- A resting map draws less often during a rebuild. A 10-square rebuild went from 347 to 234 s here, one run each.
- Time on the graphics card cannot be separated in a browser. The first picture holding a square is recorded instead.

## 5. Headline
Highlighting only the difference now leads with it: +890 homes vs Medium, 49 lots affected, then +5,567 vs today. Leaving it restores the usual headline.
