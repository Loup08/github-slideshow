/* TERMINUS, partie 3, redessinée avec le moteur et les personnages du REFLET. Même minutage que films/terminus/partie-3.js, donc même bande-son. */
const D3=60,Z={quai:2.6,quaif:5.6,reveil:6.1,plan:9,term:11,suite:12.1,nom:14.5,retour:17,n1:18.6,n2:20.9,n3:23,n4:25,yeux:26,visage:28,course:31.2,face:35,course2:38.6,porte:41.2,cabine:42.2,cotes:44.4,gueule:46.2,avale:50,ding:51.6,lumiere:53,leve:55.6,noir:58.6};
Object.assign(FT,{'0':'0E11131519110E','1':'040C040404040E','2':'0E11010204081F','3':'1F02040201110E','7':'1F010204080808','-':'0000001F000000',':':'00040400040400'});
const NOIRS=[[Z.n1,.45],[Z.n2,.4],[Z.n3,.5],[Z.n4,.3]],cercle=(cx,cy,r,c,e,ry=r)=>{for(let y=-ceil(ry);y<=ry;y++)for(let x=-ceil(r);x<=r;x++)if(x*x/(r*r+.3)+y*y/(ry*ry+.3)<=1)px(cx+x,cy+y,c,e)};
const allume=t=>!(t>Z.avale&&t<Z.lumiere||t>Z.noir||NOIRS.some(([a,d])=>t>=a&&t<a+d)||[[7.9,.1],[17.9,.1],[20.2,.1],[22.6,.1]].some(([a,d])=>t>=a&&t<a+d));

/* ---------- le wagon ---------- */
const FEN=[[-6,20],[26,82],[88,114]];
function vitre3(t,arret){for(const[a,b]of FEN){CL=[max(0,a),46,min(W,b),92];rect(0,46,W,46,bleu);if(!arret){const u=t-4.1;if(t>Z.quai&&t<Z.quaif){const s=-round(u*42+u*u*u*102);
      for(let y=46;y<92;y++)for(let x=0;x<W;x++){const X=x-s,g=mod(X+(floor(y/8)&1)*7,14)===0||y%8===0;px(x,y,vert+(g?1:2),1)}rect(24+s,53,60,13,n_,1);rect(25+s,54,58,11,blanc+4,1);mot('TERMINUS',31+s,56,n_);
      const X=92+s;calque(()=>{forme(X,58,[[0,3],[2,7],[6,9],[14,9],[18,12],[40,14]],(x,y,w)=>x<-w+3?bois+2:bois+1);forme(X,63,[[0,4],[2,6],[8,6],[10,3]],n_)});for(const k of[-3,2])rect(X+k,67,2,2,blanc+5,1)}
    else for(let i=0;i<2;i++){const x=round(mod(-t*320+i*190,380)-90);rect(x,54,46,3,vert+4,1);rect(x-14,54,14,3,vert+2,1);rect(x+46,54,14,3,vert+2,1)}}
    if(t<Z.quai||t>Z.quaif)for(const x of[34,40,60])for(let i=0;i<18;i++)px(x+i*.7,84-i,bleu+1);CL=null}}
function led3(s,t,o={}){const{t0=0,v=0,c=bois+4,z=2}=o;CL=[7,20,101,38];const w=s.length*6*z,x=v?round(100-(t-t0)*v):round(54-w/2)+1;mot(s,x,z>1?22:26,c,z);CL=null}
function assis3(cx,y,o={}){const dort=o.dort||0;calque(()=>{for(const s of[-1,1]){rect(cx+s*7-4,y+52,8,24,bleu+(s<0?3:2));rect(cx+s*7-5,y+74,10,5,bois+2);rect(cx+s*7-5,y+78,10,1,blanc+3)}});
  calque(()=>{forme(cx,y+17,[[0,10],[4,12],[8,15],[14,17],[29,17]],(x,yy,w)=>x<-w+3?ora+4:x>w*.55?ora+2:ora+3);for(const s of[-1,1])rect(cx+s*12,y+31,1,12,ora+1);rect(cx,y+24,1,22,ora+1);for(let i=0;i<2;i++)rect(cx+2,y+28+i*8,2,2,bois+4)});
  calque(()=>{for(const s of[-1,1])forme(cx+s*8,y+44,[[0,6],[3,8],[7,8],[10,6]],(x,yy)=>bleu+(yy<3?4:s<0?3:2))});calque(()=>{for(const s of[-1,1])rect(cx+s*4-2,y+41,5,4,peau+(s<0?4:3))});
  // tête : la même que dans le reflet, posée sur ce corps
  CL=[0,0,W,y+dort*4+19];petit(cx,y+dort*4,{yeux:dort?'ferme':o.yeux,bouche:o.bouche||'neutre',rx:o.rx||0});CL=null}
