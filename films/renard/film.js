/* Le renard de papier. Un seul plan, tout est dessiné en code. Même t, même image. */
const W=1080,H=1920,DUR=16.5,TAU=Math.PI*2,{sin,cos,abs,min,max,floor,hypot,atan2,PI,exp,sqrt}=Math;
const cv=document.getElementById('c'),X=cv.getContext('2d');
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,k)=>a+(b-a)*k,mod=(a,b)=>((a%b)+b)%b,at=(t,a,d)=>clamp((t-a)/d);
const h1=(i,s=0)=>{const v=sin(i*127.1+s*311.7)*43758.5453;return v-floor(v)},n1=(x,s=0)=>{const i=floor(x),f=x-i;return mix(h1(i,s),h1(i+1,s),f*f*(3-2*f))},fbm=(x,s=0)=>n1(x,s)*.6+n1(x*2.1,s+1)*.28+n1(x*4.7,s+2)*.12;
const IO=k=>{k=clamp(k);return k*k*(3-2*k)},E3=k=>1-Math.pow(1-clamp(k),3),BK=(k,s=1.7)=>{k=clamp(k);return 1+(s+1)*Math.pow(k-1,3)+s*Math.pow(k-1,2)};
const keys=(t,...K)=>{for(let i=1;i<K.length;i++)if(t<K[i][0])return mix(K[i-1][1],K[i][1],IO(at(t,K[i-1][0],K[i][0]-K[i-1][0])));return K.at(-1)[1]};
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),mc=(a,b,k)=>{const A=rgb(a),B=rgb(b);return`rgb(${A.map((v,i)=>Math.round(mix(v,B[i],k)))})`};
const mk=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const ell=(g,x,y,a,b=a,r=0)=>{g.beginPath();g.ellipse(x,y,a,b,r,0,TAU)},poly=(g,p)=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.closePath()};
const ombre=(b,y,a=.4,g=X)=>{g.shadowColor=`rgba(22,6,28,${a})`;g.shadowBlur=b;g.shadowOffsetY=y},net=(g=X)=>{g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetY=0};

/* ---------- le temps et la course ---------- */
const S=3.05,STR=68/.45*S,VM=1130,T_SAUT=6.5,L_SAUT=930,T_STOP=11.7;
const TB=[];{let x=-620-VM*.85,tau=0,x0=null;for(let i=0;i<=DUR*240;i++){const t=i/240;
  // ralenti pendant le saut
  const u=x0===null?0:(x-x0)/L_SAUT;if(t>=T_SAUT&&x0===null)x0=x;const r=u>0&&u<1?1-.62*Math.pow(sin(PI*u),.7):1;
  TB.push([x,tau]);const v=VM*(1-IO(at(t,10,T_STOP-10)));x+=v*r/240;tau+=r/240}TB.x0=x0}
const sim=t=>{const i=clamp(t,0,DUR)*240,k=min(TB.length-2,floor(i)),f=i-k;return[mix(TB[k][0],TB[k+1][0],f),mix(TB[k][1],TB[k+1][1],f)]};
const XS=TB.x0,XE=TB.at(-1)[0],vit=t=>(sim(t+.01)[0]-sim(t-.01)[0])/.02,quand=x=>{let i=0;while(i<TB.length-1&&TB[i][0]<x)i++;return i/240};
const T_POSE=quand(XS+L_SAUT),T_NEZ=14;
const cam=t=>{const e=IO(at(t,1.25,1.8));return(sim(t)[0]-keys(t,[3,350],[6,350],[7.2,430],[9,370],[12.2,470]))*e};
const CE=cam(DUR),G1=XS+95,G2=XS+L_SAUT-110;
const sol=x=>1450+26*sin(x*.0021)+13*sin(x*.0053+1)-70*exp(-Math.pow((x-XE)/520,2));
const nuit=t=>IO(at(t,8.5,2.9)),zoom=t=>keys(t,[0,1],[2.4,1],[4.6,1.17],[6.2,.95],[7.3,1.13],[8.8,1],[11.6,1],[15.6,1.2]);

