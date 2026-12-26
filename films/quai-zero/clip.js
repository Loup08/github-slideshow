/* QUAI ZERO, le clip (chanson originale, voix à faire) : un plan par phrase. Minutage : temps.js, fabriqué par tools/temps.py. */
/* ---------- le montage ---------- */
/* par phrase : [ où couper (rang du premier mot de chaque groupe), un plan par groupe ]. plan(t, k) : k = avancée dans le groupe, de 0 à 1 */
const passe=(f,a,b)=>(t,k)=>f(mix(a,b,k)),vit=(f,a)=>(t,k,u)=>f(a+u);
const MONT=[
  {c:[0,2],p:[{f:(t,k,u)=>wagon3(Z.quai+.9+u*.8),y:18},{f:(t,k,u)=>wagon3(Z.retour+.1+min(1.3,u)),y:18}]},
  {c:[0,3],p:[{f:t=>telephone(t,0),y:8},{f:t=>telephone(t,1),y:8}]},
  {c:[0,2,4],p:[{f:t=>stations(t),y:8},{f:t=>stations(t),y:8},{f:(t,k,u)=>wagon3(Z.n3+.55+min(u,.7)),y:18}]},
  {c:[0,3],p:[{f:passe(mains,T.main+.1,T.touche+.7),y:10},{f:passe(mains,T.saisit+.02,T.saisit+.8),y:10}]},
  {c:[0,1],p:[{f:(t,k,u)=>couloir3(Z.face+u*1.5),y:6},{f:passe(cabine3,Z.gueule+.5,Z.avale-.45),bas:1}]},
  {c:[0,4],p:[{f:t=>nuit(t),y:6},{f:passe(visage4,28.8,31.1),bas:1}]},
  {c:[0,3],p:[{f:(t,k,u)=>course3(Z.course+1.7+u),y:20,z:3},{f:t=>double(t),y:3,z:3}]},
  {c:[0,2,4],p:[{f:passe(duo,T.sourit-.15,T.sourit+.42),y:0,duo:1},{f:passe(autre,T.rouge+.1,T.rouge+.8),y:6},{f:(t,k,u)=>toi(T.claque+min(1.2,u)),y:4}]}];
const PLANS=[];PH.forEach((p,i)=>MONT[i].c.forEach((c,j)=>{const g=p.slice(c,MONT[i].c[j+1]);PLANS.push({...MONT[i].p[j],g,a:g[0].a-.1})}));PLANS.forEach((p,i)=>p.b=PLANS[i+1]?PLANS[i+1].a:DK);
const FINT=min(DK-.6,PH[7][PH[7].length-1].b+1.1);PLANS[PLANS.length-1].b=FINT;
/* le texte se pose juste avant le rendu ; les basses secouent, les claps décalent des bandes */
const rendu1=rendu;let TXT=null,TK=0;rendu=function(lum,sx=0,sy=0,gl=0,f=0){if(TXT)TXT();const c=der(coups,TK),k=der(claps,TK),L=lum;const v=c<.05?2:c<.1?-1:0;rendu1(L,sx+(k<.05?1:0),sy+v,max(gl*.6,k<.07?.35:0),f)};
DIT.length=0;const duoB=duo;
function titre(t,a){FX.fill(0);C.fill(n_);const k=t-a,co=der(coups,t)<.1?1:0;calque(()=>{disque(54,64,19,()=>n_)});for(let y=-12;y<=12;y++){const w=round(22*(1-(y/12.5)**2));for(let x=-w;x<=w;x++)px(54+x,64+y,blanc+(y<-7?3:5),1)}disque(54,64,7+co,(x,y)=>rouge+3);disque(54,64,3,()=>n_);for(let y=57-co;y<72+co;y++)for(let x=46;x<63;x++)if(C[y*W+x]-C[y*W+x]%6===rouge)FX[y*W+x]=1;
  const n=floor(k*14);const s=(w,y,z,d)=>{const L=lettres(w).slice(0,max(0,n-d));trace(L,round(54-(w.length*6-1)*z/2)+1,y+1,z,rouge+1);trace(L,round(54-(w.length*6-1)*z/2),y,z,rouge+4)};s('QUAI',94,4,0);s('ZERO',128,4,4);rendu(()=>0,0,0,k<.12?.8:0,floor(t*24))}
function clip(t){t=clamp(t,0,DK-.001);TK=t;TXT=DER=null;window.PANNEAU=1;const a0=PLANS[0].a;
  if(t<a0){const u=t-a0;if(t<a0*.5&&a0>2)titre(t,0);else wagon3(Z.quai+.9+max(-2.9,u));return}
  if(t>=FINT){const u=t-FINT;u<.15?(C.fill(n_),FX.fill(1),rendu(()=>0)):titre(t,FINT+.15);return}
  const p=PLANS.find(p=>t>=p.a&&t<p.b),u=t-p.a,ecr=()=>textes(p.g,t,p.y||0,{bas:p.bas,z:p.z});
  if(p.duo)TXT=()=>{rect(0,84,W,24,n_,1);textes([p.g[0]],t,86,{z:3});rect(0,84,0,0,n_);CL=[0,84,W,108];CL=null;if(p.g[1])textes([p.g[1]],t,0,{bas:1})};else if([telephone,stations,nuit].some(f=>p.f.toString().includes(f.name)))DER=ecr;else TXT=ecr;window.PANNEAU=0;
  p.f(t,at(t,p.a,p.b-p.a),u)}
window.FILM={dur:DK,sons:[],beats:{},frame:clip,ready:Promise.resolve(),jpg:t=>{clip(t);return cv.toDataURL('image/jpeg',.96).split(',')[1]}};