function ombre3(cx,y,s,{yeux=0,debout=0,p=0}={}){const f=v=>round(v*s);calque(()=>{forme(cx,y,[[0,f(4)],[f(3),f(8)],[f(8),f(9)],[f(14),f(8)],[f(17),f(5)],[f(19),f(6)],[f(23),f(15)],[f(30),f(18)],[debout?140:f(56),f(18)],[debout?150:f(82),f(14)]],(x,yy,w)=>x<=-w+1?bleu+2:chev+0)});if(debout)calque(()=>{line(cx+p*f(16),y+f(26),cx+p*f(24),44,chev+0,0,5);line(cx+p*f(16),y+f(26),cx+p*f(24),44,bleu+2)});if(yeux)for(const k of[-1,1])rect(cx+k*f(4)-1,y+f(9),s>1.1?3:2,2,blanc+5,1)}
const PLACES=[[13,1,1],[95,2,1],[31,3,.95],[77,3,.95]];
function wagon3(t){const fin=t>Z.avale,on=allume(t),q=q12(t),br=fin?0:floor(t*3)&1,vague=fin?(t>Z.lumiere?3:0):t<Z.n1?0:t<Z.n2?1:t<Z.n3?2:3;FX.fill(0);
  rect(0,0,W,H,car+2);for(let y=0;y<150;y+=30)rect(0,y,W,1,car+1);for(const[x,y,w,h]of[[4,39,9,3],[90,16,12,4],[84,97,8,3],[20,96,5,2]]){rect(x,y,w,h,bois+2);rect(x+2,y+h,w-4,1,bois+1)}
  rect(0,0,W,14,car+3);rect(0,14,W,1,car+1);rect(8,6,92,5,n_);rect(9,7,90,3,on?blanc+5:blanc+1,on?1:0);vitre3(t,fin);for(const[a,b]of FEN){for(const[x,y,w,h]of[[a-2,44,b-a+4,2],[a-2,92,b-a+4,2],[a-2,44,2,50],[b,44,2,50]])rect(x,y,w,h,n_);rect(a-1,94,b-a+2,1,car+4)}
  rect(5,18,98,22,n_);rect(6,19,96,20,blanc+1);rect(7,20,94,18,n_,1);
  // banquette
  rect(0,99,W,40,n_);for(let i=0;i<4;i++){rect(1+i*27,100,25,28,rouge+2);rect(1+i*27,100,25,2,rouge+3);rect(1+i*27,100,2,28,rouge+3);rect(1+i*27,129,25,8,rouge+1);rect(1+i*27,129,25,2,rouge+2)}rect(0,139,W,14,car);rect(0,153,W,H,blanc+1);for(let i=-3;i<8;i++)line(54+(i-2)*14,153,54+(i-2)*34,H,n_);rect(0,153,W,1,n_);
  // barre, poignées
  rect(0,41,W,2,blanc+3);for(let i=0;i<4;i++){const x=15+i*26,dx=fin?0:round(sin(q*4+i*.6)*2);line(x,43,x+dx,50,n_,0,2);calque(()=>{rect(x+dx-2,51,6,6,blanc+4)});rect(x+dx,53,2,2,car+1)}
  for(const[i,[x,v,s]]of PLACES.entries())if(vague>=v)ombre3(x+(t>Z.n4&&!fin||t>Z.leve+1.2?(x<54?2:-2):0),77+br,s,{yeux:fin?t>Z.leve+.9+i*.12:t>Z.yeux+i*.22});
  const r=palier(t,[[0,0],[6.8,-1],[7.5,1],[8.2,0],[Z.n1+.5,-1],[21.7,1],[Z.n3+.5,1],[24.1,-1],[25.5,1],[26.4,-1],[27.2,1]]);
  if(fin){if(vague)assis3(54,74,{dort:t<Z.leve?1:0,yeux:'rouge',bouche:t>Z.leve+.9?'sourire':'neutre'})}else assis3(54,74+br,{dort:t<Z.reveil?1:0,yeux:t>Z.n1+.45||t>Z.reveil&&t<6.7?'peur':mod(t,2.7)<.1?'ferme':'normal',rx:r,bouche:'neutre'});
  for(const x of[23,84]){rect(x-1,40,4,114,n_);rect(x,40,2,114,blanc+4)}
  for(const[i,[x,p]]of[[-1,1],[110,-1]].entries())if(vague>=3)ombre3(x,60+(br?1:0),1.45,{debout:1,p,yeux:fin?t>Z.leve+1.3+i*.12:t>Z.yeux+.9+i*.2});
  if(window.PANNEAU===0);else if(t<6)led3('TERMINUS - TOUT LE MONDE DESCEND',t,{t0:-.6,v:84});else if(t<Z.plan){if(t%.5<.34)led3('- - -',t)}else if(!fin){led3('À BORD'.replace('À','A'),t,{z:1,c:bois+3,t0:0});CL=null;rect(7,20,94,18,n_,1);mot('A BORD',14,26,bois+4);mot(vague===3?'07':'0'+(vague+1),70,22,vague===3?rouge+4:bois+5,2)}
  else if(t>Z.ding&&t<Z.lumiere+.9){mot('QUAI',28-14,26,rouge+4);mot('ZERO',46,22,rouge+4,2)}else if(t>Z.lumiere+.9&&t<59.3)t<Z.leve+.75?led3('PROCHAIN ARRET :',t,{t0:Z.lumiere+.9,v:115}):led3('CHEZ TOI',t,{c:rouge+4});
  const k=on?t>Z.yeux&&!fin?-1:fin?(t<Z.lumiere+.35?-3:t<Z.lumiere+.7?-2:0):0:-5;rendu((x,y)=>k+(y<44?0:y<120?0:y>165?-1:0)+(on&&t>Z.quai+.4&&t<Z.quaif-.3&&y>150?1:0),0,0,choc3(t),floor(t*24))}

