/* =====================================================================
   LE MESSAGE · moteur commun à tous les épisodes
   Format vertical 1080 × 1920 (TikTok), 30 i/s, rendu image par image.
   Un épisode (partie-N.js) décrit le temps : pistes, caméra, sons, répliques.
   Ce fichier dessine le décor, les personnages, la lumière et le son.
   ===================================================================== */
(() => {
const W = 1080, H = 1920, FL = 260;          // FL : hauteur du sol dans le monde
let c = null, L = null, k = 1;               // contexte principal, carte de lumière, échelle

/* ---------- outils ---------- */
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hash=n=>{n=Math.imul((n|0)^0x27d4eb2d,0x9E3779B1);n^=n>>>15;n=Math.imul(n,0x85ebca6b);n^=n>>>13;return((n>>>0)%10000)/10000};
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const E={
  expoOut:u=>u>=1?1:1-2**(-10*u),
  p2in:u=>u*u,
  p2out:u=>1-(1-u)*(1-u),
  sine:u=>-(Math.cos(Math.PI*u)-1)/2,
  backOut:u=>{const q=1.70158;return 1+(q+1)*(u-1)**3+q*(u-1)**2}
};
/* piste de clés : [temps, valeur, easing du segment qui arrive (sine par défaut)] */
const track=keys=>t=>{
  if(t<=keys[0][0])return keys[0][1];
  for(let i=1;i<keys.length;i++){const[k1,v1,e]=keys[i];if(t<=k1){const[k0,v0]=keys[i-1];return v0+(v1-v0)*E[e||'sine']((t-k0)/(k1-k0))}}
  return keys[keys.length-1][1];
};
const wob=(t,evs,kk=5,w=16)=>{let s=0;for(const[te,a]of evs){const d=t-te;if(d>0)s+=a*Math.exp(-kk*d)*Math.sin(w*d)}return s};
const arc=(t,t0,t1,h)=>t>=t0&&t<t1?h*4*((t-t0)/(t1-t0))*(1-(t-t0)/(t1-t0)):0;
const rad=(ctx,x,y,r,stops)=>{const g=ctx.createRadialGradient(x,y,0,x,y,r);stops.forEach(([o,cl])=>g.addColorStop(o,cl));return g};
const col=(r,g,b,m=1)=>`rgb(${Math.round(clamp(r*m,0,255))},${Math.round(clamp(g*m,0,255))},${Math.round(clamp(b*m,0,255))})`;
/* éclairs : [temps, intensité] → intensité du flash à l'instant t */
const flashAt=(t,list)=>{let f=0;for(const[te,a]of list){const d=t-te;if(d<0||d>2)continue;f+=a*(d<.06?1:d<.12?.25:d<.2?.85:.85*Math.exp(-(d-.2)*6))}return f};
/* plan : x et zoom, le sol placé à la hauteur floorY de l'écran */
const shot=(x,s,floorY=1180)=>({x,y:FL-(floorY-H/2)/s,s});
const lerpShot=(a,b,u)=>({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,s:a.s+(b.s-a.s)*u});
function setCam(ctx,C,p=1){ctx.setTransform(k,0,0,k,0,0);ctx.translate(W/2,H/2);const s=1+(C.s-1)*p;ctx.scale(s,s);ctx.translate(-C.x*p,-C.y*p)}
function screen(ctx){ctx.setTransform(k,0,0,k,0,0)}

/* ---------- décor : le salon ---------- */
const R1=rng(11);
const TREES=Array.from({length:7},(_,i)=>({x:150+i*70+R1()*30,h:120+R1()*140,w:40+R1()*40}));
const RAIN=Array.from({length:46},()=>({x:232+R1()*276,y:R1()*360,l:14+R1()*26,s:.6+R1()*.8}));
const MOTES=Array.from({length:34},()=>({x:-640+R1()*620,y:-300+R1()*520,s:.2+R1()*.5,ph:R1()*6.28,r:1+R1()*1.8}));
const SET={lamp:[-340,FL-255],led:[-178,FL-182],clock:[-94,FL-179],door:[760,920],window:[230,-390,280,360],stairsTop:[-955,-330]};

function drawRoom(C){
  c.fillStyle='#6b7286';c.fillRect(-1600,-1500,3200,FL+1500);
  c.fillStyle='rgba(0,0,0,.07)';for(let x=-1600;x<1600;x+=64)c.fillRect(x,-1500,22,FL-230+1500);
  c.fillStyle='#4c5160';c.fillRect(-1600,-1500,3200,560);               /* plafond */
  c.fillStyle='#8a8f9e';c.fillRect(-1600,-948,3200,14);c.fillStyle='#7b8090';c.fillRect(-1600,-934,3200,8);
  c.fillStyle='#585d6d';c.fillRect(-1600,FL-230,3200,230);
  c.fillStyle='#868b9b';c.fillRect(-1600,FL-238,3200,9);
  c.strokeStyle='rgba(0,0,0,.18)';c.lineWidth=3;for(let x=-1560;x<1600;x+=180)c.strokeRect(x,FL-200,140,160);
  c.fillStyle='#2d2f37';c.fillRect(-1600,FL-16,3200,16);
  const g=c.createLinearGradient(0,FL,0,FL+900);g.addColorStop(0,'#7c5f47');g.addColorStop(1,'#3a2c21');
  c.fillStyle=g;c.fillRect(-1600,FL,3200,1200);
  c.strokeStyle='rgba(0,0,0,.2)';c.lineWidth=2;for(let i=1;i<18;i++){const y=FL+i*i*3+i*12;c.beginPath();c.moveTo(-1600,y);c.lineTo(1600,y);c.stroke()}
  /* tapis */
  c.fillStyle='#5a2f2a';c.beginPath();c.ellipse(120,FL+230,520,90,0,0,7);c.fill();
  c.strokeStyle='rgba(230,190,150,.25)';c.lineWidth=6;c.beginPath();c.ellipse(120,FL+230,480,76,0,0,7);c.stroke();
  /* plafonnier éteint */
  c.strokeStyle='#2b2e36';c.lineWidth=4;c.beginPath();c.moveTo(150,-940);c.lineTo(150,-760);c.stroke();
  c.fillStyle='#8e8a80';c.beginPath();c.moveTo(90,-700);c.lineTo(210,-700);c.lineTo(180,-760);c.lineTo(120,-760);c.closePath();c.fill();
  /* cadre au mur */
  c.fillStyle='#b9a57f';c.fillRect(-330,-280,170,210);c.fillStyle='#262a33';c.fillRect(-316,-266,142,182);
  c.fillStyle='#1a1d24';c.beginPath();c.ellipse(-245,-190,28,36,0,0,7);c.fill();c.fillRect(-285,-150,80,70);
  /* horloge murale */
  c.fillStyle='#d9d3c4';c.beginPath();c.arc(560,-560,62,0,7);c.fill();c.fillStyle='#22252c';c.beginPath();c.arc(560,-560,52,0,7);c.fill();
  c.strokeStyle='#d9d3c4';c.lineWidth=5;c.beginPath();c.moveTo(560,-560);c.lineTo(560,-600);c.moveTo(560,-560);c.lineTo(590,-548);c.stroke();
  /* fenêtre : dehors en parallaxe */
  c.save();c.beginPath();c.rect(230,-390,280,360);c.clip();
  const sk=c.createLinearGradient(0,-390,0,-30);sk.addColorStop(0,'#33476e');sk.addColorStop(1,'#1c2538');
  c.fillStyle=sk;c.fillRect(230,-390,280,360);
  const ox=(C.x-200)*.55;c.fillStyle='#0c111c';
  for(const tr of TREES){const x=tr.x+ox;c.beginPath();c.moveTo(x-tr.w,-30);c.lineTo(x,-30-tr.h);c.lineTo(x+tr.w,-30);c.fill()}
  c.fillRect(230,-70,280,40);c.restore();
  c.strokeStyle='#d6d0c2';c.lineWidth=18;c.strokeRect(230,-390,280,360);
  c.lineWidth=10;c.beginPath();c.moveTo(370,-390);c.lineTo(370,-30);c.moveTo(230,-210);c.lineTo(510,-210);c.stroke();
  c.fillStyle='#d6d0c2';c.fillRect(205,-26,330,18);
  c.fillStyle='#3c3030';c.fillRect(196,-430,24,420);c.fillRect(520,-430,24,420);c.fillRect(180,-440,380,12);   /* rideaux */
}
function drawStairs(){
  const x0=-480,x1=-960,y1=-330,n=10,run=(x0-x1)/n,rise=(FL-y1)/n;
  c.fillStyle='#4a4e5e';c.fillRect(-1600,-1500,1160,1500+y1);
  c.fillStyle='#2a2d37';c.fillRect(-1085,y1-390,170,390);
  c.fillStyle='#5d5248';c.beginPath();c.moveTo(x0,FL);
  for(let i=0;i<n;i++){c.lineTo(x0-i*run,FL-(i+1)*rise);c.lineTo(x0-(i+1)*run,FL-(i+1)*rise)}
  c.lineTo(-1600,y1);c.lineTo(-1600,FL);c.closePath();c.fill();
  c.strokeStyle='#9a8d7e';c.lineWidth=4;
  for(let i=0;i<n;i++){const y=FL-(i+1)*rise;c.beginPath();c.moveTo(x0-i*run+4,y);c.lineTo(x0-(i+1)*run,y);c.stroke()}
  c.strokeStyle='#3d2a1f';c.lineWidth=6;
  for(let i=0;i<n;i++){const bx=x0-i*run-run/2+20,by=FL-(i+1)*rise,ty=by-190+rise*.5;c.beginPath();c.moveTo(bx,by);c.lineTo(bx,ty);c.stroke()}
  c.lineWidth=13;c.beginPath();c.moveTo(x0+30,FL-200);c.lineTo(x1+30,y1-195);c.stroke();
  c.fillStyle='#3d2a1f';c.fillRect(x0+18,FL-235,26,235);
}
function drawDoor(o){
  c.fillStyle='#b8946c';c.fillRect(760,FL-430,160,430);
  c.fillStyle='#8f7254';c.fillRect(760,FL-60,160,60);
  const w=160*Math.cos(o*1.32);
  c.fillStyle='#5a4636';c.fillRect(920-w,FL-430,w,430);
  if(w>20){c.fillStyle='#c9b48a';c.beginPath();c.arc(920-w+18,FL-210,7,0,7);c.fill()}
  c.strokeStyle='#d0c8b9';c.lineWidth=14;c.strokeRect(753,FL-437,174,437);
}
function drawTable(handsetOnBase=true){
  c.fillStyle='#3e2b20';c.fillRect(-420,FL-160,400,16);
  c.fillRect(-405,FL-146,14,146);c.fillRect(-50,FL-146,14,146);
  c.fillStyle='#2c1f17';c.fillRect(-400,FL-110,360,8);
  c.fillStyle='#2e2a26';c.fillRect(-372,FL-176,64,16);c.fillRect(-344,FL-262,8,90);
  c.fillStyle='#d8c29a';c.beginPath();c.moveTo(-392,FL-252);c.lineTo(-288,FL-252);c.lineTo(-310,FL-330);c.lineTo(-370,FL-330);c.closePath();c.fill();
  c.fillStyle='#2a2c33';c.fillRect(-300,FL-205,140,45);
  c.fillStyle='#3a3d46';for(let i=0;i<5;i++)c.fillRect(-290+i*9,FL-196,4,26);
  c.fillStyle='#4b4f5a';c.fillRect(-232,FL-188,30,12);
  if(handsetOnBase){c.fillStyle='#33363f';c.beginPath();c.roundRect(-298,FL-226,136,20,9);c.fill()}
  c.fillStyle='#1f2026';c.fillRect(-135,FL-200,82,40);c.fillStyle='#120708';c.fillRect(-129,FL-195,70,30);
}
function drawCord(hand){
  c.strokeStyle='#2a2c33';c.lineWidth=4;c.beginPath();
  const sx=-168,sy=FL-190,[ex,ey]=hand,n=26;c.moveTo(sx,sy);
  for(let i=1;i<=n;i++){const u=i/n,x=sx+(ex-sx)*u,y=sy+(ey-sy)*u+Math.sin(u*Math.PI)*60;c.lineTo(x+Math.sin(u*n*1.9)*5,y+Math.cos(u*n*1.9)*5)}
  c.stroke();
}
function drawFore(){
  c.fillStyle='#16171c';
  c.beginPath();c.roundRect(-1300,FL+170,520,520,90);c.fill();
  c.beginPath();c.roundRect(-1330,FL+90,120,600,50);c.fill();
  c.beginPath();c.roundRect(-850,FL+90,120,600,50);c.fill();
  c.fillStyle='#101116';c.beginPath();c.roundRect(-1240,FL-70,400,260,70);c.fill();
}

/* ---------- Léa ----------
   P est un objet de pistes fourni par l'épisode :
   x, face, head, sh1, el1 (bras avant), sh2, el2 (bras arrière),
   taps [temps], hops [[t0,t1,hauteur]], startles [[t,force]], pony [[t,force]],
   panic [t0,t1], phone [t0,t1], hunch [t0,t1], visible(t) */
function leaPose(t,P){
  const x=P.x(t),sp=(P.x(t+.02)-P.x(t-.02))/.04,amp=clamp(Math.abs(sp)/170),fx=P.face(t),sg=fx<0?-1:1,ph=x*sg/48;
  let hop=0;for(const[a,b,h]of P.hops)hop+=arc(t,a,b,h);
  const panic=t>=P.panic[0]&&t<P.panic[1];
  return{
    x,fx,amp,ph,hop,bob:amp*7*Math.abs(Math.cos(ph)),
    br:1+(panic?.02:.008)*Math.sin(t*(panic?6:2.2)),
    lean:(sp*sg<0?-.07:.035)*amp+wob(t,P.startles.map(([a,f])=>[a,-f*.12]),4,9)+(t>=P.hunch[0]&&t<P.hunch[1]?.08:0),
    head:P.head(t)+wob(t,P.startles.map(([a,f])=>[a,-f*.15]),5,12),
    pony:.45+.22*amp*Math.sin(ph*2-.8)+wob(t,P.pony,4,11),
    sh1:P.sh1(t)+.45*amp*Math.sin(ph),el1:P.el1(t)+.2*amp,
    sh2:P.sh2(t)-.45*amp*Math.sin(ph),el2:P.el2(t)+.2*amp+.35*P.taps.reduce((s,d)=>s+Math.exp(-(((t-d)/.06)**2)),0),
    phone:t>=P.phone[0]&&t<P.phone[1]
  };
}
function drawLea(S){
  const{x,fx,amp,ph,hop,bob,br,lean,head,pony}=S,hip=-166+bob;
  c.save();c.translate(x,FL-hop);c.scale(fx,1);
  const leg=(p,cl)=>{
    const th=.42*amp*Math.sin(p),kb=.6*amp*Math.max(0,Math.cos(p));
    const kx=Math.sin(th)*84,ky=hip+Math.cos(th)*84,fx2=kx+Math.sin(th-kb)*84,fy=ky+Math.cos(th-kb)*84;
    c.strokeStyle=cl;c.lineWidth=27;c.lineCap='round';c.beginPath();c.moveTo(0,hip);c.lineTo(kx,ky);c.lineTo(fx2,fy);c.stroke();
    c.fillStyle='#24242a';c.beginPath();c.ellipse(fx2+10,fy+4,22,9,0,0,7);c.fill();
  };
  leg(ph+Math.PI,'#323c57');
  c.save();c.translate(0,hip);c.rotate(lean);c.scale(1,br);c.translate(0,-hip);
  const sx=4,sy=hip-126;
  const arm=(sh,el,cl,handset)=>{
    const ex=sx+Math.sin(sh)*72,ey=sy+Math.cos(sh)*72,hx=ex+Math.sin(sh+el)*68,hy=ey+Math.cos(sh+el)*68;
    c.strokeStyle=cl;c.lineWidth=20;c.lineCap='round';c.beginPath();c.moveTo(sx,sy);c.lineTo(ex,ey);c.lineTo(hx,hy);c.stroke();
    c.fillStyle='#dcb69c';c.beginPath();c.arc(hx,hy,11,0,7);c.fill();
    if(handset){c.save();c.translate(hx,hy);c.rotate(sh+el+1.4);c.fillStyle='#33363f';c.beginPath();c.roundRect(-34,-9,68,18,8);c.fill();c.restore()}
    return[hx,hy];
  };
  arm(S.sh2,S.el2,'#474d63',false);
  leg(ph,'#3c4766');
  c.fillStyle='#59607a';c.beginPath();
  c.moveTo(-40,hip+4);c.lineTo(-34,hip-118);c.quadraticCurveTo(0,hip-140,30,hip-118);c.lineTo(40,hip+4);c.closePath();c.fill();
  c.save();c.translate(2,hip-136);c.rotate(head);c.translate(-2,-(hip-136));
  const hy0=hip-172;
  c.fillStyle='#dcb69c';c.fillRect(-6,hip-150,16,22);c.beginPath();c.arc(6,hy0,33,0,7);c.fill();
  c.beginPath();c.moveTo(36,hy0-2);c.lineTo(44,hy0+8);c.lineTo(36,hy0+12);c.fill();
  c.fillStyle='#3a2619';c.beginPath();c.arc(6,hy0-2,36,Math.PI*.92,Math.PI*2.08);c.fill();c.beginPath();c.ellipse(-12,hy0+4,22,30,0,0,7);c.fill();
  const px=-22,py=hy0-14,ex=px-Math.sin(pony)*74,ey=py+Math.cos(pony)*74;
  c.strokeStyle='#3a2619';c.lineWidth=17;c.beginPath();c.moveTo(px,py);c.quadraticCurveTo(px-Math.sin(pony*.5)*44,py+Math.cos(pony*.5)*30-8,ex,ey);c.stroke();
  c.fillStyle='#14110f';c.beginPath();c.arc(26,hy0-4,3.6,0,7);c.fill();
  c.restore();
  const h=arm(S.sh1,S.el1,'#5f6682',S.phone);
  c.restore();c.restore();
  return S.phone?[x+fx*h[0],FL-hop+h[1]]:null;
}

/* ---------- la chose ----------
   T : {x, y (pieds), s (échelle), reach 0..1 (bras tendus vers la droite), tilt} */
function drawThing(T){
  const{x,y,s,reach:r,tilt}=T;
  c.save();c.translate(x,y);c.scale(s,s);
  c.strokeStyle=c.fillStyle='#040406';c.lineCap='round';c.lineJoin='round';
  c.lineWidth=16;c.beginPath();c.moveTo(-16,-262);c.lineTo(-36,-130);c.lineTo(-28,0);c.moveTo(16,-262);c.lineTo(30,-130);c.lineTo(24,0);c.stroke();
  c.beginPath();c.ellipse(0,-392,40,142,0,0,7);c.fill();
  c.lineWidth=12;c.beginPath();c.moveTo(0,-520);c.lineTo(6,-560);c.stroke();
  c.save();c.translate(8,-604);c.rotate(tilt);c.beginPath();c.ellipse(0,0,30,48,0,0,7);c.fill();c.restore();
  for(const sd of[-1,1]){
    const shx=sd*34,shy=-500,hx=sd*52+((sd<0?190:225)-sd*52)*r,hy=-170-135*r,ex=sd*64+(sd<0?70:40)*r,ey=-340-40*r;
    c.lineWidth=12;c.beginPath();c.moveTo(shx,shy);c.lineTo(ex,ey);c.lineTo(hx,hy);c.stroke();
    c.lineWidth=4;for(let f=0;f<4;f++){const a=(r>.05?-.3:1.4)+f*.22-.3;c.beginPath();c.moveTo(hx,hy);c.lineTo(hx+Math.cos(a)*58,hy+Math.sin(a)*58);c.stroke()}
  }
  c.restore();
  const hx=x+8*s,hy=y-606*s;
  return[[hx-13*s,hy],[hx+15*s,hy+2*s]];
}
const thingEyes=(x,y,s)=>{const hx=x+8*s,hy=y-606*s;return[[hx-13*s,hy],[hx+15*s,hy+2*s]]};

/* ---------- lumière ----------
   La scène est peinte en couleurs « éclairées », puis multipliée par une carte de lumière.
   st : {lamp 0..1, flash, door 0..1, eyes, eyesA} */
function lightMap(C,st){
  const{lamp,flash:F,door:o,eyes,eyesA,under=0}=st;
  L.setTransform(1,0,0,1,0,0);L.globalCompositeOperation='source-over';
  L.fillStyle=col(13+80*F,16+95*F,27+140*F);L.fillRect(0,0,L.canvas.width,L.canvas.height);
  setCam(L,C);L.globalCompositeOperation='lighter';
  if(lamp>0){
    L.fillStyle=rad(L,-340,FL-255,820,[[0,col(255,205,150,lamp)],[.3,col(170,118,72,lamp)],[.65,col(60,40,26,lamp)],[1,'#000']]);L.fillRect(-1500,-1500,3000,2800);
    L.fillStyle=rad(L,-340,FL-290,120,[[0,col(255,240,210,lamp)],[1,'#000']]);L.fillRect(-470,FL-420,260,260);
  }
  if(o>0){
    L.fillStyle=rad(L,840,FL-200,850,[[0,col(210,160,105,o)],[1,'#000']]);L.fillRect(-100,-900,2000,1800);
    L.fillStyle=col(255,225,185,o);L.fillRect(760,FL-430,160*(1-Math.cos(o*1.32)),430);
  }
  if(under>0){
    L.fillStyle=rad(L,840,FL+10,340,[[0,col(150,110,70,under)],[1,'#000']]);L.fillRect(480,FL-340,720,700);
    L.fillStyle=rad(L,800,FL-60,720,[[0,col(92,68,46,under)],[.55,col(40,30,22,under)],[1,'#000']]);L.fillRect(60,FL-800,1500,1500);
  }
  L.fillStyle=col(70+185*F,90+165*F,130+125*F);L.fillRect(230,-390,280,360);
  if(F>0){L.fillStyle=rad(L,370,-200,1700,[[0,col(190,205,255,F)],[1,'#000']]);L.fillRect(-1900,-1700,4200,3500)}
  if(eyes&&eyesA>0){const[e1]=eyes;L.fillStyle=rad(L,e1[0]+14,e1[1],160,[[0,col(120,115,95,eyesA)],[1,'#000']]);L.fillRect(e1[0]-150,e1[1]-150,330,300)}
  c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='multiply';c.drawImage(L.canvas,0,0);c.globalCompositeOperation='source-over';
}
/* éléments qui émettent leur propre lumière, dessinés après la multiplication
   st : {t, led 0/1, clock texte|null, clockBoost, count (chiffre du répondeur), lamp, flash, eyes, eyesA,
         under 0..1 (lumière du couloir sous la porte), feet {a 0..1, dx} (deux pieds derrière la porte)} */
function emissive(C,st){
  const{t,led,clock,clockBoost=1,count,lamp,flash:F,eyes,eyesA,under=0,feet=null}=st;
  setCam(c,C);
  if(under>0)underDoor(t,under,feet);
  c.globalCompositeOperation='lighter';
  const[lx,ly]=SET.led;
  if(led){c.fillStyle=rad(c,lx,ly,40,[[0,'rgba(255,40,30,.8)'],[1,'rgba(255,40,30,0)']]);c.fillRect(lx-42,ly-42,84,84);c.fillStyle='#ff4a3a';c.beginPath();c.arc(lx,ly,4.5,0,7);c.fill()}
  if(count){c.font='26px VT323, monospace';c.textAlign='center';c.textBaseline='middle';c.fillStyle='rgba(120,255,160,.85)';c.fillText(count,-217,FL-182)}
  if(clock){
    const[cx,cy]=SET.clock;c.font='34px VT323, monospace';c.textAlign='center';c.textBaseline='middle';
    c.fillStyle=`rgba(255,59,48,${.9*Math.min(1,clockBoost)})`;c.fillText(clock,cx,cy);
    c.fillStyle=rad(c,cx,cy,80,[[0,`rgba(255,40,30,${.16*clockBoost})`],[1,'rgba(255,40,30,0)']]);c.fillRect(cx-86,cy-80,172,160);
  }
  if(lamp>0){c.fillStyle=rad(c,-340,FL-250,90,[[0,`rgba(255,220,160,${.5*lamp})`],[1,'rgba(255,220,160,0)']]);c.fillRect(-430,FL-340,180,180)}
  for(const m of MOTES){
    const mx=m.x+Math.sin(t*m.s+m.ph)*30,my=m.y+Math.cos(t*m.s*.7+m.ph)*22,d=Math.hypot(mx+340,my-FL+255)/600,a=lamp*.35*Math.max(0,1-d);
    if(a<.01)continue;c.fillStyle=`rgba(255,226,180,${a})`;c.beginPath();c.arc(mx,my,m.r,0,7);c.fill();
  }
  if(F!==undefined){
    c.save();c.beginPath();c.rect(230,-390,280,360);c.clip();c.strokeStyle=`rgba(170,195,235,${.18+.5*Math.min(F,1)})`;c.lineWidth=2;
    for(const r of RAIN){const y=((r.y+t*260*r.s)%380+380)%380-390;c.beginPath();c.moveTo(r.x,y);c.lineTo(r.x-3,y+r.l);c.stroke()}
    c.restore();
  }
  if(eyes&&eyesA>0)for(const[ex,ey]of eyes){
    const j=Math.sin(t*23+ex)*.6;
    c.fillStyle=rad(c,ex,ey,34,[[0,`rgba(240,232,190,${.55*eyesA})`],[1,'rgba(240,232,190,0)']]);c.fillRect(ex-34,ey-34,68,68);
    c.fillStyle=`rgba(250,246,222,${eyesA})`;c.beginPath();c.ellipse(ex+j,ey,8,4.5,.12,0,7);c.fill();
  }
  c.globalCompositeOperation='source-over';
}

/* le couloir est allumé : un trait de lumière sous la porte d'entrée. Deux pieds le coupent. */
function underDoor(t,a,feet){
  c.globalCompositeOperation='lighter';
  const g=c.createLinearGradient(0,FL-30,0,FL);g.addColorStop(0,'rgba(255,190,120,0)');g.addColorStop(1,`rgba(255,200,140,${.9*a})`);
  c.fillStyle=g;c.fillRect(766,FL-30,148,30);
  c.fillStyle=`rgba(255,214,160,${a})`;c.fillRect(766,FL-5,148,5);
  c.fillStyle=rad(c,840,FL+4,150,[[0,`rgba(255,200,140,${.12*a})`],[1,'rgba(255,200,140,0)']]);c.fillRect(690,FL-40,300,120);
  c.globalCompositeOperation='source-over';
  if(feet&&feet.a>0){
    c.fillStyle=`rgba(0,0,0,${feet.a})`;const d=feet.dx||0;
    for(const[fx,ph]of[[800,0],[858,1]]){const x=fx+d+Math.sin(t*1.7+ph)*2.5;if(x>760&&x<914)c.fillRect(x,FL-6,Math.min(26,914-x),8)}
  }
}

/* ---------- écran : vignette, grain, textes ---------- */
const GR=[0,1,2].map(i=>{const g=document.createElement('canvas');g.width=g.height=200;const x=g.getContext('2d'),im=x.createImageData(200,200),r=rng(100+i);for(let p=0;p<im.data.length;p+=4){const v=r()*255|0;im.data[p]=im.data[p+1]=im.data[p+2]=v;im.data[p+3]=255}x.putImageData(im,0,0);return g});
function screenFX(t,vig=.8){
  screen(c);
  const v=c.createRadialGradient(W/2,H/2,H*.22,W/2,H/2,H*.62);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,`rgba(0,0,0,${vig})`);
  c.fillStyle=v;c.fillRect(0,0,W,H);
  const f=Math.floor(t*24);c.save();c.globalAlpha=.06;c.globalCompositeOperation='overlay';
  c.translate((f*37)%200,(f*53)%200);c.fillStyle=c.createPattern(GR[f%3],'repeat');c.fillRect(-200,-200,W+400,H+400);c.restore();
}
/* bande qui se rembobine : tranches décalées, lignes de balayage, bande de bruit qui défile */
function glitch(t,a){
  if(a<=0)return;
  const cv=c.canvas,w=cv.width,h=cv.height,f=Math.floor(t*24);
  c.setTransform(1,0,0,1,0,0);
  const n=4+Math.floor(a*12);
  for(let i=0;i<n;i++){const y=hash(f*13+i*7)*h,hh=Math.max(2,(.008+hash(f*7+i)*.05)*h),dx=(hash(f*3+i*11)-.5)*a*.22*w;c.drawImage(cv,0,y,w,hh,dx,y,w,hh)}
  c.globalCompositeOperation='lighter';
  const by=((t*2.3)%1)*h;c.fillStyle=`rgba(230,230,255,${.16*a})`;c.fillRect(0,by,w,h*.035);
  c.fillStyle=`rgba(255,40,30,${.05*a})`;c.fillRect(0,0,w,h);
  c.globalCompositeOperation='source-over';
  c.fillStyle=`rgba(0,0,0,${.18*a})`;for(let y=0;y<h;y+=Math.max(3,h/480))c.fillRect(0,y,w,1);
}
function whiteFlash(a){if(a<=0)return;screen(c);c.fillStyle=`rgba(220,230,255,${a})`;c.fillRect(0,0,W,H)}
/* sous-titres façon TikTok : mot par mot, centrés, au-dessus de la zone des légendes */
const SUBF={lea:['800 58px Inter, system-ui, sans-serif','#ffffff'],msg:['italic 700 56px Inter, system-ui, sans-serif','#b9d0f5'],chose:['64px "Special Elite", Georgia, serif','#f1e6bb'],robot:['600 50px Inter, system-ui, sans-serif','#b3b9c2'],maman:['italic 700 56px Inter, system-ui, sans-serif','#f5c9b9'],
  porte:['italic 600 54px Inter, system-ui, sans-serif','#cbbfae'],souvenir:['italic 700 54px Inter, system-ui, sans-serif','rgba(245,201,185,.72)']};
function subtitle(cue,t,y=1505){
  if(!cue)return;
  const{start:a,dur,role,sub,mots}=cue,b=a+dur,[font,color]=SUBF[role]||SUBF.lea;
  screen(c);c.font=font;c.textBaseline='alphabetic';c.textAlign='left';
  const words=sub.split(' '),sp=c.measureText(' ').width,ws=words.map(w=>c.measureText(w).width);
  const lines=[[]];let lw=0;words.forEach((w,i)=>{if(lw+ws[i]>840&&lines[lines.length-1].length){lines.push([]);lw=0}lines[lines.length-1].push(i);lw+=ws[i]+sp});
  const fade=clamp((b+.3-t)/.3),per=Math.max(.08,(dur*.85)/words.length),at=i=>a+(mots?Math.max(0,mots[i]-.05):i*per);  /* mots : instant de chaque mot dans la prise */
  lines.forEach((ln,li)=>{
    const tot=ln.reduce((s,i)=>s+ws[i]+sp,-sp);let x=W/2-tot/2;const yy=y+li*74-(lines.length-1)*37;
    for(const i of ln){
      const u=clamp((t-at(i))/.12),pop=1+.12*(1-E.p2out(clamp((t-at(i))/.25)));
      const jit=role==='chose'?1:role==='porte'?.45:0,jx=jit*Math.sin(t*40+i*3)*3,jy=jit*Math.cos(t*33+i)*2.5;
      c.save();c.globalAlpha=u*fade;c.translate(x+ws[i]/2+jx,yy+jy);c.scale(pop,pop);
      c.lineWidth=12;c.strokeStyle='rgba(0,0,0,.85)';c.lineJoin='round';c.strokeText(words[i],-ws[i]/2,0);
      c.fillStyle=color;c.fillText(words[i],-ws[i]/2,0);c.restore();
      x+=ws[i]+sp;
    }
  });
}
function textAt(txt,x,y,font,color,align='center'){screen(c);c.font=font;c.textAlign=align;c.textBaseline='alphabetic';c.fillStyle=color;c.fillText(txt,x,y)}
function typed(txt,x,y,font,color,t0,t,speed=.07){
  screen(c);c.font=font;c.textAlign='left';c.textBaseline='alphabetic';
  const n=clamp(Math.floor((t-t0)/speed),0,txt.length),full=c.measureText(txt).width;
  c.fillStyle=color;c.fillText(txt.slice(0,n),x-full/2,y);
  return n;
}

/* ---------- son : bibliothèque synthétisée, liée à un AudioContext (en direct ou hors ligne) ---------- */
function makeSound(ac){
  const nb=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);{const d=nb.getChannelData(0),r=rng(42);for(let i=0;i<d.length;i++)d[i]=r()*2-1}
  const env=(out,at,peak,a,d)=>{const g=ac.createGain();g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(peak,at+a);g.gain.exponentialRampToValueAtTime(.0001,at+a+d);g.connect(out);return g};
  const noise=(out,at,dur,loop)=>{const s=ac.createBufferSource();s.buffer=nb;s.loop=!!loop;s.connect(out);s.start(at,loop?0:(at*7.3)%2);s.stop(at+dur+.05);return s};
  const osc=(type,out,at,dur,f0,f1,t1)=>{const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,at);if(f1)o.frequency.exponentialRampToValueAtTime(f1,at+(t1||dur));o.connect(out);o.start(at);o.stop(at+dur+.05);return o};
  const filt=(out,type,f0,f1,at,dur,q=1)=>{const f=ac.createBiquadFilter();f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,at);if(f1)f.frequency.exponentialRampToValueAtTime(f1,at+dur);f.connect(out);return f};
  const gain=(out,v=1)=>{const g=ac.createGain();g.gain.value=v;g.connect(out);return g};
  const echoBus=out=>{const dl=ac.createDelay();dl.delayTime.value=.21;const fb=ac.createGain();fb.gain.value=.38;const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=900;const i=ac.createGain();i.connect(dl);dl.connect(lp);lp.connect(fb);fb.connect(dl);lp.connect(out);return i};
  const S={ac,env,noise,osc,filt,gain,echoBus,
    thunder(b,at,amp,near){const d=near?3.2:4.2;noise(filt(env(b,at,.55*amp,near?.03:.45,d),'lowpass',near?900:500,90,at,d,.7),at,d+.5);if(near)noise(filt(env(b,at,.4*amp,.003,.25),'highpass',1500,0,at,0),at,.3)},
    creak(b,at,dur=1.1,p=.16,f=95){const o=ac.createOscillator();o.type='sawtooth';const n=24,cur=new Float32Array(n),r=rng(Math.round(at*100));for(let i=0;i<n;i++)cur[i]=f*(.8+r()*.5+.25*Math.sin(i*.7));o.frequency.setValueCurveAtTime(cur,at,dur);o.connect(filt(env(b,at,p,dur*.3,dur*.7),'bandpass',1150,0,at,0,7));o.start(at);o.stop(at+dur+.05)},
    step(b,at,p=.12){noise(filt(env(b,at,p,.004,.09),'lowpass',380,0,at,0),at,.12)},
    heavy(b,at,echo){osc('sine',env(b,at,.55,.006,.5),at,.55,90,38,.4);noise(filt(env(b,at,.25,.005,.2),'lowpass',260,0,at,0),at,.25);if(echo)osc('sine',env(echo,at,.35,.006,.4),at,.45,90,38,.35)},
    knock(b,at){osc('sine',env(b,at,.7,.002,.16),at,.2,180,90,.1);noise(filt(env(b,at,.45,.001,.07),'bandpass',900,0,at,0,1.5),at,.1)},
    click(b,at,p=.2){noise(filt(env(b,at,p,.001,.03),'highpass',2200,0,at,0),at,.05);osc('square',env(b,at,.04,.001,.03),at,.04,1300)},
    beep(b,at){osc('sine',env(b,at,.16,.01,.42),at,.45,1000)},
    sting(b,at){for(const f of[1244.5,1318.5,1396.9])osc('sine',env(b,at,.06,.02,1.6),at,1.7,f);osc('sine',env(b,at,.5,.005,.6),at,.7,70,35,.5)},
    scare(b,at){osc('sine',env(b,at,.95,.004,1.4),at,1.5,85,28,1.1);noise(filt(env(b,at,.35,.005,1.1),'bandpass',3600,800,at,1.1,3),at,1.2);for(const f of[233,247,262,277])osc('sawtooth',filt(env(b,at,.06,.01,1.6),'lowpass',1800,0,at,0),at,1.7,f)},
    heart(b,at){osc('sine',env(b,at,.7,.008,.14),at,.18,62,40,.12);osc('sine',env(b,at+.17,.45,.008,.14),at+.17,.18,58,38,.12)},
    dtmf(b,at,i){const P=[[697,1209],[770,1336],[852,1477],[697,1336],[941,1336],[770,1209]][i%6];for(const f of P)osc('sine',env(b,at,.09,.005,.18),at,.2,f)},
    clatter(b,at){noise(filt(env(b,at,.3,.002,.12),'bandpass',1800,0,at,0,2),at,.15);S.click(b,at+.07,.12)},
    riser(b,at,dur){
      const g=ac.createGain();g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(.12,at+dur);g.gain.setValueAtTime(0,at+dur);g.connect(b);
      for(const[f0,f1]of[[55,330],[58,349]])osc('sawtooth',filt(g,'lowpass',150,2800,at,dur),at,dur,f0,f1,dur);
      const g2=ac.createGain();g2.gain.setValueAtTime(.0001,at);g2.gain.linearRampToValueAtTime(.08,at+dur);g2.gain.setValueAtTime(0,at+dur);g2.connect(b);
      noise(filt(g2,'bandpass',300,4800,at,dur,2),at,dur);
    },
    impact(b,at){osc('sine',env(b,at,1,.003,1.8),at,1.9,100,25,1.4);noise(filt(env(b,at,.5,.002,.8),'lowpass',2400,200,at,.8),at,.9)},
    tick(b,at,p=.035){osc('sine',env(b,at,p,.002,.05),at,.06,1900)},
    /* sonnerie de vieux téléphone : un trille de cloche, à travers le petit haut-parleur */
    ring(b,at,dur=1.2){const bp=filt(gain(b,1),'bandpass',1500,0,at,0,1.1);for(let i=0;i<dur*24;i++){const x=at+i/24;for(const f of[1180,1460])osc('triangle',env(bp,x,.07,.003,.034),x,.045,f)}},
    /* la bande qui se rembobine : sifflement qui monte, scintillement */
    rewind(b,at,dur){
      const g=ac.createGain();g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(.09,at+.15);g.gain.setValueAtTime(.09,at+dur-.1);g.gain.linearRampToValueAtTime(.0001,at+dur);g.connect(b);
      const o=osc('sawtooth',filt(g,'bandpass',600,3800,at,dur,3),at,dur,90,1400,dur);
      const lfo=ac.createOscillator();lfo.frequency.value=13;const lg=ac.createGain();lg.gain.value=40;lfo.connect(lg);lg.connect(o.frequency);lfo.start(at);lfo.stop(at+dur);
      noise(filt(g,'highpass',2500,6000,at,dur),at,dur);
    },
    glitch(b,at){const r=hash(Math.round(at*1000));noise(filt(env(b,at,.18,.002,.07),'bandpass',600+r*3000,0,at,0,4),at,.1);osc('square',env(b,at,.03,.002,.05),at,.06,200+r*900)},
    /* tonalité « occupé » d'un combiné décroché */
    busy(b,at,p=.05){const g=filt(env(b,at,p,.01,.28),'bandpass',900,0,at,0,.8);osc('sine',g,at,.24,440);osc('square',gain(g,.12),at,.24,440)},
    /* souffle : d=1 inspire (monte), d=-1 expire (descend) */
    breath(b,at,dur=.9,p=.05,d=1){const g=ac.createGain();g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(p,at+dur*(d>0?.7:.25));g.gain.linearRampToValueAtTime(.0001,at+dur);g.connect(b);noise(filt(filt(g,'highpass',500,0,at,0),'bandpass',d>0?1200:1900,d>0?2300:900,at,dur,1.1),at,dur)},
    /* métal frotté : la béquille qui tourne */
    metal(b,at,dur=1,p=.1){for(const[f,q]of[[2100,18],[3260,24],[880,10]]){const o=noise(filt(env(b,at,p,dur*.5,dur*.5),'bandpass',f,f*1.12,at,dur,q),at,dur)}S.creak(b,at,dur,p*.6,150)},
    /* accord grinçant de cordes, pour la peur qui monte ou qui éclate */
    strings(b,at,dur=2,p=.05,base=520){for(let i=0;i<7;i++){const f=base*(1+i*.059+.004*i*i),g=ac.createGain();g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(p,at+.03);g.gain.exponentialRampToValueAtTime(p*.45,at+dur*.5);g.gain.exponentialRampToValueAtTime(.0001,at+dur);g.connect(b);const o=osc('sawtooth',filt(g,'bandpass',1500,2600,at,dur,.7),at,dur,f,f*1.03,dur),l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=6+i*.7;lg.gain.value=f*.012;l.connect(lg);lg.connect(o.frequency);l.start(at);l.stop(at+dur)}},
    type(b,at){noise(filt(env(b,at,.12,.001,.03),'bandpass',2600,0,at,0,2),at,.05)},
    /* nappe continue : bruit filtré en boucle entre t0 et t1 (temps du contexte) */
    rain(b,t0,t1,v=.09){const g=ac.createGain();g.gain.setValueAtTime(v,t0);g.gain.setValueAtTime(v,t1-.02);g.gain.linearRampToValueAtTime(0,t1);g.connect(b);noise(filt(filt(g,'lowpass',5200,0,t0,0),'highpass',700,0,t0,0),t0,t1-t0,true)},
    drone(b,t0,t1,v0,v1,freqs=[55,58.3,27.5]){const g=ac.createGain();g.gain.setValueAtTime(v0,t0);g.gain.linearRampToValueAtTime(v1,t1);g.gain.setValueAtTime(0,t1);g.connect(b);const lp=filt(g,'lowpass',260,0,t0,0);for(const f of freqs)osc(f<30?'sawtooth':'sine',lp,t0,t1-t0,f)},
    voice(b,at,buf,v=1){if(!buf)return;const s=ac.createBufferSource();s.buffer=buf;const g=ac.createGain();g.gain.value=v;s.connect(g);g.connect(b);s.start(at)}
  };
  return S;
}

