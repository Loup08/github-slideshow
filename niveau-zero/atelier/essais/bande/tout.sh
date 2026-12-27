#!/bin/bash
# enchaîne la suite du rendu de la bande-annonce
E=/home/user/github-slideshow/niveau-zero/atelier/essais; ST=/tmp/essais/st; V=/tmp/essais/v/ba; BA=/tmp/essais/ba
att(){ while [ ! -f "$1" ]; do sleep 3; done; }
neuf(){ P=$(pgrep -f "studio.mjs $1"); [ -n "$P" ] && pkill -P $P && kill -9 $P; sleep 1; rm -f $ST/$1.*; (cd $E; EXTRA='&msaa' setsid nohup node studio.mjs $1 > $ST/$1.log 2>&1 &); att $ST/$1.txt; sleep 2; }
( att $V/lagune0047.jpg; sleep 6; neuf a; bash $BA/l.sh a "film" "rendu;trounoir,exti,orage,trombe,geodeB,dragB"; sleep 3; att $ST/a.txt; cp $ST/a.txt $BA/fin_a.txt ) &
( att $V/titreP0172.jpg; sleep 6; neuf b; bash $BA/l.sh b "film" "rendu;vagueH,mont,casB,finB"; sleep 3; att $ST/b.txt; cp $ST/b.txt $BA/fin_b.txt ) &
( att $ST/c.txt; cp $ST/c.txt $BA/fin_c0.txt; neuf c; (echo "const VOLET='144-202+252-280+322-350+370-398+413-452,f2';"; cat $E/rendre-mage.js) > $BA/_m.js; rm -f $ST/c.txt; mv $BA/_m.js $ST/c.js; sleep 3; att $ST/c.txt; cp $ST/c.txt $BA/fin_c.txt ) &
wait; for n in volcan givre cristal dos baleine; do cp /tmp/essais/v/ba_v1/$n[0-9]*.jpg $V/; done
cat $BA/fin_*.txt; ls $V | sed 's/[0-9]*\.jpg//' | sort | uniq -c | tr '\n' ' '
