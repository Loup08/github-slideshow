/* L'OMBRE : 24 s, 130 bpm, même passage que os.js. Un homme arrête la clope et la bouteille ; son ombre, elle, continue. */
const PO=peau,VE=vert,BO=bois,NU=bleu,OM=n_;
const TI=[{m:"J'AI",a:7.52,b:7.76},{m:'RECHUTÉ',a:7.77,b:8.68},{m:'HIER',a:8.69,b:9.6}];
const bonnetG=(cx,y)=>{calque(()=>forme(cx,y-9,[[0,5],[2,12],[5,17],[9,21],[14,23],[18,24]],(x,yy,w)=>BO+(mod(x+40,5)===0?1:x<-w+7?4:x>w-8?2:3)));calque(()=>forme(cx,y+8,[[0,23],[1,25],[7,25],[8,24]],(x,yy,w)=>BO+(mod(x+40,4)===0?1:x<-w+8?5:x>w-9?2:4)))};
/* ---------- lui, en grand : le visage de LE REFLET, avec un bonnet, une veste verte et une barbe de trois jours ---------- */
function lui(cx,y,o={}){net(()=>{calque(()=>portrait(cx,y,{sourcil:0,...o}),{nu:1,map:c=>c>=ora&&c<ora+6?VE+c-ora:c});for(let j=34;j<46;j++)for(let i=-14;i<=14;i++){const x=cx+i,k=(y+j)*W+x;if(k>=0&&k<N&&C[k]>=PO+2&&C[k]<PO+6&&(abs(i)>9||j>41||j===36&&abs(i)<5)&&(i+j)%2===0)C[k]=PO+1}net(()=>bonnetG(cx,y));VIS=1;
  if(o.clope){const X=cx+4,Y=y+39;calque(()=>{for(let k=0;k<4;k++){line(X,Y+k,X+20,Y+5+k,blanc+(k<2?5:4));line(X,Y+k,X+6,Y+1+k,ora+(k<2?4:3))}});rect(X+20,Y+5,3,4,o.clope>1?bois+5:rouge+4,1)}})}
/* ---------- lui, en petit ---------- */
function mini(cx,y,{baisse=0,rx=0,clope=0,cri=0,ferme=0,rire=0,profil=0,dos=0}={}){y+=baisse;net(()=>{calque(()=>{forme(cx,y,[[0,6],[3,9],[11,9],[15,7],[18+cri*2,4]],(x,yy,w)=>dos?chev+2:PO+(yy>13&&(x+yy)%2===0?1:x<-w+4?4:x>w-3?2:3));if(!dos)rect(cx+(profil?-6:-11),y+8,2,4,PO+3)});
  if(!dos){for(const ex of profil?[4]:[-4,4]){if(ferme)rect(cx+ex-1,y+10,4,1,n_);else{rect(cx+ex-1,y+8,4,4,blanc+5);rect(cx+ex+rx,y+9,2,3,n_)}rect(cx+ex-1,y+7,4,1,n_)}rect(cx+(profil?9:0),y+11,profil?2:1,2,PO+2);const m=profil?4:0;if(cri)rect(cx-2+m,y+14,5,4,n_);else if(rire){rect(cx-4+m,y+14,8,2,blanc+5);rect(cx-4+m,y+16,8,1,n_)}else rect(cx-2+m,y+15,5,1,n_)}
  calque(()=>forme(cx,y-5,[[0,3],[2,7],[5,9],[7,10],[11,10]],(x,yy,w)=>BO+(yy>7&&mod(x+30,3)===0?1:x<-w+4?5:x>w-4?2:yy>7?4:3)));if(clope){rect(cx+4,y+15,7,2,blanc+5);rect(cx+11,y+15,2,2,rouge+4,1)}})}
