import sys, importlib; from kit import *; from base import REG; import persos_h4, persos_h7
"""python planche_o.py sortie : tous les objets, un par case"""
reset(); c = REG[sys.argv[2] if len(sys.argv) > 2 else 'objetsh'](); c.mesh(ao=True, rays=6); n = len(c.order)-1
for i, b in enumerate(c.order[1:]):
    m = c.W[:,0] == i+1
    if not m.any(): continue
    P = c.V[m]; k = 1.7/np.ptp(P, axis=0).max(); c.V[m] = (P-(P.max(0)+P.min(0))/2)*k@R('z',28).T+[(i%6)*2, 0, -(i//6)*2]
c.me.vertices.foreach_set('co', c.V.ravel()); c.W[:] = [0,0,1]; o = c.posed(); print(c.order, len(c.V))
sc, lamp = studio(1500, 520, 12, (.16,.18,.22)); lamp('SUN',3.2,(-4,-6,8),(0,0,0),col=(.85,.92,1)); lamp('SUN',2.2,(6,4,3),(0,0,0),col=(1,.6,.35)); lamp('SUN',.8,(4,-8,2),(0,0,0)); camera((5,-30,2),(5,0,-1),ortho=12); shoot(sys.argv[1])
