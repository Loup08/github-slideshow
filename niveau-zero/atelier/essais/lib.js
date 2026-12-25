// le mode libre : on entre au niveau 999 avec tout, la partie d'avant revient intacte en sortant
const {J,G,cases,POUVOIRS}=B,$=i=>document.getElementById(i),o={},er=[]; console.error=(...a)=>er.push(String(a[0]?.stack||a[0]).slice(0,300));
J.niv=14; J.xp=2; cases.fill(-1); cases[0]=0; cases[1]=5; J.joue=true; B.peindreCases(); J.joue=false; const av=[J.niv,...cases]; $('titre').hidden=false; await ecran('lib_t');
$('libre').click(); pas(1); o.dedans=[J.niv,J.toutes,B.libre.on,cases.filter(k=>k>=0).length,document.body.className,$('b-vol').hidden]; B.dessiner(); await ecran('lib_j'); o.lance=[]; for(let i=0;i<4;i++){ o.lance.push(B.caster(i,true)); pas(.5); } cases[2]=70; B.peindreCases();
$('b-pause').click(); await ecran('lib_p'); $('sortir').click(); o.dehors=[[J.niv,...cases].join()===av.join(),J.toutes,B.libre.on,$('titre').hidden,document.body.className]; $('libre').click(); pas(.3); o.retour=[J.niv,cases[2]]; $('b-pause').click(); $('sortir').click(); o.fin=[J.niv,...cases].join()===av.join(); $('jouer').click(); pas(.5); o.jeu=[J.niv,J.joue];
return {o,er:er.slice(0,4)};
