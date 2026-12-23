/* TERMINUS, partie 2 : ce qu'il y a dans l'étui. Utilise le décor, la lumière et la palette de film.js. */
const D2=19.2,T2={allume:.95,bras1:1.6,bras2:2.35,large1:3.4,visage:6.9,bouche:7.55,riff:8.9,plan2:10.2,plan3:11.51,plan4:12.49,corde:13.15,enfile:14.1,dos:14.75,trait1:15.15,trait2:15.6,large2:16.15,clac:16.85,gronde:17.5};
const COUPS=[8.9,9.39,9.55,9.88,10.2,10.86,11.18,11.51,12.0,12.16,12.49];
const lampe2=t=>{if(t<T2.allume)return 0;const f=h2(floor(t*12),1,170);for(const[a,b]of[[.95,1.02],[1.1,1.25],[1.42,1.5],[5.9,6.02],[6.6,6.85],[13.15,13.35],[14.05,14.3],[16.15,16.3],[18.1,18.25]])if(t>a&&t<b)return .1+f*.25;if(t>T2.riff&&t<T2.corde)return .55+.5*coup(t);if(t>T2.corde&&t<T2.dos)return .62;return .92+.08*sin(t*50)};
const coup=t=>{let v=0;for(const c of COUPS)if(t>=c)v=exp(-(t-c)*7);return v};
/* mouvement sec : la pose est tenue, puis claque vers la suivante */
const pose=(t,K)=>{let i=0;while(i<K.length-1&&t>=K[i+1][0])i++;const a=K[max(0,i-1)][1],b=K[i][1],k=clamp((t-K[i][0])/.28),e=k>=1?1:1+2.9*Math.pow(k-1,3)+1.9*Math.pow(k-1,2);return b.map((v,j)=>mix(a[j],v,i?e:1))};
const os=(x0,y0,x1,y1,r0,r1,c,e=0,a=.5)=>{const n=max(1,Math.ceil(hypot(x1-x0,y1-y0)));for(let i=0;i<=n;i++){const u=i/n;const x=mix(x0,x1,u),y=mix(y0,y1,u),r=mix(r0,r1,u);disc(x,y,r,a?sale(c,round(x),round(y),a):c,e)}};
const membre=(a,b,la,lb,s,r,c)=>{const dx=b[0]-a[0],dy=b[1]-a[1],d=clamp(hypot(dx,dy),1,la+lb-.5),th=Math.atan2(dy,dx),k=Math.acos(clamp((la*la+d*d-lb*lb)/(2*la*d),-1,1))*s,m=[a[0]+cos(th+k)*la,a[1]+sin(th+k)*la];os(a[0],a[1],m[0],m[1],r,r*.72,c);os(m[0],m[1],b[0],b[1],r*.8,r*.5,c);disc(m[0],m[1],r*.95,c);return m};
const PEAU=[150,132,116],OS=[178,162,128],CORDE=[240,226,176];

