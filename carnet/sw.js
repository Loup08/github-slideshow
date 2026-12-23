/* Carnet de Fonte — service worker : hors connexion, fin de repos et rappels de séance */
/* VERSION : même numéro que CDF_V dans index.html et CDF_APP_V dans app.js */
const VERSION='cdf-v3.13.0';
const STATE='cdf-state';
const SHELL=['./','index.html','style.css','lib.js','foods.js','app.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/badge-96.png','icons/apple-touch-icon.png','art/disque.webp','art/barre.webp','art/kettlebell.webp','art/record.webp','art/haltere.webp','art/nutrition.webp','carte/d-abdos.webp','carte/d-avbras.webp','carte/d-biceps.webp','carte/d-dorsaux.webp','carte/d-epaules.webp','carte/d-fessiers.webp','carte/d-ischios.webp','carte/d-mollets.webp','carte/d-pecs.webp','carte/d-quadris.webp','carte/d-triceps.webp','carte/d.webp','carte/f-abdos.webp','carte/f-avbras.webp','carte/f-biceps.webp','carte/f-dorsaux.webp','carte/f-epaules.webp','carte/f-fessiers.webp','carte/f-mollets.webp','carte/f-pecs.webp','carte/f-quadris.webp','carte/f-triceps.webp','carte/f.webp'];
const ICON='icons/icon-192.png',BADGE='icons/badge-96.png';

self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k!==VERSION&&k!==STATE&&k!=='cdf-fonts'&&k!=='cdf-muscles'&&k!=='cdf-vues')await caches.delete(k);
  await self.clients.claim();await checkReminder();})())});

/* le code de l'appli : réseau d'abord (toujours la dernière version), cache si hors ligne ou réseau trop lent */
function netFirst(e,r){
  const fromCache=()=>caches.match(r,{ignoreSearch:true});
  const net=fetch(r,{cache:'no-cache'}).then(res=>{if(res.ok){const cp=res.clone();e.waitUntil(caches.open(VERSION).then(c=>c.put(r,cp)))}return res});
  return new Promise(resolve=>{let done=false;const fin=x=>{if(!done&&x){done=true;resolve(x)}};
    net.then(fin,()=>fromCache().then(h=>{if(h)fin(h);else if(!done){done=true;resolve(Response.error())}}));
    setTimeout(()=>fromCache().then(fin),4000)})}
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.origin===location.origin){
    if(u.pathname.includes('/muscles/')){e.respondWith(caches.open('cdf-muscles').then(c=>c.match(r,{ignoreSearch:true}).then(hit=>hit||fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}))));return}
    if(/\/(gros-plan|tour)\//.test(u.pathname)){e.respondWith(caches.open('cdf-vues').then(c=>c.match(r,{ignoreSearch:true}).then(hit=>hit||fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}))));return}
    if(r.mode==='navigate'){e.respondWith(fetch(r,{cache:'no-cache'}).then(res=>{const cp=res.clone();caches.open(VERSION).then(c=>c.put('index.html',cp));return res}).catch(()=>caches.match('index.html')));return}
    if(/\/(?:index\.html|app\.js|lib\.js|foods\.js|style\.css)$/.test(u.pathname)){e.respondWith(netFirst(e,r));return}
    e.respondWith(caches.match(r,{ignoreSearch:true}).then(hit=>{const net=fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(VERSION).then(c=>c.put(r,cp))}return res}).catch(()=>hit);return hit||net}));return}
  if(/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){
    e.respondWith(caches.open('cdf-fonts').then(c=>c.match(r).then(hit=>hit||fetch(r).then(res=>{c.put(r,res.clone());return res}))))}
});

