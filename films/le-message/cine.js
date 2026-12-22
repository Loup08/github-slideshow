/* =====================================================================
   LE MESSAGE · plans de cinéma (à partir de la partie 2)
   engine.js dessine le salon de profil. Ce fichier ajoute ce qui manquait :
   gros plans sur le visage de Léa, salon et couloir en perspective, judas,
   poignée, combiné, répondeur, nouvelle silhouette de la chose, et la
   « pellicule » (halo, grain, vignette).
   Toutes les coordonnées d'écran sont en 1080 × 1920.
   ===================================================================== */
(() => {
const{W,H,FL,rng,hash,clamp,E,track}=F;
const TAU=Math.PI*2;
const mix=(a,b,u)=>a+(b-a)*u;
const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
const rgb=(r,g,b,a=1)=>`rgba(${clamp(r,0,255)|0},${clamp(g,0,255)|0},${clamp(b,0,255)|0},${a})`;
const kk=()=>F.ctx().canvas.width/W;
/* bruit lent et continu, pour ce qui respire, tremble, flotte */
const drift=(t,seed=0)=>.6*Math.sin(t*1.13+seed*2.1)+.3*Math.sin(t*2.71+seed*5.3)+.1*Math.sin(t*6.1+seed);

/* ---------- calques hors écran ---------- */
const POOL={};
function canvasOf(id,w,h){
  let cv=POOL[id];if(!cv){cv=POOL[id]=document.createElement('canvas');cv.g=cv.getContext('2d')}
  w=Math.max(2,Math.round(w));h=Math.max(2,Math.round(h));
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}else{cv.g.setTransform(1,0,0,1,0,0);cv.g.globalCompositeOperation='source-over';cv.g.globalAlpha=1;cv.g.clearRect(0,0,w,h)}
  return cv;
}
const HASF=(()=>{try{return'filter'in document.createElement('canvas').getContext('2d')}catch(e){return false}})();
/* dessine fn dans un calque (flou en pixels d'écran 1080) et rend le canvas, à poser avec put() */
function layer(id,blur,fn){
  const k=kk(),div=Math.max(1,blur/2.5),cv=canvasOf(id,W*k/div,H*k/div),g=cv.g;
  g.setTransform(k/div,0,0,k/div,0,0);fn(g);
  if(blur>0&&HASF){
    const b=canvasOf(id+'~',cv.width,cv.height);b.g.filter=`blur(${(blur*k/div).toFixed(2)}px)`;b.g.drawImage(cv,0,0);b.g.filter='none';return b;
  }
  return cv;
}
function put(cv,op='source-over',a=1,g=F.ctx()){g.save();F.screen(g);if(g!==F.ctx())g.setTransform(g.canvas.width/W,0,0,g.canvas.height/H,0,0);g.globalAlpha=a;g.globalCompositeOperation=op;g.imageSmoothingQuality='high';g.drawImage(cv,0,0,W,H);g.restore()}
const glow=(g,x,y,r,stops)=>{const q=g.createRadialGradient(x,y,0,x,y,r);for(const[o,cl]of stops)q.addColorStop(o,cl);g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)};
/* halo doux : dégradé qui s'éteint sans bord visible */
const soft=(g,x,y,r,cr,cg,cb,a)=>glow(g,x,y,r,[0,.12,.25,.4,.6,.8,1].map(o=>[o,rgb(cr,cg,cb,a*(1-o)**2.2)]));
const black=()=>{const c=F.ctx();c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.fillStyle='#000';c.fillRect(0,0,c.canvas.width,c.canvas.height)};

/* un sujet peint « éclairé », puis multiplié par sa propre lumière (sans déborder de sa silhouette) */
function lit(id,paint,light){
  const a=layer(id,0,paint),k=kk();
  const b=canvasOf(id+'L',a.width,a.height);b.g.setTransform(k,0,0,k,0,0);light(b.g);
  const m=canvasOf(id+'M',a.width,a.height);m.g.drawImage(a,0,0);
  a.g.setTransform(1,0,0,1,0,0);a.g.globalCompositeOperation='multiply';a.g.drawImage(b,0,0);
  a.g.globalCompositeOperation='destination-in';a.g.drawImage(m,0,0);a.g.globalCompositeOperation='source-over';
  return a;
}

/* ---------- pellicule : halo, vignette, grain ---------- */
const GRAIN=[0,1,2,3].map(i=>{const g=document.createElement('canvas');g.width=g.height=512;const x=g.getContext('2d'),im=x.createImageData(512,512),r=rng(700+i);for(let p=0;p<im.data.length;p+=4){const v=(r()+r()+r())/3*255|0;im.data[p]=im.data[p+1]=im.data[p+2]=v;im.data[p+3]=255}x.putImageData(im,0,0);return g});
function film(t,{bloom=.55,vig=.62,grain=1,ca=0}={}){
  const c=F.ctx(),k=kk(),w=c.canvas.width,h=c.canvas.height;
  if(bloom>0){
    const b=canvasOf('bloom',w/8,h/8);b.g.imageSmoothingQuality='high';b.g.drawImage(c.canvas,0,0,b.width,b.height);
    const m=canvasOf('bloom2',b.width,b.height);m.g.drawImage(b,0,0);m.g.globalCompositeOperation='multiply';m.g.drawImage(b,0,0);m.g.globalCompositeOperation='source-over';
    const s=canvasOf('bloom3',b.width,b.height);if(HASF)s.g.filter=`blur(${(5*k).toFixed(2)}px)`;s.g.drawImage(m,0,0);if(HASF)s.g.filter=`blur(${(14*k).toFixed(2)}px)`;s.g.globalCompositeOperation='lighter';s.g.drawImage(m,0,0);if(HASF)s.g.filter='none';
    c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='lighter';c.globalAlpha=bloom;c.imageSmoothingQuality='high';c.drawImage(s,0,0,w,h);c.globalAlpha=1;
  }
  if(ca>0){ /* aberration : le rouge glisse */
    const r=canvasOf('ca',w,h);r.g.drawImage(c.canvas,0,0);r.g.globalCompositeOperation='multiply';r.g.fillStyle='#f00';r.g.fillRect(0,0,w,h);r.g.globalCompositeOperation='source-over';
    c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='lighter';c.globalAlpha=.5;c.drawImage(r,ca*k,0);c.globalAlpha=1;
  }
  F.screen(c);c.globalCompositeOperation='source-over';
  const v=c.createRadialGradient(W/2,H*.47,H*.2,W/2,H*.47,H*.64);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(.5,`rgba(0,0,0,${vig*.3})`);v.addColorStop(1,`rgba(0,0,0,${vig})`);c.fillStyle=v;c.fillRect(0,0,W,H);
  const f=Math.floor(t*24),pt=c.createPattern(GRAIN[f%4],'repeat');
  for(const[op,a]of[['overlay',.2],['screen',.035]]){c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=a*grain;c.globalCompositeOperation=op;c.translate(-(hash(f*3)*512|0),-(hash(f*5+1)*512|0));c.fillStyle=pt;c.fillRect(0,0,w+512,h+512);c.restore()}
}

/* =====================================================================
   LE SALON EN PERSPECTIVE, vu depuis la porte d'entrée
   La caméra regarde vers la gauche du plateau (l'escalier, en face).
   x, y : comme dans engine.js. z : profondeur, 0 = mur du fond, 600 = mur côté spectateur.
   ===================================================================== */
