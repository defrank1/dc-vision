"""Which buses stop where: python3 -I routes.py CITY_DIR OPENDC_DIR   -> CITY_DIR/routes.json, stop number -> "route>where to>24 hour mark,..."
From Metro's own rider pages if CITY_DIR/wmata.json is there (routes_fetch.py), else from Open DC's copy of the same pages (its area only) and the stops read for places.py."""
import sys,json,re,collections; from pathlib import Path
from places import PLACES
C,SRC=map(Path,sys.argv[1:3]); R=collections.defaultdict(lambda:collections.defaultdict(set)); day={}; src=collections.Counter()
d=json.loads((SRC/'public/data/buses.json').read_text())
for r in d['runs']:
    for _,s,_ in r['st']:
        for h in r['hd']: R[d['stops'][s]['id']][r['r']].add(h)
f=C/'wmata.json'
if f.exists():
    J=json.loads(f.read_text()); R=collections.defaultdict(lambda:collections.defaultdict(set))
    for k,v in J['routes'].items():
        for s in v['stops']: R[s[0]][k.split('|')[0]]|=set(s[2])
    day=J.get('day',{})
O={str(s):','.join(f'{r}>{"/".join(sorted(h,key=len)[:2]).replace(",","").replace(":","")}>{int(day.get(r,0))}' for r,h in sorted(v.items())) for s,v in R.items()}
if not f.exists():
    for p in PLACES.values():
        for s,t in p['routes'].items(): O.setdefault(str(s),t)
(C/'routes.json').write_text(json.dumps(O)); print(len(O),'stops with routes')
