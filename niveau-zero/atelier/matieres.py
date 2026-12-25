# Vraies matières scannées (Poly Haven, CC0) à la place des matières dessinées par formules, dans la même planche de 4 x 4.
# python matieres.py <dossier des images 1k> <planche d'origine c> <planche d'origine n> : <nom>_d, _n (nor_dx), _a (occlusion) ; écrit img/mat-c.webp, img/mat-n.webp
import sys,glob,os; import numpy as np; from PIL import Image
from scipy.ndimage import gaussian_filter
D,C0,N0=sys.argv[1:4]; JEU=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); T=512
C=np.asarray(Image.open(C0).convert('RGB'),np.float32)/255; N=np.asarray(Image.open(N0).convert('RGB'),np.float32)/255; C2=C.copy(); N2=N.copy()
def lire(nom,k,mode='RGB'):
    f=glob.glob(f'{D}/{nom}_{k}.*')[0]; im=Image.open(f)
    if im.mode.startswith('I'): im=Image.fromarray((np.asarray(im,np.float32)/257).astype(np.uint8))
    return np.asarray(im.convert(mode).resize((T,T),Image.LANCZOS),np.float32)/255
def case(k): return slice(k//4*T,k//4*T+T),slice(k%4*T,k%4*T+T)
def adoucir(a,s=70): b=np.stack([gaussian_filter(a[...,i],s,mode='wrap') for i in range(3)],-1); return a-b+a.mean((0,1)) # sans grandes taches : la répétition ne se voit pas
def poser(k,nom,couleur=.75,force=1.,contraste=1.15,relief=1.,plat=True):
    d=lire(nom,'d'); d=adoucir(d) if plat else d; o=C[case(k)]; m0=o.reshape(-1,3).mean(0); m=d.reshape(-1,3).mean(0)
    gris=d.mean(-1,keepdims=True)/d.mean(); r=d/m*couleur+gris*(1-couleur); r=1+(r-1)*contraste; C2[case(k)]=np.clip(r*m0*force,0,1) # même teinte moyenne qu'avant : tout le reste du décor reste accordé
    n=lire(nom,'n')*2-1; ao=lire(nom,'a','L'); h=np.clip(.5+(ao-ao.mean())*1.3+.35,0,1); lum=d.mean(-1); lum=lum/gaussian_filter(lum,6,mode='wrap'); N2[case(k)]=np.stack([np.clip(n[...,0]*relief*.5+.5,0,1),np.clip(n[...,1]*relief*.5+.5,0,1),np.clip(ao*np.clip(.55+.45*lum,.4,1.05),0,1)],-1)
if 'signe' in sys.argv:
    for k in(0,4,8,11): n=N[case(k)]*2-1; a=gaussian_filter(n[...,2]*0+N[case(k)][...,2],1); print(k,'x',np.corrcoef(np.gradient(a,axis=1).ravel(),n[...,0].ravel())[0,1].round(2),'y',np.corrcoef(np.gradient(a,axis=0).ravel(),n[...,1].ravel())[0,1].round(2),'force',np.abs(n[...,:2]).mean().round(3))
    for nom in('rock_face_03','ganges_river_pebbles'): n=lire(nom,'n')*2-1; a=gaussian_filter(lire(nom,'a','L'),1); print(nom,'x',np.corrcoef(np.gradient(a,axis=1).ravel(),n[...,0].ravel())[0,1].round(2),'y',np.corrcoef(np.gradient(a,axis=0).ravel(),n[...,1].ravel())[0,1].round(2),'force',np.abs(n[...,:2]).mean().round(3))
    sys.exit()
poser(0,'grey_roof_tiles_02',.6); poser(1,'weathered_brown_planks',.6,1.05); poser(4,'japanese_stone_wall',.6,1.05,1.3); poser(8,'rock_face_03',.45,1.1,1.7,1.5); poser(9,'leafy_grass',.55,1.1,1.25,1.4); poser(10,'brown_mud_dry',.6,1.05,1.2,1.3); poser(11,'ganges_river_pebbles',.7); poser(13,'bark_brown_02',.35,1.,1.3,1.2)
# la falaise : la pierre scannée, creusée par les grandes fissures d'origine, qui se lisent de loin
o=N[case(8)]; f=gaussian_filter(o[...,2],.7,mode='wrap'); C2[case(8)]*=np.clip(.30+.80*f**1.6,0,1.1)[...,None]; q=N2[case(8)]; q[...,:2]=np.clip(q[...,:2]+(o[...,:2]-.5)*.85,0,1); q[...,2]*=np.clip(.25+.75*f,0,1)
# bois peint et bardage : le fil du vrai bois sous la couleur d'origine ; plâtre : seulement entre les poutres
def sous(k,nom,a,masque=None):
    g=lire(nom,'d').mean(-1); g=g/gaussian_filter(g,40,mode='wrap'); n=lire(nom,'n')*2-1; m=1. if masque is None else masque; o=C[case(k)]; o=np.stack([gaussian_filter(o[...,i],3 if masque is not None else 0) for i in range(3)],-1) if masque is not None else o
    C2[case(k)]=np.clip(C[case(k)]*(1-np.asarray(m)[...,None])+o*(1+(g-1)*a)[...,None]*np.asarray(m)[...,None],0,1); q=N2[case(k)]; q[...,:2]=np.clip(q[...,:2]+n[...,:2]*.4*a*np.asarray(m)[...,None],0,1)
sous(5,'weathered_brown_planks',.9); sous(14,'weathered_brown_planks',.6); c3=C[case(3)]; sous(3,'grey_plaster',1.1,gaussian_filter(((c3[...,2]>.26)).astype(np.float32),2)); sous(12,'grey_plaster',.0)
for a,f,q in((C2,'c',92),(N2,'n',92)): Image.fromarray((np.clip(a,0,1)*255).round().astype(np.uint8)).save(f'{JEU}/img/mat-{f}.webp',quality=q,method=5)
