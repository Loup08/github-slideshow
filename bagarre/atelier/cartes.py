"""python cartes.py carte... : illustration de chaque carte -> ../img/c/<carte>.webp (Cycles)"""
import os, sys, glob, importlib; from kit import *; import kit, bmesh; from base import REG
for m in sorted(glob.glob('persos*.py')): importlib.import_module(m[:-3])
kit.Q = 1.7
# carte : (clip, instant, lacet, zoom, visée verticale 0..1, fond haut, fond bas)
F = dict(chevalier=('attack',.3,-28,1.5 if os.environ.get('ICONE') else 1.12,.7 if os.environ.get('ICONE') else .56,'#8fd0ff','#2a63c9'), mamie=('attack','hit',-34,1.1,.55,'#ffc3dc','#c2447f'), plombier=('idle',.3,-26,1.12,.55,'#a7f0e2','#1c8f87'), boucher=('attack','hit',-20,1.02,.55,'#ffb1a1','#b32626'),
 pigeon=('idle',.2,-28,1.1,.5,'#cfe2f4','#5b7898'), taureau=('attack',.3,-52,1.12,.55,'#ffd08a','#c0501c'), facteur=('win',.12,-18,1.08,.55,'#ffe98c','#d9930f'), mime=('idle',.3,-16,1.1,.56,'#e6e6f2','#5f5a86'),
 accordeon=('win',.2,-24,1.08,.55,'#ffd2a4','#b5522f'), chef=('attack',.62,-20,1.06,.55,'#ffcb7d','#d0471c'), escargot=('idle',.2,-48,1.12,.5,'#d7efaa','#4e8a34'), grenouille=('attack',.2,-32,1.1,.5,'#b9f4c0','#1f8a56'),
 mobylette=('attack',.3,-50,1.1,.52,'#ffd9ae','#a7552b'), catapulte=('attack',.2,-46,1.05,.5,'#f3e6b2','#8f7328'), marionnettiste=('idle',.3,-16,1.05,.55,'#d7b5ff','#4c2a91'), magicienne=('attack',.25,-28,1.08,.56,'#f9b3ff','#7a2aa8'),
 coq=('attack',.2,-34,1.1,.52,'#fff19a','#2f6fd1'), petanqueur=('idle',.3,-20,1.08,.55,'#ffe3a0','#3c8ec4'), golem=('attack',.35,-26,1.08,.54,'#c5d2e2','#46566f'), concierge=('attack',.25,-26,1.08,.55,'#b6f3ef','#2c5d86'),
 scaphandrier=('attack',.25,-34,1.08,.55,'#9be7ff','#0f5b8c'), montgolfiere=('idle',.3,-25,1.02,.5,'#c4ebff','#3f86d4'), dragon=('attack','hit',-38,1.08,.52,'#ffe28a','#cf7a12'), docteur=('attack','hit',-14,1.08,.56,'#c5fff0','#1d8f8f'),
 rat=('attack',.15,-38,1.08,.5,'#d9d2c8','#6c5a4c'), pickpocket=('attack',.2,-30,1.08,.55,'#b9c6ff','#33387d'), apiculteur=('attack',.3,-28,1.08,.55,'#fff0a6','#c58a10'), gargouille=('attack',.2,-32,1.05,.52,'#c8bfe6','#4b3b74'), peintre=('attack','hit',-14,1.08,.56,'#ffc7e6','#c03a86'),
 crepiere=('idle',.3,-28,1.05,.5,'#ffe5b5','#c47a2c'), metro=('idle',.3,-30,1.05,.5,'#c9efc9','#2d7a4c'), jukebox=('idle',.3,-24,1.05,.5,'#ffb5dc','#6a2bb0'), eiffel=('idle',.3,-24,1.02,.5,'#ffd9a0','#5d3f8f'), fontaine=('idle',.3,-24,1.05,.5,'#ffc1d3','#c22b5a'), radar=('idle',.3,-30,1.05,.5,'#d5dde8','#59697f'),
 footballeur=('attack','hit',-34,1.06,.55,'#b9f0a8','#2c8f4a'), fermiere=('attack',.2,-22,1.06,.55,'#ffe7a0','#d0802a'), catcheur=('win',.2,-18,1.08,.56,'#ffc0d8','#b8203f'), sirene=('attack',.4,-30,1.05,.55,'#a8f4f0','#1d7fa8'), momie=('attack',.3,-22,1.08,.56,'#f4e2a8','#7a5a9a'),
 hommecanon=('win',.2,-20,1.08,.56,'#ffd69a','#c8402a'), jardinier=('idle',.3,-22,1.08,.56,'#c8f0a0','#4a8f3a'), diva=('attack',.5,-22,1.06,.56,'#ffd0f0','#a82a7a'), teckel=('walk',.3,-58,1.12,.5,'#ffe0b8','#c07038'), mousquetaire=('attack','hit',-40,1.02,.55,'#bcd4ff','#3346b0'),
 voyante=('attack',.3,-14,1.08,.56,'#e0b8ff','#5a2a9a'), aspirateur=('idle',.3,-34,1.08,.52,'#c8f4ff','#2a86b8'), yeti=('attack',.25,-24,1.05,.55,'#dff4ff','#4a8fd0'), aviatrice=('idle',.2,-44,1.08,.5,'#c4ebff','#4a90d8'), baffes=('attack','hit',-30,1.02,.5,'#ffd0b0','#c0402a'), moulin=('idle',.2,-26,1.03,.52,'#d0f0ff','#6aa84a'), pinces=('idle',.3,-26,1.05,.5,'#ffc8f0','#6a35b8'),
 chauvesouris=('idle',.0,-18,1,.5,'#d8b8ff','#43247a'), nuage=('idle',.25,-20,1,.5,'#ffe9a8','#5a76b8'), cigogne=('idle',.12,-44,1,.5,'#bfe6ff','#3a80c8'), hibou=('idle',.1,-22,1,.5,'#ffdca0','#7a4a90'),
 sorciere=('win',.1,-48,1,.5,'#ffcf8a','#5a2a86'), soucoupe=('win',.2,-20,1,.5,'#c8ffd0','#2a4a9a'), dirigeable=('idle',.2,-46,1,.5,'#d0f0ff','#4a90c8'), champagne=('idle',.3,-26,1,.5,'#fff0b0','#c08a20'),
 germaine=('win',.2,-14,1.4,.72,'#ffc8d8','#c22b5a'), raymond=('win',.2,-14,1.4,.72,'#c8e4ff','#2a63c9'), lulu=('win',.2,-14,1.4,.72,'#ffe08a','#d0471c'), maestro=('win',.2,-14,1.4,.72,'#e0d0ff','#4c2a91'))
