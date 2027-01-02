# Decisions

Newest first. One entry for each choice someone might otherwise reopen: date, who, why, and what would make us look again. Choices before December 27, 2026 are in [DESIGN_DECISIONS.md](DESIGN_DECISIONS.md) and the round notes; most have no date there.

| Date | Decision | Who | Why | Look again when |
|---|---|---|---|---|
| 2027-01-01 | Five house-sized Round 9.1 buildings are used across the city, stretched up to 20% in width. The five apartment ones stay at the examples | Andrew chose the stretch; the lead engineer kept the apartment ones back | At exact sizes they would barely show, and the apartment lots almost never occur. See [Round 9.6](round-9/README.md) | Streets look repetitive, M1 speed drops, or narrow-lot apartment designs exist |
| 2026-12-31 | New rowhouses fill their lots and touch, city-wide, by one rule | Andrew | Rows look like DC rows. He saw four blocks drawn with it. Counts stay the engine's. See [Round 9.4](round-9/ROWHOUSES.md) | A block looks wrong, or lots may be redrawn |
| 2026-12-31 | Rowhouse-style sixplexes: nine styles, three more bricks and nine paints, to mix and match | Andrew | He chose each from drawings. Metal and terracotta keep flat roofs. See [Round 9.3](round-9/ROWHOUSES.md) | They are used beyond the two examples |
| 2026-12-31 | The public street detail includes Metro's flag and M, the sign inventory, shelters and litter cans | Andrew | He weighed that no license was found for some of them. See [licenses](DATA_AND_LICENSES.md) | An owner objects, or a license is found |
| 2026-12-31 | The ten Round 9.1 buildings appear first only at the four example places | Coordinator and lead engineer, within Andrew's request to release work as it is ready | Each was approved on that exact lot and has not been tried on others. See [Round 9.1](round-9/README.md) | They have been tried on other lot sizes and Andrew has reviewed them there |
| 2026-12-29 | Work goes issue, branch, draft pull request, independent review, preview, Andrew's approval, release | Andrew | To run development in plain English without risking the live site | It slows small fixes more than it catches |
| 2026-12-29 | `deploy.yml` stays as it is; new checks sit in a separate file that cannot publish | Lead engineer | It works, and a mistake in it could take the site down | The two files start repeating each other |
| 2026-12-29 | Previews are a marked download or local copy for now | Lead engineer | GitHub Pages gives this repository one site, and that is the live one. A second address needs a second public repository, which is Andrew's call | Andrew wants a link to share |
| 2026-12-29 | The project is called DC Vision in its documents. The public page keeps "Rezone DC" | Andrew | Renaming the public site is a separate choice | Andrew takes up the name |
| 2026-12-29 | No architecture candidate from Round 9A is approved, and none is named here | Andrew; keeping names out: lead engineer | This repository is public | Andrew chooses |
| 2026-12-28 | Round 8 fronts and four worked examples went live | Andrew merged [pull request 2](https://github.com/defrank1/dc-vision/pull/2) | See [Round 8](round-8/README.md) | Round 9 designs are chosen |
| 2026-12-27 | Transit lists rebuilt from licensed open data | See [SIMPLE-5.md](../SIMPLE-5.md) | The old source stated no license | WMATA lines change |
| 2026-12-27 | Slow drawing lowers only the 3D resolution, never streets or trees | See [SIMPLE-5.md](../SIMPLE-5.md) | The old fallback made them disappear | A valid M1 result misses the target |
| 2026-12-27 | One public-land rule for both modes | See [SIMPLE-4.md](../SIMPLE-4.md) | Advanced could build on parks | The District's layers change |
| 2026-12-27 | Scale is a ceiling | See [SIMPLE-2.md](../SIMPLE-2.md) | A larger scale used to lose smaller buildings that fit | Totals look wrong to a planner |
| 2027-01-01 | Only the new buildings on the live map: the ten designs, their adaptable versions and the rowhouse fronts. No earlier front is drawn for a proposed building | Andrew, in the project thread | They replace the Round 8 and earlier fronts, which he had set aside | He wants an earlier front back |
