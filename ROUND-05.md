# Rezone DC / Round 5 / What the city records change

## Run a separate preview

Extract the update. In its rezone-dc folder, run `python3 preview-round-05.py "/path/to/your/full/rezone-dc"`. Replace the path with the original full Round 3 folder or the Round 4 project folder. On macOS you can drag the full folder into Terminal after typing the command and a space. The helper checks the files it would change and creates a sibling folder named rezone-dc-round-05. It leaves your project alone and skips .git, node_modules and Python caches. The ZIP contains the cumulative changes only. It needs the local map data from the full project. The Round 4 guide in this package is background reading.

In the new folder run `python3 start.py`. Choose the sandbox and click **Eastern Market** or **18th St NE**. For comparison open http://127.0.0.1:8123/site/?records=0 in a second tab and use the same buttons. The query turns off the record rules. Use the same saved scenario, lighting and notebook settings. No access token or new service is needed to view the pilot.

## What to look for

At 212 8th Street SE, permit 0754 from October 22, 1902 records two stories and a brick and stone front. The residential assessment agrees on two stories and describes common brick. The previous generator drew three. The update preserves the survey roof and separates the two window rows. It uses a masonry palette with light stone accents. The arrangement of stone, size of each window, door location and present paint are still estimates. A two-story tax entry can coexist with a raised basement or later addition. Check with a current straight-on view before treating this as a verified likeness.

On the odd side of 18th Street NE the model previously linked 311 through 337 into a single group of 14. Permit 178789 dated March 29, 1935 covers 311–323 and permit 185588 dated October 19 covers 325–337. Each specifies seven. Both groups remain similar. The historic record for 319 describes a pitched and flat roof with slag and slate. The assessment describes a built-up roof. Both may describe different parts or periods of the same building. We keep the measured roof instead of imposing a new shape. For 319 the historic general material is brick and the front-specific field is blank.

## Evidence and coverage

The pilot includes the 446 close-up meshes from the Round 4 audit, without personal notebook records. It is a selected group of mostly narrow houses. The rates below should not be extrapolated to all of DC.

| 23 December 2026 snapshot | Eastern Market | 18th Street NE | Total |
|---|---:|---:|---:|
| Pilot houses | 289 | 157 | 446 |
| Unique extant historical match | 272 | 157 | 429 |
| Unique residential assessment | 288 | 157 | 445 |
| Historical front material populated | 166 | 0 | 166 |
| Historical general material populated | 183 | 157 | 340 |
| Historic permit and assessment agree on 1–4 floors | 166 | 155 | 321 |
| Also pass height screen | 157 | 155 | 312 |

PILOT-RECORDS.csv lists one row per matched project address, including houses with missing source data. Read the square, suffix, lot and permit columns as text to retain leading zeroes. The input is a snapshot of 19 squares. The live file site/pilot-records.js contains only fields needed by the pilot. All matching happens locally and rendering makes no external data calls for these records.

**How the join works.** The historic polygons came from [DC Historic layer 10](https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Historic/MapServer/10). Require a unique matching square, four-character padded suffix, lot and exact address, EXTANT=1 and no razed flag. The FACADE field often says only “building”. FRONTMATERIAL, PERMITNUMBER, DATE_, QUANTITY and STORIES are more useful. The history layer cites several underlying sources, including tax assessments. Only records explicitly credited to the DC Historical Building Permits Database qualify as a second source for floors and row boundaries.

The [residential CAMA table](https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Property_and_Land_WebMercator/MapServer/25) must have a unique row for the project's SSL. STORY counts are taken from the raw STORIES field. The existing compact near tiles can substitute two stories when the field is absent. The new pass avoids that default. STYLE_D often repeats a story count. It does not identify an architectural style. The CSV also retains exterior, structure, roof and remodel fields. No income, value, ownership, interior or occupant data were used.

**Rules.** A notebook floor override wins. Otherwise, use an agreed integer count when (height in meters − 0.9) divided by that count is between 2.65 and 4.3 m. This is a plausibility check. The separate eave clearance limit still applies. Of 48 potential changes, four hit that limit and remain at one level (312 and 324 18th Street NE, 321 and 329 18th Place NE). These deserve manual inspection. At 114 9th Street SE the group changed and the fallback estimate shifted. In all, 45 rendered counts changed, 43 from three to two and two from four to three. The CSV compares actual generator output in round4 and round5. use_floors is the proposed input before clearance checks.

