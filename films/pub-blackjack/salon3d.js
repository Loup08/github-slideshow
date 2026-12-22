/* Salon privé en 3D : une salle de casino qu'on visite de jeu en jeu.
   Visite guidée : glisser vite à gauche ou à droite (ou ‹ ›, ou les flèches du clavier) pour passer d'un jeu à l'autre,
   faire glisser pour regarder autour, toucher un jeu pour y jouer. Rendu avec three.js (three.min.js, r128, fichier local),
   seulement tant que la salle est à l'écran. Aucune donnée n'est lue ni écrite ici : casino.js garde la main sur les jeux. */
(()=>{'use strict';
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,p)=>a+(b-a)*p;
const io3=x=>x<.5?4*x*x*x:1-(-2*x+2)**3/2,o3=x=>1-(1-x)**3;
const C={gold:'#e5bd55',cream:'#fbf7ee',navy:'#1c2340',red:'#b3182d',ink:'#22161a'};
const CHIPS=['#c62828','#1f5fbf','#178a4c','#1b1b1b','#6b2a9a'];

// ---------- dessin 2D (cartes, jetons, symboles), partagé par les textures
const rr=(c,x,y,w,h,r)=>{c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()};
function suit(c,t,x,y,s,col){c.save();c.translate(x,y);c.scale(s/100,s/100);c.fillStyle=col;c.beginPath();
  if(t==='h'||t==='s'){c.save();if(t==='s')c.rotate(Math.PI);c.moveTo(0,38);c.bezierCurveTo(-60,-5,-48,-58,-2,-32);c.lineTo(0,-30);c.lineTo(2,-32);c.bezierCurveTo(48,-58,60,-5,0,38);c.fill();c.restore();
    if(t==='s'){c.beginPath();c.moveTo(0,8);c.quadraticCurveTo(-4,40,-20,50);c.lineTo(20,50);c.quadraticCurveTo(4,40,0,8);c.fill()}}
  else if(t==='d'){c.moveTo(0,-48);c.quadraticCurveTo(18,-16,36,0);c.quadraticCurveTo(18,16,0,48);c.quadraticCurveTo(-18,16,-36,0);c.quadraticCurveTo(-18,-16,0,-48);c.fill()}
  else{for(const[cx,cy]of[[0,-22],[-22,8],[22,8]]){c.moveTo(cx+20,cy);c.arc(cx,cy,20,0,TAU)}c.fill();c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-4,36,-18,46);c.lineTo(18,46);c.quadraticCurveTo(4,36,0,0);c.fill()}
  c.restore()}
function card(c,x,y,w,rank,st,rot=0){const h=w*1.4,col=st==='h'||st==='d'?C.red:C.navy;c.save();c.translate(x,y);c.rotate(rot);c.translate(-w/2,-h/2);
  c.shadowColor='#0006';c.shadowBlur=w*.08;c.shadowOffsetY=w*.03;rr(c,0,0,w,h,w*.09);c.fillStyle=C.cream;c.fill();c.shadowColor='transparent';
  c.fillStyle=col;c.textAlign='center';c.textBaseline='alphabetic';c.font=`700 ${w*.24}px Cinzel, Georgia, serif`;c.fillText(rank,w*.17,w*.28);suit(c,st,w*.17,w*.42,w*.15,col);
  if(rank==='A'||!+rank)suit(c,st,w/2,h/2+w*.04,w*.42,col);else{const n=+rank,cols=n>3?2:1,rows=Math.ceil(n/cols);for(let i=0;i<n;i++)suit(c,st,w*(cols===1?.5:i%2?.66:.36),h*(.25+(rows>1?Math.floor(i/cols)/(rows-1):.25)*.5),w*.17,col)}
  if(/^[RDV]$/.test(rank)){c.fillStyle=C.cream;c.fillRect(w*.3,h*.36,w*.4,w*.42);c.fillStyle=col;c.font=`700 ${w*.36}px Cinzel, Georgia, serif`;c.fillText(rank,w/2,h*.36+w*.36)}
  c.restore()}
function back(c,x,y,w,rot=0){const h=w*1.4;c.save();c.translate(x,y);c.rotate(rot);c.translate(-w/2,-h/2);c.shadowColor='#0006';c.shadowBlur=w*.08;rr(c,0,0,w,h,w*.09);c.fillStyle='#6b1a2a';c.fill();c.shadowColor='transparent';
  c.strokeStyle=C.gold;c.lineWidth=w*.03;rr(c,w*.08,w*.08,w*.84,h-w*.16,w*.05);c.stroke();c.beginPath();c.arc(w/2,h/2,w*.18,0,TAU);c.stroke();c.restore()}
function chip(c,x,y,r,col,n=1){for(let i=n-1;i>=0;i--){const yy=y-i*r*.18;c.beginPath();c.ellipse(x,yy,r,r*.55,0,0,TAU);c.fillStyle=col;c.fill();c.strokeStyle=C.cream;c.lineWidth=r*.12;c.setLineDash([r*.3,r*.3]);c.stroke();c.setLineDash([]);}
  c.beginPath();c.ellipse(x,y-(n-1)*r*.18,r*.6,r*.33,0,0,TAU);c.strokeStyle=C.gold;c.lineWidth=r*.07;c.stroke()}
function sym(c,k,x,y,s){c.save();c.translate(x,y);c.scale(s/100,s/100);const ball=(bx,by,r,col)=>{c.beginPath();c.arc(bx,by,r,0,TAU);c.fillStyle=col;c.fill();c.beginPath();c.arc(bx-r*.35,by-r*.35,r*.3,0,TAU);c.fillStyle='#ffffff70';c.fill()};
  if(k===0){c.strokeStyle='#2f8a3a';c.lineWidth=6;c.beginPath();c.moveTo(-18,12);c.quadraticCurveTo(-5,-30,12,-38);c.moveTo(20,16);c.quadraticCurveTo(18,-20,12,-38);c.stroke();ball(-20,20,22,'#d21c2c');ball(22,24,22,'#d21c2c')}
  else if(k===1){c.beginPath();c.ellipse(0,0,40,28,-.3,0,TAU);c.fillStyle='#f5d62a';c.fill()}
  else if(k===2){ball(0,4,36,'#f08a1c')}
  else if(k===3){for(const[gx,gy]of[[-18,-18],[0,-18],[18,-18],[-9,0],[9,0],[0,18],[-18,0],[18,0],[0,34]])ball(gx,gy,11,'#6b2a9a')}
  else if(k===4){c.fillStyle='#e0b440';c.beginPath();c.moveTo(-34,26);c.quadraticCurveTo(-30,-36,0,-38);c.quadraticCurveTo(30,-36,34,26);c.closePath();c.fill();ball(0,32,8,'#a37a1c')}
  else if(k===5){c.beginPath();for(let i=0;i<10;i++){const r=i%2?17:40,a=-Math.PI/2+i*Math.PI/5;c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}c.closePath();c.fillStyle='#f2c12e';c.fill()}
  else if(k===6){c.fillStyle='#d21c2c';c.font='700 96px Cinzel, Georgia, serif';c.textAlign='center';c.textBaseline='middle';c.fillText('7',0,6)}
  else{c.beginPath();c.moveTo(-40,-12);c.lineTo(-22,-34);c.lineTo(22,-34);c.lineTo(40,-12);c.lineTo(0,38);c.closePath();const g=c.createLinearGradient(-40,-34,40,38);g.addColorStop(0,'#bff3ff');g.addColorStop(.5,'#36b6e8');g.addColorStop(1,'#1a5fa8');c.fillStyle=g;c.fill()}
  c.restore()}

