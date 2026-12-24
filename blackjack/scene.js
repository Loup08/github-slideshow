/* La table en 3D : décor et croupière rendus dans Blender (images de gestes), cartes, jetons et anneaux posés
   dans la même perspective. Le jeu (index.html) donne l'état de la table, la scène le joue dans l'ordre. */
(()=>{
const D='scene/',FPS=24,TAU=Math.PI*2;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,io=x=>x*x*(3-2*x),out=x=>1-(1-x)**3;
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const $=i=>document.getElementById(i),el=(c,t='div')=>{const e=document.createElement(t);e.className=c;return e};
let root,c0,c1,g0,g1,plan,lab,bg=null,G=null,P=null,W=1,H=1,S=1,X0=0,Y0=0,K=1,raf=0,last=0,barH=0,Wa=0,Ha=0;
let rate=1.15,view=null,queue=[],now=null,waiters=[],onIdle=null,loaded=false;
const off=document.createElement('canvas'),gx=off.getContext('2d');

/* ---------- perspective : point du tapis (x, hauteur, z) en décimètres -> pixels */
const W2=1/2,pt=(x,z,y=0)=>{const q=P.map(r=>r[0]*x+r[1]*y+r[2]*z+r[3]);return[X0+q[0]/q[2]*S,Y0+q[1]/q[2]*S,S*P[0][0]/q[2]]};
// matrice d'un petit plan : origine o, axes u et v (en décimètres par pixel de l'élément)
function m3(o,u,v){const f=(a,w)=>P.map(r=>r[0]*a[0]+r[1]*a[1]+r[2]*a[2]+r[3]*w),a=f(u,0),b=f(v,0),c=f(o,1),X=q=>S*q[0]+X0*q[2],Y=q=>S*q[1]+Y0*q[2];
  return`matrix3d(${X(a)},${Y(a)},0,${a[2]},${X(b)},${Y(b)},0,${b[2]},0,0,1,0,${X(c)},${Y(c)},0,${c[2]})`}
const CW=126,CH=176;let HC=1.45;
// carte : centre (x,z), hauteur y, angle a autour de la verticale, retournement f (0 dos, 1 face), penche i, taille s
function place(c){const s=c.s*HC/CH,t=(1-c.f)*Math.PI,ca=Math.cos(c.a),sa=Math.sin(c.a),ct=Math.cos(t),st=Math.sin(t);
  let u=[ca*ct,st,-sa*ct];const v=[sa,-(c.i||0),ca];const o=[c.x-(u[0]*CW+v[0]*CH)*s/2,c.y-(u[1]*CW+v[1]*CH)*s/2+Math.abs(st)*CW*s/2,c.z-(u[2]*CW+v[2]*CH)*s/2];
  c.e.style.transform=m3(o,u.map(q=>q*s),v.map(q=>q*s));const dos=ct<0;if(dos!==c.dos){c.dos=dos;c.e.classList.toggle('dos',dos)}
  c.e.style.zIndex=c.zi+(c.vol?500:0);const h=Math.max(0,c.y);c.e.style.boxShadow=`0 ${(1+h*10).toFixed(1)}px ${(5+h*26).toFixed(1)}px rgba(0,0,0,${(.55-Math.min(.25,h*.2)).toFixed(2)})`}

/* ---------- gestes de la croupière */
const clips={},PRET={};
const bmp=b=>window.createImageBitmap?createImageBitmap(b):new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=ko;i.src=URL.createObjectURL(b)});
async function charge(n){const c=G.clips[n],r=await fetch(D+n+'.webp');if(!r.ok)throw Error(n);const b=await r.blob();
  clips[n]={n:c.n,f:c.f.map(f=>({b:b.slice(f.o,f.o+f.l,'image/webp'),x:f.x,y:f.y,w:f.w,h:f.h,m:f.ml?b.slice(f.mo,f.mo+f.ml,'image/webp'):null,mb:f.m}))}}
