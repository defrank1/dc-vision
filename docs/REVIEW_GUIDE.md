# Guide for the independent reviewer

Please be direct. The owner wants errors and weak choices found, not a summary. State which claims you verified by running or reading code, and which are opinion.

## Questions, most important first
1. **Zoning accuracy.** Compare tables `Z` and `X`, `heightAct()`, `alley()` and the inclusionary zoning math in `core()` (`site/zoning.js`) with Title 11 DCMR, orders 25-08 and 25-06, and D.C. Code 6-601.05. Which numbers are wrong or outdated?
2. **Realistic scenarios.** Is `rezone()` in `site/app.js` a defensible way to show likely construction? What would be better with public data?
3. **Matching real houses.** What is the best legal and practical way to give roughly 100,000 rowhouses and houses their real color, material and window layout?
4. **Rendering strategy.** Is three.js for planning plus Blender for finals right, or would Unreal, a Blender-first workflow or something else be better for one person making videos?
5. **Scaling.** How should block-study quality reach any chosen block, then the city? What should be precomputed?
6. **Realism.** From `docs/images/render-*.png`, what most gives these away as computer images?
7. **Structure.** How would you merge the two `buildings.js` files and make the code maintainable without losing the no-build setup?
8. **Defects.** Can you find any that `KNOWN_LIMITATIONS.md` misses?

## Constraints to respect
- The owner makes videos and stills. Phones and public self-service do not matter.
- Street-level views matter most, and buildings must not be hidden by trees.
- Ordinary neighborhoods matter more than monuments.
- Prefer existing open datasets to hand-made models.
- Test big visual changes on sample areas before applying them citywide.
- Do not use Google imagery to derive models or colors.
- Courtyard blocks are parked.

## Suggested path, about an hour
1. Run both pages and `npm test`.
2. In the map, search `330 12th street se`, choose **Sixplexes**, then **Stand on street**.
3. In the block study, switch Today and Rezoned at each viewpoint.
4. Read `site/zoning.js`, then `rezone()` in `site/app.js`, then `study/houses.js`.
5. Compare `live-block-study.jpg` with the `render-*.png` images.

## If you cannot open the whole package
`site/tiles`, `site/near`, `site/photo` and `proto/near` are data and can be skipped. The smaller "source and docs" ZIP leaves them out.
