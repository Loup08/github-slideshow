/* CHAQUE LUNDI : animation de 24 s, calée sur 130 bpm. Un squelette au bonnet rouge arrête, replonge, et recommence.
   Tout est dessiné ici ; seuls le moteur (../reflet/pixel.js), le rendu sale (sale.js) et la typo (outils-clip.js) sont communs. */
const BT=60/130,b_=n=>n*BT,F12=t=>floor(t*12)/12,OS=blanc,HOOD=chev;let TK=0,TXT=null;DIT.length=0;
const TITRE=[{m:"J'AI",a:7.52,b:7.76},{m:'RECHUTÉ',a:7.77,b:8.68},{m:'HIER',a:8.69,b:9.6}];
const fond=c=>{FX.fill(0);rect(0,0,W,H,c)},net=f=>{VIS=1;f();VIS=0},ovale=(cx,cy,rx,ry,c,e)=>{for(let y=-ceil(ry);y<=ry;y++)for(let x=-ceil(rx);x<=rx;x++)if(x*x/(rx*rx+.4)+y*y/(ry*ry+.4)<=1){const k=typeof c==='function'?c(x,y):c;if(k>=0)px(cx+x,cy+y,k,e)}};
const bat=(d=.1)=>der(coups,TK)<d?1:0,gribou=(x,y)=>h2(x,y,900);
/* ---------- le crâne, en grand ---------- */
function crane(cx,y,{ouvre=0,rx=0,ry=0,pupille=blanc+5,bonnet=1,clope=0,braise=0,lunettes=0}={}){net(()=>{
  const J=round(ouvre);calque(()=>{forme(cx,y+44+J,[[0,14],[5,14],[9,11],[13,8]],(x,yy,w)=>OS+(x<-w+4?5:x>w*.4?2:yy>9?3:4));for(let x=-9;x<=9;x++)for(let k=0;k<4;k++)px(cx+x,y+44+J+k,mod(x+9,4)===3?n_:OS+(k?5:4))});
  if(J>2)rect(cx-10,y+46,21,J-2,n_);
  calque(()=>forme(cx,y,[[0,8],[2,13],[5,17],[10,21],[18,23],[26,22],[31,20],[35,17],[39,13],[45,12]],(x,yy,w)=>OS+(x<-w+5&&yy<34?5:x>w-5?2:x>w*.45||yy>40?3:4)));
  for(const s of[-1,1]){ovale(cx+s*10,y+25,7,7,n_);rect(cx+s*10-3,y+17,6,1,OS+2);if(pupille>=0)rect(cx+s*10-1+rx,y+24+ry,3,3,pupille,1);line(cx+s*17,y+34,cx+s*12,y+38,OS+2)}
  poly([[cx,y+31],[cx+4,y+37],[cx-4,y+37]],n_);px(cx,y+37,OS+3);rect(cx-10,y+41,21,1,n_);for(let x=-10;x<=10;x++)for(let k=0;k<4;k++)px(cx+x,y+42+k,mod(x+10,4)===3?n_:OS+(k<3?5:3));
  line(cx+9,y+13,cx+13,y+17,OS+1);line(cx+13,y+17,cx+11,y+19,OS+1);
  if(lunettes)for(const s of[-1,1])calque(()=>{ovale(cx+s*10,y+25,9,8,car+3);ovale(cx+s*10,y+25,7,6,(x,yy)=>vert+(x+yy<-3?5:3),1)});
  if(bonnet){calque(()=>forme(cx,y-7,[[0,6],[2,12],[5,17],[9,21],[14,23],[17,24]],(x,yy,w)=>rouge+(mod(x+40,5)===0?1:x<-w+6?4:x>w-7?2:3)));calque(()=>forme(cx,y+9,[[0,24],[1,25],[6,25],[7,24]],(x,yy,w)=>rouge+(mod(x+40,4)===0?1:x<-w+7?4:x>w-8?2:3)))}
  if(clope){const X=cx+5,Y=y+44+J;calque(()=>{line(X,Y,X+16,Y+4,OS+5,0,3);line(X,Y+1,X+16,Y+5,OS+4,0,3);line(X,Y,X+5,Y+1,bois+4,0,3)});rect(X+17,Y+4,3,3,braise?bois+5:rouge+3,1);if(braise>1)rect(X+16,Y+3,5,5,rouge+4,1),rect(X+17,Y+4,3,3,bois+5,1)}})}