function proj(C){return(x,y,z)=>{const d=Math.max(20,C.x-x);return[(C.cx??540)+C.f*(C.z-z)/d,(C.cy??960)+C.f*(y-C.y)/d,d]}}
const LAMP=[-340,FL-290,90];
/* éclairement d'un point : lampe, éclair, lumière sous la porte */
function shade(p,n,L){
  let r=L.amb[0],g=L.amb[1],b=L.amb[2];
  if(L.lamp>0){const dx=LAMP[0]-p[0],dy=LAMP[1]-p[1],dz=LAMP[2]-p[2],d=Math.hypot(dx,dy,dz),nl=n?Math.abs(dx*n[0]+dy*n[1]+dz*n[2])/d:.7,i=L.lamp*(.25+.75*nl)/(1+(d/230)**2)*2.3;r+=i;g+=i*.66;b+=i*.36}
  if(L.flash>0){const dx=370-p[0],dy=-200-p[1],dz=-p[2],d=Math.hypot(dx,dy,dz),i=L.flash*(.35+.65*(n?Math.abs(n[2]*dz+n[0]*dx+n[1]*dy)/d:.6))/(1+(d/900)**2);r+=i*.62;g+=i*.74;b+=i}
  if(L.under>0){const d=Math.hypot(840-p[0],FL-p[1],300-p[2]),i=L.under*.5/(1+(d/220)**2);r+=i;g+=i*.68;b+=i*.4}
  return[r,g,b];
}
function drawRoomP(g,C,L,o={}){
  const P=proj(C),Q=[];
  const quad=(pts,rc,n,em)=>{
    if(pts.every(p=>p[0]>C.x-40))return;
    const m=[0,1,2].map(i=>(pts[0][i]+pts[2][i])/2),s=em?[1,1,1]:shade(m,n,L);
    Q.push([C.x-m[0]+(o.bias||0),pts.map(p=>P(...p)),rgb(rc[0]*s[0],rc[1]*s[1],rc[2]*s[2])]);
  };
  const N=o.n||1;
  const grid=(a,u,v,nu,nv,colr,n)=>{nu=Math.round(nu*N);nv=Math.round(nv*N);for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const q=(s,t)=>[0,1,2].map(m=>a[m]+u[m]*s/nu+v[m]*t/nv);const cc=typeof colr==='function'?colr((i+.5)/nu,(j+.5)/nv,i,j):colr;if(cc)quad([q(i,j),q(i+1,j),q(i+1,j+1),q(i,j+1)],cc,n)}};
  const Z1=600,top=-700;
  /* sol, plafond, murs */
  grid([-1100,FL,0],[1900,0,0],[0,0,Z1],38,12,(u,v,i,j)=>{const w=.86+.2*hash(j*31+(i>>2)*7);return[126*w,94*w,68*w]},[0,-1,0]);
  grid([-1100,top,0],[1900,0,0],[0,0,Z1],20,6,[104,106,116],[0,1,0]);
  const wall=(u,v)=>{const y=top+(FL-top)*v;if(y>FL-230)return[92,96,112];if(y>FL-242)return[140,142,152];const s=Math.floor(u*1900/64)%2;return s?[108,112,130]:[122,127,146]};
  grid([-1100,top,0],[1900,0,0],[0,FL-top,0],60,28,wall,[0,0,1]);
  for(const z of[0,Z1])grid([-1100,FL-22,z],[1900,0,0],[0,22,0],60,1,[44,42,46],[0,0,1]);
  grid([-1100,top,Z1],[1900,0,0],[0,FL-top,0],40,20,wall,[0,0,1]);
  grid([-1100,top,0],[0,0,Z1],[0,FL-top,0],14,26,(u,v)=>{const y=top+(FL-top)*v,z=u*Z1;if(z>20&&z<200&&y>-720&&y<-330)return[9,9,12];return[92,96,112]},[1,0,0]);
  /* escalier, qui monte en s'éloignant */
  const n=10,run=48,rise=(FL+330)/n;
  for(let i=0;i<n;i++){
    const x=-480-i*run,y=FL-(i+1)*rise;
    grid([x,y,8],[0,0,205],[0,rise,0],5,3,[96,84,74],[1,0,0]);
    grid([x,y,8],[-run,0,0],[0,0,205],2,5,(u)=>u<.18?[176,156,132]:[132,114,98],[0,-1,0]);
    grid([x,y,213],[-run,0,0],[0,FL-y,0],1,3,[84,74,68],[0,0,1]);
  }
  grid([-960,-330,0],[-140,0,0],[0,0,260],2,4,[120,104,92],[0,-1,0]);
  /* table, téléphone, lampe */
  const box=(x0,y0,z0,x1,y1,z1,cc)=>{grid([x1,y0,z0],[0,0,z1-z0],[0,y1-y0,0],2,2,cc,[1,0,0]);grid([x0,y0,z0],[x1-x0,0,0],[0,0,z1-z0],3,2,cc.map(v=>v*1.25),[0,-1,0]);grid([x0,y0,z1],[x1-x0,0,0],[0,y1-y0,0],3,2,cc,[0,0,1])};
  if(!o.noTable){box(-420,FL-160,20,-20,FL-144,150,[92,62,44]);for(const x of[-410,-40])for(const z of[28,134])box(x,FL-144,z,x+14,FL,z+12,[70,48,36]);
  box(-300,FL-205,40,-160,FL-160,120,[52,54,64]);box(-135,FL-200,50,-53,FL-160,110,[34,34,42])}
  /* cadre au mur, fenêtre */
  grid([-330,-280,3],[170,0,0],[0,210,0],3,3,[176,150,108],[0,0,1]);grid([-316,-266,5],[142,0,0],[0,182,0],2,2,[40,44,54],[0,0,1]);
  if(C.x>520){grid([230,-390,4],[280,0,0],[0,360,0],4,4,[190,186,176],[0,0,1]);const wn=[26+190*L.flash,38+200*L.flash,66+215*L.flash];for(const[a,b]of[[244,366],[374,496]])for(const[y0,y1]of[[-376,-216],[-204,-44]])quad([[a,y0,6],[b,y0,6],[b,y1,6],[a,y1,6]],wn,null,1)}
  Q.sort((a,b)=>b[0]-a[0]);g.lineWidth=1.2;g.lineJoin='round';
  const paintQ=q=>{g.fillStyle=g.strokeStyle=q[2];g.beginPath();q[1].forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill();g.stroke()};
  const sprites=[...(o.sprites||[]),{x:-470,draw:()=>rail(g,P,L)},...(o.noTable?[]:[{x:-340,draw:()=>lampP(g,P,L)}])].sort((a,b)=>a.x-b.x);
  let si=0;for(const q of Q){while(si<sprites.length&&C.x-sprites[si].x>q[0]){sprites[si].draw(g,P);si++}paintQ(q)}
  while(si<sprites.length)sprites[si++].draw(g,P);
}
function rail(g,P,L){
  const n=10,run=48,rise=(FL+330)/n,z=206,un=p=>{const q=P(p[0],p[1]-1,p[2]),r=P(...p);return Math.abs(r[1]-q[1])};
  for(let i=n-1;i>=0;i--){const x=-480-i*run-24,y=FL-(i+1)*rise,sh=shade([x,y-90,z],[1,0,0],L);g.strokeStyle=rgb(46*sh[0],34*sh[1],27*sh[2]);const a=P(x,y,z),b=P(x,y-165,z);g.lineWidth=Math.max(1,6*un([x,y,z]));g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}
  const sh=shade([-470,FL-200,z],[1,0,0],L);g.fillStyle=rgb(50*sh[0],36*sh[1],28*sh[2]);
  const p0=[-456,FL-205,z],p1=[-960,-505,z],a=P(...p0),b=P(...p1),w0=7*un(p0),w1=7*un(p1);
  g.beginPath();g.moveTo(a[0]-w0,a[1]);g.lineTo(b[0]-w1,b[1]);g.lineTo(b[0]+w1,b[1]);g.lineTo(a[0]+w0,a[1]);g.fill();
  const q=P(-450,FL,z);g.fillRect(q[0]-w0*1.3,P(-450,FL-240,z)[1],w0*2.6,q[1]-P(-450,FL-240,z)[1]);
}
function lampP(g,P,L){
  const[x,y,d]=P(-340,FL-160,90),s=P(-340,FL-161,90),u=y-s[1];/* taille d'une unité à cette distance */
  const v=L.lamp;
  g.fillStyle=rgb(30+60*v,26+44*v,24+30*v);g.fillRect(x-30*u,y-14*u,60*u,14*u);g.fillRect(x-4*u,y-100*u,8*u,90*u);
  const q=g.createLinearGradient(0,y-172*u,0,y-92*u);q.addColorStop(0,rgb(40+190*v,36+130*v,30+66*v));q.addColorStop(.6,rgb(46+209*v,42+180*v,34+106*v));q.addColorStop(1,rgb(40+215*v,36+165*v,30+84*v));
  g.fillStyle=q;g.beginPath();g.moveTo(x-54*u,y-92*u);g.lineTo(x+54*u,y-92*u);g.lineTo(x+31*u,y-172*u);g.lineTo(x-31*u,y-172*u);g.fill();
  if(v>0){g.save();g.globalCompositeOperation='lighter';soft(g,x,y-130*u,420*u,255,170,86,.5*v);soft(g,x,y-120*u,150*u,255,200,130,.35*v);g.restore()}
}

/* =====================================================================
   LÉA, DE FACE
   P : {x, y (centre du visage), s, tilt, open (1 = normal, 1.3 = écarquillé), gx, gy (regard −1..1),
        fear 0..1, mouth 0..1, pupil, blink, tear 0..1, breath}
   light(g) : carte de lumière en coordonnées d'écran
   ===================================================================== */
