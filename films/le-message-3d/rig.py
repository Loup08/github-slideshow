"""Petits outils d'animation : tourner un os dans l'espace du personnage, viser, poser les expressions."""
import bpy, math
from mathutils import Vector, Quaternion, Matrix, Euler
def reset(arm):
    for b in arm.pose.bones: b.rotation_mode='QUATERNION'; b.rotation_quaternion=(1,0,0,0); b.location=(0,0,0); b.scale=(1,1,1)
def rot(arm,bone,x=0,y=0,z=0):
    """Rotation en degrés autour des axes du personnage (x : sa gauche, y : vers l'arrière, z : le haut), ajoutée à la pose."""
    b=arm.pose.bones[bone]; R=b.bone.matrix_local.to_quaternion(); q=Euler([math.radians(v) for v in(x,y,z)]).to_quaternion(); b.rotation_mode='QUATERNION'; b.rotation_quaternion=b.rotation_quaternion@(R.inverted()@q@R)
def express(objs,vals):
    for o in objs:
        k=o.data.shape_keys
        if k:
            for q in k.key_blocks[1:]: q.value=vals.get(q.name,0.)
def gaze(eyes,gx,gy,k=1.):
    for o,basis,pinv in eyes: o.matrix_basis=basis@Euler((math.radians(-gy),0,math.radians(gx))).to_matrix().to_4x4()@Matrix.Scale(k,4)
def curl(arm,s,a,spread=0.,thumb=None):
    for f in range(2,6):
        for k in(1,2,3): rot2(arm,f'finger{f}-{k}.{s}',a*(1.,1.15,.8)[k-1])
    for k in(1,2,3): rot2(arm,f'finger1-{k}.{s}',(thumb if thumb is not None else a*.5))
def rot2(arm,bone,deg):
    """Plie un doigt autour de l'axe des phalanges, calculé avec la paume."""
    b=arm.pose.bones[bone]; s=bone[-1]; A=arm.data.bones; k=(A[f'finger2-1.{s}'].head_local-A[f'finger5-1.{s}'].head_local).normalized(); 
    if s=='R': k=-k
    R=b.bone.matrix_local.to_quaternion(); q=Quaternion(k,math.radians(deg)); b.rotation_mode='QUATERNION'; b.rotation_quaternion=b.rotation_quaternion@(R.inverted()@q@R)
def ik(arm,bone,target,n=4,pole=None,ang=0):
    c=arm.pose.bones[bone].constraints.new('IK'); c.target=target; c.chain_count=n
    if pole: c.pole_target=pole; c.pole_angle=ang
    return c
