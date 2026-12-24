"""Un personnage du film pour le navigateur : maillage allégé, détails recopiés en textures, os et expressions.
python perso_web.py <sculptures> <assets> <jeu> <sortie> --qui hotesse [--budget 30000] [--tex 2048]"""
import sys, os, math, time, json, numpy as np
ICI = os.path.dirname(os.path.abspath(__file__)); FILM = os.path.join(ICI, '../nef/film.py'); sys.path[:0] = [ICI, os.path.dirname(FILM)]; __file__ = FILM; __name__ = 'film'; T1 = time.time()
exec(open(FILM).read()); from cuisson import *
from scipy.spatial import cKDTree
QUI = opt('--qui', 'hotesse'); BUD = int(opt('--budget', 30000)); TX = int(opt('--tex', 2048)); SORT = OUT; os.makedirs(SORT, exist_ok=True)
[setattr(o, 'hide_render', True) for o in bpy.data.objects]; a_ = act(QUI); V = a_.V; d = V.d; hi = a_.o; a_.R.scale = (1,) * 3; v0, F0, m0 = d['v'], d['f'], d['m']; inv = {b: a for a, b in MAT.items()}; tete = np.zeros(len(v0), bool); tete[V.a:V.b] = True
POIDS = dict(laque=1.45, regard=.8, oeil=.8, dent=.25, langue=.08, or_=4.2, argent=2.2, cuivre=2., rubis=1.6, saphir=1.6, emeraude=1.6, papier=.4, carte=.4, dos=.4); UNI = ('laque', 'or_', 'argent', 'cuivre', 'rubis', 'saphir', 'emeraude', 'langue', 'dent')   # couleur unie : une seule petite case de texture
part = m0.astype(int) * 2 + tete[F0[:, 0]]; CORPS = 98; part[np.isin(part, [q for q in np.unique(part) if inv[q // 2] not in POIDS and q % 2 == 0])] = CORPS   # peau du corps et tissus d'un seul tenant : pas de couture en dents de scie
def grandes():   # l'or en trois lots selon la taille des pièces : les grands cercles ne paient plus pour les petites perles
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    k = np.flatnonzero(m0 == MAT['or_']); f = F0[k]; u, g = np.unique(f, return_inverse=True); g = g.reshape(f.shape); lab = connected_components(coo_matrix((np.ones(len(g) * 3), (np.r_[g[:, 0], g[:, 1], g[:, 2]], np.r_[g[:, 1], g[:, 2], g[:, 3]])), shape=(len(u),) * 2))[1]; n = lab.max() + 1; hi_, lo_ = np.full((n, 3), -9e9), np.full((n, 3), 9e9); np.maximum.at(hi_, lab, v0[u]); np.minimum.at(lo_, lab, v0[u]); dg = np.linalg.norm(hi_ - lo_, axis=1)[lab[g[:, 0]]]; part[k] = np.where(dg > 2.2, 200 + 2 * MAT['or_'], np.where(dg > .5, 400 + 2 * MAT['or_'], part[k]))
    c_ = ((hi_ + lo_) / 2)[lab[g[:, 0]]]; dm = np.linalg.norm(c_[:, None] - d['bouts'].reshape(1, -1, 3), axis=2).min(1); dv = np.linalg.norm(c_ - d['OE'].mean(0), axis=1); ec = d['OE'][0] - d['OE'][1]; ec = np.linalg.norm(ec)
    part[k] = np.where((dm < 2.6 * ec) & (dg < 2.2 * ec), 600 + 2 * MAT['or_'], np.where((dv < 2. * ec) & (dg < 2.2 * ec), 800 + 2 * MAT['or_'], part[k]))   # bagues et dorures du visage : vues de tout près
if '--grands' in A: grandes()
tri = lambda f: np.r_[f[:, :3], f[f[:, 2] != f[:, 3]][:, [0, 2, 3]]]; L = []
for p in np.unique(part):
    f = F0[part == p]; e = np.linalg.norm(np.cross(v0[f[:, 1]] - v0[f[:, 0]], v0[f[:, 2]] - v0[f[:, 0]]), axis=1).sum(); n = 'corps' if p == CORPS else inv[p % 200 // 2]; k = POIDS.get(n, 1.) * (3.2 if p % 2 and n not in POIDS else 1.); L.append((p, n, len(f), e, math.sqrt(e) * k))
PRES = BUD * .11; tot = sum(x[4] for x in L if x[0] < 600); print([(x[1], x[0] % 2, x[2], round(x[3], 1)) for x in L], round(time.time() - T1), flush=True)
def objet(f, nom, mi):   # morceau du maillage d'origine, avec ses attributs
    u, i = np.unique(f, return_inverse=True); g = i.reshape(f.shape); me = maillage(nom, v0[u], g, dict(dore=d['g'][u], teinte=d['c'][u]), mi, d['uv'][u]); [me.materials.append(m) for m in mats]; return pose(me, nom), u
HI, LO, SRC = [], [], []; mats = list(hi.data.materials); hi.hide_render = True
for p, n, nf, e, w in L:
    f = F0[part == p]; o, u = objet(f, 'h', m0[part == p]); nt = len(tri(f)); b = min(nt, PRES * (3 if p < 800 else 1)) if p >= 600 else max(min(nt, 60), BUD * w / tot); print(n, p, nt, round(b)) if p >= 200 else None; lo = allege(o.data, min(1, b / nt), 'l'); redresse(lo) if n not in ('regard', 'oeil', 'dent', 'langue', 'corps', 'porcelaine') else None; lo.materials.clear(); q = pose(lo, 'l'); lv = triangle(lo)[0]; SRC.append(u[cKDTree(np.stack([v0[u][:, 0], -v0[u][:, 2], v0[u][:, 1]], 1)).query(lv)[1]]); HI.append(o); LO.append(q)
print('allege', round(time.time() - T1), sum(len(o.data.polygons) for o in LO), flush=True)
GM = list(mats); LOT = [i for i, x in enumerate(L) if x[1] not in UNI]; im = {k: bpy.data.images.new(k, TX, TX, float_buffer=k != 'normale') for k in ('couleur', 'reste', 'normale')}; [setattr(i.colorspace_settings, 'name', 'Non-Color') for i in im.values()]; mb = bpy.data.materials.new('cible'); mb.use_nodes = True; tn_ = mb.node_tree.nodes.new('ShaderNodeTexImage'); mb.node_tree.nodes.active = tn_
for i, o in enumerate(LO):
    o.data.materials.append(mb); [o.data.uv_layers.remove(x) for x in list(o.data.uv_layers)]; o.data.uv_layers.new(name='w'); at = o.data.attributes.new('part', 'INT', 'POINT'); at.data.foreach_set('value', np.full(len(o.data.vertices), i, 'i4'))
bpy.ops.object.select_all(action='DESELECT'); [LO[i].select_set(True) for i in LOT]; bpy.context.view_layer.objects.active = LO[LOT[0]]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.25, island_margin=.0012, area_weight=.4, correct_aspect=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale()
bpy.ops.object.mode_set(mode='OBJECT')
for o, (p, n, *_ ) in zip(LO, L):   # le visage reçoit plus de pixels, les doublures moins
    s = 2.4 if p % 2 and n not in POIDS else 1.3 if n in ('regard', 'oeil') else 1.; u = np.empty(len(o.data.loops) * 2, 'f4'); o.data.uv_layers[0].data.foreach_get('uv', u); o.data.uv_layers[0].data.foreach_set('uv', u * s)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=.0012, rotate=True); bpy.ops.object.mode_set(mode='OBJECT'); 
CASE = 12   # les cases unies, en bas à gauche : on décale le reste
for i in LOT: u = np.empty(len(LO[i].data.loops) * 2, 'f4'); LO[i].data.uv_layers[0].data.foreach_get('uv', u); u = u.reshape(-1, 2); u[:, 1] = u[:, 1] * (1 - (CASE + 8) / TX) + (CASE + 8) / TX; LO[i].data.uv_layers[0].data.foreach_set('uv', u.ravel())
print('uv', round(time.time() - T1), flush=True)
sc.cycles.samples = 6; sc.cycles.use_adaptive_sampling = False; b = sc.render.bake; b.target = 'IMAGE_TEXTURES'; b.use_selected_to_active = True; b.cage_extrusion = .05; b.max_ray_distance = .16; b.margin = 6; b.use_clear = False
for k in im:
    tn_.image = im[k]
    for h, o, (p, n, *_ ) in [(HI[i], LO[i], L[i]) for i in LOT]:
        [setattr(x, 'hide_render', x not in (h, o)) for x in HI + LO]; [h.data.materials.__setitem__(j, m if k == 'normale' else lecture(m, k)) for j, m in enumerate(mats)]; bpy.ops.object.select_all(action='DESELECT'); h.select_set(True); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='NORMAL' if k == 'normale' else 'EMIT', use_selected_to_active=True, cage_extrusion=.05, max_ray_distance=.16, margin=6, use_clear=False, target='IMAGE_TEXTURES')
    print(k, round(time.time() - T1), flush=True)
from PIL import Image
G_ = {k: (lambda a: a.reshape(TX, TX, 4)[::-1, :, :3])(np.array(i.pixels[:], 'f4')) for k, i in im.items()}
from collections import OrderedDict
for j, i in enumerate(q for q in range(len(L)) if q not in LOT):   # moyenne de la matière sur le morceau d'origine
    h = HI[i]; h.hide_render = False
    for k in ('couleur', 'reste'):
        nb = min(len(h.data.vertices), 10 ** 7); c = cuire(h, k, 2); c = np.median(c, 0) if k == 'reste' else c.mean(0); G_[k][-(CASE + 2):, j * (CASE + 2):(j + 1) * (CASE + 2)] = c
    G_['normale'][-(CASE + 2):, j * (CASE + 2):(j + 1) * (CASE + 2)] = (.5, .5, 1); LO[i].data.uv_layers[0].data.foreach_set('uv', np.tile([(j + .5) * (CASE + 2) / TX, (CASE + 2) / 2 / TX], len(LO[i].data.loops)).astype('f4')); h.hide_render = True
b.use_selected_to_active = False
enr = lambda x, n, q=90: Image.fromarray((np.clip(x, 0, 1) * 255 + .5).astype('u1')).save(os.path.join(SORT, f'{QUI}_{n}.webp'), quality=q, method=6)
enr(np.clip(G_['couleur'], 0, 1) ** (1 / 2.2), 'c'); nz_ = G_['normale']; enr(np.stack([nz_[..., 0], nz_[..., 1], np.clip(G_['reste'][..., 1], 0, 1)], -1), 'n', 92); enr(np.stack([G_['reste'][..., 0], np.clip(G_['reste'][..., 2] / 12, 0, 1) ** .5, 0 * nz_[..., 0]], -1), 'm', 84)
# ---------- sommets : séparés aux coutures des textures
P, NN, UV, FF, SS = [], [], [], [], []; n0 = 0
for o, s in zip(LO, SRC):
    me = o.data; v, f = triangle(me); cn = np.empty(len(me.loops) * 3, 'f4'); me.corner_normals.foreach_get('vector', cn); u = np.empty(len(me.loops) * 2, 'f4'); me.uv_layers[0].data.foreach_get('uv', u); lt = np.empty(len(me.loop_triangles) * 3, 'i4'); me.loop_triangles.foreach_get('loops', lt); vi = f.ravel(); u = u.reshape(-1, 2)[lt]; cn = cn.reshape(-1, 3)[lt]; key = np.c_[vi, np.round(u * TX * 2).astype('i4'), np.round(cn * 8).astype('i4')]; _, i0, iv = np.unique(key, axis=0, return_index=True, return_inverse=True); P.append(v[vi[i0]]); NN.append(cn[i0]); UV.append(u[i0]); SS.append(s[vi[i0]]); FF.append(iv.reshape(-1, 3) + n0); n0 += len(i0)
P, NN, UV, FF, SS = map(np.concatenate, (P, NN, UV, FF, SS)); ww = d['ww'][SS]; ww = ww / ww.sum(1, keepdims=True)
np.savez_compressed(os.path.join(SORT, QUI + '_web.npz'), v=np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1), n=np.stack([NN[:, 0], NN[:, 2], -NN[:, 1]], 1), uv=UV, f=FF, src=SS, wi=d['wi'][SS], ww=ww); print('fini', QUI, 'sommets', len(P), 'triangles', len(FF), round(time.time() - T1), flush=True)
if '--vue' in A:
    for k_, i_ in im.items(): i_.pixels.foreach_set(np.concatenate([G_[k_][::-1], np.ones((TX, TX, 1), 'f4')], -1).astype('f4').ravel())
if '--vue' in A:   # contrôle : l'allégé, avec ses textures, vu de face et de près
    [setattr(x, 'hide_render', x not in LO) for x in bpy.data.objects if x.type == 'MESH']; t = mb.node_tree; bs = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); t.links.new(tn_.outputs[0], bs.inputs['Base Color']); tn_.image = im['couleur']; nm = t.nodes.new('ShaderNodeNormalMap'); t2 = t.nodes.new('ShaderNodeTexImage'); t2.image = im['normale']; t.links.new(t2.outputs[0], nm.inputs['Color']); t.links.new(nm.outputs[0], bs.inputs['Normal']); t3 = t.nodes.new('ShaderNodeTexImage'); t3.image = im['reste']; sp = t.nodes.new('ShaderNodeSeparateColor'); t.links.new(t3.outputs[0], sp.inputs[0]); t.links.new(sp.outputs[0], bs.inputs['Metallic']); t.links.new(sp.outputs[1], bs.inputs['Roughness'])
    [setattr(o, 'hide_render', True) for o in bpy.data.objects if o.type == 'LIGHT']; lampe('AREA', (-14, -26, 22), (0, 0, 8), 9000, (1, .85, .7), 8); lampe('AREA', (16, -10, 14), (0, 0, 9), 7000, (.6, .8, 1), 6); y.samples = 24; y.use_denoising = True; sc.compositing_node_group = None; r.use_compositing = False; r.resolution_x, r.resolution_y = 700, 1000; oe = V.C.OE[0]; cam.data.dof.use_dof = False
    for i, (c, a, l) in enumerate((((0, -34, 9), (0, 0, 5), 50), ((-2.5, -9.5, oe[1] + .3), (0, -oe[2], oe[1] - .3), 60))): vise(c, a, l, None, 0); r.filepath = os.path.join(SORT, f'vue_{QUI}{i}.png'); bpy.ops.render.render(write_still=True)