def Rz(a): a=rad(a); return np.array([[np.cos(a),-np.sin(a),0],[np.sin(a),np.cos(a),0],[0,0,1]])
SORT = dict(baguettes=('#ffe6a8','#d08a28',[('baguette',(-.55,.2,.35),(25,20,20),1.1),('baguette',(.1,0,-.05),(20,-15,60),1.35),('baguette',(.65,.3,.5),(30,40,-30),1.05),('baguette',(-.5,-.1,-.65),(10,10,-50),1.0),('baguette',(.6,.1,-.6),(15,60,10),.95)]),
 mistral=('#cdf5ff','#2f93b8',[('ventilo',(0,0,0),(0,0,-28),1.9)]), fondue=('#ffedb0','#d9771c',[('marmite',(0,0,-.15),(12,0,-15),1.9)]), neige=('#e3f7ff','#3d7fd6',[('neige',(0,0,0),(8,8,-15),1.9)]),
 feu14=('#6c6bff','#1b1450',[('fusee',(-.45,.1,-.05),(0,-22,-20),1.45),('fusee',(.05,-.1,.22),(0,0,-20),1.7),('fusee',(.55,.1,-.1),(0,22,-20),1.45)]), greve=('#ffc0a8','#c22d22',[('pancarte',(-.3,.1,.05),(0,-9,-14),1.75),('megaphone',(.45,-.35,-.45),(0,-15,35),1.25)]), cafe=('#f0d4b4','#6b3a1f',[('tasse',(0,0,-.05),(14,0,-25),1.95)]),
 camion=('#d4f0b8','#3a8a4a',[('camion',(0,0,0),(10,0,-52),2.1)]), trampoline=('#c8d8ff','#4a4ac0',[('trampoline',(0,0,-.35),(24,0,20),1.9),('volaille',(0,-.1,.5),(0,20,-30),.95)]), banane=('#c8f4ff','#2f86c8',[('banane',(0,0,0),(28,12,-24),1.9)]))
def piece(c, nom):
    i = c.order.index(nom); o = c.posed(); me = o.data; bpy.data.objects.remove(o); bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); g = c.W[:,0].astype(int)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if g[v.index] != i], context='VERTS'); bm.to_mesh(me); bm.free(); return me
