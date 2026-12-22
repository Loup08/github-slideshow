"""Fabrique les clients et croupiers du casino à partir des données MakeHuman (CC0) : formes de corps, vêtements, cheveux, squelette.
python people.py <assets MakeHuman .pack> <sortie>   → <sortie>/<nom>.bin + people.json"""
import numpy as np, gzip, json, struct, sys, os
A = sys.argv[1] if len(sys.argv) > 1 else '.'
def pack(f):
    b = gzip.open(os.path.join(A, f)).read(); n = struct.unpack('<I', b[4:8])[0]; h = json.loads(b[8:8 + n]); o0 = (8 + n + 3) // 4 * 4
    T = dict(Uint32Array='<u4', Uint16Array='<u2', Uint8Array='u1', Float32Array='<f4'); return h['meta'], {a['name']: np.frombuffer(b, T[a['type']], a['length'], o0 + a['offset']) for a in h['arrays']}
CAT = json.load(open(os.path.join(A, 'catalog.json'))); BM, BA = pack('base.pack'); TM, TA = pack('targets.pack'); P0 = BA['positions'].reshape(-1, 3).astype(np.float64)
BONES = BM['bones']; BI = {b['name']: i for i, b in enumerate(BONES)}
def target(k):
    s, n, q = TM['targets'][k]   # each axis: running sum of 16-bit steps, low and high bytes apart
    f = lambda x: (np.cumsum(TA[x + 'lo'][s:s + n].astype(np.int64) | TA[x + 'hi'][s:s + n].astype(np.int64) << 8).astype(np.uint16)).astype(np.int16) * q
    return np.cumsum(TA['idx'][s:s + n].astype(np.int64)), np.stack([f('x'), f('y'), f('z')], 1)
def body(gender=0, age=.2, race=(1, 0, 0), muscle=.5, weight=.5, height=.5, ideal=.6, extra={}):
    """gender 0 femme 1 homme ; age 0 = 25 ans, 1 = 90 ans ; muscle/weight/height 0..1"""
    P = P0.copy(); W = {}
    def three(v, a): return {a[0]: max(0, 1 - 2 * v), a[1]: 1 - abs(2 * v - 1), a[2]: max(0, 2 * v - 1)}
    G = {'female': 1 - gender, 'male': gender}; Y = {'young': 1 - age, 'old': age}; M = three(muscle, ('minmuscle', 'averagemuscle', 'maxmuscle')); Q = three(weight, ('minweight', 'averageweight', 'maxweight')); H = {'minheight': max(0, 1 - 2 * height), 'maxheight': max(0, 2 * height - 1)}; r = np.array(race, float) / sum(race)
    for g, wg in G.items():
        for y, wy in Y.items():
            for n, wr in zip(('caucasian', 'asian', 'african'), r): W[f'macrodetails/{n}-{g}-{y}'] = wg * wy * wr
            for m, wm in M.items():
                for q, wq in Q.items():
                    w = wg * wy * wm * wq; W[f'macrodetails/universal-{g}-{y}-{m}-{q}'] = w; W[f'macrodetails/proportions/{g}-{y}-{m}-{q}-idealproportions'] = w * ideal
                    for h, wh in H.items(): W[f'macrodetails/height/{g}-{y}-{m}-{q}-{h}'] = w * wh
    W.update(extra); miss = []
    for k, w in W.items():
        if w <= 0: continue
        if k not in TM['targets']: miss.append(k); continue
        i, d = target(k); P[i] += d * w
    if miss: print('absent', miss[:4])
    return P
WD = np.zeros((len(P0), len(BONES)), np.float32); _o = BA['wOff']
for v in range(len(P0)): WD[v, BA['wBone'][_o[v]:_o[v + 1]]] = BA['wVal'][_o[v]:_o[v + 1]]
def fit(kind, id, P):
    m, a = pack(f'proxies/{kind}_{id}.pack'); rf = a['refs'].reshape(-1, 3); w = a['weights'].reshape(-1, 3); sc = np.array([abs(P[s[0], i] - P[s[1], i]) / s[2] if s else 1 for i, s in enumerate(m['scale'])])
    V = (P[rf] * w[..., None]).sum(1) + a['offsets'].reshape(-1, 3) * sc; return m, a, V, (WD[rf] * w[..., None]).sum(1)
