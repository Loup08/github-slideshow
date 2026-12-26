# Les étoffes de la tenue de voyage (Poly Haven, CC0). python3 tenue.py <dossier des cartes 1k> → img/tenue.webp : 3 x 2 cases de 512
# rouge, vert : le relief ; bleu : la clarté du tissu (moyenne .5), la couleur est donnée par la teinture. 0 lin, 1 coton serré, 2 brocart, 3 cuir, 4 paille, 5 toile grossière
import sys,glob,os; import numpy as np; from PIL import Image; from scipy.ndimage import gaussian_filter
D=sys.argv[1:]; J=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/img/tenue.webp'; T=512
def lire(n,k,mode):
    f=[p for d in D for p in glob.glob(f'{d}/{n}_{k}.*')]
    if not f: return None
    im=Image.open(f[0]); im=Image.fromarray((np.asarray(im,np.float32)/257).astype(np.uint8)) if im.mode.startswith('I') else im
    return np.asarray(im.convert(mode).resize((T,T),Image.LANCZOS),np.float32)/255
def case(n,relief,contraste=1.,ao=.6):
    c=lire(n,'Diffuse','L'); c=c-gaussian_filter(c,70,mode='wrap')+c.mean(); a=lire(n,'AO','L'); c=c*(1-ao+ao*a) if a is not None else c; c=(c/c.mean()-1)*contraste+1; m=lire(n,'nor_dx','RGB')*2-1
    return np.clip(np.stack([m[...,0]*relief*.5+.5,m[...,1]*relief*.5+.5,c*.5],-1),0,1)
L=[case('rough_linen',3.2,1.6),case('denim_fabric_06',2.4,1.5),case('floral_jacquard',2.2,1.7),case('brown_leather',1.6,1.2),case('thatch_roof_angled',1.1,1.1),case('hessian_230',1.4,1.0)]
P=np.zeros((2*T,3*T,3))
for i,x in enumerate(L): P[i//3*T:i//3*T+T,i%3*T:i%3*T+T]=x; print(i,x.std((0,1)).round(3))
Image.fromarray((P*255).round().astype(np.uint8)).save(J,quality=74,method=6); print(os.path.getsize(J)//1024,'Ko')
