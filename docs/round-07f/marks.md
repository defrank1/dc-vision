# Street markings: how they are decided, stored and drawn

Everything is decided beforehand by `tools/marks_build.js` and shipped as one file, `site/street/marks.bin`. The browser (`site/street/marks.js`) only turns finished lines into triangles. Nothing is fetched from the city while someone uses the map.

## Making the file

```
node tools/marks_build.js RAW --records build/marks/records.json --aerial build/marks/aerial.json
node tools/marks_score.js build/marks/lines.json STRIPES.json RECORDS.json        checks it against DDOT's 2024 striping survey
node tools/marks_build.js RAW ... --survey STRIPES.json --out FILE                a comparison file. Refuses to write into site/
```

`RAW` holds `roads.json`, the city's 2023 pavement shapes with their descriptions. Records or aerial may be missing: then less is drawn.

**The striping survey is not used in the shipped file.** No terms of use were found for it. It is used in two ways: to score the result, and through the totals in `rates.json`, which say how often each kind of public record turned out to be right. No line, position or side comes from it.

## The steps

1. **Measure the street.** Every 3 m along a street record, a section is cast to the mapped pavement edges. Medians, junctions and roads passing overhead are found in the same map. Running medians give smooth curbs. Where a bridge covers the street, nothing is guessed.
2. **Aerial first.** Each line the 2025 aerial shows is drawn where it was seen. Faint lines that were accepted only because the street record or a clearer line agrees are a class of their own, "observed with the record", and are drawn only over the stretch where they were found. For these the aerial cannot tell single from double yellow: double is drawn on two-way streets above local class or where the record says so, else single. Red and green areas are drawn as worn color under the white paint, as blocks with gaps where less than 60% is covered. Between 60 and 75% the photo usually shows a full lane with cars on it.
3. **Records second, only where the aerial could not see.** If more than 55% of a block was readable and no line was found, none is drawn, whatever the record says. This is a cautious choice, not proof of absence: the aerial reading finds about half of the surveyed paint. A record alone has to say both what is there and where: equal lanes each way, parking known on both sides, lanes that fit the measured width.
4. **Rules last.** A rule may place a symbol inside a lane already known, hatch a buffer between two lines already seen, or choose a crossing's usual pattern. No line is drawn by rule alone.
5. One painted line is drawn once. Seen lines go first. Any part of a later line that runs on top of an earlier one of the same color is left out: closer than 0.45 m when both were seen in the first look, 0.8 m otherwise, 1.2 m for yellow.
6. Lines stop 1.9 m before a marked crossing and at junctions. Dashes keep their beat along a street, across record joins and tile edges.

Side-specific marks are left out where the side is not certain. Every omission is counted with its reason in `build/marks/report.json` and, by ward, in `coverage.csv`.

| Mark | Size |
|---|---|
| Double yellow | two 10 cm lines, 10 cm apart |
| Lane line | 10 cm wide, 3.05 m painted, 9.14 m open |
| Bike lane line | 12 cm. Parking edge and solid lane line 10 cm |
| Stop line | 46 cm deep, 1.9 m before the crossing |
| Crossing bars | 61 cm painted, 61 cm open, parallel to traffic |

## Crossings

The city's crosswalk shapes are used as they are, one pattern each, never a second crossing on top. About 3,500 of the 14,441 shapes cover a whole junction as one ring. 3,241 of those are taken apart into one crossing per street, so that bars run along each street's own traffic. The other 304 are drawn whole with one bar direction: most are small or do not fit any street record. A crossing that the aerial does not show is still drawn, because missing in one photo does not prove that it is gone. The pattern is the one seen in the aerial, else an undated city point, else plain bars.

## Checked against the survey

`build/marks/score.json` compares the shipped lines with DDOT's 2024 striping survey, which was not used to place them. "Right" is the share of drawn length within 0.5 m of a surveyed line of the same color. "Found" is the share of surveyed length that is drawn. A third of the streets, picked by their record number, is reported apart as held out. The survey itself has gaps, so "right" is a floor.

| Mark | Right, all | Right, held out | Right, faint lines only | Found, all | Found, held out |
|---|---|---|---|---|---|
| Center line | 84% | 85% | 82% | 61% | 60% |
| Broken lane line | 87% | 85% | 78% | 64% | 62% |
| Solid lane line | 80% | 80% | 69% |  |  |
| Bike lane line | 87% | 88% | 83% |  |  |
| Parking edge | 82% | 80% | 78% |  |  |
| All solid white |  |  |  | 57% | 57% |
| Stop line, within 3 m | 95% | | | 61% | |

## Where surveyed paint is lost

Measured on the two thirds of the streets used for tuning, never on the held-out third. Shares of the surveyed length, before and after the second pass:

| | Yellow solid | White solid | White broken |
|---|---|---|---|
| Drawn | 61% → 65% | 58% → 57% | 63% → 65% |
| The aerial found no line within 0.55 m | 17% | 25% | 15% |
| Seen elsewhere on the block, not at this place | 8% | 8 to 9% | 15 to 16% |
| Aerial has it in the other color | 4% | 2% | 1% |
| Dropped by a rule about where yellow belongs | 5.3% → 2.6% | | |
| Cut at junctions, crossings, width jumps | 4.1% → 2.0% | 5.7% → 3.0% | 4.5% → 1.6% |

