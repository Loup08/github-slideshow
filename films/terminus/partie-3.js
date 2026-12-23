/* TERMINUS, partie 3 : où va ce métro. Une minute. Utilise les outils, la palette et la crasse de film.js, et membre/os/pose de partie-2.js. */
const D3=60,T3={quai:2.6,quaif:5.6,reveil:6.1,plan:9,term:11,suite:12.1,nom:14.5,retour:17,n1:18.6,n2:20.9,n3:23,n4:25,yeux:26,visage:28,course:31.2,face:35,course2:38.6,porte:41.2,cabine:42.2,cotes:44.4,gueule:46.2,avale:50,ding:51.6,lumiere:53,leve:55.6,noir:58.6};
Object.assign(FT,{G:'0F10101711110F',H:'1111111F111111',V:'11111111110A04',Z:'1F01020408101F',Q:'0E11111115120D',L:'1010101010101F','0':'0E11131519110E','1':'040C040404040E','2':'0E11010204081F','7':'1F010204080808','3':'1F02040201110E','4':'02060A121F0202','-':'0000001F000000',':':'00040400040400','.':'00000000000C0C'});
const ORA=[206,112,44],CHAIR=[196,164,134],JEAN=[92,120,128],BOTTE=[58,48,44],NOIRO=[7,6,8];
const vac=(t,s)=>sin(t*5.1+s)*.6+sin(t*8.3+s*2)*.4; // le wagon qui brinquebale
/* lumière du wagon : des coupures franches, une par arrivée */
const COUPURES=[[T3.n1,.45],[T3.n2,.4],[T3.n3,.5],[T3.n4,.3]];
const neon3=t=>{if(t>T3.avale&&t<T3.lumiere)return 0;if(t>T3.noir)return 0;for(const[a,d]of COUPURES)if(t>=a&&t<a+d)return 0;if(t>T3.lumiere)return IO(at(t,T3.lumiere,1.2))*(h2(floor(t*10),1,300)<.12?.7:.95);if(t>T3.yeux&&t<T3.visage)return .5;for(const[a,d]of[[7.9,.12],[17.9,.1],[20.2,.12],[22.6,.1]])if(t>a&&t<a+d)return .3;return .95+.05*sin(t*50)};

/* ---------- le wagon, vu de face ---------- */
const FEN=(x,y)=>y>=86&&y<166&&(x<34||x>=46&&x<134||x>=146);
const WAG=(()=>{const a=new Float32Array(N*3),SA=A,SE=E;A=a;E=new Float32Array(N);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const m=.6+fb(x*.045,y*.04,310)*.75+(h2(x,y,311)-.5)*.12,dr=vn(x*.5,3,312)>.66&&y>60?.72:1;let c;
    if(y<30)c=[96*m,112*m,108*m];else if(y<276){const ro=fb(x*.05+4,y*.05,313);c=ro>.66?[130*m,70*m,40*m]:[112*m*dr,132*m*dr,126*m*dr];if(y%46===22)c=c.map(z=>z*.55)}
    else{const P=(x-90)/(y-190)*60;c=[92*m,86*m,80*m];if(mod(P,30)<1)c=[44,40,38]}px(x,y,c)}
  for(const[x0,x1]of[[-4,34],[46,134],[146,184]]){rect(x0-3,83,x1-x0+6,3,[44,46,44]);rect(x0-3,166,x1-x0+6,4,[60,62,58]);rect(x0-3,83,3,86,[44,46,44]);rect(x1,83,3,86,[44,46,44])}
  rect(18,33,144,24,[30,30,30]);rect(20,35,140,20,[9,8,9]);
  for(let i=0;i<5;i++){const x=5+i*34;poly([[x+3,178],[x+31,178],[x+33,184],[x+33,238],[x+1,238],[x+1,184]],[104,40,36],0,.7);rect(x+4,182,26,2,[142,64,50]);rect(x,238,34,12,[84,30,30],0,.7);rect(x,238,34,2,[150,70,54]);if(h2(i,3,314)>.5)line(x+10,200,x+19,222,[34,18,18],0,2)}
  rect(0,250,W,26,[30,28,30],0,.5);rect(0,276,W,2,[20,19,20]);
  // tags sur la paroi
  texte('QUI',6,67,[150,26,28],0,1,1);line(150,72,170,66,[140,146,76],0,2);line(152,66,166,74,[140,146,76],0,1);A=SA;E=SE;return a})();
const quaiX=t=>{const u=(t-4.1);return -(u*70+u*u*u*170)}; // le quai ralentit… puis repart
function vitres(t){const q=t>T3.quai&&t<T3.quaif,s=quaiX(t),v=70+510*(t-4.1)**2;
  for(let y=80;y<172;y++)for(let x=0;x<W;x++){let c,e;if(q&&abs(s)<560){const n=clamp(round(v/90),1,6);let r=0,g=0,b=0;for(let k=0;k<n;k++){const X=mod(floor(x-s+(k/n)*v/30),W),i=((y-22)*W+X)*3;r+=MUR[i];g+=MUR[i+1];b+=MUR[i+2]}c=[r/n*1.05,g/n*1.05,b/n];e=.8}
    else{const u=mod(x+t*620,430),l=exp(-abs(u-60)/26)*(y>98&&y<112?1:.16),k=vn((x+t*620)*.02,y*.2,315)*.1;c=[230*l+26*k,190*l+34*k,96*l+34*k];e=.9}
    px(x,y,c,e)}
  if(q&&abs(s)<420){const x=round(134+s);perso(x,206,.98,{croix:0,face:1,yeux:1,t})}}