def tris(sizes, fv, fu):   # quads → triangles, one vertex per (position, uv)
    fv, fu = fv.astype(np.int64), fu.astype(np.int64); st = np.r_[0, np.cumsum(sizes)[:-1]]; t = np.concatenate([np.stack([st, st + 1, st + 2], 1), np.stack([st, st + 2, st + 3], 1)[sizes == 4]]); return fv[t], fu[t]
def mesh(V, W, Fv, Fu, UV):
    n = np.zeros_like(V); fn = np.cross(V[Fv[:, 1]] - V[Fv[:, 0]], V[Fv[:, 2]] - V[Fv[:, 0]]); [np.add.at(n, Fv[:, k], fn) for k in range(3)]; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    key = Fv.ravel() * 1000003 + Fu.ravel(); u, ix, inv = np.unique(key, return_index=True, return_inverse=True); vi, ui = Fv.ravel()[ix], Fu.ravel()[ix]
    w = W[vi]; top = np.argsort(-w, 1)[:, :4]; tw = np.take_along_axis(w, top, 1); tw /= tw.sum(1, keepdims=True) + 1e-9
    return dict(p=V[vi] * .1, n=n[vi], uv=UV[ui], j=top.astype(np.uint8), w=tw, i=inv.reshape(-1, 3))
def person(spec):
    P = body(**spec['body']); parts = []; dead = np.zeros(len(P), bool)
    def cat(l, i): return next(o for o in CAT[l] if o['id'] == i)
    for kind, l in (('outfit', 'outfits'), ('shoes', 'shoes'), ('hair', 'hair'), ('hat', 'hats')):
        if not spec.get(kind): continue
        m, a, V, W = fit(kind, spec[kind], P); Fv, Fu = tris(a['faceSizes'], a['faceVerts'], a['faceUVs']); mt = cat(l, spec[kind])['material']; parts.append(dict(kind=kind, mat=mt, tex=spec.get(kind + '_tex', 'diffuse'), col=spec.get(kind + '_col'), **mesh(V, W, Fv, Fu, a['uvs'].reshape(-1, 2)))); 
        if kind == 'shoes' and spec.get('pumps'):   # escarpins : la chaussure est échancrée, le pied reste visible
            q = parts[-1]; p = q['p'] - [0, q['p'][:, 1].min(), 0]; zf = p[:, 2].max(); top = .052 - .012 * np.clip((p[:, 2] - zf + .16) / .1, 0, 1); keepv = (p[:, 1] < top) | (p[:, 2] > zf - .055); q['i'] = q['i'][keepv[q['i']].all(1)]
        elif len(a['deleteVerts']): dead[a['deleteVerts']] = True
    for kind, id, l in (('eyes', 'high-poly', 'eyes'), ('eyebrows', spec.get('brows', 'eyebrow001'), 'eyebrows'), ('eyelashes', 'eyelashes01' if spec['body'].get('gender', 0) < .5 else 'eyelashes03', 'eyelashes')):
        m, a, V, W = fit(kind, id, P); Fv, Fu = tris(a['faceSizes'], a['faceVerts'], a['faceUVs']); mt = cat(l, spec.get('eyes', 'brown') if kind == 'eyes' else id)['material']; parts.append(dict(kind=kind, mat=mt, tex='diffuse', col=spec.get('hair_col') if kind == 'eyebrows' else None, **mesh(V, W, Fv, Fu, a['uvs'].reshape(-1, 2))))
        if kind == 'eyes': q = parts[-1]; cor = (q['uv'][:, 0] > .86) & (q['uv'][:, 1] < .135); q['i'] = q['i'][~cor[q['i']].any(1)]   # la cornée transparente, inutile ici
    fv = BA['faceVerts'].reshape(-1, 4); keep = ~dead[fv].all(1); Fv, Fu = tris(np.full(keep.sum(), 4), fv[keep].ravel(), BA['faceUVs'].reshape(-1, 4)[keep].ravel())
    parts.append(dict(kind='skin', mat=cat('skins', spec['skin'])['material'], tex='bare' if spec.get('outfit') else 'diffuse', col=None, **mesh(P, WD, Fv, Fu, BA['uvs'].reshape(-1, 2))))
    sk = parts[-1]; near = np.zeros(len(sk['p']), bool)   # la peau rentre de 7 mm sous le tissu, pour ne pas le traverser quand le corps se plie
    for o in parts:
        if o['kind'] == 'outfit':
            for a in range(0, len(near), 500): near[a:a + 500] |= (((sk['p'][a:a + 500, None] - o['p'][None, ::2]) ** 2).sum(-1).min(1) < .013 ** 2)
    sk['p'] = sk['p'] - sk['n'] * .007 * near[:, None]
    J = np.array([[P[BM['joints'][b[e]]].mean(0) * .1 for e in ('head', 'tail')] for b in BONES]); y0 = min(p['p'][:, 1].min() for p in parts)
    for p in parts: p['p'][:, 1] -= y0
    J[..., 1] -= y0; return parts, J

