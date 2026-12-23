#!/bin/sh
# exporte tous les modèles en parallèle
cd "$(dirname "$0")"; python3 exporte.py --liste | grep chevalier | tr ' ' '\n' | xargs -P${1:-4} -n4 python3 exporte.py | grep "("
