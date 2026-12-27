# Round 7F, part E: street paint read from the 2025 aerial
Tool: `tools/marks_aerial.py` (fetch, read, write). Result: `build/marks/aerial.json`, not shipped, 8 MB. Source: DC's Ortho_2025, flown March 27 2025, 8 cm pixels, DC open data. The photo is only measured. No imagery is kept in the repo or the site.
**Coverage.** Whole city at full resolution, no sampling: 1,723 squares of 320 m (5.7 GB, 4 requests at a time), 14,544 street segments, 14,441 mapped crosswalks. 138 segments have no answer (no mapped roadway, no photo, or too short).

## How it works
1. Each street is straightened into a strip along its record line. Only mapped road surface nearest to that line counts. Mapped crosswalks are masked out.
2. A stripe is a narrow ridge lighter, or yellower, than the pavement on BOTH sides. Everything is a ratio, so open shade works too, with less certainty.
3. The path that holds its offset best is followed, then the next, and so on. It may drift slowly, so curves and tapers are kept.
4. Runs of paint decide solid or dashed. Lane dashes are 3 m of paint every 12.2 m.
5. Left out: anything within 0.9 m of the curb (curb tops look like paint), glints on rows of parked cars, streetcar rails, very wide or very faint streaks.

## Fields
`seg[id]`: `center`, `lines`, `green`, `red`, `usable` as in the contract, plus
- `len` metres; `curb` [left, right] mapped edges of the roadway from xy, for checking offsets
- line: `at` [from, to] metres along xy; `run` metres of paint actually found; `path` [[along, off]...] when the line drifts, **use it instead of `off`**; `solid` stretches of a dashed line that are solid (turn lanes at a junction); `beat` [repeat, dash length]; `edge` metres to the nearest curb; `sure` 0 to 1; `shade` 1 = judged only in shade, so colour is weak
- `as`: **a guess from position alone**: lane, bike, park, center, edge. `park:1` on a bike line means it may also be the parking edge. Trust the line, settle the role with the records
- `redAt`, `greenAt`: [[from off, to off, share of length]...]
- `center.seen` under 0.2 is usually a short yellow stub at a junction (480 streets). Don't draw it down the whole block
`x["tile|index"]`: `kind` ladder, bars, lines, brick or **null = could not tell**. `rect` [x, y, length, width, degrees, slant] of the painted area; `bars` [spacing, bar width]; `arms` when one polygon covers several arms of a junction, each with its own answer and `seg`.
**"none" is never given.** In two hand checks only 11 of 36 "no paint" answers were right (pale concrete, shade, worn paint), so an empty-looking crossing is null. Hidden or unclear is not absent.

## Accuracy
Judge of all hand samples: Claude (worker E), from crops, before seeing the detector's answer. No person has checked them. "?" = could not be judged.

**A. Fresh sample, 64 busier streets (classes 14, 16, 17), judged after the line rules were frozen.** The parking and lane roles were adjusted once afterwards (2.75 m from the curb instead of 3.1), so those two rows are not fully blind.
| | present, found | present, missed | absent, reported | absent, right | ? |
|---|---|---|---|---|---|
| yellow centerline | 39 | 4 | 1 | 12 | 8 |
| white lane line | 31 | 2 | 3 | 22 | 6 |
| bike lane line | 12 | 2 | 1 | 45 | 4 |
| parking edge | 12 | 1 | 5 | 38 | 8 |

**B. First sample, 128 streets (72 busier, 56 local).** Used to find faults, so its numbers flatter the result.
| | present, found | present, missed | absent, reported | absent, right | ? |
|---|---|---|---|---|---|
| yellow centerline | 45 | 6 | 1 | 65 | 11 |
| white lane line | 28 | 1 | 9 | 79 | 11 |
| bike lane line | 16 | 4 | 3 | 93 | 12 |
| parking edge | 28 | 6 | 2 | 78 | 14 |

Most "reported but absent" white rows are real paint given the wrong role, such as a parking edge called a lane line.

**C. First look against the paint survey DDOT made from Nov 2024 to Mar 2025.** Used for checking only. Nothing from it is in the output. Thresholds were set on half of the segments, these numbers are the other half (freeways left out; 3,689 surveyed segments, 7,810 lines).
- 87% of our lines lie within 0.6 m of a surveyed line: lanes 87%, bike 87%, parking edges 88%, yellow centers 88%. In a look at 14 unmatched lines, 9 were real paint that the survey does not have there, so true precision is probably near 95%. That is an estimate from a small look
- Offset difference: median 0.12 m, 90% under 0.34 m. Colour agrees on 98%
- Share of surveyed length found: double yellow 76%, solid white 63%, dashed white 56%, short white dots 33%, single yellow 30%, dashed yellow 5%. Some of the gap is long surveyed lines whose offset we could only interpolate

