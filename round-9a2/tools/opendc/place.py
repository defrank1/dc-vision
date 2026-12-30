"""Step 1 of the Open DC conversion. Reads the placement files of a downloaded Open DC copy and writes one plain file for our map.
python3 -I place.py OPENDC_DIR OUT_DIR       (needs numpy, shapely, pillow; queries DDOT's bicycle lane layer once)
Theirs: x = E - 396943, z = 135739 - N, real heights. Ours: x = E - 399000, z = 138000 - N, flat ground. Nothing is moved sideways; only the height of the ground is taken out."""
import sys; sys.path.insert(0,str(__import__('pathlib').Path(__file__).resolve().parent))
import json,gzip,struct,math,collections,urllib.request,urllib.parse,numpy as np
from pathlib import Path
from shapely.geometry import LineString,Point,box
from shapely.ops import unary_union
from shapely import contains_xy
from PIL import Image,ImageDraw
from seventeenth import AREA,trace
SRC,OUT=Path(sys.argv[1]),Path(sys.argv[2]); OUT.mkdir(parents=True,exist_ok=True); D=SRC/'public/data'
TI,TJ=range(-4,0),range(-11,-8)                         # whole Open DC tiles: Dupont Circle to 16th Street, about M to S Street
DX,DZ=396943-399000,138000-135739                       # add to theirs to get ours
E0,E1=396943+TI[0]*256,396943+(TI[-1]+1)*256; N0,N1=135739-(TJ[-1]+1)*256,135739-TJ[0]*256
T=dict(f32='f4',u32='u4',i32='i4',u16='u2',i16='i2',u8='u1',i8='i1')
def load(f):
    b=f.read_bytes(); b=gzip.decompress(b) if b[:2]==b'\x1f\x8b' else b; l=struct.unpack_from('<I',b,4)[0]; h=json.loads(b[8:8+l]); o=8+l
    return h['meta'],{k:np.frombuffer(b,T[v['t']],v['c']*v['n'],o+v['o']).reshape(-1,v['n']) for k,v in h['bufs'].items()}
cfg={}; exec('\n'.join(l for l in (SRC/'pipeline/config.py').read_text().split('\n') if l.split('=')[0].strip() in('I0,I1','J0,J1','I0,I1,J0,J1','TILE','XMIN,XMAX','ZMIN,ZMAX')),cfg)
m,b=load(D/'terrain.bin'); H=b['h'].reshape(m['h_'],m['w'])*m['scale']; ST=m['step']
def terr(x,z):
    fx,fz=(x-cfg['XMIN'])/ST,(z-cfg['ZMIN'])/ST; i,j=int(fx),int(fz); u,v=fx-i,fz-j; return (H[j,i]*(1-u)+H[j,i+1]*u)*(1-v)+(H[j+1,i]*(1-u)+H[j+1,i+1]*u)*v
# --- furniture. What Open DC made up for atmosphere stays out: banners, birds, scaffolds, food trucks, cafe tables, road works, news boxes, planters, scooters.
KEEP='globe1 globe2 tear1 tear2 cobra cobra2 cobrawood sigpost mast7 mast10 sighead pedhead cabinet shelter busflag meter paykiosk rack hydrant benchwood bench trash recycle bollard'.split()
TY=json.loads((SRC/'src/models/props/types.json').read_text()); P=[]; C=collections.Counter(); left=collections.Counter(); off=[]
for i in TI:
    for j in TJ:
        m,b=load(D/f'props/{i}_{j}.bin')
        for k in range(len(b['t'])):
            t=TY[b['t'][k,0]]
            if t not in KEEP: left[t]+=1; continue
            x,z,y=i*256+b['p'][k,0]/64,j*256+b['p'][k,1]/64,b['y'][k,0]/64; h=y-terr(x,z); hung=t in('sighead','pedhead'); off.append(h) if not hung else 0
            P.append([t,round(x+DX,3),round(max(h,.5)if hung else .16,3),round(z+DZ,3),round(b['r'][k,0]/65536*2*math.pi,4),b['s'][k,0]/128,b['s'][k,1]/128,[int(v) for v in b['a'][k]],m['texts'][b['a'][k,0]] if t=='busflag' else '']); C[t]+=1
print('furniture',dict(C)); print('left out',dict(left)); print('height over terrain, 2/50/98 percent',np.percentile(off,[2,50,98]).round(2))
# --- signs
S=[]; Q=[]; keys={}
for i in TI:
    for j in TJ:
        m,b=load(D/f'signs/{i}_{j}.bin'); pp=b['pp']/64; gx,gz=i*256,j*256
        for k in range(len(pp)):
            x,y,z=pp[k,0]+gx,pp[k,1],pp[k,2]+gz; h=y-terr(x,z); h=.16 if h<.7 else h; t=int(b['pt'][k,0]); Q.append([round(x+DX,3),round(h,3),round(z+DZ,3),round(b['pr'][k,0]/65536*2*math.pi,4),t,b['ps'][k,0]/200,b['ps'][k,1]/200])
        for k in range(len(b['k'])):
            key=m['keys'][b['k'][k,0]]
            if key.split('~')[0]=='metro': continue     # carries Metro's mark
            x,y,z=b['p'][k]/64; x+=gx; z+=gz; S.append([keys.setdefault(key,len(keys)),round(x+DX,3),round(y-terr(x,z),3),round(z+DZ,3),round(b['r'][k,0]/65536*2*math.pi,4)])