/* ---------- papier : texture et arbres, fabriqués une fois ---------- */
const GR=(()=>{const c=mk(W,H),g=c.getContext('2d'),d=g.createImageData(W,H),r=rng(3);for(let i=0;i<d.data.length;i+=4){const v=118+r()*20;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}g.putImageData(d,0,0);for(let i=0;i<2600;i++){g.strokeStyle=r()<.5?'rgba(255,255,255,.13)':'rgba(0,0,0,.12)';g.lineWidth=.6+r();const x=r()*W,y=r()*H,a=r()*TAU,l=8+r()*26;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+cos(a)*l*.5+r()*6,y+sin(a)*l*.5+r()*6,x+cos(a)*l,y+sin(a)*l);g.stroke()}return c})();
/* une feuille découpée : ombre, aplat, tranche claire en haut */
function feuille(g,path,c,edge,b=16,y=7,a=.38){ombre(b,y,a,g);g.fillStyle=c;path();g.fill();net(g);if(edge){g.save();path();g.clip();g.strokeStyle=edge;g.lineWidth=5;g.translate(0,1);path();g.stroke();g.restore()}}
const AR={};
function arbre(kind,v,c1,c2){const k=[kind,v,c1,c2].join();if(AR[k])return AR[k];const c=mk(460,860),g=c.getContext('2d'),r=rng(v*31+7);g.translate(230,815);const sh=i=>mc(c1,c2,i);
  if(kind==='sapin'){feuille(g,()=>poly(g,[[-13,40],[-9,-90],[9,-90],[13,40]]),mc(c1,'#1a0d20',.45),0);const n=5+v%2,hh=700-v*28;for(let i=0;i<n;i++){const u=i/(n-1),b=-60-(hh-190)*u,w=(182-v*9)*(1-u*.66),h=215-u*30,p=[[0,b-h]];const m=5;for(let j=1;j<=m;j++){const q=j/m;p.push([w*q,b-h+h*Math.pow(q,.9)+(j===m?0:8)]);if(j<m)p.push([w*q*.86,b-h+h*Math.pow(q,.9)+15])}for(let j=6;j>=-6;j--)p.push([w*j/7,b+(j%2?-15:11)]);for(let j=m;j>=1;j--){const q=j/m;if(j<m)p.push([-w*q*.86,b-h+h*Math.pow(q,.9)+15]);p.push([-w*q,b-h+h*Math.pow(q,.9)+(j===m?0:8)])}feuille(g,()=>poly(g,p),sh(u),'rgba(255,240,225,.13)',18,8,.42)}}
  else{feuille(g,()=>{poly(g,[[-17,40],[-9,-330],[-64,-450],[-54,-456],[0,-380],[40,-480],[51,-474],[12,-330],[18,40]])},mc(c1,'#1a0d20',.5),'rgba(255,240,225,.12)');for(const[x,y,R,u]of[[-72,-430,96,0],[76,-455,104,.25],[0,-560,130,.55],[-38,-500,74,.95]]){const o=r()*9;feuille(g,()=>{g.beginPath();for(let i=0;i<=40;i++){const a=i/40*TAU,q=R*(1+.09*sin(a*7+o)+.03*sin(a*13));i?g.lineTo(x+cos(a)*q,y+sin(a)*q*.94):g.moveTo(x+cos(a)*q,y+sin(a)*q*.94)}g.closePath()},sh(u),'rgba(255,240,225,.14)',20,9,.4)}}
  return AR[k]=c}

/* ---------- plans du décor, du plus loin au plus près ---------- */
const PLAN=[
 {p:.10,y:1130,A:210,s:3,c:['#f39a6b','#2c3a78'],b:12},
 {p:.22,y:1235,A:150,s:4,c:['#e2705c','#263069'],b:14,gap:150,h:.40,a:[['#e8836a','#f6a479'],['#2e3c80','#3f5299']]},
 {p:.42,y:1330,A:110,s:5,c:['#bb4d5e','#1f2557'],b:18,gap:225,h:.66,a:[['#c4525f','#e27766'],['#27306c','#3a4a90']]},
 {p:.68,y:1405,A:80,s:6,c:['#8a3a5e','#191b45'],b:22,gap:350,h:1,a:[['#8f3b5f','#bd5767'],['#1f2356','#333f84']]}];
const crete=(L,x)=>L.y-L.A*(fbm(x*.0024,L.s)-.35);
function plan(L,t,n,C){const o=C*L.p,z=1+(zoom(t)-1)*(.25+L.p*.7);X.save();X.translate(540,1250);X.scale(z,z);X.translate(-540,-1250);
  if(L.gap){const i0=floor((o-300)/L.gap),i1=(o+W+300)/L.gap;for(let i=i0;i<=i1;i++){const j=h1(i,L.s+20),wx=i*L.gap+j*L.gap*.6,x=wx-o,fin=wx-CE*L.p;if(L.p>.3&&abs(fin-590)<330+L.p*110)continue;
      const k=BK(at(t,.05+L.p*.5+clamp(x/W)*.55+j*.15,.65),2.1),v=floor(h1(i,L.s+30)*4),kd=h1(i,L.s+40)<.3?'rond':'sapin',s=L.h*(.8+h1(i,L.s+50)*.4);if(k<=.01)continue;
      X.save();X.translate(x,crete(L,wx)+22);X.rotate(sin(t*1.25+i*1.7)*.013+(1-k)*.12);X.scale(s,s*k);X.drawImage(arbre(kd,v,...L.a[0]),-230,-815);if(n>0){X.globalAlpha=n;X.drawImage(arbre(kd,v,...L.a[1]),-230,-815)}X.restore()}}
  for(let q=0;q<2;q++){const path=()=>{X.beginPath();X.moveTo(-220,2300);for(let x=-220;x<=W+220;x+=14)X.lineTo(x,crete(L,x+o)+q*(46+22*sin((x+o)*.006+L.s)));X.lineTo(W+220,2300);X.closePath()};const c=mc(L.c[0],L.c[1],n);feuille(X,path,q?mc(mc(L.c[0],'#3a1236',.13).replace(/rgb\((.*)\)/,(_,v)=>'#'+v.split(',').map(a=>(+a).toString(16).padStart(2,'0')).join('')),mc(L.c[1],'#080a22',.22).replace(/rgb\((.*)\)/,(_,v)=>'#'+v.split(',').map(a=>(+a).toString(16).padStart(2,'0')).join('')),n):c,'rgba(255,235,220,.16)',L.b,-3,.36)}
  X.restore()}