const bras=(P,s=0)=>{calque(()=>{for(let i=0;i+1<P.length;i++)line(P[i][0]-2,P[i][1],P[i+1][0]-2,P[i+1][1],VE+(s?2:4),0,5)});const h=P[P.length-1];net(()=>calque(()=>rect(h[0]-2,h[1]-2,5,5,PO+4)))};
function corps(cx,y,h=30){calque(()=>{forme(cx,y,[[0,7],[4,12],[8,14],[h,13]],(x,yy,w)=>VE+(x<-w+3?4:x>w*.5?2:3));rect(cx,y+3,1,h-3,VE+1);rect(cx-3,y,7,4,blanc+4);rect(cx-13,y+h-3,27,3,VE+2)})}
const jambes=(cx,y,L)=>{for(const[a,b,c]of L){calque(()=>{line(cx+a[0]-3,y+a[1],cx+b[0]-3,y+b[1],NU+3,0,6);line(cx+b[0]-2,y+b[1],cx+c[0]-2,y+c[1],NU+2,0,5)});calque(()=>{rect(cx+c[0]-4,y+c[1],10,4,blanc+4);rect(cx+c[0]-4,y+c[1]+3,10,1,rouge+3)})}};
function debout(cx,y,o={}){jambes(cx,y+46,o.j||[[[-5,0],[-5,14],[-6,28]],[[5,0],[5,14],[6,28]]]);corps(cx,y+17);bras(o.g||[[cx-12,y+24],[cx-16,y+36],[cx-14,y+46]]);bras(o.d||[[cx+12,y+24],[cx+16,y+36],[cx+14,y+46]],1);mini(cx,y,o)}
function coureur(x,y,ph,o={}){const b=round(abs(sin(ph))*3),hy=y-26-b,J=(p,c)=>{const f=[x+sin(p)*15,hy+22-max(0,cos(p))*11],l=13,dx=f[0]-x,dy=f[1]-hy,d=min(25.5,hypot(dx,dy)),a=Math.atan2(dy,dx),k=Math.acos(clamp(d/26,-1,1)),m=[x+cos(a-k)*l,hy+sin(a-k)*l];calque(()=>{line(x-3,hy,m[0]-3,m[1],c,0,6);line(m[0]-2,m[1],f[0]-2,f[1],c,0,5)});calque(()=>{rect(f[0]-3,f[1],10,3,blanc+4);rect(f[0]-3,f[1]+3,10,1,rouge+3)})},B=(p,s)=>{const a=sin(p)*9;bras([[x+3,hy-20],[x+3+a,hy-10],[x+11+a,hy-14-max(0,a)*.4]],s)};J(ph+PI,NU+2);B(ph,1);J(ph,NU+3);calque(()=>poly([[x-5,hy-25],[x+7,hy-25],[x+8,hy-10],[x+6,hy+4],[x-7,hy+4],[x-8,hy-12]],VE+3));B(ph+PI,0);mini(x+4,hy-46,{profil:1,...o})}
/* ---------- l'ombre : n'importe quel dessin, en noir, à l'échelle s autour de (cx, cy), posé en (X, Y) ; ce qui brille reste ---------- */
function ombre(f,cx,cy,s,X,Y,{c=OM,pen=0}={}){const S=[C,FX,V],vi=VIS;C=new Uint8Array(N).fill(255);FX=new Uint8Array(N);V=new Uint8Array(N);f();const c2=C,e=FX;[C,FX,V]=S;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const u=round(cx+(x-X-(y-Y)*pen)/s),v=round(cy+(y-Y)/s);if(u<0||v<0||u>=W||v>=H)continue;const i=v*W+u;if(c2[i]!==255)px(x,y,e[i]||c<0?c2[i]:c,e[i])}VIS=vi}
const oeilR=(x,y,s=2)=>{for(const z of[-1,1])poly([[x+z*s*1.2,y+s*.8],[x+z*s*4,y-s*1.1],[x+z*s*4.2,y+s*.6],[x+z*s*2,y+s*1.5]],rouge+4,1)};
const dents=(x,y,l,o=1)=>{for(let i=-l;i<=l;i++){const c=1-(i/l)**2,Y=y-(1-c)*l*.3;for(let k=0;k<=o*c*l*.42;k++)if(mod(i+60,max(3,round(l*.28)))>0)px(x+i,Y+k,rouge+4,1)}};
const verre=(x,y,s,{plein=.6,envers=0,c=bois}={})=>{const l=v=>s*(envers?.62+.2*(1-v)*0+v*.2:.82-v*.2);calque(()=>{for(let i=0;i<=s*2;i++){const v=i/(s*2),w=l(v);for(let q=-round(w);q<=w;q++){const b=abs(q)>=round(w)-1||i>s*2-3&&!envers||envers&&i<3;px(x+q,y+i,b?blanc+4:v>1-plein&&!envers?c+(q<-w*.4?5:4):q<-w*.4?car+4:car+3)}}})};
const bouteille=(x,y,s=1,c=vert,e=0)=>{calque(()=>{rect(x-2*s,y,4*s,8*s,c+2);rect(x-3*s,y-2*s,6*s,3*s,rouge+3);forme(x,y+8*s,[[0,2*s],[4*s,6*s],[24*s,6*s]],(X,Y,w)=>X<-w+2*s?c+4:X>w-2*s?c+2:c+3)});rect(x-5*s,y+17*s,10*s,8*s,blanc+4,e);rect(x-2*s,y+20*s,4*s,2*s,n_)};
/* un poing vu de face, qui tient quelque chose ; z : côté du pouce */
const poing=(x,y,z,c=PO,m=VE)=>{const o=c===OM;calque(()=>poly([[x-z*8,y-8],[x-z*8,y+12],[x-z*70,y+52],[x-z*70,y+20]],o?OM:m+3));net(()=>{calque(()=>ovale(x,y,13,14,o?OM:c+3));for(let i=0;i<4;i++)calque(()=>{ovale(x+z*4,y-10+i*7,9,3.4,o?OM:c+4-(i>2?1:0))});calque(()=>line(x+z*2,y-13,x+z*12,y-6,o?OM:c+4,0,5))})};
const clopeH=(x0,y0,x1,y1,g=5,feu=1,om=0)=>{const l=hypot(x1-x0,y1-y0);for(let i=0;i<=l*2;i++){const k=i/(l*2);for(let j=-g/2;j<g/2;j++)px(mix(x0,x1,k),mix(y0,y1,k)+j,om?OM:k<.28?ora+(j<0?4:3):blanc+(j<0?5:4))}if(feu)ovale(x1,y1,2,g/2+.5,rouge+4,1)};
const mur=(c,p=12)=>{fond(c);for(let x=0;x<W;x+=p)rect(x,0,1,H,c-1)};
/* ---------- 1. le beau temps ---------- */
function matin(t){mur(BO+3);rect(0,164,W,28,BO+1);rect(0,162,W,2,n_);for(let y=172;y<H;y+=8)rect(0,y,W,1,n_);
  // lumière de la fenêtre sur le mur
  poly([[38,30],[108,18],[108,162],[38,162]],BO+4);const q=floor(t*4)&1;
  calque(()=>rect(2,22,32,56,blanc+4));rect(5,25,26,50,bleu+4,1);ovale(18,42,7+q,7+q,bois+5,1);for(let i=0;i<8;i++){const a=i*.785+floor(t*4)*.2;line(18+cos(a)*10,42+sin(a)*10,18+cos(a)*13,42+sin(a)*13,ora+4,1)}rect(17,25,2,50,blanc+4);rect(5,56,26,2,blanc+4);
  net(()=>{calque(()=>rect(76,34,26,22,blanc+5));mot('JOUR',78,37,n_);mot('1',86,46,rouge+3)});
  const k=IO(at(mod(t+.35,1.7),.1,.35)-at(mod(t+.35,1.7),.95,.35)),d=[[52,118],[62,122],[round(mix(66,58)) ,round(mix(136,110,k))]];
  ombre(()=>{debout(40,96,{g:[[28,120],[20,130],[18,118]],d:[[52,120],[62,128],[round(mix(63,54,k)),round(mix(140,113,k))]]});bouteille(18,92,.8);const x=round(mix(62,51,k)),y=round(mix(138,111,k));rect(x,y,8,2,n_);rect(x+8,y-1,3,3,rouge+4,1)},40,174,1.3,78,166,{c:chev+0,pen:0});
  volute(100,k>.4?84:112,t,5,26,3);
  debout(36,88+(floor(t*2)&1),{rire:1,g:[[24,112],[16,122],[18,132]],d:[[48,112],[56,122],[52,132]]});rendu((x,y)=>x>38&&y<162?0:-0,0,0,0,floor(t*24))}