const cache=new Map();
// une image fermée ne doit plus jamais être dessinée ; celle qui est à l'écran reste ouverte
function ferme(q){if(q===(vu&&vu.e)||q===(prev&&prev.e))return;const{a,m}=q;q.a=null;q.m=null;q.f0=1;a&&a.close&&a.close();m&&m.close&&m.close()}
const couvert=()=>document.documentElement.classList.contains('cz-lock');
function img(n,i){const k=n+i,c=clips[n];let e=cache.get(k);if(!e){const f=c.f[i];e={f,a:null,m:null};cache.set(k,e);
    bmp(f.b).then(x=>{e.f0?x.close&&x.close():e.a=x});if(f.m)bmp(f.m).then(x=>{e.f0?x.close&&x.close():e.m=x});else e.m=false;
    if(cache.size>40){const o=cache.keys().next().value,q=cache.get(o);cache.delete(o);ferme(q)}}
  else{cache.delete(k);cache.set(k,e)}return e}
let cur={n:'repos',t:0},prev=null,prevK=0,vu=null;
function avance(n,i,boucle){const c=clips[n];if(!c)return;for(let j=0;j<7;j++){const q=i+j;if(q<c.n)img(n,q);else if(boucle)img(n,q%c.n)}}
function joue(n,o={}){return new Promise(ok=>{if(!clips[n]||document.hidden){o.lache&&o.lache();ok();return}
  if(vu&&!(o.suite)){prev=vu;prevK=1}cur={n,t:0,ok,o,r:o.r||1}})}
function dessine(){const c=cur,k=clips[c.n];g0.setTransform(1,0,0,1,0,0);
  g0.drawImage(bg,X0*K-bg.width/bg.height*S*K/2,Y0*K,bg.width/bg.height*S*K,S*K);
  const bw=bg.width/bg.height*S*K,gl=X0*K-bw/2,gr=gl+bw;if(gl>0||gr<c0.width){g0.fillStyle='#050304';const F=bw*.10;for(const[a,b,d]of[[gl,gl+F,0],[gr,gr-F,1]]){if(d?gr>=c0.width:gl<=0)continue;const q=g0.createLinearGradient(a,0,b,0);q.addColorStop(0,'#050304');q.addColorStop(1,'#05030400');g0.fillStyle='#050304';d?g0.fillRect(gr-1,0,c0.width-gr+1,c0.height):g0.fillRect(0,0,gl+1,c0.height);g0.fillStyle=q;g0.fillRect(Math.min(a,b),0,F,c0.height)}}
  if(!k)return;const i=Math.min(k.n-1,Math.floor(c.t));let e=img(c.n,i);avance(c.n,i,c.n==='repos');
  if(!e.a||e.m===null)e=vu&&cache.has(vu.k)?vu.e:e;else vu={e,k:c.n+i};
  const pose=(g,e,al)=>{if(!e||!e.a)return;const f=e.f,q=S*K/G.h;g.globalAlpha=al;g.drawImage(e.a,X0*K+(f.x-G.w/2)*q,Y0*K+f.y*q,f.w*q,f.h*q);g.globalAlpha=1};
  if(prevK>0&&prev){pose(g0,prev.e,1);pose(g0,e,1-prevK)}else pose(g0,e,1);
  g1.clearRect(0,0,c1.width,c1.height);
  if(e.a&&e.m){const f=e.f,b=f.mb,q=S*K/G.h;off.width=b[2];off.height=b[3];gx.globalCompositeOperation='copy';gx.drawImage(e.m,0,0,b[2],b[3]);gx.globalCompositeOperation='source-in';gx.drawImage(e.a,f.x-b[0],f.y-b[1]);
    g1.globalAlpha=1-Math.max(0,prevK);g1.drawImage(off,X0*K+(b[0]-G.w/2)*q,Y0*K+b[1]*q,b[2]*q,b[3]*q);g1.globalAlpha=1}}

