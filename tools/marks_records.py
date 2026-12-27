"""Round 7F, part A. Official street records -> build/marks/records.json. See docs/round-07f/CONTRACT.md and docs/round-07f/sources.md
  python3 tools/marks_records.py fetch CACHE    downloads the DC open records into CACHE (all pages, no key needed)
  python3 tools/marks_records.py build CACHE    writes build/marks/records.json (catalogued CC BY records only), build/marks/stripes.json (paint survey, for checking only,
                                                its terms are not cleared), build/marks/rates.json (how often the records are right) and CACHE/records-report.json
"""
import collections, json, math, os, pathlib, sys, time
ROOT = pathlib.Path(__file__).resolve().parents[1]; REST = 'https://maps2.dcgis.dc.gov/dcgis/rest/services/'
T, B, D, Q, P = 'DCGIS_DATA/Transportation_WebMercator/MapServer/', 'DCGIS_DATA/Transportation_Bikes_Trails_WebMercator/MapServer/', 'DDOT/', 'DDOT/Roadway_QAQC/MapServer/', 'DCGIS_DATA/Transportation_Parking_WebMercator/MapServer/'
LAYERS = dict(blocks=(T + '163', '1=1'), subblocks=(T + '162', '1=1'), stripes=(Q + '1', '1=1'), messages=(Q + '0', '1=1'), stripecond=(Q + '2', '1=1'), markpts=('DCGIS_DATA/Transportation_Traffic_Calming_WebMercator/MapServer/96', '1=1'),
    bikelanes=(B + '2', '1=1'), bikeroutes=(B + '6', '1=1'), bikeprojects=(B + '3', '1=1'), paintcond=('DCGIS_DATA/Transportation_Plans_Projects_Study_WebMercator/MapServer/1', '1=1'), parking=(P + '0', '1=1'),
    streetcar=('DCGIS_DATA/Transportation_Rail_Bus_WebMercator/MapServer/113', '1=1'), signs=('DDOT/Signworks/MapServer/1', "SIGNCODE LIKE 'r6-%' OR SIGNCODE LIKE 'R6-%' OR SignDescription LIKE '%One Way%' OR SignDescription LIKE '%ONE WAY%' OR SignDescription LIKE '%Bus Lane%' OR SignDescription LIKE '%BUS LANE%' OR SignDescription LIKE '%Bus Only%' OR SignDescription LIKE '%BUS ONLY%' OR SignDescription LIKE '%Bike Lane%'"),
    bussigns=('DDOT/Signworks/MapServer/1', "SignDescription IN ('Right Lane Bikes and Buses Only','Right Lane Buses and Bikes Only') OR SignDescription LIKE '%Bus Lane%'"))

def put(p, o): t = p.with_name(p.name + f'.{os.getpid()}.tmp'); t.write_text(json.dumps(o, separators=(',', ':'))); os.replace(t, p)

def fetch(cache, only=None):
    import requests; from concurrent.futures import ThreadPoolExecutor
    def get(u, **k):
        for a in range(6):
            try:
                d = requests.get(REST + u, params=dict(f='json', **k), timeout=180).json()
                if 'error' not in d: return d
                err = d['error']
            except Exception as e: err = str(e)[:200]
            time.sleep(2 + 3 * a)
        raise SystemExit(f'{u}: {err}')
    def one(n):
        f = cache / (n + '.json')
        if f.exists(): return
        u, w = LAYERS[n]; m = get(u); oid = next(x['name'] for x in m['fields'] if x['type'] == 'esriFieldTypeOID'); count = get(u + '/query', where=w, returnCountOnly='true')['count']; step = m['maxRecordCount']; out = []; names = ','.join(x['name'] for x in m['fields'] if x['type'] != 'esriFieldTypeGeometry' and x['name'].lower() != 'ssurl' and '.' not in x['name'])   # ssurl links to a paid viewer: never stored
        while True:
            d = get(u + '/query', where=w, outFields=names, returnGeometry='true', outSR=26985, geometryPrecision=2, orderByFields=oid, resultOffset=len(out), resultRecordCount=step); out += d['features']
            if not d['features'] or len(out) >= count: break
        ids = {x['attributes'][oid] for x in out}; print(n, 'count', count, 'got', len(out), 'different ids', len(ids), flush=True)
        if len(ids) != count: raise SystemExit(f'{n}: {len(ids)} of {count}')
        put(f, dict(url=REST + u, where=w, fetched=time.strftime('%Y-%m-%d'), meta={k: m.get(k) for k in ('name', 'description', 'copyrightText', 'fields')}, features=out))
    with ThreadPoolExecutor(4) as p: list(p.map(one, only or LAYERS))