/* ---- minuteur de repos : le service worker reste éveillé jusqu'à la fin (5 min max sur Chrome) ---- */
let restToken=0;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function anyVisible(){const cl=await self.clients.matchAll({type:'window',includeUncontrolled:true});return cl.some(c=>c.visibilityState==='visible')}
self.addEventListener('message',e=>{
  const d=e.data||{};
  if(d.type==='rest'){
    const tok=++restToken,ms=d.end-Date.now();if(ms<=0)return;
    const opt={body:d.label&&d.label!=='Minuteur'&&d.label!=='Test'?`${d.label} : c'est reparti pour la série suivante.`:d.label==='Test'?'Test réussi : tu seras prévenu à la fin de chaque repos.':'Le minuteur est terminé.',
      tag:'rest',renotify:true,requireInteraction:false,icon:ICON,badge:BADGE,vibrate:d.vibrate===false?undefined:[300,120,300,120,300],data:{url:'./#seance'},silent:false};
    if('showTrigger' in Notification.prototype&&typeof TimestampTrigger!=='undefined'){
      e.waitUntil(self.registration.showNotification('Repos terminé',{...opt,showTrigger:new TimestampTrigger(d.end)}).catch(()=>{}));return}
    e.waitUntil(sleep(ms).then(async()=>{if(tok!==restToken)return;if(!d.force&&await anyVisible())return;
      try{await self.registration.showNotification('Repos terminé',opt)}catch(err){}}));
  }
  if(d.type==='rest-cancel'){restToken++;e.waitUntil(self.registration.getNotifications({tag:'rest',includeTriggered:true}).then(ns=>ns.forEach(n=>n.close())).catch(()=>{}))}
  if(d.type==='state'){e.waitUntil(writeState(d.state).then(scheduleTriggers).then(checkReminder))}
});

/* ---- rappels de séance ---- */
async function readState(){try{const c=await caches.open(STATE);const r=await c.match('state.json');return r?await r.json():null}catch(e){return null}}
async function writeState(st){const old=await readState()||{};const n={...st,notified:old.notified||''};const c=await caches.open(STATE);await c.put('state.json',new Response(JSON.stringify(n),{headers:{'content-type':'application/json'}}));return n}
const pad=n=>String(n).padStart(2,'0'),dstr=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
async function checkReminder(){
  const st=await readState();if(!st||!st.on)return;
  if(self.Notification&&Notification.permission!=='granted')return;
  const now=new Date(),d=((now.getDay()+6)%7)+1,name=st.plan&&st.plan[d];if(!name)return;
  const ds=dstr(now);if((st.done||[]).includes(ds)||st.notified===ds)return;
  const[h,m]=String(st.time||'18:00').split(':').map(Number),at=h*60+m-(+st.before||0),cur=now.getHours()*60+now.getMinutes();
  if(cur<at||cur>h*60+m+180)return;
  await self.registration.showNotification(`C'est l'heure de ta séance ${name}`,{body:`Prévue à ${st.time}. Ouvre le carnet pour démarrer.`,tag:'remind',icon:ICON,badge:BADGE,vibrate:st.vibrate===false?undefined:[200,100,200],data:{url:'./#seance'}});
  st.notified=ds;const c=await caches.open(STATE);await c.put('state.json',new Response(JSON.stringify(st),{headers:{'content-type':'application/json'}}));
}
/* Notification Triggers (si le navigateur les gère) : rappels programmés pour 2 semaines */
async function scheduleTriggers(st){
  if(!st||!('showTrigger' in Notification.prototype)||typeof TimestampTrigger==='undefined')return st;
  try{const old=await self.registration.getNotifications({includeTriggered:true});old.filter(n=>/^remind-/.test(n.tag)).forEach(n=>n.close());
    if(!st.on||Notification.permission!=='granted')return st;
    const[h,m]=String(st.time||'18:00').split(':').map(Number);
    for(let i=0;i<14;i++){const dt=new Date();dt.setDate(dt.getDate()+i);dt.setHours(h,m-(+st.before||0),0,0);if(dt<=new Date())continue;
      const d=((dt.getDay()+6)%7)+1,name=st.plan&&st.plan[d];if(!name)continue;
      await self.registration.showNotification(`C'est l'heure de ta séance ${name}`,{body:`Prévue à ${st.time}.`,tag:'remind-'+dstr(dt),icon:ICON,badge:BADGE,data:{url:'./#seance'},showTrigger:new TimestampTrigger(dt.getTime())})}}catch(e){}
  return st;
}
self.addEventListener('periodicsync',e=>{if(e.tag==='cdf-remind')e.waitUntil(checkReminder())});
self.addEventListener('push',e=>{e.waitUntil(checkReminder())});

self.addEventListener('notificationclick',e=>{
  e.notification.close();const url=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
  e.waitUntil((async()=>{const cl=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for(const c of cl){if(c.url.startsWith(self.registration.scope)){try{await c.focus()}catch(err){}return}}
    await self.clients.openWindow(url)})());
});
