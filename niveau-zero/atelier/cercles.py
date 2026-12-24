# Huit cercles magiques, dessinés au trait : img/cercles.webp (4×2 cases de 512)
import numpy as np, os, math; from PIL import Image, ImageDraw, ImageFilter
JEU=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')); K=2; T=512*K; O=Image.new('L',(2048,1024))
def P(a,r): return (T/2+math.cos(a)*r*T/2,T/2+math.sin(a)*r*T/2)
def rune(g,a,r,h,rg,w): # signe inventé : quelques traits sur une grille 3×4
    c=[(x,y) for x in(-.5,0,.5) for y in(-1,-.35,.35,1)]; ca,sa=math.cos(a+math.pi/2),math.sin(a+math.pi/2); cx,cy=P(a,r); f=lambda q:(cx+(q[0]*ca-q[1]*sa)*h*T/4,cy+(q[0]*sa+q[1]*ca)*h*T/4); p=c[rg.integers(4)]
    for _ in range(int(rg.integers(3,6))): q=c[rg.integers(12)]; g.line([f(p),f(q)],fill=255,width=w); p=q
def cercle(n):
    rg=np.random.default_rng(40+n); im=Image.new('L',(T,T)); g=ImageDraw.Draw(im); C=lambda r,w,cx=T/2,cy=T/2:g.ellipse((cx-r*T/2,cy-r*T/2,cx+r*T/2,cy+r*T/2),outline=255,width=w)
    def poly(k,r,s,w,d=0):
        p=[P(d+i*6.28318/k-math.pi/2,r) for i in range(k)]
        for i in range(k): g.line([p[i],p[(i+s)%k]],fill=255,width=w)
    def runes(r,nb,h,w=4): [rune(g,i/nb*6.28318,r,h,rg,w) for i in range(nb)]
    def rais(a,b,nb,w,d=0): [g.line([P(d+i/nb*6.28318,a),P(d+i/nb*6.28318,b)],fill=255,width=w) for i in range(nb)]
    def perles(r,nb,t,d=0,plein=False):
        for i in range(nb): x,y=P(d+i/nb*6.28318,r); g.ellipse((x-t*T/2,y-t*T/2,x+t*T/2,y+t*T/2),outline=255,width=4,fill=255 if plein else None)
    C(.965,7); C(.93,3)
    if n==0: runes(.85,24,.10); C(.77,4); poly(6,.77,2,5); C(.42,4); runes(.34,8,.09); C(.25,6); poly(3,.25,1,3)
    if n==1: rais(.80,.93,60,3); C(.80,5); poly(8,.80,3,5); perles(.80,8,.07,math.pi/8); C(.36,5); poly(4,.36,1,4); poly(4,.36,1,4,math.pi/4); perles(0.0001,1,.10)
    if n==2: runes(.86,30,.09,3); C(.78,6); poly(5,.78,2,7); C(.30,5); perles(.78,5,.09,-math.pi/2); runes(.52,5,.13,5); C(.12,8)
    if n==3: poly(12,.93,5,3); C(.62,6); runes(.55,16,.08); C(.47,3); poly(3,.47,1,6); poly(3,.47,1,6,math.pi/3); C(.16,5); rais(.16,.05,8,4)
    if n==4: [C(.30,4,*P(i/6*6.28318,.34)) for i in range(6)]; C(.34,4); C(.70,5); runes(.81,20,.12,5); rais(.70,.75,40,3); C(.75,3)
    if n==5: rais(.30,.93,12,3); poly(6,.93,1,5); poly(6,.72,1,4,math.pi/6); C(.60,5); runes(.50,12,.10); C(.40,5); poly(7,.40,3,4); perles(.0001,1,.09,0,True)
    if n==6: [g.arc((T/2-r*T/2,T/2-r*T/2,T/2+r*T/2,T/2+r*T/2),a,a+l,fill=255,width=w) for r,a,l,w in((.86,10,95,9),(.86,130,70,9),(.86,235,110,9),(.74,60,140,5),(.74,240,80,5),(.60,0,210,8),(.60,250,60,8))]; runes(.67,18,.07,3); C(.46,4); poly(9,.46,4,3); C(.20,6)
    if n==7: C(.86,4); [g.polygon([P(i/16*6.28318-.07,.62),P(i/16*6.28318,.86),P(i/16*6.28318+.07,.62)],outline=255,width=4) for i in range(16)]; C(.62,6); runes(.53,14,.09); C(.44,4); g.ellipse((*[T/2-.40*T/2,T/2-.19*T/2],*[T/2+.40*T/2,T/2+.19*T/2]),outline=255,width=6); C(.17,6); perles(.0001,1,.08,0,True)
    a=np.asarray(im.resize((512,512),Image.LANCZOS),np.float32); b=np.asarray(im.resize((512,512),Image.LANCZOS).filter(ImageFilter.GaussianBlur(7)),np.float32); return Image.fromarray(np.clip(a*.85+b*.9,0,255).astype(np.uint8))
for n in range(8): O.paste(cercle(n),(n%4*512,n//4*512))
O.convert('RGB').save(f'{JEU}/img/cercles.webp',quality=82,method=5); print(os.path.getsize(f'{JEU}/img/cercles.webp'))
