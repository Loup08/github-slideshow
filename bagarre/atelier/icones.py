"""python icones.py : petites icônes 3D détourées de l'interface -> ../img/i/<nom>.webp"""
import sys; sys.argv=[sys.argv[0]]; from cartes import *
from mathutils import Euler
I={'panier':('objets2',(8,0,-24)),'piece':('objets2',(0,0,-22)),'coupe':('objets2',(8,0,-14)),'camionnette':('objets2',(12,0,-48)),'carte':('objets',(74,0,-16)),'pancarte':('objets',(0,-9,-14)),'megaphone':('objets',(0,-15,35)),'enclume':('objets',(12,0,-28))}
os.makedirs('../img/i',exist_ok=True)
for n,(src,r) in I.items():
    reset(); c=REG[src](); c.mesh(rays=16); me=piece(c,n); co=np.zeros(len(me.vertices)*3); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); s=1.8/np.ptp(co,axis=0).max(); co=(co-(co.max(0)+co.min(0))/2)*s
    R=np.array(Euler([rad(a) for a in r]).to_matrix()); co=co@R.T; me.vertices.foreach_set('co',co.ravel()); me.update(); bpy.context.scene.collection.objects.link(bpy.data.objects.new(n,me)); e=max(np.ptp(co[:,0]),np.ptp(co[:,2]))
    sc,lamp=studio(192,192,20,(1.25,1.25,1.3),transparent=True); sc.view_settings.view_transform='Khronos PBR Neutral'; sc.view_settings.look='None'; sc.view_settings.exposure=0; m=(co.max(0)+co.min(0))/2; T=tuple(m); lamp('SUN',2.6,(-4,-6,7),T); lamp('SUN',4,(4,6,4),T,col=(.8,.9,1)); lamp('SUN',1.2,(6,-4,1),T,col=(1,.85,.7)); camera((m[0],m[1]-10,m[2]+1.2),T,ortho=e*1.08); shoot(f'../img/i/{n}.webp',90); print(n,flush=True)
