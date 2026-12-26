# python atelier/planche.py : découpe les portraits pris par essais/tetes.js ($S/v/tt_*.jpg, contours tm_*.jpg), les pose sur un aplat de leur couleur et assemble img/combattants.webp, dans l'ordre de js/combattants.js
import re,os
from PIL import Image,ImageDraw,ImageFilter
S=os.environ.get('S','/tmp/essais'); R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); src=open(R+'/js/combattants.js').read(); L=[(m.group(1),[float(x) for x in re.search(r"tr: \{.*?\ba: \[([^\]]+)\]",src[m.start():]).group(1).split(',')]) for m in re.finditer(r"\{ id: '(\w+)', nom:",src)]
w,h=180,270; P=Image.new('RGB',(w*len(L),h)); Z=3
for i,(n,a) in enumerate(L):
    im=Image.open(f'{S}/v/tt_{n}.jpg').convert('RGB'); ma=Image.open(f'{S}/v/tm_{n}.jpg').convert('L'); W,H=im.size; k=H*.84; x=W/2-k*w/h/2; b=(int(x),0,int(x+k*w/h),int(k)); im=im.crop(b); ma=ma.crop(b).filter(ImageFilter.MinFilter(3))
    m=max(a); c=[(.16+v/m*.84)**.8 for v in a]; T=lambda q:tuple(int(255*v*q) for v in c); f=Image.new('RGB',(w*Z,h*Z),T(.20)); d=ImageDraw.Draw(f); X=lambda u,v:(u*w*Z,v*h*Z); d.polygon([X(-.2,.62),X(1.2,.18),X(1.2,.60),X(-.2,1.04)],fill=T(.62)); d.polygon([X(-.2,.52),X(1.2,.08),X(1.2,.11),X(-.2,.55)],fill=T(.62))
    f=f.resize((w,h),Image.LANCZOS); f.paste(im.resize((w,h),Image.LANCZOS),(0,0),ma.resize((w,h),Image.LANCZOS)); P.paste(f,(i*w,0))
P.save(R+'/img/combattants.webp',quality=84,method=6); print(len(L),P.size,os.path.getsize(R+'/img/combattants.webp'))
