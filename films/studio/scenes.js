/* Neuf tableaux animés, un style chacun. Tout est dessiné en code, sans image.
   Chaque tableau : (g, t) dessine l'instant t dans un cadre de 360 × 640. */
const VW=360,VH=640,TAU=Math.PI*2;
const {sin,cos,abs,min,max,floor,hypot,atan2,PI}=Math;
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,k)=>a+(b-a)*k;
const mod=(a,b)=>((a%b)+b)%b;
function n1(x,s=0){const h=i=>{const v=sin(i*127.1+s*311.7)*43758.5453;return v-floor(v)};const i=floor(x),f=x-i,u=f*f*(3-2*f);return mix(h(i),h(i+1),u)}
const fbm=(x,s=0)=>n1(x,s)*.55+n1(x*2.1,s+1)*.28+n1(x*4.3,s+2)*.17;
function lg(g,x0,y0,x1,y1,...c){const G=g.createLinearGradient(x0,y0,x1,y1);c.forEach((v,i)=>G.addColorStop(i/(c.length-1),v));return G}
function rg(g,x,y,r,...c){const G=g.createRadialGradient(x,y,0,x,y,r);c.forEach((v,i)=>G.addColorStop(i/(c.length-1),v));return G}
function ell(g,x,y,a,b,r=0){g.beginPath();g.ellipse(x,y,a,b,r,0,TAU)}
function poly(g,p,close=true){g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));if(close)g.closePath()}
function smooth(g,p){g.beginPath();const n=p.length;for(let i=0;i<n;i++){const a=p[i],b=p[(i+1)%n],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];i?g.quadraticCurveTo(a[0],a[1],m[0],m[1]):g.moveTo(m[0],m[1])}const a=p[0],b=p[1];g.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2);g.closePath()}
const BAKE={};
/* calque fixe : dessiné une fois à la bonne taille, puis réutilisé */
function bake(g,name,fn){const s=g.K,k=name+s;if(!BAKE[k]){const c=document.createElement('canvas');c.width=VW*s;c.height=VH*s;const q=c.getContext('2d');q.scale(s,s);q.K=s;fn(q);BAKE[k]=c}g.drawImage(BAKE[k],0,0,VW,VH)}
function grain(g,seed,n,dark,light){const r=rng(seed);for(let i=0;i<n;i++){g.fillStyle=r()<.5?dark:light;const a=r()*2+.4;g.fillRect(r()*VW,r()*VH,a,a*.8)}}
/* tache d'aquarelle : dix polygones déformés, presque transparents */
function wash(g,x,y,R,col,seed,a=.09,sq=1){const r=rng(seed);g.fillStyle=col;for(let k=0;k<10;k++){g.globalAlpha=a;const p=[],o=r()*9;for(let i=0;i<26;i++){const th=i/26*TAU,q=R*(.72+.5*fbm(i*.55+o,seed)+r()*.07);p.push([x+cos(th)*q,y+sin(th)*q*sq])}smooth(g,p);g.fill()}g.globalAlpha=1}

/* 1 · Aquarelle : bassin aux carpes */
function koi(g,t,cx,cy,rx,ry,a0,sp,L,body,spots,seed){
  const at=u=>{const th=a0+t*sp-u*L/((rx+ry)/2)*Math.sign(sp),w=sin(t*5-u*5+seed)*7*u*u;return[cx+cos(th)*(rx+w),cy+sin(th)*(ry+w)]};
  const P=[];for(let i=0;i<=22;i++)P.push(at(i/22));
  const N=P.map((p,i)=>{const a=P[max(0,i-1)],b=P[min(22,i+1)],d=hypot(b[0]-a[0],b[1]-a[1])||1;return[-(b[1]-a[1])/d,(b[0]-a[0])/d]});
  const W=u=>L*.125*Math.pow(clamp(u*5+.12),.55)*Math.pow(1-u*.93,.75);
  const side=(i,k)=>{const w=W(i/22)*k;return[P[i][0]+N[i][0]*w,P[i][1]+N[i][1]*w]};
  const shape=()=>{const p=[];for(let i=0;i<=22;i++)p.push(side(i,1));for(let i=22;i>=0;i--)p.push(side(i,-1));poly(g,p)};
  g.save();g.translate(9,14);g.globalAlpha=.2;g.fillStyle='#0a3f50';shape();g.fill();g.restore();
  const fin=(i,k,l,sw)=>{const b=side(i,k*.8),c=side(i+4,k*.7),d=N[i],q=P[i+3],e=[q[0]+d[0]*k*l+(P[i+6][0]-P[i][0])*sw,q[1]+d[1]*k*l+(P[i+6][1]-P[i][1])*sw];g.beginPath();g.moveTo(...b);g.quadraticCurveTo(b[0]+d[0]*k*l*.8,b[1]+d[1]*k*l*.8,...e);g.quadraticCurveTo((e[0]+c[0])/2,(e[1]+c[1])/2,...c);g.fill();g.stroke()};
  const wv=.4+.25*sin(t*3+seed);g.fillStyle='rgba(255,240,226,.62)';g.strokeStyle='rgba(170,90,50,.35)';g.lineWidth=.8;
  fin(5,1,L*.19,wv);fin(5,-1,L*.19,wv);fin(12,1,L*.1,.5);fin(12,-1,L*.1,.5);
  const e=P[21],d=[P[22][0]-P[18][0],P[22][1]-P[18][1]],dl=hypot(...d)||1,ux=d[0]/dl,uy=d[1]/dl,sw=sin(t*5-5+seed)*.5;
  for(const k of[-1,1]){const a=atan2(uy,ux)+k*.42+sw*.5,l=L*.3;g.beginPath();g.moveTo(...e);g.quadraticCurveTo(e[0]+cos(a+k*.35)*l*.6,e[1]+sin(a+k*.35)*l*.6,e[0]+cos(a)*l,e[1]+sin(a)*l);g.quadraticCurveTo(e[0]+cos(a-k*.3)*l*.55,e[1]+sin(a-k*.3)*l*.55,e[0]+ux*8,e[1]+uy*8);g.fill();g.stroke()}
  shape();g.fillStyle=body;g.fill();
  g.save();shape();g.clip();const r=rng(seed*77+5);
  for(const[u,k,s,c]of spots){const i=floor(u*22),x=P[i][0]+N[i][0]*k*8,y=P[i][1]+N[i][1]*k*8,p=[];for(let j=0;j<12;j++){const q=s*(.7+r()*.6);p.push([x+cos(j/12*TAU)*q,y+sin(j/12*TAU)*q])}smooth(g,p);g.fillStyle=c;g.globalAlpha=.88;g.fill();g.globalAlpha=1}
  g.lineWidth=L*.05;g.strokeStyle='rgba(255,255,255,.3)';poly(g,P.slice(1,20).map((p,i)=>[p[0]+N[i+1][0]*3,p[1]+N[i+1][1]*3]),false);g.stroke();
  g.restore();
  shape();g.strokeStyle='rgba(110,45,25,.5)';g.lineWidth=1;g.stroke();
  g.fillStyle='#20130f';for(const k of[-1,1]){const q=side(2,k*.68);ell(g,q[0],q[1],1.9,1.9);g.fill()}
}
function lily(g,x,y,R,a,seed){g.save();g.translate(x,y);g.rotate(a);g.save();g.translate(6,9);g.globalAlpha=.22;g.fillStyle='#08394a';ell(g,0,0,R,R*.94);g.fill();g.restore();
  g.beginPath();g.moveTo(0,0);g.arc(0,0,R,.22,TAU-.22);g.closePath();g.fillStyle=rg(g,-R*.2,-R*.2,R*1.2,'#b9d56c','#76ac45','#3b7a3d');g.fill();g.strokeStyle='rgba(32,80,40,.7)';g.lineWidth=1.2;g.stroke();
  g.strokeStyle='rgba(230,245,170,.45)';g.lineWidth=.9;for(let i=1;i<11;i++){const q=.22+i*(TAU-.44)/11;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(cos(q+.12)*R*.5,sin(q+.12)*R*.5,cos(q)*R*.92,sin(q)*R*.92);g.stroke()}g.restore()}
