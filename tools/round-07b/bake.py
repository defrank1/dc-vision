import cv2,numpy as np,json
S=512; O='app/site/look/'; import os; os.makedirs(O,exist_ok=True)
def rd(n,q,g=1): 
    if n.startswith('study:'):
        i=n[6:]; a=cv2.imread(f'app/study/tex/a{i}.webp'); b=cv2.imread(f'app/study/tex/b{i}.webp'); 
        return {'d':a,'n':cv2.merge([np.full(b.shape[:2],255,np.uint8),b[...,1],b[...,2]]),'r':b[...,0]}[q]
    return cv2.imread(f'mat/{n}_{q}.jpg',0 if q=='r' else 1)
# layer: source, real size m, desaturate, flatten, contrast, normal gain, name
L=[('brick_wall_10',1.9,.55,.7,.62,1.,'Red brick'),('brick_wall_13',2.0,1,.8,.8,1.,'Painted brick'),('white_plaster_02',2.4,1,.9,.45,.5,'Limestone, with ashlar joints'),('concrete_wall_008',2.71,.9,.6,1.1,1.,'Architectural concrete'),
('brushed_concrete_2',2.5,.9,.7,.7,.8,'Precast concrete and sidewalks'),('white_stucco_02',1.8,1,.8,.8,1.,'Stucco'),('blue_metal_plate',2.5,.95,.7,.5,.7,'Metal cladding'),('rectangular_facade_tiles_02',2.105,.7,.5,.5,1.,'Terracotta cladding'),
('asphalt_04',4.04,.8,.5,.9,1.,'Asphalt'),('aerial_asphalt_01',30,.9,.35,.9,1.,'Asphalt wear, 30 m'),('white_plaster_02',3.0,1,.8,.35,.4,'Roof membrane'),('gravel_floor_02',2.0,.8,.8,.8,1.,'Gravel roof'),
('grey_roof_01',8.0,.9,.8,.8,1.,'Slate and shingle'),('box_profile_metal_sheet',2.0,1,.8,.8,1.,'Metal roofing'),('clay_roof_tiles_02',2.5,.6,.8,.6,1.,'Clay tile'),('study:7',1.35,.9,.6,.9,1.,'Lapped siding')]
A=np.zeros((4*S,4*S,3),np.uint8); B=A.copy(); meta=[]
for i,(n,m,ds,fl,con,nk,nm) in enumerate(L):
    c=cv2.resize(rd(n,'d'),(S,S),interpolation=cv2.INTER_AREA).astype(np.float32)/255; c=c**2.2
    p=np.pad(c,((S//2,)*2,(S//2,)*2,(0,0)),'wrap'); low=cv2.GaussianBlur(p,(0,0),S/9)[S//2:-S//2,S//2:-S//2]; mean=c.mean((0,1)); c=c/np.maximum((1-fl)*mean+fl*low,1e-3); g=c.mean(-1,keepdims=True); c=g*ds+c*(1-ds); c=1+(c-1)*con
    N=cv2.resize(rd(n,'n'),(S,S),interpolation=cv2.INTER_AREA)[...,::-1].astype(np.float32)/255*2-1; r=cv2.resize(rd(n,'r'),(S,S)).astype(np.float32)/255
    if i==2:  # ashlar: 1.2 x 0.6 m stones
        y,x=np.mgrid[0:S,0:S]*(m/S); row=np.floor(y/.6).astype(int); xx=(x+(row%2)*.6)%m; dx=np.abs((xx/1.2)%1-.5)*1.2; dy=np.abs((y/.6)%1-.5)*.6; e=np.minimum(.6-dx,.3-dy); j=np.clip(1-e/.008,0,1); rng=np.random.default_rng(4); t=rng.normal(size=64); st=(row*8+np.floor(xx/1.2).astype(int))%64
        c=c*(1+.035*t[st])[...,None]*(1-.38*j)[...,None]
    c/=c.mean(); m_=lambda v:np.clip(v*255,0,255).astype(np.uint8); y0,x0=i//4*S,i%4*S
    A[y0:y0+S,x0:x0+S]=m_((c*.5)**(1/2.2))[...,::-1]; B[y0:y0+S,x0:x0+S]=m_(np.stack([N[...,0]*nk*.5+.5,N[...,1]*nk*.5+.5,r],-1))[...,::-1]; meta.append(dict(layer=i,name=nm,source=n,size_m=m))
cv2.imwrite(O+'materials-color.webp',A,[cv2.IMWRITE_WEBP_QUALITY,84]); cv2.imwrite(O+'materials-relief.webp',B,[cv2.IMWRITE_WEBP_QUALITY,88]); json.dump(meta,open('mat/layers.json','w'),indent=1)
print([os.path.getsize(O+f) for f in os.listdir(O)])
