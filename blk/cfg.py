"""Settings for one block scene. Scripts read SCENE from the environment; see build_block.py."""
import os,json
SCENE=os.environ.get('SCENE','capitol-hill'); OUT=f'study/scenes/{SCENE}'; TMP=f'blk/tmp/{SCENE}'
os.makedirs(OUT,exist_ok=True); os.makedirs(TMP,exist_ok=True)
S_=json.load(open(OUT+'/config.json')); CX,CY=S_['center']
def tiles(r,ts=1500): return [(x,y) for x in range(int((CX-r)//ts),int((CX+r)//ts)+1) for y in range(int((CY-r)//ts),int((CY+r)//ts)+1)]
