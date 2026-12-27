"""Nuages : de vrais volumes, éclairés une fois pour toutes depuis six directions.
Le jeu mélange ensuite les six images selon la place du soleil : même nuage à l'aube, sous l'orage ou à contre-jour.
python nuages.py <dossier de sortie>"""
import numpy as np, sys, os
from scipy.ndimage import gaussian_filter, zoom
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
SORTIE = sys.argv[1]; NX, NY, NZ = 512, 256, 288   # largeur, hauteur, profondeur
CEL = (512, 256)

def bruit(forme, exp, rng, bas=2):
    f = [np.fft.fftfreq(n)*max(forme) for n in forme[:2]]+[np.fft.rfftfreq(forme[2])*max(forme)]
    k = np.sqrt(f[0][:, None, None]**2+f[1][None, :, None]**2+f[2][None, None, :]**2); a = np.where(k > bas, np.maximum(k, 1e-3)**(-exp/2), 0)
    s = np.fft.rfftn(rng.standard_normal(forme).astype(np.float32))*a; n = np.fft.irfftn(s, forme, (0, 1, 2)).astype(np.float32); return n/n.std()

def volume(g):
    rng = np.random.default_rng(40+g); F = np.full((NX, NY, NZ), -1e3, np.float32); base = 46
    def boule(c, r):
        m = int(r*1.5)+3; lo = np.maximum(np.floor(c-m).astype(int), 0); hi = np.minimum(np.ceil(c+m).astype(int), F.shape)
        if (hi <= lo).any(): return
        x, y, z = [np.arange(a, b, dtype=np.float32)-q for a, b, q in zip(lo, hi, c)]
        d = r-np.sqrt(x[:, None, None]**2+y[None, :, None]**2+z[None, None, :]**2); v = F[lo[0]:hi[0], lo[1]:hi[1], lo[2]:hi[2]]; np.maximum(v, d, v)
    large = [.36, .30, .40, .22, .38, .27, .42, .33][g]; tours = [3, 2, 4, 1, 2, 3, 5, 2][g]; haut = [150, 178, 120, 185, 105, 165, 95, 140][g]; B = []
    for t in range(tours):                                 # quelques tours, de plus en plus petites vers le haut
        x0 = NX/2+(t-(tours-1)/2)*NX*large/max(1, tours)*1.5+rng.normal(0, 14); h = haut*rng.uniform(.62, 1) if t else haut; z0 = NZ/2+rng.normal(0, 14); y = base+18; R = 60*rng.uniform(.8, 1.05)
        while y < base+h: B.append((np.array([x0+rng.normal(0, 16), y, z0+rng.normal(0, 13)]), R*(1-.52*((y-base)/max(h, 1))**1.4))); y += R*.42
    for _ in range(9+3*tours): B.append((np.array([NX/2+rng.normal(0, 1)*NX*large*.42, base+rng.uniform(8, 32), NZ/2+rng.normal(0, 26)]), rng.uniform(26, 46)))
    for n, k in ((22, .42), (11, .40), (5, .44)):          # bourgeons sur bourgeons : l'aspect chou-fleur
        N = []
        for c, r in B:
            for _ in range(n):
                u = rng.standard_normal(3); u /= np.linalg.norm(u); u[1] = abs(u[1])*.9-.18; q = c+u*r*rng.uniform(.78, .98)
                if q[1] > base-4: N.append((q, r*k*rng.uniform(.6, 1.2)))
        for c, r in B: boule(c, r)
        B = N if len(N) < 9000 else [N[i] for i in rng.choice(len(N), 9000, False)]
    for c, r in B: boule(c, r)
    n1, n2 = bruit(F.shape, 3.6, rng, 3), bruit(F.shape, 2.9, rng, 22); y = np.arange(NY, dtype=np.float32)[None, :, None]
    F += n1*3.4+n2*2.0; F -= np.clip(base-y+n1*3, 0, None)*.75     # dessous plat, un peu effiloché
    D = np.clip(F/9+.12, 0, 1)*np.clip(.72+.22*n1, .2, 1.3)
    b = np.minimum(np.minimum(np.arange(NX), NX-1-np.arange(NX))/26, 1)[:, None, None]*np.minimum((NY-1-np.arange(NY))/14, 1)[None, :, None]*np.minimum(np.arange(NY)/14, 1)[None, :, None]; return (D*b).astype(np.float32)

def nuage(g):
    D = volume(g); k = .12; L = []
    def ombre(ax, sens):
        d = D if sens else np.flip(D, ax); c = np.cumsum(d, ax, dtype=np.float32)-d*.5; c = c if sens else np.flip(c, ax)
        t = c*k
        return .70*np.exp(-t)+.24*np.exp(-t*.30)+.09*np.exp(-t*.08)      # rebonds multiples dans le nuage
    c = np.cumsum(D, 2)*k*1.5; T = np.exp(-(c-D*k*1.5)); P = T*(1-np.exp(-D*k*1.5)); A = P.sum(2)
    for ax, sens in ((0, False), (0, True), (1, False), (1, True), (2, True), (2, False)):   # droite, gauche, haut, bas, devant, derrière
        L.append((P*ombre(ax, sens)).sum(2)/np.maximum(A, 1e-3))
    L = np.stack(L+[A], -1); L = np.flip(L.transpose(1, 0, 2), 0)
    m = A.T[::-1][..., None] > .02; f = L[..., :6]*m; w = m.astype(np.float32)        # couleurs prolongées sous le vide : pas de liseré
    fl = np.stack([gaussian_filter(f[..., i], 14) for i in range(6)], -1); wl = gaussian_filter(w[..., 0], 14)[..., None]; L[..., :6] = np.where(m, L[..., :6], fl/np.maximum(wl, 1e-3)); print('nuage', g, flush=True); return L

