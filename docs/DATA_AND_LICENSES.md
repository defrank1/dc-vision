# Data and licenses

Coordinates are EPSG:26985 (Maryland State Plane, meters) unless noted. City data was downloaded December 23, 2026.

## City of Washington, DC (opendata.dc.gov)
The assessment tables and 2025 aerial photo are published under CC BY 4.0. See "License check" at the end for every layer.

| Data | Used for |
|---|---|
| Tax lots, zoning, planned developments, landmarks, historic districts | Citywide lots and rules |
| Historical Data on DC Buildings | Contributing status |
| Building footprints and 3D building heights | Buildings |
| 2013 3D building survey | Roof heights and wings in the block study |
| 2024 laser height model (1 m) | Tree detection and height checks |
| 2023 planimetric base map | Streets, sidewalks, alleys, steps |
| Urban Forestry street trees; street lights | Trees, lamps |
| Residential, commercial and condo assessments | Floor area, age, wall and roof material |
| Address points | Search, homes per lot |
| 2025 aerial photo (March 2025) | Ground, roofs |

Zoning text: Title 11 DCMR, compilation dated October 1, 2025, plus Zoning Commission orders 25-08 and 25-06 (July 2026). Pending zones come from Commission notices.

## Other sources
| Source | License | Used in |
|---|---|---|
| ambientCG textures: Asphalt031, Bark012, Bricks076A, Concrete034, Granite002A, Grass004, Ground054, LeafSet002/003/010/029, PaintedWood006A, PavingStones070, Plaster001, RoofingTiles015A, WoodSiding008/009 | CC0 | `study/tex` |
| Poly Haven sky (4K HDRI). **The asset's name was not recorded** | CC0 | `study/tex/sky.*`, `bl/sky.hdr` |
| OpenStreetMap building parts | ODbL | `cmp/parts.json`, `proto/landmarks.json` only; the Capitol and Washington Monument in the live map come from OpenStreetMap too, see Round 7D below |
| three.js | MIT | both pages |
| clipper-lib | Boost | citywide map |
| n8ao | ISC | block study |
| postprocessing | Zlib | test dependency |
| Overpass font | loaded from Google Fonts | both pages |

The project's own code has no open license. Until the owner chooses one, all rights are reserved.

## Personal information
`site/addr.json` and the tiles hold addresses, tax lot numbers and property facts from public city records. No owner names or sale prices are included.
`blk/cama.json` is a raw assessment extract for about 200 lots around the study block. Sale prices and dates were removed for this handoff.


## Added in Round 7B/7C

All material pictures were downloaded free from Poly Haven (CC0) on December 24, 2026, reduced to 512 pixels and combined into `site/look/materials-color.webp` and `materials-relief.webp`. Sizes are the ones Poly Haven publishes, except where noted.

| Layer | Used for | Source | Authors | Real size |
|---|---|---|---|---|
| 0 | Red brick | Poly Haven, Brick Wall 10 | Dimitrios Savva | 1.9 m |
| 1 | Painted brick | Poly Haven, Brick Wall 13 | Rob Tuytel | 2.0 m |
| 2 | Limestone. Block joints were drawn on here | Poly Haven, White Plaster 02 | Rob Tuytel | set to 2.4 m |
| 3 | Architectural concrete | Poly Haven, Concrete Wall 008 | Dario Barresi, Charlotte Baglioni | 2.71 m |
| 4 | Precast and sidewalks | Poly Haven, Brushed Concrete 2 | Dario Barresi, Dimitrios Savva | 2.5 m |
| 5 | Stucco | Poly Haven, White Stucco 02 | Dimitrios Savva | 1.8 m |
| 6 | Metal cladding, color removed | Poly Haven, Blue Metal Plate | Rob Tuytel | 2.5 m |
| 7 | Terracotta | Poly Haven, Rectangular Facade Tiles 02 | Charlotte Baglioni | 2.1 m |
| 8 | Asphalt | Poly Haven, Asphalt 04 | Jenelle van Heerden, Sergej Majboroda | 4.04 m |
| 9 | Large-scale asphalt wear | Poly Haven, Aerial Asphalt 01 | Rob Tuytel | 30 m |
| 10 | Roof membrane | Poly Haven, White Plaster 02 | Rob Tuytel | set to 3 m |
| 11 | Gravel roof | Poly Haven, Gravel Floor 02 | Jenelle van Heerden, Dimitrios Savva | 2.0 m |
| 12 | Slate and shingle | Poly Haven, Grey Roof 01 | Rob Tuytel | 8.0 m |
| 13 | Metal roofing | Poly Haven, Box Profile Metal Sheet | Amal Kumar | 2.0 m |
| 14 | Clay tile | Poly Haven, Clay Roof Tiles 02 | Amal Kumar | 2.5 m |
| 15 | Lapped siding | ambientCG, WoodSiding009, already in the block study | ambientCG | set to 1.35 m |

