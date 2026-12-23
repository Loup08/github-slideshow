/* LE REFLET. Une minute. Tout est posé au pixel ; les gestes avancent par à-coups, 12 images par seconde. */
const D=62,T={eau:3.4,penche:3.8,regarde:4.7,releve:6.4,miroir:7.2,tilt1:10.4,suit1:11.1,tilt2:12.2,suit2:13.1,tilt3:14.3,duo:16,sourit:17.3,pastoi:19,coupe:21,vide:21.9,bras:25.6,main:28,touche:29.4,saisit:31,tire:33,avale:35.7,dedans:37.4,autre:43.4,rouge:46.2,fin:49,tourne:50.8,clic:52.8,noir:54.3,toi:59,claque:60.2,coupe2:61.6};
const DIT=[[.5,2.9,['ENFIN','CHEZ TOI.']],[3.1,5.4,['TU TE LAVES','LE VISAGE.']],[7.7,10.1,['TU AS UNE SALE','TÊTE.']],[11.5,14.1,['TIENS. IL EST','EN RETARD.']],[22.5,25.1,['LE MIROIR','EST VIDE.']],[25.8,27.9,['N\'Y TOUCHE PAS.']],[39,43,['TU CRIES.','PERSONNE','N\'ENTEND.']],[45.2,48.7,['MAINTENANT,','C\'EST CHEZ LUI.']],[54.7,58.7,['ET TON REFLET,','IL TE SUIT','ENCORE ?']]];
const VIT=22; // lettres par seconde
/* ---------- police 5 × 7, accents compris ---------- */
const FT={A:'0E11111F111111',B:'1E11111E11111E',C:'0E11101010110E',D:'1E11111111111E',E:'1F10101E10101F',F:'1F10101E101010',G:'0F10101711110F',H:'1111111F111111',I:'0E04040404040E',L:'1010101010101F',M:'111B1515111111',N:'11191915131311',O:'0E11111111110E',P:'1E11111E101010',Q:'0E11111115120D',R:'1E11111E141211',S:'0F10100E01011E',T:'1F040404040404',U:'1111111111110E',V:'11111111110A04',X:'11110A040A1111',Y:'11110A04040404',Z:'1F01020408101F','.':'00000000000C0C',',':'000000000C0408','?':'0E110102040004',"'":'0C040800000000',' ':'00000000000000'};
const mot=(s,x,y,c,z=1,n=99)=>{let k=0;for(const ch of s){if(k>=n)break;const e=ch==='Ê'||ch==='É',f=FT[e?'E':ch];for(let r=0;r<7;r++){const b=parseInt(f.substr(r*2,2),16);for(let q=0;q<5;q++)if(b>>(4-q)&1)rect(x+(k*6+q)*z,y+r*z,z,z,c,1)}if(ch==='Ê'){rect(x+k*6*z+z,y-2*z,z,z,c,1);rect(x+k*6*z+2*z,y-3*z,z,z,c,1);rect(x+k*6*z+3*z,y-2*z,z,z,c,1)}k++}};
function boite(t){const d=DIT.find(d=>t>=d[0]&&t<d[1]);if(!d)return;const[a,,L]=d,h=min(1,(floor((t-a)*24)+1)/3),y0=147,hh=round(39*h),y=y0+round((39-hh)/2);rect(3,y,102,hh,n_,1);for(const[o,c]of[[1,blanc+5],[3,blanc+2]]){rect(3+o,y+o,102-2*o,1,c,1);rect(3+o,y+hh-1-o,102-2*o,1,c,1);rect(3+o,y+o,1,hh-2*o,c,1);rect(104-o,y+o,1,hh-2*o,c,1)}for(const[x,yy]of[[4,y+1],[103,y+1],[4,y+hh-2],[103,y+hh-2]])px(x,yy,n_,1);
  if(h<1)return;let n=floor((t-a-.12)*VIT),tot=L.join('').length;const pas=L.length>2?10:11,top=y0+(L.length>2?6:round((39-(L.length*pas-4))/2)+1);L.forEach((s,i)=>{if(n>0)mot(s,10,top+i*pas,/LUI|RETARD|TOUCHE|VIDE|REFLET/.test(s)?rouge+4:blanc+5,1,n);n-=s.length});if((t-a)*VIT>tot+4&&mod(t,.7)<.4){rect(95,y0+32,5,1,blanc+5,1);rect(96,y0+33,3,1,blanc+5,1);px(97,y0+34,blanc+5,1)}}

