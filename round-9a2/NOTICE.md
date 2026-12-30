# Street detail around Dupont Circle: credits, licenses and what is guessed

The street furniture, sign faces and part of the markings come from **Open DC** by Greg Miller and the Open DC contributors,
https://github.com/gregmiller00/open-dc, version `ed1f61492e53fe05d2596feede4a43b06fafedb8`. Thank you.

## Code, models and sign drawings: MIT License
Copyright (c) 2026 Open DC contributors

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

Changed by us: models are baked into one file, signals show one fixed moment, bus stop flags are our own plain design, heights are set to our flat ground.

## Placement data: Open Database License 1.0
`src/street/detail/dupont.bin`, `dupont-signs.webp` and `dupont-bikes.png` are made from Open DC's data files, which Open DC offers under the
[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). These three files are offered under the same license. They are kept apart from the rest of the map's data.
They contain information from OpenStreetMap (© OpenStreetMap contributors, ODbL), the District of Columbia (DC Office of the Chief Technology Officer and
District Department of Transportation, CC BY 4.0 where stated) and the Washington Metropolitan Area Transit Authority.

## To settle before anything here is public
- **Metro.** Stop names, stop numbers and routes are shown. Metro's logo, lettering and flag design are not used. Metro's terms need reading again before release.
- **Sign inventory, shelters and litter cans.** No license was found for these District records.
- Each group can be left out on its own: `Detail.show('flags', false)`, and the same for `signs`, `shelters`, `bins`, `hydrants`, `barriers`.

## How far to trust each thing
| Thing | Rests on |
|---|---|
| Markings on 17th Street, P to just short of R | Read by us off the District's 2025 aerial photo, to about 0.2 m. Short hidden pieces are carried on from what shows beside them |
| Markings on the other bike lane streets (Q, R, New Hampshire, the rest of 17th) | Open DC's, partly measured on the same photo and partly by rule. Not checked by us |
| Markings everywhere else | Our own measured markings, unchanged |
| Flexible posts on 17th Street | DDOT records the lane as protected. **Each post's position is inferred**: the photo does not settle them |
| Street lamps | Mapped, from District records and OpenStreetMap by way of Open DC |
| Signals and pedestrian signals | Mapped junctions; corner, pole type and heads are worked out by Open DC's rules |
| Signs | District sign inventory by way of Open DC; heights and grouping by rule |
| Bus stops and routes | Mapped stops. Routes are Open DC's record of 2026 and were not checked again here |
| Hydrants | **Positions are Open DC's guesses**, not real hydrants |
| Racks, meters, bins, benches, cabinets | A mix of mapped and rule-placed items by Open DC |
| Road surface color | Artistic |

Left out because Open DC made them up for atmosphere: banners, birds, scaffolds, food trucks, cafe tables, road works, news boxes, planters, scooters.
