# What we are making

Each statement is marked: **[Owner]** Andrew said it. **[Code]** read in the code on December 29, 2026, version `round-8`. **[Open]** not settled.

## Purpose
- **[Owner]** Show beautiful contemporary housing beside recognizable Washington buildings. Missing-middle homes among detached houses, and larger apartments among rowhouses, are central.
- **[Owner]** Easy for ordinary residents, with sophisticated tools for planning professionals. **[Code]** Simple is the first; Advanced is the second.
- **[Code]** An illustration, not zoning advice or a forecast. This is what the [README](../README.md) tells visitors.

The older [project overview](PROJECT_OVERVIEW.md) says the tool is for its owner's videos, and that public use and phones do not matter. The points above, given December 29, 2026, replace that.

## Design principles
All **[Owner]**, from the project instructions, December 29, 2026.
- Beauty, legibility, realism and ease of use come first.
- Distinctive contemporary Washington architecture, informed by the best housing in Copenhagen, Amsterdam, Paris, Vienna and Zurich.
- Interpret Washington's traditions through contemporary materials, proportions, forms and construction. Avoid historic imitation, generic American apartment blocks and cartoonish drawing.
- Keep the identity of existing neighborhoods while showing how they could change.
- Put the finest facade work on the showcase streets first.
- Judge from actual app renders, same camera and light. No AI-generated imagery.
- Andrew reviews architecture before it spreads across the city.

Earlier choices about particular fronts are in [DESIGN_DECISIONS.md](DESIGN_DECISIONS.md). **[Open]** Round 8's fronts are live, but their architecture needs creative revision. Which earlier choices still hold is for Andrew to say.

## How the map must behave
| Behavior | Simple | Advanced |
|---|---|---|
| Historic preservation **[Code]** | A visible switch, on at the start and after Reset | A choice, on at the start |
| Individual landmarks **[Code]** | Always stay | Stay in an area rezoning while "Stay" is chosen. Can be replaced with "Go", or when one lot is picked by hand, with a warning. **[Open]** |
| Contributing buildings **[Code]** | Stay while preservation is on | The same as landmarks |
| Mapped parks, reservations, medians and streets **[Code]** | Always clear | Always clear |
| Federal land with nothing built, in no park layer **[Code]** | Always clear | Can be rezoned |
| Scale **[Code]** | A ceiling: a larger scale never takes away a smaller building that works | Not applicable: zones are chosen directly |
| Before **[Code]** | Hold to see today, let go to return, same camera | The same |

Comparisons must be stable: the same choices give the same lots and homes, and a larger share or scale only adds lots. Streets, trees and nearby houses do not disappear because the map is slow. Main files: `site/simple/engine.js` (`stays`), `site/simple/simple.js`, `site/simple/land.json`, `site/app.js`.

## Planning assumptions
Kept where they are used, so they cannot drift: scales and lot sizes in `site/simple/table.js`; zones in `site/zoning.js`; ceilings and shares in [SIMPLE-2.md](../SIMPLE-2.md); protected land in [SIMPLE-3.md](../SIMPLE-3.md) and [SIMPLE-4.md](../SIMPLE-4.md); scenarios in [DESIGN_DECISIONS.md](DESIGN_DECISIONS.md). The rules were typed by an AI and have not been checked by a zoning professional.

## Roadmap
Status is in the issues. The order is:
1. [Round 9A](https://github.com/defrank1/dc-vision/issues/4): ten buildings, approved by Andrew on December 30 and 31, 2026. In the four worked examples from [Round 9.1](round-9/README.md).
2. [Round 9B](https://github.com/defrank1/dc-vision/issues/5): six neighborhood demonstrations of the chosen designs.
3. [Round 9C](https://github.com/defrank1/dc-vision/issues/6): citywide.
4. [Speed on an M1 Mac](https://github.com/defrank1/dc-vision/issues/7), before 9C ships.

Deferred **[Owner]**: a new public name, collaboration features, RFK and alley housing.

## Open questions
- Should Advanced protect a landmark that is picked on its own? Today it can be rezoned, with a warning, even when historic buildings are set to stay (`site/app.js`, `rezone`). The same is true of a joined site, read from the code and not run. The control's label does not say so.
- Should Advanced also keep clear the 289 unbuilt federal lots that Simple does?
- Which six neighborhoods for 9B? The project's description lists Chevy Chase, North Cleveland Park, Capitol Hill, Woodley Park, Dupont Circle and Wisconsin Avenue as showcases. Andrew to confirm that 9B means these.
- What license should the project's own code have? Until Andrew picks one, all rights are reserved.
- 67 District lots flagged as possible parks are undecided. See [SIMPLE-4.md](../SIMPLE-4.md).
- History from the earlier conversation is still to come from Andrew. Gaps here are gaps, not decisions.