/* ---------- le plan de la ligne ---------- */
const ARR=[['MAISON',34],['TRAVAIL',72],['ENNUI',110],['TERMINUS',148]],QY=330,tx=y=>30+(y<148?0:round((h2(floor(y/9),2,500)-.5)*20*at(y,150,20)));
function plan4(t){const cam=round(mix(0,QY-112,IO(floor(at(t,Z.suite+.25,2.3)*30)/30))),yT=mix(148,QY,IO(at(t,Z.suite,2.45))),Y=y=>y-cam,on=t%.5<.32;FX.fill(0);
  rect(0,0,W,H,car+1);rect(4,0,W-8,H,n_);rect(5,0,W-10,H,blanc+4);rect(5,0,2,H,blanc+5);rect(W-7,0,2,H,blanc+3);rect(5,Y(170),W-10,2,blanc+2);
  for(let i=0;i<9;i++){const g=i&1,y=176+i*17,l=9+h2(i,3,501)*16;if(y>QY-6&&y<QY+66)continue;for(let k=0;k<11;k++){const w=round(l*sin((k+1)/12*PI)*(.75+h2(i,k,505)*.4)),x0=g?7:W-7-w;rect(x0,Y(y+k),w,1,bois+2);if(k>1&&k<8)rect(g?7:W-7-w+3,Y(y+k),max(0,w-3),1,bois+3)}rect(g?7+l*.4:W-8-l*.4,Y(y+10),1,6+h2(i,4,501)*9,bois+2)}
  rect(27,Y(14),7,134,n_);rect(28,Y(14),5,134,vert+3);rect(28,Y(14),1,134,vert+4);
  for(let y=148;y<yT;y++){const a=tx(y),b=tx(y+1);for(let x=min(a,b);x<=max(a,b)+2;x++)px(x,Y(y),rouge+(x===min(a,b)?4:3));if(h2(y,3,502)>.86)rect(a+1,Y(y),1,3+h2(y,4,502)*9,rouge+2)}
  const g=t<9.9?1:t<Z.term?2:3;ARR.forEach(([n,y],i)=>{cercle(30,Y(y),7,n_);cercle(30,Y(y),5,blanc+5);if(t<Z.suite&&i===g?on:i<g||t>=Z.suite)cercle(30,Y(y),3,t<Z.suite&&i===g?rouge+4:vert+3);mot(n,43,Y(y)-3,n_)});
  if(t>Z.suite&&t<Z.nom){const x=tx(yT)+1;cercle(x,Y(yT),3,rouge+4,1);for(let i=0;i<6;i++)px(x+(h2(i,floor(t*14),503)-.5)*20,Y(yT)+(h2(i,floor(t*14),504)-.5)*14,bois+5,1)}
  if(yT>QY-1){const x=tx(QY)+1,y=Y(QY),n=floor(at(t,Z.nom,1.1)*9.99);cercle(x,y,11,n_,0,9);cercle(x,y,9,blanc+5,0,6);cercle(x,y,on||t>16?4:2,rouge+3);px(x-1,y-1,rouge+5);for(const[o,c]of[[1,rouge+1],[0,rouge+3]]){mot('QUAI',9+o,y+18+o,c,4,n);mot('ZERO',9+o,y+50+o,c,4,n-4)}}
  rendu((x,y)=>y>175||y<4?-1:0,0,0,choc3(t),floor(t*24))}

