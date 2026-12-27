from PIL import Image,ImageDraw,ImageFont
import glob
f=lambda s,b=1:ImageFont.truetype([p for p in glob.glob('/usr/share/fonts/**/*.ttf',recursive=True) if ('DejaVuSans-Bold.ttf' if b else 'DejaVuSans.ttf') in p][0],s)
W,H=760,470;L=360
R=[('street','Street trees only','What the map has now, with\nthe new colors and light.\nYards look empty.'),('full','1  Full canopy','Every tree the 2024 laser\nsurvey found, at real size.\nMost real, hides the most.'),('cut','2  Cutaway','Full trees everywhere except\nin front of what you are\nlooking at. Trunks and\nshade stay.'),('clear','3  Thin leaves','Same idea, but leaves thin\nout instead of vanishing.'),('small','4  Smaller trees','All trees at 55% size.\nCrowns drop to eye level\non the street.'),('winter','5  Winter','Bare branches everywhere.')]
C=[('a','Rezoned block in Tenleytown, from above'),('b','Same block, from the street'),('d','Capitol Hill, from the street')]
I=Image.new('RGB',(L+3*(W+12)+12,70+len(R)*(H+12)),'white'); d=ImageDraw.Draw(I)
for j,(k,t) in enumerate(C): d.text((L+12+j*(W+12),20),t,font=f(24),fill='#1a1c20')
for i,(m,n,t) in enumerate(R):
  y=70+i*(H+12); d.text((20,y+12),n,font=f(30),fill='#1a1c20'); d.multiline_text((20,y+62),t,font=f(20,0),fill='#4a4e55',spacing=8)
  for j,(k,_) in enumerate(C):
    q=Image.open(f'cmp/{m}_{k}.png').convert('RGB').crop((0,70,1040,713)).resize((W,H),Image.LANCZOS); I.paste(q,(L+12+j*(W+12),y))
I.save('Tree options.png'); print(I.size)
q=[Image.open(f'cmp/L_{k}.png').convert('RGB').crop((0,65,655,640)) for k in('cap','conv','wh','lin')]
J=Image.new('RGB',(655*2+12,575*2+12),'white')
for i,a in enumerate(q): J.paste(a,((i%2)*667,(i//2)*587))
J.save('Landmark tests.png')
