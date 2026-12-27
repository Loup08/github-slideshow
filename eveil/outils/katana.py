"""Modélise le katana en 3D : python3 outils/katana.py modeles/katana.glb
Même repère que Modeles.luau : la main à l'origine, la lame vers -Z, le tranchant vers -Y."""
import io, json, struct, sys
import numpy as np
from PIL import Image, ImageFilter

pi = np.pi
rng = np.random.default_rng(7)
pos, nor, uvs, tri = [], [], [], []
total = 0


def grille(P, UV, ferme=False, plat=False):
    """Ajoute une nappe de points P[i, j] ; normales lissées, ou une facette par bande si plat."""
    global total
    P, UV = np.asarray(P, float), np.asarray(UV, float)
    if plat:
        for j in range(P.shape[1] - 1):
            grille(P[:, j:j + 2], UV[:, j:j + 2])
        return
    n, m = P.shape[:2]
    di = np.gradient(P, axis=0)
    dj = np.gradient(P, axis=1)
    if ferme:  # la dernière colonne répète la première
        dj[:, 0] = dj[:, -1] = (P[:, 1] - P[:, -2]) / 2
    N = np.cross(dj, di)
    L = np.linalg.norm(N, axis=2, keepdims=True)
    N = N / np.maximum(L, 1e-12)
    for i in (0, n - 1):  # bord réduit à un point : on prend la normale voisine
        if L[i].max() < 1e-7:
            v = N[1 if i == 0 else n - 2].mean(axis=0)
            N[i] = v / max(np.linalg.norm(v), 1e-9)
    a = np.arange(n * m).reshape(n, m) + total
    q = np.stack([a[:-1, :-1], a[:-1, 1:], a[1:, 1:], a[:-1, :-1], a[1:, 1:], a[1:, :-1]], -1).reshape(-1, 3)
    pos.append(P.reshape(-1, 3)); nor.append(N.reshape(-1, 3)); uvs.append(UV.reshape(-1, 2)); tri.append(q)
    total += n * m


CASES = {"peau": 0, "tresse": 1, "or": 2, "fer": 3}


def case(nom, u, v):
    """Place des coordonnées 0..1 dans une case du bas de l'image."""
    u, v = np.broadcast_arrays(np.asarray(u, float), np.asarray(v, float))
    return np.stack([(CASES[nom] + 0.03 + 0.94 * u) / 4, 0.515 + 0.47 * v], -1)


def tour(profil, matiere, rx, ry, n=36, forme=None, y0=0.0):
    """Pièce ronde autour de l'axe Z ; profil = liste (échelle du rayon, z)."""
    t = np.linspace(0, 2 * pi, n + 1)
    f = np.ones_like(t) if forme is None else forme(t)
    prof = np.asarray(profil, float)
    P = np.zeros((len(prof), n + 1, 3))
    P[..., 0] = prof[:, :1] * rx * f * np.cos(t)
    P[..., 1] = y0 + prof[:, :1] * ry * f * np.sin(t)
    P[..., 2] = prof[:, 1:]
    long = np.r_[0, np.cumsum(np.hypot(*(np.diff(prof, axis=0) * [rx, 1]).T))]
    uv = case(matiere, (t / (2 * pi))[None, :], (long / max(long[-1], 1e-9))[:, None])
    # Arêtes nettes : une nappe par segment du profil.
    for i in range(len(prof) - 1):
        grille(P[i:i + 2, ::-1], uv[i:i + 2, ::-1], ferme=True)


# --- Lame -------------------------------------------------------------------
Z0, LONG, POINTE = -0.72, 4.35, 0.42


def courbe(d):
    t = d / LONG
    return 0.40 * t ** 2


