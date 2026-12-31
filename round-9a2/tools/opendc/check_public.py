"""python3 -I check_public.py FOLDER     Opens every file of the public version: whole, consistent, and with every group in it."""
import sys,json,gzip,struct,collections; from pathlib import Path
F=Path(sys.argv[1]); bad=[]; n=collections.Counter()
def head(p): b=gzip.decompress(p.read_bytes()); l=struct.unpack_from('<I',b)[0]; return json.loads(b[4:4+l]),b[4+l:]
ix=json.loads((F/'index.json').read_text()); h,_=head(F/'common.bin')
if sorted(m['n'] for m in h['models'])!=sorted(ix['names']): bad.append('models and names differ')
for p in sorted((F/'sq').glob('*.bin')):
    h,b=head(p); n['squares']+=1; n['things']+=h['n']; n['sign plates']+=h['q']; m=struct.unpack_from(f'<{h["n"]}h',b); t=struct.unpack_from(f'<{h["n"]}h',b,h['n']*14)
    if len(b)!=h['n']*16+h['q']*10+h['p']*13: bad.append(p.name+' length')
    for v,k in zip(m,t):
        if not 0<=v<len(ix['names']): bad.append(p.name+' model number'); break
        w=ix['names'][v]; n[w if w in('busflag','shelter','trash','hydrant') else 'other']+=1
        if (w=='busflag')!=(0<=k<len(h['texts'])): bad.append(p.name+' bus stop words')
if sorted(p.stem for p in (F/'sq').glob('*.bin'))!=ix['sq']: bad.append('squares and index differ')
for i in range(len(ix['metro'])):
    head(F/f'm/{i}.bin'); n['Metro entrances']+=(F/f'm/{i}.webp').stat().st_size>1000
[bad.append('none of '+k) for k in('busflag','shelter','trash','sign plates') if not n[k]]
if not (F/'NOTICE-street-detail.md').is_file(): bad.append('no notice')
print(dict(n)); print('\n'.join(bad[:40]) or 'whole and consistent'); sys.exit(bool(bad))
