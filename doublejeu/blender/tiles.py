"""DOUBLE JEU — matières répétables (couleur, relief, ORM), calculées sans raccord visible.  usage : tiles.py [nom…]"""
import sys, os
import numpy as np
from PIL import Image
S = 1024
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'mat'); os.makedirs(OUT, exist_ok=True)
Y, X = np.mgrid[0:S, 0:S].astype(np.float32) / S      # x vers la droite, y vers le bas
fx, fy = np.meshgrid(np.fft.fftfreq(S) * S, np.fft.fftfreq(S) * S)


def nz(seed, lo=2, hi=400, p=1.6, sx=1., sy=1.):
    """bruit fractal périodique (−1..1) : fréquences lo→hi, étirement sx/sy"""
    r = np.random.RandomState(seed); f = np.fft.fft2(r.randn(S, S)); k = np.hypot(fx * sx, fy * sy); a = np.where((k >= lo) & (k <= hi), 1 / np.maximum(k, 1) ** p, 0)
    n = np.real(np.fft.ifft2(f * a)); n -= n.mean(); return (n / (n.std() * 2.6 + 1e-9)).astype(np.float32)


def blur(a, s):
    if a.ndim == 3:
        return np.stack([blur(a[..., i], s) for i in range(a.shape[2])], -1)
    return np.real(np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * s / S) ** 2 * (fx ** 2 + fy ** 2)))).astype(np.float32)


def cells(n, seed, warp=0., jit=1.):
    """cellules de Voronoï périodiques → (distance au bord, numéro, distance au centre)"""
    from scipy.spatial import cKDTree
    r = np.random.RandomState(seed); g = int(round(np.sqrt(n))); p = np.stack(np.meshgrid(np.arange(g), np.arange(g)), -1).reshape(-1, 2) / g + (r.rand(g * g, 2) * jit) / g; p %= 1
    q = np.concatenate([p + [i, j] for i in (-1, 0, 1) for j in (-1, 0, 1)]); t = cKDTree(q); u = X + warp * nz(seed + 1, 3, 40); v = Y + warp * nz(seed + 2, 3, 40)
    d, i = t.query(np.stack([u.ravel(), v.ravel()], 1), k=2); return ((d[:, 1] - d[:, 0]) * g).reshape(S, S).astype(np.float32), (i[:, 0] % len(p)).reshape(S, S), (d[:, 0] * g).reshape(S, S).astype(np.float32)


