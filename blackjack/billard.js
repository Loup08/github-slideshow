/* Coin billard du salon privé : billard américain à la bille 8.
   Physique : chaque bille a une vitesse et une rotation (glissement puis roulement sur le tapis, effet coulé, rétro et latéral,
   rebonds sur les bandes avec frottement, mâchoires des poches). Le hasard (placement du triangle) vient de crypto.getRandomValues. */
(()=>{'use strict';
const rnd=n=>{const a=new Uint32Array(1),lim=Math.floor(4294967296/n)*n;let x;do{crypto.getRandomValues(a);x=a[0]}while(x>=lim);return x%n};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rnd(i+1),x=a[i];a[i]=a[j];a[j]=x}return a};
const frand=()=>rnd(1e6)/1e6;
// ---------- dimensions (mètres) : table de 7 pieds, billes de 57,15 mm
const L=1.98,W=0.99,R=0.028575,G=9.81;
const MUS=0.2,MUR=0.011,SPZ=9,EB=0.95,MUC=0.2,FR=0.115,CW=0.04;
const TAB={i:new Image(),ok:false,f:0};
const CM=0.086,SM=0.062,HX=L/4,FX=L*3/4;
const PK=[{x:-0.013,y:-0.013,r:0.058,v:0.062,ax:0.028,ay:0.028},{x:L/2,y:-0.026,r:0.05,v:0.056,ax:L/2,ay:0.004},{x:L+0.013,y:-0.013,r:0.058,v:0.062,ax:L-0.028,ay:0.028},
  {x:-0.013,y:W+0.013,r:0.058,v:0.062,ax:0.028,ay:W-0.028},{x:L/2,y:W+0.026,r:0.05,v:0.056,ax:L/2,ay:W-0.004},{x:L+0.013,y:W+0.013,r:0.058,v:0.062,ax:L-0.028,ay:W-0.028}];
// bandes (nez des bandes) et mâchoires des poches : segments
const SEG=(()=>{const s=[],J=0.036;
  for(const y of[0,W]){const o=y?1:-1;s.push([CM,y,L/2-SM,y],[L/2+SM,y,L-CM,y]);
    s.push([CM,y,CM-J,y+o*J,1],[L-CM,y,L-CM+J,y+o*J,1],[L/2-SM,y,L/2-SM+0.012,y+o*0.045,1],[L/2+SM,y,L/2+SM-0.012,y+o*0.045,1])}
  for(const x of[0,L]){const o=x?1:-1;s.push([x,CM,x,W-CM],[x,CM,x+o*J,CM-J,1],[x,W-CM,x+o*J,W-CM+J,1])}return s})();
// une bille dont le centre a franchi la ligne des mâchoires d'un coin tombe (la tablette de poche est courte)
function inCorner(x,y){const dx=Math.min(x,L-x),dy=Math.min(y,W-y);return dx<CM&&dy<CM&&dx+dy<0.08?(x<L/2?0:2)+(y<W/2?0:3):-1}
const COL=['#f4efe2','#f2c20f','#1d4fb8','#d0231f','#5b2a86','#f0761d','#11804a','#8a1c1c','#121212','#f2c20f','#1d4fb8','#d0231f','#5b2a86','#f0761d','#11804a','#8a1c1c'];
const grpOf=id=>id>0&&id<8?'p':id>8?'r':null;
const GN={p:'pleines',r:'rayées'};

// ---------- physique
function step(S,dt,ev){const B=S.b;let moving=false;
  for(const b of B){if(!b.on||b.st)continue;moving=true;
    const ux=b.vx-R*b.wy,uy=b.vy+R*b.wx,um=Math.hypot(ux,uy);
    if(um>2e-4){const dv=MUS*G*dt;
      if(um*2/7<=dv){const j=um*2/7;b.vx-=j*ux/um;b.vy-=j*uy/um;b.wx=-b.vy/R;b.wy=b.vx/R}
      else{const ex=ux/um,ey=uy/um,k=5*dv/(2*R);b.vx-=dv*ex;b.vy-=dv*ey;b.wx-=k*ey;b.wy+=k*ex}}
    else{const v=Math.hypot(b.vx,b.vy);if(v>0){const d=Math.min(v,MUR*G*dt);b.vx-=d*b.vx/v;b.vy-=d*b.vy/v}b.wx=-b.vy/R;b.wy=b.vx/R}
    const dz=SPZ*dt;b.wz=Math.abs(b.wz)<=dz?0:b.wz-Math.sign(b.wz)*dz;
    b.x+=b.vx*dt;b.y+=b.vy*dt;
    if(S.live){b.th[0]+=b.wx*dt;b.th[1]+=b.wy*dt;b.th[2]+=b.wz*dt}
    if(Math.hypot(b.vx,b.vy)<0.005&&um<0.006&&Math.abs(b.wz)<0.6){b.vx=b.vy=b.wx=b.wy=b.wz=0;b.st=true}}
  if(!moving)return false;
  // chocs entre billes
  for(let i=0;i<B.length;i++){const a=B[i];if(!a.on)continue;
    for(let j=i+1;j<B.length;j++){const c=B[j];if(!c.on||a.st&&c.st)continue;
      const dx=c.x-a.x,dy=c.y-a.y,d2=dx*dx+dy*dy;if(d2>=4*R*R)continue;
      const d=Math.sqrt(d2)||1e-9,nx=dx/d,ny=dy/d,ov=(2*R-d)/2;a.x-=nx*ov;a.y-=ny*ov;c.x+=nx*ov;c.y+=ny*ov;
      const rel=(a.vx-c.vx)*nx+(a.vy-c.vy)*ny;if(rel<=0)continue;
      const J=rel*(1+EB)/2;a.vx-=J*nx;a.vy-=J*ny;c.vx+=J*nx;c.vy+=J*ny;a.st=c.st=false;
      // léger « effet de frottement » entre billes (rejet) : transmet un peu de l'effet latéral
      const tx=-ny,ty=nx,sl=(a.vx-c.vx)*tx+(a.vy-c.vy)*ty-R*(a.wz+c.wz),f=Math.max(-0.06*J,Math.min(0.06*J,sl/7));
      a.vx-=f*tx;a.vy-=f*ty;c.vx+=f*tx;c.vy+=f*ty;
      if(ev){if(ev.first==null&&(a.id===0||c.id===0))ev.first=a.id===0?c.id:a.id;if(ev.snd)ev.snd('ball',rel)}}}
  // bandes et mâchoires
  for(const b of B){if(!b.on||b.st)continue;
    for(const s of SEG){const ex=s[2]-s[0],ey=s[3]-s[1],l2=ex*ex+ey*ey;let t=((b.x-s[0])*ex+(b.y-s[1])*ey)/l2;t=t<0?0:t>1?1:t;
      const qx=s[0]+t*ex,qy=s[1]+t*ey,dx=b.x-qx,dy=b.y-qy,d2=dx*dx+dy*dy;if(d2>=R*R)continue;
      const d=Math.sqrt(d2)||1e-9,nx=dx/d,ny=dy/d;b.x=qx+nx*R;b.y=qy+ny*R;const vn=b.vx*nx+b.vy*ny;if(vn>=0)continue;
      const e=s[4]?0.55:Math.max(0.6,0.86-0.035*-vn),Jn=-(1+e)*vn;b.vx+=Jn*nx;b.vy+=Jn*ny;
      const tx=-ny,ty=nx,sl=b.vx*tx+b.vy*ty-R*b.wz,dvt=-Math.sign(sl)*Math.min(MUC*Jn,2/7*Math.abs(sl));
      b.vx+=dvt*tx;b.vy+=dvt*ty;b.wz-=5/(2*R)*dvt;b.wx*=0.75;b.wy*=0.75;
      if(ev){if(ev.first!=null)ev.cush=true;if(ev.snd)ev.snd('rail',-vn)}}}
  // poches
  for(const b of B){if(!b.on)continue;let p=-1;
    for(let k=0;k<6;k++){const P=PK[k];if((b.x-P.x)**2+(b.y-P.y)**2<P.r*P.r){p=k;break}}
    if(p<0)p=inCorner(b.x,b.y);
    if(p<0&&(b.x<-0.04||b.x>L+0.04||b.y<-0.04||b.y>W+0.04)){let best=1e9;PK.forEach((P,k)=>{const d=(b.x-P.x)**2+(b.y-P.y)**2;if(d<best){best=d;p=k}})}
    if(p>=0){b.on=false;b.st=true;b.pk=p;if(ev){ev.pots.push(b.id);if(ev.snd)ev.snd('pot',Math.hypot(b.vx,b.vy),b)}b.vx=b.vy=b.wx=b.wy=b.wz=0}}
  return true}