/* ---------- le décor ---------- */
const MX=27,MY=30,MW=54,MH=62; // le miroir
function carreaux(x0,y0,x1,y1,s,k){for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const o=(floor(y/s)&1)*s/2,gx=mod(x+o,s),gy=mod(y,s),v=h2(floor((x+o)/s),floor(y/s),k);px(x,y,car+(gx===0||gy===0?1:gy===1&&gx<s-2&&gx>0?3:v>.9?1:2)+(s>10&&gx===1&&gy>1&&gy<s-3?1:0))}}
function salle(t,{lampe=1,vide=0}={}){FX.fill(0);carreaux(0,0,W,150,12,1);
  // carreaux cassés, coulures
  for(const[x,y,p]of[[6,48,[[0,0],[9,1],[6,8],[1,5]]],[88,18,[[0,0],[8,2],[5,9]]],[14,104,[[0,2],[7,0],[8,7],[2,6]]]]){poly(p.map(q=>[x+q[0],y+q[1]]),n_);poly(p.map(q=>[x+q[0]+1,y+q[1]+1]).slice(0,3),bois+1)}for(const[x,y,l]of[[20,0,26],[21,0,15],[84,0,34],[85,6,12],[98,0,20],[33,94,18]])rect(x,y,1,l,car+1);
  // plinthe et sol en damier
  rect(0,146,W,1,n_);rect(0,147,W,4,car+3);rect(0,151,W,1,n_);for(let y=152;y<H;y++)for(let x=0;x<W;x++){const z=(y-120)/32,u=floor((x-54)/(14*z)+40),v=y<160?0:y<172?1:2;px(x,y,(u+v)&1?blanc+3:blanc+1)}
  // porte entrouverte, serviette
  rect(92,40,16,107,n_);rect(93,41,15,106,bois+1);rect(94,42,3,105,bois+2);rect(98,42,10,105,n_);
  rect(3,76,18,2,blanc+3);rect(3,78,18,1,n_);calque(()=>{rect(5,77,13,30,rouge+3);rect(5,77,3,30,rouge+4);rect(15,77,3,30,rouge+2);rect(5,100,13,2,blanc+4);for(let i=0;i<13;i+=2)px(5+i,107,rouge+2)});
  // applique
  rect(40,12,28,2,blanc+2);calque(()=>{rect(43,14,22,6,lampe?bois+5:blanc+1);if(lampe)rect(45,16,18,3,blanc+5)});if(lampe)for(let y=13;y<21;y++)for(let x=42;x<66;x++)if(C[y*W+x]!==n_)FX[y*W+x]=1;
  // cadre du miroir
  rect(MX-4,MY-4,MW+8,MH+8,n_);rect(MX-3,MY-3,MW+6,MH+6,bois+3);rect(MX-3,MY-3,MW+6,1,bois+4);rect(MX-3,MY-3,1,MH+6,bois+4);rect(MX-1,MY-1,MW+2,MH+2,n_);glace(vide);
  // lavabo, robinet, gobelet
  calque(()=>{rect(47,128,14,40,blanc+3);rect(47,128,4,40,blanc+4);rect(57,128,4,40,blanc+2)});calque(()=>{forme(54,114,[[0,26],[3,26],[8,23],[13,17],[16,11]],(x,y,w)=>y<2?blanc+5:x<-w+5?blanc+5:x>w*.5?blanc+3:blanc+4)});rect(33,116,42,2,blanc+2);
  calque(()=>{rect(52,103,4,11,blanc+3);rect(52,103,1,11,blanc+5);rect(50,102,8,2,blanc+4)});calque(()=>{rect(70,106,6,8,bleu+4);rect(70,106,2,8,bleu+5)});line(72,105,71,99,rouge+4);line(74,105,76,98,vert+4)}
