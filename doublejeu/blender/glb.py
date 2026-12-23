"""Écriture de fichiers .glb (maillages, textures, squelette, animations) sans dépendance."""
import json, struct
import numpy as np

CT = {np.dtype('float32'): 5126, np.dtype('uint16'): 5123, np.dtype('uint32'): 5125, np.dtype('uint8'): 5121}


class Glb:
    def __init__(s):
        s.j = dict(asset=dict(version='2.0', generator='doublejeu'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], accessors=[], bufferViews=[], buffers=[], materials=[], textures=[], images=[], samplers=[dict(wrapS=10497, wrapT=10497, magFilter=9729, minFilter=9987)])
        s.b = bytearray()

    def view(s, data, target=None):
        while len(s.b) % 4:
            s.b.append(0)
        v = dict(buffer=0, byteOffset=len(s.b), byteLength=len(data))
        if target:
            v['target'] = target
        s.b += data; s.j['bufferViews'].append(v); return len(s.j['bufferViews']) - 1

    def acc(s, a, target=None, mm=False, norm=False):
        a = np.ascontiguousarray(a); t = {1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4', 16: 'MAT4'}[1 if a.ndim == 1 else a.shape[1]]
        d = dict(bufferView=s.view(a.tobytes(), target), componentType=CT[a.dtype], count=len(a), type=t)
        if norm:
            d['normalized'] = True
        if mm:
            d['min'] = np.atleast_1d(a.min(0)).tolist(); d['max'] = np.atleast_1d(a.max(0)).tolist()
        s.j['accessors'].append(d); return len(s.j['accessors']) - 1

    def image(s, path):
        data = open(path, 'rb').read(); mt = 'image/webp' if path.endswith('webp') else 'image/png' if path.endswith('png') else 'image/jpeg'
        s.j['images'].append(dict(bufferView=s.view(data), mimeType=mt)); i = len(s.j['images']) - 1
        t = dict(sampler=0)
        if mt == 'image/webp':
            t['extensions'] = dict(EXT_texture_webp=dict(source=i))
            for k in ('extensionsUsed', 'extensionsRequired'):
                s.j.setdefault(k, []); 'EXT_texture_webp' in s.j[k] or s.j[k].append('EXT_texture_webp')
        else:
            t['source'] = i
        s.j['textures'].append(t); return len(s.j['textures']) - 1

    def material(s, name, col=None, orm=None, nrm=None, emit=None, base=(1, 1, 1, 1), rough=1., metal=1., double=False, blend=False, mask=False):
        p = dict(baseColorFactor=list(base), roughnessFactor=rough, metallicFactor=metal)
        m = dict(name=name, pbrMetallicRoughness=p)
        if col is not None:
            p['baseColorTexture'] = dict(index=col)
        if orm is not None:
            p['metallicRoughnessTexture'] = dict(index=orm); m['occlusionTexture'] = dict(index=orm)
        if nrm is not None:
            m['normalTexture'] = dict(index=nrm)
        if emit:
            m['emissiveFactor'] = list(emit)
        if double:
            m['doubleSided'] = True
        if blend:
            m['alphaMode'] = 'BLEND'
        if mask:
            m['alphaMode'] = 'MASK'
        s.j['materials'].append(m); return len(s.j['materials']) - 1

    def mesh(s, name, prims):
        """prims : [(attrs{NOM: tableau}, indices, materiau)]"""
        P = []
        for at, idx, mat in prims:
            idx = idx.astype(np.uint16 if len(at['POSITION']) < 65535 else np.uint32).ravel()
            P.append(dict(attributes={k: s.acc(v, 34962, k == 'POSITION', norm=v.dtype != np.float32 and k != 'JOINTS_0') for k, v in at.items()}, indices=s.acc(idx, 34963), material=mat))
        s.j['meshes'].append(dict(name=name, primitives=P)); return len(s.j['meshes']) - 1

    def node(s, name, parent=None, **kw):
        s.j['nodes'].append(dict(name=name, **kw)); i = len(s.j['nodes']) - 1
        if parent is None:
            s.j['scenes'][0]['nodes'].append(i)
        else:
            s.j['nodes'][parent].setdefault('children', []).append(i)
        return i

    def save(s, path):
        for k in ('textures', 'images', 'materials', 'meshes', 'accessors', 'bufferViews'):
            if not s.j[k]:
                del s.j[k]
        while len(s.b) % 4:
            s.b.append(0)
        s.j['buffers'] = [dict(byteLength=len(s.b))]
        J = json.dumps(s.j, separators=(',', ':')).encode(); J += b' ' * (-len(J) % 4)
        open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(J) + 8 + len(s.b)) + struct.pack('<II', len(J), 0x4E4F534A) + J + struct.pack('<II', len(s.b), 0x004E4942) + bytes(s.b))


def yup(V):
    """Blender (Z haut, face à −Y) → jeu (Y haut, face à −Z) : (x, y, z) → (−x, z, y)"""
    V = np.asarray(V); return np.stack([-V[..., 0], V[..., 2], V[..., 1]], -1)


def mesh_arrays(o, uvname=None):
    """objet Blender → tableaux soudés (positions, normales, uv, triangles, matériau par triangle, index d'origine)"""
    import bpy
    me = o.data; me.calc_loop_triangles(); nl = len(me.loops)
    vi = np.empty(nl, np.int32); me.loops.foreach_get('vertex_index', vi)
    P = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3)
    M = np.array(o.matrix_world); P = P @ M[:3, :3].T + M[:3, 3]
    n = np.empty(nl * 3, np.float32); me.corner_normals.foreach_get('vector', n); n = n.reshape(-1, 3) @ np.linalg.inv(M[:3, :3]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    u = np.zeros((nl, 2), np.float32)
    ul = me.uv_layers.get(uvname) if uvname else me.uv_layers.active
    if ul:
        a = np.empty(nl * 2, np.float32); ul.data.foreach_get('uv', a); u = a.reshape(-1, 2)
    key = np.concatenate([vi[:, None], np.round(n * 200), np.round(u * 8192)], 1).astype(np.int32)
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
    T = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('loops', T); T = inv[T].reshape(-1, 3)
    mi = np.empty(len(me.loop_triangles), np.int32); me.loop_triangles.foreach_get('material_index', mi)
    return P[vi[first]], n[first], u[first], T, mi, vi[first]
