"""python exporte.py perso... : écrit ../modeles/<nom>.bin"""
import sys, glob, importlib; from kit import *; from base import REG
for m in sorted(glob.glob('persos*.py')): importlib.import_module(m[:-3])
if sys.argv[1]=='--liste': print(' '.join(REG)); sys.exit()
for n in sys.argv[1:]:
    reset(); c=REG[n](); c.mesh(rays=28); print(n, c.export(f'../modeles/{n}.bin'), round(float(np.ptp(c.V[:,2])),2), {k:(round(v['dur'],2), v['hit'], round(v['stride'],2) if v['stride'] else None) for k,v in c.clips.items() if k in('walk','attack')}, flush=True)