function ciel(t,n){
  const disc=(x,y,R,c,b=26)=>{ombre(b,6,.2);X.fillStyle=c;ell(X,x,y,R);X.fill();net()};
  X.fillStyle='#ffdca6';X.fillRect(0,0,W,H);const sy=keys(t,[0,800],[7.4,890],[10.7,1750]),sx=590,o=k=>sin(t*1.1+k)*5;
  for(const[R,c]of[[900,'#ffd093'],[690,'#ffbf7b'],[500,'#ffa964'],[335,'#ff9151']])disc(sx,sy,R+o(R),c);disc(sx,sy,190+o(1),'#fff3d3');
  if(n>0){ // crépuscule : on passe par le rose et le violet, pas par le gris
    const q=IO(at(t,8.4,1.5));X.globalAlpha=q*.93;const G=X.createLinearGradient(0,0,0,1500);G.addColorStop(0,mc('#8d3a86','#141a4a',n));G.addColorStop(1,mc('#ff7a6b','#141a4a',IO(n*1.1-.1)));X.fillStyle=G;X.fillRect(0,0,W,H);X.globalAlpha=IO(n*2-1);X.fillStyle='#141a4a';X.fillRect(0,0,W,H);X.globalAlpha=1}
  const m=E3(at(t,9.5,2.9));if(m>0){const mx=600,my=mix(1900,985,m);X.globalAlpha=clamp(n*1.3);for(const[R,c]of[[860,'#18205a'],[660,'#1e2a6d'],[480,'#293a86']])disc(mx,my,R+o(R),c);X.globalAlpha=1;
    X.save();X.shadowColor='rgba(255,236,180,.75)';X.shadowBlur=110;X.fillStyle='#fdf0c9';ell(X,mx,my,300);X.fill();X.restore();for(const[a,b,R]of[[-120,-110,52],[70,-175,34],[130,-40,60],[-175,50,30],[-20,-30,24]]){X.fillStyle='#ecd8a4';ell(X,mx+a,my+b,R);X.fill();X.save();ell(X,mx+a,my+b,R);X.clip();X.strokeStyle='rgba(130,95,60,.3)';X.lineWidth=9;ell(X,mx+a,my+b+5,R+3);X.stroke();X.restore()}}
  // théâtre de papier : nuages puis étoiles, pendus à des fils
  for(let i=0;i<5;i++){const up=IO(at(t,8.7+i*.14,1.2)),x=[150,880,500,985,40][i]-cam(t)*.012*(1+i%2),L=[400,300,190,610,690][i]*(1-up*1.7),a=sin(t*.9+i*2)*.035,s=[1,.85,.65,.7,.6][i];if(L<-160)continue;X.save();X.translate(x,0);X.rotate(a);X.strokeStyle='rgba(120,60,50,.4)';X.lineWidth=2;for(const q of[-50,50]){X.beginPath();X.moveTo(q*s,-20);X.lineTo(q*s,L);X.stroke()}X.translate(0,L);X.scale(s,s);feuille(X,()=>{X.beginPath();X.moveTo(-130,38);X.arc(-95,5,36,PI*.6,PI*1.6);X.arc(-35,-26,54,PI*1.05,PI*1.8);X.arc(48,-14,44,PI*1.25,PI*1.95);X.arc(100,12,30,PI*1.4,PI*.45);X.closePath()},'#fff6e6','#ffffff',20,10,.28);X.restore()}
  for(let i=0;i<17;i++){const a=9.7+h1(i,60)*1.5,u=t-a;if(u<=0)continue;const x=40+i*62.5+h1(i,61)*24,L=(110+h1(i,62)*560)*(abs(x-600)<250?.42:1),y=L*(1-exp(-u*4.2)*cos(u*7.5)),rot=sin(t*1.1+i)*.05*(1+3*exp(-u*1.5)),R=15+h1(i,63)*19;X.save();X.translate(x,0);X.rotate(rot);X.strokeStyle='rgba(220,220,255,.28)';X.lineWidth=1.6;X.beginPath();X.moveTo(0,-20);X.lineTo(0,y);X.stroke();X.translate(0,y+R);X.rotate(sin(t*.8+i*2)*.25);const P=[];for(let j=0;j<10;j++){const q=j%2?R*.46:R,th=j/10*TAU-PI/2;P.push([cos(th)*q,sin(th)*q])}X.shadowColor=`rgba(255,226,140,${.5+.35*sin(t*2.6+i*2)})`;X.shadowBlur=26;X.fillStyle='#ffe39a';poly(X,P);X.fill();net();X.fillStyle='rgba(190,120,50,.28)';for(let j=0;j<10;j+=2){poly(X,[[0,0],P[j],P[j+1]]);X.fill()}X.restore()}
}
function eau(t,n,C){for(let k=0;k<3;k++){X.fillStyle=mc(['#ffb27a','#f08a68','#c85f66'][k],['#5267b5','#38499a','#26317a'][k],n);ombre(14,-3,.3);X.beginPath();X.moveTo(-220,2300);for(let x=-220;x<=W+220;x+=8)X.lineTo(x,1660+k*66-abs(sin((x+C*(1)+t*(40+k*26)*(k%2?-1:1))*.017))*20);X.lineTo(W+220,2300);X.fill()}net()}
function terrain(t,n,C){const bord=(x,side)=>[[x,sol(x)],[x+side*16,sol(x)+90],[x-side*14,sol(x)+190],[x+side*22,sol(x)+330],[x+side*4,2350]];
  const seg=(a,b,l,r)=>{for(let q=0;q<3;q++){const path=()=>{X.beginPath();X.moveTo(a-C,2350);if(l)bord(b*0+a,1).reverse().forEach(p=>X.lineTo(p[0]-C+q*16,p[1]+q*34));for(let x=a+(l?q*16:0);x<=b-(r?q*16:0);x+=12)X.lineTo(x-C,sol(x)+q*(38+12*sin(x*.011+q)));if(r)bord(b,-1).forEach(p=>X.lineTo(p[0]-C-q*16,p[1]+q*34));X.lineTo(b-C,2350);X.closePath()};feuille(X,path,mc(['#6d2d58','#5a244e','#481c43'][q],['#1a1d4c','#141640','#0f1034'][q],n),'rgba(255,220,205,.2)',20,-3,.4)}};
  const a=C-240,b=C+W+240;if(a<G1)seg(a,min(b,G1),0,b>G1);if(b>G2)seg(max(a,G2),b,a<G2,0);
  for(let i=floor(a/58);i<b/58;i++){const x=i*58+h1(i,70)*34;if(x>G1-26&&x<G2+26||h1(i,71)<.3)continue;const s=.6+h1(i,72)*.75;X.save();X.translate(x-C,sol(x)+7);X.rotate(sin(t*1.9+i)*.05);X.scale(s,s);X.fillStyle=mc(h1(i,73)<.5?'#8d3c60':'#a84c60',h1(i,73)<.5?'#262b66':'#31397c',n);X.beginPath();X.moveTo(-15,4);for(const[u,v]of[[-24,-28],[-8,-10],[-6,-46],[4,-10],[17,-37],[12,-6]])X.lineTo(u,v);X.lineTo(17,4);X.fill();if(h1(i,74)>.72){X.strokeStyle=X.fillStyle;X.lineWidth=4;X.beginPath();X.moveTo(0,0);X.lineTo(4,-58);X.stroke();X.fillStyle=mc('#ffd08a','#93a7ee',n);for(let j=0;j<5;j++){ell(X,4+cos(j/5*TAU)*8,-61+sin(j/5*TAU)*8,6.5);X.fill()}X.fillStyle=mc('#e8553f','#fff0c4',n);ell(X,4,-61,5.5);X.fill()}X.restore()}}
