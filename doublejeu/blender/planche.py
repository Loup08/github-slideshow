"""DOUBLE JEU — planches dessinées : écrans, panneaux, tapis de jeu, tableaux, feuillages.  Cases de 256 px (8 × 8)."""
import os, math, random, json
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
D = os.path.dirname(os.path.abspath(__file__)); OUT = D + '/../assets/mat/'; IM = D + '/../img/'
F = lambda s, b=True: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf' % ('-Bold' if b else ''), s)
FM = lambda s: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono%s.ttf' % '-Bold', s)
R = random.Random(5); P = Image.new('RGB', (2048, 2048), (40, 40, 44)); CASES = {}
HIDE = 4


def case(n, i, j, w=1, h=1, bg=(20, 22, 26)):
    im = Image.new('RGB', (w * 256, h * 256), bg); CASES[n] = [i / 8, j / 8, w / 8, h / 8]; return im, ImageDraw.Draw(im), lambda: P.paste(im, (i * 256, j * 256))


def crown(d, cx, cy, s, c):
    pts = [(-.5, .36), (.5, .36), (.5, -.30), (.27, .02), (0, -.45), (-.27, .02), (-.5, -.30)]; d.polygon([(cx + x * s, cy + y * s) for x, y in pts], fill=c)
    for x, y in ((-.5, -.36), (0, -.52), (.5, -.36)):
        d.ellipse([cx + x * s - s * .07, cy + y * s - s * .07, cx + x * s + s * .07, cy + y * s + s * .07], fill=c)


def ct(d, xy, t, f, c):
    d.text(xy, t, font=f, fill=c, anchor='mm')


# --- écrans
im, d, ok = case('pc_code', 0, 0, bg=(6, 14, 20))
for k in range(17):
    x = 14 + R.choice([0, 14, 28]); 
    for _ in range(R.randint(1, 5)):
        w = R.randint(12, 60); d.rectangle([x, 26 + k * 13, min(242, x + w), 32 + k * 13], fill=R.choice([(60, 200, 220), (90, 230, 140), (230, 190, 90), (120, 130, 150)])); x += w + 8
        if x > 230: break
d.rectangle([0, 0, 256, 16], fill=(24, 60, 90)); ok()
im, d, ok = case('pc_plan', 1, 0, bg=(8, 18, 34))
for _ in range(12):
    x, y = R.randint(10, 190), R.randint(26, 190); d.rectangle([x, y, x + R.randint(20, 60), y + R.randint(20, 50)], outline=(80, 170, 240), width=3)
for _ in range(5):
    x, y = R.randint(20, 230), R.randint(40, 230); d.ellipse([x - 6, y - 6, x + 6, y + 6], fill=(255, 70, 60))
ct(d, (128, 14), 'PLAN — NIVEAU 0', F(15), (160, 210, 255)); ok()
im, d, ok = case('pc_bourse', 2, 0, bg=(10, 14, 18)); y = 150
pts = []
for x in range(0, 256, 8):
    y = max(40, min(215, y + R.randint(-24, 22))); pts.append((x, y))
d.polygon(pts + [(256, 256), (0, 256)], fill=(14, 60, 46)); d.line(pts, fill=(80, 255, 170), width=4)
[d.line([(0, k), (256, k)], fill=(34, 44, 52)) for k in range(40, 256, 36)]; ct(d, (128, 18), 'COURONNE +4,2 %', F(18), (120, 255, 190)); ok()
im, d, ok = case('camera', 3, 0, bg=(36, 44, 42)); d.polygon([(0, 256), (90, 100), (166, 100), (256, 256)], fill=(62, 74, 70)); d.rectangle([90, 60, 166, 100], fill=(26, 32, 30)); d.polygon([(0, 0), (90, 60), (90, 100), (0, 200)], fill=(48, 58, 55)); d.polygon([(256, 0), (166, 60), (166, 100), (256, 200)], fill=(42, 50, 48)); d.ellipse([118, 118, 140, 140], fill=(150, 160, 150)); d.rectangle([116, 138, 142, 190], fill=(100, 110, 100))
[d.line([(0, k), (256, k)], fill=(24, 30, 28)) for k in range(0, 256, 6)]; d.text((10, 8), 'CAM 03  ● REC', font=F(17), fill=(255, 90, 80)); ok()
im, d, ok = case('pirate', 4, 0, bg=(2, 16, 10))
for x in range(6, 256, 16):
    y0 = R.randint(-100, 160)
    for k in range(14):
        d.text((x, y0 + k * 16), R.choice('01ABCDEF7#%'), font=FM(14), fill=(30, 90 + k * 11, 60))
