"""Aerial photo along streets that the District records as having a bike or bus lane: python3 -I paint_fetch.py CITY_DIR. 200 m squares at 8 pixels a meter from the 2025 orthophoto, kept in CITY_DIR/paint. Not for the repository."""
import sys,json,subprocess; from concurrent.futures import ThreadPoolExecutor; from pathlib import Path
P=Path(sys.argv[1])/'paint'; U='https://imagery.dcgis.dc.gov/dcgis/rest/services/Ortho/Ortho_2025/ImageServer/exportImage'
def one(c):
    i,j=c; f=P/f'{i}_{j}.jpg'
    if f.exists(): return 0
    t=f.with_suffix('.part'); r=subprocess.run(['curl','-sf','-m','90','--retry','3','-o',str(t),f'{U}?bbox={i*200},{j*200},{i*200+200},{j*200+200}&bboxSR=26985&imageSR=26985&size=1600,1600&format=jpg&f=image'])
    if r.returncode==0 and t.stat().st_size>5000: t.rename(f); return 0
    return 1
L=json.loads((P/'crops.json').read_text()); bad=0
for n,b in enumerate(ThreadPoolExecutor(4).map(one,L)):
    bad+=b
    if n%50==0: print(n,'of',len(L),'missing',bad,flush=True)
print('done, missing',bad,flush=True)
