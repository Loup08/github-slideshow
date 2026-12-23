#!/bin/bash
# lance un script Blender pour plusieurs clés, 4 à la fois, journaux dans work/log_<clé>.txt : run4.sh script.py clé...
W=/tmp/claude-0/s/367447213975/scratchpad; S=$1; shift
printf '%s\n' "$@" | xargs -P ${N:-4} -I{} sh -c "timeout 1200 $W/bl/bin/python -u $S {} > $W/work/log_{}.txt 2>&1"