crown(d, 128, 120, 90, (90, 255, 160)); ct(d, (128, 200), 'ACCÈS', FM(34), (160, 255, 200)); ok()
im, d, ok = case('clavier_num', 5, 0, bg=(30, 33, 38))
for k in range(12):
    x, y = 24 + (k % 3) * 74, 14 + (k // 3) * 60; d.rounded_rectangle([x, y, x + 60, y + 48], 8, fill=(62, 68, 76)); ct(d, (x + 30, y + 24), '123456789*0#'[k], F(28), (230, 235, 240))
ok()
im, d, ok = case('leds', 6, 0, bg=(10, 12, 15))
for k in range(16):
    y = 8 + k * 15; d.rectangle([6, y, 250, y + 12], fill=(24, 27, 32)); d.rectangle([12, y + 3, 100, y + 9], fill=(16, 18, 21))
    for q in range(12):
        d.ellipse([120 + q * 10, y + 3, 126 + q * 10, y + 9], fill=R.choice([(50, 255, 140), (50, 200, 255), (20, 40, 40), (20, 40, 40), (255, 150, 40)]))
ok()
im, d, ok = case('jauges', 7, 0, bg=(14, 15, 18))
for k in range(4):
    x, y = 66 + (k % 2) * 124, 66 + (k // 2) * 124; d.ellipse([x - 52, y - 52, x + 52, y + 52], outline=(200, 200, 200), width=4, fill=(6, 8, 10))
    for q in range(11):
        a = 2.3 + q * .5; d.line([x + math.cos(a) * 40, y + math.sin(a) * 40, x + math.cos(a) * 49, y + math.sin(a) * 49], fill=(240, 240, 230), width=3)
    a = 2.3 + R.random() * 5; d.line([x, y, x + math.cos(a) * 40, y + math.sin(a) * 40], fill=(255, 120, 40), width=5)
ok()
# --- machines à sous
def seven(d, x, y, c=(230, 30, 40)):
    ct(d, (x, y), '7', F(74), (255, 240, 210)); ct(d, (x, y), '7', F(66), c)
def cherry(d, x, y):
    d.line([x - 14, y + 10, x + 6, y - 30], fill=(60, 140, 40), width=5); d.line([x + 16, y + 12, x + 6, y - 30], fill=(60, 140, 40), width=5); d.ellipse([x - 34, y, x - 2, y + 32], fill=(215, 20, 40)); d.ellipse([x + 2, y + 4, x + 34, y + 36], fill=(215, 20, 40))
def bar(d, x, y):
    d.rounded_rectangle([x - 34, y - 17, x + 34, y + 17], 5, fill=(24, 24, 30)); ct(d, (x, y), 'BAR', F(24), (255, 210, 80))
def duck(d, x, y, c=(255, 200, 40)):
    d.ellipse([x - 32, y - 6, x + 24, y + 30], fill=c); d.ellipse([x + 2, y - 32, x + 32, y - 2], fill=c); d.polygon([(x + 28, y - 20), (x + 44, y - 13), (x + 28, y - 8)], fill=(255, 120, 20)); d.ellipse([x + 17, y - 24, x + 22, y - 19], fill=(20, 20, 20))
def diam(d, x, y):
    d.polygon([(x, y - 30), (x + 32, y - 6), (x, y + 32), (x - 32, y - 6)], fill=(90, 220, 255)); d.polygon([(x, y - 30), (x + 12, y - 6), (x, y + 32), (x - 12, y - 6)], fill=(200, 245, 255))
for k, (bg, sy) in enumerate((((90, 10, 40), 'sbc'), ((10, 40, 90), 'dsd'), ((60, 40, 4), 'kkk'), ((40, 10, 80), 'cdb'))):
    im, d, ok = case('rouleaux%d' % k, k, 1, bg=bg)
    for q in range(3):
        x = 45 + q * 83; d.rectangle([x - 38, 20, x + 38, 236], fill=(250, 246, 236)); d.rectangle([x - 38, 20, x + 38, 50], fill=(180, 176, 168)); d.rectangle([x - 38, 206, x + 38, 236], fill=(180, 176, 168))
        for r in range(3):
            {'s': seven, 'b': bar, 'c': cherry, 'd': diam, 'k': duck}[sy[q] if r == 1 else R.choice('sbcd')](d, x, 52 + r * 76)
    d.line([2, 128, 254, 128], fill=(255, 40, 40), width=3); ok()
for k, (t, c, bg) in enumerate((('MIRAGE', (255, 220, 90), (120, 8, 50)), ('JACKPOT', (255, 90, 220), (20, 8, 70)))):
    im, d, ok = case('fronton%d' % k, 4 + k, 1, bg=bg)
    for q in range(26):
        a = q / 26 * 6.283; d.line([128, 128, 128 + math.cos(a) * 220, 128 + math.sin(a) * 220], fill=tuple(min(255, v + 40) for v in bg), width=9)
    ct(d, (128, 128), t, F(48), (0, 0, 0)); ct(d, (126, 124), t, F(48), c)
    for q in range(16):
        for y in (12, 244): d.ellipse([8 + q * 16 - 5, y - 5, 8 + q * 16 + 5, y + 5], fill=(255, 250, 200))
    ok()
im, d, ok = case('roue', 6, 1, bg=(50, 28, 14)); red = {1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36}; seq = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26]
big = Image.new('RGB', (1024, 1024), (50, 28, 14)); b = ImageDraw.Draw(big); b.ellipse([20, 20, 1004, 1004], fill=(110, 62, 28))
for q, v in enumerate(seq):
    a = q * 360 / 37; b.pieslice([70, 70, 954, 954], a, a + 360 / 37, fill=(16, 110, 50) if v == 0 else (170, 20, 26) if v in red else (18, 18, 20), outline=(220, 190, 110), width=3)
b.ellipse([250, 250, 774, 774], fill=(96, 54, 24), outline=(220, 180, 90), width=10); b.ellipse([420, 420, 604, 604], fill=(210, 168, 70))
for q in range(4): b.line([512, 512, 512 + math.cos(q * 1.5708) * 200, 512 + math.sin(q * 1.5708) * 200], fill=(222, 182, 84), width=26)
im.paste(big.resize((256, 256), Image.LANCZOS)); ok()
im, d, ok = case('carte_dos', 7, 1, bg=(140, 20, 30)); d.rectangle([10, 10, 246, 246], outline=(255, 235, 200), width=6); [d.line([k, 0, k + 256, 256], fill=(180, 50, 60), width=3) for k in range(-256, 256, 18)]; [d.line([k, 256, k + 256, 0], fill=(180, 50, 60), width=3) for k in range(-256, 256, 18)]; ok()
# --- tapis
im, d, ok = case('tapis_roulette', 0, 2, 2, 1, (12, 84, 44)); wh = (235, 230, 205)
for k in range(36):
    x, y = 70 + (k // 3) * 31, 24 + (2 - k % 3) * 40; d.rectangle([x, y, x + 31, y + 40], outline=wh, width=2, fill=(160, 22, 28) if k + 1 in red else (18, 18, 20)); ct(d, (x + 16, y + 20), str(k + 1), F(14), wh)
d.rectangle([28, 24, 70, 144], outline=wh, width=2); ct(d, (49, 84), '0', F(24), wh)
for k, t in enumerate(('1-12', '13-24', '25-36')): d.rectangle([70 + k * 124, 144, 194 + k * 124, 180], outline=wh, width=2); ct(d, (132 + k * 124, 162), t, F(17), wh)
for k, t in enumerate(('1-18', 'PAIR', '◆', '◆', 'IMP.', '19-36')): d.rectangle([70 + k * 62, 180, 132 + k * 62, 216], outline=wh, width=2); ct(d, (101 + k * 62, 198), t, F(15), (220, 40, 40) if k == 2 else (10, 10, 10) if k == 3 else wh)
ok()
im, d, ok = case('tapis_bj', 2, 2, 2, 1, (14, 74, 52)); d.arc([40, -330, 472, 150], 20, 160, fill=(235, 200, 110), width=4); ct(d, (256, 60), 'BLACKJACK  PAIE  3 : 2', F(23), (235, 200, 110)); ct(d, (256, 96), 'LE CROUPIER TIRE À 16', F(13), (225, 220, 200))
for k in range(5): x = 60 + k * 98; y = 190 - abs(k - 2) * 26; d.rounded_rectangle([x - 26, y - 36, x + 26, y + 36], 7, outline=(235, 230, 205), width=3)
crown(d, 256, 180, 50, (200, 160, 70)); ok()
im, d, ok = case('billet', 4, 2, bg=(150, 176, 140)); d.rectangle([8, 60, 248, 196], fill=(170, 196, 158), outline=(60, 100, 66), width=5); d.ellipse([92, 78, 164, 178], fill=(120, 154, 116), outline=(50, 90, 60), width=4); crown(d, 128, 128, 40, (40, 80, 50)); [ct(d, p, '100', F(26), (40, 80, 50)) for p in ((44, 84), (212, 172), (44, 172), (212, 84))]; ok()
im, d, ok = case('lingot', 5, 2, bg=(222, 172, 72)); d.rectangle([16, 60, 240, 196], outline=(150, 104, 30), width=6); crown(d, 70, 128, 60, (150, 104, 30)); ct(d, (168, 108), 'COURONNE', F(20), (140, 96, 26)); ct(d, (168, 138), '999,9', F(26), (140, 96, 26)); ct(d, (168, 168), '12,4 kg', F(18), (140, 96, 26)); ok()
im, d, ok = case('livres0', 6, 2, bg=(16, 12, 10))
def livres(d, seed):
    r = random.Random(seed)
    for row in range(2):
        x = 2
        while x < 250:
            w = r.randint(12, 26); h = r.randint(92, 122); c = r.choice([(110, 34, 30), (40, 60, 96), (150, 124, 80), (54, 84, 58), (86, 44, 92), (30, 30, 34), (170, 150, 120)]); y = 126 + row * 128; d.rectangle([x, y - h, x + w - 1, y], fill=c); d.rectangle([x, y - h, x + 2, y], fill=tuple(v // 2 for v in c)); d.rectangle([x + 3, y - h + 12, x + w - 3, y - h + 16], fill=(214, 176, 90)); d.rectangle([x + 3, y - 24, x + w - 3, y - 20], fill=(214, 176, 90)); x += w
livres(d, 3); ok()
im, d, ok = case('dossiers', 7, 2, bg=(16, 14, 12))
for row in range(2):
    for k in range(7):
        x = 2 + k * 36; y = 4 + row * 128; c = R.choice([(48, 60, 84), (70, 34, 34), (40, 42, 46), (120, 100, 70)]); d.rectangle([x, y, x + 33, y + 122], fill=c); d.rectangle([x + 6, y + 16, x + 27, y + 60], fill=(230, 226, 214)); [d.line([x + 9, y + 24 + q * 8, x + 24, y + 24 + q * 8], fill=(90, 90, 90), width=2) for q in range(4)]; d.ellipse([x + 11, y + 90, x + 23, y + 102], fill=(12, 12, 12))
ok()
# --- panneaux
def pan(n, i, j, t, bg, fg, sub=None, sym=None, bd=None):
    im, d, ok = case(n, i, j, bg=bg); d.rounded_rectangle([8, 8, 248, 248], 16, outline=bd or fg, width=8)
    if sym: sym(d)
    ls = t.split('\n'); [ct(d, (128, (196 if sym else 118) + (k - (len(ls) - 1) / 2) * 38), l, F(34 if max(map(len, ls)) < 10 else 25), fg) for k, l in enumerate(ls)]
    if sub: ct(d, (128, 226), sub, F(14), fg)
    ok()
def tri(d): d.polygon([(128, 34), (206, 164), (50, 164)], fill=(20, 20, 20)); d.polygon([(128, 54), (188, 154), (68, 154)], fill=(250, 200, 30)); d.polygon([(134, 72), (110, 118), (128, 118), (118, 148), (148, 104), (130, 104), (144, 72)], fill=(20, 20, 20))
pan('danger', 0, 3, 'DANGER', (250, 200, 30), (20, 20, 20), sym=tri)
pan('interdit', 1, 3, 'ACCÈS\nINTERDIT', (225, 225, 222), (190, 24, 24), sym=lambda d: (d.ellipse([72, 26, 184, 138], fill=(190, 24, 24)), d.rectangle([90, 70, 166, 94], fill=(240, 240, 240))))
def man(d): d.rectangle([60, 40, 196, 160], outline=(240, 255, 245), width=7); d.ellipse([118, 54, 138, 74], fill=(240, 255, 245)); d.line([128, 74, 118, 112], fill=(240, 255, 245), width=13); d.line([118, 112, 142, 146], fill=(240, 255, 245), width=11); d.line([118, 112, 96, 144], fill=(240, 255, 245), width=11); d.line([126, 84, 154, 98], fill=(240, 255, 245), width=9)
pan('sortie', 2, 3, 'SORTIE', (16, 140, 76), (240, 255, 245), sym=man)
pan('video', 3, 3, 'SITE SOUS\nSURVEILLANCE', (30, 60, 130), (240, 240, 245), sym=lambda d: (d.rectangle([70, 60, 160, 110], fill=(240, 240, 245)), d.polygon([(160, 76), (194, 56), (194, 114), (160, 94)], fill=(240, 240, 245))))
im, d, ok = case('couronne', 4, 3, bg=(20, 24, 38)); d.ellipse([14, 14, 242, 242], outline=(214, 168, 70), width=8); crown(d, 128, 112, 100, (220, 172, 70)); ct(d, (128, 188), 'COURONNE', F(24), (220, 172, 70)); ok()
im, d, ok = case('plaque', 5, 3, bg=(196, 152, 66)); d.rectangle([12, 70, 244, 186], outline=(90, 62, 18), width=5); ct(d, (128, 108), 'SALLE DES', F(26), (70, 46, 12)); ct(d, (128, 146), 'COFFRES', F(32), (70, 46, 12)); ok()
im, d, ok = case('affiche', 6, 3, 1, 1, (24, 10, 40)); [d.polygon([(128, 256), (128 + math.cos(-a) * 400, 256 + math.sin(-a) * 400), (128 + math.cos(-a - .1) * 400, 256 + math.sin(-a - .1) * 400)], fill=(90, 20, 90)) for a in np.arange(.1, 3.1, .22)]; ct(d, (128, 74), 'CASINO', F(44), (255, 214, 90)); ct(d, (128, 116), 'LE MIRAGE', F(30), (255, 120, 200)); diam(d, 128, 180); ok()
im, d, ok = case('phares', 7, 3, bg=(12, 12, 14))
for x, c, c2 in ((0, (235, 240, 255), (150, 160, 180)), (128, (230, 30, 24), (90, 8, 8))): d.rounded_rectangle([x + 6, 20, x + 122, 110], 18, fill=c2); d.ellipse([x + 18, 28, x + 74, 104], fill=c); d.ellipse([x + 78, 40, x + 114, 90], fill=(255, 150, 40) if x else c)
d.rectangle([20, 150, 236, 220], fill=(238, 238, 232), outline=(20, 20, 20), width=4); d.rectangle([20, 150, 46, 220], fill=(20, 50, 160)); ct(d, (140, 186), 'DJ-742-CN', F(32), (20, 20, 20)); ok()
CASES['plaque_auto'] = [7 / 8 + 20 / 2048, 3 / 8 + 150 / 2048, 216 / 2048, 70 / 2048]; CASES['phare_av'] = [7 / 8 + 6 / 2048, 3 / 8 + 20 / 2048, 116 / 2048, 90 / 2048]; CASES['phare_ar'] = [7 / 8 + 134 / 2048, 3 / 8 + 20 / 2048, 116 / 2048, 90 / 2048]
# --- marquages (fond transparent simulé : teinte de tôle neutre)
for k, (a, b, c) in enumerate((('CRNU', '418 206', '45G1'), ('LVNT', '073 551', '22G1'))):
    im, d, ok = case('conteneur%d' % k, k, 4, bg=(236, 236, 232)); d.text((20, 26), a, font=F(58), fill=(24, 26, 30)); d.text((20, 90), b, font=F(46), fill=(24, 26, 30)); d.text((20, 146), c, font=F(36), fill=(24, 26, 30)); d.text((20, 194), 'MAX 30 480 KG', font=F(24), fill=(24, 26, 30)); ok()
im, d, ok = case('compagnie', 2, 4, 2, 1, (236, 236, 232)); crown(d, 86, 128, 120, (24, 34, 70)); d.text((170, 66), 'LEVANT', font=F(72), fill=(24, 34, 70)); d.text((172, 146), 'MARITIME', font=F(48), fill=(190, 40, 34)); ok()
im, d, ok = case('rayures', 4, 4, bg=(240, 186, 24)); [d.polygon([(k, 256), (k + 40, 256), (k + 296, 0), (k + 256, 0)], fill=(20, 20, 22)) for k in range(-256, 256, 80)]; ok()
im, d, ok = case('fragile', 5, 4, bg=(168, 128, 84)); ct(d, (128, 196), 'FRAGILE', F(42), (40, 24, 14)); d.polygon([(90, 40), (166, 40), (156, 92), (134, 108), (134, 142), (156, 150), (100, 150), (122, 142), (122, 108), (100, 92)], fill=(40, 24, 14)); ok()
im, d, ok = case('caisse_arme', 6, 4, bg=(74, 82, 52)); ct(d, (128, 70), 'MUNITIONS', F(32), (232, 190, 60)); ct(d, (128, 116), '5,56 × 45', FM(28), (225, 220, 200)); d.rectangle([20, 160, 236, 172], fill=(232, 190, 60)); ct(d, (128, 206), 'LOT 07-B', FM(24), (225, 220, 200)); ok()
im, d, ok = case('croix', 7, 4, bg=(236, 236, 232)); d.rectangle([98, 34, 158, 222], fill=(210, 24, 30)); d.rectangle([34, 98, 222, 158], fill=(210, 24, 30)); ok()
# --- papiers, clavier
im, d, ok = case('papier', 0, 5, bg=(236, 231, 216)); ct(d, (128, 26), 'CONFIDENTIEL', F(22), (170, 30, 30)); [d.line([20, 52 + k * 13, R.randint(150, 236), 52 + k * 13], fill=(90, 88, 84), width=3) for k in range(14)]; ok()
im, d, ok = case('journal', 1, 5, bg=(214, 208, 192)); ct(d, (128, 26), 'LE LEVANT', F(32), (24, 24, 24)); d.rectangle([14, 52, 130, 130], fill=(120, 118, 112)); [d.line([140, 56 + k * 9, 242, 56 + k * 9], fill=(90, 88, 84), width=3) for k in range(9)]; ct(d, (128, 148), 'LE BARON NIE TOUT', F(19), (24, 24, 24)); [d.line([14 + c * 78, 168 + k * 9, 82 + c * 78, 168 + k * 9], fill=(90, 88, 84), width=3) for k in range(9) for c in range(3)]; ok()
im, d, ok = case('clavier', 2, 5, bg=(26, 28, 32)); [d.rounded_rectangle([6 + c * 16.4, 50 + r * 30, 19 + c * 16.4, 75 + r * 30], 3, fill=(66, 70, 78)) for r in range(5) for c in range(15)]; d.rounded_rectangle([70, 200, 180, 224], 3, fill=(66, 70, 78)); ok()
im, d, ok = case('caisson', 3, 5, bg=(210, 214, 218)); [d.rounded_rectangle([14, 14 + k * 80, 242, 84 + k * 80], 6, outline=(120, 124, 130), width=5, fill=(222, 226, 230)) for k in range(3)]; [d.rounded_rectangle([98, 34 + k * 80, 158, 46 + k * 80], 5, fill=(90, 94, 100)) for k in range(3)]; ok()
im, d, ok = case('coffrets', 4, 5, bg=(150, 124, 70))
for r in range(6):
    for c in range(4): x, y = 3 + c * 63.5, 3 + r * 42.3; d.rectangle([x, y, x + 58, y + 38], fill=(188, 156, 92), outline=(96, 74, 34), width=3); d.ellipse([x + 38, y + 12, x + 50, y + 24], fill=(70, 52, 22)); d.rectangle([x + 8, y + 8, x + 28, y + 18], fill=(222, 196, 130)); 
ok()
im, d, ok = case('fenetre_nuit', 5, 5, bg=(20, 24, 34)); d.rectangle([14, 14, 242, 242], fill=(255, 206, 128)); d.rectangle([14, 150, 242, 242], fill=(226, 160, 84)); d.rectangle([14, 14, 70, 242], fill=(190, 110, 60)); d.rectangle([190, 14, 242, 242], fill=(190, 110, 60)); d.rectangle([122, 14, 134, 242], fill=(30, 26, 26)); d.rectangle([14, 116, 242, 126], fill=(30, 26, 26)); ok()
im, d, ok = case('vitrail', 6, 5, bg=(24, 20, 20)); ok()
im, d, ok = case('grille', 7, 5, bg=(60, 64, 70)); [d.rectangle([10, 10 + k * 16, 246, 18 + k * 16], fill=(14, 15, 17)) for k in range(15)]; ok()
# façades de ville (jour noir, fenêtres allumées) : 4 cases
for k in range(4):
    c0 = [(34, 36, 44), (48, 42, 40), (30, 40, 48), (56, 50, 46)][k]; im, d, ok = case('ville%d' % k, k * 2, 6, 2, 2, c0); r = random.Random(20 + k); nx, ny = ((16, 20), (12, 16), (20, 22), (10, 14))[k]; w, h = 512 / nx, 512 / ny
    for i in range(nx):
        for j in range(ny):
            lit = r.random() < (.30, .24, .42, .2)[k]; cc = r.choice([(255, 206, 130), (255, 226, 170), (210, 226, 255), (255, 180, 100)]) if lit else tuple(int(v * r.uniform(.45, .7)) for v in c0); q = r.uniform(.45, 1) if lit else 1; d.rectangle([i * w + w * .16, j * h + h * .18, (i + 1) * w - w * .16, (j + 1) * h - h * .2], fill=tuple(int(v * q) for v in cc))
    ok()
P.save(OUT + 'planche.webp', quality=88, method=6)
# --- tableaux : visuels du jeu, façon huile
T = Image.new('RGB', (2048, 1024)); tb = {}
src = [('m1', .5), ('m_island', .5), ('m2', .5), ('m5', .5), ('m4', .5), ('m3', .5), ('m_chase', .5), ('m6', .5)]
for k, (n, cx) in enumerate(src):
    a = Image.open(IM + n + '.jpg').convert('RGB'); w, h = a.size; s = min(w, h); x = int((w - s) * cx); a = a.crop((x, 0, x + s, s)).resize((512, 512), Image.LANCZOS); a = a.filter(ImageFilter.ModeFilter(9)).filter(ImageFilter.MedianFilter(5)); a = ImageEnhance.Color(a).enhance(.75)
    v = np.asarray(a).astype(np.float32); rr = np.random.RandomState(k); no = np.asarray(Image.fromarray((rr.rand(512, 512) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.2)), np.float32); no = (no - no.mean()) / no.std(); yy, xx = np.mgrid[0:512, 0:512] / 511. - .5; v = v * (1 + no * .05)[..., None] * (1 - .55 * (xx ** 2 + yy ** 2))[..., None] * np.array([1.06, .97, .82]); T.paste(Image.fromarray(np.clip(v, 0, 255).astype(np.uint8)), ((k % 4) * 512, (k // 4) * 512)); CASES['tableau%d' % k] = [(k % 4) / 4, (k // 4) / 2, 1 / 4, 1 / 2]
T.save(OUT + 'tableaux.webp', quality=86, method=6)
# --- feuillages (alpha) 1024 : palme, feuille large, touffe d'herbe, buisson
L = Image.new('RGBA', (2048, 2048), (46, 74, 30, 0)); d = ImageDraw.Draw(L); r = random.Random(9)
def leaf(d, x0, y0, x1, y1, w, c, n=14):
    a = math.atan2(y1 - y0, x1 - x0); L_ = math.hypot(x1 - x0, y1 - y0); q, p = [], []
    for k in range(n + 1):
        t = k / n; ww = w * math.sin(math.pi * min(1, t ** .75)) * .5; sag = L_ * .10 * t * t; x = x0 + (x1 - x0) * t; y = y0 + (y1 - y0) * t + sag; q.append((x - math.sin(a) * ww, y + math.cos(a) * ww)); p.append((x + math.sin(a) * ww, y - math.cos(a) * ww))
    d.polygon(q + p[::-1], fill=c + (255,)); m = [((a_[0] + b_[0]) / 2, (a_[1] + b_[1]) / 2) for a_, b_ in zip(q, p)]; d.polygon(q + m[::-1], fill=tuple(int(v * .78) for v in c) + (255,))
# palme : 1024 × 2048 (tige vers le bas)
d.line([(512, 2040), (512, 40)], fill=(120, 116, 60, 255), width=20)
for k in range(58):
    t = k / 58; y = 1960 - t * 1880; l = 470 * math.sin(math.pi * (t * .80 + .16)) ** .7
    for s in (1, -1):
        c = (int(58 + 40 * r.random() + 26 * t), int(92 + 44 * r.random()), int(34 + 18 * r.random())); leaf(d, 512, y, 512 + s * l * (1 - .1 * r.random()), y - l * (.42 + .5 * t) + r.uniform(-14, 14), 34, c)
CASES['f_palme'] = [0, 0, .5, 1]
# feuilles larges (plante d'intérieur) 1024×1024
for k in range(9):
    a = -math.pi / 2 + (k - 4) * .33; l = 860 * (1 - abs(k - 4) * .05); x, y = 1536 + math.cos(a) * l * .62, 1004 + math.sin(a) * l; d.line([(1536, 1010), ((1536 + x) / 2, (1010 + y) / 2)], fill=(70, 100, 44, 255), width=12); g = r.random(); leaf(d, 1536 + math.cos(a) * l * .18, 1004 + math.sin(a) * l * .28, x, y, 150, (int(38 + 26 * g), int(92 + 40 * g), int(40 + 14 * g)))
CASES['f_plante'] = [.5, 0, .5, .5]
# herbes 1024×1024
for k in range(150):
    x = 1040 + r.random() * 990; h = 300 + r.random() * 640; g = r.random(); leaf(d, x, 2044, x + r.uniform(-190, 190), 2044 - h, 22, (int(74 + 70 * g), int(96 + 50 * g), int(38 + 24 * g)), 8)
CASES['f_herbe'] = [.5, .5, .5, .5]
A = np.asarray(L).copy(); al = A[..., 3:4] > 128
from numpy import roll
c = A[..., :3].astype(np.float32); m = al[..., 0].copy()
for _ in range(24):
    ac = np.zeros_like(c); n = np.zeros(m.shape, np.float32)
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): q = roll(m, (dy, dx), (0, 1)); ac += roll(c, (dy, dx), (0, 1)) * q[..., None]; n += q
    w = (~m) & (n > 0); c[w] = ac[w] / n[w][:, None]; m |= w
A[..., :3] = c; Image.fromarray(A).resize((1024, 1024), Image.BOX).save(OUT + 'feuilles.webp', quality=88, method=6)
json.dump(CASES, open(OUT + 'planche.json', 'w'))
P.resize((1024, 1024)).save(os.environ.get('PV', '/tmp') + '/planche.png'); b = Image.new('RGB', (1024, 1024), (120, 140, 170)); f = L.resize((512, 512), Image.LANCZOS); b.paste(T.resize((1024, 512)), (0, 0)); b.paste(f, (0, 512), f); b.save(os.environ.get('PV', '/tmp') + '/planche2.png')