function buste(cx,y){calque(()=>{forme(cx,y,[[0,18],[5,26],[12,38],[22,46],[90,50]],(x,yy,w)=>HOOD+(x<-w+4?4:x>w*.5?2:3));for(const s of[-1,1]){rect(cx+s*7,y+8,1,20,OS+3);line(cx+s*18,y+2,cx+s*8,y+14,HOOD+1)}});calque(()=>rect(cx-5,y-6,11,10,OS+2),{nu:1})}
/* ---------- le squelette, en petit ---------- */
function petitCrane(cx,y,{baisse=0,rx=0,clope=0,cri=0,oeil=blanc+5,profil=0}={}){y+=baisse;net(()=>{calque(()=>{forme(cx,y,[[0,5],[2,8],[5,9],[11,9],[13,7],[16,6],[18+cri*3,5]],(x,yy,w)=>OS+(x<-w+3?5:x>w-3?3:4))});
  const E=profil?[[4,1]]:[[-4,0],[4,0]];for(const[ex]of E){rect(cx+ex-2+rx,y+7,5,5,n_);if(oeil>=0)rect(cx+ex+rx,y+9,2,2,oeil,1)}rect(cx+(profil?8:0),y+12,1,2,n_);for(let x=-4;x<=4;x++)px(cx+x+(profil?3:0),y+15,x&1?n_:OS+5);if(cri)rect(cx-3+(profil?4:0),y+16,7,3,n_);
  calque(()=>forme(cx,y-4,[[0,3],[2,7],[5,9],[7,10],[10,10]],(x,yy,w)=>rouge+(yy>7&&mod(x+30,3)===0?1:x<-w+4?4:x>w-4?2:3)));if(clope){rect(cx+5,y+15,6,2,OS+5);rect(cx+11,y+15,2,2,rouge+4,1)}})}