def lame():
    d = np.r_[np.linspace(0, LONG - POINTE, 34), LONG - POINTE + POINTE * np.sin(np.linspace(0, pi / 2, 15))[1:]]
    # tranchant, arête, gorge (4 points), dos, faîte : (demi-épaisseur, hauteur 0..1)
    coupe = np.array([[0, 0], [.6, .30], [1, .60], [.98, .66], [.66, .70], [.66, .80], [.92, .84], [.80, .95], [0, 1]])
    droite, gauche = [], []
    for x in d:
        t = x / LONG
        haut, bas = 0.175 - 0.03 * t, -0.19 + 0.035 * t
        ep = 0.058 - 0.014 * t
        k = max(0, (x - (LONG - POINTE)) / POINTE)  # 0 → 1 dans la pointe
        bas = bas + (haut - bas) * (k ** 2.3)
        ep *= (1 - k ** 3) ** 0.6 if k < 1 else 0
        c = coupe.copy()
        creux = np.clip((LONG - POINTE - 0.25 - x) / 0.2, 0, 1) * np.clip((x - 0.05) / 0.01, 0, 1)
        c[4:6, 0] = 0.95 + (c[4:6, 0] - 0.95) * creux  # la gorge s'arrête avant la pointe
        pente = 0.80 * x / LONG ** 2
        n = np.array([1, pente]) / np.hypot(1, pente)  # perpendiculaire à la courbe
        h = bas + (haut - bas) * c[:, 1]
        ligne = np.stack([c[:, 0] * ep, courbe(x) + h * n[0], Z0 - x + h * n[1]], -1)
        droite.append(ligne); gauche.append(ligne * [-1, 1, 1])
    u = (0.004 + 0.992 * d / LONG)[:, None]
    uv = np.stack(np.broadcast_arrays(u, (0.485 - 0.47 * coupe[:, 1])[None, :]), -1)
    grille(np.array(droite)[:, ::-1], uv[:, ::-1], plat=True)
    grille(np.array(gauche), uv, plat=True)


# --- Garde ------------------------------------------------------------------
def lobes(t):  # quatre lobes, comme une fleur
    return 1 + 0.055 * np.cos(4 * t) - 0.02 * np.cos(8 * t)


def garde():
    a, b = -0.575, -0.665
    e = 0.016
    R = 0.45
    tour([(.84, a), (.93, a + .012), (.985, a), (1, a - e), (1, b + e), (.985, b), (.93, b - .012), (.84, b), (.84, a)], "or", R, R, 56, lobes)
    m = 0.62  # le coeur plein
    tour([(0, a), (m - .04, a), (m, a - e), (m, b + e), (m - .04, b), (0, b)], "fer", R * .92, R * .92, 48)
    for i in range(8):  # rayons en pétales, deux par deux
        t0 = i * pi / 4 + pi / 8
        r = np.linspace(.54, .9, 7)
        demi = 0.085 + 0.07 * ((r - .70) / .18) ** 2
        section = np.array([[-1, .4], [-.7, 1], [.7, 1], [1, .4], [1, -.4], [.7, -1], [-.7, -1], [-1, -.4], [-1, .4]])
        P = np.zeros((7, 9, 3))
        for k in range(7):
            ang = t0 + section[:, 0] * demi[k] + 0.22 * (r[k] - .54)
            P[k] = np.stack([R * r[k] * np.cos(ang), R * r[k] * np.sin(ang), (a + b) / 2 + section[:, 1] * (a - b) / 2 * .8], -1)
        grille(P[:, ::-1], case("fer", np.linspace(0, 1, 9)[None, ::-1], np.linspace(0, 1, 7)[:, None]), plat=True)
    for z in (a + .012, b - .012):  # rondelles dorées
        s = 1 if z > a else -1
        prof = [(0, z + .012 * s), (.93, z + .012 * s), (1, z + .004 * s), (1, z - .014 * s)]
        tour(prof if s > 0 else prof[::-1], "or", .185, .245, 40)