/* ---------- la créature en pied : corps de guitare, long manche, tête à mécaniques ---------- */
/* 14 nombres : bassin, poitrine, tête, main g, main d, pied g, pied d */
const POSES=[[3.4,[134,254,130,240,125,232,112,282,156,284,133,276,137,276]],[3.95,[132,242,118,238,103,244,92,288,144,290,134,276,138,278]],[4.45,[124,220,102,232,86,247,68,288,112,294,142,284,124,288]],[4.95,[116,216,96,222,82,214,60,284,122,290,134,288,112,290]],[5.4,[106,206,98,168,95,146,58,232,142,238,122,290,88,288]],[6.05,[98,190,93,128,90,88,52,218,134,222,116,290,78,288]]];
function bete(P,t,{jeu=0,bouche=0}={}){MK=1;const[bx,by,cx,cy,hx,hy,g0,g1,d0,d1,p0,p1,q0,q1]=P,vib=jeu*coup(t);
  membre([bx-4,by],[p0,p1],54,54,p0<bx?1:-1,3.4,PEAU.map(v=>v*.7));membre([bx+4,by],[q0,q1],54,54,q0<bx?1:-1,3.8,PEAU);for(const[x,y]of[[p0,p1],[q0,q1]])for(const k of[-4,0,4])line(x,y,x+k*1.6,y+3,PEAU);
  membre([cx-9,cy+3],[g0,g1],54,56,1,2.7,PEAU.map(v=>v*.7));
  // caisse : épaules, taille, hanches
  const n=26;for(let i=0;i<=n;i++){const u=i/n,x=mix(cx,bx,u),y=mix(cy,by,u),r=u<.45?mix(8,12,sin(u/.45*PI*.62)):mix(8.2,14,sin((u-.45)/.55*PI*.7));disc(x,y,r*(u>.42&&u<.52?.88:1),sale(PEAU,round(x),round(y),.6),0,4)}
  const dx=bx-cx,dy=by-cy,L=hypot(dx,dy)||1,ux=dx/L,uy=dy/L;
  for(let i=0;i<5;i++){const u=.16+i*.125,x=cx+dx*u,y=cy+dy*u,w=9-abs(i-1.5);for(let k=-w;k<=w;k++)if(abs(k)>2.5)px(round(x-uy*k),round(y+ux*k+k*k*.035),OS)}
  const rx=cx+dx*.36,ry=cy+dy*.36;disc(rx,ry,3.6,[30+vib*180,10,12],.35+.6*vib,L>30?5:3);
  // manche et tête
  os(cx,cy,hx,hy+6,3.4,2.6,PEAU);for(let i=1;i<6;i++){const u=i/6;line(mix(cx,hx,u)-2,mix(cy,hy+6,u),mix(cx,hx,u)+2,mix(cy,hy+6,u),OS)}
  const inc=clamp((hx-cx)*.02,-.5,.5);poly([[hx-6,hy-11],[hx-2,hy-8],[hx+2,hy-8],[hx+6,hy-11],[hx+6,hy+2],[hx+3.5,hy+9+bouche*5],[hx-3.5,hy+9+bouche*5],[hx-6,hy+2]],PEAU,0,.5);for(const s of[-1,1])for(let i=0;i<3;i++){const y=hy-8+i*5;px(hx+s*7,y,OS);px(hx+s*8,y,OS);px(hx+s*9,y-1,OS);px(hx+s*9,y,OS)}
  if(bouche>0)disc(hx,hy+6+bouche*2,2.6,[150,18,20],.9,1+bouche*4.5);
  for(const k of[-1,0,1]){const N2=40;for(let i=0;i<=N2;i++){const u=i/N2,x=mix(hx,bx,u)+k*1.7+vib*sin(u*PI*3+t*160+k)*2.2*sin(PI*u),y=mix(hy+5,by-2,u);if(i%2||vib>.1)px(round(x),round(y),CORDE,.35+.6*vib)}}
  // des cordes cassées pendent dans le dos
  for(let j=0;j<4;j++){let x=cx+(j-1.5)*4,y=cy-2;for(let i=0;i<15;i++){x+=(j-1.5)*.5+sin(t*3+i*.5+j*2)*.7;y+=i<4?-1.6:1.5;px(round(x),round(y),[150,140,104])}}
  oeil(round(hx),round(hy-1),2,t,2);px(round(hx)-2,round(hy)-2,[255,250,225],1);px(round(hx)+2,round(hy)-2,[255,250,225],1);
  if(jeu){membre([cx+9,cy+3],[rx+6+sin(COUPS.filter(c=>c<=t).length*PI)*1,ry+(COUPS.filter(c=>c<=t).length%2?7:-7)*min(1,(1-vib)*2)],54,56,-1,3,PEAU)}else membre([cx+9,cy+3],[d0,d1],54,56,-1,3,PEAU);
  for(const[x,y]of jeu?[[g0,g1]]:[[g0,g1],[d0,d1]])for(const k of[-2,-1,0,1,2])line(x,y,x+k*2.4,y+6-abs(k),OS);MK=0}

