# Round 9A.2: street detail pilot at Dupont Circle, 17th Street and Tenleytown

A development pilot. The live site in `site/` is not touched, and nothing here is approved for it.

| File | What it does |
|---|---|
| `src/street/detail.js` | The new layer: lamps, signals, signs, bus flags, bike lanes, and a lighter road in the pilot areas. One area is loaded at a time. Off or failed, the map draws as before |
| `src/street/pilot.js` | The pilot page's bar: places, Before and After, Check speed |
| `tools/serve.py`, `tools/build.py` | Lay this folder over Round 9A.1 and Round 9A, to look at here or as one folder. `--page` packs the map squares (`tools/bundle.js`) for a hosted page |
| `tools/opendc/place.py` | Dupont: placement from a downloaded Open DC copy. Uses `seventeenth.py` and `dupont_lanes.py`, our drawing of the lanes from the 2025 aerial photo |
| `tools/opendc/wisconsin.py` | A place outside Open DC: placement from the District's own records, with Open DC's sign rules. Uses `wisconsin_lanes.py`. This is the pattern for further places |
| `tools/opendc/bake.mjs` | Turns either placement into the three files the layer loads. `sheet.py` is the shared street drawing helper |
| `NOTICE.md` | Credits, licenses, and what is measured, inferred or guessed |

The data files (about 3.8 MB for both places) are **not in this repository**, because two license questions are open. They are in the project's files under
`round-9a2/pilot-data/`; copy them to `round-9a2/src/street/detail/`, or make them again with the tools.

`detail.js` edits no other file. While it is on, it adds a few lines to two materials that already exist (ground in `near.js`, markings in `marks.js`),
behind the switch `dtOn`. If the lines it looks for have changed, it leaves the material alone and says so in the console. Within 70 m the ground then uses
the smoother shadow test that 9A.1 buildings already use, so thin lamp arms cast whole shadows.

To add a place: copy `wisconsin.py` with a new box, check the markings against the aerial photo, and add the place's id and box to `AREAS` in `detail.js`.

Known limits: only the two pilot areas have data; the ground is flat, so slopes and the Connecticut Avenue underpass are missing; signals do not change;
Metro station entrances and bikeshare stations are not drawn; speed on a real computer is unmeasured.
