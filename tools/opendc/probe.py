import gzip,json,struct,numpy as np,sys,math
R='src/public/data/landmarks/'   # a clone of open-dc at the commit in NOTICE-open-dc.txt, next to this file
def load(id,l):
    b=gzip.open(R+f'{id}.{l}.bin').read(); n=struct.unpack('<I',b[4:8])[0]; h=json.loads(b[8:8+n]); o={}
    T=dict(f32='f4',u32='u4',i32='i4',u16='u2',i16='i2',u8='u1',i8='i1')
    for k,q in h['bufs'].items(): o[k]=np.frombuffer(b,T[q['t']],q['c']*q['n'],8+n+q['o']).reshape(-1,q['n'])
    return h['meta'],o
if __name__=='__main__':
    for l in(0,1,2):
        m,o=load('unionstation',l); P=o['pos'][:,:3]*m['scale']; I=o['idx'].reshape(-1,3); print(l,m,{k:v.shape for k,v in o.items()},P.min(0),P.max(0))
        c=P[I].mean(1)
        for z0,z1 in((-400,-140),(-140,-66),(-66,-14),(-14,0),(0,50)): print('  z',z0,z1,int(((c[:,2]>=z0)&(c[:,2]<z1)).sum()))
        cc=o['col'][I[:,0]]; u,n=np.unique(cc,axis=0,return_counts=True); print('  colors',len(u),[(tuple(map(int,a)),int(b)) for a,b in sorted(zip(u,n),key=lambda q:-q[1])[:20]])
        e=P[I]; A=np.linalg.norm(np.cross(e[:,1]-e[:,0],e[:,2]-e[:,0]),axis=1)/2; print('  area pct',np.percentile(A,[5,25,50,75,95]))