/* ---------- cartes, jetons, anneaux */
const cards=new Map(),anims=new Set();let zi=1,spots=[],flying=0;
const NOMS='A 2 3 4 5 6 7 8 9 10 V D R'.split(' '),COUL='shdc';
const src=c=>D+'c/'+NOMS[c%13]+COUL[Math.floor(c/13)]+'.webp';
function carte(id,c){const e=el('k3 dos');e.innerHTML=`<img alt="" src="${src(c)}" draggable=false><b></b>`;e.setAttribute('role','img');e.setAttribute('aria-label',NOMS[c%13]+' '+['pique','cœur','carreau','trèfle'][Math.floor(c/13)]);e.style.visibility='hidden';plan.appendChild(e);
  const k={id,c,e,x:0,z:0,y:0,a:0,f:0,s:1,zi:zi++,dos:true,vis:false};cards.set(id,k);return k}
function anim(d,f,fin){return new Promise(ok=>{if(document.hidden||calm&&d<200){f(1);fin&&fin();ok();return}const a={t:0,d:d/rate,f,fin:()=>{fin&&fin();ok()}};anims.add(a)})}
function glisse(k,to,d=360,lift=.55){const s={x:k.x,z:k.z,a:k.a,f:k.f,s:k.s};k.vol=1;return anim(d,p=>{const q=out(p);k.x=mix(s.x,to.x,q);k.z=mix(s.z,to.z,q);k.a=mix(s.a,to.a,q);k.s=mix(s.s,to.s,q);k.f=mix(s.f,to.f??1,io(clamp(p*1.15,0,1)));k.y=lift*Math.sin(Math.PI*p);if(p>=1)k.vol=0;place(k)})}
const bx=(n,i)=>n<=1?0:(n>3?1.70:3.15)*((n-1)/2-i),
  bz=(n,i)=>7.34-.30*Math.abs(bx(n,i)/3.15)**2,rz=(n,i)=>9.02-.22*Math.abs(bx(n,i)/3.3)**2;
function cases(v){const L=[],n=v.boxes.length,sc=n>3?.74:1.18;
  v.dealer.forEach((k,j)=>{const m=v.dealer.length,pas=Math.min(.80,3.0/Math.max(1,m-1));L.push({k,d:'b',x:(j-(m-1)/2)*pas,z:4.40,a:0,s:1})});
  v.boxes.forEach((b,i)=>{const h=b.hands.length,x0=bx(n,i),z0=bz(n,i),s1=sc*(h<2?1:h===2?.80:h===3?.66:.56),pit=(n>3?1.7:n>1&&Math.abs(x0)>1?2.36:3.0)/Math.max(1,h);
    b.hands.forEach((q,j)=>{const m=q.cards.length,pas=Math.min(.44*s1,(pit-1.036*s1)/Math.max(1,m-1)||1),xh=x0+(h>1?((h-1)/2-j)*pit:0);
      q.cards.forEach((k,t)=>L.push({k,d:x0>1?'d':x0<-1?'g':'c',x:xh+(t-(m-1)/2)*Math.max(.16,pas),z:z0+t*.015,a:-.035*x0,s:s1,bi:i,hi:j}))})});return L}
const T1={b:'donne_b',d:'donne_d',c:'donne_c',g:'donne_g'};
let main=false;   // sa main est sur le sabot
const push=(f)=>{queue.push(f);pompe()};
let pomp=false;async function pompe(){if(pomp)return;pomp=true;try{while(queue.length){const f=queue.shift();try{await f()}catch(e){console.warn('scène',e)}
    if(!queue.length&&main){await joue('rend',{suite:1});main=false}}}finally{pomp=false;repos()}}
