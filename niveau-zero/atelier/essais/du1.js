const o={}; B.commencer(false,true); B.J.niv=12; pas(.3); B.salon.partir({force:2,nom:'Rival'}); const R=B.Du.R; o.lieu=R.lieu; o.n0=B.G.ennemis.length; pas(3.5); o.etat=R.etat; await photo('du_a');
const j=B.Mg.MAGES[1].sacs[B.Mg.X.iJ]; o.trace=[]; const t0=performance.now(); for(let i=0;i<7;i++){ pas(1); o.trace.push([R.etat,R.score.join('-'),+B.J.vie.toFixed(2),+j.vie.toFixed(2),+B.J.p.distanceTo(j.p).toFixed(0),B.S.act.length]); if(i%4==1) await photo('du_'+i); } o.ms=Math.round(performance.now()-t0); await ecran('du_e');
o.deck=B.Mg.MAGES[1].deck.map(p=>p.f+':'+p.nom); return o;
