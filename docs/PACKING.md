# Packing map layers

The site has to stay at or under 512 files, which is the host's limit for one version. It now has 470 (Round 7D). Keep at least 40 free. `npm run check:files` counts them and fails below that margin.

## The rule for new data

**Never add one file per map tile.** The map has 100 tiles, so each such layer costs 100 files.

| Kind of data | How to store it | Files |
|---|---|---|
| Facts per tile (JSON) | Tile pack, described below | 10 per layer |
| Small citywide binary (under about 4 MB) | One `.bin` plus a `.json` index, as in `site/canopy` | 2 |
| Models of single buildings | One `.bin` per group of nearby models, not one per building | a few |
| Textures | A shared atlas | 1 or 2 |

## Tile packs

A pack covers a block of 8 x 8 tiles (12 km on a side; 4 x 4 before Round 7E) and is named `r_X_Y.bin`, where X and Y are the tile numbers divided by 8 and rounded down. Inside:

1. Four bytes, `TPK1`.
2. The header's length, as a 4-byte little-endian integer.
3. A JSON header: `{"layer","version","span","tiles":{"266_90":[offset,size],...}}`. Offsets count from the end of the header.
4. One gzip block per tile.

The browser fetches a pack the first time a tile in it loads, then unzips only that tile. A usual view touches two to four packs. If a pack fails to load, the map still works without that layer, warns once in the console, and tries again with the next tile.

```
python3 tools/pack.py pack   build/evidence site/evidence   # X_Y.json files -> packs, then verifies them
python3 tools/pack.py unpack site/evidence  build/evidence  # packs -> X_Y.json files, byte for byte
```

In the browser: `const get = Pack.layer('evidence', 8); await get(266, 90)`. In Node: `require('./tests/packs.js')('site/evidence')(266, 90)`.

## If more room is needed

`site/near` (100 JSON files) and `site/tiles` (100 JSON files) can move to the same format with one line changed in each loader. Each move frees 90 files. I left them alone in this pass because nothing needs the room yet.

`site/shape` and `site/photo` are binary. Shapes would need `Pack` to return raw bytes instead of JSON. Photos should stay separate, because the browser loads and decodes images by address.