function repos(){const h=envie;envie='';if(h&&clips[h]&&!document.hidden){if(vu){prev=vu;prevK=1}cur={n:h,t:0}}else if(cur.n!=='repos'&&!(cur.libre)){if(vu){prev=vu;prevK=1}cur={n:'repos',t:0}}cur.libre=1;const w=waiters;waiters=[];w.forEach(f=>f());majus();onIdle&&onIdle()}
async function donne(c){const k=cards.get(c.k.id);if(!k||k.vis)return;const q=G.lache[c.d];
  if(!main&&clips.prend){await joue('prend');main=true}
  let ok;const pose=new Promise(r=>ok=r);const part=()=>{if(k.vis)return;const z=cible.get(c.k.id)||c;Object.assign(k,{x:q[0],z:q[1],a:q[2],f:0,s:1,vis:true,zi:zi++});k.e.style.visibility='';place(k);son('carte');glisse(k,{...z,f:1},c.d==='b'?300:400,c.d==='b'?.75:.6).then(()=>{majus();ok()})};
  if(clips[T1[c.d]])await joue(T1[c.d],{suite:1,lache:part});else{part()}
  if(!k.vis)part();if(!queue.length)await pose}
const cible=new Map();
function sync(v){view=v;if(!G)return;const L=cases(v),vus=new Set();const nb=v.boxes.length;
  if(spots.length!==nb)anneaux(nb);
  for(const c of L)vus.add(c.k.id);
  const vieux=[...cards.values()].filter(k=>!vus.has(k.id)&&!k.part);
  if(vieux.length){vieux.forEach(k=>{k.part=true;cible.delete(k.id)});push(()=>{finGains();return ramasse(vieux)})}
  for(const c of L){const t=cible.get(c.k.id);cible.set(c.k.id,c);let k=cards.get(c.k.id);
    if(!k){k=carte(c.k.id,c.k.c);const init=!vivant||document.hidden;if(init){Object.assign(k,{x:c.x,z:c.z,a:c.a,s:c.s,f:1,vis:true});k.e.style.visibility='';place(k)}else push(()=>donne(c))}
    else if(k.vis&&t&&(Math.abs(t.x-c.x)+Math.abs(t.z-c.z)+Math.abs(t.s-c.s)>.01)&&!k.part)glisse(k,{...c,f:1},260,.12)}
  mises(v);majus();vivant=true}
let vivant=false;
async function ramasse(L){const part=()=>L.forEach((k,i)=>setTimeout(()=>glisse(k,{x:-3.85,z:2.5,a:.05*(i%3-1),s:.8,f:0},420,.35).then(()=>{k.e.remove();cards.delete(k.id)}),i*28/rate));
  son('ramasse');if(clips.ramasse&&!document.hidden)await joue('ramasse',{lache:part,a:.26,r:1.25});else part();await new Promise(r=>setTimeout(r,120))}
function anneaux(n){spots.forEach(s=>{s.r.remove();s.p.remove();s.l.remove();s.t.forEach(x=>x.remove())});spots=[];
  for(let i=0;i<n;i++){const r=el('an3','button');r.dataset.a='spot';r.dataset.v=i;const p=el('pi3'),l=el('lb3');plan.append(r);plan.append(p);lab.append(l);spots.push({r,p,l,t:[],k:n>3?.78:1.02,x:bx(n,i),z:rz(n,i),bet:-1})}
  cadre()}
const DEN=[500,100,25,10,5];
function pile(v){const L=[];let r=v;for(const d of DEN)while(r>=d&&L.length<9){L.push(d);r-=d}return L}
function mises(v){v.boxes.forEach((b,i)=>{const s=spots[i];if(!s)return;const tot=b.hands.length?b.hands.reduce((a,h)=>a+(h.res==='lose'||h.res==='bust'?0:h.bet),0):b.bet;if(s.bet===tot)return;const mont=tot>s.bet&&s.bet>=0;s.bet=tot;
  s.p.innerHTML=pile(tot).map((d,j)=>`<img src="${D}mise${d}.webp" alt="" style="bottom:${j*9}%">`).join('');if(mont&&vivant){son('jeton');s.p.classList.remove('pose');void s.p.offsetWidth;s.p.classList.add('pose')}})}
