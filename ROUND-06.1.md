# Round 6.1

A maintenance pass on Round 6. No new architecture or rendering features. `site/zoning.js` is unchanged.

## 1. Commercial facades
- Round 6 gave every commercial building recorded as "Brick" in four classes one identical red. That rule is gone, and the varied Round 3 colors are back.
- **Material and finish are now separate** for every kind of building (`site/finish.js`). Material is what the city assessment says a wall is built of. Finish is the color drawn, and it carries a label: observed, reviewed, material tone, illustrative paint or estimated.
- The recorded material overrides a color only when both can't be true, such as red brick on a building recorded as stone. It then uses one of several tones of that material.
- The 15 landmark colors reviewed by hand are untouched.
- The panel states both facts for a selected building, for example "Construction: brick (city assessment). Color shown: a guessed paint color, not recorded."

The restored colors are still guesses. No source in the project records today's paint.

## 2. File count
- The 100 evidence files are now 10 area packs: 6.9 MB down to 1.6 MB, with contents identical byte for byte.
- The site has 440 files, leaving 72 free of the 512 limit.
- Only the packs near the view are loaded. `docs/PACKING.md` has the format and the rules for new layers.

## 3. Scenarios
- **Cause:** the zone you picked was stored only on the building it produced. A scenario that built nothing deleted the building, and your choice went with it.
- Choices now live in their own store (`site/plans.js`). Scenarios read them and never change them.
- **A change in behavior:** switching a scenario now updates every area you have rezoned. Before, only the selected area changed, so the totals could mix two scenarios.
- Undo no longer steps back through scenario switches, only through your zoning and design actions.
- Lots that keep new zoning without a new building are counted under "All your changes".
- `tests/scenarios.py` covers this with 17 checks. Round 6 fails 10 checks in the same script; this version passes all of them.

## Also fixed
**New in red** painted every detailed existing house near the viewer red, not only new buildings. The bug dates from Round 3. It now marks new buildings only.

## 4. Visual settings
A collapsed section at the bottom of the panel: paint variation (Minimal, Standard, Colorful), historical and assessment evidence (On, Off), detailed existing buildings, and a performance check. Standard and On are the defaults, and the settings return to them on reload. The old `?paint=` and `?records=0` addresses still work on a local copy.

"Evidence off" drops permits, matched story counts and recorded materials. Hand-reviewed landmark treatments stay.

## 5. Baseline
`docs/round-06.1/BASELINE.md` has ten cameras in five places.

## Tests
```
npm install
npm test                # zoning, finishes, zoning choices, packs and file count
npm run test:fronts     # generates every house front in the city, about two minutes
npm run test:browser    # scenarios, settings and the earlier browser checks
npm run check:files
```