**D. Crosswalks.** Sample 1: 108 mapped crosswalks, random. Of 95 with bars, 86 were read as bars or ladder and 9 as unclear. 13 had other paint, none, or could not be judged; one brick crossing was called a ladder. Later samples of 100 and 50 were drawn by answer: brick 14 of 14 right; "lines" right in 21 of 24, seven of them with brick between the lines; ladder or bars had stripes in all 68. Rules were adjusted after the first two samples.
Ladder against bars is weaker: about half of the 20 "bars" also have edge lines. The DC norm is the ladder, so ladder is the safer default.

**E. Red and green.** Red: 59 segments. Where a bus lane is recorded all 4 looked at were right. Without a record 23 are reported, about 17 of them real (Pennsylvania Avenue SE, 11th Street NW), the rest trucks, trees or shade. Green: 23 segments only, and much real green is missed. It is good for confirming, not for finding.

## Second look, with the road record
The first look finds paint blind. The second accepts weaker stripes, but only where something points to the place: a line already found that stops short (`by:'line'`), the recorded lanes, parking and bike lanes laid out between the measured curbs (`by:'record'`), or one lane width from a found line (`by:'spacing'`). It ran on 7,663 streets chosen as worth it (a line found, more than two lanes, a bike or bus lane, a double yellow, or not a local street), one-way and divided streets included. First-look lines and crosswalks are unchanged.

**New fields**
- line `how:'joint'` with `by`. Label these "observed with the record", not plain "observed". Lines without `how` are the blind ones
- joint lines cover part of a street: draw only `at` [from, to] metres along xy, and use `path` when it is there. Here `seen` is just the share of the street length that `at` covers. `w` is null unless copied from the line it continues
- `center.how:'joint'` on 500 streets that had no center before. Its `kind` is always yellow1, meaning single or double is not known
- `redAreas`, `greenAreas`: [[from m, to m, left, right, share painted]...], metres along xy and metres right of xy. Share under about 0.75 means blocks with gaps, not a solid fill. Use these. `redAt` and `greenAt` are the older whole-street summary and less reliable

**Result:** 6,696 joint lines: 2,924 lane, 1,670 bike, 1,526 yellow center, 576 parking edge. Together they span 418 km.

**Checked on the half of the survey not used for tuning** (freeways out, within 0.6 m). This check follows the true shape of each surveyed line. Section C above interpolated long lines and so understated both precision and recall; the figures here replace it.
| | first look: lines, right | joint: lines, right | joint, by length |
|---|---|---|---|
| yellow center | 2,206, 94% | 676, 93% | 92% |
| lane line | 3,242, 94% | 1,212, 87% | 84% |
| bike line | 1,294, 90% | 788, 89% | 88% |
| parking edge | 938, 93% | 243, 88% | 85% |
| all | 7,807, 93% | 2,919, 89% | 86% |

| share of surveyed length found | first look | with joint |
|---|---|---|
| double yellow | 81% | 88% |
| solid white | 66% | 74% |
| dashed white | 63% | 73% |
| short white dots | 33% | 49% |
| single yellow | 36% | 42% |
| dashed yellow | 5% | 15% |
| all | 64% | 73% |

- Joint lines are less certain than first-look lines. Every class passes 87% by count, lane lines only just (87.4%; solid ones alone 86.9%), and three of the four are a little below it by length
- Dashed bike lines (79%) and dashed parking edges (85%) missed the target on the checking half and were removed. That choice used the checking half, so those two rows are very slightly favourable
- **Control test**, same rules at offsets where no line is expected. False means under 20% of the line lies on surveyed paint. Lane 0.2% of positions tried, bike 4%, yellow center 32%. So lane evidence stands on its own, bike evidence partly, and **a yellow center by record leans heavily on the record**: the photo confirms a stripe there, less so its colour. In the survey 251 of 260 of them are yellow. This test was run just before the two dashed classes were removed

**Red and green areas:** red 94 areas on 61 streets, green 132 on 113 streets. I looked at 18 streets of each after the last rule change and saw no area on bare road, but this was a look, not a blind count. Parked cars inside a red lane are bridged. A curved lane can get a box that is slightly off or cut short. Green is given only where a bike lane is recorded. Faded paint and deep shade are missed, so no area does not mean no paint.

**Not done:** dotted lines through junctions. Some are picked up as continuations, but there was no separate search.

## Where it fails
- Pale concrete: white paint has little contrast. Deep shade downtown: about half of the paint is found, against 72% on sunlit asphalt, and yellow often reads as white
- `usable` (median 0.90) counts open shade as readable, so it is optimistic there
- Dotted lines shorter than about 1 m (bike lanes across driveways), worn single yellow, paint within 0.9 m of a curb, hatching, arrows and symbols are not reported
- Blurred areas around the White House and some federal sites
- Overhead wires and streetcar rails missing from the track record can pass for a thin white line. Bridges: only the top level is seen
- Unmapped crosswalks were not searched for
- Double yellow lies 0.24 m from the record line at the median but up to 1.5 m at the 90th percentile. Use the measured offset, not the record line