function lotus(g,x,y,s,t){g.save();g.translate(x,y);g.scale(s,s);for(let l=0;l<3;l++)for(let i=0;i<9-l*2;i++){g.save();g.rotate(i/(9-l*2)*TAU+l*.35+sin(t*.8)*.04);const q=26-l*7;g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-8,-q*.4,-6,-q*.8,0,-q);g.bezierCurveTo(6,-q*.8,8,-q*.4,0,0);g.fillStyle=lg(g,0,0,0,-q,'#fff4ee',l?'#f7b3c2':'#ee8ba5');g.fill();g.strokeStyle='rgba(180,60,95,.4)';g.lineWidth=.7;g.stroke();g.restore()}g.fillStyle='#f3bd3c';ell(g,0,0,4.5,4.5);g.fill();g.restore()}
function aquarelle(g,t){
  bake(g,'aq',q=>{q.fillStyle=lg(q,0,0,240,640,'#8fd0d0','#4ba6b9','#27799c');q.fillRect(0,0,VW,VH);const r=rng(4);
    for(let i=0;i<46;i++)wash(q,r()*VW,r()*VH,35+r()*80,['#1d6d90','#c9ede2','#2f93a5','#0f5478','#83d1c4'][i%5],i+3,.028,.7+r()*.5);
    grain(q,9,9000,'rgba(10,60,80,.10)','rgba(255,255,255,.12)')});
  g.save();g.globalCompositeOperation='soft-light';g.strokeStyle='rgba(255,255,255,.75)';for(let i=0;i<17;i++){g.lineWidth=2+n1(i,3)*4;g.beginPath();for(let x=-10;x<=370;x+=18){const y=i*40-10+sin(x*.022+i*1.7+t*.7)*15+sin(x*.05-t*.9+i)*7;x<0?g.moveTo(x,y):g.lineTo(x,y)}g.stroke()}g.restore();
  for(let k=0;k<3;k++){const a=mod(t*.33+k/3,1);g.strokeStyle=`rgba(255,255,255,${(1-a)*.55})`;g.lineWidth=1.6;ell(g,250,205,a*85,a*72);g.stroke()}
  koi(g,t,178,330,112,150,1.1,.52,165,'#fff5ea',[[.12,.2,15,'#e2522b'],[.42,-.3,17,'#e2522b'],[.72,.3,11,'#ea6a37']],1);
  koi(g,t,178,330,108,146,3.4,.52,150,'#f39a35',[[.2,.4,12,'#2a2422'],[.38,-.5,11,'#fff0dc'],[.6,.2,12,'#2a2422']],2);
  koi(g,t,178,330,114,152,5.3,.52,140,'#fff8f0',[[.1,0,13,'#d63d25'],[.5,.5,10,'#2c2828'],[.66,-.3,10,'#d63d25']],3);
  const b=k=>sin(t*.7+k)*3;lily(g,32+b(0),75,50,.5,1);lily(g,330+b(1),545,64,2.5,2);lily(g,262,605+b(2),38,4,3);lily(g,342,120+b(3),36,3.4,4);lily(g,30,560+b(4),42,5.6,5);lotus(g,54+b(0),58,1.15,t);lotus(g,318+b(1),528,1.4,t+2);
}

