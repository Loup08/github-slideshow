"""Une scène du film posée dans la salle : enregistre les gestes et les objets qui bougent, puis cuit la lumière sur place.
python gestes.py <sculptures> <assets> <jeu> <sortie> --plan roulette --pers <dossier des personnages allégés>"""
import sys, os, math, time, numpy as np
ICI = os.path.dirname(os.path.abspath(__file__)); FILM = os.path.join(ICI, '../nef/film.py'); sys.path[:0] = [ICI, os.path.dirname(FILM)]; __file__ = FILM; __name__ = 'film'; T1 = time.time()
exec(open(FILM).read()); from cuisson import *
PLAN = opt('--plan'); PERS = opt('--pers'); SORT = OUT; SPP = int(opt('--spp', 96)); FI = 12; os.makedirs(SORT, exist_ok=True)
D_, L_ = math.pi / -2, math.pi / 2   # plan : place dans la salle, centre du plan, durée, image de référence, triangles par pièce
LIEU = dict(roulette=((6.5, 5.4), D_, (0, 5.8), 8., 1.6), machines=((-7.6, 5.4), L_, (0, 6), 7., .4), cartes=((6.7, 12.6), D_, (0, 5.6), 9., 4.4), billard=((-6.3, 12.6), L_, (0, 7), 7.5, .9), fumoir=((6.8, 19.8), D_, (0, 6), 6.5, 1.3), donne=((0, 0), 0., (0, 0), 7.5, 5.4))
XY, AN, C0, DUR, REF = LIEU[PLAN]; W = Matrix.Translation((*XY, 0)) @ Matrix.Rotation(AN, 4, 'Z') @ Matrix.Translation((-C0[0], -C0[1], 0)); REC = {}
class Leger(Act):   # le squelette sans la sculpture : on ne garde que les gestes
    def __init__(s, nom, ech=.1):
        s.nom, s.ech = nom, ech; s.V = Vivant(os.path.join(SCU, FICH.get(nom, nom + '.npz'))); d = s.V.d; s.sol = float(d['v'][:, 1].min()); s.R = bpy.data.objects.new('r_' + nom, None); sc.collection.objects.link(s.R); s.R.scale = (ech,) * 3; s.o = bpy.data.objects.new('o_' + nom, bpy.data.meshes.new('vide')); s.cle, s.ang = None, 0.; V = s.V; V.v, V.wi, V.ww, V.a, V.b, V.CIL = V.v[:8], V.wi[:8], V.ww[:8], 0, 0, []; V.de = V.de[:0]; print(nom, flush=True)
        if nom == 'geante':
            for q, n in zip(d['extra'], d['noms']): k = bpy.data.objects.new('col', pcarte(str(n))); sc.collection.objects.link(k); k.parent = s.R; k.matrix_local = base(G(q[3:6]), G(q[6:9]), G(q[9:12]), G(q[:3]), q[12])
    def joue(s, cle=None, **k):
        k['mains'] = {c: collision.corrige(s.V, c, m, BRAS[IM[0], s.nom, c][min(IM[1], len(BRAS[IM[0], s.nom, c]) - 1)]) if (IM[0], s.nom, c) in BRAS else m for c, m in k.get('mains', {}).items()}; e = k.pop('e', {}); s.V.pose(**k); s.e, s.vu = e, IT[0]; return s
Act = Leger; rideau(); IT = [0]; AV = set(bpy.data.objects); n = int(DUR * FI); IM[0] = PLAN; TR = {}; P_ = {}
def nettoie(): [bpy.data.objects.remove(o) for o in EPH]; EPH.clear()
for i in range(n):
    t = i / FI; IT[0] = i; IM[1] = round(t * 24); globals()['p_' + PLAN](t, min(1, t / DUR)); bpy.context.view_layer.update()
    for a in ACT.values():
        if getattr(a, 'vu', -1) == i: R_ = np.array(a.R.matrix_world) @ np.array([[1, 0, 0, 0], [0, 0, -1, 0], [0, 1, 0, 0], [0, 0, 0, 1.]]); P_.setdefault(a.nom, []).append((np.stack([(R_ @ a.V.M[k])[:3] for k in __import__('perso').OS]), a.e))
    for o in bpy.data.objects:
        if o not in AV and o.type == 'MESH' and len(o.data.polygons) and o.data.name.split('.')[0] not in ('volute', 'vol', 'pc', 'vide') and o.name.split('.')[0] not in ('pc', 'loin') and not o.hide_render: q = o.data.name if o in EPH else o.name; TR.setdefault(q, [o.data, {}])[1][i] = np.array(o.matrix_world)[:3]
    nettoie()
