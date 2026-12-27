# Round 7B and 7C: light, shadow, materials, glass and roofs

A separate working copy built on Round 6.1. Nothing is published. `site/zoning.js`, the zoning choices, the scenarios and the analysis are byte-for-byte those of Round 6.1. The Round 7A building tools are not in this copy.

## Engine: stay on three.js r128
- The sandbox draws with its own shaders. Moving to r170 would mean rewriting all of them, and the r170 study's better look comes mostly from its lighting math, not from the version.
- r128 already runs on WebGL 2 here, so everything this round needed works in it: texture arrays, linear light, two shadow maps.
- Reconsider if a later round needs WebGPU or a feature that r128 cannot run.

## What changed
| Switch | What it does | Where |
|---|---|---|
| `light` | Lighting math in linear light, one exposure and tone curve, sun, sky and ground bounce from one preset | whole city |
| `shade` | A second, finer shadow map near the viewer; softer edges farther from the object; contact shading; shaded window reveals and cornices | whole city |
| `air` | Haze that takes its color from the sky behind it; one sky for the dome, the haze and the reflections | whole city |
| `surf` | 16 shared photographic materials at real-world size, with relief, separate from the paint color | whole city |
| `glass` | Reflections that change with angle, simple rooms and blinds behind the pane, separate homes, shops and curtain walls | whole city |
| `roof` | One measured color per roof with clean material | whole city |
| `roof` | Detailed roof pictures and measured rooftop units | eight 300 m test areas |

All switches are under **Light and surfaces** in the panel, with light presets and a quality choice. **Round 6.1 look** turns everything off; four test pictures then match Round 6.1 pixel for pixel.

New files: `site/look.js` (all shared shader code and settings), `site/look-panel.js`, `site/look/` (13 files). Changed: `app.js`, `near.js`, `buildings.js`, `canopy.js`, `index.html`. The site has 455 of 512 files.

## Speed and memory work
- The page stops its animation loop when nothing is changing. It checks four times a second for tiles to load, and does nothing in a hidden tab.
- Far surfaces skip material pictures, rooms behind glass and most shadow samples. Those distances don't change with the quality setting, except that Lighter brings them closer.
- Street and house blocks outside the picture are no longer sent to the graphics card.
- Only one detailed roof picture is held at a time. It is released when the view leaves the area.
- **Quality:** Automatic steps down to Lighter if frames stay slow. Lighter draws one pixel per point on a Retina screen, drops the second shadow map and the detailed roofs, and draws fewer trees. Sharpest never steps down.

## Rebuilding the new data
`tools/round-07b/` holds the scripts as they were run: `bake.py` (material sheets), `roofcol.py` (roof colors), `ort.py` and `roofhi.py` (test roofs). Paths inside point to the original workspace and need changing. After `roofhi.py`, rooftop units under 1 m deep and more than three times as long were removed by hand rule, because they were parapets.

## Tests
See the end of `docs/round-07b/PERFORMANCE.md` for what was run.