/* 2 · Estampe : la vague et la barque */
function estampe(g,t){
  bake(g,'es',q=>{q.fillStyle=lg(q,0,0,0,640,'#284e78','#8fb0b4','#efdcb0','#f0d9a6');q.fillRect(0,0,VW,VH);
    q.fillStyle='#d5492f';ell(q,238,150,56,56);q.fill();
    q.fillStyle='#3c668b';poly(q,[[60,420],[185,268],[198,274],[210,266],[222,272],[360,420]]);q.fill();
    q.fillStyle='#f8efd9';poly(q,[[148,314],[185,268],[198,274],[210,266],[222,272],[262,316],[246,308],[238,326],[222,306],[208,332],[194,308],[178,330],[168,308]]);q.fill();
    q.strokeStyle='rgba(23,41,66,.45)';q.lineWidth=.8;for(let i=0;i<9;i++){q.beginPath();q.moveTo(80+i*10,420-i*7);q.lineTo(172+i*3,322+i*4);q.stroke()}
    grain(q,3,7000,'rgba(80,50,20,.07)','rgba(255,250,230,.09)')});
  const cloud=(x,y,s)=>{g.fillStyle='#f6ead0';g.strokeStyle='#1c3250';g.lineWidth=1.3;for(const[a,b,w]of[[0,0,84],[-22,11,96],[14,22,72]]){g.beginPath();g.roundRect(x+a*s,y+b*s,w*s,10*s,5*s);g.fill();g.stroke()}};
  cloud(mod(30+t*7,460)-90,92,1.1);cloud(mod(290+t*4.5,480)-100,214,.9);
  const row=(y,c,ph,A,step)=>{g.fillStyle=c;const f=x=>y+sin(x*.021+t*1.5+ph)*A+sin(x*.05-t+ph)*A*.3;g.beginPath();g.moveTo(-5,650);for(let x=-5;x<=366;x+=6)g.lineTo(x,f(x));g.lineTo(366,650);g.fill();g.strokeStyle='#142a47';g.lineWidth=1.7;g.stroke();
    g.strokeStyle='rgba(238,228,200,.85)';g.lineWidth=1.3;for(let k=1;k<4;k++){g.beginPath();for(let x=-5;x<=366;x+=6){const q=f(x)+k*step+sin(x*.08+k)*1.5;x<0?g.moveTo(x,q):g.lineTo(x,q)}g.setLineDash([50,14,18,20]);g.lineDashOffset=-t*16+k*31;g.stroke()}g.setLineDash([])};
  row(404,'#7ba3ad',0,6,6);row(436,'#4f83a0',1.7,9,7);
  const by=446+sin(t*1.5+4.2)*12,ba=cos(t*1.5+4.2)*.14;g.save();g.translate(262,by);g.rotate(ba);g.strokeStyle='#142a47';g.lineWidth=1.8;g.fillStyle='#c79a5b';g.beginPath();g.moveTo(-62,-12);g.quadraticCurveTo(-10,22,66,-22);g.quadraticCurveTo(20,30,-34,17);g.closePath();g.fill();g.stroke();for(let i=0;i<4;i++){const x=-26+i*17,l=sin(t*3+i*.4)*3;g.fillStyle='#24476e';ell(g,x+l,-6-i*1.5,7,9);g.fill();g.stroke();g.fillStyle='#efd9ae';ell(g,x+l+2,-18-i*1.5,4.6,4.6);g.fill();g.stroke()}g.restore();
  // la grande vague : elle respire, l'écume suit avec un temps de retard
  const b=sin(t*1.5),b2=sin(t*1.5-.6),C=[212+b*9,214+b*7];
  g.beginPath();g.moveTo(-10,650);g.lineTo(-10,232+b*4);g.bezierCurveTo(40,120+b*6,150,110+b*7,...C);g.bezierCurveTo(170,192+b*6,112,236,118,322);g.bezierCurveTo(124,420,210,476,372,508+b2*4);g.lineTo(372,650);g.closePath();
  g.fillStyle=lg(g,0,130,170,560,'#2f679a','#1d4a7c','#12325c');g.fill();g.save();g.clip();
  for(let i=0;i<9;i++){g.strokeStyle=i%2?'#e9e2c8':'#79a8bd';g.lineWidth=i%2?3.2:6.5;const o=i*15;g.beginPath();g.moveTo(-14+o*.2,640);g.bezierCurveTo(-10+o*.7,400+b*4,8+o*.5,236+o*1.2+b*6,C[0]-24-o*.75,C[1]-36+o*.32+b2*4);g.stroke()}g.restore();
  g.strokeStyle='#142a47';g.lineWidth=2.2;g.stroke();
  // écume : doigts puis bulles, le contour d'abord et le blanc ensuite, pour une seule masse
  const F=[];for(let i=0;i<44;i++){const u=i/43,v=1-u,X=v*v*v*-10+3*v*v*u*40+3*v*u*u*150+u*u*u*C[0],Y=v*v*v*(232+b*4)+3*v*v*u*(120+b*6)+3*v*u*u*(110+b*7)+u*u*u*C[1];F.push([X+(n1(i*3.1,6)-.5)*12,Y+2+(n1(i*2.3,9)-.5)*13,(5+u*7)*(.65+n1(i*1.9,4)*.8)*(1+.08*sin(t*3+i*1.7)),u])}
  const doigts=()=>F.forEach(([x,y,s,u],i)=>{if(u<.42||i%2)return;const a=1.35-u*.75+sin(t*2.4-i*.3)*.2+(n1(i,12)-.5)*.5,l=16+u*24*(.6+n1(i,15)*.7),w=5;g.beginPath();g.moveTo(x-w,y);g.quadraticCurveTo(x+cos(a)*l*.6-w,y+sin(a)*l*.7,x+cos(a-.5)*l,y+sin(a-.5)*l+4);g.quadraticCurveTo(x+cos(a)*l*.5+w,y+sin(a)*l*.35,x+w,y);g.closePath()
    ;m?g.fill():g.stroke()});
  let m=0;g.lineWidth=3.4;g.strokeStyle='#142a47';g.fillStyle='#fbf5e4';for(m=0;m<2;m++){doigts();for(const[x,y,s]of F){ell(g,x,y,s,s*.92);m?g.fill():g.stroke()}}
  g.fillStyle='#fbf5e4';for(let i=0;i<30;i++){const a=mod(t*.42+n1(i,8),1),x=C[0]-60+n1(i,5)*130+a*34,y=C[1]-42+a*a*150-n1(i,6)*35;ell(g,x,y,2.9*(1-a*.5),2.9*(1-a*.5));g.fill()}
  row(548,'#2c6390',3,9,9);row(594,'#173e6b',4.8,8,10);
}

