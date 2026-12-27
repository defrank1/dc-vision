# Round 02: December 23, 2026

Continues from the returned "Visual edition 01". Its 151 files matched their checksums and are all kept.

## Build any block
```bash
python3 blk/build_block.py brookland "1215 Newton Street NE"   # pulls city data and builds the block, about a minute
SCENE=brookland python3 blk/candidates.py                       # lists empty or lightly built lots
python3 blk/build_block.py brookland                            # rebuild after editing the scene's config.json
```
Then open `study/?scene=brookland`. In `study/scenes/<name>/config.json`, `sites` names the lots and designs, `views` the viewpoints and `story` the filmed shots. A mistyped address gets the closest real ones. Tried on two new blocks: attached rowhouses (Petworth) and detached houses (Brookland). Not tried on a diagonal avenue, a waterfront or downtown. To add a button for a new block, edit the `#place` group in `study/index.html`.

## What changed
- **Zoning:** no footprint crosses its lot line. `npm test` passes.
- **Detached houses:** real roof slopes, gables, dormers and turrets from the city's 2013 building survey; porches found beside bays and around corners.
- **Paving:** sidewalks, alleys and yards are read as brick, concrete, soil or grass from the March 2025 aerial photo. A shaded sidewalk is treated as the block's main material.
- **New buildings:** line up with their neighbors' real setback. The path leads to the actual front door.
- **Citywide map:** more brick and paint colors, clean curbs, and window glass without speckle.
- **Reflections:** captured over open road. They used to be captured inside a street tree, which tinted porches green.
- **Shared copies:** Save view and Export JSON use the page's own save prompt on claude.ai.

## Matching real houses
`tools/street_photos.py` finds Mapillary photos facing each house, flattens the fronts, and suggests wall and trim colors for `facades.json`. It has been tested only on pictures rendered from this model (17 houses, correct colors). It has **not** been run on real photos, because it needs a free Mapillary token. Set it on your own computer as `MAPILLARY_TOKEN`; do not put it in a file or a chat.

## Blender
```bash
SCENE=petworth python3 blk/exp.py plan
python3 bl/r.py out.png 1280 800 40 .5 petworth-plan randolph
```
Cameras: `randolph`, `midblock`, `petabove`, `shepherd` (Petworth); `newton`, `newabove` (Brookland).

## Illustration, not analysis
The Petworth and Brookland buildings are drawn by the zoning engine under the project's sixplex rule. Lots were picked by eye from the candidate list. "Empty" means no building in the city data, which can be out of date, and "not contributing" means not listed as such in that data. Nobody has checked ownership, trees, utilities or cost.
