"""High-resolution roof pilot. For each test area: 2025 city photo at 15 cm, moved per building to undo lean, clipped to outlines, tones reduced to surface color.
Rooftop equipment comes from the 2024 laser where it stands above the modeled roof."""
import json,struct,sys,os,io,time,numpy as np,cv2,requests,tifffile
from cams import P,V; from ort import get
S='app/site/'; TS=1500; RES=.15; HALF=150; LX,LY=-.45,-1.4
def und(a): return np.cumsum(np.array(a,float).reshape(-1,2),0)/10
def shapes(tx,ty):
    D=open(f'{S}shape/{tx}_{ty}.bin','rb').read(); N=struct.unpack('<I',D[4:8])[0]; o=8+N*10; R=[]
    for k in range(N):
        nv,nt,ne=struct.unpack('<3H',D[8+k*6:14+k*6])
        if not nv: R.append(None); continue
        A=np.frombuffer(D[o:o+nv*6],'<i2').reshape(-1,3)*.05; o+=nv*6; w=1 if nv<256 else 2; I=np.frombuffer(D[o:o+(nt*3+ne*2)*w],np.uint8 if w==1 else '<u2'); o+=(nt*3+ne*2)*w; R.append((A,I[:nt*3].reshape(-1,3)))
    return R
def lid(n,b):
    f=f'ort/{n}_{b[0]}_{b[1]}.npy'
    if not os.path.exists(f):
        r=requests.get(f'https://imagery.dcgis.dc.gov/dcgis/rest/services/Lidar/{n}/ImageServer/exportImage',params=dict(bbox=','.join(map(str,b)),bboxSR=26985,imageSR=26985,size=f'{b[2]-b[0]},{b[3]-b[1]}',format='tiff',pixelType='F32',interpolation='RSP_NearestNeighbor',f='image'),timeout=120); np.save(f,tifffile.imread(io.BytesIO(r.content)))
    return np.load(f)