const bras=(P,s=0)=>{calque(()=>{for(let i=0;i+1<P.length;i++)line(P[i][0]-2,P[i][1],P[i+1][0]-2,P[i+1][1],HOOD+(s?2:4),0,5)});const h=P[P.length-1];net(()=>calque(()=>{rect(h[0]-2,h[1]-2,5,4,OS+4);for(let i=0;i<3;i++)rect(h[0]-2+i*2,h[1]+2,1,3,OS+5)}))};
function corps(cx,y,h=30){calque(()=>{forme(cx,y,[[0,8],[4,12],[8,14],[h,13]],(x,yy,w)=>HOOD+(x<-w+3?4:x>w*.5?2:3));rect(cx-8,y+h-10,17,1,HOOD+1);for(const s of[-1,1])rect(cx+s*3,y+4,1,8,OS+3)})}
const jambes=(cx,y,L)=>{for(const[a,b,c]of L){calque(()=>{line(cx+a[0]-3,y+a[1],cx+b[0]-3,y+b[1],bleu+3,0,6);line(cx+b[0]-2,y+b[1],cx+c[0]-2,y+c[1],bleu+2,0,5)});calque(()=>{rect(cx+c[0]-4,y+c[1],9,4,rouge+2);rect(cx+c[0]-4,y+c[1]+3,9,1,OS+4)})}};
function debout(cx,y,o={}){jambes(cx,y+46,[[[-5,0],[-5,14],[-6,28]],[[5,0],[5,14],[6,28]]]);corps(cx,y+17);if(!o.sansbras){bras(o.g||[[cx-12,y+24],[cx-16,y+36],[cx-14,y+46]]);bras(o.d||[[cx+12,y+24],[cx+16,y+36],[cx+14,y+46]],1)}petitCrane(cx,y,o)}
/* profil, qui court */
function coureur(x,y,ph,o={}){const b=round(abs(sin(ph))*3),hy=y-26-b,J=(p,c)=>{const f=[x+sin(p)*15,hy+22-max(0,cos(p))*11],l=13,dx=f[0]-x,dy=f[1]-hy,d=min(25.5,hypot(dx,dy)),a=Math.atan2(dy,dx),k=Math.acos(clamp(d/26,-1,1)),m=[x+cos(a-k)*l,hy+sin(a-k)*l];calque(()=>{line(x-3,hy,m[0]-3,m[1],c,0,6);line(m[0]-2,m[1],f[0]-2,f[1],c,0,5)});calque(()=>{rect(f[0]-3,f[1],9,3,rouge+2);rect(f[0]-3,f[1]+3,9,1,OS+4)})},B=(p,s)=>{const a=sin(p)*9;bras([[x+3,hy-20],[x+3+a,hy-10],[x+11+a,hy-14-max(0,a)*.4]],s)};J(ph+PI,bleu+2);B(ph,1);J(ph,bleu+3);calque(()=>poly([[x-5,hy-25],[x+7,hy-25],[x+8,hy-10],[x+6,hy+4],[x-7,hy+4],[x-8,hy-12]],HOOD+3));calque(()=>poly([[x-9,hy-26],[x+3,hy-26],[x-1,hy-18],[x-10,hy-19]],HOOD+4));B(ph+PI,0);petitCrane(x+5,hy-45,{profil:1,cri:o.cri})}
/* ---------- fumée, bouteille, clope ---------- */
function volute(x,y,t,n=10,h=70,a=6){for(let i=0;i<n;i++){const u=mod(t*.45+i/n,1),r=1+u*4;ovale(x+sin(u*7+i*.6+t*2)*a*u,y-u*h,r,r*.8,blanc+(u<.5?3:2))}}
function bouteille(x,y,s=1,c=bois,plein=.7){calque(()=>{rect(x-2*s,y,4*s,8*s,c+2);rect(x-3*s,y-2*s,6*s,3*s,rouge+3);forme(x,y+8*s,[[0,2*s],[4*s,6*s],[24*s,6*s]],(X,Y,w)=>Y<24*s*(1-plein)?c+1:X<-w+2*s?c+4:X>w-2*s?c+2:c+3)});rect(x-5*s,y+17*s,10*s,8*s,OS+4);rect(x-2*s,y+19*s,4*s,3*s,n_)}
/* le monstre de fumée : un crâne géant ; k : 0..1, à quel point il est formé */
function monstre(cx,cy,k,t,ouvre=0){const q=floor(t*10),R=34*k;for(let y=-R*1.35;y<=R*1.6;y++)for(let x=-R*1.35;x<=R*1.35;x++){const X=x/R,Y=y/R,n=(lis(x*.16+q*.7,y*.16+q*1.1,33)-.5)*.5,d=Y<.35?hypot(X*.95,Y):hypot(X*1.35,(Y-.35)*.95+.35*.6);if(d+n*.7<1){const e=hypot((abs(X)-.42)*1.05,Y+.02);if(e<.27)continue;if(Y>.24&&Y<.46&&abs(X)<(Y-.22)*.5)continue;if(Y>.62&&Y<.62+.08+ouvre*.35&&abs(X)<.52&&mod(floor(x),max(3,round(R*.16)))!==0)continue;px(cx+x,cy+y,blanc+(X<-.45?4:X>.4||n>.12?2:3))}}if(k>.35)for(const s of[-1,1])rect(cx+s*.42*R-2*k,cy-2*k,ceil(4*k),ceil(4*k),rouge+4,1)}
const lampe=(cx,cy,r,c=2,b=-2)=>(x,y)=>{const d=hypot(x-cx,(y-cy)*.9);return d<r*.5?c:d<r?c-1:d<r*1.6?0:b};
/* ---------- 1. la chambre ---------- */
function chambre(t){fond(bleu+2);const q=F12(t),r=round(sin(q*2.6)*3);for(let x=0;x<W;x+=12)rect(x,0,1,128,bleu+1);for(const[x,y,w,h]of[[12,16,9,14],[88,70,12,9],[4,88,10,12]])for(let j=0;j<h;j++)rect(x+(gribou(j,x)>.5?1:0),y+j,w-(gribou(x,j)>.5?2:0),1,bleu+1);
  // fenêtre et ville
  rect(66,24,36,46,n_);rect(68,26,32,42,bleu+1);ovale(90,34,4,4,bois+5,1);for(let i=0;i<5;i++){const h=round(14+gribou(i,1)*18);rect(68+i*7,68-h,6,h,n_);for(let k=0;k<h-3;k+=4)if(gribou(i,k+floor(q))>.3)rect(69+i*7+(k&4?2:0),70-h+k,2,2,i===2?rouge+3:bois+4,1)}for(let y=28;y<68;y+=5)rect(68,y,32,1,car+1);rect(83,26,2,42,n_);
  // calendrier et réveil
  calque(()=>{rect(16,40,28,34,OS+4);rect(16,40,28,7,rouge+3)});for(let i=0;i<12;i++){const x=19+i%4*6,y=50+floor(i/4)*7;rect(x,y,4,4,OS+3);if(i<7){line(x,y,x+3,y+3,rouge+3);line(x+3,y,x,y+3,rouge+3)}}
  // sol, lit, bouteilles
  rect(0,128,W,64,bois+1);for(let y=134;y<H;y+=9)rect(0,y,W,1,n_);rect(0,127,W,1,n_);calque(()=>{rect(0,112,W,26,blanc+3);rect(0,112,W,4,blanc+4);rect(4,106,30,9,blanc+4);rect(0,138,W,8,bois+2)});for(const x of[24,60,88])line(x,117,x-4,136,blanc+2);
  bouteille(94,152,1,vert,.2);bouteille(80,160,1,bois,.1);for(const[x,y]of[[14,176],[30,184],[70,180]]){rect(x,y,7,2,OS+4);rect(x,y,2,2,bois+4)}
  // lui, assis au bord du lit, la tête basse
  jambes(48,126,[[[-6,0],[-11,8],[-10,36]],[[6,0],[11,8],[10,36]]]);corps(48,88,36);bras([[35,96],[32,110],[42,122]]);bras([[61,96],[64,110],[54,122]],1);petitCrane(48,70+(floor(t*2)&1),{baisse:5,oeil:-1});
  line(54,0,54+r,14,n_);calque(()=>{rect(51+r,14,7,4,blanc+2)});ovale(54+r,21,4,4,bois+5,1);
  rendu(lampe(52+r*2,70,66,2,-2),0,0,0,floor(t*24))}
