# file d'attente : 3 navigateurs à la fois, un résultat par script dans $S/rz
cd "$(dirname "$0")"; export S=${S:-/tmp/essais}; mkdir -p $S/rz $S/v; printf '%s\n' "$@" | xargs -P 3 -I{} sh -c 'timeout 200 node j.mjs {}.js > $S/rz/{}.txt 2>&1; echo "code $?" >> $S/rz/{}.txt'