const PAIE=x=>x>1?'paie_d':x<-1?'paie_g':'paie_c';
// gains : elle pousse les jetons jusqu'à la case ; humeur ensuite
function resultats(R){for(const r of R.filter(r=>r.gain>0))push(async()=>{const s=spots[r.i];if(!s)return;const e=el('pi3 vol');e.innerHTML=pile(r.gain).map((d,j)=>`<img src="${D}mise${d}.webp" alt="" style="bottom:${j*9}%">`).join('');
    const a=G.paie[PAIE(s.x).slice(-1)],go=()=>{plan.append(e);son('jeton');const de=a[0],b=a[1],f=[s.x+.75*s.k,s.z-.25];const po=(x,z)=>{const q=pt(x,z);e.style.width=e.style.height=q[2]*1.02*s.k+'px';e.style.transform=`translate(${q[0]}px,${q[1]}px) translate(-50%,-62%)`};
      po(...de);anim(330,p=>po(mix(de[0],b[0],io(p)),mix(de[1],b[1],io(p)))).then(()=>anim(420,p=>po(mix(b[0],f[0],out(p)),mix(b[1],f[1],out(p)))))};
    gains.push(e);if(clips.paie_c)await joue(PAIE(s.x),{lache:go,a:.24,r:1.15});else{go();await new Promise(r=>setTimeout(r,700))}});
  if(R.humeur)humeur(R.humeur)}
let envie='';function humeur(h){if(calm)return;envie=h;push(async()=>{})}   // petite scène qui ne bloque pas le jeu
let gains=[];const finGains=()=>{gains.forEach(e=>{e.style.opacity=0;setTimeout(()=>e.remove(),350)});gains=[]};

/* ---------- textes au-dessus des mains (total, résultat) */
let texte=null;const tags=new Map();
function majus(){if(!view||!G||!texte||!texte.ok())return;const vus=new Set();
  const met=(key,x,z,h,cls)=>{vus.add(key);let t=tags.get(key);if(!t){t=el('tg3');lab.append(t);tags.set(key,t)}if(t.h!==h){t.innerHTML=t.h=h}t.className='tg3 '+cls;const q=pt(x,z);if(t.lw!==h){t.lw=h;t.w2=t.offsetWidth/2}t.style.left=clamp(q[0],t.w2+3,W-t.w2-3)+'px';t.style.top=q[1]+'px'};
  const vis=L=>L.filter(k=>{const c=cards.get(k.id);return c&&c.vis});
  const d=vis(view.dealer);if(d.length)met('d',0,3.56,texte.d(d),'dl');
  const n=view.boxes.length;view.boxes.forEach((b,i)=>{b.hands.forEach((h,j)=>{const k=vis(h.cards);if(!k.length)return;const m=b.hands.length,pit=(n>3?1.7:Math.abs(bx(n,i))>1?2.36:3.0)/m,x=bx(n,i)+(m>1?((m-1)/2-j)*pit:0),r=texte.h(b,i,h,j,k,!pomp);met('h'+i+'.'+j,x,bz(n,i)-.23-.725*(n>3?.74:1.18)*(m<2?1:m===2?.80:m===3?.66:.56),r[0],r[1])});
    const s=spots[i];if(s){const t=texte.s(b,i);if(s.l.h!==t[0]){s.l.innerHTML=s.l.h=t[0];const w=s.l.offsetWidth/2;s.l.style.left=clamp(pt(s.x,s.z+s.k*.64)[0],w+3,W-w-3)+'px'}s.l.className='lb3 '+t[1];s.r.disabled=!t[2];s.r.setAttribute('aria-label',t[3]);s.r.classList.toggle('vide',!s.bet)}});
  for(const[k,t]of tags)if(!vus.has(k)){t.remove();tags.delete(k)}
  for(const k of cards.values()){const c=cible.get(k.id);k.e.classList.toggle('on',!!(c&&c.bi!=null&&texte.on(c.bi,c.hi)))}}

