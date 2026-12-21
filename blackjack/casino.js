/* Salon privé : les jeux d'un casino français, pour s'entraîner.
   Hasard : générateur cryptographique du navigateur (crypto.getRandomValues), tirages sans biais.
   Aucun jeu n'est truqué : chaque résultat est tiré au hasard puis payé selon les règles affichées. */
(()=>{'use strict';
const rnd=n=>{const a=new Uint32Array(1),lim=Math.floor(4294967296/n)*n;let x;do{crypto.getRandomValues(a);x=a[0]}while(x>=lim);return x%n};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rnd(i+1),x=a[i];a[i]=a[j];a[j]=x}return a};
const nf=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',minimumFractionDigits:0,maximumFractionDigits:2});
const eur=v=>nf.format(+v||0);
const r2=v=>Math.round(v*100)/100;
const $=id=>document.getElementById(id);
const esc=x=>String(x).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const sp=()=>window.Casino&&window.Casino.fast?0.04:1;
const sleep=ms=>new Promise(r=>setTimeout(r,ms*sp()));
const CH=[[1,'#7d8590'],[5,'#c62828'],[10,'#1f5fbf'],[25,'#178a4c'],[100,'#1b1b1b'],[500,'#6b2a9a']];
const chipCol=v=>{let c=CH[0][1];for(const[x,k]of CH)if(v>=x)c=k;return c};
const short=v=>v>=1000?(Math.round(v/100)/10).toString().replace('.',',')+'k':String(r2(v)).replace('.',',');
const slot=(el,a)=>{if(!el)return;const v=String(r2(a||0));if(el.dataset.v===v&&!el.classList.contains('lost'))return;el.classList.remove('lost');el.dataset.v=v;el.innerHTML=pc(a)};
const pc=v=>v>0?`<i class=cz-pc style="--c:${chipCol(v)}">${short(v)}</i>`:'';

let A=null,root=null,stop=null,busy=false,chip=5,H={},gid='',ctx=null,toastT=0;

// ---------- cartes (même dessin que la table de blackjack)
const RK=['A','2','3','4','5','6','7','8','9','10','V','D','R'],SU=['♠','♥','♦','♣'];
const PIP=(()=>{const L=0,R=100,C=50,p={2:[[C,0],[C,100]],3:[[C,0],[C,50],[C,100]],4:[[L,0],[R,0],[L,100],[R,100]]};
  p[5]=[...p[4],[C,50]];p[6]=[[L,0],[R,0],[L,50],[R,50],[L,100],[R,100]];p[7]=[...p[6],[C,25]];p[8]=[...p[7],[C,75]];
  const q=[[L,0],[R,0],[L,33.3],[R,33.3],[L,66.7],[R,66.7],[L,100],[R,100]];p[9]=[...q,[C,50]];p[10]=[...q,[C,16.7],[C,83.3]];return p})();
function face(c){const ri=c%13,r=RK[ri],s=SU[Math.floor(c/13)]+'\uFE0E',red=c>=13&&c<39;
  const mid=ri===0?`<span class=ace><span>${s}</span></span>`:ri>=10?`<span class=fc><b>${r}</b><small>${s}</small></span>`
    :`<span class=pp>${PIP[ri+1].map(([x,y])=>`<s style="left:${x}%;top:${y}%"${y>50?' class=u':''}>${s}</s>`).join('')}</span>`;
  const ix=k=>`<span class="ix${k}">${r}<small>${s}</small></span>`;
  return`<div class="card${red?' red':''}" role="img" aria-label="${r} ${SU[Math.floor(c/13)]}">${ix('')}${mid}${ix(' b')}</div>`}
const cardEl=(c,up,cls='')=>`<div class="cz-cd${up?' up':''}${cls?' '+cls:''}"><div class=cz-f>${face(c)}</div><div class=cz-b></div></div>`;
const backEl=(cls='')=>`<div class="cz-cd${cls?' '+cls:''}"><div class=cz-f></div><div class=cz-b></div></div>`;
async function flip(el,ms=380){if(!el)return;el.classList.add('up');await sleep(ms)}

// ---------- évaluation d'une main de poker de 5 cartes
const PK=['Hauteur','Paire','Double paire','Brelan','Quinte','Couleur','Full','Carré','Quinte flush','Quinte flush royale'];
const VN={14:'As',13:'Roi',12:'Dame',11:'Valet',10:'10',9:'9',8:'8',7:'7',6:'6',5:'5',4:'4',3:'3',2:'2'};
function ev(cs){const v=cs.map(c=>c%13?c%13+1:14).sort((a,b)=>b-a),s=cs.map(c=>Math.floor(c/13)),fl=s.every(x=>x===s[0]);
  const n={};for(const x of v)n[x]=(n[x]||0)+1;const g=Object.entries(n).map(([k,c])=>[c,+k]).sort((a,b)=>b[0]-a[0]||b[1]-a[1]);
  let st=g.length===5&&v[0]-v[4]===4,hi=v[0];if(g.length===5&&v[0]===14&&v[1]===5){st=true;hi=5}
  if(st&&fl)return[hi===14?9:8,hi];if(g[0][0]===4)return[7,g[0][1],g[1][1]];if(g[0][0]===3&&g[1][0]===2)return[6,g[0][1],g[1][1]];
  if(fl)return[5,...v];if(st)return[4,hi];if(g[0][0]===3)return[3,...g.map(x=>x[1])];if(g[0][0]===2&&g[1][0]===2)return[2,...g.map(x=>x[1])];
  if(g[0][0]===2)return[1,...g.map(x=>x[1])];return[0,...v]}
const cmp=(a,b)=>{const x=a[0]===9?8:a[0],y=b[0]===9?8:b[0];if(x!==y)return x-y;for(let i=1;i<Math.max(a.length,b.length);i++)if((a[i]||0)!==(b[i]||0))return(a[i]||0)-(b[i]||0);return 0};
const PL={14:"d'As",13:'de Rois',12:'de Dames',11:'de Valets'};
const pkName=e=>e[0]===0?`Hauteur ${VN[e[1]]}`:e[0]===1?`Paire ${PL[e[1]]||'de '+e[1]}`:PK[e[0]];

