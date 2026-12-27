#!/bin/bash
# previs.sh nom t1,t2,… : une planche de prévisualisation
(echo "globalThis.TT=[$2]; globalThis.NOMP='$1';"; cat "$(dirname "$0")/previs.js") > ${S:=/tmp/essais}/l_$1.js; export S; cd "$(dirname "$0")"; timeout 100 node mannequin.mjs $S/l_$1.js