const HR=rng(5),STR=Array.from({length:120},()=>[HR(),HR(),HR(),HR()]);
function face(P,light,id='lea'){
  return lit(id,g=>{g.translate(P.x,P.y);g.scale(P.s,P.s);paintFace(g,P)},light);
}
function skinPath(g){g.beginPath();g.moveTo(0,-300);g.bezierCurveTo(-150,-300,-206,-170,-204,-20);g.bezierCurveTo(-203,60,-192,120,-164,182);g.bezierCurveTo(-140,232,-92,282,-52,304);g.bezierCurveTo(-24,319,24,319,52,304);g.bezierCurveTo(92,282,140,232,164,182);g.bezierCurveTo(192,120,203,60,204,-20);g.bezierCurveTo(206,-170,150,-300,0,-300);g.closePath()}
function paintFace(g,P){
  const{open=1,gx=0,gy=0,fear=0,mouth=0,pupil=1,tear=0,breath=0,tilt=0}=P;
  const sk=(m,a=1)=>rgb(226*m,186*m,162*m,a);
  /* queue de cheval, derrière */
  g.fillStyle='#2f1e14';g.beginPath();g.moveTo(60,-250);g.bezierCurveTo(330,-250,320,40,268,330);g.bezierCurveTo(250,430,200,470,176,520);g.bezierCurveTo(196,380,190,120,120,-60);g.fill();
  /* sweat : épaules, capuche */
  g.save();g.translate(0,breath*7);
  g.fillStyle='#59607a';g.beginPath();g.moveTo(-620,1300);g.bezierCurveTo(-610,760,-520,610,-300,548);g.bezierCurveTo(-190,515,-130,470,-118,430);g.lineTo(118,430);g.bezierCurveTo(130,470,190,515,300,548);g.bezierCurveTo(520,610,610,760,620,1300);g.closePath();g.fill();
  g.strokeStyle='rgba(20,24,38,.35)';g.lineWidth=7;for(const s of[-1,1]){g.beginPath();g.moveTo(s*330,570);g.bezierCurveTo(s*380,760,s*360,900,s*400,1250);g.stroke();g.beginPath();g.moveTo(s*120,720);g.bezierCurveTo(s*170,850,s*130,980,s*180,1200);g.stroke()}
  /* cou */
  g.fillStyle=sk(.86);g.beginPath();g.moveTo(-96,200);g.bezierCurveTo(-92,360,-104,430,-150,520);g.lineTo(0,600);g.lineTo(150,520);g.bezierCurveTo(104,430,92,360,96,200);g.fill();g.save();g.clip();
  let q=g.createLinearGradient(0,280,0,430);q.addColorStop(0,'rgba(60,24,18,.75)');q.addColorStop(1,'rgba(60,24,18,0)');g.fillStyle=q;g.fillRect(-140,270,280,200);g.restore();
  g.strokeStyle='rgba(90,44,34,.16)';g.lineWidth=12;for(const s of[-1,1]){g.beginPath();g.moveTo(s*70,360);g.quadraticCurveTo(s*50,470,s*14,548);g.stroke()}
  /* capuche autour du cou */
  g.fillStyle='#4d536b';g.beginPath();g.moveTo(-122,398);g.bezierCurveTo(-240,440,-300,520,-262,600);g.bezierCurveTo(-190,690,-70,700,0,742);g.bezierCurveTo(70,700,190,690,262,600);g.bezierCurveTo(300,520,240,440,122,398);g.bezierCurveTo(150,500,96,576,0,624);g.bezierCurveTo(-96,576,-150,500,-122,398);g.fill();
  g.strokeStyle='rgba(14,16,28,.5)';g.lineWidth=5;g.beginPath();g.moveTo(-122,398);g.bezierCurveTo(-150,500,-96,576,0,624);g.bezierCurveTo(96,576,150,500,122,398);g.stroke();
  g.strokeStyle='#c9ccd6';g.lineWidth=8;g.lineCap='round';for(const s of[-1,1]){g.beginPath();g.moveTo(s*40,650);g.quadraticCurveTo(s*62,760,s*44,870+s*14);g.stroke()}
  g.restore();
  g.save();g.translate(0,300);g.rotate(tilt);g.translate(0,-300);
  /* cheveux derrière la tête, oreilles */
  g.fillStyle='#33211a';g.beginPath();g.ellipse(0,-82,232,268,0,0,TAU);g.fill();
  g.fillStyle=sk(.8);for(const s of[-1,1]){g.beginPath();g.ellipse(s*206,20,24,52,s*-.12,0,TAU);g.fill()}
  /* peau */
  skinPath(g);g.fillStyle=sk(1);g.fill();g.save();skinPath(g);g.clip();
  /* modelé : tempes, joues, dessous du menton, orbites, ailes du nez */
  const sh=(x,y,rx,ry,a,cl=[96,40,30])=>{g.save();g.translate(x,y);g.scale(rx/100,ry/100);glow(g,0,0,100,[[0,rgb(...cl,a)],[.5,rgb(...cl,a*.5)],[1,rgb(...cl,0)]]);g.restore()};
  for(const s of[-1,1]){sh(s*214,30,84,330,.62);sh(s*160,150,90,120,.34);sh(s*92,-18,88,62,.5);sh(s*34,-10,34,100,.26);sh(s*40,96,26,30,.3)}
  sh(0,322,190,60,.5);sh(0,150,40,16,.32);sh(0,238,62,20,.3);sh(0,-330,280,130,.6,[40,18,14]);
  sh(0,40,20,100,.35,[255,226,206]);sh(0,92,26,22,.4,[255,226,206]);for(const s of[-1,1])sh(s*112,82,62,40,.24,[255,216,196]);sh(0,274,46,26,.22,[255,220,200]);sh(0,-170,120,60,.2,[255,226,206]);
  /* taches de rousseur */
  for(let i=0;i<46;i++){const[a,b,d]=STR[i],s=i%2?1:-1;g.fillStyle=`rgba(140,78,54,${.1+.16*d})`;g.beginPath();g.arc(s*(36+a*110),44+b*52-a*16,2+2*d,0,TAU);g.fill()}
  /* nez */
  g.fillStyle='rgba(52,18,14,.8)';for(const s of[-1,1]){g.beginPath();g.ellipse(s*19,112,11,5.5,s*.35,0,TAU);g.fill()}
  g.strokeStyle='rgba(110,50,38,.5)';g.lineWidth=4;g.lineCap='round';for(const s of[-1,1]){g.beginPath();g.moveTo(s*36,86);g.quadraticCurveTo(s*46,104,s*33,116);g.stroke()}
  /* bouche : les lèvres s'écartent avec la voix */
  {const o=mouth,w=58-10*o+4*fear,y=186+4*o,up=8+9*o,dn=9+34*o,sag=5*fear;
    g.fillStyle='#2a0c0e';g.beginPath();g.moveTo(-w+6,y+sag);g.quadraticCurveTo(0,y-up*1.5,w-6,y+sag);g.quadraticCurveTo(0,y+dn*1.7,-w+6,y+sag);g.fill();
    if(o>.14){g.fillStyle=`rgba(226,216,204,${Math.min(.75,o*1.6)})`;g.beginPath();g.moveTo(-w*.55,y-up*.45);g.quadraticCurveTo(0,y-up*1.05,w*.55,y-up*.45);g.quadraticCurveTo(0,y-up*.2+5*o+3,-w*.55,y-up*.45);g.fill()}
    g.fillStyle='#b0685f';g.beginPath();g.moveTo(-w,y+sag);g.bezierCurveTo(-w*.55,y-up-9,-14,y-up-19,0,y-up-11);g.bezierCurveTo(14,y-up-19,w*.55,y-up-9,w,y+sag);g.quadraticCurveTo(0,y-up*1.25+3,-w,y+sag);g.fill();
    g.fillStyle='#c27b70';g.beginPath();g.moveTo(-w,y+sag);g.quadraticCurveTo(0,y+dn*1.5-2,w,y+sag);g.bezierCurveTo(w*.5,y+dn+24,-w*.5,y+dn+24,-w,y+sag);g.fill();
    sh(0,y+dn+9,26,7,.4,[255,214,200])}
  /* yeux */
  for(const s of[-1,1])eye(g,s,{open:open*(1-(P.blink||0)),gx,gy,fear,pupil,tear});
  g.restore();
  /* sourcils : l'intérieur remonte avec la peur */
  for(const s of[-1,1]){const y=-92-13*clamp(open-.9,0,.6)*2,inn=-20*fear;g.fillStyle='#38231a';g.beginPath();g.moveTo(s*34,y+16+inn);g.bezierCurveTo(s*50,y-12+inn*.9,s*112,y-25,s*158,y+16);g.bezierCurveTo(s*118,y-8,s*78,y+1+inn*.5,s*34,y+16+inn);g.closePath();g.fill();
    if(fear>.3){g.strokeStyle=`rgba(120,58,44,${.4*fear})`;g.lineWidth=4;g.beginPath();g.moveTo(s*15,-122);g.quadraticCurveTo(s*21,-104,s*15,-80);g.stroke()}}
  hairFront(g,P);
  g.restore();
}
function eye(g,s,{open,gx,gy,fear,pupil,tear}){
  g.save();g.translate(s*90,-14);
  const w=54,up=30*open,dn=17*(.55+.45*open)+3*fear;
  const lid=()=>{g.beginPath();g.moveTo(-w,s*-3+3);g.bezierCurveTo(-w*.55,-up*1.25,w*.5,-up*1.3,w,s*3+1);g.bezierCurveTo(w*.5,dn*1.15,-w*.5,dn*1.2,-w,s*-3+3);g.closePath()};
  if(open>.08){
    lid();g.fillStyle='#e9e3dc';g.fill();g.save();lid();g.clip();
    const ix=gx*24,iy=-5+gy*13,R=25;
    glow(g,-w,0,40,[[0,'rgba(170,90,80,.45)'],[1,'rgba(170,90,80,0)']]);glow(g,w,0,40,[[0,'rgba(170,90,80,.4)'],[1,'rgba(170,90,80,0)']]);
    const q=g.createRadialGradient(ix,iy,2,ix,iy,R);q.addColorStop(0,'#2c1a0e');q.addColorStop(.45,'#7a5230');q.addColorStop(.8,'#5d3c22');q.addColorStop(1,'#1d110a');g.fillStyle=q;g.beginPath();g.arc(ix,iy,R,0,TAU);g.fill();
    g.strokeStyle='rgba(214,160,100,.35)';g.lineWidth=1.2;for(let i=0;i<30;i++){const a=i/30*TAU+STR[i][0]*.2,r0=R*(.42+.1*STR[i][1]),r1=R*(.78+.14*STR[i][2]);g.beginPath();g.moveTo(ix+Math.cos(a)*r0,iy+Math.sin(a)*r0);g.lineTo(ix+Math.cos(a)*r1,iy+Math.sin(a)*r1);g.stroke()}
    g.fillStyle='#050304';g.beginPath();g.arc(ix,iy,10.5*pupil,0,TAU);g.fill();
    const t=g.createLinearGradient(0,-up*1.1,0,8);t.addColorStop(0,'rgba(30,12,12,.85)');t.addColorStop(.5,'rgba(30,12,12,.25)');t.addColorStop(1,'rgba(30,12,12,0)');g.fillStyle=t;g.fillRect(-w,-60,2*w,80);
    g.fillStyle='rgba(255,250,240,.95)';g.beginPath();g.ellipse(ix+7,iy-8,4.6,5.6,.3,0,TAU);g.fill();g.fillStyle='rgba(255,220,180,.5)';g.beginPath();g.ellipse(ix-7,iy+10,6,3,0,0,TAU);g.fill();
    g.strokeStyle='rgba(255,240,230,.55)';g.lineWidth=2.4;g.beginPath();g.moveTo(-w*.8,dn*.55);g.quadraticCurveTo(0,dn*1.02,w*.8,dn*.55);g.stroke();
    g.restore();
  }
  g.strokeStyle='#1c0f0c';g.lineCap='round';g.lineWidth=7;g.beginPath();g.moveTo(-w-1,s*-3+4);g.bezierCurveTo(-w*.55,-up*1.25,w*.5,-up*1.3,w+3*(s>0?1:0),s*3+1);g.stroke();
  g.lineWidth=3;for(let i=0;i<7;i++){const u=.2+i*.12,o=s>0?u:1-u,x=mix(-w,w,o),y=-up*(4*o*(1-o))*.93;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+s*5,y-8,x+s*(8+4*u),y-13*(.5+u*.6));g.stroke()}
  g.strokeStyle='rgba(96,44,34,.6)';g.lineWidth=4;g.beginPath();g.moveTo(-w*.9,-10-up*.25);g.bezierCurveTo(-w*.5,-up*1.2-15,w*.5,-up*1.25-15,w*.96,-8-up*.2);g.stroke();
  g.strokeStyle='rgba(90,38,32,.65)';g.lineWidth=3;g.beginPath();g.moveTo(-w,s*-3+3);g.bezierCurveTo(-w*.5,dn*1.25,w*.5,dn*1.2,w,s*3+1);g.stroke();
  g.strokeStyle='rgba(120,60,52,.3)';g.lineWidth=5;g.beginPath();g.moveTo(-w*.8,26);g.quadraticCurveTo(0,42,w*.8,24);g.stroke();
  if(tear>0){const y0=dn+2,l=150*tear;const q=g.createLinearGradient(0,y0,0,y0+l);q.addColorStop(0,'rgba(255,245,235,.12)');q.addColorStop(1,'rgba(255,245,235,.6)');g.strokeStyle=q;g.lineWidth=5;const tx=s*14;g.beginPath();g.moveTo(tx,y0);g.quadraticCurveTo(tx+s*8,y0+l*.5,tx+s*2,y0+l);g.stroke();g.fillStyle='rgba(255,250,244,.85)';g.beginPath();g.ellipse(tx+s*2,y0+l,4.5,7,0,0,TAU);g.fill()}
  g.restore();
}
function hairFront(g,P){
  /* masse tirée en arrière, raie, mèches qui tombent */
  g.fillStyle='#3a261c';
  for(const s of[-1,1]){g.beginPath();g.moveTo(-14,-352);g.bezierCurveTo(s*120,-366,s*236,-262,s*238,-70);g.bezierCurveTo(s*236,-10,s*222,20,s*212,40);g.bezierCurveTo(s*206,-70,s*188,-168,s*124,-214);g.bezierCurveTo(s*80,-244,s*30,-252,-14,-282);g.closePath();g.fill()}
  g.lineCap='round';
  for(let i=0;i<70;i++){const[a,b,d]=STR[i],s=i%2?1:-1,m=.6+b*.95;g.strokeStyle=rgb(96*m,64*m,44*m,.28+.3*d);g.lineWidth=1.5+2.2*d;const u=.12+a*.86;
    g.beginPath();g.moveTo(-14+s*u*30,-350+u*24);g.bezierCurveTo(s*(50+u*100),-352+u*70,s*(120+u*108),-270+u*90,s*(132+u*98),-196+u*210);g.stroke()}
  const lock=(x0,y0,x1,y1,x2,y2,x3,y3,w)=>{g.fillStyle='#35221a';g.beginPath();g.moveTo(x0-w,y0);g.bezierCurveTo(x1-w,y1,x2-w*.6,y2,x3,y3);g.bezierCurveTo(x2+w*.6,y2,x1+w,y1,x0+w,y0);g.fill();g.strokeStyle='rgba(120,82,56,.45)';g.lineWidth=2;g.beginPath();g.moveTo(x0,y0);g.bezierCurveTo(x1,y1,x2,y2,x3,y3);g.stroke()};
  const sw=(P.sway||0)*10;
  lock(-20,-292,-120,-268,-196,-120,-190+sw,60,15);lock(-60,-270,-170,-220,-214,-60,-204+sw*1.4,150,10);lock(0,-292,110,-272,186,-140,196+sw,20,14);lock(70,-262,176,-210,220,-40,206+sw*1.3,176,11);lock(-10,-290,-60,-250,-84,-200,-66+sw*.6,-120,6);
}

/* =====================================================================
   LA CHOSE : une femme trop grande, qui n'est pas maman
   Dessinée dans son repère : pieds en (0,0), 520 unités de haut (une porte en fait 430).
   P : {tilt (tête), reach 0..1, eyes 0..1, t, rim:[r,g,b,a], fill}
   ===================================================================== */