const pose3=i=>{for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(!FEN(x,y)){const i=y*W+x,j=i*3;A[j]=WAG[j];A[j+1]=WAG[j+1];A[j+2]=WAG[j+2];E[i]=0;M[i]=0}};
/* panneau lumineux : texte défilant ou fixe */
function led(s,t0,t,fixe,c=[255,150,40]){CL=[22,158];const w=s.length*12,x=fixe===1?round(90-w/2)+1:round(158-(t-t0)*(fixe||84));texte(s,x,38,c,.95,2);CL=null;for(let y=35;y<55;y+=3)for(let x=20;x<160;x++){const i=(y*W+x)*3;A[i]*=.55;A[i+1]*=.55;A[i+2]*=.55}}
/* le voyageur, assis. tete : -1 endormi (tête tombée) … 0 droit ; regard : -1..1 ; blanc : yeux allumés */
function assis(x,y,t,{tete=0,regard=0,blanc=0,peur=0}={}){MK=1;const P=(p,c,a=.45)=>poly(p.map(q=>[x+q[0],y+q[1]]),c,0,a),b=sin(t*(peur?7:1.8))*(peur?.9:.8),tr=peur?round((h2(floor(t*20),1,316)-.5)*1.6):0,d=-tete;
  for(const s of[-1,1]){P([[s*5,-40],[s*16,-40],[s*14,-8],[s*6,-8]],JEAN.map(v=>v*.62));P([[s*2,-56],[s*19,-56],[s*21,-44],[s*18,-34],[s*6,-34],[s*2,-42]],JEAN.map(v=>v*1.12));P([[s*3,-12],[s*14,-12],[s*18,0],[s*3,0]],BOTTE,.3);line(x+s*4,y-1,x+s*17,y-1,[120,104,84])}
  P([[-13,-104-b],[13,-104-b],[21,-94-b],[25,-66],[23,-51],[-23,-51],[-25,-66],[-21,-94-b]],ORA,.5);line(x,y-100,x,y-53,[118,54,24]);for(let k=0;k<4;k++)px(x+2,y-92+k*12,[240,214,150]);
  for(const s of[-1,1]){P([[s*17,-96-b],[s*24,-84-b],[s*24,-62],[s*10,-52],[s*5,-58],[s*15,-68]],[176,90,34],.5);disc(x+s*6,y-54,4,CHAIR)}line(x-19,y-70,x-15,y-52,[120,56,26]);line(x+19,y-70,x+15,y-52,[120,56,26]);
  const hx=x+tr+d*4,hy=y-118-b+d*11;disc(hx,hy,16,[214,122,50],0,18);disc(hx,hy+2,13,[128,58,26],0,14);disc(hx,hy+3,11,CHAIR,0,12);
  for(let i=-10;i<=10;i++){const l=5+h2(i,2,317)*5+d*5;for(let k=0;k<l;k++)if(hypot(i,k-9)<13)px(hx+i,hy-8+k,[44,32,30])}
  if(d<.5){for(const s of[-1,1]){const ex=hx+s*5;if(blanc>0){disc(ex,hy+3,3.4*blanc+.6,[255,250,226],1);for(let k=0;k<blanc*12;k++)px(ex+(s>0?1:-1),hy+6+k,[236,226,196],.9)}else if(mod(t+.4,2.7)<.1||tete<-.25)line(ex-2,hy+4,ex+2,hy+4,[70,40,34]);else{const g=peur?3:2;disc(ex,hy+3,g,[246,240,220],.25);rect(ex+round(regard*1.6),hy+2,2,3,[14,12,14])}}rect(hx-2+round(regard),hy+10,4,peur?3:1,[84,30,30])}else rect(hx-3,hy+12,3,1,[110,60,50]);MK=0}
