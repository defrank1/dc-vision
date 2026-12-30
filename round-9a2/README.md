# Round 9A.2: street detail pilot at Dupont Circle and 17th Street

A development pilot. The live site in `site/` is not touched, and nothing here is approved for it.

| File | What it does |
|---|---|
| `src/street/detail.js` | The new layer: lamps, signals, signs, bus flags, bike lanes, and a lighter road in the pilot area. Off or failed, the map draws as before |
| `src/street/pilot.js` | The pilot page's bar: places, Before and After, Check speed |
| `tools/serve.py`, `tools/build.py` | Lay this folder over Round 9A.1 and Round 9A, to look at here or as one folder. `--page` packs the map squares (`tools/bundle.js`) for a hosted page |
| `tools/opendc/` | Makes the layer's data from a downloaded Open DC copy: `place.py`, then `bake.mjs`. `seventeenth.py` is our own drawing of 17th Street from the 2025 aerial photo |
| `NOTICE.md` | Credits, licenses, and what is measured, inferred or guessed |

The three data files (about 2.7 MB) are **not in this repository**, because two license questions are open. They are in the project's files under
`round-9a2/pilot-data/`; copy them to `round-9a2/src/street/detail/`, or make them again with the tools.

`detail.js` edits no other file. While it is on, it adds a few lines to two materials that already exist (ground in `near.js`, markings in `marks.js`),
behind the switch `dtOn`. If the lines it looks for have changed, it leaves the material alone and says so in the console.

Known limits: only the pilot area has data; the ground is flat, so slopes and the Connecticut Avenue underpass are missing; signals do not change;
shadows of thin arms can break up (the quick test in look.js, shadeOf, misses thin things); the Q, R and New Hampshire bike lanes are Open DC's and unchecked.
