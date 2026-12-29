# Rezone DC

A movable 3D map of every lot and building in Washington, DC, for trying out zoning changes. It runs in the browser, with no server and no account.

- **Simple:** pick a Metro station, bus street or area, choose a scale, and see new buildings rise with a homes count.
- **Advanced:** pick lots and zones, with the full zoning rules, scenarios and market settings.

It is an illustration, not zoning advice or a forecast. It is an independent project, not made or endorsed by the District government or WMATA.

| To do this | Read |
|---|---|
| Open it on your computer | Run `python3 start.py`, then add `site/index.html` to the address it shows |
| Update the live website, or go back to an older version | [docs/GITHUB.md](docs/GITHUB.md) |
| Direct the work in plain English | [docs/workflow/OPERATOR-GUIDE.md](docs/workflow/OPERATOR-GUIDE.md) |
| Work on the project, as a person or an AI | [CLAUDE.md](CLAUDE.md) |
| See what changed in each version | [CHANGELOG.md](CHANGELOG.md) |
| Check where data comes from and what may be reused | [docs/DATA_AND_LICENSES.md](docs/DATA_AND_LICENSES.md) |

Only the `site` folder is published. Everything else is source, data scripts, tests and notes.

**License.** The project's own code and designs have no open license yet, so all rights are reserved. Data, textures and libraries keep their own licenses.

---

# Background

The notes below were written during the December 2026 development rounds.

**Start here: [HANDOFF-ROUND-03.md](HANDOFF-ROUND-03.md).** Earlier round: [docs/ROUND-02.md](docs/ROUND-02.md).

**Start with [START-HERE.md](START-HERE.md)** for the local launcher, visual changes and film tools. The original December handoff notes below describe the starting point. [CLAUDE-HANDOFF.md](docs/older/CLAUDE-HANDOFF.md) explains how to continue from this version.

A 3D tool for showing what zoning changes could look like in Washington, DC, with a focus on small "missing middle" apartment buildings. Prepared December 23, 2026 for independent review.

There are two working products and one render path:

| Part | What it is | State |
|---|---|---|
| `site/` | **Citywide map.** Every lot and building in DC. Pick lots or an area, choose a zone, and see buildings designed to fit, with homes, floor area, height and affordable-housing numbers. | Working |
| `study/` | **Block studies.** Capitol Hill, Petworth and Brookland at much higher visual quality, with a Today / Rezoned switch. The test bed for the look of the whole project. | Working |
| `bl/` | **Blender renders** of the same block model, for stills and video. Not in this repository. | Worked for stills |

The sandbox now borrows tree geometry, foliage and sky from the study. The study still has richer materials and lighting.

## Read in this order
1. `docs/PROJECT_OVERVIEW.md`: what we are building and why
2. `docs/KNOWN_LIMITATIONS.md`: what is wrong, guessed or untested
3. `docs/REVIEW_GUIDE.md`: where an independent review would help most
4. `docs/ARCHITECTURE.md`: how the code works, file by file
5. `docs/DESIGN_DECISIONS.md`: choices made, by whom and why
6. `docs/DATA_AND_LICENSES.md`: sources, licenses and coordinate system
7. `docs/PIPELINE.md`: rebuilding the data from scratch

Pictures are in `docs/images/`.

## Quick start

Run `python3 start.py` in this folder. Both views use local libraries and require WebGL 2. The notebook is shared when the two views use the same local origin. Keep the server running during the session.

Opening `index.html` directly from disk will not work, because the pages fetch their data.

## Tests
```bash
npm install                       # pinned copies of the browser libraries
npm test                          # zoning engine checks on 1 in 7 real lots, about 15 seconds
node tests/zoning.test.js 1       # every lot
pip install playwright && playwright install chromium
python3 tests/smoke.py            # opens both pages, checks for errors, saves screenshots to tests/out/
```
`npm test` passes. The footprint defect it used to report was fixed in round 02.

## Blender stills
Needs Python 3.13 for the `bpy` package. From the repo root:
```bash
pip install bpy==5.3.1 numpy opencv-python-headless
python3 bl/setup.py                                           # once: unpack textures
python3 bl/r.py test.png 640 400 16 0.55 plan planb           # small test, saved in bl/
python3 bl/r.py alley.png 1280 800 40 0.5 plan planb          # final quality
```
Arguments: output, width, height, samples, exposure, scene, camera. Cameras: `planb`, `planv`, `alley`, `w12`, `plant`, `court`. On two CPU cores with no graphics card, the finished 1280 x 800 stills took about 3.5 to 6 minutes each at 40 samples. To use a graphics card, change `S.cycles.device='CPU'` in `bl/r.py`; the custom shaders use OSL, which only some GPU back ends support, and this has not been tried.

The included scene file is the Rezoned state. After changing `study/`, re-export with `python3 blk/exp.py plan` (or `today`), which needs Playwright.

## Folder map
```
site/              citywide map: app, zoning engine, building designs, all city data (about 88 MB)
study/             block study: app, house generator, materials, block data, textures
bl/                Blender scene builder, two OSL shaders, sky, exported scene
blk/               scripts that build the block study's data, textures and test shots
pull.py ... extras.py   scripts that build the citywide data
tests/             zoning checks and browser smoke test
docs/              documentation and images
cmp/, proto/       experiments: laser-detected trees, survey building shapes, landmarks
courtyard_v1/      parked: map version with courtyard blocks (only the files that differ)
sketch/            early building-design sketches
pipeline_history/  one-time patch scripts, kept for the record; already applied, do not run
```
Run every script from the repo root unless `docs/PIPELINE.md` says otherwise.