function glace(){for(let y=MY;y<MY+MH;y++)for(let x=MX;x<MX+MW;x++){const s=16,gx=mod(x+3,s),gy=mod(y,s);px(x,y,car+(gx===0||gy===0?0:1))}rect(MX+36,MY+8,12,MH-8,n_);rect(MX+37,MY+9,10,MH-9,bois+1);for(const[a,b]of[[5,14],[8,20],[40,46]])for(let i=0;i<b-a;i++)px(MX+a+i,MY+18+a-i*1,car+3)}
const dansGlace=f=>{CL=[MX,MY,MX+MW,MY+MH];f();CL=null};

/* ---------- le personnage en petit ---------- */
function petit(cx,y,{yeux='normal',bouche='neutre',poing=-1,jambes=0,rx=0}={}){ // de face ; y : haut du crâne
  if(jambes)calque(()=>{for(const s of[-1,1]){rect(cx+s*6-4,y+58,8,24,bleu+(s<0?3:2));rect(cx+s*6-5,y+80,10,5,bois+2)}});
  calque(()=>{forme(cx,y+17,[[0,10],[4,12],[8,15],[14,17],[jambes?44:60,jambes?17:18]],(x,yy,w)=>x<-w+3?ora+4:x>w*.55?ora+2:ora+3);for(const s of[-1,1])rect(cx+s*12,y+32,1,jambes?20:40,ora+1);rect(cx,y+24,1,jambes?37:52,ora+1);for(let i=0;i<3;i++)rect(cx+2,y+28+i*9,2,2,bois+4)});
  if(jambes)calque(()=>{for(const s of[-1,1])rect(cx+s*15-2,y+55,5,5,peau+3)});
  const pe=yeux==='rouge'?mort:peau;rect(cx-3,y+15,7,5,pe+2);calque(()=>{forme(cx,y,[[0,4],[1,6],[3,8],[6,9],[14,9],[17,8]],(x,yy,w)=>x>w-3?chev+1:chev+2)});forme(cx,y,[[6,7],[13,7],[16,5],[18,2]],(x,yy,w)=>pe+(x<-w+3&&yy>10?4:x>w-3?2:yy>16?2:3));
  for(let x=-7;x<=7;x++)for(let j=5;j<8+[1,2,0,1,2,1,0][mod(x,7)];j++)px(cx+x,y+j,chev+2);for(const x of[-5,-3,0,2])rect(cx+x,y+2,2,1,chev+4);
  for(const s of[-1,1]){const ex=cx+s*4;if(yeux==='ferme'){rect(ex-1,y+12,3,1,n_);continue}const g=yeux!=='normal';rect(ex-1,y+(g?10:11),3,g?4:3,blanc+5,yeux==='blanc'||yeux==='rouge'?1:0);if(yeux==='rouge')px(ex,y+12,rouge+3,1);else if(yeux==='peur')px(ex,y+12,n_);else if(yeux==='normal'){rect(ex-(s>0?1:0)+rx,y+11,2,3,car+1);px(ex-(s>0?1:0)+rx,y+11,blanc+5)}rect(ex-1,y+(g?9:10),3,1,n_)}
  if(bouche==='neutre')rect(cx-1,y+16,3,1,peau+1);if(bouche==='sourire'){for(let x=-5;x<=5;x++){const c=abs(x)>4?2:abs(x)>2?1:0;px(cx+x,y+16-c,blanc+5);px(cx+x,y+17-c,n_);px(cx+x,y+15-c,n_)}}if(bouche==='cri'){rect(cx-2,y+14,5,4,n_);rect(cx-1,y+15,3,2,rouge+3)}
  if(poing>=0)for(const s of[-1,1])calque(()=>{const h=(floor(poing*6)+(s>0?1:0))&1?3:0;rect(cx+s*17-3,y+14+h,7,8,peau+3);for(let i=0;i<4;i++)rect(cx+s*17-3+i*2,y+10+h+(i===0||i===3?1:0),1,4,peau+4);rect(cx+s*17-3,y+22+h,7,20,ora+(s<0?3:2))})}
