/* La visite du salon : une scène animée du casino par jeu (images Blender du film), on passe de l'une à l'autre en glissant. */
(()=>{
const D='scene/v-';
function mount(el,o){
  const K=o.keys,N=K.length;let i=o.start||0,dead=false,x0=null,y0=0,dx=0,t0=0,cur=null;
  el.classList.add('vis');el.style.touchAction='none';
  const S=K.map(()=>null);
  const make=j=>{if(S[j])return S[j];const k=K[j],d=document.createElement('div');d.className='vs';
    d.innerHTML=`<div class=vs-f style="background-image:url(${D}${k}.webp)"></div><video muted loop playsinline preload=auto poster="${D}${k}.webp" src="${D}${k}.mp4"></video>`;
    const v=d.lastChild;v.muted=true;v.setAttribute('muted','');el.appendChild(d);return S[j]={d,v}};
  const play=s=>{const p=s.v.play();p&&p.catch(()=>{})};
  function to(j,dir){j=(j+N)%N;if(dead)return;const a=cur,b=make(j);if(a===b){b.d.style.transform='';return}
    i=j;cur=b;b.v.currentTime=0;play(b);b.d.className='vs';b.d.style.transition='none';b.d.style.transform=`translateX(${(dir||0)*22}%) scale(${dir?1.12:1.3})`;void b.d.offsetWidth;b.d.style.transition='';b.d.className='vs on';b.d.style.transform='';
    if(a){a.d.className='vs bye';a.d.style.transform=`translateX(${-(dir||0)*22}%) scale(1.25)`;setTimeout(()=>{if(cur!==a){a.v.pause();a.d.style.transform=''}},700)}
    o.onFocus&&o.onFocus(j);setTimeout(()=>{if(!dead){make((j+1)%N);make((j+N-1)%N)}},900)}
  const down=e=>{if(e.button)return;x0=e.clientX;y0=e.clientY;dx=0;t0=performance.now();try{el.setPointerCapture(e.pointerId)}catch(_){}},
    move=e=>{if(x0===null)return;dx=e.clientX-x0;if(cur){cur.d.style.transition='none';cur.d.style.transform=`translateX(${dx*.45}px) scale(1.03)`}},
    up=e=>{if(x0===null)return;const q=dx,quick=performance.now()-t0<350,dy=Math.abs(e.clientY-y0);x0=null;if(cur)cur.d.style.transition='';
      if(Math.abs(q)>60||(quick&&Math.abs(q)>28))to(i+(q<0?1:-1),q<0?1:-1);else{if(cur)cur.d.style.transform='';if(Math.abs(q)<8&&dy<8)o.onPick&&o.onPick(K[i])}},
    cancel=()=>{x0=null;if(cur){cur.d.style.transition='';cur.d.style.transform=''}},
    key=e=>{if(e.target&&e.target.closest&&e.target.closest('input,select,textarea'))return;if(e.key==='ArrowRight'){e.preventDefault();to(i+1,1)}else if(e.key==='ArrowLeft'){e.preventDefault();to(i-1,-1)}},
    vis=()=>{if(cur)document.hidden?cur.v.pause():play(cur)},reveil=()=>cur&&cur.v.paused&&!document.hidden&&play(cur);
  el.addEventListener('pointerdown',down);el.addEventListener('pointermove',move);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',cancel);addEventListener('keydown',key);document.addEventListener('visibilitychange',vis);addEventListener('pointerup',reveil);
  to(i,0);
  return{next:()=>to(i+1,1),prev:()=>to(i-1,-1),to:j=>to(j,j>i?1:-1),destroy(){dead=true;removeEventListener('keydown',key);document.removeEventListener('visibilitychange',vis);removeEventListener('pointerup',reveil);S.forEach(s=>{if(s){s.v.pause();s.v.removeAttribute('src');s.v.load()}});el.innerHTML=''}}}
// les portes : elle les pousse, on entre
function portes(root,fini){const d=document.createElement('div');d.className='vp-portes';d.innerHTML=`<div class=vs-f style="background-image:url(${D}porte.webp)"></div><video muted playsinline preload=auto poster="${D}porte.webp" src="${D}porte.mp4"></video><div class=vp-t><small>Bienvenue au</small><b>Salon privé</b></div>`;
  root.appendChild(d);const v=d.querySelector('video');v.muted=true;let f=false;const out=()=>{if(f)return;f=true;d.classList.add('off');fini&&fini();setTimeout(()=>d.remove(),900)};
  d.addEventListener('click',out);v.addEventListener('ended',out);v.addEventListener('timeupdate',()=>{if(v.duration&&v.currentTime>v.duration-.45)out()});const p=v.play();p&&p.catch(()=>setTimeout(out,1300));setTimeout(out,6500)}
window.Salon3D={mount};window.Visite={mount,portes};
})();
