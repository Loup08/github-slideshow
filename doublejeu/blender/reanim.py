"""refait seulement les animations des personnages déjà cuits : reanim.py clé…"""
import sys, re, json, struct
from export_char import *


def load(path):
    d = open(path, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; J = json.loads(d[20:20 + n]); G = Glb(); G.j = J; G.b = bytearray(d[28 + n:]); return G


def remplace(G, i, data):
    """remplace le contenu de la vue i"""
    V = G.j['bufferViews']; D = [bytes(G.b[v['byteOffset']:v['byteOffset'] + v['byteLength']]) for v in V]; D[i] = data; G.b = bytearray()
    for v, d in zip(V, D):
        while len(G.b) % 4:
            G.b.append(0)
        v['byteOffset'] = len(G.b); v['byteLength'] = len(d); G.b += d


for key in (sys.argv[1:] if __name__ == '__main__' else ()):
    m = re.match(r'([a-zA-Z]+)(\d?)$', key); base = m.group(1); p = f'{OUT}/char/{key}.glb'; G = load(p); J = G.j
    ac = sorted({q for a in J['animations'] for s in a['samplers'] for q in (s['input'], s['output'])}); a0 = ac[0]; v0 = J['accessors'][a0]['bufferView']
    G.b = G.b[:J['bufferViews'][v0]['byteOffset']]; J['accessors'] = J['accessors'][:a0]; J['bufferViews'] = J['bufferViews'][:v0]
    f = f'{SCR}/ch_{key}_nrm.webp'
    if os.path.exists(f) and J.get('images'):
        from PIL import Image
        import io
        A = np.asarray(Image.open(f).convert('RGB')).astype(np.float32) / 255; b = io.BytesIO(); Image.fromarray((fixn(A) * 255 + .5).astype(np.uint8)).save(b, 'webp', quality=86, method=6); t = J['textures'][J['materials'][0]['normalTexture']['index']]; remplace(G, J['images'][t['extensions']['EXT_texture_webp']['source']]['bufferView'], b.getvalue())
    ix = {n['name']: i for i, n in enumerate(J['nodes'])}; anims(G, RG.Rig(Body(**SPEC[base][1])), base, [ix[b] for b in RG.BONES]); G.save(p); print(key, os.path.getsize(p) // 1024, 'ko')
