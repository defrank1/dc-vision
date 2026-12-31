"""Every Metrobus route in the District, its stops in order and where its buses go, from Metro's public rider pages (www.wmata.com/ridertools/route/ROUTE).
python3 -I routes_fetch.py CITY_DIR   -> CITY_DIR/wmata.json. One request at a time, 1.2 s apart; finished pages are never asked for again. Reading of the page after Open DC's pipeline/bus_times.py (MIT)."""
import sys,json,re,time,subprocess,base64,urllib.parse; from pathlib import Path; from city_fetch import get,G
F=Path(sys.argv[1])/'wmata.json'; D=json.loads(F.read_text()) if F.exists() else dict(routes={},read={},none=[])
def page(u):
    for k in range(3):
        time.sleep(1.2); t=subprocess.run(['curl','-sL','-m','45',u],capture_output=True,text=True).stdout; P=re.findall(r'self\.__next_f\.push\(\[1,"(.*?)"\]\)</script>',t,re.S)
        if P: return ''.join(json.loads('"'+p+'"',strict=False) for p in P)
        time.sleep(5*(k+1))
    return ''
def info(s):
    for m in re.finditer(r'\{"lineInfo":',s):
        try: o=json.JSONDecoder().raw_decode(s[m.start():])[0]['lineInfo']
        except ValueError: continue
        if o and 'mergedPattern' in o: return o
L=get(G+'Transportation_Rail_Bus_WebMercator/MapServer/59/query' if len(sys.argv)<3 else sys.argv[2],dict(where='1=1',outFields='ROUTE',returnGeometry='false',returnDistinctValues='true')); names=sorted({f['attributes']['ROUTE'] for f in L['features']}); print(len(names),names,flush=True)
for r in names:
    for d in(0,1):
        k=f'{r}|{d}'
        if k in D['routes'] or k in D['none']: continue
        o=info(page(f'https://www.wmata.com/ridertools/route/{urllib.parse.quote(r.lower())}?directionId={d}'))
        if not o: D['none'].append(k); print('no page',k,flush=True); continue
        M=o['mergedPattern']; md=M['directionId']; P={}
        for p in o['mergedPatternOptions']+o['lineInfo']['patterns']:
            if isinstance(p,dict) and isinstance(p.get('trips'),list) and p['directionId']==md: P[p['headsign']]=max(P.get(p['headsign'],0),len(p['trips']))
        S=[[int(x['gtfsId'].split(':')[1]),x['name'],list(P)] for x in M['stops']]; D['routes'][k]=dict(color=o['lineInfo']['color'],md=md,heads=P,stops=S); D['read'][k]=time.strftime('%Y-%m-%d'); F.write_text(json.dumps(D)); print(k,md,len(S),P,flush=True)
print('done',flush=True)