def sm(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def C(h):
    return np.array([(h >> 16 & 255), (h >> 8 & 255), h & 255], np.float32) / 255


def mix(a, b, t):
    a = np.asarray(a, np.float32); b = np.asarray(b, np.float32); t = np.asarray(t, np.float32)
    return a + (b - a) * (t[..., None] if t.ndim == 2 else t)


def full(c):
    return np.broadcast_to(C(c) if isinstance(c, int) else c, (S, S, 3)).copy()


def bricks(nx, ny, off=.5, joint=.02, warp=0., seed=0, asp=None):
    """appareil → (hauteur 0 joint..1, numéro, u, v locaux) ; joint en fraction de la hauteur de rangée"""
    x = X + warp * nz(seed + 5, 4, 60); y = Y + warp * nz(seed + 6, 4, 60); r = np.floor(y * ny); u = x * nx + (r % 2) * off; c = np.floor(u); fu, fv = u - c, y * ny - r
    a = (ny / nx) if asp is None else asp; du = np.minimum(fu, 1 - fu) * a; dv = np.minimum(fv, 1 - fv); d = np.minimum(du, dv); idx = ((c % nx) * 131 + (r % ny) * 17).astype(int); return sm(joint * .5, joint * 1.6, d), idx, fu, fv


def rnd(idx, seed=0):
    r = np.random.RandomState(seed).rand(99991).astype(np.float32); return r[(idx * 7919 + 13) % 99991]


SIZES = {}


def save(n, col, h, rough, metal=0., ao=None, depth=.004, size=2.5, q=84, extra_n=None):
    """h en unités 0..1 × depth (m) sur une dalle de size mètres"""
    SIZES[n] = size; k = depth * S / size; gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * k
    nn = np.stack([-gx, gy, np.ones_like(gx)], -1); nn /= np.linalg.norm(nn, axis=-1, keepdims=True)
    if ao is None:
        ao = np.clip(1 - np.maximum(0, blur(h, 10) - h) * 1.7, .25, 1)
    o = np.stack([ao, np.broadcast_to(rough, (S, S)), np.broadcast_to(metal, (S, S))], -1).astype(np.float32); col = col * (.55 + .45 * ao[..., None])
    im = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
    im(col).save(f'{OUT}/{n}_c.webp', quality=q, method=5); im(nn * .5 + .5).save(f'{OUT}/{n}_n.webp', quality=88, method=5); im(o).resize((512, 512), Image.BOX).save(f'{OUT}/{n}_o.webp', quality=80, method=5)
    im(np.concatenate([col, nn * .5 + .5, o], 1)).resize((768, 256)).save(os.environ.get('PV', '/tmp') + f'/m_{n}.jpg')


def concrete(n='beton', base=0x8d8b85, seed=1, stains=.5, cracks=True, wet=0.):
    a = nz(seed, 2, 30); b = nz(seed + 1, 20, 500, 1.1); c = mix(full(base), C(base) * .72, sm(-.5, .9, a)); c *= (1 + b * .09)[..., None]
    pit = sm(.93, 1.35, nz(seed + 2, 60, 300, .6) + .2 * b); h = .5 + a * .12 + b * .10 - pit * .5; c = mix(c, C(base) * .45, pit * .6)
    d, _, _ = cells(9, seed + 3, .05); m = nz(seed + 9, 2, 8)
    if cracks:
        k = (1 - sm(.0, .022, d)) * sm(.1, .5, m); c = mix(c, C(0x24221f), k * .8); h -= k * .6
    st = sm(.25, 1.1, nz(seed + 4, 2, 14)); c = mix(c, C(0x3c362e), st * stains); r = .86 - st * .22 + b * .05
    if wet:
        w = sm(.05, .55, nz(seed + 7, 2, 7)); c = c * (1 - .42 * w)[..., None]; r = r * (1 - w) + .07 * w; h = h * (1 - w * .9) + .3 * w * .9
    save(n, c, h, np.clip(r, .05, .95), depth=.012, size=5)


def asphalt(n='asphalte', wet=True, seed=20):
    d, i, dc = cells(16000, seed, .0); g = rnd(i, 3); a = nz(seed, 2, 20); st = 1 - sm(.0, .8, dc); c = full(0x2b2c2e) * (1 + a * .12)[..., None]
    c = mix(c, full(0x6f6d68) * (.5 + .7 * g)[..., None], st * sm(.35, 1, g) * .55); h = .3 + st * .45 * (.4 + g) + a * .12
    e, _, _ = cells(6, seed + 5, .06); k = (1 - sm(0, .02, e)) * sm(-.1, .3, nz(seed + 6, 2, 8)); c = mix(c, C(0x111112), k * .9); h -= k * .5
    pat = sm(.62, .66, nz(seed + 8, 2, 6)); c = mix(c, c * .68, pat); r = np.full((S, S), .84, np.float32) - st * .1
    if wet:
        w = sm(.02, .42, nz(seed + 11, 2, 6, 2.)); damp = sm(-.5, .3, nz(seed + 11, 2, 6, 2.)); c *= (1 - .35 * damp)[..., None]; r = r - .3 * damp; r = r * (1 - w) + .045 * w; h = h * (1 - w) + .38 * w; c = mix(c, c * .75, w)
    save(n, c, h, np.clip(r, .04, .95), depth=.011, size=4)


def marble(n='marbre', base=0xd9d3c8, vein=0x7d7468, seed=40, tile=2, warm=0xc6ae8c, joint=0x8a7f70, checker=None, r0=.12):
    T = tile; idx = (np.floor(X * T) * 7 + np.floor(Y * T) * 13).astype(int); out = np.zeros((S, S, 3), np.float32); w1 = nz(seed, 2, 60, 1.9); w2 = nz(seed + 1, 2, 90, 1.7)
    v = np.abs(nz(seed + 2, 2, 24, 1.8) + .35 * w1); v1 = (1 - sm(0, .10, v)) * sm(-.4, .5, w2); v2 = 1 - sm(0, .035, np.abs(nz(seed + 3, 3, 50, 1.6) + .2 * w2)); c = mix(full(base), C(warm), sm(-.2, 1.1, w1) * .55)
    c = mix(c, C(vein), v1 * .55); c = mix(c, C(vein) * .8, v2 * .38 * sm(0, .6, w1 + .3)); c *= (1 + nz(seed + 4, 50, 500, .8) * .018)[..., None]
    if checker:
        k = ((np.floor(X * T) + np.floor(Y * T)) % 2) > .5; b = full(checker[0]); b = mix(b, C(checker[1]), v1 * .8); b = mix(b, C(checker[1]), v2 * .55); c = np.where(k[..., None], b, c)
    c *= (.94 + .12 * rnd(idx, 5))[..., None]; e = np.minimum(np.minimum((X * T) % 1, 1 - (X * T) % 1), np.minimum((Y * T) % 1, 1 - (Y * T) % 1)); j = 1 - sm(.0025, .006, e); c = mix(c, C(joint), j * .85); h = .6 - j * .5
    sc = sm(.5, 1.3, nz(seed + 6, 2, 12)); save(n, c, h, np.clip(r0 + .10 * sc + j * .5 + .03 * w1, .05, .9), depth=.003, size=2.5)


def terrazzo(n='granito', seed=60):
    d, i, dc = cells(5200, seed, .004); g = rnd(i, 1); st = sm(.10, .25, d) * (g > .35); pal = np.stack([C(x) for x in (0xc9c2b4, 0x8e8478, 0x5d5a57, 0xb08a68, 0xe6e0d4, 0x3b3a3a)]); p = pal[(rnd(i, 2) * 5.99).astype(int)]
    c = mix(full(0xa8a196) * (1 + nz(seed, 2, 20) * .05)[..., None], p, st * .9); save(n, c, .5 + st * .02, .2 + .1 * sm(.2, 1, nz(seed + 1, 2, 12)), depth=.001, size=2.5)


def parquet(n='parquet', seed=70, tones=(0x6b4327, 0x7d5130, 0x5a3520, 0x8a5c38)):
    """chevron de lames"""
    N = 12; W = 1 / N; L = 4; x, y = X * N, Y * N; ci, cj = np.floor(x), np.floor(y); k = (ci + cj) % (2 * L); hor = k < L
    # pavage « bâtons rompus » exact : lame horizontale de L cases / verticale de L cases
    k = (ci - cj) % (2 * L); hor = k < L; u = np.where(hor, k + (x - ci), (2 * L - 1 - k) + (y - cj)); v = np.where(hor, y - cj, x - ci)
    idx = np.where(hor, (ci - k) % N * 97 + cj * 31, ci * 53 + ((cj - (2 * L - 1 - k)) % N) * 71 + 7000).astype(int); g = rnd(idx, 4); e = np.minimum(np.minimum(v, 1 - v), np.minimum(u, L - u)); j = 1 - sm(.012, .035, e)
    pal = np.stack([C(t) for t in tones]); c = pal[(g * 3.99).astype(int)] * (.86 + .3 * rnd(idx, 6))[..., None]
    gh = nz(seed, 3, 480, 1.0, .06, 1.); gv = nz(seed + 1, 3, 480, 1.0, 1., .06); gr = np.where(hor, np.roll(gh, 0), gv); c *= (1 + gr * .20)[..., None]; c = mix(c, C(0x140b06), j * .85)
    save(n, c, .6 + gr * .05 - j * .5, np.clip(.30 + gr * .06 + .16 * sm(.2, 1.2, nz(seed + 3, 2, 10)) + j * .4, .1, .9), depth=.0035, size=2.5)


def planks(n='bois', seed=80, tones=(0x7a5a3c, 0x8a6a48, 0x6a4c32), N=6, dirty=.5, rough=.72, vertical=False, size=2.):
    r = np.floor(Y * N); off = rnd(r.astype(int), 3); u = (X + off) % 1; e = np.minimum(Y * N - r, 1 - (Y * N - r)); eu = np.minimum(u, 1 - u) * N; j = 1 - sm(.012, .05, np.minimum(e, eu)); g = rnd(r.astype(int), 5)
    gr = nz(seed, 3, 500, 1.0, .05, 1.); kn = nz(seed + 2, 2, 8, 1.6, .5, 1.); ring = np.sin((kn * 5 + gr * .6 + Y * N * 2) * 6.28) * .5; pal = np.stack([C(t) for t in tones]); c = pal[(g * (len(tones) - .01)).astype(int)] * (.85 + .3 * rnd(r.astype(int), 8))[..., None] * (1 + gr * .22 + ring * .07)[..., None]
    c = mix(c, C(0x1c140c), sm(.1, 1.1, nz(seed + 4, 2, 16)) * dirty); c = mix(c, C(0x0c0805), j * .9); h = .6 + gr * .12 + ring * .03 - j * .6; a = [c, h, np.clip(rough + gr * .08, .1, .95)]
    if vertical:
        a = [np.rot90(q).copy() for q in a]
    save(n, a[0], a[1], a[2], depth=.006, size=size)


def carpet(n='moquette', seed=90, bg=0x7a1018, g1=0xc48a30, g2=0x3a0710):
    N = 4; x, y = (X * N) % 1 - .5, (Y * N) % 1 - .5; r = np.hypot(x, y); a = np.arctan2(y, x); q = np.abs(np.abs(x) + np.abs(y) - .5); f = sm(.03, .015, q); pet = r - (.20 + .07 * np.cos(a * 8)); f2 = sm(.018, .008, np.abs(pet)); f3 = sm(.10, .085, r) - sm(.05, .035, r); x2, y2 = (X * N + .5) % 1 - .5, (Y * N + .5) % 1 - .5; r2 = np.hypot(x2, y2); a2 = np.arctan2(y2, x2); f4 = sm(.02, .01, np.abs(r2 - (.10 + .035 * np.cos(a2 * 4))))
    c = mix(full(bg), C(g2), sm(.01, -.01, pet) * .75); c = mix(c, C(g1), np.clip(f + f2 + f3 + f4, 0, 1) * .85); tu = nz(seed, 150, 500, .2); c *= (1 + tu * .22)[..., None] * (1 + nz(seed + 2, 2, 12) * .07)[..., None]; save(n, c, .5 + tu * .4, .95, depth=.004, size=2.5)


def wallpaper(n='tenture', seed=100, bg=0x5e1420, fg=0x8d2636, gold=0xb98a3c):
    """damas"""
    c = full(bg); p = np.zeros((S, S), np.float32)
    for ox, oy in ((0, 0), (.5, .5)):
        x, y = np.abs((X * 4 + ox) % 1 - .5), ((Y * 2 + oy) % 1 - .5); w = .5 * (np.cos(np.pi * y) ** 1.0); og = np.abs(x - w * .92); p = np.maximum(p, sm(.030, .018, og))
        for k, (py, sz) in enumerate(((-.16, .17), (.02, .23), (.20, .15))):
            for q in (0, 1):
                X0 = x - q * sz * .62; Y0 = (y - py) * 2 + q * .10; aa = np.arctan2(X0, -Y0) - q * .9; r = np.hypot(X0, Y0); p = np.maximum(p, sm(.012, -.004, r - sz * (.30 + .70 * np.maximum(0, np.cos(aa * (1.6 + q))) ** 1.5)))
        p = np.maximum(p, sm(.01, 0, np.hypot(x, (y - .33) * 2) - .055))
    tu = nz(seed, 120, 500, .3, .3, 1.); c = mix(c, C(fg), p); c = mix(c, C(gold), np.clip(sm(.35, .5, p) - sm(.5, .65, p), 0, 1) * .6); c *= (1 + tu * .07)[..., None]; save(n, c, .4 + p * .35 + tu * .1, np.clip(.75 - p * .32, .1, 1), depth=.0022, size=1.6)


def plaster(n='enduit', base=0xd9cbb2, seed=110, dirt=0x7a6a52, rough=.9, dep=.010, amt=.35, size=4):
    a = nz(seed, 2, 30, 1.8); b = nz(seed + 1, 30, 400, 1.0); tr = nz(seed + 2, 6, 120, 1.3, .35, 1.); c = full(base) * (1 + a * .05 + b * .03)[..., None]; st = sm(.15, 1.2, nz(seed + 3, 2, 18)); c = mix(c, C(dirt), st * amt); h = .5 + tr * .22 + b * .16 + a * .1; save(n, c, h, np.clip(rough - st * .06, .1, 1), depth=dep, size=size)


def brick(n='brique', seed=120, tones=(0x7d3f2c, 0x8f4b34, 0x6a3426, 0x9a5a42), mortar=0x8a8278):
    h, i, u, v = bricks(8, 20, .5, .09, .003, seed); g = rnd(i, 2); a = nz(seed, 10, 400, 1.0); pal = np.stack([C(t) for t in tones]); c = pal[(g * 3.99).astype(int)] * (.8 + .35 * rnd(i, 3))[..., None] * (1 + a * .14)[..., None]; c = mix(full(mortar) * (1 + a * .12)[..., None], c, h); st = sm(.1, 1.1, nz(seed + 4, 2, 10)); c = mix(c, C(0x2a2420), st * .45); save(n, c, h * (.7 + .2 * rnd(i, 5)) + a * .08, .88 - .08 * h, depth=.012, size=2)


def stoneblocks(n='pierre', seed=130, base=0xb3a68e, nx=2, ny=4, size=3.2, joint=.018, dep=.012, var=.12):
    h, i, u, v = bricks(nx, ny, .5, joint, 0, seed); a = nz(seed, 3, 200, 1.4); b = nz(seed + 1, 60, 500, .7); c = full(base) * (1 - var + 2 * var * rnd(i, 3))[..., None] * (1 + a * .08 + b * .05)[..., None]; vn = (1 - sm(0, .05, np.abs(nz(seed + 2, 2, 20, 1.7)))) * .25; c = mix(c, C(0x7a6248), vn); c = mix(c, C(0x4a4034), (1 - h) * .75); pit = sm(1., 1.4, nz(seed + 5, 40, 200, .8)); save(n, c, .2 + h * .6 + a * .05 + b * .05 - pit * .2, .62 + b * .08, depth=dep, size=size)


def paving(n='dalles', seed=140):
    d, i, _ = cells(36, seed, .012, .75); h = sm(.03, .16, d); a = nz(seed, 4, 300, 1.2); g = rnd(i, 1); c = full(0xa79a86) * (.75 + .45 * g)[..., None] * (1 + a * .10)[..., None]; c = mix(c, C(0x9a7e62), (rnd(i, 4) > .7) * .4); mo = nz(seed + 3, 4, 100); c = mix(full(0x4a4a36) * (1 + mo * .25)[..., None], c, h); st = sm(.2, 1., nz(seed + 6, 2, 12)); c = mix(c, C(0x3e3a30), st * .35); save(n, c, h * (.65 + .15 * g) + a * .08, np.clip(.8 - h * .12, 0, 1), depth=.018, size=3)


def grate(n='caillebotis', seed=150, base=0x3b4249):
    N = 4; x, y = (X * N) % 1, (Y * N) % 1; e = np.minimum(np.minimum(x, 1 - x), np.minimum(y, 1 - y)); fr = 1 - sm(.045, .055, e); M = 36; bx = np.abs((X * M * 1.) % 1 - .5); by = np.abs((Y * M / 3) % 1 - .5); bar = np.maximum(sm(.26, .20, bx), sm(.06, .04, by)); solid = np.maximum(bar, fr); a = nz(seed, 10, 400, 1.0); c = mix(full(0x050607), C(base) * 1., solid) * (1 + a * .10 * solid)[..., None]; k = sm(.4, 1.2, nz(seed + 2, 2, 16)); c = mix(c, C(0x6a4a30), k * .25 * solid); sc = sm(.028, .018, np.hypot((x - .07) % .86 - .0, (y - .07) % .86)); save(n, c + (sc * .12)[..., None], solid * .9 + sc * .1, np.where(solid > .5, .42 + a * .08 + k * .2, .95), np.where(solid > .5, .85, 0.), ao=np.clip(.25 + solid * .75, 0, 1), depth=.014, size=2.5)


def rackfloor(n='dalle_tech', seed=155):
    N = 4; x, y = (X * N) % 1, (Y * N) % 1; i = (np.floor(X * N) * 7 + np.floor(Y * N) * 29).astype(int); e = np.minimum(np.minimum(x, 1 - x), np.minimum(y, 1 - y)); j = 1 - sm(.008, .016, e); d, k, _ = cells(16000, seed); perf = rnd(i, 3) > .78; M = 14; hole = sm(.30, .24, np.hypot((x * M) % 1 - .5, (y * M) % 1 - .5)) * (e > .09) * perf; c = full(0x565d66) * (.92 + .14 * rnd(i, 2))[..., None] * (1 + (rnd(k, 5) - .5) * .14)[..., None]; c = mix(c, C(0x08090a), np.maximum(j, hole) * .95); st = sm(.2, 1.1, nz(seed + 2, 2, 14)); save(n, c, .6 - np.maximum(j, hole) * .5, np.clip(.28 + st * .2 + j * .4, 0, 1), .1, depth=.006, size=2.5)


def techwall(n='tech', seed=160):
    c = full(0x3a4149); h = np.full((S, S), .6, np.float32); a = nz(seed, 10, 400, 1.); r = np.random.RandomState(seed); m = np.zeros((S, S), np.float32)
    def rect(x0, y0, x1, y1):
        dx = np.minimum(X - x0, x1 - X); dy = np.minimum(Y - y0, y1 - Y); return np.minimum(dx, dy)
    for x0, y0, x1, y1, ty in ((0, 0, .5, .46, 0), (.5, 0, 1, .30, 1), (.5, .30, 1, .62, 2), (0, .46, .25, 1, 1), (.25, .46, .5, 1, 2), (.5, .62, .78, 1, 0), (.78, .62, 1, 1, 1)):
        d = rect(x0, y0, x1, y1); ins = d > 0; h = np.where(ins, .35 + .3 * sm(.004, .010, d), h); c = np.where((ins & (d > 0))[..., None], C(0x3a4149) * (.8 + .35 * r.rand()), c)
        if ty == 1:
            g = sm(.35, .2, np.abs((Y * 40) % 1 - .5)) * (d > .035); h = h - g * .25; c = mix(c, C(0x0a0c0e), g * .8)
        if ty == 2:
            d2 = d - .03; g = sm(.0, .004, d2); h = h + g * .15; c = mix(c, C(0x4a525c), g * .7)
        for bx, by in ((x0 + .018, y0 + .018), (x1 - .018, y0 + .018), (x0 + .018, y1 - .018), (x1 - .018, y1 - .018)):
            s = sm(.007, .005, np.hypot(X - bx, Y - by)); h += s * .12; m = np.maximum(m, s)
        c = np.where(((d > 0) & (d < .004))[..., None], C(0x0c0e10), c)
    c = c * (1 + a * .08)[..., None]; c = mix(c, C(0x7a828a), m * .6); st = sm(.3, 1.2, nz(seed + 3, 2, 20)); save(n, c, h, np.clip(.45 + a * .06 + st * .15, 0, 1), .75, depth=.022, size=2.5)


def corrugated(n='tole', seed=170, base=0xc8c8c8):
    """bac acier vertical — teinté par le jeu (conteneurs)"""
    N = 9; u = (X * N) % 1; p = sm(.08, .24, u) - sm(.56, .72, u); a = nz(seed, 4, 300, 1.2); c = full(base) * (1 + a * .06)[..., None]; dr = nz(seed + 1, 3, 200, 1.1, 1., .05); rust = sm(.55, 1.25, nz(seed + 2, 3, 120, 1.3) + .5 * dr); c = mix(c, C(0x5a2c14), rust * .85); c = mix(c, c * .55, sm(.1, 1.2, dr) * .5); d = sm(.9, 1.3, nz(seed + 4, 3, 40)); save(n, c, p * .8 + a * .03 - d * .1, np.clip(.48 + rust * .4 + a * .05, 0, 1), .15 * (1 - rust), depth=.036, size=2.5)


def metalpaint(n='metal', seed=180, base=0xb8bcc0):
    a = nz(seed, 3, 40, 1.5); b = nz(seed + 1, 60, 500, .8); sc = nz(seed + 2, 20, 500, .7, .03, 1.); c = full(base) * (1 + a * .05)[..., None]; ch = sm(.95, 1.15, nz(seed + 3, 8, 300, 1.1) + .15 * a); c = mix(c, C(0x4a4c50), ch * .8); r_ = sm(.8, 1.3, nz(seed + 4, 3, 150, 1.3)); c = mix(c, C(0x5a3018), r_ * .7); save(n, c, .6 + b * .10 - ch * .3 + sc * .05, np.clip(.45 + sc * .08 + r_ * .35, .1, 1), np.clip(.2 + ch * .7 - r_ * .8, 0, 1), depth=.0022, size=2)


def sand(n='sable', seed=190):
    w = nz(seed, 2, 12, 1.5); rp = np.sin((Y * 26 + w * 1.1 + nz(seed + 1, 2, 30, 1.6) * .6) * 6.2832); a = nz(seed + 2, 100, 512, .2); g = nz(seed + 3, 3, 40, 1.5); c = full(0xc9ac7c) * (1 + g * .09 + a * .14 + rp * .05)[..., None]; d, i, dc = cells(900, seed + 4); peb = sm(.32, .2, dc) * (rnd(i, 1) > .93); c = mix(c, full(0x8a7a66) * (.6 + .8 * rnd(i, 2))[..., None], peb); save(n, c, .5 + rp * .13 * sm(-.6, .6, g) + g * .2 + a * .07 + peb * .3, .93 - peb * .2, depth=.045, size=4)


def rock(n='roche', seed=200, base=0x6f655a):
    a = nz(seed, 2, 300, 1.7); d, i, _ = cells(30, seed + 1, .06); d2, i2, _ = cells(240, seed + 2, .03); st = nz(seed + 3, 2, 200, 1.4, .3, 1.); h = .35 + a * .28 + sm(0, .4, d) * .18 * (rnd(i, 1)) + sm(0, .3, d2) * .09 + st * .16; h = (h - h.min()) / np.ptp(h); c = full(base) * (.55 + .8 * h)[..., None] * (.9 + .2 * rnd(i, 2))[..., None]; c = mix(c, C(0x8c7a60), sm(.1, 1, st) * .4); mo = sm(.5, 1.1, nz(seed + 5, 3, 60)) * sm(.45, .7, h); c = mix(c, C(0x4c5a30), mo * .55); save(n, c, h, np.clip(.9 - .12 * h, 0, 1), depth=.16, size=4)


def hedge(n='haie', seed=210):
    h = np.zeros((S, S), np.float32); c = full(0x0c1408); r = np.random.RandomState(seed)
    for L in range(5):
        d, i, dc = cells(1500, seed + L * 11, .0); a = rnd(i, L) * 6.283; from_ = dc; ww = rnd(i, L + 9); lf = sm(.62, .50, dc * (1.15 + .35 * np.cos(2 * (np.arctan2(nz(seed + L, 60, 200, .5), nz(seed + L + 40, 60, 200, .5)) - a)))); lv = (.2 + L * .16) * (.8 + .3 * ww); m = (lf > .5) & (rnd(i, L + 3) > .28); c = np.where(m[..., None], mix(C(0x20391a), C(0x5a7e34), np.clip(L / 5 + (ww - .5) * .6, 0, 1)) * (.5 + .13 * L), c); h = np.where(m, lv + lf * .06 - dc * .10, h)
    save(n, c, np.clip(h, 0, 1), .62, depth=.10, size=2, ao=np.clip(.25 + h * .95, 0, 1))


def grass(n='herbe', seed=220):
    a = nz(seed, 80, 512, .35, 1., .25); b = nz(seed + 1, 2, 24, 1.6); c = mix(full(0x26361a), C(0x5a6e30), sm(-.9, 1.1, a)); c = mix(c, C(0x7a6a42), sm(.2, 1.2, b) * .4); save(n, c, .5 + a * .3 + b * .15, .92, depth=.05, size=3)


def ceiling(n='faux_plafond', seed=230):
    N = 4; x, y = (X * N) % 1, (Y * N) % 1; e = np.minimum(np.minimum(x, 1 - x), np.minimum(y, 1 - y)); f = 1 - sm(.018, .024, e); a = nz(seed, 100, 500, .3); p = sm(1.0, 1.3, nz(seed + 1, 50, 260, .5)); i = (np.floor(X * N) * 3 + np.floor(Y * N) * 11).astype(int); c = full(0xc9c6bf) * (.93 + .1 * rnd(i, 2))[..., None] * (1 + a * .04)[..., None]; c = mix(c, C(0x5a5752), p * .5); c = mix(c, C(0xe2e2e0), f); save(n, c, .4 + f * .45 - p * .3 + a * .05 + .1 * sm(.024, .06, e), .9 - f * .4, depth=.010, size=2.5)


def coffer(n='caissons', seed=240, bg=0xc9bfa9, gold=0xb08a3e, deep=0x8d8069):
    N = 2; x, y = (X * N) % 1, (Y * N) % 1; e = np.minimum(np.minimum(x, 1 - x), np.minimum(y, 1 - y)); h = 1 - .28 * sm(.09, .10, e) - .22 * sm(.14, .15, e) - .2 * sm(.19, .22, e); r = np.hypot(x - .5, y - .5); a = np.arctan2(y - .5, x - .5); ro = sm(.01, -.01, r - (.10 + .025 * np.cos(a * 8))); h += ro * .35; g = np.clip(sm(.095, .10, e) - sm(.115, .12, e) + ro + sm(.15, .155, e) - sm(.165, .17, e), 0, 1); c = mix(full(bg), C(deep), sm(.14, .2, e) * .6) * (1 + nz(seed, 3, 200, 1.3) * .04)[..., None]; c = mix(c, C(gold), g * .9); save(n, c, h, np.clip(.8 - g * .45, 0, 1), g * .8, depth=.09, size=2.5)


def ceildark(n='plafond_nuit', seed=250):
    coffer(n, seed, 0x2a1820, 0xc08c34, 0x160b12)


def gallery(n='rouge_musee', seed=260):
    a = nz(seed, 100, 500, .3, .25, 1.); b = nz(seed + 1, 100, 500, .3, 1., .25); c = full(0x6e1a1c) * (1 + (a + b) * .07 + nz(seed + 2, 2, 12) * .05)[..., None]; save(n, c, .5 + (a + b) * .2, .88, depth=.0016, size=2)


def goldwall(n='or_mur', seed=270):
    N = 5; x, y = (X * N + Y * N) % 1 - .5, (X * N - Y * N) % 1 - .5; e = .5 - np.maximum(np.abs(x), np.abs(y)); h = np.clip(e * 2, 0, 1); a = nz(seed, 5, 300, 1.2); c = full(0x7a5a24) * (1 + a * .08)[..., None]; b = sm(.03, .015, np.hypot(np.minimum(np.abs(x), .5 - np.abs(x)) if False else (np.abs(x) - .5), np.abs(y) - .5) * .5); c = mix(c, C(0xe0b050), b); save(n, c, .3 + np.sqrt(h) * .6 + b * .3, np.clip(.42 + a * .05 - b * .15, 0, 1), .35 + b * .6, depth=.03, size=1.6)


def tiles_wc(n='carrelage', seed=280, base=0xdde0de):
    N = 10; x, y = (X * N) % 1, (Y * N) % 1; e = np.minimum(np.minimum(x, 1 - x), np.minimum(y, 1 - y)); j = 1 - sm(.02, .05, e); i = (np.floor(X * N) * 7 + np.floor(Y * N) * 131).astype(int); c = full(base) * (.93 + .1 * rnd(i, 1))[..., None]; c = mix(c, C(0x6a6660), j * .8); save(n, c, .7 - j * .6 + rnd(i, 2) * .04, .14 + j * .6, depth=.004, size=2)


def rooftile(n='tuile', seed=290):
    N = 8; u = (X * N) % 1; r = np.floor(Y * 6); v = Y * 6 - r; i = (np.floor(X * N) * 7 + r * 57).astype(int); p = np.sqrt(np.clip(1 - ((u - .5) * 2) ** 2, 0, 1)); h = p * .6 + v * .35; c = full(0xa0522f) * (.65 + .6 * rnd(i, 1))[..., None] * (1 + nz(seed, 10, 400, 1.) * .14)[..., None]; c *= (.35 + .65 * sm(0, .12, v) * (.5 + .5 * p))[..., None]; c = mix(c, C(0x4a4a34), sm(.3, 1.1, nz(seed + 2, 3, 40)) * .5); save(n, c, h, .85, depth=.10, size=2.4)


def road(n='route', seed=300):
    asphalt(n, False, seed)


def leather(n='cuir', seed=310):
    d, i, dc = cells(2500, seed, .01); h = sm(0, .35, d); c = full(0xdedad6) * (.8 + .25 * h)[..., None]; save(n, c, h * .5, .42, depth=.003, size=1)


def brushed(n='acier', seed=320, base=0xc4c8cc):
    a = nz(seed, 4, 500, .8, .02, 1.); b = nz(seed + 1, 2, 60, 1.5); sc = sm(1.15, 1.5, nz(seed + 2, 10, 500, .8, .04, 1.)); c = full(base) * (1 + a * .05 + b * .06)[..., None]; g = sm(.4, 1.3, nz(seed + 3, 2, 30)); c = mix(c, C(0x6a6058), g * .4); save(n, c, .5 + a * .1 - sc * .2, np.clip(.33 + a * .08 + g * .25, .08, 1), 1 - g * .3, depth=.0006, size=1.5)


def goldm(n='or', seed=330):
    a = nz(seed, 4, 300, 1.2); sc = sm(.95, 1.3, nz(seed + 2, 10, 500, .8, .05, 1.)); c = full(0xf0bd55) * (1 + a * .06)[..., None]; g = sm(.4, 1.3, nz(seed + 3, 3, 60)); c = mix(c, C(0x8a5a1c), g * .45); save(n, c, .5 + a * .1 - sc * .2, np.clip(.24 + g * .25 + a * .05, .08, 1), 1., depth=.0008, size=1)


def plastic(n='plastique', seed=340):
    d, i, _ = cells(16000, seed); a = nz(seed, 2, 40, 1.5); sc = sm(1.1, 1.4, nz(seed + 2, 10, 500, .7, .08, 1.)); c = full(0xe6e6e6) * (1 + a * .03)[..., None]; c = mix(c, C(0x8a8580), sm(.3, 1.3, nz(seed + 4, 2, 30)) * .25); save(n, c, sm(0, .4, d) * .5 - sc * .3, np.clip(.5 + a * .05 + sc * .15, 0, 1), depth=.0008, size=.8)


def fabric(n='tissu', seed=350):
    a = np.sin(X * 2 * np.pi * 128) * np.sin(Y * 2 * np.pi * 128); b = nz(seed, 100, 500, .3); m = nz(seed + 1, 2, 20, 1.6); c = full(0xdcdcdc) * (1 + a * .08 + b * .08 + m * .05)[..., None]; save(n, c, .5 + a * .3 + b * .2, .93, depth=.0022, size=.6)


def veneer(n='placage', seed=360):
    a = nz(seed, 3, 200, 1.3, 1., .035); b = nz(seed + 1, 40, 500, .6, 1., .03); w = nz(seed + 2, 1, 6, 1.6, 1., .25); v = .5 + .5 * np.sin((Y * 14 + w * .8 + a * .25) * 2 * np.pi); v = v ** 2
    c = mix(full(0xd8ab82), C(0x9a6a46), v * .55); c = c * (1 + a * .10 + b * .07)[..., None]; save(n, c, .5 + b * .12 - v * .08, np.clip(.38 + v * .08 + b * .05, .05, 1), depth=.0010, size=1.6)


ALL = dict(placage=veneer, acier=brushed, plastique=plastic, tissu=fabric, or_=goldm, beton=lambda: concrete(), beton_sombre=lambda: concrete('beton_sombre', 0x5d5c5a, 5, .6), beton_mouille=lambda: concrete('beton_mouille', 0x6d6b66, 9, .6, True, 1.), asphalte=asphalt, marbre=marble, damier=lambda: marble('damier', 0xe2ddd2, 0x8a8278, 44, 4, checker=(0x191a1d, 0x6a6a6c), r0=.09), marbre_vert=lambda: marble('marbre_vert', 0x24443a, 0x8fae9c, 48, 2, 0x16302a, 0x0c1a16, r0=.1), granito=terrazzo, parquet=parquet, bois=lambda: planks(), lambris=lambda: planks('lambris', 84, (0x4a2a18, 0x54301c, 0x402414), 5, .15, .4, True), quai=lambda: planks('quai', 86, (0x7c7264, 0x8a7f6e, 0x6a6256), 8, .4, .85), moquette=carpet, tenture=wallpaper, enduit=plaster, platre=lambda: plaster('platre', 0xcfcac0, 115, 0x9a9282, .92, .004, .15), ocre=lambda: plaster('ocre', 0xcf9d68, 117, 0x7a5236, .9, .012, .3), brique=brick, pierre=stoneblocks, bossage=lambda: stoneblocks('bossage', 135, 0xa39a88, 2, 5, 3, .06, .03), dalles=paving, caillebotis=grate, dalle_tech=rackfloor, tech=techwall, tole=corrugated, metal=metalpaint, sable=sand, roche=rock, haie=hedge, herbe=grass, faux_plafond=ceiling, caissons=coffer, plafond_nuit=ceildark, rouge_musee=gallery, or_mur=goldwall, carrelage=tiles_wc, tuile=rooftile, route=road, cuir=leather)
if __name__ == '__main__':
    for k in sys.argv[1:] or ALL:
        ALL[k](); print(k, flush=True)
    import json
    p = OUT + '/tailles.json'; J = json.load(open(p)) if os.path.exists(p) else {}
    J.update(SIZES); json.dump(J, open(p, 'w'), sort_keys=True)