**Roof colors, whole city** (`site/look/roofs.bin`): one measured color per building, from the 1 m city photo already in the project.

**Detailed roofs, eight test areas (removed in the live release)** (`site/look/roof-*.webp`): the District's 2025 orthophoto, `Ortho_2025` on imagery.dcgis.dc.gov. Published at 3 inches a pixel, flown March 27, 2025, reduced here to 15 cm. The service's copyright field credits the Office of the Chief Technology Officer. Its own item page states no license; DC Open Data's general terms are CC BY 4.0. Confirm the terms for this layer before publishing it.

## Round 7D showcase blocks

`site/show/color.webp` and `site/show/relief.webp` hold eight of the ambientCG and project-drawn surfaces listed above (`study/tex` a/b 1, 2, 3, 9, 10, 11, 15 and 6), reused under the same terms. `site/show/scenes.json` holds outlines, heights, tree and lamp records from DC open data (CC BY 4.0) and measurements read from two photos by Farragutful, Kingman Park DC row houses 11 and 12, 2018-12-26, CC BY-SA 4.0. No photo pixels are included. What is measured, observed, guessed or drawn is listed in `site/show/evidence.json`.


## Added in Round 7D

- **US Capitol and Washington Monument:** `site/landmarks/capitol-osm.json` and `monument-osm.json`. © OpenStreetMap contributors, ODbL 1.0. These two adapted files stay under ODbL. Element ids, versions and dates are inside. The page credits them under Up close.
- **Drawn by us, not OpenStreetMap:** the Capitol's columns, porticoes, windows, base and balustrade, and the Union Station front. Basis for each is in `docs/round-07d/landmarks.md`.
- **Showcase textures:** reuse the block study's CC0 materials, listed above.

## Round 7E
`site/street/street.bin` holds facts read from DC open data on December 25, 2026: the Roadway Block layer (DDOT), the 2025 aerial (paving color and lead paths only, no picture is stored) and the 2024 ground model (yard rise). DC open data, CC BY 4.0; confirm each layer's own terms before public release. Details in `docs/round-07e/data.md`. The street layer reuses the materials already credited for the showcase. Nothing was bought and no new photo was used.

## Round 7F
`site/street/marks.bin` holds line positions measured from the District's 2025 orthophoto (`Ortho_2025`, flown March 27, 2025) and facts from DDOT's Roadway Block, Roadway SubBlock, Bicycle Lanes, Markings Condition Assessment, Pavement Marking and Parking Blockface layers (DC Open Data, CC BY 4.0). No picture is stored. The orthophoto's own item page states no license, so confirm it before a wider public release. DDOT's paint survey (`Roadway_QAQC`) states no terms: it was used only for checking and nothing from it is included. The eight detailed test roofs of Round 7B are left out of this release for the same reason. Those roofs use the plain citywide finish.


## License check, December 27, 2026

Each layer below was checked against its own record on maps2.dcgis.dc.gov or the full Open Data DC catalog (opendata.dc.gov/data.json, 1,941 entries). Where notes above say a layer still needs confirming, this section replaces them.