/* ---------- 2. il casse la clope ; l'ombre de la clope reste entière ---------- */
function casse(t){const T=3.17,v=t-T,c=v>0;mur(BO+3);for(let i=0;i<5;i++)poly([[0,20+i*44],[W,-10+i*44],[W,4+i*44],[0,36+i*44]],BO+4);
  ombre(()=>{poing(28,96,1,OM);poing(80,96,-1,OM);clopeH(30,96,82,90,6,0,1)},54,96,1.15,62,66,{c:chev+0});ovale(93,58,3,4,rouge+4,1);volute(94,52,t,8,60,5);
  const e=c?min(9,v*60):0,p=c?0:at(t,2.6,.5)*7;if(!c){clopeH(28,116,54,116+p,7,0);clopeH(54,116+p,82,114,7,1)}else{clopeH(28-e,116,48-e,127,7,0);clopeH(60+e,127,82+e,114,7,1);for(let i=0;i<22;i++){const a=gribou(i,1)*PI*2,q=40+gribou(i,2)*90;rect(54+cos(a)*q*v,122+sin(a)*q*v+v*v*190,2,2,i&1?BO+2:ora+3)}}
  poing(24-e,118,1);poing(84+e,118,-1);rendu(()=>0,0,c&&v<.1?2:0,0,floor(t*24))}
