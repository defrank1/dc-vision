"""One observed roof color per building, from the 2025 city photo clipped to its outline. Shadowed pixels are left out. site/look/roofs.bin: per tile, 3 bytes per building in tile order."""
import json,numpy as np,cv2,os
S='app/site/'; C=json.load(open(S+'city.json')); TS=1500; idx={}; out=bytearray(); st=[0,0]
def und(a): p=np.cumsum(np.array(a,float).reshape(-1,2),0)/10; return p
for tx,ty,*_ in C['tiles']:
    d=json.load(open(f'{S}tiles/{tx}_{ty}.json')); I=cv2.imread(f'{S}photo/{tx}_{ty}.jpg'); n=I.shape[0]; k=n/TS*2; I=cv2.resize(I,None,fx=2,fy=2,interpolation=cv2.INTER_LINEAR); idx[f'{tx}_{ty}']=[len(out),len(d['b'])]
    for b in d['b']:
        R=[und(r) for r in b[3:]]; x0,y0=np.floor(R[0].min(0)*k).astype(int)-1; x1,y1=np.ceil(R[0].max(0)*k).astype(int)+1
        X0,X1=max(0,x0),min(2*n,x1); Y0,Y1=max(0,2*n-y1),min(2*n,2*n-y0)
        if X1-X0<3 or Y1-Y0<3: out+=bytes([150,148,143]); st[1]+=1; continue
        m=np.zeros((Y1-Y0,X1-X0),np.uint8); pt=[np.round(np.c_[r[:,0]*k-X0,(2*n-r[:,1]*k)-Y0]).astype(np.int32) for r in R]; cv2.fillPoly(m,pt,1); e=cv2.erode(m,np.ones((3,3),np.uint8),iterations=2)
        if e.sum()<12: e=m
        p=I[Y0:Y1,X0:X1][e>0].astype(np.float32)
        if len(p)<4: out+=bytes([150,148,143]); st[1]+=1; continue
        l=p@np.array([.11,.59,.30],np.float32); t=np.percentile(l,45); q=np.median(p[l>=t],0); g=q.mean(); q=g+(q-g)*(.55 if g>185 else .85); out+=bytes(int(v) for v in np.clip(q[::-1],0,255)); st[0]+=1
open(S+'look/roofs.bin','wb').write(out); json.dump(idx,open(S+'look/roofs.json','w'),separators=(',',':')); a=np.frombuffer(bytes(out),np.uint8).reshape(-1,3); L=a@np.array([.3,.59,.11]); print(st,len(out),'luma pct',np.percentile(L,[5,25,50,75,95]).round())