"Before" is the first version's filters on the same new aerial file. On the older file the first version found 53, 51 and 50%. So most of the loss lies in what the aerial shows, not in the filters. (`aerial.md` reports 73 to 88% found for these classes. It leaves freeways out and allows 0.6 m. The rows here use all streets and 0.5 to 0.55 m, and also ask whether the line was seen at that very place.) A filter was loosened where most of what it dropped was real, and tightened where it was not:

- Loosened: yellow at the left edge of one-way streets (66 to 93% real), lines seen inside junction shapes or where the width check failed, dashes near a curb (83%), short yellow stubs near a signal (about 80%).
- Tightened: faint solid white lines near the curb, in the middle of wide roads, on freeways or placed by spacing alone (20 to 60% real); yellow on two-way streets where the 2022 check found none (21 to 51%).

**Lines are not carried on to every stop line.** Past the last place where a line was seen, the survey has it only this often: broken white 71% in the first 6 m, 62% to 12 m, 52% to 20 m; solid white 56%, 36%, 30%; yellow 43 to 56%, then 35% or less. So broken lines are carried on for at most 9 m and all others 6 m. Gaps between two seen stretches are closed up to 40 m for yellow and broken white (66 to 76% real) and up to 20 m for solid white (55%). Longer gaps stay open.

## One error and the rule that came from it

On Pennsylvania Avenue SE the first build drew a double yellow line along the bus lane: white paint beside red looks yellow in the aerial, and the rule then took that very line for the middle of the street. Now the middle comes from the measured curbs and the median, and a yellow line has to lie near it. Beside a red lane such a line is drawn white, elsewhere it is left out and counted. The same check removed 526 streaks citywide.

**A second general error, found by the lead on 4th Street SE.** The second look at the aerial added lines that overlapped the first look's. One double yellow became three stripes, and about 40 miles of dashed lane line were painted twice, which half filled the gaps. Now every line is checked against those already accepted on its street (step 5).

## Inside marks.bin

A `TPK1` pack (see `docs/PACKING.md`): one gzip JSON per map tile. Coordinates are centimeters from the tile's lower left corner, each point as the step from the one before.

| Key | Content |
|---|---|
| `D` | shared words: `src` sources, `why` reasons, `type` names used in `O` |
| `M` | `[evidence, source, date, side, confidence %, reason, segment]`. Evidence 0 observed, 1 recorded, 2 inferred, 3 observed with the record |
| `L` | lines: `[type, M index, start of the dash beat in cm, half width in cm or 0 for the usual, points, wear]` |
| `S` | symbols: `[kind, M index, x, y, direction in 1/1000 rad]` |
| `X` | crossings: `[index in the tile's own crosswalk list, pattern, bar axis, center, walking axis, center, half depth, M index]`. Pattern 0 bars, 1 ladder, 2 two lines, 3 brick, -1 not drawn |
| `Y` | crossings taken out of a shape that covers a whole junction: `[outline in dm, pattern, bar axis, center, walking axis, center, half depth, M index]`. The shape itself is then listed in `X` with -1 |
| `P` | parking lanes for future cars: `[side, width in dm, direction of travel, points in dm]`. Not drawn |
| `O` | what was left out, at the middle of its segment: `[x dm, y dm, segment, [[type, reason], ...]]` |

Line types: 1 double yellow, 2 single yellow, 3 broken yellow, 4 center turn lane, 5 broken white, 6 solid white, 7 bike lane, 8 buffer hatching, 9 parking edge, 10 stop line, 11 green, 12 red, 14 dotted, 15 double broken yellow, 16 double white, 17 green blocks, 18 red blocks (the last number of the entry is the painted share in percent).

## Drawing

One mesh per loaded tile, so one draw call per visible tile. A line is stored on its center. The shader widens it to at least one pixel and paints it at its true share of that pixel, so far lines grow faint and do not flicker. Bars and dashes are averaged the same way. The mesh is moved a little toward the eye in depth only, which keeps it clear of the road at every distance without changing where it appears. It uses the road's own light, shadow, haze and night.

While the layer is on, it takes over the map's crosswalk shapes and draws their pattern along the direction of travel. Switched off, it frees everything and puts those shapes back exactly.

`Marks.info()` gives counts. `Marks.debug(true)` colors marks by evidence (green observed, teal observed with the record, blue recorded, orange inferred), puts a pink dot where something was left out, and reads out source, date, side, confidence and reason under the pointer. It has no button.

## Not drawn, and why

- Words such as BUS ONLY, ONLY and STOP: the city's catalogued points hold no bus words, and the aerial reading does not report words.
- Red lanes on 14th Street NW and Pennsylvania Avenue SE: red is plainly there, but the aerial reading reports no area for those blocks.
- Bike marks and dotted lines through junctions.
- Advisory bike lanes (12th Street SE south of D) are drawn dashed because the bike record says so. Their dash length is the usual one, not measured.

## Found on the way: planting that depended on the route

Round 7E chose the planting along the curb from the ages of the houses already drawn, so the same strip could show grass or mulch depending on how someone got there. Round 7F uses every built lot in the 90 m cell. The picture is now the same after any route. Some strips therefore look different from 7E.
