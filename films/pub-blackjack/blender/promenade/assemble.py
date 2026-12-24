"""Range personnages et gestes pour le navigateur : python assemble.py <sculptures> <perso> <gestes> <sortie> [noms]"""
import sys, os, json, glob, shutil, numpy as np
ICI = os.path.dirname(os.path.abspath(__file__)); SCU, PER, GES, SOR = sys.argv[1:5]; sys.path[:0] = [os.path.join(ICI, '../nef')]; QUI = sys.argv[5:]; sys.argv = sys.argv[:1]
import perso; from perso import Vivant, OS; from PIL import Image
G = {os.path.basename(p)[:-11]: np.load(p) for p in sorted(glob.glob(GES + '/*_gestes.npz'))}; al = lambda b: b + b'\0' * (-len(b) % 4); BOUCLE = 9   # images fondues vers le début
def boucle(F):
    F = F.copy(); n = len(F)
    for k in range(BOUCLE): s = (k + 1) / (BOUCLE + 1); s = s * s * (3 - 2 * s); F[n - BOUCLE + k] = F[n - BOUCLE + k] * (1 - s) + F[0] * s
    return F
def visage(V, e):   # sommets de repos avec une expression, avant les os
    v = V.v.copy(); h = v[V.a:V.b]; vis = V.vis.anime(e, h); v[V.su] += (vis - h)[V.sk]; v[V.a:V.b] = vis
    for i, (q, c, H, L) in enumerate(V.CIL):
        fe = e.get('clos', 0) + e.get('clos.' + 'LR'[i], 0)
        if fe: a = (L + .04 * (H - L) - H) * fe; p = V.v[q] - c; ca, sa = np.cos(a), np.sin(a); v[q] = c + np.stack([p[:, 0], p[:, 1] * ca + p[:, 2] * sa, p[:, 2] * ca - p[:, 1] * sa], 1)
    if e.get('machoire') and len(V.de): v[V.de] = V.vis.dents(v[V.de], e['machoire'])
    return v
def images(q):   # tailles pensées pour la mémoire d'un téléphone
    for k, t, u in (('c', 1536, 2560), ('n', 1536, 2048), ('m', 512, 1024)): i = Image.open(os.path.join(PER, f'{q}_{k}.webp')).convert('RGB'); t = u if q == 'geante' else t; i.resize((t, t), Image.LANCZOS).save(os.path.join(SOR, f'{q}_{k}.webp'), quality=dict(c=88, n=88, m=80)[k], method=6)
noms = sorted({k[3:] for g in G.values() for k in g.files if k.startswith('os_')}); SC = {}
for q in noms:
    if QUI and q not in QUI: continue
    z = np.load(os.path.join(PER, q + '_web.npz')); V = Vivant(os.path.join(SCU, q + '.npz')); E = {p: [eval(str(s), {'__builtins__': {}}) for s in g['e_' + q]] for p, g in G.items() if 'os_' + q in g.files}
    tous = [e for L in E.values() for e in L]; K = sorted({k for e in tous for k in e} - {'clos'}); X = np.array([[e.get(k, 0) for k in K] for e in tous]).reshape(len(tous), -1); B = []   # deux expressions qui, mélangées, redonnent toutes les autres
    R = X.copy()
    for _ in range(2):
        if not K or np.abs(R).max() < .02: break
        i = np.argmax((R ** 2).sum(1)); B.append(X[i]); C = np.stack(B); R = X - (X @ np.linalg.pinv(C)) @ C
    cib = [dict(clos=.5), dict(clos=1.)] + [dict(zip(K, map(float, b))) for b in B]; r0 = visage(V, {}); D = [visage(V, c)[z['src']] - r0[z['src']] for c in cib]; D += [0 * D[0]] * (4 - len(D)); print(q, 'expressions', len(B), 'reste', round(float(np.abs(R).max()), 3) if K else 0, [round(float(np.abs(d).max()), 2) for d in D], flush=True)
    v = z['v'].astype('f4'); a, b = v.min(0), v.max(0); n = len(v); o = np.argsort(np.unique(z['f'].ravel(), return_index=True)[1]); P = np.zeros((n, 4), 'u2'); P[:, :3] = np.round((v - a) / (b - a) * 65535); Nn = np.zeros((n, 4), 'i1'); Nn[:, :3] = np.round(z['n'] * 127); w = np.round(z['ww'] * 255).astype('u1'); em = [max(float(np.abs(d).max()), 1e-6) for d in D]; Mo = b''.join(np.c_[np.round(d / e * 127), np.zeros(n)].astype('i1').tobytes() for d, e in zip(D, em)); f = z['f']; uv = np.round(np.clip(z['uv'], 0, 1) * 65535).astype('u2')
    open(os.path.join(SOR, q + '.bin'), 'wb').write(b''.join(map(al, (P.tobytes(), Nn.tobytes(), z['wi'].astype('u1').tobytes(), w.tobytes(), uv.tobytes(), Mo, f.astype('u2' if n < 65536 else 'u4').tobytes())))); json.dump(dict(n=n, k=f.size, i4=int(n >= 65536), min=a.tolist(), ech=(b - a).tolist(), mo=em), open(os.path.join(SOR, q + '.json'), 'w')); images(q)
    SC[q] = (E, K, B)