print('enregistre', n, {k: len(v) for k, v in P_.items()}, len(TR), round(time.time() - T1), flush=True)
LOI = [(o.data, o) for o in bpy.data.objects if o.name.split('.')[0] == 'loin']; [bpy.data.objects.remove(o) for _, o in LOI]
fixe, mob = [], []
for k, (me, Q) in TR.items():
    X = np.stack(list(Q.values())); (fixe if len(Q) == n and np.ptp(X, 0).max() < 2e-4 else mob).append(k)
print('fixes', len(fixe), 'mobiles', len(mob), mob[:30], flush=True)
i0 = int(REF * FI); TOT = float(opt('--k', 62000)); NT = {}
def aire(me, M): n = len(me.polygons); a = np.empty(n, 'f4'); me.polygons.foreach_get('area', a); return float(a.sum()) * abs(np.linalg.det(M[:, :3])) ** (2 / 3)
def budget(L, tot):   # partage les triangles entre les pièces : racine de la surface, l'or un peu plus
    w = {k: math.sqrt(aire(TR[k][0], TR[k][1].get(i0, list(TR[k][1].values())[-1]))) * (1.7 if 'or_' in TR[k][0].name else 1.) for k in L}; nt = {k: sum(len(p.vertices) - 2 for p in TR[k][0].polygons) for k in L}; r = {}
    for _ in range(6): s_ = sum(w[k] for k in L if k not in r) or 1; reste = tot - sum(r.values()); r.update({k: nt[k] for k in L if k not in r and nt[k] <= reste * w[k] / s_})
    for k in L:
        NT[k] = min(1, (r[k] if k in r else max(60, reste * w[k] / s_)) / nt[k])
budget(fixe, TOT); budget(mob, min(16000, 2500 * len(mob)))
def simple_(me, M, k): c = me.copy(); c.transform(Matrix(np.vstack([M, [0, 0, 0, 1]]))); (c.flip_normals() if np.linalg.det(M[:, :3]) < 0 else None); return allege(c, NT[k]) if NT[k] < .98 else c
AUT = [o for o in bpy.data.objects if o not in AV]; TETES = [o for o in AUT if o.parent is None and o.type != 'MESH' or (o.type == 'LIGHT' and o.parent is None)]
fx = unir([(simple_(TR[k][0], TR[k][1][i0], k), Matrix()) for k in fixe], 'gfixe'); print('alleges', len(fx.data.polygons), flush=True); subdivise(fx.data, float(opt('--maille', .3)))
gm, parts = [], []
for j, k in enumerate(mob): me, Q = TR[k]; c = simple_(me, Q.get(i0, list(Q.values())[-1]), k); (subdivise(c, .05) if any(x in me.name for x in ('dent', 'ecran', 'papier', 'ivoire')) else None); a = c.attributes.new('os', 'INT', 'POINT'); a.data.foreach_set('value', np.full(len(c.vertices), j, 'i4')); gm.append((c, Matrix())); parts.append(k)
mo = unir(gm, 'gmob') if gm else None
[bpy.data.objects.remove(o) for o in list(AUT) if o.name in bpy.data.objects and o.type == 'MESH']   # restent les lampes, les objets cuits et le décor
lum(.5, 0, .25, .25, 0); salle(1.15); [setattr(o, 'hide_render', True) for o in FA]; rideau(1. if PLAN == 'donne' else 0.); (lum(1.3, 1.7, 1.2, 1.2, 1.2), salle(.8)) if PLAN == 'donne' else None
[setattr(o, 'matrix_world', W @ o.matrix_world) for o in bpy.data.objects if o.type == 'LIGHT' and o not in AV and o.parent is None and o.name.split('.')[0] in ('ec', 'lampe')]
[setattr(o, 'hide_render', True) for o in bpy.data.objects if o.name.split('.')[0] == 'ta' and math.hypot(o.location.x - XY[0], o.location.y - XY[1]) < 2.5]
CO_ = {}
for nom in P_:   # les personnages allégés, dans la pose de référence, pour leur lumière et leur ombre
    z = np.load(os.path.join(PERS, nom + '_web.npz')); M = P_[nom][min(i0, len(P_[nom]) - 1)][0]; A_ = np.einsum('vb,vbij->vij', z['ww'], M[z['wi']]); v = np.einsum('vij,vj->vi', A_[:, :, :3], z['v']) + A_[:, :, 3]; nn = np.einsum('vij,vj->vi', A_[:, :, :3], z['n']); me = bpy.data.meshes.new('p_' + nom); me.from_pydata(v.tolist(), [], z['f'].tolist()); me.polygons.foreach_set('use_smooth', np.ones(len(z['f']), bool)); me.materials.append(blanc()); o = pose(me, 'p_' + nom); CO_[nom] = o