const WHEEL=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
const REDS=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const DISH=[1,8,3,6,5,4,9,2,7,1,8,3,6,5,4,9,2,7],BRED=new Set([2,4,7,9]);

function mount(el,o){
  const THREE=window.THREE;if(!THREE)return null;
  let R;try{R=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'})}catch(e){return null}
  if(!R.getContext())return null;
  const keys=o.keys,N=keys.length,RS=7.4;let RC=2.1,LY=1.2,EYE=2.2;
  R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.15;
  let pr=o.manual?1:Math.min(devicePixelRatio||1,2);R.setPixelRatio(pr);el.appendChild(R.domElement);
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x0a0406);scene.fog=new THREE.Fog(0x0a0406,9,24);scene.fog.color.convertSRGBToLinear();
  const cam=new THREE.PerspectiveCamera(55,1,.1,60);
  const disposables=[],live=[],fontsOK=[];
  const tex=(w,h,draw,rep)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());
    if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep[0],rep[1])}const paint=()=>{const c=cv.getContext('2d');c.clearRect(0,0,w,h);draw(c,w,h);t.needsUpdate=true};paint();fontsOK.push(paint);disposables.push(t);t.paint=paint;return t};
  const lin=m=>{if(m.color&&!m.map)m.color.convertSRGBToLinear();return m};   // r128 : les couleurs en hexadécimal sont lues en linéaire
  const std=(o2)=>{const m=lin(new THREE.MeshStandardMaterial(o2));disposables.push(m);return m};
  const basic=(o2)=>{const m=lin(new THREE.MeshBasicMaterial(o2));disposables.push(m);return m};
  const M=(geo,mat,x=0,y=0,z=0,p)=>{disposables.push(geo);const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);if(p)p.add(m);return m};
  const GOLD=std({color:0xd9b24c,roughness:.3,metalness:.85}),WOOD=std({color:0x4a2414,roughness:.45}),DARK=std({color:0x1e0c08,roughness:.55}),VELVET=std({color:0x7a1424,roughness:.85});

  // ---------- la salle : moquette, murs, plafond, lustre, colonnes
  const room=new THREE.Group();scene.add(room);
  const carpet=tex(256,256,c=>{c.fillStyle='#3a0c14';c.fillRect(0,0,256,256);c.strokeStyle='#e5bd5538';c.lineWidth=3;
    for(const[x,y]of[[0,0],[256,0],[0,256],[256,256],[128,128]]){c.beginPath();c.moveTo(x,y-60);c.lineTo(x+60,y);c.lineTo(x,y+60);c.lineTo(x-60,y);c.closePath();c.stroke();c.beginPath();c.arc(x,y,12,0,TAU);c.fillStyle='#e5bd5530';c.fill()}
    c.strokeStyle='#5a1420';c.lineWidth=2;for(let i=0;i<256;i+=32){c.beginPath();c.moveTo(i,0);c.lineTo(i,256);c.stroke()}},[14,14]);
  const floor=M(new THREE.CircleGeometry(12,64),std({map:carpet,roughness:.95}),0,0,0,room);floor.rotation.x=-Math.PI/2;
  const wallT=tex(512,384,c=>{const g=c.createLinearGradient(0,0,0,384);g.addColorStop(0,'#1c0a08');g.addColorStop(1,'#2e140c');c.fillStyle=g;c.fillRect(0,0,512,384);
    c.strokeStyle='#e5bd5555';c.lineWidth=3;for(const x of[30,266])rr(c,x,70,216,240,6),c.stroke();c.fillStyle=C.gold;c.fillRect(0,40,512,4);c.fillRect(0,340,512,4);
    for(const x of[148,384]){const s=c.createRadialGradient(x,110,0,x,110,70);s.addColorStop(0,'#ffd98aaa');s.addColorStop(1,'#ffd98a00');c.fillStyle=s;c.fillRect(x-70,40,140,140);c.fillStyle='#ffe7b0';c.beginPath();c.arc(x,110,7,0,TAU);c.fill()}},[8,1]);
  M(new THREE.CylinderGeometry(12,12,6.5,8,1,true),std({map:wallT,roughness:.6,side:THREE.BackSide}),0,3.25,0,room).rotation.y=Math.PI/8;
  const ceilT=tex(512,512,c=>{c.fillStyle='#12070a';c.fillRect(0,0,512,512);c.strokeStyle='#e5bd5540';c.lineWidth=4;for(const r of[60,120,190,250]){c.beginPath();c.arc(256,256,r,0,TAU);c.stroke()}
    for(let i=0;i<16;i++){const a=i/16*TAU;c.beginPath();c.moveTo(256+Math.cos(a)*60,256+Math.sin(a)*60);c.lineTo(256+Math.cos(a)*250,256+Math.sin(a)*250);c.stroke()}});
  M(new THREE.CircleGeometry(12,48),std({map:ceilT,roughness:.8}),0,6.5,0,room).rotation.x=Math.PI/2;
  const chand=new THREE.Group();chand.position.y=5.1;room.add(chand);
  for(const[r,y]of[[1.1,0],[.75,-.35],[.4,-.65]]){const t=M(new THREE.TorusGeometry(r,.035,8,48),GOLD,0,y,0,chand);t.rotation.x=Math.PI/2;
    const bulb=basic({color:0xffe4a8});for(let i=0;i<Math.round(r*14);i++){const a=i/Math.round(r*14)*TAU;M(new THREE.SphereGeometry(.05,8,6),bulb,Math.cos(a)*r,y-.07,Math.sin(a)*r,chand)}}
  M(new THREE.CylinderGeometry(.02,.02,1.4,6),GOLD,0,.7,0,chand);
  for(let i=0;i<N;i++){const a=(i+.5)/N*TAU,x=Math.sin(a)*9.6,z=-Math.cos(a)*9.6;M(new THREE.CylinderGeometry(.36,.42,6.5,20),std({color:0x2a0e12,roughness:.35,metalness:.2}),x,3.25,z,room);
    for(const y of[.25,6.1])M(new THREE.CylinderGeometry(.48,.48,.18,20),GOLD,x,y,z,room)}

  // ---------- lumières : ambiance chaude, lustre, et une lampe qui suit le jeu regardé
  scene.add(new THREE.HemisphereLight(0xffe2b8,0x2a0a10,.55));
  const lc=new THREE.PointLight(0xffd9a0,1.1,18,1.6);lc.position.set(0,4.6,0);scene.add(lc);
  const spot=new THREE.PointLight(0xfff0d0,1.7,9,1.4);scene.add(spot);
  const key=new THREE.DirectionalLight(0xfff1dc,.35);key.position.set(2,6,3);scene.add(key);

  // ---------- éléments communs : estrade, cône de lumière, enseigne, tabourets, ombre au sol
  const shadowT=tex(128,128,c=>{const g=c.createRadialGradient(64,64,10,64,64,64);g.addColorStop(0,'#000000b0');g.addColorStop(1,'#00000000');c.fillStyle=g;c.fillRect(0,0,128,128)});
  const shadowM=basic({map:shadowT,transparent:true,depthWrite:false});
  const coneM=basic({color:0xffe1a0,transparent:true,opacity:.07,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
  function stool(p,x,z){M(new THREE.CylinderGeometry(.03,.03,.62,8),GOLD,x,.31,z,p);M(new THREE.CylinderGeometry(.2,.2,.08,20),VELVET,x,.66,z,p);M(new THREE.CylinderGeometry(.18,.18,.02,20),GOLD,x,.02,z,p)}
  function soft(p,x,z,w,d){const s=M(new THREE.PlaneGeometry(w,d),shadowM,x,.012,z,p);s.rotation.x=-Math.PI/2}
  const signs=[],cones=[],HIT=new THREE.MeshBasicMaterial({visible:false});disposables.push(HIT);
  function station(i){const a=i/N*TAU,g=new THREE.Group();g.position.set(Math.sin(a)*RS,0,-Math.cos(a)*RS);g.rotation.y=-a;g.userData.st=i;scene.add(g);M(new THREE.BoxGeometry(4.6,3.4,3.6),HIT,0,1.7,0,g);
    M(new THREE.CylinderGeometry(2.3,2.4,.1,48),std({color:0x1a0a0c,roughness:.3,metalness:.25}),0,.05,0,g);const ring=M(new THREE.TorusGeometry(2.35,.03,8,64),GOLD,0,.1,0,g);ring.rotation.x=Math.PI/2;
    const cone=M(new THREE.CylinderGeometry(.5,2.3,5.4,32,1,true),coneM.clone(),0,3.0,0,g);disposables.push(cone.material);cone.raycast=()=>{};cones.push(cone);
    const name=o.names[keys[i]]||keys[i],st=tex(768,192,c=>{rr(c,8,8,752,176,26);c.fillStyle='#16070a';c.fill();c.lineWidth=6;c.strokeStyle=C.gold;c.stroke();c.lineWidth=2;rr(c,22,22,724,148,18);c.stroke();
      let fs=84;c.font=`700 ${fs}px Cinzel, Georgia, serif`;while(c.measureText(name).width>680&&fs>40){fs-=4;c.font=`700 ${fs}px Cinzel, Georgia, serif`}c.fillStyle='#f6dc8c';c.textAlign='center';c.textBaseline='middle';c.shadowColor='#e5bd55';c.shadowBlur=18;c.fillText(name,384,100)});
    const sm=basic({map:st,transparent:true,toneMapped:false});const sign=M(new THREE.PlaneGeometry(2.4,.6),sm,0,2.32,.45,g);signs.push(sign);
    M(new THREE.CylinderGeometry(.012,.012,3.6,6),GOLD,-1.0,4.5,.45,g);M(new THREE.CylinderGeometry(.012,.012,3.6,6),GOLD,1.0,4.5,.45,g);
    return g}

  // ---------- tables à tapis (punto banco, stud, roulette, boule) : plateau, bord, pied, tapis peint
  function feltTable(p,w,d,draw,col1,col2){const top=tex(1024,Math.round(1024*d/w),(c,W,H)=>{const g=c.createRadialGradient(W/2,H*.45,30,W/2,H/2,W*.65);g.addColorStop(0,col1);g.addColorStop(1,col2);c.fillStyle=g;c.fillRect(0,0,W,H);draw(c,W,H)});
    M(new THREE.BoxGeometry(w+.24,.1,d+.24),WOOD,0,.8,0,p);const f=M(new THREE.PlaneGeometry(w,d),std({map:top,roughness:.9}),0,.856,0,p);f.rotation.x=-Math.PI/2;
    M(new THREE.BoxGeometry(w*.7,.72,d*.55),DARK,0,.38,0,p);soft(p,0,0,w+1.2,d+1.2);
    for(const s of[-1,1]){M(new THREE.BoxGeometry(w+.3,.06,.08),VELVET,0,.87,s*(d/2+.12),p);M(new THREE.BoxGeometry(.08,.06,d+.3),VELVET,s*(w/2+.12),.87,0,p)}
    return top}

  // ---------- roue de roulette et assiette de boule (posées dans la table)
  function bowl(p,r){M(new THREE.CylinderGeometry(r,r*.88,.26,64,1,true),std({color:0x4a2414,roughness:.4,side:THREE.DoubleSide}),0,-.07,0,p);
    const rim=M(new THREE.TorusGeometry(r,.04,10,64),std({color:0x6b3a1c,roughness:.25,metalness:.2}),0,.06,0,p);rim.rotation.x=Math.PI/2;
    const tr=M(new THREE.RingGeometry(r*.8,r,64),std({color:0x2a140a,roughness:.5,side:THREE.DoubleSide}),0,.04,0,p);tr.rotation.x=-Math.PI/2}
  const ringFill=(c,n,rIn,rOut,fill,label,rt,font)=>{for(let k=0;k<n;k++){const a0=(k-.5)/n*TAU,a1=(k+.5)/n*TAU;c.beginPath();c.arc(512,512,rOut,a0,a1);c.arc(512,512,rIn,a1,a0,true);c.closePath();c.fillStyle=fill(k);c.fill();
    if(label){c.save();c.translate(512,512);c.rotate(k/n*TAU+Math.PI/2);c.fillStyle=C.cream;c.font=font;c.textAlign='center';c.textBaseline='middle';c.fillText(label(k),0,-rt);c.restore()}}};
  const anim=[];   // fonctions appelées à chaque image : (t, proche)

  const builders={
    roulette(g){feltTable(g,3.0,1.5,(c,W,H)=>{const x0=W*.42,cw=(W*.55)/12,ch=H*.6/3,y0=H*.16;c.lineWidth=3;c.strokeStyle='#f0d78c';c.textAlign='center';c.textBaseline='middle';c.font=`700 ${cw*.42}px Inter, sans-serif`;
        for(let col=0;col<12;col++)for(let row=0;row<3;row++){const n=col*3+(3-row),x=x0+col*cw,y=y0+row*ch;c.fillStyle=REDS.has(n)?'#b3182d':'#151515';c.fillRect(x+3,y+3,cw-6,ch-6);c.strokeRect(x,y,cw,ch);c.fillStyle=C.cream;c.fillText(n,x+cw/2,y+ch/2)}
        c.fillStyle='#178a4c';c.fillRect(x0-cw*.9,y0,cw*.9,ch*3);c.strokeRect(x0-cw*.9,y0,cw*.9,ch*3);c.fillStyle=C.cream;c.fillText('0',x0-cw*.45,y0+ch*1.5);
        ['MANQUE','PAIR','ROUGE','NOIR','IMPAIR','PASSE'].forEach((t,i)=>{const x=x0+i*cw*2,y=y0+ch*3;c.strokeRect(x,y,cw*2,ch*.8);c.font=`700 ${cw*.3}px Inter, sans-serif`;c.fillStyle=t==='ROUGE'?'#e0584f':C.cream;c.fillText(t,x+cw,y+ch*.4)});
        chip(c,x0+cw*4.5,y0+ch*1.5,cw*.32,CHIPS[0],3);chip(c,x0+cw*8.5,y0+ch*.5,cw*.32,CHIPS[1],2);chip(c,x0+cw*2,y0+ch*3.4,cw*.32,CHIPS[2],1)},'#1b8a5c','#0b4a30');
      const wt=tex(1024,1024,c=>{ringFill(c,37,395,508,k=>WHEEL[k]===0?'#178a4c':REDS.has(WHEEL[k])?'#b3182d':'#151515',k=>WHEEL[k],452,'700 44px Inter, sans-serif');ringFill(c,37,290,395,k=>k%2?'#2a1208':'#341810');
        c.strokeStyle=C.gold;c.lineWidth=4;for(const r of[290,395,508]){c.beginPath();c.arc(512,512,r,0,TAU);c.stroke()}const gr=c.createRadialGradient(512,512,20,512,512,290);gr.addColorStop(0,'#8a4a22');gr.addColorStop(1,'#3a1a0a');c.beginPath();c.arc(512,512,288,0,TAU);c.fillStyle=gr;c.fill()});
      const wg=new THREE.Group();wg.position.set(-.95,.9,0);wg.scale.setScalar(.52);g.add(wg);bowl(wg,1.05);
      const wheel=M(new THREE.CylinderGeometry(.84,.84,.06,74),[DARK,std({map:wt,roughness:.35}),DARK],0,0,0,wg);M(new THREE.ConeGeometry(.14,.26,24),GOLD,0,.16,0,wheel);
      for(let i=0;i<2;i++)M(new THREE.BoxGeometry(.36,.025,.025),GOLD,0,.1,0,wheel).rotation.y=i*Math.PI/2;
      const ball=M(new THREE.SphereGeometry(.04,16,12),std({color:0xfbf7ee,roughness:.15}),0,.09,0,wg);
      anim.push(t=>{wheel.rotation.y=t*.9;const a=-t*2.6;ball.position.set(Math.cos(a)*.93,.09,Math.sin(a)*.93)});
      for(const[x,z]of[[-1.95,.2],[1.95,.2],[.4,-1.2],[1.2,-1.2]])stool(g,x,z)},
    boule(g){feltTable(g,3.0,1.5,(c,W,H)=>{const x0=W*.45,cw=W*.5/5,ch=H*.3,y0=H*.2;c.lineWidth=3;c.strokeStyle='#f0d78c';c.textAlign='center';c.textBaseline='middle';
        [1,2,3,4,6,7,8,9].forEach((n,i)=>{const x=x0+(i%4)*cw,y=y0+Math.floor(i/4)*ch;c.fillStyle=BRED.has(n)?'#b3182d':'#151515';c.fillRect(x+4,y+4,cw-8,ch-8);c.strokeRect(x,y,cw,ch);c.fillStyle=C.cream;c.font=`800 ${cw*.4}px Inter, sans-serif`;c.fillText(n,x+cw/2,y+ch/2)});
        c.fillStyle='#e5bd55';c.fillRect(x0+cw*4+4,y0+4,cw-8,ch*2-8);c.strokeRect(x0+cw*4,y0,cw,ch*2);c.fillStyle='#2a1608';c.fillText('5',x0+cw*4.5,y0+ch);
        c.font=`700 ${cw*.22}px Inter, sans-serif`;c.fillStyle=C.cream;['MANQUE','IMPAIR','ROUGE','NOIR','PAIR','PASSE'].forEach((t,i)=>{const x=x0+i*cw*5/6,y=y0+ch*2.15;c.strokeRect(x,y,cw*5/6,ch*.5);c.fillText(t,x+cw*5/12,y+ch*.25)});
        chip(c,x0+cw*1.5,y0+ch*.5,cw*.22,CHIPS[3],2);chip(c,x0+cw*4.5,y0+ch*1.2,cw*.22,CHIPS[0],3)},'#1b8a5c','#0b4a30');
      const bt=tex(1024,1024,c=>{const gr=c.createRadialGradient(512,512,40,512,512,510);gr.addColorStop(0,'#7a4220');gr.addColorStop(1,'#3a1a0a');c.beginPath();c.arc(512,512,510,0,TAU);c.fillStyle=gr;c.fill();
        DISH.forEach((n,j)=>{const a=j/18*TAU,x=512+Math.cos(a)*335,y=512+Math.sin(a)*335;c.beginPath();c.arc(x,y,50,0,TAU);c.fillStyle=n===5?'#e5bd55':BRED.has(n)?'#b3182d':'#151515';c.fill();c.lineWidth=4;c.strokeStyle='#f0d78c';c.stroke();
          c.save();c.translate(x,y);c.rotate(a+Math.PI/2);c.fillStyle=n===5?'#2a1608':C.cream;c.font='800 54px Inter, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(n,0,3);c.restore()});
        c.fillStyle=C.gold;c.textAlign='center';c.textBaseline='middle';c.font='700 62px Cinzel, Georgia, serif';c.save();c.translate(512,512);c.rotate(-Math.PI/2);c.fillText('LA BOULE',0,0);c.restore()});
      const wg=new THREE.Group();wg.position.set(-.95,.9,0);wg.scale.setScalar(.52);g.add(wg);bowl(wg,1.05);
      const plate=M(new THREE.CylinderGeometry(.86,.86,.05,72),[DARK,std({map:bt,roughness:.4}),DARK],0,0,0,wg);plate.rotation.y=Math.PI/2;
      const ball=M(new THREE.SphereGeometry(.055,16,12),std({color:0xf4ede3,roughness:.5}),0,.1,0,wg);
      anim.push(t=>{const a=t*1.9;ball.position.set(Math.cos(a)*.93,.1,Math.sin(a)*.93)});
      for(const[x,z]of[[-1.95,.2],[1.95,.2],[.8,-1.2]])stool(g,x,z)},
    slots(g){const make=(x,ry,col,live)=>{const cv=document.createElement('canvas');cv.width=384;cv.height=600;const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;disposables.push(t);
        const strips=[[6,0,3,7,1,4,2,5,0,1],[2,5,0,7,4,1,6,3,0,2],[1,4,6,0,7,3,5,2,1,0]];
        const draw=(tm)=>{const c=cv.getContext('2d'),w=384,h=600,cyc=tm%5,spin=live&&cyc<1.6,jack=live&&Math.floor(tm/5)%3===2;
          const gr=c.createLinearGradient(0,0,0,h);gr.addColorStop(0,col[0]);gr.addColorStop(1,col[1]);c.fillStyle=gr;c.fillRect(0,0,w,h);c.strokeStyle=C.gold;c.lineWidth=8;c.strokeRect(6,6,w-12,h-12);
          rr(c,28,26,w-56,110,50);c.fillStyle='#1a0608';c.fill();c.lineWidth=4;c.stroke();for(let i=0;i<12;i++){const a=Math.PI+i/11*Math.PI,on=(Math.floor(tm*6)+i)%3===0;c.beginPath();c.arc(w/2+Math.cos(a)*150,112+Math.sin(a)*70,6,0,TAU);c.fillStyle=on?'#fff3b0':'#7a5a1c';c.fill()}
          c.fillStyle=C.gold;c.textAlign='center';c.textBaseline='middle';c.font='700 46px Cinzel, Georgia, serif';c.fillText('JACKPOT',w/2,96);
          const wx=34,wy=170,ww=w-68,wh=230;rr(c,wx-6,wy-6,ww+12,wh+12,14);c.fillStyle='#d9b24c';c.fill();
          for(let r=0;r<3;r++){const cw=(ww-12)/3,cx=wx+r*(cw+6),n=10,tgt=jack?strips[r].indexOf(7):(r*3+Math.floor(tm/5))%n,pos=spin?tgt-(1.6-cyc)*(10+r*4)*o3(clamp((1.6-cyc)/1.6,0,1)):tgt;
            c.save();rr(c,cx,wy,cw,wh,6);c.clip();c.fillStyle=C.cream;c.fillRect(cx,wy,cw,wh);const b=Math.floor(pos),f=pos-b;
            for(let j=-2;j<=2;j++){const idx=((b+j)%n+n)%n;sym(c,strips[r][idx],cx+cw/2,wy+wh/2+(j-f)*92,60)}
            const sh=c.createLinearGradient(0,wy,0,wy+wh);sh.addColorStop(0,'#000a');sh.addColorStop(.3,'#0000');sh.addColorStop(.7,'#0000');sh.addColorStop(1,'#000a');c.fillStyle=sh;c.fillRect(cx,wy,cw,wh);c.restore()}
          c.strokeStyle='#ff3b3b';c.lineWidth=4;c.beginPath();c.moveTo(wx,wy+wh/2);c.lineTo(wx+ww,wy+wh/2);c.stroke();
          rr(c,46,440,w-92,56,10);c.fillStyle='#1a0608';c.fill();c.fillStyle=jack&&!spin&&Math.floor(tm*6)%2?'#fff3b0':C.gold;c.font='700 26px Inter, sans-serif';c.fillText(jack&&!spin?'JACKPOT !':'3 DIAMANTS = JACKPOT',w/2,469);
          t.needsUpdate=true};
        draw(0);fontsOK.push(()=>draw(0));
        const cab=new THREE.Group();cab.position.set(x,0,0);cab.rotation.y=ry;g.add(cab);const side=std({color:new THREE.Color(col[1]),roughness:.35});
        M(new THREE.BoxGeometry(.95,1.55,.6),[side,side,GOLD,side,basic({map:t,toneMapped:false}),side],0,1.2,0,cab);M(new THREE.BoxGeometry(1.0,.42,.7),side,0,.21,.03,cab);
        M(new THREE.BoxGeometry(.9,.06,.4),GOLD,0,.45,.3,cab);const lev=new THREE.Group();lev.position.set(.52,1.1,0);cab.add(lev);M(new THREE.CylinderGeometry(.018,.018,.5,8),GOLD,0,.25,0,lev);M(new THREE.SphereGeometry(.06,12,10),std({color:0xd21c2c,roughness:.2}),0,.52,0,lev);
        if(live){let last=-1;anim.push((tm,near)=>{if(!near)return;const f=Math.floor(tm*20);if(f!==last){last=f;draw(tm)}lev.rotation.x=tm%5<.25?.8*Math.sin(tm%5/.25*Math.PI):0})}};
      make(0,0,['#a31527','#4a0610'],true);make(-1.15,.38,['#1f4f8f','#0c2547'],false);make(1.15,-.38,['#5b2a8a','#2a0d44'],false);soft(g,0,0,4,2)},
    baccarat(g){feltTable(g,2.8,1.5,(c,W,H)=>{c.strokeStyle='#e5bd55aa';c.lineWidth=4;c.textAlign='center';c.fillStyle='#f0d78c';
        rr(c,60,40,W-120,H*.36,24);c.stroke();rr(c,60,H*.58,W-120,H*.36,24);c.stroke();c.font='700 40px Cinzel, Georgia, serif';c.fillText('BANQUE · BANCO',W/2,80);c.fillText('JOUEUR · PUNTO',W/2,H-56);c.font='600 26px Inter, sans-serif';c.fillText('ÉGALITÉ PAIE 8 POUR 1',W/2,H/2+8);
        card(c,W/2-70,H*.26,110,'R','s',-.08);card(c,W/2+60,H*.26,110,'8','h',.06);card(c,W/2-70,H*.74,110,'4','c',.05);card(c,W/2+60,H*.74,110,'5','d',-.06);chip(c,W*.2,H*.75,30,CHIPS[1],3);chip(c,W*.82,H*.25,30,CHIPS[4],2)},'#1f4f8f','#0c2547');
      for(const[x,z]of[[-1.85,.2],[1.85,.2]])stool(g,x,z)},
    vpoker(g){const make=(x,ry,live)=>{const cv=document.createElement('canvas');cv.width=512;cv.height=380;const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;disposables.push(t);
        const hands=[[['A','s'],['R','s'],['D','s'],['V','s'],['10','s']],[['9','h'],['9','c'],['9','d'],['4','s'],['4','h']],[['V','d'],['V','c'],['7','s'],['3','h'],['2','d']]],names=['QUINTE FLUSH ROYALE','FULL','PAIRE DE VALETS'];
        const draw=tm=>{const c=cv.getContext('2d'),w=512,h=380,cyc=Math.floor(tm/3.2)%3,u=tm%3.2;const gr=c.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#0d2a8a');gr.addColorStop(1,'#061148');c.fillStyle=gr;c.fillRect(0,0,w,h);
          c.font='700 16px Inter, sans-serif';c.textBaseline='middle';[['QUINTE FLUSH ROYALE',250],['QUINTE FLUSH',50],['CARRÉ',25],['FULL',9],['COULEUR',6],['QUINTE',4]].forEach(([n,v],i)=>{const x=18+(i%2)*250,y=20+Math.floor(i/2)*24,hi=live&&u>1.6&&n===names[cyc];if(hi){c.fillStyle='#d21c2c';c.fillRect(x-6,y-11,236,22)}c.fillStyle='#ffe14a';c.textAlign='left';c.fillText(n,x,y);c.textAlign='right';c.fillText(v,x+222,y)});
          const hand=live?hands[cyc]:hands[1];hand.forEach(([r,s],i)=>{const x=50+i*103,y=180;(!live||u>.2+i*.1)?card(c,x,y,84,r,s):back(c,x,y,84)});
          c.textAlign='center';rr(c,156,312,200,48,10);c.fillStyle='#ffe14a';c.fill();c.fillStyle='#061148';c.font='800 22px Inter, sans-serif';c.fillText(live&&u>1.6?names[cyc]:'TIRER',256,337);t.needsUpdate=true};
        draw(0);fontsOK.push(()=>draw(0));
        const cab=new THREE.Group();cab.position.set(x,0,0);cab.rotation.y=ry;g.add(cab);const body=std({color:0x161a2e,roughness:.35,metalness:.3});
        M(new THREE.BoxGeometry(1.05,1.5,.6),body,0,.75,0,cab);M(new THREE.BoxGeometry(1.0,.78,.04),GOLD,0,1.15,.3,cab);M(new THREE.PlaneGeometry(.92,.68),basic({map:t,toneMapped:false}),0,1.15,.325,cab);
        const deck=M(new THREE.BoxGeometry(1.05,.06,.36),body,0,.7,.42,cab);deck.rotation.x=.3;for(let i=0;i<5;i++)M(new THREE.BoxGeometry(.13,.04,.07),std({color:0xffe14a,roughness:.3}),-.36+i*.18,.75,.46,cab);
        M(new THREE.BoxGeometry(1.05,.18,.6),GOLD,0,1.6,0,cab);
        if(live){let last=-1;anim.push((tm,near)=>{if(!near)return;const f=Math.floor(tm*12);if(f!==last){last=f;draw(tm)}})}};
      make(-.62,.22,true);make(.62,-.22,false);soft(g,0,0,3.4,2)},
    stud(g){feltTable(g,2.8,1.5,(c,W,H)=>{c.strokeStyle='#e5bd55aa';c.lineWidth=4;c.textAlign='center';c.fillStyle='#f0d78c';c.beginPath();c.ellipse(W/2,-H*.3,W*.55,H*.95,0,.25,Math.PI-.25);c.stroke();
        c.font='700 38px Cinzel, Georgia, serif';c.fillText('BANQUE',W/2,58);c.font='600 22px Inter, sans-serif';c.fillText('LA BANQUE SE QUALIFIE AVEC AS-ROI',W/2,H*.53);
        [['A','c'],0,0,0,0].forEach((cd,i)=>{const x=W/2+(i-2)*104,y=H*.26;cd?card(c,x,y,86,cd[0],cd[1]):back(c,x,y,86)});
        [['2','h'],['6','h'],['9','h'],['V','h'],['R','h']].forEach(([r,s],i)=>card(c,W/2+(i-2)*104,H*.76,86,r,s,(i-2)*.04));chip(c,W*.15,H*.8,28,CHIPS[2],4)},'#7a1a2e','#3a0812');
      for(const[x,z]of[[-1.85,.2],[1.85,.2]])stool(g,x,z)},
    billard(g){const PL=1.25,PLL=2.5,BR=.044,top=new THREE.Group();top.position.y=.82;top.rotation.x=-Math.PI/2;top.rotation.z=Math.PI/2;g.add(top);
      const ft=tex(512,1024,c=>{const gr=c.createRadialGradient(256,512,60,256,512,600);gr.addColorStop(0,'#11707e');gr.addColorStop(1,'#073c44');c.fillStyle=gr;c.fillRect(0,0,512,1024);c.strokeStyle='#ffffff30';c.lineWidth=3;c.beginPath();c.moveTo(0,768);c.lineTo(512,768);c.stroke()});
      M(new THREE.PlaneGeometry(PL,PLL),std({map:ft,roughness:.9}),0,0,0,top);const cush=std({color:0x08505b,roughness:.8}),rail=std({color:0x5a2e1a,roughness:.35,metalness:.1});
      for(const s of[-1,1]){M(new THREE.BoxGeometry(.05,PLL,.07),cush,s*(PL/2+.025),0,.035,top);M(new THREE.BoxGeometry(PL,.05,.07),cush,0,s*(PLL/2+.025),.035,top);M(new THREE.BoxGeometry(.15,PLL+.4,.11),rail,s*(PL/2+.12),0,.045,top);M(new THREE.BoxGeometry(PL+.1,.15,.11),rail,0,s*(PLL/2+.12),.045,top)}
      const hole=basic({color:0x050505});for(const[x,y]of[[-.64,-1.26],[.64,-1.26],[-.67,0],[.67,0],[-.64,1.26],[.64,1.26]])M(new THREE.CircleGeometry(.07,20),hole,x,y,.004,top);
      for(const[x,y]of[[-.5,-1.1],[.5,-1.1],[-.5,1.1],[.5,1.1]])M(new THREE.BoxGeometry(.16,.16,.8),rail,x,y,-.42,top);
      const COL=['#fbf7ee','#f2c12e','#1f4fbf','#d21c2c','#5b2a8a','#ef7a1e','#178a4c','#7a1f1f','#111111'],RACK=[[1],[9,2],[10,8,3],[11,7,14,4],[5,13,15,6,12]];
      const bt=n=>tex(128,64,c=>{const col=COL[n>8?n-8:n];c.fillStyle=n>8?'#fbf7ee':col;c.fillRect(0,0,128,64);if(n>8){c.fillStyle=col;c.fillRect(0,17,128,30)}if(n){for(const u of[32,96]){c.beginPath();c.arc(u,32,11,0,TAU);c.fillStyle='#fbf7ee';c.fill();c.fillStyle='#111';c.font='800 13px Inter, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(n,u,33)}}});
      const balls=[];RACK.forEach((row,r)=>row.forEach((n,j)=>{const b=M(new THREE.SphereGeometry(BR,20,14),std({map:bt(n),roughness:.18}),(j-r/2)*BR*2.02,.55+r*BR*1.75,BR,top);b.rotation.set(Math.random()*3,Math.random()*3,0);balls.push(b)}));
      const cueB=M(new THREE.SphereGeometry(BR,20,14),std({map:bt(0),roughness:.18}),0,-.6,BR,top);
      const cue=new THREE.Group();top.add(cue);M(new THREE.CylinderGeometry(.011,.02,1.5,12),std({color:0xd9b27a,roughness:.35}),0,-.75,0,cue);M(new THREE.CylinderGeometry(.0205,.022,.45,12),std({color:0x2a1208,roughness:.3}),0,-1.7,0,cue);
      anim.push((t,near)=>{const u=t%4,pull=u<1.2?Math.sin(u/1.2*Math.PI)*.12:0;cue.position.set(0,-.6-BR-.03-pull,BR+.04);cue.rotation.x=-.08});
      soft(g,0,0,3.6,2.4);for(const[x,z]of[[-1.6,.9],[1.6,.9]])stool(g,x,z)},
    bj(g0){const g=new THREE.Group();g.scale.setScalar(1.22);g.position.z=.35;g0.add(g);const tt=tex(1024,512,c=>{c.beginPath();c.moveTo(6,0);c.ellipse(512,0,506,506,0,0,Math.PI);c.closePath();c.fillStyle='#3a1f14';c.fill();
        const fg=c.createRadialGradient(512,60,30,512,60,480);fg.addColorStop(0,'#1b9a66');fg.addColorStop(.6,'#0e6343');fg.addColorStop(1,'#083e28');c.beginPath();c.moveTo(30,0);c.ellipse(512,0,482,482,0,0,Math.PI);c.closePath();c.fillStyle=fg;c.fill();
        c.strokeStyle='#e5bd5580';c.lineWidth=3;c.beginPath();c.ellipse(512,0,405,405,0,.18,Math.PI-.18);c.stroke();c.fillStyle='#f0d78cbb';c.textAlign='center';c.font='600 28px Cinzel, Georgia, serif';c.fillText('BLACKJACK PAIE 3 CONTRE 2',512,178);
        c.font='600 17px Cinzel, Georgia, serif';c.fillText('LE CROUPIER TIRE À 16 ET RESTE À 17',512,210);
        for(let i=0;i<5;i++){const a=Math.PI/2+(2-i)*.37;c.save();c.translate(512+330*Math.cos(a),330*Math.sin(a));c.rotate(a-Math.PI/2);rr(c,-44,-44,88,88,14);c.lineWidth=3;c.strokeStyle='#e5bd5599';c.stroke();c.restore()}
        card(c,490,110,70,'6','c');card(c,512+245*Math.cos(Math.PI/2),245+4,62,'A','s',-.1);card(c,512+245*Math.cos(Math.PI/2)+40,245+10,62,'R','h',.12);chip(c,512,330,26,CHIPS[0],3);chip(c,512+330*Math.cos(Math.PI/2+.74),330*Math.sin(Math.PI/2+.74),26,CHIPS[1],2)});
      const top=M(new THREE.PlaneGeometry(3.2,1.6),std({map:tt,transparent:true,alphaTest:.5,roughness:.85}),0,.86,-.55,g);top.rotation.x=-Math.PI/2;
      M(new THREE.CylinderGeometry(1.5,1.5,.8,48,1,false,Math.PI/2,Math.PI),DARK,0,.42,-.55,g);const railT=M(new THREE.TorusGeometry(1.56,.07,10,48,Math.PI),std({color:0x3a1f14,roughness:.35}),0,.86,-.55,g);railT.rotation.x=Math.PI/2;
      soft(g,0,-.2,3.8,2.4);for(const i of[0,4]){const a=(i-2)*.42;stool(g,Math.sin(a)*1.95,-.55+Math.cos(a)*1.95)}}
  };
  const groups=keys.map((k,i)=>{const g=station(i);(builders[k]||(()=>{}))(g);return g});

  // ---------- la visite : angle de caméra, déplacement d'un jeu à l'autre, regard libre
  let idx=clamp(o.start|0,0,N-1),phi=idx/N*TAU,from=phi,to=phi,t0=0,dur=1,moving=false,yaw=0,pitch=0,yawTo=0,pitchTo=0;
  const clock=performance.now()/1000,now=()=>performance.now()/1000-clock;
  function travel(j,silent){j=((j%N)+N)%N;const cur=phi;let target=j/N*TAU;while(target-cur>Math.PI)target-=TAU;while(target-cur<-Math.PI)target+=TAU;
    from=cur;to=target;t0=now();dur=.85+.16*Math.abs(Math.round((target-cur)/(TAU/N)));moving=true;idx=j;yawTo=0;pitchTo=0;if(!silent&&o.onFocus)o.onFocus(idx)}
  const api={next:()=>travel(idx+1),prev:()=>travel(idx-1),to:j=>travel(j),get index(){return idx},destroy};

  // ---------- gestes : glisser vite = jeu suivant, glisser lentement = regarder, toucher = jouer ou aller au jeu touché
  const cv=R.domElement,ray=new THREE.Raycaster(),ndc=new THREE.Vector2();let down=null;
  const onDown=e=>{if(e.button>0)return;cv.setPointerCapture&&cv.setPointerCapture(e.pointerId);down={x:e.clientX,y:e.clientY,t:performance.now(),yaw:yawTo,pitch:pitchTo,drag:false};cv.style.cursor='grabbing'};
  const onMove=e=>{if(!down)return;const dx=e.clientX-down.x,dy=e.clientY-down.y;if(!down.drag&&Math.hypot(dx,dy)>8)down.drag=true;if(down.drag){yawTo=clamp(down.yaw+dx*.0045,-1.1,1.1);pitchTo=clamp(down.pitch+dy*.0035,-.35,.45)}};
  const onUp=e=>{if(!down)return;const dx=e.clientX-down.x,dy=e.clientY-down.y,dt=performance.now()-down.t,d=down;down=null;cv.style.cursor='grab';
    if(d.drag){if(dt<450&&Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.4){yawTo=d.yaw;pitchTo=d.pitch;dx<0?api.next():api.prev()}return}
    const r=cv.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,cam);
    const hit=ray.intersectObjects(groups,true)[0];if(!hit)return;let p=hit.object;while(p&&p.userData.st==null)p=p.parent;if(!p)return;const j=p.userData.st;
    if(j===idx&&!moving)o.onPick&&o.onPick(keys[j]);else travel(j)};
  const onCancel=()=>{down=null};
  const onKey=e=>{if(e.target&&e.target.closest&&e.target.closest('input,select,textarea'))return;if(e.key==='ArrowRight'){e.preventDefault();api.next()}else if(e.key==='ArrowLeft'){e.preventDefault();api.prev()}};
  if(!o.manual){cv.addEventListener('pointerdown',onDown);cv.addEventListener('pointermove',onMove);cv.addEventListener('pointerup',onUp);cv.addEventListener('pointercancel',onCancel);addEventListener('keydown',onKey)}
  cv.style.cursor='grab';cv.style.touchAction='none';

  // ---------- taille : la scène se cadre au-dessus du panneau du bas
  let W=1,H=1;const fit=()=>{const r=o.size?{width:o.size[0],height:o.size[1]}:el.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);R.setSize(W,H,false);const inset=Math.min(H*.5,o.inset?o.inset():0),asp=W/(H+inset);
    RC=asp<.8?2.35:2.0;LY=asp<.8?1.5:1.35;EYE=asp<.8?2.7:2.35;cam.fov=clamp(2*Math.atan(Math.tan(22*Math.PI/180)/asp)*180/Math.PI,48,78);cam.aspect=asp;cam.setViewOffset(W,H+inset,0,inset,W,H);cam.updateProjectionMatrix()};
  const ro=o.manual?{disconnect(){}}:new ResizeObserver(fit);if(!o.manual)ro.observe(el);fit();
  if(document.fonts&&document.fonts.load)Promise.all(['700 40px Cinzel','800 30px Inter','700 20px Inter'].map(f=>document.fonts.load(f).catch(()=>{}))).then(()=>{if(raf!==undefined)fontsOK.forEach(f=>f())});

  // ---------- boucle : une image seulement quand l'onglet est visible ; finesse réduite si le téléphone peine
  let raf=0,slow=0,lastF=performance.now();const intro=now();
  function frame(){raf=requestAnimationFrame(frame);if(document.hidden)return;const t=now(),pf=performance.now(),ms=pf-lastF;lastF=pf;
    if(ms>34&&pr>1.1){if(++slow>40){pr=Math.max(1,pr-.5);R.setPixelRatio(pr);fit();slow=0}}else slow=Math.max(0,slow-1);
    let p=1;if(moving){p=clamp((t-t0)/dur,0,1);phi=mix(from,to,io3(p));if(p>=1){moving=false;phi=to}}
    const ip=o3(clamp((t-intro)/1.6,0,1));
    if(!down){yawTo*=.975;pitchTo*=.975}yaw+=(yawTo-yaw)*.12;pitch+=(pitchTo-pitch)*.12;
    show(t,{phi,r:RC-.9*Math.sin(Math.PI*(moving?p:1))*(moving?1:0)-(1-ip)*1.8,eye:EYE+(1-ip)*.7,yaw,pitch,ease:.1})}
  // une image pour une pose de caméra : phi (angle du jeu regardé), r (distance au centre), eye et ly (hauteurs), lookR, yaw, pitch
  function show(t,P){const phi=P.phi,r=P.r??RC,lr=P.lookR??RS,e=P.ease??1;
    cam.position.set(Math.sin(phi)*r,(P.eye??EYE)+Math.sin(t*.7)*.025,-Math.cos(phi)*r);
    cam.lookAt(Math.sin(phi)*lr,P.ly??LY,-Math.cos(phi)*lr);cam.rotateY(P.yaw||0);cam.rotateX(-(P.pitch||0));
    spot.position.set(Math.sin(phi)*(RS-1.2),3.4,-Math.cos(phi)*(RS-1.2));chand.rotation.y=t*.05;
    const near=i=>{let d=Math.abs(((phi-i/N*TAU)%TAU+TAU)%TAU);d=Math.min(d,TAU-d);return clamp(1-d/(TAU/N),0,1)};
    signs.forEach((s,i)=>{const on=P.ease?(i===idx?1:.5):.5+.5*near(i);s.material.color.setScalar(mix(s.material.color.r,on,e))});
    cones.forEach((c,i)=>{const on=P.ease?(i===idx?.09:.03):.03+.06*near(i);c.material.opacity=mix(c.material.opacity,on,P.ease?.08:1)});
    for(const f of anim)f(t,true);
    R.render(scene,cam)}
  if(o.env){const env=new THREE.Scene(),bx=new THREE.BoxGeometry(1,1,1);env.add(new THREE.Mesh(new THREE.BoxGeometry(14,14,14),new THREE.MeshBasicMaterial({color:new THREE.Color(.04,.015,.02),side:THREE.BackSide})));
    [[3.5,3,2.4,0,6.5,0,8,.2,8],[2,1.5,.8,-6.8,2,0,.2,3,6],[2,1.5,.8,6.8,2,0,.2,3,6],[.4,.06,.08,0,-6.8,0,12,.2,12]].forEach(([r,g2,b,x,y,z,sx,sy,sz])=>{const m=new THREE.Mesh(bx,new THREE.MeshBasicMaterial({color:new THREE.Color(r,g2,b)}));m.position.set(x,y,z);m.scale.set(sx,sy,sz);env.add(m)});
    const pm=new THREE.PMREMGenerator(R),et=pm.fromScene(env,.03).texture;pm.dispose();scene.environment=et;
    scene.traverse(m=>{const ms=m.material?[].concat(m.material):[];ms.forEach(x=>{if(x.isMeshStandardMaterial)x.envMapIntensity=x.metalness>.5?o.env:o.env*.12})})}
  if(o.manual){raf=null;Object.assign(api,{canvas:cv,draw:show,resize:(w,h)=>{o.size=[w,h];fit()},repaint:()=>fontsOK.forEach(f=>f())});return api}
  frame();

  function destroy(){if(raf===undefined)return;cancelAnimationFrame(raf);raf=undefined;ro.disconnect();removeEventListener('keydown',onKey);
    scene.traverse(x=>{if(x.material&&Array.isArray(x.material))x.material.forEach(m=>disposables.push(m))});
    new Set(disposables).forEach(d=>{try{d.dispose()}catch(e){}});R.dispose();try{R.forceContextLoss()}catch(e){}cv.remove()}
  if(o.onFocus)o.onFocus(idx);
  return api}

window.Salon3D={mount,supported(){try{const c=document.createElement('canvas');return!!(window.WebGLRenderingContext&&(c.getContext('webgl2')||c.getContext('webgl')))}catch(e){return false}}};
})();
