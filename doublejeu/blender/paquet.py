"""DOUBLE JEU — conditionnement pour le web : matières (couleur + relief/rugosité), planche de couches des objets, modèles allégés et compressés (.glz = glb + gzip)."""
import os, sys, json, struct, gzip, glob
import numpy as np
from PIL import Image
A = os.path.dirname(os.path.abspath(__file__)) + '/../assets/'; Mt = A + 'mat/'
COUCHES = ['metal', 'acier', 'or', 'plastique', 'tissu', 'cuir', 'placage', 'bois', 'marbre', 'marbre_vert', 'beton', 'platre', 'pierre', 'roche', 'quai', 'tole', 'ocre', 'tuile', 'dalles', 'caillebotis']


def matieres():
    J = json.load(open(Mt + 'tailles.json')); INF = {}
    for f in sorted(glob.glob(Mt + '*_o.webp')):
        n = os.path.basename(f)[:-7]; o = np.asarray(Image.open(f).convert('RGB').resize((1024, 1024), Image.BILINEAR)); N = np.asarray(Image.open(Mt + n + '_n.webp').convert('RGB')); Image.fromarray(np.stack([N[..., 0], N[..., 1], o[..., 1]], -1)).save(Mt + n + '_p.webp', quality=82, method=6)
        c = np.asarray(Image.open(Mt + n + '_c.webp').convert('RGB').resize((128, 128), Image.BOX)).astype(float) / 255; l = np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4).mean((0, 1)); INF[n] = dict(t=J[n], m=round(float(o[..., 2].mean() / 255), 2), a=[round(float(x), 3) for x in l], r=round(float(o[..., 1].mean() / 255), 2))
    S = 512
    for k, q in (('c', 84), ('p', 84)):
        im = Image.new('RGB', (S, S * len(COUCHES)))
        for i, n in enumerate(COUCHES):
            im.paste(Image.open(Mt + n + f'_{k}.webp').convert('RGB').resize((S, S), Image.LANCZOS), (0, i * S))
        im.save(Mt + f'couches_{k}.webp', quality=q, method=6)
    json.dump(dict(mat=INF, couches=COUCHES, planche=json.load(open(Mt + 'planche.json'))), open(A + 'mat.json', 'w'), separators=(',', ':')); print('matières', len(INF))


def allege(src, dst, pos=4096.):
    d = open(src, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; J = json.loads(d[20:20 + n]); B = d[28 + n:]; V = J['bufferViews']; sem = {}
    for m in J['meshes']:
        for p in m['primitives']:
            for k, i in p['attributes'].items(): sem[i] = k
    anim = {i for a in J.get('animations', []) for s in a['samplers'] for i in (s['input'], s['output'])}; out = bytearray(); nv = []; used = {a['bufferView']: i for i, a in enumerate(J['accessors'])}
    for vi, v in enumerate(V):
        b = B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]; i = used.get(vi); w = dict(buffer=0)
        if 'target' in v: w['target'] = v['target']
        if i is not None:
            a = J['accessors'][i]; k = sem.get(i)
            if a['componentType'] == 5126 and k == 'POSITION':
                f = np.round(np.frombuffer(b, np.float32).reshape(-1, 3) * pos) / pos; f = f.astype(np.float32); b = f.tobytes(); a['min'] = f.min(0).tolist(); a['max'] = f.max(0).tolist()
            elif a['componentType'] == 5126 and k == 'NORMAL':
                f = np.frombuffer(b, np.float32).reshape(-1, 3); q = np.zeros((len(f), 4), np.int8); q[:, :3] = np.round(np.clip(f, -1, 1) * 127); b = q.tobytes(); a['componentType'] = 5120; a['normalized'] = True; w['byteStride'] = 4
            elif a['componentType'] == 5126 and (k == 'TEXCOORD_0' or i in anim):
                f = np.frombuffer(b, np.float32); g = 4096. if k else 8192.; b = (np.round(f * g) / g).astype(np.float32).tobytes()
        while len(out) % 4: out.append(0)
        w['byteOffset'] = len(out); w['byteLength'] = len(b); out += b; nv.append(w)
    while len(out) % 4: out.append(0)
    J['bufferViews'] = nv; J['buffers'] = [dict(byteLength=len(out))]
    for k in ('extensionsUsed', 'extensionsRequired'):
        J.setdefault(k, []); 'KHR_mesh_quantization' in J[k] or J[k].append('KHR_mesh_quantization')
    j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); z = gzip.compress(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(out)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(out), 0x004E4942) + bytes(out), 9, mtime=0); open(dst, 'wb').write(z); return len(z)


if __name__ == '__main__':
    q = sys.argv[1:] or ['mat', 'glb']
    if 'mat' in q: matieres()
    if 'glb' in q:
        t = 0
        for f in sorted(glob.glob(A + '*.glb') + glob.glob(A + 'char/*.glb') + glob.glob(A + 'arme/*.glb')):
            s = allege(f, f[:-4] + '.glz'); t += s; print(os.path.basename(f), os.path.getsize(f) // 1024, '→', s // 1024, 'ko')
        print('total', t // 1024)
