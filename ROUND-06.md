# Rezone DC / Round 6 / Citywide exteriors

## Open a separate preview

Unzip this cumulative update. In the extracted rezone-dc folder run `python3 preview-round-06.py "/path/to/full/rezone-dc"` using your complete Round 3, 4 or 5 project. On a Mac, type the command and a space, then drag the full project folder into Terminal. The helper checks the versions of the files it replaces, leaves the original intact and creates a sibling named rezone-dc-round-06. In that new folder run `python3 start.py`. Choose the sandbox. No new service, data download or key is needed to view it. Earlier guides describe earlier rounds. This guide supersedes their setup and coverage notes.

Try 18th St NE at street level, then Explore other buildings for eight new views. Compare the same block with the same lighting, scenario and saved observations in separate tabs.

* http://127.0.0.1:8123/site/ uses stable, varied paint.
* http://127.0.0.1:8123/site/?paint=bare suppresses guessed paint.
* http://127.0.0.1:8123/site/?paint=colorful raises the probability to 72% for eligible masonry without a recorded finish.
* http://127.0.0.1:8123/site/?records=0 disables the residential evidence rules. Place profiles remain active.

## What the citywide pass covers

The live sandbox loads 100 small evidence files alongside existing map tiles. Keep the tiles and the matching evidence together. The separate study renderer and zoning engine are unchanged. The old pilot script is no longer loaded.

Of 63,351 narrow residential candidates, 62,964 had a unique residential assessment and 56,920 had a unique historical parcel and address match. Of those candidates, 48,590 had a direct permit reference. A floor count qualifies when permit and assessment agree on one to four stories and the available height per floor is plausible. The generator can still reject a count to keep the windows under the roof. The mesh test built 62,899 individual detailed fronts and applied 40,387 agreed counts. These are generated facades on existing footprints. Some small detached homes qualify. Wide apartment buildings need other treatment. The test does not draw all buildings simultaneously.

The row grouping checks alignment, building size, setback and available permit information across tile edges. The default run assigned 20,143 illustrative painted finishes. The odds vary with block, age and porch type. These are design choices. Historic masonry cannot establish current paint. For a featured block, verify the street-facing finish, trim, entry and bays from dated street photographs and record overrides. Keep those observations separate from inferred defaults.

## Larger buildings and landmarks

6,512 building entries have a commercial parcel with a single reported exterior material after removing blanks and generic values. 5,975 qualify for a color rule. A parcel can include several wings. Colors are approximations. The remaining entries keep their existing colors. A place-specific rule takes priority. There are 16 individually reviewed place profiles in docs/round-06/places.csv plus 179 school or library labels. The latter add identification only. Place matching uses active government points at zero distance rounded to 0.1 m and checks the lot identifier. A campus point can identify only one wing.

The market hall arches, library grid, concrete fins and stadium ribs are surface treatments. No new landmark model was imported. The Washington Monument, Kennedy Center and Dunbar High School entries have only footprint geometry. A survey mesh elsewhere can still omit important roof shapes, openings or seats.

For the next pass, use a separate model per unique landmark with a source, reuse permission, survey anchor, orientation and explicit list of footprints it replaces. Hide those meshes only after the replacement loads. Preserve selection, proposed redevelopment and undo. Check each model against an overhead view and two approach views. For ordinary buildings, model separate wings, recessed entries, structural bays and roof equipment by building type. For story shots, preload the close model and verify adjacent buildings before moving the camera.

## Sources and rebuild

Adapted on December 23, 2026 from DC Government open data under https://creativecommons.org/licenses/by/4.0/ . Changes include filtering, joining, coordinate conversions and rendering rules. See original project credits for existing layers including © OpenStreetMap contributors.

* DC Office of Planning, Historic Preservation Office, Brian Kraft and JMT. https://catalog.data.gov/dataset/historic-data-on-dc-buildings
* DC Office of the Chief Financial Officer. https://catalog.data.gov/dataset/computer-assisted-mass-appraisal-residential and https://catalog.data.gov/dataset/computer-assisted-mass-appraisal-commercial
* DC OCTO, Master Address Repository. https://catalog.data.gov/dataset/points-of-interest
* Design references include https://www.gsa.gov/photos/rrb-architecture-gallery and https://npgallery.nps.gov/GetAsset/3276d1fe-084e-4ca5-9cdd-a4a4cc8626a0 . No reference photos are bundled.

For a data refresh only, work in a disposable project copy with an empty parent cache. Use Node with npm ci and Python with Shapely 2 and pyproj. Save the following exports one directory above the project as h.csv and poi.csv respectively. Source schemas and counts may change. Review the place matches after each refresh.

https://opendata.dc.gov/api/download/v1/items/8ffa9109cd9a4e37982cea67b289784d/csv?layers=0

https://opendata.dc.gov/api/download/v1/items/f323f677b3f34fe08956b8fcce3ace44/csv?layers=3

```
python3 tools/fetch_records.py ../cache tc
python3 tools/check_places.py
python3 tools/places.py
node tools/build_city.js > ../lots
python3 tools/city_records.py .. < ../lots > ../joined.json
node tools/build_city.js ../joined.json
node tests/frontages.test.js
npm test
```

Optional browser checks use Playwright with Chromium. Run python3 tests/places.py and python3 tests/frontages.py separately. The output directories are printed at startup.