/* une ombre. tourne : la tête se penche vers le voyageur */
function ombre(x,y,s,t,{yeux=0,tourne=0,debout=0,k=0}={}){const b=vac(t,k)*.8,hx=x+tourne*5*s,hy=y-(debout?168:114)*s+b+abs(tourne)*2,c=NOIRO;MK=3;disc(hx,hy,10*s,c,0,13*s);poly([[x-5*s,hy+9*s],[x+5*s,hy+9*s],[x+20*s,hy+24*s],[x+22*s,hy+66*s],[x+18*s,y],[x-18*s,y],[x-22*s,hy+66*s],[x-20*s,hy+24*s]],c);if(debout)membre([x+16*s,hy+26*s],[x+(k%2?20:-4)*s,68],62*s,62*s,k%2?1:-1,5*s,c);MK=0;if(yeux)oeil(round(hx+tourne*2),round(hy),max(2,round(4*s)),t,k),s>1&&!(mod(t+k*.37,3.1)<.1)&&[-1,1].forEach(z=>rect(hx+tourne*2+z*round(4*s)-1,hy,3,2,[255,250,225],1))}
const FOULE=[[22,1,1.0],[158,2,1.02],[56,2,.98],[124,3,1.04]]; // place, vague d'arrivée, taille
const DEBOUT=[[-2,3,1.36],[184,3,1.42]];
function wagon(t){const I=neon3(t),q=floor(t*12)/12,fin=t>T3.avale,vague=fin?(t>T3.lumiere?3:0):t<T3.n1?0:t<T3.n2?1:t<T3.n3?2:3,tour=fin?at(t,T3.leve+1.2,.5):t>T3.n4?1:0;E.fill(0);M.fill(0);MK=0;const arret=t>T3.avale;
  if(arret)for(let y=80;y<172;y++)for(let x=0;x<W;x++)px(x,y,[4,4,6]);else vitres(t);pose3();
  rect(16,12,148,6,I>.1?[232,250,226]:[52,58,56],I>.1?min(1,I):0);rect(12,10,4,10,[60,62,60]);rect(164,10,4,10,[60,62,60]);
  // reflets dans la vitre : le tunnel se cache derrière une vague lueur
  if(t<T3.quai||t>T3.quaif)for(let y=88;y<164;y++)for(let x=46;x<134;x++)if((x+y)%37<2&&I>.1){const j=(y*W+x)*3;A[j]+=22;A[j+1]+=28;A[j+2]+=26}
  // barre et poignées
  rect(0,66,W,3,[150,158,148],0,.4);for(let i=0;i<6;i++){const x=14+i*30,a=vac(t,i*.4)*(arret?.05:.16),x1=x+sin(a)*20,y1=69+cos(a)*18;line(x,69,x1,y1,[60,56,52],0,2);for(let k=0;k<20;k++){const h=k/20*2*PI;px(x1+1+cos(h)*5,y1+5+sin(h)*5,[190,176,140])}}
  const sauve=t>T3.course&&!fin;
  for(const[i,[x,v,s]]of FOULE.entries())if(vague>=v)ombre(x,292,s,q,{k:i+1,tourne:tour*(x<90?1:-1)*(1.1),yeux:fin?t>T3.leve+.9+i*.12:t>T3.yeux+i*.22});
  const du=t<T3.reveil?-1:0;
  if(fin){const k=pose(q,[[0,[-1]],[T3.leve,[0]]])[0];if(vague)assis(90,292,q,{tete:k,blanc:k>-.3?1:0})}
  else{const k=t<T3.reveil?-1+.06*sin(q*2)+(t>4&&t<4.6?.12:0):pose(q,[[0,[-1]],[T3.reveil,[.12]],[T3.reveil+.35,[0]]])[0];const r=t<T3.reveil?0:t<9?pose(q,[[0,[0]],[6.8,[-1]],[7.5,[1]],[8.2,[0]]])[0]:t<T3.n1+.45?0:t<T3.n2+.4?-1:t<T3.n3+.5?pose(q,[[0,[-1]],[21.7,[1]]])[0]:pose(q,[[0,[1]],[24.1,[-1]],[25.5,[1]],[26.4,[-1]],[27.2,[1]]])[0];assis(90,292,q,{tete:k,regard:r,peur:t>T3.n1+.45})}
  for(const x of[37,142]){rect(x,58,3,218,[168,172,150],0,.4)}
  for(const[i,[x,v,s]]of DEBOUT.entries())if(vague>=v)ombre(x,330,s,q,{debout:1,k:i+7,tourne:tour*(x<90?1:-1),yeux:fin?t>T3.leve+1.3+i*.12:t>T3.yeux+.9+i*.2});
  // panneau
  if(t<6.2)led('TERMINUS - TOUT LE MONDE DESCEND',-.95,t);else if(t<T3.plan)t%.5<.34&&led('- - -',0,t,1);else if(!fin){const n=vague===0?'01':vague===1?'02':vague===2?'03':'07';led('A BORD : '+n,0,t,1,vague>2?[255,60,40]:undefined)}
  else if(t>T3.ding&&t<T3.lumiere+.9)led('QUAI ZERO',0,t,1,[255,60,40]);else if(t>T3.lumiere+.9)t<T3.leve+.75?led('PROCHAIN ARRET :',T3.lumiere+.9,t,140):t<59.3&&led('CHEZ TOI',0,t,1,[255,60,40]);
  const lq=t>T3.quai&&t<T3.quaif?exp(-((t-4.1)**2)*.9):0,le=t<T3.avale||t>T3.ding&&t<59.3?1:0,rouge=(t>=T3.n3&&!fin)||t>T3.leve+.6||t>T3.ding&&t<T3.lumiere+.9;
  lum((x,y,i)=>{const k=I*(.36+.92*exp(-y/230))*(1-.32*abs(x-90)/90)*(M[i]?1.12:.9),b=M[i]===1&&(!M[i-W]||!M[i-W-1])?I*.4:0,om=M[i]===3&&(M[i-W]!==3||M[i-1]!==3||M[i+1]!==3)?I*6.5*clamp(1.3-y/330):0,g=le*.55*exp(-hypot((x-90)*.5,max(0,y-50))/30),z=lq*.35*(y>168?exp(-(y-168)/70):.4),p=!FEN(x,y)&&t<T3.quai?0:0;return[.018+k*.94+b+om+g+z+p,.018+k+b+om*1.25+g*(rouge?.2:.55)+z,.024+k*.9+b*.8+om*1.1+g*.16+z*.7]});
  if(arret&&t<T3.lumiere)return;for(let i=0;i<16;i++){const u=mod(t*.06+h2(i,8,318),1),x=round(mod(h2(i,9,318)*W+t*5,W)),y=round(20+u*230),j=(y*W+x)*3;for(let c=0;c<3;c++)F[j+c]+=46*I}}

/* ---------- le plan de la ligne ---------- */
const GARES=[['MAISON',60],['TRAVAIL',122],['ENNUI',184],['TERMINUS',246]],QZ=556;
const trace=y=>62+(y<246?0:(vn(y*.045,1,320)-.5)*44*at(y,250,60)+(h2(floor(y/5),2,320)-.5)*5);
function plan3(t){E.fill(0);M.fill(0);const cam=mix(-6+t*2-18,QZ-214,IO(at(t,T3.suite+.25,2.3))),yT=mix(246,QZ,IO(at(t,T3.suite,2.45)));
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const Y=y+floor(cam),usure=clamp((Y-270)/200),m=.72+fb(x*.04,Y*.04,321)*.5+(h2(x,Y,322)-.5)*.08,r=fb(x*.03+5,Y*.03,323)+usure*.07-(Y>470?.12:0);let c=r>.68?[128*m,66*m,38*m]:[204*m,196*m,164*m].map(z=>z*(1-usure*.28));if(x<9||x>170)c=[62*m,66*m,64*m];if(x===9||x===170)c=[24,24,24];if(Y>268&&Y<272&&x>9&&x<170)c=[70,60,50];px(x,y,c)}
  const Y=y=>y-floor(cam);for(let y=20;y<246;y++)rect(57,Y(y),11,1,[92,112,50],0,.3);
  for(let y=246;y<yT;y++){const x=trace(y);for(let z=-4;z<=4;z++)if(h2(z,y,324)>abs(z)*.17)px(x+z,Y(y),[196+h2(z,y,325)*40,26,28],.1);if(h2(y,3,326)>.9)for(let k=0;k<8+h2(y,4,326)*20;k++)px(x+5+(h2(y,5,326)>.5?0:-9),Y(y)+k,[150,20,24])}
  if(t>T3.suite&&t<T3.suite+2.45)for(let i=0;i<22;i++){const a=h2(i,floor(t*24),327)*6.3,r=h2(i,floor(t*24),328)*20;px(trace(yT)+cos(a)*r,Y(yT)+sin(a)*r*.7,[255,214,130],1)}
  const g=t<9.9?1:t<T3.term?2:3,on=t%.5<.32;GARES.forEach(([n,y],i)=>{disc(62,Y(y),11,[34,32,32]);disc(62,Y(y),8,[226,218,186]);const act=t<T3.suite&&i===g;if(act&&on)disc(62,Y(y),6,[255,70,40],1);else if(i<g||t>=T3.suite)disc(62,Y(y),4,[92,112,50]);texte(n,79,Y(y)-(n.length>7?3:7),[36,32,32],0,n.length>6?1:2)});
  if(t>T3.suite){const x=trace(yT);disc(x,Y(yT),5,[255,70,40],1)}
  if(yT>QZ-2){const n=floor(at(t,T3.nom,1.1)*9.99),y=Y(QZ);disc(trace(QZ),y,15,[20,12,14]);disc(trace(QZ),y,12,[220,206,170],0,8);disc(trace(QZ),y,on||t>16?5:3,[190,20,26],.7);line(38,y-30,60,y-16,[190,24,28],0,2);for(const[s,k,yy]of[['QUAI',0,24],['ZERO',4,58]])[...s].forEach((c,i)=>{if(k+i<n)texte(c,26+i*33+(h2(i,k,329)-.5)*4,y+yy+(h2(i,k,330)-.5)*7,[150,10,16],.1,5),[...s].slice(0,max(0,n-k)).forEach((c,i)=>texte(c,27+i*33+(h2(i,k,329)-.5)*4,y+yy+1+(h2(i,k,330)-.5)*7,[214,24,28],.25,4))})}
  const I=t>T3.nom?(h2(floor(t*8),1,331)<.15?.6:1.05):.95;lum((x,y)=>{const k=I*clamp(1.16-hypot(x-96,y-110)/300,.12,1);return[k,k*.99,k*.86]})}

