"""Records the performance baseline at the fixed cameras in site/app.js (VIEWS). Run: python3 tests/baseline.py OUT_FOLDER [runs]
Counts are properties of the scene. Times are only comparable on the same computer."""
import csv, json, sys, time
from pathlib import Path
from capture import City
out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True); runs = int(sys.argv[2]) if len(sys.argv) > 2 else 3; rows = []
names = None
def fresh(): return City(w=1920, h=1080)
c = fresh(); names = c.js('Object.fromEntries(Object.entries(rezone.VIEWS).map(([k,v])=>[k,v.name]))'); c.close()
for k, name in names.items():
    c = fresh(); t = time.time(); c.js('k=>rezone.view(k)', k); s = c.js('C.settle(60000)'); load = time.time() - t; q = c.js('n=>C.measure(n)', runs); c.save(out / (k + '.png'))   # a new page each time, so nothing carries over
    row = dict(view=k, name=name, triangles=q['main']['triangles'], draw_calls=q['main']['calls'], shadow_triangles=q['passes']['triangles'], shadow_calls=q['passes']['calls'], tiles=q['tiles'], buildings=q['buildings'], detailed=q['detailed'], trees=q['trees'], geometry_mb=q['geometryMB'], texture_mb=q['textureMB'], js_heap_mb=q['heapMB'], software_frame_ms=q['frameMs'], software_shadow_frame_ms=q['shadowFrameMs'], stream_seconds=round(load, 1), settled=not s.startswith('timeout'), errors=len(c.errors))
    rows.append(row); print(row, flush=True); gpu = q['gpu']; size = q['size']; c.close()
with open(out / 'baseline.csv', 'w', newline='') as f: w = csv.DictWriter(f, rows[0]); w.writeheader(); w.writerows(rows)
(out / 'baseline.json').write_text(json.dumps(dict(renderer=gpu, canvas=size, runs=runs, rows=rows), indent=1))
