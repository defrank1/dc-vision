# Rezone DC · What to change next

**Decision before implementation, based on the supplied Round 3 archive.** The strongest argument against the current approach is visible in the ordinary houses. At several distances a different piece of code decides what the same house looks like. A survey roof can be correct while the algorithm downstairs puts the door in the bay. Better lighting would make that wrong door more convincing.

In image 02 the blocks read as distinct places. In 08 the narrow dark openings, sparse front yards and regularly repeated dirt on walls carry very little information about the street. In 09 and 10 the biggest differences are the stepped transitions from public to private space, light inside recesses and material scale. Those features survive a moving camera. A photographic billboard or a dramatic sky cannot solve these together.

I would build one record per frontage and let all levels of detail use it. Give that record a place for evidence, a place for inference, and a way to correct either. Keep one interactive city. The study remains a material and lighting reference. The ranking below reflects my judgment of visible impact for a neighborhood user, independent of implementation cost.

## 1 · Building fronts at scale (Q2)

**A lead specific to Washington.** [DC PropertyQuest](https://propertyquest.dc.gov/) explicitly names the Office of Tax and Revenue as its street photo source. Its FAQ allows reuse of information generally and identifies gaps. I could not establish the photo dates, a bulk feed, rights for photo derivatives, or coverage for these two streets. Ask OTR and the Office of Planning for an address or SSL keyed image index, years, photographer and rights, and permission for batch extraction and publication of derived attributes. Keep photos, dates and building identifiers separate. An old shot may describe a demolished building.

The safest starting set is project-owned photography with known permission, supplemented by individually cleared material. Look for historic corroboration in [HistoryQuest](https://planning.dc.gov/page/historyquest-dc), which lists original construction, architects and builders, and in [DC Public Library's collections](https://digdc.dclibrary.org/). Archive access alone confers no blanket license. A high-value next join is shared builder and date, which can link a row even when trees hide several fronts.

[Mapillary imagery](https://help.mapillary.com/hc/en-us/articles/115001770409-CC-BY-SA-license-for-open-data) carries attribution and share-alike conditions. [Mapillary’s metadata guidance](https://help.mapillary.com/hc/en-us/articles/115001777705-OpenStreetMap-compatibility) describes ODbL publication for derived metadata outside OSM. Check the applicable developer terms for automated processing, permitted retention and model use. Keep that dataset independently attributable and separate. A token is access, not publication clearance. I would exclude Google-derived modeling under [§3.2.3(c)](https://cloud.google.com/maps-platform/terms) and the [Map Tiles policies](https://developers.google.com/maps/documentation/tile/policies).

**Workflow.** Predict visible wall segments from the camera, street side, parcel and building outlines. Project a rectangle for each plane. Reject oblique, hidden or poorly registered fronts. Require either a confirmed address or agreement between independent views. Recover floor count, number of openings, entrance side and plane, porch, lintel, material and paint separately. Estimate color on diffuse, unobstructed regions. Render from attributes. Project photographs only for reviewed exceptions where rights allow it. Keep date and confidence per field and never propagate paint from a neighboring house as fact. Manual edits win.

**Accuracy.** The reported 17 synthetic matches are a round-trip test. I would make no prediction about real performance from that. For a first operational target, prioritize at least 95% correct parcel assignment among accepted records, even if fewer than half the properties qualify. For automatic high-confidence use, require a 95% lower confidence bound above 95% on independent blocks. Measure coverage too. Evaluate color only against calibrated photographs. A proposed median ΔE00 below 8 is a target, not a result.

## 2 · The row, then the house (Q5)

Use a hierarchy. Distinguish a straight front, projecting rectangular bay, angled bay and surveyed tower before assigning era. Give detected porch rows a separate construction family. Use year, widths, height, roof edges, setbacks, construction permits and neighboring profiles to distinguish Federal-scale straight fronts, late Victorian bays or turrets, porch-front rows, Colonial Revival, postwar rows and larger garden apartments. A tower needs roof evidence. Age alone cannot identify a style or architect. Keep glass as the default for modern commercial buildings when stronger evidence is missing.

On the supplied tiles, 319 18th Street NE has a front about 5 m across, a porch flag and a 1935 record. Near Eastern Market, 212 8th Street SE has a recessed strip about 1.9 m wide and an angled projection about 1.4 m deep. A narrow return can carry a window, while the inset can take an entrance. That is an inference about the geometry, not a verified door location. Align cornice profiles, masonry and window spacing across physically continuous houses, allowing later paint, replacement sash and door colors to vary. A whole street plus construction year is too coarse a grouping.

## 3 · Light and materials (Q6)

First, tune contact shadows at stoops, window reveals, porch undersides and the bases of buildings. Second, transfer the study's brick color and normal maps at their documented real-world repeat size, with correct mipmaps and roughness. Align brick courses across openings. Third, give glass a dark interior plus a reflection that depends on viewing angle. Keep the existing sun consistent with all cast shadows. Then add diffuse sky fill and distance haze. Grade highlights last. Avoid random noisy dirt across every vertical surface and broad bloom.

Aerial imagery already includes sun and trees. Keep it at long range. Near the camera, use robust roof-interior samples for color, exclude boundaries, foliage, shadow and extreme highlights, then apply a seamless roof material. Preserve visible rooftop equipment separately. Estimate illumination from neighboring clean roof patches. Never claim missing detail was measured. Consider temporal accumulation for stationary views, with a reset on movement or edits. A full-city path tracer is a poor first investment for an interactive product.

## 4 · The occupied edge of the street (Q8)

Build from the door out. First come landings, walks, side rails, garden boundaries, tree pits and front planting. Next use the city's lamp locations, curb cuts and parking restrictions, then parked cars with open spaces near crossings and hydrants. Add only a few people, bikes and waste bins last. Avoid making street props repeat at one spacing. Sample plausible positions with a fixed seed and reject overlaps.

Reuse the supplied study's street furniture and foliage where possible. [Kenney Car Kit](https://kenney.nl/assets/car-kit) is CC0 and suitable for distant parked cars. Its stylization would be conspicuous in a close-up. [Poly Haven assets](https://polyhaven.com/license) and [ambientCG](https://docs.ambientcg.com/license/) are CC0 options for matching surface materials. I found no verified comprehensive set of accurate DC-specific street furniture. No new external models are included.

## 5 · Terrain (Q7)

Use DC's [one-meter bare-earth terrain](https://catalog.data.gov/dataset/2024-lidar-hydro-enforced-digital-terrain-model), with checks for hydro enforcement at channels, bridges and road crossings. Avoid the surface model, which includes roofs. Resample onto shared-border tiles. Start at 4 m spacing and retain denser points along abrupt grade breaks. Confirm vertical units and datum before comparing to the survey. Roads and sidewalks should share grade samples and curb breaklines. Handle bridges and retaining walls explicitly.

Keep zoning calculations and the lot index in their existing planar coordinates. Raycast the rendered terrain for the picked XY, then query the existing lot polygon. Give a rigid building a single anchor near its entrance, extrude the plinth down to ground and step retaining walls. Attach props to sampled grade and cameras to local eye height. In a proposal, keep legal height calculations separate from visual grade. Check Meridian Hill, Rock Creek and Georgetown before a broad rollout.

## 6 · Missing roofs (Q4)

DC describes [the 2024 scene](https://catalog.data.gov/dataset/buildings-3d-scene-2024) as a lidar-derived multipatch with I3S and downloadable Collada. The service name mentions maximum height. Neither fact establishes pitched faces. A box can also be a multipatch. I did not inspect the multi-gigabyte meshes. Do not promise roof detail until a sample shows connected sloped faces and interior ridges on known gables.

Keep the 2.6 m / 22% discrepancy as a review flag. Compare matched footprint parts separately. First fit a single vertical offset, then score overlap, ridge location, residual heights, and whether the outline changed. Retain reliable wings. Reject a demolished building even if its replacement happens to have a similar height. For the remainder, fit robust roof planes to classified building returns from [DC's 2024 LAS](https://catalog.data.gov/dataset/2024-lidar-classified-las), intersect supported planes, clip to the footprint and compare against withheld points. Abstain on sparse or redacted data. Do not add turrets from a weak prior.

## 7 · Engine and transitions (Q1)

Keep the existing map, lot selection, proposal state, survey decoder and spatial indexing. Separate evidence, geometric decisions and rendering. Generate a shared facade profile once as a tile loads. The far shell renders block color and roof, the middle distance adds openings in a shader and the foreground adds physical reveals, steps and gardens. Use projected pixels with hysteresis, not a single citywide distance. Suggested initial thresholds are 35 and 130 screen pixels across the front with a 20% return margin. Keep the old mesh until its successor is ready. Use a short complementary screen-door transition on matched surfaces, with a single shadow caster.

Move toward a maintained Three.js release behind an adapter, starting with WebGL 2, and profile WebGPU on the same route. Do not port the whole study, fork the product, or rewrite all shaders at once. Remove duplicated facade decisions and runtime per-object work first. The report about the SF implementation comes from the handoff and [secondary reporting](https://runtimewire.com/article/ride-around-sf-claude-opus-scooter-game). I did not independently inspect its running renderer.

## 8 · Recognition test (Q11)

Freeze the camera before comparing alternatives. At 319 and 326 18th Street NE, 212 and 213 8th Street SE, 330 12th Street SE, Eastern Market at 225 7th Street SE, and the convention center at 801 Mount Vernon Place NW, use the midpoint of the main street edge. Place the eye 15 m outward at 1.65 m above street grade, facing the midpoint at 3.5 m height. Repeat 8 m to the right, same target, 42° vertical field, 1600 × 900. If a pose is obstructed, record a corrected pose once for both versions. At the Lincoln and Jefferson memorials include a 100 m axial approach facing the main entry and a 45° oblique view. Preserve a trees-on view and a diagnostic cutaway.

Use a dated, rights-cleared photograph with recorded lens and camera position for each scored view. Missing views are unscored. Independently score silhouette and relative heights (30), entrances and opening layout (25), material (15), color (10), porch, garden and street character (20). Have two people score in random order. Add a blind four-way block matching test using similar buildings. Report agreement, coverage, the worst block and separately flag wrong classes such as a windowed obelisk. Keep a second neighborhood out of tuning. A rendering compared with the prior rendering can only establish change.

## 9 · Runtime and budgets (Q9)

The workspace exposes no physical graphics device. Software Chromium can check drawing and controls. It cannot predict a Mac's frame rate. Proposed desktop targets are a 33 ms 95th percentile frame while moving at 1440 × 900, under 3 seconds to first usable local view on a warm cache, roughly 2 million visible triangles for the main pass, 300 draw calls and 384 MiB resident texture storage including mipmaps. Track shadow passes separately and allow higher quality while idle. Treat these as initial ceilings to revise after profiling, not hardware claims. Record browser, GPU, canvas size and pixel ratio, then replay the same 30-second approach, orbit, walk and rezone three times with cold and warm cache.

## 10 · Borrowed buildings (Q3)

Keep an asset registry with source, author, license for mesh and texture, coordinate license, date, orientation, footprint IDs, lot IDs, levels of detail and checksum. Hide the survey geometry only after its replacement loads and passes bounds, scale, grade and orientation checks. Keep original lot polygons and picking IDs. Suppress the asset on replacement and restore on undo. Split multi-lot models or revert unaffected lots to the survey when a partial replacement occurs. Keep a single shadow caster.

I could not inspect [the 41-model submission](https://github.com/alexwohlbruck/landmarks/pull/4) or [the related submission](https://github.com/benjamintd/open-landmarks/pull/17). CC0 versus CC BY and the provenance of the models remain unresolved. Leave both memorials as acknowledged placeholders until cleared. For schools, libraries, churches and Metro entrances, start with DC survey shells and checked public building records. Ask the building owner or design team for a reusable exterior model. Check individual model and texture licenses before adapting an asset. There is no verified citywide ready-made library in this review.

## 11 · Hosting (Q10)

Yes to a conventional static host for the next shared build, with HTTPS, immutable versioned tiles, compression, cache headers and same-origin data. Keep a local launch option. The supplied live site already contains 424 files before new additions. Pack adjacent records together, avoid one file per property, and keep user photos local. No deployment is necessary for this test.

[CesiumJS can clip a polygon](https://cesium.com/blog/2024/05/02/new-cesiumjs-tutorial-hide-regions-of-3d-tiles-or-terrain-with-clipping-polygons/). A photogrammetric mesh is useful for a separate aerial comparison. Cutting a parcel can also remove adjacent trees, ground and parts of neighboring roofs. Baked shadows remain. A new building and an old mesh will often disagree on lighting and grade. For a walkable zoning sandbox keep the editable city authoritative.

[Google's pricing table](https://developers.google.com/maps/billing-and-pricing/pricing) lists a 1,000-event free cap then USD 6 per 1,000 at the first paid tier for photorealistic 3D Tiles. Verify [billing units](https://developers.google.com/maps/documentation/tile/usage-and-billing), region and account terms before budgeting. A renderer license does not cover a data service. Keep attribution visible. Do not assume caching, derivation, bulk export or filming rights. Review the specific product and proposed distribution separately before recording. Own-source renders give the project more control.

## Evidence boundaries

I read the handoff and source, inspected all 11 pictures, sampled actual lot and building records and checked the linked sources except where identified as unavailable. Architectural grouping, rendering, measurement and rollout recommendations are engineering judgments. Numeric targets are proposed tests. No new photo observations, verified citywide accuracy rate, SF source inspection, landmark quality assessment or hardware measurements are implied.