/* ---------- 2. il écrase la clope ---------- */
function grandeMain(x,y){calque(()=>{poly([[x+18,y-28],[x+30,y-16],[x+90,y-84],[x+70,y-100]],HOOD+3);poly([[x+17,y-29],[x+21,y-25],[x+76,y-90],[x+70,y-100]],HOOD+4)});net(()=>{calque(()=>poly([[x+8,y-20],[x+20,y-30],[x+30,y-18],[x+18,y-8]],OS+3));for(const[a,b,c,d,e,f]of[[10,-19,-2,-16,-3,-5],[13,-13,4,-9,2,-1],[17,-9,11,-3,7,3],[14,-23,3,-26,-5,-14]])calque(()=>{line(x+a,y+b,x+c,y+d,OS+4,0,4);line(x+c,y+d,x+e,y+f,OS+5,0,3);rect(x+c,y+d,4,4,OS+3)})})}
function cendrier(t){const c=t>3.12,y=c?112:round(mix(76,104,IO(at(t,2.45,.6))));fond(bois+1);for(let i=0;i<9;i++)rect(0,i*22,W,1,n_);for(let i=0;i<40;i++)rect(gribou(i,3)*W,gribou(i,4)*H,6+gribou(i,5)*14,1,bois+(i&1?2:0));
  calque(()=>ovale(54,132,42,24,(x,yy)=>car+(yy<-8?4:3)));ovale(54,128,34,16,car+1);ovale(54,131,31,13,(x,yy)=>gribou(x,yy)>.8?blanc+3:blanc+2);for(const[x,yy,s]of[[34,126,1],[72,134,-1],[40,138,1],[64,124,1]])calque(()=>{line(x,yy,x+9*s,yy+4,OS+4,0,3);line(x,yy,x+3*s,yy+1,bois+4,0,3)});
  const X=52;calque(()=>{line(X+2,y-2,X-(c?3:1),y+(c?11:17),OS+5,0,4)});if(!c)rect(X-1,y+16,4,4,rouge+4,1);grandeMain(X+2,y-2);if(c&&t<3.6)for(let i=0;i<14;i++){const a=i*.45,u=(t-3.12)*70;rect(X+cos(a)*u,y+12-abs(sin(a))*u*.7,2,2,i&1?bois+5:rouge+4,1)}
  if(t>3.3)volute(X-2,120,t,9,90,10);rendu(c?lampe(54,120,80,1,-2):lampe(54,125,56,2,-2),0,0,0,floor(t*24))}
/* ---------- 3. il vide la bouteille ---------- */
function evier(t){const u=at(t,3.89,.2),q=floor(t*24);fond(car+2);for(let y=0;y<90;y+=14){rect(0,y,W,1,car+1);for(let x=(y/14&1)*10;x<W;x+=20)rect(x,y,1,14,car+1)}calque(()=>{poly([[2,96],[106,96],[94,176],[14,176]],blanc+3)});rect(2,94,104,5,blanc+5);poly([[12,102],[96,102],[86,170],[22,170]],blanc+2);ovale(54,154,15,7,n_);
  const X=50;for(let y=62;y<154;y++){const w=u*(3+sin(y*.3-q)*1.2);for(let x=-w;x<=w;x++)px(X+x+sin(y*.12+q*.4)*1.3,y,bois+(x<-1?5:4))}for(let i=0;i<12;i++){const a=i*.52+q*.25,r=6+i%4*4;rect(X+4+cos(a)*r*1.5,154+sin(a)*r*.6,3,1,bois+(i&1?5:4))}
  calque(()=>{poly([[47,60],[55,64],[62,50],[53,45]],vert+3);poly([[52,46],[64,52],[74,42],[98,4],[72,-10],[52,30]],vert+2);poly([[53,44],[57,46],[76,-6],[72,-10],[52,30]],vert+4)});poly([[60,28],[78,38],[88,22],[70,12]],OS+4);net(()=>{calque(()=>{for(let i=0;i<4;i++)line(64+i*5,46-i*8,84+i*4,54-i*8,OS+4,0,4)})});calque(()=>poly([[84,58],[96,28],[112,30],[112,70]],HOOD+3));rendu(lampe(54,90,90,1,-1),0,0,0,q)}
