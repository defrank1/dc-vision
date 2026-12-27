"""Pack a tiled map layer into area files, so the site stays under the host's 512-file limit.
  python3 tools/pack.py pack   SOURCE_DIR site/evidence     SOURCE_DIR holds X_Y.json, one per tile
  python3 tools/pack.py unpack site/evidence  OUT_DIR       writes X_Y.json back, byte for byte
  python3 tools/pack.py check  site                         file count, sizes and pack integrity
Format and rules: docs/PACKING.md"""
import collections, gzip, json, pathlib, struct, sys
SPAN, LIMIT, KEEP_FREE = 8, 512, 40   # 8 since Round 7E: the evidence layer is small, and fewer files leaves room

def read(path):
    raw = path.read_bytes(); assert raw[:4] == b'TPK1', path
    n = struct.unpack('<I', raw[4:8])[0]; head = json.loads(raw[8:8 + n])
    return head, {k: gzip.decompress(raw[8 + n + o:8 + n + o + size]) for k, (o, size) in head['tiles'].items()}

def pack(src, out):
    groups = collections.defaultdict(list)
    for f in src.glob('*.json'):
        x, y = map(int, f.stem.split('_')); groups[x // SPAN, y // SPAN].append((x, y, f))
    assert groups, 'no X_Y.json files in ' + str(src)
    out.mkdir(parents=True, exist_ok=True)
    for old in out.glob('r_*.bin'): old.unlink()
    for (gx, gy), tiles in sorted(groups.items()):
        index, body = {}, b''
        for x, y, f in sorted(tiles):
            json.loads(f.read_bytes()); z = gzip.compress(f.read_bytes(), 9, mtime=0); index[f'{x}_{y}'] = [len(body), len(z)]; body += z
        head = json.dumps({'layer': out.name, 'version': 1, 'span': SPAN, 'tiles': index}, separators=(',', ':')).encode()
        (out / f'r_{gx}_{gy}.bin').write_bytes(b'TPK1' + struct.pack('<I', len(head)) + head + body)
    for (gx, gy), tiles in groups.items():
        got = read(out / f'r_{gx}_{gy}.bin')[1]; assert all(got[f'{x}_{y}'] == f.read_bytes() for x, y, f in tiles)
    print(f'{sum(map(len, groups.values()))} tiles in {len(groups)} packs, {sum(p.stat().st_size for p in out.glob("r_*.bin")) / 1e6:.2f} MB, verified')

def check(site):
    files = [f for f in site.rglob('*') if f.is_file()]; n = len(files)
    for f in files:
        if f.name.startswith('r_') and f.suffix == '.bin': read(f)
    for d, c in collections.Counter(f.relative_to(site).parts[0] if f.parent != site else '(top)' for f in files).most_common(): print(f'{c:4d}  {d}')
    print(f'{n} files of {LIMIT}. {LIMIT - n} free.'); assert n <= LIMIT - KEEP_FREE, f'Keep at least {KEEP_FREE} files free: pack a layer.'

if __name__ == '__main__':
    a = sys.argv[1:]; p = [pathlib.Path(x) for x in a[1:]]
    if a[:1] == ['pack']: pack(*p)
    elif a[:1] == ['unpack']:
        p[1].mkdir(parents=True, exist_ok=True)
        for f in p[0].glob('r_*.bin'):
            for k, b in read(f)[1].items(): (p[1] / (k + '.json')).write_bytes(b)
    elif a[:1] == ['check']: check(p[0])
    else: sys.exit(__doc__)
