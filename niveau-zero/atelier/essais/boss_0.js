window.PLAGE=[0,1,2,3];
const {J,G,F,T}=B; B.commencer(false); document.body.classList.add('nu'); F.attente=1e9; const E=[]; console.error=(...a)=>E.push(String(a[0]?.stack||a[0]).slice(0,300)); const o=[];
for(const k of window.PLAGE){ const b=G.BOSS[k]; G.ennemis.length=0; B.S.nettoyer(); J.niv=b[0]; J.vie=1; J.inv=99; J.p.set(-60,0,112); J.p.y=T.hauteur(-60,112)+.1; J.v.set(0,0,0); B.climat.regler(b[4],0); B.climat.maj(9); J.cam.l=J.cap=Math.PI*.93; J.cam.t=-.06; J.cam.d=8; const d=13+b[2]*4,x=J.p.x+Math.sin(J.cam.l)*d,z=J.p.z+Math.cos(J.cam.l)*d; const e=G.naitre(b[1],x,T.hauteur(x,z)+.2,z,{boss:true,ech:b[2],nom:b[3]}); e.cap=J.cam.l+Math.PI; pas(1.2); await photo('b'+k); o.push([b[3],e.esp,e.ech||e.g,Math.round(e.vmax),e.boss]); pas(3); await photo('b'+k+'b'); }
return {o,E};
