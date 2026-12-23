"""Étape 3 : planches brutes → webp sans perte visible. python lumiere_webp.py <dossier> <sortie>"""
import sys, glob, os
from PIL import Image
for f in glob.glob(sys.argv[1] + '/*.ppm'): Image.open(f).save(os.path.join(sys.argv[2], os.path.basename(f)[:-4] + '.webp'), lossless=False, quality=96, method=6)
