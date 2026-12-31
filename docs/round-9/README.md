# Round 9.1: ten buildings for the four worked examples

**What changed in the picture, not in the numbers.** `zoning.js`, `simple/engine.js`, `simple/table.js` and the protected land lists are untouched. The four examples give the same homes, floors and shop area as before. Andrew approved the ten designs on December 30 and 31, 2026.

## Where they appear
Only under Explore examples, each on the lot it was drawn for. The rest of the city keeps the Round 8 fronts, because these designs have not been tried on other lot sizes.

| Place | Buildings, first one first |
|---|---|
| 5435 32nd St NW | Garden villa, Carved house, Corner rooms |
| 1112 C St SE | Bronze bay, Folded front |
| 1625 Q St NW | The Shelf, Garden court |
| 4849 Wisconsin Ave NW | The Wave, Twin frontages, Metropolitan frame |

Links: `#example=chevy-chase&building=corner-rooms&material=2`. Without `building`, the first one opens, so older links still work. "Bronze bay" is called Cedar bay in the study files; its final materials are brick and dark bronze.

## How it works
- `site/designs/` holds the drawings. `examples.js` asks for them (about 80 KB compressed) when an example first opens. Until then nothing about them is loaded. If they do not arrive, the Round 8 front is drawn.
- `host.js` hands the engine's outline, height, floors and homes to a design, which draws a picture. Nothing goes back to the calculations.
- `materials.js` makes a larger building material, used only while an example is open. `rezone.useKit()` swaps it in and out.
- `probe.js` records what the glass reflects and how much sky each spot sees, once for each building. The matching rules in `look.js`, `near.js` and `show/build.js` are off (`v91 = 0`) whenever no such building is on view. Take these files from one version only.
- An opening or a switch finishes in two steps: the map's own work, then the light on the new building. `Examples.placing()` tells `probe.js` that the first is over. If the second waited for `Examples.busy()`, each would wait for the other. `Examples.waited` records both, and the test fails if either reaches its 30-second limit.
- The light is the map's usual daylight. The studies were also reviewed in late afternoon light, which the public page does not offer.

## Keep visible
- Drawings, not approved or permit-ready plans, and not checked against the building code.
- Drawn plans hold fewer homes than the calculation at Garden court (29 beside 31) and on Wisconsin Avenue (about 65 beside 69, with 7,500 sq ft of shops beside 13,012). The page says so. The plan figures are our estimates.
- On Wisconsin Avenue the bank's driveway is drawn as closed. That is an assumption, and the page says so.
- Not measured for this version: speed on a real computer, phones, Safari and Firefox.

## Tests
`tests/simple/examples.py` opens every building in every material and checks the numbers, links, the way out, and what happens if the files do not arrive.