/* 3 · Encre : grues au-dessus des montagnes */
function encre(g,t){
  bake(g,'en',q=>{q.fillStyle=lg(q,0,0,0,640,'#efe8d8','#e6dcc6');q.fillRect(0,0,VW,VH);wash(q,190,110,130,'#8d8878',6,.012);
    q.fillStyle='#cf3b27';ell(q,256,136,42,42);q.fill();wash(q,256,136,45,'#cf3b27',21,.07);
    for(let k=0;k<5;k++){const y=300+k*62,A=165-k*13,f=x=>y-A*Math.pow(fbm(x*.0125+k*7.3,k+2),1.6)-fbm(x*.09,k+9)*13+26;
      q.beginPath();q.moveTo(-4,660);for(let x=-4;x<=364;x+=2)q.lineTo(x,f(x));q.lineTo(364,660);q.closePath();const d=.26+k*.15;q.fillStyle=lg(q,0,y-A*.8,0,y+75,`rgba(28,30,34,${d})`,`rgba(60,62,66,${d*.45})`,'rgba(232,223,203,.97)');q.fill();
      q.save();q.clip();const r=rng(k+50);for(let i=0;i<150;i++){const x=r()*VW,yy=f(x)+r()*46;q.strokeStyle=`rgba(18,18,22,${.05+r()*.17})`;q.lineWidth=.5+r()*2;q.beginPath();q.moveTo(x,yy);q.lineTo(x+(r()-.5)*16,yy+8+r()*24);q.stroke()}q.restore()}
    grain(q,8,8000,'rgba(60,45,30,.07)','rgba(255,255,255,.1)')});
  for(let k=0;k<3;k++){const x=mod(t*(7+k*4)+k*170,620)-130,y=330+k*74;g.save();g.translate(x,y);g.scale(1,.16);g.fillStyle=rg(g,0,0,170,'rgba(240,233,216,.95)','rgba(240,233,216,0)');ell(g,0,0,170,170);g.fill();g.restore()}
  const grue=(x,y,s,ph)=>{const f=sin(t*3.4+ph),h=sin(t*3.4+ph-.7);g.save();g.translate(x,y-f*5*s);g.scale(s,s);g.rotate(-.1);g.lineCap='round';
    g.strokeStyle='#1b1a1c';g.lineWidth=1.8;g.beginPath();g.moveTo(-26,3);g.lineTo(-74,11+h*2);g.moveTo(-26,5);g.lineTo(-70,16+h*2);g.stroke();
    const w=(o,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(14,-2);g.quadraticCurveTo(4+o,-34*f-8,-14+o,-66*f-6);g.quadraticCurveTo(-28+o,-60*h-4,-38+o*.5,-40*h);g.quadraticCurveTo(-26,-14*h,-18,3);g.fill();g.fillStyle='#1c1b1e';for(let i=0;i<5;i++){const u=i/4,bx=mix(-14,-38,u)+o*(1-u*.5),by=mix(-66*f-6,-40*h,u);g.beginPath();g.moveTo(bx+3,by+3);g.lineTo(bx-13,by+(f>0?-5:7)*(1-u)+3);g.lineTo(bx-4,by+8);g.fill()}};
    w(12,'#d9d2c3');g.fillStyle='#fbf8ef';g.beginPath();g.moveTo(26,-3);g.quadraticCurveTo(2,-14,-30,2);g.quadraticCurveTo(0,14,26,-3);g.fill();g.strokeStyle='#2a292b';g.lineWidth=.9;g.stroke();w(-2,'#fbf8ef');
    g.strokeStyle='#19181a';g.lineWidth=4;g.beginPath();g.moveTo(22,-4);g.quadraticCurveTo(44,-13,62,-8);g.stroke();g.fillStyle='#c93a28';ell(g,64,-11,4,2.8);g.fill();g.fillStyle='#19181a';g.beginPath();g.moveTo(64,-10);g.lineTo(84,-5);g.lineTo(64,-6);g.fill();g.restore()};
  grue(mod(215+t*17,520)-80,254,1.12,0);grue(mod(370+t*13,520)-80,170,.66,1.3);grue(mod(150+t*14,520)-80,214,.52,2.4);
  const s=sin(t*1.1)*.018;g.save();g.translate(372,470);g.rotate(s);g.lineCap='round';g.strokeStyle='#17161a';const br=(x0,y0,x1,y1,x2,y2,w)=>{g.lineWidth=w;g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo(x1,y1,x2,y2);g.stroke()};
  br(10,60,-50,30,-120,42,10);br(-50,38,-90,-8,-150,-14,6);br(-112,42,-160,46,-206,72,5);const r=rng(12);for(const[x,y,n]of[[-150,-18,30],[-108,2,26],[-70,14,26],[-120,38,28],[-164,48,24],[-206,68,30]])for(let i=0;i<n;i++){const a=-PI/2+(r()-.5)*2.5,l=13+r()*17;g.lineWidth=.8+r()*.8;const X=x+(r()-.5)*28,Y=y+(r()-.5)*7;g.beginPath();g.moveTo(X,Y);g.lineTo(X+cos(a)*l,Y+sin(a)*l*.8);g.stroke()}g.restore();
}

/* 4 · Pixel art : un chat sur les toits. Vrais pixels : 90 × 160, 12 images par seconde */
let PX;
function pixel(g,T){
  const t=floor(T*12)/12;PX=PX||Object.assign(document.createElement('canvas'),{width:90,height:160});const q=PX.getContext('2d'),R=(x,y,w,h,c)=>{q.fillStyle=c;q.fillRect(floor(x),floor(y),w,h)};
  const B=['#120b3a','#1d1155','#321a72','#54248a','#86339a','#c2498f','#f0766f'];for(let y=0;y<160;y++){const v=y/118*6,i=min(6,floor(v)),f=v-i;R(0,y,90,1,B[i]);if(i<6)for(let x=0;x<90;x++)if(f>[.2,.7,.95,.45][(x&1)+2*(y&1)])R(x,y,1,1,B[i+1])}
  for(let i=0;i<46;i++){const a=n1(i,7);if(sin(t*3+i*2)>-.5)R(a*90,n1(i,9)*70,1,1,i%5?'#b9a5ff':'#fff')}
  for(let y=-13;y<=13;y++)for(let x=-13;x<=13;x++)if(x*x+y*y<176)R(62+x,34+y,1,1,x*x+y*y>140&&x+y>0?'#e8b98f':'#ffeec2');for(const[x,y,w]of[[56,28,4],[66,38,5],[60,42,3],[68,29,2]])R(x,y,w,w-1,'#f0cf9c');
  const cl=(x,y,c)=>{R(x,y,22,3,c);R(x+4,y-3,12,3,c);R(x+8,y-5,5,2,c);R(x-4,y+2,29,2,c)};cl(mod(t*4,130)-30,56,'#7a3aa0');cl(mod(60+t*3,130)-30,74,'#a64a9c');cl(mod(95+t*5,130)-30,22,'#3f2280');
  const sky=(sp,y0,c,win,s,w)=>{for(let i=-1;i<12;i++){const j=i+floor(t*sp/w),x=i*w-floor(mod(t*sp,w)),h=14+floor(n1(j*3.7,s)*34);R(x,y0-h,w-1,h+80,c);if(n1(j,s+4)>.6)R(x+floor(w/2),y0-h-6,1,6,c);for(let a=2;a<w-3;a+=3)for(let b=3;b<h+20;b+=4)if(n1(j*13+a*5+b*1.7,s+2)>.55)R(x+a,y0-h+b,1,2,win)}};
  sky(1.5,104,'#4a2380','#e07a9c',1,11);sky(4,122,'#26145a','#ffd166',2,15);
  R(0,132,90,28,'#0d0828');R(0,130,90,2,'#3b2372');for(let i=0;i<12;i++)R(i*8+(i%2),136,6,1,'#1f1148');for(let i=0;i<12;i++)R(i*8+4,142,6,1,'#1f1148');R(8,114,12,18,'#170d3c');R(6,112,16,3,'#3b2372');
  for(let i=0;i<4;i++){const a=mod(t*.5+i/4,1);const s=2+floor(a*4);R(12+sin(a*6+i)*3+a*7,110-a*26,s,s,a>.6?'#6a4aa0':'#9b83c9')}
  const X=50,Y=130,k='#07041a';R(X-6,Y-9,13,9,k);R(X-5,Y-14,10,6,k);R(X-3,Y-17,9,5,k);R(X-4,Y-24,11,8,k);R(X-4,Y-27,3,3,k);R(X+4,Y-27,3,3,k);R(X-3,Y-28,1,1,k);R(X+5,Y-28,1,1,k);if(mod(t,2.6)>.17){R(X-2,Y-21,2,2,'#8dffb0');R(X+3,Y-21,2,2,'#8dffb0')}R(X+7,Y-18,1,8,'#d1589a');
  for(let i=0;i<13;i++)R(X-7-i*.9,Y-3-i*.75+sin(t*3-i*.35)*i*.45,3,3,k);
  g.imageSmoothingEnabled=false;g.drawImage(PX,0,0,VW,VH);g.imageSmoothingEnabled=true;
}