| Source | License |
|---|---|
| Building Footprints; Buildings 3D; Buildings 3D 2013; Address Points; Points of Interest; Owner Polygons; Reservations; District Land; Federal Land; DC Parks; National Parks; the three assessment (CAMA) tables | CC BY 4.0 |
| Planimetrics 2023: roads, sidewalks, curbs, barriers, water, bridges, recreation | CC BY 4.0 |
| Zoning Boundaries 2016; Planned Unit Development; Historic Landmarks; Historic Districts; L'Enfant Plan; Historical Data on DC Buildings; Existing Land Use | CC BY 4.0 |
| Urban Forestry Street Trees; Street Lights; Roadway Block and SubBlock; Bicycle Lanes; Bike Lane Projects; Signed Bike Routes; Pavement Marking; Markings Condition Assessment; Parking Blockface; Streetcar Route | CC BY 4.0 |
| 2025 aerial photo (Ortho 2025) | CC BY 4.0. Earlier notes said it states no license. The layer's own record and the catalog both do |
| 2024 laser survey: surface, height and terrain models | CC0, public domain |
| Metro Stations Regional; Metro Bus Lines (WMATA, through Open Data DC) | CC BY 4.0 |

**Replaced.** `site/simple/transit.json` used to come from the "moveDC and WMATA Transit Priority Network" layer on the DC 2050 website. That layer states no license. It is now built by `tools/transit_build.py` from Metro Stations, Metro Bus Lines and Roadway Block. The street and route names in `tools/transit_lists.json` are this project's own list of what to offer. The site no longer calls them moveDC streets.

**Left out of the repository and its history**
- The old transit file, and a table of District lots based on the draft DC 2050 land use map. Neither source states a license.
- DDOT's paint survey and sign points. They were used only to check results and were never in the site.
- Credentials of any kind. The Mapillary token stays on the owner's Mac.

**What the licenses ask for.** CC BY 4.0: credit, a link to the license, and a note that the data was changed. The page has these under Appendix, Credits and licenses, and in Advanced under Where the data comes from. ODbL 1.0, © OpenStreetMap contributors: the two files in `site/landmarks`, the kind-of-front code in `site/shape` (partly chosen from OpenStreetMap building tags by `survey/look.py`), `cmp/parts.json`, `cmp/landmarks_named.json` and `proto/landmarks.json`. These stay open to reuse under ODbL, whatever license the owner picks for the code, and are credited on the page.

This is a reading of published terms, not legal advice.

## Added in Round 8

- **Union Station model:** `site/landmarks/unionstation-opendc.bin`, adapted from Open DC (https://github.com/gregmiller00/open-dc), commit 49e8492ac799594fed99fb0a373fc2fc0ccbdb74, MIT. The notice is in `site/landmarks/NOTICE-open-dc.txt` and linked from the page. Its shape follows District of Columbia footprints and heights (CC BY 4.0, changed). Open DC marks the license of the District laser heights it used as unconfirmed on its side; our own check of that survey is in "License check".
- **Fountain, statues and memorials (Round 9.5):** `site/landmarks/sites/`, baked by `tools/opendc/sites.mjs` from the code of Open DC (commit b80278a9c00426be0fd77b9c3b79a6ff2803ff49, MIT). None of Open DC's data files are used. Open DC's authors drew the plans and heights from District aerial photos and laser surveys (CC BY 4.0 where stated, changed), and the shapes from photos; no photo is included. The notice is `site/landmarks/NOTICE-open-dc.txt`. Several are sculptures by identifiable artists, simplified; copyright in newer sculpture was not researched.
- **New fronts:** drawn by this project's own code. No photo or outside model was used.
- **Ten buildings in the examples (Round 9.1):** drawn by this project's own code. No photo or outside model was used.
- **Street detail (Round 9.2):** everything in `site/street/detail/`. Models and sign drawings from Open DC, MIT. Positions from District records, CC BY 4.0, and partly from Open DC's data files, ODbL 1.0; `NOTICE-street-detail.md` in that folder lists which files. No license was found for the Metrobus flag design, Metro's M, the routes on bus stops, the District's sign inventory and the bus shelter records. They are included by Andrew's decision of December 31, 2026. That is not a claim of permission. Each can be taken out on its own.
- **Evidence for the four examples:** District records and 2025 aerial, CC BY 4.0. See `docs/round-8/evidence.md`.
