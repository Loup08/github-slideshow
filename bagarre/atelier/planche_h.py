import sys, glob, importlib; from kit import *; from base import REG
for m in sorted(glob.glob('persos*.py')): importlib.import_module(m[:-3])
"""python planche_h.py sortie.png nom… : face, dos, marche, attaque"""
out, names = sys.argv[1], sys.argv[2:]; reset(); V = []
for r, n in enumerate(names):
    c = REG[n](); c.mesh(ao=True, rays=8); at = 'attack' if 'attack' in c.clips else 'idle'; hz = c.clips[at].get('hit') or .5
    vus = [('idle',.2,-28),('idle',.7,152),('walk' if 'walk' in c.clips else 'idle',.3,-62),(at,hz,-38),(at,hz*.55,25)]; K = None
    for i, (cl, u, yaw) in enumerate(vus):
        o = c.posed(cl, u, team='#1f6fe8' if i%2 == 0 else '#d8322c'); W = c.Vp; K = K or 2.0/max(np.ptp(W[:,2]), np.ptp(W[:,1])*.9, np.ptp(W[:,0])*.85, .2); o.scale = (K,)*3; o.rotation_euler = (0,0,rad(yaw)); o.location = (i*2.5, 0, -r*2.6-W[:,2].min()*K*(cl == 'idle'))
    print(n, len(c.V), len(c.me.polygons), round(float(np.ptp(c.V[:,2])),2), list(c.clips), flush=True)
sc, lamp = studio(1500, int(1500*2.6*len(names)/12.6), 12, (.16,.18,.22)); lamp('SUN',3.2,(-4,-6,8),(0,0,0),col=(.85,.92,1)); lamp('SUN',2.2,(6,4,3),(0,0,0),col=(1,.6,.35)); lamp('SUN',.8,(4,-8,2),(0,0,0))
camera((5.0,-30,-(len(names)-1)*1.3+6.6),(5.0,0,-(len(names)-1)*1.3+.95), ortho=max(12.6, 2.6*len(names) if False else 12.6)); shoot(out)
