// un seul membre à la fois, scène propre : viseur et nom du membre, amoché, arraché, éclaté
const o={}; B.commencer(false,true); B.J.niv=200; pas(.3); const Go=await import('/niveau-zero/js/gore.js'),Bl=await import('/niveau-zero/js/blessures.js'); const J=B.J,G=B.G,c=B.cam; J.calme=true; J.p.set(-4,B.T.hauteur(-4,152)+.05,152); J.v.set(0,0,0);
const e=G.naitre('rodeur',-4,B.T.hauteur(-4,146),146,{cap:0,ne:2}); e.s.pause=99; e.s.fige=99; const L=Go.coupes(B.TROUPES.rodeur), V=B.THREE.Vector3; pas(.2);
const viser=(n,N=12)=>{ const i=L.findIndex(q=>q.nom===n); for(let k=0;k<N;k++){ const p=Go.milieu(e,i,new V), d=p.sub(J.cam.pos).normalize(); J.cam.l=Math.atan2(d.x,d.z); J.cam.t=-Math.asin(d.y); pas(.034); } return i; };
let i=viser('avantG'); o.vise=Bl.vise(e)?.q.nom; o.nom=document.querySelector('#cible em').textContent; await ecran('g9_a');
e.abime=L[i].bit; pas(.1); await photo('g9_b'); e.abime=0;
e.dern={kx:0,kz:-1}; const force=async(m,bit)=>{ for(let k=0;k<60&&!(e.perdus&bit);k++){ J.t+=1; J.vie=1; e.vie=1e9; e.vmax=1e9; viser(m,2); G.blesser(e,e.vmax*.12/(J.buff.degats||1),{el:m==='avantG'?'vent':'feu',kx:0,kz:-1,k:2}); } pas(.12); };
await force('avantG',L[i].bit); await photo('g9_c'); o.p1=L.filter(q=>e.perdus&q.bit).map(q=>q.nom); const j=L.findIndex(q=>q.nom==='tibiaD'); pas(1.5); await force('tibiaD',L[j].bit); await photo('g9_d'); o.p2=L.filter(q=>e.perdus&q.bit).map(q=>q.nom); o.f=[e.faible,e.boite]; return o;
