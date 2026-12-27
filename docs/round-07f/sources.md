# Round 7F: street marking sources, what they say and how far to trust them
Written Dec 26 2026 by worker A. Script: `tools/marks_records.py`. Every number below comes from downloaded features, not from a schema.

## 1. Used in records.json (all DC Open Data, CC BY 4.0)
Credit line: "District Department of Transportation, DC Open Data, CC BY 4.0". Host maps2.dcgis.dc.gov, coordinates EPSG:26985 in metres. Widths are published in feet and stored in metres.

| record | layer | features | catalogue date | used for |
|---|---|---|---|---|
| [Roadway Block](https://opendata.dc.gov/datasets/6fcba8618ae744949630da3ea12d90eb) | DCGIS_DATA/Transportation_WebMercator/MapServer/163 | 13,833 | 2026-12-19 | street segments, direction, lanes, widths, yellow flag, bus and bike codes |
| [Roadway SubBlock](https://opendata.dc.gov/datasets/df571ab7fea446e396bf2862d0ab6833) | DCGIS_DATA/Transportation_WebMercator/MapServer/162 | 34,964 | 2026-12-19 | service roads, ramps, changes inside a block |
| [Bicycle Lanes](https://opendata.dc.gov/datasets/482ed4051575418caaae182a35c23cd7) | DCGIS_DATA/Transportation_Bikes_Trails_WebMercator/MapServer/2 | 2,353 | 2026-10-05 | same record as Roadway SubBlock (same block keys): not an independent source |
| [Markings Condition Assessment - White Lines](https://opendata.dc.gov/datasets/b37484263435428c9e3307200d76f77a) | DCGIS_DATA/Transportation_Plans_Projects_Study_WebMercator/MapServer/1 | 13,462 | 2024-07-31 | 2022 paint condition, yellow and white, per block |
| [Pavement Marking](https://opendata.dc.gov/datasets/be2069c4988e47c3b51358ccc9980654) | DCGIS_DATA/Transportation_Traffic_Calming_WebMercator/MapServer/96 | 60,094 | 2023-03-16 | older inventory of marking points near intersections |
| [Parking Blockface](https://opendata.dc.gov/datasets/4329fa3d576f43ca9085a0e4a7ea6d10) | DCGIS_DATA/Transportation_Parking_WebMercator/MapServer/0 | 20,959 | 2026-12-25 | which side a single parking lane is on |
| [Streetcar Route](https://opendata.dc.gov/datasets/63032fe31e6247d891199af860cd5109) | DCGIS_DATA/Transportation_Rail_Bus_WebMercator/MapServer/113 | 2 | 2026-04-01 | two track lines |
| [Bike Lane Projects](https://opendata.dc.gov/datasets/8b8081e547ac47849d2bde6da6b54983) | DCGIS_DATA/Transportation_Bikes_Trails_WebMercator/MapServer/3 | 497 | 2026-12-26 | advisory lanes, second word on facility type |

The date is when the catalogue entry was last changed, not when a street was surveyed. No per-street edit date is published. TOPS Street Centerline (layer 5) returned the same 34,964 features and the same first records as Roadway SubBlock, and carries the same description: one source, not two. DdotAssets layer 0 (MARKINGDEATIL) and Traffic Calming layer 96 both hold 60,094 marking points; only layer 96 is in the catalogue, so that one is used.

## 2. Tested, not used in anything that ships
| record | finding |
|---|---|
| DDOT/Roadway_QAQC layers 0 and 1 (paint survey) | 46,157 lines with colour and pattern, 58,632 marking points, recorded Nov 13 2024 to Mar 2 2025. **No terms found**: copyrightText and description are empty on the service and on both layers, the metadata page holds only the title "Roadway_QAQC" and the purpose "Roadway QA/QC", and about 18 catalogue searches (striping, linear pavement markings, lane striping and others) found no entry. The [District data terms](https://dc.gov/node/939602) are limited to the Data Catalog. Used for checking only; kept in `stripes.json`, every entry flagged `survey-uncleared`. |
| DDOT/Signworks sign points | Not in the catalogue. Used once to check bus lane sides. |
| Signed Bike Routes (1,024) | Signs, not lanes. Left out. |
| Bike Lane Projects not completed (33 of 497) | Planned, in design or under construction. Left out. |
| Transportation layer 73 | Holds only 448 "Hidden Sidewalk" polygons under bridges. The marked crosswalks are in layer 83: 14,579 polygons described "Crosswalk", 4,869 of them captured Mar 27 2025. No polygon says which pattern is painted. The map tiles already hold 14,441 crosswalk polygons. |
| Priority Corridor Routes | Bus routes, not bus lanes. |
| Pavement condition index 2012 to 2014 | Surface wear, no paint. |

## 3. Fields of the road record (13,833 street blocks)
| field | filled | values | verdict |
|---|---|---|---|
| SUMMARYDIRECTION | 98.3% | BD: 11,281, OB: 1,222, IB: 1,098, ??: 231, empty: 1 | Good, see part 4 |
| TOTALTRAVELLANES | 100.0% | 2: 8,940, 1: 2,271, 4: 1,066, 3: 658, 5: 309, 6: 269 | Good for busy roads; 2 is a default on many local streets with no paint. 0 = unknown |
| TOTALPARKINGLANES | 100.0% | 2: 8,860, 0: 3,058, 1: 1,554, 3: 317, 4: 44 | A lane for parking, not a painted edge |
| TOTALCROSSSECTIONWIDTH | 100.0% | 32: 4,492, 34: 792, 24: 641, 41: 506, 30: 437, 36: 410 | 69% within 0.6 m and 87% within 1.2 m of the mapped roadway (2,976 blocks measured). 32 ft is the commonest value. Measure the roadway instead |
| TOTALRAISEDBUFFERS | 100.0% | 0: 12,773, 1: 816, 2: 161, 4: 43, 3: 17, 5: 16 | Mixes medians, islands and bike-lane curbs. Not a position |
| DOUBLEYELLOW_LINE | 26.9% | empty: 10,115, Yes: 3,718 | "Yes" is good evidence. Empty does not mean no line |
| BIKELANE_CONVENTIONAL | 7.6% | empty: 12,782, IB: 476, BD: 415, OB: 160 | Presence good, side code needs the rules in part 5 |
| BIKELANE_PROTECTED | 1.0% | empty: 13,700, BD: 71, IB: 46, OB: 16 | Under-recorded, see part 5 |
| BIKELANE_DUAL_PROTECTED | 1.1% | empty: 13,681, IB: 118, OB: 34 | Presence good |
| BIKELANE_BUFFERED | 1.3% | empty: 13,648, OB: 91, BD: 51, IB: 43 | Presence good |
| BIKELANE_CONTRAFLOW | 0.8% | empty: 13,722, IB: 65, OB: 46 | A property of a lane that another field names |
| BUSLANE_INBOUND | 0.6% | empty: 13,749, L1: 75, L2: 8, L3: 1 | Incomplete, see part 6 |
| BUSLANE_OUTBOUND | 0.5% | empty: 13,770, L1: 62, L2: 1 | Incomplete |
| TOTALTRAVELLANESREVERSIBLE | 100.0% | 0: 13,776, 2: 38, 1: 19 | Out of date on Connecticut Avenue NW |
| LEFTTURN_EXCLUSIVE | 0.0% | empty: 13,833 | Empty everywhere, as are all turn fields. No turn data |
| SECTIONFLAGS | 100.0% | SectionType_19 Not Defined, : 13,833 | One constant value, no content |

## 4. Which way inbound runs
**Outbound runs with the digitized line, inbound runs against it.** On a two-way street outbound traffic is therefore on the right of the line and inbound on the left. Proof:

1. The published value list of RPPDIRECTION says it in words: 1 is "Outbound (with centerline geometry)", 2 is "Inbound (against centerline geometry)".
2. One-way blocks, checked against surveyed stop bars, which belong at the end traffic runs to: 1,072 of 1,127 blocks agree (95.1%). In a first count by street name, 433 of 518 one-way streets had only agreeing blocks and 25 had only disagreeing ones; the rest were mixed.
3. Two-way blocks: 10,825 of 10,940 stop bars (98.9%) lie on the side this rule predicts.
4. By eye in the 2025 aerial: 21 one-way blocks drawn at random, 12 readable (arrows, stop bars, hump arrows), 12 of 12 agree.
5. By eye, 14 of the disagreeing blocks: in 5 the record is right and the stop bar belongs to something else, in 4 the record is wrong (New Jersey Avenue NW north of M, 13th Street NE south of Bryant, Hobart Place NW, 1st Place NW north of M), 5 could not be read. The direction record is therefore wrong on roughly 2% of one-way blocks.

## 5. Bike lanes
The side code is not a reliable side. It was compared with surveyed bike symbols that lie inside a lane.

| recorded | survey shows |
|---|---|
| buffered, one-way | survey: left of travel: 7, survey: right of travel: 30 |
| buffered, one-way with contraflow | survey: left of travel: 3 |
| buffered, one-way with contraflow coded both sides | survey shows lanes on both sides: 7 |
| buffered, two-way | survey agrees: IB left, OB right: 17, survey says the other side: 1 |
| buffered, two-way coded both sides | survey shows lanes on both sides: 29, survey shows one side only: 6 |
| conventional, one-way | survey: right of travel: 268, survey: left of travel: 8 |
| conventional, one-way coded both sides | survey shows one side only: 2, survey shows lanes on both sides: 1 |
| conventional, one-way with contraflow | survey: left of travel: 55 |
| conventional, one-way with contraflow coded both sides | survey shows lanes on both sides: 5 |
| conventional, two-way | survey says the other side: 12, survey agrees: IB left, OB right: 32 |
| conventional, two-way coded both sides | survey shows lanes on both sides: 290, survey shows one side only: 54 |
| dual_buffered, one-way | survey: left of travel: 4, survey: right of travel: 2 |
| dual_buffered, two-way | survey agrees: IB left, OB right: 8 |
| dual_protected, one-way | survey: left of travel: 39, survey: right of travel: 2 |
| dual_protected, two-way | survey agrees: IB left, OB right: 44, survey says the other side: 20 |
| protected, one-way | survey: left of travel: 17, survey: right of travel: 16 |
| protected, one-way with contraflow | survey: left of travel: 2, survey: right of travel: 1 |
| protected, one-way with contraflow coded both sides | survey shows one side only: 1, survey shows lanes on both sides: 2 |
| protected, two-way | survey says the other side: 2 |
| protected, two-way coded both sides | survey shows lanes on both sides: 41, survey shows one side only: 5 |
| side given in records.json, all | survey same side: 390, survey other side: 11 |
| no bike record, all | no symbols in a lane: 12,786, survey shows symbols in a lane: 269 |
| old bike symbol point, any | same side as survey: 89, other side than survey: 17 |

Rules kept only where at least 90% agreed: both sides when so recorded; plain lanes right of travel on one-way streets; two-way protected lanes left of travel on one-way streets; contraflow lanes left of travel; buffered lanes on two-way streets by their code. Result: 1,111 of 1,491 recorded segments have a side (129 of 173 km of street). The others are in `bike.u` with no side. Rules were chosen with the same survey they are scored on, so the scores are slightly kind.

Type: completed bike projects were matched to blocks by name and place (within 8 m). Blocks per project type and what the road record says there:

| project type and road record | blocks |
|---|---|
| advisory bike lane (dated): road record: buffered or plain lane | 15 |
| advisory bike lane (dated): road record: none | 6 |
| bike lane (dated): road record: buffered or plain lane | 61 |
| bike lane (dated): road record: none | 18 |
| bike lane (dated): road record: protected | 5 |
| bike lane (dated): road record: two-way | 6 |
| bike lane (no date): road record: buffered or plain lane | 716 |
| bike lane (no date): road record: none | 30 |
| bike lane (no date): road record: protected | 1 |
| bike lane (no date): road record: two-way | 1 |
| buffered bike lane (dated): road record: buffered or plain lane | 2 |
| climbing lane (dated): road record: buffered or plain lane | 12 |
| climbing lane (dated): road record: none | 1 |
| climbing lane (no date): road record: buffered or plain lane | 49 |
| climbing lane (no date): road record: none | 7 |
| contraflow bike lane (dated): road record: buffered or plain lane | 36 |
| contraflow bike lane (dated): road record: none | 10 |
| contraflow bike lane (dated): road record: protected | 1 |
| contraflow bike lane (no date): road record: buffered or plain lane | 48 |
| contraflow bike lane (no date): road record: none | 2 |
| contraflow bike lane (no date): road record: protected | 1 |
| existing bike lane (dated): road record: none | 5 |
| project not completed, left out | 33 |
| protected bike lane (dated): road record: buffered or plain lane | 135 |
| protected bike lane (dated): road record: none | 43 |
| protected bike lane (dated): road record: protected | 90 |
| protected bike lane (dated): road record: two-way | 15 |
| protected bike lane (no date): road record: buffered or plain lane | 34 |
| protected bike lane (no date): road record: none | 7 |
| protected bike lane (no date): road record: protected | 22 |
| protected contraflow bike lane (dated): road record: none | 1 |
| protected contraflow bike lane (dated): road record: protected | 1 |
| shared lane (dated): road record: none | 2 |
| two-way protected bike lane (dated): road record: buffered or plain lane | 22 |
| two-way protected bike lane (dated): road record: none | 46 |
| two-way protected bike lane (dated): road record: protected | 4 |
| two-way protected bike lane (dated): road record: two-way | 68 |
| two-way protected bike lane (no date): road record: buffered or plain lane | 9 |
| two-way protected bike lane (no date): road record: none | 9 |
| two-way protected bike lane (no date): road record: protected | 6 |
| two-way protected bike lane (no date): road record: two-way | 86 |

Many protected projects are still coded as plain or buffered lanes in the road record. No buffer width is published. Recorded lane width is a total for the street divided by the number of lanes.

## 6. Bus lanes
99 segments, 11.6 km of street. Codes: L1 curb lane, L2 beside the parking lane, L3 both. No hours are published. Signs reading "right lane buses and bikes only" lie beside a recorded lane in 85 of 104 cases. By eye on 8 streets, 13 recorded sides: 10 confirmed, 2 wrong (M Street SE now has a bikeway on one side; Columbia Road NW has a red centre turn lane, not a curb lane), 1 unreadable. Missing from the record although red in the aerial: Pennsylvania Avenue SE at 8th, 14th Street NW north of Irving. Absence of a record is not absence of a lane.

## 7. Parking
Both sides 9,224 segments, none 2,853, one side placed 123, one side but unknown which 1,503 (`parkn`), unknown 841. Of 20,959 block faces 18,009 were tied to a block; 2,906 carry a key no longer in the road record. Where the face is drawn off the centre line, 15,087 lie on the side its compass letter says and 120 on the other. Most blocks have faces on both sides whether or not parking is allowed, so they seldom settle the side. A legal parking lane is rarely a painted edge: see part 9.

## 8. Older marking points
60,094 points, no date and no active flag in the data. 59,642 tied to a segment. Positions are still useful: a surveyed stop bar was found at the same block end for 96.5% of old stop bar points, a crosswalk for 96.9%. **The crosswalk pattern is out of date**: points marked "standard" at Georgia and Upshur, Connecticut and Ordway and Rhode Island and 12th are ladders in the 2025 aerial. Bike symbols name the surveyed side in only 89 of 106 cases.

| type | points | without a segment |
|---|---|---|
| stopbar | 13,100 | 108 |
| crosswalk_standard | 11,674 | 80 |
| lane_divider | 9,562 | 55 |
| centerline | 8,501 | 25 |
| skip | 5,690 | 27 |
| crosswalk_ladder | 4,302 | 30 |
| parking_space | 1,376 | 19 |
| hatching | 1,102 | 18 |
| arrow_s | 1,018 | 19 |
| arrow_turn | 905 | 22 |
| bike | 737 | 1 |
| edge | 659 | 34 |
| puppy | 502 | 1 |
| word_left | 258 | 3 |
| arrow_turn_s | 252 | 6 |
| reversible | 197 | 0 |
| crosswalk_diagonal | 141 | 4 |
| unknown | 53 | 0 |
| twltl | 30 | 0 |
| rumble | 23 | 0 |
| arrow_merge | 6 | 0 |
| yield_line | 5 | 0 |
| arrow_wrong | 1 | 0 |

## 9. How often the records match the paint
Checked against the 2024/25 survey, DDOT streets, blocks of 40 m or more. These rates may be used to set rules; the survey itself may not be copied.

| check | case | yes | of | share |
|---|---|---|---|---|
| survey reached the block (any line or point), by class | collector | 1,852 | 1,861 | 99.5% |
| survey reached the block (any line or point), by class | freeway | 49 | 50 | 98.0% |
| survey reached the block (any line or point), by class | local | 6,453 | 6,858 | 94.1% |
| survey reached the block (any line or point), by class | minor arterial | 1,866 | 1,875 | 99.5% |
| survey reached the block (any line or point), by class | principal arterial | 1,017 | 1,018 | 99.9% |
| yellow line on at least 40% of the block: by direction, class, lanes | one-way, collector, 1 lanes | 32 | 314 | 10.2% |
| yellow line on at least 40% of the block: by direction, class, lanes | one-way, collector, 2 lanes | 11 | 51 | 21.6% |
| yellow line on at least 40% of the block: by direction, class, lanes | one-way, collector, 3 lanes | 2 | 23 | 8.7% |
| yellow line on at least 40% of the block: by direction, class, lanes | one-way, collector, 4+ lanes | 1 | 6 | 16.7% |
| yellow line on at least 40% of the block: by direction, class, lanes | one-way, freeway, 1 lanes | 2 | 2 | 100.0% |
| yellow line on at least 40% of the block: by direction, class, lanes | one-way, freeway, 2 lanes | 12 | 15 | 80.0% |
| yellow line on at least 40% of the block: by direction, class, lanes | one-way, freeway, 3 lanes | 15 | 16 | 93.8% |
| yellow line on at least 40% of the block: by direction, class, lanes | one-way, freeway, 4+ lanes | 6 | 7 | 85.7% |
| yellow line on at least 40% of the block: by direction, class, lanes | one-way, local, 1 lanes | 93 | 983 | 9.5% |
| yellow line on at least 40% of the block: by direction, class, lanes | one-way, local, 2 lanes | 11 | 86 | 12.8% |
| yellow line on at least 40% of the block: by direction, class, lanes | one-way, local, 3 lanes | 0 | 5 | 0.0% |
| yellow line on at least 40% of the block: by direction, class, lanes | one-way, local, 4+ lanes | 0 | 2 | 0.0% |
| yellow line on at least 40% of the block: by direction, class, lanes | one-way, minor arterial, 1 lanes | 8 | 151 | 5.3% |
| yellow line on at least 40% of the block: by direction, class, lanes | one-way, minor arterial, 2 lanes | 24 | 113 | 21.2% |
| yellow line on at least 40% of the block: by direction, class, lanes | one-way, minor arterial, 3 lanes | 17 | 57 | 29.8% |
| yellow line on at least 40% of the block: by direction, class, lanes | one-way, minor arterial, 4+ lanes | 4 | 18 | 22.2% |
| yellow line on at least 40% of the block: by direction, class, lanes | one-way, principal arterial, 1 lanes | 2 | 5 | 40.0% |
| yellow line on at least 40% of the block: by direction, class, lanes | one-way, principal arterial, 2 lanes | 4 | 41 | 9.8% |
| yellow line on at least 40% of the block: by direction, class, lanes | one-way, principal arterial, 3 lanes | 11 | 27 | 40.7% |
| yellow line on at least 40% of the block: by direction, class, lanes | one-way, principal arterial, 4+ lanes | 2 | 33 | 6.1% |
| yellow line on at least 40% of the block: by direction, class, lanes | two-way, collector, 1 lanes | 2 | 6 | 33.3% |
| yellow line on at least 40% of the block: by direction, class, lanes | two-way, collector, 2 lanes | 836 | 1,294 | 64.6% |
| yellow line on at least 40% of the block: by direction, class, lanes | two-way, collector, 3 lanes | 62 | 83 | 74.7% |
| yellow line on at least 40% of the block: by direction, class, lanes | two-way, collector, 4+ lanes | 52 | 73 | 71.2% |
| yellow line on at least 40% of the block: by direction, class, lanes | two-way, freeway, 2 lanes | 1 | 1 | 100.0% |
| yellow line on at least 40% of the block: by direction, class, lanes | two-way, freeway, 4+ lanes | 6 | 6 | 100.0% |
| yellow line on at least 40% of the block: by direction, class, lanes | two-way, local, 1 lanes | 0 | 374 | 0.0% |
| yellow line on at least 40% of the block: by direction, class, lanes | two-way, local, 2 lanes | 330 | 4,907 | 6.7% |
| yellow line on at least 40% of the block: by direction, class, lanes | two-way, local, 3 lanes | 17 | 42 | 40.5% |
| yellow line on at least 40% of the block: by direction, class, lanes | two-way, local, 4+ lanes | 14 | 18 | 77.8% |
| yellow line on at least 40% of the block: by direction, class, lanes | two-way, minor arterial, 1 lanes | 2 | 3 | 66.7% |
| yellow line on at least 40% of the block: by direction, class, lanes | two-way, minor arterial, 2 lanes | 680 | 776 | 87.6% |
| yellow line on at least 40% of the block: by direction, class, lanes | two-way, minor arterial, 3 lanes | 222 | 246 | 90.2% |
| yellow line on at least 40% of the block: by direction, class, lanes | two-way, minor arterial, 4+ lanes | 380 | 498 | 76.3% |
| yellow line on at least 40% of the block: by direction, class, lanes | two-way, principal arterial, 2 lanes | 94 | 99 | 94.9% |
| yellow line on at least 40% of the block: by direction, class, lanes | two-way, principal arterial, 3 lanes | 30 | 30 | 100.0% |
| yellow line on at least 40% of the block: by direction, class, lanes | two-way, principal arterial, 4+ lanes | 597 | 773 | 77.2% |
| white lane line (dashed) on at least 30% of the block, one-way | 1 lanes that way | 125 | 1,474 | 8.5% |
| white lane line (dashed) on at least 30% of the block, one-way | 2 lanes that way | 163 | 285 | 57.2% |
| white lane line (dashed) on at least 30% of the block, one-way | 3 lanes that way | 94 | 128 | 73.4% |
| white lane line (dashed) on at least 30% of the block, one-way | 4 lanes that way | 50 | 66 | 75.8% |
| stop bar at the end of a block that traffic runs toward | collector | 2,145 | 3,306 | 64.9% |
| stop bar at the end of a block that traffic runs toward | freeway | 19 | 54 | 35.2% |
| stop bar at the end of a block that traffic runs toward | local | 8,275 | 11,758 | 70.4% |
| stop bar at the end of a block that traffic runs toward | minor arterial | 1,930 | 3,385 | 57.0% |
| stop bar at the end of a block that traffic runs toward | principal arterial | 1,289 | 1,910 | 67.5% |
| crosswalk at a block end | collector | 2,697 | 3,700 | 72.9% |
| crosswalk at a block end | freeway | 18 | 94 | 19.1% |
| crosswalk at a block end | local | 9,466 | 12,834 | 73.8% |
| crosswalk at a block end | minor arterial | 2,680 | 3,724 | 72.0% |
| crosswalk at a block end | principal arterial | 1,401 | 2,016 | 69.5% |
| stop bar in the survey, by old DDOT point | no old point | 2,369 | 8,720 | 27.2% |
| stop bar in the survey, by old DDOT point | old stop bar point | 11,289 | 11,693 | 96.5% |
| crosswalk in the survey, by old DDOT point | no old point | 2,195 | 7,856 | 27.9% |
| crosswalk in the survey, by old DDOT point | old crosswalk point | 14,067 | 14,512 | 96.9% |
| stop bar at the end that traffic leaves (one-way) | collector | 43 | 394 | 10.9% |
| stop bar at the end that traffic leaves (one-way) | freeway | 5 | 40 | 12.5% |
| stop bar at the end that traffic leaves (one-way) | local | 135 | 1,076 | 12.5% |
| stop bar at the end that traffic leaves (one-way) | minor arterial | 36 | 339 | 10.6% |
| stop bar at the end that traffic leaves (one-way) | principal arterial | 17 | 106 | 16.0% |
| yellow line, two-way: by road record and 2022 condition | record says double yellow, no 2022 data | 600 | 706 | 85.0% |
| yellow line, two-way: by road record and 2022 condition | record says double yellow, not striped 2022 | 3 | 21 | 14.3% |
| yellow line, two-way: by road record and 2022 condition | record says double yellow, yellow rated 2022 | 2,175 | 2,315 | 94.0% |
| yellow line, two-way: by road record and 2022 condition | record silent, no 2022 data | 171 | 1,535 | 11.1% |
| yellow line, two-way: by road record and 2022 condition | record silent, not striped 2022 | 28 | 3,770 | 0.7% |
| yellow line, two-way: by road record and 2022 condition | record silent, yellow rated 2022 | 348 | 882 | 39.5% |
| yellow line, two-way, lanes >= 2 | all | 3,321 | 8,846 | 37.5% |
| where there is yellow on a two-way street, it is a double line | collector | 914 | 952 | 96.0% |
| where there is yellow on a two-way street, it is a double line | freeway | 1 | 7 | 14.3% |
| where there is yellow on a two-way street, it is a double line | local | 329 | 361 | 91.1% |
| where there is yellow on a two-way street, it is a double line | minor arterial | 1,063 | 1,284 | 82.8% |
| where there is yellow on a two-way street, it is a double line | principal arterial | 573 | 721 | 79.5% |
| where there is yellow on a two-way street, it is a double line | record says double yellow | 2,624 | 2,778 | 94.5% |
| where there is yellow on a two-way street, it is a double line | record silent | 256 | 547 | 46.8% |
| white lane line (dashed) on at least 30% of the block, two-way | 1 lanes that way | 541 | 14,634 | 3.7% |
| white lane line (dashed) on at least 30% of the block, two-way | 2 lanes that way | 1,507 | 2,237 | 67.4% |
| white lane line (dashed) on at least 30% of the block, two-way | 3 lanes that way | 492 | 654 | 75.2% |
| white lane line (dashed) on at least 30% of the block, two-way | 4 lanes that way | 135 | 167 | 80.8% |
| white solid line near the parking edge, no bike lane | collector | 158 | 1,873 | 8.4% |
| white solid line near the parking edge, no bike lane | local | 172 | 11,118 | 1.5% |
| white solid line near the parking edge, no bike lane | minor arterial | 291 | 983 | 29.6% |
| white solid line near the parking edge, no bike lane | principal arterial | 106 | 717 | 14.8% |
| white solid edge line, no parking recorded, no bike lane | collector | 45 | 357 | 12.6% |
| white solid edge line, no parking recorded, no bike lane | freeway | 54 | 90 | 60.0% |
| white solid edge line, no parking recorded, no bike lane | local | 41 | 542 | 7.6% |
| white solid edge line, no parking recorded, no bike lane | minor arterial | 210 | 787 | 26.7% |
| white solid edge line, no parking recorded, no bike lane | principal arterial | 315 | 923 | 34.1% |
| yellow line, two-way, by old DDOT centerline point | no old point | 452 | 4,343 | 10.4% |
| yellow line, two-way, by old DDOT centerline point | old centerline point | 2,869 | 4,503 | 63.7% |
| two-way: stop bar sits right of the line for traffic running with it, left for traffic against it | all | 10,825 | 10,940 | 98.9% |
| yellow within 0.6 m of the centre line | equal lanes each way | 1,771 | 2,450 | 72.3% |
| yellow within 0.6 m of the centre line | unequal lanes | 256 | 493 | 51.9% |
| white dashed line on at least 30% of the block | two-way, 2 lanes | 341 | 7,077 | 4.8% |
| one-way direction: all stop bars sit at the end the record says traffic runs to | contraflow or two-way bikeway | 69 | 84 | 82.1% |
| one-way direction: all stop bars sit at the end the record says traffic runs to | plain | 1,072 | 1,127 | 95.1% |

The survey reached 94% of local and over 98% of other DDOT blocks. It hardly covers military, federal and private roads.

## 10. The 18 test streets
Each read by eye in the 2025 aerial (Ortho_2025, flown Mar 27 2025) and compared with the road record; the survey was laid over as a check.

| id | expectation | paint seen in the aerial | what the records say | consequence |
|---|---|---|---|---|
| f1_lamont | holds | No lane paint seen; much of the block is under trees. Parked cars on both sides. | Two-way, two lanes, parking both sides, yellow "Not striped" in 2022. |  |
| f1_14th | holds | South of Irving: red curb bus lanes on both sides (red dashes on the east side near the junction), double yellow centre line, scattered white. North of Irving: red northbound bus lane on the east curb, protected bike lane on the west side, green bike box. Ladder crosswalks on all arms. The junction itself is pale concrete with worn paint. | South block: bus lane recorded on the west (inbound) curb only. North block: no bus lane recorded, although the aerial shows one. | Bus record incomplete at this junction. |
| f1_11th | holds | Bike lanes both sides beside parking, double yellow centre, ladder crosswalks. Euclid Street has stop bars but no centre line in view. | Conventional lanes both sides, double yellow. A protected lane is "under design" for this stretch: not to be drawn. |  |
| f2_15th | holds | Two-way protected bikeway on the west side with a yellow centre line, buffer and parked cars, then northbound lanes with white dashed lines. No yellow centre line for cars. Ladder crosswalks, bike crossing marks through the junction. | One-way north, three lanes, two-way protected lane left of travel. |  |
| f2_dupont | holds, but | Connecticut Avenue runs in an underpass; the surface has separate side roads. Six or more ladder crosswalks, stop bars. The through lanes below must not be drawn on the surface plaza. | One line for the avenue from N to R Street with six raised buffers; Q Street here is one-way east, one lane, no bike lane recorded on this short piece. | The centre line crosses the plaza over the underpass. Different road levels: omit the avenue here. |
| f2_q | holds | One-way east. Bike lane on the south side (right of travel) with symbols, parking both sides, white parking edge on the north side, no yellow. | One-way against the digitized line, lane right of travel, parking both sides. |  |
| f3_conn | corrected | Double yellow off the middle, dashed white lane lines, solid near the junction, stop bars, ladder crosswalks. No reversible-lane paint seen. | Record still says one lane each way plus two reversible lanes. The older marking points list six reversible-line points. | Reversible lanes are out of date in the record. Six lanes, yellow line about one lane off centre is not a safe rule: measure it. |
| f3_newark | holds, with a stub | No centre line along the block. Speed-hump arrows, a stop bar and a short yellow stub (about 8 m) at the east end near the signal, ladder crosswalk. | Two-way, yellow "Not striped" in 2022. | "Unmarked" streets can have a short yellow stub at a signal. |
| f4_georgia | holds | Double yellow, two lanes each way with dashed white (solid near the junction), stop bars, ladder crosswalks. Upshur Street east of Georgia has a buffered, separated bike lane on each side; green marks in the crossings. | Georgia two lanes each way, double yellow. Upshur from 9th to Georgia: protected lanes both sides, which matches. Upshur from Georgia to Kansas: no bike lane recorded. | The short Upshur piece west of Georgia has a bike symbol in the aerial and no record. |
| f4_hemlock | holds | No lane paint. Parked cars both sides. Stop bar and crosswalks only at the 13th Street / Alaska Avenue end. | Two-way, yellow "Not striped" in 2022. |  |
| f5_ri | holds | Avenue divided by a raised median, three lanes each way with dashed white, no yellow seen. 12th Street north of the avenue: double yellow, stop bar, hatched curb zone. Ladder crosswalks, hatching at the south-east corner. | Three lanes each way east of 12th, two each way plus parking to the west, raised median 2.4 m. |  |
| f6_hst | holds | Streetcar rails in both curbside travel lanes, double yellow centre, dashed white (solid near 13th), white line at the parking edge beside the rails, brick-coloured crosswalks edged in white, not ladders. | Two lanes each way, parking both sides, double yellow. Streetcar route line published separately. | Crosswalks here are the brick type. |
| f6_12th | corrected | South of D: dashed advisory bike lanes, one shared middle lane, solid white parking edges, speed-hump arrows, short yellow stub at D Street. North of D: fresh asphalt with a road crew on it on the flight day, so no paint at all. | One lane shared by both directions, bike lanes both sides; bike project list says advisory lane, completed Jan 2022. | No continuous yellow line. The aerial is no evidence of absence north of D Street. |
| f6_penn | holds, richer | Wide planted median. Each side: dashed white, a red curbside bus lane with BUS ONLY and right-turn arrows, a buffered protected bike lane at the curb. Green marks in the crossings. 8th Street has a double yellow and left-turn arrows. | Three lanes each way, protected bike lane both sides, median. No bus lane recorded. | The bus record misses a real red bus lane here. |
| f7_ecap | holds | Grass median with a turn pocket, three to four lanes each way, dashed white, left-turn arrows and ONLY words, ladder crosswalks. No yellow on East Capitol. Benning Road has short raised islands. | Four lanes each way west of Benning, 4 and 3 east; median 4.9 m. | The recorded median is much narrower than the grass strip in the aerial. |
| f7_minn | holds | Skewed junction. Minnesota Avenue: double yellow, lane lines, left-turn arrows. Benning Road: raised median on the west, islands on the east, dashed white. Streetcar rails were not made out here. Ladder crosswalks on every arm. | Minnesota two lanes north, three and two south, double yellow. Benning two each way. | Parking unknown for the north arm. |
| f8_mlk | corrected | No bus lane at this junction. Raised centre island with yellow hatching and yellow edge lines, turn arrows, dashed white, ladder crosswalks (worn on the west arm). Malcolm X west of the avenue: yellow line off centre. East: no yellow seen. | No bus lane recorded here. The nearest recorded one on this avenue is Cedar Drive to Pine Street SE, about 890 m north. | Use MLK Avenue between Eaton Road and Pomeroy Road SE for the bus-lane test: red lanes on both sides in the aerial. |
| f8_4th | corrected | From Chesapeake to Livingston Terrace: double yellow and groups of white cross bars across both lanes. South of Livingston: yellow for a short stretch, then pale concrete with no paint. Parking both sides. | Double yellow recorded for the whole length. | Yellow stops where the concrete starts. The record cannot show that. |


Every kind of facility asked for exists among the 18. The one replacement: for a bus lane on Martin Luther King Jr Avenue SE use Eaton Road to Pomeroy Road, not Malcolm X Avenue.