# ---- geometry helpers
import re
import numpy as np
FT = .3048; KINDS = {'Crosswalk': 'crosswalk', 'Stop_Bar': 'stopbar', 'Bike_Symbol': 'bike', 'BIKE': 'bikeword', 'ONLY': 'only', 'Arrow_Left': 'arrow_l', 'Arrow_Right': 'arrow_r', 'Arrow_Straight': 'arrow_s', 'Arrow_Straight_Right': 'arrow_sr', 'Arrow_Straight_Left': 'arrow_sl', 'Arrow_Straight_Left_Right': 'arrow_slr', 'Merge_Arrow': 'arrow_merge', 'STOP': 'stopword', 'SCHOOL': 'school', 'AHEAD': 'ahead', 'YIELD': 'yield', 'SLOW': 'slow', 'RR_Crossing': 'rr', 'Other': 'other'}
PAT = {'Double': 'double', 'Single': 'solid', 'Single Dashed': 'dash', 'Dotted/Lane Drop': 'dot', 'Double Dashed': 'double_dash', 'Solid-Dashed': 'solid_dash'}
MON = lambda ms: time.strftime('%Y-%m', time.gmtime(ms / 1000)) if ms else None

class Net:
    """Finds the road segment that a point belongs to: nearest centre line within the half width plus 3 m; where a heading is given, only lines within 20 degrees of it."""
    def __init__(self, segs):
        from shapely import linestrings, STRtree
        a, b, s, k0 = [], [], [], []; self.len = []; self.half = np.array([max(5.5, min(18, (g['width'] or 10) / 2)) + 3 for g in segs])
        for i, g in enumerate(segs):
            q = np.array(g['xy'], float); d = np.hypot(*np.diff(q, axis=0).T); k = np.r_[0, d.cumsum()]; ok = d > 1e-6; a += list(q[:-1][ok]); b += list(q[1:][ok]); s += [i] * int(ok.sum()); k0 += list(k[:-1][ok]); self.len.append(k[-1])
        self.a, self.b, self.s, self.k0 = np.array(a), np.array(b), np.array(s), np.array(k0); self.d = self.b - self.a; self.l = np.hypot(*self.d.T); self.t = self.d / self.l[:, None]; self.tree = STRtree(linestrings(np.stack([self.a, self.b], 1))); self.len = np.array(self.len)
    def find(self, P, head=None, inside=False):
        """-> per point: segment or -1, metres along it, metres right of it, distance to the next best segment"""
        from shapely import points
        P = np.asarray(P, float).reshape(-1, 2); q, e = self.tree.query(points(P), predicate='dwithin', distance=21); v = P[q] - self.a[e]; t = self.t[e]; u = (v * t).sum(1); uc = np.clip(u, 0, self.l[e]); off = v[:, 0] * t[:, 1] - v[:, 1] * t[:, 0]; f = self.a[e] + t * uc[:, None]; dist = np.hypot(*(P[q] - f).T); seg = self.s[e]; ok = dist < self.half[seg]
        if head is not None: ok &= abs((t * head[q]).sum(1)) > .94
        q, seg, k, off, dist = q[ok], seg[ok], (self.k0[e] + uc)[ok], np.where(abs(off[ok]) > 1e-9, np.sign(off[ok]), 1) * dist[ok], dist[ok]; o = np.lexsort((dist, q)); out = [np.full(len(P), -1), np.zeros(len(P)), np.zeros(len(P)), np.full(len(P), 99.)]; last = -1; first = None
        for i in o:
            if q[i] != last: last = q[i]; first = i; out[0][last], out[1][last], out[2][last] = seg[i], k[i], off[i]
            elif seg[i] != seg[first] and out[3][last] == 99.: out[3][last] = dist[i] - dist[first]
        return out

