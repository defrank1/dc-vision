# Rebuilding the data

You do not need this to run or review the project. All outputs are included. The 1.6 GB of raw downloads is not.

```bash
pip install -r requirements.txt     # bpy is only for Blender and needs Python 3.13; drop that line otherwise
mkdir -p raw
```

## Citywide map
```bash
python3 pull.py bld foot lots zone pud landmark hd roads water comm resi condo addr
python3 pull2.py road2 walk strees
python3 bbox.py                 # building extents, used to match heights to footprints
python3 extras.py contrib       # contributing buildings
python3 prep.py                 # site/tiles, site/addr.json, site/city.json (overwrites them)
python3 ortho.py                # site/photo
python3 extras.py city          # adds Metro points and the L'Enfant boundary to city.json
python3 prep2.py                # site/near
python3 extras.py check         # compares with current city layers
```

## Block study
```bash
python3 cmp/lid.py              # raw/nd: laser heights, all 100 tiles
python3 blk/pull.py             # blk/raw.json
python3 blk/prep.py             # blk/p.pkl, blk/r.npz
python3 blk/enc.py              # study/block.json. Let it finish; piping to head truncates it
python3 blk/far.py              # study/far.json (needs raw/road2.json, raw/walk.json, proto/near)
python3 blk/cama.py             # blk/cama.json
python3 blk/roof.py             # adds wall materials and rooftop objects, fetches roof photos
```
Textures: run `python3 ../get.py <names>` inside `blk/tx/` for the ambientCG names in `DATA_AND_LICENSES.md`, then `python3 bake.py` inside `blk/`. The leaf and sky steps need manual attention.

Test shots: `python3 blk/v2.py w12 alley plant` (view names are in the file).

## Honest notes on reproducibility
- The full chain was **not** rerun end to end for this handoff. Scripts were run one at a time during the build.
- Three inputs were first fetched with commands that were never saved. `extras.py` was written for this handoff to replace them. Its Metro points and L'Enfant boundary match the live map, and the contributing-building count matches (17,766 of 126,809). The full contributing download was not repeated.
- `pull.py` was corrected to request four assessment fields that later steps need.
- City layers change, so a rebuild will differ from the included data.
- The script that made `sky.jpg` and `sky.bin` from the original sky file was not kept. `bl/sky.hdr` is the same sky, already turned so the sun is in the southwest.

## Experiments
- **Laser-detected trees**: copy `site/` to a new folder, then copy `proto/` over it. About 540,000 trees instead of 203,000. Set `self.TREE_MODE` to `full`, `cut`, `clear`, `small`, `street` or `winter` before load. Its `landmarks.js` adds hand-assembled landmarks, an approach the owner rejected.
- **Courtyard blocks**: copy `site/`, then copy `courtyard_v1/` over it.
- `cmp/nb.py` tested the city's 2013 survey shapes on ordinary neighborhoods.