/* ---------- 3. le verre retourné, d'un coup ; son ombre est pleine ---------- */
function retourne(t){const T=4.09,v=t-T,y=v<0?round(mix(20,92,at(t,3.84,.25)**2)):92;mur(BO+3);rect(0,136,W,56,BO+1);rect(0,134,W,2,n_);for(let i=0;i<20;i++)rect(gribou(i,3)*W,140+gribou(i,4)*50,8+gribou(i,5)*16,1,BO+0);
  ombre(()=>verre(54,60,24,{plein:0}),54,108,1.15,78,134,{c:chev+0});for(let j=0;j<36;j++){const w=17+j*-.12;for(let x=-w;x<=w;x++)if(j>1||x&1)px(78+x,94+j+(j<3?sin(x*.4+t*6):0),rouge+(x<-6?3:2))}
  verre(42,y,22,{envers:1});net(()=>{calque(()=>ovale(42,y-6,17,9,PO+3));for(let i=0;i<4;i++)calque(()=>rect(27+i*8,y-6,6,20-abs(i-1.5)*3,PO+4))});calque(()=>poly([[32,y-14],[54,y-14],[66,-40],[10,-40]],VE+3));
  if(v>0&&v<.4){for(let i=0;i<16;i++){const a=PI+i*.21,r=26+v*140;rect(42+cos(a)*r*1.1,136+sin(a)*r*.45,3,2,blanc+5,1)}}rendu(()=>0,0,v>0&&v<.1?3:0,0,floor(t*24))}
/* ---------- 4. les barres sur le mur ---------- */
function barres(t,u){const n=floor(u/(BT/8))+2;fond(car+2);for(let y=0;y<H;y+=16){rect(0,y,W,1,car+1);for(let x=(y/16&1)*14;x<W;x+=28)rect(x,y,1,16,car+1)}let der_=[0,0];for(let i=0;i<n&&i<60;i++){const g=floor(i/5),j=i%5,x=8+g%4*25,y=14+floor(g/4)*36,d=gribou(i,6)*3;if(j<4){line(x+j*5,y+d,x+j*5+1,y+24-d,blanc+5,0,2);der_=[x+j*5,y+24]}else{line(x-3,y+20,x+19,y+4,rouge+4,0,2);der_=[x+19,y+4]}}
  const k=floor(at(u,0,1.3)*8)/8,sc=mix(1.3,1.95,k);ombre(()=>{mini(40,60,{});corps(40,77,60)},40,140,sc,86,196,{c:n_});oeilR(86,round(196-71*sc),sc);if(k>.5)dents(86,round(196-64*sc),8,k);
  const[hx,hy]=der_;calque(()=>line(hx+2,hy,hx+8,hy+8,blanc+5,0,3));net(()=>{calque(()=>ovale(hx+13,hy+14,9,8,PO+4));for(let i=0;i<3;i++)calque(()=>line(hx+5+i*2,hy+7+i*4,hx+13,hy+10+i*4,PO+4,0,3))});calque(()=>poly([[hx+8,hy+20],[hx+20,hy+13],[hx+70,hy+90],[hx+40,hy+110]],VE+3));rendu(lampe(30,60,110,1,-1),0,0,0,floor(t*24))}
/* ---------- 5. l'ombre sort du mur ---------- */
const grande=(cx,y,s,f)=>ombre(()=>{portrait(54,40,{});bonnetG(54,40)},54,70,s,cx,y+30*s,{c:n_});
function sort(t,u,k){const n=floor(IO(k)*12)/12;mur(NU+2);const y=round(mix(130,20,n));grande(66,y,1.75);if(n>.75){oeilR(66,y+50,4);if(n>.7)dents(66,y+68,14,at(n,.7,.3))}
  lui(46,104,{yeux:n>.45?'peur':'fatigue',rx:n>.45?1:0,bouche:n>.6?'petite':'neutre',sueur:n>.45?t:-1});
  if(n>.5){const X=round(mix(130,82,at(n,.5,.5))),Y=142;calque(()=>poly([[X+4,Y-6],[X+4,Y+12],[130,Y+36],[130,Y+4]],n_));ovale(X+4,Y+2,10,9,n_);for(let i=0;i<3;i++)line(X-8,Y-3+i*5,X+4,Y-3+i*4,n_,0,4);calque(()=>clopeH(X+4,Y-2,X-20,Y-6,5,0));ovale(X+12,Y-1,0,0,n_)}
  rendu((x,y)=>hypot(x-46,y-140)<56?1:0,0,0,0,floor(t*24))}
