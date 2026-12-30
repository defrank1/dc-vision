# Round 9A.2: street detail at Dupont Circle and five more places

A development pilot. The live site in `site/` is not touched, and nothing here is approved for it.

| File | What it does |
|---|---|
| `src/street/detail.js` | The new layer: lamps, signals, signs, bus flags, bike lanes, Metro entrances, Bikeshare stations, and a lighter road in the areas that have data. One area is loaded at a time. Off or failed, the map draws as before |
| `src/street/pilot.js` | The pilot page's bar: places, Before and After, Check speed |
| `tools/serve.py`, `tools/build.py` | Lay this folder over Round 9A.1 and Round 9A, to look at here or as one folder. `--page` packs the map squares (`tools/bundle.js`) for a hosted page |
| `tools/opendc/place.py` | Dupont: placement from a downloaded Open DC copy. Uses `seventeenth.py` and `dupont_lanes.py`, our drawing of the lanes from the 2025 aerial photo |
| `tools/opendc/district.py` | Any place in DC: placement from the District's own records, with Open DC's sign rules. `python3 district.py PLACE OPENDC_DIR OUT_DIR` |
| `tools/opendc/places.py` | The places it knows: box, bus routes, and what was read by hand from the photo (Metro entrances, Bikeshare rows). `wisconsin_lanes.py` and `capitolhill_lanes.py` hold added road paint |
| `tools/opendc/transit.py`, `metrosigns.js` | Bikeshare rows and Metro entrances. The second paints over Metro's M |
| `tools/opendc/bake.mjs` | Turns either placement into the three files the layer loads. `sheet.py` is the shared street drawing helper |
| `NOTICE.md` | Credits, licenses, and what is measured, inferred or guessed |

The data files (about 8.3 MB for all six places) are **not in this repository**, because two license questions are open. They are in the project's files under
`round-9a2/pilot-data/`; copy them to `round-9a2/src/street/detail/`, or make them again with the tools.

`detail.js` edits no other file. While it is on, it adds a few lines to three materials that already exist (ground in `near.js`, markings in `marks.js`, the aerial photo under the map in `app.js`),
behind the switch `dtOn`. If the lines it looks for have changed, it leaves the material alone and says so in the console. Within 45 m the ground then uses
a smooth shadow test with 9 readings, so thin lamp arms cast whole shadows. A Metro entrance opens a real hole in the ground within 78 m, and street trees that stood in it are left out.

To add a place: give it a box in `places.py`, run `district.py` and `bake.mjs`, and add its id and box to `AREAS` in `detail.js`. The script names every Metro entrance and Bikeshare
station that nobody has read from the photo yet, and leaves it out. Then check the road markings against the photo, read each stop's routes on Metro's page, and list any Metro canopy the map drew as a building under `hide`.

Known limits: only six areas of about 0.3 to 0.8 square kilometers have data; the ground is flat, so slopes and the Connecticut Avenue underpass are missing; signals do not change;
Tenleytown's west Metro entrance is inside a building and is not drawn. Andrew's M1 was measured on
version 779c399 only: Connecticut and Q walked at 32.4 ms a frame with the layer and 16.8 without. The savings made since then are unmeasured.