function devant(t,n,C){const p=1.55,o=C*p;X.fillStyle=mc('#2f1233','#080920',n);ombre(34,-6,.5);for(let i=floor((o-300)/330);i<(o+W+300)/330;i++){const wx=i*330+h1(i,80)*200,x=wx-o,f=wx-CE*p;if(abs(f-560)<330)continue;const s=.9+h1(i,81)*.8;X.save();X.translate(x,1985);X.rotate(sin(t*1.5+i)*.03);X.scale(s,s);for(let k=-4;k<=4;k++){X.save();X.rotate(k*.27);const L=300-abs(k)*26;X.beginPath();X.moveTo(-7,0);for(let j=1;j<=9;j++){const u=j/9,w=40*sin(PI*min(1,u*.93+.07))+3;X.lineTo(-w,-L*u+9);X.lineTo(-w*.35,-L*u-3)}X.lineTo(0,-L-22);for(let j=9;j>=1;j--){const u=j/9,w=40*sin(PI*min(1,u*.93+.07))+3;X.lineTo(w*.35,-L*u-3);X.lineTo(w,-L*u+9)}X.lineTo(7,0);X.fill();X.restore()}X.restore()}net()}

/* ---------- le renard ---------- */
/* état du corps à l'instant t : utilisé pour dessiner et pour placer le papillon sur le nez */
function etat(t){const[x,tau]=sim(t),v=clamp(vit(t)/VM/max(.38,1-.62*Math.pow(sin(PI*clamp((x-XS)/L_SAUT)),.7)*(x>XS&&x<XS+L_SAUT?1:0))),ph=x/STR,u=(x-XS)/L_SAUT,air=u>0&&u<1?1:0,vol=air?sin(PI*u):0,as=air?IO(u/.16)*IO((1-u)/.14):0; // as : passage progressif sol -> air -> sol
  // s'asseoir : petit recul, puis descente avec rebond
  const s0=at(t,12.05,.75),sit=s0<=0?0:BK(s0,1.5),ant=sin(PI*at(t,T_SAUT-.2,.2))+sin(PI*at(t,T_POSE,.28))*1.2;
  const bob=(1-sit)*v*(1-as)*(-5*abs(sin(ph*TAU))),sq=ant*13,flex=(1-as)*v*(1-clamp(sit))*sin(ph*TAU+.6)*7+vol*10;
  const br=sin(t*2.3)*(1-v)*1.1,Hx=mix(-40-flex*.6,-27,sit),Hy=mix(-52+bob+sq,-23,sit),Cx=mix(35+flex*.6,21,sit),Cy=mix(-56+bob+sq+v*(1-as)*4*sin(ph*TAU+1.6),-67+br,sit);
  const sl=atan2(sol(x+60)-sol(x-60),120),rot=mix(sl*(1-clamp(sit)*.6),mix(-.34,.3,IO(u)),as);
  const y=air?mix(sol(XS),sol(XS+L_SAUT),u)-300*4*u*(1-u):sol(x);
  // la tête suit avec un temps de retard, puis regarde le papillon
  const look=IO(at(t,12.5,.6))*(1-IO(at(t,T_NEZ-.5,.45))),tilt=mix(-rot*.7+sin(ph*TAU-.8)*.05*v*(1-as),0,clamp(sit))-look*(.38+.09*sin(t*2.1))+IO(at(t,T_NEZ,.18))*.10*(1-IO(at(t,T_NEZ+.25,.5)))-IO(at(t,T_NEZ+.7,.6))*.07;
  const Nx=Cx+mix(25,13,sit),Ny=Cy+mix(-25,-33,sit);return{t,x,y,v,ph,u,air,as,vol,sit:clamp(sit),rot,Hx,Hy,Cx,Cy,Nx,Ny,tilt,ant}}