/* ---------- le visage du voyageur ---------- */
function visage3(t){const q=floor(t*12)/12,u=at(t,T3.visage,3),jx=round((h2(floor(t*18),1,340)-.5)*2),X0=84+jx,Y0=round(sin(q*6)*1.5);E.fill(0);M.fill(0);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const m=.55+fb(x*.03,y*.03,341)*.6;px(x,y,y>40&&y<230&&x>6&&x<174?[20*m,30*m,32*m]:[92*m,110*m,104*m])}
  for(const[i,x]of[14,46,78,112,150].entries()){disc(x,78+h2(i,1,342)*20,15,NOIRO,0,19);poly([[x-8,92],[x+8,92],[x+30,122],[x+30,H],[x-30,H],[x-30,122]],NOIRO);const y=80+h2(i,1,342)*20;for(const s of[-1,1])disc(x+s*6,y,2,[255,250,226],1)}
  MK=1;const P=(p,c,a=.45)=>poly(p.map(v=>[X0+v[0],Y0+v[1]]),c,0,a);
  P([[-44,232],[44,232],[84,262],[96,330],[-96,330],[-84,262]],ORA,.5);line(X0,238,X0,320,[118,54,24],0,2);for(let i=0;i<4;i++)rect(X0+4,Y0+250+i*22,4,4,[240,214,150]);
  P([[0,44],[32,54],[56,86],[63,138],[56,192],[36,232],[-36,232],[-56,192],[-63,138],[-56,86],[-32,54]],[216,120,48],.5);P([[0,64],[28,74],[45,104],[49,146],[42,190],[24,222],[-24,222],[-42,190],[-49,146],[-45,104],[-28,74]],[96,44,24],.5);
  P([[-36,108],[36,108],[41,140],[36,176],[20,206],[8,214],[-8,214],[-20,206],[-36,176],[-41,140]],CHAIR,.35);P([[-36,150],[-28,168],[-24,200],[-36,176]],[150,112,92],.3);
  for(let i=0;i<46;i++){const a=-42+i*1.85,l=30+h2(i,1,343)*26;for(let k=0;k<l;k++)px(X0+a+sin(k*.09+i)*2.4,Y0+84+k,h2(i,2,343)>.6?[74,54,46]:[42,31,30])}
  // les yeux glissent vers la droite, très lentement, puis restent bloqués
  const rg=pose(q,[[0,[-1]],[28.5,[0]],[29.1,[.7]],[29.9,[1]]])[0],cl=t>28.9&&t<28.98,op=t>30.2?1.25:1;for(const s of[-1,1]){const ex=X0+s*19,ey=Y0+146;disc(ex,ey,13,[128,88,76],0,11*op);disc(ex,ey,11,[240,234,212],.22,cl?.7:8.5*op);if(!cl){const a=ex+rg*6;disc(a,ey,4.6,[88,112,60],.1);disc(a,ey,t>30.2?1.5:2.6,[8,7,9]);rect(a-3,ey-3,2,2,[255,255,240],1)}for(let i=0;i<3;i++)line(ex+s*(9-i),ey-3+i*3,ex+s*(4+i),ey-1+i,[190,60,50]);line(ex-10,ey+13,ex+9,ey+14,[142,98,84]);line(ex-s*9,ey-16*op,ex+s*10,ey-13*op,[50,36,32],0,3)}
  line(X0-2,Y0+160,X0-5,Y0+176,[150,108,88],0,1);line(X0-5,Y0+176,X0+4,Y0+178,[132,88,74]);const o=1.5+at(t,30.1,.4)*6;disc(X0,Y0+193,8,[132,64,56],0,o+2);disc(X0,Y0+193,6,[34,14,18],0,o);if(o>4)rect(X0-4,Y0+193-o+1,9,2,[226,214,184]);
  for(const[a,b]of[[-30,122],[27,166],[-24,182]]){const d=round(mod(t*7+a,18));rect(X0+a,Y0+b+d,2,4,[226,236,226],.4)}
  // quelque chose se penche à son oreille
  MK=0;const cx=round(mix(232,152,IO(at(t,28.7,2.1)))),cy=round(146+(1-u)*14);disc(cx,cy,27,NOIRO,0,36);poly([[cx-6,cy+24],[cx+20,cy+20],[cx+60,cy+70],[cx+60,H],[cx-4,H],[cx-12,cy+80]],NOIRO);for(const s of[-1,1])disc(cx-7+s*8,cy-2,s<0?3:3.6,[255,250,226],1);if(t>30.1){const k=at(t,30.1,.3);for(let i=0;i<=26*k;i++)rect(cx-20+i,cy+14+round(sin(i/26*PI)*6),1,h2(i,1,344)>.4?4:2,[232,216,172],.9)}
  // buée
  lum((x,y,i)=>{const k=clamp(1.1-hypot(x-60,y-90)/230,.1,1)*(M[i]?1:.6),b=M[i]&&(!M[i-1]||!M[i-W])?.4:0,r=exp(-hypot(x-cx+30,y-cy)/40)*.25;return[k*.95+b+r,k+b+r*.9,k*.88+b*.8+r*.7]});
  for(let i=0;i<30;i++){const v=mod(t*.9+h2(i,1,345)*.4,1.1),x=round(X0+(h2(i,2,345)-.5)*40*v),y=round(Y0+200-v*20+h2(i,3,345)*14);const j=(y*W+x)*3;if(t<30.2)for(let c=0;c<3;c++)F[j+c]+=60*(1-v)}}