# ---------- la distribution
def smile(r, k=.4): return {f'expression/units/{r}/mouth-corner-puller': k, f'expression/units/{r}/mouth-elevation': .12, f'expression/units/{r}/eye-left-slit': .18, f'expression/units/{r}/eye-right-slit': .18, 'cheek/l-cheek-volume-incr': .15, 'cheek/r-cheek-volume-incr': .15}
R3 = dict(caucasian=(1, 0, 0), african=(0, 0, 1), asian=(0, 1, 0)); K = {}
def P_(name, sex, race, age, outfit, hair, hcol, h=.5, w=.5, m=.5, sk=None, seed=0, k=.4, **o):
    g = np.random.default_rng(abs(hash(name)) % 9999 if False else sum(map(ord, name)) * 7 + seed); X = smile(race, k)
    for a in (['head/head-oval', 'head/head-round', 'head/head-rectangular', 'head/head-square', 'head/head-diamond'], ['chin/chin-height-incr', 'chin/chin-width-incr', 'chin/chin-prominent-incr', 'chin/chin-width-decr'], ['mouth/mouth-scale-horiz-incr', 'mouth/mouth-lowerlip-volume-incr', 'mouth/mouth-upperlip-volume-incr'], ['cheek/%s-cheek-bones-incr', 'cheek/%s-cheek-volume-decr']):
        t = a[g.integers(len(a))]; v = float(g.uniform(.15, .5)); X.update({t % e: v for e in 'lr'} if '%s' in t else {t: v})
    if not sex:   # visages de femmes : traits plus fins, yeux plus ouverts
        for t in ('chin/chin-width-incr', 'chin/chin-prominent-incr', 'chin/chin-height-incr', 'head/head-square', 'head/head-rectangular'): X.pop(t, None)
        u = lambda a, b: float(g.uniform(a, b)); X.update({'head/head-scale-horiz-decr': u(.10, .25), 'chin/chin-width-decr': u(.35, .6), 'chin/chin-height-decr': u(.1, .3), 'nose/nose-scale-horiz-decr': u(.3, .5), 'nose/nose-volume-decr': u(.25, .45), 'nose/nose-point-up': u(.1, .3), 'mouth/mouth-lowerlip-volume-incr': u(.3, .5), 'mouth/mouth-upperlip-volume-incr': u(.3, .5), 'neck/neck-scale-horiz-decr': .25, 'head/head-fat-decr': .15, 'cheek/l-cheek-bones-incr': .3, 'cheek/r-cheek-bones-incr': .3, 'eyes/l-eye-scale-incr': .35, 'eyes/r-eye-scale-incr': .35, f'expression/units/{race}/eye-left-slit': .04, f'expression/units/{race}/eye-right-slit': .04})
    ag = 'young' if age < .22 else 'middleage' if age < .5 else 'old'; mr = o.pop('mix', None)
    K[name] = dict(body=dict(gender=sex, age=age, race=mr or R3[race], height=h, weight=w, muscle=m, extra=X), race=race, outfit=outfit, hair=hair, hair_col=hcol, skin=sk or f"{ag}_{race}_{'male' if sex else 'female'}", brows=o.pop('brows', 'eyebrow002' if sex else 'eyebrow001'), **{**dict(shoes='shoes03' if sex else 'shoes01', pumps=not sex, shoe_col=(.05, .045, .045)), **o})