function strike(c,ang,V,a,b){const sq=a*0.022,d=ang+sq,dx=Math.cos(d),dy=Math.sin(d),k=5*V/(2*R);
  c.vx=V*dx;c.vy=V*dy;c.wx=k*b*-dy;c.wy=k*b*dx;c.wz=k*a;c.st=false}
const powV=p=>0.35+8.2*Math.pow(p,1.5);

// ---------- règles (bille 8, sans annonce de poche)
function judge(ev,g,S){const me=g.turn,mg=g.pl[me].g,pots=ev.pots,cueIn=pots.includes(0),eight=pots.includes(8),objs=pots.filter(i=>i!==0&&i!==8);
  let foul=null;
  if(cueIn)foul='la bille blanche est tombée';
  else if(ev.first==null)foul='aucune bille touchée';
  else if(!g.brk){if(g.open){if(ev.first===8)foul='la noire a été touchée en premier'}
    else if(g.clr?ev.first!==8:grpOf(ev.first)!==mg)foul=g.clr?'il fallait toucher la noire en premier':`il fallait toucher une bille ${mg==='p'?'pleine':'rayée'} en premier`;
    if(!foul&&!pots.length&&!ev.cush)foul='aucune bille n\'a touché de bande après le contact'}
  if(eight){if(g.brk)return{foul,respot:true,cont:!foul&&objs.length>0};
    if(!g.open&&g.clr&&!foul)return{win:me,why:'la noire est empochée proprement'};
    return{win:1-me,why:foul?'la noire est tombée sur une faute':'la noire est tombée trop tôt'}}
  let assign=null;if(!foul&&g.open&&!g.brk&&objs.length)assign=grpOf(objs[0]);
  const my=assign||mg,cont=!foul&&(g.brk?objs.length>0:objs.some(i=>!my||grpOf(i)===my));
  return{foul,assign,cont}}

// ---------- rendu des billes (lancer de rayon par pixel : vraie sphère qui tourne)
const DIG={};function digit(n){if(DIG[n])return DIG[n];const c=document.createElement('canvas');c.width=c.height=48;const x=c.getContext('2d');
  x.font='800 '+(n>9?27:32)+'px Inter,system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#000';x.fillText(String(n),24,26);
  const d=x.getImageData(0,0,48,48).data,a=new Uint8Array(48*48);for(let i=0;i<a.length;i++)a[i]=d[i*4+3];return DIG[n]=a}
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const RGB=COL.map(hex);
const LS=(()=>{const v=[-0.38,0.46,0.8],l=Math.hypot(...v);return v.map(x=>x/l)})(),HH=(()=>{const v=[LS[0],LS[1],LS[2]+1],l=Math.hypot(...v);return v.map(x=>x/l)})();
function paint(b,rp,portrait){const n=Math.ceil(rp*2)+2;if(!b.cv){b.cv=document.createElement('canvas')}if(b.cv.width!==n){b.cv.width=b.cv.height=n;b.img=null}
  const x=b.cv.getContext('2d');if(!b.img)b.img=x.createImageData(n,n);const D=b.img.data,M=b.M,c=n/2,id=b.id,col=RGB[id],dg=id?digit(id):null,str=id>8;
  for(let py=0;py<n;py++)for(let px=0;px<n;px++){const o=(py*n+px)*4,sx=(px+0.5-c)/rp,sy=(c-(py+0.5))/rp,r2=sx*sx+sy*sy;
    if(r2>=1.0+2/rp){D[o+3]=0;continue}
    const rr=Math.min(r2,1),nz=Math.sqrt(1-rr),wx=portrait?sy:sx,wy=portrait?-sx:sy;
    const bx=M[0]*wx+M[3]*wy+M[6]*nz,by=M[1]*wx+M[4]*wy+M[7]*nz,bz=M[2]*wx+M[5]*wy+M[8]*nz;
    let cr,cg,cb;
    if(id===0){if(Math.abs(bx)>0.972||Math.abs(by)>0.972||Math.abs(bz)>0.972){cr=196;cg=30;cb=40}else{cr=col[0];cg=col[1];cb=col[2]}}
    else{const az=Math.abs(bz);
      if(az>0.8){const s=bz>0?1:-1,u=bx/0.6,v=by/0.6*s,tx=Math.round((u+1)*24),ty=Math.round((1-v)*24);
        const al=tx>=0&&tx<48&&ty>=0&&ty<48?dg[ty*48+tx]/255:0;cr=cg=cb=245*(1-al)+12*al}
      else if(str&&az>0.6){cr=245;cg=242;cb=232}else{cr=col[0];cg=col[1];cb=col[2]}}
    const df=Math.max(0,sx*LS[0]+sy*LS[1]+nz*LS[2]),sp=Math.pow(Math.max(0,sx*HH[0]+sy*HH[1]+nz*HH[2]),70)*0.95,rim=Math.pow(1-nz,3)*0.35;
    const k=0.28+0.78*df-rim;
    D[o]=Math.min(255,cr*k+255*sp);D[o+1]=Math.min(255,cg*k+255*sp);D[o+2]=Math.min(255,cb*k+255*sp);
    D[o+3]=r2<1?Math.min(255,(1-Math.sqrt(r2))*rp*255+60):Math.max(0,(1+2/rp-r2)*rp*60)}
  x.putImageData(b.img,0,0);b.dirty=false}
function rot(b){const t=b.th,a=Math.hypot(t[0],t[1],t[2]);if(a<1e-7)return false;const kx=t[0]/a,ky=t[1]/a,kz=t[2]/a,c=Math.cos(a),s=Math.sin(a),C=1-c;
  const Rm=[c+kx*kx*C,kx*ky*C-kz*s,kx*kz*C+ky*s, ky*kx*C+kz*s,c+ky*ky*C,ky*kz*C-kx*s, kz*kx*C-ky*s,kz*ky*C+kx*s,c+kz*kz*C],M=b.M,N=new Array(9);
  for(let r=0;r<3;r++)for(let q=0;q<3;q++)N[r*3+q]=Rm[r*3]*M[q]+Rm[r*3+1]*M[3+q]+Rm[r*3+2]*M[6+q];
  // ré-orthonormalisation
  let l=Math.hypot(N[0],N[3],N[6]);N[0]/=l;N[3]/=l;N[6]/=l;let d=N[0]*N[1]+N[3]*N[4]+N[6]*N[7];N[1]-=d*N[0];N[4]-=d*N[3];N[7]-=d*N[6];l=Math.hypot(N[1],N[4],N[7]);N[1]/=l;N[4]/=l;N[7]/=l;
  N[2]=N[3]*N[7]-N[6]*N[4];N[5]=N[6]*N[1]-N[0]*N[7];N[8]=N[0]*N[4]-N[3]*N[1];
  for(let i=0;i<9;i++)M[i]=N[i];t[0]=t[1]=t[2]=0;return true}
function randM(){const u=frand()*2-1,ph=frand()*Math.PI*2,s=Math.sqrt(1-u*u),ax=[s*Math.cos(ph),s*Math.sin(ph),u],b={M:[1,0,0,0,1,0,0,0,1],th:ax.map(v=>v*frand()*Math.PI*2)};rot(b);return b.M}

// ---------- état compact (pour jouer en ligne et montrer la table aux potes)
const esc=x=>String(x).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const e36=v=>Math.max(0,Math.min(46655,Math.round((v+0.1)*10000))).toString(36).padStart(3,'0');
function snapB(B){const o=new Array(16).fill('------');for(const b of B)if(b.id>=0&&b.id<16&&b.on)o[b.id]=e36(b.x)+e36(b.y);return o.join('')}
function unsnapB(s){if(typeof s!=='string'||s.length!==96||!/^[0-9a-z-]+$/.test(s))return null;const o=[];
  for(let i=0;i<16;i++){const t=s.slice(i*6,i*6+6);if(t==='------'){o.push(null);continue}if(t.includes('-'))return null;
    const x=parseInt(t.slice(0,3),36)/10000-0.1,y=parseInt(t.slice(3),36)/10000-0.1;if(!(x>-0.08&&x<L+0.08&&y>-0.08&&y<W+0.08))return null;o.push({x,y})}return o}
function mini(cv,s){const B=unsnapB(s),x=cv.getContext('2d'),w=cv.width,h=cv.height,f=Math.min(w/(L+2*FR),h/(W+2*FR)),ox=(w-(L+2*FR)*f)/2+FR*f,oy=(h-(W+2*FR)*f)/2+FR*f;
  x.clearRect(0,0,w,h);x.fillStyle='#5a2a10';x.beginPath();x.roundRect(ox-FR*f,oy-FR*f,(L+2*FR)*f,(W+2*FR)*f,6);x.fill();
  x.fillStyle='#1d5f8e';x.fillRect(ox-CW*f,oy-CW*f,(L+2*CW)*f,(W+2*CW)*f);x.fillStyle='#000';for(const P of PK){x.beginPath();x.arc(ox+P.x*f,oy+(W-P.y)*f,P.v*f,0,7);x.fill()}
  if(!B)return;B.forEach((b,id)=>{if(!b)return;const X=ox+b.x*f,Y=oy+(W-b.y)*f,r=Math.max(2.2,R*f);x.fillStyle=COL[id];x.beginPath();x.arc(X,Y,r,0,7);x.fill();
    if(id>8){x.fillStyle='#f4efe2';x.beginPath();x.arc(X,Y,r*0.55,0,7);x.fill();x.fillStyle=COL[id];x.fillRect(X-r*0.55,Y-r*0.3,r*1.1,r*0.6)}})}