/* ---------- le visage ---------- */
function visage4(t){FX.fill(0);rect(0,0,W,H,car+2);rect(0,16,W,130,n_);rect(3,19,W-6,124,bleu+0);rect(0,146,W,1,car+4);for(let i=0;i<4;i++)rect(i*30-4,0,1,16,car+1);
  for(const[i,x]of[10,36,72,98].entries())ombre3(x,38+(i&1)*7,1,{yeux:1,debout:1});const peur=t>30.1,rx=palier(t,[[0,-1],[28.5,0],[29.1,1],[29.9,2]]);
  portrait(48+(peur?(floor(t*14)&1):0),52+(floor(t*3)&1),{yeux:peur||t>29.1?'peur':t>28.9&&t<28.98?'ferme':'normal',rx,bouche:peur?'cri':t>29.1?'petite':'neutre',sourcil:t>29?-2:-1,sueur:t});
  // ce qui se penche à son oreille
  const u=floor(IO(at(t,28.7,1.6))*9)/9,cx=round(mix(134,92,u));calque(()=>{forme(cx,60,[[0,7],[4,13],[12,16],[26,16],[36,11],[42,7],[46,11],[58,28],[140,32]],(x,y,w)=>x<=-w+1&&y>2?bleu+2:chev+0)});for(const s of[-1,1]){rect(cx-6+s*6,77,4,4,blanc+5,1);if(peur)rect(cx-5+s*6,78,2,2,rouge+3,1)}
  if(peur)for(let x=-10;x<=10;x++){const c=round(x*x/16),h=abs(x)>8?1:3;for(let j=0;j<h;j++)px(cx-4+x,94-c+j,mod(x,3)===1?blanc+2:blanc+5,1)}
  if(!peur)for(let i=0;i<2;i++){const v=mod(t*1.3+i*.5,1);rect(48+(i?5:-6)+v*4,98-v*9,3-v*2,2,blanc+3)}
  rendu(()=>0,peur&&t<30.35?(floor(t*24)&1?1:-1):0,0,choc3(t),floor(t*24))}