function dos(cx,y,{penche=0,bras=0,pas=0}={}){const b=penche*15; // de dos ; penche 0..1
  calque(()=>{for(const s of[-1,1]){const l=pas?((floor(pas*8)+(s>0?1:0))&1)*5:0;rect(cx+s*6-4,y+58-l,8,26,bleu+(s<0?3:2));rect(cx+s*6-4,y+82-l,9,4,bois+2)}});
  if(bras>0)calque(()=>{const h=[cx+14,y-6+(1-bras)*30];line(cx+13,y+26,h[0],h[1],ora+3,0,5);line(cx+17,y+26,h[0]+4,h[1],ora+2,0,1);rect(h[0],h[1]-6,5,7,peau+3);for(let i=0;i<3;i++)rect(h[0]+i*2,h[1]-10+(i===2?1:0),1,5,peau+4)});
  calque(()=>{forme(cx,y+17+b*.7,[[0,9],[5,13],[10,16],[44-b*.7,17]],(x,yy,w)=>x<-w+3?ora+4:x>w*.55?ora+2:ora+3);for(const s of[-1,1])if(!(bras&&s>0))rect(cx+s*12,y+30+b*.6,1,24-b*.5,ora+1)});
  if(penche>.5)calque(()=>{for(const s of[-1,1])line(cx+s*16,y+36,cx+s*10,y+46,ora+(s<0?4:2),0,4)});
  calque(()=>{forme(cx,y+b,[[0,4],[1,6],[3,8],[6,9],[15,9],[18,7]],(x,yy,w)=>yy>16&&mod(x,4)===1?-1:x>w-3?chev+1:x<-w+3?chev+3:chev+2)});for(const[x,k]of[[-5,3],[-2,2],[1,3]])rect(cx+x,y+k+b,2,1,chev+4);calque(()=>forme(cx,y+17+b,[[0,8],[3,11],[6,10],[8,6]],(x)=>x<-6?ora+4:x>5?ora+1:ora+2))}
const lumSalle=(k=0)=>Object.assign((x,y)=>{const d=hypot(x-54,(y-16)*.8);return k+(d<30?1:d<78?0:d<112?-1:-2)},{salle:1,k});
const q12=t=>floor(t*12)/12;

/* ---------- 1. la salle de bain, de dos ---------- */
function large(t){const q=q12(t),fin=t>T.fin,eteint=t>T.coupe&&t<T.vide&&!(t>21.35&&t<21.5)||t>T.clic,vide=t>T.vide&&t<T.avale+.4;salle(t,{lampe:!eteint});
  const p=t<8?IO(floor(at(t,T.penche,.5)*5)/5)*(1-IO(floor(at(t,T.releve,.4)*4)/4)):0;
  // le reflet : lui ne se baisse pas
  if(t<T.coupe)dansGlace(()=>petit(54,46,{rx:0,yeux:t>T.regarde&&t<T.releve-.2?'peur':mod(t+1,3)<.1?'ferme':'normal'}));
  if(t>T.tire&&t<T.avale+.7)onde(54,64,floor((t-T.tire)*10));
  if(fin)dansGlace(()=>{for(let y=MY;y<MY+MH;y++)for(let x=MX;x<MX+MW;x++)px(x,y,bleu+(mod(x+y,17)===0?2:1));petit(54,46,{yeux:'peur',bouche:'cri',poing:t})});
  if(t>T.eau&&t<T.releve+.3){rect(53,106,2,9,bleu+5);px(53+floor(q*12)%2,108,bleu+4);for(let i=0;i<5;i++){const u=mod(q*3+i*.2,1);px(54+(i-2)*4*u,114-sin(u*PI)*5,bleu+5)}}else if(!fin&&t<T.miroir||vide){const u=mod(t,1.1);if(u<.4)px(54,105+u*u*56,bleu+5)}
  if(t<T.coupe)dos(54,98,{penche:p});
  else if(t<T.tire)dos(54,98,{bras:floor(at(t,T.bras,1)*5)/5*.8});
  else if(t<T.avale){const u=at(t,T.tire+.15,2.4),k=floor(IO(u)*14)/14;CL=[0,64,W,H];const s=t<T.tire+.15?0:(floor(t*12)&1?1:-1);const g=calqueClip(()=>dos(54+s,98-k*128,{bras:.9,pas:t}));CL=null}
  else if(fin){if(t<T.tourne)dos(54,98,{});else petit(54,98,{jambes:1,yeux:t<T.tourne+.12?'ferme':'rouge',bouche:'sourire'})}
  boite(t);rendu(eteint?(x,y)=>t>T.clic&&x>=MX&&x<MX+MW&&y>=MY&&y<MY+MH?-1:t>T.clic?-5:-4:lumSalle(t>T.tire&&t<T.avale?(floor(t*4)&1?-1:0):0),t>T.tire&&t<T.avale?(floor(t*12)&1?1:-1):0,0,choc(t),floor(t*24))}