/* ---------- 6. j'ai rechuté hier ---------- */
function rechute(t){const a=t>7.74,b=t>8.62,noir=t>9.2;mur(NU+1);if(a&&!noir)poly([[0,H],[0,60],[W,60],[W,H]],rouge+1);grande(54,64,1.6);if(noir)oeilR(54,62,4);
  lui(50,100,{yeux:noir?'ferme':b?'rouge':a?'fatigue':'ferme',clope:noir||b?2:1,bouche:'neutre'});
  if(!noir){const X=80,Y=152;calque(()=>{rect(X,Y+8,14,26,rouge+3);rect(X,Y+8,4,26,rouge+4);rect(X,Y+2,14,7,blanc+3)});if(a){const h=b?20:14;for(let y=0;y<h;y++){const w=round(sin((y/h)**.7*PI)*(b?5:4));for(let x=-w;x<=w;x++)px(X+4+x+(y>h*.6&&floor(t*12)&1?1:0),Y-y,abs(x)<w-1?bois+5:ora+4,1)}}for(let i=0;i<4;i++)calque(()=>rect(X-5,Y+12+i*5,16,4,n_));poly([[X+8,Y+10],[W,Y+20],[W,H],[X+4,H]],n_);if(b)volute(76,136,t,9,110,10)}
  rendu(noir?(x,y)=>hypot(x-75,y-145)<8?0:-5:a?lampe(80,146,b?130:90,2,-1):()=>-3,0,0,0,floor(t*24))}
/* ---------- 7. le drop : marionnette ---------- */
function pantin(t,u){fond(rouge+1);for(let i=0;i<16;i++){const a=i/16*2*PI+floor(t*8)*.1;poly([[54,60],[54+cos(a)*190,60+sin(a)*190],[54+cos(a+.2)*190,60+sin(a+.2)*190]],rouge+3)}
  const q=floor(u/(BT/2)),z=q&1?1:-1,s=1.3+max(0,.25-u)*3,e=bat(.14)*3,Y=22+e;ombre(()=>{portrait(54,40,{corps:0});bonnetG(54,40)},54,70,s,54,Y+30*s,{c:n_});oeilR(54,round(Y+26*s),5);dents(54,round(Y+38*s),17,bat(.16)?1.2:.7);
  // les deux mains et la croix
  const M=[[15,82+z*7],[93,82-z*7]];for(const[i,[x,y]]of M.entries()){const w=i?1:-1;poly([[x-8,y-6],[x+8,y-6],[54+w*64,-6],[54+w*38,-6]],n_);ovale(x,y,12,8,n_);for(let k=-2;k<=2;k++)line(x+k*5,y+2,x+k*5,y+10+(k&1)*2,n_,0,3)}
  const by=118+(bat(.1)?3:0),G=[54-26,by+22+z*12],D=[54+26,by+22-z*12];line(15,94+z*7,G[0],G[1],blanc+5);line(93,94-z*7,D[0],D[1],blanc+5);line(23,94+z*7,54-3,by-4,blanc+4);line(85,94-z*7,54+3,by-4,blanc+4);
  rect(0,184,W,8,n_);debout(54,by,{cri:1,g:[[42,by+24],[32,by+26],G],d:[[66,by+24],[76,by+26],D],j:[[[-5,0],[-9-(z>0?5:0),12],[-6-(z>0?8:0),z>0?16:23]],[[5,0],[9+(z<0?5:0),12],[6+(z<0?8:0),z<0?16:23]]]});rendu(()=>0,0,0,0,floor(t*24))}
