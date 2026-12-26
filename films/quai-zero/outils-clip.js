/* Outils communs aux clips : la typo qui tape sur les basses et quelques plans.
   CLIP est donné par la page : { dur, l:[[{m,a,b}…] par phrase], coups, claps }.
   Décors et personnages : ../reflet et sa page terminus-3.js, rendus par ../reflet/sale.js. */
Object.assign(FT,{J:'0702020202120C',0:'0E11131519110E',1:'040C040404040E',2:'0E11010204081F',3:'1F02040201110E',7:'1F010204080808',':':'00040400040400',4:'02060A121F0202',5:'1F101E0101110E',6:'0E10101E11110E',8:'0E11110E11110E',9:'0E11110F01010E','-':'0000001F000000'});
const {l:PH,coups,claps,dur:DK}=CLIP,der=(L,t)=>{let r=-9;for(const x of L){if(x>t)break;r=x}return t-r};
/* ---------- la typo ---------- */
const nu=s=>s.toUpperCase().replace(/Œ/g,'OE').replace(/[’]/g,"'").replace(/[^A-ZÀ-Ý0-9' -]/g,''),ACC={'\u0301':[[3,-2],[2,-1]],'\u0300':[[1,-2],[2,-1]],'\u0302':[[1,-1],[2,-2],[3,-1]]};
const lettres=s=>{const L=[];for(const c of s.normalize('NFD'))ACC[c]?L[L.length-1][1]=ACC[c]:L.push([c,null]);return L};
function trace(L,x,y,z,c){L.forEach(([ch,ac],k)=>{const f=FT[ch]||FT[' '];for(let r=0;r<7;r++){const b=parseInt(f.substr(r*2,2),16);for(let q=0;q<5;q++)if(b>>(4-q)&1)rect(x+(k*6+q)*z,y+r*z,z,z,c,1)}if(ac)for(const[a,b]of ac)rect(x+(k*6+a)*z,y+b*z,z,z,c,1)})}
/* un groupe = quelques mots ; chaque ligne prend toute la largeur ; un mot apparaît quand il est chanté */
function rangs(g,zm=4){const R=[];let r=null;for(const w of g){const n=lettres(nu(w.m)).length;if(r&&r.n+1+n<=8){r.w.push(w);r.n+=1+n}else R.push(r={w:[w],n})}for(const r of R){r.z=min(zm,floor(106/(r.n*6-1)));r.ac=r.w.some(w=>/[À-Ý]/.test(nu(w.m).replace(/Œ/,'')))}return R}
const haut=R=>R.reduce((s,r)=>s+r.z*(r.ac?9:7)+4,-4);
function textes(g,t,y,{bas=0,z=4}={}){const R=rangs(g,z),tap=der(coups,t)<.07?1:0;if(bas)y=188-haut(R);let k=0;for(const r of R){if(r.ac)y+=r.z*2;let x=round(54-(r.n*6-1)*r.z/2);for(const w of r.w){const L=lettres(nu(w.m)),u=t-w.a+.03;if(u>=0){const j=u<.05?3:u<.1?-1:0,vif=t<w.b+.12,X=x+(h2(k,floor(t*8),61)>.8?1:0),Y=y+j-tap;
    calque(()=>trace(L,X+1,Y+1,r.z,rouge+1));calque(()=>trace(L,X,Y,r.z,u<.06?blanc+5:vif?rouge+4:blanc+5))}x+=(L.length+1)*6*r.z;k++}y+=r.z*7+4}}
/* ---------- les plans faits pour le clip ---------- */
const disque=(cx,cy,r,f)=>{for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++)if(x*x+y*y<=r*r+r*.6){const c=f(x,y);if(c>=0)px(cx+x,cy+y,c)}};
const COEUR=[[0,9,5],[1,8,7],[2,7,9]];function coeur(cx,cy,s,c){for(let y=-14;y<=16;y++)for(let x=-17;x<=17;x++){const X=x/13,Y=-y/13+.2,v=(X*X+Y*Y-1)**3-X*X*Y*Y*Y;if(v<=0)rect(cx+round(x*s),cy+round(y*s),ceil(s),ceil(s),c+(x<-5&&y<-3?1:x>7?-1:0),0)}}
let DER=null; // le texte à glisser derrière le personnage
function telephone(t,u,g){FX.fill(0);for(let y=0;y<H;y++)for(let x=0;x<W;x++)px(x,y,bleu+(mod(x,18)===0?0:1));for(let i=0;i<14;i++){const x=mod(i*23+floor(t*24)*(2+i%3),150)-20;rect(x,12+i*13,10+i%4*5,1,bleu+2)}
  const co=der(coups,t),b=co<.12?1:0;if(u)coeur(54,66,2.5+b*.3,rouge+(b?3:2));DER&&DER();portrait(54,84+b,{yeux:u?'peur':mod(t,1.7)<.1?'ferme':'fatigue',ry:0,bouche:u?'petite':'neutre',sourcil:-1,sueur:u?t:-1});
  if(!u){const Y=window.TEL||160;calque(()=>{for(const z of[-1,1])rect(54+z*14-3,Y+14,6,14,peau+3);rect(41,Y+b,26,40,n_);rect(43,Y+2+b,22,36,car+1)});rect(44,Y+3+b,20,34,bleu+5,1);rect(46,Y+7+b,16,2,n_,1);const n=floor(t*6)%4;for(let i=0;i<3;i++)rect(48+i*5,Y+14+b-(n===i?1:0),2,2,rouge+3,1)}
  rendu((x,y)=>!u&&hypot(x-54,y-(window.TEL||160)-10)<62?1:y<90?0:0,0,0,0,floor(t*24))}
function stations(t,g){FX.fill(0);const s=floor(t*24)*5;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const X=x+s,a=mod(X+(floor(y/10)&1)*9,18)===0||y%10===0;px(x,y,vert+(a?1:h2(floor((X+(floor(y/10)&1)*9)/18),floor(y/10),7)>.85?3:2))}for(let i=0;i<3;i++){const x=mod(i*88-s*1,264)-60;rect(x,84,46,14,n_);rect(x+1,85,44,12,blanc+4);mot('STATION',x+3,88,n_)}
  DER&&DER();const b=der(coups,t)<.1?1:0;portrait(54,92+b,{yeux:'ferme',bouche:'neutre'});rect(0,0,3,H,n_);rect(105,0,3,H,n_);rendu((x,y)=>y<100?-1:0,0,0,0,floor(t*24))}
