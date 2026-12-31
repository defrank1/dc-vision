# Round 9A.2: street detail for the whole District

A development version. The live site in `site/` is not touched, and nothing here is approved for it.

| File | What it does |
|---|---|
| `src/street/detail.js` | The layer: lamps, signals, signs, bus flags, bike and bus lanes, Metro entrances, Bikeshare stations and a lighter road. It loads squares of 1 km within 600 m of the camera and drops them past 900 m. Off or failed, the map draws as before |
| `src/street/pilot.js` | The review page's bar: places, Before and After, Check speed |
| `tools/serve.py`, `tools/build.py` | Lay this folder over Round 9A.1 and Round 9A, to look at here or as one folder. `--page` packs squares into fewer files (`tools/bundle.js`) for a hosted page |
| `together/together.js` | The ten approved 9A.1 buildings with the street detail around them: a switch and its own speed check, over the 9A.1 review page |

`serve.py --together` opens that version here; `build.py OUT --page --together` makes its hosted page. It uses Round 9A.1 at 761963f: the ten approved designs and the freeze fix. The rowhouse sixplex is not in it. `tests/moving.cjs` checks the freeze fix with the street detail on. The street record in the glass (`probe.js`) is made again when the switch changes or the detail arrives late.
The zoning engine reads tiles in a worker, so a `--page` build loads `bundle.js` there too. Before 31 December 2026, 07:00 UTC it did not, and rezoning failed in the packed page.

## Making the data
The data (about 9 MB) is **not in this repository**, because license questions are open. A copy is in the project's files under `round-9a2/city-data/`; copy it to `round-9a2/src/street/detail/`.
To make it again, in `tools/opendc/`, with a downloaded Open DC (commit ed1f614) in `OPENDC` and an empty folder `CITY`:

1. `city_fetch.py CITY`: the District's records.
2. `routes_fetch.py CITY`, then `routes.py CITY OPENDC`: Metro's route pages, read slowly, about an hour.
3. `city.py CITY OPENDC`: places everything, square by square, with `district.py` and Open DC's sign rules. 90 seconds.
4. `metro_city.py`, `station.py`, `places.py`: Metro entrances and Bikeshare rows. The hand readings are in these files.
5. `paintways.py CITY`, `paint_fetch.py CITY`, `paint_read.py CITY`: green and red road paint by color from the 2025 aerial photo. The photo stays out of the repository. Then `node marks_have.cjs ../../../round-9a/preview > CITY/paint-have.json`: what our own markings already draw, so nothing is painted twice.
6. `place.py`, `wisconsin_lanes.py`, `capitolhill_lanes.py`: Dupont's placement, and road paint read by hand in three places.
7. `pack.sh CITY DUPONT_WORK PLACES_WORK` and `bake.mjs OPENDC CITY CITY/detail`: small files per square, one shared model file, one pair of files per Metro entrance.

## The public version
Andrew decided on 31 December 2026 that the public version carries everything: Metrobus flags, Metro's M, the District's sign inventory, shelters, and also litter cans and more street-name signs. No license was found for the first four; `NOTICE-public.md` says so and goes with the data as `NOTICE-street-detail.md`. The data is in the project's files under `round-9a2/city-data-public/` (9 MB), with an exact copy beside it as a `.tar`. Use `src/street/detail.js` from the same commit: street names used to read backward from behind. After step 6:

1. `names_city.py CITY OPENDC DUPONT_WORK`: street-name signs by rule, about 5 minutes. `cans_city.py CITY OPENDC`: litter cans, about 5 minutes.
2. `city_pack.py CITY OUT DUPONT_WORK PLACES_WORK TILES --public`, then `bake.mjs OPENDC CITY OUT --public`.
3. `check_public.py OUT` opens every file; `node ../../tests/signs.cjs OUT` paints every sign face once.

If a part must go: with `--licensed` in place of `--public`, both steps leave out everything without a license (from the files, not only from view). `check_licensed.py OUT CITY/detail` checks that, and `NOTICE-licensed.md` goes with it. A copy is in `round-9a2/city-data-licensed.tar`. To hide one group only: `Detail.show('flags', false)`, and the same for `signs`, `shelters`, `bins`, `metro`.

`serve.py --detail OUT` shows either one here.

## How it draws
One buffer for near things, one for sign plates, one for glass, one far mesh and one paint mesh per square: about 7 to 12 draw calls. Sign faces and bus flags are painted when needed into one shared picture, 4096 pixels wide (2048 on phones), and reused.
`detail.js` edits no other file. While it is on, it adds a few lines to three materials that already exist (ground in `near.js`, markings in `marks.js`, the aerial photo in `app.js`), behind the switch `dtOn`.
If the lines it looks for have changed, it leaves the material alone and says so in the console. Metro openings are cut with an invisible lid drawn before the ground, not with `discard`, which can slow the M1. The smooth shadow test is skipped while the camera moves.

Checked in software drawing on 31 December 2026: switched off, two views match the old map pixel for pixel; after a walk the picture matches a fresh one; six places in a row and a phone-sized window gave no errors.

Known limits: on phones, shadows on the new objects are rough; the ground is flat, so slopes and underpasses are missing; signals do not change; see `NOTICE.md` for what is measured, placed by rule or guessed.
Andrew's M1, version f48c059, 31 December 2026, one run, 2239 x 1273, ms a frame before and after:

| Place | Standing still | Walking |
|---|---|---|
| 17th and Q | 37.3, 38.6 | 33.3, 33.3 |
| Connecticut and Q | 36.2, 37.3 | 32.4, 33.3 |
| Tenleytown | 25.9, 26.9 | 16.8, 16.7 |
| Capitol Hill | 35.6, 36.7 | 33.3, 33.3 |

In the version before (82f52fb) the layer halved the walking speed at Tenleytown and at Connecticut and Q. Connecticut and Q also walks at about 33 ms without the layer in this run, where earlier runs gave 17, so that place sits at the edge between two speeds.
