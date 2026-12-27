> Notes from the first prototype. Where they differ from `SIMPLE-2.md`, that file is right.

# Simple mode, working prototype

Built on a separate copy of Round 7F, December 26, 2026. **Not on the live map.** The live map is still Round 7F.

The page opens in Simple. **Advanced** (top right of the card) is the full 7F tool. Each mode keeps its own changes, selection, history and camera. Add `#advanced` to the address to open in Advanced.

## Files
| File | What it is |
|---|---|
| `site/simple/table.js` | **The one table to edit:** which forms each choice draws, lot sizes, shop rules, reasons |
| `site/simple/engine.js` | Works out buildings from lot records, in a background worker, for any lot in the city |
| `site/simple/simple.js` | The card, undo, counts and appendix |
| `site/simple/far.js`, `far.bin` | One plain box for each of 143,043 buildings, for the distance |
| `site/simple/transit.js`, `transit.json` | The supplied lookup, unchanged |
| `site/app.js`, `near.js` | The two modes over one map, and the smoother drag |
| `tools/trees_fix.py`, `tools/far_build.py` | Rebuild the tree file and the far city |

Run `far_build.py` again if `site/tiles` changes. The transit lookup must be rebuilt then too. The page turns Metro and Corridors off if the tile order no longer matches.

## How a lot is decided
1. Stays: landmarks and contributing buildings, parks and public sites, buildings standing on more than one lot, lots whose homes today are not on record, lots with no street frontage.
2. Stays: lots where today's zone already allows a higher floor area ratio than the chosen scale.
3. The first form in the table that fits the lot is designed with 7F's own rules (`zoning.js`). The biggest is never sought.
4. Stays: no added homes, less floor area, or, for apartment and mixed-use forms, a building with over 60% of the new floor area.
5. The share is taken from the lots left, in the supplied fixed order.

Added beyond the brief: step 2, and the shared-building rule (over 15% of the outline and 15 sq m on another lot).

## Form audit: one narrow, one ordinary, one large lot
| | Narrow: 4621 8th St NW, 20 x 92 ft | Ordinary: 4518 9th St NW, 50 x 100 ft | Large: 916 Taylor St NW, 17,934 sq ft |
|---|---|---|---|
| Small | RF-1, 2 homes, 3 floors | RF-1, 4 homes, 3 floors | R-1A, 2 homes, 3 floors |
| Moderate | FOUR, 4 homes, 3 floors | SIX, 6 homes, 3 floors | RA-1, 20 homes, 3 floors |
| Medium | RA-2, 4 homes, 4 floors | RA-3, 19 homes, 5 floors | RA-3, 69 homes, 5 floors |
| Large | Stays, too small | RA-4, 22 homes, 6 floors | RA-5, 123 homes, 8 floors |
| Neighborhood Center | MU-3B, 3 homes, 4 floors | MU-4, 12 homes, 4 floors | MU-4, 43 homes, 4 floors |
| Urban Center | Stays, too small | MU-5B, 18 homes, 6 floors | MU-7B, 77 homes, 6 floors |
| Regional Center | Stays, too small | Stays, too small | MU-9B, 133 homes, 9 floors |

- **Shared drawing:** Small, Moderate and narrow Medium use the same small-building kit. On a 20 ft lot, Small and Moderate look the same from the street. Only the number of homes differs. Larger Medium, Large and all mixed-use forms share the big-building kit.
- **What scales:** floors, footprint, window bays, yards, shopfronts, setback top floors on the biggest lots.
- **What fails:** blank side walls above lower neighbors, loud colors, repeated bays, flat slabs on narrow lots. No garden-apartment look of its own for RA-1.

## Trees in the road
45,817 of 540,545 trunks stood inside the 2023 base map's road polygons.
| | Surveyed street trees | Estimated trees |
|---|---|---|
| Moved just behind the curb, crown still over the street | 21,561 | 17,862 |
| Removed | 97 | 6,226 |
| Kept, on an island or median | 26 | 45 |

Every change is in `docs/simple/trees-moved.csv.gz`. The surveyed positions are the uncertain ones: three in four were within about 1.1 m of the curb. Trees in parking lots and alleys were not touched.
