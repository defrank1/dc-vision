# Round 9.2: street detail for the whole District

**A change to the picture only.** The zoning engine, home counts and protected land are untouched.

- `site/street/detail.js` draws it as one layer. `site/street/detail/` holds the data: one file per square kilometer (loaded within 600 m of the camera, dropped past 900 m), one pair per Metro entrance, three hand-read lane areas, and the sign painter.
- While it is on, it adds a few lines to three materials that already exist: the ground, the markings and the aerial photo. If the lines it looks for have changed, it leaves that material alone and says so in the console.
- The switch is in the Appendix in Simple, and at the bottom of the map in Advanced. Both are the same switch. Off, or if its files do not arrive, the map is the one without it. `tests/simple/furniture.py` checks both, and the return after a lost graphics card.
- `Detail.show('flags', false)` hides one group. The groups are `flags`, `signs`, `shelters`, `bins`, `hydrants`, `barriers`, `sheds`, `metro`, `bikeshare` and `other`. To take one out for good, rebuild the data without it.
- An example waits for it before the glass records the street (`examples.js`, `settle`).
- **Rebuilding the data:** the tools are on the branch `claude/project-thread-d1rh0p` at `52aecb5`, in `round-9a2/tools/opendc/`. Its README has every step.
- What is recorded, placed by rule or guessed: [the notice](../../site/street/detail/NOTICE-street-detail.md).

## Speed
Andrew's M1, December 31, 2026, the private version with the ten buildings, 2240 x 1275, one run. Milliseconds a frame without and with street detail:

| Place | Standing still | Walking |
|---|---|---|
| Garden villa | 33.3, 33.4 | 32.5, 33.3 |
| Bronze bay | 41.2, 41.6 | 33.3, 33.3 |
| Garden court | 47.0, 45.7 | 33.4, 33.3 |
| The Wave | 37.6, 38.6 | 33.3, 33.3 |

That version had fewer signs and no litter cans. Phones, Safari and Firefox are not measured.

## Known limits
The ground is flat, so slopes and underpasses are missing. Signals do not change. On phones, shadows on the new objects are rough. The files are 9 MB in all; a visit loads only the squares it passes.
