"""Citywide, step 2: district.py on every square of the city, from the records city_fetch.py saved.
python3 -I city.py CITY_DIR OPENDC_DIR [SQUARE ...]      four squares at a time, about half an hour; finished squares are kept
A square is 1 km wide and named by its south-west corner in kilometers, Maryland State Plane: 396_138."""
import sys,json,pickle,subprocess,collections,re; from pathlib import Path
KM=1000
def here(ID):
    """what places.py says for a place, for a plain square: nothing read by hand"""
    e,n=[int(v)*KM for v in re.fullmatch(r'(\d+)_(\d+)',ID).groups()]; f=Path(sys.argv[3]).parent.parent/'routes.json'; R=json.loads(f.read_text()) if f.exists() else {}
    return dict(box=(e,n,e+KM,n+KM),quad=None,routes={int(k):v for k,v in R.items()},transit=lambda:([],[]),lanes=lambda:[])
def cut(C):
    """the records of every square, with 60 m around it"""
    out=C/'cut'; out.mkdir(exist_ok=True); S=collections.defaultdict(lambda:collections.defaultdict(list)); lost=collections.Counter()
    for d in sorted((C/'raw').iterdir()):
        for p in d.iterdir():
            for f in json.loads(p.read_text()):
                g=f['g']; 
                if not g or g.get('x','')in(None,'NaN'): lost[d.name]+=1; continue
                P=[q for r in g.get('paths') or g.get('rings') for q in r] if 'x' not in g else [(g['x'],g['y'])]
                if not P: lost[d.name]+=1; continue
                x=[q[0] for q in P]; y=[q[1] for q in P]
                if max(x)-min(x)>4000 or max(y)-min(y)>4000: lost[d.name+' very large']+=1
                for i in range(int((min(x)-60)//KM),int((max(x)+60)//KM)+1):
                    for j in range(int((min(y)-60)//KM),int((max(y)+60)//KM)+1): S[i,j][d.name].append(f)
    names=[d.name for d in (C/'raw').iterdir()]
    for (i,j),v in S.items():
        if any(i*KM<=f['g']['x']<(i+1)*KM and j*KM<=f['g']['y']<(j+1)*KM for k in('light','signsup','pole') for f in v[k]): i>300 and (out/f'{i}_{j}.json').write_text(json.dumps({k:v[k] for k in names},separators=(',',':')))
    print('no position:',dict(lost)); print(len(list(out.iterdir())),'squares')
if __name__=='__main__':
    C,SRC=Path(sys.argv[1]).resolve(),Path(sys.argv[2]).resolve(); H=Path(__file__).resolve().parent
    if not (C/'cut').exists(): cut(C)
    from concurrent.futures import ThreadPoolExecutor
    def one(k):
        o=C/'sq'/k
        if (o/'place.json').exists(): return
        o.mkdir(parents=True,exist_ok=True); (o/'dc.json').unlink(missing_ok=True); (o/'dc.json').symlink_to(C/'cut'/f'{k}.json'); r=subprocess.run([sys.executable,'-I',str(H/'district.py'),k,str(SRC),str(o)],capture_output=True,text=True); (o/'log.txt').write_text(r.stdout+r.stderr); [q.unlink() for q in (o/'raw/vec').glob('*.json')]; (o/'raw/signs_cache.pkl').unlink(missing_ok=True); print(k,'ok' if not r.returncode else 'FAILED '+r.stderr.strip().split('\n')[-1][:200],flush=True)
    L=sys.argv[3:] or sorted(p.stem for p in (C/'cut').iterdir()); list(ThreadPoolExecutor(4).map(one,L))
