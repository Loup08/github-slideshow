# Huit enseignes lumineuses → img/ens.webp.  python enseignes.py police.ttf  (Kaisei Tokumin, SIL OFL 1.1)
import sys, os, numpy as np; from PIL import Image, ImageDraw, ImageFont, ImageFilter
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','img','ens.webp'); f=ImageFont.truetype(sys.argv[1],108); W,H=128,512
L=[('龍神湯',(228,52,36),(255,232,196)),('茶屋',(255,214,150),(52,18,14)),('酒場',(20,118,112),(214,255,240)),('焔祭',(255,150,40),(70,12,8)),('海の家',(24,72,140),(206,232,255)),('旅籠',(250,236,214),(170,28,20)),('提灯',(196,30,70),(255,222,210)),('船宿',(38,150,120),(250,255,232))]
o=Image.new('RGB',(W*8,H))
for i,(t,fond,enc) in enumerate(L):
    y,x=np.mgrid[0:H,0:W]; k=1.12-.55*((x/W-.5)**2*2.4+(y/H-.5)**2*1.5); a=np.clip(np.array(fond)[None,None]*k[...,None]+np.random.default_rng(i).normal(size=(H,W,1))*3,0,255).astype('uint8'); m=Image.fromarray(a); d=ImageDraw.Draw(m)
    d.rectangle([7,7,W-8,H-8],outline=enc,width=4); n=len(t); p=(H-60)/n
    for j,c in enumerate(t): b=d.textbbox((0,0),c,font=f); d.text((W/2-(b[0]+b[2])/2,30+p*(j+.5)-(b[1]+b[3])/2),c,font=f,fill=enc)
    d.rectangle([0,0,W,4],fill=(16,9,7)); d.rectangle([0,H-5,W,H],fill=(16,9,7)); d.rectangle([0,0,3,H],fill=(16,9,7)); d.rectangle([W-4,0,W,H],fill=(16,9,7)); o.paste(m,(i*W,0))
o.save(OUT,quality=90); print(os.path.getsize(OUT))
