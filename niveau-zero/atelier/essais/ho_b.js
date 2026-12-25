for(const [k,n] of ['rodeur','molosse','veilleur','colosse','demon','archange'].entries()) await mesure(n,14,i=>{ if(!i) G.naitre(n,J.p.x+Math.sin(k)*14,T.hauteur(J.p.x+Math.sin(k)*14,J.p.z+Math.cos(k)*14)+.5,J.p.z+Math.cos(k)*14,{ne:2,mult:30}); });
await mesure('combat',90,i=>{ J.vie=1; if(i%6===0) S.lancer(S.traitDeBase()); }); await mesure('mort',40,i=>{ if(i%3===0){ const e=G.ennemis[0]; if(e) S.blesser?.(e,1e9,{}); } }); G.ennemis.length=0;
for(let k=0;k<6;k++){ J.evR=0; J.evC=k; await mesure('eveil'+k,160,i=>{ if(!i) Ev.eveiller(); if(i>130&&i%8===0) S.lancer(S.traitDeBase()); }); Ev.eteindre(); }
o.P=PROGS; return o;