/* ---------- plan large ---------- */
function tag(t){const nuit=t>T2.plan4&&t<T2.enfile+.05;if(!nuit&&!(t>T2.riff&&t<T2.corde))return;const e=nuit?.95:coup(t)*.9;if(nuit){for(let y=122;y<149;y++)for(let x=115;x<170;x++){const j=(y*W+x)*3;for(let c=0;c<3;c++)A[j+c]=NU[j+c]}}else for(const[m,x,y]of[['PERSONNE',119,124],['NE',131,137]])texte(m,x,y,[232,34,32],e,1,1);texte('DESCEND',122,150,[255,52,44],e,1,1)}
function large_2(t){const q=floor(t*12)/12,I=lampe2(t);A.set(MUR);E.fill(0);M.fill(0);tag(t);
  const heurt=t>6.05?exp(-(t-6.05)*.8)*(t<8?1:0):0,bal=sin(t*2.6)*.05+sin((t-6.05)*5)*.3*heurt+(t>T2.riff&&t<T2.dos?sin(t*4.8)*.2:0)+(t>T2.gronde?sin(t*5.2)*.18*at(t,T2.gronde,1.5):0),lx=90+sin(bal)*30,ly=40+cos(bal)*26;
  line(90,40,lx,ly-6,[20,18,18]);poly([[lx-3,ly-7],[lx+3,ly-7],[lx+11,ly],[lx-11,ly]],[74,84,58],0,.5);rect(lx-5,ly,10,2,I>.05?[255,246,190]:[40,38,34],I>.05?min(1,I+.15):0);
  const ouvert=t<T2.large2?1:1-IO(at(t,T2.clac-.4,.36));etui(134,280,ouvert,0);let pers=0;
  if(t<T2.visage)bete(pose(q,POSES),q);
  else if(t<T2.corde)bete([98,190,93+sin(q*9)*3,128+coup(t)*5,90+sin(q*9+.6)*7,88+coup(t)*13,60,sin(q*7)*6+146,0,0,120,290,72,288],t,{jeu:1,bouche:coup(t)});
  else if(t<T2.enfile)bete(pose(q,[[T2.corde,[98,192,92,136,89,108,66,216,122,220,120,290,72,288]],[13.45,[92,214,86,180,84,166,66,262,110,262,112,289,66,288]],[13.75,[82,246,78,232,76,224,58,284,96,284,98,287,58,286]]]),q);
  else{const k=t<T2.dos?at(t,T2.enfile,.55):1,h=floor(k*7)/7;perso(76,284+round((1-h)*2),mix(.62,1,h),{croix:t>T2.dos?1:0,t:q,vent:t>T2.gronde?at(t,18,1)*(.6+.4*sin(q*17))*.7:0});pers=1;if(k<1)for(let i=0;i<30;i++){const u=mod(t*2.2+h2(i,1,171),1),a=h2(i,2,171)*6.3;px(76+cos(a)*30*(1-u),250+sin(a)*34*(1-u),[14,11,13])}}
  // carreaux arrachés du mur à chaque accord
  if(t>T2.riff&&t<T2.corde+.6)COUPS.forEach((c,j)=>{const u=t-c;if(u<0||u>.85)return;for(let i=0;i<4;i++){const s=h2(i,j,172)<.5?-1:1,x=90+s*(38+h2(i,j,173)*44)+s*u*20,y=80+h2(i,j,174)*100+u*u*330-u*28;if(y<300)rect(x,y,4+h2(i,j,175)*4,3+h2(i,j,176)*3,[150,146,122],0,.4)}});
  eclaire(t,q,I,lx,ly,bal,0,400,0,pers?(t>T2.gronde?t-T2.gronde+T.gronde:0):20);
  // onde de choc
  if(t>T2.riff&&t<T2.corde)for(const c of COUPS){const u=t-c;if(u<0||u>.4)continue;const R=u*330;for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2){const d=abs(hypot(x-94,(y-152))-R);if(d<4&&h2(x,y,floor(t*24))<.55*(1-u/.4)){const j=(y*W+x)*3;F[j]+=90;F[j+1]+=66;F[j+2]+=40}}}}

