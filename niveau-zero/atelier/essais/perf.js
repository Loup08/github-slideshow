// ce qui coûte : temps de calcul de chaque image (sans la carte graphique), pics et responsables, dans plusieurs situations. Comparer deux versions : PAGE=/s/gel/niveau-zero/index.html (copie figée)
const {J,G,T,D,S,Du,Mg,Ev,POUVOIRS,U,Ea}=B, o={}; let gr=7; Math.random=()=>{ gr=gr+0x6D2B79F5|0; let t=Math.imul(gr^gr>>>15,1|gr); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
B.commencer(false,true); J.niv=200; J.toutes=true; J.calme=true; B.n(2); J.p.set(-60,T.hauteur(-60,114)+.05,114); pas(1);
const med=(l,q)=>{ const s=[...l].sort((a,b)=>a-b); return +s[Math.min(s.length-1,s.length*q|0)].toFixed(1); };
const mesure=async(nom,n,f)=>{ const l=[],pics=[]; for(let i=0;i<n;i++){ f?.(i); const t=performance.now(); B.simuler(1/30); const d=performance.now()-t; l.push(d); if(d>20) pics.push([i,+d.toFixed(0)]); if(i%20===0) await new Promise(r=>setTimeout(r)); } o[nom]=[med(l,.5),med(l,.95),med(l,1),l.filter(d=>d>14).length+'/'+n,Ea.actifs.length].join('  '); };
const L=[70,120,146,163,176,184,187,191,195].filter(i=>POUVOIRS[i]&&POUVOIRS[i].f!=='fin');
if((globalThis.VOLET||'a')==='a'){ await mesure('repos',90); await mesure('course',150,i=>{ J.mz=1; J.cam.l+=.004; }); J.mz=0; J.vol=true; J.p.y+=20; await mesure('vol',150,i=>{ J.mz=1; J.vol=true; J.cam.t=0; }); J.mz=0; J.vol=false;
 J.p.set(-60,T.hauteur(-60,114)+.05,114); pas(.5); await mesure('sorts',300,i=>{ if(i%24===0) S.lancer(POUVOIRS[L[(i/24|0)%L.length]]); }); await mesure('apres',150); }
else { J.calme=false; for(let k=0;k<14;k++){ const a=k*.45; G.naitre(['rodeur','molosse','veilleur','colosse'][k%4],J.p.x+Math.sin(a)*14,T.hauteur(J.p.x+Math.sin(a)*14,J.p.z+Math.cos(a)*14)+.5,J.p.z+Math.cos(a)*14,{ne:2,mult:30}); } await mesure('monstres',240,i=>{ J.vie=1; if(i%8===0) S.lancer(S.traitDeBase()); }); G.ennemis.length=0;
 J.evR=0; J.film=1; Ev.eveiller(); await mesure('eveil',150,i=>{ if(i%6===0) S.lancer(S.traitDeBase()); }); J.film=0; Ev.eteindre();
 B.salon.partir({force:3,nom:'Rival'}); await mesure('duel',300,i=>{ J.vie=1; if(i%10===0&&Du.R.etat==='combat') S.lancer(POUVOIRS[L[(i/10|0)%L.length]]); }); Du.quitter(); }
return o;