/* ---------- cadrage */
function cadre(){if(!P||!bg)return;const r=root.getBoundingClientRect();W=r.width;H=r.height;K=Math.min(devicePixelRatio||1,2.5);const pay=W>H&&H<=520,bh=pay?0:root.querySelector('.bas').offsetHeight||0;if(W!==Wa||H!==Ha){Wa=W;Ha=H;barH=0}barH=pay?16:Math.max(barH,Math.min(bh,H*.42)); // place réservée : la plus haute barre vue, pour que la table ne bouge pas
  S=Math.min(W/.452,(H-barH+4)/.742);const as=bg.width/bg.height;if(S*as<W&&W<700)S=W/as;X0=pay?(W-330)/2:W/2;Y0=0;root.style.setProperty('--tf',clamp(S/66,9.5,14)+'px');
  const w=Math.round(W*K),h=Math.round(H*K);for(const c of[c0,c1])if(c.width!==w||c.height!==h){c.width=w;c.height=h;c.style.width=W+'px';c.style.height=H+'px'}
  for(const s of spots){const q=pt(s.x,s.z),d=s.k*1.44;s.r.style.transform=m3([s.x-d/2,0,s.z-d/2],[d/120,0,0],[0,0,d/120]);s.p.style.width=s.p.style.height=q[2]*.98*s.k+'px';s.p.style.left=q[0]+'px';s.p.style.top=q[1]+'px';const b=pt(s.x,s.z+s.k*.64);s.l.h=null;s.l.style.top=b[1]+'px'}
  const sh=$('shoe');if(sh){const q=pt(4.15,3.50);sh.style.left=q[0]+'px';sh.style.top=q[1]+'px'}
  root.style.setProperty('--fin',Y0+S+'px');cards.forEach(k=>k.vis&&place(k));tags.forEach(t=>t.lw=null);majus();sale=true}
let sale=true;
function boucle(t){raf=requestAnimationFrame(boucle);const dt=Math.min(100,t-last);last=t;if(document.hidden||!root.offsetParent&&root.offsetWidth===0)return;
  for(const a of[...anims]){a.t+=dt;const p=clamp(a.t/a.d,0,1);a.f(p);if(p>=1){anims.delete(a);a.fin()}}
  const k=clips[cur.n],i0=Math.floor(cur.t);if(prevK>0){prevK=Math.max(0,prevK-dt/150);sale=true}
  if(k&&!(calm&&cur.n==='repos')){cur.t+=dt/1000*FPS*(cur.n==='repos'?1:rate*(cur.r||1));const c=cur,o=c.o;
    if(o&&o.lache&&!c.fait&&c.t>=k.n*(o.a??G.t_l)){c.fait=1;o.lache()}
    if(c.t>=k.n){if(c.n==='repos')c.t%=k.n;else{c.t=k.n-.01;if(c.ok){const f=c.ok;c.ok=null;f()}else if(c.libre&&!pomp){prev=vu;prevK=1;cur={n:'repos',t:0}}}}
    if(Math.floor(cur.t)!==i0||cur!==c)sale=true}
  if(couvert()){if(cache.size){for(const q of cache.values())ferme(q);cache.clear()}sale=true;return}   // le salon est par-dessus : rien à dessiner, mémoire rendue
  if(sale||vu===null||(k&&vu.k!==cur.n+Math.floor(cur.t))){sale=false;dessine()}}

