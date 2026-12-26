/* QUAI ZERO, le clip : un plan par phrase, les mots en gros, l'image qui tape sur les basses.
   CLIP vient de temps.js (fabriqué par tools/temps.py) : { dur, l:[[{m,a,b}…] par phrase], coups, claps }.
   Décors et personnages : ../reflet et sa page terminus-3.js, rendus par ../reflet/sale.js. */
Object.assign(FT,{J:'0702020202120C','-':'0000001F000000'});
const {l:PH,coups,claps,dur:DK}=CLIP,dep=PH.map(p=>p[0].a-.1),der=(L,t)=>{let r=-9;for(const x of L){if(x>t)break;r=x}return t-r};
/* ---------- la typo ---------- */
const nu=s=>s.toUpperCase().replace(/Œ/g,'OE').replace(/[’]/g,"'").replace(/[^A-ZÀ-Ý' -]/g,''),ACC={'\u0301':[[3,-2],[2,-1]],'\u0300':[[1,-2],[2,-1]],'\u0302':[[1,-1],[2,-2],[3,-1]]};
const lettres=s=>{const L=[];for(const c of s.normalize('NFD'))ACC[c]?L[L.length-1][1]=ACC[c]:L.push([c,null]);return L};
function trace(L,x,y,z,c){L.forEach(([ch,ac],k)=>{const f=FT[ch]||FT[' '];for(let r=0;r<7;r++){const b=parseInt(f.substr(r*2,2),16);for(let q=0;q<5;q++)if(b>>(4-q)&1)rect(x+(k*6+q)*z,y+r*z,z,z,c,1)}if(ac)for(const[a,b]of ac)rect(x+(k*6+a)*z,y+b*z,z,z,c,1)})}
/* un groupe = quelques mots ; chaque ligne prend toute la largeur ; un mot apparaît quand il est chanté */
function rangs(g,zm=4){const R=[];let r=null;for(const w of g){const n=lettres(nu(w.m)).length;if(r&&r.n+1+n<=8){r.w.push(w);r.n+=1+n}else R.push(r={w:[w],n})}for(const r of R){r.z=min(zm,floor(103/(r.n*6-1)));r.ac=r.w.some(w=>/[À-Ý]/.test(nu(w.m).replace(/Œ/,'')))}return R}
const haut=R=>R.reduce((s,r)=>s+r.z*(r.ac?9:7)+4,-4);
function textes(g,t,y,{bas=0,z=4}={}){const R=rangs(g,z),tap=der(coups,t)<.07?1:0;if(bas)y=188-haut(R);let k=0;for(const r of R){if(r.ac)y+=r.z*2;let x=round(54-(r.n*6-1)*r.z/2);for(const w of r.w){const L=lettres(nu(w.m)),u=t-w.a+.03;if(u>=0){const j=u<.05?3:u<.1?-1:0,vif=t<w.b+.12,X=x+(h2(k,floor(t*8),61)>.8?1:0),Y=y+j-tap;
    calque(()=>trace(L,X+1,Y+1,r.z,rouge+1));calque(()=>trace(L,X,Y,r.z,u<.06?blanc+5:vif?rouge+4:blanc+5))}x+=(L.length+1)*6*r.z;k++}y+=r.z*7+4}}
/* ---------- les plans faits pour le clip ---------- */
const disque=(cx,cy,r,f)=>{for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++)if(x*x+y*y<=r*r+r*.6){const c=f(x,y);if(c>=0)px(cx+x,cy+y,c)}};
const COEUR=[[0,9,5],[1,8,7],[2,7,9]];function coeur(cx,cy,s,c){for(let y=-14;y<=16;y++)for(let x=-17;x<=17;x++){const X=x/13,Y=-y/13+.2,v=(X*X+Y*Y-1)**3-X*X*Y*Y*Y;if(v<=0)rect(cx+round(x*s),cy+round(y*s),ceil(s),ceil(s),c+(x<-5&&y<-3?1:x>7?-1:0),0)}}
let DER=null; // le texte à glisser derrière le personnage
function telephone(t,u,g){FX.fill(0);for(let y=0;y<H;y++)for(let x=0;x<W;x++)px(x,y,bleu+(mod(x,18)===0?0:1));for(let i=0;i<14;i++){const x=mod(i*23+floor(t*24)*(2+i%3),150)-20;rect(x,12+i*13,10+i%4*5,1,bleu+2)}
  const co=der(coups,t),b=co<.12?1:0;if(u)coeur(54,66,2.5+b*.3,rouge+(b?3:2));DER&&DER();portrait(54,84+b,{yeux:u?'peur':mod(t,1.7)<.1?'ferme':'fatigue',ry:0,bouche:u?'petite':'neutre',sourcil:-1,sueur:u?t:-1});
  if(!u){calque(()=>{rect(41,160+b,26,40,n_);rect(43,162+b,22,36,car+1)});rect(44,163+b,20,34,bleu+5,1);rect(46,167+b,16,2,n_,1);const n=floor(t*6)%4;for(let i=0;i<3;i++)rect(48+i*5,174+b-(n===i?1:0),2,2,rouge+3,1)}
  rendu((x,y)=>!u&&hypot(x-54,y-170)<62?1:y<90?0:0,0,0,0,floor(t*24))}
function stations(t,g){FX.fill(0);const s=floor(t*24)*5;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const X=x+s,a=mod(X+(floor(y/10)&1)*9,18)===0||y%10===0;px(x,y,vert+(a?1:h2(floor((X+(floor(y/10)&1)*9)/18),floor(y/10),7)>.85?3:2))}for(let i=0;i<3;i++){const x=mod(i*88-s*1,264)-60;rect(x,84,46,14,n_);rect(x+1,85,44,12,blanc+4);mot('STATION',x+3,88,n_)}
  DER&&DER();const b=der(coups,t)<.1?1:0;portrait(54,92+b,{yeux:'ferme',bouche:'neutre'});rect(0,0,3,H,n_);rect(105,0,3,H,n_);rendu((x,y)=>y<100?-1:0,0,0,0,floor(t*24))}