/* ---------- 8. le bar ---------- */
function bar(t,u){const n=floor(u/(BT/2)),v=u-n*BT/2,bu=n&1;fond(NU+1);for(let r=0;r<2;r++){rect(0,34+r*44,W,3,BO+2);for(let i=0;i<9;i++){const h=.8;bouteille(6+i*12,34+r*44-27,.95,[vert,bois,rouge][(i+r)%3])}}
  ombre(()=>{mini(40,60,{});corps(40,77,60)},40,100,1.6,92,110,{c:n_});oeilR(92,63,1.8);dents(92,74,6,.8);
  const b=bat(.1)*2;lui(44,72+b,{yeux:n>5?'rouge':n>2?'fatigue':'normal',bouche:'neutre'});if(bu){const X=44,Y=98+b;ovale(X,Y+14,0,0,n_);tourne(()=>verre(X,Y+4,11,{plein:.5}),X,Y+14,-.5);net(()=>{calque(()=>ovale(X+13,Y+16,8,8,PO+4));for(let i=0;i<3;i++)calque(()=>line(X+1,Y+11+i*5,X+13,Y+13+i*4,PO+4,0,4))});calque(()=>poly([[X+10,Y+24],[X+24,Y+16],[X+44,Y+70],[X+16,Y+76]],VE+3))}
  calque(()=>rect(0,150,W,42,BO+2));rect(0,150,W,3,BO+4);for(let i=0;i<6;i++)rect(i*20+4,158,14,30,BO+1);
  for(let i=0;i<min(n+1,14);i++){const g=i%6,h=floor(i/6),d=i===n&&v<.08?-6:0;verre(10+g*16+h*8,138-h*13+d+(i===n?0:0),7,{envers:1,plein:0})}
  rendu(lampe(44,90,120,1,0),0,0,0,floor(t*24))}
/* ---------- 9. contre la montre ---------- */
function montre(t,u){const a=floor(u*16)/16*5.2-PI/2;fond(NU+1);for(let i=0;i<14;i++){const g=i*.449+floor(t*6)*.08;poly([[54,96],[54+cos(g)*190,96+sin(g)*190],[54+cos(g+.18)*190,96+sin(g+.18)*190]],NU+2)}const R=51+bat(.1)*2;calque(()=>ovale(54,96,R,R,BO+2));calque(()=>ovale(54,96,R-5,R-5,blanc+4));for(let i=0;i<12;i++){const g=i*PI/6;line(54+cos(g)*39,96+sin(g)*39,54+cos(g)*44,96+sin(g)*44,n_,0,i%3?1:3)}
  // aiguilles : une bouteille et une clope
  tourne(()=>bouteille(54,62,1.05,vert),54,96,a*.35+PI/2);const x=54+cos(a)*40,y=96+sin(a)*40;calque(()=>clopeH(54,96,x,y,7,1));ovale(54,96,4,4,rouge+3);for(let i=1;i<7;i++){const g=a-i*.12;ovale(54+cos(g)*43,96+sin(g)*43,3-i*.3,3-i*.3,blanc+3)}
  // il s'accroche
  tourne(()=>{const X=54+30;mini(X+2,96+8,{cri:1});corps(X+2,96+25,22);jambes(X+2,96+44,[[[-5,0],[-7,8],[-10,16]],[[5,0],[4,8],[2,17]]]);bras([[X-9,130],[X-12,112],[X-6,99]]);bras([[X+13,130],[X+15,112],[X+9,99]],1)},54,96,a);rendu(()=>0,0,0,0,floor(t*24))}
/* ---------- 10. « arrête » : il voit double ---------- */
function message(t,u){mur(NU+2);for(let i=0;i<7;i++)ovale(mod(i*37+t*8,130)-10,20+i*22,7+i%3*3,7+i%3*3,[rouge,ora,vert][i%3]+2);const F=C.slice();lui(54,38,{yeux:'fatigue',bouche:'petite',ry:2});
  const S=C.slice(),SV=V.slice(),n=floor(u/BT),a=4+sin(t*5)*3;for(let y=0;y<H;y++){const d=round(sin(y*.07+t*5)*3),e=round(a*3.4);for(let x=0;x<W;x++){const I=q=>y*W+clamp(x+d+q,0,W-1),i=y*W+x,A=I(0);let c=F[i],v=0;if(S[A]!==F[A]){c=S[A];v=SV[A]}else for(const q of[-e,e]){const B=I(q);if(S[B]!==F[B]){c=S[B];c-=min(1,c%6);break}}C[i]=c;V[i]=v}}
  // le téléphone, net, au premier plan
  calque(()=>{rect(22,112,64,90,n_);rect(24,114,60,88,car+1)});rect(26,116,56,76,NU+1);for(let i=0;i<=min(n,3);i++){const y=120+i*18,j=i===n&&u-n*BT<.08?2:0;rect(29-j,y,40+j*2,14,i===3?rouge+3:blanc+4,1);mot('ARRETE',31,y+4,i===3?blanc+5:n_);for(let k=0;k<1;k++){}}
  net(()=>{for(let i=0;i<4;i++)calque(()=>ovale(21,136+i*13,7,5,PO+4));calque(()=>{const b=bat(.1)*3;poly([[70,170+b],[78,164+b],[86,166+b],[106,192],[82,196]],PO+4);ovale(76,170+b,7,6,PO+4)})});rendu((x,y)=>y>110?0:0,0,0,0,floor(t*24))}
