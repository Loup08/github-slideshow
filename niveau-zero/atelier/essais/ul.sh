# les ultis en planches : bash ul.sh qui mort 0,1,2 3,4,5 … (un navigateur par groupe, trois à la fois) ; planches dans $S/v/pl_*.jpg
cd "$(dirname "$0")"; export S=${S:-/tmp/essais}; Q=$1; M=$2; shift 2; mkdir -p $S/v; i=0; for g in "$@"; do i=$((i+1)); sed "s/@UL/$g/;s/@QUI/$Q/;s/@MORT/$M/" ul.js > $S/ul_$Q$M$i.js; echo $S/ul_$Q$M$i.js; done | xargs -P 3 -I{} sh -c 'timeout 300 node j.mjs {} ${LH:-560 260} 2>&1 | grep -v "GL Driver"'
python3 - "$S/v" "$Q" "$M" <<'P'
import sys,glob,re
from PIL import Image,ImageDraw
d,q,m=sys.argv[1:]; L={}
for f in glob.glob(f'{d}/ul_{q}_{m}_*.jpg'):
    a=re.search(r'_(\d+)_(\d+)\.jpg$',f); L.setdefault(int(a[1]),[]).append((int(a[2]),f))
for n,l in L.items():
    l.sort(); I=[Image.open(f) for _,f in l]; w,h=I[0].size; c=3; r=-(-len(I)//c); P=Image.new('RGB',(w*c,h*r))
    for i,x in enumerate(I): P.paste(x,(i%c*w,i//c*h))
    P.save(f'{d}/pl_{q}_{m}_{n}.jpg',quality=88)
P