function nez(e){const a=e.tilt,q=[57,-1],lx=e.Nx+q[0]*cos(a)-q[1]*sin(a),ly=e.Ny+q[0]*sin(a)+q[1]*cos(a),c=cos(e.rot),s=sin(e.rot);return[e.x+(lx*c-ly*s)*S,e.y+(lx*s+ly*c)*S]}
function renard(e,n,C){const g=X,t=e.t,or=mc('#f47a35','#e8743c',n),fo=mc('#c9501f','#a94428',n),cr=mc('#fff3df','#f3e6dc',n),br=mc('#3a1c30','#22122e',n);
  // ombre au sol
  const gs=1-e.vol*.7;if(e.x<G1+60||e.x>G2-60){g.fillStyle=`rgba(20,5,30,${.33*gs})`;ell(g,e.x-C,sol(e.x)+7,215*gs,17*gs);g.fill()}
  g.save();g.translate(e.x-C,e.y+4);g.rotate(e.rot);g.scale(S,S);g.lineJoin=g.lineCap='round';
  const pied=(dph,nx,front)=>{const q=mod(e.ph+dph,1),s=34;let x,y;if(q<.45){x=mix(s,-s,q/.45);y=0}else{const k=(q-.45)/.55;x=mix(-s,s,IO(k));y=-sin(PI*k)*(front?21:17)}x*=e.v;y*=e.v;
    if(e.air){const k=sin(PI*clamp(e.u))**.6,ax=front?mix(44,24,e.u):mix(-50,8,IO(e.u*1.05-.05)),ay=front?mix(-26,2,IO(e.u)):mix(-4,-20,IO(e.u));x=mix(x,ax,k);y=mix(y,ay,k)}
    return[mix(nx+x,front?25+dph*7:4+dph*9,e.sit),mix(y,0,e.sit)]};
  const patte=(jx,jy,[fx,fy],front,c)=>{const a=27,b=28,dx=fx-jx,dy=fy-7-jy,d=min(hypot(dx,dy),a+b-.4),th=atan2(dy,dx),k=Math.acos(clamp((a*a+d*d-b*b)/(2*a*d),-1,1))*(front?1:-1),kx=jx+cos(th+k)*a,ky=jy+sin(th+k)*a,ex=jx+cos(th)*d,ey=jy+sin(th)*d;ombre(9,4,.32);
    g.strokeStyle=c;g.lineWidth=front?11:13.5;g.beginPath();g.moveTo(jx,jy);g.lineTo(kx,ky);g.stroke();g.lineWidth=9.5;g.beginPath();g.moveTo(kx,ky);g.lineTo(ex,ey);g.stroke();net();g.strokeStyle=br;g.lineWidth=9.8;g.beginPath();g.moveTo(mix(kx,ex,.45),mix(ky,ey,.45));g.lineTo(ex,ey);g.lineTo(ex+6,ey+2);g.stroke()};
  const tr=e.v,off=[0,mix(.5,.13,tr),mix(.5,.55,tr),mix(0,.68,tr)];
  patte(e.Hx+3,e.Hy+5,pied(off[1]||.13,-38,0),0,fo);patte(e.Cx-2,e.Cy+7,pied(off[3]||.02,33,1),1,fo);
  // queue : une chaîne, chaque maillon réagit après le précédent
  const N=16,P=[[e.Hx-11,e.Hy-5]],sw=k=>mix(sin(e.ph*TAU-k*2.6-.6)*.34*e.v,sin(t*2-k*2.2)*.2,1-e.v)-e.vol*.35*cos(PI*e.u)*k;let A=[];for(let i=1;i<=N;i++){const k=i/N,a=mix(PI+.16+k*.25*(1-e.as),PI-.18+k*1.75,e.sit)+sw(k)*(.4+k);A.push(a);P.push([P[i-1][0]+cos(a)*5.7,min(P[i-1][1]+sin(a)*5.7,e.sit>.3?-8:99)])}
  const lar=k=>3.5+16.5*Math.pow(sin(PI*Math.pow(clamp(k),.82)),.85)*(1-k*.18),bd=(k0,s)=>{const o=[];for(let i=0;i<=N;i++){const k=i/N;if(k<k0)continue;const a=A[max(0,min(N-1,i))]+PI/2;o.push([P[i][0]+cos(a)*lar(k)*s,P[i][1]+sin(a)*lar(k)*s])}return o};
  ombre(14,6,.36);g.fillStyle=or;poly(g,[...bd(0,1),...bd(0,-1).reverse()]);g.fill();net();{const a=bd(.62,1),b=bd(.62,-1).reverse(),m=P[ceil_(N*.62)],z=[];for(let j=1;j<5;j++){const q=j/5,L=b.at(-1),R=a[0],w=j%2?7:-3,aa=A[floor(N*.62)];z.push([mix(L[0],R[0],q)-cos(aa)*w,mix(L[1],R[1],q)-sin(aa)*w])}g.fillStyle=cr;poly(g,[...a,...b,...z]);g.fill()}
  // corps
  const ax=atan2(e.Cy-e.Hy,e.Cx-e.Hx),nx=sin(ax),ny=-cos(ax),rH=18.5,rC=19.5,mx=(e.Hx+e.Cx)/2,my=(e.Hy+e.Cy)/2,corps=()=>{g.beginPath();g.arc(e.Hx,e.Hy,rH,ax+PI/2,ax+PI*1.5);g.quadraticCurveTo(mx+nx*(14-e.vol*5),my+ny*(14-e.vol*5),e.Cx+nx*rC,e.Cy+ny*rC);g.arc(e.Cx,e.Cy,rC,ax-PI/2,ax+PI/2);g.quadraticCurveTo(mx-nx*9,my-ny*9,e.Hx-nx*rH,e.Hy-ny*rH);g.closePath()};
  const cou=()=>poly(g,[[e.Cx-15,e.Cy-10],[e.Nx-13,e.Ny],[e.Nx+13,e.Ny+9],[e.Cx+19,e.Cy+6],[e.Cx,e.Cy+10]]);
  ombre(14,6,.36);g.fillStyle=or;corps();g.fill();net();g.strokeStyle=or;g.lineWidth=5;cou();g.fill();g.stroke();
  g.save();corps();g.clip();g.strokeStyle='rgba(255,225,190,.35)';g.lineWidth=1.8;corps();g.stroke();g.restore();
  g.fillStyle=cr;{const a=e.Nx+11,b=e.Ny+8,c=e.Cx,d=e.Cy;poly(g,[[a-9,b-2],[a+4,b],[c+20.5,d+1],[c+17,d+9],[c+13,d+7],[c+10,d+17],[c+4,d+10],[c+1,d+12],[c+3,d-2]]);g.fill()}
  // pattes proches et cuisse
  patte(e.Hx+1,e.Hy+6,pied(off[0],-40,0),0,or);if(e.sit>.02){g.save();g.globalAlpha=1;ombre(10,4,.34*e.sit);g.fillStyle=or;ell(g,e.Hx+9,e.Hy+3,20*e.sit+2,19*e.sit+2,-.35);g.fill();net();g.strokeStyle=`rgba(255,225,190,${.4*e.sit})`;g.lineWidth=1.4;g.beginPath();g.arc(e.Hx+9,e.Hy+3,18.5,PI*1.1,PI*1.75);g.stroke();g.restore()}
  patte(e.Cx+1,e.Cy+8,pied(off[2],36,1),1,or);
  // tête : elle garde un angle propre, les oreilles traînent
  g.save();g.translate(e.Nx,e.Ny);g.rotate(e.tilt);const or2=e.v*(.16+.1*sin(e.ph*TAU-1.4))+e.vol*.28-sin(PI*at(t,T_NEZ,.4))*.22+(mod(t,1.9)<.12&&t>12.8?-.16:0);
  const oreille=(x,y,c,w)=>{g.save();g.translate(x,y);g.rotate(-or2);ombre(8,3,.3);g.fillStyle=c;poly(g,[[-12,5],[-7,-31],[13,2]]);g.fill();net();if(w){g.fillStyle=br;poly(g,[[-7,-2],[-5.5,-21],[5,0]]);g.fill()}g.restore()};
  oreille(9,-13,fo,0);ombre(12,5,.36);g.fillStyle=or;g.beginPath();g.moveTo(-19,-7);g.quadraticCurveTo(-13,-20,2,-20);g.quadraticCurveTo(18,-19,27,-11);g.lineTo(55,-3);g.quadraticCurveTo(59,1,54,4);g.quadraticCurveTo(38,13,22,15);g.quadraticCurveTo(4,20,-9,12);g.closePath();g.fill();net();oreille(-6,-13,or,1);
  g.fillStyle=cr;g.beginPath();g.moveTo(-9,12);g.lineTo(-3,7);g.lineTo(1,10);g.lineTo(7,3);g.quadraticCurveTo(20,1,30,1);g.lineTo(55,0);g.quadraticCurveTo(58,2,54,4);g.quadraticCurveTo(38,13,22,15);g.quadraticCurveTo(4,20,-9,12);g.fill();
  g.fillStyle=br;ell(g,56,-1,4.4,3.8);g.fill();const heur=IO(at(t,T_NEZ+.95,.25)),cl=(mod(t+.4,2.7)<.11)?.12:1;if(heur>.5){g.strokeStyle=br;g.lineWidth=2.6;g.beginPath();g.arc(20,-4,5,PI*1.08,PI*1.92);g.stroke();g.lineWidth=1.7;g.beginPath();g.moveTo(48,6);g.quadraticCurveTo(39,11.5,33,5.5);g.stroke();g.fillStyle='rgba(240,90,80,.35)';ell(g,13,4,5,3);g.fill()}else{const lk=IO(at(t,T_NEZ-.2,.3));ell(g,20,-6,3.9,4.6*cl);g.fill();g.fillStyle='#fff';if(cl>.5){ell(g,21.4+lk,-7.6+lk*1.2,1.35);g.fill()}}
  g.restore();g.restore()}