for p, g in G.items():   # gestes : os (12 nombres par os et par image), visages, objets mobiles
    if QUI and not any('os_' + q in g.files for q in QUI): continue
    I, bl, off = dict(W=g['W'].tolist(), fi=int(g['fi']), pers={}), [], 0
    def met(x): global off; b = al(x.tobytes()); bl.append(b); o = off; off += len(b); return o
    if 'mob' in g.files: F = boucle(g['mob']).astype('f4'); I['mob'] = dict(o=met(F), n=F.shape[0], os=F.shape[1]); b_ = al(open(f'{GES}/{p}_mob.os', 'rb').read()); I['mob']['idx'] = met(np.frombuffer(b_, 'u1')); I['mob']['nv'] = os.path.getsize(f'{GES}/{p}_mob.os'); shutil.copy(f'{GES}/{p}_mob.bin', SOR); shutil.copy(f'{GES}/{p}_mob.json', SOR)
    for q in noms:
        if 'os_' + q not in g.files or q not in SC: continue
        E, K, B = SC[q]; L = E[p]; X = np.array([[e.get(k, 0) for k in K] for e in L]).reshape(len(L), -1); po = np.zeros((len(L), 4), 'f4'); c = np.array([min(1, max(0, e.get('clos', 0))) for e in L]); po[:, 0] = np.where(c < .5, 2 * c, 2 - 2 * c); po[:, 1] = np.clip(2 * c - 1, 0, 1)
        if B: po[:, 2:2 + len(B)] = X @ np.linalg.pinv(np.stack(B))
        F = boucle(g['os_' + q]).astype('f4'); lum = np.fromfile(f'{GES}/{p}_{q}.e', 'u1'); zz = np.load(f'{PER}/{q}_web.npz')['v']
        if len(lum) != 3 * len(zz): from scipy.spatial import cKDTree; lum = lum.reshape(-1, 3)[cKDTree(np.load(f'{PER}/{q}_e.npz')['v']).query(zz)[1]].reshape(-1)   # lumière cuite sur une version précédente du personnage
        I['pers'][q] = dict(o=met(F), n=F.shape[0], mo=met(boucle(po).astype('f4')), e=met(lum), ne=len(lum) // 3, ex=float(g['ex_' + q]))
    open(os.path.join(SOR, p + '.ges'), 'wb').write(b''.join(bl)); json.dump(I, open(os.path.join(SOR, p + '.json'), 'w')); shutil.copy(f'{GES}/{p}_fixe.bin', SOR); shutil.copy(f'{GES}/{p}_fixe.json', SOR); print(p, off, list(I['pers']), flush=True)
L = [f for f in os.listdir(SOR) if not f.startswith('total')]; json.dump(dict(total=sum(os.path.getsize(os.path.join(SOR, f)) for f in L if not f.endswith('.json'))), open(os.path.join(SOR, 'total.json'), 'w')); print('total', sum(os.path.getsize(os.path.join(SOR, f)) for f in L) / 1e6)
