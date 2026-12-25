#!/bin/bash
# lancer.sh nom fichier [volet] [page] : un essai en arrière-plan, résultat dans $S/rz/nom.txt
S=${S:-/tmp/essais}; cd "$(dirname "$0")"; (echo "globalThis.VOLET='$3';"; cat $2) > $S/l_$1.js; [ -n "$4" ] && export PAGE=$4; S=$S timeout ${TEMPS:-300} node ${J:-j.mjs} $S/l_$1.js > $S/rz/$1.txt 2>&1 &
