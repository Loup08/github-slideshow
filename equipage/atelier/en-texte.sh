#!/bin/sh
# modèles en texte, pour un hébergement qui refuse les fichiers binaires : sh en-texte.sh <dossier>
cd "$(dirname "$0")/../modeles" && for f in navire mobiles decor gens flore objets batir betes; do base64 -w0 $f.bin > "$1/$f.txt"; done