BOW, EL, DB, DJ = 'toigo_suit_with_jacket_and_bowtie', 'male_elegantsuit01', 'toigo_male_double-breasted_suit', 'toigo_suit_with_dinner_jacket'; HALT, GOWN, CUT, RUF, FS, FDB, FLAP, BOD = 'toigo_halter_dress_midi', 'toigo_halter_dress_with_fluted_skirt', 'toigo_cut_out_dress', 'toigo_strapless_ruffle_top_dress', 'toigo_female_suit', 'toigo_female_double-breasted_suit', 'aethelraed_flapper_dress', 'toigo_bodice_dress_with_lace_ruffle_skirt'
BLK, DBR, BRN, BLD, GRY, RED, SIL = (.035, .028, .026), (.10, .055, .035), (.22, .12, .065), (.62, .42, .20), (.45, .43, .41), (.34, .10, .045), (.62, .60, .57)
#   croupiers : smoking bordeaux, nœud papillon
P_('crA', 1, 'caucasian', .12, BOW, 'short01', DBR, .54, suit='#5a0f1c', bow='#111015'); P_('crB', 0, 'caucasian', .08, FS, 'elvs_reverse_french_braid_bun', BRN, .56, .42, suit='#5a0f1c'); P_('crC', 1, 'african', .15, BOW, 'short04', BLK, .56, suit='#5a0f1c', bow='#111015'); P_('crD', 0, 'asian', .1, FS, 'toigo_blunt_bob', BLK, .54, .4, suit='#5a0f1c'); P_('crE', 1, 'caucasian', .34, BOW, 'culturalibre_hair_02', GRY, .55, .55, suit='#5a0f1c', bow='#111015')
P_('dealer', 0, 'caucasian', .04, FS, 'culturalibre_hair_01', (.050, .027, .017), .56, .36, suit='#101014', k=.5, sk='young_caucasian_female', eyes='brown', seed=7)
#   clients
P_('ma', 1, 'caucasian', .16, EL, 'short02', BRN, .55, suit='#1b2540'); P_('mb', 1, 'african', .12, DB, 'short04', BLK, .60, m=.62, suit='#2a2c31'); P_('mc', 1, 'caucasian', .62, DJ, 'short01', SIL, .52, .62, suit='#101013'); P_('md', 1, 'asian', .1, EL, 'short01', BLK, .52, suit='#15161a'); P_('me', 1, 'caucasian', .3, 'male_casualsuit01', 'short04', DBR, .56, .6, m=.6, shirt='#e8e4dc', jean='#20232c'); P_('mf', 1, 'caucasian', .45, DB, 'culturalibre_hair_02', GRY, .53, .72, suit='#4a3220'); P_('mg', 1, 'african', .4, EL, 'short04', BLK, .55, .58, suit='#3a3f4c'); P_('mh', 1, 'caucasian', .09, BOW, 'short02', RED, .57, .42, suit='#0f1524', bow='#7a1220'); P_('mi', 1, 'asian', .32, 'male_casualsuit01', 'short02', BLK, .53, shirt='#23262f', jean='#15161b')
P_('fa', 0, 'caucasian', .08, HALT, 'long01', BLD, .56, .4, k=.55, dress=(.50, .02, .035)); P_('fb', 0, 'african', .1, GOWN, 'afro01', BLK, .58, .44, dress=(.62, .42, .10)); P_('fc', 0, 'asian', .1, CUT, 'culturalibre_hair_01', BLK, .54, .4, dress=(.02, .02, .025)); P_('fd', 0, 'caucasian', .16, GOWN, 'toigo_curled_under_bob', RED, .56, .42, k=.6, dress=(.01, .20, .13)); P_('fe', 0, 'caucasian', .58, FDB, 'bob01', SIL, .5, .6, suit='#8f8779'); P_('ff', 0, 'african', .32, HALT, 'toigo_inverted_bob', BLK, .54, .56, dress=(.05, .07, .36)); P_('fg', 0, 'caucasian', .07, CUT, 'bob02', DBR, .54, .42, dress=(.42, .03, .05)); P_('fh', 0, 'asian', .28, RUF, 'rehmanpolanski_hair_bun_brown', BLK, .52, .46, dress=(.33, .04, .20)); P_('fi', 0, 'caucasian', .14, CUT, 'ponytail01', BLD, .57, .43, dress=(.55, .55, .58))