/* ---------- gros plans ---------- */
function fond(dim=1){for(let y=0;y<H;y++)for(let x=0;x<W;x++){const R=floor(y/27),o=(R&1)*24,gx=(x+o)%48,gy=y%27,v=h2(floor((x+o)/48),R,111),m=clamp(1.3-fb(x*.03,y*.012,112)*1.05-(vn(x*.22,2,113)>.66?.35:0),.2,1)*dim;px(x,y,gx<2||gy<2?[44*dim,42*dim,34*dim]:[150,146,120].map(z=>z*m*(.8+v*.25)))}}
function lum(f){for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){const l=f(x,y,i),j=i*3,e=E[i];for(let c=0;c<3;c++)F[j+c]=A[j+c]*(l[c]*(1-e)+e)}}
const bord=i=>M[i]&&(!M[i-1]||!M[i+1]||!M[i-W]);
/* 1. les mains sortent de l'étui */
function etui_2(t){const k=1+IO(at(t,1.6,1.5))*.42,I=lampe2(t),e=t<.32?1:t<.42?.12:1,noir=t<T2.allume;etuiGros(17,{I,k,noir,e:noir?e:0,fn(){if(noir)return;const g=k*15,q=floor(t*12)/12,tr=()=>round((h2(floor(t*12),3,177)-.5)*1.6);
  // l'autre main agrippe le bord gauche
  if(t>1.3)for(let i=0;i<4;i++){const y=196+i*8+tr(),x=round(90-3-g*1.25),l=round(13*at(t,1.3,.15));rect(x-l,y,l,4,[196,180,150],0,.4);rect(x-l,y+1,3,2,[60,30,30])}
  const bras=(t0,x1,y1,s,x0)=>{if(t<t0)return;const u=pose(q,[[t0,[x0,236]],[t0+.05,[mix(x0,x1,.35),172]],[t0+.32,[x1,y1-46]],[t0+.55,[x1,y1]]]);membre([x0,240],u,78,82,s,7.5,[150,132,112]);for(let i=0;i<4;i++){const a=(i-1.5)*.42+(s>0?.2:-.2),m=[u[0]+sin(a)*13,u[1]+cos(a)*9],f=[u[0]+sin(a)*27,u[1]+13+cos(a)*6];os(u[0],u[1],m[0],m[1],3,2.4,[176,158,130]);os(m[0],m[1],f[0],f[1],2.4,1.3,[176,158,130]);px(f[0],f[1]+1,[40,18,18]);px(f[0],f[1],[60,26,26])}for(let i=0;i<9;i++){const z=i/9;px(round(mix(x0,u[0],z)+sin(i*2)*3),round(mix(240,u[1],z)-10*sin(z*PI)),[70,50,46])}};
  bras(T2.bras1,34,290,1,84);bras(T2.bras2,150,298,-1,100);
  // les yeux avancent
  const a=IO(at(t,2.5,.8));if(!(mod(t,1.45)<.08))for(const s of[-1,1]){disc(93+s*(8+a*4),214-a*8,4+a*3,[255,250,226],1);disc(93+s*(8+a*4),214-a*8,1+a,[150,16,20],1)}}})}