/* ---------- 4. les semaines ---------- */
function calendrier(t){const u=(t-4.62)/(BT/2),n=floor(u),f=u-n;fond(car+1);for(let y=0;y<H;y+=16)rect(0,y,W,1,car+0);const page=(dy,rot,k)=>calque(()=>{for(let y=0;y<132;y++){const o=round(rot*(y/132)*(y/132)*30);rect(8+o,26+y+dy,92,1,y<24?rouge+3:OS+4)}if(rot<.2){for(let i=0;i<4;i++)ovale(20+i*23,26+dy,2,3,n_)}},{});
  page(0,0);const J=['LUN','MAR','MER','JEU','VEN','SAM','DIM'],lun=['LUNDI','LUNDI','LUNDI','LUNDI'];mot('LUNDI',26,33,OS+5,2);for(let i=0;i<20;i++){const x=14+i%5*17,y=58+floor(i/5)*24;rect(x,y,13,18,OS+3);rect(x,y,13,1,OS+2);if(i<=n*4){for(let k=0;k<2;k++){line(x+1,y+3+k,x+11,y+14+k,rouge+3);line(x+11,y+3+k,x+1,y+14+k,rouge+3)}}}
  for(let k=0;k<4;k++){const v=u-k;if(v<0||v>3)continue;const X=round(v*v*9*(k&1?1:-1)),Y=round(v*46+v*v*18);calque(()=>{poly([[14+X,40+Y],[96+X,34+Y+v*8],[92+X-v*8,120+Y],[8+X,126+Y-v*6]],OS+3);poly([[14+X,40+Y],[96+X,34+Y+v*8],[95+X,46+Y+v*8],[13+X,54+Y]],rouge+2)})}
  rendu(lampe(54,70,100,1,-1),0,f<.2?1:0,0,floor(t*24))}
/* ---------- 5. la fumée l'appelle ---------- */
function appel(t){const u=at(t,b_(12.9)-.12,.95),k=floor(IO(u)*12)/12;fond(bleu+1);for(let x=0;x<W;x+=12)rect(x,0,1,W,bleu+0);rect(0,150,W,42,bois+1);rect(0,149,W,1,n_);calque(()=>ovale(78,160,17,8,car+3));ovale(78,158,13,5,n_);rect(76,156,3,2,rouge+4,1);
  for(let i=0;i<22;i++){const v=i/22;if(v>k*1.3)break;ovale(78-v*v*20+sin(v*8+t*4)*5*(1-v*.4),154-v*70,2+v*6,2+v*5,blanc+(v<.4?2:3))}if(k>.2)monstre(56,62,k*.86,t,.2);
  corps(24,142,50);petitCrane(24,122+(floor(t*6)&1),{rx:2,oeil:rouge+4});rendu((x,y)=>hypot(x-60,y-64)<62?1:y>120&&x>50?0:-1,0,0,0,floor(t*24))}
/* ---------- 6. le briquet ---------- */
function briquet(t){const feu=t>7.74&&t<9.15,b=t>8.62,noir=t>9.15,q=floor(t*14);fond(bleu+1);buste(54,152);crane(54,96,{pupille:feu?blanc+5:rouge+4,rx:feu?3:0,ry:feu?2:0,clope:1,braise:noir?2:b?2:0});
  if(!noir){calque(()=>{rect(84,164,11,20,rouge+3);rect(84,164,3,20,rouge+4);rect(84,159,11,5,blanc+3)});net(()=>calque(()=>{for(let i=0;i<4;i++)rect(78,168+i*5,14-i,4,OS+4);line(96,186,92,166,OS+4,0,5)}));if(feu){const h=11+q%3*2,dx=q&1;for(let y=0;y<h;y++){const w=round(sin((y/h)**.7*PI)*4);for(let x=-w;x<=w;x++)px(89+x-(y>h*.6?dx:0),158-y,y<h*.3?bleu+4:abs(x)<w-1?bois+5:ora+3,1)}}else if(t>7.5&&q%3===0)for(let i=0;i<5;i++)rect(86+gribou(i,q)*12,150+gribou(q,i)*8,1,1,bois+5,1)}
  if(b)volute(82,140,t,8,96,9);const k=noir?at(t,9.15,.5):0;rendu(noir?(x,y)=>hypot(x-78,y-146)<6+k*22?0:-5:feu?lampe(84,150,54,2,-2):(x,y)=>-3,0,0,0,floor(t*24))}
/* ---------- 7. le drop : le monstre ---------- */
function drop(t,u){fond(bleu+0);for(let i=0;i<16;i++){const a=i/16*2*PI+floor(t*8)*.1;poly([[54,70],[54+cos(a)*170,70+sin(a)*170],[54+cos(a+.17)*170,70+sin(a+.17)*170]],rouge+1)}
  const k=.7+min(1,u*5)*.7+bat(.12)*.08;for(let i=0;i<16;i++){const v=i/16;ovale(54+sin(v*9-t*6)*7*(1-v)+(1-v)*8,154-v*42,3+v*13,3+v*6,blanc+(v<.5?3:2))}monstre(54,62,k,t,bat(.16)?1:.3);
  for(let y=176;y<H;y++)rect(0,y,W,1,n_);debout(54,108,{cri:1,oeil:rouge+4,g:[[42,132],[30,126],[24,114]],d:[[66,132],[78,126],[84,114]],clope:0});rendu((x,y)=>y>150?-1:0,0,0,0,floor(t*24))}
