"""Pack the handoff's measured tree positions. Output is local to site/."""
from pathlib import Path
import json, struct
base = Path(__file__).resolve().parent
out=base/'site'/'canopy'
out.mkdir(exist_ok=True)
total=0
for tile in (base/'proto'/'near').glob('*.json'):
    points = json.loads(tile.read_text())['t']
    assert len(points)%5==0
    x=y=0
    with (out/(tile.stem+'.bin')).open('wb') as f:
        for i in range(0,len(points),5):
            dx,dy,h,r,c=points[i:i+5]
            x+=dx
            y+=dy
            f.write(struct.pack('<hhBBB',x,y,h,r,c))
            total+=1
print(total,'tree locations')