const ceil_=Math.ceil;

/* ---------- le papillon ---------- */
function papPos(t){const e=etat(t),C=cam(t),fx=e.x-C,f=[sin(t*3.1)*34+sin(t*5.3)*14,cos(t*4.2)*30+sin(t*2.3)*22];
  const A=[mix(500,640,IO(at(t,0,1.6)))+f[0]*1.6,1080+f[1]*1.7],B=[fx+keys(t,[2,500],[4.5,475],[7,470],[8.5,500],[11,420])+f[0],mix(sol(e.x),e.y,.55)-keys(t,[2,330],[5,300],[7,380],[9,330],[11,430])+f[1]];
  let k=IO(at(t,1.5,1.3)),p=[mix(A[0],B[0],k),mix(A[1],B[1],k)];
  if(t>11.4){const q=IO(at(t,11.4,1)),a=(t-11.4)*2.9-.9,r=1-IO(at(t,12.9,1.1))*.8,O=[fx+215+cos(a)*165*r,e.y-500+sin(a*1.35)*70*r];p=[mix(p[0],O[0],q),mix(p[1],O[1],q)]}
  const n=nez(e),l=IO(at(t,T_NEZ-.95,.95));if(l>0)p=[mix(p[0],n[0]-C,l),mix(p[1],n[1]-15,l)-sin(PI*l)*26];return[p[0]+C,p[1]]}