const calqueClip=f=>f();
function onde(cx,cy,n){dansGlace(()=>{for(let k=0;k<4;k++){const r=mod(n*2+k*9,36);if(r<3)continue;for(let a=0;a<80;a++){const h=a/80*2*PI;px(cx+cos(h)*r,cy+sin(h)*r*.8,r<14?blanc+5:r<25?car+5:car+3,1)}}})}

/* ---------- 2. le miroir, de près ---------- */
function cadre(c=bois){for(const[o,k]of[[0,n_],[1,c+2],[2,c+3],[3,c+3],[4,c+4],[5,n_]]){rect(o,o,W-2*o,1,k);rect(o,H-1-o,W-2*o,1,k);rect(o,o,1,H-2*o,k);rect(W-1-o,o,1,H-2*o,k)}}
function fondMiroir(){FX.fill(0);carreaux(0,0,W,H,20,5);rect(80,20,28,172,n_);rect(82,22,26,170,bois+1);rect(84,24,4,168,bois+2);for(const[x,y,l]of[[12,34,14],[17,37,20],[70,30,10]])for(let i=0;i<l;i++)px(x+i*.6,y-i+10,car+4)}
function nuque(cx,y){calque(()=>forme(cx,y,[[0,8],[1,13],[3,18],[7,23],[14,27],[26,28],[60,27]],(x,yy,w)=>x<-w+4?chev+2:x>w-8?chev+0:chev+1));for(const[x,yy,l]of[[-12,6,5],[-5,4,6],[4,6,4]])rect(cx+x,y+yy,l,1,chev+3)}
const palier=(t,L)=>{let v=L[0][1];for(const[a,x]of L)if(t>=a)v=x;return v};
function miroir(t){fondMiroir();const q=q12(t),moi=palier(t,[[0,0],[T.tilt1,-3],[T.tilt1+.09,-7],[T.tilt1+.17,-9],[T.tilt2,-5],[T.tilt2+.1,0],[T.tilt3,4],[T.tilt3+.1,9]]),lui=palier(t,[[0,0],[T.suit1,-4],[T.suit1+.1,-9],[T.suit2,-4],[T.suit2+.1,0]]),fixe=t>T.tilt3+.35;
  portrait(54+lui,34+(floor(t*1.2)&1),{yeux:mod(t,2.9)<.12&&!fixe?'ferme':t<11?'fatigue':'normal',rx:fixe?2:lui<moi?1:lui>moi?-1:0});cadre();if(t<DIT[2][0]||t>DIT[2][1])0;nuque(54+moi,t>DIT[2][0]-.1&&t<DIT[3][1]?172:158);boite(t);rendu((x,y)=>y>150?0:hypot(x-54,y-10)<60?0:x<12||x>95?-1:0,0,0,choc(t),floor(t*24))}

/* ---------- 3. deux cases : le reflet en haut, toi en bas ---------- */
function duo(t){const q=q12(t),s=t<T.sourit?0:t<T.sourit+.35?1:2;FX.fill(0);
  CL=[0,0,W,82];carreaux(0,0,W,82,20,5);if(s===2)for(let i=0;i<14;i++){const a=i/14*2*PI+floor(t*8)*.12;poly([[54,36],[54+cos(a)*120,36+sin(a)*120],[54+cos(a+.2)*120,36+sin(a+.2)*120]],rouge+1)}portrait(54,12,{yeux:s===2?'rouge':'normal',bouche:s===2?'sourire':s?'serre':'neutre',pale:s===2?1:0});
  CL=[0,110,W,H];for(let y=110;y<H;y++)for(let x=0;x<W;x++)px(x,y,bleu+(mod(x,18)===0?1:2));portrait(54+(t>T.sourit+.4?(floor(t*14)&1):0),122,{yeux:t>T.sourit+.3?'peur':'normal',bouche:t>T.sourit+.3?'petite':'neutre',sueur:t>18?t:-1,sourcil:t>T.sourit+.3?-1:0});CL=null;
  rect(0,82,W,28,n_);rect(0,83,W,1,blanc+5,1);rect(0,108,W,1,blanc+5,1);const f=(s,a,c)=>{const n=floor((t-a)*16);mot(s,54-s.length*6,90,c,2,n)};if(t<T.sourit+.4)mot('...',46,92,blanc+4,1,floor((t-T.duo)*4));else if(t<T.pastoi)f('IL RIT',T.sourit+.45,rouge+4);else f('PAS TOI',T.pastoi,blanc+5);
  rendu(()=>0,0,0,choc(t),floor(t*24))}

