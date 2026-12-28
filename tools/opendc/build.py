#!/usr/bin/env python3
"""Union Station for this map, from the MIT-licensed model in gregmiller00/open-dc.
Reads that project's own baked detail levels 1 and 2 (public/data/landmarks/unionstation.{1,2}.bin, made by its tools/bake.mjs from landmarks/unionstation.mjs).
Drops: the train platforms (the city maps them as other structures), everything below ground, faces nobody can see from outside.
Writes out/unionstation-opendc.bin (gzip). Run: python3 build.py   Needs numpy and gcc."""
import gzip,json,math,struct,subprocess,os,numpy as np
from probe import load
H=os.path.dirname(os.path.abspath(__file__)); TMP=H+'/tmp'; OUT=H+'/out'; os.makedirs(TMP,exist_ok=True); os.makedirs(OUT,exist_ok=True)
COMMIT=subprocess.run(['git','-C',H+'/src','rev-parse','HEAD'],capture_output=True,text=True).stdout.strip()
FRONT=math.radians(195.9); ORIGIN=[round(396943+2506.2,2),round(135739+840.0,2)]          # meta.x, -meta.z and meta.front of the model; frame origin from its src/core/frame.js
CUT=-140.; S=1800
def world(P): c,s=math.cos(FRONT),math.sin(FRONT); return np.c_[-c*P[:,0]+s*P[:,2], s*P[:,0]+c*P[:,2], P[:,1]]    # -> east, north, up
def views(near):
    V=[]; fw=lambda az,el:np.array([math.sin(az)*math.cos(el),-math.sin(el),math.cos(az)*math.cos(el)])
    def add(eye,f,scale,p):
        r=np.cross(f,[0,1,0]) if abs(f[1])<.999 else np.array([1.,0,0]); r/=np.linalg.norm(r); V.append([*eye,*r,*np.cross(r,f),*f,scale,p,0,.3])
    for el in (1,8,20,38,60,89):
        for i in range(1 if el>80 else 32): add(np.array([0,15,-65.]),fw(i/32*2*math.pi+el*.01,math.radians(el)),S/260,0)
    if near:
        for i in range(24):                                                                                       # low and close, along the front
            x=-92+i*8
            for z,y in((12,1.7),(40,12)):
                for a in(-.9,0,.9): add(np.array([x,y,z]),fw(math.pi+a,-.1 if y<5 else 0),S/2.2,1)
    return np.array(V,'f4')
def seen(T,near):
    open(TMP+'/tri.bin','wb').write(struct.pack('<i',len(T))+T.astype('f4').tobytes()); v=views(near); open(TMP+'/views.bin','wb').write(struct.pack('<i',len(v))+v.tobytes())
    subprocess.run([TMP+'/vis',TMP+'/tri.bin',TMP+'/views.bin',TMP+'/hits.bin'],check=True); return np.fromfile(TMP+'/hits.bin','i4')
def level(l,minhits,near,minarea=0):
    m,o=load('unionstation',l); P=o['pos'][:,:3]*m['scale']; I=o['idx'].reshape(-1,3).astype(int); C=o['col'][I[:,0]][:,:3]; T=P[I]; n0=len(T)
    k=(T[:,:,2].min(1)>CUT)&(T[:,:,1].max(1)>.03); T,C=T[k],C[k]; n1=len(T); h=seen(T,near); A=np.linalg.norm(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),axis=1)/2
    k=(h>=minhits)&(A>minarea); T,C=T[k],C[k]; print(f'level {l}: {n0} triangles, {n1} above ground without platforms, {len(T)} kept')
    Q=np.round(world(T.reshape(-1,3))*50).astype(int).reshape(-1,3,3)                                                                               # 2 cm steps
    ok=np.array([len({tuple(p) for p in t})==3 for t in Q.tolist()]); Q,C=Q[ok],C[ok]; return (Q,C) if near else tuple(np.concatenate(a) for a in zip((Q,C),backs()))
def backs():                                                                 # ours: one dark panel behind the three central arches, which the far level leaves open to the sky
    T=np.array([[[-28.4,0,-14],[28.4,0,-14],[28.4,16,-14]],[[-28.4,0,-14],[28.4,16,-14],[-28.4,16,-14]]],float)
    return np.round(world(T.reshape(-1,3))*50).astype(int).reshape(-1,3,3),np.tile([43,55,58],(len(T),1))
def pack(levels):
    pal={}; parts=[]; info=[]
    for Q,C in levels:
        col=np.array([pal.setdefault(tuple(c),len(pal)) for c in C.tolist()]); order=np.argsort(col,kind='stable'); key={}; V=[]; X=[]
        for t in order:
            for p in Q[t].tolist():
                k=(*p,int(col[t])); i=key.get(k)
                if i is None: i=key[k]=len(V); V.append(k)
                X.append(i)
        V=np.array(V); X=np.array(X); assert len(V)<65536 and abs(V[:,:3]).max()<32768
        idx=X.astype('<u2')
        parts+= [V[:,:3].astype('<i2').T.tobytes(), idx.tobytes(), V[:,3].astype('u1').tobytes()]; info.append({'vertices':len(V),'triangles':len(X)//3})
    return parts,info,pal
if __name__=='__main__':
    subprocess.run(['gcc','-O3','-march=native','-ffast-math',H+'/vis.c','-o',TMP+'/vis','-lm'],check=True)
    parts,info,pal=pack([level(1,3,True),level(2,12,False,1.2)])
    head={'name':'Union Station','format':'USM1: u32 magic, u32 header length, header, then per level: east, north, up as i16 (each axis in turn), indexes u16, palette number u8; all little-endian, sections padded to 2 bytes','crs':'EPSG:26985, metres','origin':ORIGIN,'unit':.02,
      'source':'https://github.com/gregmiller00/open-dc','commit':COMMIT,'files':['landmarks/unionstation.mjs','public/data/landmarks/unionstation.1.bin','public/data/landmarks/unionstation.2.bin'],
      'license':'MIT','attribution':'Copyright (c) 2026 Open DC contributors','credits':['Shape follows District of Columbia building footprints and heights, DC Office of the Chief Technology Officer, CC BY 4.0, changed'],
      'changes':'Platforms, underground parts and unseen faces removed; positions rounded to 2 cm; materials reduced to flat colors. In the far level, one dark panel behind the central arches is added.','levels':info,'palette':['#%02x%02x%02x'%c for c in pal]}
    j=json.dumps(head,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); body=b''.join(p+b'\0'*(len(p)%2) for p in parts)
    raw=b'USM1'+struct.pack('<I',len(j))+j+body; z=gzip.compress(raw,9,mtime=0); open(OUT+'/unionstation-opendc.bin','wb').write(z); print(info,len(raw),'raw',len(z),'bytes on disk',len(pal),'colors')
