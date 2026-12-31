"""python3 -I check_licensed.py FOLDER [FULL_FOLDER]     Opens every file of the licensed-only version and stops if something is in it that must not be."""
import sys,json,gzip,struct,re,hashlib,collections; from pathlib import Path
F=Path(sys.argv[1]); bad=[]; n=collections.Counter()
def head(p): b=gzip.decompress(p.read_bytes()); l=struct.unpack_from('<I',b)[0]; return json.loads(b[4:4+l]),b[4+l:]
ix=json.loads((F/'index.json').read_text()); NO=re.compile(r'busflag|shelter|recycle|^post\d'); say=lambda *a:bad.append(' '.join(map(str,a)))
[say('index names',x) for x in ix['names'] if NO.search(x)]
h,_=head(F/'common.bin'); [say('model',m['n']) for m in h['models'] if NO.search(m['n'])]
if h['bufs']['shelter'][2]: say('shelter glass')
if sorted(m['n'] for m in h['models'])!=sorted(ix['names']): say('models and names differ')
for p in sorted((F/'sq').glob('*.bin')):
    h,b=head(p); n['squares']+=1; n['things']+=h['n']; n['plates']+=h['q']
    if h['texts']: say(p.name,'bus stop words')
    [say(p.name,'sign face',k) for k in h['keys'] if not re.fullmatch(r"n~[A-Z0-9' ./&-]+~[A-Z]*~(N[EW]|S[EW])(~(\d+|UNIT))?",k)]
    m=struct.unpack_from(f'<{h["n"]}h',b); [say(p.name,'model number',v) for v in m if not 0<=v<len(ix['names'])]
if sorted(p.stem for p in (F/'sq').glob('*.bin'))!=ix['sq']: say('squares and index differ')
s=(F/'signs.js').read_text(); [say('signs.js says',w) for w in('flag','metrobus','Metro','STOP','PARKING','wmata','TOW') if w in s]
f=[p for p in F.rglob('*') if p.is_file()]; n['files']=len(f); [say('unexpected file',p) for p in f if not re.fullmatch(r'index\.json|signs\.js|common\.(bin|webp)|NOTICE-street-detail\.md|sq/\d+_\d+\.bin|m/\d+\.(bin|webp)|lanes/\w+\.(bin|png)',str(p.relative_to(F)))]
if len(sys.argv)>2:   # every entrance picture that had an M must differ from the full version's
    d=lambda p:hashlib.sha256(p.read_bytes()).hexdigest(); same=[p.name for p in (F/'m').glob('*.webp') if d(p)==d(Path(sys.argv[2])/'m'/p.name)]; print('entrance pictures equal to the full version:',same)
print(dict(n)); print('\n'.join(bad[:40]) or 'nothing found that must stay out'); sys.exit(bool(bad))