/* ---------- la course ---------- */
function jambe(hx,hy,p,c,l=13){const f=[hx+sin(p)*15,hy+l*1.75-max(0,cos(p))*11],dx=f[0]-hx,dy=f[1]-hy,d=min(l*2-.5,hypot(dx,dy)),a=Math.atan2(dy,dx),k=Math.acos(clamp(d/(2*l),-1,1)),m=[hx+cos(a-k)*l,hy+sin(a-k)*l];calque(()=>{line(hx-3,hy,m[0]-3,m[1],c,0,6);line(m[0]-2,m[1],f[0]-2,f[1],c,0,5)});calque(()=>{rect(f[0]-3,f[1]-1,9,4,bois+2);rect(f[0]-3,f[1]+3,9,1,blanc+3)})}
function coureur3(x,y,ph,bloc){const b=round(abs(sin(ph))*3),hy=y-26-b;jambe(x,hy,ph+PI,bleu+2);calque(()=>{const a=sin(ph)*9;line(x+4,hy-20,x+4+a,hy-10,ora+1,0,4);line(x+4+a,hy-10,x+11+a,hy-14-max(0,a)*.4,ora+1,0,4);rect(x+11+a,hy-16-max(0,a)*.4,4,4,peau+2)});
  jambe(x,hy,ph,bleu+3);calque(()=>{poly([[x-3,hy-25],[x+7,hy-24],[x+9,hy-14],[x+6,hy+3],[x-6,hy+4],[x-13-(floor(ph*2)&1)*2,hy+5],[x-8,hy-10]],ora+3);poly([[x-3,hy-24],[x,hy-24],[x-4,hy-8],[x-10,hy+3],[x-8,hy-10]],ora+4);line(x+6,hy-22,x+5,hy+2,ora+2,0,2)});
  calque(()=>{const a=-sin(ph)*9;line(x+1,hy-20,x+1+a,hy-10,ora+2,0,5);line(x+1+a,hy-10,x+9+a,hy-14-max(0,a)*.4,ora+4,0,4);rect(x+10+a,hy-16-max(0,a)*.4,4,4,peau+4)});
  // tête de profil
  const X=x+5,Y=hy-44;calque(()=>{poly([[X-9,Y+17],[X+2,Y+17],[X+1,Y+23],[X-11,Y+22]],ora+3)});calque(()=>{forme(X,Y,[[0,4],[2,8],[5,10],[14,10],[18,8]],(x,yy,w)=>x>-w+3?chev+2:chev+1);for(let i=0;i<3;i++)rect(X-12-(floor(ph*2+i)&1),Y+8+i*4,4,2,chev+2)});
  calque(()=>{poly([[X+1,Y+7],[X+9,Y+7],[X+9,Y+11],[X+11,Y+13],[X+9,Y+14],[X+8,Y+18],[X+2,Y+19],[X-1,Y+13]],peau+3)},{});rect(X-1,Y+11,3,4,peau+2);rect(X+5,Y+9,4,4,blanc+5);rect(X+7,Y+10,2,2,n_);rect(X+4,Y+8,5,1,n_);rect(X+5,Y+15,4,3,n_);rect(X+6,Y+17,2,1,rouge+3);for(let i=0;i<10;i++)px(X+i,Y+5+(i%3===1?2:1),chev+2);rect(X-4,Y+2,5,1,chev+4)}
/* la créature de l'étui */
function bras3(x,y,fx,fy,c,w=4){const mx=(x+fx)/2+(fx>x?7:-7),my=min(y,fy)-9;calque(()=>{line(x,y,mx,my,c,0,w);line(mx,my,fx,fy,c,0,w-1);rect(mx-1,my-1,w+1,w,c+1)});calque(()=>{for(const k of[-4,0,4])line(fx+1,fy,fx+k+4,fy+4,c+1,0,2)})}
function bete3(x,y,ph){const b=round(sin(ph*2)*3),p=(bx,by,q,c)=>bras3(bx,by,bx+8+sin(q)*24,y-max(0,cos(q))*16-4,c);p(x-24,y-44-b,ph+2.4,mort+1);p(x+10,y-46+b,ph+PI,mort+1);
  calque(()=>{for(let i=0;i<=20;i++){const u=i/20,r=u<.45?8:u<.55?5:7;cercle(x-28+u*42,y-46-sin(u*PI)*8+b*(u*2-1),r,mort+2)}});for(let i=0;i<5;i++){line(x-18+i*6,y-57+b*.4,x-16+i*6,y-46,mort+4);px(x-17+i*6,y-58,mort+4)}
  const X=x+22,Y=y-46+b,o=floor(ph)&1?2:0;calque(()=>{line(x+10,y-48+b,X,Y,mort+2,0,6)});calque(()=>{poly([[X-3,Y+8],[X+24,Y+13+o],[X+20,Y+18+o],[X-5,Y+13]],mort+2)});calque(()=>{poly([[X-5,Y-10],[X+6,Y-9],[X+28,Y-3],[X+29,Y+2],[X+6,Y+5],[X-5,Y+4]],mort+3);poly([[X-4,Y-9],[X+6,Y-8],[X+27,Y-3]],mort+4)});poly([[X+3,Y+5],[X+27,Y+3],[X+23,Y+13+o],[X,Y+9]],rouge+2);
  for(let i=0;i<6;i++){rect(X+6+i*4,Y+3,2,3,blanc+5);rect(X+7+i*3,Y+9+floor(i*.8)+o*(i>2?1:0),2,3,blanc+5)}cercle(X+6,Y-3,3,n_);rect(X+6,Y-4,2,2,blanc+5,1);for(let i=0;i<3;i++){line(X+8+i*6,Y-8+i*1.4,X+6+i*6,Y-14+i,n_);rect(X+5+i*6,Y-17+i,3,3,blanc+4)}for(let i=0;i<3;i++)for(let k=0;k<16;k++)px(X-6-k,Y-6+i*4+round(sin(ph*2+k*.5+i*2)*1.6),bois+5);
  p(x-24,y-44-b,ph,mort+2);p(x+10,y-46+b,ph+.6,mort+3)}
