"""grade + bloom + flash + word captions, then ffmpeg. post.py framesdir out.mp4 [frame,frame -> stills only]"""
import sys,json,os,subprocess,numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import gaussian_filter,zoom
W,H=1080,1920; FPS=30; T_HIT,T2H=4.33,6.92
src,dst=sys.argv[1:3]; only=[int(x) for x in sys.argv[3].split(',')] if len(sys.argv)>3 else None
words=[(w[0],w[1],w[2]+(.28 if i==len(l)-1 else 0)) for l in json.load(open('out/words.json')) for i,w in enumerate(l)]; KEY={'sabre','mille','nuit…','réveillé\u00a0!'}
yy,xx=np.mgrid[0:H,0:W].astype(np.float32); vig=1-.30*np.clip((((xx/W-.5)/.62)**2+((yy/H-.5)/.72)**2),0,1.4)**1.4; vig=vig[...,None]
F=lambda s: ImageFont.truetype('voix/mont.ttf',s)
def bloom(a):
    s=a[::4,::4]; lum=s.max(2,keepdims=True); m=np.clip((lum-.72)/.28,0,1)
    blue=np.clip((s[...,2:3]-s[...,0:1]-.35)*2.2,0,1); b=s*m*(.55+1.1*blue)
    o=sum(g*np.stack([gaussian_filter(b[...,c],r) for c in range(3)],2) for r,g in ((3,.35),(10,.32),(28,.34)))
    return np.stack([zoom(o[...,c],4,order=1) for c in range(3)],2)[:H,:W]
def cap(im,t):
    for w,a,b in words:
        if a<=t<b:
            k=min(1,(t-a)/.13); s=1+2.7*(k-1)**3+1.7*(k-1)**2 if k<1 else 1; big=w in KEY; sz=int((112 if big else 92)*max(.62,s))
            d=ImageDraw.Draw(im); y=1590 if 2.5<=t<3.9 else 1480
            for off,al in ((9,0),): d.text((W/2,y+off),w,font=F(sz),fill=(0,0,0),anchor='mm',stroke_width=max(4,int(sz*.085)),stroke_fill=(0,0,0))
            d.text((W/2,y),w,font=F(sz),fill=(112,214,255) if w.startswith('réveillé') else (232,255,60),anchor='mm',stroke_width=max(3,int(sz*.07)),stroke_fill=(8,10,22)); return
def frame(f):
    t=f/FPS; im=Image.open(f'{src}/{f:04d}.png').convert('RGB').resize((W,H),Image.LANCZOS); a=np.asarray(im,np.float32)/255
    a=1-(1-a)*(1-np.clip(bloom(a),0,1))
    g=a.mean(2,keepdims=True); a=g+(a-g)*1.10; a=np.clip(a,0,1); a=a+.10*(a*a*(3-2*a)-a)*1.6
    a*=vig
    for th,p in ((T_HIT,.75),(T2H,.30)):
        if th-.02<=t<th+.3: k=p*np.exp(-(t-th)*16); a=a*(1+1.3*k)+np.array([.10,.26,.42],np.float32)*k
    a+=np.random.default_rng(f).normal(0,.008,(H,W,1)).astype(np.float32)
    im=Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)); cap(im,t); return im
if only:
    for f in only: frame(f).save(f'{dst}_{f:04d}.jpg',quality=92)
else:
    from multiprocessing import Pool
    n=240; p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i','out/son.wav','-c:v','libx264','-crf','20','-preset','medium','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',dst],stdin=subprocess.PIPE)
    def job(f): return frame(f).tobytes()
    with Pool(3) as pool:
        for b in pool.imap(job,range(n)): p.stdin.write(b)
    p.stdin.close(); p.wait(); print('ok',os.path.getsize(dst)//1024,'Ko')
