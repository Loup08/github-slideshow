import sys; from kit import *; import glob, importlib; from base import REG
for m in sorted(glob.glob('persos*.py')): importlib.import_module(m[:-3])
"""gros plans : visage (ouvert, cligné) et mains, pour traquer les défauts"""
out, names = sys.argv[1], sys.argv[2:]; reset(); sc, lamp = studio(1500, 375*len(names), 12, (.35,.4,.5)); lamp('SUN',3.5,(-4,-6,8),(0,0,0)); lamp('SUN',1.2,(6,-3,2),(0,0,0),col=(1,.8,.6))
for r,n in enumerate(names):
    c = REG[n](); c.mesh(ao=False); X = 0
    def show(pose, foc, yaw, k, col):
        o = c.posed(pose=pose); o.data.transform(Matrix.Translation(-Vector(foc)));
        o.data.transform(Matrix.Rotation(rad(yaw),4,'Z')); bm=bmesh.new(); bm.from_mesh(o.data); L=.5/k
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if max(abs(v.co.x),abs(v.co.z))>L*1.25], context='VERTS'); bm.to_mesh(o.data); bm.free(); o.scale=(k,k,k); o.location=(col*1.3,0,-r*1.3)
    b = c.pose0; W,X,_,_ = c.solve(b); hd = X['head']+W['head']@v3(0,0,.26)
    show(b, hd, -20, 1.25, 0); W2,X2,_,_=c.solve({**b,'blink':1}); show({**b,'blink':1}, hd, 25, 1.25, 1)
    show(b, X['handR']+W['handR']@(c.hframe('R')[0]@v3(0,0,-.06)), -50, 2.6, 2); show(b, X['handL']+W['handL']@(c.hframe('L')[0]@v3(0,0,-.06)), 35, 2.6, 3)
camera((1.95,-20,-(len(names)-1)*.65),(1.95,0,-(len(names)-1)*.65),ortho=max(5.2,1.3*len(names))); shoot(out)
