// Which triangles can be seen from outside? A plain depth-buffer renderer. Reads tri.bin (int n, n*9 floats, x y z in metres, y up), views.bin (int m, m*(16 floats: eye xyz, right xyz, up xyz, fwd xyz, scale, persp, w, near)). Writes hits.bin (n ints).
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define S 1800
static float Z[S*S]; static int I[S*S];
int main(int c,char**v){FILE*f=fopen(v[1],"rb");int n,m;if(!f||fread(&n,4,1,f)!=1)return 1;float*T=malloc(n*36L);if(fread(T,36,n,f)!=(size_t)n)return 1;fclose(f);f=fopen(v[2],"rb");if(!f||fread(&m,4,1,f)!=1)return 1;float*V=malloc(m*64L);if(fread(V,64,m,f)!=(size_t)m)return 1;fclose(f);
 int*H=calloc(n,4);
 for(int q=0;q<m;q++){float*w=V+q*16;for(int i=0;i<S*S;i++){Z[i]=1e30f;I[i]=-1;}
  for(int t=0;t<n;t++){float p[3][3];int bad=0;for(int k=0;k<3;k++){float*a=T+t*9+k*3,d[3]={a[0]-w[0],a[1]-w[1],a[2]-w[2]};float x=d[0]*w[3]+d[1]*w[4]+d[2]*w[5],y=d[0]*w[6]+d[1]*w[7]+d[2]*w[8],z=d[0]*w[9]+d[1]*w[10]+d[2]*w[11];if(w[13]>0){if(z<w[15]){bad=1;break;}p[k][0]=x/z*w[12];p[k][1]=y/z*w[12];p[k][2]=-1/z;}else{p[k][0]=x*w[12];p[k][1]=y*w[12];p[k][2]=z;}p[k][0]+=S/2;p[k][1]+=S/2;}
   if(bad)continue;float ar=(p[1][0]-p[0][0])*(p[2][1]-p[0][1])-(p[2][0]-p[0][0])*(p[1][1]-p[0][1]);if(fabsf(ar)<1e-7)continue;
   float a=fminf(p[0][0],fminf(p[1][0],p[2][0])),b=fmaxf(p[0][0],fmaxf(p[1][0],p[2][0])),e=fminf(p[0][1],fminf(p[1][1],p[2][1])),g=fmaxf(p[0][1],fmaxf(p[1][1],p[2][1]));if(b<0||g<0||a>=S||e>=S)continue;
   int x0=(int)fmaxf(0,floorf(a)),x1=(int)fminf(S-1,ceilf(b)),y0=(int)fmaxf(0,floorf(e)),y1=(int)fminf(S-1,ceilf(g));
   for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float X=x+.5f,Y=y+.5f;float u=((p[1][0]-X)*(p[2][1]-Y)-(p[2][0]-X)*(p[1][1]-Y))/ar,s=((p[2][0]-X)*(p[0][1]-Y)-(p[0][0]-X)*(p[2][1]-Y))/ar,r=1-u-s;if(u<-1e-5f||s<-1e-5f||r<-1e-5f)continue;float z=u*p[0][2]+s*p[1][2]+r*p[2][2];int i=y*S+x;if(z<Z[i]){Z[i]=z;I[i]=t;}}}
  for(int i=0;i<S*S;i++)if(I[i]>=0)H[I[i]]++;}
 f=fopen(v[3],"wb");fwrite(H,4,n,f);fclose(f);return 0;}
