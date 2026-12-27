"""Washington Monument from its OpenStreetMap outline and tags, tapered with published dimensions.

  python3 tools/monument_osm.py EXTRACT.json site/landmarks/monument-osm.json      # EXTRACT: Overpass "out meta geom" around way/766761337

Data: (c) OpenStreetMap contributors, ODbL 1.0; the output stays under ODbL 1.0."""
import json, math, sys
import numpy as np
from pyproj import Transformer
from shapely.geometry import Polygon
WAY, CITY = 766761337, (396942.56, 135736.88)   # CITY: middle of the District's own outline, map id 264_90:90
D = json.load(open(sys.argv[1])); e = next(q for q in D['elements'] if q['id'] == WAY); t = e['tags']; H, rh = float(t['height']), float(t['roof:height'])
T = Transformer.from_crs(4326, 26985, always_xy=True); P = Polygon([T.transform(q['lon'], q['lat']) for q in e['geometry']]).simplify(.05); P = P if P.exterior.is_ccw else P.reverse()
ring = np.array(P.exterior.coords)[:-1]; mid = np.array(P.centroid.coords[0]); assert len(ring) == 4
base = float(np.mean(np.hypot(*(np.roll(ring, -1, 0) - ring).T))); top = 2 * rh * math.tan(math.radians(17 + 24 / 60))   # faces of the cap lean 17 deg 24 min
O = np.array(CITY); r = ring - mid; ev = H - rh; V = [*[[*q, 0] for q in r], *[[*(q * top / base), ev] for q in r], [0, 0, H]]
part = dict(id=f'way/{WAY}', version=e['version'], date=e['timestamp'][:10], name=t['name'], min=0, h=H, roof='pyramidal', tone='marble', cap='', free=True, v=[int(round(c * 100)) for q in V for c in q], walls=[i for k in range(4) for i in (k, (k + 1) % 4, 4 + (k + 1) % 4, 4 + k)], roofs=[i for k in range(4) for i in (4 + k, 4 + (k + 1) % 4, 8)], fill=[])
doc = dict(name='Washington Monument', kind='acquired data', source='OpenStreetMap building outline and height tags', attribution='\u00a9 OpenStreetMap contributors', license='ODbL 1.0', license_url='https://opendatacommons.org/licenses/odbl/1-0/', copyright_url='https://www.openstreetmap.org/copyright', data_as_of=D['osm3s']['timestamp_osm_base'], crs='EPSG:26985', origin=[float(x) for x in O], unit='cm',
    dimensions=dict(height=[H, 'OpenStreetMap tag'], cap_height=[rh, 'OpenStreetMap tag'], base_width=[round(base, 2), 'OpenStreetMap outline, mean of four sides'], shaft_top_width=[round(top, 2), 'Computed from the cap height and the 17 deg 24 min lean of its faces, https://en.wikipedia.org/wiki/Washington_Monument']),
    changes=f'Outline moved {O[0] - mid[0]:+.2f} m east and {O[1] - mid[1]:+.2f} m north to sit on the District outline, which matches the March 2025 aerial photo. Taper added; color is ours.', parts=[part])
json.dump(doc, open(sys.argv[2], 'w'), separators=(',', ':'), ensure_ascii=False); print(doc['dimensions'], doc['changes'])