/* ---------- 11. bras dessus bras dessous ---------- */
function rue(t,u){fond(ora+2);ovale(80,44,17,17,bois+5,1);for(let i=0;i<8;i++){const h=60+gribou(i,7)*60,x=mod(i*20-floor(t*26),160)-26;rect(x,130-h,19,h,rouge+1);for(let y=6;y<h-6;y+=9)for(let q=3;q<16;q+=6)if(gribou(i*5+q,y)>.5)rect(x+q,130-h+y,3,4,bois+4,1)}rect(0,130,W,62,car+3);rect(0,130,W,3,car+4);for(let i=0;i<5;i++)rect(mod(i*32-floor(t*70),160)-20,176,16,3,blanc+3);
  const p=u*7.6,z=round(sin(p*.5)*7),b=round(abs(sin(p))*3),J=q=>[[[-5,0],[-5+sin(q)*7,13],[-7+sin(q)*13,27-max(0,cos(q))*6]],[[5,0],[5-sin(q)*7,13],[6-sin(q)*13,27-max(0,-cos(q))*6]]];
  const a=.1*sin(p*.5);ombre(()=>tourne(()=>{debout(54,60,{j:J(p+1),d:[[66,84],[76,80],[84,70]]});bouteille(86,44,.9)},54,130,a),54,134,1.22,72+z,174-b,{c:n_});oeilR(74+z-round(a*60),96-b,1.6);dents(74+z-round(a*60),103-b,5,.8);
  tourne(()=>debout(34+z,98-b,{j:J(p),rire:1,clope:1,d:[[46+z,122-b],[58+z,118-b],[66+z,114-b]]}),34+z,174,a);rendu(()=>0,0,0,0,floor(t*24))}
/* ---------- 12. les hamsters ---------- */
function roue(cx,cy,r,a,c=blanc){for(let k=0;k<3;k++)for(let g=0;g<6.283;g+=.6/r)px(cx+cos(g)*(r-k),cy+sin(g)*(r-k),c+(k?3:5));for(let i=0;i<22;i++){const g=a+i*.2856;line(cx+cos(g)*(r-3),cy+sin(g)*(r-3),cx+cos(g)*(r-7),cy+sin(g)*(r-7),c+3,0,2)}}
function rat(x,y,ph,s=1){const f=v=>v*s,b=abs(sin(ph))*2;net(()=>{for(const p of[0,PI])for(const d of[-7,7])calque(()=>ovale(x+f(d)+sin(ph+p)*f(5),y-f(2)-max(0,cos(ph+p))*3,f(3),f(2),rouge+5));calque(()=>{ovale(x-f(2),y-f(11)-b,f(14),f(10),(X,Y)=>Y>f(3)?blanc+5:ora+(Y<-f(4)?5:4));ovale(x+f(11),y-f(14)-b,f(8),f(8),(X,Y)=>X>0&&Y>0?blanc+5:ora+4);ovale(x+f(7),y-f(22)-b,f(3),f(3),ora+3)});rect(x+f(13),y-f(17)-b,max(2,f(2)),max(2,f(3)),n_);rect(x+f(18),y-f(13)-b,2,2,rouge+4)})}
function hamsters(t,u){fond(NU+1);for(let x=0;x<W;x+=9)rect(x,0,2,H,car+3);rect(0,170,W,22,BO+3);for(let i=0;i<60;i++)rect(gribou(i,8)*W,171+gribou(i,9)*20,4,1,BO+(i&1?5:2));const a=-floor(t*24)/24*7,e=bat(.1)*2;
  calque(()=>{line(54,96,24,176,rouge+2,0,4);line(54,96,82,176,rouge+2,0,4)});calque(()=>ovale(54,88,50+e,50+e,BO+1));roue(54,88,50+e,a);coureur(50,132,t*13,{cri:1,clope:1});
  for(const[x,s]of[[20,1],[86,1]]){calque(()=>ovale(x,164,20,20,BO+1));roue(x,164,20,a*1.8);rat(x-2,181,t*20+x,.72)}for(let i=0;i<7;i++)line(mod(i*31-t*220,130)-10,52+i*9,mod(i*31-t*220,130)+2,52+i*9,blanc+5);rendu(()=>0,0,0,0,floor(t*24))}
