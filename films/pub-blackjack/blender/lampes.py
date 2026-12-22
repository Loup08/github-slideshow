"""Relève les lampes de casino.py pour cine.py.  python lampes.py <textures> <dossier de travail> <lampes.json>"""
import sys, os, json
T, W, F_LAMPES = [os.path.abspath(x) for x in sys.argv[1:4]]; B = os.path.dirname(os.path.abspath(__file__)); os.makedirs(W, exist_ok=True); sys.argv = ['casino.py', T, W]; os.chdir(B); __file__ = os.path.join(B, 'casino.py'); exec(compile(open(__file__).read(), __file__, 'exec'))
json.dump([dict(t=o.data.type, m=[list(r) for r in o.matrix_world], e=o.data.energy, c=list(o.data.color), r=getattr(o.data, 'shadow_soft_size', 0), sx=getattr(o.data, 'size', 0), sy=getattr(o.data, 'size_y', 0), a=getattr(o.data, 'spot_size', 0), b=getattr(o.data, 'spot_blend', 0)) for o in bpy.data.objects if o.type == 'LIGHT'], open(F_LAMPES, 'w'))
