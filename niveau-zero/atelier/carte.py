# La carte peinte du menu, tirée du monde lui-même : relief, régions, routes, arbres, toits. python atelier/carte.py
import json,numpy as np
from PIL import Image,ImageDraw,ImageFilter
JEU=__file__.rsplit('/',2)[0]; N=1024; NY=96; VX=1.5; Y0=-18; X0=-768
M=json.loads(open(f'{JEU}/js/monde.js').read().split('export default ',1)[1].rstrip().rstrip(';'))
Q=np.zeros((NY,N,N),np.uint8)
for q in range(4):
    a,b=q%2*512,q//2*512; im=np.array(Image.open(f'{JEU}/img/monde{q}.webp').convert('RGB'))
    for s in range(NY): t,c=divmod(s,3); Q[s,b:b+512,a:a+512]=im[t//8*512:t//8*512+512,t%8*512:t%8*512+512,c]
pl=Q>128; top=NY-1-np.argmax(pl[::-1],0); vu=pl.any(0); H=np.where(vu,Y0+top*VX,-18.).astype(np.float32)
i=np.clip(top,0,NY-2); a=np.take_along_axis(Q,i[None],0)[0].astype(float); b=np.take_along_axis(Q,i[None]+1,0)[0].astype(float); H+=np.where(a>b,np.clip((a-128)/np.maximum(a-b,1),0,1),0)*VX
def flou(x,r): return np.asarray(Image.fromarray(x.astype(np.float32)).filter(ImageFilter.GaussianBlur(r)),np.float32) if r else x
def gf(x,r): # flou sur des flottants
    k=np.exp(-np.arange(-int(3*r),int(3*r)+1)**2/(2*r*r)); k/=k.sum(); p=len(k)//2; y=np.pad(x,((p,p),(p,p)),'edge'); y=np.apply_along_axis(np.convolve,0,y,k,'valid'); return np.apply_along_axis(np.convolve,1,y,k,'valid').astype(np.float32)
L=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); mel=lambda a,b,t:a+(np.asarray(b,float)-a)*t[...,None]
bi=np.array(Image.open(f'{JEU}/img/biome.webp').convert('RGB').resize((2*N,N),Image.BICUBIC),np.float32)/255; P=dict(zip(('givre','canyon','volcan'),bi[:,:N].transpose(2,0,1)))|dict(zip(('cristal','foret','lagune'),bi[:,N:].transpose(2,0,1)))
so=np.array(Image.open(f'{JEU}/img/sol.webp').convert('RGB').resize((N,N)),np.float32)/255; chem,cult,sab=so[...,0],so[...,1],so[...,2]
zz,xx=np.mgrid[0:N,0:N]; wx,wz=xx*VX+X0,zz*VX+X0; cx,cz,cr=M['regions']['celeste']; cel=1-L(cr*.8,cr*1.02,np.hypot(wx-cx,wz-cz))
rng=np.random.default_rng(4); bru=sum(gf(rng.normal(size=(N,N)),s)*s for s in(1.2,3,8))*.5
c=np.ones((N,N,3))*[112,142,74]; c=mel(c,[134,158,86],L(10,45,H)); 
for k,co in dict(foret=(58,104,66),cristal=(150,128,196),lagune=(228,214,166),canyon=(206,124,74),volcan=(92,82,84),givre=(232,238,244)).items(): c=mel(c,co,P[k]*.94)
c=mel(c,(176,196,150),cel*.8); c=mel(c,(204,182,104),cult*.75); c=mel(c,(232,216,170),np.maximum(sab*.8,1-L(.6,2.6,H))*(1-P['volcan']))
gz,gx=np.gradient(gf(H,.8),VX); pe=np.hypot(gx,gz); c=mel(c,(148,136,122),L(.7,1.6,pe)*(1-P['canyon']*.8)*(1-P['volcan']*.7)*.75)
om=np.clip((1.-gx*.62-gz*.62)/np.sqrt(1+gx**2+gz**2),0,1.6); occ=np.clip((H-gf(H,9))*.018,-.28,.2); c=c*(.50+.52*om+occ+bru*.05)[...,None]; c=mel(c,(236,222,184),chem*.85*(H>.4))
o=np.zeros((N,N)); h=H.copy() # ombres longues, soleil au nord-ouest
for s in range(1,26): o=np.maximum(o,(np.roll(np.roll(H,s,0),s,1)-H-s*VX*1.1)>0)
c*=(1-.30*gf(o.astype(np.float32),1.))[...,None]
terre=(H>.35); T=terre.astype(np.float32); eau=np.ones((N,N,3))*[46,96,128]; pf=L(-13,-1,gf(H,2)); eau=mel(eau,[104,178,176],pf*pf); d=gf(T,5)
for a,b_,k in((.30,.36,.5),(.12,.16,.32),(.045,.065,.2)): eau=mel(eau,[226,240,232],(L(a,b_,d)-L(b_,b_+.05,d))*k)
eau*=(1+bru*.035)[...,None]; eau*=(1-.32*np.roll(np.roll(gf(T,3),4,0),4,1)*(1-T))[...,None]; img=np.where(terre[...,None],c,eau); bord=gf(T,.7); img=mel(img,(52,44,40),(1-np.abs(bord-.5)*2)*.55)
for x,y,z,r in M['laves']+[[M['repaires']['volcan'][0],0,M['repaires']['volcan'][1],0]]: q=np.exp(-((wx-x)**2+(wz-z)**2)/(2*(r*.7+.1)**2)); img=mel(img,(255,140,50),np.clip(q*1.6,0,1))
Z=2; I=Image.fromarray(np.clip(img,0,255).astype(np.uint8)).resize((N*Z,N*Z),Image.LANCZOS); g=ImageDraw.Draw(I,'RGBA'); f=lambda x,z:((x-X0)/VX*Z,(z-X0)/VX*Z)
C=[((226,140,164),(244,184,200)),((38,76,58),(66,108,78)),((74,112,52),(116,152,74))]
for t in sorted(M['arbres'],key=lambda t:t[3]):
    x,y=f(t[1],t[3]); r=3.1+1.5*t[4] if len(t)>4 else 4; s,l=C[t[0]]; g.ellipse((x-r+2,y-r*.6+3,x+r+3,y+r*.8+3),fill=(20,30,30,80)); 
    if t[0]==1: g.polygon([(x,y-r*1.7),(x-r*.85,y+r*.6),(x+r*.85,y+r*.6)],fill=s); g.polygon([(x,y-r*1.7),(x-r*.85,y+r*.6),(x-.1*r,y+r*.6)],fill=l)
    else: g.ellipse((x-r,y-r,x+r,y+r*.8),fill=s); g.ellipse((x-r*.8,y-r*.9,x+r*.35,y+r*.2),fill=l)