def build(cache):
    D = lambda n: json.loads((cache / (n + '.json')).read_text()); rep = {}; seg = []; raw = []; SRC = ['blocks', 'subblocks', 'bikelanes', 'paintcond', 'markpts', 'parking', 'streetcar', 'bikeprojects']; chk_seg = {}; blocks, subs = D('blocks'), D('subblocks')
    PARTS = 'SUMMARYDIRECTION TOTALTRAVELLANES TOTALTRAVELLANESOUTBOUND TOTALTRAVELLANESINBOUND TOTALTRAVELLANESBIDIRECTIONAL TOTALPARKINGLANES TOTALCROSSSECTIONWIDTH TOTALRAISEDBUFFERS TOTALRAISEDBUFFERWIDTH DOUBLEYELLOW_LINE BUSLANE_INBOUND BUSLANE_OUTBOUND BIKELANE_CONVENTIONAL BIKELANE_BUFFERED BIKELANE_PROTECTED BIKELANE_DUAL_PROTECTED BIKELANE_DUAL_BUFFERED BIKELANE_CONTRAFLOW'.split(); kids = collections.defaultdict(list)
    for x in subs['features']:
        if x['attributes']['ROADTYPE'] == '1': kids[x['attributes']['BLOCKKEY']].append(x['attributes'])
    def lanes(a):
        o = {'OB': 1, 'IB': -1, 'BD': 0}.get(a['SUMMARYDIRECTION']); f, b, c, r = [a.get('TOTALTRAVELLANES' + q) or 0 for q in ('OUTBOUND', 'INBOUND', 'BIDIRECTIONAL', 'REVERSIBLE')]
        if o is None or not a['TOTALTRAVELLANES'] or f + b + c == 0: return o, dict(f=None, b=None, c=None)
        L = dict(f=f, b=b, c=c if f + b else 0)
        if f + b == 0: L['s'] = c          # one lane shared by both directions
        if r: L['rev'] = r
        return o, L
    for k, F in (('b', blocks['features']), ('s', [x for x in subs['features'] if x['attributes']['ROADTYPE'] in '23'])):
        for x in F:
            a = x['attributes']; o, L = lanes(a); n, np_, nb = a['TOTALTRAVELLANES'], a['TOTALPARKINGLANES'], a.get('TOTALBIKELANES') or 0; W = a.get('TOTALCROSSSECTIONWIDTH'); lw = round(a['TOTALTRAVELLANEWIDTH'] / n * FT, 2) if n and a.get('TOTALTRAVELLANEWIDTH') else None; pw = round(a['TOTALPARKINGLANEWIDTH'] / np_ * FT, 2) if np_ and a.get('TOTALPARKINGLANEWIDTH') else None
            g = dict(id=k + a['BLOCKKEY' if k == 'b' else 'SUBBLOCKKEY'][:9], st=a['ROUTENAME'], xy=[[round(p[0], 2), round(p[1], 2)] for r in x['geometry']['paths'] for p in r], cls=a['DCFUNCTIONALCLASS'], road={'1': 'street', '2': 'service', '3': 'ramp'}[a['ROADTYPE']], ward=a['WARD_ID'], oneway=o, lanes=L, park=dict(l=None, r=None), parkw=dict(l=pw, r=pw), lanew=dict(f=lw, b=lw), width=round(W * FT, 2) if W else None, bike=dict(l=None, r=None), bus=dict(l=None, r=None), median=dict(t='raised', w=round((a['TOTALRAISEDBUFFERWIDTH'] or 0) * FT, 2), n=a['TOTALRAISEDBUFFERS']) if a.get('TOTALRAISEDBUFFERS') else None, turn=None, date=None, src=[1 if k == 'b' else 2], own=a.get('OWNERSHIP'), raw={f: a[f] for f in a if (f.startswith(('BIKELANE_', 'BUSLANE_')) or f in ('DOUBLEYELLOW_LINE', 'TOTALPARKINGLANES', 'TOTALBIKELANES', 'SUMMARYDIRECTION')) and a[f] not in (None, '', 0)})
            g['from'], g['to'] = a['FROMSTREET'], a['TOSTREET']; ch = sorted(kids.get(a['BLOCKKEY'], []), key=lambda c: c['FROMMEASURE']) if k == 'b' else []
            if len({tuple(c[f] for f in PARTS) for c in ch}) > 1:     # the recorded cross section changes inside the block
                g['parts'] = []
                for c in ch:
                    q = dict(to=round(c['TOMEASURE'] - a['FROMMEASURE'], 1), oneway=lanes(c)[0], lanes=lanes(c)[1], width=round((c['TOTALCROSSSECTIONWIDTH'] or 0) * FT, 2) or None, parkn=c['TOTALPARKINGLANES'], medn=c['TOTALRAISEDBUFFERS'], yellow=int(c['DOUBLEYELLOW_LINE'] == 'Yes'), bikes={f: c[f] for f in PARTS if f[:4] == 'BIKE' and c[f]}, buses={f: c[f] for f in PARTS if f[:3] == 'BUS' and c[f]}); key = {**q, 'to': 0}
                    if g['parts'] and {**g['parts'][-1], 'to': 0} == key: g['parts'][-1]['to'] = q['to']
                    else: g['parts'].append(q)
            seg.append(g); raw.append(a)
    assert len({g['id'] for g in seg}) == len(seg); byid = {g['id']: i for i, g in enumerate(seg)}; bykey = {a['BLOCKKEY']: i for i, a in enumerate(raw) if seg[i]['road'] == 'street'}; N = Net(seg)
    # ---- the surveyed stripes, cut at segment changes
    cond = {}; rank = 'UNDETECTABLE CRITICAL POOR FAIR GOOD EXCELLENT'.split()
    for x in D('stripecond')['features']: a = x['attributes']; q = cond.setdefault(a['parentid'], collections.Counter()); q[a['condition']] += sum(math.dist(p, r) for path in x['geometry']['paths'] for p, r in zip(path, path[1:]))
    pt, hd, own = [], [], []; lines = []; step = 3.
    for x in D('stripes')['features']:
        a = x['attributes']
        for path in x['geometry'].get('paths', []):
            q = np.array(path, float); d = np.hypot(*np.diff(q, axis=0).T); keep = np.r_[True, d > 1e-6]; q = q[keep]
            if len(q) < 2: continue
            d = np.hypot(*np.diff(q, axis=0).T); k = np.r_[0, d.cumsum()]; m = max(1, int(round(k[-1] / step))); u = (np.arange(m) + .5) * k[-1] / m; e = np.clip(np.searchsorted(k, u) - 1, 0, len(d) - 1); h = np.diff(q, axis=0)[e] / d[e][:, None]; i = len(lines)
            lines.append(dict(c='y' if a['color'] == 'Yellow' else 'w', p=PAT[a['pattern']], date=MON(a['recordedat']), cond=(cond.get(a['id']) or collections.Counter()).most_common(1), id=a['id'][:8], xy=[[round(v, 2) for v in p] for p in q.tolist()], len=round(float(k[-1]), 1), on=[])); pt.append(q[e] + h * (u - k[e])[:, None]); hd.append(h); own += [i] * m
    P, H = np.vstack(pt), np.vstack(hd); s, k, off, _ = N.find(P, H); own = np.array(own); runs = 0
    for l in lines: l['cond'] = l['cond'][0][0].lower() if l['cond'] else None
    i = 0
    while i < len(own):
        j = i
        while j < len(own) and own[j] == own[i] and s[j] == s[i]: j += 1
        if s[i] >= 0: L = lines[own[i]]; L['on'].append([seg[s[i]]['id'], round(float(k[i:j].min()), 1), round(float(k[i:j].max()), 1), round(float(np.median(off[i:j])), 2), round(float(off[i]), 2), round(float(off[j - 1]), 2), j - i]); seg[s[i]].setdefault('_l', []).append((L, float(k[i:j].min()), float(k[i:j].max()), float(np.median(off[i:j])), j - i))
        i = j
    tot = collections.Counter(); hit = collections.Counter()
    for a, b in zip(own, s): q = lines[a]['c'] + ' ' + lines[a]['p']; tot[q] += 1; hit[q] += b >= 0
    rep['stripes'] = dict(lines=len(lines), without_segment=sum(not l['on'] for l in lines), matched_share_of_length={q: [tot[q] * step / 1000, round(hit[q] / tot[q], 4)] for q in tot})
    # ---- the surveyed marking points
    pts = []; M = [x for x in D('messages')['features'] if x['attributes']['type'] in KINDS]; s, k, off, gap = N.find([[x['geometry']['x'], x['geometry']['y']] for x in M]); c = collections.Counter()
    for x, a, b, o, g2 in zip(M, s, k, off, gap):
        kind = KINDS[x['attributes']['type']]; e = [round(x['geometry']['x'], 2), round(x['geometry']['y'], 2), kind, None, MON(x['attributes']['recordedat']), 'survey-uncleared']; c[kind, 'matched' if a >= 0 else 'no segment'] += 1
        if a >= 0:
            end = 'to' if b > N.len[a] / 2 else 'from'; amb = int(g2 < 2.5 and kind not in ('crosswalk', 'stopbar') or g2 < 1); e += [seg[a]['id'], round(float(b), 1), round(float(o), 2), end, amb]; c[kind, 'unsure'] += amb; seg[a].setdefault('_p', []).append((kind, float(b), float(o), amb, len(pts))); seg[a].setdefault('_d', []).append(x['attributes']['recordedat'])
        pts.append(e)
    rep['points'] = {f'{a}: {b}': n for (a, b), n in sorted(c.items())}
    old = D('markpts')['features']; NAMES = ['', 'centerline', 'stopbar', 'crosswalk_standard', 'crosswalk_diagonal', 'crosswalk_ladder', 'lane_divider', 'skip', 'puppy', 'edge', 'arrow_s', 'arrow_turn', 'arrow_turn_s', 'arrow_wrong', 'arrow_merge', 'parking_space', 'speed', 'word_left', 'yield_line', 'bike', 'twltl', 'reversible', 'hatching', 'rumble']; s, k, off, gap = N.find([[x['geometry']['x'], x['geometry']['y']] for x in old]); c = collections.Counter(); oldpts = []
    for x, a, b, o, g2 in zip(old, s, k, off, gap):
        kind = NAMES[x['attributes']['MARKINGDETAIL'] or 0] or 'unknown'; c[kind, 'matched' if a >= 0 else 'no segment'] += 1; e = [round(x['geometry']['x'], 2), round(x['geometry']['y'], 2), kind, None, None, 5]; seg[a].setdefault('_o', []).append((kind, float(b), float(o), int(g2 < 1))) if a >= 0 else None; oldpts.append(e + ([seg[a]['id'], round(float(b), 1), round(float(o), 2), 'to' if b > N.len[a] / 2 else 'from', int(g2 < 1)] if a >= 0 else []))
    rep['old points'] = {f'{a}: {b}': n for (a, b), n in sorted(c.items())}
    # ---- sides of bike lanes, from the catalogued records and rules only. The survey is used to count how often each rule is right (rates), never to choose a side.
    # A surveyed bike symbol counts as 'in a lane' when a white line runs within 1.35 m of it; else it may be a shared-lane arrow
    how = collections.Counter(); chk = collections.defaultdict(collections.Counter); FAC = ('DUAL_PROTECTED', 'PROTECTED', 'DUAL_BUFFERED', 'BUFFERED', 'CONVENTIONAL', 'CONTRAFLOW')
    for i, (g, a) in enumerate(zip(seg, raw)):
        S = dict(l=0, r=0, shared=0)
        for kind, b, o, amb, _ in g.get('_p', []):
            if kind != 'bike' or amb: continue
            near = [abs(q[3] - o) for q in g.get('_l', []) if q[1] - 4 < b < q[2] + 4 and q[0]['c'] == 'w']
            if near and min(near) < 1.35 and abs(o) > .8: S['r' if o > 0 else 'l'] += 1
            else: S['shared'] += 1
        chk_seg.setdefault(i, {})['bikesym'] = S; n = S['l'] + S['r']; obs = 'l' if n and S['l'] >= .8 * n else 'r' if n and S['r'] >= .8 * n else None
        O = [('r' if o > 0 else 'l') for kind, b, o, amb in g.get('_o', []) if kind == 'bike' and not amb and abs(o) > 1.5]; old = O[0] if O and len(set(O)) == 1 else None
        fac = {f: a.get('BIKELANE_' + f) for f in FAC if a.get('BIKELANE_' + f)}
        if not fac: chk['no bike record', 'all']['survey shows symbols in a lane' if n else 'no symbols in a lane'] += 1; continue
        w = round(a['TOTALBIKELANEWIDTH'] / a['TOTALBIKELANES'] * FT, 2) if a['TOTALBIKELANES'] and a['TOTALBIKELANEWIDTH'] else None; ow = g['oneway']; right, left = {1: ('r', 'l'), -1: ('l', 'r')}.get(ow, (None, None)); con = 'one-way' if ow else 'two-way' if ow == 0 else 'direction unknown'; flows = 'CONTRAFLOW' in fac
        for f, v in fac.items():
            if f == 'CONTRAFLOW' and len(fac) > 1: continue       # a property of the lane that the other field names
            two = int(f[:4] == 'DUAL'); t = 'protected' if f.endswith('PROTECTED') else 'buffered' if f.endswith('BUFFERED') else 'contra' if f == 'CONTRAFLOW' else 'lane'; rec = dict(t=t, two=two, w=w, buf=None, code=v); only = len(fac) - flows <= 1
            if flows and ow and only and not two: con2 = 'one-way with contraflow'; rec['contra'] = 1
            else: con2 = con
            if v == 'BD' and not two: side, why = 'lr', 'recorded on both sides'
            elif con2 == 'one-way with contraflow' and t != 'protected': side, why = left, 'rule: contraflow lane left of the traffic'
            elif not only: side, why = None, 'several facilities recorded, sides not separable'
            elif ow and f == 'CONVENTIONAL': side, why = right, 'rule: right of travel on one-way streets'
            elif ow and two and f == 'DUAL_PROTECTED': side, why = left, 'rule: left of travel on one-way streets'
            elif ow == 0 and f.endswith('BUFFERED'): side, why = 'l' if v == 'IB' else 'r', 'recorded side, inbound is left of the line'
            else: side, why = None, 'side code not reliable here'
            key = (f, con2 + (' coded both sides' if v == 'BD' else ''))
            if v == 'BD' and not two:
                if n and only: chk[key]['survey shows lanes on both sides' if S['l'] and S['r'] else 'survey shows one side only'] += 1
            elif only and obs:
                if ow: chk[key]['survey: right of travel' if obs == right else 'survey: left of travel'] += 1
                elif ow == 0: chk[key]['survey agrees: IB left, OB right' if (v == 'IB') == (obs == 'l') else 'survey says the other side'] += 1
                if old: chk['old bike symbol point', 'any']['same side as survey' if old == obs else 'other side than survey'] += 1
            if side is None and only and old: rec['guess'] = old      # the old, undated points name the surveyed side in 84% of cases: a hint, not enough to draw
            if side is None and only and ow == 0 and 'guess' not in rec: rec['guess'] = 'l' if v == 'IB' else 'r'      # right in about 7 of 10 surveyed cases: not good enough to draw
            how[f + ': ' + why] += 1; rec['how'] = why
            if side is None: g['bike'].setdefault('u', []).append(rec)
            for q in side or '': g['bike'][q] = rec if g['bike'][q] is None else {**g['bike'][q], 'also': rec['t']}
            if side in ('l', 'r') and obs: chk['SIDE GIVEN IN records.json', 'all']['survey same side' if side == obs else 'survey other side'] += 1
    # completed bike projects: the only record that names advisory lanes, and a second word on the type. Projects not completed are left out
    from shapely.geometry import LineString, MultiLineString, Point; proj = collections.defaultdict(list); c = collections.Counter()
    for x in D('bikeprojects')['features']:
        a = x['attributes']; f = ' '.join(re.sub('[\u200b\xa0]', ' ', a['FACILITY'] or '').lower().split())
        if a['PROJECTWORKSTATUS'] != 'Completed': c['project not completed, left out'] += 1; continue
        if f and (x.get('geometry') or {}).get('paths'): proj[a['ROUTENAME']].append((a['PROJECTCOMPLETEDDATE'] or 0, f, MultiLineString([q for q in x['geometry']['paths'] if len(q) > 1])))
    for i, g in enumerate(seg):
        m = LineString(g['xy']); m = m.interpolate(m.length / 2); h = [q for q in proj.get(g['st'], []) if q[2].distance(m) < 8]
        if not h: continue
        t, f, _ = max(h, key=lambda q: q[0]); g['proj'] = dict(f=f, done=MON(t)); g['src'].append(8); L = [g['bike']['l'], g['bike']['r'], *g['bike'].get('u', [])]; L = [q for q in L if q]; now = 'none' if not L else 'two-way' if any(q['two'] for q in L) else 'protected' if any(q['t'] == 'protected' for q in L) else 'buffered or plain lane'
        c[f'{f}{" (dated)" if t else " (no date)"} | road record: {now}'] += 1
        if 'advisory' in f and L:
            for q in L: q['t'] = 'advisory'
    rep['bike projects'] = dict(sorted(c.items()))
    rep['bike sides'] = dict(how); rep['bike checks'] = {' | '.join(k): dict(v) for k, v in sorted(chk.items())}
    # ---- bus lanes: inbound runs against the digitized line, so on a two-way street its curb lane is on the left
    sg = D('bussigns')['features']; s, k, off, gap = N.find([[x['geometry']['x'], x['geometry']['y']] for x in sg]); bs = collections.defaultdict(list); c = collections.Counter()
    for x, a, o in zip(sg, s, off):
        if a >= 0 and 'Right Lane' in (x['attributes']['SignDescription'] or ''): bs[a].append('r' if o > 0 else 'l')
    for i, (g, a) in enumerate(zip(seg, raw)):
        for f, side in (('BUSLANE_OUTBOUND', 'r'), ('BUSLANE_INBOUND', 'l')):
            v = a.get(f)
            if not v: continue
            rec = dict(t=dict(L1='curb', L2='offset', L3='double').get(v), hours=None); con = {0: 'two-way', None: 'unknown'}.get(g['oneway'], 'one-way, with traffic' if (g['oneway'] == 1) == (side == 'r') else 'one-way, against traffic'); c[f'{con} {v}'] += 1
            if g['oneway'] == 0 or con == 'one-way, with traffic': g['bus'][side] = rec
            else: g['bus'].setdefault('u', []).append(rec)
        if i in bs: c['signs on a recorded side'] += sum(g['bus'][q] is not None for q in bs[i]); c['signs elsewhere'] += sum(g['bus'][q] is None for q in bs[i])
    rep['bus'] = dict(c)
    # ---- parking lanes: the road record counts them, the block faces tell which side
    faces = collections.defaultdict(lambda: dict(l=[], r=[])); c = collections.Counter(); F = [x for x in D('parking')['features'] if (x.get('geometry') or {}).get('paths')]
    for x in F:
        a = x['attributes']; i = bykey.get(a['FIRST_BLOCKKEY'])
        if i is None: c['faces: block key not found'] += 1; continue
        q = np.array(seg[i]['xy'], float); d = q[-1] - q[0]; comp = dict(N=(0, 1), S=(0, -1), E=(1, 0), W=(-1, 0)).get(a['BLOCK_SIDE'])
        if comp is None or np.hypot(*d) < 5: c['faces: no compass side'] += 1; continue
        x2 = (d[1] * comp[0] - d[0] * comp[1]) / np.hypot(*d)
        if abs(x2) < .3: c['faces: compass side unclear'] += 1; continue
        side = 'r' if x2 > 0 else 'l'; p = np.array(max(x['geometry']['paths'], key=len), float); m = p[len(p) // 2] if len(p) > 2 else p.mean(0); s1, _, o1, _ = N.find([m]); c['faces: used'] += 1
        if s1[0] == i and abs(o1[0]) > 1: c['faces: drawn on the same side' if (o1[0] > 0) == (side == 'r') else 'faces: drawn on the other side'] += 1
        faces[i][side].append(a['PRK_POL'])
    for i, (g, a) in enumerate(zip(seg, raw)):
        n = a['TOTALPARKINGLANES']; f = faces.get(i)
        if g['road'] == 'ramp' or g['oneway'] is None and not n: c['lanes: unknown'] += 1; continue
        if n == 0: g['park'] = dict(l=0, r=0); c['lanes: none recorded'] += 1
        elif n >= 2: g['park'] = dict(l=1, r=1); c['lanes: both sides'] += 1
        elif f and bool(f['l']) != bool(f['r']): g['park'] = dict(l=int(bool(f['l'])), r=int(bool(f['r']))); c['lanes: one side, found from block face'] += 1
        elif f and f['l'] and f['r'] and len(set(f['l']) & {1, 2, 3}) != len(set(f['r']) & {1, 2, 3}) and min(len(set(f['l']) & {1, 2, 3}), len(set(f['r']) & {1, 2, 3})) == 0: q = 'l' if set(f['l']) & {1, 2, 3} else 'r'; g['park'] = dict(l=int(q == 'l'), r=int(q == 'r')); c['lanes: one side, found from parking policy'] += 1
        else: g['parkn'] = 1; c['lanes: one side, side unknown'] += 1
    rep['parking'] = dict(c)
    # ---- 2022 paint condition per block, and which blocks the survey found paint on
    pc = {}
    for x in D('paintcond')['features']: a = x['attributes']; pc.setdefault(a['BLOCKKEY'], []).append((a['YRM_2022_C'], a['WRM_2022_C']))
    c = collections.Counter(); km = collections.Counter()
    for i, (g, a) in enumerate(zip(seg, raw)):
        v = pc.get(a['BLOCKKEY']) if g['road'] == 'street' else None; yl = sum(q[2] - q[1] for q in g.get('_l', []) if q[0]['c'] == 'y'); seen = chk_seg[i]['seen'] = {}
        for q in g.get('_l', []): kk = q[0]['c'] + '_' + q[0]['p']; seen[kk] = round(seen.get(kk, 0) + q[2] - q[1])
        g['paint22'] = None if not v else dict(y=v[0][0], w=v[0][1]); y22 = None if not v or v[0][0] in ('No Data', 'No Data/Not striped', 'Inaccessible') else v[0][0] != 'Not striped'; ysv = yl > .3 * N.len[i]; dy = a.get('DOUBLEYELLOW_LINE') == 'Yes'
        if g['road'] == 'street': c[f'yellow: survey {int(ysv)}, condition 2022 {"?" if y22 is None else int(y22)}, road record {int(dy)}'] += 1
        g['len'] = round(float(N.len[i]), 1)
    rep['yellow'] = dict(sorted(c.items())); cat = json.loads((cache / 'catalogue.json').read_text())
    sources = []
    for i, n in enumerate(SRC):
        if not cat[n]['license'].startswith('CC-BY'): raise SystemExit(n + ': no open licence')      # nothing uncleared may enter records.json
        d = D(n); sources.append(dict(n=i + 1, name=d['meta']['name'], url=d['url'], item='https://opendata.dc.gov/datasets/' + cat[n]['item'], fetched=d['fetched'], edited=cat[n]['modified'], count=len(d['features']), terms='CC BY 4.0', credit=cat[n]['credit'] + ', DC Open Data'))
    for g in seg:
        g['date'] = cat['blocks']['modified'][:7]; g['src'] += ([3] if any(f[:9] == 'BIKELANE_' for f in g['raw']) else []) + ([4] if g['paint22'] else [])
    car = [[[round(p[0], 2), round(p[1], 2)] for p in r] for x in D('streetcar')['features'] for r in x['geometry']['paths']]; made = time.strftime('%Y-%m-%dT%H:%M'); out = ROOT / 'build/marks'; out.mkdir(parents=True, exist_ok=True)
    rate = rates(seg, chk_seg, N, rep); put(out / 'records.json', dict(made=made, version=3, sources=sources, seg=[{k: v for k, v in g.items() if k[0] != '_'} for g in seg], pts=oldpts, xw=[], streetcar=car)); FLAG = 'survey-uncleared'
    for l in lines: l['origin'] = FLAG
    put(out / 'stripes.json', dict(made=made, origin=FLAG, rule='CHECKING ONLY. No terms were found for this survey, so nothing in this file may be copied into anything that ships.', url=REST + Q, about='lines[].on: [segment id, from m, to m, middle offset right of the line, offset at start, offset at end, samples of 3 m]. pts: [x, y, kind, null, month, origin, segment id, m along, m right, nearest end, unsure]. seg: metres of paint per kind and bike symbols', lines=lines, pts=pts, seg={seg[i]['id']: v for i, v in chk_seg.items()}))
    put(out / 'rates.json', rate); rep['rates'] = rate; (cache / 'records-report.json').write_text(json.dumps(rep, indent=1)); print(json.dumps(rep, indent=1))

def rates(seg, chk, N, rep):
    """How often the catalogued records agree with the 2024/25 paint survey. Only counts leave this function: no place, line or side of the survey."""
    T = {}; CLS = {11: 'freeway', 12: 'freeway', 14: 'principal arterial', 16: 'minor arterial', 17: 'collector', 18: 'collector', 19: 'local'}
    def add(t, k, ok): r = T.setdefault(t, {}).setdefault(k, [0, 0]); r[0] += bool(ok); r[1] += 1
    err = collections.defaultdict(list)
    for i, g in enumerate(seg):
        if g['road'] != 'street' or g['own'] != '1' or g['len'] < 40: continue
        S = chk[i]; L = g.get('_l', []); any_ = bool(L or g.get('_p')); n = g['len']; lan = g['lanes']; tot = (lan['f'] or 0) + (lan['b'] or 0) + (lan['c'] or 0) + lan.get('s', 0); ow = g['oneway']; cl = CLS.get(g['cls'], '?'); run = lambda f: sum(q[2] - q[1] for q in L if f(q)); add('survey reached the block (any line or point), by class', cl, any_)
        if not any_ or ow is None or not tot: continue
        yel = run(lambda q: q[0]['c'] == 'y') > .4 * n; dbl = run(lambda q: q[0]['c'] == 'y' and q[0]['p'].startswith('double')) > .4 * n; wd = 'one-way' if ow else 'two-way'; rec = 'record says double yellow' if g['raw'].get('DOUBLEYELLOW_LINE') else 'record silent'; p22 = (g['paint22'] or {}).get('y'); p22 = 'not striped 2022' if p22 == 'Not striped' else 'no 2022 data' if p22 in (None, 'No Data', 'No Data/Not striped', 'Inaccessible') else 'yellow rated 2022'
        add('yellow line on at least 40% of the block: by direction, class, lanes', f'{wd}, {cl}, {min(tot, 4)}{"+" if tot > 3 else ""} lanes', yel)
        if ow == 0: add('yellow line, two-way: by road record and 2022 condition', f'{rec}, {p22}', yel); add('yellow line, two-way, lanes >= 2', 'all', yel) if tot >= 2 else None
        if yel and ow == 0: add('where there is yellow on a two-way street, it is a double line', cl, dbl); add('where there is yellow on a two-way street, it is a double line', rec, dbl)
        if yel and ow == 0 and g['width'] and not g['median']:
            q = max((q for q in L if q[0]['c'] == 'y'), key=lambda q: q[2] - q[1]); err['yellow line distance from the centre line, m'].append(abs(q[3])); add('yellow within 0.6 m of the centre line', 'equal lanes each way' if lan['f'] == lan['b'] else 'unequal lanes', abs(q[3]) < .6)
        for d, m in (('f', lan['f'] or 0), ('b', lan['b'] or 0)):
            if m and (ow == 0 or (ow == 1) == (d == 'f')):
                add(f'white lane line (dashed) on at least 30% of the block, {wd}', f'{min(m, 4)} lanes that way', run(lambda q: q[0]['c'] == 'w' and q[0]['p'] in ('dash', 'double_dash') and (ow or (q[3] > .5) == (d == 'f') and abs(q[3]) > .5)) > .3 * n)
        if ow == 0 and tot == 2: add('white dashed line on at least 30% of the block', 'two-way, 2 lanes', run(lambda q: q[0]['c'] == 'w' and q[0]['p'] == 'dash') > .3 * n)
        bikes = bool(S['bikesym']['l'] + S['bikesym']['r']) or any(k[:9] == 'BIKELANE_' for k in g['raw']) 
        if not bikes and g['width']:
            for q in 'lr':
                if g['park'][q] is None: continue
                edge = g['width'] / 2 - (g['parkw'][q] or 2.4) if g['park'][q] else None; near = run(lambda z: z[0]['c'] == 'w' and z[0]['p'] == 'solid' and (z[3] > 0) == (q == 'r') and abs(z[3]) > 2 and (edge is None or abs(abs(z[3]) - edge) < 1.2)) > .3 * n
                add('white solid line near the parking edge, no bike lane' if g['park'][q] else 'white solid edge line, no parking recorded, no bike lane', cl, near)
        for end in ('from', 'to'):
            sb = any(z[0] == 'stopbar' and (z[1] > n / 2) == (end == 'to') for z in g.get('_p', [])); xw = any(z[0] == 'crosswalk' and (z[1] > n / 2) == (end == 'to') for z in g.get('_p', [])); old = {z[0] for z in g.get('_o', []) if (z[1] > n / 2) == (end == 'to')}; ox = any(z.startswith('crosswalk') for z in old); inn = ow == 0 or (ow == 1) == (end == 'to')
            add('stop bar at the end of a block that traffic runs toward' if inn else 'stop bar at the end that traffic leaves (one-way)', cl, sb); add('crosswalk at a block end', cl, xw)
            add('stop bar in the survey, by old DDOT point', 'old stop bar point' if 'stopbar' in old else 'no old point', sb) if inn else None; add('crosswalk in the survey, by old DDOT point', 'old crosswalk point' if ox else 'no old point', xw)
        if ow == 0 and tot >= 2: o = any(z[0] == 'centerline' for z in g.get('_o', [])); add('yellow line, two-way, by old DDOT centerline point', 'old centerline point' if o else 'no old point', yel)
        if ow and n >= 50:
            z = [(q[1] > n / 2) == (ow == 1) for q in g.get('_p', []) if q[0] == 'stopbar' and not q[3] and min(q[1], n - q[1]) < 20]
            if z and all(z) or z and not any(z): add('one-way direction: all stop bars sit at the end the record says traffic runs to', 'contraflow or two-way bikeway' if any(k in g['raw'] for k in ('BIKELANE_CONTRAFLOW', 'BIKELANE_DUAL_PROTECTED')) else 'plain', all(z))
        if ow == 0:
            for z in g.get('_p', []):
                if z[0] == 'stopbar' and not z[3] and abs(z[2]) > 1.2 and min(z[1], n - z[1]) < 20: add('two-way: stop bar sits right of the line for traffic running with it, left for traffic against it', 'all', (z[2] > 0) == (z[1] > n / 2))
    pack = lambda r: dict(yes=r[0], of=r[1], share=round(r[0] / r[1], 3)); out = {t: {k: pack(v) for k, v in sorted(d.items())} for t, d in T.items()}
    q = np.array(err['yellow line distance from the centre line, m']); out['yellow line distance from the centre line, m, two-way without median'] = dict(blocks=len(q), median=round(float(np.median(q)), 2), p90=round(float(np.percentile(q, 90)), 2)); out['bike lane sides'] = rep['bike checks']; out['bus lane side: "right lane buses and bikes only" signs beside a recorded bus lane'] = dict(same_side=rep['bus'].get('signs on a recorded side'), no_recorded_lane_there=rep['bus'].get('signs elsewhere'))
    return dict(about='Checks of the catalogued DC records against the DDOT paint survey of Nov 2024 to Mar 2025 (used for checking only). DDOT-owned streets, blocks of 40 m or more that the survey reached. yes / of = blocks, block sides or block ends as named.', rates=out)

if __name__ == '__main__':
    if len(sys.argv) < 3 or sys.argv[1] not in ('fetch', 'build'): sys.exit(__doc__)
    globals()[sys.argv[1]](pathlib.Path(sys.argv[2]), *([sys.argv[3:]] if sys.argv[3:] else []))