/* 5 · Vitrail : le verre s'allume quand la lumière passe */
let VC;
function cells(){if(VC)return VC;const r=rng(31),S=[],sx=180,sy=235;for(let k=0;k<9;k++){const n=[1,10,14,18,20,22,24,26,28][k];for(let i=0;i<n;i++){const a=(i+(k%2)*.5+(r()-.5)*.25)/n*TAU,R=[0,42,78,120,165,215,270,335,410][k]*(1+(r()-.5)*.05);const x=sx+cos(a)*R,y=sy+sin(a)*R;if(x>-40&&x<400&&y>-40&&y<690)S.push([x,y,R])}}
  VC=S.map((s,i)=>{let P=[[0,0],[VW,0],[VW,VH],[0,VH]];S.forEach((o,j)=>{if(i===j)return;const mx=(s[0]+o[0])/2,my=(s[1]+o[1])/2,dx=o[0]-s[0],dy=o[1]-s[1],f=p=>(p[0]-mx)*dx+(p[1]-my)*dy,Q=[];P.forEach((a,k)=>{const b=P[(k+1)%P.length],fa=f(a),fb=f(b);if(fa<=0)Q.push(a);if(fa*fb<0){const u=fa/(fa-fb);Q.push([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u])}});P=Q});
    const[x,y,R]=s,h1=430-60*sin(x*.017+.6),h2=510-34*sin(x*.02+2.6),v=n1(i*5.1,3);let c;if(y>h2+44)c=[205+v*14,75,30+v*14];else if(y>h2)c=[165+v*24,62,30+v*13];else if(y>h1)c=[128+v*34,55,30+v*14];else if(R<50)c=[46,100,64+v*8];else if(R<90)c=[34+v*8,98,56];else if(R<135)c=[16+v*10,92,54];else if(R<185)c=[350+v*14,76,48];else if(R<240)c=[292+v*26,50,42];else c=[222+v*22,66,32+v*13];return{P,x,y,R,c}}).filter(c=>c.P.length>2);return VC}
function vitrail(g,t){
  g.fillStyle='#0a0708';g.fillRect(0,0,VW,VH);const sw=mod(t*.36,1.5)*900-160;
  for(const{P,x,y,R,c}of cells()){const L=.8+.15*sin(t*1.5-R*.025)+.5*Math.exp(-Math.pow((x+y*.6-sw)/70,2));g.fillStyle=`hsl(${c[0]} ${c[1]}% ${min(90,c[2]*L*1.12)}%)`;poly(g,P);g.fill();g.fillStyle=rg(g,x-5,y-7,34,'rgba(255,255,255,.3)','rgba(255,255,255,0)');g.fill()}
  g.lineJoin='round';for(const[w,c]of[[5.4,'#0b0809'],[1.1,'rgba(150,140,150,.45)']]){g.lineWidth=w;g.strokeStyle=c;for(const q of cells()){poly(g,q.P);g.stroke()}}
  const f=sin(t*3.6),y=262-f*8,x=186+sin(t*.8)*12;g.save();g.translate(x,y);g.rotate(-.12);g.scale(1.25,1.25);const pl=(p,c)=>{poly(g,p);g.fillStyle=c;g.fill();g.strokeStyle='#0b0809';g.lineWidth=4;g.stroke()};
  const wing=(s,c1,c2)=>{const h=s*(62*f+12);pl([[-14,0],[16,-2],[4,-h*.55],[-16,-h*.5]],c1);pl([[4,-h*.55],[-16,-h*.5],[-34,-h],[-4,-h*1.15]],c2);pl([[-14,0],[-16,-h*.5],[-34,-h],[-46,-h*.55]],c1)};
  wing(.8,'#a9cfe8','#c9e2f0');pl([[-26,4],[-70,-6],[-78,8],[-68,20]],'#cfe4f3');pl([[40,-8],[10,-14],[-28,2],[-12,16],[20,12]],'#fbfcff');pl([[40,-8],[58,-18],[66,-6],[50,6],[20,12]],'#eef5fb');pl([[65,-11],[82,-5],[64,-3]],'#f2a93b');g.fillStyle='#0b0809';ell(g,56,-9,2.4,2.4);g.fill();wing(1,'#eaf4fb','#ffffff');g.restore();
  g.strokeStyle='#0b0809';g.lineWidth=13;g.strokeRect(0,0,VW,VH);
}