/* 2. le visage : une tête de guitare, des cordes en travers de la bouche */
function visage(t){const q=floor(t*12)/12,I=lampe2(t),joue=t>T2.riff,c=coup(t),o=joue?.35+.65*c:pose(t,[[0,[0]],[T2.bouche,[.45]],[T2.bouche+.35,[1]]])[0],J=round(o*34),X0=90+round(joue?sin(q*11)*4:sin(q*1.7)),Y0=joue?round(c*7):0,vib=joue?c:exp(-max(0,t-T2.bouche)*2.2)*(t>T2.bouche?1:0);E.fill(0);M.fill(0);fond(.75);MK=1;const P=(p,k,a=.6)=>poly(p.map(v=>[X0+v[0],Y0+v[1]]),k,0,a),pe=[150,136,110];
  P([[-15,190+J],[15,190+J],[16,330],[-16,330]],[96,78,60]);for(let y=232;y<330;y+=17)rect(X0-15,Y0+y+J*.3,31,2,OS);
  // mécaniques, qui tournent toutes seules
  for(const s of[-1,1])for(let i=0;i<3;i++){const y=Y0+56+i*30,a=abs(cos(t*(2.2+i*.7)+i+s)),x=X0+s*(44-i*2);rect(min(x,x+s*12),y-2,12,4,[120,114,96],0,.4);disc(x+s*17,y,6,[170,160,126],0,2+7*a);disc(x+s*17,y,3,[92,86,70],0,1+4*a)}
  P([[-40,33],[-30,27],[-16,30],[-5,37],[0,34],[5,37],[16,30],[30,27],[40,33],[47,50],[45,96],[38,150],[34,176+J*.7],[24,206+J],[8,214+J],[-8,214+J],[-24,206+J],[-34,176+J*.7],[-38,150],[-45,96],[-47,50]],pe,.75);
  for(const[a,b,d,e]of[[-22,60,-28,84],[25,58,29,80],[-6,56,-3,76],[30,130,26,166],[-31,126,-26,160],[8,60,12,72]])line(X0+a,Y0+b,X0+d,Y0+e,[84,66,56],0,1);for(const s of[-1,1])for(let i=0;i<9;i++)line(X0+s*(30-i*.6),Y0+136+i*4,X0+s*(24-i*.6),Y0+138+i*4,[100,84,70]);
  // orbites : des trous asymétriques, une tête d'épingle au fond
  for(const s of[-1,1]){const ex=X0+s*19,ey=Y0+(s<0?101:98);for(let a=0;a<64;a++){const th=a/64*PI*2,R=13+vn(a*.35,s*3+5,186)*7;line(ex,ey,ex+cos(th)*R*.92,ey+sin(th)*R*1.12+max(0,sin(th))*5,[9,6,8],0,2)}const reg=sin(q*2.3)*2.5,cl=mod(t+.3,1.9)<.09&&!joue?.5:joue?2.6+c*1.2:2.1;disc(ex+reg,ey+3,cl>1?cl:3,[255,250,226],1,cl);if(c>.5)disc(ex+reg,ey+3,1,[200,20,24],1);for(let i=0;i<6;i++){const x=ex+(i-2.5)*4,l=6+h2(i,s,178)*(joue?46:16);for(let y=0;y<l;y++)px(x+(h2(i,floor(y/5),188)>.6?1:0),ey+16+y,[34,20,20])}}
  for(const s of[-1,1])line(X0+s*2,Y0+128,X0+s*4,Y0+137,[40,24,24],0,2);
  // bouche
  const by=Y0+163+J*.42,ry=2+J*.74,rx=21+o*4;for(let y=-ceil(ry);y<=ry;y++)for(let x=-ceil(rx);x<=rx;x++){const d=x*x/(rx*rx)+y*y/(ry*ry);if(d<=1){const z=(1-d)*(.35+.65*(joue?c:.5));px(X0+x,by+y,d>.8?[70,24,24]:[40+190*z,8+20*z,12+16*z],.85)}}
  if(o>.12)for(let i=-4;i<=4;i++)for(const s of[-1,1]){const x=i*4.6+1,e=ry*Math.sqrt(max(0,1-x*x/(rx*rx))),l=(4+h2(i,s,187)*9)*min(1,o*1.6);for(let y=0;y<l;y++)for(let z=0;z<max(1,3.4*(1-y/l));z++)px(X0+x+z,by+s*(e-y),[226,208,160],.7)}
  for(let i=0;i<6;i++){const x=-13+i*5.2;for(let y=by-ry+1;y<Y0+330;y++){const u=(y-by+ry)/(2*ry),am=u<1?sin(PI*u)*vib*3.4:vib*.8*sin(y*.1);px(X0+x+am*sin(t*(150+i*13)+y*.09+i),y,CORDE.map(v=>v*(u<1?1:.8)),u<1?.8:.25+.5*vib)}}
  // la corde du haut sort de l'œillet
  for(let i=0;i<6;i++){const s=i<3?-1:1,k=i%3;line(X0+s*(44-k*2),Y0+56+k*30,X0+(-13+i*5.2)*.6,Y0+45,[150,140,104])}
  MK=0;lum((x,y,i)=>{const d=hypot(x-90,y+20)/250,k=I*clamp(1.12-d*.95,.1,1)*(M[i]?1.05-.55*clamp((y-60)/230)*(1-abs(x-X0)/90):.42),r=(M[i]?1:.3)*(.1+o*.75*(joue?c:.5))*exp(-hypot(x-X0,y-by)/34),b=bord(i)?.35*I:0;return[k+r*1.5+b+.03,k*.97+r*.2+b+.03,k*.7+r*.16+b*.7+.03]})}
