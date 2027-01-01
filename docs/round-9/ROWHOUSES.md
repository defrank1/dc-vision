# Round 9.3: rowhouses and sixplexes, two examples drawn by hand

| Example | Today | Drawn |
|---|---|---|
| `#example=32nd-street`, east side of the 5300 block of 32nd St NW | 7 houses, 7 homes | 4 sixplexes and 6 rowhouses, 30 homes |
| `#example=1st-street`, 415 and 417 1st St SE | 2 houses, 2 homes | 1 sixplex, 6 homes. Add `&finish=barn-red&roof=low1` |

## Keep visible
- **Lot lines on 32nd Street are redrawn for the illustration.** Six of the seven real lots are about 40 ft wide. The new ones are about 21 to 61 ft. The block is zoned R-1B, and current zoning may not allow this.
- 1st Street joins two lots and is in the Capitol Hill Historic District, so it would need historic review.
- Homes are counted from the drawing. **The zoning engine does not work these two out.** The Appendix says so and gives the drawing's figures, not the engine's.
- "Current zoning may not allow this" is in view on both cards, phone included, and on every saved picture.
- Concept drawings. Not checked against the building code, height limits or step-free access.

## How it works
- `site/designs/rowhouse.js` draws one front. `rowblock.js` holds the lots, the ten buildings on 32nd Street, and the finishes and roofs for 1st Street. Both load only when one of the two opens.
- `Examples.plan` holds what the map shows while one is open. `simpleMap.show` uses it in place of the engine's answer. It is empty at all other times.
- Mapped trees clear of the new buildings stay (`keep`, read by `near.js`), and the mark is taken off on the way out.
- 1st Street faces east, so it is shown in morning light. The visitor's own setting comes back, and `Look.held` keeps it when another setting is saved meanwhile. A light they pick themselves while there stays.

## Round 9.4: every new rowhouse
- `site/designs/lotfill.js` runs after the zoning engine. It takes the houses the engine counted on a lot in RF-1, RF-4, RF-5, R-3 or R-2, and lays them side by side across the front, touching the lot lines. Where that would be too narrow it puts them front and back. Where neither fits it returns nothing, and the earlier fronts stay.
- No house may cross its lot line by more than 16 cm (6 inches). On a slanted lot the row is drawn a little narrower and deeper, or a little further back, with the same floor area.
- A semi-detached house (R-2) holding one home is drawn at most about 40 ft wide, and deeper. About 410 lots still have a wider one (counted at Small). In the sample looked at, nearly all stand behind another house.
- It cannot change a count: a lot is left alone unless the homes laid out equal the engine's.
- `rowed()` in `site/app.js` asks for the files the first time such a lot is shown. Simple waits for them up to 8 seconds, so the earlier fronts do not flash by. If they never come, the earlier fronts stay.
- These houses share one larger material with the examples. Their windows show the same rooms. The rest of the examples' light is not used, because it is made for one building.
- Colors: seven families, chosen from the position on the street, so neighbors rarely share one.
- Combined lots, shops, courtyards and lots with a chosen style are not touched.

## Tests
`tests/round7f/proposals.test.js` draws these houses and their front yards on sampled lots: nothing stands before a door or covers the sidewalk, in its sample. A denser run on two downtown tiles (5,821 sites, with zones forced on lots that do not have them) still found 14 front yards over part of a mapped sidewalk, 9 of them with these houses and 5 with the earlier fronts. `tests/simple/lotfill.test.js` checks homes, floor area and lot lines on every rowhouse lot in the city. `tests/simple/lotfill.py` checks the page: Simple, Advanced, examples, a chosen style, and files that do not load.

`tests/simple/rowhouses.py` checks the counts, the caption, every finish, links, the way out, and what happens if the files do not arrive.

Not measured: speed on a real computer, phones, Safari and Firefox.