/* 6 · Papier découpé : un renard dans la forêt */
function papier(g,t){
  const sh=(b,y,a=.42)=>{g.shadowColor=`rgba(30,10,20,${a})`;g.shadowBlur=b*g.K;g.shadowOffsetY=y*g.K},no=()=>{g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetY=0};
  g.fillStyle='#ffe3b0';g.fillRect(0,0,VW,VH);sh(12,4);for(const[R,c]of[[215,'#ffd290'],[160,'#ffbd70'],[110,'#ff9f58'],[66,'#fff1cf']]){g.fillStyle=c;ell(g,205,215,R+sin(t*1.2+R)*3,R+sin(t*1.2+R)*3);g.fill()}
  const lay=(y,c,A,sp,s)=>{g.fillStyle=c;g.beginPath();g.moveTo(-20,680);for(let x=-20;x<=380;x+=6)g.lineTo(x,y-A*fbm((x+t*sp)*.011,s));g.lineTo(380,680);g.fill()};
  const tree=(x,y,h,c,k)=>{g.save();g.translate(x,y);g.rotate(sin(t*1.3+k)*.018);g.fillStyle=c;for(let i=0;i<4;i++){const w=h*(.17+i*.055),b=-h*(.76-i*.2);poly(g,[[0,b-h*.24],[w,b+h*.06],[w*.45,b+h*.035],[-w*.45,b+h*.035],[-w,b+h*.06]]);g.fill()}g.restore()};
  const trees=(y,c,h,sp,gap,s)=>{const o=t*sp;for(let i=floor(o/gap)-1;i<(o+VW)/gap+1;i++){const v=n1(i*2.3,s);tree(i*gap-o+v*20,y+v*14,h*(.75+v*.5),c,i)}};
  lay(400,'#e8735a',110,5,3);trees(425,'#c4505a',150,9,64,4);lay(452,'#a83f5b',60,9,5);trees(494,'#6d2f5c',205,17,88,6);lay(512,'#55295a',44,17,7);
  // le renard : le corps rebondit, la queue suit
  const p=t*8.2,b=abs(sin(p))*8,x=182,y=508-b;g.save();g.translate(x,y);g.rotate(sin(p*2)*.03);g.scale(1.12,1.12);
  const leg=(lx,ph,c)=>{const a=sin(p+ph)*.75;g.save();g.translate(lx,10);g.rotate(a);g.fillStyle=c;g.beginPath();g.roundRect(-5,-6,10,30,5);g.fill();g.translate(0,20);g.rotate(max(0,-sin(p+ph-.9))*.9);g.fillStyle='#3a1c30';g.beginPath();g.roundRect(-4,-2,8.5,21,4);g.fill();g.restore()};
  sh(5,3,.35);leg(-30,PI+.5,'#b8451f');leg(28,.5,'#b8451f');
  const w1=sin(p*1-.8)*.17,w2=sin(p-1.6)*.24;g.save();g.translate(-42,-6);g.rotate(w1);g.fillStyle='#ee6b2d';g.beginPath();g.moveTo(6,-8);g.bezierCurveTo(-26,-40,-62,-34,-84,-12);g.bezierCurveTo(-66,14,-30,18,6,9);g.fill();g.translate(-57,-9);g.rotate(w2*.5);g.fillStyle='#fff3df';g.beginPath();g.moveTo(0,-17);g.quadraticCurveTo(-20,-16,-34,0);g.quadraticCurveTo(-14,16,2,14);g.quadraticCurveTo(-10,6,-2,0);g.quadraticCurveTo(-9,-8,0,-17);g.fill();g.restore();
  g.fillStyle='#f47a35';g.beginPath();g.moveTo(-50,-8);g.bezierCurveTo(-40,-30,10,-26,42,-28);g.bezierCurveTo(54,-14,52,10,36,18);g.bezierCurveTo(10,10,-12,12,-34,18);g.bezierCurveTo(-50,16,-54,4,-50,-8);g.fill();no();g.fillStyle='#fff3df';g.beginPath();g.moveTo(44,-16);g.quadraticCurveTo(52,8,34,17);g.quadraticCurveTo(26,8,34,-8);g.fill();sh(5,3,.35);
  leg(-36,.2,'#f47a35');leg(35,PI+.2,'#f47a35');
  g.save();g.translate(46,-28);g.rotate(sin(p*2-.6)*.06-.04);g.fillStyle='#c94f22';poly(g,[[2,-18],[4,-50],[22,-26]]);g.fill();g.fillStyle='#f47a35';poly(g,[[-14,-14],[-10,-47],[10,-28],[34,-15],[58,2],[56,7],[24,16],[-6,14]]);g.fill();no();g.fillStyle='#fff3df';poly(g,[[2,14],[18,0],[56,4],[56,7],[24,16]]);g.fill();g.fillStyle='#3a1c30';poly(g,[[-9,-24],[-8,-39],[3,-27]]);g.fill();ell(g,57,3,4.2,3.6);g.fill();const bl=mod(t,2.3)<.12?.15:1;ell(g,20,-9,3.2,3.8*bl);g.fill();g.restore();g.restore();
  sh(12,-2,.45);lay(572,'#321c44',34,42,8);no();
  sh(4,3,.35);for(let i=0;i<13;i++){const a=mod(t*.16+n1(i,3),1),X=mod(n1(i,5)*460-t*30,430)-30+sin(t*1.7+i)*16,Y=a*700-40,s=5+n1(i,6)*6;g.save();g.translate(X,Y);g.rotate(t*1.3+i);g.scale(1,cos(t*2.2+i)*.6+.55);g.fillStyle=['#ffb347','#f4683a','#fff0cf'][i%3];g.beginPath();g.moveTo(-s,0);g.quadraticCurveTo(0,-s,s,0);g.quadraticCurveTo(0,s,-s,0);g.fill();g.restore()}
  sh(16,-3,.5);g.fillStyle='#1d1230';for(let i=0;i<9;i++){const X=mod(i*52-t*74,470)-60;g.save();g.translate(X,652);g.rotate(sin(t*1.8+i)*.06);for(let k=-3;k<=3;k++){g.save();g.rotate(k*.3);g.beginPath();g.moveTo(-5,0);g.quadraticCurveTo(-8,-34,0,-62+abs(k)*7);g.quadraticCurveTo(8,-34,5,0);g.fill();g.restore()}g.restore()}no();
}