/* ---------- lecteur et export ----------
   EP (épisode) : {dur, voices: dossier, frame(t), sound(S, out, from, base, voix), cue(t)} */
function boot(EP){
  const cv=document.getElementById('stage');
  c=cv.getContext('2d');L=document.createElement('canvas').getContext('2d');
  const $=id=>document.getElementById(id);
  const play=$('play'),again=$('again'),seek=$('seek'),time=$('time'),snd=$('snd'),go=$('go');
  seek.max=EP.dur;
  let t=0,playing=false,clock0=0,t0=0,useAudio=false,ac=null,master=null,bus=null,live=null;
  let voiceData={},voiceIndex={},voiceBuf=null;
  const draw=tt=>{EP.frame(tt);};
  /* voix : fichiers MP3 générés par tools/voices.py */
  const loading=fetch(EP.voices+'index.json').then(r=>r.json()).then(async idx=>{
    voiceIndex=idx;EP.voiceIndex=idx;
    await Promise.all(Object.keys(idx).map(id=>fetch(EP.voices+id+'.mp3').then(r=>r.arrayBuffer()).then(b=>voiceData[id]=b)));
  }).catch(()=>{});
  const decodeAll=async ctx=>{const out={};await loading;await Promise.all(Object.entries(voiceData).map(async([id,b])=>{try{out[id]=await ctx.decodeAudioData(b.slice(0))}catch(e){}}));return out};
  const size=()=>{const w=Math.min(W,Math.round(cv.clientWidth*Math.min(devicePixelRatio||1,2)))||540;cv.width=L.canvas.width=w;cv.height=L.canvas.height=Math.round(w*H/W);k=w/W;draw(t)};
  const fmt=v=>v.toFixed(1).replace('.',',');
  const ui=()=>{seek.value=t;time.textContent=fmt(t)+' / '+fmt(EP.dur)+' s';play.textContent=playing?'Pause':'Lecture';play.setAttribute('aria-label',playing?'Pause':'Lecture')};
  const now=()=>useAudio?ac.currentTime:performance.now()/1000;
  function frame(){if(!playing)return;t=Math.max(t0,t0+now()-clock0);if(t>=EP.dur){t=EP.dur;stop()}draw(t);ui();if(playing)requestAnimationFrame(frame)}
  async function start(){
    if(t>=EP.dur-.01)t=0;go.hidden=true;playing=true;t0=t;useAudio=false;
    if(snd.checked){try{
      if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();const comp=ac.createDynamicsCompressor();comp.threshold.value=-12;comp.ratio.value=6;comp.attack.value=.003;master=ac.createGain();master.gain.value=.78;master.connect(comp);comp.connect(ac.destination);live=makeSound(ac)}
      await ac.resume();if(!voiceBuf)voiceBuf=await decodeAll(ac);
      bus=ac.createGain();bus.connect(master);const base=ac.currentTime+.06;EP.sound(live,bus,t,base,voiceBuf);clock0=base;useAudio=true;
    }catch(e){useAudio=false}}
    if(!useAudio)clock0=now();requestAnimationFrame(frame);ui();
  }
  function stop(){playing=false;if(bus){const b=bus;bus=null;try{b.gain.setTargetAtTime(0,ac.currentTime,.02);setTimeout(()=>b.disconnect(),300)}catch(e){}}ui()}
  play.addEventListener('click',()=>playing?stop():start());
  go.addEventListener('click',start);
  again.addEventListener('click',()=>{stop();t=0;start()});
  let resume=false;
  seek.addEventListener('input',()=>{const v=+seek.value;go.hidden=true;if(playing){resume=true;stop()}t=v;draw(t);ui()});
  seek.addEventListener('change',()=>{if(resume){resume=false;start()}});
  snd.addEventListener('change',()=>{if(playing){stop();start()}});
  addEventListener('keydown',e=>{if(e.code==='Space'&&!/INPUT|BUTTON/.test(e.target.tagName)){e.preventDefault();playing?stop():start()}});
  const ro=new ResizeObserver(size);ro.observe(cv);size();
  Promise.all([document.fonts.ready,...['64px "Special Elite"','34px VT323','800 58px Inter'].map(f=>document.fonts.load(f).catch(()=>{})),loading]).then(()=>draw(t));
  window.claude?.hot?.snapshot?.(()=>({t}));
  const restore=d=>{if(d&&typeof d.t==='number'&&d.t>0){t=clamp(d.t,0,EP.dur);go.hidden=true;draw(t);ui()}};
  window.claude?.hot?.ready?window.claude.hot.ready(restore):restore(window.claude?.hot?.data);
  /* API d'export utilisée par tools/render.js (vidéo image par image + mixage hors ligne) */
  window.FILM={W,H,dur:EP.dur,
    ready:Promise.all([loading,document.fonts.ready]),
    full(){cv.style.width=W+'px';cv.style.height=H+'px';cv.width=L.canvas.width=W;cv.height=L.canvas.height=H;k=1},
    frame(tt){draw(tt);return cv.toDataURL('image/jpeg',.92)},
    async mix(sr=48000){
      const oc=new OfflineAudioContext(2,Math.ceil(EP.dur*sr),sr),S=makeSound(oc);
      const comp=oc.createDynamicsCompressor();comp.threshold.value=-12;comp.ratio.value=6;comp.attack.value=.003;const m=oc.createGain();m.gain.value=.78;m.connect(comp);comp.connect(oc.destination);
      EP.sound(S,m,0,0,await decodeAll(oc));
      const buf=await oc.startRendering(),n=buf.length,a=buf.getChannelData(0),b=buf.getChannelData(1);
      const out=new DataView(new ArrayBuffer(44+n*4)),w=(o,s)=>[...s].forEach((ch,i)=>out.setUint8(o+i,ch.charCodeAt(0)));
      w(0,'RIFF');out.setUint32(4,36+n*4,true);w(8,'WAVE');w(12,'fmt ');out.setUint32(16,16,true);out.setUint16(20,1,true);out.setUint16(22,2,true);
      out.setUint32(24,sr,true);out.setUint32(28,sr*4,true);out.setUint16(32,4,true);out.setUint16(34,16,true);w(36,'data');out.setUint32(40,n*4,true);
      for(let i=0;i<n;i++){out.setInt16(44+i*4,clamp(a[i],-1,1)*32767,true);out.setInt16(46+i*4,clamp(b[i],-1,1)*32767,true)}
      const bytes=new Uint8Array(out.buffer);let s='';for(let i=0;i<bytes.length;i+=32768)s+=String.fromCharCode.apply(null,bytes.subarray(i,i+32768));
      return btoa(s);
    }
  };
}

/* banc d'essai : dessiner hors du lecteur, sur un canvas donné */
function lab(cv,w){c=cv.getContext('2d');L=document.createElement('canvas').getContext('2d');cv.width=L.canvas.width=w;cv.height=L.canvas.height=Math.round(w*H/W);k=w/W}

window.F={lab,W,H,FL,SET,rng,hash,clamp,E,track,wob,arc,col,flashAt,shot,lerpShot,setCam,screen,
  ctx:()=>c,drawRoom,drawStairs,drawDoor,drawTable,drawCord,drawFore,leaPose,drawLea,drawThing,thingEyes,
  lightMap,emissive,screenFX,glitch,whiteFlash,subtitle,textAt,typed,makeSound,boot};
})();