/* ---------- la course, de profil ---------- */
const BL=420,BANDE=(()=>{const c=new Float32Array(BL*H*3),SA=A,SE=E,SW=[];A=new Float32Array(N*3);E=new Float32Array(N);
  for(let u=0;u<BL;u++)for(let y=0;y<H;y++){const m=.6+fb(u*.05,y*.04,350)*.75+(h2(u,y,351)-.5)*.12;let k;if(y<34)k=[84*m,98*m,94*m];else if(y<268)k=fb(u*.05+3,y*.05,352)>.66?[130*m,70*m,40*m]:[108*m,126*m,120*m];else k=[92*m,86*m,80*m];
    if(u<34){k=y>60&&y<268?u<4||u>29?[34,34,34]:[8,8,10]:k.map(z=>z*.5)}else{const v=(u-34)%96;if(y>=84&&y<164&&v>8&&v<88)k=v<11||v>85||y<87||y>161?[40,42,40]:[14,20,22];if(y>=184&&y<250&&v>6&&v<90){k=y<240?[104*m,40*m,36*m]:[84*m,30*m,30*m];if((v-6)%28<2)k=[40,20,20]}if(y>=250&&y<268&&v>6&&v<90)k=[24,22,24];if(v<3&&y>34)k=[168*m,172*m,150*m]}
    if(y===268||y===269)k=[24,22,22];if(y===66||y===67)k=[150,158,148];c.set(k,(y*BL+u)*3)}A=SA;E=SE;return c})();
function coureur(x,y,ph,t){MK=1;const b=abs(sin(ph))*5,hy=y-46-b,sx=x+9,sy=y-78-b;const jambe=(p,c)=>{const f=[x+sin(p)*25,y-3-max(0,cos(p))*19];membre([x,hy],f,25,25,-1,6,c);poly([[f[0]-5,f[1]-4],[f[0]+3,f[1]-4],[f[0]+10,f[1]+1],[f[0]+9,f[1]+4],[f[0]-5,f[1]+4]],BOTTE)},bras=(p,c)=>{const m=[sx+sin(p)*22,sy+20-max(0,sin(p))*15];membre([sx,sy+4],m,16,16,1,5,c);disc(m[0],m[1],3.4,CHAIR)};
  jambe(ph+PI,JEAN.map(v=>v*.6));bras(ph,[140,70,28]);poly([[sx-8,sy-4],[sx+7,sy-4],[sx+10,sy+10],[x+10,hy+4],[x-8,hy+8],[x-22-sin(ph*2)*5,hy+7+cos(ph*2)*4],[x-14,hy-6],[sx-13,sy+8]],ORA,0,.5);jambe(ph,JEAN);bras(ph+PI,[190,100,38]);
  const hx=sx+5,yy=sy-15;disc(hx-2,yy,13,[214,122,50],0,14);poly([[hx-14,yy-4],[hx-24,yy-2+sin(ph*2)*3],[hx-12,yy+8]],[190,100,38]);disc(hx+4,yy+2,9,CHAIR,0,10);rect(hx+12,yy+2,3,3,CHAIR);rect(hx+1,yy-9,11,6,[44,32,30]);disc(hx+8,yy,2,[246,240,220],.4);px(hx+9,yy,[10,8,10]);rect(hx+8,yy+7,4,3,[60,20,22]);MK=0}
/* la créature au galop : tout en bras, bouche ouverte */
function galop(x,y,ph,t){MK=1;const b=sin(ph*2)*5,hx=x+48,hy=y-72+b,c=PEAU;const pat=(ax,ay,p,r,l,k)=>{const f=[ax+16+sin(p)*46,y-max(0,cos(p))*30];const m=membre([ax,ay],f,l,l,k,r,c);for(const z of[-3,0,3])line(f[0],f[1],f[0]+7+z,f[1]+3-abs(z),OS);return m};
  pat(x-46,y-78-b,ph+2.4,3.4,52,-1);pat(x+20,y-82+b,ph+PI,3.4,54,-1);for(let i=0;i<=22;i++){const u=i/22,r=u<.45?13:u<.55?9:11;disc(mix(x-50,x+24,u),y-80-sin(u*PI)*12+mix(-b,b,u),r,sale(PEAU,i*4,3,.6),0,r)}for(let i=0;i<6;i++)line(x-24+i*8,y-96+b*.4,x-20+i*8,y-74,OS);
  os(x+22,y-84+b,hx,hy,5,4,PEAU);poly([[hx-6,hy-16],[hx+10,hy-13],[hx+44,hy-6],[hx+46,hy],[hx+12,hy+4],[hx+40,hy+20],[hx+34,hy+25],[hx-2,hy+14],[hx-10,hy+2]],PEAU,0,.5);poly([[hx+12,hy+3],[hx+44,hy+1],[hx+38,hy+18]],[170,20,24],.9);for(let i=0;i<6;i++){line(hx+16+i*5,hy+2,hx+17+i*5,hy+7,[230,214,170],.7);line(hx+18+i*4,hy+7+i*2,hx+19+i*4,hy+3+i*2,[230,214,170],.7)}disc(hx+12,hy-6,4,[9,6,8]);rect(hx+12,hy-7,3,3,[255,250,226],1);for(let i=0;i<3;i++){const a=hx+16+i*10;line(a,hy-10,a-3,hy-19,OS);disc(a-3,hy-20,2,OS)}
  for(let i=0;i<5;i++){let u=hx-6,v=hy-4+i*3;for(let k=0;k<30;k++){u-=1.8;v+=sin(t*14+k*.4+i*1.7)*1.1;px(u,v,CORDE)}}
  pat(x-46,y-78-b,ph,4,52,-1);pat(x+20,y-82+b,ph+.6,4.2,54,-1);MK=0}
