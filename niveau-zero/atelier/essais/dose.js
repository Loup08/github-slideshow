// la scène dessinée sur une part de sa cible doit donner la même image, juste un peu moins fine ; et l'eau doit s'endormir
const {J,G,T,U,Ea,S,POUVOIRS}=B,o={}; B.commencer(false,true); J.calme=true; J.p.set(-60,T.hauteur(-60,114)+.05,114); pas(1); const gl=B.rendu.r.getContext(); B.rendu.taille(932,430,1);
const lire=()=>{ const c=document.createElement('canvas'); c.width=93; c.height=43; const g=c.getContext('2d'); g.drawImage(document.getElementById('vue'),0,0,93,43); return g.getImageData(0,0,93,43).data; };
const im={}; for(const k of [1,.8,.6]){ B.rendu.part=k; for(let i=0;i<4;i++) B.dessiner(); im[k]=lire(); await cap('dose_'+k*10); } for(const k of [.8,.6]){ let s=0,m=0; for(let i=0;i<im[1].length;i++){ const d=Math.abs(im[1][i]-im[k][i]); s+=d; m=Math.max(m,d); } o['ecart'+k]=[+(s/im[1].length).toFixed(2),m]; }
B.rendu.part=.6; B.dessiner(); const st=B.rendu.W+'x'+B.rendu.H+' '+B.rendu.w+'x'+B.rendu.h; o.taille=st; B.rendu.part=1;
const N=()=>Ea.actifs.length; o.eau=[]; J.p.set(-60,T.hauteur(-60,114),114); Ea.verser(20,114,6,3); for(let x=-300;x<300;x+=60) Ea.souffler(x,-700,12,9); for(let k=0;k<12;k++){ pas(2); o.eau.push(N()); } return o;