def collier():  # habaki, entre la garde et la lame
    zs = [-.675, -.70, -.90, -.915]
    c = np.array([[0, -.235], [.055, -.10], [.082, .04], [.076, .17], [.045, .205], [0, .21]])
    for cote in (1, -1):
        P = np.array([np.stack([c[:, 0] * cote * k, c[:, 1] * k + .003, np.full(6, z)], -1) for z, k in zip(zs, (1.04, 1.04, .97, .90))])
        uv = case("or", np.linspace(0, 1, 6)[None, :], np.linspace(0, 1, 4)[:, None])
        grille(P[:, ::-1] if cote > 0 else P, uv[:, ::-1] if cote > 0 else uv, plat=True)
    P = np.array([[[0, -.21, -.915], [.0, .19, -.915]], [[.07, .03, -.915], [.07, .03, -.915]]])
    grille(P, case("or", [[0, 1], [0, 1]], [[0, 0], [1, 1]]))
    grille((P * [-1, 1, 1])[:, ::-1], case("or", [[0, 1], [0, 1]], [[0, 0], [1, 1]]))


# --- Poignée ----------------------------------------------------------------
PZ0, PZ1 = -0.44, 1.10


def contour(t, z):
    """Section ovale un peu carrée, plus fine au milieu ; renvoie le point et la normale."""
    s = (z - PZ0) / (PZ1 - PZ0)
    k = 1 - 0.10 * np.sin(pi * s)
    rx, ry = .108 * k, .168 * k
    c, si = np.cos(t), np.sin(t)
    e = 0.85
    x, y = np.sign(c) * np.abs(c) ** e, np.sign(si) * np.abs(si) ** e
    n = np.stack([c / rx, si / ry], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return x * rx, y * ry, n


def poignee():
    t = np.linspace(0, 2 * pi, 33)
    z = np.linspace(PZ0, PZ1, 14)
    T, Z = np.meshgrid(t, z)
    x, y, _ = contour(T, Z)
    grille(np.stack([x, y, Z], -1), case("peau", (T / pi) % 1.0001, (Z - PZ0) / (PZ1 - PZ0)), ferme=True)
    # Deux rubans en hélice contraire : ils se croisent au milieu de chaque face et laissent des losanges.
    pas, tours = 0.171, 9
    s = np.linspace(0, tours, tours * 24 + 1)
    large = np.array([-1, -.86, -.45, 0, .45, .86, 1])
    bombe = np.array([.0, .75, 1, .92, 1, .75, .0])
    for sens in (1, -1):
        P = np.zeros((len(s), 7, 3))
        for i, si in enumerate(s):
            ang = sens * 2 * pi * si + 0.0
            face = abs(np.cos(ang)) ** 6  # 1 au croisement, sur les faces
            nb = round(2 * si)  # numéro du croisement : dessus, dessous…
            dessus = 1 if (nb % 2 == 0) == (sens > 0) else 0
            demi = pas * .245 * (1 - .34 * face)
            zc = PZ0 + pas * si + large * demi
            xx, yy, n = contour(np.full(7, ang), np.clip(zc, PZ0, PZ1))
            ep = .006 + bombe * (.020 + .012 * face) + dessus * face * .024
            P[i] = np.stack([xx + n[:, 0] * ep, yy + n[:, 1] * ep, np.clip(zc, PZ0 - .005, PZ1 + .005)], -1)
        uv = case("tresse", (large[None, :] + 1) / 2, ((s * 6) % 1)[:, None] * 0 + np.abs(((s * 3) % 2) - 1)[:, None])
        if sens > 0:
            grille(P[:, ::-1], uv[:, ::-1])
        else:
            grille(P, uv)
    # Ornements dorés glissés sous la tresse.
    for cote, zc in ((1, .16), (-1, .42)):
        u, v = np.meshgrid(np.linspace(0, 2 * pi, 17), np.linspace(pi / 2, 0, 5))
        P = np.stack([cote * (.092 + .034 * np.sin(v)), .040 * np.cos(v) * np.cos(u) * (1 + .3 * np.cos(3 * u)), zc + .15 * np.cos(v) * np.sin(u)], -1)
        grille(P if cote > 0 else P[:, ::-1], case("or", (u / 2 / pi) if cote > 0 else (u / 2 / pi)[:, ::-1], v / 2), ferme=True)


def viroles():
    tour([(.96, -.42), (1.0, -.425), (1.03, -.44), (1.0, -.455), (1.0, -.535), (1.05, -.545), (1.05, -.565), (.9, -.565)], "fer", .142, .208, 40)
    tour([(1.0, -.455), (1.035, -.462), (1.035, -.482), (1.0, -.489)], "or", .143, .209, 40)
    tour([(0, 1.225), (.45, 1.22), (.78, 1.20), (.95, 1.165), (1.0, 1.12), (1.0, 1.075), (.93, 1.07)], "fer", .138, .200, 40)
    tour([(1.0, 1.128), (1.04, 1.12), (1.04, 1.10), (1.0, 1.092)], "or", .139, .201, 40)
    for cote in (1, -1):  # anneaux du cordon, sur le pommeau
        tour_uv = np.linspace(0, 2 * pi, 17)
        g = np.linspace(0, 2 * pi, 9)
        A, B = np.meshgrid(tour_uv, g)
        P = np.stack([cote * (.130 + .012 * np.sin(B)), (.045 + .012 * np.cos(B)) * np.sin(A), 1.15 + (.026 + .012 * np.cos(B)) * np.cos(A) - .02], -1)
        grille(P if cote < 0 else P[:, ::-1], case("or", A / 2 / pi, B / 2 / pi) if cote < 0 else case("or", A / 2 / pi, B / 2 / pi)[:, ::-1], ferme=True)


# --- Images -----------------------------------------------------------------
def bruit(h, w, *flous):
    s = np.zeros((h, w))
    for fx, fy, k in flous:
        g = rng.normal(size=(h // fy + 2, w // fx + 2))
        im = Image.fromarray(((g - g.min()) / np.ptp(g) * 255).astype("uint8")).resize((w, h), Image.BICUBIC)
        s += k * (np.asarray(im) / 127.5 - 1)
    return s


def images():
    W, H = 2048, 1024
    C, R, M = np.zeros((H, W, 3)), np.ones((H, W)), np.zeros((H, W))
    # Lame : tranchant en bas (v = 0.485), dos en haut (v = 0.015).
    y, x = np.mgrid[0:512, 0:W]
    h = np.clip((0.485 - y / H) / 0.47, 0, 1)
    onde = (.155 + .028 * np.sin(x / 41) + .020 * np.sin(x / 17.3 + 1.3) + .016 * np.sin(x / 97 + .4) + bruit(1, W, (24, 1, .012))[0][None, :])
    trempe = np.clip((onde - h) / .018, 0, 1)
    brume = np.exp(-((h - onde) / .035) ** 2)
    grain = bruit(512, W, (90, 5, .035), (40, 3, .025), (8, 2, .012))
    ton = .70 + .08 * (h > .60) - .30 * ((h > .69) & (h < .81)) + grain
    ton = ton * (1 - trempe) + (.93 + grain * .3) * trempe + .13 * brume
    fil = np.clip((.03 - h) / .02, 0, 1)
    ton = np.clip(ton * (1 - fil) + .98 * fil, 0, 1)
    pointe = np.abs(x / W - (1 - POINTE / LONG)) < .0009
    ton = np.where(pointe & (h < .62), .95, ton)
    C[:512] = ton[..., None] * np.array([.96, .985, 1.03])
    R[:512] = np.clip(.30 - .06 * (1 - trempe) + .16 * trempe * (1 - fil) + .2 * brume, .16, .6)
    M[:512] = .6
    yy, xx = np.mgrid[0:512, 0:512]
    # Peau de raie : petits grains clairs.
    ox, oy = (xx + 16 * ((yy // 14) % 2)) % 32 / 32 - .5, (yy % 14) / 14 - .5
    g = np.clip(1 - (ox ** 2 + oy ** 2) * 5, 0, 1)
    C[512:, :512] = (.50 + .42 * g + bruit(512, 512, (64, 64, .04)))[..., None] * np.array([1, .96, .87])
    R[512:, :512] = .55
    # Tresse : fils croisés, bords plus sombres.
    f = .5 + .5 * np.sin((yy + np.abs((xx % 64) - 32) * .9) * 2 * pi / 32)
    bord = np.clip(np.minimum(xx, 511 - xx) / 60, 0, 1)
    sillon = .55 + .45 * np.abs(np.sin(xx * pi / 64))
    C[512:, 512:1024] = ((.055 + .115 * f * sillon) * (.45 + .55 * bord))[..., None] * np.array([.95, .93, 1.2])
    R[512:, 512:1024] = .72 - .12 * f
    # Or vieilli, puis fer martelé.
    b = bruit(512, 512, (60, 60, .03), (120, 4, .04), (12, 12, .02))
    C[512:, 1024:1536] = np.clip(np.array([.93, .69, .29]) * (1 + b[..., None]), 0, 1)
    R[512:, 1024:1536] = np.clip(.32 + b, .2, .6); M[512:, 1024:1536] = .8
    b = bruit(512, 512, (22, 22, .20), (9, 9, .10))
    C[512:, 1536:] = np.clip(np.array([.20, .195, .235]) * (1 + b[..., None]), 0, 1)
    R[512:, 1536:] = np.clip(.46 + b * .6, .3, .7); M[512:, 1536:] = .6

    def png(a):
        s = io.BytesIO()
        Image.fromarray((np.clip(a, 0, 1) * 255).round().astype("uint8")).save(s, "PNG", optimize=True)
        return s.getvalue()
    return png(C), png(np.stack([np.ones_like(R), R, M], -1))


def ecrire(chemin):
    P, N, U, F = np.concatenate(pos).astype("<f4"), np.concatenate(nor).astype("<f4"), np.concatenate(uvs).astype("<f4"), np.concatenate(tri)
    aire = np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1)
    F = F[aire > 1e-9]
    couleur, orm = images()
    donnees = [P.tobytes(), N.tobytes(), U.tobytes(), F.astype("<u4").tobytes(), couleur, orm]
    vues, bin_ = [], b""
    for d in donnees:
        vues.append({"buffer": 0, "byteOffset": len(bin_), "byteLength": len(d)})
        bin_ += d + b"\0" * (-len(d) % 4)
    g = {
        "asset": {"version": "2.0"}, "scene": 0, "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "name": "Katana"}],
        "meshes": [{"name": "Katana", "primitives": [{"attributes": {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2}, "indices": 3, "material": 0}]}],
        "materials": [{"name": "Katana", "pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "metallicRoughnessTexture": {"index": 1}}}],
        "textures": [{"source": 0}, {"source": 1}],
        "images": [{"bufferView": 4, "mimeType": "image/png"}, {"bufferView": 5, "mimeType": "image/png"}],
        "accessors": [
            {"bufferView": 0, "componentType": 5126, "count": len(P), "type": "VEC3", "min": P.min(0).tolist(), "max": P.max(0).tolist()},
            {"bufferView": 1, "componentType": 5126, "count": len(P), "type": "VEC3"},
            {"bufferView": 2, "componentType": 5126, "count": len(P), "type": "VEC2"},
            {"bufferView": 3, "componentType": 5125, "count": F.size, "type": "SCALAR"}],
        "bufferViews": vues, "buffers": [{"byteLength": len(bin_)}]}
    j = json.dumps(g).encode(); j += b" " * (-len(j) % 4)
    with open(chemin, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, 28 + len(j) + len(bin_)) + struct.pack("<II", len(j), 0x4E4F534A) + j + struct.pack("<II", len(bin_), 0x004E4942) + bin_)
    print(f"{chemin} : {len(F)} triangles, {len(bin_) // 1024} Ko, de {P.min(0).round(2)} à {P.max(0).round(2)}")


lame(); garde(); collier(); poignee(); viroles()
ecrire(sys.argv[1])
