"""Sols, écorce, feuillage et planche des objets scannés (Poly Haven, CC0). PH=dossier SORTIE=dossier python textures.py"""
import os, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter
PH, SO = os.environ['PH'], os.environ['SORTIE']; rng = np.random.default_rng(4)
def sol(n, nom, t=1024, k=1.0):      # R = relief clair/sombre (racine), V et B = pente
    d = np.asarray(Image.open(f'{PH}/{n}_Diffuse.jpg').convert('RGB').resize((t, t), Image.LANCZOS), float)/255; m = np.asarray(Image.open(f'{PH}/{n}_nor_gl.jpg').convert('RGB').resize((t, t), Image.LANCZOS), float)/255
    l = (d**2.2) @ [.25, .6, .15]; l = np.sqrt(np.clip((l/l.mean())**k*.5, 0, 1)); Image.fromarray(np.uint8(np.clip(np.dstack([l, m[..., 0], m[..., 1]]), 0, 1)*255)).save(f'{SO}/{nom}.jpg', quality=76, subsampling=0)
sol('leafy_grass', 'sol0'); sol('rocky_trail', 'sol1'); sol('rock_face_03', 'sol2', k=1.2); sol('bark_willow', 'sol3', k=1.1)

# feuillage : quatre motifs dans une planche, valeurs claires, teintés dans le jeu
Q = 1024; P = Image.new('RGBA', (Q*2, Q*2))
def feuille(im, x, y, a, l, w, v, nerv=True):
    c, s = math.cos(a), math.sin(a); T = np.linspace(0, 1, 13); f = lambda t: w*math.sin(math.pi*t**.75)*(1-.25*t); pt = lambda t, q: (x+c*l*t-s*q, y+s*l*t+c*q); d = ImageDraw.Draw(im)
    g, dr = [pt(t, f(t)) for t in T], [pt(t, -f(t)) for t in T]; ax = [pt(t, 0) for t in T]; col = lambda k: tuple(int(np.clip(v*k*q, 0, 1)*255) for q in (1, 1, .92))+(255,)
    d.polygon(g+ax[::-1], fill=col(1.0)); d.polygon(dr+ax[::-1], fill=col(.80))
    if nerv: d.line(ax, fill=col(1.22), width=max(2, int(w*.10)))
def bouquet(n, L, W, tige=True):     # rameau de feuilles larges, vu de face
    im = Image.new('RGBA', (Q, Q)); d = ImageDraw.Draw(im); R = Q*.40; B = []
    for i in range(n): a = i*2.39996; r = R*math.sqrt((i+.5)/n)*rng.uniform(.8, 1.02); B.append((r, a))
    for r, a in sorted(B, reverse=True):
        x, y = Q/2+r*math.cos(a)*.86, Q/2+r*math.sin(a)*.86; k = r/R; feuille(im, x, y, a+rng.uniform(-.8, .8), L*rng.uniform(.75, 1.15), W*rng.uniform(.8, 1.15), .52+.34*rng.random()+.12*(1-k))
    return im
P.paste(bouquet(74, 170, 40), (0, 0))
def fleurs():
    im = Image.new('RGBA', (Q, Q)); d = ImageDraw.Draw(im); n = 95
    for i in sorted(range(n), key=lambda i: -math.sqrt(i)):
        a = i*2.39996; r = Q*.41*math.sqrt((i+.5)/n); x, y, s = Q/2+r*math.cos(a), Q/2+r*math.sin(a), rng.uniform(34, 50); v = rng.uniform(.72, 1); t = rng.uniform(0, 6)
        for k in range(5): b = t+k*2*math.pi/5; px, py = x+math.cos(b)*s*.55, y+math.sin(b)*s*.55; q = v*rng.uniform(.88, 1.0); d.ellipse([px-s*.5, py-s*.5, px+s*.5, py+s*.5], fill=(int(255*q), int(255*q), int(255*q), 255))
        d.ellipse([x-s*.2, y-s*.2, x+s*.2, y+s*.2], fill=(int(190*v), int(150*v), int(120*v), 255))
    return im
P.paste(fleurs(), (Q, 0))
def pin():                           # branche de conifère : tige du bas vers le haut
    im = Image.new('RGBA', (Q, Q)); d = ImageDraw.Draw(im)
    def br(x, y, a, l, w, n):
        for i in range(n):
            t = i/n; px, py = x+math.cos(a)*l*t, y+math.sin(a)*l*t
            for s in (-1, 1): b = a+s*rng.uniform(.55, .95); m = w*(1-t*.75)*rng.uniform(.8, 1.15); v = rng.uniform(.42, .95); d.line([(px, py), (px+math.cos(b)*m, py+math.sin(b)*m)], fill=(int(235*v), int(255*v), int(225*v), 255), width=7)
        d.line([(x, y), (x+math.cos(a)*l, y+math.sin(a)*l)], fill=(110, 84, 60, 255), width=9)
    for i in range(9):
        t = .06+.86*i/9; y = Q*(.98-.94*t); l = Q*.45*(1-t)**.75+30
        for s in (-1, 1): br(Q/2, y, -math.pi/2+s*rng.uniform(.85, 1.05), l, 70, int(l/9)+3)
    br(Q/2, Q*.985, -math.pi/2, Q*.95, 76, 90); return im
P.paste(pin(), (0, Q))
def fougere():
    im = Image.new('RGBA', (Q, Q)); d = ImageDraw.Draw(im)
    for i in range(30):
        t = (i+.5)/30; y = Q*(.985-.95*t); l = Q*.44*math.sin(math.pi*min(1, .16+t*.9))**.8*(1-t*.35)
        for s in (-1, 1): feuille(im, Q/2, y, -math.pi/2+s*(1.25-.45*t), l+14, 25*(1-.6*t)+5, rng.uniform(.6, .95))
    d.line([(Q/2, Q), (Q/2, Q*.04)], fill=(170, 175, 120, 255), width=9); return im
P.paste(fougere(), (Q, Q)); P = P.resize((1024, 1024), Image.LANCZOS); A = np.asarray(P).astype(float); a = A[..., 3:]/255   # on étale la couleur sous le vide : pas de liseré
from scipy.ndimage import gaussian_filter; fl = lambda x, r: gaussian_filter(x, (r, r, 0)); C = fl(A[..., :3]*a, 12)/np.maximum(fl(a, 12), 1e-3); C = A[..., :3]*a+C*(1-a)
Image.fromarray(np.uint8(np.clip(np.dstack([C, A[..., 3]]), 0, 255))).save(f'{SO}/feuilles.webp', quality=88, exact=True)