/* ---------- 8. dans la bouteille ---------- */
function dedansB(t,u){const lv=mix(150,64,floor(IO(at(u,0,1.7))*16)/16),q=F12(t);fond(rouge+0);for(let i=0;i<10;i++)rect(0,i*20+mod(floor(t*30),20),W,2,rouge+1);
  calque(()=>{rect(40,-4,28,34,vert+1);forme(54,28,[[0,14],[14,34],[24,44],[162,44]],vert+1)});CL=[12,0,96,H];for(let y=ceil(lv-3);y<H-6;y++)for(let x=12;x<96;x++){const s=lv+sin(x*.18+t*7)*2.5;if(y>s&&C[y*W+x]!==rouge&&C[y*W+x]!==rouge+1)px(x,y,bois+(y<s+2?5:gribou(x>>3,y>>3)>.6?2:3))}CL=null;
  for(let i=0;i<14;i++){const v=mod(t*.8+i*.37,1),y=184-v*120;if(y>lv+4)ovale(20+gribou(i,8)*68,y,1+i%3,1+i%3,bois+5)}
  const h=(floor(t*7)&1)*5,cy=round(max(72,lv-8)+sin(q*5)*2);jambes(54,cy+46,[[[-5,0],[-9,12],[-6+h,26]],[[5,0],[9,12],[6-h,26]]]);corps(54,cy+17);bras([[42,cy+24],[28,cy+20],[24,cy+6+h]]);bras([[66,cy+24],[80,cy+20],[84,cy+11-h]],1);petitCrane(54,cy,{cri:1,oeil:blanc+5});
  for(let y=max(74,ceil(lv+5));y<184;y+=1)for(let x=14;x<94;x++)if((x+y*2)%5===0)px(x,y,bois+3);for(const[x,y,l]of[[16,70,90],[20,64,60],[43,2,26]])rect(x,y,2,l,vert+5);line(90,80,90,170,vert+3);rendu((x,y)=>0,0,0,0,floor(t*24))}
/* ---------- 9. contre la montre ---------- */
function horloge(t,u){fond(bleu+1);for(let i=0;i<30;i++){const a=i*2.4,r=mod(i*13+t*150,130);rect(54+cos(a)*r,86+sin(a)*r,2,2,bleu+3)}calque(()=>ovale(54,86,50,50,(x,y)=>x*x+y*y>46*46?bois+(x+y<0?4:2):OS+(x+y<-20?5:4)));for(let i=0;i<12;i++){const a=i*PI/6;line(54+cos(a)*(i%3?41:36),86+sin(a)*(i%3?41:36),54+cos(a)*44,86+sin(a)*44,n_,0,i%3?1:3)}
  const A=floor(t*18)/18*7,a2=.6+sin(floor(t*12)/12*4)*.9;poly([[54+cos(A)*4,86+sin(A)*4-3],[54+cos(A)*38,86+sin(A)*38],[54-cos(A)*4,86+3]],rouge+3);const tx=54+sin(a2)*20,ty=86+cos(a2)*18;calque(()=>{line(54,84,tx,ty,OS+5,0,5);line(54,85,tx,ty+1,OS+4,0,5)});rect(tx,ty,5,5,rouge+4,1);calque(()=>ovale(54,86,5,5,rouge+3));
  const X=round(tx+2),Y=round(ty+16),s=round(sin(t*9)*3);jambes(X,Y+44,[[[-5,0],[-8+s,12],[-10+s*2,24]],[[5,0],[4+s,12],[3+s*2,24]]]);corps(X,Y+17,28);bras([[X-11,Y+24],[X-14,Y+8],[X-4,Y-13]]);bras([[X+11,Y+24],[X+15,Y+8],[X+5,Y-13]],1);petitCrane(X,Y,{cri:1});volute(tx+2,ty,t,6,60,7);rendu(lampe(54,86,90,1,-1),0,0,0,floor(t*24))}
/* ---------- 10. la chute ---------- */
function tourne(f,cx,cy,a){const S=[C,FX,V];C=new Uint8Array(N).fill(255);FX=new Uint8Array(N);V=new Uint8Array(N);f();const[c,e,v]=[C,FX,V];[C,FX,V]=S;const ca=cos(a),sa=sin(a);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const X=round(cx+(x-cx)*ca+(y-cy)*sa),Y=round(cy-(x-cx)*sa+(y-cy)*ca);if(X<0||Y<0||X>=W||Y>=H)continue;const i=Y*W+X;if(c[i]!==255){const j=y*W+x;C[j]=c[i];FX[j]=e[i];V[j]=v[i]}}}
function chuteL(t,u){fond(n_);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const d=hypot(x-54,(y-190)*.6);px(x,y,d<40?rouge+3:d<62?rouge+2:d<90?rouge+1:bleu+1)}for(let i=0;i<22;i++){const x=gribou(i,11)*W,y=mod(gribou(i,12)*260-t*(300+i%4*60),260)-40;rect(x,y,1,26,bleu+3)}
  for(let i=0;i<7;i++){const x=8+i*15+(i&1?4:0),y=round(mod(i*77-t*(120+i%3*45),270)-50),a=t*(i&1?3:-2.4)+i;if(i%3===0)tourne(()=>bouteille(x,y-14,1,i&1?vert:bois,.4),x,y,floor(a*4)/4);else if(i%3===1)tourne(()=>calque(()=>{rect(x-10,y-2,20,4,OS+5);rect(x-10,y-2,6,4,bois+4);rect(x+10,y-2,2,4,rouge+4,1)}),x,y,floor(a*4)/4);else tourne(()=>calque(()=>{rect(x-7,y-9,15,18,OS+4);rect(x-7,y-9,15,5,rouge+3);line(x-3,y,x+4,y+6,rouge+3);line(x+4,y,x-3,y+6,rouge+3)}),x,y,floor(a*4)/4)}
  const s=round(sin(floor(t*12)*1.4)*4);tourne(()=>{jambes(54,102,[[[-5,0],[-14,8+s],[-12,24]],[[5,0],[15,6-s],[20,20]]]);corps(54,73);bras([[42,80],[30,70+s],[22,56]]);bras([[66,80],[79,72-s],[88,58]],1);petitCrane(54,56,{cri:1})},54,92,floor(u*7)/7*2.6-.5);rendu(()=>0,0,0,0,floor(t*24))}
