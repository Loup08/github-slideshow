// joue chaque mission de bout en bout : va au but, tue ce qui vient, ramasse, brise
const {J,G,F,T,cam,Qe,Jn,TROUPES,POUVOIRS}=B, M=Qe.M; B.commencer(true); document.body.classList.add('nu'); await pas(.2); const R=[]; J.niv=100; const q=document.getElementById('parole');
const fermer=async()=>{ for(let i=0;i<20&&!q.hidden;i++){ Jn.valider(); await pas(.05,.05);} };
for(const id of window.PLAGE){ const m=Qe.TOUTES.find(x=>x.id===id); let t=0; const T0=performance.now(); J.niv=Math.max(1,Math.min(99,m.niv/2)); Qe.prendre(id); const vus=[]; window.VUS=vus; const lim=140; let dern='';
 while(!M.faites.has(id)&&t<lim&&performance.now()-T0<38000){ const k=(M.cours[id]?.e)+':'+(M.e?.n); if(k!==dern){vus.push(k); dern=k;} await fermer(); J.vie=1; J.ko=0; J.inv=9; const s=M.etape, b=Qe.but(); if(!s) break; if(s.t==='boss') await new Promise(r=>setTimeout(r,40)); if(M.e?.go) { const c=M.e.l[M.e.n]; if(c){ J.p.copy(c); J.p.y-=1; J.v.set(0,0,0);} } else if(b&&Math.hypot(b.x-J.p.x,b.z-J.p.z)>2){ J.p.set(b.x,Math.max(T.hauteur(b.x,b.z),b.y??0)+.3,b.z); if(s.t==='course'){J.p.copy(b);J.p.y-=1;} J.v.set(0,0,0); }
  if(s?.t==='rocher') for(const r of M.e.l) if(r.la&&!r.fait&&Math.hypot(r.p.x-J.p.x,r.p.z-J.p.z)<9) T.creuser(r.c.x,r.c.y,r.c.z,r.r*1.15);
  if(s?.t==='casser'&&J.region===s.reg) J.arbres=(J.arbres||0)+4;
  if(s?.t==='sommet'){J.p.y=s.y+2;} if(s?.t==='parler'&&M.e.pnj&&J.p.distanceTo(M.e.pnj.g.p)<6) Qe.parler(M.e.pnj);
  for(const e of [...G.ennemis]) if(!e.mort&&(!e.D.fixe||e.p.distanceTo(J.p)<9)&&(e.ne>.6)) G.blesser(e,e.vie*.5+1e3*G.base(J.niv)*.02+1,{});
  J.niv=Math.max(1,Math.min(99,m.niv/2)); t+=.25; await pas(.25,.05); }
 R.push(id+(M.faites.has(id)?' OK ':' ÉCHEC ')+t.toFixed(0)+'s/'+((performance.now()-T0)/1e3|0)+' '+vus.join(' ')+(M.faites.has(id)?'':' '+JSON.stringify([Qe.resume(),Qe.but(),F.faille&&{b:F.faille.b,l:F.faille.l.length,r:F.reste},F.actuel?.nom,F.actuel&&[F.actuel.vie/F.actuel.vmax,F.actuel.phase,F.actuel.garde,J.p.distanceTo(F.actuel.p)],J.region]))); if(!M.faites.has(id)) Qe.activer(null); await pas(.3,.05); }
return R;