function course(t){const q=floor(t*15)/15,ph=q*11.5,s=t*300,fin=t>T3.course2,app=fin?at(t,T3.course2,2.4):at(t,T3.course,3.6);E.fill(0);M.fill(0);MK=0;const bloc=t>T3.porte?1:0,sc=bloc?T3.porte*300:s;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){let r=0,g=0,b=0;const n=bloc?1:4;for(let k=0;k<n;k++){const u=mod(floor(x+sc+k*2.6),BL),j=(y*BL+u)*3;r+=BANDE[j];g+=BANDE[j+1];b+=BANDE[j+2]}px(x,y,[r/n,g/n,b/n])}
  // des ombres assises, qui suivent des yeux
  for(let i=-1;i<4;i++){const id=floor(sc/96)+i,x=id*96+44-sc;if(mod(id*96+44,BL)<60||h2(id,1,353)<.25)continue;disc(x,166,11,NOIRO,0,14);poly([[x-6,176],[x+6,176],[x+20,192],[x+20,250],[x-20,250],[x-20,192]],NOIRO);const o=clamp((118-x)*.05,-1,1);for(const z of[-1,1])rect(x+z*4+o*3-1,165,2,2,[255,250,226],1)}
  const nx=mod(-sc,150);for(let i=-1;i<3;i++){const x=nx+i*150;rect(x,20,88,5,x+44>58?[232,250,226]:[40,44,44],x+44>58?1:0)}
  const cx=bloc?122+at(t,T3.porte,.25)*10:112+sin(q*2)*4,mx=(fin?mix(-34,6,app):mix(-120,-14,IO(app)))+sin(q*3)*4;
  galop(mx,286,ph*.86,q);
  if(bloc){rect(146,64,34,206,[70,76,74],0,.5);rect(148,68,40,198,[108,34,34],0,.6);rect(154,92,26,40,[10,10,12]);texte('0',160,98,[232,34,32],.8,3);rect(152,170,4,14,[190,176,130])}coureur(cx,288,bloc?ph*.4:ph,q);
  for(const v of[0,1]){const x=round(mod(v*210-sc*1.5,420)-60);rect(x,0,7,H,[20,22,22],0,.3)}
  lum((x,y,i)=>{const l=clamp((x-(fin?34:mix(-50,34,at(t,T3.course,2.6))))/70),k=l*(.34+.7*exp(-y/170)),m=M[i],b=m&&(!M[i+1]||!M[i-W])?.42*(.25+l):0,z=exp(-hypot(x-mx-78,y-222)/46)*(m?.95:.6);return[.03+k*.95+b+z,.03+k+b*.95+z*.2,.035+k*.9+b*.8+z*.16]})}