// ---------- cadre du salon
function toast(t){const el=$('cz-toast');if(!el)return;el.textContent=t;el.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove('on'),2600)}
function upd(){const v=H.bank?H.bank():A.bank(),b=$('cz-bank');if(b)b.textContent=eur(v);const r=$('cz-reload');if(r){const st=A.start?A.start():1000;r.hidden=v>=st/2&&v>=5;r.textContent=`Remettre à ${eur(st)}`}}
function take(x){x=r2(x);if(x<=0)return true;if(A.bank()+1e-9<x){toast('Capital insuffisant pour cette mise.');return false}A.add(-x);upd();return true}
function give(x){if(x>0)A.add(r2(x))}
function track(g,d){const D=A.data();D.net=D.net||{};D.net[g]=r2((D.net[g]||0)+d);D.n=D.n||{};D.n[g]=(D.n[g]||0)+1;A.save()}
function hist(g,x,max=40){const D=A.data();D.h=D.h||{};const h=D.h[g]=Array.isArray(D.h[g])?D.h[g]:[];h.unshift(x);h.length=Math.min(h.length,max);A.save();return h}
const H0=g=>{const D=A.data();return D.h&&Array.isArray(D.h[g])?D.h[g]:[]};
function view(m,sel){const el=m.querySelector(sel),main=$('cz-main');if(!el||!main||innerWidth>=860)return;const top=el.getBoundingClientRect().top-main.getBoundingClientRect().top+main.scrollTop-6;
  if(Math.abs(main.scrollTop-top)>30)main.scrollTo({top,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
function setBusy(b){busy=b;root&&root.classList.toggle('busy',b);const k=$('cz-back');if(k)k.disabled=b}
function say(t,cls=''){const el=$('z-say');if(!el)return;el.className='cz-say'+(cls?' '+cls:'');el.innerHTML=t}
function chipsHtml(vals=CH.map(x=>x[0])){return`<div class=cz-chips role=group aria-label="Jetons">${vals.map(v=>`<button class="cz-chip${chip===v?' on':''}" style="--c:${chipCol(v)}" data-z=chip data-v=${v} aria-pressed=${chip===v} aria-label="Jeton de ${v} €">${short(v)}</button>`).join('')}</div>`}
function winFx(amount,big){const el=document.createElement('div');el.className='cz-win'+(big?' big':'');el.innerHTML=`<b>${big?'Gros gain':'Gagné'}</b><span>+${eur(amount)}</span>`;root.appendChild(el);setTimeout(()=>el.remove(),2600*Math.max(sp(),.3));
  if(big)coins()}
function coins(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const box=document.createElement('div');box.className='cz-coins';
  box.innerHTML=Array.from({length:42},()=>`<i style="left:${rnd(100)}%;animation-delay:${rnd(900)}ms;animation-duration:${1600+rnd(1400)}ms;--s:${.6+rnd(60)/100}"></i>`).join('');root.appendChild(box);setTimeout(()=>box.remove(),3800)}

const GAMES={
  roulette:{n:'Roulette française',d:'Un seul zéro, la partage sur les chances simples, annonces Voisins, Tiers et Orphelins.',art:'<span class="art-rl"><i></i></span>'},
  boule:{n:'La Boule',d:'Le jeu né dans les casinos français : neuf numéros, le 5 joue le rôle du zéro.',art:'<span class="art-bo">'+[1,2,3,4,5,6,7,8,9].map(n=>`<i class=b${n}>${n}</i>`).join('')+'</span>'},
  slots:{n:'Machine à sous',d:'Trois rouleaux, cinq lignes, jackpot sur trois diamants. Retour joueur 94,9 %.',art:'<span class="art-sl"><i>7</i><i>7</i><i>7</i></span>'},
  baccarat:{n:'Punto Banco',d:'Joueur, Banque ou Égalité. Sabot de 8 jeux, tirage selon le tableau officiel.',art:'<span class="art-cd"><i>9<small>♦</small></i><i class=k>8<small>♠</small></i></span>'},
  vpoker:{n:'Vidéo poker',d:'Valets ou mieux, table de paiement 9/6. Garde tes cartes et tire une fois.',art:'<span class="art-vp">'+['A','R','D','V','10'].map((x,i)=>`<i style="--i:${i}">${x}</i>`).join('')+'</span>'},
  stud:{n:'Stud Poker',d:'Cinq cartes contre la banque. La banque se qualifie avec As-Roi.',art:'<span class="art-st"><i></i><i></i><i></i><b>♠</b></span>'},
  billard:{n:'Coin billard',d:'Bille 8 contre l\'ordinateur ou à deux. Effets, rétro et bandes comme en vrai.',art:'<span class="art-bi"><i class=q></i><i class=w></i><i class=r></i><i class=y></i><i class=k></i></span>'},
  bj:{n:'Blackjack',d:'Retour à ta table de blackjack, avec le même capital.',art:'<span class="art-cd"><i>A<small>♠</small></i><i class=k>R<small>♥</small></i></span>'}
};

function frame(){root.innerHTML=`
  <div class=cz-doors aria-hidden=true><div class="cz-door l"></div><div class="cz-door r"></div><div class=cz-wel><small>Bienvenue au</small><b>Salon privé</b><em>Les jeux du casino</em></div></div>
  <header class=cz-top><button class=cz-back id=cz-back data-z=back>‹ <span id=cz-backt>Blackjack</span></button><h2 id=cz-h>Salon privé</h2>
    <div class=cz-bank><small>Capital</small><b id=cz-bank></b><button class=cz-rl id=cz-reload data-z=reload hidden>Recharger</button></div></header>
  <main class=cz-main id=cz-main></main><div class=cz-toast id=cz-toast role=status aria-live=polite></div>`;
  upd();const dr=root.querySelector('.cz-doors');
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||sp()<1)dr.remove();else{setTimeout(()=>dr.classList.add('open'),650);setTimeout(()=>dr.remove(),2300)}}

const SHARED={roulette:'rou',boule:'bou',baccarat:'bac'};
// ---------- salon en 3D (salon3d.js + three.min.js, chargés à la demande) ; la liste reste en secours
const S3K='cz-view',S3CDN='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';   // copie locale d'abord, sinon cdnjs (seul hôte permis sur la page Claude)
let s3i=0,s3gen=0;const s3load={};
const loadJs=src=>s3load[src]||(s3load[src]=new Promise((ok,ko)=>{const el=document.createElement('script');el.src=src;el.onload=ok;el.onerror=()=>{delete s3load[src];el.remove();ko(new Error(src))};document.head.appendChild(el)}));
const s3pref=()=>{try{return localStorage.getItem(S3K)}catch(e){return null}},s3set=v=>{try{localStorage.setItem(S3K,v)}catch(e){}};
const s3able=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches&&sp()>=1&&!!window.WebGLRenderingContext&&!window.Casino.no3d;
let s3bad=false;
function lobby(){if(stop){stop();stop=null}H={};gid='';ctx=null;if(A.mp)A.mp.enter('salon');$('cz-h').textContent='Salon privé';$('cz-backt').textContent='Blackjack';
  const m=$('cz-main');
  if(!s3bad&&s3able()&&s3pref()!=='list')return lobby3d(m);
  lobbyList(m)}
function lobbyTag(k){const MP=A.mp;if(!MP||k==='bj')return'';if(k==='billard')return'<i class=lb-mp>En ligne avec tes potes ou sur ce téléphone</i><i class=lb-who data-k=billard></i>';if(PKG[k])return'<i class=lb-solo>Chacun sa machine · tu vois celle des potes</i><i class=lb-who data-k='+k+'></i>';if(!SHARED[k])return'<i class=lb-solo>Chacun de son côté</i>';const n=MP.here(SHARED[k]).length;return`<i class=lb-mp>Avec tes potes${n?` · ${n} à la table`:''}</i>`}
function lobbyStat(k){const D=A.data(),net=D.net||{},nb=D.n||{};return nb[k]?`<em class="${net[k]>0?'pos':net[k]<0?'neg':''}">${nb[k]} coup${nb[k]>1?'s':''} · ${net[k]>0?'+':''}${eur(net[k])}</em>`:''}
function lobbyWho(m){const MP=A.mp;if(!MP||!MP.others)return null;const who=()=>{const L=MP.others();m.querySelectorAll('.lb-who').forEach(el=>{const n=L.filter(o=>o.cg===el.dataset.k).map(o=>o.name);el.textContent=n.length?`${n.join(', ')} ${n.length>1?'y jouent':'y joue'}`:''})};who();const iv=setInterval(who,1000);return{who,stop:()=>clearInterval(iv)}}
function lobbyList(m){s3gen++;
  const D=A.data(),net=D.net||{},nb=D.n||{},tot=Object.values(net).reduce((a,b)=>a+b,0);
  m.className='cz-main lobby';const MP=A.mp,tag=lobbyTag;
  const can3d=!s3bad&&s3able();
  m.innerHTML=`<div class=lb-hero><p class=lb-k>${MP?'Table partagée':'Accès réservé'}</p>${can3d?'<button class=lb-3d data-z=s3on>Visiter le salon en 3D</button>':''}<h3>Les jeux du casino</h3><p>${MP?"Tu joues avec ton capital de la table partagée. À la roulette, à la boule et au punto banco, tout le monde mise sur le même tirage, fait par l'appareil qui tient le sabot. La machine à sous et les pokers se jouent chacun de son côté.":"Le capital est le même qu'à ta table de blackjack en solo. Chaque tirage est fait au hasard par le générateur cryptographique de ton appareil, sans aucune triche."}</p></div>
   <div class=lb-grid>${Object.entries(GAMES).map(([k,g],i)=>`<button class="lb-tile t-${k}" data-z=go data-v=${k} style="--d:${i*70}ms"><span class=lb-art>${g.art}</span><span class=lb-tx><b>${g.n}</b><span>${g.d}</span>${tag(k)}${lobbyStat(k)}</span></button>`).join('')}</div>
   ${Object.keys(nb).length?`<p class=lb-net>Bilan au salon : <b class="${tot>0?'pos':tot<0?'neg':''}">${tot>0?'+':''}${eur(tot)}</b></p>`:''}
   <p class=lb-foot>Jeu d'entraînement, sans argent réel. Dans un vrai casino, l'avantage de la maison finit toujours par jouer : fixe-toi une limite.</p>`;
  svPut(null);
  H.s3on=()=>{s3set('3d');lobby()};
  const w=lobbyWho(m);if(w)stop=w.stop}


function lobby3d(m){const gen=++s3gen,K=Object.keys(GAMES);s3i=Math.min(s3i,K.length-1);
  m.className='cz-main s3mode';m.scrollTop=0;
  m.innerHTML=`<div class=s3-cv id=s3-cv aria-hidden=true></div><div class=s3-load id=s3-load><i></i>Ouverture du salon…</div>
   <p class=s3-hint id=s3-hint>Glisse pour passer d'un jeu à l'autre · fais glisser lentement pour regarder</p>
   <button class=s3-list data-z=s3list aria-label="Afficher la liste des jeux">☰ Liste</button>
   <section class=s3-card id=s3-card aria-live=polite>
     <button class=s3-nav data-z=s3prev aria-label="Jeu précédent">‹</button>
     <div class=s3-info><p class=s3-k id=s3-k></p><b id=s3-n></b><span id=s3-d></span><span class=s3-tag id=s3-tag></span></div>
     <button class=s3-nav data-z=s3next aria-label="Jeu suivant">›</button>
     <button class=s3-play data-z=s3play id=s3-play>Jouer</button>
     <div class=s3-dots id=s3-dots>${K.map((k,i)=>`<button data-z=s3dot data-v=${i} aria-label="${esc(GAMES[k].n)}"></button>`).join('')}</div>
   </section>`;
  let view=null,w=null;const card=$('s3-card');
  const show=i=>{s3i=i;const k=K[i],g=GAMES[k];$('s3-k').textContent=`${i+1} / ${K.length}`;$('s3-n').textContent=g.n;$('s3-d').textContent=g.d;$('s3-tag').innerHTML=lobbyTag(k)+lobbyStat(k);
    $('s3-play').textContent=k==='bj'?'Retour à la table':'Jouer';$('s3-play').setAttribute('aria-label',(k==='bj'?'Retour à la table de ':'Jouer à : ')+g.n);
    m.querySelectorAll('.s3-dots button').forEach((b,j)=>b.classList.toggle('on',j===i));card.classList.remove('flip');void card.offsetWidth;card.classList.add('flip');if(w)w.who()};
  const step=d=>view?(d>0?view.next():view.prev()):show((s3i+d+K.length)%K.length);
  H.s3prev=()=>step(-1);H.s3next=()=>step(1);H.s3dot=t=>{const i=+t.dataset.v;view?view.to(i):show(i)};
  H.s3play=()=>go(K[s3i]);H.key=()=>go(K[s3i]);H.s3list=()=>{s3set('list');lobby()};
  show(s3i);w=lobbyWho(m);
  stop=()=>{s3gen++;if(w)w.stop();if(view){view.destroy();view=null}};
  const fail=()=>{if(gen!==s3gen)return;s3bad=true;if(stop){stop();stop=null}lobbyList(m)};
  (window.THREE?Promise.resolve():loadJs('three.min.js').catch(()=>loadJs(S3CDN))).then(()=>loadJs('salon3d.js')).then(()=>{if(gen!==s3gen)return;
    view=window.Salon3D&&window.Salon3D.mount($('s3-cv'),{keys:K,names:Object.fromEntries(K.map(k=>[k,GAMES[k].n])),start:s3i,inset:()=>card.offsetHeight+24,onFocus:show,onPick:k=>{if(gid==='')go(k)}});
    if(!view)return fail();const ld=$('s3-load');if(ld)ld.remove();setTimeout(()=>{const h=$('s3-hint');if(h)h.classList.add('off')},6000)},fail)}

function go(k){if(k==='bj')return close();if(!G[k])return;if(stop){stop();stop=null}H={};gid=k;ctx=null;if(A.mp&&!SHARED[k])A.mp.enter(k);svPut(null);
  $('cz-h').textContent=GAMES[k].n;$('cz-backt').textContent='Salon';const m=$('cz-main');m.className='cz-main g-'+k;m.innerHTML='';m.scrollTop=0;
  stop=G[k](m)||null}

function onClick(e){const t=e.target.closest('[data-z]');if(!t||t.disabled||!root.contains(t))return;const z=t.dataset.z,v=t.dataset.v;
  if(z==='back'){if(busy)return toast('Attends la fin du coup.');gid?lobby():close();return}
  if(z==='go')return go(v);
  if(z==='reload'){if(busy)return toast('Attends la fin du coup.');const st=A.start?A.start():1000;if(A.bank()>=st)return;A.reload();setTimeout(upd,250);upd();toast(`Capital remis à ${eur(st)}.`);if(H.reload)H.reload();return}
  if(z==='chip'){chip=+v;root.querySelectorAll('.cz-chip').forEach(b=>{const on=+b.dataset.v===chip;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});if(H.chip)H.chip();return}
  if(H[z])H[z](t,e)}
function onCtx(e){const t=e.target.closest('[data-z]');if(!t||!root.contains(t)||!H.ctx)return;e.preventDefault();H.ctx(t)}
function onKey(e){if(!root)return;if(e.key==='Escape'){e.preventDefault();if(!busy)gid?lobby():close();return}
  if((e.key===' '||e.key==='Enter')&&H.key&&!e.target.closest('button,input,select')){e.preventDefault();H.key()}}

function open(api){if(root)return;A=api;css();root=document.createElement('div');root.className='cz';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Salon privé');
  document.body.appendChild(root);document.documentElement.classList.add('cz-lock');
  root.addEventListener('click',onClick);root.addEventListener('contextmenu',onCtx);addEventListener('keydown',onKey,true);
  frame();lobby();setTimeout(()=>$('cz-back')&&$('cz-back').focus({preventScroll:true}),50)}
function forceClose(){if(!root)return;busy=false;close()}
function close(){if(!root||busy)return;if(stop){stop();stop=null}root.remove();root=null;H={};gid='';document.documentElement.classList.remove('cz-lock');removeEventListener('keydown',onKey,true);A.close()}

// =====================================================================
// ROULETTE FRANÇAISE
const ORDER=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
const RED=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const colOf=n=>n===0?'v':RED.has(n)?'r':'n';
const ANN={voisins:{n:'Voisins du zéro',p:[[[0,2,3],2],[[4,7],1],[[12,15],1],[[18,21],1],[[19,22],1],[[25,26,28,29],2],[[32,35],1]]},
  tiers:{n:'Tiers du cylindre',p:[[[5,8],1],[[10,11],1],[[13,16],1],[[23,24],1],[[27,30],1],[[33,36],1]]},
  orph:{n:'Orphelins',p:[[[1],1],[[6,9],1],[[14,17],1],[[17,20],1],[[31,34],1]]},
  zero:{n:'Jeu zéro',p:[[[0,3],1],[[12,15],1],[[26],1],[[32,35],1]]}};
const units=k=>ANN[k].p.reduce((s,x)=>s+x[1],0);
const R36=Array.from({length:36},(_,i)=>i+1);
function rnums(k){if(/^n\d/.test(k))return[+k.slice(1)];
  if(k[0]==='c'){const c=+k[1];return R36.filter(n=>(n-1)%3===c-1)}if(k[0]==='d'){const d=+k[1];return R36.filter(n=>n>(d-1)*12&&n<=d*12)}
  return R36.filter({rouge:n=>RED.has(n),noir:n=>!RED.has(n),pair:n=>n%2===0,impair:n=>n%2===1,manque:n=>n<=18,passe:n=>n>18}[k])}
function rouRet(bets,ann,n){let r=0;for(const[k,a]of Object.entries(bets)){const ns=rnums(k);if(ns.includes(n))r+=a*36/ns.length;else if(n===0&&ns.length===18)r+=a/2}
  for(const x of ann)for(const[ns,u]of ANN[x.k].p)if(ns.includes(n))r+=x.u*u*36/ns.length;return r2(r)}
const rouCall=n=>n===0?'Zéro':`${n}, ${RED.has(n)?'rouge':'noir'}, ${n%2?'impair':'pair'} et ${n<=18?'manque':'passe'}`;
const RMAX=k=>/^n\d/.test(k)?250:1000;

function wheelSvg(){const C=200,sg=360/37,pt=(r,a)=>{const t=a*Math.PI/180;return(C+r*Math.sin(t)).toFixed(2)+','+(C-r*Math.cos(t)).toFixed(2)};
  const sec=(r0,r1,a0,a1)=>`M${pt(r1,a0)}A${r1} ${r1} 0 0 1 ${pt(r1,a1)}L${pt(r0,a1)}A${r0} ${r0} 0 0 0 ${pt(r0,a0)}Z`;
  let w='';ORDER.forEach((n,i)=>{const a0=i*sg-sg/2,a1=a0+sg,f=n===0?'#0f7a4a':RED.has(n)?'#b3121f':'#141414';
    w+=`<path d="${sec(144,172,a0,a1)}" fill="${f}"/><path d="${sec(116,144,a0,a1)}" fill="${f}"/><path d="${sec(116,144,a0,a1)}" fill="url(#rw-pk)"/>`;
    w+=`<text x="200" y="${200-158+4.5}" transform="rotate(${(i*sg).toFixed(2)} 200 200)" text-anchor="middle" class=rw-n>${n}</text>`;
    w+=`<path d="M${pt(116,a0)}L${pt(172,a0)}" stroke="url(#rw-gold)" stroke-width="1.3"/>`});
  const arms=[0,90,180,270].map(a=>`<g transform="rotate(${a} 200 200)"><rect x="196.5" y="146" width="7" height="44" rx="3.5" fill="url(#rw-gold)"/><circle cx="200" cy="146" r="7" fill="url(#rw-gold)"/></g>`).join('');
  const dfl=Array.from({length:8},(_,k)=>{const a=k*45+22.5;return`<path d="M0 -6 L3.2 0 L0 6 L-3.2 0Z" transform="translate(${pt(181,a)}) rotate(${a})" fill="url(#rw-gold)"/>`}).join('');
  return`<svg viewBox="0 0 400 400" class=rl-svg aria-hidden=true><defs>
    <radialGradient id=rw-wood><stop offset=".82" stop-color="#5a2c14"/><stop offset=".9" stop-color="#8a4a24"/><stop offset="1" stop-color="#2c1207"/></radialGradient>
    <radialGradient id=rw-track><stop offset=".86" stop-color="#1b0f09"/><stop offset=".95" stop-color="#3a2618"/><stop offset="1" stop-color="#140a05"/></radialGradient>
    <radialGradient id=rw-pk><stop offset=".55" stop-color="#000" stop-opacity=".55"/><stop offset=".72" stop-color="#000" stop-opacity=".25"/></radialGradient>
    <radialGradient id=rw-cone cx=".42" cy=".38"><stop offset="0" stop-color="#a8703e"/><stop offset=".6" stop-color="#6b3c1c"/><stop offset="1" stop-color="#3d1f0c"/></radialGradient>
    <linearGradient id=rw-gold x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2c0"/><stop offset=".45" stop-color="#e5bd55"/><stop offset="1" stop-color="#7d5c14"/></linearGradient>
    <radialGradient id=rw-ball cx=".35" cy=".35"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#e9e9e9"/><stop offset="1" stop-color="#9a9a9a"/></radialGradient></defs>
    <circle cx=200 cy=200 r=199 fill="url(#rw-wood)"/><circle cx=200 cy=200 r=190 fill="url(#rw-track)"/><circle cx=200 cy=200 r=173 fill="none" stroke="#000" stroke-opacity=".5" stroke-width="3"/>${dfl}
    <g id=rl-wh>${w}<circle cx=200 cy=200 r=172 fill=none stroke="url(#rw-gold)" stroke-width="1.6"/><circle cx=200 cy=200 r=144 fill=none stroke="url(#rw-gold)" stroke-width=".8"/>
    <circle cx=200 cy=200 r=116 fill="url(#rw-cone)" stroke="url(#rw-gold)" stroke-width="2.5"/><circle cx=200 cy=200 r=70 fill=none stroke="#e5bd55" stroke-opacity=".35" stroke-width="1"/>${arms}
    <circle cx=200 cy=200 r=17 fill="url(#rw-gold)"/><circle cx=200 cy=200 r=7 fill="#7d5c14"/></g>
    <circle id=rl-ball cx=200 cy=20 r=6.5 fill="url(#rw-ball)" opacity=0 /></svg>`}

function G_roulette(m){const MP=A.mp;let ctl=null;
  let bets={},ann=[],last=null,lastNum=MP?null:H0('roulette')[0],raf=0,spin=null,w=rnd(360),tPrev=0;
  const stake=()=>r2(Object.values(bets).reduce((a,b)=>a+b,0)+ann.reduce((s,x)=>s+x.u*units(x.k),0));
  const cell=(k,lab,cls,st)=>`<button class="rl-c ${cls}" data-z=rb data-k=${k} style="${st}"><span>${lab}</span><span class=cz-slot id=rc-${k}></span></button>`;
  let mat=cell('n0','0','v','grid-column:2/5;grid-row:1');
  for(let n=1;n<=36;n++)mat+=cell('n'+n,n,colOf(n),`grid-column:${(n-1)%3+2};grid-row:${Math.ceil(n/3)+1}`);
  [['manque','Manque<small>1 à 18</small>','2/6'],['pair','Pair','6/10'],['rouge','<i class=lz></i><small>Rouge</small>','10/14']].forEach(([k,l,r])=>mat+=cell(k,l,'ch'+(k==='rouge'?' cr':''),`grid-column:1;grid-row:${r}`));
  [['passe','Passe<small>19 à 36</small>','2/6'],['impair','Impair','6/10'],['noir','<i class=lz></i><small>Noir</small>','10/14']].forEach(([k,l,r])=>mat+=cell(k,l,'ch'+(k==='noir'?' cn':''),`grid-column:5;grid-row:${r}`));
  [1,2,3].forEach(c=>mat+=cell('c'+c,'Colonne','co',`grid-column:${c+1};grid-row:14`));
  [['d1','P12'],['d2','M12'],['d3','D12']].forEach(([k,l],i)=>mat+=cell(k,l+'<small>'+['1 à 12','13 à 24','25 à 36'][i]+'</small>','dz',`grid-column:${i+2};grid-row:15`));
  m.innerHTML=`<div class=rl>
    <div class=rl-left><div class=rl-wbox>${wheelSvg()}<div class=rl-res id=rl-res></div></div>
      <div class=rl-hist><small>Derniers numéros</small><div id=rl-hist></div></div><div class=cz-say id=z-say></div>${MP?'<div class=cz-who id=z-who></div>':''}</div>
    <div class=rl-right>
      <div class=rl-ann>${Object.entries(ANN).map(([k,a])=>`<button class=cz-btn2 data-z=ra data-k=${k}>${a.n}<small>${units(k)} jetons</small></button>`).join('')}</div>
      <p class=rl-annl id=rl-annl></p>
      <div class=rl-mat>${mat}</div>
      <p class=cz-rules>${MP?'Table partagée : la même bille pour tous les joueurs de la table, tirée par l\'appareil qui tient le sabot. Les jeux se font pendant le compte à rebours ; la bille part à zéro, ou dès que tous les joueurs sont prêts. ':''}Plein payé 35 pour 1 · colonne et douzaine 2 pour 1 · chances simples 1 pour 1. Sur le zéro, la moitié des mises sur les chances simples est rendue (la partage). Mise maximum : 250 € sur un plein, 1 000 € ailleurs. Appui long ou clic droit sur une case pour retirer sa mise.</p></div></div>
    <div class=cz-bar>${chipsHtml()}<div class=cz-stk><small>Mise totale</small><b id=z-stk>0 €</b></div>
      <div class=cz-acts><button class=cz-btn data-z=rclr>Effacer</button><button class=cz-btn data-z=rre>Remiser</button>${MP?'<button class="cz-btn pri" data-z=rdy id=z-rdy>Je suis prêt</button>':'<button class="cz-btn pri" data-z=rgo>Lancer la bille</button>'}</div></div>`;
  const wh=m.querySelector('#rl-wh'),ball=m.querySelector('#rl-ball'),C=200,sg=360/37;
  const bpos=(a,r)=>{const t=a*Math.PI/180;ball.setAttribute('cx',(C+r*Math.sin(t)).toFixed(2));ball.setAttribute('cy',(C-r*Math.cos(t)).toFixed(2))};
  const VI=.008; // vitesse de rotation au repos (degrés par ms)
  function frameR(ts){if(!tPrev)tPrev=ts;const dt=Math.min(64,ts-tPrev);tPrev=ts;
    if(spin){const t=ts-spin.t0,D=spin.D,L=spin.L;w=spin.w0+VI*t+spin.E*(1-Math.pow(1-Math.min(1,t/D),3));
      if(t<L){const x=t/L,e=1-(1-x)*(1-x),free=spin.BL+spin.K*360*(1-e);
        const wl=spin.w0+VI*L+spin.E*(1-Math.pow(1-Math.min(1,L/D),3)),fix=w+spin.pa+(spin.BL-(wl+spin.pa));
        const s=x<.86?0:(x-.86)/.14,bl=s*s*(3-2*s),a=free*(1-bl)+fix*bl;
        let r=181;if(x>.6){const f=(x-.6)/.4;r=181-49*f+Math.abs(Math.sin(f*Math.PI*3.2))*(1-f)*13}
        bpos(a,r)}
      else{bpos(w+spin.pa,132);if(!spin.done){spin.done=true;spin.res()}}
      if(t>=D){spin.w0=null;spin=null}}
    else{w+=VI*dt;if(lastNum!=null)bpos(w+ORDER.indexOf(lastNum)*sg,132)}
    wh.setAttribute('transform',`rotate(${(w%360).toFixed(2)} 200 200)`);raf=requestAnimationFrame(frameR)}
  if(lastNum!=null)ball.setAttribute('opacity',1);
  raf=requestAnimationFrame(frameR);
  function launch(n){return new Promise(res=>{ball.setAttribute('opacity',1);const f=sp();
    const D=7600*f,L=5600*f,E=360*(2+rnd(2))+rnd(360),w0=w,pa=ORDER.indexOf(n)*sg;
    const wl=w0+VI*L+E*(1-Math.pow(1-L/D,3));spin={t0:performance.now(),D,L,E,w0,pa,BL:wl+pa,K:6+rnd(3),res,done:false}})}
  let hsSig='';
  function draw(){for(const el of m.querySelectorAll('.cz-slot'))slot(el,bets[el.id.slice(3)]);
    $('z-stk').textContent=eur(stake());
    $('rl-annl').innerHTML=ann.length?'Annonces : '+ann.map(x=>`${ANN[x.k].n} ${units(x.k)} × ${eur(x.u)}`).join(' · ')+' <button class=cz-x data-z=rax aria-label="Retirer les annonces">Retirer</button>':'';
    const h=MP?(ctl&&ctl.hs()||[]):H0('roulette'),sig=h.slice(0,14).join();if(sig===hsSig)return;hsSig=sig;
    $('rl-hist').innerHTML=h.slice(0,14).map(n=>`<i class="hn ${colOf(n)}">${n}</i>`).join('')||'<span class=small>Aucun tirage</span>'}
  const idle=()=>{if(MP)return ctl&&ctl.tick();say(stake()?`Faites vos jeux · ${eur(stake())} en jeu`:'Faites vos jeux · posez vos jetons puis lancez la bille')};
  // argent : en solo on débite tout de suite ; à plusieurs, la mise part au sabot qui la débite
  const pay=x=>MP?(ctl.canBet()?(ctl.avail()+1e-9>=x||(toast('Capital insuffisant pour cette mise.'),false)):(toast('Attendez la prochaine manche.'),false)):take(x);
  const back=x=>{if(!MP)give(x)};
  const changed=()=>{if(MP)ctl.send();upd();draw();idle()};
  function add(k){if(busy)return;const cur=bets[k]||0;if(cur+chip>RMAX(k))return toast(`Mise maximum ici : ${eur(RMAX(k))}.`);if(!pay(chip))return;bets[k]=r2(cur+chip);changed()}
  function rem(k){if(busy||!bets[k]||MP&&!ctl.canBet())return;back(bets[k]);delete bets[k];changed()}
  function clearAll(){if(busy||MP&&!ctl.canBet())return;back(stake());bets={};ann=[];changed()}
  H.rb=t=>add(t.dataset.k);H.ctx=t=>{if(t.dataset.z==='rb')rem(t.dataset.k)};
  H.ra=t=>{if(busy)return;const k=t.dataset.k;if(!pay(chip*units(k)))return;ann.push({k,u:chip});changed()};
  H.rax=()=>{if(busy||MP&&!ctl.canBet())return;back(ann.reduce((s,x)=>s+x.u*units(x.k),0));ann=[];changed()};
  H.rclr=clearAll;
  H.rre=()=>{if(busy||!last||MP&&!ctl.canBet())return;clearAll();const need=r2(Object.values(last.bets).reduce((a,b)=>a+b,0)+last.ann.reduce((s,x)=>s+x.u*units(x.k),0));
    if(!pay(need))return;bets={...last.bets};ann=last.ann.map(x=>({...x}));changed()};
  let lp=0;m.querySelector('.rl-mat').addEventListener('pointerdown',e=>{const t=e.target.closest('.rl-c');if(!t||e.pointerType==='mouse')return;clearTimeout(lp);lp=setTimeout(()=>{rem(t.dataset.k);t.dataset.lp=1},550)});
  m.querySelector('.rl-mat').addEventListener('pointerup',()=>clearTimeout(lp));m.querySelector('.rl-mat').addEventListener('pointerleave',()=>clearTimeout(lp));
  m.querySelector('.rl-mat').addEventListener('click',e=>{const t=e.target.closest('.rl-c');if(t&&t.dataset.lp){delete t.dataset.lp;e.stopPropagation()}},true);
  // un coup : animation puis annonce (n tiré, st misé, ret rendu)
  async function show(n,st,ret,rn){setBusy(true);m.classList.add('spinning');$('rl-res').className='rl-res';
    view(m,'.rl-wbox');say('Rien ne va plus','hot');if(st)track('roulette',ret-st);
    await sleep(500);await launch(n);lastNum=n;if(!MP)hist('roulette',n,60);if(MP)ctl.rev(rn);
    const res=$('rl-res');res.className='rl-res on '+colOf(n);res.innerHTML=`<b>${n}</b>`;
    m.querySelectorAll('.rl-c').forEach(c=>{const ns=rnums(c.dataset.k);c.classList.toggle('hit',ns.includes(n))});
    const dol=m.querySelector('#rc-n'+n);if(dol)dol.insertAdjacentHTML('beforeend','<i class=dolly></i>');
    say(`${rouCall(n)}${st?` · ${ret>0?`vous recevez ${eur(ret)}`:'perdu'}`:''}`,ret>st?'good':st?'bad':'');upd();draw();
    m.querySelector('#rl-hist .hn')?.classList.add('new');
    if(ret>0)winFx(ret,ret>=st*20&&ret>=100);
    if(st)last={bets:{...bets},ann:ann.map(x=>({...x}))};
    m.querySelectorAll('.cz-slot').forEach(el=>{const k=el.id.slice(3);if(!el.firstChild)return;const ns=rnums(k);if(!ns.includes(n))el.classList.add('lost')});
    await sleep(2300);bets={};ann=[];m.querySelectorAll('.rl-c.hit').forEach(c=>c.classList.remove('hit'));m.querySelectorAll('.dolly').forEach(d=>d.remove());
    m.classList.remove('spinning');setBusy(false);draw();if(!MP)say(`${rouCall(n)} · faites vos jeux`)}
  if(MP){ctl=mpCtl('rou',{stake,payload:()=>({b:bets,a:ann}),idle:(left,rd)=>say(`Faites vos jeux${left!=null?` · ${left} s`:''}${stake()?` · ${eur(stake())} en jeu`:''}${rd?' · prêt':''}`,left!=null&&left<=5?'hot':''),
      fresh:()=>{bets={};ann=[];draw()},show:(s,st,ret)=>show(s.res,st,ret,s.rn)});H.rdy=()=>ctl.ready()}
  else{const go=async()=>{if(busy)return;const st=stake(),n=rnd(37),ret=rouRet(bets,ann,n);give(ret);await show(n,st,ret)};H.rgo=go;H.key=go}
  draw();idle();
  return()=>{cancelAnimationFrame(raf);if(MP){ctl.stop();return}if(!busy&&stake()){give(stake());bets={};ann=[]}upd()}}

// =====================================================================
// LA BOULE
const DISH=[1,8,3,6,5,4,9,2,7,1,8,3,6,5,4,9,2,7];
const BRED=new Set([2,4,7,9]),BBLK=new Set([1,3,6,8]);
const bcol=n=>n===5?'j':BRED.has(n)?'r':'n';
const BCH={impair:[1,3,7,9],pair:[2,4,6,8],manque:[1,2,3,4],passe:[6,7,8,9],rouge:[2,4,7,9],noir:[1,3,6,8]};
function bouRet(bets,n){let r=0;for(const[k,a]of Object.entries(bets)){if(/^n\d/.test(k)){if(+k.slice(1)===n)r+=a*8}else if(BCH[k].includes(n))r+=a*2}return r2(r)}
const bouCall=n=>n===5?'Le 5 : toutes les chances perdent':`${n}, ${BRED.has(n)?'rouge':'noir'}, ${n%2?'impair':'pair'} et ${n<5?'manque':'passe'}`;
function G_boule(m){const MP=A.mp;let ctl=null;let bets={},last=null,lastH=null,raf=0;
  const stake=()=>r2(Object.values(bets).reduce((a,b)=>a+b,0));
  const C=200,sg=20,pt=(r,a)=>{const t=a*Math.PI/180;return[C+r*Math.sin(t),C-r*Math.cos(t)]};
  let holes='',labs='';DISH.forEach((n,i)=>{const a=i*sg,[x,y]=pt(128,a),[lx,ly]=pt(158,a);
    holes+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="14" fill="url(#bo-h)" stroke="#e5bd55" stroke-opacity=".55" stroke-width="1.2"/>`;
    labs+=`<g><circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="12" class="bo-b ${bcol(n)}"/><text x="${lx.toFixed(1)}" y="${(ly+4.5).toFixed(1)}" text-anchor=middle class=bo-t>${n}</text></g>`});
  const cell=(k,lab,cls)=>`<button class="bo-c ${cls}" data-z=bb data-k=${k}><span>${lab}</span><span class=cz-slot id=bc-${k}></span></button>`;
  const num=n=>cell('n'+n,n,bcol(n));
  m.innerHTML=`<div class=bo>
   <div class=bo-left><div class=bo-dish><svg viewBox="0 0 400 400" class=bo-svg aria-hidden=true><defs>
     <radialGradient id=bo-bowl><stop offset=".3" stop-color="#1f6b49"/><stop offset=".75" stop-color="#0d4a30"/><stop offset=".93" stop-color="#062a1b"/><stop offset="1" stop-color="#03150d"/></radialGradient>
     <radialGradient id=bo-h cx=".45" cy=".4"><stop offset="0" stop-color="#000"/><stop offset=".8" stop-color="#0b1f15"/><stop offset="1" stop-color="#1d4732"/></radialGradient>
     <radialGradient id=bo-dome cx=".38" cy=".34"><stop offset="0" stop-color="#fff4c9"/><stop offset=".35" stop-color="#e5bd55"/><stop offset="1" stop-color="#6d4f10"/></radialGradient>
     <radialGradient id=bo-rim><stop offset=".9" stop-color="#5a2c14"/><stop offset=".95" stop-color="#a0602f"/><stop offset="1" stop-color="#2c1207"/></radialGradient>
     <radialGradient id=bo-ball cx=".35" cy=".35"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#f1c9a0"/><stop offset="1" stop-color="#9a5a2a"/></radialGradient></defs>
     <circle cx=200 cy=200 r=199 fill="url(#bo-rim)"/><circle cx=200 cy=200 r=186 fill="url(#bo-bowl)"/><circle cx=200 cy=200 r=174 fill=none stroke="#e5bd55" stroke-opacity=".3"/>
     ${labs}${holes}<circle cx=200 cy=200 r=92 fill="url(#bo-dome)" stroke="#3b2a07" stroke-width="2"/><circle cx=200 cy=200 r=60 fill=none stroke="#fff6d6" stroke-opacity=".35" stroke-width="2"/>
     <text x=200 y=206 text-anchor=middle class=bo-dt>LA BOULE</text>
     <circle id=bo-ball cx=200 cy=20 r=8.5 fill="url(#bo-ball)" opacity=0 /></svg><div class=rl-res id=bo-res></div></div>
     <div class=rl-hist><small>Derniers numéros</small><div id=bo-hist></div></div><div class=cz-say id=z-say></div>${MP?'<div class=cz-who id=z-who></div>':''}</div>
   <div class=bo-right>
     <div class=bo-mat>
       <div class=bo-side>${cell('impair','Impair','ch')}${cell('manque','Manque<small>1 à 4</small>','ch')}${cell('noir','<i class=lz></i><small>Noir</small>','ch cn')}</div>
       <div class=bo-nums>${[1,2,3,4,5,6,7,8,9].map(num).join('')}</div>
       <div class=bo-side>${cell('pair','Pair','ch')}${cell('passe','Passe<small>6 à 9</small>','ch')}${cell('rouge','<i class=lz></i><small>Rouge</small>','ch cr')}</div></div>
     <p class=cz-rules>${MP?'Table partagée : la même boule pour tous les joueurs de la table. La boule part à la fin du compte à rebours, ou dès que tous les joueurs sont prêts. ':''}Numéro payé 7 pour 1. Chances (impair, pair, manque, passe, rouge, noir) payées 1 pour 1. Le 5, ni rouge ni noir, fait perdre toutes les chances : c'est l'avantage de la maison. La cuvette compte 18 trous, deux par numéro. Mise maximum : 100 € sur un numéro, 500 € sur une chance.</p></div></div>
   <div class=cz-bar>${chipsHtml()}<div class=cz-stk><small>Mise totale</small><b id=z-stk>0 €</b></div>
     <div class=cz-acts><button class=cz-btn data-z=bclr>Effacer</button><button class=cz-btn data-z=bre>Remiser</button>${MP?'<button class="cz-btn pri" data-z=rdy id=z-rdy>Je suis prêt</button>':'<button class="cz-btn pri" data-z=bgo>Lancer la boule</button>'}</div></div>`;
  const ball=m.querySelector('#bo-ball'),bpos=(a,r)=>{const[x,y]=pt(r,a);ball.setAttribute('cx',x.toFixed(2));ball.setAttribute('cy',y.toFixed(2))};
  const h0=MP?[]:H0('boule');if(h0.length){lastH=DISH.indexOf(h0[0]);ball.setAttribute('opacity',1);bpos(lastH*sg,128)}
  let hsSig='';
  function draw(){m.querySelectorAll('.cz-slot').forEach(e=>slot(e,bets[e.id.slice(3)]));$('z-stk').textContent=eur(stake());
    const h=MP?(ctl&&ctl.hs()||[]):H0('boule'),sig=h.slice(0,14).join();if(sig===hsSig)return;hsSig=sig;
    $('bo-hist').innerHTML=h.slice(0,14).map(n=>`<i class="hn b${bcol(n)}">${n}</i>`).join('')||'<span class=small>Aucun tirage</span>'}
  const idle=()=>{if(MP)return ctl&&ctl.tick();say(stake()?`Faites vos jeux · ${eur(stake())} en jeu`:'Faites vos jeux · misez puis lancez la boule')};
  const MAX=k=>/^n\d/.test(k)?100:500;
  const pay=x=>MP?(ctl.canBet()?(ctl.avail()+1e-9>=x||(toast('Capital insuffisant pour cette mise.'),false)):(toast('Attendez la prochaine manche.'),false)):take(x);
  const back=x=>{if(!MP)give(x)};
  const changed=()=>{if(MP)ctl.send();upd();draw();idle()};
  H.bb=t=>{if(busy)return;const k=t.dataset.k,cur=bets[k]||0;if(cur+chip>MAX(k))return toast(`Mise maximum ici : ${eur(MAX(k))}.`);if(!pay(chip))return;bets[k]=r2(cur+chip);changed()};
  H.ctx=t=>{if(busy||t.dataset.z!=='bb'||!bets[t.dataset.k]||MP&&!ctl.canBet())return;back(bets[t.dataset.k]);delete bets[t.dataset.k];changed()};
  H.bclr=()=>{if(busy||MP&&!ctl.canBet())return;back(stake());bets={};changed()};
  H.bre=()=>{if(busy||!last||MP&&!ctl.canBet())return;H.bclr();const need=r2(Object.values(last).reduce((a,b)=>a+b,0));if(!pay(need))return;bets={...last};changed()};
  function roll(hole){return new Promise(res=>{ball.setAttribute('opacity',1);const f=sp(),L=5200*f,K=5+rnd(3),end=hole*sg,a0=end+K*360+rnd(360),t0=performance.now();
    const step=ts=>{const x=Math.min(1,(ts-t0)/L),e=1-Math.pow(1-x,2.2);const a=a0-(a0-end)*e;
      let r=178-8*Math.min(1,x/.55);if(x>.55){const g=(x-.55)/.45;r=170-42*g+Math.abs(Math.sin(g*Math.PI*3.5))*(1-g)*16}
      bpos(a,r);if(x<1)raf=requestAnimationFrame(step);else{bpos(end,128);res()}};raf=requestAnimationFrame(step)})}
  async function show(hole,st,ret,rn){const n=DISH[hole];setBusy(true);m.classList.add('spinning');$('bo-res').className='rl-res';view(m,'.bo-dish');say('Rien ne va plus','hot');
    if(st)track('boule',ret-st);
    await sleep(400);await roll(hole);lastH=hole;if(!MP)hist('boule',n,60);else ctl.rev(rn);
    const res=$('bo-res');res.className='rl-res on '+(n===5?'j':BRED.has(n)?'r':'n');res.innerHTML=`<b>${n}</b>`;
    m.querySelectorAll('.bo-c').forEach(c=>{const k=c.dataset.k;c.classList.toggle('hit',/^n\d/.test(k)?+k.slice(1)===n:BCH[k].includes(n))});
    say(`${bouCall(n)}${st?` · ${ret>0?`vous recevez ${eur(ret)}`:'perdu'}`:''}`,ret>st?'good':st?'bad':'');upd();draw();
    if(ret>0)winFx(ret,ret>=st*8&&ret>=100);if(st)last={...bets};
    m.querySelectorAll('.cz-slot').forEach(el=>{if(!el.firstChild)return;const k=el.id.slice(3),hit=/^n\d/.test(k)?+k.slice(1)===n:BCH[k].includes(n);if(!hit)el.classList.add('lost')});
    await sleep(2300);bets={};m.querySelectorAll('.bo-c.hit').forEach(c=>c.classList.remove('hit'));
    m.classList.remove('spinning');setBusy(false);draw();if(!MP)say(`${bouCall(n)} · faites vos jeux`)}
  if(MP){ctl=mpCtl('bou',{stake,payload:()=>({b:bets}),idle:(left,rd)=>say(`Faites vos jeux${left!=null?` · ${left} s`:''}${stake()?` · ${eur(stake())} en jeu`:''}${rd?' · prêt':''}`,left!=null&&left<=5?'hot':''),
      fresh:()=>{bets={};draw()},show:(s,st,ret)=>show(s.res,st,ret,s.rn)});H.rdy=()=>ctl.ready()}
  else{const go=async()=>{if(busy)return;const st=stake(),hole=rnd(18),ret=bouRet(bets,DISH[hole]);give(ret);await show(hole,st,ret)};H.bgo=go;H.key=go}
  draw();idle();
  return()=>{cancelAnimationFrame(raf);if(MP){ctl.stop();return}if(!busy&&stake()){give(stake());bets={}}upd()}}

// =====================================================================
// MACHINE À SOUS
const SY=['🍒','🍋','🍊','🍇','🔔','⭐','7','💎'],SYN=['Cerise','Citron','Orange','Raisin','Cloche','Étoile','Sept','Diamant'];
const PAY3=[20,10,15,25,50,100,300,2000],CNT=[7,7,6,5,4,3,2,1];
const STRIP=(()=>{const N=CNT.reduce((a,b)=>a+b,0),put=CNT.map(()=>0),s=[];
  for(let i=0;i<N;i++){let best=-1,bv=-1e9;CNT.forEach((c,k)=>{const v=c*(i+1)/N-put[k];if(put[k]<c&&v>bv){bv=v;best=k}});put[best]++;s.push(best)}return s})();
const REELS=[STRIP,[...STRIP].reverse(),STRIP.map((_,i)=>STRIP[(i*16)%STRIP.length])];
const LINES=[[1,1,1],[0,0,0],[2,2,2],[0,1,2],[2,1,0]];
function lineWin(s){if(s[0]===s[1]&&s[1]===s[2])return PAY3[s[0]];if(s[0]===0&&s[1]===0)return 5;if(s[0]===0)return 1;return 0}
const symAt=(r,i)=>REELS[r][(i%REELS[r].length+REELS[r].length)%REELS[r].length];
const sym=k=>`<span class="sy s${k}">${k===6?'<b>7</b>':SY[k]}</span>`;
function slotsWin(stops,bet){const lb=bet/5,g=LINES.map(L=>{const s=L.map((row,r)=>symAt(r,stops[r]+row-1));return lineWin(s)*lb});return{tot:r2(g.reduce((a,b)=>a+b,0)),g}}
function G_slots(m){const BETS=[1,2,5,10,25,50];let bet=+(A.data().slb)||5,stops=[rnd(35),rnd(35),rnd(35)],auto=0,alive=true;if(!BETS.includes(bet))bet=5;
  m.innerHTML=`<div class=sl>
    <div class=sl-cab><div class=sl-marq><span>★</span><b>Diamant d'or</b><span>★</span></div>
      <div class=sl-win id=sl-win><small>Gain</small><b id=sl-wv>0 €</b></div>
      <div class=sl-glass><div class=sl-reels id=sl-reels>${[0,1,2].map(r=>`<div class=sl-reel><div class=sl-strip id=sl-r${r}></div></div>`).join('')}</div>
        <svg class=sl-lines id=sl-lines viewBox="0 0 300 300" preserveAspectRatio=none aria-hidden=true></svg>
        <div class=sl-lnum>${LINES.map((_,i)=>`<i style="top:${[50,16.7,83.3,10,90][i]}%">${i+1}</i>`).join('')}</div></div>
      <div class=cz-say id=z-say></div>
      <div class=sl-ctl><div class=sl-bet role=group aria-label="Mise par tour">${BETS.map(b=>`<button class="sl-b${b===bet?' on':''}" data-z=slb data-v=${b}>${eur(b)}</button>`).join('')}</div>
        <div class=sl-go><button class="cz-btn" data-z=sla id=sl-auto>Auto × 10</button><button class="sl-spin" data-z=slgo aria-label="Lancer les rouleaux"><span>Lancer</span></button></div></div></div>
    <div class=sl-pt><h4>Table des gains <small>(pour une mise de <b id=sl-ptb></b>, répartie sur 5 lignes)</small></h4><div id=sl-pt></div>
      <p class=cz-rules>Gains sur les 5 lignes (3 horizontales, 2 diagonales), de gauche à droite. Une ou deux cerises en partant de la gauche paient aussi. Chaque rouleau compte 35 positions, arrêtées au hasard. Retour théorique au joueur : 94,9 % (calcul exact).</p></div></div>`;
  const show=r=>{$('sl-r'+r).innerHTML=[-1,0,1].map(o=>sym(symAt(r,stops[r]+o))).join('');$('sl-r'+r).style.transform='';$('sl-r'+r).style.transition=''};
  [0,1,2].forEach(show);
  function pt(){const lb=bet/5;$('sl-ptb').textContent=eur(bet);
    $('sl-pt').innerHTML=[7,6,5,4,3,2,1,0].map(k=>`<div class=sl-row>${sym(k)}${sym(k)}${sym(k)}<b>${eur(PAY3[k]*lb)}</b></div>`).join('')+
      `<div class=sl-row>${sym(0)}${sym(0)}<span class=sy>✕</span><b>${eur(5*lb)}</b></div><div class=sl-row>${sym(0)}<span class=sy>✕</span><span class=sy>✕</span><b>${eur(lb)}</b></div>`}
  pt();say(`Mise ${eur(bet)} par tour · 5 lignes`);
  let spins=0,lastW=0;const sv=()=>svPut({g:'sl',n:spins,s:stops,b:bet,w:lastW});sv();const unpk=peek('slots',m.querySelector('.sl-pt'),'afterbegin');
  H.slb=t=>{if(busy)return;bet=+t.dataset.v;A.data().slb=bet;A.save();m.querySelectorAll('.sl-b').forEach(b=>b.classList.toggle('on',+b.dataset.v===bet));pt();say(`Mise ${eur(bet)} par tour · 5 lignes`);sv()};
  async function spinOnce(){if(A.bank()+1e-9<bet){auto=0;toast('Capital insuffisant pour ce tour.');return false}
    take(bet);setBusy(true);m.classList.add('spinning');$('sl-lines').innerHTML='';m.querySelectorAll('.sy.hit').forEach(e=>e.classList.remove('hit'));$('sl-wv').textContent='…';say('Bonne chance');
    const nx=[rnd(35),rnd(35),rnd(35)],res=slotsWin(nx,bet);give(res.tot);track('slots',res.tot-bet);spins++;lastW=res.tot;svPut({g:'sl',n:spins,s:nx,b:bet,w:res.tot});
    const f=sp(),H_=()=>m.querySelector('.sl-reel').clientHeight/3;
    await Promise.all([0,1,2].map(r=>new Promise(ok=>{const el=$('sl-r'+r),h=H_(),N=16+r*7,fill=Array.from({length:N},()=>rnd(35));
      el.innerHTML=[-1,0,1].map(o=>sym(symAt(r,nx[r]+o))).join('')+fill.map(i=>sym(symAt(r,i))).join('')+[-1,0,1].map(o=>sym(symAt(r,stops[r]+o))).join('');
      el.style.transition='none';el.style.transform=`translateY(${-(N+3)*h}px)`;void el.offsetHeight;el.classList.add('blur');
      const d=(1100+r*520)*f;el.style.transition=`transform ${d}ms cubic-bezier(.2,.55,.25,1.06)`;el.style.transform='translateY(0)';
      setTimeout(()=>el.classList.remove('blur'),d*.72);setTimeout(()=>{ok()},d+30)})));
    stops=nx;[0,1,2].forEach(show);
    const ys=[50,16.7,83.3];let any=false;
    LINES.forEach((L,i)=>{if(!res.g[i])return;any=true;const pts=L.map((row,r)=>`${50+r*100},${ys[row]*3}`).join(' ');
      $('sl-lines').insertAdjacentHTML('beforeend',`<polyline points="${pts}" class=ln style="--d:${i*120}ms"/>`);
      const sy=L.map((row,r)=>symAt(r,stops[r]+row-1)),n=sy[0]===sy[1]&&sy[1]===sy[2]?3:sy[0]===0&&sy[1]===0?2:1;
      L.forEach((row,r)=>{if(r<n)$('sl-r'+r).children[row].classList.add('hit')})});
    $('sl-wv').textContent=eur(res.tot);upd();
    const jack=LINES.some((L,i)=>res.g[i]&&L.every((row,r)=>symAt(r,stops[r]+row-1)===7));
    if(res.tot>0){say(jack?'JACKPOT ! Trois diamants':`Gagné : ${eur(res.tot)}`,'good');winFx(res.tot,res.tot>=bet*15);$('sl-win').classList.add('on');setTimeout(()=>$('sl-win')&&$('sl-win').classList.remove('on'),1400)}
    else say('Pas de combinaison · relancez','');
    if(jack)m.querySelector('.sl-cab').classList.add('jack');
    m.classList.remove('spinning');setBusy(false);return true}
  H.slgo=()=>{if(busy)return;auto=0;$('sl-auto').textContent='Auto × 10';spinOnce()};H.key=H.slgo;
  H.sla=async t=>{if(auto){auto=0;t.textContent='Auto × 10';return}if(busy)return;auto=10;
    while(auto>0&&alive&&gid==='slots'){t.textContent=`Arrêter (${auto})`;auto--;const ok=await spinOnce();if(!ok)break;await sleep(650)}
    auto=0;if(alive&&$('sl-auto'))$('sl-auto').textContent='Auto × 10'};
  return()=>{alive=false;auto=0;unpk()}}

// =====================================================================
// PUNTO BANCO
const bval=c=>{const r=c%13;return r>=9?0:r+1};
const bpt=h=>h.reduce((s,c)=>s+bval(c),0)%10;
function bacDraw(draw){const p=[draw(),],b=[];b.push(draw());p.push(draw());b.push(draw());let p3=null;
  const P0=bpt(p),B0=bpt(b);if(P0<8&&B0<8){if(P0<=5){p3=draw();p.push(p3)}
    const bt=bpt(b),v=p3==null?null:bval(p3);
    const bd=v==null?bt<=5:bt<=2||bt===3&&v!==8||bt===4&&v>=2&&v<=7||bt===5&&v>=4&&v<=7||bt===6&&(v===6||v===7);if(bd)b.push(draw())}
  const P=bpt(p),B=bpt(b);return{p,b,P,B,w:P>B?'p':B>P?'b':'t'}}
function bacRet(bets,w){let r=0;if(bets.p)r+=w==='p'?bets.p*2:w==='t'?bets.p:0;if(bets.b)r+=w==='b'?bets.b*1.95:w==='t'?bets.b:0;if(bets.t&&w==='t')r+=bets.t*9;return r2(r)}
function G_baccarat(m){const MP=A.mp;let ctl=null;let bets={},last=null;const D=A.data();let S=MP?null:D.bac&&Array.isArray(D.bac.s)&&D.bac.s.length>6?D.bac:null;
  const stake=()=>r2(Object.values(bets).reduce((a,b)=>a+b,0));
  m.innerHTML=`<div class=bc>
    <div class=bc-tab><div class=bc-hands>
      <div class="bc-h p"><h4>Joueur <b class=bc-sc id=bc-sp></b></h4><div class=bc-cards id=bc-p></div></div>
      <div class="bc-h b"><h4>Banque <b class=bc-sc id=bc-sb></b></h4><div class=bc-cards id=bc-b></div></div></div>
      <div class=cz-say id=z-say></div>${MP?'<div class=cz-who id=z-who></div>':''}
      <div class=bc-zones>
        <button class="bc-z p" data-z=bz data-k=p><b>Joueur</b><small>1 pour 1</small><span class=cz-slot id=bz-p></span></button>
        <button class="bc-z t" data-z=bz data-k=t><b>Égalité</b><small>8 pour 1</small><span class=cz-slot id=bz-t></span></button>
        <button class="bc-z b" data-z=bz data-k=b><b>Banque</b><small>0,95 pour 1</small><span class=cz-slot id=bz-b></span></button></div>
      <div class=bc-shoe><span id=bc-shoe></span></div></div>
    <div class=bc-road><h4>Tableau des coups</h4><div class=bc-bead id=bc-bead></div><p class=small id=bc-cnt></p>
      <p class=cz-rules>${MP?'Table partagée : un seul sabot et les mêmes cartes pour tous les joueurs. Les cartes partent à la fin du compte à rebours, ou dès que tous les joueurs sont prêts. ':''}Le plus proche de 9 gagne. Les 10 et les figures valent 0, l'As vaut 1. Cartes tirées selon le tableau officiel, sans choix. Banque payée 0,95 pour 1 (5 % de commission). Sur une égalité, les mises Joueur et Banque sont rendues. Mises de 5 € à 1 000 € (égalité : 200 € maximum).</p></div></div>
    <div class=cz-bar>${chipsHtml([5,10,25,100,500])}<div class=cz-stk><small>Mise totale</small><b id=z-stk>0 €</b></div>
      <div class=cz-acts><button class=cz-btn data-z=bcl>Effacer</button><button class=cz-btn data-z=brb>Remiser</button>${MP?'<button class="cz-btn pri" data-z=rdy id=z-rdy>Je suis prêt</button>':'<button class="cz-btn pri" data-z=bdl>Distribuer</button>'}</div></div>`;
  if(chip<5)chip=5,m.querySelectorAll('.cz-chip').forEach(b=>b.classList.toggle('on',+b.dataset.v===chip));
  function newShoe(){const s=[];for(let d=0;d<8;d++)for(let c=0;c<52;c++)s.push(c);shuffle(s);const f=s.pop(),v=bval(f)||10;s.splice(s.length-v,v);
    S={s,cut:14+rnd(8),r:[],burn:{c:f,v}};D.bac=S;A.save();return f}
  const draw=()=>{const c=S.s.pop();return c};
  function shoeTx(){if(MP){const s=ctl&&ctl.st();if(s&&s.sl)$('bc-shoe').textContent=`Sabot de 8 jeux · ${s.sl} cartes`;return}
    $('bc-shoe').textContent=`Sabot de 8 jeux · ${S.s.length} cartes${S.s.length<=S.cut?' · carte de coupe sortie, dernier coup':''}`}
  let rdSig=null;
  function road(){const r=MP?[...((ctl&&ctl.st()||{}).rd||'')]:(S.r||[]),sig=r.join('');if(sig===rdSig)return;rdSig=sig;
    $('bc-bead').innerHTML=r.slice(-60).map(x=>`<i class=${x}>${x==='p'?'J':x==='b'?'B':'É'}</i>`).join('');
    const n=k=>r.filter(x=>x===k).length;$('bc-cnt').textContent=r.length?`Banque ${n('b')} · Joueur ${n('p')} · Égalité ${n('t')} sur ce sabot`:'Nouveau sabot.'}
  function draw2(){m.querySelectorAll('.bc-z .cz-slot').forEach(e=>slot(e,bets[e.id.slice(3)]));$('z-stk').textContent=eur(stake())}
  const MAX={p:1000,b:1000,t:200};
  const pay=x=>MP?(ctl.canBet()?(ctl.avail()+1e-9>=x||(toast('Capital insuffisant pour cette mise.'),false)):(toast('Attendez le prochain coup.'),false)):take(x);
  const back=x=>{if(!MP)give(x)};
  const changed=()=>{if(MP)ctl.send();upd();draw2();if(MP)ctl.tick()};
  H.bz=t=>{if(busy)return;const k=t.dataset.k,cur=bets[k]||0;if(cur+chip>MAX[k])return toast(`Mise maximum : ${eur(MAX[k])}.`);if(!pay(chip))return;bets[k]=r2(cur+chip);clean();changed()};
  H.ctx=t=>{if(busy||t.dataset.z!=='bz'||MP&&!ctl.canBet())return;const k=t.dataset.k;if(!bets[k])return;back(bets[k]);delete bets[k];changed()};
  H.bcl=()=>{if(busy||MP&&!ctl.canBet())return;back(stake());bets={};changed()};
  H.brb=()=>{if(busy||!last||MP&&!ctl.canBet())return;H.bcl();if(!pay(r2(Object.values(last).reduce((a,b)=>a+b,0))))return;bets={...last};clean();changed()};
  let dirty=false;function clean(){if(!dirty)return;dirty=false;$('bc-p').innerHTML='';$('bc-b').innerHTML='';$('bc-sp').textContent='';$('bc-sb').textContent='';m.querySelectorAll('.bc-h,.bc-z').forEach(e=>e.classList.remove('win'))}
  async function show(R,st,ret,rn){setBusy(true);clean();dirty=true;if(st)track('baccarat',ret-st);shoeTx();say('Les jeux sont faits');
    const ord=[['p',0],['b',0],['p',1],['b',1]];
    for(const[s,i]of ord){$('bc-'+s).insertAdjacentHTML('beforeend',backEl('in'));await sleep(260)}
    const sc=(s,h,n)=>$('bc-s'+s).textContent=bpt(h.slice(0,n));
    for(const[s,i]of ord){const el=$('bc-'+s).children[i];el.querySelector('.cz-f').innerHTML=face((s==='p'?R.p:R.b)[i]);await flip(el,320)}
    sc('p',R.p,2);sc('b',R.b,2);
    const P2=bpt(R.p.slice(0,2)),B2=bpt(R.b.slice(0,2));
    if(P2>=8||B2>=8)say(`${P2>=8&&B2>=8?'Deux naturels':P2>=8?`Naturel ${P2} pour le Joueur`:`Naturel ${B2} pour la Banque`}`,'hot');
    await sleep(700);
    for(const s of['p','b']){const h=s==='p'?R.p:R.b;if(h.length<3)continue;say(s==='p'?`Le Joueur tire une carte (${bpt(h.slice(0,2))})`:`La Banque tire une carte (${bpt(h.slice(0,2))})`);
      $('bc-'+s).insertAdjacentHTML('beforeend',`<div class="cz-cd in third"><div class=cz-f>${face(h[2])}</div><div class=cz-b></div></div>`);await sleep(420);await flip($('bc-'+s).children[2],380);sc(s,h,3);await sleep(450)}
    if(MP)ctl.rev(rn);
    const w=R.w,P=bpt(R.p),B=bpt(R.b);m.querySelectorAll(`.bc-h.${w==='t'?'none':w}`).forEach(e=>e.classList.add('win'));m.querySelector('.bc-z.'+w).classList.add('win');
    say(`${w==='p'?`Le Joueur gagne ${P} à ${B}`:w==='b'?`La Banque gagne ${B} à ${P}`:`Égalité ${P} partout`}${st?` · ${ret>st?`+${eur(ret-st)}`:ret===st?'mises rendues':ret>0?`vous recevez ${eur(ret)}`:'perdu'}`:''}`,ret>st?'good':st&&ret<st?'bad':'');
    upd();if(ret>st)winFx(ret-st,w==='t'&&ret>=100);road();if(st)last={...bets};bets={};
    await sleep(900);draw2();setBusy(false)}
  if(MP){ctl=mpCtl('bac',{stake,payload:()=>({b:bets}),idle:(left,rd)=>{say(`Faites vos jeux${left!=null?` · ${left} s`:''}${stake()?` · ${eur(stake())} en jeu`:''}${rd?' · prêt':''}`,left!=null&&left<=5?'hot':'');road();shoeTx()},
      fresh:()=>{bets={};draw2();road();shoeTx()},show:(s,st,ret)=>show(s.res,st,ret,s.rn)});H.rdy=()=>ctl.ready()}
  else{
    if(!S){const f=newShoe();say(`Nouveau sabot mélangé. Première carte : ${RK[f%13]}, ${bval(f)||10} carte${(bval(f)||10)>1?'s':''} brûlée${(bval(f)||10)>1?'s':''}. Faites vos jeux.`)}else say('Faites vos jeux');
    const deal=async()=>{if(busy)return;const st=stake();if(!st)return toast('Posez une mise sur Joueur, Banque ou Égalité.');
      if(Object.values(bets).some(v=>v<5))return toast('Mise minimum : 5 € par case.');
      const R=bacDraw(draw),ret=bacRet(bets,R.w);give(ret);S.r=(S.r||[]).concat(R.w);A.save();await show(R,st,ret);
      if(S.s.length<=S.cut||S.s.length<12){const f=newShoe();shoeTx();road();say(`Fin du sabot. Nouveau sabot mélangé, ${bval(f)||10} carte${(bval(f)||10)>1?'s':''} brûlée${(bval(f)||10)>1?'s':''}. Faites vos jeux.`)}};
    H.bdl=deal;H.key=deal;shoeTx()}
  road();draw2();
  return()=>{if(MP){ctl.stop();return}if(!busy&&stake()){give(stake());bets={}}upd()}}

// =====================================================================
// VIDÉO POKER (valets ou mieux, 9/6)
const VPT=[['Quinte flush royale',250],['Quinte flush',50],['Carré',25],['Full',9],['Couleur',6],['Quinte',4],['Brelan',3],['Double paire',2],['Paire de valets ou mieux',1]];
function vpRank(cs){const e=ev(cs);if(e[0]===9)return 0;if(e[0]===8)return 1;if(e[0]===7)return 2;if(e[0]===6)return 3;if(e[0]===5)return 4;if(e[0]===4)return 5;if(e[0]===3)return 6;if(e[0]===2)return 7;if(e[0]===1&&e[1]>=11)return 8;return-1}
const vpPay=(rank,cr)=>rank<0?0:rank===0&&cr===5?800*5:VPT[rank][1]*cr;
function G_vpoker(m){const CV=[1,5,25];let cr=5,val=+(A.data().vpv)||1,deck=[],hand=[],held=[false,false,false,false,false],ph='bet',bet=0;if(!CV.includes(val))val=1;
  m.innerHTML=`<div class=vp><div class=vp-pt id=vp-pt></div>
    <div class=vp-cards id=vp-cards>${Array.from({length:5},(_,i)=>`<button class=vp-slot data-z=vph data-v=${i} disabled><span class=vp-held>Tenue</span>${backEl()}</button>`).join('')}</div>
    <div class=cz-say id=z-say></div>
    <div class=vp-ctl><div class=vp-grp><small>Valeur du crédit</small><div>${CV.map(v=>`<button class="sl-b${v===val?' on':''}" data-z=vpv data-v=${v}>${eur(v)}</button>`).join('')}</div></div>
      <div class=vp-grp><small>Crédits misés</small><div>${[1,2,3,4,5].map(v=>`<button class="sl-b${v===cr?' on':''}" data-z=vpc data-v=${v}>${v}</button>`).join('')}</div></div>
      <button class="cz-btn pri vp-go" data-z=vpgo id=vp-go>Distribuer</button></div>
    <p class=cz-rules>Jeu de 52 cartes mélangé à chaque main. Touchez une carte pour la garder, puis tirez : les autres sont remplacées. La quinte flush royale paie 800 par crédit avec 5 crédits misés. Retour théorique avec une stratégie parfaite : 99,5 %.</p></div>`;
  function pt(rank){$('vp-pt').innerHTML=`<table><tbody>${VPT.map(([n,p],i)=>`<tr class="${i===rank?'hit':''}"><th>${n}</th>${[1,2,3,4,5].map(c=>`<td class="${c===cr?'on':''}">${i===0&&c===5?800*5:p*c}</td>`).join('')}</tr>`).join('')}</tbody></table>`}
  pt(-1);say(`Mise : ${cr} crédit${cr>1?'s':''} × ${eur(val)} = ${eur(cr*val)}`);
  let vr=-1,vw=0;const sv=()=>svPut({g:'vp',c:ph==='bet'&&!hand.length?[]:hand,h:held.reduce((a,x,i)=>a|(x?1<<i:0),0),ph:ph==='bet'&&hand.length?'end':ph,r:vr,b:ph==='bet'&&!hand.length?r2(cr*val):bet,w:vw});sv();
  const unpk=peek('vpoker',m,'beforeend');
  const setSel=(z,v)=>m.querySelectorAll(`[data-z=${z}]`).forEach(b=>b.classList.toggle('on',+b.dataset.v===v));
  H.vpc=t=>{if(ph!=='bet'||busy)return;cr=+t.dataset.v;setSel('vpc',cr);pt(-1);say(`Mise : ${cr} crédit${cr>1?'s':''} × ${eur(val)} = ${eur(cr*val)}`);if(!hand.length)sv()};
  H.vpv=t=>{if(ph!=='bet'||busy)return;val=+t.dataset.v;A.data().vpv=val;A.save();setSel('vpv',val);say(`Mise : ${cr} crédit${cr>1?'s':''} × ${eur(val)} = ${eur(cr*val)}`)};
  H.vph=t=>{if(ph!=='hold'||busy)return;const i=+t.dataset.v;held[i]=!held[i];t.classList.toggle('held',held[i]);sv()};
  async function go(){if(busy)return;const slots=[...m.querySelectorAll('.vp-slot')];
    if(ph==='bet'){bet=r2(cr*val);if(!take(bet))return;setBusy(true);deck=shuffle([...Array(52).keys()]);hand=deck.splice(0,5);held=held.map(()=>false);pt(-1);
      slots.forEach(s=>{s.classList.remove('held','win');s.disabled=true;s.querySelector('.cz-cd').outerHTML=backEl()});
      for(let i=0;i<5;i++){const cd=slots[i].querySelector('.cz-cd');cd.querySelector('.cz-f').innerHTML=face(hand[i]);await flip(cd,140)}
      const r=vpRank(hand);pt(r);ph='hold';vr=r;vw=0;sv();slots.forEach(s=>s.disabled=false);$('vp-go').textContent='Tirer';
      say(r>=0?`${VPT[r][0]} servie · gardez vos cartes puis tirez`:'Touchez les cartes à garder, puis tirez',r>=0?'good':'');setBusy(false)}
    else if(ph==='hold'){setBusy(true);slots.forEach(s=>s.disabled=true);
      for(let i=0;i<5;i++)if(!held[i]){const cd=slots[i].querySelector('.cz-cd');cd.classList.remove('up');await sleep(170)}
      for(let i=0;i<5;i++)if(!held[i]){hand[i]=deck.shift();const cd=slots[i].querySelector('.cz-cd');cd.querySelector('.cz-f').innerHTML=face(hand[i]);await flip(cd,170)}
      const r=vpRank(hand),win=r2(vpPay(r,cr)*val);give(win);track('vpoker',win-bet);upd();pt(r);vr=r;vw=win;
      if(r>=0){const e=ev(hand);slots.forEach(s=>s.classList.add('win'));say(`${VPT[r][0]} · vous gagnez ${eur(win)}`,'good');winFx(win,r<=3)}
      else say('Aucune combinaison · nouvelle main ?','bad');
      ph='bet';held=held.map(()=>false);sv();$('vp-go').textContent='Distribuer';slots.forEach(s=>s.classList.remove('held'));setBusy(false)}}
  H.vpgo=go;H.key=go;
  return()=>{unpk()}}

// =====================================================================
// STUD POKER CONTRE LA BANQUE
const STP=[1,1,2,3,4,5,7,20,50,100];
function studRet(ante,raised,pe,de){if(!raised)return 0;const q=de[0]>=1||de[0]===0&&de[1]===14&&de[2]===13;
  if(!q)return r2(ante*2+ante*2);const c=cmp(pe,de);if(c>0)return r2(ante*2+ante*2*(1+STP[pe[0]]));if(c<0)return 0;return r2(ante*3)}
function G_stud(m){let ante=0,ph='bet',deck=[],pl=[],dl=[],lastA=+(A.data().sta)||10;
  m.innerHTML=`<div class=st>
    <div class=st-tab><div class=st-h><h4>Banque <span id=st-dn></span></h4><div class=bc-cards id=st-d></div></div>
      <div class=cz-say id=z-say></div>
      <div class=st-h><h4>Vous <span id=st-pn></span></h4><div class=bc-cards id=st-p></div></div>
      <div class=st-spots><div class=st-spot><small>Ante</small><span class=cz-slot id=st-a></span></div><div class=st-spot><small>Relance</small><span class=cz-slot id=st-r></span></div></div></div>
    <div class=st-pt><h4>Paiement de la relance</h4><table><tbody>${[[9,'Quinte flush royale'],[8,'Quinte flush'],[7,'Carré'],[6,'Full'],[5,'Couleur'],[4,'Quinte'],[3,'Brelan'],[2,'Double paire'],[1,'Paire'],[0,'Hauteur']].map(([k,n])=>`<tr data-k=${k}><th>${n}</th><td>${STP[k]} pour 1</td></tr>`).join('')}</tbody></table>
      <p class=cz-rules>Ante puis 5 cartes chacun, une carte de la banque visible. Couchez-vous (l'ante est perdue) ou relancez du double de l'ante. La banque se qualifie avec As-Roi ou mieux : sinon l'ante est payée 1 pour 1 et la relance rendue. Si elle se qualifie et que vous gagnez : ante 1 pour 1, relance selon la table. Ante de 5 € à 100 €.</p></div></div>
    <div class=cz-bar>${chipsHtml([5,10,25,100])}<div class=cz-stk><small>Ante</small><b id=z-stk>${eur(lastA)}</b></div>
      <div class=cz-acts id=st-acts></div></div>`;
  if(![5,10,25,100].includes(lastA))lastA=10;chip=lastA;m.querySelectorAll('.cz-chip').forEach(b=>b.classList.toggle('on',+b.dataset.v===chip));
  function acts(){$('st-acts').innerHTML=ph==='bet'?`<button class="cz-btn pri" data-z=stgo>Distribuer</button>`
    :ph==='dec'?`<button class=cz-btn data-z=stf>Se coucher</button><button class="cz-btn pri" data-z=str>Relancer ${eur(ante*2)}</button>`:''}
  acts();say(`Ante ${eur(lastA)} · choisissez un jeton pour la changer`);
  svPut({g:'st',ph:'bet',a:lastA});const unpk=peek('stud',m.querySelector('.st-pt'),'afterbegin');
  H.chip=()=>{if(ph!=='bet'||busy)return;lastA=chip;A.data().sta=lastA;A.save();$('z-stk').textContent=eur(lastA);svPut({g:'st',ph:'bet',a:lastA});say(`Ante ${eur(lastA)} · il faut ${eur(lastA*3)} pour pouvoir relancer`)};
  async function deal(){if(busy||ph!=='bet')return;ante=lastA;if(A.bank()+1e-9<ante*3)return toast(`Il faut ${eur(ante*3)} pour jouer (ante et relance).`);
    take(ante);setBusy(true);m.querySelectorAll('.st-pt tr').forEach(r=>r.classList.remove('hit'));$('st-a').innerHTML=pc(ante);$('st-r').innerHTML='';$('st-dn').textContent='';$('st-pn').textContent='';
    deck=shuffle([...Array(52).keys()]);pl=[];dl=[];for(let i=0;i<5;i++){pl.push(deck.pop());dl.push(deck.pop())}
    $('st-p').innerHTML='';$('st-d').innerHTML='';say('Distribution');
    for(let i=0;i<5;i++){$('st-p').insertAdjacentHTML('beforeend',`<div class="cz-cd in"><div class=cz-f>${face(pl[i])}</div><div class=cz-b></div></div>`);await sleep(120);
      $('st-d').insertAdjacentHTML('beforeend',`<div class="cz-cd in"><div class=cz-f>${i===4?face(dl[i]):''}</div><div class=cz-b></div></div>`);await sleep(120)}
    for(const el of $('st-p').children)await flip(el,110);await flip($('st-d').children[4],250);
    const pe=ev(pl);$('st-pn').textContent='· '+pkName(pe);ph='dec';acts();svPut({g:'st',ph:'dec',p:pl,d:[-1,-1,-1,-1,dl[4]],a:ante});say(`Vous avez ${pkName(pe).toLowerCase()} · vous couchez ou vous relancez ?`);setBusy(false)}
  async function end(raised){if(busy||ph!=='dec')return;setBusy(true);ph='show';acts();
    if(raised){if(!take(ante*2)){ph='dec';acts();setBusy(false);return}$('st-r').innerHTML=pc(ante*2)}
    const pe=ev(pl),de=ev(dl);
    if(!raised){track('stud',-ante);svPut({g:'st',ph:'end',p:pl,d:[-1,-1,-1,-1,dl[4]],a:ante,f:1,x:-ante});say(`Vous vous couchez · ante perdue (${eur(ante)})`,'bad');$('st-a').innerHTML='';}
    else{const ret=studRet(ante,true,pe,de);give(ret);track('stud',ret-ante*3);svPut({g:'st',ph:'end',p:pl,d:dl,a:ante,x:r2(ret-ante*3)});
      for(let i=0;i<4;i++){const el=$('st-d').children[i];el.querySelector('.cz-f').innerHTML=face(dl[i]);await flip(el,300)}
      $('st-dn').textContent='· '+pkName(de);const q=de[0]>=1||de[0]===0&&de[1]===14&&de[2]===13,c=cmp(pe,de);
      m.querySelector(`.st-pt tr[data-k="${pe[0]}"]`)?.classList.add('hit');
      const txt=!q?`La banque ne se qualifie pas (${pkName(de).toLowerCase()}) · ante payée, relance rendue`:c>0?`${pkName(pe)} bat ${pkName(de).toLowerCase()} · relance payée ${STP[pe[0]]} pour 1`:c<0?`La banque gagne avec ${pkName(de).toLowerCase()}`:'Égalité parfaite · mises rendues';
      upd();say(`${txt} · ${ret>ante*3?`+${eur(ret-ante*3)}`:ret===ante*3?'0 €':`−${eur(ante*3-ret)}`}`,ret>ante*3?'good':ret<ante*3?'bad':'');if(ret>ante*3)winFx(ret-ante*3,STP[pe[0]]>=7&&q&&c>0)}
    upd();await sleep(600);ph='bet';acts();setBusy(false)}
  H.stgo=deal;H.stf=()=>end(false);H.str=()=>end(true);H.key=()=>ph==='bet'?deal():null;
  return()=>{unpk()}}

// =====================================================================
// TABLES PARTAGÉES (à plusieurs) : l'appareil qui tient le sabot fait les tirages pour tout le monde
const MPG=['rou','bou','bac'],MPBET=15000,MPDUR={rou:12500,bou:9800,bac:10500};
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const ROUK=new Set(['rouge','noir','pair','impair','manque','passe','c1','c2','c3','d1','d2','d3',...Array.from({length:37},(_,i)=>'n'+i)]);
const BOUK=new Set(['impair','pair','manque','passe','rouge','noir','n1','n2','n3','n4','n5','n6','n7','n8','n9']),BACK=new Set(['p','b','t']);
const MPMAX={rou:RMAX,bou:k=>/^n\d/.test(k)?100:500,bac:k=>k==='t'?200:1000};
const PID=/^[a-z0-9]{4,24}$/;
function mpValid(g,x){if(!x||typeof x!=='object'||!x.b||typeof x.b!=='object')return null;const K=g==='rou'?ROUK:g==='bou'?BOUK:BACK,b={};let st=0;
  for(const k of Object.keys(x.b).slice(0,60)){const a=Math.round(+x.b[k]*100)/100;if(!K.has(k)||!Number.isFinite(a)||a<=0)continue;if(a>MPMAX[g](k)+1e-9||g==='bac'&&a<5)return null;b[k]=a;st+=a}
  const an=g==='rou'&&Array.isArray(x.a)?x.a.slice(0,20).filter(y=>y&&typeof y.k==='string'&&own(ANN,y.k)&&Number.isFinite(+y.u)&&+y.u>0&&+y.u<=500).map(y=>({k:y.k,u:r2(+y.u)})):[];
  st+=an.reduce((s,y)=>s+y.u*units(y.k),0);return{b,a:an,stake:r2(st)}}
function mpFresh(rn0){const o={};for(const g of MPG)o[g]=Object.assign({rn:rn0||1,ph:'bet',tE:null,t0:0,res:null,st:{},rt:{},bt:{},sg:{},hs:[]},g==='bac'?{sh:null,cut:0,rd:''}:{});return o}
function mpDraw(g,G){if(g==='rou')return rnd(37);if(g==='bou')return rnd(18);
  if(!G.sh||G.sh.length<=G.cut||G.sh.length<12){const s=[];for(let d=0;d<8;d++)for(let c=0;c<52;c++)s.push(c);shuffle(s);const f=s.pop(),v=bval(f)||10;s.splice(s.length-v,v);G.sh=s;G.cut=14+rnd(8);G.rd=''}
  const R=bacDraw(()=>G.sh.pop());G.rd=(G.rd+R.w).slice(-72);return{p:R.p,b:R.b,w:R.w}}
const mpRet=(g,bt,res)=>g==='rou'?rouRet(bt.b,bt.a,res):g==='bou'?bouRet(bt.b,DISH[res]):bacRet(bt.b,res.w);
// un pas du sabot : ins = [[pid, entrées]], here = joueurs présents, banks = capitaux de la table
function mpStep(T,ins,here,now){if(!T.cz)T.cz=mpFresh(T.czrn);if(!T.cza)T.cza={};let ch=false;const bk=T.banks,ok=pid=>PID.test(pid)&&bk[pid]!=null;
  for(const[pid,inp]of ins){if(!ok(pid)||!inp||typeof inp!=='object')continue;
    const cd=inp.cd;if(cd&&typeof cd==='object'&&cd.s===T.sid&&Number.isFinite(+cd.c)){const c=r2(+cd.c),d=r2(c-(T.cza[pid]||0));if(d){bk[pid]=r2(Math.max(0,bk[pid]+d));T.cza[pid]=c;ch=true}}
    const cb=inp.cb;if(cb&&typeof cb==='object')for(const g of MPG){const x=cb[g],G=T.cz[g];if(!x||typeof x!=='object'||G.ph!=='bet'||x.r!==G.rn)continue;
      let sig;try{sig=JSON.stringify([x.b,x.a])}catch(e){continue}if(G.sg[pid]===sig)continue;G.sg[pid]=sig;const v=mpValid(g,x);if(!v)continue;
      const old=G.st[pid]||0,d=r2(v.stake-old);if(d>bk[pid]+1e-9)continue;bk[pid]=r2(bk[pid]-d);
      if(v.stake>0){G.st[pid]=v.stake;G.bt[pid]=v}else{delete G.st[pid];delete G.bt[pid]}ch=true}}
  for(const g of MPG){const G=T.cz[g],at=ins.filter(([pid,inp])=>ok(pid)&&inp&&inp.cg===g);
    if(G.ph==='bet'){const has=Object.keys(G.st).length>0;
      if(!at.length&&!has){if(G.tE){G.tE=null;ch=true}continue}
      if(!G.tE){G.tE=now+MPBET;ch=true}
      const all=at.length>0&&at.every(([,inp])=>inp.cy&&typeof inp.cy==='object'&&inp.cy[g]===G.rn);
      if(now>=G.tE||all&&has){
        for(const pid of Object.keys(G.st))if(!here.has(pid)){bk[pid]=r2(bk[pid]+G.st[pid]);delete G.st[pid];delete G.bt[pid]}
        G.res=mpDraw(g,G);G.rt={};for(const pid of Object.keys(G.bt)){const r=mpRet(g,G.bt[pid],G.res);G.rt[pid]=r;bk[pid]=r2(bk[pid]+r)}
        if(g!=='bac'){G.hs.unshift(g==='rou'?G.res:DISH[G.res]);G.hs.length=Math.min(G.hs.length,20)}
        G.ph='spin';G.t0=now;G.tE=null;ch=true}}
    else if(now-G.t0>=MPDUR[g]){Object.assign(G,{rn:G.rn+1,ph:'bet',st:{},bt:{},sg:{},rt:{},res:null,tE:at.length?now+MPBET:null});ch=true}}
  return ch}
function mpPub(cz){const o={};for(const g of MPG){const G=cz[g];o[g]={rn:G.rn,ph:G.ph,st:G.st,hs:G.hs.slice(0,14)};if(G.ph==='spin'){o[g].rt=G.rt;o[g].res=G.res}if(g==='bac'){o[g].rd=G.rd;o[g].sl=G.sh?G.sh.length:0}}return o}
function mpTimers(o,cz,now){for(const g of MPG){const G=cz[g];if(!o[g])continue;o[g].l=G.tE?G.tE-now:null;o[g].e=G.ph==='spin'?now-G.t0:null}}
const mpTm=cz=>MPG.map(g=>[cz[g].ph,cz[g].tE,cz[g].t0].join()).join('|');
const nums=o=>{const r={};if(o&&typeof o==='object')for(const k of Object.keys(o).slice(0,20))if(PID.test(k)&&Number.isFinite(+o[k]))r[k]=+o[k];return r};
const cardsOk=a=>Array.isArray(a)&&a.length>=2&&a.length<=3&&a.every(c=>Number.isInteger(c)&&c>=0&&c<52);
function mpUnpub(x,at){const o={};for(const g of MPG){const y=x&&x[g];if(!y||typeof y!=='object'){o[g]={ph:'wait'};continue}
  const ph=y.ph==='spin'?'spin':'bet',n=v=>Number.isFinite(+v)?+v:0;let res=null;
  if(ph==='spin'){if(g==='rou'&&Number.isInteger(y.res)&&y.res>=0&&y.res<37)res=y.res;else if(g==='bou'&&Number.isInteger(y.res)&&y.res>=0&&y.res<18)res=y.res;
    else if(g==='bac'&&y.res&&cardsOk(y.res.p)&&cardsOk(y.res.b)){const P=bpt(y.res.p),B=bpt(y.res.b);res={p:y.res.p,b:y.res.b,w:P>B?'p':B>P?'b':'t'}}}
  o[g]={rn:n(y.rn),ph:res==null&&ph==='spin'?'wait':ph,st:nums(y.st),rt:nums(y.rt),res,hs:(Array.isArray(y.hs)?y.hs:[]).filter(v=>Number.isInteger(v)&&v>=0&&v<=36).slice(0,14),
    rd:String(y.rd||'').replace(/[^pbt]/g,'').slice(-72),sl:n(y.sl),tE:y.l!=null?at+n(y.l):null,t0:y.e!=null?at-n(y.e):0}}return o}
function mpView(cz){const o={};for(const g of MPG){const G=cz[g];o[g]={rn:G.rn,ph:G.ph,st:G.st,rt:G.rt,res:G.res,hs:G.hs,rd:G.rd||'',sl:G.sh?G.sh.length:0,tE:G.tE,t0:G.t0}}return o}
// côté joueur : suit la manche du sabot, envoie ses mises, joue l'animation du coup tiré
function mpCtl(g,o){const me=A.mp.me;let seen=-1,anim=-1,shown=-1,alive=true;A.mp.enter(g);
  const S=()=>A.mp.state(g);
  H.bank=()=>{const s=S();if(!s||s.ph==='wait')return A.bank();if(s.ph==='bet')return r2(A.bank()+(s.rn===seen?(+s.st[me]||0):0)-(s.rn===seen?o.stake():0));
    return r2(A.bank()-(shown===s.rn||anim!==s.rn?0:(+s.rt[me]||0)))};
  const canBet=()=>{const s=S();return!!(s&&s.ph==='bet'&&s.rn===seen&&!busy)};
  function send(){const s=S();if(canBet())A.mp.bet(g,s.rn,o.payload())}
  function who(s){const el=$('z-who');if(!el)return;const ps=A.mp.here(g);
    el.innerHTML='<small>À la table</small>'+ps.map(p=>`<span class="${p.me?'me':''}">${esc(p.name)}${(+s.st[p.pid])?` · ${eur(s.st[p.pid])}`:''}${s.ph==='bet'&&p.ready===s.rn?' <i>prêt</i>':''}</span>`).join('')}
  let running=false;
  async function tick(){if(!alive||running)return;const s=S();
    if(!s||s.ph==='wait'){if(!busy)say('Ouverture de la table partagée…');return}
    who(s);
    if(s.ph==='bet'){if(seen!==s.rn&&!busy){seen=s.rn;o.fresh(s)}
      if(!busy){o.idle(s.tE?Math.max(0,Math.ceil((s.tE-Date.now())/1000)):null,A.mp.ready(g)===s.rn);upd()}}
    else if(s.ph==='spin'&&!busy){if(seen===s.rn&&anim!==s.rn){anim=s.rn;running=true;try{await o.show(s,+s.st[me]||0,+s.rt[me]||0)}finally{running=false}shown=s.rn;upd()}
      else if(seen!==s.rn){say('Coup en cours · vous jouerez au prochain');upd()}}
    const r=$('z-rdy');if(r){const rd=s.ph==='bet'&&A.mp.ready(g)===s.rn;r.disabled=!canBet()||rd;r.textContent=rd?'Prêt, en attente…':'Je suis prêt'}}
  const iv=setInterval(tick,250);
  return{tick,send,canBet,avail:()=>H.bank(),st:S,hs:()=>{const s=S();return s&&s.hs||[]},rev:rn=>{shown=rn},
    ready:()=>{const s=S();if(!canBet())return;A.mp.setReady(g,s.rn);tick()},
    stop(){alive=false;clearInterval(iv);if(canBet()&&o.stake())A.mp.bet(g,S().rn,{b:{},a:[]});delete H.bank;A.mp.enter('salon')}}}

// ---------- écrans des potes (à plusieurs) : chacun voit ce que les autres ont à l'écran, sans pouvoir y toucher
const PKG={slots:'sl',vpoker:'vp',stud:'st',billard:'bi'};
let svLast='';
function svPut(o){if(!A||!A.mp||!A.mp.put)return;const s=o?JSON.stringify(o):'';if(s===svLast)return;svLast=s;A.mp.put('sv',o||null)}
const okC=c=>Number.isInteger(c)&&c>=0&&c<52,okN=(x,max=1e6)=>Number.isFinite(+x)&&Math.abs(+x)<=max?+x:0;
const cards5=a=>Array.isArray(a)?a.slice(0,5).map(c=>okC(c)?c:-1):[];
const PEEK={
  sl(e,sv){if(!e.st.init){e.body.innerHTML=`<div class=pk-sl>${[0,1,2].map(()=>'<div class=pk-reel></div>').join('')}</div>`;e.st.init=1}
    const reels=[...e.body.querySelectorAll('.pk-reel')],stops=Array.isArray(sv.s)&&sv.s.length===3&&sv.s.every(Number.isInteger)?sv.s:[0,0,0],b=okN(sv.b,1000),w=okN(sv.w),n=okN(sv.n);
    const showR=()=>reels.forEach((el,r)=>{el.classList.remove('spin');el.innerHTML=[-1,0,1].map(o=>sym(symAt(r,stops[r]+o))).join('')});
    const txt=()=>e.t(n?(w>0?`Mise ${eur(b)} · gagne ${eur(w)}`:`Mise ${eur(b)} · rien cette fois`):`Mise ${eur(b)} par tour`,w>0&&n?'good':'');
    clearTimeout(e.st.to);
    if(e.st.n!=null&&n!==e.st.n&&n){reels.forEach((el,r)=>{el.classList.add('spin');el.innerHTML=Array.from({length:6},()=>sym(rnd(8))).join('')});e.t('Les rouleaux tournent…');
      e.st.to=setTimeout(()=>{showR();txt();if(w>0)e.el.classList.add('win'),setTimeout(()=>e.el.classList.remove('win'),1400)},1500)}
    else{showR();txt()}e.st.n=n},
  vp(e,sv){const c=cards5(sv.c),h=okN(sv.h,31),r=Number.isInteger(sv.r)&&sv.r>=0&&sv.r<VPT.length?sv.r:-1,b=okN(sv.b,1000),w=okN(sv.w);
    e.body.innerHTML=`<div class=pk-cards>${c.length?c.map((x,i)=>x>=0?cardEl(x,true,h>>i&1?'held':''):backEl()).join(''):Array.from({length:5},()=>backEl()).join('')}</div>`;
    e.t(sv.ph==='hold'?(r>=0?`${VPT[r][0]} servie · choisit ses cartes`:'Choisit les cartes à garder'):sv.ph==='end'?(r>=0?`${VPT[r][0]} · gagne ${eur(w)}`:`Aucune combinaison · mise ${eur(b)} perdue`):`Mise ${eur(b)} · va distribuer`,sv.ph==='end'?(r>=0?'good':'bad'):'')},
  st(e,sv){const p=cards5(sv.p),d=cards5(sv.d),a=okN(sv.a,100),x=okN(sv.x);
    const row=(cs,lab)=>`<div class=pk-hand><small>${lab}</small><div class=pk-cards>${(cs.length?cs:[-1,-1,-1,-1,-1]).map(c=>c>=0?cardEl(c,true):backEl()).join('')}</div></div>`;
    e.body.innerHTML=row(d,'Banque')+row(p,'Ses cartes');
    const pn=p.length===5&&p.every(c=>c>=0)?pkName(ev(p)):'',dn=d.length===5&&d.every(c=>c>=0)?pkName(ev(d)):'';
    e.t(sv.ph==='dec'?`${pn} · se couche ou relance ?`:sv.ph==='end'?(sv.f?`Se couche · −${eur(a)}`:`${pn}${dn?` contre ${dn.toLowerCase()}`:''} · ${x>0?'+':x<0?'−':''}${eur(Math.abs(x))}`):`Ante ${eur(a)}`,sv.ph==='end'?(x>0?'good':x<0?'bad':''):'')},
  bi(e,sv){if(!e.st.cv){e.body.innerHTML='<canvas class=pk-bi width=300 height=158></canvas>';e.st.cv=e.body.firstChild}
    const go=()=>{if(window.Billard&&window.Billard.mini)window.Billard.mini(e.st.cv,typeof sv.b==='string'?sv.b:'')};if(window.Billard)go();else loadBil().then(go).catch(()=>{});
    e.t({ai:"Joue contre l'ordinateur",duo:'Joue à deux sur son téléphone',free:"S'entraîne",net:'Joue en ligne : rejoins la partie !'}[sv.m]||'Choisit un mode')}};
function peek(g,host,where='beforeend'){if(!A.mp||!A.mp.others||!host)return()=>{};const k=PKG[g];
  host.insertAdjacentHTML(where,`<section class=pk hidden aria-label="Les écrans de tes potes"><h4>À côté de toi</h4><div class=pk-row></div></section>`);
  const box=where==='afterbegin'?host.firstElementChild:host.lastElementChild,row=box.querySelector('.pk-row'),els=new Map();let alive=true;
  const tick=()=>{if(!alive)return;let L=A.mp.others().filter(o=>o.cg===g);
    if(g==='billard'&&window.Billard&&window.Billard._t&&window.Billard._t.mode&&window.Billard._t.mode()==='net')L=L.filter(o=>!(o.sv&&o.sv.m==='net'));
    for(const[pid,e]of els)if(!L.some(o=>o.pid===pid)){clearTimeout(e.st.to);e.el.remove();els.delete(pid)}
    for(const o of L){let e=els.get(o.pid);
      if(!e){const el=document.createElement('div');el.className='pk-s pk-g-'+k;el.innerHTML='<b class=pk-n></b><div class=pk-b></div><small class=pk-t></small>';row.appendChild(el);
        const tt=el.querySelector('.pk-t');e={el,body:el.querySelector('.pk-b'),k:'',st:{},t:(x,c='')=>{tt.textContent=x;tt.className='pk-t'+(c?' '+c:'')}};els.set(o.pid,e)}
      const sv=o.sv&&o.sv.g===k?o.sv:null,key=JSON.stringify([o.name,sv]);if(key===e.k)continue;e.k=key;e.el.querySelector('.pk-n').textContent=o.name;
      if(!sv){e.body.innerHTML='';e.st={};e.t('Arrive…');continue}try{PEEK[k](e,sv)}catch(x){console.warn(x)}}
    box.hidden=!els.size};
  tick();const iv=setInterval(tick,300);return()=>{alive=false;clearInterval(iv);for(const e of els.values())clearTimeout(e.st.to)}}

// ---------- coin billard (module à part, chargé à la demande)
let bilP=null;
function loadBil(){if(window.Billard)return Promise.resolve();if(bilP)return bilP;
  bilP=new Promise((ok,ko)=>{const sc=document.createElement('script');sc.src='billard.js';sc.onload=ok;sc.onerror=()=>{bilP=null;ko()};document.head.appendChild(sc)});return bilP}
function G_billard(m){const h=H;let un=null,dead=false;m.innerHTML='<div class=bl-load>Préparation de la table…</div>';
  loadBil().then(()=>{if(dead||H!==h)return;const MP=A.mp&&A.mp.others?A.mp:null;
    un=window.Billard.mount(m,{say,toast,data:()=>A.data(),save:()=>A.save(),H:h,sv:MP?svPut:null,net:MP?{me:MP.me,myName:MP.myName,others:MP.others,put:MP.put}:null});
    const unpk=peek('billard',m,'beforeend'),u0=un;un=()=>{unpk();u0()}})
    .catch(()=>{if(!dead)m.innerHTML='<div class=bl-load>Impossible de charger le billard. Vérifie ta connexion puis réessaie.</div>'});
  return()=>{dead=true;if(un)un()}}

const G={roulette:G_roulette,boule:G_boule,slots:G_slots,baccarat:G_baccarat,vpoker:G_vpoker,stud:G_stud,billard:G_billard};

// =====================================================================
function css(){if(document.getElementById('cz-css'))return;const s=document.createElement('style');s.id='cz-css';s.textContent=`
html.cz-lock,html.cz-lock body{overflow:hidden}
.cz{--g:#e5bd55;--g2:#f6dc8c;--ink:#f6efe2;--mut:#c4b29b;--cw:66px;position:fixed;inset:0;z-index:60;display:grid;grid-template-rows:auto minmax(0,1fr);color:var(--ink);font:16px/1.45 Inter,system-ui,sans-serif;
  background:radial-gradient(ellipse at 50% -10%,#4a1420 0,#1d0a10 48%,#0a0507 100%);overflow:hidden}
.cz::before{content:"";position:absolute;inset:0;pointer-events:none;opacity:.07;background:repeating-linear-gradient(45deg,var(--g) 0 1px,transparent 1px 22px),repeating-linear-gradient(-45deg,var(--g) 0 1px,transparent 1px 22px)}
.cz button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.cz button:focus-visible{outline:3px solid var(--g);outline-offset:2px}
.cz .small{font-size:13px;color:var(--mut)}.cz .pos{color:#5fcf8d}.cz .neg{color:#e0584f}
.cz-top{margin:0;max-width:none;width:100%;flex-wrap:nowrap;position:relative;z-index:2;display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:10px;padding:10px 14px;padding-top:max(10px,env(safe-area-inset-top));border-bottom:1px solid #e5bd5540;background:linear-gradient(#0008,#0000)}
.cz-top h2{margin:0;text-align:center;font:700 clamp(17px,4.4vw,24px)/1.1 Cinzel,Georgia,serif;letter-spacing:.06em;color:var(--g);text-shadow:0 0 18px #e5bd5555;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cz-back{min-height:42px;padding:0 14px;border-radius:999px;border:1px solid #e5bd5580;background:#0006;font-weight:700}
.cz-back:disabled{opacity:.4}
.cz-bank{display:grid;justify-items:end;line-height:1.1}.cz-bank small{font-size:11px;color:var(--mut);text-transform:uppercase;letter-spacing:.12em}.cz-bank b{font-size:clamp(16px,4vw,21px);color:#fff}
.cz-rl{margin-top:3px;border:0;border-radius:6px;background:var(--g);color:#2a1a05;font-size:12px;font-weight:800;padding:3px 8px}.cz-rl[hidden]{display:none}
.cz-main{position:relative;z-index:1;overflow:auto;padding:14px 14px calc(20px + env(safe-area-inset-bottom));overscroll-behavior:contain}
.cz-toast{position:absolute;left:50%;top:70px;z-index:9;transform:translate(-50%,-20px);opacity:0;pointer-events:none;padding:10px 16px;border-radius:12px;background:#000d;border:1px solid var(--g);font-weight:600;transition:.3s;max-width:90vw;text-align:center}
.cz-toast.on{opacity:1;transform:translate(-50%,0)}
/* portes */
.cz-doors{position:absolute;inset:0;z-index:20;pointer-events:none}
.cz-door{position:absolute;top:0;bottom:0;width:50.5%;background:linear-gradient(90deg,#140609,#2a0d14 50%,#140609);box-shadow:inset 0 0 0 10px #0a0305,inset 0 0 0 12px #e5bd5599;transition:transform 1.3s cubic-bezier(.7,0,.2,1)}
.cz-door::before{content:"";position:absolute;inset:40px 30px;border:2px solid #e5bd5588;background:repeating-linear-gradient(90deg,transparent 0 30px,#e5bd5518 30px 32px),radial-gradient(circle at 50% 50%,#e5bd5522,transparent 60%)}
.cz-door::after{content:"";position:absolute;top:50%;width:10px;height:70px;margin-top:-35px;border-radius:5px;background:linear-gradient(#fff3c4,#b8902d)}
.cz-door.l{left:0}.cz-door.l::after{right:18px}.cz-door.r{right:0}.cz-door.r::after{left:18px}
.cz-doors.open .cz-door.l{transform:translateX(-102%)}.cz-doors.open .cz-door.r{transform:translateX(102%)}
.cz-wel{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;text-align:center;gap:4px;transition:opacity .6s,transform 1.2s;animation:czwel .8s ease both}
.cz-wel small{font-size:13px;letter-spacing:.35em;text-transform:uppercase;color:var(--mut)}
.cz-wel b{font:700 clamp(34px,9vw,64px)/1 Cinzel,Georgia,serif;color:var(--g);text-shadow:0 0 30px #e5bd5588;background:linear-gradient(100deg,#b8902d 20%,#fff6d0 45%,#e5bd55 55%,#b8902d 80%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;animation:czshine 1.6s ease .2s both}
.cz-wel em{font-style:normal;color:var(--mut);letter-spacing:.2em;font-size:12px;text-transform:uppercase}
.cz-doors.open .cz-wel{opacity:0;transform:scale(1.25)}
@keyframes czwel{from{opacity:0;transform:scale(.85)}}
@keyframes czshine{from{background-position:100% 0}to{background-position:0 0}}
/* salon */
.lobby{display:grid;align-content:start;gap:16px;max-width:1100px;margin:0 auto;width:100%}
.lb-hero{text-align:center;padding:8px 8px 0}.lb-hero h3{margin:0;font:700 clamp(26px,6vw,40px)/1.1 Cinzel,Georgia,serif;color:var(--g)}
.lb-hero p{margin:6px auto 0;max-width:640px;color:var(--mut);font-size:14px}.lb-k{letter-spacing:.3em;text-transform:uppercase;font-size:11px!important;color:var(--g)!important}
.lb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}
.lb-tile{position:relative;display:grid;grid-template-columns:92px minmax(0,1fr);gap:14px;align-items:center;text-align:start;padding:14px;border-radius:18px;border:1px solid #e5bd5555;background:linear-gradient(160deg,#2b0f17,#140709);box-shadow:0 10px 24px #0008,inset 0 1px 0 #ffffff12;overflow:hidden;animation:czup .5s cubic-bezier(.2,.8,.3,1) var(--d) both;transition:transform .2s,box-shadow .2s,border-color .2s}
.lb-tile::after{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 35%,#fff3 50%,transparent 65%);transform:translateX(-120%);transition:transform .7s}
.lb-tile:hover,.lb-tile:focus-visible{transform:translateY(-3px);border-color:var(--g);box-shadow:0 14px 30px #000a,0 0 24px #e5bd5533}
.lb-tile:hover::after{transform:translateX(120%)}
.lb-tx{display:grid;gap:3px}.lb-tx b{font:700 19px/1.15 Cinzel,Georgia,serif;color:var(--g2)}.lb-tx span{font-size:13px;color:var(--mut)}.lb-tx em{font-style:normal;font-size:12px;font-weight:700}
.lb-art{display:grid;place-items:center;width:92px;height:92px;border-radius:50%;background:radial-gradient(circle,#0d5c3c,#062a1b);box-shadow:inset 0 0 0 3px #e5bd5566,0 6px 14px #000a}
.lb-tx i{font-style:normal;font-size:11px;font-weight:800;justify-self:start;padding:1px 8px;border-radius:999px;margin-top:2px}.lb-mp{background:#5fcf8d;color:#062a1b}.lb-solo{background:#ffffff1a;color:var(--mut)}
.cz-who{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;align-items:center;width:100%}.cz-who small{font-size:11px;color:var(--mut);text-transform:uppercase;letter-spacing:.1em}
.cz-who span{padding:3px 10px;border-radius:999px;background:#0008;border:1px solid #ffffff22;font-size:13px;font-weight:600}.cz-who span.me{border-color:var(--g)}
.cz-who i{font-style:normal;font-size:11px;font-weight:800;background:#5fcf8d;color:#062a1b;border-radius:6px;padding:0 5px;margin-left:3px}
.lb-net{text-align:center;margin:0;font-size:15px}.lb-foot{text-align:center;color:var(--mut);font-size:12px;margin:0 0 10px}
@keyframes czup{from{opacity:0;transform:translateY(18px)}}
.art-rl{width:74px;height:74px;border-radius:50%;background:repeating-conic-gradient(#b3121f 0 9.73deg,#141414 9.73deg 19.46deg);position:relative;box-shadow:0 0 0 4px #5a2c14,0 0 0 5px var(--g);animation:czrot 9s linear infinite}
.art-rl i{position:absolute;inset:20px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#a8703e,#4b2a14);box-shadow:0 0 0 2px var(--g)}
.art-rl::after{content:"";position:absolute;left:50%;top:6px;width:9px;height:9px;margin-left:-4.5px;border-radius:50%;background:#fff;box-shadow:0 1px 3px #000}
.lb-tile:hover .art-rl{animation-duration:2s}
@keyframes czrot{to{transform:rotate(360deg)}}
.art-bo{position:relative;width:76px;height:76px;border-radius:50%;background:radial-gradient(circle,#e5bd55 0 26%,#0d4a30 27%)}
.art-bo i{position:absolute;left:50%;top:50%;width:16px;height:16px;margin:-8px;border-radius:50%;display:grid;place-items:center;font:700 9px Inter;color:#fff;background:#141414}
${[1,2,3,4,5,6,7,8,9].map((n,i)=>`.art-bo .b${n}{transform:rotate(${i*40}deg) translateY(-29px) rotate(${-i*40}deg);background:${n===5?'#d9a514':[2,4,7,9].includes(n)?'#b3121f':'#141414'}}`).join('')}
.art-sl{display:flex;gap:3px;padding:8px 6px;border-radius:10px;background:linear-gradient(#f5d76e,#9c741d);box-shadow:0 0 0 2px #2a1a05}
.art-sl i{display:grid;place-items:center;width:20px;height:30px;border-radius:4px;background:#fffaf0;font:800 italic 22px Cinzel,serif;color:#c3121f;font-style:normal}
.art-cd{position:relative;width:76px;height:76px}
.art-cd i,.art-vp i{position:absolute;display:grid;justify-items:center;align-content:center;width:38px;height:54px;border-radius:5px;background:#fbf7ee;color:#b3182d;font:700 19px/1 Cinzel,serif;box-shadow:-2px 2px 5px #0008;left:8px;top:12px;transform:rotate(-12deg)}
.art-cd i small{font-size:15px;font-family:"Segoe UI Symbol","DejaVu Sans",sans-serif}
.art-cd i.k{left:30px;top:8px;transform:rotate(10deg);color:#1c2340}
.art-vp{position:relative;width:80px;height:70px}.art-vp i{width:28px;height:40px;font-size:13px;left:calc(4px + var(--i)*11px);top:calc(16px + (var(--i) - 2)*(var(--i) - 2)*2px);transform:rotate(calc((var(--i) - 2)*12deg));color:#1c2340}
.art-st{position:relative;width:76px;height:76px}.art-st i{position:absolute;width:40px;height:40px;border-radius:50%;left:18px;background:radial-gradient(circle,#c62828 0 47%,#fff9 48% 51%,#c62828 52% 63%,transparent 64%),repeating-conic-gradient(#f5f1e8 0 12deg,#c62828 12deg 45deg);box-shadow:0 2px 3px #000a}
.art-st i:nth-child(1){top:30px}.art-st i:nth-child(2){top:24px}.art-st i:nth-child(3){top:18px;background:radial-gradient(circle,#1b1b1b 0 47%,#fff9 48% 51%,#1b1b1b 52% 63%,transparent 64%),repeating-conic-gradient(#f5f1e8 0 12deg,#1b1b1b 12deg 45deg)}
.art-st b{position:absolute;right:2px;top:2px;font-size:26px;color:var(--g)}
/* éléments communs */
.cz-say{min-height:44px;padding:9px 16px;border-radius:999px;background:#000a;border:1px solid #e5bd5544;text-align:center;font-weight:600;display:grid;place-items:center;transition:background .3s,border-color .3s}
.cz-say.hot{border-color:#ff6b5b;color:#ffd7d2}.cz-say.good{border-color:#5fcf8d;background:#0b2a1b;color:#c9f5d9}.cz-say.bad{border-color:#e0584f66}
.cz-bar{position:sticky;bottom:calc(-20px - env(safe-area-inset-bottom));z-index:5;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin:14px -14px -20px;padding:12px 14px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(#1a0a0ef2,#0c0507f8);border-top:1px solid #e5bd5555;backdrop-filter:blur(6px)}
.cz-chips{display:flex;gap:6px;flex-wrap:wrap}
.cz-chip{width:46px;height:46px;border-radius:50%;border:0;color:#fff;font-weight:800;font-size:13px;background:radial-gradient(circle,var(--c) 0 47%,#fff9 48% 51%,var(--c) 52% 63%,transparent 64%),repeating-conic-gradient(#f5f1e8 0 12deg,var(--c) 12deg 45deg);box-shadow:0 3px 5px #0009;text-shadow:0 1px 2px #000;transition:transform .15s}
.cz-chip.on{transform:translateY(-6px);box-shadow:0 0 0 3px var(--g),0 8px 10px #000a}
.cz-stk{display:grid;line-height:1.15}.cz-stk small{font-size:11px;color:var(--mut);text-transform:uppercase;letter-spacing:.1em}.cz-stk b{font-size:19px}
.cz-acts{display:flex;gap:8px;flex-wrap:wrap}
.cz-btn{min-height:46px;padding:0 16px;border-radius:12px;border:1px solid #6b4d3a;background:#2e1a1f;font-weight:700}
.cz-btn:hover:not(:disabled){background:#40252c}.cz-btn:disabled{opacity:.4}
.cz-btn.pri{border:0;background:linear-gradient(#f6dc8c,#d4a43c);color:#2a1a05;box-shadow:0 4px 12px #e5bd5544}
.cz.busy .cz-btn,.cz.busy .cz-chip{opacity:.45;pointer-events:none}
.cz-btn2{display:grid;justify-items:center;line-height:1.15;min-height:46px;padding:6px 10px;border-radius:12px;border:1px solid #e5bd5566;background:#0d4a30;font-weight:700;font-size:13px}
.cz-btn2 small{font-weight:400;font-size:11px;color:#cfe8da}
.cz-rules{font-size:12.5px;color:var(--mut);margin:10px 2px 0}
.cz-x{border:0;background:none;color:var(--g);text-decoration:underline;font-size:13px;padding:4px}
.cz-pc{position:absolute;left:50%;top:50%;width:30px;height:30px;margin:-15px;border-radius:50%;display:grid;place-items:center;font:800 10px/1 Inter;font-style:normal;color:#fff;text-shadow:0 1px 1px #000;z-index:2;
  background:radial-gradient(circle,var(--c) 0 47%,#fff9 48% 51%,var(--c) 52% 63%,transparent 64%),repeating-conic-gradient(#f5f1e8 0 12deg,var(--c) 12deg 45deg);box-shadow:0 2px 4px #000c;animation:czchip .25s cubic-bezier(.2,.9,.3,1.3)}
@keyframes czchip{from{transform:translateY(-14px) scale(1.3);opacity:0}}
.cz-slot{position:absolute;inset:0;pointer-events:none}
.cz-slot.lost .cz-pc{transition:transform .7s cubic-bezier(.6,0,.4,1),opacity .7s;transform:translate(0,-200px) scale(.4);opacity:0}
.cz-win{position:absolute;left:50%;top:42%;z-index:15;transform:translate(-50%,-50%);display:grid;justify-items:center;padding:14px 30px;border-radius:20px;background:radial-gradient(#2b1a05f2,#120a02f2);border:2px solid var(--g);box-shadow:0 0 50px #e5bd5577;pointer-events:none;animation:czwin 2.4s ease both}
.cz-win b{font:700 15px Cinzel,serif;letter-spacing:.2em;text-transform:uppercase;color:var(--g)}.cz-win span{font:800 clamp(28px,8vw,44px)/1.1 Inter;color:#fff}
.cz-win.big{padding:20px 40px}.cz-win.big span{font-size:clamp(36px,11vw,64px);background:linear-gradient(#fff6d0,#e5bd55);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}
@keyframes czwin{0%{opacity:0;transform:translate(-50%,-50%) scale(.6)}12%{opacity:1;transform:translate(-50%,-50%) scale(1.06)}20%{transform:translate(-50%,-50%) scale(1)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-60%)}}
.cz-coins{position:absolute;inset:0;z-index:14;pointer-events:none;overflow:hidden}
.cz-coins i{position:absolute;top:-30px;width:22px;height:22px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff6d0,#e5bd55 45%,#8a6a1d);box-shadow:0 0 0 2px #b8902d inset;animation:czfall linear both;transform:scale(var(--s))}
@keyframes czfall{to{transform:translateY(110vh) rotate(720deg) scale(var(--s))}}
/* cartes */
.cz .card{margin-left:0;box-shadow:none}
.cz-cd{position:relative;flex:none;width:var(--cw);height:calc(var(--cw)*1.4);perspective:700px}
.cz-cd>div{position:absolute;inset:0;border-radius:calc(var(--cw)*.11);backface-visibility:hidden;-webkit-backface-visibility:hidden;transition:transform .45s cubic-bezier(.3,.7,.3,1);box-shadow:-2px 3px 8px #000a}
.cz-f{transform:rotateY(180deg)}.cz-cd.up .cz-f{transform:rotateY(0)}
.cz-b{background:repeating-linear-gradient(45deg,#7a1424 0 5px,#952237 5px 10px);border:3px solid #fbf7ee;box-shadow:inset 0 0 0 2px #e5bd55,-2px 3px 8px #000a!important}
.cz-cd.up .cz-b{transform:rotateY(-180deg)}
.cz-cd.in{animation:czdeal .4s cubic-bezier(.2,.8,.3,1) both}
@keyframes czdeal{from{transform:translate(160px,-200px) rotate(25deg);opacity:0}}
.bc-cards{display:flex;gap:8px;justify-content:center;min-height:calc(var(--cw)*1.4);flex-wrap:wrap}
.bc-cards .third{transform:rotate(90deg);margin:0 calc(var(--cw)*.2)}
/* roulette */
.rl{display:grid;gap:14px;max-width:1100px;margin:0 auto}
@media(min-width:860px){.rl,.bo{grid-template-columns:minmax(0,1fr) minmax(330px,420px);align-items:start}}
.rl-left,.bo-left{display:grid;gap:10px;justify-items:center}.rl-left .cz-say,.bo-left .cz-say{width:100%}
@media(min-width:860px){.rl-left,.bo-left{position:sticky;top:0}.rl-wbox,.bo-dish{width:min(100%,460px,52vh)}}
.rl-wbox,.bo-dish{position:relative;width:min(100%,460px,60vh);aspect-ratio:1;filter:drop-shadow(0 18px 30px #000c)}
.rl-svg,.bo-svg{width:100%;height:100%;display:block}
.rw-n{font:700 12.5px Cinzel,Georgia,serif;fill:#fff}
.rl-res{position:absolute;left:50%;top:50%;width:84px;height:84px;margin:-42px;border-radius:50%;display:grid;place-items:center;font:800 40px/1 Inter;color:#fff;opacity:0;transform:scale(.4);transition:.45s cubic-bezier(.2,.9,.3,1.4);pointer-events:none;border:3px solid var(--g);box-shadow:0 0 30px #000,0 0 30px #e5bd5588}
.rl-res.on{opacity:1;transform:scale(1)}.rl-res.r{background:#b3121f}.rl-res.n{background:#141414}.rl-res.v{background:#0f7a4a}.rl-res.j{background:#d9a514;color:#2a1a05}
.spinning .rl-res{opacity:0}
.rl-hist{width:100%;display:grid;gap:4px;justify-items:center}.rl-hist small{color:var(--mut);font-size:12px;text-transform:uppercase;letter-spacing:.12em}
.rl-hist>div{display:flex;gap:5px;flex-wrap:wrap;justify-content:center}
.hn{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;font:700 13px Inter;font-style:normal;color:#fff;border:1px solid #fff3}
.hn.r,.hn.br{background:#b3121f}.hn.n,.hn.bn{background:#141414}.hn.v{background:#0f7a4a}.hn.bj{background:#d9a514;color:#2a1a05}
.hn.new{animation:czchip .5s;box-shadow:0 0 0 2px var(--g)}
.rl-right,.bo-right{display:grid;gap:10px}
.rl-ann{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.rl-annl{margin:0;font-size:13px;color:var(--g2);min-height:0}
.rl-mat{display:grid;grid-template-columns:minmax(48px,.9fr) repeat(3,minmax(0,1fr)) minmax(48px,.9fr);grid-auto-rows:minmax(34px,auto);gap:3px;padding:8px;border-radius:16px;background:radial-gradient(ellipse at 50% 40%,#18865a,#0b4f33);box-shadow:inset 0 0 0 2px #e5bd5577,0 10px 24px #0009}
.rl-c,.bo-c{position:relative;display:grid;place-items:center;align-content:center;min-height:34px;padding:2px;border:1px solid #f0d78c88;border-radius:6px;background:#ffffff08;font:700 15px Cinzel,Georgia,serif;color:#fff;line-height:1.05;text-align:center;transition:background .15s}
.rl-c:hover,.bo-c:hover{background:#ffffff1c}
.rl-c small,.bo-c small{display:block;font:500 10px Inter;color:#d8efe0}
.rl-c.r span:first-child,.rl-c.n span:first-child,.rl-c.v span:first-child{display:grid;place-items:center;min-width:28px;height:26px;border-radius:13px;padding:0 3px}
.rl-c.r span:first-child{background:#b3121f}.rl-c.n span:first-child{background:#141414}.rl-c.v span:first-child{background:#0f7a4a;min-width:60px}
.rl-c.ch,.rl-c.co,.rl-c.dz{font-size:13px}
.lz{display:block;width:24px;height:24px;transform:rotate(45deg);border-radius:3px;margin:4px auto}
.cr .lz{background:#b3121f}.cn .lz{background:#141414;box-shadow:0 0 0 1px #fff5}
.rl-c.hit,.bo-c.hit{background:#e5bd5544;box-shadow:inset 0 0 0 2px var(--g),0 0 16px #e5bd5588}
.dolly{position:absolute;right:-4px;top:-6px;width:16px;height:22px;border-radius:8px 8px 4px 4px;background:linear-gradient(#fff,#cfc7b8);box-shadow:0 2px 4px #000a;z-index:3;animation:czchip .4s}
.spinning .rl-mat,.spinning .bo-mat,.spinning .rl-ann{pointer-events:none}
/* boule */
.bo{display:grid;gap:14px;max-width:1100px;margin:0 auto}
.bo-b.r{fill:#b3121f}.bo-b.n{fill:#141414}.bo-b.j{fill:#d9a514}.bo-b{stroke:#e5bd55;stroke-width:1}
.bo-t{font:700 13px Inter;fill:#fff}.bo-dt{font:700 15px Cinzel,serif;fill:#5c430c;letter-spacing:.12em}
.bo-mat{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.6fr) minmax(0,1fr);gap:6px;padding:10px;border-radius:16px;background:radial-gradient(ellipse at 50% 40%,#18865a,#0b4f33);box-shadow:inset 0 0 0 2px #e5bd5577,0 10px 24px #0009}
.bo-side{display:grid;gap:6px}.bo-nums{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.bo-c{min-height:64px;font-size:16px}.bo-nums .bo-c{font-size:24px;aspect-ratio:1;min-height:0}
.bo-nums .bo-c span:first-child{display:grid;place-items:center;width:42px;height:42px;border-radius:50%}
.bo-c.r span:first-child{background:#b3121f}.bo-c.n span:first-child{background:#141414}.bo-c.j span:first-child{background:#d9a514;color:#2a1a05}
/* machine à sous */
.sl{display:grid;gap:16px;max-width:1000px;margin:0 auto;justify-items:center}
@media(min-width:860px){.sl{grid-template-columns:minmax(0,1fr) 300px;align-items:start;justify-items:stretch}}
.sl-cab{width:min(100%,520px);justify-self:center;display:grid;gap:12px;padding:16px;border-radius:30px 30px 20px 20px;background:linear-gradient(160deg,#7a1424,#3b0a12 60%,#22060b);box-shadow:inset 0 0 0 3px #e5bd55,inset 0 0 0 7px #2a0a10,inset 0 0 0 9px #e5bd5588,0 20px 40px #000c;position:relative}
.sl-cab.jack{animation:czjack .25s 8 alternate}
@keyframes czjack{to{box-shadow:inset 0 0 0 3px #fff6d0,inset 0 0 0 7px #e5bd55,inset 0 0 0 9px #fff,0 0 60px #e5bd55}}
.sl-marq{display:flex;justify-content:center;align-items:center;gap:12px;padding:8px;border-radius:14px;background:#120306;box-shadow:inset 0 0 0 2px #e5bd5588}
.sl-marq b{font:700 clamp(18px,5vw,26px) Cinzel,serif;letter-spacing:.08em;background:linear-gradient(100deg,#b8902d 20%,#fff6d0 45%,#e5bd55 55%,#b8902d 80%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;animation:czshine 3s linear infinite alternate}
.sl-marq span{color:var(--g);animation:czblink 1s steps(2) infinite}
@keyframes czblink{50%{opacity:.3}}
.sl-win{justify-self:center;display:grid;justify-items:center;line-height:1.1;padding:4px 18px;border-radius:10px;background:#000;border:1px solid #e5bd5577;font-family:ui-monospace,Menlo,monospace}
.sl-win small{font-size:10px;letter-spacing:.2em;color:#ff8f6b;text-transform:uppercase}.sl-win b{font-size:22px;color:#ffb36b;text-shadow:0 0 10px #ff6b2b}
.sl-win.on{animation:czjack .2s 6 alternate}
.sl-glass{position:relative;padding:10px;border-radius:16px;background:#0b0305;box-shadow:inset 0 0 0 2px #e5bd55aa}
.sl-reels{--sh:clamp(64px,20vw,92px);display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.sl-reel{position:relative;height:calc(var(--sh)*3);overflow:hidden;border-radius:10px;background:linear-gradient(#bdb6a8,#fffdf6 18%,#fffdf6 82%,#bdb6a8)}
.sl-reel::after{content:"";position:absolute;inset:0;background:linear-gradient(#0007,#0000 22%,#0000 78%,#0007);pointer-events:none}
.sl-strip{will-change:transform}.sl-strip.blur{filter:blur(1.6px)}
.sy{display:grid;place-items:center;height:var(--sh,64px);font-size:calc(var(--sh,64px)*.55);line-height:1;font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif}
.sy b{font:900 calc(var(--sh,64px)*.62)/1 Cinzel,Georgia,serif;color:#c3121f;-webkit-text-stroke:2px #e5bd55;text-shadow:0 3px 0 #6d0a14}
.sy.hit{animation:czpulse .6s ease-in-out 4 alternate;background:radial-gradient(circle,#e5bd5577,transparent 70%)}
@keyframes czpulse{to{transform:scale(1.14)}}
.sl-lines{position:absolute;inset:10px;width:calc(100% - 20px);height:calc(100% - 20px);pointer-events:none}
.sl-lines .ln{fill:none;stroke:#ffd84a;stroke-width:5;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 6px #ff9d00);stroke-dasharray:900;stroke-dashoffset:900;animation:czline .6s var(--d) forwards;vector-effect:non-scaling-stroke}
@keyframes czline{to{stroke-dashoffset:0}}
.sl-lnum i{position:absolute;left:-6px;width:18px;height:18px;margin-top:-9px;border-radius:50%;display:grid;place-items:center;background:var(--g);color:#2a1a05;font:800 11px Inter;font-style:normal}
.sl-ctl{display:grid;gap:10px}
.sl-bet{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}
.sl-b{min-height:40px;min-width:52px;padding:0 10px;border-radius:10px;border:1px solid #e5bd5566;background:#1a0609;font-weight:700}
.sl-b.on{background:var(--g);color:#2a1a05;border-color:var(--g)}
.sl-go{display:flex;gap:10px;justify-content:center;align-items:center}
.sl-spin{width:96px;height:96px;border-radius:50%;border:0;background:radial-gradient(circle at 40% 35%,#ff8a7a,#c3121f 55%,#6d0a14);box-shadow:0 0 0 4px var(--g),0 8px 0 #4a060d,0 12px 20px #000a;font:800 17px Cinzel,serif;color:#fff;text-shadow:0 2px 2px #0008;transition:transform .1s,box-shadow .1s}
.sl-spin:active{transform:translateY(6px);box-shadow:0 0 0 4px var(--g),0 2px 0 #4a060d,0 4px 10px #000a}
.cz.busy .sl-spin{filter:grayscale(.5) brightness(.8);pointer-events:none}
.cz.busy .sl-b{pointer-events:none;opacity:.6}
.sl-pt{width:100%;max-width:520px;justify-self:center;padding:14px;border-radius:16px;background:#0006;border:1px solid #e5bd5544}
.sl-pt h4{margin:0 0 8px;font:700 16px Cinzel,serif;color:var(--g)}.sl-pt h4 small{font:400 12px Inter;color:var(--mut)}
.sl-row{--sh:30px;display:grid;grid-template-columns:repeat(3,34px) 1fr;align-items:center;border-bottom:1px solid #ffffff12}
.sl-row .sy{font-size:20px}.sl-row .sy b{font-size:22px;-webkit-text-stroke:1px #e5bd55}.sl-row>b{text-align:end;font-size:15px}
/* punto banco */
.bc{display:grid;gap:14px;max-width:1100px;margin:0 auto}
@media(min-width:860px){.bc{grid-template-columns:minmax(0,1fr) 300px;align-items:start}}
.bc-tab,.st-tab{display:grid;gap:12px;padding:16px;border-radius:24px;background:radial-gradient(ellipse at 50% 30%,#18865a,#0b4f33 70%,#063321);box-shadow:inset 0 0 0 3px #e5bd5588,0 0 0 10px #4a2313,0 0 0 12px #e5bd5555,0 20px 40px #000c;margin:12px}
.bc-hands{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.bc-h{display:grid;gap:8px;justify-items:center;padding:10px 6px;border-radius:16px;border:2px solid transparent;transition:.3s}
.bc-h h4{margin:0;font:700 17px Cinzel,serif;letter-spacing:.12em;text-transform:uppercase;display:flex;gap:8px;align-items:center}
.bc-h.p h4{color:#8fc1ff}.bc-h.b h4{color:#ff9a8f}
.bc-sc{display:grid;place-items:center;min-width:34px;height:34px;border-radius:50%;background:#000a;color:#fff;font:800 18px Inter}.bc-sc:empty{display:none}
.bc-h.win{border-color:var(--g);background:#e5bd5522;box-shadow:0 0 24px #e5bd5555}
.bc-zones{display:grid;grid-template-columns:1fr .8fr 1fr;gap:8px}
.bc-z{position:relative;display:grid;justify-items:center;align-content:center;min-height:92px;border-radius:18px;border:2px solid #f0d78c99;background:#ffffff0a;padding:6px}
.bc-z b{font:700 17px Cinzel,serif;letter-spacing:.06em}.bc-z small{font-size:12px;color:#d8efe0}
.bc-z.p b{color:#8fc1ff}.bc-z.b b{color:#ff9a8f}.bc-z.t b{color:#9ff0c0}
.bc-z .cz-pc{top:auto;bottom:-6px;margin-top:0}
.bc-z.win{background:#e5bd5544;box-shadow:0 0 20px #e5bd5588}
.bc-shoe{text-align:center;font-size:12px;color:#d8efe0}
.bc-road,.st-pt{padding:14px;border-radius:16px;background:#0006;border:1px solid #e5bd5544}
.bc-road h4,.st-pt h4{margin:0 0 8px;font:700 16px Cinzel,serif;color:var(--g)}
.bc-bead{display:grid;grid-template-rows:repeat(6,22px);grid-auto-flow:column;grid-auto-columns:22px;gap:3px;overflow-x:auto;padding:6px;border-radius:8px;background:#fffdf6;min-height:150px}
.bc-bead i{display:grid;place-items:center;border-radius:50%;font:800 10px Inter;font-style:normal;color:#fff}
.bc-bead .p{background:#1f5fbf}.bc-bead .b{background:#c62828}.bc-bead .t{background:#178a4c}
/* vidéo poker */
.vp{display:grid;gap:14px;max-width:760px;margin:0 auto;padding:14px;border-radius:22px;background:linear-gradient(#0a1a4a,#06102e);box-shadow:inset 0 0 0 3px #e5bd55,inset 0 0 0 7px #071030,inset 0 0 0 9px #e5bd5577,0 20px 40px #000c;--cw:clamp(52px,16vw,96px)}
.vp-pt table{width:100%;border-collapse:collapse;font-family:ui-monospace,Menlo,monospace;font-size:clamp(11px,2.8vw,14px)}
.vp-pt th{text-align:start;color:#ffd84a;font-weight:700;padding:2px 6px;white-space:nowrap}
.vp-pt td{text-align:end;color:#ffd84a;padding:2px 6px}.vp-pt td.on{background:#c3121f;color:#fff}
.vp-pt tr.hit th,.vp-pt tr.hit td{background:#ffd84a;color:#0a1a4a;animation:czblink .5s steps(2) 6}
.vp-cards{display:flex;justify-content:center;gap:clamp(4px,1.5vw,12px)}
.vp-slot{position:relative;padding:22px 0 0;border:0;background:none}
.vp-held{position:absolute;top:0;left:0;right:0;font:800 12px Inter;letter-spacing:.1em;text-transform:uppercase;color:#ffd84a;opacity:0;transition:.2s}
.vp-slot.held .vp-held{opacity:1}.vp-slot.held .cz-cd{transform:translateY(-6px)}
.vp-slot .cz-cd{transition:transform .2s}
.vp-slot.win .cz-f{box-shadow:0 0 0 3px #ffd84a,0 0 18px #ffd84a}
.vp-ctl{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;align-items:flex-end}
.vp-grp{display:grid;gap:4px;justify-items:center}.vp-grp small{font-size:11px;color:#b8c4ef;text-transform:uppercase;letter-spacing:.1em}.vp-grp>div{display:flex;gap:4px}
.vp-go{min-width:150px}
.vp .cz-say{background:#000c}
/* stud */
.st{display:grid;gap:14px;max-width:1100px;margin:0 auto}
@media(min-width:860px){.st{grid-template-columns:minmax(0,1fr) 300px;align-items:start}}
.st-h{display:grid;justify-items:center;gap:8px}.st-h h4{margin:0;font:700 16px Cinzel,serif;letter-spacing:.1em;text-transform:uppercase;color:var(--g2)}.st-h h4 span{text-transform:none;letter-spacing:0;font-family:Inter;font-weight:600;color:#fff}
.st-tab{--cw:clamp(50px,14vw,70px)}
.st-spots{display:flex;justify-content:center;gap:24px}
.st-spot{position:relative;display:grid;justify-items:center;width:82px;height:82px;border-radius:50%;border:2px solid #f0d78caa;background:#0003;align-content:start;padding-top:6px}
.st-spot small{font-size:11px;text-transform:uppercase;letter-spacing:.1em;color:#d8efe0}.st-spot .cz-slot{top:18px}
.st-pt table{width:100%;border-collapse:collapse;font-size:14px}.st-pt th{text-align:start;font-weight:600;padding:3px 0}.st-pt td{text-align:end;color:var(--g2)}
.st-pt tr{border-bottom:1px solid #ffffff12}.st-pt tr.hit{background:#e5bd5533}
.art-bi{position:relative;width:72px;height:56px;border-radius:9px;background:radial-gradient(ellipse,#2a78ad,#123e5f);box-shadow:0 0 0 5px #5a2a10,0 0 0 6px var(--g)}
.art-bi i{position:absolute;width:15px;height:15px;border-radius:50%;box-shadow:inset -3px -3px 5px #0007,0 2px 2px #0008}
.art-bi .w{left:12px;top:26px;background:radial-gradient(circle at 35% 30%,#fff,#d8d2c4)}.art-bi .r{left:50px;top:18px;background:radial-gradient(circle at 35% 30%,#ff6b5b,#a5150f)}
.art-bi .y{left:56px;top:34px;background:radial-gradient(circle at 35% 30%,#ffe27a,#c08f05)}.art-bi .k{left:44px;top:30px;background:radial-gradient(circle at 35% 30%,#555,#000)}
.art-bi .q{left:-30px;top:31px;width:44px;height:4px;border-radius:2px;background:linear-gradient(90deg,#3a1a08,#f3d7a3 70%,#fff 92%,#2b6fd0);box-shadow:0 2px 2px #0008;transform:rotate(-4deg);animation:bicue 2.2s ease-in-out infinite}
@keyframes bicue{0%,60%,100%{transform:translateX(0) rotate(-4deg)}40%{transform:translateX(-9px) rotate(-4deg)}}
.cz-main.g-billard{padding-bottom:12px}
.bl-load{padding:60px 10px;text-align:center;color:var(--mut)}
.bl{display:grid;gap:10px;max-width:1180px;margin:0 auto}
.bl-top{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.6fr) minmax(0,1fr);gap:10px;align-items:center}
.bl-p{display:grid;gap:2px;padding:7px 12px;border-radius:14px;background:#0006;border:1px solid #ffffff14;min-height:44px;font-size:14px;transition:border-color .3s,box-shadow .3s}
.bl-p:empty{visibility:hidden}.bl-p b{font-size:15px}.bl-p>span{color:var(--mut);font-size:12px}
.bl-p.on{border-color:var(--g);box-shadow:0 0 18px #e5bd5544}.bl-p.r{text-align:end;justify-items:end}
.bl-row{display:flex;flex-wrap:wrap;gap:3px}
.bl-b{display:grid;place-items:center;width:20px;height:20px;border-radius:50%;font:800 9px/1 Inter,sans-serif;font-style:normal;color:#111;background:radial-gradient(circle,#fff 0 36%,var(--c) 38%);box-shadow:inset -2px -2px 3px #0006}
.bl-b[data-s]{background:radial-gradient(circle,#fff 0 36%,transparent 38%),linear-gradient(#f5f1e6 0 22%,var(--c) 22% 78%,#f5f1e6 78%)}
.bl-b[data-out]{background:#ffffff10;color:#ffffff40;box-shadow:none;text-decoration:line-through}
.bl-wrap{position:relative;display:grid;place-items:center;min-height:240px}
#bl-cv{display:block;touch-action:none;border-radius:14px;box-shadow:0 18px 40px #000c,0 0 0 1px #000;cursor:crosshair}
.bl-modes{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:10px;padding:16px;text-align:center;background:#0a0507cc;backdrop-filter:blur(3px);border-radius:14px;animation:czup .4s}
.bl-modes[hidden]{display:none}.bl-modes h3{margin:0;font:700 clamp(24px,5vw,34px) Cinzel,serif;color:var(--g2)}.bl-modes p{margin:0;max-width:420px}
.bl-modes .cz-btn{min-width:250px}
.bl-ctl{position:relative;display:flex;align-items:center;gap:12px;justify-content:center;flex-wrap:wrap}
.bl-spin{position:relative;flex:none;width:58px;height:58px;border-radius:50%;background:radial-gradient(circle at 38% 32%,#fff,#d9d3c5 60%,#a79f90);box-shadow:0 3px 8px #000a;touch-action:none;cursor:pointer}
.bl-spin small{position:absolute;left:50%;bottom:-17px;transform:translateX(-50%);font-size:11px;color:var(--mut)}
#bl-tip{position:absolute;left:50%;top:50%;width:13px;height:13px;margin:-6.5px;border-radius:50%;background:#2b6fd0;box-shadow:0 0 0 2px #fff,0 0 6px #2b6fd0;pointer-events:none}
.bl-pow{position:relative;flex:1 1 260px;max-width:460px;height:48px;border-radius:999px;background:#0008;border:1px solid #e5bd5555;overflow:hidden;touch-action:none;cursor:ew-resize;user-select:none;-webkit-user-select:none}
#bl-pf{position:absolute;inset:0 auto 0 0;width:0;background:linear-gradient(90deg,#2f9d62,#e5bd55 55%,#e0584f)}
#bl-pt{position:absolute;inset:0;display:grid;place-items:center;font-size:14px;font-weight:600;text-shadow:0 1px 3px #000;pointer-events:none}
.bl-fine{display:flex;gap:6px}.bl-fine .cz-btn{min-width:48px;font-size:22px;touch-action:none}
.bl-menu{position:absolute;right:0;bottom:calc(100% + 8px);z-index:3;display:grid;min-width:220px;padding:6px;border-radius:14px;background:#1d0a10;border:1px solid #e5bd5566;box-shadow:0 10px 30px #000c}
.bl-menu[hidden]{display:none}.bl-menu button{padding:11px 14px;border:0;background:none;text-align:start;border-radius:9px}.bl-menu button:hover{background:#ffffff12}.bl-menu button[hidden]{display:none}
@media(max-width:700px){.bl-top{grid-template-columns:1fr 1fr}.bl-top .cz-say{grid-column:1/-1;order:-1;border-radius:16px}.bl-ctl{gap:8px}.bl-pow{flex-basis:100%;order:-1;max-width:none}}
.pk{display:grid;gap:8px;padding:12px;border-radius:16px;background:#0006;border:1px solid #e5bd5544;animation:czup .4s}
.pk[hidden]{display:none}.pk h4{margin:0;font:600 13px Inter,sans-serif;text-transform:uppercase;letter-spacing:.12em;color:var(--g)}
.pk-row{display:flex;flex-wrap:wrap;gap:10px}
.pk-s{flex:1 1 150px;display:grid;gap:6px;justify-items:center;padding:8px 10px;border-radius:12px;background:#ffffff0a;border:1px solid #ffffff14;transition:box-shadow .3s,border-color .3s;min-width:0}
.pk-s.win{border-color:#5fcf8d;box-shadow:0 0 18px #5fcf8d66}
.pk-n{font-size:14px;justify-self:start}.pk-t{font-size:12px;color:var(--mut);text-align:center}.pk-t.good{color:#8fe3b0}.pk-t.bad{color:#f0a49e}
.pk-b{display:grid;justify-items:center;gap:4px;width:100%}
.pk-sl{display:flex;gap:3px;padding:5px;border-radius:9px;background:linear-gradient(#f5d76e,#9c741d)}
.pk-reel{--sh:26px;width:34px;height:78px;overflow:hidden;border-radius:4px;background:#fffaf0}
.pk-reel.spin>*{animation:pkspin .16s linear infinite;filter:blur(1.4px)}
@keyframes pkspin{from{transform:translateY(-26px)}to{transform:translateY(26px)}}
.pk-reel .sy b{font-size:18px}
.pk-cards{--cw:34px;display:flex;gap:3px;justify-content:center}.pk-cards .cz-cd.held{transform:translateY(-4px)}.pk-cards .cz-cd.held .cz-f{box-shadow:0 0 0 2px #ffd84a}
.pk-hand{display:grid;justify-items:center;gap:2px}.pk-hand small{font-size:11px;color:var(--mut)}
.pk-bi{width:100%;max-width:260px;height:auto;border-radius:8px}
.cz-main.s3mode{padding:0;overflow:hidden;display:block;touch-action:none}
.s3-cv{position:absolute;inset:0}.s3-cv canvas{display:block;width:100%;height:100%}
.s3-load{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:12px;color:var(--mut);font-size:14px;letter-spacing:.08em}
.s3-load i{width:34px;height:34px;border-radius:50%;border:3px solid #e5bd5533;border-top-color:var(--g);animation:czrot .9s linear infinite}
.s3-hint{position:absolute;left:12px;top:12px;margin:0;padding:6px 14px;border-radius:999px;background:#000a;border:1px solid #e5bd5544;font-size:12px;color:var(--mut);white-space:nowrap;pointer-events:none;transition:opacity .8s;max-width:calc(100% - 120px);overflow:hidden;text-overflow:ellipsis}
.s3-hint.off{opacity:0}
.s3-list{position:absolute;right:12px;top:10px;z-index:2;min-height:34px;padding:0 12px;border-radius:999px;border:1px solid #e5bd5566;background:#000a;font-size:13px;font-weight:700}
.s3-card{position:absolute;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(560px,calc(100% - 24px));z-index:2;display:grid;grid-template-columns:44px minmax(0,1fr) 44px;grid-template-areas:"p i n" "a a a" "d d d";gap:8px 10px;align-items:center;padding:14px 12px 10px;border-radius:20px;border:1px solid #e5bd5566;background:linear-gradient(160deg,#2b0f17ee,#140709f2);box-shadow:0 14px 34px #000c,inset 0 1px 0 #ffffff14;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.s3-nav{grid-area:p;width:44px;height:44px;border-radius:50%;border:1px solid #e5bd5580;background:#0006;font-size:26px;line-height:1;padding:0 0 3px}
.s3-nav+.s3-info+.s3-nav{grid-area:n}
.s3-info{grid-area:i;display:grid;gap:2px;text-align:center;justify-items:center;min-width:0}
.s3-card.flip .s3-info{animation:s3in .45s cubic-bezier(.2,.8,.3,1) both}
.s3-k{margin:0;font-size:11px;letter-spacing:.25em;color:var(--g)}
.s3-info b{font:700 clamp(19px,5vw,24px)/1.15 Cinzel,Georgia,serif;color:var(--g2)}
.s3-info>span{font-size:13px;color:var(--mut);line-height:1.35}
.s3-tag{display:flex;flex-wrap:wrap;gap:4px 8px;justify-content:center;align-items:center}.s3-tag:empty{display:none}
.s3-tag i{font-style:normal;font-size:11px;font-weight:800;padding:1px 8px;border-radius:999px}.s3-tag em{font-style:normal;font-size:12px;font-weight:700}.s3-tag .lb-who{margin:0}
.s3-play{grid-area:a;min-height:48px;border:0;border-radius:14px;background:linear-gradient(#f6dc8c,#d4a63c);color:#2a1a05!important;font-weight:800!important;font-size:17px!important;letter-spacing:.04em;box-shadow:0 6px 16px #0008,inset 0 1px 0 #fff8}
.s3-play:active{transform:translateY(1px)}
.s3-dots{grid-area:d;display:flex;justify-content:center;gap:2px}
.s3-dots button{width:22px;height:22px;border:0;background:none;padding:0;display:grid;place-items:center}
.s3-dots button::before{content:"";width:7px;height:7px;border-radius:50%;background:#e5bd5544;transition:.25s}
.s3-dots button.on::before{width:18px;border-radius:4px;background:var(--g)}
.lb-3d{display:block;margin:10px auto 4px;min-height:40px;padding:0 18px;border-radius:999px;border:1px solid var(--g);background:#0006;color:var(--g2)!important;font-weight:700!important}
@keyframes s3in{from{opacity:0;transform:translateY(6px)}}
@media(max-width:700px){.s3-info>span{font-size:12px}.s3-card{padding:12px 10px 8px}.s3-hint{top:54px;max-width:calc(100% - 24px);white-space:normal}}
@media(max-height:560px){.s3-info>span:not(.s3-tag){display:none}}
.lb-who{display:block;font-style:normal;font-size:12px;color:#8fe3b0;margin-top:2px}.lb-who:empty{display:none}
@media(max-width:700px){.cz{--cw:50px}.cz-main{padding:10px 10px calc(20px + env(safe-area-inset-bottom))}.cz-bar{margin:12px -10px -20px;padding:10px}
  .cz-chip{width:40px;height:40px;font-size:12px}.cz-btn{min-height:44px;padding:0 12px;font-size:15px}.cz-acts{width:100%}.cz-acts .cz-btn{flex:1}
  .lb-tile{grid-template-columns:76px minmax(0,1fr)}.lb-art{width:76px;height:76px}.lb-art>span{transform:scale(.85)}
  .rl-ann{grid-template-columns:repeat(2,minmax(0,1fr))}.bc-tab,.st-tab{margin:8px;padding:12px}.cz-back{padding:0 10px}}
@media(prefers-reduced-motion:reduce){.cz *{animation-duration:.01ms!important;transition-duration:.01ms!important}}
`;document.head.appendChild(s)}

window.Casino={open,forceClose,mp:{step:mpStep,pub:mpPub,timers:mpTimers,tm:mpTm,unpub:mpUnpub,view:mpView,valid:mpValid},fast:false,_t:{rouRet,bouRet,bacDraw,bacRet,slotsWin,lineWin,REELS,ev,cmp,vpRank,vpPay,studRet,ANN,units,rnums}};
})();
