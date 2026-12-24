import sys; from kit import *; from base import REG; import persos5, persos8, persos9
out,names=sys.argv[1],sys.argv[2:]; reset(); x=0
for n in names:
    c=REG[n](); c.mesh(ao=False); print(n,len(c.V))
    if n[:6]=="objets":
        for i,b in enumerate(c.order[1:]):
            m=c.W[:,0]==i+1; c.V[m]+=[(i%9)*1.15,0,-(i//9)*1.4]
        c.me.vertices.foreach_set('co',c.V.ravel()); o=c.posed(); o.location=(0,0,-3.2); continue
    for yaw in (-30,150): o=c.posed('idle',.2); w=max(np.ptp(c.V[:,0]),np.ptp(c.V[:,1]))*1.25; k=2.2/max(w,np.ptp(c.V[:,2])); o.scale=(k,k,k); o.rotation_euler=(0,0,rad(yaw)); o.location=(x*2.2,0,0); x+=1
sc,lamp=studio(1700,900 if names[0][:6]=="objets" else 420,10,(.35,.4,.5)); lamp('SUN',3.5,(-4,-6,8),(0,0,0)); lamp('SUN',1.2,(6,-3,2),(0,0,0),col=(1,.8,.6))
camera((x*1.1-1.1 if x else 4.5,-30,(9.0 if x else -3)),(x*1.1-1.1 if x else 4.5,0,1 if x else -4.3),ortho=max(x*2.2,11)); shoot(out)
