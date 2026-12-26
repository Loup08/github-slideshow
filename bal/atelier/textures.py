"""Textures du bal : damas, étoffe brodée, marbre, plafond étoilé, tapis, fauteuil, toiles. python textures.py <dossier Poly Haven>"""
import sys, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
PH = sys.argv[1]; S = '../img/'; r = np.random.default_rng(4)
def bruit(n, oct=6, f0=3, p=.5):
    """bruit fractal qui se raccorde sur les bords"""
    o = np.zeros((n, n))
    for k in range(oct):
        f = f0*2**k; g = r.random((f, f)); im = np.pad(g, 2, mode='wrap'); im = Image.fromarray((im*255).astype(np.uint8)).resize((int(n*(f+4)/f),)*2, Image.BICUBIC); c = int(2*n/f); o += np.asarray(im, float)[c:c+n, c:c+n]/255*p**k
    return (o-o.min())/(o.max()-o.min())
def damas(w=512, h=768):
    """palmettes et rinceaux en quinconce, symétriques. renvoie un masque 0..1"""
    K = 2; im = Image.new('L', (w*K, h*K), 0); d = ImageDraw.Draw(im); W, H = w*K, h*K
    def petale(cx, cy, a, l, e, v=255):
        P = []
        for i in range(25): t = i/24; q = e*math.sin(math.pi*t)**.8*(1-.35*t); P.append((t*l, q))
        P += [(x, -y) for x, y in P[::-1]]; c, s = math.cos(a), math.sin(a); d.polygon([(cx+x*c-y*s, cy+x*s+y*c) for x, y in P], fill=v)
    def volute(cx, cy, r0, s, a0, v=255, e=9):
        P = [(cx+s*r0*math.exp(-.33*t)*math.cos(t+a0), cy-r0*math.exp(-.33*t)*math.sin(t+a0)) for t in np.linspace(0, 8, 70)]
        for i, (x, y) in enumerate(P): q = e*K/2*(1-.5*i/70); d.ellipse((x-q, y-q, x+q, y+q), fill=v)
    def motif(cx, cy):
        u = math.pi/2
        for k, (a, l, e) in enumerate(((0, 150, 30), (.42, 138, 24), (.82, 118, 21), (1.22, 92, 18), (1.62, 70, 14))):
            for s in ((1, -1) if a else (1,)): petale(cx, cy, -u+s*a, l*K, e*K); petale(cx, cy, -u+s*a, l*K*.8, e*K*.42, 0)
        for s in (1, -1):
            volute(cx+s*52*K, cy+58*K, 46*K, s, .4); volute(cx+s*30*K, cy+118*K, 30*K, s, 2.6); petale(cx, cy+20*K, u-s*.55, 120*K, 15*K); petale(cx+s*62*K, cy+22*K, -.5 if s > 0 else math.pi+.5, 66*K, 11*K)
        petale(cx, cy+14*K, u, 165*K, 17*K); petale(cx, cy+30*K, u, 110*K, 6*K, 0); d.ellipse((cx-17*K, cy-13*K, cx+17*K, cy+21*K), fill=255); d.ellipse((cx-8*K, cy-4*K, cx+8*K, cy+12*K), fill=0)
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1): motif(W*(.5+dx), H*(.27+dy)); motif(W*dx, H*(.77+dy)); motif(W*(dx+1), H*(.77+dy))
    for s in (1, -1):                       # treillis en ogive
        for t in np.linspace(0, 1, 500):
            for ph in (0, 1): x = W*(.5+s*(.25+.25*math.cos(2*math.pi*t))+ph*0); y = (H*(t+.27+.5*0)+0) % H; q = (4+2*math.sin(t*80))*K*.8; d.ellipse((x-q, y-q, x+q, y+q), fill=255)
    return np.asarray(im.filter(ImageFilter.GaussianBlur(1.2)).resize((w, h), Image.LANCZOS), float)/255
def sauve(a, n, q=88): Image.fromarray(np.clip(a*255, 0, 255).astype(np.uint8)).save(S+n, quality=q)
D = damas(); fil = r.random(D.shape)*.5+.5; fil = .5*fil+.5*np.roll(fil, 1, 0)
sauve(np.stack([D*(.85+.15*fil), fil, np.zeros_like(D)], -1), 'damas.jpg')                      # r : motif, g : trame
n = bruit(1024, 7, 3, .56); m = bruit(1024, 6, 2, .5); y, x = np.mgrid[0:1024, 0:1024]/1024*2*np.pi
v = np.abs(np.sin(x+2*y+n*9)); w = np.abs(np.sin(2*x-y+m*13+2)); veine = np.clip(1-v*7, 0, 1)**1.4*.9+np.clip(1-w*11, 0, 1)**1.5*.6; sauve(np.stack([np.clip(veine*(.35+.9*m), 0, 1), n, m], -1), 'marbre.jpg', 90)
# plafond : nuit peinte, étoiles d'or
N = 1024; c = bruit(N, 6, 3, .55); a = np.stack([.012+.03*c, .025+.055*c, .075+.12*c], -1)**.6; im = Image.fromarray((a*255).astype(np.uint8)).resize((2048, 2048)); d = ImageDraw.Draw(im); pts = r.random((95, 2))*2048
for i, (x0, y0) in enumerate(pts):
    q = 9+r.random()**3*26; P = [(x0+q*(1 if k % 2 == 0 else .34)*math.sin(k*math.pi/5), y0-q*(1 if k % 2 == 0 else .34)*math.cos(k*math.pi/5)) for k in range(10)]; d.polygon(P, fill=(232, 176, 84))
for i in range(0, 60, 3): p, q = sorted(pts, key=lambda t: np.hypot(*(t-pts[i])))[1:3]; d.line([tuple(pts[i]), tuple(p)], fill=(150, 112, 60), width=2)
im.resize((N, N), Image.LANCZOS).save(S+'plafond.jpg', quality=88)
# tapis
im = Image.new('RGB', (512, 512), (120, 10, 16)); t = np.asarray(im, float)/255; e = np.asarray(Image.fromarray((D*255).astype(np.uint8)).resize((256, 256)), float)/255; t = t*(1-.35*np.tile(e, (2, 2))[..., None]); X = np.minimum(np.arange(512), 511-np.arange(512)); b = ((X > 16) & (X < 34)) | ((X > 44) & (X < 50)); t[:, b] = (.62, .42, .15); t *= (.85+.3*r.random((512, 512, 1))); sauve(t, 'tapis.jpg')
def ph(n, k): import glob; return Image.open([f for f in glob.glob(f'{PH}/{n}/textures/*') if k in f.lower()][0]).convert('RGB')
f = np.asarray(ph('ArmChair_01', 'diff').resize((512, 512)), float)/255; l = f.mean(-1, keepdims=True); k = np.clip((l-.2)/.14, 0, 1); sauve(f*(1-k)+k*l*np.array([.62, .05, .08])*1.3, 'fauteuil.jpg')
print([p.split('/')[-1] for p in __import__('glob').glob(f'{PH}/fancy_picture_frame_0*/textures/*')])