const ceil=Math.ceil;
/* 3. le ventre : une caisse de résonance, des côtes, une main */
function ventre(t){const q=floor(t*12)/12,c=coup(t),n=COUPS.filter(z=>z<=t).length,X0=90+round(sin(q*8)*3),Y0=round(c*4);E.fill(0);M.fill(0);fond(.6);MK=1;const P=(p,k,a=.6)=>poly(p.map(v=>[X0+v[0],Y0+v[1]]),k,0,a),pe=[142,122,98];
  P([[-14,-10],[14,-10],[15,92],[-15,92]],[92,74,58]);for(let y=8;y<86;y+=19)rect(X0-14,Y0+y,29,2,OS);
  P([[-16,84],[16,84],[40,88],[60,104],[66,130],[58,156],[46,176],[46,196],[58,214],[74,240],[78,276],[70,330],[-70,330],[-78,276],[-74,240],[-58,214],[-46,196],[-46,176],[-58,156],[-66,130],[-60,104],[-40,88]],pe,.8);
  for(const[a,b,d,e]of[[-50,112,-44,150],[52,118,45,148],[-60,250,-50,296],[62,246,54,300],[-30,300,-34,322]])line(X0+a,Y0+b,X0+d,Y0+e,[84,62,52],0,2);
  const ox=X0,oy=Y0+178;for(let y=-50;y<=50;y++)for(let x=-34;x<=34;x++){const d=x*x/1156+y*y/2500;if(d<=1){const z=(1-d)*(.22+.78*c);px(ox+x,oy+y,d>.86?[74,28,26]:[24+215*z,6+26*z,10+18*z],.9)}}
  for(let i=0;i<6;i++){const y=-38+i*15,w=34*Math.sqrt(max(.05,1-y*y/2500))+5;for(const s of[-1,1])for(let k=0;k<w-6+(i%2);k++)for(let z=0;z<4;z++)px(ox+s*(w-k),oy+y+z+k*k*.012-3,sale([204,188,150].map(v=>v*(z===3?.5:z?.9:1.1)),k,i*7+z,.4))}
  rect(X0-20,Y0+282,41,6,[60,42,36],0,.4);for(let i=0;i<6;i++){const x=-12+i*4.8;disc(X0+x,Y0+285,1.6,OS);for(let y=-4;y<285;y++){const am=c*4*sin(PI*clamp(y/285));px(X0+x+am*sin(t*(140+i*17)+y*.07+i*2),Y0+y,CORDE,.45+.5*c)}}
  // la main qui gratte : elle change de sens à chaque accord
  const s=n%2?1:-1,last=COUPS[max(0,n-1)],u=IO(at(t,last-.02,.12)),hy=Y0+190+mix(-s*30,s*30,u),hx=X0+30;for(const[dr,c1,c2]of[[2.2,[6,4,6],[6,4,6]],[0,[196,176,146],[224,206,164]]]){const m0=[hx+20,hy-3];membre([192,70],m0,70,72,1,8+dr,c1);disc(hx+13,hy,10+dr,c1,0,9+dr);for(let i=0;i<4;i++){const a=[hx+8,hy-7+i*5],b=[hx-12-i*2,hy-17+i*9-s*u*4],d=[hx-32+i*3,hy-9+i*8+s*u*8];os(a[0],a[1],b[0],b[1],3.2+dr,2.8+dr,c2);disc(b[0],b[1],3.4+dr,c2);os(b[0],b[1],d[0],d[1],2.8+dr,1.2+dr*.6,c2)}}
  MK=0;lum((x,y,i)=>{const k=(.5+.45*c)*clamp(1.15-hypot(x-90,y+10)/330,.1,1)*(M[i]?.92:.4),r=(.12+c*.8)*exp(-hypot(x-ox,y-oy)/44),b=bord(i)?.4:0;return[k+r*1.4+b,k*.95+r*.2+b*.95,k*.66+r*.15+b*.6]})}