/* ---------- 4. la main sur la glace ---------- */
function main(cx,y,{map=0,inv=0,manche=1}={}){const c=k=>map+k;if(inv)MIR=cx; // paume vers la glace, doigts en haut
  if(manche)calque(()=>{poly([[cx-11,y+48],[cx+11,y+48],[cx+17,y+170],[cx-17,y+170]],ora+3);rect(cx-11,y+48,3,122,ora+4);rect(cx+7,y+48,5,122,ora+2);rect(cx-12,y+46,25,5,ora+4)});
  calque(()=>{rect(cx-6,y+36,13,12,c(3));rect(cx+3,y+36,4,12,c(2))});
  for(const[x,h,w]of[[-11,8,5],[-5,2,5],[1,0,5],[7,5,5]])calque(()=>{rect(cx+x,y+h,w,24-h,c(3));rect(cx+x,y+h+1,1,22-h,c(4));rect(cx+x+w-1,y+h+1,1,22-h,c(2));rect(cx+x+1,y+h,w-2,3,c(5));rect(cx+x+1,y+h+10,w-2,1,c(2))});
  calque(()=>{forme(cx,y+21,[[0,11],[8,12],[14,10],[18,7]],(x,yy,w)=>x<-w+4?c(4):x>w-5?c(2):c(3))});calque(()=>{line(cx-12,y+33,cx-19,y+21,c(3),0,5);line(cx-12,y+33,cx-19,y+21,c(4),0,1);rect(cx-19,y+19,4,3,c(5))});rect(cx-10,y+25,12,6,c(3));line(cx-4,y+30,cx+6,y+27,c(2));line(cx-3,y+35,cx+4,y+33,c(2));MIR=null}
function mains(t){const q=q12(t),a=floor(at(t,T.main+.15,T.touche-T.main-.15)*9)/9,n=floor((t-T.touche)*9),g=t>T.saisit;FX.fill(0);for(let y=0;y<H;y++)for(let x=0;x<W;x++)px(x,y,bleu+(mod(x-y,40)<3||mod(x-y+9,40)<1?2:1));cadre();
  const cy=84;if(t>T.touche){for(let k=0;k<5;k++){const r=mod(n*3+k*16,80);if(r<4)continue;for(let w=0;w<2;w++)for(let i=0;i<200;i++){const h=i/200*2*PI;px(54+cos(h)*(r+w),cy+sin(h)*(r+w)*.8,g?rouge+(r<40?4:3):r<30?blanc+5:r<55?bleu+4:bleu+3,1)}}}
  const s=g?(floor(t*14)&1?1:-1):0,tir=t>T.saisit+.8?floor(at(t,T.saisit+.8,1.2)*8)*4:0;main(54+s,round(mix(150,66,a))-tir,{map:peau});
  if(g){const u=floor(at(t,T.saisit,.25)*4)/4,y=118-tir;calque(()=>{poly([[-2,y-24],[-2,y-4],[-2+u*40,y+4],[-2+u*40,y-10]],ora+1);rect(-2+floor(u*38),y-11,5,17,ora+2)});if(u===1){calque(()=>{rect(41+s,y-9,6,14,blanc+3);});for(let i=0;i<4;i++)calque(()=>{rect(44+s,y-10+i*4,24-(i===3?5:i===0?3:0),3,blanc+4);rect(44+s,y-10+i*4,22-(i===3?5:0),1,blanc+5);rect(64+s-(i===3?5:i===0?3:0),y-10+i*4,4,3,n_)})}}
  rendu((x,y)=>t<T.saisit?0:floor(t*4)&1?0:-1,g?s:0,0,choc(t),floor(t*24))}