/* ---------- la course, de face : le couloir s'éteint derrière ---------- */
function couloir(t){const q=floor(t*15)/15,u=at(t,T3.face,T3.course2-T3.face),s=t*5.2,vx=90+sin(q*3.1)*5,vy=118+abs(sin(q*11.5))*4,noirZ=mix(9,3.1,u);E.fill(0);M.fill(0);MK=0;const Z=new Float32Array(N);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const dx=(x+.5-vx)/92,dy=(y+.5-vy)/92,zx=1/max(.001,abs(dx)),zy=dy>0?1.5/dy:.95/max(.001,-dy),z=min(zx,zy),w=z+s,X=dx*z,Y=dy*z;Z[y*W+x]=z;let c,e=0;const m=.62+vn(w*5,(zx<zy?Y:X)*9,360)*.6;
    if(zx<zy){const v=mod(w,2.4);c=[108*m,126*m,120*m];if(Y>-.42&&Y<.35&&v>.25&&v<2.1)c=v<.32||v>2.03||Y<-.38||Y>.31?[44,46,44]:[12,18,20];if(Y>.52&&Y<1.2&&v>.25&&v<2.1)c=mod(v,.62)<.05?[36,18,18]:[112*m,40*m,36*m];if(Y>=1.2)c=[26,24,26];if(v<.06)c=[176,178,154];if(mod(w,9.6)<.3)c=[10,10,12]}
    else if(dy>0){c=[96*m,90*m,82*m];if(mod(w,.6)<.06||abs(X)>.72)c=[44,42,42]}
    else{c=[84*m,98*m,94*m];if(abs(X)<.16&&mod(w,2.4)<1.7){const on=z<noirZ;c=on?[232,250,226]:[34,38,38];e=on?1:0}}
    px(x,y,c,e)}
  // la créature remplit le couloir
  const mz=mix(6.4,2.35,IO(u)),k=92/mz,cx=vx+sin(q*7)*5,cy=vy+k*.1;MK=1;for(const z of[-1,1])for(const[a,b,p]of[[.95,-.55,0],[.95,1.05,1.6],[.6,1.45,3.1]]){const d=sin(q*11.5*.9+p+z)*.16;const f=[vx+z*a*k,vy+(b+d)*k];membre([cx+z*k*.16,cy+k*.32],f,k*.72,k*.72,z*(b<0?-1:1)*-1,max(1.2,k*.05),PEAU);for(const j of[-1,0,1])line(f[0],f[1],f[0]-z*k*.06+j*k*.07,f[1]+k*.12,OS)}
  const h=k/54,P=(p,c,e=0)=>poly(p.map(v=>[cx+v[0]*h,cy+v[1]*h]),c,e,.6),o=.7+.3*sin(q*13);P([[-24,-32],[-14,-38],[-3,-31],[3,-31],[14,-38],[24,-32],[27,0],[20,34+o*16],[8,46+o*16],[-8,46+o*16],[-20,34+o*16],[-27,0]],PEAU);for(const z of[-1,1]){disc(cx+z*11*h,cy-8*h,8*h,[9,6,8],0,9*h);disc(cx+z*11*h,cy-7*h,max(1,2*h),[255,250,226],1);for(let i=0;i<3;i++)line(cx+z*26*h,cy+(-24+i*11)*h,cx+z*36*h,cy+(-26+i*11)*h,OS,0,max(1,round(h*2)))}
  const mr=(5+o*13)*h;disc(cx,cy+24*h,13*h,[186,20,26],.9,mr);for(let i=-3;i<=3;i++){const x=cx+i*3.6*h,e=mr*Math.sqrt(max(0,1-(i*3.6/13)**2)),l=5*h;for(let j=0;j<l;j++)for(let w=0;w<max(1,2.4*h*(1-j/l));w++){px(x+w,cy+24*h-e+j,[232,216,172],.8);px(x+w,cy+24*h+e-j,[232,216,172],.8)}}for(let i=-2;i<=2;i++)line(cx+i*4*h,cy+24*h-mr,cx+i*4*h+sin(t*150+i)*h,cy+70*h,CORDE,.6);
  // le voyageur, plein cadre
  const X0=round(90+sin(q*5.7)*4),ph=q*11.5,Y0=round(250-abs(sin(ph))*7);const R=(p,c,a=.45)=>poly(p.map(v=>[X0+v[0],Y0+v[1]]),c,0,a);
  for(const z of[-1,1]){const l=max(0,sin(ph+(z>0?PI:0)));os(X0+z*9,Y0+8,X0+z*12,Y0+40-l*10,8,8,JEAN);os(X0+z*12,Y0+40-l*10,X0+z*10,Y0+78-l*34,7,6,JEAN.map(v=>v*(l>.3?.7:1)));disc(X0+z*10,Y0+80-l*34,8,BOTTE,0,l>.3?9:6)}
  R([[-16,-48],[16,-48],[25,-38],[24,-4],[30+sin(ph)*4,22],[-30+sin(ph)*4,22],[-24,-4],[-25,-38]],ORA,.5);line(X0,Y0-46,X0,Y0+20,[118,54,24],0,2);for(const z of[-1,1]){const l=sin(ph+(z>0?0:PI));const f=[X0+z*(22-l*8),Y0-14-l*16];membre([X0+z*21,Y0-38],f,20,20,-z,6.5,[190,100,38]);disc(f[0],f[1],5,CHAIR)}
  const hy=Y0-68;disc(X0,hy,20,[214,122,50],0,22);disc(X0,hy+2,16,[112,50,24],0,18);disc(X0,hy+4,13.5,CHAIR,0,15);for(let i=-13;i<=13;i++)for(let j=0;j<7+h2(i,1,361)*6;j++)if(hypot(i,j-9)<16)px(X0+i,hy-10+j,[44,32,30]);const re=t>36.6&&t<37.3?1:0;for(const z of[-1,1]){disc(X0+z*6,hy+4,4,[246,240,220],.3,3.6);rect(X0+z*6-1+re*2,hy+3,2,3,[10,8,10])}disc(X0,hy+13,4,[50,16,20],0,3+abs(sin(ph))*1.6);rect(X0-2,hy+11,5,1,[226,214,184]);MK=0;
  lum((x,y,i)=>{const z=Z[i];if(M[i]===1){const pl=hypot((x-X0)*.9,(y-(Y0-10))*.55)<52&&y>hy-24,b=!M[i-W]||!M[i-1]||!M[i+1]?.35:0;if(pl)return[1*clamp(1.1-(y-140)/330)+b,.98*clamp(1.1-(y-140)/330)+b*.6,.86*clamp(1.1-(y-140)/330)+b*.4];const g=exp(-hypot(x-cx,y-cy-24*h)/(30*h+8));return[.32+g*.95+b,.26+g*.22+b*.6,.24+g*.18+b*.5]}
    const on=clamp((noirZ-z)*1.1+.2),k=(on*(.95/(1+z*.12))),g=.55*exp(-hypot(x-cx,y-cy)/(k*20+46))*(1-on);return[.02+k*.95+g,.02+k+g*.16,.025+k*.9+g*.14]})}