/* ---------- bruits (synthétisés) */
let ac=null,muet=false;
function son(n){if(muet||document.hidden)return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state!=='running')return;const t=ac.currentTime;
  const bruit=(d,f,q,v,q0=0)=>{const b=ac.createBuffer(1,ac.sampleRate*d,ac.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*(1-i/x.length)**2;const s=ac.createBufferSource();s.buffer=b;const l=ac.createBiquadFilter();l.type='bandpass';l.frequency.value=f;l.Q.value=q;const g=ac.createGain();g.gain.value=v;s.connect(l).connect(g).connect(ac.destination);s.start(t+q0)};
  const cl=(q0,f)=>{for(const[m,a]of[[1,.05],[2.76,.03],[5.4,.015]]){const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f*m;g.gain.setValueAtTime(a,t+q0);g.gain.exponentialRampToValueAtTime(1e-4,t+q0+.07/m**.5);o.connect(g).connect(ac.destination);o.start(t+q0);o.stop(t+q0+.09)}};
  if(n==='carte'){bruit(.09,3200,.7,.22);bruit(.05,900,1,.16,.17)}else if(n==='ramasse')for(let i=0;i<4;i++)bruit(.08,2400+i*300,.8,.12,i*.06);else if(n==='jeton')for(let i=0;i<3;i++)cl(i*.055,2300+Math.random()*500)}catch(e){}}
addEventListener('pointerdown',()=>{try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch(e){}},{passive:true});

/* ---------- la géante, au blackjack */
let film=null;
function filmPret(){if(film||calm)return;film=document.createElement('video');film.muted=true;film.playsInline=true;film.setAttribute('muted','');film.setAttribute('playsinline','');film.preload='auto';film.poster=D+'v-geante.webp';film.src=D+'v-geante.mp4'}
async function geante(){if(calm||document.hidden)return;filmPret();const o=el('gt3'),v=film;o.append(v);o.insertAdjacentHTML('beforeend','<img class=ti src="'+D+'titre.webp" alt="Blackjack">');root.append(o);try{v.currentTime=0}catch(e){}
  await new Promise(ok=>{let f=0;const fin=()=>{if(!f){f=1;ok()}};o.onclick=fin;v.onended=fin;void o.offsetWidth;o.classList.add('on');const p=v.play();p&&p.catch(()=>setTimeout(fin,2200));setTimeout(fin,4600)});
  o.classList.remove('on');await new Promise(r=>setTimeout(r,420));o.remove()}

window.Scene={
  async init(o){root=$('salle');c0=$('c0');c1=$('c1');g0=c0.getContext('2d',{alpha:false});g1=c1.getContext('2d');plan=$('plan');lab=$('lab');texte=o.texte;onIdle=o.idle;
    const j=fetch(D+'gestes.json').then(r=>r.json()),b=new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=ko;i.src=D+'fond.webp'});
    [G,bg]=await Promise.all([j,b]);P=G.P;HC=G.HC;new ResizeObserver(cadre).observe(root);new ResizeObserver(cadre).observe($('bar'));cadre();if(view)sync(view);
    document.addEventListener('visibilitychange',()=>{if(document.hidden){for(const a of[...anims]){anims.delete(a);a.f(1);a.fin()}if(cur.ok){const c=cur;c.o&&c.o.lache&&!c.fait&&(c.fait=1,c.o.lache());c.ok&&c.ok();c.ok=null}}sale=true});
    last=performance.now();raf=requestAnimationFrame(boucle);root.classList.add('pret');
    for(const n of G.ordre)try{await charge(n);if(n==='repos')sale=true;o.charge&&o.charge(n)}catch(e){console.warn('geste',n,e)}loaded=true;filmPret()},
  sync,resultats,finGains,cadre,pret:()=>!!G,occupe:()=>pomp,vitesse:v=>{rate={lente:.85,normale:1.35,rapide:2.1}[v]||1.2},
  humeur,geante:()=>push(geante),muet:v=>muet=v,
  calme:(max=6000)=>new Promise(ok=>{if(!pomp||document.hidden)return ok();const t=setTimeout(ok,max);waiters.push(()=>{clearTimeout(t);ok()})})};
})();
