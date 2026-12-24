#!/bin/bash
# Refait la promenade en 3D (dossier casino3d) depuis les sculptures du film.
# faire.sh <sculptures> <assets> <jeu> <dossier de travail> <python avec bpy> <dossier node_modules/meshoptimizer>
set -e; I=$(cd "$(dirname "$0")" && pwd); S=$1; A=$2; J=$3; W=$4; PY=$5; MO=$6; D=$I/../../../../casino3d/d; mkdir -p "$W"/{p,g,o} "$D"
for q in hotesse dame valet joker roi; do $PY "$I/perso_web.py" $S $A $J $W/p --budget 46000 --grands --qui $q </dev/null; done
$PY "$I/perso_web.py" $S $A $J $W/p --qui geante --budget 150000 --tex 3072 --grands </dev/null
for p in roulette cartes machines billard fumoir; do $PY "$I/gestes.py" $S $A $J $W/g --pers $W/p --plan $p </dev/null; done
$PY "$I/gestes.py" $S $A $J $W/g --pers $W/p --plan donne --k 80000 --maille 1.6 </dev/null
$PY "$I/salle.py" $S $A $J $W/o --spp 128 --groupes $W/g </dev/null
cp $W/o/*.bin $W/o/*.json "$D"/; $PY "$I/images.py" $W/o "$D"; $PY "$I/assemble.py" $S $W/p $W/g "$D"; node "$I/leger.mjs" "$D" $MO