/* ---------- la cabine : ce qu'il y a au bout de la ligne ---------- */
function cabine(t){const q=floor(t*15)/15,g=IO(at(t,T3.cotes,1.6)),u=at(t,T3.gueule,T3.avale-T3.gueule),s=t*3.1,vx=90+sin(t*1.3)*6*(1-u),vy=128,ferme=IO(at(t,T3.avale-.42,.34));E.fill(0);M.fill(0);MK=0;
  const R=mix(4,190,Math.pow(u,2.3)),vis=IO(at(t,T3.gueule-.3,1));
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const dx=x-vx,dy=y-vy,r=hypot(dx,dy*.86)+.01,z=70/r,w=z+s,a=Math.atan2(dy,dx),m=.55+vn(w*4,a*6+20,370)*.7,anneau=mod(w,1.15);let c=[mix(76,120,g)*m,mix(84,30,g)*m,mix(80,30,g)*m];
    if(anneau<.17+.1*g)c=g>.02?[mix(130,176,g)*m,mix(136,140,g)*m,mix(120,104,g)*m]:[130*m,136*m,120*m];if(g<.6&&dy>0&&(abs(abs(dx/dy)-.42)<.05))c=[176,176,160];
    if(g>.3){const v=vn(a*9+sin(w*.8),w*.6,371);if(v>.72)c=[150,30,34]}
    const f=clamp(1.5/(z*.62+.5),0,1.1)*(1+.3*sin(w*2));let e=.95;if(g<.7&&abs(abs(a)-PI)*r<4+r*.03&&mod(w,3.4)<.5)c=[255,214,120].map(v=>v/max(.2,f));px(x,y,c.map(v=>v*f*(.55+.45*clamp(r/60))),e)}
  // la gueule au fond du tunnel
  if(vis>0){const my=vy+R*.28,RX=R*1.0,RY=R*mix(.82,.05,ferme);for(let y=max(0,floor(my-R*1.3));y<min(H,my+R*1.3);y++)for(let x=max(0,floor(vx-R*1.25));x<min(W,vx+R*1.25);x++){const a=(x-vx)/(RX*1.22),b=(y-my)/(R*1.2),d=a*a+b*b;if(d<1&&vis>h2(x,y,372)*.9){const i=((x-vx)/RX)**2+((y-my)/max(1,RY))**2;if(i<1){const k=(1-i);px(x,y,[30+130*(1-k)**2,5,9],1)}else{const m=.5+fb(x*.06,y*.06,373)*.7;px(x,y,[168*m,42*m,42*m],.95)}}}
    if(R>7)for(let i=-7;i<=7;i++){const X=i/7.6*RX,e=RY*Math.sqrt(1-(i/7.6)**2),w=RX*.115,l=R*(.30+h2(i,1,374)*.34);for(const z of[-1,1])for(let j=0;j<l;j++){const n=w*(1-j/l);for(let v=-n;v<=n;v++){const Y=my+z*(e-j+R*.04);px(vx+X+v,Y,[232*(1-.35*j/l*0),214,166].map(p=>p*(.72+.28*(v<0?1:.55))),.95)}}}
    if(R>5)for(const z of[-1,1]){const ex=vx+z*R*.62,ey=vy-R*1.02,r=max(1.5,R*.2);if(r>2)disc(ex,ey,r*1.35,[12,5,7],1);disc(ex,ey,r,[255,250,226],1);if(r>5){disc(ex,ey+r*.2,r*.32,[176,16,22],1);disc(ex,ey+r*.2,r*.12,[8,4,6],1)}}}
  // le pare-brise, le pupitre, les cordes qui conduisent
  const by=round(vac(t,2)*1.2);MK=2;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const b=min(x-8,171-x,y-26,206-y);if(b<0){const m=.6+fb(x*.05,y*.05,375)*.7;px(x,y,b>-3?[30,32,32]:[70*m,80*m,78*m])}}
  poly([[0,214+by],[W,214+by],[W,250],[0,250]],[60,64,62],0,.5);poly([[0,224+by],[W,224+by],[W,H],[0,H]],[36,38,40],0,.5);for(let i=0;i<9;i++)disc(22+i*17,219+by,2.4,h2(i,floor(t*3),376)>.5?[255,70,40]:[70,24,22],h2(i,floor(t*3),376)>.5?.9:0);
  for(const[x,a]of[[46,sin(t*2.1)],[134,sin(t*1.7+1)]]){const x1=x+a*9,y1=196+by;line(x,220+by,x1,y1,[150,150,132],0,3);disc(x1+1,y1,5,[150,28,30]);for(let i=0;i<3;i++)for(let y=26;y<y1;y++)px(x1+(i-1)*3+sin(t*120+y*.1+i)*1.2+(x<90?-1:1)*(y1-y)*.1,y,CORDE,.55)}
  // le voyageur de dos, minuscule devant ça
  MK=1;const X0=90+(u>0?round((h2(floor(t*20),1,377)-.5)*2):0),Y0=round(mix(6,0,at(t,T3.cabine,.4)))+by;poly([[X0-18,232+Y0],[X0+18,232+Y0],[X0+31,246+Y0],[X0+36,H],[X0-36,H],[X0-31,246+Y0]],ORA,0,.5);disc(X0,214+Y0,19,[206,112,44],0,22);line(X0,193+Y0,X0,234+Y0,[120,56,26]);line(X0-15,234+Y0,X0+15,234+Y0,[120,56,26],0,2);MK=0;
  lum((x,y,i)=>{const m=M[i],rr=vis*(.25+u*.9),b=m===1&&(!M[i-W]||!M[i-1]||!M[i+1]||M[i-W]!==1&&m===1)?.55+rr*.6:0;const k=m===1?.36:.30;return[k+b+rr*.45*exp(-abs(y-200)/70),k*.95+b*mix(.9,.3,vis)+rr*.06,k*.85+b*mix(.7,.26,vis)+rr*.05]});
  if(ferme>=1)F.fill(0)}

const CHOCS3=[[T3.plan,.1,.5],[T3.suite,.14,.6],[T3.retour,.1,.5],...COUPURES.map(([a,d])=>[a+d,.1,.5]),[T3.visage,.12,.6],[30.1,.12,.5],[T3.course,.2,1],[T3.face,.14,.7],[T3.course2,.14,.7],[T3.porte,.12,.6],[T3.cabine,.14,.7],[T3.gueule,.2,.8],[T3.avale-.08,.1,1.2],[T3.leve,.16,.7],[T3.noir,.12,.6]];
function frame3(t){t=clamp(t,0,D3-.001);let gl=0;for(const[a,d,g]of CHOCS3)if(t>=a&&t<a+d)gl=max(gl,g*(1-(t-a)/d*.6));
  const p=t<T3.plan?wagon:t<T3.retour?plan3:t<T3.visage?wagon:t<T3.course?visage3:t<T3.face?course:t<T3.course2?couloir:t<T3.cabine?course:t<T3.avale?cabine:wagon;p(t);
  sortie(t,gl,t<T3.plan?.75:t<T3.retour?.5:t<T3.visage?.75:t<T3.course?.6:t<T3.cabine?1.7:t<T3.avale?.8+at(t,T3.gueule,3)*2.6:0,59.75)}
window.FILM={dur:D3,sons:[],beats:T3,frame:frame3,ready:Promise.resolve(),jpg:t=>{frame3(t);return cv.toDataURL('image/jpeg',.96).split(',')[1]}};
