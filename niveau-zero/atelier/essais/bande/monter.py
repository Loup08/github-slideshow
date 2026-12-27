# La bande-annonce : assemble les plans rendus (/tmp/essais/v/ba, f1, f2), pose les textes et les fondus, envoie le tout à ffmpeg. python3 monter.py son.wav sortie.mp4 [t0 t1] ; python3 monter.py planche sortie.jpg t…
import sys,os,re,io,base64,subprocess,glob; import numpy as np; from PIL import Image,ImageDraw,ImageFont,ImageFilter
from fontTools.ttLib import TTFont; ICI=os.path.dirname(os.path.abspath(__file__)); W,H,FPS=1600,672,24; V='/tmp/essais/v/'
css=open(ICI+'/../../../polices.css').read(); m=re.search(r"Kaisei Tokumin'.*?base64,([^)]+)\)",css,re.S); f=TTFont(io.BytesIO(base64.b64decode(m[1].strip("'\"")))); f.flavor=None; TTF='/tmp/essais/kaisei.ttf'; f.save(TTF)
exec(open(ICI+'/plans.py').read()) # PLANS, TEXTES, FONDUS
doux=lambda u:(lambda v:v*v*(3-2*v))(min(1,max(0,u))); sort=lambda u:1-(1-min(1,max(0,u)))**3
def fichier(src,i):
    if src in('f1','f2'): p=f'{V}{src}/i{i:04d}.jpg'
    else: p=f'{V}ba/{src}{i:04d}.jpg'
    if not os.path.exists(p): # une image manque : on reprend la dernière du plan
        L=sorted(glob.glob(f'{V}ba/{src}[0-9][0-9][0-9][0-9].jpg')); p=L[-1] if L else None
    return p
def image(t):
    n=round(t*FPS); out=None
    for k,(t0,t1,src,de,o) in enumerate(PLANS):
        a,b=round(t0*FPS),round(t1*FPS); fond=round(o.get('fond',0)*FPS)
        if not (a-fond//2<=n<b+(round(PLANS[k+1][4].get('fond',0)*FPS)//2 if k+1<len(PLANS) else 0)): continue
        if src is None: im=np.zeros((H,W,3),np.float32)
        else:
            i=round(de*FPS)+int((n-a+fond//2)*o.get('v',1)); p=fichier(src,i); im=Image.open(p).convert('RGB') if p else Image.new('RGB',(W,H),(60,0,60)); s=(n-a)/FPS; z=1+o.get('coup',0)*(1-sort(s/.45))+o.get('avance',0)*s
            if o.get('sec') and s<.4: q=o['sec']*(1-s/.4)**2; dx,dy=q*np.sin(s*36),q*.7*np.sin(s*31+1); z=max(z,1.012) # un frémissement qui s'éteint, jamais de sauts au hasard
            else: dx=dy=0
            if z>1.0005: w,h=W/z,H/z; x,y=(W-w)/2+dx,(H-h)/2+dy; x=min(max(x,0),W-w); y=min(max(y,0),H-h); im=im.resize((W,H),Image.BICUBIC,box=(x,y,x+w,y+h))
            elif im.size!=(W,H): im=im.resize((W,H),Image.LANCZOS)
            im=np.asarray(im,np.float32)
            if o.get('eclair') and 0<=s<.17: g=(1-s/.17)**2*o['eclair']; im=im+(255-im)*g
        u=1 if not fond else doux((n-(a-fond//2)+1)/(fond+1)); out=im if out is None else out*(1-u)+im*u
    out=np.zeros((H,W,3),np.float32) if out is None else out; g=np.interp(t,[p[0] for p in FONDUS],[p[1] for p in FONDUS]); return out*g
poli={}
def police(s): return poli.setdefault(s,ImageFont.truetype(TTF,s))
def texte(im,t):
    for x in TEXTES:
        t0,t1,mot,o=x; 
        if not t0<=t<=t1: continue
        s=o.get('t',60); F=police(s); ent=o.get('ent',.55); so=o.get('so',.4); esp=s*(o.get('esp',.03)+.035*sort((t-t0)/(t1-t0+.01))); larg=[F.getlength(c) for c in mot]; tot=sum(larg)+esp*(len(mot)-1); X=W*o.get('x',.5)-tot/2; Y=H*o.get('y',.80); C=Image.new('L',(W,H)); part=(1-doux((t-(t1-so))/so)) if t>t1-so else 1
        for i,c in enumerate(mot): # les lettres montent l'une après l'autre
            u=sort((t-t0-i*o.get('pas',.022))/ent)
            if u>0 and c!=' ':
                L=Image.new('L',(int(larg[i]+s),int(s*1.9))); ImageDraw.Draw(L).text((s*.5,s*.35),c,font=F,fill=int(255*u)); 
                if u<.9: L=L.filter(ImageFilter.GaussianBlur((1-u)*7))
                x0,y0=int(X-s*.5),int(Y-s*.95+(1-u)*s*.22); C.paste(255,(x0,y0),L) if False else C.paste(Image.composite(L,C.crop((x0,y0,x0+L.width,y0+L.height)),L.point(lambda v:255 if v else 0)),(x0,y0))
            X+=larg[i]+esp
        a=np.asarray(C,np.float32)/255*part; om=np.asarray(C.filter(ImageFilter.GaussianBlur(s*.22)),np.float32)/255*part; om2=np.asarray(C.filter(ImageFilter.GaussianBlur(s*.9)),np.float32)/255*part
        im=im*(1-np.clip(om*o.get('ombre',.85)+om2*o.get('ombre',.85)*.9,0,.92))[:,:,None]
        if o.get('halo'): im=im+np.array(o['halo'],np.float32)*(om2*1.6)[:,:,None]*(1+1.8*(1-sort((t-t0)/1.1)))
        im=im*(1-a[:,:,None])+np.array(o.get('c',(247,240,224)),np.float32)*a[:,:,None]
    return im
def rend(t): return np.clip(texte(image(t),t),0,255).astype(np.uint8)
if sys.argv[1]=='planche':
    T=[float(x) for x in sys.argv[3:]]; C=4; w,h=640,269; P=Image.new('RGB',(w*C,h*((len(T)+C-1)//C)))
    for i,t in enumerate(T): im=Image.fromarray(rend(t)).resize((w,h),Image.LANCZOS); ImageDraw.Draw(im).text((6,4),f'{t:.2f}',fill=(255,255,0)); P.paste(im,(i%C*w,i//C*h))
    P.save(sys.argv[2],quality=88)
else:
    son,out=sys.argv[1:3]; a=float(sys.argv[3]) if len(sys.argv)>3 else 0; b=float(sys.argv[4]) if len(sys.argv)>4 else DUREE; from multiprocessing import Pool
    p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-ss',str(a),'-i',son,'-shortest','-c:v','libx264','-crf','21','-preset','medium','-pix_fmt','yuv420p','-colorspace','bt709','-c:a','aac','-b:a','192k','-movflags','+faststart',out],stdin=subprocess.PIPE)
    with Pool(4) as q:
        for im in q.imap(rend,[n/FPS for n in range(round(a*FPS),round(b*FPS))],chunksize=6): p.stdin.write(im.tobytes())
    p.stdin.close(); p.wait(); print('fini',out,os.path.getsize(out)//1024,'Ko')
