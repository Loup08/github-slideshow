"""planche de contrôle : python planche.py sortie.png perso..."""
import sys; from kit import *; import kit, glob, importlib; from base import REG
for m in sorted(glob.glob('persos*.py')): importlib.import_module(m[:-3])
out, names = sys.argv[1], sys.argv[2:]; reset(); X = 0
P = [('idle',0,-30),('idle',.22,150),('walk',.1,-60),('walk',.35,-20),('attack',.28,-40),('attack','hit',-40),('attack','hit',35),('dead',.6,-60),('win',.12,0)]
W = len(P)
for r, n in enumerate(names):
    c = REG[n](); c.mesh(ao=False); H = max(1.6, np.ptp(c.V[:,2]))
    for i, (cl, u, yaw) in enumerate(P):
        if cl not in c.clips: cl, u = 'idle', .5
        u = c.clips[cl]['hit'] if u == 'hit' else u; o = c.posed(cl, u); k = 2.0/H; o.scale = (k,k,k); o.rotation_euler = (0,0,rad(yaw)); o.location = (i*2.1, 0, -r*2.75)
    print(n, len(c.V), len(c.me.polygons), c.clips['walk'].get('stride'))
R_ = len(names); sc, lamp = studio(W*210, R_*275, 10, (.35,.4,.5))
lamp('SUN', 3.5, (-4,-6,8), (0,0,0)); lamp('SUN', 1.2, (6,-3,2), (0,0,0), col=(1,.8,.6)); lamp('SUN', 1.5, (2,6,4), (0,0,0), col=(.6,.8,1))
camera(((W-1)*1.05, -30, 6-(R_-1)*1.375+.95), ((W-1)*1.05, 0, -(R_-1)*1.375+.95), ortho=max(W*2.1, R_*2.75) if W*2.1 >= R_*2.75 else R_*2.75); shoot(out)
