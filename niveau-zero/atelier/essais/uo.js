// un vrai lancer (jauge, élan, scène, issue), le raté, l'esquive, l'ordinateur qui lance ; puis chaque organe chez un mage et chez un monstre
const o={},er=[]; console.error=(...a)=>er.push(String(a[0]?.stack||a[0]).slice(0,300)); const {J,G,T,Ul,Go,Bl,Du,Mg}=B; B.commencer(false,true); J.niv=200; J.calme=true; J.p.set(-60,T.hauteur(-60,114)+.05,114); pas(.4); J.cam.l=J.cap;
const mis=(d,k='rodeur')=>{ G.ennemis.length=0; const x=J.p.x+Math.sin(J.cam.l)*d,z=J.p.z+Math.cos(J.cam.l)*d,e=G.naitre(k,x,T.hauteur(x,z)+.1,z,{ne:2}); e.s.pause=99; return e; };
{ const e=mis(9); J.ulti=0; for(let i=0;i<25;i++){ e.vie=e.vmax; G.blesser(e,e.vmax*.9/(J.buff.degats||1)/1.4,{el:'feu'}); if(e.mort) break; } o.jauge=+J.ulti.toFixed(2); }
{ const e=mis(9); J.vie=1; J.ulti=1; o.lance=Ul.lancer(); let t=0; while(!Ul.S&&t<2){B.simuler(1/45);t+=1/45;} o.touche=[!!Ul.S,+t.toFixed(2),J.ulti]; o.passe0=Ul.passer(); pas(1); o.passe=Ul.passer(); o.fin=[!!Ul.S,B.Ci.C.on,e.mort>0,J.film,J.scene]; pas(.5); }
{ G.ennemis.length=0; J.ulti=1; Ul.lancer(); pas(1.5); o.rate=[!!Ul.S,J.ulti]; } J.niv=0; o.choix0=Ul.choisie()?.id||null; J.niv=200;
B.salon.partir({force:3,nom:'Rival'}); pas(4); const M=Mg.MAGES[1], j=()=>M.sacs[Mg.X.iJ];
const face=()=>{ j().p.copy(J.p); j().p.x+=6; J.inv=0; J.dash=0; J.vie=1; j().vie=1; Du.R.etat='combat'; B.simuler(.02); J.p.y=j().p.y; };
face(); j().inv=0; Mg.sous(1,()=>{ J.dash=0; J.fige=0; J.cloue=0; J.vol=false; J.ulti=1; o.ia=Ul.lancer(Ul.ULTIS[0]); }); { let t=0; while(!Ul.S&&t<2){ J.inv=0; J.dash=0; B.simuler(1/45);t+=1/45; } o.iaTouche=!!Ul.S; pas(7); o.iaFin=[+J.vie.toFixed(2),J.perdus,!!Ul.S,B.Ci.C.on]; }
Bl.entier(); face(); Mg.sous(1,()=>{ J.fige=0; J.amorce=null; J.vol=false; J.ulti=1; J.ko=0; Ul.lancer(Ul.ULTIS[0]); }); { let t=0; while(!Ul.S&&t<1.2){ J.inv=1; B.simuler(1/45);t+=1/45; } o.esquive=[!Ul.S]; }
Du.quitter(); B.salon; pas(.2); J.joue=true; J.duel=0; J.calme=true; G.ennemis.length=0;
o.org={}; for(const [n,u,v] of [['coeur',.1,.1],['poumon',.4,.3],['foie',-.3,-.3],['boyaux',.3,-.3],['colonne',0,-.3]]){ Bl.entier(); J.vie=1; J.ko=0; J.inv=0; const ici=Go.organeEn(u,v); Bl.percerMage(u,v,null,n); const s=+G.souffleMana().toFixed(1); pas(3); o.org[n]=[ici===n,+J.vie.toFixed(3),s,+(J.ecr||0).toFixed(1),Og().join('')]; Bl.repousser(); o.org[n].push(!J.perce); }
function Og(){ const e=Go.etatGore(); return [...e.libres,e.cordes]; }
return {o,er:[...new Set(er)].slice(0,6)};