/* ---------- 5. de l'autre côté ---------- */
function dedans(t){const q=q12(t),n=floor(t*5),b=n&1;FX.fill(0);for(let y=0;y<H;y++)for(let x=0;x<W;x++)px(x,y,bleu+(hypot(x-54,y-60)>70?0:1));portrait(54+(b?1:0),36+(b?1:0),{yeux:'peur',bouche:mod(t,1.9)<1.5?'cri':'petite',sourcil:-2,sueur:t});
  for(const s of[-1,1]){const h=(b?1:0)===(s>0?1:0)?0:7;main(54+s*34,96+h,{map:peau,inv:s<0});}
  for(const[x,y,l]of[[16,20,18],[21,24,26],[84,16,14]])for(let i=0;i<l;i++)px(x+i*.6,y+16-i,bleu+3,1);cadre();boite(t);rendu(()=>0,0,b&&t<43?1:0,choc(t),floor(t*24))}
function autre(t){const r=t>T.rouge,s=t<T.autre+.9?0:1;FX.fill(0);carreaux(0,0,W,H,20,5);rect(80,20,28,172,n_);rect(82,22,26,170,bois+1);portrait(54,34+(floor(t*1.2)&1),{yeux:r?'rouge':mod(t,2.3)<.12?'ferme':'normal',bouche:r?'sourire':'neutre',pale:r?1:0,rx:t<T.autre+1.2?-1:0});
  // on est dans la glace : le monde a des bords bleus, et tes mains sont là
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const d=min(x,W-1-x,y,H-1-y);if(d<7)px(x,y,bleu+(d<3?0:d<6?1:2))}for(const s of[-1,1])main(54+s*46,118+(floor(t*4)&1?(s>0?2:0):(s>0?0:2)),{map:peau,inv:s<0});
  boite(t);rendu((x,y)=>r&&y<147&&(x<20||x>87)?-1:0,0,0,choc(t),floor(t*24))}

/* ---------- 6. et toi ---------- */
function toi(t){C.fill(n_);FX.fill(1);if(t<T.toi){boite(t);rendu(()=>0,0,0,0,0);return}const k=floor(at(t,T.toi,1)*4),c=t>T.claque;FX.fill(0);for(let y=0;y<H;y++)for(let x=0;x<W;x++)px(x,y,bleu+(hypot(x-54,y-70)<50?1:0));portrait(54,round(mix(58,46,at(t,T.toi,1))),{yeux:'rouge',bouche:'sourire',pale:1});
  if(c)for(const s of[-1,1]){main(54+s*33,102,{map:mort,inv:s<0});if(t<T.claque+.2)for(let a=0;a<8;a++)line(54+s*33+cos(a*.785)*22,118+sin(a*.785)*22,54+s*33+cos(a*.785)*30,118+sin(a*.785)*30,blanc+5,1)}
  rendu(()=>c?0:k-4,c&&t<T.claque+.25?(floor(t*24)&1?2:-2):0,0,choc(t),floor(t*24))}

const CHOCS=[[T.regarde,.12,.5],[T.tilt3+.35,.15,.6],[T.sourit+.35,.25,1.2],[T.vide,.15,.8],[T.touche,.12,.5],[T.saisit,.3,1.3],[T.avale,.2,1],[T.dedans,.12,.6],[T.rouge,.2,1],[T.tourne+.1,.15,.8],[T.claque,.2,1]];
const choc=t=>{for(const[a,d,g]of CHOCS)if(t>=a&&t<a+d)return g*(1-(t-a)/d*.6);return 0};
function frame(t){t=clamp(t,0,D-.001);if(t>T.coupe2){C.fill(n_);FX.fill(1);rendu(()=>0);return}(t<T.miroir?large:t<T.duo?miroir:t<T.coupe?duo:t<T.main?large:t<T.tire?mains:t<T.dedans?large:t<T.autre?dedans:t<T.fin?autre:t<T.noir?large:toi)(t)}
window.FILM={dur:D,sons:[],beats:T,frame,ready:Promise.resolve(),jpg:t=>{frame(t);return cv.toDataURL('image/jpeg',.96).split(',')[1]}};