rep=[]; man={}
for key in (sys.argv[1:] or P):
    t0=time.time(); cx,cy=round(V[key+'_air']['x']/10)*10,round(V[key+'_air']['y']/10)*10; X0,Y0,X1,Y1=cx-HALF,cy-HALF,cx+HALF,cy+HALF; M=12
    I=get(X0-M,Y0-M,X1+M,Y1+M,RES); dl=time.time()-t0; H,W=I.shape[:2]; g=cv2.GaussianBlur(cv2.cvtColor(I,cv2.COLOR_BGR2GRAY),(0,0),1.2).astype(np.float32); gm=np.hypot(cv2.Sobel(g,5,1,0),cv2.Sobel(g,5,0,1)); gm=np.minimum(gm,60)
    b=(X0-M,Y0-M,X1+M,Y1+M); DS=lid('DSM_2024',b); DT=lid('Hydro_Enforced_DTM_2024',b); px=lambda p:np.c_[(p[:,0]-X0+M)/RES,(Y1+M-p[:,1])/RES]
    B=[]
    for tx in range(X0//TS,(X1-1)//TS+1):
        for ty in range(Y0//TS,(Y1-1)//TS+1):
            d=json.load(open(f'{S}tiles/{tx}_{ty}.json')); sh=shapes(tx,ty)
            for i,q in enumerate(d['b']):
                r=[und(z)+[tx*TS,ty*TS] for z in q[3:]]; mn,mx=r[0].min(0),r[0].max(0)
                if mx[0]<X0 or mn[0]>X1 or mx[1]<Y0 or mn[1]>Y1: continue
                B.append(dict(k=f'{tx}_{ty}',i=i,r=r,h=q[1]/10,sh=sh[i],o=(tx*TS,ty*TS)))
    def edge(r):
        q=np.vstack([r,r[:1]]); o=[]; 
        for a,c in zip(q,q[1:]):
            L=np.hypot(*(c-a)); n=max(1,int(L/.25)); o.append(a+(c-a)*(np.arange(n)[:,None]/n))
        return np.vstack(o)
    def score(E,dx,dy): p=px(E+[dx,dy]).round().astype(int); ok=(p[:,0]>=0)&(p[:,0]<W)&(p[:,1]>=0)&(p[:,1]<H); return gm[p[ok,1],p[ok,0]].mean() if ok.sum()>10 else 0
    # pass 1: search freely on confident, taller buildings; fit lean as height times a plane
    F=[]
    for q in B:
        A=abs(cv2.contourArea(q['r'][0].astype(np.float32)-q['r'][0][0].astype(np.float32))); q['A']=A
        if A<60: continue
        E=edge(q['r'][0]); m=min(6,1+.22*q['h']); G=[(score(E,x,y),x,y) for x in np.arange(-m,m+.01,.3) for y in np.arange(-m,m+.01,.3)]; s=max(G); med=np.median([z[0] for z in G]); c=q['r'][0].mean(0)-[cx,cy]; q['c']=c
        if s[0]>med*1.7: F.append((q['h'],c[0]/150,c[1]/150,s[1],s[2],s[0]/med))
    F=np.array(F); A_=np.c_[F[:,0],F[:,0]*F[:,1],F[:,0]*F[:,2],np.ones(len(F))]; co=[]
    for t in (3,4):
        w=np.ones(len(F))
        for _ in range(15): z=np.linalg.lstsq(A_*w[:,None],F[:,t]*w,rcond=None)[0]; e=abs(F[:,t]-A_@z); w=1/np.maximum(e,.25)
        co.append(z)
    out=np.zeros((round(2*HALF/RES),)*2+(3,),np.uint8); mask=np.zeros(out.shape[:2],np.uint8); n=out.shape[0]; sf=[]; EQ=[]
    for q in sorted(B,key=lambda z:z['h']):
        c=q['r'][0].mean(0)-[cx,cy]; f=np.array([q['h'],q['h']*c[0]/150,q['h']*c[1]/150,1]); s0=np.array([f@co[0],f@co[1]]); E=edge(q['r'][0])
        G=[(score(E,s0[0]+x,s0[1]+y)*(1-.12*np.hypot(x,y)),x,y) for x in np.arange(-.9,.91,.15) for y in np.arange(-.9,.91,.15)]; s=max(G); sx,sy=s0+[s[1],s[2]]; sf.append(np.hypot(sx,sy))
        pt=[np.round(np.c_[(r[:,0]-X0)/RES,(Y1-r[:,1])/RES]*16).astype(np.int32) for r in q['r']]; m1=np.zeros_like(mask); cv2.fillPoly(m1,pt,255,cv2.LINE_AA,4)
        x0,y0=np.maximum(np.min(pt[0],0)//16-2,0); x1,y1=np.minimum(np.max(pt[0],0)//16+3,n)
        if x1<=x0 or y1<=y0: continue
        gx,gy=np.meshgrid(np.arange(x0,x1),np.arange(y0,y1)); src=cv2.remap(I,((gx*RES+M+sx)/RES).astype(np.float32),((gy*RES+M-sy)/RES).astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
        al=(src.astype(np.float32)/255)**2.2; sub=m1[y0:y1,x0:x1]; L=al@np.array([.07,.71,.22],np.float32); ins=cv2.erode(sub,np.ones((5,5)))>200
        if ins.sum()>200:
            med=np.median(L[ins]); 
            if med>.12: # lift hard shadows part way: dark, bluish pixels on an otherwise bright roof
                sha=np.clip((med*.34-L)/(med*.2),0,1)*np.clip((al[...,0]/np.maximum(al[...,2],.004)-1.05)/.35,0,1); sha=cv2.GaussianBlur(sha,(0,0),1.5); al*=(1+sha*1.5)[...,None]; al[...,0]*=1-.18*sha
            g_=al.mean(-1,keepdims=True); wt=np.clip((L-.45)/.3,0,1)[...,None]; al=al*(1-.6*wt)+g_*.6*wt
        dk=np.clip((.16-al.mean(-1))/.12,0,1)[...,None]; bl=np.clip(al[...,0:1]/np.maximum(al[...,2:3],.004)-1,0,1); g2=al@np.array([.15,.55,.30],np.float32); al=al*(1-.8*dk*bl)+g2[...,None]*np.array([.98,1.,1.0],np.float32)*(.8*dk*bl); al=al+.012*dk
        al=np.where(al>.40,.40+.26*(1-np.exp(-(al-.40)/.42)),al)*.95; im=np.clip(al,0,1)**(1/2.2)*255; k=(sub/255.)[...,None]; out[y0:y1,x0:x1]=(out[y0:y1,x0:x1]*(1-k)+im*k).astype(np.uint8); mask[y0:y1,x0:x1]=np.maximum(mask[y0:y1,x0:x1],sub)
        # equipment: laser above modeled roof
        if q['A' if 'A' in q else 'h']>60 and q['sh'] and q['h']>3:
            r=q['r'][0]; a0,b0=np.floor(r.min(0)).astype(int); a1,b1=np.ceil(r.max(0)).astype(int); w_,h_=a1-a0,b1-b0; Z=np.zeros((h_*2,w_*2),np.float32); Vv,Ff=q['sh']; Q=Vv[:,:2]+q['o']
            for t in sorted(Ff.tolist(),key=lambda t:Vv[t,2].mean()): cv2.fillConvexPoly(Z,np.round((Q[t]-[a0,b0])*2).astype(np.int32),float(Vv[t,2].mean()))
            pm=np.zeros_like(Z,np.uint8); cv2.fillPoly(pm,[np.round((r-[a0,b0])*2).astype(np.int32)],1); pm=cv2.erode(pm,np.ones((3,3),np.uint8),iterations=2)
            yy,xx=np.mgrid[0:h_*2,0:w_*2]; wx,wy=a0+(xx+.5)/2,b0+(yy+.5)/2; ii=np.clip((Y1+M-(wy+LY)).astype(int),0,DS.shape[0]-1); jj=np.clip((wx+LX-X0+M).astype(int),0,DS.shape[1]-1); gr=np.median(DT[ii[pm>0],jj[pm>0]]) if pm.sum() else 0; D=(DS[ii,jj]-gr-Z)*pm
            base=np.median(D[pm>0]) if pm.sum()>20 else 9
            if abs(base)<1.2:
                bm=((D-base)>.8).astype(np.uint8); bm=cv2.morphologyEx(bm,cv2.MORPH_OPEN,np.ones((2,2),np.uint8)); nn,lab,st,ce=cv2.connectedComponentsWithStats(bm)
                for j in range(1,nn):
                    ar=st[j,4]/4
                    if not 1.8<ar<90: continue
                    ys,xs=np.where(lab==j); (ux,uy),(uw,ud),an=cv2.minAreaRect(np.c_[xs,ys].astype(np.float32)); uw,ud=uw/2+.4,ud/2+.4
                    if min(uw,ud)<.9 or max(uw,ud)/min(uw,ud)>6 or ar<.5*uw*ud: continue
                    z0=float(np.median(Z[ys,xs])); hh=float(np.percentile(D[ys,xs]-base,60))
                    sd=float(np.std(D[ys,xs])); lim=2.1 if q['A']<260 else 4.2
                    if .8<hh<lim and sd<.16+.16*hh and (q['A']>260 or ar<9): EQ.append([round(a0+(ux+.5)/2-X0,1),round(b0+(uy+.5)/2-Y0,1),round(uw,1),round(ud,1),round(float(an),0),round(z0,1),round(hh,1),q['k'],q['i']])
    # outside outlines: carry the nearest roof color outward so edges never bleed
    inv=(mask<128).astype(np.uint8); _,lb=cv2.distanceTransformWithLabels(inv,cv2.DIST_L2,3,labelType=cv2.DIST_LABEL_PIXEL); idx=np.zeros(lb.max()+1,int); fl=np.flatnonzero(inv.ravel()==0); idx[lb.ravel()[fl]]=fl; fill=out.reshape(-1,3)[idx[lb.ravel()]].reshape(out.shape); fill=np.where(inv[...,None]>0,fill,out)
    fn=f'{S}look/roof-{key}.webp'; cv2.imwrite(fn,fill,[cv2.IMWRITE_WEBP_QUALITY,78]); man[key]=dict(x=X0,y=Y0,s=2*HALF,eq=EQ); rep.append(dict(area=key,buildings=len(B),kb=os.path.getsize(fn)//1024,shift_median=round(float(np.median(sf)),2),shift_max=round(float(max(sf)),2),fit_error=round(float(np.median(np.hypot(F[:,3]-A_@co[0],F[:,4]-A_@co[1]))),2),equipment=len(EQ),download_s=round(dl,1),process_s=round(time.time()-t0-dl,1))); print(rep[-1],flush=True)
old=json.load(open(S+'look/roof-pilots.json')) if os.path.exists(S+'look/roof-pilots.json') else {}; old.update(man); json.dump(old,open(S+'look/roof-pilots.json','w'),separators=(',',':')); 
R=json.load(open('roofrep.json')) if os.path.exists('roofrep.json') else []; R=[r for r in R if r['area'] not in man]+rep; json.dump(R,open('roofrep.json','w'),indent=1)
