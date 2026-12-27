"""Build a walkable, photo-quality block anywhere in DC.
  python3 blk/build_block.py petworth "525 Randolph Street NW"          new block around an address
  python3 blk/build_block.py petworth                                    rebuild after editing its config.json
  SCENE=petworth python3 blk/candidates.py                               list lots that could take a new building
Then open  study/index.html?scene=petworth  through start.py. Edit study/scenes/<name>/config.json to choose the lots
that get new buildings ("sites"), the viewpoints ("views") and the filmed sequence ("story"). Takes a few minutes."""
import sys,os,json,subprocess,re
def main():
  a=sys.argv[1:]
  if not a or not re.fullmatch('[a-z0-9-]+',a[0]): sys.exit(__doc__)
  name=a[0]; d=f'study/scenes/{name}'; cf=d+'/config.json'
  if len(a)>1:
    if os.path.exists(cf): sys.exit(f'{cf} already exists. Use a new name, or leave out the address to rebuild.')
    import numpy as np
    want=a[1].upper().strip(); hit=None; m=re.match(r'(\d+)\s+(.+)',want) or sys.exit('Start with the house number.'); like=[]; near=lambda q:re.sub(r'[.,]','',q)
    for t in json.load(open('site/city.json'))['tiles']:
      T=json.load(open(f'site/tiles/{t[0]}_{t[1]}.json'))['l']
      for l in T:
        q=re.match(r'(\d+)\s+(.+)',l[1] or '')
        if q and near(q[2])==near(m[2]): like.append((abs(int(q[1])-int(m[1])),re.sub(r'\b(Nw|Ne|Sw|Se)$',lambda q:q[0].upper(),re.sub(r'(\d)(St|Nd|Rd|Th)\b',lambda q:q[1]+q[2].lower(),l[1].title()))))
        if near(l[1] or '')==near(want): p=np.cumsum(np.array(l[12]).reshape(-1,2),0)/10; hit=(p.mean(0)+[t[0]*1500,t[1]*1500]).round(); break
      if hit is not None: break
    if hit is None: sys.exit('That address is not in the map. '+('Closest: '+'; '.join(x for _,x in sorted(like)[:4]) if like else 'Use the form "525 Randolph Street NW".'))
    os.makedirs(d,exist_ok=True); json.dump(dict(name=name,title=a[1],short=a[1],note='The block as it stands.',center=[int(v) for v in hit],sites=[]),open(cf,'w'),indent=1); auto=1
  else: auto=0
  have='views' in json.load(open(cf))
  for s in ['pull','prep','cama','enc','roof','paving','far','sites']+([] if have else ['views']):
    print('==',s,flush=True); subprocess.run([sys.executable,f'blk/any_{s}.py'],check=True,env=dict(os.environ,SCENE=name))
  print(f'\nReady: study/index.html?scene={name}')
main()
