import requests,io,numpy as np,cv2,os
def get(x0,y0,x1,y1,res,yr=2025):
    f=f'ort/{yr}_{x0:.0f}_{y0:.0f}_{x1:.0f}_{y1:.0f}_{res}.png'; os.makedirs('ort',exist_ok=True)
    if os.path.exists(f): return cv2.imread(f)
    w,h=round((x1-x0)/res),round((y1-y0)/res); r=requests.get(f'https://imagery.dcgis.dc.gov/dcgis/rest/services/Ortho/Ortho_{yr}/ImageServer/exportImage',params=dict(bbox=f'{x0},{y0},{x1},{y1}',bboxSR=26985,imageSR=26985,size=f'{w},{h}',format='jpgpng',bandIds='0,1,2',interpolation='RSP_BilinearInterpolation',f='image'),timeout=180); a=cv2.imdecode(np.frombuffer(r.content,np.uint8),1); assert a is not None,r.content[:200]; cv2.imwrite(f,a); return a
if __name__=='__main__':
    from cams import V
    for k in ('eastern','hst','kst'):
        v=V[k+'_air']; a=get(v['x']-60,v['y']-45,v['x']+60,v['y']+45,.08); cv2.imwrite(f'ort/{k}.jpg',a); print(a.shape)