for n in sys.argv[1:] if __name__ == "__main__" else ():
    reset(); lamp = None; W, H = (512, 512) if os.environ.get('ICONE') else (360, 360) if n in ('germaine','raymond','lulu','maestro') else (336, 420)
    if n in SORT:
        hau, bas, L = SORT[n]; c = REG['objets2' if n in ('camion','trampoline','banane') else 'objets'](); c.mesh(rays=20); V = []
        from mathutils import Euler, Matrix
        for nom, p, r, k in L:
            me = piece(c, nom); co = np.zeros(len(me.vertices)*3); me.vertices.foreach_get('co', co); co = co.reshape(-1,3); s = k/np.ptp(co, axis=0).max(); co = (co-(co.max(0)+co.min(0))/2)*s
            R = np.array(Euler([rad(a) for a in r]).to_matrix()); co = co@R.T+p; me.vertices.foreach_set('co', co.ravel()); me.update()
            col = np.zeros(1); ob = bpy.data.objects.new(nom, me); bpy.context.scene.collection.objects.link(ob); V.append(co)
        V = np.concatenate(V); zoom, vis = 1.05, .5
    else:
        cl, u, yaw, zoom, vis, hau, bas = F[n]; yaw = yaw if n in ('escargot','catapulte','metro','radar','eiffel') else -yaw; c = REG[n](); c.mesh(rays=20); u = c.clips[cl]['hit'] if u == 'hit' else u; o = c.posed(cl, u); V = c.Vp@Rz(yaw).T; o.rotation_euler = (0,0,rad(yaw))
    lo, hi = V.min(0), V.max(0); h = hi[2]-lo[2]; w = max(hi[0]-lo[0], .1); mil = (lo+hi)/2; fr = max(h, w*1.25)*1.1
    if n in ('germaine','raymond','lulu','maestro'): fr = h/1.02/zoom*1.12; mil[2] = lo[2]+h*vis
    else: # cadrage exact : tout le sujet tient dans l'image, avec une marge
        for _ in range(12):
            ey = mil+fr*np.array([.15,-6,.55]); fw = nrm(mil-ey); rt = nrm(np.cross(fw,[0,0,1])); up = np.cross(rt,fw); q_ = V-ey; z_ = q_@fw; x_ = q_@rt/z_*6.027; y_ = q_@up/z_*6.027
            k_ = max(np.ptp(x_)/(.8*W/H*1.25), np.ptp(y_))/.92; mil = mil+rt*(x_.max()+x_.min())/2*fr+up*((y_.max()+y_.min())/2-(.012 if np.ptp(y_)>.8 else 0))*fr; fr *= k_
    d = 6*fr; sc, lamp = studio(W, H, 28, (.42,.46,.55)); sc.view_settings.view_transform='Khronos PBR Neutral'; sc.view_settings.look='None'; sc.view_settings.exposure=-.12
    # fond dégradé lumineux + disque
    k = fr*2.2; g = bpy.data.meshes.new('f'); y = mil[1]+3*fr; N=24; vv=[]; ff=[]
    for a in range(N+1): vv += [(mil[0]-k,y,mil[2]-k+2*k*a/N),(mil[0]+k,y,mil[2]-k+2*k*a/N)]
    ff=[(2*a,2*a+1,2*a+3,2*a+2) for a in range(N)]; g.from_pydata(vv,[],ff); at=g.color_attributes.new('Col','FLOAT_COLOR','POINT'); A,B=lin(bas),lin(hau)
    for a in range(N+1):
        t=min(1,max(0,(a/N-.28)/.45)); q=A*(1-t)+B*t
        for s_ in (0,1): at.data[2*a+s_].color=(*q,1)
    m=bpy.data.materials.new('f'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); e=nt.nodes.new('ShaderNodeEmission'); vc=nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name='Col'; ou=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(vc.outputs[0],e.inputs[0]); e.inputs[1].default_value=1.0; nt.links.new(e.outputs[0],ou.inputs[0]); g.materials.append(m)
    ob=bpy.data.objects.new('f',g); sc.collection.objects.link(ob); ob.visible_shadow=False; ob.visible_diffuse=False
    T=tuple(mil); lamp('SUN',3.6,(mil[0]-4,mil[1]-6,mil[2]+7),T); lamp('SUN',1.0,(mil[0]+6,mil[1]-4,mil[2]+1),T,col=(1,.82,.65)); lamp('SUN',5,(mil[0]+4,mil[1]+6,mil[2]+4),T,col=tuple(np.clip(lin(hau)*1.2,0,1))); lamp('SUN',2.5,(mil[0]-6,mil[1]+5,mil[2]+1),T,col=(.7,.85,1))
    camera((mil[0]+.15*fr,mil[1]-d,mil[2]+.55*fr),T,36*6*.8333/1.0*.8 if False else 24*6*1.0*36/36*1.2)
    cam=sc.camera.data; cam.sensor_fit='VERTICAL'; cam.sensor_height=24; cam.lens=24*6
    shoot(f'../img/c/{n}.webp', 88) if not os.environ.get('ICONE') else shoot('../img/icone-512.png'); print(n, flush=True)