function papillon(t,n,C){const[x,y]=papPos(t),[x2,y2]=papPos(max(0,t-.05)),posé=IO(at(t,T_NEZ-.05,.35)),f=mix(abs(cos(sim(t)[1]*15)),.42+.36*sin(t*2.6),posé),a=clamp((x-C-(x2-cam(max(0,t-.05))))*.012,-.4,.4)*(1-posé),g=X,sc=mix(1.2,1,posé);
  for(let i=1;i<15;i++){const q=t-i*.055,s=max(0,q);if(q<0)break;const p=papPos(s);g.globalAlpha=(1-i/15)*.8*(1-posé*.8);g.fillStyle=n>.5?'#fff0b0':'#fff4d0';const r=5.2*(1-i/16);g.save();g.translate(p[0]-C+sin(i*7)*13,p[1]+i*i*.35+cos(i*5)*10);g.rotate(i+t*2);g.fillRect(-r/2,-r/2,r,r);g.restore()}g.globalAlpha=1;
  g.save();g.translate(x-C,y);const G=g.createRadialGradient(0,0,0,0,0,170);G.addColorStop(0,`rgba(255,225,130,${.3+n*.35})`);G.addColorStop(1,'rgba(255,210,110,0)');g.fillStyle=G;ell(g,0,0,170);g.fill();g.rotate(a);g.scale(sc,sc);
  const aile=(s,c1,c2)=>{g.save();g.scale(s*(.16+f*.84),1);g.rotate(-.12);ombre(8,4,.28);g.fillStyle=c1;g.beginPath();g.moveTo(0,-2);g.bezierCurveTo(14,-46,52,-56,56,-34);g.bezierCurveTo(58,-14,28,-2,0,2);g.fill();g.fillStyle=c2;g.beginPath();g.moveTo(0,0);g.bezierCurveTo(26,-2,44,10,36,27);g.bezierCurveTo(26,42,8,24,0,6);g.fill();net();g.fillStyle='rgba(255,255,255,.75)';ell(g,39,-33,7,6);g.fill();ell(g,25,15,4.5);g.fill();g.restore()};
  aile(-1,'#ffb52e','#ff9226');aile(1,'#ffd257','#ffae35');g.fillStyle='#4a2230';ell(g,0,1,3.6,15);g.fill();g.strokeStyle='#4a2230';g.lineWidth=2;g.lineCap='round';for(const s of[-1,1]){g.beginPath();g.moveTo(0,-12);g.quadraticCurveTo(s*4,-25,s*12,-29);g.stroke()}g.restore()}

