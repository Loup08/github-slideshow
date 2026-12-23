#!/bin/bash
# toutes les illustrations, P processus
cd "$(dirname "$0")"; P=${1:-3}
echo ${2:-chevalier mamie plombier boucher pigeon taureau facteur mime accordeon chef escargot grenouille mobylette catapulte marionnettiste magicienne coq petanqueur golem concierge scaphandrier montgolfiere dragon docteur rat pickpocket apiculteur gargouille peintre crepiere metro jukebox eiffel fontaine radar baguettes mistral fondue neige feu14 greve cafe} | xargs -n 3 -P $P python3 cartes.py