function course3(t){const q=floor(t*15)/15,ph=q*11.5,bloc=t>Z.porte,fin=t>Z.course2,s=round((bloc?Z.porte:q)*170),app=fin?at(t,Z.course2,2.4):at(t,Z.course,3.6);FX.fill(0);rect(0,0,W,H,car+2);rect(0,0,W,16,car+3);rect(0,16,W,1,car+1);rect(0,160,W,H,blanc+1);rect(0,160,W,1,n_);rect(0,41,W,2,blanc+3);
  for(let x=0;x<W;x++){const u=mod(x+s,240),v=mod(u-22,54);if(u<22){rect(x,17,1,143,u<3||u>18?n_:car+0);continue}if(v>5&&v<49){rect(x,46,1,46,v<8||v>46?n_:bleu+0);px(x,45,n_);px(x,92,n_);rect(x,104,1,34,rouge+(v<8?3:2));px(x,103,n_);px(x,104,rouge+3);rect(x,138,1,8,rouge+1);rect(x,146,1,14,car+0)}if(v<2)rect(x,17,1,143,blanc+4);if(v===2)rect(x,17,1,143,n_)}
  for(let i=-1;i<4;i++){const id=floor(s/54)+i,x=id*54+48-s,u=mod(id*54+48,240);if(u<48||u>214||h2(id,1,510)<.3)continue;ombre3(x,82,.95,{yeux:1})}
  const nx=mod(-s,90);for(let i=-1;i<2;i++){const x=nx+i*90,on=x+30>34;rect(x-1,6,54,5,n_);rect(x,7,52,3,on?blanc+5:blanc+1,on?1:0)}
  const cx=bloc?72+floor(at(t,Z.porte,.25)*5):62+round(sin(q*2)*3),mx=round((fin?mix(-22,2,app):mix(-70,-6,IO(app)))+sin(q*3)*2);bete3(mx,170,ph*.86);
  if(bloc){rect(88,30,20,130,n_);rect(90,32,18,128,rouge+2);rect(90,32,2,128,rouge+3);rect(94,48,14,20,n_);mot('0',96,51,rouge+4,2);rect(93,100,3,8,bois+4)}coureur3(cx,170,bloc?floor(t*6)*1.57+.8:ph,bloc);
  const vx=round(mod(-s*1.5,260)-60);rect(vx,0,4,H,n_);rect(vx+1,0,1,H,car+1);const noir=fin?20:mix(-40,20,at(t,Z.course,2.6));rendu((x,y)=>x<noir?-2:x<noir+18?-1:0,floor(t*12)&1?1:0,0,choc3(t),floor(t*24))}
