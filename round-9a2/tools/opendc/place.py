"""Step 1 of the Open DC conversion. Reads the placement files of a downloaded Open DC copy and writes one plain file for our map.
python3 -I place.py OPENDC_DIR OUT_DIR       (needs numpy and pillow)
Theirs: x = E - 396943, z = 135739 - N, real heights. Ours: x = E - 399000, z = 138000 - N, flat ground. Nothing is moved sideways; only the height of the ground is taken out."""
import sys; sys.path.insert(0,str(__import__('pathlib').Path(__file__).resolve().parent))
import json,gzip,struct,math,collections,numpy as np
from pathlib import Path
import transit
from seventeenth import AREA,trace; from dupont_lanes import all_; from sheet import save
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
# --- bike lanes. Open DC's paint is not used: beside the District's 2025 aerial photo it was less exact than our own markings, and it had R Street's lane on the wrong side.
# 17th Street is our tracing; elsewhere our own markings stay and only missing lines are added.
TR,PO=trace(); SH=all_(); a=AREA; B=[[0,round(e-3000,3),.055,round(-n,3),0.] for e,n in PO]+[[0,round(e-399000,3),.055,round(138000-n,3),0.] for s in SH for e,n in s.P]
n=save(OUT,(E0,N0,E1,N1),SH,[(tuple((e+396000,q+138000) for e,q in t),k) for t,k in TR],[[(x+396000,y+138000) for x,y in((a[0],a[1]),(a[2],a[1]),(a[2],a[3]),(a[0],a[3]))]]); print('posts between the lanes',len(B))
# --- Capital Bikeshare stations, their rows as Open DC read them off the aerial photo, and Metro's two Dupont entrances
for x,z,name,cap,yaw,k,two,road,conf,end,_,skip in json.loads((D/'cabi.json').read_text()):
    if TI[0]*256<x<(TI[-1]+1)*256 and TJ[0]*256<z<(TJ[-1]+1)*256: P+=transit.bikeshare(x+DX,z+DZ,yaw,k,two,end,(1 if road[0]>=road[1] else -1) if isinstance(road,list) else None,skip); print('bikeshare',name,k*(1+two),'of',cap,['by rule','faint in the photo','read off the photo'][conf])
J=json.loads((D/'metro_entrances.json').read_text()); METRO=[transit.entrance(e['x']+DX,e['z']+DZ,e['yaw'],**{k:v for k,v in e.items() if k not in('x','y','z','yaw')}) for e in J['entrances'] if e['station']=='Dupont Circle']
for e in J['elevators']:
    if e['station']=='Dupont Circle': P.append(['lift',round(e['x']+DX,3),.16,round(e['z']+DZ,3),-2.1619,1,1,[0]*4,''])
# --- outdoor dining shelters in the 17th Street curb strip. The map has them as buildings, so it drew brick boxes. Outline from the map, roof color from the photo, the rest a plain guess.
ROOF=[(0,668.35,277.5,2.9,11.6,'#e4e4e0'),(10,668.35,196.3,3.2,10.4,'#e4e4e0'),(2725,667.45,42.35,2.4,14.5,'#a9aeb0')]
json.dump(dict(id='dupont',box=[E0-399000,138000-N1,E1-399000,138000-N0],props=P,signs=S,posts=Q,bars=B,keys=list(keys),paint=n,metro=METRO,sheds=[[round(e-3000,2),.055,round(-n_,2),0.,w,l,c] for _,e,n_,w,l,c in ROOF],hide=[['264_92',r[0]] for r in ROOF]+[['264_91',413]]),open(OUT/'place.json','w'),separators=(',',':'))
