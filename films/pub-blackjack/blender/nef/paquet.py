"""Découpe et emballe les gestes de la croupière pour la page du jeu.
python paquet.py <images jeu_####.png + m_####.png> <fond.png> <cam.json> <sortie scene/> [--pas 1] [--h 1500] [--fen x0,y0]
Chaque image ne garde que ce qui diffère du décor (bords fondus), recadrée ; les bras ont leur propre silhouette pour passer au-dessus des cartes."""
import sys, os, json, io, numpy as np, cv2
from PIL import Image
from multiprocessing import Pool
A = sys.argv[1:]; opt = lambda k, d=None: A[A.index(k) + 1] if k in A else d
IM, FOND, CAM, OUT = A[:4]; PAS = int(opt('--pas', 1)); H = int(opt('--h', 1500)); W = H * 2 // 3; Q = int(opt('--q', 74)); FX, FY = [float(x) for x in opt('--fen', '.158,0').split(',')]
def webp(a, q, **k): b = io.BytesIO(); Image.fromarray(a).save(b, 'WEBP', quality=q, method=5, **k); return b.getvalue()
def decor():   # le décor à l'échelle des gestes, même cadrage
    f = np.array(Image.open(FOND).convert('RGB')); w = round(f.shape[1] * H / f.shape[0]); f = cv2.resize(f, (w, H), interpolation=cv2.INTER_AREA); x = (w - W) // 2; return f[:, x:x + W] if x >= 0 else cv2.copyMakeBorder(f, 0, 0, -x, W - w + x, cv2.BORDER_REPLICATE)
D = R0 = B0 = None; k = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1,) * 2); r = lambda v: max(1, round(v * H / 1500))
lit = lambda i: np.array(Image.open(f'{IM}/jeu_{i:04d}.png').convert('RGB')).astype('f4')
def ecart(a, b, s=9, petit=90):   # ce qui a vraiment bougé entre deux images rendues de la même façon
    e = np.abs(cv2.GaussianBlur(a - b, (0, 0), 1.6 * H / 1500)).max(2); m = (e > s).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, k(r(9))); n, L, S, _ = cv2.connectedComponentsWithStats(m); return np.r_[False, S[1:, 4] > petit * (H / 1500) ** 2][L].astype(np.uint8)
def prepare():   # lueur du décor à compenser, et silhouette de la croupière au repos (toujours dessinée : ses bords ne changent pas d'une image à l'autre)
    global D, R0, B0
    x0, y0 = round(FX * W), round(FY * H); R0 = lit(0); h, w = R0.shape[:2]; D = decor()[y0:y0 + h, x0:x0 + w].astype('f4'); D = cv2.GaussianBlur(D - R0, (0, 0), 7 * H / 1500)
    m = np.zeros((h, w), np.uint8)
    for i in range(6, 72, 6): m |= ecart(lit(i), R0) if os.path.exists(f'{IM}/jeu_{i:04d}.png') else 0
    m = cv2.dilate(m, k(r(5))); m = cv2.copyMakeBorder(m, 200, 200, 200, 200, cv2.BORDER_CONSTANT); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, k(r(60)))[200:-200, 200:-200]; c, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); c = [x for x in c if cv2.contourArea(x) > 1500 * (H / 1500) ** 2]; cv2.drawContours(m := np.zeros((h, w), np.uint8), c, -1, 1, -1); B0 = m
def une(i):
    if R0 is None: prepare()
    a = lit(i); h, w = a.shape[:2]; x0, y0 = round(FX * W), round(FY * H); m = cv2.dilate(ecart(a, R0), k(r(9))) | B0; a = np.clip(a + D, 0, 255).astype(np.uint8)
    M = cv2.imread(f'{IM}/m_{i:04d}.png', 0); M = cv2.resize(M, (W, H), interpolation=cv2.INTER_AREA)[y0:y0 + h, x0:x0 + w]; m = np.maximum(m, (cv2.dilate(M, k(r(3))) > 20).astype(np.uint8))
    al = cv2.GaussianBlur(m.astype('f4'), (0, 0), 3.2 * H / 1500); al = np.clip((al - .12) / .7, 0, 1); al[:2] *= y0 == 0; al[-3:] = 0; al[:, :3] = 0; al[:, -3:] = 0
    if al.max() < .1: al[h // 2:h // 2 + 2, w // 2:w // 2 + 2] = 1
    ys, xs = np.where(al > .01); Y0, Y1, X0, X1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; o = np.dstack([a, (al * 255).astype(np.uint8)])[Y0:Y1, X0:X1]; o[o[..., 3] == 0] = 0
    b = webp(o, Q, alpha_quality=70); mo = b''; mb = None
    if M.max() > 40:
        ys, xs = np.where(M > 20); a0, a1, b0, b1 = (v // 2 * 2 for v in (ys.min(), ys.max() + 2, xs.min(), xs.max() + 2)); c = M[a0:a1, b0:b1]; c = cv2.resize(c, ((b1 - b0) // 2 or 1, (a1 - a0) // 2 or 1), interpolation=cv2.INTER_AREA); mo = webp(np.dstack([np.full((*c.shape, 3), 255, np.uint8), c]), 40, alpha_quality=60); mb = [int(x0 + b0), int(y0 + a0), int(b1 - b0), int(a1 - a0)]
    return b, mo, [int(x0 + X0), int(y0 + Y0), int(X1 - X0), int(Y1 - Y0)], mb
def range_(nom, R): 
    F, B, o = [], [], 0
    for b, mo, q, mb in R: F.append(dict(o=o, l=len(b), x=q[0], y=q[1], w=q[2], h=q[3], **(dict(mo=o + len(b), ml=len(mo), m=mb) if mo else {}))); B += [b, mo]; o += len(b) + len(mo)
    open(f'{OUT}/{nom}.webp', 'wb').write(b''.join(B)); print(f'{nom:9s} {len(R):3d} images {o / 1024:6.0f} ko'); return dict(n=len(F), f=F)
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); C = json.load(open(CAM)); ex = f'{OUT}/gestes.json'; J = json.load(open(ex)) if os.path.exists(ex) else {}; Z = J.get('clips', {})
    with Pool(int(opt('--fils', 2))) as P:
        for n, (a, k) in C['seg'].items(): Z[n] = range_(n, P.map(une, [min((a + j) // PAS * PAS, 423 // PAS * PAS) for j in range(k)], 4))
    J.update(P=C['P'], HC=C['HC'], w=W, h=H, clips=Z, lache=C['lache'], t_l=C['t_l'], paie=C['paie'], ordre=['repos', 'prend', 'donne_c', 'donne_b', 'donne_d', 'donne_g', 'rend', 'ramasse', 'invite', 'paie_c', 'paie_d', 'paie_g', 'sourit', 'desolee', 'bravo'] + (['geante'] if 'geante' in Z else [])); json.dump(J, open(ex, 'w'), separators=(',', ':'))
    print('total', sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT) if f in {n + '.webp' for n in Z}) // 1024, 'ko')