/* de face : le couloir s'éteint derrière */
function couloir3(t){const q=floor(t*15)/15,u=at(t,Z.face,Z.course2-Z.face),s=q*4.4,vx=54+round(sin(q*3.1)*3),vy=66+round(abs(sin(q*11.5))*2),zn=mix(8,3,u),LZ=new Float32Array(N);FX.fill(0);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const dx=(x+.5-vx)/54,dy=(y+.5-vy)/54,zx=1/max(.001,abs(dx)),zy=dy>0?1.55/dy:1/max(.001,-dy),z=min(zx,zy),w=z+s,Y=dy*z,X=dx*z;LZ[y*W+x]=z;let c,e=0;if(zx<zy){const v=mod(w,2.4);c=car+2;if(Y>-.45&&Y<.32&&v>.3&&v<2.1)c=v<.4||v>2||Y<-.39||Y>.26?n_:bleu;if(Y>.5&&Y<1.2&&v>.3&&v<2.1)c=rouge+(Y<.58?3:2);if(Y>=1.2)c=car;if(v<.09)c=blanc+4}else if(dy>0)c=abs(X)>.72?car+1:mod(w,.8)<.08?n_:blanc+(floor(w/.8)&1?1:2);else{c=car+3;if(abs(X)<.17&&mod(w,2.4)<1.7){e=z<zn?1:0;c=blanc+(e?5:1)}}px(x,y,c,e)}
  const mz=mix(5.6,2.1,floor(IO(u)*14)/14),k=54/mz,cx=vx,cy=round(vy+k*.12),h=k/27,R0=v=>round(v*h);
  for(const z of[-1,1])for(const[a,b,p]of[[.95,-.5,0],[.95,1.0,1.6],[.6,1.45,3.1]]){const d=sin(q*10.5+p+z)*.14,fx=vx+z*a*k,fy=vy+(b+d)*k,m=[(cx+fx)/2+z*k*.2,(cy+fy)/2-k*.3];calque(()=>{line(cx+z*R0(5),cy+R0(10),m[0],m[1],mort+2,0,max(1,R0(3)));line(m[0],m[1],fx,fy,mort+3,0,max(1,R0(2)))})}
  calque(()=>poly([[-12,-16],[-7,-19],[-1,-15],[1,-15],[7,-19],[12,-16],[13,0],[10,20],[4,26],[-4,26],[-10,20],[-13,0]].map(v=>[cx+v[0]*h,cy+v[1]*h]),mort+3));for(const z of[-1,1]){cercle(cx+z*6*h,cy-4*h,max(1,4*h),n_);rect(cx+z*6*h-(h>1?1:0),cy-4*h,h>1?2:1,h>1?2:1,blanc+5,1);for(let i=0;i<3;i++)rect(cx+z*15*h-(z<0?R0(3):0),cy+(-12+i*6)*h,max(1,R0(4)),max(1,R0(2)),blanc+4)}
  const mr=(5+(floor(q*7)&1)*2)*h;cercle(cx,cy+13*h,7*h,rouge+2,1,mr);for(let i=-2;i<=2;i++){rect(cx+i*3*h,cy+13*h-mr,max(1,R0(1.6)),max(1,R0(3)),blanc+5,1);rect(cx+i*3*h,cy+13*h+mr-R0(2),max(1,R0(1.6)),max(1,R0(3)),blanc+5,1)}
  // le voyageur : le petit personnage, jambes qui courent
  const X0=54+round(sin(q*5.7)*2),b=round(abs(sin(ph3(q)))*4),y0=96-b,ph=ph3(q);for(const z of[-1,1]){const l=max(0,sin(ph+(z>0?PI:0)));calque(()=>{rect(X0+z*6-4,y0+56,8,round(28-l*13),bleu+(z<0?3:2));rect(X0+z*6-5,y0+83-round(l*13),10,l>.4?7:5,bois+(l>.4?1:2))})}
  calque(()=>{forme(X0,y0+17,[[0,10],[4,12],[8,15],[14,16],[32,17],[42,20]],(x,yy,w)=>x<-w+3?ora+4:x>w*.55?ora+2:ora+3);rect(X0,y0+24,1,35,ora+1);for(let i=0;i<3;i++)rect(X0+2,y0+28+i*9,2,2,bois+4)});for(const z of[-1,1]){const l=round(sin(ph+(z>0?0:PI))*7);calque(()=>{line(X0+z*15-2,y0+27,X0+z*20-2,y0+40,ora+(z<0?4:2),0,5);line(X0+z*20-2,y0+40,X0+z*13-2,y0+36-l,ora+(z<0?3:2),0,5)});calque(()=>rect(X0+z*12-2,y0+32-l,5,5,peau+4))}
  const M2=new Uint8Array(N),C2=C.slice();CL=[0,0,W,y0+19];petit(X0,y0,{yeux:'peur',bouche:'cri'});CL=null;
  rendu((x,y)=>{const z=LZ[y*W+x];if(y>y0-2&&abs(x-X0)<24)return 0;return z>zn+1?-2:z>zn?-1:0},floor(t*12)&1?1:0,0,choc3(t),floor(t*24))}
const ph3=q=>q*11.5;

