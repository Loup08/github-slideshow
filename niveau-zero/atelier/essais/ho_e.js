// l'arrivée de chaque gardien, d'un autre personnage, et dix-huit doubles à l'écran
o.programmes=B.rendu.r.info.programs.length; const L=VOLET==='a'?[0,1,2,3]:[4,5,6];
for(const k of L){ const b=G.BOSS[k]; if(!b) continue; G.ennemis.length=0; J.vie=1; J.inv=99; B.chargerBoss(b[1]); for(let i=0;i<30&&!B.TROUPES[b[1]];i++) await mesure('attend_'+b[1],10); await mesure('boss_'+b[1],20,i=>{ if(!i) G.naitre(b[1],J.p.x+9,T.hauteur(J.p.x+9,J.p.z)+.2,J.p.z,{boss:true,ech:b[2],nom:b[3]}); }); }
G.ennemis.length=0; if(VOLET!=='a'){ const q=B.POUVOIRS.filter(p=>p.f==='legion'); S.lancer(q[q.length-1]); await mesure('legion',40); }
if(VOLET==='a'){ J.p.set(-60,T.hauteur(-60,114)+.05,114); await B.P.chargerPerso('robe+libre'); await mesure('robe',5); }
o.fin=B.rendu.r.info.programs.length; o.P=PROGS; return o;