/* ---------- 11. les affiches ---------- */
function affiches(t,u){fond(rouge+1);for(let y=0;y<H;y+=8){rect(0,y,W,1,n_);for(let x=(y/8&1)*8;x<W;x+=16)rect(x,y,1,8,n_)}const A=[[4,8,1],[58,20,1],[8,84,1],[56,98,1]];const affiche=(x,y,w,h)=>calque(()=>{rect(x,y,w,h,OS+4);rect(x,y+h-3,w,3,OS+3);for(const[a,b]of[[x+2,y+1],[x+w-5,y+1]])rect(a,b,4,2,bois+4)});
  A.forEach(([x,y],i)=>{if(u<i*BT/2)return;const k=u-i*BT/2<.06?2:0;affiche(x+k,y-k,46,66);petitCrane(x+23+k,y+15-k,{oeil:-1});mot('PERDU',x+9+k,y+44-k,rouge+3);rect(x+6+k,y+55-k,34,1,OS+2);rect(x+6+k,y+58-k,26,1,OS+2)});
  if(u>BT*2){const k=u-BT*2<.07?3:0;affiche(8+k,14-k,92,164);crane(54+k,38-k,{pupille:rouge+4,ouvre:bat(.14)?7:1});trace(lettres('PERDU'),12+k,128-k,3,rouge+3)}rendu(lampe(54,70,110,1,-1),0,0,0,floor(t*24))}
/* ---------- 12. la roue ---------- */
function roue(t,u){const v=floor(t*24)/24*8;fond(car+1);for(let i=0;i<12;i++)rect(0,i*17,W,1,car+0);rect(0,168,W,24,bois+1);for(let i=0;i<60;i++)rect(gribou(i,21)*W,166+gribou(i,22)*24,5,1,bois+(i%3?3:4));calque(()=>{line(54,92,20,172,blanc+2,0,4);line(54,92,86,172,blanc+2,0,4)});
  for(let i=0;i<20;i++){const a=v+i*PI/10;line(54+cos(a)*42,92+sin(a)*42*1.24,54+cos(a)*51,92+sin(a)*51*1.24,blanc+4,0,2)}for(let a=0;a<420;a++)for(const[r,c]of[[51,n_],[50,blanc+4],[49,blanc+3],[42,n_],[41,blanc+3]])px(54+cos(a/420*2*PI)*r,92+sin(a/420*2*PI)*r*1.24,c);
  coureur(52,141,floor(t*15)/15*13,{cri:1});
  // ce qu'il poursuit pend devant lui
  const y=74+round(sin(t*8)*3);line(82,60,82,y,OS+4);calque(()=>{rect(80,y,5,17,OS+5);rect(80,y,5,5,bois+4)});rect(80,y+16,5,3,rouge+4,1);for(let i=0;i<5;i++){const x=mod(i*31-t*260,150)-20;rect(x,176+i*3,14,1,bois+4)}rendu(lampe(54,92,100,1,-1),0,floor(t*12)&1,0,floor(t*24))}
