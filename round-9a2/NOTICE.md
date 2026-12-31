# Street detail at Dupont Circle, Tenleytown, Chevy Chase, Cleveland Park, Woodley Park and Capitol Hill: credits, licenses and what is guessed

The street furniture models and sign faces, and the placement at Dupont Circle, come from **Open DC** by Greg Miller and the Open DC contributors,
https://github.com/gregmiller00/open-dc, version `ed1f61492e53fe05d2596feede4a43b06fafedb8`. Thank you.

## Code, models and sign drawings: MIT License
Copyright (c) 2026 Open DC contributors

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

Changed by us: models are baked into one file, signals show one fixed moment, bus stop flags use Open DC's drawing of the Metrobus flag with our routes, heights are set to our flat ground.

## Placement data
**Dupont Circle and 215 Bikeshare rows inside Open DC's area.** The squares `sq/395_137` to `sq/397_138` hold placement taken from Open DC's data files, and other squares in the middle of the city hold its measured Bikeshare rows. Open DC offers those files under the
[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). These files are offered under the same license and are kept apart from the rest of the map's data.
They contain information from OpenStreetMap (© OpenStreetMap contributors, ODbL), the District of Columbia (DC Office of the Chief Technology Officer and
District Department of Transportation, CC BY 4.0 where stated) and the Washington Metropolitan Area Transit Authority.

**The rest of the city.** The other squares are made straight from the District's records, asked for on 30 and 31 December 2026: street lights, traffic poles,
traffic cabinets, bicycle racks, bus stops, parking meters, hydrants, trees, street centerlines, addresses, Metro entrances, Bikeshare stations and planimetrics (DC GIS, CC BY 4.0 where stated), and
the sign inventory and bus shelters (no license found, see below). Apart from the Bikeshare rows and the Metro entrances Open DC had measured, only its code is used there. Routes at each stop were read on 31 December 2026 from Metro's public route pages.

**Road paint.** Drawn by us, by hand at three places and by color everywhere else, from the District's 2025 aerial photo. No Open DC paint is used.

## To settle before anything here is public
- **Capital Bikeshare.** The name is written in plain letters; the logo is not used. The bikes keep their red.
- **Metro.** **The bus stop flags show Metrobus's real design and logo**, which Andrew asked for on 31 December 2026 for the development version. We hold no license for them, and noncommercial use is not one. This must be settled before release, or the flags switched off. The design is only in the built data files, not in this repository. Station posts carry Metro's M, as Andrew asked on 31 December 2026 (`Detail.show('metro', false)` takes the entrances away).
- **Sign inventory, shelters and litter cans.** No license was found for these District records.
- Each group can be left out on its own: `Detail.show('flags', false)`, and the same for `signs`, `shelters`, `bins`, `hydrants`, `barriers`, `sheds`, `metro`, `bikeshare`.

## How far to trust each thing
| Thing | Dupont Circle and 17th Street | The rest of the city |
|---|---|---|
| Road markings | 17th Street, Massachusetts to New Hampshire: read by us off the 2025 aerial photo, to about 0.2 m. Q, R and New Hampshire: our measured markings, plus missing lines from the photo. Short pieces hidden by trees, cars or shade are carried on from what shows beside them. The artwork at 17th and R is simplified to plain stripes | Our measured markings, which already held about 3.4 km of red bus lane and 0.6 km of green. **More green bike paint, mostly at junctions, and a little more red are found by color in the photo** beside streets the District records as having them. What is in shade, under trees or under cars is missed, so many lanes show only in part. Red lanes are joined across gaps of up to 30 m. Out of 48 green patches checked by eye, 47 were paint; stray single patches were then dropped. Added by hand: a few lines, arrows and words at Tenleytown, and the bus and bike lanes of Pennsylvania Avenue SE between 7th and 8th. Chevy Chase, Cleveland Park and Woodley Park were compared with the photo around the main junction only, and matched |
| Posts in the bike lane buffers | DDOT records the lane as protected. **Each post's position is inferred** | None |
| Outdoor dining shelters | Outline from the map, roof color from the photo. **The rest of each shelter is a plain guess.** One stands where the map had each brick box | None |
| Street lamps | Mapped, by way of Open DC | Mapped |
| Signals | Mapped junctions; corners, poles and heads by Open DC's rules | **Poles mapped.** Which way each head faces, and pedestrian signals, by rule. Signals show one fixed moment and no real timing |
| Signs and street names | District sign inventory by way of Open DC; heights and grouping by rule | District sign inventory; heights and grouping by Open DC's rules. Names the inventory lacks are not added |
| Bus stops and routes | Mapped stops. Routes are Open DC's record and were not checked again | Mapped stops. Routes as listed by Metro on 31 December 2026, found for 2,439 of 2,741 stops; the others show the stop number only. Destinations are per route and direction, so a stop on a branch can show both ends |
| Metro entrances | Position and size by way of Open DC. Name posts and stairs partly guessed | 35 open-air entrances: position, size and direction read off the 2025 photo to about 0.5 m, or measured by Open DC. Entrances inside buildings and stations at ground level are not drawn. Oval canopies are drawn with the standard curved one. **Which escalator goes up, where the name post stands and which way lifts face are guesses.** Woodley Park's lift is under a tree, so it stands at the recorded point |
| Bikeshare stations | Mapped, by way of Open DC. **Which docks hold a bike is made up** | 215 rows as Open DC measured them, a few read by us, and **179 placed by rule** beside the recorded point. 29 had no clear room and are not drawn. **Which docks hold a bike is made up** |
| Hydrants | **Open DC's guesses** | Mapped |
| Racks, meters, cabinets | A mix of mapped and rule-placed items by Open DC | Mapped; racks spaced by rule |
| Bins and benches | A mix of mapped and rule-placed items by Open DC | None: no usable record |
| Road surface color | Artistic | Artistic |

At both places things move a little to stand clear of the roadway (Wisconsin: median 0.6 m, at most 6 m), and shelters and flags there slide up to about 1 m to clear a tree.

Left out because Open DC made them up for atmosphere: banners, birds, scaffolds, food trucks, cafe tables, road works, news boxes, planters, scooters.