function particules(t,n,C){for(let i=0;i<26;i++){const a=mod(sim(t)[1]*(.10+h1(i,90)*.08)+h1(i,91),1),x=mod(h1(i,92)*1500-C*(.5+h1(i,93)*.7)+sin(t*1.3+i)*40,1400)-160,y=a*2150-120,s=(9+h1(i,94)*13);if(n<.98){X.globalAlpha=1-n;X.save();X.translate(x,y);X.rotate(t*1.1+i);X.scale(1,cos(t*2+i)*.55+.6);ombre(8,5,.25);X.fillStyle=['#ffb347','#ee5f38','#fff0cf','#d9455a'][i%4];X.beginPath();X.moveTo(-s,0);X.quadraticCurveTo(0,-s*.95,s,0);X.quadraticCurveTo(0,s*.95,-s,0);X.fill();net();X.restore()}
    if(n>.02&&i<20){const X0=mod(h1(i,95)*1300+sin(t*.7+i)*60,1180)-50,Y0=1050+h1(i,96)*560+cos(t*.9+i*2)*50,b=n*(.35+.65*max(0,sin(t*1.8+i*1.9)));X.globalAlpha=b;const G=X.createRadialGradient(X0,Y0,0,X0,Y0,26);G.addColorStop(0,'rgba(255,244,170,1)');G.addColorStop(.18,'rgba(255,226,110,.8)');G.addColorStop(1,'rgba(255,210,90,0)');X.fillStyle=G;X.fillRect(X0-26,Y0-26,52,52)}X.globalAlpha=1}}

function frame(t){t=clamp(t,0,DUR);X.setTransform(1,0,0,1,0,0);X.globalAlpha=1;net();const n=nuit(t),C=cam(t),e=etat(t),z=zoom(t);
  ciel(t,n);for(const L of PLAN)plan(L,t,n,C);
  X.save();const ch=exp(-(t-T_POSE)*9)*(t>T_POSE?1:0)*10;X.translate(540,1250+sin(t*70)*ch);X.scale(z,z);X.translate(-540,-1250);eau(t,n,C);terrain(t,n,C);
  // poussière de papier à l'appel et à l'atterrissage
  for(const[T0,x0]of[[T_SAUT,XS],[T_POSE,XS+L_SAUT]]){const u=t-T0;if(u>0&&u<.8)for(let i=0;i<14;i++){const a=PI+h1(i,97)*PI,q=(1-exp(-u*5))*(60+h1(i,98)*150);X.save();X.globalAlpha=1-u/.8;X.translate(x0-C+cos(a)*q,sol(x0)-5+sin(a)*q*.55+u*u*160);X.rotate(i+u*7);X.fillStyle=i%2?'#ffd9b0':'#c9647a';X.fillRect(-8,-5,16,10);X.restore()}}
  X.restore();particules(t,n,C);X.save();X.translate(540,1250+sin(t*70)*ch);X.scale(z,z);X.translate(-540,-1250);renard(e,n,C);papillon(t,n,C);X.restore();devant(t,n,C);
  X.globalCompositeOperation='overlay';X.globalAlpha=.6;X.drawImage(GR,0,0);X.globalAlpha=1;X.globalCompositeOperation='source-over';
  const V=X.createRadialGradient(540,950,500,540,950,1250);V.addColorStop(0,'rgba(30,5,25,0)');V.addColorStop(1,`rgba(20,4,25,${.35+n*.2})`);X.fillStyle=V;X.fillRect(0,0,W,H)}

/* sons : posés sur les vrais appuis des pattes */
const SONS=[];for(let i=1;i<DUR*240;i++){const a=TB[i-1][0]/STR,b=TB[i][0]/STR,t=i/240,u=(TB[i][0]-XS)/L_SAUT;if(u>0&&u<1||t<.9)continue;for(const[o,g]of[[0,1],[.13,.7],[.55,1],[.68,.7]])if(floor(a+o)!==floor(b+o)&&vit(t)>60)SONS.push([t,'pas',g*(.45+.55*vit(t)/VM)])}
for(let i=0;i<9;i++)SONS.push([.12+i*.12,'papier',.6]);
SONS.push([T_SAUT,'elan',1],[T_POSE,'chute',1],[12.2,'papier',1.2],[T_NEZ,'nez',1],[8.7,'monte',1],[9.6,'lune',1]);for(let i=0;i<17;i++)SONS.push([9.7+h1(i,60)*1.5+.2,'etoile',i]);
window.FILM={dur:DUR,sons:SONS,beats:[T_SAUT,T_POSE,T_NEZ],frame,ready:Promise.resolve(),jpg:t=>{frame(t);return cv.toDataURL('image/jpeg',.95).split(',')[1]}};
