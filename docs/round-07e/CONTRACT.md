# Round 7E: how the four parts fit together

Goal: any ordinary DC street gets the layers that made 12th Street SE convincing, by rule. No address-specific exceptions for test views. Everything is off with `Stage.set('street', false)`, and then the map is exactly Round 7D.

Looks (`Stage.mode`): `base` 7B/7C, `scale` 7D citywide, `show` 7D with showcases, **`street` 7E citywide with showcases off**, `full` 7E plus showcases.

## Coordinates and units
Metres. "Plan" = [x east, y north] in scene coordinates (same as `t.lots[k].ring`, which already includes the tile offset). **`t.b[i].r`, `t.b[i].s` are tile-local: add `t.gx, t.gy`.** World = (x, height, -y). `X.origin()` + plan = EPSG:26985. Ground is flat at 0; roads .055, mapped sidewalks .16.

A frontage has an outward unit vector `f` (building to street) and `a = [-f[1], f[0]]` (along; same handedness as `garden()` in show/build.js, so x along a, y up, z along f is right-handed). `o` = plan point on the MAIN WALL plane at u = 0, v = 0. u runs along `a`, v outward along `f`.

## Part A: `Front.read(t, i, X) -> rec | null` (site/street/front.js)
Pure and deterministic, runs in Node too (the audit uses the same code). Called lazily; cache on `t`. `Front.site(s, X)` gives the same record for a proposal's new building (s from `rezone.sites`).
```
rec = { t, i, lot,            // tile, building index, lot index in t.lots
  id,                         // stable integer from ssl|address: the ONLY source of randomness for B and C
  kind,                       // 'row' | 'porchrow' | 'semi' | 'detached' | 'flat' (small apartment or multi) | 'apartment' | 'shop' | 'other'
  o:[x,y], f:[x,y], a:[x,y],
  w0,w1,                      // main wall extent in u
  L0,L1,                      // lot extent in u at the front line
  yr, h, eave, floors, base,  // base = height of the first floor above ground (stoop height)
  porch: null|{u0,u1,v},      // existing porch footprint, v = how far out from the main wall
  bay:   null|{u0,u1,v},      // measured projecting bay
  vWall,                      // v of the most forward solid wall
  vLot,                       // v of the front lot line
  walk: null|{v0,v1,skew,pave,basis}, // mapped sidewalk at the door: inner and outer edge, slope per metre of u; pave 'brick'|'concrete'|'asphalt'
  curb: v|null, verge: null|{v0,v1},  // planting strip or tree boxes between walk and curb
  door: {u,w}, path: null|{u,w,v0,v1}, // path centre, width, from the foot of the steps to the walk
  sides:[left,right] each {k:'party'|'shared'|'open'|'street'|'alley'|'drive', gap}, // left = low u. shared = garden edge shared with a neighbour's garden
  slope: null|metres,         // measured rise from walk to wall, if known
  allow:{ steps,rail,path,garden,hedge,fence,wall,gate,planting },   // booleans: what safely fits AND suits this kind of place
  no:{ fence:'reason', ... }, // why something is off
  hood,                       // neighbourhood flavour key used by B and C to pick from different kits
  facts:{ door:'inferred', walk:'measured', ... } }   // measured | documented | inferred
```
`Front.why(t,i)` returns a reason string when read() is null. `Front.debug` draws the overlay.

## Part B: garden and street (site/street/yard.js)
- `Yard.own(rec, B, L, k)` private parts of this lot: path, steps' landing, soil or grass, own front fence, gate, hedge, shrubs. Vanishes when the lot is rezoned.
- `Yard.shared(rec, side, B, L, k)` the edge between two lots (called once, by the lower-id lot). Stays unless both lots are gone.
- `Yard.street(t, cell, B, L, k)` things in public space inside one 90 m cell: curbs, tree boxes, lead walk edges, lamps. Never vanishes.
- Citywide paving type goes in near.js `ground()` (B owns that function and `gmat`), behind a uniform that is 0 when 7E is off.
## Part C: the building (site/street/facade.js)
- `Facade.build(rec, B, L, k)` generator; draws the WHOLE existing building (front, sides, back, roof) at least as true to its measured shape as Kit.house or the depth layer does now. Steps, stoop, porch and rails are C's; the path from the foot of the steps outward is B's. The foot is at `rec.path.v0`.
- Entrances and ground floors of proposals in buildings.js (C owns buildings.js). B owns proposal yards (`Yard.site(s, rec, B, L, k)`), D calls it.
## Buffers and helpers
`k = { K: ShowKit, lod: 0|1|2, low: bool, X }`. B is a `ShowKit.Kit.buffer()`-style solid buffer (p,c,u,z,i,n), L a `ShowKit.G.leafBuf()`. Write plan coordinates RELATIVE to `k.o` (a cell origin) as (x, y, -north). Pens: `ShowKit.H.edge` / `pen`. Material numbers are `ShowKit.H.M`. Builders never create meshes, textures or materials.
lod 0 = under about 45 m, 1 = to about 110 m, 2 = beyond that, cheap but same silhouette and colours so nothing pops.
## Part D: life cycle (site/street/street.js)
Chooses, schedules, merges per 90 m cell, owns meshes, ranges and shared textures (one copy shared with the showcase). Uses `Stage.raise(t,i)` / `Stage.lower(t,i)` then `X.hideOld(t)`. Skips anything where `Stage.takes(t,i)` (showcase, landmarks). `sync()` hides private ranges of rezoned lots using `X.gone(t,i)`. D also owns depth.js and the rest of near.js.
## Files nobody else edits
A: street/front.js, tools for street data, audit. B: street/yard.js, near.js ground+gmat. C: street/facade.js, buildings.js, show/build.js parts H (B: parts G and garden helpers; additive changes only, showcase pictures must not change). D: street/street.js, depth.js, showcase.js resource sharing, near.js rest, tests/round7e. Lead: app.js, stage.js, index.html, compare.js, close-panel.js. Ask the lead (in your report) for anything else.
Never edit zoning.js or plans.js. The site folder must stay under 512 files (now 474): pack data.
