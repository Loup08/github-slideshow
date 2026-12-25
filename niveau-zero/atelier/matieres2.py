# Les matières du monde high-tech : huit scans Poly Haven (CC0), presque sans couleur pour être teints par le jeu, dans une planche de 4 x 2.
# python matieres2.py <dossier : <nom>_diff.jpg, _nor_dx.jpg, _arm.jpg en 1k> ; écrit img/tech-c.webp, img/tech-n.webp (rouge, vert : pente ; bleu : creux)
import sys,os; import numpy as np; from PIL import Image; from scipy.ndimage import gaussian_filter
D=sys.argv[1]; JEU=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); T=512
NOMS=['asphalt_04','concrete_tiles_02','hexagonal_concrete_paving','concrete_wall_006','blue_metal_plate','box_profile_metal_sheet','metal_grate_rusty','painted_metal_shutter']
lire=lambda n,k:np.asarray(Image.open(f'{D}/{n}_{k}.jpg').convert('RGB').resize((T,T),Image.LANCZOS),np.float32)/255
C=np.zeros((2*T,4*T,3),np.float32); N=C.copy()
for k,n in enumerate(NOMS):
    d=lire(n,'diff'); g=d.mean(-1); g=g/np.maximum(gaussian_filter(g,60,mode='wrap'),1e-3); g=np.clip(.5*(1+(g-1)*1.15),0,1); m=d/d.mean((0,1)); c=g[...,None]*(1+(m/m.mean(-1,keepdims=True)-1)*.30)
    nn=lire(n,'nor_dx')*2-1; ao=lire(n,'arm')[...,0]; ao=np.clip(ao/np.percentile(ao,97),0,1); s=slice(k//4*T,k//4*T+T),slice(k%4*T,k%4*T+T); C[s]=np.clip(c,0,1); N[s]=np.stack([nn[...,0]*.5+.5,nn[...,1]*.5+.5,ao],-1); print(n,np.abs(nn[...,:2]).mean().round(3),ao.mean().round(2))
for a,f,q in((C,'c',86),(N,'n',86)): Image.fromarray((np.clip(a,0,1)*255).round().astype(np.uint8)).save(f'{JEU}/img/tech-{f}.webp',quality=q,method=5)