# ---------- écriture
from PIL import Image
def srgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
def image(p, spec, out):
    kind, mt = p['kind'], p['mat']; hx = [str(spec.get(k)) for k in ('suit', 'bow', 'shirt', 'jean')]; tint = [1, 1, 1]; src = mt.get('diffuse')
    if kind == 'hair': src = mt['dye']; tint = p['col'] or [1, 1, 1]
    elif kind == 'eyebrows': tint = [min(1, .25 + c * 1.5) for c in (p['col'] or [1, 1, 1])]
    elif kind == 'outfit' and spec.get('dress'): src = mt.get('dye', mt['diffuse']); tint = spec['dress']
    elif kind == 'skin': src = mt.get('bare', mt['diffuse']); tint = [.90, .84, .80] if spec['race'] == 'caucasian' and not spec['body']['gender'] else [.94, .9, .86]
    elif kind == 'shoes': tint = [1, 1, 1]
    n = src; alpha = mt['alpha'] != 'opaque'; rec = kind == 'outfit' and any(x != 'None' for x in hx); name = n.rsplit('.', 1)[0] + ('-' + '-'.join(x[1:] for x in hx if x != 'None') if rec else '') + ('-k' if kind == 'shoes' else '') + ('.png' if alpha else '.jpg'); f = os.path.join(out, 'tex', name)
    if not os.path.exists(f):
        im = Image.open(os.path.join(A, 'textures', src)).convert('RGBA' if alpha else 'RGB'); size = 2048 if kind == 'skin' else 1024
        if im.size[0] > size: im = im.resize((size, size), Image.LANCZOS)
        a = np.asarray(im).astype(float); c = a[..., :3]; l = c.mean(-1, keepdims=True); sat = c.max(-1, keepdims=True) - c.min(-1, keepdims=True)
        if kind == 'shoes': a[..., :3] = 14 + l * .10
        if rec and spec.get('suit'):
            m = np.clip((125 - l) / 30, 0, 1); ref = np.median(l[(l < 110)]) if (l < 110).any() else 60; dst = srgb(spec['suit']) * np.clip(l / ref, .35, 1.9) ** .8
            if spec.get('bow'): b = (c[..., 2:3] > c[..., 1:2] + 18) & (sat > 25); dst = np.where(b, srgb(spec['bow']) * np.clip(l / 90, .5, 1.6), dst); m = np.maximum(m, b)
            a[..., :3] = c * (1 - m) + dst * m
        if rec and spec.get('shirt'): h_ = im.size[0]; up = shirtmask(c, l); a[..., :3] = np.where(up, srgb(spec['shirt']) * np.clip(l / np.median(l[up]), .4, 1.25), srgb(spec['jean']) * np.clip(l / np.median(l[~up]), .4, 2.2))
        Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(f, **({} if alpha else dict(quality=90)))
    nm = mt.get('normal')
    if nm and kind == 'outfit':
        g = os.path.join(out, 'tex', nm)
        if not os.path.exists(g): Image.open(os.path.join(A, 'textures', nm)).convert('RGB').resize((1024, 1024), Image.LANCZOS).save(g, quality=88)
    else: nm = None
    return dict(map=name, normal=nm, tint=[float(x) for x in tint], alpha=alpha, two=bool(mt['doubleSided']) or alpha, rough=float(mt['roughness']))
def shirtmask(c, l): return (c[..., 2:3] - c[..., 0:1] > 34) & (c[..., 2:3] > 60) if False else SHM
SHM = None
def keepbone(n):
    b = n.split('.')[0]; side = n[len(b):]
    if b.startswith(('levator', 'oculi', 'oris', 'risorius', 'special', 'temporalis', 'orbicularis', 'tongue', 'jaw')): return 'head'
    if b.startswith('toe'): return 'toe1-1' + side
    if b.startswith('breast'): return 'spine02'
    if b.startswith('metacarpal'): return 'wrist' + side
    if b.startswith('pelvis'): return 'root'
    return n