function nuit(t){FX.fill(0);rect(0,0,W,H,bleu+0);for(let i=0;i<40;i++)if(h2(i,floor(t*3),71)>.25)px(h2(i,1,72)*W,h2(i,2,72)*110,blanc+4,1);const b=der(coups,t)<.12?1:0,r=36+b;disque(54,74,r,(x,y)=>blanc+(x<-r*.4?5:x>r*.5?3:4));for(const[x,y,k]of[[-14,12,5],[12,-16,4],[18,14,6]])disque(54+x,74+y,k,()=>blanc+3);
  for(let i=0;i<9;i++){const w=14,h=34+round(h2(i,3,73)*46);rect(i*13-3,H-h-40,w,h+40,n_);for(let y=0;y<h;y+=6)for(let x=0;x<3;x++)if(h2(i*9+x,y,74)>.62)rect(i*13+x*4,H-h-36+y,2,3,bois+4,1)}DER&&DER();dos(54,112,{});rendu((x,y)=>0,0,0,0,floor(t*24))}
function double(t){const q=floor(t*15)/15,ph=q*11.5,s=round(q*150),m=window.SOL||141;FX.fill(0);rect(0,0,W,H,car+2);for(let x=0;x<W;x++){const v=mod(x+s,54);rect(x,0,1,m,v<2?n_:car+(v<4?3:2));if(v>8&&v<48)rect(x,62,1,34,bleu+(v<10?0:1))}rect(0,m-14,W,14,car+1);rect(0,m-15,W,1,n_);
  coureur3(50,m-1,ph);const c=C.slice(),v=V.slice(),dr=q-.13;
  // sous le sol : le même, à l'envers, pâle, un temps de retard
  rect(0,m,W,H-m,bleu+1);const S=C.slice();C.fill(255);V.fill(0);VIS=0;coureur3(50,m-1,dr*11.5);const L=C.slice(),LV=V.slice();C.set(S);V.set(v);for(let y=0;y<m;y++)for(let x=0;x<W;x++){const k=y*W+x,j=2*m-1-y;if(j<H){const o=round(sin(j*.5+t*9)*1.2),x2=clamp(x+o,0,W-1),i=j*W+x2;if(L[k]!==255){const r=L[k]-L[k]%6,q2=L[k]%6;C[i]=r===peau?mort+q2:r===ora?rouge+max(0,q2-1):L[k];V[i]=0;FX[i]=0}}}
  for(let x=0;x<W;x++)px(x,m,(x+s)%9<5?blanc+5:bleu+4,1);rendu((x,y)=>0,0,0,0,floor(t*24))}