/* ---------- 13. le labo ---------- */
function labo(t,u){const boum=u-b_(3);fond(car+2);for(let y=0;y<130;y+=12){rect(0,y,W,1,car+1);for(let x=(y/12&1)*9;x<W;x+=18)rect(x,y,1,12,car+1)}rect(0,30,W,3,BO+2);for(let i=0;i<7;i++)verre(9+i*15,15,6,{plein:.5,c:[vert,rouge,bois][i%3]});
  const b=bat(.1)*2;lui(54,56+b,{yeux:boum>0?'peur':'normal',bouche:boum>0?'cri':'sourire'});net(()=>{for(const z of[-1,1])calque(()=>{ovale(54+z*10,85+b,10,9,car+3);ovale(54+z*10,85+b,8,7,(x,y)=>vert+(x+y<-4?5:x-y>3?3:4),1)});rect(52,84+b,4,3,car+3)});
  // blouse
  for(let y=122;y<150;y++)for(let x=0;x<W;x++){const i=y*W+x;if(C[i]>=VE&&C[i]<VE+6&&y>108)C[i]=blanc+min(5,C[i]-VE+1)}
  calque(()=>rect(0,150,W,42,blanc+3));rect(0,150,W,2,blanc+5);const F=(x,y,r,c,h)=>{calque(()=>{rect(x-3,y-r-14,7,16,car+4);rect(x-5,y-r-15,11,3,car+5);ovale(x,y,r,r,(X,Y)=>Y>-r*.2+sin(X*.5+t*9)?c+(X<-r*.4?5:4):car+4)});for(let i=0;i<5;i++){const v=mod(t*1.7+i*.21,1);ovale(x+(gribou(i,x)-.5)*r,y+r*.5-v*r*1.4,1,1,c+5,1)}for(let i=0;i<5;i++){const v=mod(t*.9+i/5,1);ovale(x+sin(v*7+i)*5,y-r-16-v*36,1+v*4,1+v*3,c+3)}};
  F(18,150,16,vert);F(92,152,14,rouge);calque(()=>{for(let i=0;i<30;i++){const g=i*.42;rect(34+i*1.4,132+sin(g+t*2)*4,3,3,car+5)}});bouteille(48,142,1.3,bois);calque(()=>clopeH(60,180,88,176,6,1));
  if(boum>0){const r=boum*230;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const d=hypot(x-54,y-136)+lis(x*.12,y*.12,5)*26;if(d<r)px(x,y,d<r*.5?blanc+(lis(x*.08,y*.08-t*2,6)>.5?3:2):d<r*.75?ora+3:bois+5,d>=r*.5?1:0)}}rendu(()=>0,0,boum>0&&boum<.15?3:0,0,floor(t*24))}
/* ---------- 14. les places échangées ---------- */
function echange(t,u){mur(BO+3);rect(0,164,W,28,BO+1);rect(0,162,W,2,n_);for(let y=172;y<H;y+=8)rect(0,y,W,1,n_);poly([[38,30],[108,18],[108,162],[38,162]],BO+4);calque(()=>rect(2,22,32,56,blanc+4));rect(5,25,26,50,bleu+4,1);ovale(18,42,7,7,bois+5,1);rect(17,25,2,50,blanc+4);rect(5,56,26,2,blanc+4);
  net(()=>{calque(()=>rect(76,34,26,22,blanc+5));mot('JOUR',78,37,n_);mot(u>.45?'1':'0',86,46,rouge+3)});
  // lui, à plat sur le mur ; l'ombre, debout dans la pièce
  const h=round(sin(t*9)*2);const S=C.slice();debout(76,88,{cri:1,g:[[64,112],[56,104],[56,94+h]],d:[[88,112],[96,104],[96,94-h]]});for(let i=0;i<N;i++)if(C[i]!==S[i]){const c=C[i];C[i]=c===n_?BO+1:BO+(c%6>3?3:2);V[i]=0}
  const y=92;ombre(()=>{debout(40,96,{g:[[28,120],[22,132],[24,140]],d:[[52,120],[60,126],[54,113]]});rect(52,111,8,2,n_);rect(60,110,3,3,rouge+4,1)},40,174,1.12,32,178,{c:n_});oeilR(32,98,1.8);dents(32,106,6,.9);volute(56,102,t,7,60,5);rendu(()=>0,0,0,0,floor(t*24))}
if(!window.SUITE)monte([[0,matin],[5.35,casse],[8.3,retourne],[10,barres],[12.9,sort],[16.2,rechute],[21,pantin],[25,bar],[29,montre],[33,message],[37,rue],[40,hamsters],[44,labo],[48,echange],[50.6,t=>matin(t-DK)]],{drop:21,calme:48,fin:53,titre:TI,jusque:9.2,y:6});
