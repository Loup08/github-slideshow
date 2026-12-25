// la transformation filmée, les cas délicats : passée tout de suite, au bord de la mort, coupée par un ulti, partie quittée, sous l'eau
const o={},er=[]; console.error=(...a)=>er.push(String(a[0]?.stack||a[0]).slice(0,300)); const {J,G,T,Ev,Ul,Ci,Mg,Du}=B; B.commencer(false,true); J.niv=60; J.calme=true; J.p.set(-60,T.hauteur(-60,114)+.05,114); pas(.4);
const etat=()=>[!!Ev.film,Ci.C.on,!!J.eveil,J.eveil?.film??null,J.scene|0,!!J.film,B.mode?.()??document.body.className], neuf=()=>{ if(J.eveil) Ev.eteindre(); J.evR=0; J.vie=1; pas(.3); };
Ev.eveiller(); pas(.7); o.pendant=etat(); o.passe=Ul.passer(); pas(.1); o.apres=etat(); pas(1); o.ailes=[+Mg.sous(0,()=>G.corpsMage.ailes.g).toFixed(1),+G.corpsMage.ailes.gt.toFixed(1)]; neuf();
J.vie=.5; J.inv=0; J.dash=0; J.bouclier=0; J.niv=50; G.blesserMage(.2); J.inv=0; pas(.1); o.passif=etat(); pas(5); o.passifFin=[...etat(),+J.eveil?.reste.toFixed(0),+J.vie.toFixed(2)]; J.niv=60; neuf();
const e=G.naitre('rodeur',J.p.x+4,T.hauteur(J.p.x+4,J.p.z),J.p.z,{cap:0,ne:2,ech:1}); pas(.1); const x0=e.p.x; Ev.eveiller(); pas(1); o.gele=[!!Ev.film,Math.abs(e.p.x-x0)<.5]; Ul.forcer(Ul.ULTIS[0],e,true); o.ulti=[!!Ul.S,!!Ev.film]; for(let i=0;i<900&&Ul.S;i++) B.simuler(1/45); pas(.3); o.ultiFin=etat(); neuf();
B.salon.partir({force:0,nom:'Rival'}); pas(4); Du.R.etat='combat'; Mg.sous(1,()=>{J.evR=0;return Ev.eveiller();}); pas(1); o.rival=[!!Ev.film,Ev.film?.i]; Du.quitter(); pas(.3); o.quitte=etat(); neuf();
return {o,er:[...new Set(er)].slice(0,6)};
