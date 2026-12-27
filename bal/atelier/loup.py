"""Tête de loup-garou (celle que prend un invité quand il frappe) et masque tombé au sol.
python loup.py apercu | export   (SORTIE = dossier de sortie)"""
import sys, os
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'invites.py')).read(); exec(src.split('# ---------- corps ----------')[0])
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
PARTS.clear(); OBJ.clear()
from skimage.measure import marching_cubes
rng = np.random.default_rng(4)
FOUR, CLAIR, SOMBRE, GUEULE, DENT, OEIL = (.075, .062, .06), (.27, .235, .21), (.02, .017, .018), (.16, .012, .014), (.8, .74, .6), (1.0, .50, .06)

def ell(P, c, r): q = (P-np.array(c))/np.array(r); k = np.linalg.norm(q, axis=-1); return (k-1)*min(r)
def caps(P, a, b, ra, rb, ex=1.0):
    a, b = np.array(a, float), np.array(b, float); q = P-a; d = b-a; t = np.clip((q@d)/(d@d), 0, 1); e = q-t[..., None]*d; e = e*np.array((1/ex, 1, 1)); return np.linalg.norm(e, axis=-1)-(ra+(rb-ra)*t)
def u(a, b, k=.03): h = np.clip(.5+.5*(b-a)/k, 0, 1); return b+(a-b)*h-k*h*(1-h)
def moins(a, b, k=.012): return -u(-a, b, k)
def champ(P):
    A = np.stack([np.abs(P[..., 0]), P[..., 1], P[..., 2]], -1)
    d = ell(P, (0, .015, .045), (.108, .125, .105)); d = u(d, caps(A, (.0, .03, -.02), (0, .035, -.23), .098, .112), .05)
    d = u(d, ell(A, (.066, -.02, -.012), (.05, .075, .055)), .03)                                  # joues
    d = u(d, caps(P, (0, -.075, .032), (0, -.262, -.002), .062, .036, 1.12), .032)                    # museau
    d = u(d, ell(A, (.021, -.262, -.012), (.022, .034, .024)), .014);    # babines
    d = u(d, caps(P, (0, -.03, -.062), (0, -.222, -.098), .05, .02, 1.15), .016)                      # mâchoire
    d = moins(d, caps(P, (0, -.10, -.043), (0, -.31, -.052), .012, .021, 2.1), .008)                  # gueule ouverte
    d = moins(d, ell(A, (.047, -.128, .060), (.021, .02, .013)), .008)
    a = caps(A, (.014, -.142, .064), (.082, -.098, .096), .0135, .015, 1.0); return u(d, a, .010)          # arcades froncées, par-dessus l'œil
