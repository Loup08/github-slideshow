# Occlusion par sommet des bâtiments : node ../pieces.mjs $TMP_HD/pieces.json ; python occlusion.py → js/occlusion.js
import json, os, base64, sys, numpy as np; from multiprocessing import Pool
TMP=os.environ['TMP_HD']; JEU=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
def cuire(a):
    import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
    nom,d=a; P=np.array(d['p'],float).reshape(-1,3); F=np.array(d['i'],int).reshape(-1,3); T=BVHTree.FromPolygons([tuple(p) for p in P],[tuple(map(int,f)) for f in F])
    # chaque sommet est sondé un peu en retrait, vers le centre de ses faces : un coin noyé dans un poteau ne noircit pas tout le mur
    C=np.zeros_like(P); n=np.zeros(len(P)); N=np.zeros_like(P); c=P[F].mean(1); fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]])
    for k in range(3): np.add.at(C,F[:,k],c); np.add.at(n,F[:,k],1); np.add.at(N,F[:,k],fn)
    C/=np.maximum(n,1)[:,None]; N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9; R=np.random.default_rng(1); K=36; i=np.arange(K)+.5; ph=i*2.39996; z=np.sqrt(1-i/K); r=np.sqrt(1-z*z); D=np.c_[np.cos(ph)*r,np.sin(ph)*r,z]; o=np.zeros(len(P))
    for v in range(len(P)):
        w=N[v]; t=np.cross(w,[.31,.9,.12]); t/=np.linalg.norm(t)+1e-9; b=np.cross(w,t); q=P[v]*.80+C[v]*.20; best=0
        o0=Vector(q+w*.04); s=0
        for e in D@np.array([t,b,w]): h=T.ray_cast(o0,Vector(e),4.5); s+=1 if h[0] is None else min(1,h[3]/4.5)**1.2
        o[v]=s/K
    return nom,base64.b64encode((np.clip(o**.9,.06,1)*255).round().astype('u1').tobytes()).decode()
if __name__=='__main__':
    J=json.load(open(f'{TMP}/pieces.json'))
    with Pool(4) as p: R=dict(p.imap_unordered(cuire,sorted(J.items(),key=lambda a:-len(a[1]['p']))))
    open(f'{JEU}/js/occlusion.js','w').write('// Écrit par atelier/blender/occlusion.py\nexport default '+json.dumps(R,separators=(',',':'))+';\n'); print(os.path.getsize(f'{JEU}/js/occlusion.js'))