function thing(g,x,y,u,P={}){
  const{tilt=0,reach=0,eyes=0,t=0,rim=null,fill='#050507',stoop=0}=P,br=Math.sin(t*1.3)*2;
  g.save();g.translate(x,y);g.scale(u,u);g.lineCap='round';g.lineJoin='round';
  const body=()=>{g.beginPath();
    g.moveTo(-30,-408);g.bezierCurveTo(-62,-398,-66,-372,-62,-330);g.bezierCurveTo(-54,-250,-52,-200,-60,-120);g.bezierCurveTo(-64,-80,-58,-66,-66,-34);
    g.lineTo(-48,-46);g.lineTo(-40,-22);g.lineTo(-26,-44);g.lineTo(-20,-4);g.lineTo(-6,-4);g.lineTo(-4,-40);g.lineTo(10,-34);g.lineTo(14,-2);g.lineTo(28,-2);g.lineTo(26,-40);g.lineTo(42,-26);g.lineTo(46,-48);g.lineTo(64,-36);
    g.bezierCurveTo(56,-80,62,-120,56,-190);g.bezierCurveTo(52,-250,58,-300,62,-340);g.bezierCurveTo(64,-380,56,-400,26,-408);g.closePath()};
  const arm=s=>{const sx=s*54,sy=-386,ex=s*(74-8*reach)+(reach*60),ey=-250-70*reach,hx=s*66*(1-reach)+reach*(150+s*22),hy=-118-215*reach;
    const L=(...a)=>limb(g,...a);
    L(sx,sy,ex,ey,13,7);L(ex,ey,hx,hy,8,5);
    for(let f=0;f<5;f++){const base=reach>.05?-.5+f*.24:Math.PI/2-s*(.32-f*.15),j=.06*Math.sin(t*2.2+f*1.4+s),k0=26+(f===4?-8:6*Math.sin(f+1)),a1=base+j,x1=hx+Math.cos(a1)*k0,y1=hy+Math.sin(a1)*k0,a2=a1+s*.18*(1-reach)+.2*reach;L(hx,hy,x1,y1,3.6,2.8);L(x1,y1,x1+Math.cos(a2)*k0*1.1,y1+Math.sin(a2)*k0*1.1,2.8,.9)}};
  const head=()=>{g.save();g.translate(0,-416+stoop*30);g.rotate(tilt);
    g.beginPath();g.ellipse(0,-56,33,46,0,0,TAU);g.fill();
    /* longs cheveux mouillés qui cachent le visage */
    g.beginPath();g.moveTo(0,-108);g.bezierCurveTo(-50,-108,-50,-50,-46,-10);g.bezierCurveTo(-50,40,-40,80,-46,128+br);g.lineTo(-34,86);g.lineTo(-28,140+br);g.lineTo(-19,70);g.lineTo(-11,112);g.lineTo(-5,20);g.lineTo(6,16);g.lineTo(12,104);g.lineTo(20,66);g.lineTo(29,146-br);g.lineTo(35,84);g.lineTo(46,122-br);g.bezierCurveTo(42,70,50,30,46,-14);g.bezierCurveTo(50,-54,48,-108,0,-108);g.fill();
    if(eyes>0){for(const[ex,ey,r]of[[-12,-54,2.7],[13,-51,2.2]]){g.save();g.globalCompositeOperation='lighter';soft(g,ex,ey,15,220,226,214,.5*eyes);g.fillStyle=rgb(236,238,226,eyes);g.beginPath();g.ellipse(ex,ey,r*1.25,r,.1,0,TAU);g.fill();g.restore()}}
    g.restore()};
  const all=()=>{body();g.fill();g.fillRect(-9,-440,18,40);arm(-1);arm(1);head()};
  if(rim){g.save();if(HASF)g.filter=`blur(${(3.5*u*kk()).toFixed(2)}px)`;g.fillStyle=rgb(...rim);g.translate(0,-1.5);all();g.restore()}
  g.fillStyle=fill;all();g.restore();
}

/* =====================================================================
   LE JUDAS : le couloir de l'immeuble, déformé par l'œilleton
   P : {t, lamp 0..1, who:{z, tilt, eyes, x}|null, eye:{open,gx,gy,shake}|null, zoom}
   ===================================================================== */
const HX=88,HU=-112,HD=152;
function hall(g,P){
  const R=470*(P.zoom||1),cx=540,cy=850,lp=[0,-104,P.lz||330],Q=[];
  const m=(x,y,z)=>{const p=Math.hypot(x,y)||1e-6,th=Math.atan2(p,z),r=th/1.5*R*1.18;return[cx+x/p*r,cy+y/p*r]};
  const quad=(a,b,d,e,cc,n)=>{const q=[(a[0]+d[0])/2,(a[1]+d[1])/2,(a[2]+d[2])/2],dx=lp[0]-q[0],dy=lp[1]-q[1],dz=lp[2]-q[2],dd=Math.hypot(dx,dy,dz),nl=Math.abs(dx*n[0]+dy*n[1]+dz*n[2])/dd,i=P.lamp*(.35+.65*nl)*3.1/(1+(dd/135)**1.7);
    Q.push([q[2],[a,b,d,e].map(p=>m(...p)),rgb(cc[0]*(.018+i),cc[1]*(.022+i*.74),cc[2]*(.034+i*.44))])};
  const zs=[];for(let z=3;z<700;z*=1.11)zs.push(z);zs.push(700);
  const seg=(f,n,k)=>{for(let i=0;i<zs.length-1;i++)for(let j=0;j<k;j++)f(zs[i],zs[i+1],j/k,(j+1)/k,n)};
  const wc=(z,v,s)=>{const y=mix(HU,HD,v),dz=((z+(s>0?90:0))%260);
    if(dz>120&&dz<200&&y>-62)return dz<127||dz>193||y<-54?[150,132,108]:[96,66,46];           /* portes des voisins */
    if(y>HD-12)return[70,58,48];if(y>62)return[118,104,84];if(y>56)return[170,150,120];return Math.floor(z/16)%2?[168,154,118]:[150,136,104]};
  for(const s of[-1,1])seg((a,b,u,v,n)=>quad([s*HX,mix(HU,HD,u),a],[s*HX,mix(HU,HD,u),b],[s*HX,mix(HU,HD,v),b],[s*HX,mix(HU,HD,v),a],wc((a+b)/2,(u+v)/2,s),n),[1,0,0],22);
  seg((a,b,u,v,n)=>{const x0=mix(-HX,HX,u),x1=mix(-HX,HX,v),mm=Math.abs(x0+x1)/2;quad([x0,HD,a],[x0,HD,b],[x1,HD,b],[x1,HD,a],mm<46?(mm>40?[150,110,70]:[120,34,30]):[112,86,62],n)},[0,1,0],20);
  seg((a,b,u,v,n)=>{const x0=mix(-HX,HX,u),x1=mix(-HX,HX,v);quad([x0,HU,a],[x0,HU,b],[x1,HU,b],[x1,HU,a],[160,152,134],n)},[0,1,0],10);
  for(let i=0;i<8;i++)for(let j=0;j<12;j++){const x0=mix(-HX,HX,i/8),x1=mix(-HX,HX,(i+1)/8),y0=mix(HU,HD,j/12),y1=mix(HU,HD,(j+1)/12);quad([x0,y0,700],[x1,y0,700],[x1,y1,700],[x0,y1,700],[130,118,92],[0,0,1])}
  Q.sort((a,b)=>b[0]-a[0]);g.lineWidth=1.3;let done=!P.who;
  const who=()=>{const w=P.who,sc=R*.79/w.z,f=m(w.x||0,HD,w.z),hd=m(w.x||0,-90,w.z);const u=Math.max((f[1]-hd[1])/480,sc*.42);thing(g,f[0]+(w.sx||0),f[1]+(w.sy||0),u,{tilt:w.tilt,eyes:w.eyes,t:P.t,rim:[255,200,120,.55*P.lamp],fill:'#070506'})};
  const lampFix=()=>{const a=m(0,HU+4,lp[2]);g.save();g.globalCompositeOperation='lighter';soft(g,a[0],a[1],210,255,190,110,.75*P.lamp);g.fillStyle=rgb(255,232,190,.15+.85*P.lamp);g.beginPath();g.ellipse(a[0],a[1]+4,25,11,0,0,TAU);g.fill();g.restore()};
  let lampDone=false;
  for(const q of Q){if(!lampDone&&q[0]<lp[2]){lampFix();lampDone=true}
    g.fillStyle=g.strokeStyle=q[2];g.beginPath();q[1].forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill();g.stroke()}
  if(!done)who();
}
function deadEye(g,P){ /* l'œil de la chose, collé au judas : à peine éclairé, sur le côté */
  const{open=1,gx=0,gy=0,t=0}=P;g.save();g.translate(540+(P.sx||0),850+(P.sy||0));g.rotate(-.09);g.scale(1.12,1.12);
  g.fillStyle='#5b5552';g.fillRect(-700,-700,1400,1400);
  for(let i=0;i<120;i++){const[a,b,d,e]=STR[i],x=(a-.5)*1100,y=(b-.5)*1100;g.strokeStyle=`rgba(24,18,30,${.05+.12*d})`;g.lineWidth=2+4*e;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+60*(d-.5),y+26,x+130*(e-.5),y+60*b);g.stroke()}
  const w=372,up=205*open,dn=150*open,lid=(o=0)=>{g.beginPath();g.moveTo(-w-o,40);g.bezierCurveTo(-w*.62,-up*1.05-o,w*.3,-up*1.42-o,w+o,-22);g.bezierCurveTo(w*.62,dn*1.02+o,-w*.34,dn*1.34+o,-w-o,40);g.closePath()};
  /* paupières : creux, plis */
  for(const[o,al]of[[110,.16],[80,.2],[54,.26],[30,.35],[12,.5]]){lid(o);g.fillStyle=`rgba(26,10,18,${al})`;g.fill()}
  g.lineCap='round';for(let i=0;i<4;i++){g.strokeStyle=`rgba(18,8,14,${.5-.1*i})`;g.lineWidth=7-i;g.beginPath();g.moveTo(-w*.9,-20-i*26);g.bezierCurveTo(-w*.5,-up*1.1-60-i*30,w*.3,-up*1.4-60-i*26,w*.96,-70-i*22);g.stroke();g.beginPath();g.moveTo(-w*.8,90+i*24);g.bezierCurveTo(-w*.3,dn*1.2+50+i*24,w*.4,dn+44+i*22,w*.86,60+i*20);g.stroke()}
  g.save();lid();g.fillStyle='#a8a18f';g.fill();g.clip();
  soft(g,-w,20,360,96,16,20,.85);soft(g,w,-10,320,96,16,20,.85);
  for(let i=0;i<54;i++){const[a,b,d,e]=STR[i],sd=i%2?1:-1;let x=sd*w*(1-.06*a),y=(b-.5)*150,an=0;g.strokeStyle=`rgba(112,14,18,${.2+.5*d})`;g.lineWidth=1+2.2*e;g.beginPath();g.moveTo(x,y);for(let q=0;q<9;q++){an+=(STR[(i*7+q*13)%120][1]-.5)*1.1;x-=sd*Math.cos(an)*(12+16*a);y+=Math.sin(an)*18+(b-.5)*5;g.lineTo(x,y)}g.stroke()}
  const ix=gx*120,iy=-22+gy*70,R=128,q=g.createRadialGradient(ix,iy,8,ix,iy,R);q.addColorStop(0,'#c6ccbd');q.addColorStop(.45,'#8f9a93');q.addColorStop(.84,'#56625f');q.addColorStop(1,'#0c1012');g.fillStyle=q;g.beginPath();g.arc(ix,iy,R,0,TAU);g.fill();
  for(let i=0;i<110;i++){const a=i/110*TAU,r0=26+16*STR[i][0],r1=88+32*STR[i][1];g.strokeStyle=`rgba(20,30,34,${.12+.3*STR[i][2]})`;g.lineWidth=2;g.beginPath();g.moveTo(ix+Math.cos(a)*r0,iy+Math.sin(a)*r0);g.lineTo(ix+Math.cos(a+.05)*r1,iy+Math.sin(a+.05)*r1);g.stroke()}
  g.fillStyle='#020203';g.beginPath();g.arc(ix,iy,17+2.5*Math.sin(t*17),0,TAU);g.fill();
  const sd=g.createLinearGradient(0,-up*1.25,0,40);sd.addColorStop(0,'rgba(6,2,6,.98)');sd.addColorStop(.5,'rgba(6,2,6,.5)');sd.addColorStop(1,'rgba(6,2,6,0)');g.fillStyle=sd;g.fillRect(-w,-420,2*w,470);
  g.fillStyle='rgba(255,214,160,.85)';g.beginPath();g.ellipse(ix+36,iy-44,11,16,.4,0,TAU);g.fill();
  g.strokeStyle='rgba(230,220,200,.35)';g.lineWidth=5;g.beginPath();g.moveTo(-w*.7,dn*.62);g.bezierCurveTo(-w*.3,dn*1.02,w*.4,dn*.84,w*.8,dn*.32);g.stroke();
  g.restore();
  /* mèches mouillées devant l'œil */
  for(let i=0;i<13;i++){const[a,b,d]=STR[i+20];g.strokeStyle=`rgba(5,3,5,${.75+.25*d})`;g.lineWidth=3+15*d*d;const x=-470+i*30+70*a;g.beginPath();g.moveTo(x+60,-720);g.bezierCurveTo(x+90*b,-300,x-60*d,60,x+80*(a-.3),720);g.stroke()}
  /* lumière rasante du couloir, à droite */
  g.globalCompositeOperation='multiply';const l=g.createLinearGradient(-430,0,470,-120);l.addColorStop(0,'rgb(44,34,42)');l.addColorStop(.5,'rgb(186,156,136)');l.addColorStop(1,'rgb(255,232,200)');g.fillStyle=l;g.fillRect(-700,-700,1400,1400);g.globalCompositeOperation='source-over';
  g.restore();
}
function judas(P){
  const c=F.ctx(),R=470;
  put(layer('hall',0,g=>{g.fillStyle='#000';g.fillRect(0,0,W,H);g.save();g.beginPath();g.arc(540,850,R,0,TAU);g.clip();if(P.eye)deadEye(g,{...P.eye,t:P.t});else hall(g,P);g.restore()}));
  F.screen(c);
  /* bord de la lentille : assombri, irisé, monture en laiton */
  const q=c.createRadialGradient(540,850,R*.55,540,850,R+2);q.addColorStop(0,'rgba(0,0,0,0)');q.addColorStop(.7,'rgba(0,0,0,.28)');q.addColorStop(1,'rgba(0,0,0,.96)');c.fillStyle=q;c.fillRect(0,300,W,1100);
  c.lineWidth=20;const m=c.createLinearGradient(100,400,980,1300),l=.25+.75*(P.lamp||0);m.addColorStop(0,rgb(120*l,92*l,52*l));m.addColorStop(.4,rgb(36*l,26*l,16*l));m.addColorStop(.75,rgb(150*l,112*l,60*l));m.addColorStop(1,rgb(30*l,22*l,14*l));c.strokeStyle=m;c.beginPath();c.arc(540,850,R+6,0,TAU);c.stroke();
  c.lineWidth=3;c.strokeStyle=rgb(255,214,150,.35*l);c.beginPath();c.arc(540,850,R-6,-2.5,-1.2);c.stroke();
  c.save();c.globalCompositeOperation='lighter';for(let i=0;i<16;i++){const[a,b,d]=STR[i+40];c.fillStyle=rgb(255,220,170,.07*l*d);c.beginPath();c.arc(540+(a-.5)*760,850+(b-.5)*760,3+16*d*d,0,TAU);c.fill()}c.restore();
}

