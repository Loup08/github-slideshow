# cartes qui volent : on garde l'image d'origine sur les cartes (sinon leurs chiffres se mélangent d'une image à l'autre)
"""python cartesnettes.py <images d'origine> <calme> <sortie> : plan jaillit"""
import os, sys, numpy as np; from PIL import Image; from scipy.ndimage import binary_closing,binary_opening,gaussian_filter
BRUT, CALME, OUT = sys.argv[1:4]; os.makedirs(OUT, exist_ok=True)
for i in range(72):
    a=np.asarray(Image.open(os.path.join(BRUT, f'jaillit_{i:04d}.png')).convert('RGB'),np.float32); b=np.asarray(Image.open(os.path.join(CALME, f'jaillit_{i:04d}.png')).convert('RGB'),np.float32); l=a.mean(-1); s=(a.max(-1)-a.min(-1))/(a.max(-1)+1)
    m=(l>95)&(s<.38); m[:470]=False; m[900:]=False; m=binary_opening(m,np.ones((5,5))); q=np.pad(m,20); m=binary_closing(q,np.ones((19,19)))[20:-20,20:-20]; w=gaussian_filter(m.astype(np.float32),3)[...,None]; w=np.clip(w*1.6-.1,0,1)
    Image.fromarray((a*w+b*(1-w)+.5).clip(0,255).astype(np.uint8)).save(os.path.join(OUT, f'jaillit_{i:04d}.png'))