ORDER = ['root', 'spine05', 'spine04', 'spine03', 'spine02', 'spine01', 'neck01', 'neck02', 'neck03', 'head'] + [b + s for s in ('.L', '.R') for b in ['eye', 'clavicle', 'shoulder01', 'upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02', 'wrist'] + [f'finger{i}-{j}' for i in range(1, 6) for j in (1, 2, 3)] + ['upperleg01', 'upperleg02', 'lowerleg01', 'lowerleg02', 'foot', 'toe1-1']]
OI = {n: i for i, n in enumerate(ORDER)}; REMAP = np.array([OI[keepbone(b['name'])] for b in BONES], np.uint8); PAR = [None if n == 'root' else ORDER.index(keepbone(BONES[BI[n]]['parent'])) for n in ORDER]
assert all(p is None or p < i for i, p in enumerate(PAR))
def write(name, spec, out):
    parts, J = person(spec); r = spec['race']; morph = {f'expression/units/{r}/eye-left-closure': 1, f'expression/units/{r}/eye-right-closure': 1}; b2 = dict(spec['body']); b2['extra'] = {**b2['extra'], **morph}; parts2, J2 = person({**spec, 'body': b2}); buf = bytearray(); L = []
    def put(a, t): 
        while len(buf) % 4: buf.append(0)
        o = len(buf); buf.extend(np.ascontiguousarray(a, t).tobytes()); return o
    for p, q in zip(parts, parts2):
        d = q['p'] - p['p']; use = p['kind'] in ('skin', 'eyelashes') and len(d) and np.abs(d).max() > 1e-4; w = p['w'].copy(); w = np.round(w * 255); w[:, 0] += 255 - w.sum(1)
        L.append(dict(kind=p['kind'], n=len(p['p']), ni=int(p['i'].size), p=put(p['p'], '<f4'), nr=put(np.clip(p['n'] * 127, -127, 127).round(), 'i1') if False else put(p['n'], '<f4'), uv=put(p['uv'], '<f4'), j=put(REMAP[p['j']], 'u1'), w=put(w, 'u1'), i=put(p['i'], '<u2'), blink=put(d, '<f4') if use else None, mat=image(p, spec, out)))
    open(os.path.join(out, name + '.bin'), 'wb').write(buf); return dict(sex=spec['body']['gender'], h=float(max(p['p'][:, 1].max() for p in parts)), joints=[[round(float(v), 5) for v in J[BI[n]][0]] for n in ORDER], tails=[[round(float(v), 5) for v in J[BI[n]][1]] for n in ORDER], parts=L, bytes=len(buf))
if __name__ == '__main__' and len(sys.argv) > 2:
    out = sys.argv[2]; os.makedirs(os.path.join(out, 'tex'), exist_ok=True); man = dict(bones=ORDER, parent=PAR, cast={}); only = sys.argv[3].split(',') if len(sys.argv) > 3 else None
    for n, sp in K.items():
        if only and n not in only: continue
        if sp.get('shirt'):   # chemise / pantalon : séparés par la hauteur des sommets qui portent la texture
            from PIL import ImageDraw
            pt = next(p for p in person(sp)[0] if p['kind'] == 'outfit'); im = Image.new('L', (1024, 1024)); dr = ImageDraw.Draw(im); y = pt['p'][:, 1]; cut = float(np.median(y)) * 0 + y.max() * .60; [dr.polygon([(float(u) * 1023, float(1 - v) * 1023) for u, v in pt['uv'][t]], fill=255) for t in pt['i'] if y[t].mean() > cut]; SHM = (np.asarray(im) > 0)[..., None]
        man['cast'][n] = write(n, sp, out); print(n, round(man['cast'][n]['h'], 2), man['cast'][n]['bytes'] // 1000, 'ko', flush=True)
    json.dump(man, open(os.path.join(out, 'people.json'), 'w'))