Only group adjacent houses satisfying the earlier geometry rules when their square, permit number and date agree, or when both lack a usable permit. This conservative policy can split genuine rows across gaps. It can also change the procedural colors when the group seed changes. The generator skips random paint on documented brick fronts. This may underrepresent houses painted later. It places stone accents at window heads and sills when the historic front mentions stone. Both are reversible assumptions. Record current finishes in the notebook to override them. Proposed designs, development calculations, camera poses and the zoning engine are unchanged from Round 4.

## Mapillary field check

I opened the live coverage map on both blocks. Two examples are [18th Street NE, dcsweep_Octavia, December 8, 2026](https://www.mapillary.com/app/?pKey=1426184549670820) and [8th Street SE, dc_dpw_lv01, December 17, 2018](https://www.mapillary.com/app/?pKey=4262931460487517). They show the roads and are unsuitable for assigning a particular house's paint or entrance. The dates refer to individual captures. This is not a systematic search of the sequences. No API token was configured. No photos, photo-derived colors or Mapillary database are in this package.

For the next comparison, prioritize recent side-looking or panoramic captures and views with few leaves. Check both sides of the street separately, verify the house number and compare at least two views. Reject occlusions, strong glare and unclear alignment. Keep individually attributed imagery and any derived metadata separate pending review of [image terms](https://help.mapillary.com/hc/en-us/articles/115001770409-CC-BY-SA-license-for-open-data), [metadata guidance](https://help.mapillary.com/hc/en-us/articles/115001777705-OpenStreetMap-compatibility) and [current platform terms](https://www.mapillary.com/terms).

## Attribution and test scope

Adapted by filtering, joining, normalizing dates and inferring model fields from [Historic Data on DC Buildings](https://catalog.data.gov/dataset/historic-data-on-dc-buildings), DC Office of Planning / Historic Preservation Office, Brian Kraft with JMT, and [Computer Assisted Mass Appraisal – Residential](https://catalog.data.gov/dataset/computer-assisted-mass-appraisal-residential), DC Office of the Chief Financial Officer. Both catalog entries specify [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). No endorsement implied. Retain these credits with extracts. For inherited sources see ROUND-04.md and docs/DATA_AND_LICENSES.md.

Tests from the full preview after npm ci include npm test and node tests/frontages.test.js. The browser check uses Python Playwright and Chromium with tests/frontages.py. The browser here uses software rendering. There was no physical GPU benchmark or real-photo validation of specific houses. For this round see docs/round-05/TEST-LOG.txt.

## What scales beyond the pilot

On December 23 I ran aggregate counts against the two linked DC GIS services. Historic layer 10 returned 108,532 records for EXTANT=1 AND RAZEDFLAG=0. Of these 98,460 had a non-null STORIES field, 89,336 had MATERIAL, 49,677 had FRONTMATERIAL, and 87,175 had ROOFTYPE. Restricting further to PERMITSSOURCE='DC Historical Building Permits Database' left 88,840 rows with 88,538 non-null story counts. Residential CAMA layer 25 returned 109,338 records with 107,366 non-null STORIES and 107,535 non-null EXTWALL_D values. The filters and units differ. These are individual database rows, with possible duplicates or placeholders. They do not measure a citywide join, current appearance or unique household counts. ArcGIS count statistics ignore nulls but can count blank strings. See docs/round-05/counts.py for a read-only repeat of the aggregate checks.

The most promising next expansion is to precompute permit groups and floor evidence across all qualifying homes, retain separate evidence per attribute, and evaluate on a held-out neighborhood before enabling them generally. The pilot record script adds about 93 KB uncompressed. The full city should stream this information by tile.

Click **View nearby Mapillary imagery** on a pilot house to open the public map centered on the approximate parcel frontage. The CSV contains equivalent links. They are generated from project parcel coordinates and require internet access only when opened. A link does not establish that imagery exists there. No external page is loaded automatically.
