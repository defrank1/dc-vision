# Landmarks, Round 7D

Inventory of public models: `landmarks.csv`. Runtime: `site/landmarks.js`, `site/landmarks/overrides.json`, `site/landmarks/capitol-osm.json`, `site/landmarks/monument-osm.json`. Rebuild the models with `tools/landmarks_osm.py` and `tools/monument_osm.py`.

## Why these buildings had office or house windows

Every building gets a front type number. The type is set offline in `survey/look.py`, stored in `site/shape/*.bin`, and can be replaced by a reviewed record in `site/evidence`. The shader then draws that type's windows on every wall.

| Building | Map id | Type | Cause |
|---|---|---|---|
| US Capitol | 266_90, 3647 | 1, government stone | A name rule sets type 1. The reviewed record repeats it. |
| Union Station | 266_91, 1168 | 1, government stone | Fell to the default for large undated buildings downtown. The reviewed record kept it. |
| RFK Stadium | 268_90, 616, 183, 340 | 8, brick school | The lot is recorded as vacant land. The size rule gives large undated buildings outside downtown type 8. |
| Fountains and memorials | 71 `low` entries and a few others in the list | 0 to 6 | No code read the city's outline class. Many also have a default height of 9 or 16 m, so a pool became a three-story building. |

The same trace found five outlines on the Capitol's northwest lawn, dated 2017, where the March 2025 photo shows no building.

## What was done

`overrides.json` lists 86 checked entries, each with its reason and evidence. Treatments are `stone` (windows removed), `low` (a low basin or platform whose height is illustrative) and `hide`. **This is a stopgap.** Delete an entry when a proper model takes over.

The layer edits the tile's mesh in place instead of using the `skin` hook. The hook cannot change color or height, and it needs a tile reload. Switching off restores the original bytes.

Already plain and left alone: Lincoln Memorial, Jefferson Memorial. The Supreme Court, Library of Congress, White House, Treasury and Kennedy Center keep their drawn windows, because they have real ones.

## RFK Stadium: which date?

The project states no single reference date. The ground photo was flown March 27, 2025, the newest outlines carry that date, and the photo shows the ring standing. The stadium is therefore shown, in plain concrete.

It no longer exists. Events DC reported structural demolition complete in its [May 2026 update](https://eventsdc.com/node/147191), with foundation work continuing. To show it gone, set `sites.rfk.state` to `cleared` in `overrides.json`. The aerial photo will still show the old bowl on the ground.

## The Capitol model

**Acquired data.** 19 OpenStreetMap building parts, data as of the `data_as_of` field in the file, each with its element id, version and date. © OpenStreetMap contributors, ODbL 1.0. The adapted file stays under ODbL.

- Scale and place: the parts' joint outline overlaps the city's outline by 97.8% (shared area over combined area). No manual shift or rotation.
- Left out: ground-level skylights, a 1 m terrace slab, and the east stairs, which the source records as solid 8 m blocks.

**Our own coarse drawing, not OpenStreetMap data.**

| Part | Basis |
|---|---|
| 36 dome columns | Count from the [Architect of the Capitol](https://aoc.gov/dome/by-the-numbers). Sizes estimated. |
| Porticoes | Positions from the measured outline. Counts of eight and ten from [SAH Archipedia](https://sah-archipedia.org/buildings/DC-01-CH01). |
| West center portico, ten columns | Uncertain. The source describes double columns flanking two single ones. Four pairs is a reading of that. |
| Rusticated base, pilasters, entablature, balustrade | Documented in the same source. Heights and spacing estimated. |
| Windows | Real in kind. Positions, sizes and number estimated. |
| Copper roof color | Taken from the March 2025 photo, then darkened by eye. |

**Loading.** The model loads within 2.6 km and is removed at 3.3 km. Triangles: 28,915 with the drawing, 2,323 beyond about 1.1 to 1.3 km and in Lighter quality.

## The Washington Monument

It replaces a straight 114 m block (map id 264_90, 90). 12 triangles, loaded with its tile and kept at any distance.

| Dimension | Value | Source |
|---|---|---|
| Height | 169.294 m | OpenStreetMap tag, way 766761337 |
| Cap height | 16.76 m | OpenStreetMap tag |
| Base width | 17.03 m | OpenStreetMap outline, mean of four sides. The Park Service gives [55 feet](https://home.nps.gov/wamo/faqs.htm), 16.8 m. |
| Width at top of shaft | 10.50 m | Computed from the cap height and its 17°24' face angle, given by [Wikipedia](https://en.wikipedia.org/wiki/Washington_Monument) |

The outline sat 0.68 m north of the city's outline. The March 2025 photo agrees with the city, so the model was moved onto it (0.08 m east, 0.68 m south). © OpenStreetMap contributors, ODbL 1.0; the adapted file stays under ODbL.

Not shown: the marble color change partway up, the windows and the aircraft lights. Seen from above there are two shadows: the map's own, and one printed in the aerial photo.

## Union Station front

No clean model was found. The arcade is our own drawing on the five measured runs of the south outline. The [National Register nomination](https://npgallery.nps.gov/NRHP/GetAsset/NRHP/80004523_text) gives three center arches, seven in each wing and one in each end pavilion, with sizes, and the center's six Ionic columns. The scan is hard to read in places. Capitals, statues, inscriptions and eagles are missing. Other sides are plain.

## Checks

- Layer off against the build before this work: no pixel differs. Nine cameras on the first complete version, four of them again on the final one.
- Five off-and-on cycles: geometry count unchanged.
- Rezone and undo at Union Station and the Capitol: picture identical afterward, no leftovers.
- Monument: layer off against master with the layer off, four cameras, no pixel differs. The old block is hidden and five off-and-on cycles leave the geometry count unchanged.
- `node tests/zoning.test.js` and `node tests/modules.test.js`: pass.

Not checked: real hardware speed, Safari, phones. Wikimedia Commons refused searches for STL files (rate limit), so that source is unsearched. NASA 3D was not searched.

## Special building classes still to do

Counts come from the tile data and from project copies of OpenStreetMap and city outline classes. They can miss or double count.

| Class | Count | Problem |
|---|---|---|
| Places of worship (type 6) | 833 | One arched-window pattern for all. 11 are named cathedral, basilica or shrine. |
| Embassies | 303 by assessment use | Drawn as houses or offices |
| Canopies | 581 of 1,133 | Open structures that can be drawn with walls and windows |
| Schools | 148 | One pattern |
| Small fountains and memorials under 3.5 m | about 140 | Drawn as small drums or boxes |
| Bleachers | about 78 of 224 | Can be drawn with windows |
| Parking garages (type 11) | 61 | One pattern |
| Libraries | 40 | One pattern |
| Museums and galleries over 300 m² | 29 | Window patterns stand in for blank walls and domes |
| Fire stations | 29 | No engine doors |
| Theaters | 29 | No marquees |
| Stations tagged in OpenStreetMap | 10 | No canopies or entrances |
| Stadiums and arenas | 9 | No seats, roofs or structure |

The White House and Kennedy Center have usable OpenStreetMap data and should fit the same loader.