function nuit(t){FX.fill(0);rect(0,0,W,H,bleu+0);for(let i=0;i<40;i++)if(h2(i,floor(t*3),71)>.25)px(h2(i,1,72)*W,h2(i,2,72)*110,blanc+4,1);const b=der(coups,t)<.12?1:0,r=36+b;disque(54,74,r,(x,y)=>blanc+(x<-r*.4?5:x>r*.5?3:4));for(const[x,y,k]of[[-14,12,5],[12,-16,4],[18,14,6]])disque(54+x,74+y,k,()=>blanc+3);
  for(let i=0;i<9;i++){const w=14,h=34+round(h2(i,3,73)*46);rect(i*13-3,H-h-40,w,h+40,n_);for(let y=0;y<h;y+=6)for(let x=0;x<3;x++)if(h2(i*9+x,y,74)>.62)rect(i*13+x*4,H-h-36+y,2,3,bois+4,1)}DER&&DER();dos(54,112,{});rendu((x,y)=>0,0,0,0,floor(t*24))}
function double(t){const q=floor(t*15)/15,ph=q*11.5,s=round(q*150),m=141;FX.fill(0);rect(0,0,W,H,car+2);for(let x=0;x<W;x++){const v=mod(x+s,54);rect(x,0,1,m,v<2?n_:car+(v<4?3:2));if(v>8&&v<48)rect(x,62,1,34,bleu+(v<10?0:1))}rect(0,m-14,W,14,car+1);rect(0,m-15,W,1,n_);
  coureur3(50,m-1,ph);const c=C.slice(),v=V.slice(),dr=q-.13;
  // sous le sol : le même, à l'envers, pâle, un temps de retard
  rect(0,m,W,H-m,bleu+1);const S=C.slice();C.fill(255);V.fill(0);VIS=0;coureur3(50,m-1,dr*11.5);const L=C.slice(),LV=V.slice();C.set(S);V.set(v);for(let y=0;y<m;y++)for(let x=0;x<W;x++){const k=y*W+x,j=2*m-1-y;if(j<H){const o=round(sin(j*.5+t*9)*1.2),x2=clamp(x+o,0,W-1),i=j*W+x2;if(L[k]!==255){const r=L[k]-L[k]%6,q2=L[k]%6;C[i]=r===peau?mort+q2:r===ora?rouge+max(0,q2-1):L[k];V[i]=0;FX[i]=0}}}
  for(let x=0;x<W;x++)px(x,m,(x+s)%9<5?blanc+5:bleu+4,1);rendu((x,y)=>0,0,0,0,floor(t*24))}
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