// ---------- sons (synthétisés)
let AC=null;function ac(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){AC=null}}if(AC&&AC.state==='suspended')AC.resume().catch(()=>{});return AC}
function tone(f,dur,vol,type='sine',f2){const a=AC;if(!a||a.state!=='running')return;const t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+dur+0.02)}
function noise(dur,vol,fc){const a=AC;if(!a||a.state!=='running')return;const n=Math.floor(a.sampleRate*dur),bf=a.createBuffer(1,n,a.sampleRate),d=bf.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3);
  const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=bf;f.type='bandpass';f.frequency.value=fc;f.Q.value=1.4;g.gain.value=vol;s.connect(f);f.connect(g);g.connect(a.destination);s.start()}

// =====================================================================
function mount(m,E){
  const D=E.data();D.bil=D.bil||{w:0,l:0,aid:true,snd:true};const opt=D.bil;
  m.innerHTML=`<div class=bl>
    <div class=bl-top><div class="bl-p" id=bl-p0></div><div class=cz-say id=z-say></div><div class="bl-p r" id=bl-p1></div></div>
    <div class=bl-wrap id=bl-wrap><canvas id=bl-cv></canvas>
      <div class=bl-modes id=bl-modes><h3>Coin billard</h3><p>Billard américain à la bille 8 : empoche tes billes (pleines ou rayées) puis la noire.</p>
        ${E.net?'<button class="cz-btn pri" data-z=blm data-v=net>En ligne avec tes potes</button>':''}<button class="cz-btn${E.net?'':' pri'}" data-z=blm data-v=ai>Contre l'ordinateur</button><button class=cz-btn data-z=blm data-v=duo>À deux sur ce téléphone</button><button class=cz-btn data-z=blm data-v=free>Entraînement libre</button>
        <p class=small id=bl-rec></p></div></div>
    <div class=bl-ctl>
      <div class=bl-spin id=bl-spin role=slider aria-label="Point de frappe sur la bille blanche (effet)" tabindex=0><i id=bl-tip></i><small>Effet</small></div>
      <div class=bl-pow id=bl-pow role=slider aria-label="Puissance : faites glisser vers la droite puis relâchez pour jouer" tabindex=0><div id=bl-pf></div><span id=bl-pt>Glisse → pour la force, relâche pour jouer</span></div>
      <div class=bl-fine><button class=cz-btn data-z=bla data-v=-1 aria-label="Viser un peu à gauche">‹</button><button class=cz-btn data-z=bla data-v=1 aria-label="Viser un peu à droite">›</button></div>
      <button class=cz-btn data-z=blo id=bl-ob aria-haspopup=true>⋯</button>
      <div class=bl-menu id=bl-menu hidden><button data-z=blx data-v=aid></button><button data-z=blx data-v=snd></button><button data-z=blx data-v=new>Nouvelle partie</button><button data-z=blx data-v=mode>Changer de mode</button><button data-z=blx data-v=rack hidden id=bl-rk>Replacer les billes</button></div></div>
    <p class=cz-rules>Vise en touchant le tapis (la queue suit ton doigt), affine avec ‹ ›, choisis l'effet sur la petite bille blanche (haut : suivi, bas : rétro, côtés : effet latéral), puis tire la barre de force et relâche. Faute (blanche empochée, mauvaise bille touchée en premier, aucune bande) : bille en main pour l'adversaire, à placer où il veut. Variante simplifiée : pas besoin d'annoncer la poche ; la noire empochée à la casse est replacée.</p></div>`;
  const cv=m.querySelector('#bl-cv'),ctx=cv.getContext('2d'),wrap=m.querySelector('#bl-wrap'),$q=s=>m.querySelector(s);
  let S={b:[],live:true},g=null,mode=null,ang=0,pw=0,tip={a:0,b:0},phase='menu',drag=null,raf=0,alive=true,stroke=null,ev=null,think=null,firstBreaker=0,last=0,acc=0;
  let view={s:1,ox:0,oy:0,por:false,dpr:1,w:0,h:0},bg=null,need=true,NT=null,svT=0;
  const myTurn=()=>!!(g&&!g.over&&phase==='aim'&&!g.pl[g.turn].ai&&!g.pl[g.turn].rm);
  const svPub=()=>{if(E.sv&&mode)E.sv({g:'bi',m:mode,b:snapB(S.b)})};
  // ---------- mise en place
  function mkBall(id,x,y){return{id,x,y,vx:0,vy:0,wx:0,wy:0,wz:0,on:true,st:true,M:id?randM():[1,0,0,0,1,0,0,0,1],th:[0,0,0],dirty:true,pk:-1}}
  function rack(){const ids=shuffle([1,2,3,4,5,6,7,9,10,11,12,13,14,15]),sol=ids.filter(i=>i<8),st=ids.filter(i=>i>8),c=[sol.pop(),st.pop()];if(rnd(2))c.reverse();
    const rest=shuffle([...sol,...st]),B=[mkBall(0,HX*0.8,W/2)];
    for(let i=0;i<5;i++)for(let j=0;j<=i;j++){const id=i===2&&j===1?8:i===4&&j===0?c[0]:i===4&&j===4?c[1]:rest.pop();
      B.push(mkBall(id,FX+i*2*R*0.8661*1.0008+(frand()-0.5)*0.0003,W/2+(j-i/2)*2*R*1.0008+(frand()-0.5)*0.0003))}
    S={b:B,live:true}}
  const cue=()=>S.b[0];
  function newGame(md){mode=md||mode;rack();const ai=mode==='ai';
    g={pl:[{n:ai?'Toi':'Joueur 1',g:null,ai:false},{n:ai?'Ordinateur':'Joueur 2',g:null,ai}],turn:mode==='free'?0:firstBreaker,open:true,brk:true,bih:true,kitchen:true,over:false,clr:false};
    if(mode!=='free')firstBreaker=1-firstBreaker;
    ang=0;pw=0;tip={a:0,b:0};$q('#bl-modes').hidden=true;$q('#bl-rk').hidden=mode!=='free';phase='aim';
    E.say(mode==='free'?'Entraînement libre · place la blanche dans la zone de départ puis casse':`Casse : ${g.pl[g.turn].n}${g.pl[g.turn].ai?'':' · place la blanche dans la zone de départ'}`);panels();need=true;svPub();maybeAI()}
  // ---------- affichage
  function layout(){const top=$q('.bl-top').offsetHeight,ctl=$q('.bl-ctl').offsetHeight,aw=wrap.clientWidth,ah=Math.max(240,innerHeight-(wrap.getBoundingClientRect().top|0)-ctl-44);
    const TW=L+2*FR,TH=W+2*FR,por=aw<ah*1.05,s=por?Math.min(aw/TH,ah/TW):Math.min(aw/TW,ah/TH),w=Math.round(por?TH*s:TW*s),h=Math.round(por?TW*s:TH*s),dpr=Math.min(3,devicePixelRatio||1);
    view={s,ox:FR*s,oy:FR*s,por,dpr,w,h};cv.style.width=w+'px';cv.style.height=h+'px';cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);bg=null;for(const b of S.b)b.dirty=true;need=true}
  const toS=(x,y)=>view.por?[view.ox+(W-y)*view.s,view.oy+(L-x)*view.s]:[view.ox+x*view.s,view.oy+(W-y)*view.s];
  const toW=(X,Y)=>view.por?[L-(Y-view.oy)/view.s,W-(X-view.ox)/view.s]:[(X-view.ox)/view.s,W-(Y-view.oy)/view.s];
  function worldT(c){const{s,ox,oy,por,dpr}=view;por?c.setTransform(0,-s*dpr,-s*dpr,0,(ox+W*s)*dpr,(oy+L*s)*dpr):c.setTransform(s*dpr,0,0,-s*dpr,ox*dpr,(oy+W*s)*dpr)}
  function table(){const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;const x=c.getContext('2d');worldT(x);
    // cadre en bois
    const wd=x.createLinearGradient(0,-FR,0,W+FR);wd.addColorStop(0,'#3e1a0a');wd.addColorStop(.08,'#7a3b18');wd.addColorStop(.5,'#5a2a10');wd.addColorStop(.92,'#7a3b18');wd.addColorStop(1,'#3a1808');
    x.fillStyle=wd;x.beginPath();x.roundRect(-FR,-FR,L+2*FR,W+2*FR,0.05);x.fill();
    x.save();x.clip();x.globalAlpha=.13;for(let i=0;i<140;i++){x.strokeStyle=i%3?'#2a0f04':'#b8743e';x.lineWidth=0.0015+frand()*0.003;x.beginPath();const y0=-FR+frand()*(W+2*FR);x.moveTo(-FR,y0);
      for(let k=1;k<=8;k++)x.lineTo(-FR+k*(L+2*FR)/8,y0+(frand()-0.5)*0.012);x.stroke()}x.restore();
    x.strokeStyle='#e5bd5555';x.lineWidth=0.004;x.beginPath();x.roundRect(-FR+0.012,-FR+0.012,L+2*FR-0.024,W+2*FR-0.024,0.04);x.stroke();
    // tapis
    const cl=x.createRadialGradient(L/2,W/2,0.05,L/2,W/2,L*0.62);cl.addColorStop(0,'#2a78ad');cl.addColorStop(.6,'#1d5f8e');cl.addColorStop(1,'#123e5f');
    x.fillStyle='#10324c';x.fillRect(-CW-0.004,-CW-0.004,L+2*CW+0.008,W+2*CW+0.008);x.fillStyle=cl;x.fillRect(-CW,-CW,L+2*CW,W+2*CW);
    x.globalAlpha=.06;for(let i=0;i<5000;i++){x.fillStyle=i%2?'#000':'#fff';x.fillRect(-CW+frand()*(L+2*CW),-CW+frand()*(W+2*CW),0.0025,0.0025)}x.globalAlpha=1;
    // repères : ligne de départ et mouche
    x.strokeStyle='#ffffff2e';x.lineWidth=0.003;x.beginPath();x.moveTo(HX,0);x.lineTo(HX,W);x.stroke();x.fillStyle='#ffffff55';x.beginPath();x.arc(FX,W/2,0.006,0,7);x.fill();
    // poches
    for(const P of PK){const gr=x.createRadialGradient(P.x,P.y,0,P.x,P.y,P.v);gr.addColorStop(0,'#000');gr.addColorStop(.75,'#050505');gr.addColorStop(1,'#2a1a10');x.fillStyle=gr;x.beginPath();x.arc(P.x,P.y,P.v,0,7);x.fill();
      x.strokeStyle='#e5bd5566';x.lineWidth=0.004;x.beginPath();x.arc(P.x,P.y,P.v+0.004,0,7);x.stroke()}
    // bandes
    const band=(pts,nx,ny)=>{const gr=x.createLinearGradient(pts[0][0],pts[0][1],pts[0][0]+nx*CW,pts[0][1]+ny*CW);gr.addColorStop(0,'#2f86c0');gr.addColorStop(.35,'#1b5a88');gr.addColorStop(1,'#0f3653');
      x.fillStyle=gr;x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fill();x.strokeStyle='#ffffff30';x.lineWidth=0.0018;x.beginPath();x.moveTo(pts[0][0],pts[0][1]);x.lineTo(pts[1][0],pts[1][1]);x.stroke()};
    for(const y of[0,W]){const o=y?1:-1;band([[CM,y],[L/2-SM,y],[L/2-SM+0.03,y+o*CW],[CM-CW*0.95,y+o*CW]],0,o);band([[L/2+SM,y],[L-CM,y],[L-CM+CW*0.95,y+o*CW],[L/2+SM-0.03,y+o*CW]],0,o)}
    for(const X of[0,L]){const o=X?1:-1;band([[X,CM],[X,W-CM],[X+o*CW,W-CM+CW*0.95],[X+o*CW,CM-CW*0.95]],o,0)}
    // mouches nacrées sur le bois
    const dia=(px,py)=>{x.fillStyle='#f3ead5';x.beginPath();x.moveTo(px,py+0.009);x.lineTo(px+0.006,py);x.lineTo(px,py-0.009);x.lineTo(px-0.006,py);x.closePath();x.fill()};
    const mid=CW+(FR-CW)/2;for(let k=1;k<8;k++)if(k!==4){dia(k*L/8,-mid);dia(k*L/8,W+mid)}for(let k=1;k<4;k++){dia(-mid,k*W/4);dia(L+mid,k*W/4)}
    // lumière de la lampe
    const lp=x.createRadialGradient(L/2,W/2,0,L/2,W/2,L*0.55);lp.addColorStop(0,'#ffffff14');lp.addColorStop(1,'#00000040');x.fillStyle=lp;x.fillRect(-FR,-FR,L+2*FR,W+2*FR);
    // table rendue dans Blender, aux mêmes mesures ; le dessin ci-dessus reste en secours
    if(TAB.ok){x.save();x.translate(-FR,W+FR);x.scale(1,-1);x.drawImage(TAB.i,0,0,L+2*FR,W+2*FR);x.restore();x.strokeStyle='#ffffff2e';x.lineWidth=0.003;x.beginPath();x.moveTo(HX,0);x.lineTo(HX,W);x.stroke();x.fillStyle='#ffffff55';x.beginPath();x.arc(FX,W/2,0.006,0,7);x.fill()}
    else if(!TAB.f){TAB.f=1;TAB.i.onload=()=>{TAB.ok=true;bg=null;need=true};TAB.i.src='scene/billard.webp'}else TAB.i.addEventListener('load',()=>{bg=null;need=true},{once:true});
    bg=c}
  function ballsOnTable(){return S.b.filter(b=>b.on)}
  function rayHit(ox,oy,dx,dy){let best=1e9,hb=null;for(const b of S.b){if(!b.on||b.id===0)continue;const px=b.x-ox,py=b.y-oy,t=px*dx+py*dy;if(t<=0)continue;const d2=px*px+py*py-t*t;if(d2>4*R*R)continue;const tt=t-Math.sqrt(4*R*R-d2);if(tt<best){best=tt;hb=b}}
    let tw=1e9;if(dx>1e-9)tw=Math.min(tw,(L-R-ox)/dx);if(dx<-1e-9)tw=Math.min(tw,(R-ox)/dx);if(dy>1e-9)tw=Math.min(tw,(W-R-oy)/dy);if(dy<-1e-9)tw=Math.min(tw,(R-oy)/dy);
    return hb&&best<tw?{t:best,b:hb}:{t:Math.max(0,tw),b:null}}
  function draw(){const{dpr}=view;if(!bg)table();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);ctx.drawImage(bg,0,0);
    const rp=R*view.s*dpr,c=cue();
    // zone de bille en main
    if(g&&g.bih&&g.kitchen&&(phase==='aim')){worldT(ctx);ctx.save();ctx.beginPath();ctx.rect(0,0,HX,W);ctx.clip();ctx.beginPath();ctx.rect(0,0,HX,W);for(const P of PK){ctx.moveTo(P.x+P.v+0.004,P.y);ctx.arc(P.x,P.y,P.v+0.004,0,7)}ctx.fillStyle='#ffffff10';ctx.fill('evenodd');ctx.restore()}
    // ombres
    ctx.setTransform(1,0,0,1,0,0);for(const b of S.b){if(!b.on&&!b.drop)continue;const[X,Y]=toS(b.x,b.y),sc=b.drop?Math.max(0,1-b.drop.t):1;
      const gr=ctx.createRadialGradient(X*dpr+rp*0.3,Y*dpr+rp*0.42,0,X*dpr+rp*0.3,Y*dpr+rp*0.42,rp*1.25*sc);gr.addColorStop(0,'#000a');gr.addColorStop(1,'#0000');ctx.fillStyle=gr;ctx.beginPath();ctx.arc(X*dpr+rp*0.3,Y*dpr+rp*0.42,rp*1.25*sc,0,7);ctx.fill()}
    // aide à la visée
    const human=myTurn();
    if(c.on&&(human||phase==='stroke'||phase==='ai')&&opt.aid&&human){const dx=Math.cos(ang),dy=Math.sin(ang),h=rayHit(c.x,c.y,dx,dy),ex=c.x+dx*h.t,ey=c.y+dy*h.t;worldT(ctx);
      ctx.lineWidth=0.0035;ctx.strokeStyle='#ffffffb0';ctx.setLineDash([0.012,0.01]);ctx.beginPath();ctx.moveTo(c.x,c.y);ctx.lineTo(ex,ey);ctx.stroke();ctx.setLineDash([]);
      ctx.beginPath();ctx.arc(ex,ey,R,0,7);ctx.strokeStyle='#ffffffcc';ctx.lineWidth=0.003;ctx.stroke();
      if(h.b){const nx=h.b.x-ex,ny=h.b.y-ey,nl=Math.hypot(nx,ny),ux=nx/nl,uy=ny/nl,cs=ux*dx+uy*dy;
        const okTgt=!g||mode==='free'||legalFirst(h.b.id);ctx.strokeStyle=okTgt?'#ffe27acc':'#ff6b5bcc';ctx.lineWidth=0.004;ctx.beginPath();ctx.moveTo(h.b.x,h.b.y);ctx.lineTo(h.b.x+ux*(0.08+0.32*cs),h.b.y+uy*(0.08+0.32*cs));ctx.stroke();
        let tx=dx-ux*cs,ty=dy-uy*cs;const tl=Math.hypot(tx,ty);if(tl>1e-3){tx/=tl;ty/=tl;ctx.strokeStyle='#ffffff70';ctx.lineWidth=0.0028;ctx.beginPath();ctx.moveTo(ex,ey);ctx.lineTo(ex+tx*0.16*Math.sqrt(1-cs*cs),ey+ty*0.16*Math.sqrt(1-cs*cs));ctx.stroke()}}}
    // billes
    ctx.setTransform(1,0,0,1,0,0);
    for(const b of S.b){if(!b.on&&!b.drop)continue;if(rot(b))b.dirty=true;if(b.dirty||!b.cv||b.cv.width!==Math.ceil(rp*2)+2)paint(b,rp,view.por);
      const[X,Y]=toS(b.x,b.y),n=b.cv.width;if(b.drop){const sc=Math.max(0.05,1-b.drop.t*0.7);ctx.globalAlpha=Math.max(0,1-b.drop.t);ctx.drawImage(b.cv,X*dpr-n/2*sc,Y*dpr-n/2*sc,n*sc,n*sc);ctx.globalAlpha=1}
      else ctx.drawImage(b.cv,Math.round(X*dpr-n/2),Math.round(Y*dpr-n/2))}
    // queue
    if(c.on&&g&&!g.over&&(phase==='aim'||phase==='stroke'||phase==='ai'||phase==='aimai')){const back=phase==='stroke'?stroke.off:(phase==='aim'||phase==='aimai')?0.012+pw*0.22:0.012+pw*0.22;cueDraw(c,back)}
    need=false}
  function cueDraw(c,back){const{dpr,s}=view,dx=Math.cos(ang),dy=Math.sin(ang),tipD=R+back,LEN=1.45;
    const P=(d,w)=>{const x=c.x-dx*d,y=c.y-dy*d,[X,Y]=toS(x,y);return[X*dpr,Y*dpr]};
    const[ax,ay]=P(tipD),[bx,by]=P(tipD+LEN),vx=bx-ax,vy=by-ay,vl=Math.hypot(vx,vy),nx=-vy/vl,ny=vx/vl,w0=0.0062*s*dpr,w1=0.016*s*dpr;
    ctx.setTransform(1,0,0,1,0,0);
    // ombre de la queue
    ctx.fillStyle='#0006';ctx.beginPath();ctx.moveTo(ax+nx*w0+6*dpr,ay+ny*w0+9*dpr);ctx.lineTo(bx+nx*w1+6*dpr,by+ny*w1+9*dpr);ctx.lineTo(bx-nx*w1+6*dpr,by-ny*w1+9*dpr);ctx.lineTo(ax-nx*w0+6*dpr,ay-ny*w0+9*dpr);ctx.fill();
    const seg=(f0,f1,col)=>{const w=f=>w0+(w1-w0)*f;ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(ax+vx*f0+nx*w(f0),ay+vy*f0+ny*w(f0));ctx.lineTo(ax+vx*f1+nx*w(f1),ay+vy*f1+ny*w(f1));ctx.lineTo(ax+vx*f1-nx*w(f1),ay+vy*f1-ny*w(f1));ctx.lineTo(ax+vx*f0-nx*w(f0),ay+vy*f0-ny*w(f0));ctx.closePath();ctx.fill()};
    const sh=ctx.createLinearGradient(ax+nx*w1,ay+ny*w1,ax-nx*w1,ay-ny*w1);sh.addColorStop(0,'#c99a5b');sh.addColorStop(.45,'#f3d7a3');sh.addColorStop(1,'#a8743c');
    const bt=ctx.createLinearGradient(ax+nx*w1,ay+ny*w1,ax-nx*w1,ay-ny*w1);bt.addColorStop(0,'#1a0d08');bt.addColorStop(.45,'#5a2c18');bt.addColorStop(1,'#120804');
    seg(0,0.006,'#2b6fd0');seg(0.006,0.022,'#f7f3ea');seg(0.022,0.6,sh);seg(0.6,0.62,'#e5bd55');seg(0.62,0.97,bt);seg(0.7,0.72,'#e5bd55');seg(0.97,1,'#111')}
  // ---------- boucle
  function frame(ts){if(!alive)return;const dt=last?Math.min(0.05,(ts-last)/1000):0;last=ts;
    if(phase==='stroke'){stroke.t+=dt;const k=Math.min(1,stroke.t/stroke.d);stroke.off=stroke.from+(-0.004-stroke.from)*k*k;need=true;if(k>=1)fire()}
    for(const b of S.b)if(b.gl){b.gl.t=Math.min(1,b.gl.t+dt*3.5);const k=1-Math.pow(1-b.gl.t,3);b.x=b.gl.x0+(b.gl.x1-b.gl.x0)*k;b.y=b.gl.y0+(b.gl.y1-b.gl.y0)*k;need=true;if(b.gl.t>=1)b.gl=null}
    if(phase==='run'){acc+=dt;let n=0;while(acc>=0.001&&n<60){step(S,0.001,ev);acc-=0.001;n++}if(n>=60)acc=0;need=true;if(ts-svT>300){svT=ts;svPub()}
      for(const b of S.b)if(b.drop){b.drop.t+=dt*4;if(b.drop.t>=1)b.drop=null}
      if(S.b.every(b=>!b.on||b.st)&&!S.b.some(b=>b.drop))settle()}
    if(need)draw();raf=requestAnimationFrame(frame)}
  // ---------- tir
  function shoot(p){if(phase!=='aim'||!cue().on)return;for(const b of S.b)if(b.gl){b.x=b.gl.x1;b.y=b.gl.y1;b.gl=null}pw=p;ac();stroke={t:0,d:0.07+0.06*(1-p),from:0.012+p*0.22,off:0.012+p*0.22};phase='stroke';$q('#bl-menu').hidden=true}
  function fire(){const c=cue(),rs=mode==='net'&&NT&&NT.rep?NT.cur.shot:null,V=rs?rs.v:powV(pw),sa=rs?rs.sa:tip.a*0.5,sb=rs?rs.sb:tip.b*0.5;if(rs)ang=rs.a;
    ev={first:null,pots:[],cush:false,snd:opt.snd?sound:null};
    if(g)setClr();
    if(mode==='net'&&!rs&&NT&&NT.mid){const q=unsnapB(snapB(S.b));S.b.forEach(b=>{const v=q[b.id];if(v){b.x=v.x;b.y=v.y}});
      NT.fly={m:NT.mid,n:(NT.cur?NT.cur.n:0)+1,pre:{b:snapB(S.b),g:gpack()},shot:{a:ang,v:V,sa,sb}};NT.aim=null;netPub()}
    strike(c,ang,V,sa,sb);if(opt.snd){ac();tone(900+V*120,0.05,0.12+V*0.03,'triangle',300);noise(0.03,0.15+V*0.04,2500)}
    phase='run';pw=0;acc=0;g&&(g.bih=false);powUi()}
  function sound(k,v,b){if(k==='ball'){const vol=Math.min(0.5,v*0.12);if(vol<0.01)return;tone(2400+rnd(600),0.045,vol,'sine',1200);noise(0.025,vol*0.9,3500)}
    else if(k==='rail'){const vol=Math.min(0.35,v*0.09);if(vol<0.01)return;tone(140,0.12,vol,'sine',70);noise(0.05,vol*0.5,600)}
    else if(k==='pot'){tone(320,0.09,0.12,'triangle',180);setTimeout(()=>{tone(220,0.12,0.1,'sine',110);noise(0.08,0.12,900)},90);if(b)b.drop={t:0}}}
  function setClr(){g.clr=!!(g.pl[g.turn].g&&!S.b.some(b=>b.on&&grpOf(b.id)===g.pl[g.turn].g))}
  function legalFirst(id){if(!g||mode==='free'||g.brk)return true;const mg=g.pl[g.turn].g;if(!mg)return id!==8;const clr=!S.b.some(b=>b.on&&grpOf(b.id)===mg);return clr?id===8:grpOf(id)===mg}
  function settle(){const c=cue();phase='wait';svPub();
    if(mode==='net'&&NT&&NT.rep){NT.rep=null;if(NT.cur&&NT.cur.post)applyRec(NT.cur,true);else{phase='repwait';need=true}return}
    if(mode==='free'){if(!c.on)respawnCue();const left=S.b.filter(b=>b.on&&b.id).length;
      E.say(!c.on?'Blanche empochée · replace-la':ev.pots.length?`Empochée${ev.pots.filter(i=>i).length>1?'s':''} : ${ev.pots.filter(i=>i).join(', ')}${left?'':' · table vide ! « Replacer les billes » dans ⋯'}`:'À toi');
      if(!c.on||ev.pots.includes(0)){g.bih=true;g.kitchen=false}phase='aim';panels();need=true;return}
    const r=judge(ev,g,S),me=g.turn,P=g.pl;
    if(r.win!=null){g.over=true;g.win=r.win;const w=P[r.win];if(mode==='ai'){if(r.win===0)opt.w++;else opt.l++;E.save()}
      if(!c.on)respawnCue();const wm=`${w.n} gagne la partie : ${r.why}. ⋯ pour rejouer`;
      E.say(esc(wm),r.win===0&&mode==='ai'||mode==='duo'||mode==='net'&&r.win===NT.seat?'good':mode==='net'?'':'bad');panels();phase='over';need=true;netDone(wm);return}
    if(r.respot)spot8();
    if(r.assign){P[me].g=r.assign;P[1-me].g=r.assign==='p'?'r':'p';g.open=false}
    g.brk=false;let msg;
    if(!c.on||ev.pots.includes(0))respawnCue();
    if(r.foul){g.turn=1-me;g.bih=true;g.kitchen=false;msg=`Faute : ${r.foul}. Bille en main pour ${P[g.turn].n}`}
    else if(r.cont){msg=`${r.assign?`${P[me].n} joue les ${GN[r.assign]}. `:''}Bien joué, ${P[me].n} rejoue`}
    else{g.turn=1-me;msg=`À ${P[g.turn].n} de jouer`}
    const tg=P[g.turn].g;if(tg&&!S.b.some(b=>b.on&&grpOf(b.id)===tg))msg+=' · reste la noire';else if(tg)msg+=` (${GN[tg]})`;else if(!g.brk&&g.open)msg+=' · table ouverte';
    E.say(esc(msg),r.foul?'bad':r.cont?'good':'');panels();phase='aim';need=true;netDone(msg);maybeAI()}
  function freeAt(x,y,skip){return x>=R&&x<=L-R&&y>=R&&y<=W-R&&S.b.every(b=>!b.on||b===skip||(b.x-x)**2+(b.y-y)**2>=(2*R+0.0015)**2)}
  function respawnCue(){const c=cue();c.on=true;c.drop=null;c.vx=c.vy=c.wx=c.wy=c.wz=0;c.st=true;let x=HX*0.8,y=W/2;for(let k=0;k<60&&!freeAt(x,y,c);k++){y=W/2+(k%2?1:-1)*Math.ceil(k/2)*2.2*R}c.x=x;c.y=y;c.dirty=true}
  function spot8(){const b=S.b.find(b=>b.id===8);b.on=true;b.drop=null;b.st=true;let x=FX;while(!freeAt(x,W/2,b)&&x<L-R)x+=0.004;b.x=x;b.y=W/2;b.dirty=true}
  function panels(){const ball=id=>`<i class=bl-b style="--c:${COL[id]}"${id>8?' data-s':''}>${id}</i>`;
    for(const k of[0,1]){const el=$q('#bl-p'+k);if(!g){el.innerHTML='';el.classList.remove('on');continue}if(mode==='free'){el.innerHTML=k?'':`<b>Entraînement</b><span>${S.b.filter(b=>!b.on&&b.id).length} empochée(s)</span>`;el.classList.remove('on');continue}
      const p=g.pl[k],ids=p.g?(p.g==='p'?[1,2,3,4,5,6,7]:[9,10,11,12,13,14,15]):[];
      el.innerHTML=`<b>${esc(p.n)}${p.me?' <small>(toi)</small>':''}</b><span>${p.g?GN[p.g]:g.open&&!g.brk?'table ouverte':''}</span><span class=bl-row>${ids.map(id=>{const on=S.b.find(b=>b.id===id).on;return on?ball(id):`<i class=bl-b data-out>${id}</i>`}).join('')}</span>`;
      el.classList.toggle('on',g.turn===k&&!g.over)}
    if(mode==='net'&&!g){const ws=NT&&NT.seats||[];for(const k of[0,1]){const el=$q('#bl-p'+k),p=ws[k];el.innerHTML=p?`<b>${esc(p.name)}${p.pid===E.net.me?' <small>(toi)</small>':''}</b><span>prêt</span>`:'<b>…</b><span>place libre</span>';el.classList.remove('on')}}
    $q('#bl-rec').textContent=opt.w+opt.l?`Contre l'ordinateur : ${opt.w} victoire${opt.w>1?'s':''}, ${opt.l} défaite${opt.l>1?'s':''}`:'';
    const mn=$q('#bl-menu');mn.querySelector('[data-v=aid]').textContent=`Aide à la visée : ${opt.aid?'oui':'non'}`;mn.querySelector('[data-v=snd]').textContent=`Son : ${opt.snd?'oui':'non'}`}
  function powUi(){$q('#bl-pf').style.width=(pw*100)+'%';$q('#bl-pt').textContent=pw>0.01?`Force ${Math.round(pw*100)} %`:'Glisse → pour la force, relâche pour jouer'}
  // ---------- ordinateur : il essaie des coups avec la même physique et garde le meilleur
  function clone(){return{b:S.b.map(b=>({id:b.id,x:b.x,y:b.y,vx:0,vy:0,wx:0,wy:0,wz:0,on:b.on,st:true,th:[0,0,0]})),live:false}}
  function simulate(T,a,V,sa,sb){const c=T.b[0];strike(c,a,V,sa,sb);const e={first:null,pots:[],cush:false};for(let i=0;i<6000;i++)if(!step(T,0.002,e))break;return e}
  function clearPath(T,x0,y0,x1,y1,skip){const dx=x1-x0,dy=y1-y0,l2=dx*dx+dy*dy;for(const b of T.b){if(!b.on||skip.includes(b.id))continue;let t=((b.x-x0)*dx+(b.y-y0)*dy)/l2;if(t<0||t>1)continue;const px=x0+t*dx-b.x,py=y0+t*dy-b.y;if(px*px+py*py<(2*R)**2*0.98)return false}return true}
  function targets(){const mg=g.pl[g.turn].g;if(g.brk)return S.b.filter(b=>b.on&&b.id);if(!mg)return S.b.filter(b=>b.on&&b.id&&b.id!==8);const r=S.b.filter(b=>b.on&&grpOf(b.id)===mg);return r.length?r:S.b.filter(b=>b.id===8&&b.on)}
  function plans(){const c=cue(),out=[];if(g.brk){out.push({x:g.bih?HX*0.8:c.x,y:g.bih?W/2+(frand()-0.5)*0.2:c.y,break:true});return out}
    for(const t of targets())for(const P of PK){const tx=P.ax-t.x,ty=P.ay-t.y,tl=Math.hypot(tx,ty),ux=tx/tl,uy=ty/tl,gx=t.x-ux*2*R,gy=t.y-uy*2*R;
      const T=clone();if(!clearPath(T,t.x,t.y,P.ax,P.ay,[0,t.id]))continue;
      let cx=c.x,cy=c.y;if(g.bih){const d=0.22+frand()*0.15;cx=gx-ux*d;cy=gy-uy*d;if(g.kitchen&&cx>HX)continue;if(!freeAt(cx,cy,c))continue}
      const ax=gx-cx,ay=gy-cy,al=Math.hypot(ax,ay),cs=(ax*ux+ay*uy)/al;if(cs<0.26)continue;if(!clearPath(T,cx,cy,gx,gy,[0,t.id]))continue;
      out.push({x:cx,y:cy,a:Math.atan2(ay,ax),dist:al+tl/Math.max(0.3,cs),cs,t:t.id})}
    return out}
  function score(e,T){const save={...g,pl:g.pl.map(p=>({...p}))};const r=judge(e,save,T);if(r.win!=null)return r.win===g.turn?1e5:-1e5;if(r.foul)return-800;
    let s=0;if(r.cont){s=400+e.pots.length*40;const c=T.b[0],mg=r.assign||g.pl[g.turn].g;for(const t of T.b){if(!t.on||!t.id||mg&&grpOf(t.id)!==mg)continue;for(const P of PK)if(clearPath(T,c.x,c.y,t.x,t.y,[0,t.id])&&clearPath(T,t.x,t.y,P.ax,P.ay,[0,t.id])){s+=25;break}}}
    return s+frand()*5}
  function maybeAI(){if(!g||g.over||mode!=='ai'||!g.pl[g.turn].ai||phase!=='aim')return;phase='ai';setClr();E.say('L\'ordinateur réfléchit…');need=true;
    const ps=plans(),tries=[];for(const p of ps){if(p.break){tries.push({...p,a:Math.atan2(W/2-p.y,FX-p.x)+(frand()-0.5)*0.004,V:7.6+frand()*0.6,sa:0,sb:-0.05});continue}
      const base=Math.min(5.2,0.9+p.dist*1.6);for(const f of[0.85,1.25])for(const sb of[0,0.3,-0.3])tries.push({...p,V:base*f,sa:0,sb})}
    if(!tries.length){const c=cue();for(let k=0;k<24;k++)tries.push({x:c.x,y:c.y,a:k/24*Math.PI*2,V:1.5+frand()*2,sa:0,sb:0,safe:true});if(g.bih)tries.forEach(t=>{t.x=g.kitchen?HX*0.7:L/2;t.y=W/2})}
    let i=0,best=null;const work=()=>{if(!alive||phase!=='ai')return;const t0=performance.now();
      while(i<tries.length&&performance.now()-t0<14){const t=tries[i++],T=clone();T.b[0].x=t.x;T.b[0].y=t.y;const e=simulate(T,t.a,t.V,t.sa,t.sb),sc=score(e,T);if(!best||sc>best.sc)best={...t,sc}}
      if(i<tries.length){think=setTimeout(work,0);return}
      aiPlay(best)};think=setTimeout(work,350)}
  function aiPlay(p){const c=cue();if(g.bih){c.x=p.x;c.y=p.y;c.dirty=true}
    const err=(frand()+frand()+frand()-1.5)*0.009,target=p.a+err,from=ang,d=((target-from+Math.PI*3)%(Math.PI*2))-Math.PI,t0=performance.now();phase='aimai';
    const pv=Math.min(1,Math.pow(Math.max(0,(p.V*(1+(frand()-0.5)*0.06)-0.35)/8.2),1/1.5));
    const anim=()=>{if(!alive)return;const k=Math.min(1,(performance.now()-t0)/700);ang=from+d*(1-Math.pow(1-k,3));pw=pv*Math.max(0,(k-0.5)*2);need=true;
      if(k<1)think=setTimeout(anim,16);else{tip={a:p.sa*2,b:p.sb*2};phase='aim';shoot(pv);tip={a:0,b:0};spinUi()}};anim()}
  // ---------- en ligne avec les potes : le joueur qui tire calcule le coup et l'envoie ;
  // les autres le rejouent avec la même physique puis prennent la position finale du tireur
  const gpack=()=>({t:g.turn,p:[g.pl[0].g||'',g.pl[1].g||''],o:g.open?1:0,k:g.brk?1:0,h:g.bih?1:0,c:g.kitchen?1:0,v:g.over?(g.win|0):-1,f:g.fb|0});
  function gunpack(o){if(!o||typeof o!=='object')return null;const b01=x=>x===1||x===0?x:null,gr=x=>x==='p'||x==='r'?x:null;
    if(![0,1].includes(o.t)||!Array.isArray(o.p)||o.p.length!==2||[o.o,o.k,o.h,o.c].some(x=>b01(x)==null)||![-1,0,1].includes(o.v))return null;
    const sn=NT.seats;return{pl:[0,1].map(i=>({n:sn[i]?sn[i].name:'Joueur',me:!!sn[i]&&sn[i].pid===E.net.me,g:gr(o.p[i]),ai:false,rm:NT.seat!==i})),
      turn:o.t,open:!!o.o,brk:!!o.k,bih:!!o.h,kitchen:!!o.c,over:o.v>=0,win:o.v>=0?o.v:undefined,clr:false,fb:[0,1].includes(o.f)?o.f:0}}
  const fin=(x,a)=>Number.isFinite(x)&&Math.abs(x)<=a;
  function okRec(r){if(!r||typeof r!=='object'||typeof r.m!=='string'||!Number.isInteger(r.n)||r.n<1||r.n>1e7)return false;
    if(r.pre&&(!unsnapB(r.pre.b)||!r.pre.g))return false;if(r.post&&(!unsnapB(r.post.b)||!r.post.g||r.post.ms!=null&&typeof r.post.ms!=='string'))return false;
    if(r.shot&&!(fin(r.shot.a,7)&&fin(r.shot.v,10)&&r.shot.v>0&&fin(r.shot.sa,0.6)&&fin(r.shot.sb,0.6)&&r.pre))return false;return!!(r.post||r.shot)}
  function netPub(){if(!NT||!E.net)return;E.net.put('bl',{j:NT.j,r:NT.fly||NT.cur||null,a:NT.aim||null})}
  function loadB(str,glide){const q=unsnapB(str);if(!q)return;for(const b of S.b){const v=q[b.id];b.vx=b.vy=b.wx=b.wy=b.wz=0;b.st=true;b.drop=null;b.dirty=true;
      if(!v){b.on=false;b.gl=null;continue}const far=!b.on||Math.hypot(v.x-b.x,v.y-b.y)<0.0005;b.on=true;if(glide&&!far)b.gl={x0:b.x,y0:b.y,x1:v.x,y1:v.y,t:0};else{b.gl=null;b.x=v.x;b.y=v.y}}}
  function applyRec(r,glide){const G=gunpack(r.post.g);if(!G)return;loadB(r.post.b,glide);g=G;ang=ang||0;pw=0;powUi();
    phase=g.over?'over':'aim';const ms=typeof r.post.ms==='string'?r.post.ms.slice(0,240):'';
    const mine=!g.over&&!g.pl[g.turn].rm;E.say(esc(ms)+(mine?' · <b>à toi</b>':''),g.over?(g.win===NT.seat?'good':''):mine?'good':'');panels();need=true;svPub()}
  function netDone(msg){if(mode!=='net'||!NT||!NT.fly)return;NT.fly.post={b:snapB(S.b),g:gpack(),ms:String(msg).slice(0,240)};NT.cur=NT.fly;NT.fly=null;netPub();svPub()}
  function netRack(){if(!NT||NT.seat<0||NT.seats.length<2)return;const n=(NT.cur?NT.cur.n:0)+1,fb=NT.cur&&NT.cur.post&&NT.cur.post.g?1-((NT.cur.post.g.f)|0):0;
    rack();g=gunpack({t:fb,p:['',''],o:1,k:1,h:1,c:1,v:-1,f:fb});
    NT.cur={m:NT.mid,n,post:{b:snapB(S.b),g:gpack(),ms:`Nouvelle partie · casse : ${NT.seats[fb].name}`}};NT.fly=null;netPub();applyRec(NT.cur,false)}
  function startNet(){mode='net';clearTimeout(think);NT={j:Date.now(),seats:[],seat:-1,mid:'',cur:null,fly:null,rep:null,aim:null,lastA:'',iv:0};g=null;rack();
    $q('#bl-modes').hidden=true;$q('#bl-rk').hidden=true;phase='netwait';E.say('Connexion à la table de billard…');netPub();NT.iv=setInterval(netTick,150);netTick();need=true}
  function stopNet(){if(!NT)return;clearInterval(NT.iv);NT=null;if(E.net)E.net.put('bl',null)}
  function netTick(){if(!alive||!NT||mode!=='net')return;const me=E.net.me;
    const all=[{pid:me,name:E.net.myName,bl:{j:NT.j,r:NT.fly||NT.cur,a:NT.aim}},...E.net.others().filter(o=>o.cg==='billard'&&o.bl&&Number.isFinite(o.bl.j)).map(o=>({pid:o.pid,name:o.name,bl:o.bl}))];
    all.sort((a,b)=>a.bl.j-b.bl.j||(a.pid<b.pid?-1:1));const seats=all.slice(0,2),mid=seats.length===2?seats[0].pid+'.'+seats[1].pid:'',seat=seats.findIndex(x=>x.pid===me);
    if(mid!==NT.mid){const had=!!NT.mid;Object.assign(NT,{mid,seats,seat,cur:null,fly:null,rep:null,aim:null});
      if(!mid){g=null;rack();phase='netwait';E.say(had?"Ton adversaire a quitté la table · en attente d'un pote":"En attente d'un pote · il doit ouvrir le Coin billard et choisir « En ligne avec tes potes »");panels();need=true;netPub();return}}
    NT.seats=seats;NT.seat=seat;if(!mid)return;
    if(g)g.pl.forEach((p,i)=>{if(seats[i]&&p.n!==seats[i].name){p.n=seats[i].name;panels()}});
    if(NT.fly)return;
    let best=null;for(const p of all){const r=p.bl.r;if(!okRec(r)||r.m!==mid)continue;if(!best||r.n>best.n||r.n===best.n&&r.post&&!best.post)best=r}
    if(!best){if(seat===0&&!NT.cur)netRack();else if(phase==='netwait'){E.say(`Partie contre ${esc(seats[1-Math.max(0,seat)].name)} · on prépare la table…`);phase='netready'}return}
    const curN=NT.cur?NT.cur.n:0;
    if(best.n>curN||best.n===curN&&best.post&&NT.cur&&!NT.cur.post){const prevOk=NT.cur&&NT.cur.post,next=best.n===curN+1;NT.cur=JSON.parse(JSON.stringify(best));
      if(best.shot&&next&&prevOk&&phase!=='run'&&phase!=='stroke'){const G=gunpack(best.pre.g);if(G){loadB(best.pre.b,false);g=G;NT.rep=best.n;
          const p=Math.min(1,Math.pow(Math.max(0,(best.shot.v-0.35)/8.2),1/1.5));ang=best.shot.a;pw=p;stroke={t:0,d:0.07+0.06*(1-p),from:0.012+p*0.22,off:0.012+p*0.22};phase='stroke';ac();
          E.say(`${esc(g.pl[g.turn].n)} joue…`);panels();need=true}}
      else if((phase==='run'||phase==='stroke')&&NT.rep===best.n){}
      else if(best.post){NT.rep=null;applyRec(NT.cur,phase!=='netwait'&&phase!=='netready')}
      else if(best.pre){const G=gunpack(best.pre.g);if(G){loadB(best.pre.b,false);g=G;phase='repwait';panels();need=true}}
      netPub();return}
    if(phase==='repwait'&&NT.cur&&NT.cur.post){applyRec(NT.cur,true);return}
    // visée en direct : le tireur envoie l'angle, la force et la place de la blanche ; les autres voient sa queue bouger
    if(myTurn()){const c=cue(),a={n:curN,a:+ang.toFixed(4),p:+pw.toFixed(3),x:+c.x.toFixed(4),y:+c.y.toFixed(4)},k=JSON.stringify(a);if(k!==NT.lastA){NT.lastA=k;NT.aim=a;netPub()}}
    else if(g&&!g.over&&phase==='aim'){const sh=all.find(p=>seats[g.turn]&&p.pid===seats[g.turn].pid),a=sh&&sh.bl.a;
      if(a&&a.n===curN&&fin(a.a,7)&&fin(a.p,1)){ang=a.a;pw=Math.max(0,a.p);if(g.bih&&fin(a.x,3)&&fin(a.y,2)){const c=cue();c.x=Math.max(R,Math.min(L-R,a.x));c.y=Math.max(R,Math.min(W-R,a.y))}need=true}}}
  // ---------- commandes
  const evPt=e=>{const r=cv.getBoundingClientRect();return toW(e.clientX-r.left,e.clientY-r.top)};
  cv.addEventListener('pointerdown',e=>{if(!myTurn())return;ac();const[x,y]=evPt(e),c=cue();cv.setPointerCapture(e.pointerId);
    const near=Math.hypot(x-c.x,y-c.y)<Math.max(3*R,26/view.s);if(g.bih&&near){drag='cue'}else{drag='aim';ang=Math.atan2(y-c.y,x-c.x)}need=true;e.preventDefault()});
  cv.addEventListener('pointermove',e=>{if(!drag)return;const[x,y]=evPt(e),c=cue();
    if(drag==='cue'){let nx=Math.max(R,Math.min((g.kitchen?HX:L-R),x)),ny=Math.max(R,Math.min(W-R,y));if(freeAt(nx,ny,c)){c.x=nx;c.y=ny}}
    else{const d=Math.hypot(x-c.x,y-c.y);if(d>R*0.5)ang=Math.atan2(y-c.y,x-c.x)}need=true});
  const endDrag=()=>{drag=null};cv.addEventListener('pointerup',endDrag);cv.addEventListener('pointercancel',endDrag);
  // barre de force
  const pb=$q('#bl-pow');let px0=null;
  pb.addEventListener('pointerdown',e=>{if(!myTurn())return;ac();pb.setPointerCapture(e.pointerId);px0=e.clientX;pw=0;powUi();need=true;e.preventDefault()});
  pb.addEventListener('pointermove',e=>{if(px0==null)return;pw=Math.max(0,Math.min(1,(e.clientX-px0)/(pb.clientWidth*0.8)));powUi();need=true});
  pb.addEventListener('pointerup',()=>{if(px0==null)return;px0=null;if(pw>=0.03)shoot(pw);else{pw=0;powUi();need=true}});
  pb.addEventListener('pointercancel',()=>{px0=null;pw=0;powUi();need=true});
  pb.addEventListener('keydown',e=>{if(!myTurn())return;if(e.key==='ArrowRight'||e.key==='ArrowUp'){pw=Math.min(1,pw+0.05);powUi();need=true;e.preventDefault()}
    else if(e.key==='ArrowLeft'||e.key==='ArrowDown'){pw=Math.max(0,pw-0.05);powUi();need=true;e.preventDefault()}else if(e.key==='Enter'||e.key===' '){e.preventDefault();if(pw>=0.03)shoot(pw)}});
  // effet
  const sp=$q('#bl-spin');let spd=false;
  function spinUi(){const t=$q('#bl-tip');t.style.left=50+tip.a*38+'%';t.style.top=50-tip.b*38+'%'}
  const setSpin=e=>{const r=sp.getBoundingClientRect();let a=((e.clientX-r.left)/r.width-0.5)/0.38,b=-((e.clientY-r.top)/r.height-0.5)/0.38;const l=Math.hypot(a,b);if(l>1){a/=l;b/=l}tip={a,b};spinUi()};
  sp.addEventListener('pointerdown',e=>{spd=true;sp.setPointerCapture(e.pointerId);setSpin(e);e.preventDefault()});sp.addEventListener('pointermove',e=>{if(spd)setSpin(e)});
  sp.addEventListener('pointerup',()=>spd=false);sp.addEventListener('dblclick',()=>{tip={a:0,b:0};spinUi()});
  sp.addEventListener('keydown',e=>{const k={ArrowUp:[0,.2],ArrowDown:[0,-.2],ArrowLeft:[-.2,0],ArrowRight:[.2,0]}[e.key];if(!k)return;e.preventDefault();tip={a:Math.max(-1,Math.min(1,tip.a+k[0])),b:Math.max(-1,Math.min(1,tip.b+k[1]))};spinUi()});
  let rep=0;const fine=d=>{if(!myTurn())return;ang+=d*0.0022;need=true};
  m.querySelectorAll('[data-z=bla]').forEach(b=>{b.addEventListener('pointerdown',e=>{const d=+b.dataset.v;fine(d);clearInterval(rep);let n=0;rep=setInterval(()=>{n++;fine(d*(n>12?3:1))},70);e.preventDefault()});
    ['pointerup','pointerleave','pointercancel'].forEach(t=>b.addEventListener(t,()=>clearInterval(rep)))});
  const H=E.H;H.bla=()=>{};
  H.blm=t=>{if(t.dataset.v==='net'){if(E.net)startNet();return}stopNet();newGame(t.dataset.v)};
  H.blo=()=>{const mn=$q('#bl-menu');mn.hidden=!mn.hidden};
  H.blx=t=>{const v=t.dataset.v;if(v==='aid')opt.aid=!opt.aid;else if(v==='snd')opt.snd=!opt.snd;
    else if(v==='new'){clearTimeout(think);if(mode==='net'){if(NT&&NT.seat>=0&&(!g||g.over||confirm('Recommencer la partie pour vous deux ?')))netRack();else if(NT&&NT.seat<0)E.toast('Tu regardes la partie : seuls les deux joueurs peuvent la relancer.')}else newGame()}
    else if(v==='mode'){clearTimeout(think);stopNet();mode=null;phase='menu';g=null;$q('#bl-modes').hidden=false;rack();E.say('Choisis un mode de jeu');if(E.sv)E.sv(null)}
    else if(v==='rack'){clearTimeout(think);rack();g.bih=true;g.kitchen=true;phase='aim';E.say('Billes replacées · casse quand tu veux')}
    E.save();$q('#bl-menu').hidden=true;panels();need=true};
  const ro=new ResizeObserver(()=>{layout()});ro.observe(wrap);addEventListener('resize',layout);
  rack();E.say('Choisis un mode de jeu');panels();layout();raf=requestAnimationFrame(frame);
  window.Billard._t={NT:()=>NT,mode:()=>mode,myTurn,S:()=>S,g:()=>g,phase:()=>phase,aim:a=>{ang=a;need=true},shoot,spin:(a,b)=>{tip={a,b}},cue,place:(x,y)=>{const c=cue();if(freeAt(x,y,c)){c.x=x;c.y=y}},step:(T,n)=>{for(let i=0;i<n;i++)step(T,0.001,null)},strike,powV,judge,PK,L,W,R};
  return()=>{alive=false;stopNet();cancelAnimationFrame(raf);clearTimeout(think);clearInterval(rep);ro.disconnect();removeEventListener('resize',layout)}}
window.Billard={mount,mini};
})();