def loup():
    n = 104; g = [np.linspace(a, b, n) for a, b in ((-.17, .17), (-.33, .19), (-.29, .19))]; P = np.stack(np.meshgrid(*g, indexing='ij'), -1); V, F, N, _ = marching_cubes(champ(P), 0, spacing=[x[1]-x[0] for x in g]); V = V+np.array([x[0] for x in g])
    F = F[(V[F][:, :, 2].min(1) > -.285)]
    x, y, z = V.T; ax = np.abs(x); C = np.tile(FOUR, (len(V), 1)); mu = 1/(1+np.exp((y+.13)/.022)); cote = np.clip(ax/.05, 0, 1)
    k = np.clip(mu*(z < .012)*.9+.55*np.exp(-((ax-.075)/.03)**2-((z+.02)/.05)**2)+.5*np.exp(-((ax-.04)/.02)**2-((z-.105)/.014)**2-((y+.1)/.03)**2), 0, 1)[:, None]; C = C*(1-k)+np.array(CLAIR)*k
    dg = caps(V, (0, -.10, -.043), (0, -.31, -.052), .012, .021, 2.1); C[dg < .006] = GUEULE; C[(y < -.272) & (z > -.012)] = SOMBRE
    s = (np.linalg.norm(np.stack([ax, y, z], -1)-np.array((.047, -.125, .062)), axis=1) < .028); C[s] = SOMBRE; C = C*rng.uniform(.8, 1.15, (len(V), 1))
    o = objet('crane', V, F, 'tissu', 'sommets', True, None, np.c_[C, np.zeros(len(V))], 180); vol = sum(p.area*p.normal.dot(Vector(p.center)-Vector((0, 0, -.05))) for p in o.data.polygons)
    if vol < 0: o.data.flip_normals()
    d = o.modifiers.new('d', 'DECIMATE'); d.ratio = 4200/len(F); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d')
    boule((0, -.294, .012), (.022, .018, .016), T_((.008, .007, .008)), 12, 8)
    for s in (-1, 1):
        boule((s*.046, -.123, .059), (.0155, .012, .0115), T_(OEIL, .2), 12, 8); boule((s*.0475, -.1342, .058), (.0032, .003, .0075), T_((.004, .003, .003)), 8, 6)
        # oreilles : feuille creuse
        L, K = [], []
        for i in range(9):
            t = i/8; w = .047*(1-t)**.72*(1+.25*t); c = np.array((s*(.066+.03*t), .02-.015*t+.03*t*t, .105+.185*t))
            for j in range(7): a = -1.25+2.5*j/6; L.append(c+np.array((math.sin(a)*w, .022*(1-t)-math.cos(a)*w*.0+.030*(math.cos(a)-.3)*(1-t)**.5, 0))); K.append(T_(SOMBRE if 1 < j < 5 else FOUR))
        Q, G = grille(np.array(L).reshape(9, 7, 3)); oriente_(objet('oreille', Q, G, 'tissu', 'sommets', True, None, K, 180), (0, -1, 0)); Q2 = Q+np.array((0, .006, 0)); oriente_(objet('oreille2', Q2, G, 'tissu', 'sommets', True, None, T_(FOUR), 180), (0, 1, 0))
        # crocs
        for yy, h, r, zz, xx in ((-.268, .036, .0068, -.026, .021), (-.24, .014, .004, -.028, .028), (-.215, .015, .0045, -.028, .033), (-.19, .013, .0045, -.028, .038)): tube([(s*xx, yy, zz+.008), (s*xx, yy-.001, zz-h*.5), (s*xx*.97, yy+.004, zz-h)], [r, r*.72, .0006], 6, 'tissu', coul=T_(DENT))
        for yy, h, r, xx in ((-.232, .026, .0055, .0165), (-.205, .012, .004, .023), (-.18, .012, .004, .03)): tube([(s*xx, yy, -.083), (s*xx, yy, -.083+h*.6), (s*xx, yy+.002, -.083+h)], [r, r*.7, .0006], 6, 'tissu', coul=T_(DENT))
    # fourrure : mèches couchées vers l'arrière et le bas, collées à la surface
    me = o.data; Pv = np.array([p.center for p in me.polygons]); Nv = np.array([p.normal for p in me.polygons]); aire = np.array([p.area for p in me.polygons]); ok = (Pv[:, 1] > -.10) & (Pv[:, 2] > -.255); poids = np.where(np.abs(Pv[:, 0]) > .05, 1.5, 1)*np.where(Pv[:, 2] < -.09, 1.7, 1)*ok*np.where((Pv[:, 2] > .02) & (Pv[:, 1] < -.03), .12, 1)*aire; I = rng.choice(len(Pv), 620, True, poids/poids.sum())
    for i in I:
        q3 = np.array([me.vertices[k].co for k in me.polygons[i].vertices][:3]); p, nn = rng.dirichlet((1, 1, 1))@q3, Nv[i]; bas = np.array((nn[0]*.35, .55, -.75 if p[2] < .06 else -.15)); t = bas-nn*(bas@nn); t /= np.linalg.norm(t); l = rng.uniform(.04, .065)*(1.3 if p[2] < -.08 or abs(p[0]) > .085 else .8); s = np.cross(nn, t); w = l*.21; c = np.array(FOUR)*rng.uniform(.6, 1.5)
        if rng.random() < .3: c = np.array(CLAIR)*rng.uniform(.5, .9)
        Q = [p-nn*.006-s*w, p-nn*.006+s*w, p+nn*.012+t*l*.1, p+t*l*.55+nn*.014-s*w*.7, p+t*l*.55+nn*.014+s*w*.7, p+t*l*.55+nn*.022, p+t*l+nn*.016]
        objet('m', Q, [(0, 2, 5, 3), (2, 1, 4, 5), (3, 5, 6), (5, 4, 6)], 'tissu', 'sommets', True, None, np.array([T_(c*.6)]*3+[T_(c)]*3+[T_(np.minimum(c*1.7, 1))]), 180)
part('tete_loup', loup)
part('masque_sol', lambda: visage(volto))
exec('S = bpy.context.scene'+src.split('S = bpy.context.scene')[1].replace('/invites.bin', '/loup.bin').replace('[-1.2, -.3, -1.2]', '[-1.2, -.6, -1.2]')) if sys.argv[1] != 'apercu' else None
if sys.argv[1] == 'apercu':
    print({k: sum(len(p.vertices)-2 for p in o.data.polygons) for k, o in PARTS.items()}); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = 24; S.cycles.use_denoising = True
    m = bpy.data.materials.new('t'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .5; at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'teinte'; nt.links.new(at.outputs['Color'], b.inputs['Base Color'])
    o = PARTS['tete_loup']; o.data.materials.clear(); o.data.materials.append(m); PARTS['masque_sol'].hide_render = True
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.25, .3, .42, 1)
    for loc, e, c in (((-1.2, -1.6, 1.2), 45, (1, .85, .7)), ((1.5, .6, .8), 40, (.5, .7, 1))): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = .8; l.color = c; q = bpy.data.objects.new('l', l); q.location = loc; q.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(q)
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(c); S.camera = c; c.data.lens = 70; S.render.resolution_x = S.render.resolution_y = 520
    for i, a in enumerate((0, .75, 1.57)): p = Vector((sin(a)*1.25, -cos(a)*1.25, .12)); c.location = p; c.rotation_euler = (Vector((0, -.05, 0))-p).to_track_quat('-Z', 'Y').to_euler(); S.render.filepath = os.environ['SORTIE']+f'/loup{i}.png'; bpy.ops.render.render(write_still=True)
