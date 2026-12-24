"""La salle du casino pour la promenade : python salle.py <sculptures> <assets> <jeu> <sortie> [--quoi paire0,paire1,...] [--spp n]"""
import sys, os, math, time, numpy as np
ICI = os.path.dirname(os.path.abspath(__file__)); FILM = os.path.join(ICI, '../nef/film.py'); sys.path[:0] = [ICI, os.path.dirname(FILM)]; __file__ = FILM; NOM_, __name__ = __name__, 'film'
exec(open(FILM).read()); from cuisson import *
import cuisson
SORT = OUT; QUOI = opt('--quoi', '').split(','); SPP = int(opt('--spp', 96)); T1 = time.time(); H_ = 4 * HET + .2
sc.cycles.use_adaptive_sampling = False; sc.cycles.diffuse_bounces = 3; sc.cycles.max_bounces = 6; sc.cycles.use_denoising = False; sc.render.bake.margin = 0
def jette(*noms): [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.name.split('.')[0] in noms]
rideau(); une('porte_', lambda: [poser(cadre(), 'cadre', loc=(0, -6, 0)), poser(battant(), 'batG', loc=(-1.5, -6, 0)), poser(battant(), 'batD', loc=(1.5, -6, 0), sc=(-1, 1, 1))]); eclair((0, -7.4, 1.5), 1.25, .8); lum(.5, 0, .25, .25, 0); salle(1.15); [setattr(o, 'hide_render', True) for o in FA]
RAT = dict(or_=.30, rubis=.35, pierre=.6, chaud=.7, bougie=.7, rouge=.6, ecran=1, velours=1, cristal=1, tapis=1, obsidienne=.6, cuir=1)
def ma(me): return next((k for k in RAT if me.name.split('.')[0].endswith(k)), 'or_')
def leger(L, k, sub=None): return [allege(subdivise(m.copy(), sub) if sub and ma(m) in ('pierre', 'velours', 'cuir') else m, min(1, RAT[ma(m)] * k)) for m in L]
Tt = lambda x, y, z, rz=0., s=(1, 1, 1): Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Diagonal((*s, 1))
def ses(nom): return list({o.data.name: o.data for o in bpy.data.objects if o.name.split('.')[0] == nom}.values())
CO, ET, VO, LU, TA_, IN_ = map(ses, ('col', 'et', 'vo', 'lu', 'ta', 'inc'))
Y0 = -2 * TRAVEE
def paire(niv):   # colonnes et galeries des travées 3 et 4, côté +x
    k = (1., .16)[niv]; c = leger(CO, k * .75); e0 = leger(ET, k * 1.1, 1.0 if niv == 0 else 2.2); e1 = leger(ET, k * .38, 1.5 if niv == 0 else 3.); L = []
    for i in (3, 4):
        y = Y0 + i * TRAVEE; L += [(m, Tt(LARG, y, 0, i * 1.3)) for m in c]
        for q in range(4): L += [(m, Tt(LARG + .6, y, q * HET)) for m in (e0 if q == 0 else e1)]
    return unir(L, f'paire{niv}')
def voutes(niv): v = leger(VO, (1., .2)[niv], 2.5); return unir([(m, Tt(0, Y0 + i * TRAVEE, 0)) for i in (3, 4) for m in v], f'voute{niv}')
def plan(x0, x1, y0, y1, pas, nom, z=0.):   # grille : la lumière du sol devient une image
    nx, ny = round((x1 - x0) / pas) + 1, round((y1 - y0) / pas) + 1; X, Y = np.meshgrid(np.linspace(x0, x1, nx), np.linspace(y0, y1, ny)); me = maillage(nom, np.stack([X.ravel(), Y.ravel(), np.full(X.size, z)], 1), grid(ny, nx, False), {}, conv=False); return pose(me, nom), nx, ny
def cache(*noms):   # retire du décor les originaux que l'objet cuit remplace
    R = []
    for o in bpy.data.objects:
        if o.name.split('.')[0] in noms and not o.hide_render: o.hide_render = True; R.append(o)
    return R
def fait(nom, o, prop=(), spp=None, lisse=2, info=None):
    R = [q for q in bpy.data.objects if q in prop]; [setattr(q, 'hide_render', True) for q in R]; t = time.time(); D = attributs(o, spp or SPP, lisse); [setattr(q, 'hide_render', False) for q in R]; ecrire(SORT, nom, D, info=info); print('  ', nom, round(time.time() - t), 's', flush=True); bpy.data.objects.remove(o)