/* 7 · Huile : la nuit en coups de pinceau, chaque trait suit le vent */
let VG;const ST=[[272,104,46,1],[84,82,20,-1],[176,58,15,1],[60,204,17,1],[318,226,18,-1],[196,196,24,-1]];
function huile(g,t){
  if(!VG){const r=rng(5);VG=[];for(let i=0;i<3300;i++){const y=r()*470-10;VG.push([r()*380-10,y,r(),r(),r()])}}
  bake(g,'hu',q=>{q.fillStyle=lg(q,0,0,0,640,'#122a63','#1f4b8d','#2c5f8c','#16314f');q.fillRect(0,0,VW,VH)});
  const fld=(x,y)=>{let a=.25*sin(x*.013+y*.006)+.3*sin(y*.021-x*.004),vx=cos(a),vy=sin(a);for(const[sx,sy,R,d]of ST){const dx=x-sx,dy=y-sy,q=hypot(dx,dy)+.1,w=Math.exp(-Math.pow(q/(R*1.9),2))*3.4;vx+=-dy/q*w*d;vy+=dx/q*w*d}return atan2(vy,vx)};
  g.lineCap='round';
  for(const[x0,y0,a,b,c]of VG){const u=mod(t*(.22+a*.16)+b,1),th=fld(x0,y0),l=9+c*10,x=x0+cos(th)*(u-.5)*24,y=y0+sin(th)*(u-.5)*24;let n=9;for(const[sx,sy,R]of ST)n=min(n,hypot(x-sx,y-sy)/R);
    let h;if(n<.6)h=[46+a*8,96,68+c*16];else if(n<1.1)h=[42+a*12,88,56+c*18];else if(n<1.75)h=a<.5?[52+c*22,58,64]:[194,46,54+c*20];else{const k=y/470;h=a<.13?[48,42,66]:a<.36?[196+c*12,55,58+c*18]:[214+c*14-k*14,64,24+c*24+k*8]}
    g.globalAlpha=sin(u*PI)*.92;g.strokeStyle=`hsl(${h[0]} ${h[1]}% ${h[2]}%)`;g.lineWidth=2.6+a*2.4;const t2=fld(x+cos(th)*l,y+sin(th)*l);g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+cos(th)*l*.5,y+sin(th)*l*.5,x+cos((th+t2)/2)*l,y+sin((th+t2)/2)*l);g.stroke()}
  g.globalAlpha=1;
  bake(g,'hu2',q=>{const r=rng(8);q.lineCap='round';for(let k=0;k<3;k++){const f=x=>405+k*40-60*fbm(x*.011+k*3,k+20);for(let i=0;i<1000;i++){const x=r()*380-10,y=f(x)+r()*(k==2?170:90),s=f(x+6)-f(x-6);q.strokeStyle=`hsl(${[214,200,152][k]+r()*24} 46% ${[24,21,15][k]+r()*17}%)`;q.lineWidth=2.5+r()*2.5;q.beginPath();q.moveTo(x-7,y-s*.5);q.lineTo(x+7,y+s*.5);q.stroke()}}
    for(let i=0;i<13;i++){const x=118+i*18+r()*8,y=512+r()*52,w=17+r()*11,h=14+r()*9;q.fillStyle=`hsl(${208+r()*20} 30% ${23+r()*15}%)`;q.fillRect(x,y,w,h);q.fillStyle=`hsl(${14+r()*14} 48% ${25+r()*13}%)`;poly(q,[[x-3,y+1],[x+w/2,y-11],[x+w+3,y+1]]);q.fill();q.strokeStyle='#0d1830';q.lineWidth=1.4;q.strokeRect(x,y,w,h)}q.fillStyle='#223452';q.fillRect(224,478,13,56);poly(q,[[221,480],[230.5,424],[240,480]]);q.fill()});
  for(let i=0;i<15;i++){const x=124+n1(i,41)*216,y=521+n1(i,42)*48,f=.75+.25*sin(t*5+i*2.7);g.fillStyle=rg(g,x+2,y+3,13,`rgba(255,205,90,${.6*f})`,'rgba(255,180,60,0)');g.fillRect(x-14,y-14,34,34);g.fillStyle=`rgba(255,221,120,${f})`;g.fillRect(x,y,4.5,6)}
  const r=rng(77);for(let i=0;i<620;i++){const u=r(),s=r()*2-1,w=50*Math.pow(sin(PI*Math.pow(1-u,.62)),.8)*(1-u*.4),sway=sin(t*1.4-u*2.4)*13*u*u,x=60+s*w+sway,y=668-u*455,a=-PI/2+s*.45+sin(u*16+s*3+t*1.4)*.36;g.strokeStyle=`hsl(${112+r()*60} ${28+r()*24}% ${7+r()*15}%)`;g.lineWidth=3+r()*3;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+cos(a)*13,y+sin(a)*13,x+cos(a+.3)*25,y+sin(a+.3)*25);g.stroke()}
}

/* 8 · Lumière : méduses des grands fonds */
function meduse(g,t){
  g.fillStyle=lg(g,0,0,0,640,'#0b4a72','#062a55','#040f2c','#02061a');g.fillRect(0,0,VW,VH);g.save();g.globalCompositeOperation='lighter';
  for(let i=0;i<6;i++){const x=10+i*68+sin(t*.4+i)*22;g.fillStyle=lg(g,0,-10,0,430,`rgba(110,215,255,${.10+.05*sin(t*.8+i*2)})`,'rgba(90,200,255,0)');poly(g,[[x,-10],[x+26,-10],[x+100,430],[x-14,430]]);g.fill()}
  for(let i=0;i<60;i++){const y=640-mod(n1(i,3)*640+t*(8+n1(i,4)*16),660),x=n1(i,5)*360+sin(t+i)*7,s=.7+n1(i,6)*1.9;g.fillStyle=`rgba(150,235,255,${.2+.4*n1(i+t*.7,8)})`;ell(g,x,y,s,s);g.fill()}
  const jelly=(x,y,R,h,ph)=>{const c=t*2.1+ph,p=sin(c),op=1+p*.13,H=1-p*.13;g.save();g.translate(x,y-sin(c-1)*R*.16);g.rotate(sin(t*.6+ph)*.1);
    g.fillStyle=rg(g,0,0,R*2.7,`hsla(${h},100%,62%,.36)`,`hsla(${h},100%,50%,.09)`,'transparent');ell(g,0,0,R*2.7,R*2.7);g.fill();g.lineCap='round';
    for(let i=0;i<17;i++){const u=i/16*2-1,L=R*(2.7+n1(i,ph)*1.7);g.beginPath();for(let k=0;k<=16;k++){const v=k/16,X=u*R*.9*op*(1-v*.25)+sin(c-v*4.6+i*.35)*R*.24*v,Y=v*L*H+R*.1;k?g.lineTo(X,Y):g.moveTo(X,Y)}g.strokeStyle=lg(g,0,0,0,L,`hsla(${h+18},100%,74%,.75)`,`hsla(${h-35},100%,60%,0)`);g.lineWidth=R*.022+.4;g.stroke()}
    for(let i=0;i<5;i++){const u=(i-2)/2.4;g.beginPath();for(let k=0;k<=14;k++){const v=k/14,w=R*.15*(1-v)*(1+.35*sin(v*22+i)),X=u*R*.5+sin(c-v*3.6+i)*R*.2*v;k?g.lineTo(X+w,v*R*2.2):g.moveTo(X+w,0)}for(let k=14;k>=0;k--){const v=k/14,w=R*.15*(1-v)*(1+.35*sin(v*22+i+2));g.lineTo(u*R*.5+sin(c-v*3.6+i)*R*.2*v-w,v*R*2.2)}g.fillStyle=lg(g,0,0,0,R*2.2,`hsla(${h+28},100%,82%,.5)`,`hsla(${h},100%,60%,0)`);g.fill()}
    g.beginPath();g.moveTo(-R*op,R*.12);g.bezierCurveTo(-R*1.05*op,-R*1.2*H,R*1.05*op,-R*1.2*H,R*op,R*.12);for(let i=0;i<8;i++){const a=mix(1,-1,(i+.5)/8)*R*op,b=mix(1,-1,(i+1)/8)*R*op;g.quadraticCurveTo(a,R*(.28+p*.05),b,R*.12)}g.fillStyle=rg(g,0,-R*.28,R*1.15,`hsla(${h+38},100%,90%,.85)`,`hsla(${h+8},100%,66%,.5)`,`hsla(${h-22},100%,56%,.42)`);g.fill();g.strokeStyle=`hsla(${h+26},100%,86%,.8)`;g.lineWidth=1.3;g.stroke();
    for(let i=-3;i<=3;i++){g.beginPath();g.moveTo(0,-R*.74*H);g.quadraticCurveTo(i*R*.32*op,-R*.5*H,i*R*.29*op,R*.1);g.strokeStyle=`hsla(${h+38},100%,90%,.3)`;g.lineWidth=1.2;g.stroke()}g.restore()};
  jelly(292,118+sin(t*.5)*10,25,195,2);jelly(66,414+sin(t*.6+1)*12,33,268,4);jelly(302,476+sin(t*.5+2)*9,19,190,1);jelly(182+sin(t*.4)*9,232,83,322,0);g.restore();
}