RAY=dict(maison=4.4,auberge=6,tourelle=3.6,pagode=6,temple=9,torii=4.5)
for m in sorted(M['batis'],key=lambda m:m[3]):
    if m[0] not in RAY: continue
    x,y=f(m[1],m[3]); k=RAY[m[0]]*m[5]*1.15; a=m[4]; co=(176,64,44) if m[0]!='temple' else (60,120,128); 
    if m[0]=='torii': g.line((x-k,y+k*.7,x-k*.8,y-k*.7),fill=(190,50,36),width=2); g.line((x+k,y+k*.7,x+k*.8,y-k*.7),fill=(190,50,36),width=2); g.line((x-k*1.3,y-k*.7,x+k*1.3,y-k*.7),fill=(190,50,36),width=3); continue
    q=lambda u,v:(x+(u*np.cos(a)+v*np.sin(a))*k*1.25,y+(-u*np.sin(a)+v*np.cos(a))*k*1.25); g.polygon([(p[0]+4,p[1]+5) for p in(q(-1,-.75),q(1,-.75),q(1,.75),q(-1,.75))],fill=(20,24,30,90)); g.polygon([q(-1,-.75),q(1,-.75),q(.6,0),q(-.6,0)],fill=tuple(int(v*1.18) for v in co)); g.polygon([q(-1,.75),q(1,.75),q(.6,0),q(-.6,0)],fill=tuple(int(v*.8) for v in co)); g.line([q(-.6,0),q(.6,0)],fill=(240,206,150),width=2)
I=I.filter(ImageFilter.UnsharpMask(1.2,60,2)); I.save(f'{JEU}/img/carte.jpg',quality=84); print(I.size)
