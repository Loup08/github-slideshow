#!/bin/bash
# plans.sh studio "monde|heros|film" "planche;noms;images" ou "rendu;noms" : envoie des plans à un studio ouvert (../studio.mjs) ; plans.sh attend secondes studios… : attend les réponses
S=${S:-/tmp/essais}; I=$(cd "$(dirname "$0")" && pwd)
if [ "$1" = attend ]; then shift; m=$1; shift; e=$((SECONDS+m)); while [ $SECONDS -lt $e ]; do k=1; for i in "$@"; do [ -f $S/st/$i.txt ] || k=0; done; [ $k = 1 ] && break; sleep .5; done; for i in "$@"; do echo "== $i $(cut -c1-900 $S/st/$i.txt 2>/dev/null || echo attend)"; done; exit; fi
f=$S/st/.$1; (echo "const VOLET='$3';"; cat $I/base.js $(for f in $2; do echo $I/p_$f.js; done) $I/fin.js) > $f; rm -f $S/st/$1.txt; mv $f $S/st/$1.js
