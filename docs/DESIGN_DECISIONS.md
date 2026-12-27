# Design decisions

"Owner" means the project owner asked for or approved it. "Builder" means the AI that wrote the code chose it.

## Policy modeling
| Decision | Who | Why |
|---|---|---|
| Three scenarios: all, aggressive realistic, moderate realistic | Owner | Separate theoretical capacity from likely construction |
| Aggressive rate from a D.C. Policy Center estimate (4,500 homes in ten years); moderate rate from Portland's inner neighborhoods | Builder | Closest published evidence found |
| Lots with most unused capacity build first; cutoffs of 35% and 20% of allowed floor area on larger sites | Builder | A rule of thumb standing in for a land-value test. **Not calibrated** |
| Historic buildings stay or go, separate from scenarios | Owner | Different policy question |
| One switch lifts the Height Act and zoning height together | Owner | Lifting only the federal law changes little |
| Sixplex rule: six homes, three stories, no setback, lot minimum or parking; 70% coverage | Owner's direction, details partly Builder | Follows local advocacy proposals |
| Fourplex rule: 1,400 sq ft minimum lot | Builder | From the D.C. Policy Center handbook |
| 930 sq ft per home by default | Builder | Median of 326 recent apartment buildings in city assessments |

## Architecture of new buildings
All designs are original. The owner reviewed several rounds of sketches.
- **Kept**: folded timber front in warm wood only; "the Shelf" with about 25% less relief, in oxide red, silvered and warm wood; twin gables; brick with corner rooms; modern DC rowhouse in many colors.
- **Rejected**: brick mixed with wood, white finish on the Shelf, broken-up massing, art-deco look, heavily projecting windows.
- **Alley buildings**: flat brick fronts, because real DC alley houses are typically flat-fronted. This replaced a bay-fronted trio the owner found wrong.
- **Courtyard blocks**: parked by the owner as a side project. The engine still contains the code.

## Visual approach
| Decision | Who | Why |
|---|---|---|
| Quality first, on one block, before going citywide | Owner | Test big changes before applying them everywhere |
| Use existing public datasets instead of hand-modeling landmarks | Owner | Ordinary neighborhoods matter more than monuments |
| "Cutaway" trees: a tree blocking the view disappears but its shadow stays | Owner chose cutaway; Builder removed the leftover trunk | Buildings must stay visible |
| Real aerial photo on roofs | Builder, after owner feedback | Plain white roofs looked fake |
| Blender for final images | Builder, proposed after the owner said output is video and stills | A path tracer gives far more realistic light than a browser |
| No Google imagery | Builder | Its terms bar deriving models and image analysis |

## Technical
- **No build step**: the first host serves static files only, and it keeps the project easy to open.
- **Lot-by-lot geometry instead of map tiles**: every number needs the true lot outline.
- **Fronts are generated from rules**, since no dataset describes them. This is the main source of unrealism.
- **Two copies of `buildings.js`**: the block study was isolated so experiments could not break the live map. They should be merged.
