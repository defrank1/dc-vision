# Round 7F: street markings, and new buildings that meet the ground

Built on Round 7E. `site/zoning.js` and `site/plans.js` are byte-for-byte the same as in Round 7E. This is the version on the live map from December 26, 2026.

## What it adds
| Part | What it does | File |
|---|---|---|
| Street markings | Center, lane, bike and parking lines, stop lines, arrows, crossings, a little red and green | `site/street/marks.js`, `site/street/marks.bin` (2.3 MB) |
| New buildings | Walks lead to the drawn door, shop awnings, doorways, forecourts, old steps and paths cleared | `site/street/front.js`, `site/street/yard.js`, `site/street/street.js` |
| Curb planting | The same after any route. In 7E it could change with the way you arrived | `site/street/street.js` |

One switch, **Street markings**, under **Up close** in the right-hand panel. There is no traffic. Parking lanes are stored for later cars.

## Where a line comes from
Measured from the District's aerial photo of March 27, 2025, with street records from DC Open Data deciding close calls. No picture is stored. Crossings are the 2023 base map's shapes. Rules only place symbols and hatching inside lanes already known.

**A bare street here does not mean a bare street outside.** About three fifths of surveyed paint is drawn. Roughly one line in seven could not be confirmed in the survey.

DDOT's own paint survey was used only to check the result. It states no terms, so none of it is in this folder. Totals from it did shape which records are trusted.

## See where a line came from
Add `#dev` to the end of the page address and reload. **Up close** then shows two checking boxes. Point at a line for its source, date, side, confidence and reason. Pink dots mark what was left out.

## Going back
See `ROLLBACK.txt`.

## Read next
- `docs/round-07f/TEST-RESULTS.md`
- `docs/round-07f/marks.md`: the rules, scores and known errors
- `docs/round-07f/sources.md` and `aerial.md`: every source and how far to trust it
- `docs/round-07f/coverage.csv`: by ward and type
- `docs/round-07f/CHANGED-FILES.txt`