/* 9 · BD : noir, blanc, et un parapluie rouge */
function bd(g,t){
  bake(g,'bd',q=>{q.fillStyle='#f6f3ea';q.fillRect(0,0,VW,VH);q.fillStyle='#111';for(let y=0;y<56;y++)for(let x=0;x<54;x++){const X=x*7+(y%2)*3.5,Y=y*7,r=4.3*(1-Y/400)*(hypot(X-112,Y-150)<78?0:1);if(r>.3){ell(q,X,Y,r,r);q.fill()}}
    q.fillStyle='#fffdf5';ell(q,112,150,70,70);q.fill();q.lineWidth=4;q.strokeStyle='#111';q.stroke();
    const r=rng(15);let x=-10;while(x<370){const w=38+r()*36,h=130+r()*190;q.fillStyle='#111';q.fillRect(x,480-h,w,h);if(r()>.5){q.fillRect(x+w*.3,480-h-14,w*.3,14);q.fillRect(x+w*.45,480-h-34,2.5,22)}for(let a=8;a<w-8;a+=12)for(let b=12;b<h-8;b+=17)if(r()>.45){q.fillStyle='#fffdf5';q.fillRect(x+a,480-h+b,6.5,9)}x+=w+3}
    q.fillStyle='#fffdf5';q.fillRect(0,480,VW,160);q.fillStyle='#111';q.fillRect(0,478,VW,7);for(let i=0;i<42;i++){q.fillStyle='#111';const y=495+r()*140,l=26+r()*92;q.fillRect(r()*360-30,y,l,1+(y-480)*.022)}});
  g.save();g.beginPath();g.rect(0,484,VW,156);g.clip();g.globalAlpha=.8;g.translate(186,1088);g.scale(1,-1);bdPerso(g,t,true);g.restore();
  g.save();g.translate(186,0);bdPerso(g,t,false);g.restore();
  g.lineCap='round';for(const[w,c]of[[3.6,'#fffdf5'],[1.4,'#111']])for(let i=0;i<64;i++){const v=mod(t*(1.7+n1(i,2)*.8)+n1(i,3),1),x=n1(i,4)*450-v*70,y=v*720-50,l=20+n1(i,5)*22;g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x-l*.11,y+l);g.stroke()}
  for(let i=0;i<13;i++){const a=mod(t*1.6+n1(i,12),1),k=floor(t*1.6+n1(i,12)),x=n1(i*3+k*7.3,13)*360,y=506+n1(i*5+k*3.1,14)*120;g.strokeStyle=`rgba(17,17,17,${1-a})`;g.lineWidth=1.8;ell(g,x,y,a*17,a*5);g.stroke()}
  g.strokeStyle='#111';g.lineWidth=14;g.strokeRect(0,0,VW,VH);
}
function bdPerso(g,t,ref){const p=t*4.4,b=abs(cos(p))*5,y=544;g.save();g.translate(0,y);g.lineCap='round';g.lineJoin='round';
  for(const k of[0,PI]){const a=sin(p+k)*.5,kn=max(0,cos(p+k))*.7;g.strokeStyle='#111';g.lineWidth=12;const hx=0,hy=-72-b,kx=hx+sin(a)*36,ky=hy+cos(a)*36,fx=kx+sin(a-kn)*36,fy=ky+cos(a-kn)*36;g.beginPath();g.moveTo(hx,hy);g.lineTo(kx,ky);g.lineTo(fx,fy);g.lineTo(fx+10,fy+1);g.stroke()}
  g.translate(0,-b);const s=sin(p-.8)*7;g.fillStyle='#fffdf5';g.strokeStyle='#111';g.lineWidth=4;g.beginPath();g.moveTo(-15,-146);g.quadraticCurveTo(-24,-100,-34-s,-44);g.quadraticCurveTo(0,-34,27-s*.4,-46);g.quadraticCurveTo(20,-100,17,-146);g.closePath();g.fill();g.stroke();g.fillStyle='#111';g.fillRect(-23,-104,43,7);for(let i=0;i<8;i++){g.lineWidth=1.6;g.beginPath();g.moveTo(-26+i*3-s*.6,-52+i*.6);g.lineTo(-19+i*3,-90);g.stroke()}
  g.lineWidth=4;g.fillStyle='#fffdf5';ell(g,3,-160,14,16);g.fill();g.stroke();g.fillStyle='#111';g.beginPath();g.moveTo(16,-172);g.quadraticCurveTo(-2,-188,-14,-168);g.quadraticCurveTo(-26-s*.6,-146,-20-s,-130);g.quadraticCurveTo(-8,-140,-6,-158);g.quadraticCurveTo(4,-168,16,-172);g.fill();ell(g,10,-160,1.8,2.6);g.fill();
  g.save();g.translate(20,-124);g.rotate(.08+sin(p-.5)*.035);g.lineWidth=11;g.beginPath();g.moveTo(-18,-12);g.lineTo(0,4);g.stroke();g.lineWidth=4;g.beginPath();g.moveTo(0,8);g.lineTo(0,-118);g.stroke();g.fillStyle='#e0261c';g.beginPath();g.moveTo(-100,-62);g.bezierCurveTo(-86,-142,86,-142,100,-62);for(let i=0;i<5;i++)g.quadraticCurveTo(80-i*40,-80,60-i*40,-62);g.closePath();g.fill();g.stroke();g.lineWidth=2.4;for(const k of[-60,-20,20,60]){g.beginPath();g.moveTo(0,-121);g.quadraticCurveTo(k*.9,-108,k,-62);g.stroke()}g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.moveTo(-70,-90);g.quadraticCurveTo(-50,-116,-20,-117);g.quadraticCurveTo(-46,-106,-60,-84);g.fill();g.restore();g.restore()}

const SCENES=[{f:aquarelle,n:'aquarelle'},{f:estampe,n:'estampe'},{f:encre,n:'encre'},{f:pixel,n:'pixel art'},{f:vitrail,n:'vitrail'},{f:papier,n:'papier découpé'},{f:huile,n:'huile'},{f:meduse,n:'lumière'},{f:bd,n:'bd'}];
