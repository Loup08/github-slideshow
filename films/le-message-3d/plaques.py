"""Prépare les images de Blender pour le montage : agrandissement, éclaircissement, netteté, JPEG, et plan.json.
   python plaques.py IMAGES DOSSIER P1|P2 [--brouillon n]   (brouillon : prend l'image calculée la plus proche, une sur n)"""
import sys,os,json; from multiprocessing import Pool; from PIL import Image,ImageFilter; import plans
G=[round(255*(i/255)**(1/1.22)) for i in range(256)]
def une(a):
    s,d=a
    if os.path.exists(d) and os.path.getmtime(d)>=os.path.getmtime(s): return
    im=Image.open(s).convert('RGB'); c=im.width==im.height; im=im.resize((1130,1130) if c else (1080,1920),Image.LANCZOS).point(G*3).filter(ImageFilter.UnsharpMask(1.6,45,1)); im.save(d,quality=93,subsampling=0)
if __name__=='__main__':
    src,dos,p=sys.argv[1:4]; n=int(sys.argv[5]) if len(sys.argv)>5 else 1; os.makedirs(dos,exist_ok=True); L=plans.liste(p,dos)
    if n>1:
        E=lambda f:os.path.exists(os.path.join(src,f+'.png')); prec=None
        for x in L:
            if x['f'] and not E(x['f']): x['f']=prec
            prec=x['f'] or prec
    json.dump(L,open(os.path.join(dos,'plan.json'),'w'),separators=(',',':')); F=sorted({x['f'] for x in L if x['f']}); M=[f for f in F if not os.path.exists(os.path.join(src,f+'.png'))]
    with Pool(4) as q: q.map(une,[(os.path.join(src,f+'.png'),os.path.join(dos,f+'.jpg')) for f in F if f not in M],8)
    print(p,len(F),'images,',len(M),'manquantes',M[:5])