def mer(_=0):
    """la mer de nuages vue de dessus, raccordable : même volume, lumière de quatre côtés et d'en haut, relief"""
    n, nz = 768, 150; rng = np.random.default_rng(11); F = np.full((n, n, nz), -1e3, np.float32)
    def boule(c, r):
        m = int(r)+4; ix, iy = [np.arange(int(q)-m, int(q)+m+1) for q in c[:2]]; z0, z1 = max(0, int(c[2])-m), min(nz, int(c[2])+m+1); 
        if z1 <= z0: return
        d = r-np.sqrt((ix-c[0])[:, None, None]**2+(iy-c[1])[None, :, None]**2+(np.arange(z0, z1)-c[2])[None, None, :]**2); J = np.ix_(ix % n, iy % n, np.arange(z0, z1)); F[J] = np.maximum(F[J], d.astype(np.float32))
    f = np.fft.fftfreq(n)*n; k = np.sqrt(f[:, None]**2+f[None, :]**2); b = np.fft.ifft2(np.fft.fft2(rng.standard_normal((n, n)))*np.where(k > 0, np.maximum(k, 1)**-1.6, 0)*np.exp(-(k/7)**2)).real; b = (b-b.min())/(b.max()-b.min())
    B = [];
    for x, y in rng.uniform(0, n, (190, 2)): h = b[int(x), int(y)]; B.append((np.array([x, y, 12+66*h]), 20+34*h*rng.uniform(.6, 1.1)))
    for m, q in ((20, .42), (9, .42), (3, .45)):
        N = []
        for c, r in B:
            boule(c, r)
            for _ in range(m):
                u = rng.standard_normal(3); u /= np.linalg.norm(u); u[2] = abs(u[2]); N.append((c+u*r*rng.uniform(.78, .97), r*q*rng.uniform(.6, 1.2)))
        B = N if len(N) < 16000 else [N[i] for i in rng.choice(len(N), 16000, False)]
    for c, r in B: boule(c, r)
    n1, n2 = bruit(F.shape, 3.4, rng, 4), bruit(F.shape, 2.9, rng, 30); z = np.arange(nz, dtype=np.float32); fond = 16+16*b[..., None]+n1*4-z; F = np.maximum(F+n1*3+n2*1.8, fond*.7)
    D = (np.clip(F/9+.12, 0, 1)*np.clip(.75+.2*n1, .2, 1.3)).astype(np.float32); k = .085; f3 = lambda c: .66*np.exp(-c*k)+.26*np.exp(-c*k*.30)+.10*np.exp(-c*k*.08)
    vu = np.flip(np.cumsum(np.flip(D, 2), 2), 2)-D; P = np.exp(-vu*k*1.6)*(1-np.exp(-D*k*1.6)); A = P.sum(2); L = [(P*f3(vu)).sum(2)/A]
    for ax, sens in ((0, False), (0, True), (1, False), (1, True)):      # soleil rasant : l'ombre traverse la tuile et monte un peu
        d = D if sens else np.flip(D, ax); pas = .30; c = np.zeros_like(D); d = np.moveaxis(d, ax, 0); c = np.moveaxis(c, ax, 0); a = np.zeros(d.shape[1:], np.float32)
        for t in range(2*n):                                  # rayon incliné : à chaque pas l'ombre descend de « pas » voxel
            a[:, :-1] = a[:, :-1]*(1-pas)+a[:, 1:]*pas; a[:, -1] *= 1-pas; i = t % n; c[i] = a+d[i]*.5; a += d[i]
        c = np.moveaxis(c, 0, ax); c = c if sens else np.flip(c, ax); L.append((P*f3(c)).sum(2)/A)
    L.append((P*z).sum(2)/A/nz); M = np.stack(L, -1); M[..., :5] /= np.percentile(M[..., :5], 99.8); h = M[..., 5]; M[..., 5] = (h-h.min())/(h.max()-h.min()); M = (np.clip(M, 0, 1)*255).astype(np.uint8).transpose(1, 0, 2)
    Image.fromarray(M[..., [1, 2, 0]]).save(SORTIE+'/merA.webp', quality=86, method=5); Image.fromarray(M[..., [3, 4, 5]]).save(SORTIE+'/merB.webp', quality=88, method=5); np.save(SORTIE+'/mer.npy', M); print('mer', flush=True)

if __name__ == '__main__':
    if len(sys.argv) > 2: mer(); sys.exit()
    with ProcessPoolExecutor(3) as x: R = list(x.map(nuage, range(8)))
    M = np.vstack([np.hstack(R[i*2:i*2+2]) for i in range(4)]); M[..., :6] /= np.percentile(M[..., :6][M[..., 6] > .5], 99.8); M = (np.clip(M, 0, 1)*255).astype(np.uint8)
    Image.fromarray(M[..., [0, 1, 2, 6]], 'RGBA').save(SORTIE+'/nuagesA.webp', quality=84, method=5, exact=True); Image.fromarray(M[..., [3, 4, 5]], 'RGB').save(SORTIE+'/nuagesB.webp', quality=84, method=5)
    np.save(SORTIE+'/n.npy', M)