/* ---------- 13. le labo ---------- */
function labo(t,u){const boum=u>1.12,q=floor(t*12);fond(vert+1);for(let y=0;y<124;y+=13){rect(0,y,W,1,vert+0);for(let x=(y/13&1)*9;x<W;x+=18)rect(x,y,1,13,vert+0)}rect(4,26,100,3,bois+3);for(const[x,c]of[[10,rouge],[26,bois],[78,bleu],[92,rouge]])calque(()=>{rect(x,12,8,14,c+3);rect(x,12,2,14,c+5);rect(x+2,8,4,4,OS+3)});
  corps(54,110,30);buste(54,112);crane(54,52+(q&1),{lunettes:1,ouvre:boum?9:q&2?3:0});rect(0,146,W,46,bois+2);rect(0,146,W,3,bois+4);rect(0,145,W,1,n_);
  const fiole=(x,y,r,c,n)=>{calque(()=>{rect(x-3,y-r-14,7,16,car+4);ovale(x,y,r,r,car+4)});ovale(x,y+1,r-2,r-3,(X,Y)=>Y>-n+sin(X*.6+t*9)?c+(X<-r*.4?5:4):car+2,1);for(let i=0;i<4;i++){const v=mod(t*1.6+i*.27,1);ovale(x+(i-1.5)*3,y+r*.6-v*r*1.8,1,1,c+5,1)}for(let i=0;i<5;i++){const v=mod(t*.9+i*.2,1);ovale(x+sin(v*8+i)*4,y-r-16-v*34,1+v*4,1+v*3,vert+3)}};fiole(20,162,14,vert,3);fiole(88,160,16,vert,6);fiole(56,170,11,rouge,3);
  if(boum){const v=at(u,1.12,.5);for(let i=0;i<34;i++){const a=gribou(i,31)*6.3,d=.35+gribou(i,32)*.8,z=(9+gribou(i,33)*9)*min(1,v*3+.3);ovale(54+cos(a)*d*v*58,146-v*22+sin(a)*d*v*26,z,z*.85,(x,y)=>vert+(x+y<-z*.5?5:x+y>z*.7?2:i&1?4:3))}for(let i=0;i<12;i++){const a=-gribou(i,34)*3.1,d=v*90*(.5+gribou(i,35));rect(54+cos(a)*d,140+sin(a)*d+v*v*30,3,2,car+5,1)}}rendu(lampe(54,150,96,1,-1),0,0,0,floor(t*24))}
/* ---------- 14. dans son œil, il y a la chambre ---------- */
function oeil(t,u,k){const s=Math.exp(k*k*(3-2*k)*Math.log(18)),ex=64,ey=85,S=[C,FX,V],lum0=rendu;let lum=null;const prends=f=>{C=new Uint8Array(N);FX=new Uint8Array(N);V=new Uint8Array(N);rendu=l=>{lum=l};f();const r=[C,FX,V,lum];return r};
  const A=prends(()=>{fond(rouge+1);for(let i=0;i<14;i++){const a=i/14*2*PI+floor(t*8)*.1;poly([[54,84],[54+cos(a)*170,84+sin(a)*170],[54+cos(a+.2)*170,84+sin(a+.2)*170]],n_)}buste(54,116);crane(54,60,{pupille:-1,ouvre:bat(.14)?8:0,clope:1,braise:1})}),B=prends(()=>chambre(t-DK));[C,FX,V]=S;rendu=lum0;const cx=mix(ex,54,k*k),cy=mix(ey,96,k*k),z=min(1,s/18),M=new Uint8Array(N);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const X=ex+(x-cx)/s,Y=ey+(y-cy)/s,dans=((X-ex)/7.3)**2+((Y-ey)/7.3)**2<1,i=y*W+x;const src=dans?B:A,xx=dans?round(54+(x-cx)/z):round(X),yy=dans?round(96+(y-cy)/z):round(Y);M[i]=dans?1:0;if(xx<0||yy<0||xx>=W||yy>=H){C[i]=n_;FX[i]=0;V[i]=0;continue}const j=yy*W+xx;C[i]=src[0][j];FX[i]=src[1][j];V[i]=src[2][j]}
  const lb=B[3];rendu((x,y)=>M[y*W+x]?lb(round(54+(x-cx)/z),round(96+(y-cy)/z)):0,0,0,0,floor(t*24))}
/* ---------- le montage ---------- */
const SUITE=[[0,chambre],[5.35,cendrier],[8.4,evier],[10,calendrier],[12.9,appel],[16.2,briquet],[21,drop],[25,dedansB],[29,horloge],[33,chuteL],[37,affiches],[40,roue],[44,labo],[48,oeil]].map(([a,f],i,L)=>({a:b_(a),b:b_(L[i+1]?L[i+1][0]:53),f}));
const rendu1=rendu;rendu=function(lum,sx=0,sy=0,gl=0,f=0){if(TXT)TXT();const p=SUITE.find(p=>TK>=p.a&&TK<p.b)||SUITE[13],ap=TK>=b_(21)&&TK<b_(51),c=der(coups,TK),k=der(claps,TK),v=ap?(c<.045?3:c<.09?-2:c<.13?1:0):0,co=TK-p.a<.07&&p.a>1?.5:0;rendu1(lum,sx+(ap&&k<.05?2:0),sy+v,max(gl,co,ap&&k<.07?.3:0),f)};
function anime(t){t=clamp(t,0,DK-.001);TK=t;const p=SUITE.find(p=>t>=p.a&&t<p.b)||SUITE[13];TXT=t>=TITRE[0].a-.03&&t<9.15?()=>textes(TITRE,t,6):null;p.f(t,t-p.a,at(t,p.a,p.b-p.a))}
window.FILM={dur:DK,sons:[],beats:{},frame:anime,ready:Promise.resolve(),jpg:t=>{anime(t);return cv.toDataURL('image/jpeg',.96).split(',')[1]}};
