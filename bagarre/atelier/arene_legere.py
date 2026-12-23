"""python arene_legere.py nom facteur : réexporte seulement le décor, avec moins de détail"""
import sys; import kit; kit.Q=float(sys.argv[2]); from arenes import *
n=sys.argv[1]; reset(); c=Char(n); AR[n](c); c.mesh(rays=14); print(n,c.export(f'../arenes/{n}.bin'))