dans = lambda o, y0, y1, xp=True: y0 - .1 <= o.location.y <= y1 + .1 and (not xp or o.location.x > 0)
F_ = {}
for n in (0, 1):
    F_[f'paire{n}'] = lambda n=n: fait(f'paire{n}', paire(n), [o for o in bpy.data.objects if o.name.split('.')[0] in ('col', 'et') and dans(o, 9, 18)])
    F_[f'voute{n}'] = lambda n=n: fait(f'voute{n}', voutes(n), [o for o in bpy.data.objects if o.name.split('.')[0] == 'vo' and dans(o, 9, 18, False)])
F_['lustre'] = lambda: fait('lustre', unir([(m, Tt(0, 3, 18)) for m in leger(LU, .8)], 'lustre'), [o for o in bpy.data.objects if o.name.split('.')[0] == 'lu' and o.location.x == 0], 64)
F_['table'] = lambda: fait('table', unir([(m, Tt(6.6, 5.4, 0, 2)) for m in leger(TA_, 1.6)], 'table'), [o for o in bpy.data.objects if o.name.split('.')[0] == 'ta' and dans(o, 5.4, 5.4)])
F_['inc'] = lambda: fait('inc', unir([(m, Tt(0, 0, .0)) for m in leger(IN_, 1.2)], 'incL'), [o for o in bpy.data.objects if o.name.split('.')[0] == 'inc'])
def rid():
    e = [o for o in bpy.data.objects if o.name.split('.')[0] == 'rideau' and o.parent.scale.x > 0]; bpy.context.view_layer.update(); return unir([(allege(o.data, .8) if 'velours' in o.data.name else subdivise(allege(redresse(o.data.copy()), .45), .4), o.matrix_world.copy()) for o in e], 'rid_'), e
F_['rideau'] = lambda: (lambda q: fait('rideau', q[0], q[1], 128))(rid())
def porte(nom): bpy.context.view_layer.update(); e = [o for o in bpy.data.objects if o.name.split('.')[0] == nom]; return unir([(m, o.matrix_world.copy()) for o in e for m in leger([o.data], 1.4, .35 if nom != 'cadre' else .5)], 'q_' + nom), e
for n in ('cadre', 'batG', 'batD'): F_[n] = lambda n=n: (lambda q: fait(n, q[0], q[1], 128))(porte(n))
def groupes():   # les scènes déjà cuites projettent leur ombre et leur lumière sur le sol
    import glob
    for p in sorted(glob.glob(os.path.join(opt('--groupes', 'rien'), '*.blend'))):
        if 'donne' in p: continue
        with bpy.data.libraries.load(p) as (a, b): b.objects = a.objects
        for o in b.objects:
            if o: sc.collection.objects.link(o)
        print('groupe', os.path.basename(p), len(b.objects), flush=True)
    [setattr(o, 'hide_render', True) for o in bpy.data.objects if o.name.split('.')[0] == 'ta' and any(math.hypot(o.location.x - x, o.location.y - q) < 2.5 for x, q in ((6.5, 5.4), (-7.6, 5.4), (6.7, 12.6), (-6.3, 12.6), (6.8, 19.8)))]
def sol():
    groupes(); cache('sol'); o, nx, ny = plan(-12, 12, -10, 46, .14, 'solg'); v, f = triangle(o.data); E = adoucit(v, f, cuire(o, 'lumiere', SPP), 2); np.save(os.path.join(SORT, 'sol.npy'), E.reshape(ny, nx, 3).astype('f4')); print('sol', nx, ny, E.max(0), flush=True)
F_['sol'] = sol
def env():   # ce que l'or reflète : la salle vue d'un point, à 360 degrés
    cd.type = 'PANO'; cd.panorama_type = 'EQUIRECTANGULAR'; cd.dof.use_dof = False; r.resolution_x, r.resolution_y = 1024, 512; y.samples = 96; y.use_denoising = True; sc.compositing_node_group = None; r.use_compositing = False; r.image_settings.file_format = 'HDR'; r.image_settings.color_mode = 'RGB'
    for n, p in (('salle', (0, 13, 1.9)), ('fond', (0, 34, 4.)), ('entree', (0, -8.4, 1.7))): cam.location = p; cam.rotation_euler = (math.pi / 2, 0, 0); r.filepath = os.path.join(SORT, f'env_{n}.hdr'); bpy.ops.render.render(write_still=True); print('env', n, flush=True)
F_['env'] = env
for k in (QUOI if QUOI != [''] else F_): F_[k]()
print('fini', round(time.time() - T1), flush=True)
