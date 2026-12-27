# Continue the visual edition

Andrew wants a convincing, recognizable DC at any address and cinematic views of changes at block scale. Keep the analytical model unchanged during this visual pass. Base the integration on the December 23, 2026 full Rezone DC handoff.

## Integration

If you have the full Visual Edition, use the enclosed `rezone-dc-handoff` as the working project. If you have only the Claude Update, it contains replacement files and additions under the same directory name. It relies on the full project's original map tiles, photo tiles, block data and material assets.

1. Work in a copy or a fresh branch. Read `VISUAL-CHANGES.json`. Each entry gives its relative path and SHA-256 digests of the original and new file. A null original value means an addition.
2. If the existing file matches the original digest, replace it. If it already matches the new digest, skip it. If the local file differs, merge it using the original as the common base. Preserve newer work, especially any populated facade catalogs. There are no file removals. Do not replace the whole project directory with the smaller ZIP.
3. Run `python3 start.py` from the project root. Both apps and the notebook should share one origin. No data rebuild is needed. Keep the original `site/zoning.js`, GIS tiles and scenario logic.

## What changed

| Area | Implementation | Scope |
|---|---|---|
| Local project | `start.py`, root `index.html`, `covers/`, two `vendor/` folders | The two renderers keep their separate versions of Three.js. Vendor licenses ship with the code. |
| Sandbox trees | `site/canopy.js`, `site/tree-models.js`, `site/canopy/*.bin`, `site/near.js` | 540,545 tree candidates from the supplied laser-detection experiment. The renderer streams nearby tiles and filters them. It uses branches and leaf cards up close, simplified crowns at distance and shadow proxies. The original inventory is a fallback. |
| Sandbox surfaces | `site/app.js`, `site/buildings.js`, `site/near.js` | Projected aerial roof detail, lighting and sky, hardscape texture, entry hardware and railings, sash detail and approximate glass reflections. Stand on street scores several camera offsets. Clear sightline is a separate cutaway. |
| Existing houses | `site/facades.html`, `site/notebook.js`, both copies of `facades.js` and `facades.json`, `study/houses.js` | Address-based observations override estimated values. The notebook samples the median color from a small patch. No photo recognition, facade rectification or verified citywide facade dataset is included. |
| Block study | `study/main.js`, `study/materials.js`, `study/life.js` | Cached street and court reflections, less uniform windows and weathering, planting, backyard details, bicycle and outdoor furniture. Added details are illustrative. Proposed props are in the proposal group. |
| Story | `study/story.js`, `study/index.html`, `study/style.css`, `blk/film.py` | An editable 17-second sequence. Camera poses use local east and north in meters and angles in radians. The timed switch at 6.8 seconds holds the camera fixed. PNG capture and optional frame-by-frame MP4 export use the running WebGL scenes. |

## Facade data

Always use the map's full address including quadrant. The reader folds case, punctuation and spaces. It does not expand street abbreviations. Each record needs `address`, `source` and one or more observed fields. The optional colors `wall`, `trim`, `sash`, `door` are six-digit hex RGB. Optional choices are `material` (brick, paint, siding), `entrance` (left, right) and `lintel` (flat, arch, jack). The two renderers interpret these at different detail levels. Door placement stays within the chosen frontage segment. The color samples are estimates under the photo's lighting.

The browser stores entries under `rezone-dc.facades.v1`. Local records win over the bundled catalog for a given address. To share a reviewed catalog, export the JSON array, check source notes for private information, and install the same file as `site/facades.json` and `study/facades.json`. Keep both copies of the reader synchronized. Use a clean profile to validate bundled data.

## Reproduce and test

- For the visual tests, install Python Playwright and its Chromium. Run `python3 tests/visual.py` from the root. The test uses a disposable profile and a test texture. It checks sampling, storage, JSON round trip, access from the study, camera restoration, the matched cut and PNG export.
- For a silent, clean movie, also install FFmpeg with libx264. Run `python3 blk/film.py courtyard.mp4 --width 1280 --fps 24`. Try `--light low` or `--start 6.5 --seconds 1`. Frame rendering can take substantial time. The movie omits the web controls and captions. Use an unused output path. A local Chromium executable can be specified through the CHROMIUM environment variable.
- `python3 rebuild-canopy.py` repacks the existing `proto/near` data. `python3 rebuild-trees.py` regenerates the tree geometry source from the study. Both outputs are already included. The experimental landmark overlay stays out of the live map.
- Tested in headless Chromium with software WebGL. Verified address search, street framing, a sixplex selection, PNG captures, story controls, the notebook round trip, and a short H.264 export. The comparison images use the actual canvases. The sandbox renders used Fine detail with automatic reduction disabled for consistency. Hardware speed, mobile browsers, full-length movie encoding and Blender renders were not verified. The supplied Blender cache still represents the original scene. Re-export geometry with `python3 blk/exp.py plan` before using it for updated stills. WebGL shader changes do not automatically transfer to Blender.
- The original zoning tests still report the documented lot-boundary issue. This edition leaves the engine and its data unchanged.

## Next visual work

Prioritize consistent real-world matches across DC. Start with representative photos Andrew can use, include a range of streets and building types, and check address alignment, frontage direction, bay depth, floor count and masonry color separately. Check the results at additional addresses outside the first group. Use measured corrections for the whole map and the same catalog for close-ups. Keep guessed features distinguishable from observations. Improve tree transitions, sidewalk detail and window depth in the sandbox, then profile on a laptop before increasing the density further.