for o in [fx, mo] + list(CO_.values()): (setattr(o, 'matrix_world', W @ o.matrix_world) if o else None)
bpy.context.view_layer.update(); [o.data.transform(o.matrix_world) or setattr(o, 'matrix_world', Matrix()) for o in [fx, mo] + list(CO_.values()) if o]; bpy.context.view_layer.update()
sc.cycles.use_adaptive_sampling = False; sc.cycles.diffuse_bounces = 3; sc.cycles.max_bounces = 6; sc.cycles.use_denoising = False; print('pret', len(fx.data.polygons), round(time.time() - T1), flush=True)
bpy.data.libraries.write(os.path.join(SORT, PLAN + '.blend'), {o for o in [fx, mo] + list(CO_.values()) if o} | {o for o in bpy.data.objects if o.type == 'LIGHT' and o not in AV and o.name.split('.')[0] in ('ec', 'lampe')})
ecrire(SORT, PLAN + '_fixe', attributs(fx, SPP, 2)); print('fixe', round(time.time() - T1), flush=True)
Wi = np.array(W.inverted()); an_ = {}
if mo:
    D = attributs(mo, SPP, 1); os_ = np.empty(len(mo.data.vertices), 'i4'); mo.data.attributes['os'].data.foreach_get('value', os_); jo = os_[D['src']]
    for j, k in enumerate(parts):   # les rayures des boules suivent leur propre repère
        if k.split('.')[0] == 'bo': q = jo == j; R4 = np.linalg.inv(np.array(W) @ np.vstack([TR[k][1][i0], [0, 0, 0, 1]])); z = np.abs((D['v'][q] @ R4[:3, :3].T + R4[:3, 3])[:, 2]); i = sorted(p for p in parts if p.split('.')[0] == 'bo').index(k); D['c'][q] = np.where((z > RB_ * (.51 if i > 8 else .87))[:, None] & (i > 0), (.78, .74, .64), BOULES[i])
    ecrire(SORT, PLAN + '_mob', D, info=dict(parts=parts)); jo.astype('u1').tofile(os.path.join(SORT, PLAN + '_mob.os')); F = np.zeros((n, len(mob), 3, 4), 'f4')
    for j, k in enumerate(mob):   # depuis la position de référence, dans la salle : W . M(t) . M(ref)^-1 . W^-1 ; absent = réduit à rien
        Q = TR[k][1]; f4 = lambda m: np.vstack([m, [0, 0, 0, 1]]); r0 = np.linalg.inv(f4(Q.get(i0, list(Q.values())[-1])))
        for i in range(n):
            if i in Q: F[i, j] = (np.array(W) @ f4(Q[i]) @ r0 @ Wi)[:3]
            else: q = Q[min(Q, key=lambda x: abs(x - i))]; F[i, j, :, 3] = (np.array(W) @ np.r_[q[:, 3], 1])[:3]
    an_['mob'] = F
for nom, o in CO_.items():
    me = o.data; v, f = triangle(me); E = cuire(o, 'lumiere', SPP); from scipy.spatial import cKDTree
    k = cKDTree(np.round(v, 5)).query_ball_point(v, 1.5e-3 * (30 if nom == 'geante' else 1) / 3); E = np.stack([E[q].mean(0) for q in k]) if len(v) < 60000 else E; E = adoucit(v, f, E, 2); ex = float(np.percentile(E, 99.8)); np.round(np.sqrt(np.clip(E / ex, 0, 1)) * 255).astype('u1').tofile(os.path.join(SORT, f'{PLAN}_{nom}.e')); an_['os_' + nom] = np.stack([x[0] for x in P_[nom]]).astype('f4'); an_['ex_' + nom] = ex; an_['e_' + nom] = np.array([str({k: float(v) for k, v in x[1].items()}) for x in P_[nom]]); print(nom, len(v), ex, round(time.time() - T1), flush=True)
np.savez_compressed(os.path.join(SORT, PLAN + '_gestes.npz'), W=np.array(W), fi=FI, **an_); print('fini', PLAN, round(time.time() - T1), flush=True)