/* =====================================================================
   LA PORTE, DE FACE (côté salon)
   P : {t, zoom, x, y (centre du cadre), shake, lever 0..1, under 0..1, feet:{a,dx}|null, lamp, flash, hand:fn|null, dust}
   ===================================================================== */
const DR={x0:236,x1:844,y0:120,y1:1380,lev:[752,880],eye:[540,470]};
function doorPaint(g,P){
  const{x0,x1,y0,y1}=DR;
  g.fillStyle='#6b7286';g.fillRect(-900,-900,2900,3200);for(let x=-900;x<2000;x+=110){g.fillStyle='rgba(0,0,0,.09)';g.fillRect(x,-900,40,3200)}
  g.fillStyle='#565b6b';for(const[a,b]of[[-900,x0-60],[x1+60,2000]]){g.fillRect(a,960,b-a,420);g.fillStyle='#7f8494';g.fillRect(a,944,b-a,18);g.fillStyle='#565b6b'}
  /* parquet */
  const q=g.createLinearGradient(0,y1,0,1960);q.addColorStop(0,'#8a6a4e');q.addColorStop(1,'#6a4e38');g.fillStyle=q;g.fillRect(-900,y1,2900,1100);
  g.strokeStyle='rgba(30,16,8,.45)';g.lineWidth=3;for(let i=-14;i<=14;i++){g.beginPath();g.moveTo(540+i*110,y1);g.lineTo(540+i*230,2300);g.stroke()}
  for(const y of[1420,1490,1590,1730,1910]){for(let i=-9;i<9;i++)if(hash(i*7+y)<.45){const u=(y-y1)/920;g.beginPath();g.moveTo(540+i*mix(110,230,u),y);g.lineTo(540+(i+1)*mix(110,230,u),y);g.stroke()}}
  /* encadrement */
  g.fillStyle='#a89f90';g.fillRect(x0-62,y0-62,x1-x0+124,y1-y0+62);g.fillStyle='#8c8476';g.fillRect(x0-40,y0-40,x1-x0+80,y1-y0+40);g.fillStyle='#c0b7a7';g.fillRect(x0-62,y0-62,8,y1-y0+62);g.fillRect(x0-62,y0-62,x1-x0+124,8);g.fillStyle='#17120e';g.fillRect(x0-6,y0-6,x1-x0+12,y1-y0+6);
  g.save();g.translate(P.shake||0,0);
  g.fillStyle='#6e5240';g.fillRect(x0,y0,x1-x0,y1-y0-8);
  for(let i=0;i<110;i++){const[a,b,d,e]=STR[i];g.strokeStyle=`rgba(${d<.5?'30,16,10':'170,126,92'},${.08+.14*e})`;g.lineWidth=1+3*d;const x=x0+a*(x1-x0),y=y0+b*(y1-y0-300);g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+8*(e-.5)*4,y+90,x-10*(d-.5)*4,y+190,x+6,y+300);g.stroke()}
  const pan=(a,b,w,h)=>{g.fillStyle='#54402f';g.fillRect(a,b,w,h);g.fillStyle='#2c1e15';g.fillRect(a,b,w,9);g.fillRect(a,b,9,h);g.fillStyle='#96745a';g.fillRect(a,b+h-9,w,9);g.fillRect(a+w-9,b,9,h);g.fillStyle='#7a5b47';g.fillRect(a+30,b+30,w-60,h-60);g.fillStyle='#a07c61';g.fillRect(a+30,b+30,w-60,6);g.fillRect(a+30,b+30,6,h-60);g.fillStyle='#35251b';g.fillRect(a+30,b+h-36,w-60,6);g.fillRect(a+w-36,b+30,6,h-60)};
  pan(290,180,220,520);pan(570,180,220,520);pan(290,990,220,330);pan(570,990,220,330);
  /* judas */
  const[ex,ey]=DR.eye;glow(g,ex,ey,30,[[0,'#2a1d10'],[.55,'#2a1d10'],[.6,'#d2a868'],[.85,'#8a6632'],[.86,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,0)']]);g.fillStyle=rgb(255,206,140,P.eyeLit??.9);g.beginPath();g.arc(ex,ey,8,0,TAU);g.fill();
  /* plaque, serrure, béquille */
  const[lx,ly]=DR.lev;g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.roundRect(lx-28,ly-76,68,262,16);g.fill();
  const pl=g.createLinearGradient(lx-32,0,lx+32,0);pl.addColorStop(0,'#8f6f3c');pl.addColorStop(.3,'#e2bf80');pl.addColorStop(.6,'#b08a4c');pl.addColorStop(1,'#6b5027');g.fillStyle=pl;g.beginPath();g.roundRect(lx-32,ly-84,64,256,16);g.fill();
  for(const y of[-66,154]){g.fillStyle='#6b5027';g.beginPath();g.arc(lx,ly+y,6,0,TAU);g.fill()}
  g.fillStyle='#120c06';g.beginPath();g.arc(lx,ly+92,10,0,TAU);g.fill();g.beginPath();g.moveTo(lx-5,ly+94);g.lineTo(lx+5,ly+94);g.lineTo(lx+8,ly+122);g.lineTo(lx-8,ly+122);g.fill();
  const a=-(P.lever||0)*.62;g.save();g.translate(lx,ly);
  g.save();g.translate(7,13);g.rotate(a);g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.roundRect(-172,-14,190,30,15);g.fill();g.restore();
  g.rotate(a);const lv=g.createLinearGradient(0,-17,0,17);lv.addColorStop(0,'#f4d79c');lv.addColorStop(.35,'#c9a05c');lv.addColorStop(1,'#5d431e');g.fillStyle=lv;g.beginPath();g.moveTo(16,-17);g.bezierCurveTo(-40,-16,-110,-15,-164,-8);g.bezierCurveTo(-184,-4,-184,14,-166,16);g.bezierCurveTo(-110,14,-50,16,16,17);g.closePath();g.fill();
  glow(g,0,0,28,[[0,'#f2d8a4'],[.5,'#c69d58'],[1,'#7a5a2b']]);g.restore();
  /* entrebâilleur */
  g.fillStyle='#b9975c';g.beginPath();g.roundRect(618,752,176,20,8);g.fill();g.strokeStyle='#d8bd8a';g.lineWidth=5;for(let i=0;i<11;i++){const u=i/10,x=mix(640,846,u),y=770+Math.sin(u*Math.PI)*34;g.beginPath();g.ellipse(x,y,12,6,i%2?.9:-.3,0,TAU);g.stroke()}
  g.restore();g.fillStyle='#a88650';g.fillRect(848,744,30,44);
}
function doorFront(P){
  const c=F.ctx(),{t=0,zoom=1,x=540,y=960,under=1,feet=null,lamp=1,flash=0}=P,{x0,x1,y1}=DR;
  const cam=g=>{g.translate(W/2,H/2);g.scale(zoom,zoom);g.translate(-x,-y)};
  const legs=feet&&feet.a>0?[[392+feet.dx,0],[584+feet.dx,1]]:[];
  put(lit('door',g=>{cam(g);doorPaint(g,P)},g=>{
    cam(g);g.fillStyle=rgb(15+150*flash,18+170*flash,30+225*flash);g.fillRect(-2000,-2000,5000,6000);g.globalCompositeOperation='lighter';
    if(P.key)soft(g,620,860,620,255,190,120,P.key);if(lamp>0){soft(g,-420,900,1900,255,172,98,.62*lamp);soft(g,-300,1300,1100,255,170,98,.2*lamp)}
    if(under>0){soft(g,540,y1+30,640,255,180,104,.55*under);
      const q=g.createLinearGradient(0,y1,0,1960);q.addColorStop(0,rgb(255,196,124,under));q.addColorStop(.35,rgb(200,130,72,.5*under));q.addColorStop(1,rgb(90,54,28,0));g.fillStyle=q;g.beginPath();g.moveTo(x0+6,y1);g.lineTo(x1-6,y1);g.lineTo(x1+330,2000);g.lineTo(x0-330,2000);g.fill()}
  }));
  F.screen(c);c.save();cam(c);
  if(under>0){
    /* le trait de lumière, puis les ombres des deux jambes qui filent vers nous */
    c.globalCompositeOperation='lighter';const q=c.createLinearGradient(0,y1-46,0,y1);q.addColorStop(0,'rgba(255,180,100,0)');q.addColorStop(1,rgb(255,190,110,.4*under));c.fillStyle=q;c.fillRect(x0,y1-46,x1-x0,46);
    c.fillStyle=rgb(255,222,170,under);c.fillRect(x0+4,y1-9,x1-x0-8,9);soft(c,540,y1,420,255,180,100,.22*under);c.globalCompositeOperation='source-over';
    for(const[fx,ph]of legs){const w=74,o=Math.sin(t*1.4+ph*2)*4,X=fx+o;const q=c.createLinearGradient(0,y1-6,0,1930);q.addColorStop(0,`rgba(6,3,2,${.96*feet.a*under})`);q.addColorStop(.6,`rgba(6,3,2,${.6*feet.a*under})`);q.addColorStop(1,'rgba(6,3,2,0)');c.fillStyle=q;
      const l=X<x0?x0:X,r=Math.min(X+w,x1);if(r>l){c.beginPath();c.moveTo(l,y1-10);c.lineTo(r,y1-10);c.lineTo(540+(r-540)*2.05,1960);c.lineTo(540+(l-540)*2.05,1960);c.fill()}}
  }
  if(P.dust>0){c.globalCompositeOperation='lighter';for(let i=0;i<44;i++){const[a,b,d,e]=STR[i],u=(P.dust*(.5+e*.7));if(u>=1.6)continue;c.fillStyle=rgb(255,210,160,.4*d*clamp(1-u/1.6));c.beginPath();c.arc(x0-20+a*(x1-x0+40)+30*(b-.5)*u,60+520*u*u*(.4+d)+b*30,1.5+3*e,0,TAU);c.fill()}}
  c.restore();
}

/* la main de Léa, vue de dos, doigts vers +x. curl 0 (tendue) .. 1 (repliée) */
function hand(g,x,y,s,rot,curl=0,t=0){
  g.save();g.translate(x,y);g.rotate(rot);g.scale(s,s);
  g.lineJoin='round';g.lineCap='round';
  /* manche */
  g.fillStyle='#59607a';g.beginPath();g.moveTo(-1200,-190);g.bezierCurveTo(-700,-170,-420,-140,-196,-98);g.lineTo(-190,96);g.bezierCurveTo(-420,150,-700,190,-1200,240);g.fill();
  g.strokeStyle='rgba(18,20,34,.4)';g.lineWidth=8;for(const[a,b,cc,d]of[[-330,-110,-300,80],[-430,-125,-470,40],[-560,60,-420,120]]){g.beginPath();g.moveTo(a,b);g.quadraticCurveTo((a+cc)/2+30,(b+d)/2,cc,d);g.stroke()}
  g.fillStyle='#4a5069';g.beginPath();g.roundRect(-226,-104,66,206,18);g.fill();g.strokeStyle='rgba(16,18,30,.35)';g.lineWidth=3;for(let i=0;i<10;i++){g.beginPath();g.moveTo(-222,-92+i*20);g.lineTo(-166,-90+i*19.6);g.stroke()}
  const skin='#deb59c',line='rgba(120,62,46,.75)';
  const fing=(bx,by,a,l1,l2,l3,w,cr)=>{const a1=a+cr*.35,a2=a1+cr*.8,a3=a2+cr*.6,p=[[bx,by]];for(const[an,l]of[[a1,l1],[a2,l2],[a3,l3]]){const q=p[p.length-1];p.push([q[0]+Math.cos(an)*l,q[1]+Math.sin(an)*l])}
    const st=(cl,dw)=>{g.strokeStyle=cl;for(let i=0;i<3;i++){g.lineWidth=(w-i*3.4)+dw;g.beginPath();g.moveTo(...p[i]);g.lineTo(...p[i+1]);g.stroke()}};
    st(line,5);st(skin,0);g.save();g.globalAlpha=.4;g.strokeStyle='#f4d6c2';g.lineWidth=w*.24;g.beginPath();g.moveTo(p[0][0],p[0][1]-w*.2);for(let i=1;i<4;i++)g.lineTo(p[i][0],p[i][1]-w*.2);g.stroke();g.restore();
    g.strokeStyle='rgba(140,78,60,.6)';g.lineWidth=3;for(const i of[1,2])for(const o of[-4,4]){const q=p[i],n=[-Math.sin(a2),Math.cos(a2)];g.beginPath();g.moveTo(q[0]+o-n[0]*w*.24,q[1]-n[1]*w*.24);g.lineTo(q[0]+o+n[0]*w*.24,q[1]+n[1]*w*.24);g.stroke()}
    const e=p[3];g.save();g.translate(e[0],e[1]);g.rotate(a3);g.fillStyle='#ecc9b8';g.strokeStyle='rgba(140,78,60,.6)';g.lineWidth=2;g.beginPath();g.roundRect(-9,-w*.3,20,w*.56,8);g.fill();g.stroke();g.restore()};
  const j=n=>.018*Math.sin(t*9+n*2);
  fing(-70,66,.66+j(9),66,52,34,38,-.35-.3*curl);                                                     /* pouce */
  /* dos de la main */
  g.fillStyle=skin;g.strokeStyle=line;g.lineWidth=5;g.beginPath();g.moveTo(-176,-74);g.bezierCurveTo(-110,-90,-50,-92,20,-82);g.bezierCurveTo(44,-40,44,30,20,72);g.bezierCurveTo(-40,96,-110,86,-176,70);g.closePath();g.stroke();g.fill();
  fing(6,58,.13+j(4),58,38,30,30,.25+curl);fing(20,24,.04+j(3),74,48,34,34,.18+curl);fing(22,-16,-.03+j(2),82,52,36,35,.14+curl*.95);fing(10,-56,-.12+j(1),74,46,34,34,.1+curl*.9);
  g.strokeStyle='rgba(150,86,66,.35)';g.lineWidth=6;for(const y of[-52,-15,22,54]){g.beginPath();g.moveTo(-120,y*.55);g.lineTo(-6,y);g.stroke();g.strokeStyle='rgba(255,226,206,.25)';g.beginPath();g.moveTo(-90,y*.6-8);g.lineTo(0,y-8);g.stroke();g.strokeStyle='rgba(150,86,66,.35)'}
  g.restore();
}

/* =====================================================================
   OBJETS : combiné qui pend, réveil, répondeur
   ===================================================================== */
function handset(g,P){
  const{ang=0,x=560,y0=-60,len=900,buzz=0,t=0,s=1}=P;
  g.save();g.translate(x,y0);g.rotate(ang);
  /* cordon spiralé */
  const n=30,L=len;g.lineCap='round';
  for(const[cl,w,dx]of[['#0d0e12',13,0],['#3a3d47',9,0],['rgba(190,196,214,.5)',2.5,-3]]){g.strokeStyle=cl;g.lineWidth=w;g.beginPath();for(let i=0;i<=n*12;i++){const u=i/(n*12),a=u*n*TAU,st=1-.35*Math.sin(u*Math.PI),X=dx+Math.sin(a)*24*st,Y=u*L+Math.cos(a)*8;i?g.lineTo(X,Y):g.moveTo(X,Y)}g.stroke()}
  g.translate(Math.sin(t*170)*buzz*4,L);g.rotate(-ang*.6+Math.cos(t*150)*buzz*.012);g.scale(s,s);
  const q=g.createLinearGradient(-90,0,90,0);q.addColorStop(0,'#1c1e25');q.addColorStop(.3,'#565b6a');q.addColorStop(.55,'#3b3f4b');q.addColorStop(1,'#14151b');
  g.fillStyle=q;g.beginPath();g.moveTo(-44,0);g.bezierCurveTo(-96,6,-108,40,-100,92);g.bezierCurveTo(-96,126,-60,134,-46,160);g.bezierCurveTo(-30,250,-30,330,-46,424);g.bezierCurveTo(-60,450,-98,460,-102,496);g.bezierCurveTo(-108,548,-90,580,-40,586);g.lineTo(38,586);g.bezierCurveTo(60,580,66,560,64,520);g.bezierCurveTo(50,380,50,200,64,66);g.bezierCurveTo(66,24,58,4,36,0);g.closePath();g.fill();
  g.strokeStyle='rgba(210,218,240,.35)';g.lineWidth=4;g.beginPath();g.moveTo(40,14);g.bezierCurveTo(56,60,42,200,42,293);g.bezierCurveTo(42,390,56,520,42,570);g.stroke();
  g.fillStyle='#07080a';for(const cy of[62,526])for(let i=0;i<9;i++){const a=i/8*TAU,r=i===8?0:17;g.beginPath();g.arc(-74+Math.cos(a)*r*.5,cy+Math.sin(a)*r,4,0,TAU);g.fill()}
  g.restore();
}
const SEG={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'};
function digit(g,x,y,w,h,ch,col1,ghost){
  const t=w*.17,m=h/2,S={a:[[t*.7,0],[w-t*.7,0],[w-t*1.5,t],[t*1.5,t]],g:[[t*.8,m],[t*1.5,m-t/2],[w-t*1.5,m-t/2],[w-t*.8,m],[w-t*1.5,m+t/2],[t*1.5,m+t/2]],d:[[t*1.5,h-t],[w-t*1.5,h-t],[w-t*.7,h],[t*.7,h]],
    f:[[0,t*.6],[t,t*1.5],[t,m-t*.7],[0,m-t*.15]],b:[[w,t*.6],[w-t,t*1.5],[w-t,m-t*.7],[w,m-t*.15]],e:[[0,m+t*.15],[t,m+t*.7],[t,h-t*1.5],[0,h-t*.6]],c:[[w,m+t*.15],[w-t,m+t*.7],[w-t,h-t*1.5],[w,h-t*.6]]};
  for(const k in S){g.fillStyle=(SEG[ch]||'').includes(k)?col1:ghost;g.beginPath();S[k].forEach((p,i)=>i?g.lineTo(x+p[0]+(h-p[1])*.06,y+p[1]):g.moveTo(x+p[0]+(h-p[1])*.06,y+p[1]));g.fill()}
}
/* réveil en gros plan. a : intensité des chiffres */
function clockFace(g,txt,{a=1,lamp=1,y=780}={}){
  g.fillStyle='#050507';g.fillRect(-200,-200,1500,2400);
  const wl=g.createLinearGradient(0,0,0,1200);wl.addColorStop(0,rgb(16+20*lamp,15+15*lamp,20+10*lamp));wl.addColorStop(1,rgb(26+66*lamp,22+44*lamp,24+28*lamp));g.fillStyle=wl;g.fillRect(-200,-200,1500,1420);
  g.save();g.globalCompositeOperation='lighter';soft(g,-260,700,1150,255,160,80,.36*lamp);g.restore();
  /* table, avec le reflet rouge */
  const tb=g.createLinearGradient(0,1180,0,1950);tb.addColorStop(0,rgb(34+70*lamp,22+38*lamp,16+20*lamp));tb.addColorStop(1,'#0b0706');g.fillStyle=tb;g.fillRect(-200,1180,1500,800);
  g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=3;for(let i=0;i<9;i++){g.beginPath();g.moveTo(-200,1210+i*i*9);g.bezierCurveTo(300,1200+i*i*10,700,1226+i*i*9,1300,1206+i*i*10);g.stroke()}
  g.save();g.globalCompositeOperation='lighter';g.translate(540,1230);g.scale(1,.42);soft(g,0,0,560,255,30,20,.5*a);g.restore();
  /* boîtier */
  g.fillStyle='rgba(0,0,0,.6)';g.beginPath();g.ellipse(540,1212,470,34,0,0,TAU);g.fill();
  const bx=g.createLinearGradient(0,y-60,0,1210);bx.addColorStop(0,rgb(60+60*lamp,54+40*lamp,54+22*lamp));bx.addColorStop(.06,'#2a282d');bx.addColorStop(1,'#121115');g.fillStyle=bx;g.beginPath();g.roundRect(80,y-60,920,1210-y+60,46);g.fill();
  g.fillStyle='#0d0406';g.beginPath();g.roundRect(124,y-14,832,1160-y,24);g.fill();
  const on=rgb(255,52,38,.96*a),gh='rgba(255,40,30,.045)',[A,B,,C2,D]=txt,h=270,w=150,yy=y+52;
  g.save();g.globalCompositeOperation='lighter';soft(g,540,yy+h/2,620,255,24,14,.34*a);g.restore();
  digit(g,166,yy,w,h,A,on,gh);digit(g,352,yy,w,h,B,on,gh);digit(g,584,yy,w,h,C2,on,gh);digit(g,770,yy,w,h,D,on,gh);
  g.fillStyle=on;for(const q of[.3,.7]){g.beginPath();g.arc(549+(1-q)*8,yy+h*q,14,0,TAU);g.fill()}
  g.fillStyle='rgba(255,255,255,.035)';g.beginPath();g.moveTo(124,y-14);g.lineTo(620,y-14);g.lineTo(330,1146);g.lineTo(124,1146);g.fill();
}
/* répondeur en gros plan : cassette qui tourne, compteur, voyant */
function machine(g,{t=0,led=0,count='1',lamp=1,reel=0}={}){
  g.fillStyle='#060608';g.fillRect(-200,-200,1500,2400);
  const wl=g.createLinearGradient(0,0,0,900);wl.addColorStop(0,'#0d0d12');wl.addColorStop(1,rgb(22+60*lamp,19+40*lamp,22+24*lamp));g.fillStyle=wl;g.fillRect(-200,-200,1500,1300);
  g.save();g.globalCompositeOperation='lighter';soft(g,-200,480,1100,255,164,84,.42*lamp);g.restore();
  const tb=g.createLinearGradient(0,1260,0,1950);tb.addColorStop(0,rgb(40+74*lamp,26+40*lamp,18+20*lamp));tb.addColorStop(1,'#0b0706');g.fillStyle=tb;g.fillRect(-200,1080,1500,900);
  g.fillStyle='rgba(0,0,0,.55)';g.beginPath();g.ellipse(540,1330,560,46,0,0,TAU);g.fill();
  /* dessus puis face avant */
  const tp=g.createLinearGradient(0,620,0,860);tp.addColorStop(0,rgb(40+26*lamp,40+18*lamp,46+8*lamp));tp.addColorStop(1,rgb(56+70*lamp,54+46*lamp,58+24*lamp));g.fillStyle=tp;g.beginPath();g.moveTo(150,640);g.lineTo(930,640);g.lineTo(1030,860);g.lineTo(50,860);g.fill();
  const fr=g.createLinearGradient(50,0,1030,0);fr.addColorStop(0,rgb(50+70*lamp,48+42*lamp,50+20*lamp));fr.addColorStop(.5,rgb(34+22*lamp,34+14*lamp,40+6*lamp));fr.addColorStop(1,'#1b1b21');g.fillStyle=fr;g.beginPath();g.roundRect(50,858,980,460,[4,4,30,30]);g.fill();g.fillStyle=`rgba(255,220,170,${.25*lamp})`;g.fillRect(50,858,980,4);
  /* cassette, sur le dessus */
  g.save();g.transform(1,0,-.0,.62,0,0);g.fillStyle='#0c0c10';g.beginPath();g.roundRect(230,1070,620,270,20);g.fill();g.fillStyle='#1d1814';g.beginPath();g.roundRect(262,1096,556,216,14);g.fill();g.fillStyle='#cfc3a4';g.globalAlpha=.25+.5*lamp;g.fillRect(300,1112,480,60);g.globalAlpha=1;
  for(const[cx,r]of[[410,64],[670,46]]){g.fillStyle='#2b1a12';g.beginPath();g.arc(cx,1236,r,0,TAU);g.fill();g.fillStyle='#d8d0bd';g.globalAlpha=.35+.45*lamp;g.beginPath();g.arc(cx,1236,26,0,TAU);g.fill();g.globalAlpha=1;g.strokeStyle='#120d0a';g.lineWidth=8;for(let i=0;i<3;i++){const a=reel+i*TAU/3;g.beginPath();g.moveTo(cx+Math.cos(a)*8,1236+Math.sin(a)*8);g.lineTo(cx+Math.cos(a)*24,1236+Math.sin(a)*24);g.stroke()}}
  g.restore();
  /* haut-parleur, afficheur, touches, voyant */
  for(let i=0;i<13;i++)for(let j=0;j<11;j++){g.fillStyle='#07070a';g.beginPath();g.arc(118+i*25,920+j*32,7,0,TAU);g.fill()}
  g.fillStyle='#07120c';g.beginPath();g.roundRect(500,918,170,150,12);g.fill();digit(g,548,944,64,98,count,'rgba(120,255,165,.95)','rgba(120,255,160,.05)');g.save();g.globalCompositeOperation='lighter';soft(g,584,994,170,80,255,140,.16);g.restore();
  for(let i=0;i<4;i++){g.fillStyle='#0b0b0f';g.beginPath();g.roundRect(496+i*122,1140,104,72,12);g.fill();g.fillStyle=rgb(70+50*lamp,68+34*lamp,72+16*lamp);g.beginPath();g.roundRect(500+i*122,1136,96,62,10);g.fill()}
  const lx=850,ly=992;g.fillStyle='#1a0606';g.beginPath();g.arc(lx,ly,30,0,TAU);g.fill();g.fillStyle=rgb(70+185*led,14+60*led,12+44*led);g.beginPath();g.arc(lx,ly,22,0,TAU);g.fill();
  if(led>0){g.save();g.globalCompositeOperation='lighter';soft(g,lx,ly,760,255,24,14,.62*led);soft(g,lx,ly,150,255,90,70,.8*led);g.fillStyle=rgb(255,220,200,.9*led);g.beginPath();g.arc(lx-5,ly-6,8,0,TAU);g.fill();g.restore()}
}

/* =====================================================================
   LÉA, DE PROFIL (mêmes pistes que leaPose dans engine.js, dessin refait)
   ===================================================================== */
function limb(g,x0,y0,x1,y1,w0,w1){const a=Math.atan2(y1-y0,x1-x0)+Math.PI/2,c=Math.cos(a),s=Math.sin(a);g.beginPath();g.moveTo(x0+c*w0,y0+s*w0);g.lineTo(x1+c*w1,y1+s*w1);g.arc(x1,y1,w1,a,a+Math.PI,true);g.lineTo(x0-c*w0,y0-s*w0);g.arc(x0,y0,w0,a+Math.PI,a,true);g.fill()}
function leaP(g,S){
  const{x,fx,amp,ph,hop,bob,br,lean,head,pony}=S,hip=-172+bob;
  g.save();g.translate(x,FL-hop);g.scale(fx,1);
  const leg=(p,cl,sh)=>{const th=.44*amp*Math.sin(p)+.02,kb=.75*amp*Math.max(0,Math.cos(p))+.03,kx=Math.sin(th)*86,ky=hip+Math.cos(th)*86,ax=kx+Math.sin(th-kb)*80,ay=ky+Math.cos(th-kb)*80;
    g.fillStyle=cl;limb(g,0,hip,kx,ky,19,13);limb(g,kx,ky,ax,ay-6,13,9);
    g.save();g.translate(ax,ay-2);g.rotate(-(th-kb)*.5);g.fillStyle=sh;g.beginPath();g.moveTo(-12,-12);g.lineTo(9,-12);g.quadraticCurveTo(14,-2,30,0);g.quadraticCurveTo(36,4,35,9);g.lineTo(-13,9);g.closePath();g.fill();g.fillStyle='#d9d5cc';g.fillRect(-13,6,48,4.5);g.restore()};
  const sx=-1,sy=hip-122;
  const arm=(sh,el,cl,cl2)=>{const ex=sx+Math.sin(sh)*66,ey=sy+Math.cos(sh)*66,hx=ex+Math.sin(sh+el)*58,hy=ey+Math.cos(sh+el)*58;
    g.fillStyle=cl;limb(g,sx,sy,ex,ey,15,11.5);limb(g,ex,ey,hx,hy,11.5,8.5);g.fillStyle=cl2;limb(g,hx-Math.sin(sh+el)*5,hy-Math.cos(sh+el)*5,hx,hy,9.5,9.5);
    g.save();g.translate(hx,hy);g.rotate(Math.PI/2-(sh+el));g.fillStyle='#dcb69c';g.beginPath();g.ellipse(9,0,11,7.5,0,0,TAU);g.fill();limb(g,14,-3,24,-4,3.6,2.6);limb(g,15,1,25,2,3.6,2.6);limb(g,13,4,22,7,3.4,2.4);limb(g,5,-5,12,-12,3.2,2.4);g.restore()};
  leg(ph+Math.PI,'#2c3550','#6d6a68');
  g.save();g.translate(0,hip);g.rotate(lean);g.scale(1,br);g.translate(0,-hip);
  arm(S.sh2,S.el2,'#454b61','#3b4055');
  g.restore();leg(ph,'#3c4766','#8b8783');g.save();g.translate(0,hip);g.rotate(lean);g.scale(1,br);g.translate(0,-hip);
  /* sweat */
  g.fillStyle='#59607a';g.beginPath();g.moveTo(-26,hip+16);g.bezierCurveTo(-36,hip-40,-34,hip-90,-24,hip-126);g.bezierCurveTo(-16,hip-146,6,hip-150,16,hip-140);g.bezierCurveTo(32,hip-122,33,hip-80,28,hip-42);g.bezierCurveTo(26,hip-16,27,hip,25,hip+16);g.closePath();g.fill();
  g.fillStyle='#474d64';g.fillRect(-27,hip+8,53,11);g.strokeStyle='rgba(20,22,36,.35)';g.lineWidth=3;g.beginPath();g.moveTo(4,hip-20);g.quadraticCurveTo(14,hip-40,27,hip-44);g.moveTo(-28,hip-34);g.quadraticCurveTo(-14,hip-26,-6,hip-12);g.stroke();
  /* cou, tête */
  g.save();g.translate(0,hip-138);g.rotate(head);
  g.fillStyle='#c79e86';g.beginPath();g.moveTo(-10,8);g.lineTo(-9,-22);g.lineTo(13,-18);g.lineTo(12,8);g.fill();
  /* queue de cheval */
  {const a=pony,px=-27,py=-58,ex=px-Math.sin(a)*78,ey=py+Math.cos(a)*78,mx=px-Math.sin(a+.55)*46,my=py+Math.cos(a+.55)*30;g.fillStyle='#2f1e15';g.beginPath();g.moveTo(px+4,py-8);g.quadraticCurveTo(mx-9,my-10,ex-2,ey+4);g.quadraticCurveTo(mx+13,my+12,px+8,py+10);g.fill()}
  g.fillStyle='#dcb69c';g.beginPath();g.moveTo(-6,-14);g.bezierCurveTo(4,-12,16,-13,22,-18);g.quadraticCurveTo(27,-21,25,-27);g.lineTo(28,-30);g.lineTo(26.5,-33);g.lineTo(28.5,-36);g.lineTo(27,-40);g.lineTo(34.5,-44);g.quadraticCurveTo(31,-52,28,-58);g.bezierCurveTo(28,-72,24,-88,4,-90);g.bezierCurveTo(-20,-88,-26,-60,-22,-40);g.closePath();g.fill();
  g.fillStyle='#17100e';g.beginPath();g.ellipse(22.5,-54,2.3,3.4+(S.wide||0),0,0,TAU);g.fill();g.strokeStyle='#33211a';g.lineWidth=2.6;g.beginPath();g.moveTo(17,-64-(S.wide||0));g.quadraticCurveTo(23,-67-(S.wide||0),28,-63);g.stroke();g.strokeStyle='rgba(140,60,54,.8)';g.lineWidth=2.2;g.beginPath();g.moveTo(19,-32);g.lineTo(26,-33);g.stroke();
  g.fillStyle='#3a261c';g.beginPath();g.moveTo(27,-72);g.bezierCurveTo(24,-96,-4,-102,-20,-90);g.bezierCurveTo(-36,-78,-36,-52,-26,-34);g.bezierCurveTo(-20,-26,-12,-26,-8,-36);g.bezierCurveTo(-4,-44,4,-46,6,-56);g.bezierCurveTo(10,-70,18,-76,27,-72);g.fill();
  g.fillStyle='#cfa38b';g.beginPath();g.ellipse(-2,-46,4.5,7,.1,0,TAU);g.fill();g.fillStyle='#33211a';g.beginPath();g.moveTo(6,-70);g.quadraticCurveTo(9,-46,6,-22);g.quadraticCurveTo(3,-46,1,-66);g.fill();
  g.strokeStyle='rgba(120,82,58,.5)';g.lineWidth=1.4;for(let i=0;i<9;i++){g.beginPath();g.moveTo(20-i*4,-86+i*.6-(i<4?i*2:8-i));g.quadraticCurveTo(-10-i*1.2,-84+i*5,-27,-60+i*2);g.stroke()}
  g.restore();
  /* capuche, derrière la nuque */
  g.fillStyle='#4d536b';g.beginPath();g.moveTo(14,hip-142);g.bezierCurveTo(0,hip-134,-14,hip-140,-20,hip-154);g.bezierCurveTo(-44,hip-146,-46,hip-112,-30,hip-104);g.bezierCurveTo(-10,hip-104,12,hip-120,18,hip-134);g.closePath();g.fill();
  arm(S.sh1,S.el1,'#626a86','#4d536b');
  g.restore();g.restore();
}
/* plan large, de profil : décor de engine.js, nouvelle porte, Léa refaite, vraies ombres portées
   st : {t, C, lamp, flash, under, feet, led, clock, count, S (pose)|null, thing:{x,y,u,...}|null, handsetAng, portrait 0..1} */
function doorSide(g,sk=0){
  g.save();g.translate(sk,0);g.fillStyle='#9d9485';g.fillRect(740,FL-450,200,450);g.fillStyle='#857d6f';g.fillRect(750,FL-440,180,440);g.fillStyle='#6e5240';g.fillRect(760,FL-430,160,428);
  for(const[x,y,w,h]of[[774,FL-412,60,178],[846,FL-412,60,178],[774,FL-150,60,122],[846,FL-150,60,122]]){g.fillStyle='#3c2b20';g.fillRect(x,y,w,h);g.fillStyle='#7f5f4a';g.fillRect(x+7,y+7,w-14,h-14);g.fillStyle='#94715a';g.fillRect(x+7,y+7,w-14,2)}
  g.fillStyle='#caa468';g.fillRect(768,FL-226,12,56);g.beginPath();g.roundRect(766,FL-212,42,7,3);g.fill();g.beginPath();g.arc(840,FL-318,4.5,0,TAU);g.fill();g.restore();
}
function wide(st){
  const c=F.ctx(),{t,C,lamp=1,flash=0,under=1,feet=null,S=null}=st,k=kk();
  const put2=(id,blur,fn)=>layer(id,blur,g=>{g.translate(W/2,H/2);g.scale(C.s,C.s);g.translate(-C.x,-C.y);fn(g)});
  F.setCam(c,C);F.drawRoom(C);F.drawStairs();
  F.setCam(c,C);
  /* le portrait : après la boucle, il a changé */
  {const pr=st.portrait||0;c.fillStyle='#23262f';c.fillRect(-316,-266,142,182);c.fillStyle='#4a4650';c.beginPath();c.ellipse(-245,-186,27,35,0,0,TAU);c.fill();c.beginPath();c.moveTo(-300,-84);c.bezierCurveTo(-296,-140,-262,-150,-245,-150);c.bezierCurveTo(-228,-150,-194,-140,-190,-84);c.fill();c.fillStyle='#2b2422';c.beginPath();c.moveTo(-275,-150);c.bezierCurveTo(-286,-236,-204,-236,-215,-150-0);c.bezierCurveTo(-216,-196,-232,-206,-245,-206);c.bezierCurveTo(-258,-206,-274,-196,-275,-150);c.fill();
    if(pr>0){c.fillStyle=`rgba(14,14,18,${pr})`;c.beginPath();c.ellipse(-245,-186,29,38,0,0,TAU);c.fill();c.fillStyle=`rgba(235,236,220,${pr})`;for(const e of[-9,10]){c.beginPath();c.arc(-245+e,-190,2.6,0,TAU);c.fill()}}}
  doorSide(c,st.shake||0);F.drawTable(false);
  /* combiné décroché, au bout de son fil */
  {const a=st.handsetAng||0,ex=-160+Math.sin(a)*100,ey=FL-62;c.strokeStyle='#2a2c33';c.lineWidth=3;c.beginPath();for(let i=0;i<=40;i++){const u=i/40,x=mix(-172,ex,u)+Math.sin(u*70)*4,y=mix(FL-186,ey-24,u)-Math.sin(u*Math.PI)*6;i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();c.save();c.translate(ex,ey);c.rotate(-a);c.fillStyle='#454955';c.beginPath();c.roundRect(-7,-30,12,60,5);c.fill();c.beginPath();c.roundRect(-14,-30,19,17,5);c.fill();c.beginPath();c.roundRect(-14,14,19,17,5);c.fill();c.restore()}
  if(st.thing){const q=st.thing;thing(c,q.x,q.y,q.u,{...q,t})}
  if(S){
    /* ombre portée : sur le sol, elle fuit la lampe */
    if(lamp>.05){const dx=S.x+340,sk=clamp(dx/300,-2.4,2.4);const sh=layer('sh',0,g=>{g.setTransform(k,0,0,k,0,0);g.translate(W/2,H/2);g.scale(C.s,C.s);g.translate(-C.x,-C.y);g.translate(S.x,FL);g.transform(1,0,-sk,-.22,0,0);g.translate(-S.x,-FL);leaP(g,S);g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#000';g.fillRect(0,0,g.canvas.width,g.canvas.height)});
      const b=canvasOf('shb',sh.width/3,sh.height/3);if(HASF)b.g.filter=`blur(${(3*C.s*k).toFixed(1)}px)`;b.g.drawImage(sh,0,0,b.width,b.height);if(HASF)b.g.filter='none';put(b,'source-over',.62*lamp);F.setCam(c,C)}
    c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(S.x+4,FL+5,38,6,0,0,TAU);c.fill();
  }
  /* carte de lumière */
  const lightW=(g,win)=>{g.fillStyle=rgb(22+80*flash,26+95*flash,42+140*flash);g.fillRect(-4000,-4000,9000,9000);g.globalCompositeOperation='lighter';
    if(lamp>0){soft(g,-340,FL-255,1500,255,176,104,.75*lamp);soft(g,-340,FL-260,620,255,190,120,.6*lamp)}
    if(under>0){soft(g,840,FL+10,520,255,184,112,.62*under);soft(g,790,FL-80,760,190,130,84,.32*under)}
    if(flash>0)soft(g,370,-200,2600,190,205,255,flash);
    if(win){g.fillStyle=rgb(80+170*flash,100+155*flash,142+113*flash);g.fillRect(230,-390,280,360)}else{soft(g,370,-150,420,70,90,140,.5)}};
  const L=put2('lm',0,g=>lightW(g,true));
  c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='multiply';c.drawImage(L,0,0,c.canvas.width,c.canvas.height);c.globalCompositeOperation='source-over';
  if(S){const cam=g=>{g.translate(W/2,H/2);g.scale(C.s,C.s);g.translate(-C.x,-C.y)};put(lit('leaW',g=>{cam(g);leaP(g,S)},g=>{cam(g);lightW(g,false)}))}
  /* ce qui émet */
  F.setCam(c,C);F.emissive(C,{t,led:st.led,clock:st.clock,count:st.count||'1',lamp:0,flash,under:0,eyes:null});
  c.save();c.globalCompositeOperation='lighter';
  if(lamp>0){soft(c,-340,FL-285,560,255,168,84,.34*lamp);const q=c.createLinearGradient(0,FL-330,0,FL-252);q.addColorStop(0,rgb(150,92,44,lamp));q.addColorStop(1,rgb(255,206,140,lamp));c.fillStyle=q;c.beginPath();c.moveTo(-392,FL-252);c.lineTo(-288,FL-252);c.lineTo(-310,FL-330);c.lineTo(-370,FL-330);c.fill();
    for(let i=0;i<40;i++){const[a,b,d,e]=STR[i],mx=-340+(a-.5)*900+drift(t*.35,i)*34,my=FL-250+(b-.5)*620+drift(t*.28,i+50)*30,q2=lamp*.5*clamp(1-Math.hypot(mx+340,my-FL+255)/560);if(q2>.02){c.fillStyle=rgb(255,220,170,q2*d);c.beginPath();c.arc(mx,my,.8+1.4*e,0,TAU);c.fill()}}}
  c.globalCompositeOperation='source-over';
  if(under>0){c.globalCompositeOperation='lighter';soft(c,840,FL,200,255,184,110,.4*under);c.fillStyle=rgb(255,222,170,under);c.fillRect(763,FL-4,154,4);
    const q=c.createLinearGradient(0,FL,0,FL+170);q.addColorStop(0,rgb(255,190,120,.42*under));q.addColorStop(1,'rgba(255,190,120,0)');c.fillStyle=q;c.beginPath();c.moveTo(763,FL);c.lineTo(917,FL);c.lineTo(980,FL+170);c.lineTo(700,FL+170);c.fill();c.globalCompositeOperation='source-over';
    if(feet&&feet.a>0)for(const fx of[798,852]){const X=fx+feet.dx*.26,q=c.createLinearGradient(0,FL-4,0,FL+150);q.addColorStop(0,`rgba(8,4,3,${.95*feet.a})`);q.addColorStop(1,'rgba(8,4,3,0)');c.fillStyle=q;c.beginPath();c.moveTo(X,FL-5);c.lineTo(X+22,FL-5);c.lineTo(840+(X+22-840)*1.75,FL+150);c.lineTo(840+(X-840)*1.75,FL+150);c.fill()}}
  c.restore();
  /* fauteuil, au premier plan */
  F.setCam(c,C,1.3);c.save();c.globalAlpha=1;F.drawFore();c.restore();
}

/* la main de la chose : elle entre par la droite et se pose sur le cou. u : 0 (hors champ) .. 1 */
function fingers(g,u,t){
  const sx=mix(620,0,smooth(0,.55,u)),tr=(k,a)=>Math.sin(t*7+k*1.9)*a;
  const seg=(pts,o)=>{for(let i=0;i<pts.length-1;i++)limb(g,pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1],pts[i][2]+o,pts[i+1][2]+o)};
  const curl=smooth(.35,1,u),F5=[];
  for(let i=0;i<4;i++){const by=1262+i*40,bx=900+Math.abs(i-1.2)*13,kx=bx-128-i*-6,ky=by-46+i*7+tr(i,3),mx=kx-104+i*10,my=ky+mix(-26,34,curl)+tr(i+3,4),tx=mx-62+i*8+26*curl,ty=my+mix(10,74,curl)+tr(i+5,5);
    F5.push([[bx+sx,by,20],[kx+sx,ky,17],[mx+sx,my,13],[tx+sx,ty,7],[tx-6+sx,ty+30,1.5]])}
  const arm=[[1240+sx,1500,40],[1040+sx,1372,33],[935+sx,1322,62]],thumb=[[960+sx,1390,22],[850+sx,1432+tr(9,3),17],[770+sx,1420+tr(8,4),11],[738+sx,1398,2]];
  const rim='rgb(98,66,48)',ink='#0c090b';
  for(const[c,o]of[[rim,2.6],[ink,0]]){g.fillStyle=c;seg(thumb,o);seg(arm,o)}
  for(let i=3;i>=0;i--)for(const[c,o]of[[rim,2.4],[ink,0]]){g.fillStyle=c;seg(F5[i],o);if(o===0){g.fillStyle='rgba(120,84,64,.16)';for(const k of[1,2]){g.beginPath();g.ellipse(F5[i][k][0],F5[i][k][1]-5,F5[i][k][2]*.7,F5[i][k][2]*.4,-.3,0,TAU);g.fill()}}}
}

window.K={TAU,mix,smooth,rgb,drift,layer,put,glow,soft,black,lit,film,canvasOf,proj,shade,drawRoomP,face,paintFace,eye,LAMP,kk,STR,thing,hall,judas,deadEye,DR,doorFront,hand,handset,digit,clockFace,machine,leaP,limb,fingers,wide};
})();