/* 4. le dos : la croix se peint toute seule, à coups de corde */
function dos(t){const q=floor(t*12)/12;E.fill(0);M.fill(0);fond(.7);MK=1;const br=round(sin(q*2.4)*1.4),P=(p,k)=>poly(p.map(v=>[90+v[0],v[1]+br]),k,0,.55),sw=[112,100,95];
  P([[-54,100],[54,100],[86,122],[96,200],[98,330],[-98,330],[-96,200],[-86,122]],sw);P([[-50,104],[-57,60],[-40,14],[0,-8],[40,14],[57,60],[50,104],[24,122],[-24,122]],[104,92,88]);line(90,-6+br,92,118+br,[52,44,44],0,2);line(52,104+br,128,106+br,[46,39,40],0,3);for(const[a,b,c,d]of[[-62,150,-70,240],[64,146,72,236],[-20,270,-28,320],[34,262,42,320],[-84,170,-80,300]])line(90+a,b+br,90+c,d+br,[52,44,44],0,2);for(let x=-24;x<=24;x+=4)rect(90+x,121+br,2,3,[150,138,112]);
  [[T2.trait1,-42,158,40,250],[T2.trait2,42,156,-40,252]].forEach(([t0,x0,y0,x1,y1],j)=>{const k=E3_(at(t,t0,.13));if(k<=0)return;for(let i=0;i<=120*k;i++){const u=i/120,w=5+vn(u*9,j,180)*4;for(let z=-w;z<=w;z++)if(h2(i,floor(z),181+j)>.12+max(0,abs(z)-w+2)*.25)px(round(90+mix(x0,x1,u)+z*.7),round(mix(y0,y1,u)+z*(j?.6:-.6))+br,sale([206,28,30],i,floor(z),.5))}for(let i=0;i<7;i++){const u=.1+i*.14,l=at(t,t0+.1+h2(i,j,182)*.3,1)*(10+h2(i,j,183)*34);if(u<k)for(let y=0;y<l;y++)px(round(90+mix(x0,x1,u)),round(mix(y0,y1,u)+5+y)+br,[172,22,26])}
    // la corde qui fouette
    const f=at(t,t0-.05,.22);if(f>0&&f<1)for(let i=0;i<=150;i++){const v=i/150;px(90+mix(x0>0?110:-110,mix(x0,x1,k),v)+sin(v*9+t*50)*6*(1-v),br+mix(30,mix(y0,y1,k),v)+sin(v*7)*14*(1-v),CORDE,1)}});
  MK=0;const I=lampe2(t);lum((x,y,i)=>{const k=I*clamp(1.2-hypot(x-90,y+10)/330,.12,1)*(M[i]?1:.45),b=bord(i)?.45*I:0;return[k+b,(k+b)*.96,(k+b)*.68]})}
const E3_=k=>1-Math.pow(1-clamp(k),3);

const CHOCS2=[[T2.allume,.1,.5],[T2.bras1,.1,.4],[T2.large1,.12,.6],[T2.visage,.12,.6],[T2.bouche,.2,.8],...COUPS.map(c=>[c,.1,.45]),[T2.corde,.3,1.2],[T2.enfile,.4,1.2],[T2.trait1,.1,.5],[T2.trait2,.1,.5],[T2.large2,.12,.6]];
function frame2(t){t=clamp(t,0,D2-.001);let gl=0;for(const[a,d,g]of CHOCS2)if(t>=a&&t<a+d)gl=max(gl,g*(1-(t-a)/d*.6));
  const plan=t<T2.large1?etui_2:t<T2.visage?large_2:t<T2.riff?visage:t<T2.plan2?ventre:t<T2.plan3?large_2:t<T2.plan4?visage:t<T2.dos?large_2:t<T2.large2?dos:large_2;plan(t);
  const pas=POSES.slice(1).reduce((a,p)=>max(a,t>=p[0]+.1&&t<p[0]+1?exp(-(t-p[0]-.1)*12)*1.6:0),0);sortie(t,gl,t>T2.riff&&t<T2.corde?coup(t)*2.6:t>T2.gronde?at(t,T2.gronde,1.4)*1.5:pas,18.95)}
window.FILM={dur:D2,sons:[],beats:T2,frame:frame2,ready:Promise.resolve(),jpg:t=>{frame2(t);return cv.toDataURL('image/jpeg',.96).split(',')[1]}};