/* ---------- la cabine ---------- */
function cabine3(t){const q=floor(t*15)/15,g=at(t,Z.cotes,1.4),u=at(t,Z.gueule,Z.avale-Z.gueule),s=q*2.9,vx=54+round(sin(t*1.3)*3*(1-u)),vy=72,ferme=IO(floor(at(t,Z.avale-.42,.34)*5)/5),RR=mix(1,112,Math.pow(floor(u*50)/50,2.3)),PM=new Uint8Array(N);FX.fill(1);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const dx=x-vx,dy=y-vy,r=hypot(dx,dy*.86)+.01,w=42/r+s,a=Math.atan2(dy,dx),n=mod(w,1.15),chair=g>h2(floor(w),floor(a*4),520),pr=r<7?-2:r<16?-1:0;let c=(chair?rouge:car)+clamp((floor(w/1.15)&1?2:1)+pr,0,5);if(n<.2)c=(chair?mort:car)+clamp(3+pr,0,5);if(chair&&g>.5&&mod(a*3+floor(w)*.7,1)<.12)c=rouge+clamp(3+pr,0,5);if(!chair&&dy>0&&abs(abs(dx/dy)-.42)<.05)c=blanc+clamp(4+pr,0,5);px(x,y,r<3?n_:c,1)}
  if(t>Z.gueule-.2){const R=RR,my=vy+R*.28,RY=R*mix(.82,.04,ferme);if(R<3){for(const z of[-1,1])px(vx+z*2,vy-1,blanc+5,1)}else{cercle(vx,my,R*1.22,n_,1,R*1.2);cercle(vx,my,R*1.18,rouge+2,1,R*1.16);cercle(vx-R*.05,my-R*.1,R*1.05,rouge+3,1,R*.98);cercle(vx,my,R,n_,1,max(1,RY));if(RY>8)cercle(vx,my+RY*.3,R*.6,rouge+1,1,RY*.5);
      for(let i=-5;i<=5;i++){const X=vx+i/5.6*R,e=RY*Math.sqrt(1-(i/5.6)**2),w=R*.1,l=R*(.32+h2(i,1,521)*.3);for(const z of[-1,1]){const y0=my+z*e;if(R>14)poly([[X-w-1,y0+z*1],[X+w+1,y0+z*1],[X,y0-z*(l+2)]],n_,1);poly([[X-w,y0],[X+w,y0],[X,y0-z*l]],blanc+5,1);if(w>2)poly([[X+w*.2,y0],[X+w,y0],[X,y0-z*l]],blanc+3,1)}}
      for(const z of[-1,1]){const ex=vx+z*R*.6,ey=vy-R*.98,r=max(1,R*.2);cercle(ex,ey,r+1,n_,1);cercle(ex,ey,r,blanc+5,1);if(r>2){cercle(ex,ey+r*.2,max(1,r*.4),rouge+3,1);cercle(ex,ey+r*.2,r*.15,n_,1)}}}}
  // montants, pupitre, manettes tirées par des cordes
  const by=floor(t*6)&1;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const b=min(x-6,101-x,y-14,122-y);if(b<0)px(x,y,b>-2?n_:b===-2?car+3:car+2,0)}rect(0,128,W,64,n_,0);rect(0,129,W,14,blanc+2,0);rect(0,129,W,2,blanc+3,0);rect(0,144,W,48,blanc+1,0);for(let i=0;i<9;i++){const on=h2(i,floor(t*3),522)>.5;rect(9+i*11,135,3,3,on?rouge+4:rouge+1,on?1:0)}
  for(const z of[-1,1]){const x=54+z*32+round(sin(q*2+z)*4),y=118+by;for(let i=-1;i<=1;i++)line(x+i*2,y,x+i*4-z*6,14,bois+5,1);calque(()=>line(54+z*32,130,x,y,blanc+4,0,2));calque(()=>cercle(x+1,y,3,rouge+3))}
  // lui, de dos
  const j=u>.2?(floor(t*14)&1):0;CL=null;dos(54+j,112,{});rendu((x,y)=>u>.5?0:y>170?-1:0,u>.3?(floor(t*12)&1?1:-1):0,u>.6?(floor(t*9)&1):0,choc3(t),floor(t*24))}

const CHOCS3=[[Z.plan,.1,.5],[Z.suite,.14,.6],[Z.retour,.1,.5],[Z.visage,.12,.6],[30.1,.15,.8],[Z.course,.2,1],[Z.face,.14,.7],[Z.course2,.14,.7],[Z.porte,.12,.6],[Z.cabine,.14,.7],[Z.gueule,.2,.8],[Z.avale-.08,.1,1.2],[Z.leve,.16,.7],[Z.noir,.12,.6]];
const choc3=t=>{for(const[a,d,g]of CHOCS3)if(t>=a&&t<a+d)return g*(1-(t-a)/d*.6);return 0};
function frame3(t){t=clamp(t,0,D3-.001);if(t>59.75){C.fill(n_);FX.fill(1);rendu(()=>0);return}(t<Z.plan?wagon3:t<Z.retour?plan4:t<Z.visage?wagon3:t<Z.course?visage4:t<Z.face?course3:t<Z.course2?couloir3:t<Z.cabine?course3:t<Z.avale?cabine3:wagon3)(t)}
window.FILM={dur:D3,sons:[],beats:Z,frame:frame3,ready:Promise.resolve(),jpg:t=>{frame3(t);return cv.toDataURL('image/jpeg',.96).split(',')[1]}};