print('sign plates',len(S),'faces',len(keys),'posts',len(Q))
# --- what stands in the bike lane buffers
m,b=load(D/'bikeway.bin'); B=[]
for (x,y,z,r),t in zip(b['p'],b['t'][:,0]):
    e,n=x+396943-396000,135739-z-138000
    if AREA[0]<e<AREA[2] and AREA[1]<n<AREA[3]: continue  # 17th Street is traced from the photo instead
    if TI[0]*256<=x<(TI[-1]+1)*256 and TJ[0]*256<=z<(TJ[-1]+1)*256: B.append([int(t),round(float(x)+DX,3),.055,round(float(z)+DZ,3),round(float(r),4)])
TR,PO=trace(); B+=[[0,round(e-3000,3),.055,round(-n,3),0.] for e,n in PO]
print('bike lane barriers',len(B),collections.Counter(q[0] for q in B))
# --- streets with bike lanes: there Open DC's paint, measured on the District's 2025 aerial photo, stands in for ours. Everywhere else ours stays.
q=dict(where='1=1',geometry=f'{E0},{N0},{E1},{N1}',geometryType='esriGeometryEnvelope',inSR=26985,outSR=26985,outFields='*',returnGeometry='true',f='json')
R=json.loads(urllib.request.urlopen('https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Transportation_Bikes_Trails_WebMercator/MapServer/2/query?'+urllib.parse.urlencode(q)).read()); L=[]
for f in R['features']:
    a={k.upper():v for k,v in f['attributes'].items()}; L+=[(a.get('ROUTENAME') or '?',LineString(p)) for p in f['geometry']['paths']]
print('streets with bike lanes',sorted({n for n,_ in L}))
W=2.; im=Image.new('L',(int((E1-E0)*W),int((N1-N0)*W))); d=ImageDraw.Draw(im); by=collections.defaultdict(list); [by[n].append(g) for n,g in L]
Z=unary_union([g.buffer(9.5,cap_style=2) for _,g in L]); J=[]
subs=json.loads(urllib.request.urlopen('https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Transportation_Streets_Centerline/MapServer?f=json').read()) if 0 else None
ends=collections.Counter(); 
for _,g in L:
    for p in(g.coords[0],g.coords[-1]): ends[(round(p[0]),round(p[1]))]+=1
Z=unary_union([Z,box(AREA[0]+396000,AREA[1]+138000,AREA[2]+396000,AREA[3]+138000)]+[Point(p).buffer(19) for p in ends]).intersection(box(E0,N0,E1,N1))
for g in getattr(Z,'geoms',[Z]):
    f=lambda r:[((x-E0)*W,(N1-y)*W) for x,y in r.coords]; d.polygon(f(g.exterior),fill=255); [d.polygon(f(r),fill=0) for r in g.interiors]
im.convert('1').save(OUT/'bikes.png',optimize=True)
KIND={(205,204,197):0,(196,142,38):1,(70,150,74):2}; V=[]; K=[]
for i in TI:
    for j in TJ:
        m,b=load(D/f'ground/{i}_{j}.bin'); p=b['mpos'].astype(float); x=p[:,0]*m['q']+m['x']; z=p[:,2]*m['q']+m['z']; ix=b['midx'][:,0].reshape(-1,3); c=b['mcol'][ix[:,0],:3]; kd=np.array([KIND.get(tuple(int(v) for v in q),-1) for q in c])
        e,n=x[ix].mean(1)+396943,135739-z[ix].mean(1); ok=(kd>=0)&contains_xy(Z,e,n)&~((e>AREA[0]+396000)&(e<AREA[2]+396000)&(n>AREA[1]+138000)&(n<AREA[3]+138000)); V.append(np.stack([x[ix[ok]]+DX,z[ix[ok]]+DZ],-1).reshape(-1,2)); K.append(np.repeat(kd[ok],3))
V.append(np.array([[e-3000,-n] for t,_ in TR for e,n in t])); K.append(np.array([k for _,k in TR for _ in range(3)])); print('17th Street traced',len(TR),'triangles',len(PO),'posts')
V=np.concatenate(V).astype('f4'); K=np.concatenate(K).astype('u1'); print('paint triangles',len(K)//3,'green',int((K==2).sum()//3),'yellow',int((K==1).sum()//3))
(OUT/'paint.bin').write_bytes(V.tobytes()+K.tobytes())
json.dump(dict(box=[E0-399000,138000-N1,E1-399000,138000-N0],props=P,signs=S,posts=Q,bars=B,keys=list(keys),paint=len(K)),open(OUT/'place.json','w'),separators=(',',':'))
