(function(){
"use strict";
window.CDF_APP_V='3.14.0';
/* ---------- helpers ---------- */
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pn=v=>{if(v==null||v==='')return null;const n=parseFloat(String(v).replace(',','.'));return isFinite(n)?n:null};
const fmtN=(n,d=1)=>n==null||!isFinite(n)?'–':(Math.round(n*10**d)/10**d).toLocaleString('fr-FR');
const fmtIn=n=>n==null?'':String(n).replace('.',',');
const pad=n=>String(n).padStart(2,'0');
const dstr=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>dstr(new Date());
const parseD=s=>{const[y,m,d]=String(s).split('-').map(Number);return new Date(y,(m||1)-1,d||1)};
const fmtD=(s,o)=>parseD(s).toLocaleDateString('fr-FR',o||{weekday:'short',day:'numeric',month:'short'});
const fmtDs=s=>fmtD(s,{day:'numeric',month:'short'});
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const clone=o=>JSON.parse(JSON.stringify(o));
const fmtDur=ms=>{const s=Math.max(0,Math.floor(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h?`${h}:${pad(m)}:${pad(x)}`:`${pad(m)}:${pad(x)}`};
const fmtSec=s=>`${Math.floor(s/60)}:${pad(s%60)}`;
const monday=d=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()-((x.getDay()+6)%7));return x};
const addDays=(s,n)=>{const d=parseD(s);d.setDate(d.getDate()+n);return dstr(d)};
const daysBetween=(a,b)=>Math.round((parseD(b)-parseD(a))/864e5);
const kgFmt=v=>Math.round(v).toLocaleString('fr-FR')+' kg';
const sum=a=>a.reduce((x,y)=>x+y,0);
const dow=()=>((new Date().getDay()+6)%7)+1; /* 1 = lundi */
const DAYS=['','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
const inClaude=()=>!!(window.claude&&window.claude.use);
const APP_URL='https://loup08.github.io/github-slideshow/carnet/';
const isIOS=()=>/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const isStandalone=()=>(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
const norm=t=>String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,' ');

/* ---------- bibliothèque ---------- */
const LIBMAP=new Map(LIB.map(e=>[e[0],e]));
const libRow=name=>LIBMAP.get(name);
function anatOf(name){const a=ANAT[name];if(a)return a;const l=libRow(name);if(l&&l[9])return[l[9],l[10]||'',l[11]||''];
  const i=exInfo(name),m=musclesOf(name).map(([k])=>MUSCLES[k]&&MUSCLES[k][0]).filter(Boolean);
  return[m[0]||GROUPS[i.g]||'',m.slice(1).join(', '),''];}
function anatHtml(name,cls){const[pr,sec]=anatOf(name);if(!pr)return'';
  return`<p class="anat ${cls||''}"><span><span class="eyebrow">Cible</span> <b>${esc(pr)}</b></span>${sec&&sec!=='—'?`<span class="sec"><span class="eyebrow">Aussi</span> ${esc(sec)}</span>`:''}</p>`}
function equipOf(name){const l=libRow(name);if(l&&l[7])return l[7];if(l&&l[2]==='c')return'x';if(l&&l[2]==='bw')return'c';if(l&&l[1]==='mobilite')return'c';
  const n=name.toLowerCase();if(/smith/.test(n))return's';if(/élastique/.test(n))return'e';if(/poulie|corde|face pull|tirage horizontal|tirage vertical|pull-over poulie|écarté à/.test(n))return'p';
  if(/haltère|élévations latérales|oiseau|curl marteau|curl haltères|fentes|bulgare/.test(n))return'h';if(/machine|presse|leg curl|leg extension|pec deck|mollets/.test(n))return'm';
  if(/gainage|corde à sauter/.test(n))return'c';return l?'b':''}
const RM=matchMedia('(prefers-reduced-motion: reduce)');
const DEMO=typeof DEMOS==='object'?DEMOS:{};
const demoOf=name=>DEMO[name]||null;
const animOn=()=>S.settings.a11y.anim!==false&&!RM.matches;
const DEMO_LEG='<p class="demo-leg"><span><i style="background:#D8231D"></i>Muscle principal</span><span><i style="background:#EF8449"></i>Muscles qui aident</span></p>';
function demoFig(name,src){const dm=src||demoOf(name);if(!dm)return'';const on=animOn();
  return`<figure class="demo"><img id="demo-img" src="${dm}${on?'':'-s'}.webp" data-dm="${dm}" alt="${on?'Démonstration animée':'Position de l’exercice'}${src?' en gros plan':''} : ${esc(name)}" width="512" height="512" decoding="async"><button class="btn sm demo-pp" data-a="demopp" aria-pressed="${on}" aria-label="${on?'Mettre l’animation en pause':'Lancer l’animation'}">${on?'❚❚ Pause':'▶ Animer'}</button></figure>${DEMO_LEG}`}
function pic(name,cls){const dm=demoOf(name);if(dm)return`<img class="pic ph ${cls||''}" src="${dm}-s.webp" alt="" aria-hidden="true" loading="lazy" decoding="async" width="96" height="96">`;const i=exInfo(name);const lr=libRow(name);const k=(lr&&lr[8])||PICMAP[name]||GROUP_PIC[i.g];return`<svg class="pic ${cls||''}" viewBox="0 0 48 48" aria-hidden="true" style="--gc:var(--g-${i.g})">${PICS[k]||''}</svg>`}

/* ---------- état ---------- */
const DEF_A11Y={size:'m',contrast:false,anim:true,theme:'auto',rpe:true,sound:true,vibrate:true,voice:false,countdown:true,bgAudio:false,bigTimer:false};
const DEF_SETTINGS={custom:[],templates:[],bw:[],rest:90,restC:150,restEx:{},bar:20,uni:{},rr:{},plan:{},fav:[],hints:{},a11y:{...DEF_A11Y},iosTimer:{on:false,name:'Repos Fonte'},remind:{on:false,time:'18:00',before:15},backup:{last:0,snooze:0},deload:{from:null,to:null,snooze:null},profile:{sex:'h',age:null,height:null,activity:1.55,goal:'lean'}};
const DEF_BODY={measures:[],journal:{},photos:[],food:{}};
let S={workouts:{},settings:clone(DEF_SETTINGS),body:clone(DEF_BODY),active:null};
let ui={delEx:null,tab:'seance',month:dstr(new Date(new Date().getFullYear(),new Date().getMonth(),1)),day:null,progEx:null,metric:null,sheet:null,sync:'local',meas:'bras',jdate:null,tips:{},periodic:null};
let confirmFn=null,lastActiveEdit=0,undoFn=null,assetsApi=null,installEvt=null,swReg=null,lastFocus=null;

const guessK=n=>/d[ée]velopp|squat|soulev|deadlift|rowing|\brow\b|traction|pull.?up|chin.?up|presse|press\b|dips|fente|hip thrust|militaire|good morning|clean|snatch|arrach|[ée]paul[ée]|tirage|leg press|hack/i.test(n)&&!/curl|extension|[ée]l[ée]vation|[ée]cart|fly|oiseau|mollet|crunch/i.test(n)?'c':'i';
function exInfo(name){const l=libRow(name);if(l)return{name,g:l[1],t:l[2],k:l[3],inc:l[5],tip:l[6]};const c=(S.settings.custom||[]).find(e=>e.name===name);
  return c?{name,g:c.g,t:c.t,k:c.k||guessK(name),inc:c.t==='w'?2.5:0,tip:'',custom:true}:{name,g:'abdos',t:'w',k:'i',inc:2.5,tip:''}}
function musclesOf(name){const l=libRow(name);if(l)return l[4].split(' ').filter(Boolean).map(x=>{const[m,w]=x.split(':');return[m,w?+w:1]});
  const i=exInfo(name),m=GROUP_MUSCLE[i.g];return m?[[m,1]]:[]}
function allEx(){return[...LIB.map(e=>({name:e[0],g:e[1],t:e[2]})),...(S.settings.custom||[]).map(c=>({...c,custom:true}))]}
function isUni(name){const u=S.settings.uni||{};if(name in u)return!!u[name];return UNI_DEF.has(name)}
const isFav=name=>(S.settings.fav||[]).includes(name);
const isUniSet=s=>s&&(s.repsL!=null||s.repsR!=null||s.secL!=null||s.secR!=null);
const repsOf=s=>(s.repsL!=null||s.repsR!=null)?[s.repsL||0,s.repsR||0]:[s.reps||0];
const secOf=s=>(s.secL!=null||s.secR!=null)?[s.secL||0,s.secR||0]:[s.sec||0];
function fieldsFor(name){const t=exInfo(name).t;let F;
  if(t==='c'||!isUni(name))F=FIELDS[t];else if(t==='t')F=[['secL','Sec. G'],['secR','Sec. D'],['kg','+kg']];else F=[['kg',t==='bw'?'+kg':'kg'],['repsL','Rép. G'],['repsR','Rép. D'],['rpe','RPE']];
  if(S.settings.a11y.rpe===false)F=F.filter(f=>f[0]!=='rpe');return F}
function repRange(name){const r=(S.settings.rr||{})[name];if(r)return r;const i=exInfo(name);
  if(i.t==='t'||i.t==='c')return null;if(i.g==='avbras'&&!/inversé/.test(name))return[12,20];if(i.g==='abdos')return[10,20];if(i.t==='bw')return[6,12];
  if(['Mollets debout','Élévations latérales','Oiseau','Face pull'].includes(name))return[12,20];return i.k==='c'?[6,10]:[10,15]}
function restDef(name){const i=exInfo(name);if(i.g==='mobilite')return 0;return i.k==='c'?S.settings.restC:S.settings.rest}
function restFor(name){const v=(S.settings.restEx||{})[name];return v!=null?v:restDef(name)}
function performed(s,t){if(!s)return false;if(t==='t')return Math.max(...secOf(s))>0;if(t==='c')return(s.min||0)>0||(s.km||0)>0;return Math.max(...repsOf(s))>0}
const e1kr=(kg,r)=>!kg||!r||r>12?0:r===1?kg:kg*(1+r/30);
function e1(s){if(!s||!s.kg)return 0;return Math.max(0,...repsOf(s).map(r=>e1kr(s.kg,r)))}
function setVol(s,t){return(t==='w'||t==='bw')?(s.kg||0)*sum(repsOf(s)):0}
function setsLabel(sets,t){return sets.map((s,k)=>(k?(s.drop?' ↓ ':' · '):'')+setLabel({...s,drop:false},t)).join('')}
function setLabel(s,t){if(s.drop)return'↓ '+setLabel({...s,drop:false},t);
  if(isUniSet(s)){const r=`${s.repsL??'–'}/${s.repsR??'–'}`;
    if(t==='t')return`G ${s.secL??'–'} s · D ${s.secR??'–'} s${s.kg?' +'+fmtN(s.kg,2)+'kg':''}`;
    return(t==='bw'&&!s.kg)?`${r} rép. G/D`:`${t==='bw'?'+':''}${fmtN(s.kg,2)}×${r} G/D`}
  if(t==='w')return`${fmtN(s.kg,2)}×${s.reps??'–'}`;
  if(t==='bw')return s.kg?`+${fmtN(s.kg,2)}×${s.reps??'–'}`:`${s.reps??'–'} rép.`;
  if(t==='t')return`${s.sec??'–'} s${s.kg?' +'+fmtN(s.kg,2)+'kg':''}`;
  return`${s.min?fmtN(s.min)+' min':''}${s.min&&s.km?' · ':''}${s.km?fmtN(s.km,2)+' km':''}`;
}
function wList(){return Object.entries(S.workouts).map(([id,w])=>({id,...w})).sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:(b.startedAt||0)-(a.startedAt||0))}
function wStats(w){let sets=0,vol=0;const groups={};(w.exercises||[]).forEach(ex=>{const i=exInfo(ex.name);(ex.sets||[]).forEach(s=>{if(s.warm||!performed(s,i.t))return;vol+=setVol(s,i.t);if(s.drop)return;sets++;groups[i.g]=(groups[i.g]||0)+1})});return{sets,vol,groups}}
function mainGroup(w){const g=wStats(w).groups;let best=null,n=-1;for(const k in g)if(g[k]>n){n=g[k];best=k}return best||'abdos'}
function exHistory(name,excludeId){
  const t=exInfo(name).t,out=[];
  wList().slice().reverse().forEach(w=>{if(w.id===excludeId)return;(w.exercises||[]).forEach(ex=>{if(ex.name!==name)return;
    const sets=(ex.sets||[]).filter(s=>!s.warm&&performed(s,t));if(!sets.length)return;
    const h={id:w.id,date:w.date,dl:!!w.dl,sets,e1:0,max:0,vol:0,reps:0,tot:0,sec:0,km:0,min:0,bestSet:0};
    sets.forEach(s=>{h.e1=Math.max(h.e1,e1(s));h.max=Math.max(h.max,s.kg||0);const v=setVol(s,t);h.vol+=v;h.bestSet=Math.max(h.bestSet,v);const rr=repsOf(s);h.reps=Math.max(h.reps,...rr);h.tot+=sum(rr);h.sec=Math.max(h.sec,...secOf(s));
      if(isUniSet(s)){h.uL=(h.uL||0)+(s.repsL??s.secL??0)*(s.kg||1);h.uR=(h.uR||0)+(s.repsR??s.secR??0)*(s.kg||1)}h.km+=s.km||0;h.min+=s.min||0});
    out.push(h)})});
  return out;
}
function recentEx(){const seen=[];wList().forEach(w=>(w.exercises||[]).forEach(e=>{if(!seen.includes(e.name))seen.push(e.name)}));return seen}
function roundTo(v,st){return st?Math.round(v/st)*st:v}

/* progression : double progression dans la fourchette de répétitions */
function suggest(name,excl){
  const r=suggestRaw(name,excl);if(!r||r.first||!deloadOn(S.active&&S.active.date))return r;
  const h=exHistory(name,excl).filter(x=>!x.dl),l=h[h.length-1];if(!l)return r;const ls=l.sets.filter(x=>!x.drop),top=Math.max(0,...ls.map(x=>x.kg||0)),lo=r.lo;
  if(top>0){const kg=lightKg(name,top);return{lo,hi:r.hi,kg,reps:lo,down:true,light:true,msg:`Semaine légère : ${fmtN(kg,2)} kg au lieu de ${fmtN(top,2)}. Arrête-toi quand il te reste 3 ou 4 répétitions faciles.`}}
  const m=Math.max(1,Math.round(Math.min(...ls.map(x=>Math.min(...repsOf(x))))*.7));return{lo,hi:r.hi,kg:null,reps:m,down:true,light:true,msg:`Semaine légère : ${m} rép. suffisent, sans aller à l'échec.`}}
function suggestRaw(name,excl){
  const i=exInfo(name);if(i.t!=='w'&&i.t!=='bw')return null;
  const rr=repRange(name);if(!rr)return null;const[lo,hi]=rr;
  const all=exHistory(name,excl),h=all.filter(x=>!x.dl),last=h[h.length-1];if(!last)return{lo,hi,first:true};
  const ld=all.filter(x=>x.dl).pop(),hs=ld?h.filter(x=>x.date>ld.date):h;
  const lw=last.sets.filter(s=>!s.drop),topKg=Math.max(0,...lw.map(s=>s.kg||0));
  const work=lw.filter(s=>(s.kg||0)===topKg);
  const mins=work.map(s=>Math.min(...repsOf(s)));
  const allTop=mins.every(r=>r>=hi),minR=Math.min(...mins);
  let stall=false;if(i.t==='w'&&hs.length>=4){const prevBest=Math.max(...hs.slice(0,-3).map(x=>x.e1)),recent=Math.max(...hs.slice(-3).map(x=>x.e1));stall=recent<=prevBest+0.01}
  if(allTop){
    if(i.t==='w'&&topKg>0){const inc=i.inc||2.5;return{lo,hi,kg:Math.round((topKg+inc)*100)/100,reps:lo,up:inc,msg:`Toutes tes séries ont atteint ${hi} rép. : monte de ${fmtN(inc,2)} kg et repars à ${lo}.`}}
    if(i.t==='bw')return{lo,hi,kg:topKg?topKg+2.5:null,reps:topKg?lo:hi+1,up:topKg?2.5:0,msg:topKg?`Ajoute 2,5 kg de lest et repars à ${lo} rép.`:`Haut de fourchette atteint : vise ${hi+1} rép. ou ajoute du lest.`}
  }
  if(minR<lo&&h.length>=2){const prev=h[h.length-2],pm=Math.min(...prev.sets.filter(s=>!s.drop).map(s=>Math.min(...repsOf(s))));
    if(pm<lo&&i.t==='w'&&topKg>0){const nk=roundTo(topKg*0.9,i.inc||2.5);return{lo,hi,kg:nk,reps:lo+1,down:true,msg:`Deux séances sous ${lo} rép. : allège à ${fmtN(nk,2)} kg pour retrouver la fourchette.`}}}
  const target=Math.min(hi,Math.max(lo,minR+1));
  return{lo,hi,kg:topKg||null,reps:target,stall,msg:stall?`Stagnation sur 3 séances. Garde ${fmtN(topKg,2)} kg, soigne la technique et le sommeil, ou fais une semaine légère.`:`Garde ${topKg?fmtN(topKg,2)+' kg':'la même charge'} et vise ${target} rép. sur chaque série.`};
}

/* volume par muscle */
function muscleVol(from,to,includeActive){
  const v={},direct={};Object.keys(MUSCLES).forEach(m=>{v[m]=0;direct[m]=0});
  Object.defineProperty(v,'direct',{value:direct,enumerable:false});
  const add=w=>(w.exercises||[]).forEach(ex=>{const t=exInfo(ex.name).t,ms=musclesOf(ex.name);const n=(ex.sets||[]).filter(s=>!s.warm&&!s.drop&&performed(s,t)).length;ms.forEach(([m,wt])=>{if(m in v){v[m]+=n*wt;if(wt>=1)direct[m]+=n}})});
  wList().forEach(w=>{if(w.date>=from&&w.date<to&&w.id!==(S.active&&S.active.editingId))add(w)});
  if(includeActive&&S.active&&S.active.date>=from&&S.active.date<to)add(S.active);
  return v;
}
function lastTrained(){const r={};wList().forEach(w=>(w.exercises||[]).forEach(ex=>musclesOf(ex.name).forEach(([m,wt])=>{if(wt>=.5&&!r[m])r[m]=w.date})));return r}
function volNote(){return`<p class="mini" style="margin:0"><b>Le gros chiffre</b> = tes séries sur des exercices qui visent ce muscle. <b>« ind. »</b> = séries indirectes : quand un muscle aide sur un autre exercice, la série compte pour moitié (un développé couché ajoute ½ série aux triceps et aux épaules).</p>`}
function volBars(v,{showLast}={}){
  const lt=showLast?lastTrained():{};
  return`<div class="vm-list">${Object.entries(MUSCLES).map(([m,[lab,grp,[lo,hi]]])=>{
    const n=v[m]||0,d=v.direct?v.direct[m]||0:n,ind=Math.max(0,n-d),max=Math.max(hi*1.4,n),st=n<lo?'low':n>hi?'high':'';const ago=lt[m]?daysBetween(lt[m],today()):null;
    return`<div class="vm" style="--gc:var(--g-${grp})"><span>${lab}${showLast?`<small>${ago==null?'jamais':ago===0?"aujourd'hui":ago===1?'hier':'il y a '+ago+' j'}</small>`:''}</span>
      <span class="t" role="img" aria-label="${lab} : ${fmtN(d)} séries directes et ${fmtN(ind)} indirectes, objectif ${lo} à ${hi}"><span class="zone" style="left:${lo/max*100}%;width:${(hi-lo)/max*100}%"></span><span class="fill ind" style="width:${Math.min(100,n/max*100)}%"></span><span class="fill" style="width:${Math.min(100,d/max*100)}%"></span></span>
      <b class="${st}">${fmtN(d)}${ind?`<small class="ind-n">+${fmtN(ind)} ind.</small>`:''}<small>obj. ${lo}–${hi}</small></b></div>`}).join('')}</div>`;
}

/* ---------- corps et nutrition ---------- */
function latestBw(){const bw=(S.settings.bw||[]).slice().sort((a,b)=>a.date<b.date?-1:1);return bw.length?bw[bw.length-1].kg:null}
const GOALS={lean:['Prise de muscle propre',300,[0.25,0.5]],bulk:['Prise de masse',500,[0.5,0.75]],maint:['Maintien / recomposition',0,[-0.1,0.1]],cut:['Sèche',-450,[-1,-0.5]]};
const ACTS=[[1.3,'Bureau, peu actif hors salle'],[1.45,'3 à 4 séances par semaine'],[1.55,'4 à 5 séances, métier calme'],[1.7,'5 à 6 séances ou métier physique'],[1.85,'Très actif tous les jours']];
function weightTrend(){
  const bw=(S.settings.bw||[]).filter(x=>x.date>=addDays(today(),-28)).sort((a,b)=>a.date<b.date?-1:1);
  if(bw.length<3||daysBetween(bw[0].date,bw[bw.length-1].date)<10)return null;
  const xs=bw.map(x=>daysBetween(bw[0].date,x.date)),ys=bw.map(x=>x.kg),mx=sum(xs)/xs.length,my=sum(ys)/ys.length;
  const slope=sum(xs.map((x,i)=>(x-mx)*(ys[i]-my)))/sum(xs.map(x=>(x-mx)**2));
  const pct=slope*7/my*100;return{kgWeek:slope*7,pct};
}
function trendVerdict(tr){
  const gl=GOALS[(S.settings.profile||{}).goal]||GOALS.lean,[lo,hi]=gl[2];
  if(!tr)return null;
  if(tr.pct<lo-0.15)return{lvl:'warn',t:`${fmtN(tr.kgWeek,2)} kg par semaine (${fmtN(tr.pct,2)} %) : trop lent pour l'objectif. Ajoute environ 200 kcal par jour.`};
  if(tr.pct<lo)return{lvl:'warn',t:`${fmtN(tr.kgWeek,2)} kg par semaine : un peu lent. Ajoute environ 100 kcal par jour.`};
  if(tr.pct>hi+0.15)return{lvl:'bad',t:`${fmtN(tr.kgWeek,2)} kg par semaine : trop rapide, une partie est du gras. Retire environ 200 kcal par jour.`};
  return{lvl:'ok',t:`${fmtN(tr.kgWeek,2)} kg par semaine (${fmtN(tr.pct,2)} %) : rythme idéal pour ton objectif.`};
}
function jAvg(days){const out={kcal:[],prot:[],water:[],sleep:[]};for(let i=0;i<days;i++){const d=addDays(today(),-i),j=S.body.journal[d]||{},kp=dayKP(d);
    if(kp.kcal)out.kcal.push(kp.kcal);if(kp.prot)out.prot.push(kp.prot);if(j.water)out.water.push(j.water);if(j.sleep)out.sleep.push(j.sleep)}
  const r={};for(const k in out)r[k]=out[k].length?sum(out[k])/out[k].length:null;r.n=Math.max(...Object.values(out).map(a=>a.length));return r}
const MEAS=[['bras','Bras'],['avbras','Avant-bras'],['epaules','Épaules'],['poitrine','Poitrine'],['taille','Taille'],['hanches','Hanches'],['cuisse','Cuisse'],['mollet','Mollet']];

/* ---------- bilan du coach ---------- */
function insights(){
  const out=[],ws=wList();if(!ws.length)return out;
  const m0=dstr(monday(new Date())),wv=muscleVol(m0,addDays(m0,7),true),d=dow();
  if(d>=4){const low=Object.entries(MUSCLES).filter(([m,[, ,[lo]]])=>wv[m]<lo*0.6&&m!=='abdos'&&m!=='avbras').map(([,v])=>v[0]);
    if(low.length)out.push({lvl:'warn',h:'Volume en retard cette semaine',t:`${low.join(', ')} : moins de 60 % du minimum conseillé. Ajoute quelques séries d'ici dimanche.`})}
  const v4=muscleVol(addDays(m0,-28),m0),avg={};for(const m in v4)avg[m]=v4[m]/4;
  const under=Object.entries(MUSCLES).filter(([m,[, ,[lo]]])=>avg[m]>0&&avg[m]<lo).map(([m,v])=>v[0]);
  if(under.length&&ws.length>=6)out.push({lvl:'info',h:'Sous le volume utile (moyenne 4 sem.)',t:`${under.join(', ')}. La croissance musculaire démarre vers 10 séries par muscle et par semaine.`});
  const names=[...new Set(ws.flatMap(w=>(w.exercises||[]).map(e=>e.name)))].filter(n=>exInfo(n).t==='w');
  const prog=[],stall=[];
  names.forEach(n=>{const h=exHistory(n);if(h.length<3)return;const cut=addDays(today(),-28),old=h.filter(x=>x.date<cut),rec=h.filter(x=>x.date>=cut);
    if(old.length&&rec.length){const a=Math.max(...old.slice(-2).map(x=>x.e1)),b2=Math.max(...rec.map(x=>x.e1));if(a>0)prog.push([n,(b2-a)/a*100])}
    const s=suggest(n);if(s&&s.stall)stall.push(n)});
  prog.sort((a,b)=>b[1]-a[1]);
  if(prog.length&&prog[0][1]>1)out.push({lvl:'ok',h:'Meilleure progression sur 4 semaines',t:`${prog.slice(0,3).filter(p=>p[1]>1).map(p=>`${p[0]} +${fmtN(p[1],1)} %`).join(' · ')}`});
  if(stall.length)out.push({lvl:'bad',h:'Stagnation',t:`${stall.slice(0,3).join(', ')} : pas de record depuis 3 séances. Vérifie sommeil et calories, ou fais une semaine légère (Outils).`});
  const last=ws[0],gap=daysBetween(last.date,today());if(gap>=5)out.push({lvl:'warn',h:`${gap} jours sans séance`,t:'Reprends avec une séance un peu plus légère, la force revient vite.'});
  const tv=trendVerdict(weightTrend());if(tv)out.push({lvl:tv.lvl,h:'Évolution du poids',t:tv.t});
  else if((S.settings.bw||[]).length<3)out.push({lvl:'info',h:'Pèse-toi 2 à 3 fois par semaine',t:"Le matin à jeun. Sans ça, impossible de savoir si tu manges assez pour construire du muscle."});
  const tg=targets(),ja=jAvg(7);
  if(tg&&ja.prot){const r=ja.prot/tg.prot;out.push(r<0.85?{lvl:'warn',h:'Protéines un peu basses',t:`${Math.round(ja.prot)} g par jour en moyenne pour un objectif de ${tg.prot} g. Ajoute un shaker, du skyr ou des œufs.`}:{lvl:'ok',h:'Protéines au rendez-vous',t:`${Math.round(ja.prot)} g par jour en moyenne sur 7 jours (objectif ${tg.prot} g).`})}
  if(ja.sleep&&ja.sleep<7)out.push({lvl:'warn',h:'Sommeil court',t:`${fmtN(ja.sleep,1)} h en moyenne. En dessous de 7 h, la récupération et la prise de muscle ralentissent nettement.`});
  if(!tg)out.push({lvl:'info',h:'Complète ton profil',t:'Âge et taille dans l’onglet Nutrition, poids dans l’onglet Corps : le carnet calculera tes calories et protéines.'});
  return out;
}

/* ---------- stockage : compte Claude si disponible, sinon cet appareil ---------- */
const LS='carnet-de-fonte-v1';
let col=null;const gone=new Set();
function normSettings(o){const s={...clone(DEF_SETTINGS),...(o||{})};s.profile={...DEF_SETTINGS.profile,...(o&&o.profile||{})};s.a11y={...DEF_A11Y,...(o&&o.a11y||{})};s.remind={...DEF_SETTINGS.remind,...(o&&o.remind||{})};s.iosTimer={...DEF_SETTINGS.iosTimer,...(o&&o.iosTimer||{})};s.backup={...DEF_SETTINGS.backup,...(o&&o.backup||{})};s.deload={...DEF_SETTINGS.deload,...(o&&o.deload||{})};{const n=o&&o.nutri||{};s.nutri={...clone(DEF_NUTRI),...n};['mine','recipes','fav'].forEach(k=>{if(!Array.isArray(s.nutri[k]))s.nutri[k]=[]});s.nutri.goals={...DEF_NUTRI.goals,...(n.goals||{})};s.nutri.train={...DEF_NUTRI.train,...(n.train||{})}}
  ['custom','templates','bw','fav'].forEach(k=>{if(!Array.isArray(s[k]))s[k]=[]});['uni','rr','plan','hints','restEx'].forEach(k=>{if(!s[k]||typeof s[k]!=='object')s[k]={}});return s}
function normBody(o){const b={...clone(DEF_BODY),...(o||{})};if(!Array.isArray(b.measures))b.measures=[];if(!Array.isArray(b.photos))b.photos=[];if(!b.journal||typeof b.journal!=='object')b.journal={};if(!b.food||typeof b.food!=='object'||Array.isArray(b.food))b.food={};return b}
function lsLoad(){try{const r=localStorage.getItem(LS);if(r){const o=JSON.parse(r);S.workouts=o.workouts||{};S.settings=normSettings(o.settings);S.body=normBody(o.body);S.active=o.active||null}}catch(e){}}
let lsT=null;
function lsSave(){clearTimeout(lsT);lsT=setTimeout(lsSaveNow,120)}
function lsSaveNow(){clearTimeout(lsT);try{localStorage.setItem(LS,JSON.stringify(S))}catch(e){if(Date.now()-(window.__lsWarn||0)>60000){window.__lsWarn=Date.now();toast("Mémoire de l'appareil pleine : exporte tes données.")}}}
const pend=new Map(),busy=new Set();let flushT=null;
function docBody(id){if(id==='settings')return S.settings;if(id==='body')return S.body;if(id==='active')return S.active?{w:S.active}:null;return S.workouts[id]||null}
function persist(id){lsSave();if(id==='settings'||id.startsWith('w_'))swStateSoon();if(!col)return;const bd=docBody(id);if(!bd&&id.startsWith('w_')){gone.add(id);setTimeout(()=>gone.delete(id),10000)}
  pend.set(id,bd?clone(bd):null);clearTimeout(flushT);flushT=setTimeout(flush,(id==='active'||id==='body')?700:150)}
async function flush(){
  if(!col)return;let backoff=false;
  for(const[id,body]of[...pend]){if(pend.get(id)!==body)continue;if(busy.has(id))continue;pend.delete(id);busy.add(id);
    try{const ref=col.doc(id);if(body===null)await ref.delete();else await ref.set(body)}
    catch(e){const c=e&&e.code;
      if(c==='unavailable'&&!(body&&body._retry)){pend.set(id,body?{...body,_retry:1}:null)}
      else if(c==='quota_exceeded'){toast("Stockage plein : exporte puis supprime d'anciennes séances.")}
      else if(c==='invalid_argument'||c==='revoked'||c==='not_granted'){col=null;setSync('local');toast('Synchronisation indisponible : enregistrement sur cet appareil.')}
      else{pend.set(id,body);backoff=true;if(Date.now()-(window.__syncWarn||0)>60000){window.__syncWarn=Date.now();toast('Synchro en attente, tes données restent sur cet appareil.')}}}
    busy.delete(id)}
  if(pend.size){clearTimeout(flushT);flushT=setTimeout(flush,backoff?5000:400)}
}
function setSync(s){ui.sync=s;const el=$('#sync');if(!el)return;el.className='sync '+s;el.querySelector('span').textContent=s==='cloud'?'Synchronisé':s==='connecting'?'Connexion…':'Sur cet appareil'}
async function connect(){
  let tries=0;while(!inClaude()&&tries<20){await new Promise(r=>setTimeout(r,100));tries++}
  if(!inClaude()){setSync('local');return}
  setSync('connecting');
  window.claude.use('assets').then(a=>{assetsApi=a;if(ui.tab==='corps')softRender()}).catch(()=>{});
  try{
    const[db,user]=await Promise.all([window.claude.use('db'),window.claude.use('user')]);
    if(!db||!user){setSync('local');return}
    const uid=await user.id();if(!uid){setSync('local');return}
    col=db.collection('data/users/'+uid);
    let first=true;
    col.onSnapshot(snap=>{
      if(first&&snap.empty){if(snap.metadata.fromCache)return;first=false;
        Object.keys(S.workouts).forEach(persist);persist('settings');persist('body');if(S.active)persist('active');setSync('cloud');return}
      first=false;setSync('cloud');
      const ws={};let st=null,bd=null,act=null;
      snap.docs.forEach(d=>{const raw=d.data();if(!raw)return;const v=clone(raw);if(d.id==='settings')st=v;else if(d.id==='body')bd=v;else if(d.id==='active')act=v&&v.w||null;else if(d.id.startsWith('w_')&&!gone.has(d.id))ws[d.id]=v});
      for(const id in S.workouts)if(pend.has(id)||busy.has(id))ws[id]=S.workouts[id];
      for(const id of pend.keys())if(id.startsWith('w_')&&pend.get(id)===null)delete ws[id];
      S.workouts=ws;
      const free=id=>!pend.has(id)&&!busy.has(id);
      if(st&&free('settings'))S.settings=normSettings(st);
      if(bd&&free('body')&&!isTyping())S.body=normBody(bd);
      const editingNow=!free('active')||Date.now()-lastActiveEdit<4000;
      let activeChanged=false;
      if(!editingNow){const loc=S.active,before=JSON.stringify(loc);let next=loc;
        if(act&&(!loc||(act.updatedAt||0)>(loc.updatedAt||0)))next=act;
        else if(!act&&loc){const done=S.workouts[loc.editingId||loc.id];if(done&&(done.endedAt||0)>=(loc.updatedAt||0)-1000)next=null;else persist('active')}
        else if(act&&loc&&(act.updatedAt||0)<(loc.updatedAt||0))persist('active');
        S.active=next;activeChanged=before!==JSON.stringify(next)}
      lsSave();
      if(ui.tab==='seance'&&!activeChanged&&S.active&&!ui.sheet)return;
      softRender();
    },()=>{col=null;setSync('local')});
  }catch(e){col=null;setSync('local')}
}

/* ---------- photos : compte Claude ou stockage local de l'appareil ---------- */
const IDB={p:null,
  open(){return this.p||(this.p=new Promise((res,rej)=>{try{const r=indexedDB.open('carnet-de-fonte',1);r.onupgradeneeded=()=>r.result.createObjectStore('photos');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}}))},
  async tx(mode,fn){const db=await this.open();return new Promise((res,rej)=>{const t=db.transaction('photos',mode),st=t.objectStore('photos'),rq=fn(st);t.oncomplete=()=>res(rq&&rq.result);t.onerror=()=>rej(t.error)})},
  put(id,blob){return this.tx('readwrite',s=>s.put(blob,id))},get(id){return this.tx('readonly',s=>s.get(id))},del(id){return this.tx('readwrite',s=>s.delete(id))}};
const photoUrl={};
const hasLocalPhotos=()=>{try{return!!window.indexedDB&&!inClaude()}catch(e){return false}};
const photosOk=()=>!!assetsApi||hasLocalPhotos();
const phSrc=ph=>ph.url||photoUrl[ph.id]||'';
async function loadLocalPhotos(){if(!hasLocalPhotos())return;let n=0;for(const ph of S.body.photos||[]){if(!ph.url&&!photoUrl[ph.id]){try{const bl=await IDB.get(ph.id);if(bl){photoUrl[ph.id]=URL.createObjectURL(bl);n++}}catch(e){}}}if(n&&ui.tab==='corps')softRender()}

/* ---------- son, voix, vibration, écran allumé ---------- */
let actx=null;
document.addEventListener('pointerdown',()=>{if(!actx){try{actx=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}else if(actx.state==='suspended')actx.resume().catch(()=>{})},{passive:true});
function tone(seq){if(!actx||!S.settings.a11y.sound)return;try{seq.forEach(([t,f,d,v])=>{const o=actx.createOscillator(),gn=actx.createGain();o.frequency.value=f;o.connect(gn);gn.connect(actx.destination);const s=actx.currentTime+t;gn.gain.setValueAtTime(0.0001,s);gn.gain.exponentialRampToValueAtTime(v||0.3,s+0.02);gn.gain.exponentialRampToValueAtTime(0.0001,s+d);o.start(s);o.stop(s+d+0.02)})}catch(e){}}
const beep=()=>tone([[0,880,.18],[0.22,880,.18],[0.44,1175,.3]]);
const tick=()=>tone([[0,660,.08,.18]]);
function buzz(p){if(!S.settings.a11y.vibrate)return;try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}}
function say(t){if(!S.settings.a11y.voice||!window.speechSynthesis)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='fr-FR';u.rate=1;speechSynthesis.speak(u)}catch(e){}}
function announce(t){const el=$('#live');if(!el)return;el.textContent='';setTimeout(()=>{el.textContent=t},60)}
let wake=null;
async function keepAwake(){try{if((S.active||rest.end)&&!wake&&navigator.wakeLock&&document.visibilityState==='visible'){wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>{wake=null})}}catch(e){wake=null}}
function releaseAwake(){try{wake&&wake.release()}catch(e){}wake=null}

/* ---------- notifications ---------- */
const swOk=()=>'serviceWorker' in navigator&&!inClaude()&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1');
function notifState(){
  if(inClaude())return'claude';
  if(!('Notification' in window))return isIOS()&&!isStandalone()?'ios-install':'unsupported';
  if(!swOk())return'unsupported';
  return Notification.permission; /* default | granted | denied */
}
function swPost(msg){try{const c=navigator.serviceWorker&&(navigator.serviceWorker.controller||(swReg&&swReg.active));if(c){c.postMessage(msg);return true}}catch(e){}return false}
async function notifyNow(title,body,tag){
  if(notifState()!=='granted')return;
  const opt={body,tag,renotify:true,icon:'icons/icon-192.png',badge:'icons/badge-96.png',vibrate:S.settings.a11y.vibrate?[300,120,300,120,300]:undefined,data:{url:'./'}};
  try{const r=swReg||(navigator.serviceWorker&&await navigator.serviceWorker.getRegistration());if(r){await r.showNotification(title,opt);return}}catch(e){}
  try{new Notification(title,opt)}catch(e){}
}
async function askNotif(){
  if(notifState()==='ios-install'){ui.sheet={type:'install'};renderSheet();return}
  if(!('Notification' in window)){toast("Ce navigateur ne gère pas les notifications.");return}
  let p;try{p=await Notification.requestPermission()}catch(e){p=Notification.permission}
  if(p==='granted'){toast('Notifications activées.');swState()}else if(p==='denied')toast('Notifications refusées : réactive-les dans les réglages du téléphone.');
  softRender();if(ui.sheet)renderSheet();
}
/* état envoyé au service worker pour les rappels quand l'appli est fermée */
let swStateT=null;
function swStateSoon(){clearTimeout(swStateT);swStateT=setTimeout(swState,800)}
function reminderState(){const plan=S.settings.plan||{},names={};for(const d in plan){const t=findTpl(plan[d]);if(t)names[d]=t.name}
  const done=wList().filter(w=>w.date>=addDays(today(),-8)).map(w=>w.date);
  return{on:!!S.settings.remind.on,time:S.settings.remind.time||'18:00',before:+S.settings.remind.before||0,plan:names,done,vibrate:S.settings.a11y.vibrate}}
function swState(){if(!swOk())return;swPost({type:'state',state:reminderState()})}
async function setupPeriodic(){
  if(!swOk()){ui.periodic='unsupported';return}
  try{const reg=await navigator.serviceWorker.ready;
    if(!('periodicSync' in reg)){ui.periodic='unsupported';return}
    let st='granted';try{st=(await navigator.permissions.query({name:'periodic-background-sync'})).state}catch(e){}
    if(st!=='granted'){ui.periodic='denied';return}
    if(S.settings.remind.on)await reg.periodicSync.register('cdf-remind',{minInterval:60*60*1000});else await reg.periodicSync.unregister('cdf-remind');
    ui.periodic='ok'}catch(e){ui.periodic='err'}
}

/* minuteur de repos : le son continue même écran verrouillé grâce à une piste audio générée */
let bgA=null,bgUrl=null,bgOn=false;
function makeWav(sec){const sr=8000,n=Math.round(sr*(sec+1.4)),buf=new ArrayBuffer(44+n),v=new DataView(buf),w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};
  w(0,'RIFF');v.setUint32(4,36+n,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr,true);v.setUint16(32,1,true);v.setUint16(34,8,true);w(36,'data');v.setUint32(40,n,true);
  const d=new Uint8Array(buf,44);d.fill(128);
  const put=(t,f,len,amp)=>{const s0=Math.round(t*sr),L=Math.round(len*sr);for(let i=0;i<L&&s0+i<n;i++){if(s0+i<0)continue;const env=Math.min(1,i/60,(L-i)/60);d[s0+i]=128+Math.round(amp*env*Math.sin(2*Math.PI*f*i/sr))}};
  if(S.settings.a11y.countdown)[3,2,1].forEach(k=>{if(sec-k>0)put(sec-k,660,.08,60)});
  put(sec,880,.18,100);put(sec+.22,880,.18,100);put(sec+.44,1175,.32,100);
  return new Blob([buf],{type:'audio/wav'})}
function bgStart(sec,label){
  bgStop();if(!S.settings.a11y.bgAudio||sec<2)return;
  try{if(!bgA){bgA=new Audio();bgA.setAttribute('playsinline','');bgA.addEventListener('ended',()=>{bgOn=false})}
    bgUrl=URL.createObjectURL(makeWav(sec));bgA.src=bgUrl;bgA.currentTime=0;
    const p=bgA.play();bgOn=true;if(p&&p.catch)p.catch(()=>{bgOn=false});
    if('mediaSession' in navigator){navigator.mediaSession.metadata=new MediaMetadata({title:'Repos · '+fmtSec(sec),artist:label||'Carnet de Fonte',album:'Carnet de Fonte',artwork:[{src:'icons/icon-192.png',sizes:'192x192',type:'image/png'},{src:'icons/icon-512.png',sizes:'512x512',type:'image/png'}]});
      try{navigator.mediaSession.setActionHandler('pause',()=>{A.reststop()});navigator.mediaSession.setActionHandler('stop',()=>{A.reststop()})}catch(e){}}
  }catch(e){bgOn=false}}
function bgStop(){bgOn=false;try{if(bgA){bgA.pause();bgA.removeAttribute('src');bgA.load()}}catch(e){}if(bgUrl){URL.revokeObjectURL(bgUrl);bgUrl=null}}

let rest={end:0,total:0,over:0,label:''},lastCount=null,warned10=false;
/* minuteur natif de l'iPhone via un raccourci : sonne même appli fermée et téléphone verrouillé */
const iosTimerOn=()=>!inClaude()&&!!(S.settings.iosTimer&&S.settings.iosTimer.on);
const iosShortcutName=()=>((S.settings.iosTimer&&S.settings.iosTimer.name)||'Repos Fonte').trim()||'Repos Fonte';
function runIosTimer(sec){location.href=`shortcuts://run-shortcut?name=${encodeURIComponent(iosShortcutName())}&input=text&text=${Math.max(1,Math.round(sec))}`}
function startRest(sec,label){rest.total=sec;rest.end=Date.now()+sec*1000;rest.over=0;rest.label=label||'';lastCount=null;warned10=sec<25;
  rest.native=iosTimerOn();if(rest.native)runIosTimer(sec);
  if(S.settings.a11y.bigTimer)ui.restBig=true;
  restSync();keepAwake();renderRest();}
function restSync(){
  if(rest.end&&rest.native){swPost({type:'rest-cancel'});bgStop();return}
  if(rest.end){const left=Math.round((rest.end-Date.now())/1000);
    swPost({type:'rest',end:rest.end,label:rest.label,vibrate:S.settings.a11y.vibrate});bgStart(left,rest.label)}
  else{swPost({type:'rest-cancel'});bgStop()}}
function restDone(){
  rest.end=0;rest.over=Date.now();
  const nat=rest.native;
  if(!bgOn&&!nat)beep();bgOn=false;
  buzz([300,120,300,120,300]);
  if(nat){announce('Repos terminé, série suivante.');return}
  say('Repos terminé. Série suivante'+(rest.label&&rest.label!=='Minuteur'?' : '+rest.label:'')+'.');
  announce('Repos terminé, série suivante.');
  if(document.hidden&&!(navigator.serviceWorker&&navigator.serviceWorker.controller))notifyNow('Repos terminé',rest.label&&rest.label!=='Minuteur'?`${rest.label} : c'est reparti pour la série suivante.`:'Le minuteur est terminé.','rest');
}
function renderRest(){
  const el=$('#rest');
  if(!rest.end&&!rest.over){if(!el.hidden){el.hidden=true;el.innerHTML='';el.dataset.mode=''}$('#wrap').classList.remove('resting');return}
  el.hidden=false;$('#wrap').classList.add('resting');el.classList.toggle('big',!!ui.restBig);
  const mode=(rest.over?'over':'run')+(ui.restBig?'-big':'');
  if(el.dataset.mode!==mode){el.dataset.mode=mode;
    el.innerHTML=rest.over
      ?`<div class="rest-in over"><span class="rest-t" aria-hidden="true">0:00</span><span class="rest-l">Repos terminé · série suivante</span><div class="rest-btns"><button data-a="reststop">OK</button></div></div>`
      :`<div class="rest-in" role="group" aria-label="Minuteur de repos">${ui.restBig&&demoOf(rest.label)?`<img class="rest-demo" src="${demoOf(rest.label)}${animOn()?'':'-s'}.webp" alt="" width="384" height="384">`:''}<button class="rest-t" data-a="restbig" aria-label="${ui.restBig?'Réduire':'Agrandir'} le minuteur"><span class="rt-v">0:00</span></button><span class="rest-l">Repos${rest.label?' · '+esc(rest.label):''}</span><div class="rest-btns"><button data-a="restadd" data-v="-15" aria-label="Retirer 15 secondes">−15</button><button data-a="restadd" data-v="15" aria-label="Ajouter 15 secondes">+15</button><button data-a="reststop" aria-label="Passer le repos">${ui.restBig?'Passer':'✕'}</button></div><span class="bar"></span></div>`}
  if(rest.over)return;
  const left=Math.max(0,rest.end-Date.now()),s=Math.ceil(left/1000),v=el.querySelector('.rt-v'),br=el.querySelector('.bar');
  if(v)v.textContent=fmtSec(s);if(br)br.style.width=(1-left/(rest.total*1000))*100+'%';
}
setInterval(()=>{
  if(rest.end){const left=rest.end-Date.now(),s=Math.ceil(left/1000);
    if(left<=0)restDone();
    else{if(S.settings.a11y.countdown&&s<=3&&s>=1&&lastCount!==s&&!bgOn&&!rest.native){lastCount=s;tick()}
      if(!warned10&&s<=10){warned10=true;if(!rest.native)say('Plus que 10 secondes.')}}
    renderRest()}
  else if(rest.over&&Date.now()-rest.over>8000){rest.over=0;ui.restBig=false;renderRest()}
  const c=$('#chrono');if(c&&S.active&&!S.active.editingId)c.textContent=fmtDur(Date.now()-S.active.startedAt);
},250);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){keepAwake();if(rest.end&&Date.now()>=rest.end)restDone();renderRest();
  try{swReg&&swReg.getNotifications({tag:'rest'}).then(ns=>ns.forEach(n=>n.close()))}catch(e){}}});

/* ---------- toast ---------- */
let toastT;function toast(t,undo){const el=$('#toast');undoFn=undo||null;el.innerHTML=esc(t)+(undo?'<button data-a="undo">Annuler</button>':'');el.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{el.hidden=true;undoFn=null},undo?6000:3000)}

/* ---------- affichage ---------- */
function isTyping(){const a=document.activeElement;return a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)&&a.type!=='file'&&a.type!=='checkbox'}
function applyA11y(){const a=S.settings.a11y,h=document.documentElement;h.dataset.size=a.size||'m';
  if(a.contrast)h.dataset.contrast='1';else delete h.dataset.contrast;
  if(!inClaude()){if(a.theme&&a.theme!=='auto')h.dataset.theme=a.theme;else delete h.dataset.theme}
  const mt=document.querySelector('meta[name="theme-color"]');if(mt){const dark=h.dataset.theme==='dark'||(!h.dataset.theme&&matchMedia('(prefers-color-scheme: dark)').matches);mt.content=dark?'#0E1318':'#15202B'}}
/* transitions : l'écran glisse dans le sens de l'onglet, les cartes arrivent en cascade ; les panneaux redescendent en se fermant */
const TABS=['seance','histo','prog','nutri','corps','outils'];let lastPage=null;
function pageAnim(){
  const v=$('#view'),i=Math.max(0,TABS.indexOf(ui.tab)),k=i+(ui.tab==='seance'&&S.active?.5:0),from=lastPage;lastPage=k;
  $('#tabs').style.setProperty('--i',i);
  if(from===null||from===k||!animOn())return;
  v.classList.remove('pg');v.style.setProperty('--dx',k>from?'34px':'-34px');void v.offsetWidth;v.classList.add('pg');
  clearTimeout(v._pg);v._pg=setTimeout(()=>v.classList.remove('pg'),650);
}
function sheetOut(el){
  if(!animOn())return;const g=document.createElement('div');g.className='sheet-out';g.setAttribute('aria-hidden','true');g.inert=true;
  const sc=el.querySelector('.pn')?.scrollTop||0;while(el.firstChild)g.appendChild(el.firstChild);
  g.querySelectorAll('[id],[data-a],[role]').forEach(n=>{n.removeAttribute('id');n.removeAttribute('data-a');n.removeAttribute('role')});
  document.body.appendChild(g);const p=g.querySelector('.pn');if(p)p.scrollTop=sc;setTimeout(()=>g.remove(),240);
}
let inRender=false;
function render(keepSheet){
  if(inRender)return;inRender=true;try{renderNow(keepSheet)}finally{inRender=false}}
function renderNow(keepSheet){
  {const ae=document.activeElement,v=$('#view');if(ae&&v&&v.contains(ae)&&/INPUT|SELECT|TEXTAREA/.test(ae.tagName))ae.blur()}
  applyA11y();
  const V={seance:vSeance,histo:vHisto,prog:vProg,nutri:vNutri,corps:vCorps,outils:vOutils};if(!V[ui.tab])ui.tab='seance';
  try{$('#view').innerHTML=V[ui.tab]()}
  catch(err){console.error(err);$('#view').innerHTML=`<section class="card stack" role="alert"><h2>Cet écran a planté</h2><p class="small" style="margin:0">Tes données ne sont pas touchées. Recharge l’appli ; si ça recommence, envoie ce message à qui t’aide : <span class="num">${esc(String(err&&err.message||err).slice(0,160))}</span></p><button class="btn primary" data-a="hardreload">Recharger l’appli</button></section>`}
  document.querySelectorAll('#tabs button').forEach(bt=>{if(bt.dataset.tab===ui.tab)bt.setAttribute('aria-current','page');else bt.removeAttribute('aria-current');
    const dot=bt.querySelector('.dot');if(bt.dataset.tab==='seance'&&S.active&&ui.tab!=='seance'){if(!dot)bt.insertAdjacentHTML('beforeend','<span class="dot" aria-label="Séance en cours"></span>')}else if(dot)dot.remove()});
  pageAnim();if(!(keepSheet&&ui.sheet))renderSheet();renderRest();
  if(ui.tab==='outils'){calcRM();calcPlates()}
}
function softRender(){if(isTyping())return;render(true)}

/* ---------- graphiques ---------- */
function niceRange(min,max){if(min===max){min=min-1;max=max+1}const raw=(max-min)/4,mag=10**Math.floor(Math.log10(raw)),st=[1,2,2.5,5,10].map(x=>x*mag).find(x=>x>=raw);return[Math.floor(min/st)*st,Math.ceil(max/st)*st,st]}
function lineChart(pts,unit,empty){
  if(pts.length<2)return`<p class="muted small" style="margin:0">${empty||'Il faut au moins deux points pour tracer une courbe.'}</p>`;
  const W=340,H=180,L=40,R=14,T=18,B=24;
  let x0=Math.min(...pts.map(p=>p.x)),x1=Math.max(...pts.map(p=>p.x));if(x1===x0)x1=x0+864e5;
  const[y0,y1,st]=niceRange(Math.min(...pts.map(p=>p.y)),Math.max(...pts.map(p=>p.y)));
  const sx=x=>L+(x-x0)/(x1-x0)*(W-L-R),sy=y=>T+(1-(y-y0)/(y1-y0))*(H-T-B);
  let gr='';for(let v=y0;v<=y1+st/1000;v+=st){gr+=`<line class="gl" x1="${L}" x2="${W-R}" y1="${sy(v)}" y2="${sy(v)}"/><text x="${L-6}" y="${sy(v)+3}" text-anchor="end">${fmtN(v,1)}</text>`}
  const d=pts.map((p,i)=>`${i?'L':'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join('');
  const area=`${d}L${sx(pts[pts.length-1].x).toFixed(1)},${H-B}L${sx(pts[0].x).toFixed(1)},${H-B}Z`,lp=pts[pts.length-1];
  const fx=x=>new Date(x).toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
  return`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Évolution du ${fx(pts[0].x)} au ${fx(lp.x)} : de ${fmtN(pts[0].y)} à ${fmtN(lp.y)} ${unit}">${gr}
    <path class="ar" d="${area}"/><path class="ln" d="${d}"/>
    ${pts.map((p,i)=>`<circle class="pt ${i===pts.length-1?'end':''}" cx="${sx(p.x).toFixed(1)}" cy="${sy(p.y).toFixed(1)}" r="${i===pts.length-1?4.5:3}"/>`).join('')}
    <text class="lab" x="${Math.min(sx(lp.x),W-R)}" y="${Math.max(sy(lp.y)-9,11)}" text-anchor="end">${fmtN(lp.y)} ${unit}</text>
    <text x="${L}" y="${H-6}">${fx(pts[0].x)}</text><text x="${W-R}" y="${H-6}" text-anchor="end">${fx(lp.x)}</text></svg>`;
}
function barChart(items,unit){
  const W=340,H=160,L=40,R=8,T=12,B=22,max=Math.max(1,...items.map(i=>i.y));
  const[,y1,st]=niceRange(0,max),sy=y=>T+(1-y/y1)*(H-T-B),bw=(W-L-R)/items.length;
  let gr='';for(let v=0;v<=y1+st/1000;v+=st)gr+=`<line class="gl" x1="${L}" x2="${W-R}" y1="${sy(v)}" y2="${sy(v)}"/><text x="${L-6}" y="${sy(v)+3}" text-anchor="end">${fmtN(v,1)}</text>`;
  return`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Tonnage par semaine en ${unit}, cette semaine ${fmtN(items[items.length-1].y,1)} ${unit}">${gr}
   ${items.map((it,i)=>`<rect class="br ${i===items.length-1?'cur':''}" x="${(L+i*bw+bw*.18).toFixed(1)}" y="${sy(it.y).toFixed(1)}" width="${(bw*.64).toFixed(1)}" height="${Math.max(0,sy(0)-sy(it.y)).toFixed(1)}" rx="2"><title>${it.label} : ${fmtN(it.y,1)} ${unit}</title></rect>${(items.length-1-i)%3===0?`<text x="${(L+i*bw+bw/2).toFixed(1)}" y="${H-6}" text-anchor="middle">${it.label}</text>`:''}`).join('')}</svg>`;
}

/* ---------- vue : séance ---------- */
function vSeance(){return S.active?vActive():vStart()}
function findTpl(id){return PRESETS.find(x=>x.id===id)||(S.settings.templates||[]).find(x=>x.id===id)}
function weekStrip(){
  const m=monday(new Date()),ws=wList(),plan=S.settings.plan||{},out=[];
  for(let i=0;i<7;i++){const d=new Date(m);d.setDate(m.getDate()+i);const ds=dstr(d);const w=ws.find(x=>x.date===ds);const pl=plan[i+1]&&findTpl(plan[i+1]);
    out.push(`<div aria-label="${DAYS[i+1]} ${d.getDate()}${w?', séance faite':pl?', prévu : '+esc(pl.name):''}">${'LMMJVSD'[i]}<b class="${w?'on':''} ${ds===today()?'today':''}" ${w?`style="--dc:var(--g-${mainGroup(w)})"`:''}>${d.getDate()}</b><span class="mini" style="font-size:.6rem;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${pl?esc(pl.name.split(' ')[0]):''}</span></div>`)}
  return out.join('');
}
function tplCard(t,preset){
  const gs=t.exercises.map(e=>exInfo(e.name).g);
  return`<div class="tpl-wrap"><button class="tpl" data-a="starttpl" data-id="${esc(t.id)}" style="width:100%" aria-label="Démarrer ${esc(t.name)} : ${esc(t.exercises.map(e=>e.name).join(', '))}">
    <strong>${esc(t.name)}</strong><span>${esc(t.exercises.map(e=>e.name).join(' · '))}</span>
    <div class="bars">${gs.map(x=>`<i style="--gc:var(--g-${x})"></i>`).join('')}</div></button>
    ${preset?'':`<button class="icon-btn" data-a="deltpl" data-id="${esc(t.id)}" aria-label="Supprimer le modèle ${esc(t.name)}">✕</button>`}</div>`;
}
function progActive(){const plan=S.settings.plan||{};return PROGRAMS.find(p=>JSON.stringify(Object.entries(plan).sort())===JSON.stringify(Object.entries(p.plan).map(([k,v])=>[k,v]).sort()))}
function iosTimerCard(){
  if(inClaude()||!(isIOS()||S.settings.iosTimer.on||/[?&]ios=1/.test(location.search)))return'';const t=S.settings.iosTimer;
  return`<section class="card stack" id="ios-card"><h2>Minuteur de l'iPhone</h2>
    <p class="small" style="margin:0">Quand tu valides une série, le carnet lance le <b>minuteur de l'app Horloge</b>. Il sonne à la fin du repos même si le carnet est fermé et le téléphone verrouillé.</p>
    ${sw('ios-on',t.on,'Utiliser le minuteur de l\'iPhone',t.on?'Actif : l\'app Raccourcis s\'ouvre une seconde à chaque série, reviens avec « ◀ » en haut à gauche.':'Crée d\'abord le raccourci (2 minutes, une seule fois).')}
    <label class="field"><span>Nom du raccourci</span><input id="ios-name" value="${esc(t.name||'Repos Fonte')}" autocomplete="off" autocapitalize="off"></label>
    <div class="btn-row"><button class="btn ${t.on?'':'primary'}" data-a="iosguide">Créer le raccourci</button><button class="btn" data-a="iostest">Tester (10 s)</button></div></section>`}
function sheetIosGuide(){const n=esc(iosShortcutName());
  return`<ol class="steps">
    <li>Ouvre l'app <b>Raccourcis</b> (déjà sur ton iPhone ; sinon, gratuite sur l'App Store).</li>
    <li>Touche <b>+</b> en haut à droite pour créer un raccourci.</li>
    <li>Touche le nom tout en haut, choisis <b>Renommer</b> et tape exactement : <b class="num">${n}</b></li>
    <li>Touche <b>Ajouter une action</b>, cherche <b>minuteur</b> et choisis <b>Démarrer le minuteur</b> (app Horloge).</li>
    <li>Dans l'action, touche la durée (« 30 minutes ») : efface le nombre, puis choisis <b>Entrée du raccourci</b> dans la barre au-dessus du clavier (ou <b>Sélectionner une variable</b> → <b>Entrée du raccourci</b>).</li>
    <li>Touche l'unité et choisis <b>secondes</b>.</li>
    <li><b>Important :</b> la durée doit afficher la bulle bleue <b>Entrée du raccourci</b>, pas un nombre. Avec un nombre (« 1 min 30 »), l'Horloge ferait toujours le même temps, quel que soit l'exercice.</li>
    <li>Touche <b>OK</b> en haut à droite. C'est prêt.</li>
    <li>Reviens ici et touche <b>J'ai créé le raccourci : tester</b> juste en dessous. La première fois, l'iPhone peut demander l'autorisation d'ouvrir Raccourcis : accepte.</li></ol>
  <p class="small" style="margin:0">Pendant la séance : coche ta série, Raccourcis s'ouvre une seconde et lance le minuteur, puis reviens au carnet avec <b>◀</b> en haut à gauche de l'écran. Pour couper le son à la fin, touche la notification ou ouvre Horloge.</p>
  <p class="mini muted" style="margin:0">Le carnet garde aussi son propre compte à rebours à l'écran, sans bip pour ne pas sonner deux fois.</p>
  <div class="btn-row"><button class="btn primary" data-a="iosready">J'ai créé le raccourci : tester</button><button class="btn" data-a="close">Plus tard</button></div>`}
function installHintCard(){
  if(isIOS()&&isStandalone()&&!inClaude()&&!S.settings.iosTimer.on&&!S.settings.hints.ios)return`<section class="card hint"><b>Un repos qui sonne même appli fermée</b><p>Branche le minuteur de l'iPhone : il sonne à la fin du repos même téléphone verrouillé.</p><div class="btn-row"><button class="btn sm primary" data-a="iosguide">Configurer (2 min)</button><button class="btn sm ghost" data-a="hint" data-v="ios">Plus tard</button></div></section>`;
  if(inClaude()||isStandalone()||S.settings.hints.install)return'';
  return`<section class="card hint"><b>Installe le carnet comme une appli</b><p>Une icône sur ton écran d'accueil, plein écran, sans connexion à la salle, et les notifications de fin de repos.</p><div class="btn-row">${installEvt?'<button class="btn sm primary" data-a="doinstall">Installer</button><button class="btn sm" data-a="install">Comment faire</button>':'<button class="btn sm primary" data-a="install">Comment faire</button>'}<button class="btn sm ghost" data-a="hint" data-v="install">Plus tard</button></div></section>`;
}
function notifHintCard(){
  if(S.settings.hints.notif)return'';const st=notifState();
  if(st==='default')return`<section class="card hint"><b>Être prévenu à la fin du repos</b><p>Active les notifications : ton téléphone sonne et vibre quand le repos est terminé, même si tu changes d'appli.</p><div class="btn-row"><button class="btn sm primary" data-a="notifon">Activer</button><button class="btn sm ghost" data-a="hint" data-v="notif">Plus tard</button></div></section>`;
  if(st==='ios-install')return`<section class="card hint"><b>Notifications sur iPhone</b><p>Ajoute d'abord le carnet à ton écran d'accueil : Safari, bouton Partager, puis « Sur l'écran d'accueil ».</p><div class="btn-row"><button class="btn sm primary" data-a="install">Voir comment</button><button class="btn sm ghost" data-a="hint" data-v="notif">Plus tard</button></div></section>`;
  return'';
}
/* objets 3D décoratifs (rendus Blender, dossier art/) */
const art=(n,c='',w=240)=>`<img class="art ${c}" src="art/${n}.webp" alt="" width="${w}" height="${w}" decoding="async" draggable="false">`;
function vStart(){
  const ws=wList(),last=ws[0],m0=dstr(monday(new Date()));
  const thisWeek=ws.filter(w=>w.date>=m0).length,ago=last?daysBetween(last.date,today()):null;
  const tpls=S.settings.templates||[],plan=S.settings.plan||{},todayTpl=plan[dow()]&&findTpl(plan[dow()]);
  const doneToday=ws.some(w=>w.date===today()),hasPlan=Object.keys(plan).length>0,pa=progActive(),r=S.settings.remind;
  const cats=[...new Set(PRESETS.map(p=>p.cat))];
  return`<div class="stack">
  <section class="hero">
    ${art(todayTpl&&!doneToday?'barre':doneToday?'record':hasPlan?'kettlebell':'barre',todayTpl&&!doneToday||!doneToday&&!hasPlan?'hero-art':'hero-art solo')}
    <div class="eyebrow">${esc(new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}))}</div>
    ${todayTpl&&!doneToday?`<h1>${esc(todayTpl.name)}</h1><p>Au programme aujourd'hui${r.on||r.time?` (vers ${esc(r.time)})`:''} : ${esc(todayTpl.exercises.map(e=>e.name).slice(0,4).join(', '))}${todayTpl.exercises.length>4?'…':''}</p>`
     :hasPlan&&!doneToday?`<h1>Jour de repos</h1><p>Le muscle se construit pendant la récupération. Mange tes protéines et dors bien.</p>`
     :doneToday?`<h1>Séance faite&nbsp;!</h1><p>Bien joué. ${thisWeek} séance${thisWeek>1?'s':''} cette semaine.</p>`
     :`<h1>Prêt à soulever&nbsp;?</h1><p>${last?`Dernière séance ${ago===0?"aujourd'hui":ago===1?'hier':`il y a ${ago} jours`} · ${thisWeek} cette semaine`:'Note chaque série et chaque charge. Le carnet calcule tes objectifs, tes records et ta progression.'}</p>`}
    <div class="btn-row">${todayTpl&&!doneToday?`<button class="btn primary" data-a="starttpl" data-id="${esc(todayTpl.id)}">Démarrer ${esc(todayTpl.name)}</button><button class="btn ghost" data-a="startempty">Séance libre</button>`
      :`<button class="btn primary" data-a="startempty">Commencer une séance</button>${last?`<button class="btn ghost" data-a="repeat" data-id="${esc(last.id)}">Refaire «&nbsp;${esc(last.name||'Séance')}&nbsp;»</button>`:''}`}</div>
  </section>
  ${backupCard()||installHintCard()||notifHintCard()}
  ${deloadCard()}
  <section class="card"><div class="week">${weekStrip()}</div></section>
  ${ws.length?`${carteCard()}<details class="fold"><summary><div><h2>Volume de la semaine</h2><span>Tes séries, muscle par muscle</span></div></summary><div class="in-fold">${volBars(muscleVol(m0,addDays(m0,7),true),{showLast:true})}
    <div class="legend"><span><i></i>zone efficace pour la prise de muscle</span></div>${volNote()}</div></details>`:''}
  ${tpls.length?`<div class="section-h"><h2>Mes modèles</h2></div><div class="tpl-list">${tpls.map(t=>tplCard(t,false)).join('')}</div>`:''}
  <details class="fold" ${hasPlan?'':'open'}><summary><div><h2>Programmes</h2><span>${pa?'Actif : '+esc(pa.name):hasPlan?'Semaine personnalisée':'Choisis-en un pour planifier ta semaine'} · ${PROGRAMS.length} programmes</span></div></summary>
  <div class="in-fold">${PROGRAMS.map(p=>{const on=pa&&pa.id===p.id;
    return`<div class="prog-card"><div class="section-h" style="margin:0"><h3>${esc(p.name)}</h3><span class="tag">${p.lvl}</span></div><p class="small muted" style="margin:0">${esc(p.desc)}</p>
    <div class="prog-days">${[1,2,3,4,5,6,7].map(dd=>`<span class="${p.plan[dd]?'on':''}">${'LMMJVSD'[dd-1]}${p.plan[dd]?' · '+esc(findTpl(p.plan[dd]).name.replace('Full body ','FB ').replace(' du corps','')):''}</span>`).join('')}</div>
    <div class="btn-row">${on?'<span class="tag pr" style="align-self:center">Programme actif</span>':`<button class="btn sm primary" data-a="useprog" data-id="${p.id}">Choisir ce programme</button>`}</div></div>`}).join('')}</div></details>
  <details class="fold"><summary><div><h2>Séances types</h2><span>${PRESETS.length} séances prêtes : salle, un muscle, maison, mobilité</span></div></summary>
  <div class="in-fold">${cats.map(c=>`<div class="cat">${esc(c)}</div><div class="tpl-list">${PRESETS.filter(t=>t.cat===c).map(t=>tplCard(t,true)).join('')}</div>`).join('')}</div></details>
  ${!ws.length?`<div class="empty">${art('haltere','empty-art')}<h3>Ton carnet est vide</h3><p>Lance ta première séance. ${inClaude()?'':'Tu avais déjà des séances dans l’ancienne version ? Ouvre-la, va dans Outils, « Exporter (JSON) », puis reviens ici : Outils, « Importer ».'} Tu peux aussi charger six semaines d'exemple pour voir les courbes.</p><div class="btn-row"><button class="btn sm" data-a="import">Importer mes données</button><button class="btn sm" data-a="demo">Charger des exemples</button></div></div>`:''}
  </div>`;
}
function liveStats(){if(!S.active)return'';const st=wStats(S.active);return`${st.sets} série${st.sets>1?'s':''} · ${kgFmt(st.vol)}`}
function vActive(){
  const a=S.active;
  return`<div class="stack">
  <div class="sess-top">
    <div class="eyebrow">${a.editingId?'Modification de séance':'Séance en cours'}</div>
    <input id="w-name" class="title-in" value="${esc(a.name)}" placeholder="Nom de la séance" aria-label="Nom de la séance" autocomplete="off">
    <div class="sess-meta">
      <label class="date-in"><span class="sr">Date de la séance</span><input id="w-date" type="date" value="${esc(a.date)}" max="${today()}"></label>
      ${a.editingId?'':`<span class="chrono" id="chrono" aria-label="Durée de la séance">${fmtDur(Date.now()-a.startedAt)}</span>`}
      <span class="live-stats" id="live-stats">${liveStats()}</span>
    </div>
  </div>
  ${a.editingId?'':notifHintCard()}
  ${!a.editingId&&deloadOn(a.date)?'<p class="dl-b"><b>Semaine légère</b> Charges et séries réduites : tu dois finir en forme.</p>':''}
  ${units().map(unitHtml).join('')||`<div class="empty">${art('haltere','empty-art')}<p>Ajoute ton premier exercice. Les objectifs du jour s'affichent en grisé dans chaque série : coche ✓ pour les valider tels quels.</p></div>`}
  <button class="btn-add" data-a="pick">+ Ajouter un exercice</button>
  <section class="card stack" style="gap:10px"><div class="field" style="gap:8px"><span id="feel-l">Énergie pendant la séance</span>
    <div class="feel" role="group" aria-labelledby="feel-l">${[1,2,3,4,5].map(n=>`<button data-a="feel" data-v="${n}" aria-pressed="${a.feel===n}" aria-label="Énergie ${n} sur 5">${n}</button>`).join('')}</div><span class="mini">1 = épuisé · 5 = au top</span></div>
  <label class="field"><span>Notes de séance</span><textarea id="w-notes" rows="2" placeholder="Sensations, sommeil, douleurs…">${esc(a.notes||'')}</textarea></label></section>
  <div class="finish-row"><button class="btn ghost" data-a="cancel">${a.editingId?'Annuler':'Abandonner'}</button><button class="btn primary" data-a="finish">${a.editingId?'Enregistrer':'Terminer la séance'}</button></div>
  </div>`;
}
function phVal(ref,k){if(!ref)return null;let v=ref[k];if(v!=null)return v;
  if(k==='repsL'||k==='repsR')return ref.reps??(k==='repsL'?ref.repsR:ref.repsL)??null;
  if(k==='secL'||k==='secR')return ref.sec??(k==='secL'?ref.secR:ref.secL)??null;
  if(k==='reps'&&(ref.repsL!=null||ref.repsR!=null))return Math.max(ref.repsL||0,ref.repsR||0);
  if(k==='sec'&&(ref.secL!=null||ref.secR!=null))return Math.max(ref.secL||0,ref.secR||0);return null}
/* supersets : des exercices voisins qui partagent le même ex.ss s'enchaînent, tour par tour */
const SSL='ABCDEF';
function units(){const e=(S.active&&S.active.exercises)||[],u=[];for(let i=0;i<e.length;){let j=i;if(e[i].ss)while(j+1<e.length&&e[j+1].ss===e[i].ss)j++;u.push({s:i,e:j,ss:j>i});i=j+1}return u}
function unitOf(i){return units().find(u=>i>=u.s&&i<=u.e)||{s:i,e:i,ss:false}}
function moveUnit(i,dir){const U=units(),k=U.findIndex(u=>i>=u.s&&i<=u.e),m=k+dir;if(k<0||m<0||m>=U.length)return-1;
  const e=S.active.exercises,bl=U.map(u=>e.slice(u.s,u.e+1));[bl[k],bl[m]]=[bl[m],bl[k]];S.active.exercises=bl.flat();let p=0;for(let x=0;x<m;x++)p+=bl[x].length;return p}
function unitHtml(u){return u.ss?ssCard(u):exCard(S.active.exercises[u.s],u.s)}
function ssFlags(list){return(list||[]).map((ex,k,a)=>!!ex.ss&&((a[k-1]&&a[k-1].ss===ex.ss)||(a[k+1]&&a[k+1].ss===ex.ss)))}
function lastNote(name,excl){for(const w of wList()){if(w.id===excl||w.demo)continue;const e=(w.exercises||[]).find(x=>x.name===name&&(x.note||'').trim());if(e)return{note:e.note.trim(),date:w.date}}return null}
function exParts(ex,i,L){
  const info=exInfo(ex.name),F=fieldsFor(ex.name),a=S.active,uni=isUni(ex.name);
  const hist=exHistory(ex.name,a.editingId),last=hist.filter(h=>!h.dl).pop()||hist[hist.length-1];
  const best=info.t==='w'?Math.max(0,...hist.map(h=>h.e1)):0;
  const sug=a.editingId?null:suggest(ex.name,a.editingId),rr=repRange(ex.name);
  const who=L?' de '+esc(ex.name):'';
  let n=0,prevRef=null,prevS=null,mainRef=null,serReps=0,serKg=[];const lastW=last?last.sets.filter(x=>!x.drop):[],dstep=/haltère/i.test(ex.name)?2:(info.inc||2.5);
  const rows=ex.sets.map((s,j)=>{
    const drop=!!s.drop&&!s.warm;if(!s.warm&&!drop)n++;
    let ref=null;
    const eReps=x=>x.reps??(x.repsL!=null||x.repsR!=null?Math.max(x.repsL||0,x.repsR||0):null);
    if(drop){const pk=prevS&&(prevS.kg??phVal(prevRef,'kg')),tg=phVal(mainRef,'reps')??(rr?rr[0]:null),left=tg!=null&&serReps>0?tg-serReps:null;
      ref={kg:pk?Math.max(0,roundTo(pk*0.8,dstep)):null,reps:left!=null&&left>0?left:null}}
    else if(!s.warm&&sug&&sug.reps!=null){const ls=lastW[n-1];ref={kg:sug.kg,reps:sug.reps,rpe:ls&&ls.rpe}}
    else if(!s.warm)ref=lastW[n-1]||ex.sets.slice(0,j).reverse().find(x=>!x.drop&&!x.warm)||null;
    prevRef=ref;prevS=s;if(!s.warm){if(!drop){mainRef=ref;serReps=0;serKg=[]}serReps+=eReps(s)||0;if(s.kg)serKg.push(s.kg)}
    const nxt=ex.sets[j+1],endSer=drop&&!(nxt&&nxt.drop&&!nxt.warm)&&serReps>0;
    const pr=info.t==='w'&&best>0&&e1(s)>best+0.01,lab=(s.warm?'échauffement':drop?'fin de la série '+n+' en dégressive':'série '+n)+who;
    const nextState=s.warm?(j>0?'dégressive':'série de travail'):drop?'série de travail':'échauffement';
    return`<div class="set ${s.done?'done':''} ${s.warm?'warm':''} ${drop?'drop':''} ${pr?'pr':''}" data-si="${j}">
      <span class="prb tag pr">PR</span>
      <button class="sn" data-a="warm" aria-label="${s.warm?'Échauffement':drop?'Fin de la série '+n+' en dégressive':'Série '+n}${who} : passer en ${nextState}">${s.warm?'É':drop?(L||'')+n+'↓':(L||'')+n}</button>
      ${F.map(([k,l])=>`<input id="s-${i}-${j}-${k}" data-k="${k}" type="text" inputmode="decimal" autocomplete="off" enterkeyhint="next" value="${fmtIn(s[k])}" placeholder="${fmtIn(phVal(ref,k))}" aria-label="${l} ${lab}${phVal(ref,k)!=null?', objectif '+fmtIn(phVal(ref,k)):''}">`).join('')}
      <button class="tick" data-a="done" aria-label="Valider ${lab}" aria-pressed="${!!s.done}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg></button>
      <button class="del" data-a="setdel" aria-label="Supprimer ${lab}">−</button>
    </div>${endSer?`<p class="set-sum">Série ${n} : <b>${serReps} rép.</b> au total${serKg.length>1?` (${serKg.map(k=>fmtN(k,2)).join(' → ')} kg)`:''}</p>`:''}`});
  const lastTxt=last?`Dernière fois (${esc(fmtDs(last.date))}) : <b>${setsLabel(last.sets,info.t)}</b>${best?` · record 1RM est. <b>${fmtN(best)} kg</b>`:''}`:info.g==='mobilite'?'Respire lentement, sans forcer : tu dois sentir un étirement, jamais une douleur.':'Première fois sur cet exercice : trouve une charge que tu fais proprement dans la fourchette.';
  const goal=sug&&!sug.first&&sug.reps!=null?`<p class="goal"><span class="eyebrow">Objectif</span><b>${sug.kg?fmtN(sug.kg,2)+' kg × ':''}${sug.reps} rép.</b>${sug.up?`<span class="tag up">+${fmtN(sug.up,2)} kg</span>`:''}${sug.down?'<span class="tag">allégé</span>':''}${sug.stall?'<span class="tag pr">stagnation</span>':''}<span class="mini" style="flex-basis:100%">${esc(sug.msg)}</span></p>`:'';
  const setH=`<div class="set-h" aria-hidden="true"><span>#</span>${F.map(f=>`<span>${f[1]}</span>`).join('')}<span>✓</span><span></span></div>`;
  const tools=ui.delEx===i?`<div class="del-ask"><span>Retirer ?</span><button class="btn sm danger" data-a="exdelyes">Oui</button><button class="btn sm" data-a="exdelno">Non</button></div>`
    :`<div class="ex-tools">${L?'':`<button class="icon-btn" data-a="exup" aria-label="Monter ${esc(ex.name)}">↑</button><button class="icon-btn" data-a="exdown" aria-label="Descendre ${esc(ex.name)}">↓</button>`}<button class="icon-btn" data-a="exdel" aria-label="Retirer ${esc(ex.name)}">✕</button></div>`;
  const head=`<div class="ex-h"><div class="ex-id">${L?`<span class="ss-l" aria-hidden="true">${L}</span>`:''}${pic(ex.name)}<div><button class="ex-name" data-a="exinfo" data-name="${esc(ex.name)}" aria-label="Fiche de l'exercice ${esc(ex.name)}"><h3>${esc(ex.name)}</h3></button><span class="chip" style="--gc:var(--g-${info.g})">${GROUPS[info.g]} · ${TYPES[info.t]}${uni&&info.t!=='c'?' · Unilatéral':''}</span></div></div>${tools}</div>
    ${anatHtml(ex.name)}
    <p class="last">${lastTxt}</p>
    ${(()=>{const ln=lastNote(ex.name,a.editingId);return ln&&ln.note!==(ex.note||'').trim()?`<p class="pnote"><span class="eyebrow">Ta note du ${esc(fmtDs(ln.date))}</span>${esc(ln.note)}</p>`:''})()}
    ${goal}
    ${ui.tips[ex.name]&&(info.tip||anatOf(ex.name)[2])?`<p class="tip">${anatOf(ex.name)[2]?`<b>Pourquoi :</b> ${esc(anatOf(ex.name)[2])}<br>`:''}${info.tip?`<b>Technique :</b> ${esc(info.tip)}`:''}</p>`:''}`;
  const nx=!L&&i<a.exercises.length-1?`<button class="btn sm" data-a="sslink" aria-label="Faire un superset avec l'exercice suivant : ${esc(a.exercises[i+1].name)}">⛓ Superset ↓</button>`:'';
  const canDrop=info.t==='w'||info.t==='bw';
  const foot=`<div class="ex-f" style="flex-wrap:wrap">${L?'':'<button class="btn sm" data-a="addset">+ Série</button>'}
      ${a.editingId?'':`<button class="btn sm" data-a="swap" aria-label="Remplacer ${esc(ex.name)} par un autre exercice">⇄ Remplacer</button>`}
      ${canDrop?`<button class="btn sm" data-a="adddrop" aria-label="Finir la dernière série en dégressive${who} : charge allégée, dans la même série">↓ Dégressive</button>`:''}
      ${info.t==='w'&&info.k==='c'?'<button class="btn sm" data-a="warmup">Échauffement</button>':''}
      ${info.t!=='c'&&info.g!=='mobilite'?`<button class="btn sm ${uni?'on':''}" data-a="uni" aria-pressed="${uni}">Unilatéral</button>`:''}
      ${rr?`<button class="rr" data-a="rr" aria-label="Fourchette de répétitions : ${rr[0]} à ${rr[1]}. Modifier">${rr[0]}–${rr[1]} rép.</button>`:''}
      ${(()=>{const r=restFor(ex.name),own=(S.settings.restEx||{})[ex.name]!=null;return`<button class="rr ${own?'on':''}" data-a="restex" aria-label="Repos après chaque série${who} : ${r?fmtSec(r)+' minute':'aucun'}${own?', réglé pour cet exercice':''}. Modifier">⏱ ${r?fmtSec(r):'sans repos'}</button>`})()}
      ${info.tip||anatOf(ex.name)[2]?`<button class="rr" data-a="tip" aria-pressed="${!!ui.tips[ex.name]}">Conseil</button>`:''}
      ${nx}
      <input id="exn-${i}" data-exnote="${i}" value="${esc(ex.note||'')}" placeholder="Note pour la prochaine fois (réglage…)" aria-label="Note pour ${esc(ex.name)}, tu la reverras à la prochaine séance" style="flex-basis:100%"></div>`;
  return{info,F,rows,setH,head,foot};
}
function exCard(ex,i){const p=exParts(ex,i);
  return`<article class="ex" data-ei="${i}" style="--gc:var(--g-${p.info.g})" aria-label="${esc(ex.name)}">
    ${p.head}
    <div class="sets" style="--nf:${p.F.length}">${p.setH}${p.rows.join('')}</div>
    ${p.foot}
  </article>`;
}
function ssCard(u){
  const e=S.active.exercises,ids=[];for(let k=u.s;k<=u.e;k++)ids.push(k);
  const P=ids.map((k,x)=>{const L=SSL[x]||String(x+1);return{k,L,p:exParts(e[k],k,L)}});
  const names=ids.map(k=>e[k].name).join(' + '),R=Math.max(...ids.map(k=>e[k].sets.length));
  const rounds=Array.from({length:R},(_,r)=>{const done=P.every(q=>!e[q.k].sets[r]||e[q.k].sets[r].done);
    return`<div class="ss-round ${done?'done':''}" role="group" aria-label="Tour ${r+1}"><div class="ss-rh">Tour ${r+1}${done?' ✓':''}</div>${P.map(q=>e[q.k].sets[r]?`<div class="ss-row" data-ei="${q.k}" style="--gc:var(--g-${q.p.info.g})"><span class="ss-n"><b>${q.L}</b>${esc(e[q.k].name)}</span><div class="sets" style="--nf:${q.p.F.length}">${r===0?q.p.setH:''}${q.p.rows[r]}</div></div>`:'').join('')}</div>`}).join('');
  const nx=u.e<e.length-1?`<button class="btn sm" data-a="sslink" data-i="${u.e}" aria-label="Ajouter ${esc(e[u.e+1].name)} au superset">+ Exo suivant</button>`:'';
  return`<article class="ex ss" data-ss="${u.s}" aria-label="Superset : ${esc(names)}">
    <div class="ss-top"><div><div class="eyebrow">Superset · ${ids.length} exos</div><p class="mini" style="margin:2px 0 0">Enchaîne ${P.map(q=>q.L).join(' puis ')} sans pause. Le repos démarre à la fin du tour.</p></div>
      <div class="ex-tools"><button class="icon-btn" data-a="ssup" data-g="${u.s}" aria-label="Monter le superset">↑</button><button class="icon-btn" data-a="ssdown" data-g="${u.s}" aria-label="Descendre le superset">↓</button></div></div>
    ${P.map(q=>`<div class="ss-ex" data-ei="${q.k}" style="--gc:var(--g-${q.p.info.g})">${q.p.head}${q.p.foot}</div>`).join('')}
    <div class="ss-rounds">${rounds}</div>
    <div class="ex-f" style="flex-wrap:wrap"><button class="btn sm" data-a="ssround" data-g="${u.s}">+ Tour</button>${nx}<button class="btn sm ghost" data-a="ssunlink" data-g="${u.s}">Séparer</button></div>
  </article>`;
}

/* ---------- vue : historique ---------- */
function vHisto(){
  const ws=wList(),m=parseD(ui.month),y=m.getFullYear(),mo=m.getMonth();
  const inMonth=ws.filter(w=>{const d=parseD(w.date);return d.getFullYear()===y&&d.getMonth()===mo});
  const st=inMonth.reduce((a,w)=>{const s=wStats(w);a.vol+=s.vol;a.sets+=s.sets;a.min+=w.durationMin||0;return a},{vol:0,sets:0,min:0});
  const first=new Date(y,mo,1),offset=(first.getDay()+6)%7,days=new Date(y,mo+1,0).getDate();
  let cells='';for(let i=0;i<offset;i++)cells+='<button class="out" tabindex="-1" aria-hidden="true"></button>';
  for(let d=1;d<=days;d++){const ds=dstr(new Date(y,mo,d));const dw=inMonth.filter(w=>w.date===ds);
    cells+=`<button class="${dw.length?'has':''} ${ds===today()?'today':''} ${ui.day===ds?'sel':''}" data-a="day" data-d="${ds}" aria-pressed="${ui.day===ds}" aria-label="${fmtD(ds,{day:'numeric',month:'long'})}${dw.length?', '+dw.length+' séance':''}">${d}<span class="dots">${dw.map(w=>`<i style="--dc:var(--g-${mainGroup(w)})"></i>`).join('')}</span></button>`}
  const list=(ui.day?inMonth.filter(w=>w.date===ui.day):inMonth);
  const label=m.toLocaleDateString('fr-FR',{month:'long',year:'numeric'});
  return`<div class="stack">
    <div class="stats s4">
      <div class="stat"><b>${inMonth.length}</b><span>Séances</span></div>
      <div class="stat"><b>${st.sets}</b><span>Séries</span></div>
      <div class="stat"><b>${fmtN(st.vol/1000,1)} t</b><span>Tonnage</span></div>
      <div class="stat"><b>${fmtN(st.min/60,1)} h</b><span>Temps</span></div>
    </div>
    <section class="card">
      <div class="cal-h"><button class="icon-btn" data-a="mon" data-v="-1" aria-label="Mois précédent">‹</button><h2>${esc(label)}</h2><button class="icon-btn" data-a="mon" data-v="1" aria-label="Mois suivant">›</button></div>
      <div class="cal">${['L','M','M','J','V','S','D'].map(x=>`<span class="dw" aria-hidden="true">${x}</span>`).join('')}${cells}</div>
    </section>
    <div class="section-h"><h2>${ui.day?esc(fmtD(ui.day,{weekday:'long',day:'numeric',month:'long'})):'Séances du mois'}</h2>${ui.day?'<button class="btn sm ghost" data-a="day" data-d="">Tout le mois</button>':''}</div>
    <div class="wlist">${list.map(wItem).join('')||`<div class="empty">${ws.length?'':art('kettlebell','empty-art')}<p>${ws.length?'Aucune séance sur cette période.':'Aucune séance enregistrée pour l’instant. Termine une séance et elle apparaîtra ici, avec son tonnage et sa durée.'}</p></div>`}</div>
  </div>`;
}
function wItem(w){
  const s=wStats(w),tot=s.sets||1;
  return`<button class="witem" data-a="openw" data-id="${esc(w.id)}">
    <div class="d"><b>${parseD(w.date).getDate()}</b><span>${esc(fmtD(w.date,{weekday:'short'}).replace('.',''))}</span></div>
    <div class="b"><strong>${esc(w.name||'Séance')} ${w.demo?'<span class="tag">Exemple</span>':''}</strong>
      <span class="ex-names">${esc((w.exercises||[]).map(e=>e.name).join(' · '))}</span>
      <span class="meta">${(w.exercises||[]).length} exos · ${s.sets} séries · ${kgFmt(s.vol)}${w.durationMin?` · ${w.durationMin} min`:''}${w.feel?` · énergie ${w.feel}/5`:''}</span>
      <div class="gbar" aria-hidden="true">${Object.entries(s.groups).map(([gg,nn])=>`<i style="--gc:var(--g-${gg});width:${nn/tot*100}%"></i>`).join('')}</div>
    </div></button>`;
}

/* ---------- vue : progrès ---------- */
function metricsFor(t){return{w:[['e1','1RM estimé','kg'],['max','Charge max','kg'],['vol','Tonnage','kg']],bw:[['reps','Rép. max','rép.'],['tot','Rép. totales','rép.']],t:[['sec','Meilleure durée','s']],c:[['km','Distance','km'],['min','Durée','min']]}[t]}
function weeksStreak(ws){const keys=new Set(ws.map(w=>dstr(monday(parseD(w.date)))));let m=monday(new Date()),n=0;if(!keys.has(dstr(m)))m.setDate(m.getDate()-7);while(keys.has(dstr(m))){n++;m.setDate(m.getDate()-7)}return n}
function insightsHtml(){const ins=insights();if(!ins.length)return'';return`<section class="card"><div class="section-h" style="margin:0 0 4px"><h2>Bilan du coach</h2><span class="muted small">mis à jour en continu</span></div>${ins.map(x=>`<div class="ins ${x.lvl}"><i></i><div><b>${esc(x.h)}</b><span>${esc(x.t)}</span></div></div>`).join('')}</section>`}
function vProg(){
  const ws=wList();
  if(!ws.length)return`<div class="stack"><div class="empty">${art('record','empty-art')}<h3>Pas encore de courbes</h3><p>Dès ta deuxième séance sur un exercice, tu verras ici ton 1RM estimé, ta charge max, ton volume par muscle et le bilan du coach.</p><button class="btn sm" data-a="demo">Charger des exemples</button></div></div>`;
  const c30=addDays(today(),-30),last30=ws.filter(w=>w.date>=c30);let vol30=0,sets30=0;
  last30.forEach(w=>{const s=wStats(w);vol30+=s.vol;sets30+=s.sets});
  const m0=dstr(monday(new Date())),weeks=[];
  for(let i=11;i>=0;i--){const as=addDays(m0,-7*i),bs=addDays(as,7);weeks.push({label:parseD(as).toLocaleDateString('fr-FR',{day:'numeric',month:'numeric'}),y:ws.filter(w=>w.date>=as&&w.date<bs).reduce((s,w)=>s+wStats(w).vol,0)/1000})}
  const v4=muscleVol(addDays(m0,-28),m0);for(const k in v4){v4[k]=v4[k]/4;v4.direct[k]=v4.direct[k]/4}
  const freq={};ws.forEach(w=>(w.exercises||[]).forEach(e=>{freq[e.name]=(freq[e.name]||0)+1}));
  const exNames=Object.keys(freq).sort((a,b)=>freq[b]-freq[a]);
  if(!ui.progEx||!freq[ui.progEx])ui.progEx=exNames[0];
  const info=exInfo(ui.progEx),mets=metricsFor(info.t);
  if(!ui.metric||!mets.find(m=>m[0]===ui.metric))ui.metric=mets[0][0];
  const met=mets.find(m=>m[0]===ui.metric),hist=exHistory(ui.progEx);
  const pts=hist.map(h=>({x:parseD(h.date).getTime(),y:h[met[0]]})).filter(p=>p.y>0);
  const bestOf=k=>hist.reduce((bb,h)=>h[k]>bb.v?{v:h[k],d:h.date}:bb,{v:0,d:null});
  let recs='';
  if(info.t==='w'){const a=bestOf('e1'),bb=bestOf('max'),c=bestOf('bestSet');
    recs=`<div class="rec"><span>1RM estimé</span><b>${fmtN(a.v)} kg</b><small>${a.d?esc(fmtDs(a.d)):''}</small></div><div class="rec"><span>Charge max</span><b>${fmtN(bb.v,2)} kg</b><small>${bb.d?esc(fmtDs(bb.d)):''}</small></div><div class="rec"><span>Meilleure série</span><b>${kgFmt(c.v)}</b><small>kg × rép.</small></div>`}
  else{mets.forEach(mm=>{const r=bestOf(mm[0]);recs+=`<div class="rec"><span>${mm[1]}</span><b>${fmtN(r.v)} ${mm[2]}</b><small>${r.d?esc(fmtDs(r.d)):''}</small></div>`})}
  const uh=hist.filter(h=>h.uL!=null).slice(-4);
  if(uh.length){const L=sum(uh.map(h=>h.uL)),Rr=sum(uh.map(h=>h.uR)),mx=Math.max(L,Rr)||1,gap=Math.abs(L-Rr)/mx*100;
    recs+=`<div class="rec"><span>Écart G/D</span><b style="color:${gap>10?'var(--accent)':'inherit'}">${fmtN(gap,0)} %</b><small>${gap<3?'équilibré':(L>Rr?'gauche':'droite')+' plus forte'} · ${uh.length} séance${uh.length>1?'s':''}</small></div>`}
  recs+=`<div class="rec"><span>Séances</span><b>${hist.length}</b><small>avec cet exercice</small></div>`;
  const sug=suggest(ui.progEx);
  const allRecs=exNames.filter(nm=>exInfo(nm).t==='w').map(nm=>{const h=exHistory(nm);return{n:nm,e1:Math.max(0,...h.map(x=>x.e1)),max:Math.max(0,...h.map(x=>x.max))}}).filter(r=>r.max>0);
  return`<div class="stack">
    ${insightsHtml()}
    ${deloadAdvice()?deloadCard():''}
    <div class="stats s4">
      <div class="stat"><b>${ws.length}</b><span>Séances au total</span></div>
      <div class="stat"><b>${weeksStreak(ws)} sem.</b><span>Régularité</span></div>
      <div class="stat"><b>${fmtN(vol30/1000,1)} t</b><span>Tonnage 30 j</span></div>
      <div class="stat"><b>${sets30}</b><span>Séries 30 j</span></div>
    </div>
    <section class="card stack">
      <div class="ex-id">${pic(ui.progEx)}<h2>Exercice</h2></div>
      <select class="in" id="prog-ex" aria-label="Choisir l'exercice">${exNames.map(nm=>`<option ${nm===ui.progEx?'selected':''}>${esc(nm)}</option>`).join('')}</select>
      ${anatHtml(ui.progEx,'flat')}${anatOf(ui.progEx)[2]?`<p class="mini" style="margin:0">${esc(anatOf(ui.progEx)[2])}</p>`:''}
      <div class="seg" role="group" aria-label="Mesure">${mets.map(m=>`<button data-a="metric" data-v="${m[0]}" aria-pressed="${m[0]===ui.metric}">${m[1]}</button>`).join('')}</div>
      ${lineChart(pts,met[2],'Il faut au moins deux séances avec cet exercice pour tracer une courbe.')}
      ${sug&&sug.msg?`<div class="ins ${sug.stall||sug.down?'warn':sug.up?'ok':'info'}" style="border-top:0;padding:0"><i></i><div><b>Prochaine séance${sug.reps!=null?` : ${sug.kg?fmtN(sug.kg,2)+' kg × ':''}${sug.reps} rép.`:''}</b><span>${esc(sug.msg)}</span></div></div>`:''}
      <div class="recs">${recs}</div>
      ${hist.length?`<div class="tbl-wrap"><table><thead><tr><th>Date</th><th>Séries</th>${info.t==='w'?'<th class="n">1RM est.</th>':''}</tr></thead><tbody>${hist.slice(-6).reverse().map(h=>`<tr><td>${esc(fmtDs(h.date))}</td><td class="num small">${h.sets.map(s=>setLabel(s,info.t)).join(' · ')}</td>${info.t==='w'?`<td class="n">${fmtN(h.e1)}</td>`:''}</tr>`).join('')}</tbody></table></div>`:''}
    </section>
    <section class="card stack"><div class="section-h" style="margin:0"><h2>Séries par muscle</h2><span class="muted small">moyenne par semaine, 4 sem.</span></div>${volBars(v4)}
      <div class="legend"><span><i></i>zone efficace : 10 à 20 séries par semaine pour la plupart des muscles</span></div>${volNote()}</section>
    <section class="card stack"><div class="section-h" style="margin:0"><h2>Tonnage par semaine</h2><span class="muted small">tonnes, 12 sem.</span></div>${barChart(weeks,'t')}</section>
    ${allRecs.length?`<section class="card stack"><div class="section-h" style="margin:0"><h2>Records</h2></div><div class="tbl-wrap"><table><thead><tr><th>Exercice</th><th class="n">Charge max</th><th class="n">1RM est.</th></tr></thead><tbody>${allRecs.map(r=>`<tr><td>${esc(r.n)}</td><td class="n">${fmtN(r.max,2)} kg</td><td class="n">${r.e1?fmtN(r.e1)+' kg':'–'}</td></tr>`).join('')}</tbody></table></div></section>`:''}
  </div>`;
}

/* ---------- vue : corps ---------- */
function vCorps(){
  const jd=ui.jdate||today(),j=S.body.journal[jd]||{},ja=jAvg(7);
  const bw=(S.settings.bw||[]).slice().sort((a,b)=>a.date<b.date?-1:1),tr=weightTrend(),tv=trendVerdict(tr);
  const ms=(S.body.measures||[]).slice().sort((a,b)=>a.date<b.date?-1:1),lastM=ms[ms.length-1],firstM=ms[0];
  const mac=(k,lab,val,goal,unit,col,quick)=>`<div class="mac-r" style="--mc:${col}"><span class="lb">${lab}</span><span class="vl">${val!=null?fmtN(val,unit==='L'||unit==='h'?1:0):'0'} <span>/ ${goal!=null?fmtN(goal,unit==='L'?1:0):'–'} ${unit}</span></span>
    <span class="t" aria-hidden="true"><i style="width:${goal?Math.min(100,(val||0)/goal*100):0}%"></i></span>
    <div class="quick">${quick.map(v=>`<button data-a="jadd" data-k="${k}" data-v="${v}" aria-label="Ajouter ${fmtIn(v)} ${unit} de ${lab.toLowerCase()}">${v>0?'+':''}${fmtIn(v)}</button>`).join('')}<input id="j-${k}" class="in" inputmode="decimal" style="width:84px;padding:4px 8px;font-size:16px" value="${fmtIn(val)}" aria-label="${lab} en ${unit}"></div></div>`;
  const photos=(S.body.photos||[]).slice().sort((a,b)=>a.date<b.date?-1:1);
  return`<div class="stack">
  <section class="card stack"><div class="section-h" style="margin:0"><h2>Sommeil</h2><input id="j-date" type="date" class="in" style="width:auto;padding:4px 8px" value="${jd}" max="${today()}" aria-label="Date du journal"></div>
    <div class="mac">${mac('sleep','Sommeil',j.sleep,8,'h','var(--g-bras)',[])}</div>
    <p class="mini" style="margin:0">Moyenne 7 jours : ${ja.sleep?fmtN(ja.sleep,1)+' h':'–'}. Vise 7 à 9 h : c'est pendant le sommeil que le muscle se construit.</p>
  </section>
  <section class="card stack"><div class="section-h" style="margin:0"><h2>Nutrition</h2><button class="btn sm" data-a="ntab">Ouvrir</button></div>
    <p class="small" style="margin:0">${(()=>{const t=sumNut(dayEntries(today()));const tt=targets(today());return t[0]?`Aujourd'hui : <b>${kc(t[0])} kcal</b>${tt?' sur '+kc(tt.kcal):''} · <b>${Math.round(t[1])} g</b> de protéines${tt?' sur '+tt.prot:''}.`:`Calories, protéines, glucides, lipides, fibres : tout se note dans l'onglet Nutrition.`})()}</p>
    <p class="mini" style="margin:0">Moyenne 7 jours : ${ja.kcal?kc(ja.kcal)+' kcal':'– kcal'} · ${ja.prot?Math.round(ja.prot)+' g de protéines':'– protéines'}.</p>
  </section>
  <section class="card stack"><h2>Poids de corps</h2>
    <div class="row"><label class="field"><span>Poids (kg)</span><input id="bw-kg" inputmode="decimal" placeholder="${bw.length?fmtIn(bw[bw.length-1].kg):'75,0'}"></label><label class="field"><span>Date</span><input id="bw-date" type="date" value="${today()}" max="${today()}"></label><button class="btn primary" data-a="bwadd" style="flex:0 0 auto">Ajouter</button></div>
    ${lineChart(bw.slice(-40).map(x=>({x:parseD(x.date).getTime(),y:x.kg})),'kg','Ajoute au moins deux pesées pour voir la courbe.')}
    ${tv?`<div class="ins ${tv.lvl}" style="border-top:0;padding:0"><i></i><div><b>Tendance sur 4 semaines</b><span>${esc(tv.t)}</span></div></div>`:'<p class="mini" style="margin:0">Pèse-toi 2 à 3 fois par semaine, le matin à jeun : la tendance apparaît après 10 jours.</p>'}
    <div class="bw-list">${bw.slice(-5).reverse().map(x=>`<div><span>${esc(fmtD(x.date))} ${x.demo?'<span class="tag">Exemple</span>':''}</span><span class="num">${fmtN(x.kg)} kg <button class="icon-btn" data-a="bwdel" data-d="${esc(x.date)}" aria-label="Supprimer la pesée du ${esc(fmtDs(x.date))}">✕</button></span></div>`).join('')}</div></section>
  <section class="card stack"><h2>Mensurations</h2>
    ${lastM?`<div class="kv">${MEAS.filter(([k])=>lastM[k]!=null).map(([k,l])=>{const d=firstM&&firstM!==lastM&&firstM[k]!=null?lastM[k]-firstM[k]:null;const good=k==='taille'||k==='hanches'?d<0:d>0;
      return`<span>${l}</span><span class="n">${fmtN(lastM[k])} cm</span><span class="d ${d==null||d===0?'':good?'pos':'neg'}">${d==null?'':(d>0?'+':'')+fmtN(d)}</span>`}).join('')}</div>
      <p class="mini" style="margin:0">Dernière mesure le ${esc(fmtDs(lastM.date))}${firstM!==lastM?`, écart depuis le ${esc(fmtDs(firstM.date))}`:''}.</p>
      <div class="seg" role="group" aria-label="Mensuration affichée">${MEAS.filter(([k])=>ms.some(m=>m[k]!=null)).map(([k,l])=>`<button data-a="meas" data-v="${k}" aria-pressed="${ui.meas===k}">${l}</button>`).join('')}</div>
      ${lineChart(ms.filter(m=>m[ui.meas]!=null).map(m=>({x:parseD(m.date).getTime(),y:m[ui.meas]})),'cm','Deux mesures sont nécessaires pour la courbe.')}`
     :'<p class="small muted" style="margin:0">Mesure-toi toutes les 2 à 4 semaines, au même moment de la journée. Le tour de bras qui monte avec un tour de taille stable, c’est du muscle.</p>'}
    <details class="custom"><summary>Nouvelle mesure</summary><div>
      <label class="field"><span>Date</span><input id="ms-date" type="date" value="${today()}" max="${today()}"></label>
      <div class="grid2">${MEAS.map(([k,l])=>`<label class="field"><span>${l} (cm)</span><input id="ms-${k}" inputmode="decimal" placeholder="${lastM&&lastM[k]!=null?fmtIn(lastM[k]):''}"></label>`).join('')}</div>
      <button class="btn primary" data-a="msadd">Enregistrer la mesure</button></div></details>
  </section>
  <section class="card stack"><div class="section-h" style="margin:0"><h2>Photos de progression</h2>${photos.length>=2?'<button class="btn sm" data-a="phcmp">Comparer</button>':''}</div>
    ${photosOk()?`${photos.length?`<div class="photos">${photos.slice().reverse().map(ph=>`<button data-a="phopen" data-id="${esc(ph.id)}" aria-label="Photo du ${esc(fmtDs(ph.date))}">${phSrc(ph)?`<img src="${esc(phSrc(ph))}" alt="" loading="lazy">`:''}<span>${esc(fmtDs(ph.date))}</span></button>`).join('')}</div>`:''}
      <button class="btn" data-a="phadd">Ajouter une photo</button>
      <p class="mini" style="margin:0">Même lumière, même pose, toutes les 2 à 4 semaines. ${assetsApi?'Les photos sont stockées avec cette appli : toute personne avec qui tu la partages pourrait les voir.':'Les photos restent sur ce téléphone uniquement (elles ne sont pas dans l’export).'}</p>`
     :'<p class="small muted" style="margin:0">L’ajout de photos n’est pas disponible ici.</p>'}
  </section>
  </div>`;
}

/* ---------- vue : outils ---------- */
function planOptions(sel){const opts=[['','Repos'],...PRESETS.map(t=>[t.id,t.name]),...(S.settings.templates||[]).map(t=>[t.id,t.name])];return opts.map(([v,l])=>`<option value="${esc(v)}" ${v===(sel||'')?'selected':''}>${esc(l)}</option>`).join('')}
const sw=(id,on,label,sub)=>`<label class="switch"><span>${label}${sub?`<small>${sub}</small>`:''}</span><input type="checkbox" role="switch" id="${id}" ${on?'checked':''}></label>`;
function notifStatusHtml(){
  const st=notifState();
  const m={granted:['ok','Notifications activées',"Tu es prévenu à la fin de chaque repos, même si tu changes d'appli."],
    default:['warn','Notifications pas encore activées','Touche « Activer les notifications » pour être prévenu à la fin du repos.'],
    denied:['bad','Notifications bloquées','Réactive-les dans les réglages du téléphone : Réglages, Notifications, Carnet de Fonte (ou réglages du site dans Chrome).'],
    'ios-install':['warn',"Installe d'abord l'appli","Sur iPhone, les notifications marchent seulement une fois le carnet ajouté à l'écran d'accueil (iOS 16.4 ou plus récent)."],
    claude:['warn','Notifications indisponibles dans Claude',"Ouvre la version appli du carnet, installée sur ton téléphone, pour recevoir les notifications."],
    unsupported:['bad','Notifications non gérées',"Ce navigateur ne gère pas les notifications. Utilise Chrome sur Android ou Safari sur iPhone."]}[st]||['warn','',''];
  return`<div class="status ${m[0]}" role="status"><i></i><div><b>${m[1]}</b><span class="muted">${m[2]}</span></div></div>`;
}
function remindStatus(){
  const r=S.settings.remind;if(!r.on)return'';
  const p=ui.periodic;
  return`<p class="mini" style="margin:0">${p==='ok'?"Rappel de l'appli actif : ton téléphone vérifie régulièrement et te prévient le jour J si tu n'as pas fait ta séance. Le moment exact dépend du téléphone (souvent dans l'heure qui suit)."
    :p==='denied'?"Pour le rappel de l'appli, installe le carnet sur l'écran d'accueil et ouvre-le régulièrement : Chrome n'accorde la vérification en arrière-plan qu'aux applis installées et utilisées."
    :"Ce téléphone ne permet pas à l'appli de se réveiller seule : utilise l'ajout à l'agenda ci-dessus, c'est le plus fiable. Le rappel s'affiche aussi quand tu ouvres l'appli."}</p>`;
}
function vOutils(){
  const hasDemo=Object.values(S.workouts).some(w=>w.demo)||(S.settings.bw||[]).some(x=>x.demo)||Object.values(S.body.journal).some(x=>x.demo)||(S.body.measures||[]).some(x=>x.demo);
  const plan=S.settings.plan||{},a=S.settings.a11y,r=S.settings.remind,st=notifState(),days=Object.keys(plan).sort();
  return`<div class="stack">
  <section class="card stack" id="notifs"><h2>Notifications</h2>
    ${notifStatusHtml()}
    <div class="btn-row">${st==='default'?'<button class="btn primary" data-a="notifon">Activer les notifications</button>':''}${st==='ios-install'||st==='claude'?'<button class="btn primary" data-a="install">Installer l’appli</button>':''}${st==='granted'?'<button class="btn" data-a="notiftest">Tester (dans 5 s)</button>':''}</div>
    <div>${sw('a-bgAudio',a.bgAudio,'Bip même écran verrouillé','Joue une piste silencieuse pendant le repos pour que le bip sonne même téléphone verrouillé. Peut mettre ta musique en pause.')}</div>
  </section>
  <section class="card stack"><h2>Rappels de séance</h2>
    ${days.length?`<p class="small" style="margin:0">Jours prévus : ${days.map(d=>`<b>${DAYS[d]}</b> (${esc((findTpl(plan[d])||{}).name||'?')})`).join(', ')}.</p>`:`<p class="small muted" style="margin:0">Choisis d'abord un programme (écran Séance) ou compose ta semaine type ci-dessous.</p>`}
    <div class="grid2"><label class="field"><span>Heure de la séance</span><input type="time" id="rm-time" value="${esc(r.time||'18:00')}"></label>
      <label class="field"><span>Me prévenir</span><select id="rm-before">${[[0,"à l'heure"],[10,'10 min avant'],[15,'15 min avant'],[30,'30 min avant'],[60,'1 h avant'],[120,'2 h avant']].map(([v,l])=>`<option value="${v}" ${+r.before===v?'selected':''}>${l}</option>`).join('')}</select></label></div>
    <button class="btn primary" data-a="ics" ${days.length?'':'disabled'}>Ajouter les rappels à mon agenda</button>
    <p class="mini" style="margin:0">Le plus fiable : ton agenda (Google Agenda, Calendrier de l’iPhone…) envoie la notification à l’heure, même appli fermée et téléphone en veille. Refais-le si tu changes de programme.</p>
    <div>${sw('rm-on',r.on,"Rappel par l'appli aussi","Notification le jour d'une séance prévue si elle n'est pas encore faite.")}</div>
    ${remindStatus()}
  </section>
  <section class="card stack"><h2>Accessibilité et affichage</h2>
    <div class="field"><span id="sz-l">Taille du texte</span><div class="seg" role="group" aria-labelledby="sz-l">${[['m','Normale'],['l','Grande'],['xl','Très grande']].map(([v,l])=>`<button data-a="a11y" data-k="size" data-v="${v}" aria-pressed="${a.size===v}">${l}</button>`).join('')}</div></div>
    ${inClaude()?'':`<div class="field"><span id="th-l">Thème</span><div class="seg" role="group" aria-labelledby="th-l">${[['auto','Auto'],['light','Clair'],['dark','Sombre']].map(([v,l])=>`<button data-a="a11y" data-k="theme" data-v="${v}" aria-pressed="${a.theme===v}">${l}</button>`).join('')}</div></div>`}
    <div>
      ${sw('a-contrast',a.contrast,'Contraste renforcé','Textes plus foncés et bordures plus épaisses.')}
      ${sw('a-bigTimer',a.bigTimer,'Minuteur en plein écran','Gros chiffres lisibles de loin pendant le repos.')}
      ${sw('a-voice',a.voice,'Annonces vocales','« Plus que 10 secondes », « Repos terminé ».')}
      ${sw('a-sound',a.sound,'Sons')}
      ${sw('a-countdown',a.countdown,'Bips 3, 2, 1','Petit compte à rebours sonore avant la fin.')}
      ${sw('a-vibrate',a.vibrate,'Vibrations')}
      ${sw('a-rpe',a.rpe,'Colonne RPE','Masque-la pour avoir des cases plus grandes.')}
      ${sw('a-anim',a.anim!==false,'Animations des exercices','Démos en mouvement dans les fiches. Coupées si ton téléphone réduit les animations ; le bouton ▶ les lance quand même.')}
    </div></section>
  ${iosTimerCard()}
  <section class="card stack"><h2>Minuteur</h2>
    <div class="timer-grid">${[30,45,60,90,120,180,240,300].map(s=>`<button class="btn" data-a="timer" data-v="${s}">${fmtSec(s)}</button>`).join('')}<button class="btn" data-a="timer" data-v="custom">Autre</button></div>
    <p class="mini" style="margin:0">Pour le cardio, le gainage ou un repos hors séance. Tu es prévenu à la fin comme pour les séries.</p></section>
  ${installCard()}
  <section class="card stack"><h2>Ma semaine type</h2>
    <div class="plan-list">${[1,2,3,4,5,6,7].map(d=>`<label class="plan-row"><span>${DAYS[d]}</span><select id="plan-${d}">${planOptions(plan[d])}</select></label>`).join('')}</div>
    <p class="mini" style="margin:0">La séance du jour s'affiche en grand sur l'écran Séance. Choisis un programme tout fait depuis Séance, ou compose ta semaine ici.</p></section>
  ${deloadTool()}
  <section class="card stack"><h2>Bibliothèque</h2>
    <p class="small" style="margin:0"><b>${LIB.length+(S.settings.custom||[]).length} exercices</b> avec muscles ciblés, technique et pictogramme. Marque tes favoris ★ pour les retrouver en premier. <b>${Object.keys(DEMO).length} exercices animés</b> : touche le nom d'un exercice pour voir la démo.</p>
    <button class="btn" data-a="browse">Parcourir les exercices</button>
    ${inClaude()||!Object.keys(DEMO).length?'':`<button class="btn" data-a="demodl">Garder les animations hors connexion (33 Mo)</button>${typeof VUES==='object'&&VUES?`<button class="btn" data-a="demodl" data-v="vues">Garder aussi les ${VUES.sansGros.length>200?'':'gros plans et les '}vues tournantes (${VUES.mo} Mo)</button>`:''}<p class="muted small">Personnage 3D : d’après Z-Anatomy, atlas d’anatomie 3D libre (<a href="https://www.z-anatomy.com" target="_blank" rel="noopener">z-anatomy.com</a>), basé sur BodyParts3D © The Database Center for Life Science. Modèle adapté et animé ; images sous licence <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.fr" target="_blank" rel="noopener">CC BY-SA 4.0</a>.</p>`}</section>
  <section class="card stack"><h2>Mes exercices</h2>
    ${(S.settings.custom||[]).length?`<div class="pk-list">${S.settings.custom.map(c=>`<div class="pk" style="cursor:default"><span class="pk-l">${pic(c.name,'sm')}<span class="nm">${esc(c.name)} ${isUni(c.name)?'<span class="tag">G/D</span>':''}<span class="mini" style="display:block">${GROUPS[c.g]||''} · ${TYPES[c.t]||''} · ${c.k==='c'?'polyarticulaire':'isolation'}</span></span></span><button class="icon-btn" data-a="cxdel" data-name="${esc(c.name)}" aria-label="Retirer ${esc(c.name)}">✕</button></div>`).join('')}</div>`:'<p class="small muted" style="margin:0">Ajoute ici les exercices qui ne sont pas dans la bibliothèque (machines de ta salle, variantes…). Ils apparaissent ensuite dans la liste pendant tes séances.</p>'}
    <label class="field"><span>Nom</span><input id="cx-new" placeholder="Ex. Presse Hammer de ma salle" autocomplete="off"></label>
    <div class="grid2"><label class="field"><span>Groupe</span><select id="cx-ng">${Object.entries(GROUPS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>
      <label class="field"><span>Mesure</span><select id="cx-nt">${Object.entries(TYPES).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>
      <label class="field"><span>Type</span><select id="cx-nk"><option value="i">Isolation</option><option value="c">Polyarticulaire</option></select></label></div>
    <label class="row" style="align-items:center;gap:8px;font-size:.88rem"><input type="checkbox" id="cx-nu" style="flex:0 0 auto;width:22px;height:22px"> <span>Unilatéral (gauche et droite séparés)</span></label>
    <button class="btn primary" data-a="cxadd">Créer l'exercice</button></section>
  <section class="card stack"><h2>Repos</h2>
    <div class="grid2">
    <label class="field"><span>Polyarticulaires (squat, développé…)</span><select id="set-restC">${[0,60,90,120,150,180,240,300].map(x=>`<option value="${x}" ${x===S.settings.restC?'selected':''}>${x?fmtSec(x)+' min':'Pas de minuteur'}</option>`).join('')}</select></label>
    <label class="field"><span>Isolation (curl, élévations…)</span><select id="set-rest">${[0,45,60,75,90,120,150].map(x=>`<option value="${x}" ${x===S.settings.rest?'selected':''}>${x?fmtSec(x)+' min':'Pas de minuteur'}</option>`).join('')}</select></label></div>
    <p class="mini" style="margin:0">Pour l'hypertrophie, 2 à 3 minutes sur les gros mouvements donnent plus de répétitions, donc plus de muscle. Le minuteur démarre quand tu valides une série ✓.</p></section>
  <section class="card stack"><h2>Calcul du 1RM</h2>
    <div class="row"><label class="field"><span>Charge (kg)</span><input id="rm-kg" inputmode="decimal" value="100"></label><label class="field"><span>Répétitions</span><input id="rm-reps" inputmode="numeric" value="5"></label></div>
    <div id="rm-out" aria-live="polite"></div></section>
  <section class="card stack"><h2>Disques à charger</h2>
    <div class="row"><label class="field"><span>Charge totale (kg)</span><input id="pl-kg" inputmode="decimal" value="102,5"></label>
    <label class="field"><span>Barre</span><select id="pl-bar">${[20,15,10,7].map(x=>`<option value="${x}" ${x===S.settings.bar?'selected':''}>${x} kg</option>`).join('')}</select></label></div>
    <div id="pl-out" aria-live="polite"></div></section>
  <section class="card stack"><h2>Mes données</h2>
    <p class="muted small" style="margin:0">${ui.sync==='cloud'?'Tes données sont enregistrées dans ton compte Claude : tu les retrouves sur tous tes appareils.':'Tes données sont enregistrées sur ce téléphone seulement. '+backupAgo()}</p>
    ${inClaude()?'':'<button class="btn primary" data-a="bk">Sauvegarder maintenant</button>'}
    <div class="btn-row"><button class="btn" data-a="export">Exporter (JSON)</button><button class="btn" data-a="csv">Exporter (CSV)</button></div>
    <div class="btn-row"><button class="btn" data-a="import">Importer un fichier</button><button class="btn" data-a="paste">Coller des données</button></div>
    <div class="btn-row">${hasDemo?'<button class="btn" data-a="cleardemo">Effacer les exemples</button>':'<button class="btn" data-a="demo">Charger des exemples</button>'}<button class="btn danger" data-a="wipe">Tout effacer</button></div></section>
  <p class="mini" style="text-align:center;margin:0">Carnet de Fonte · version 3</p>
  </div>`;
}
function installCard(){
  if(inClaude())return`<section class="card stack"><h2>Version appli</h2><p class="small" style="margin:0">Pour les notifications et les rappels, installe la version appli du carnet sur ton téléphone. Exporte d'abord tes données ici (Mes données, « Exporter »), puis importe-les dans l'appli.</p><p class="small" style="margin:0"><a href="${APP_URL}" target="_blank" rel="noopener">${APP_URL}</a></p></section>`;
  if(isStandalone())return'';
  return`<section class="card stack"><h2>Installer l'appli</h2><p class="small" style="margin:0">Ajoute le carnet à ton écran d'accueil : il s'ouvre en plein écran, marche sans connexion et peut t'envoyer des notifications.</p>
    <div class="btn-row">${installEvt?'<button class="btn primary" data-a="doinstall">Installer</button>':''}<button class="btn" data-a="install">Comment faire</button></div></section>`;
}
function calcRM(){
  const kg=pn($('#rm-kg')?.value),r=pn($('#rm-reps')?.value),o=$('#rm-out');if(!o)return;
  if(!kg||!r||r<1){o.innerHTML='<p class="muted small">Entre une charge et un nombre de répétitions.</p>';return}
  const v=r===1?kg:kg*(1+r/30);
  const repsAt=p=>Math.max(1,Math.round(30*(100/p-1)));
  o.innerHTML=`<div><span class="big-out">${fmtN(v)} kg</span> <span class="muted small">formule d'Epley${r>12?' (peu fiable au-delà de 12 rép.)':''}</span></div>
   <div class="pct">${[95,90,85,80,75,70,65,60].map(p=>`<div><span>${p}%</span>${fmtN(Math.round(v*p/100/2.5)*2.5,1)}<span>×${repsAt(p)}</span></div>`).join('')}</div>`;
}
const PLATES=[[25,'var(--g-pecs)',22,100],[20,'var(--g-dos)',19,100],[15,'var(--g-jambes)',16,100],[10,'var(--g-epaules)',13,100],[5,'var(--plate-white)',10,62],[2.5,'var(--g-pecs)',8,50],[1.25,'var(--plate-steel)',6,42]];
function platesFor(tot,barW){let side=(tot-barW)/2,used=[];for(const p of PLATES){while(side>=p[0]-1e-9){used.push(p);side-=p[0]}}return{used,rem:Math.round(side*2*100)/100}}
function calcPlates(){
  const o=$('#pl-out');if(!o)return;const tot=pn($('#pl-kg')?.value),barW=pn($('#pl-bar')?.value)||20;
  if(!tot||tot<barW){o.innerHTML=`<p class="muted small">La charge doit être au moins égale à la barre (${barW} kg).</p>`;return}
  const{used,rem}=platesFor(tot,barW);
  o.innerHTML=`<div class="plates" aria-hidden="true"><span class="sleeve"></span><span class="collar"></span>${used.map(p=>`<span class="pl" style="background-color:${p[1]};width:${p[2]}px;height:${p[3]}%;${p[0]===5?'color:#333;':''}">${p[2]>=12?fmtN(p[0],2):''}</span>`).join('')}<span class="collar"></span><span class="tail"></span></div>
   <p class="small" style="margin:0"><b>Par côté :</b> ${used.length?used.map(p=>fmtN(p[0],2)).join(' + ')+' kg':'rien, la barre seule'}${rem>0?` <span class="muted">· il manque ${fmtN(rem,2)} kg (pas de disque assez petit)</span>`:''}</p>`;
}

/* ---------- panneaux ---------- */
function renderSheet(){
  const el=$('#sheet'),s=ui.sheet;if(!s||s.type!=='fscan')stopScan();
  if(!s){if(el.innerHTML){sheetOut(el);el.innerHTML='';if(lastFocus&&document.contains(lastFocus))try{lastFocus.focus({preventScroll:true})}catch(e){}lastFocus=null}return}
  const wasOpen=!!el.innerHTML;if(!wasOpen)lastFocus=document.activeElement;
  let body='';
  const head=(t,back)=>`<div class="sheet-h"><h2 id="sh-t">${t}</h2><button class="btn sm ghost" data-a="${back?'back':'close'}">${back?'Retour':'Fermer'}</button></div>`;
  if(NSHEETS[s.type])body=NSHEETS[s.type](s,head);
  else if(s.type==='picker')body=sheetPicker();
  else if(s.type==='workout')body=sheetWorkout(s.id);
  else if(s.type==='exinfo')body=sheetExInfo(s);
  else if(s.type==='confirm')body=`<h2 id="sh-t">${esc(s.title)}</h2><p style="margin:0">${esc(s.text)}</p><div class="btn-row"><button class="btn" data-a="close">Annuler</button><button class="btn primary" data-a="confirmok">${esc(s.ok)}</button></div>`;
  else if(s.type==='summary')body=sheetSummary(s);
  else if(s.type==='tplname')body=head('Enregistrer comme modèle')+`<label class="field"><span>Nom du modèle</span><input id="tpl-name" value="${esc(s.name)}"></label><p class="muted small" style="margin:0">Le modèle garde les exercices et le nombre de séries. Les objectifs de charge sont recalculés à chaque séance.</p><button class="btn primary" data-a="savetpl">Enregistrer</button>`;
  else if(s.type==='json')body=head('Export')+`<p class="muted small" style="margin:0">Copie le texte ci-dessous et garde-le dans une note ou un fichier. Tu pourras le recoller avec « Coller des données ».</p><textarea id="json-out" class="in" rows="8" readonly>${esc(s.text)}</textarea><button class="btn primary" data-a="copyjson">Copier</button>`;
  else if(s.type==='paste')body=head('Coller des données')+`<p class="muted small" style="margin:0">Colle ici un export JSON du Carnet de Fonte (ancienne ou nouvelle version). Les séances déjà présentes ne sont pas dupliquées.</p><textarea id="paste-in" class="in" rows="8" placeholder='{"app":"Carnet de Fonte", …}'></textarea><button class="btn primary" data-a="pasteok">Importer</button>`;
  else if(s.type==='timer')body=head('Minuteur')+`<div class="row"><label class="field"><span>Minutes</span><input id="tm-m" inputmode="numeric" value="1"></label><label class="field"><span>Secondes</span><input id="tm-s" inputmode="numeric" value="30"></label></div><button class="btn primary" data-a="timergo">Démarrer</button>`;
  else if(s.type==='install')body=head("Installer l'appli")+installHelp();
  else if(s.type==='iosguide')body=head("Créer le raccourci « Minuteur »")+sheetIosGuide();
  else if(s.type==='restex'){const cur=(S.settings.restEx||{})[s.name],def=restDef(s.name),i=exInfo(s.name);body=head('Temps de repos')+`<p class="small" style="margin:0"><b>${esc(s.name)}</b> : le minuteur se lance avec ce temps à chaque série validée, à chaque séance.</p>
    <div class="rest-ch">${[45,60,75,90,120,150,180,210,240,300].map(x=>`<button class="btn ${cur===x?'primary':''}" data-a="restset" data-v="${x}" aria-pressed="${cur===x}">${fmtSec(x)}</button>`).join('')}<button class="btn ${cur===0?'primary':''}" data-a="restset" data-v="0" aria-pressed="${cur===0}">Sans repos</button></div>
    <button class="btn ${cur==null?'primary':''}" data-a="restset" data-v="def" aria-pressed="${cur==null}">Par défaut : ${def?fmtSec(def):'sans repos'} (${i.g==='mobilite'?'mobilité':i.k==='c'?'polyarticulaire':'isolation'})</button>
    <p class="mini" style="margin:0">Repères : 2 à 3 min sur les gros exercices lourds (squat, développé, rowing), 1 à 1 min 30 sur l'isolation. Les temps par défaut se règlent dans Outils.</p>`}
  else if(s.type==='rr'){const r=repRange(s.name)||[8,12];body=head('Fourchette de répétitions')+`<p class="small" style="margin:0"><b>${esc(s.name)}</b> : quand toutes tes séries atteignent le haut de la fourchette, le carnet te propose d'augmenter la charge.</p>
    <div class="row"><label class="field"><span>Minimum</span><input id="rr-lo" inputmode="numeric" value="${r[0]}"></label><label class="field"><span>Maximum</span><input id="rr-hi" inputmode="numeric" value="${r[1]}"></label></div>
    <div class="btn-row">${[[5,8],[6,10],[8,12],[10,15],[12,20]].map(([a,bb])=>`<button class="btn sm" data-a="rrpreset" data-v="${a}-${bb}">${a}–${bb}</button>`).join('')}</div>
    <p class="mini" style="margin:0">Force et masse : 5–8 · Polyarticulaires : 6–10 · Hypertrophie classique : 8–12 · Isolation : 10–15 ou 12–20.</p><button class="btn primary" data-a="rrsave">Enregistrer</button>`}
  else if(s.type==='photo'){const ph=(S.body.photos||[]).find(x=>x.id===s.id);body=head(ph?esc(fmtD(ph.date,{weekday:'long',day:'numeric',month:'long',year:'numeric'})):'Photo')+(ph?`<img class="big-ph" src="${esc(phSrc(ph))}" alt="Photo de progression du ${esc(fmtDs(ph.date))}"><button class="btn danger" data-a="phdel" data-id="${esc(ph.id)}">Supprimer la photo</button>`:'')}
  else if(s.type==='compare'){const ps=(S.body.photos||[]).slice().sort((a,b)=>a.date<b.date?-1:1),a=ps[0],z=ps[ps.length-1];body=head('Avant / après')+`<div class="cmp"><figure><img src="${esc(phSrc(a))}" alt="Première photo"><figcaption>${esc(fmtDs(a.date))}</figcaption></figure><figure><img src="${esc(phSrc(z))}" alt="Dernière photo"><figcaption>${esc(fmtDs(z.date))} · ${daysBetween(a.date,z.date)} jours plus tard</figcaption></figure></div>`}
  el.innerHTML=`<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sh-t"><div class="bd" data-a="close"></div><div class="pn" tabindex="-1">${body}</div></div>`;
  tourInit();
  if(!wasOpen||s._focus!==false){const f=el.querySelector('#sh-t')||el.querySelector('.pn');if(f){f.setAttribute('tabindex','-1');try{f.focus({preventScroll:true})}catch(e){}}}
}
function installHelp(){
  const ios=isIOS();
  return`${installEvt?'<button class="btn primary" data-a="doinstall">Installer maintenant</button>':''}
  <div class="stack" style="gap:10px"><h3>${ios?'Sur iPhone ou iPad (Safari)':'Sur Android (Chrome)'}</h3>
  ${ios?`<ol class="steps"><li>Ouvre ce lien dans <b>Safari</b> : <span class="num" style="word-break:break-all">${APP_URL}</span></li><li>Touche le bouton <b>Partager</b> (carré avec une flèche vers le haut).</li><li>Choisis <b>« Sur l'écran d'accueil »</b>, puis <b>Ajouter</b>.</li><li>Ouvre le carnet depuis son icône, puis Outils, <b>« Activer les notifications »</b>.</li></ol><p class="mini" style="margin:0">Il faut iOS 16.4 ou plus récent pour les notifications.</p>`
  :`<ol class="steps"><li>Ouvre ce lien dans <b>Chrome</b> : <span class="num" style="word-break:break-all">${APP_URL}</span></li><li>Touche le menu <b>⋮</b> en haut à droite.</li><li>Choisis <b>« Installer l'application »</b> (ou « Ajouter à l'écran d'accueil »).</li><li>Ouvre le carnet depuis son icône, puis Outils, <b>« Activer les notifications »</b>.</li></ol>`}
  <h3>${ios?'Sur Android (Chrome)':'Sur iPhone (Safari)'}</h3><p class="small muted" style="margin:0">${ios?"Menu ⋮, puis « Installer l'application ».":"Bouton Partager, puis « Sur l'écran d'accueil »."}</p>
  <h3>Récupérer tes anciennes séances</h3><p class="small muted" style="margin:0">Dans l'ancienne version (dans Claude) : Outils, « Exporter (JSON) », copie le texte. Ici : Outils, « Coller des données ».</p></div>`;
}
function pickList(){
  const s=ui.sheet,qq=norm(s.q||'');
  const list=allEx().filter(e=>(!s.g||(s.g==='fav'?isFav(e.name):e.g===s.g))&&(!s.m||musclesOf(e.name).some(([m,w])=>m===s.m&&w>=1))&&(!s.e||equipOf(e.name)===s.e)&&(!qq||qq.split(/\s+/).filter(Boolean).every(w=>norm(e.name+' '+(EQUIP[equipOf(e.name)]||'')+' '+(ALIAS[e.name]||'')+' '+GROUPS[e.g]+' '+anatOf(e.name)[0]).includes(w))));
  const inSess=new Set((S.active?.exercises||[]).map(e=>e.name));
  let head='';
  if(!qq&&!s.g&&!s.e&&!s.m){const fav=(S.settings.fav||[]).filter(n=>allEx().some(e=>e.name===n)),rec=recentEx().filter(n=>!fav.includes(n)).slice(0,6);
    if(fav.length)head+=`<div class="eyebrow" style="padding:6px 0">★ Favoris</div>`+fav.map(nm=>pkItem(exInfo(nm),inSess)).join('');
    if(rec.length)head+=`<div class="eyebrow" style="padding:12px 0 6px">Récents</div>`+rec.map(nm=>pkItem(exInfo(nm),inSess)).join('');
    if(head)head+=`<div class="eyebrow" style="padding:12px 0 6px">Tous les exercices (${list.length})</div>`}
  else head=`<div class="eyebrow" style="padding:6px 0" aria-live="polite">${list.length} exercice${list.length>1?'s':''}</div>`;
  return head+(list.map(e=>pkItem(e,inSess)).join('')||`<p class="muted small">Aucun exercice trouvé. Crée-le ci-dessous.</p>`);
}
function pkItem(e,inSess){const br=ui.sheet.browse||ui.sheet.swap!=null,on=!br&&(ui.sheet.sel||[]).includes(e.name);
  return`<div class="pk-row"><button class="pk" data-a="pktoggle" data-name="${esc(e.name)}" ${br?'':`aria-pressed="${on}"`}><span class="pk-l">${pic(e.name,'sm')}<span class="nm">${isFav(e.name)?'<span aria-label="favori">★</span> ':''}${esc(e.name)} ${isUni(e.name)&&e.t!=='c'&&e.g!=='mobilite'?'<span class="tag">G/D</span>':''} ${inSess.has(e.name)?'<span class="tag">déjà ajouté</span>':''}<span class="mini" style="display:block;font-weight:500">${[EQUIP[equipOf(e.name)],anatOf(e.name)[0]].filter(Boolean).map(esc).join(' · ')}</span></span></span><span class="rt"><span class="chip" style="--gc:var(--g-${e.g})">${GROUPS[e.g]}</span>${br?'':`<span class="ck" aria-hidden="true"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg></span>`}</span></button>${ui.sheet.browse?'':`<button class="icon-btn pk-i" data-a="exinfo" data-name="${esc(e.name)}" aria-label="Fiche de ${esc(e.name)}">i</button>`}</div>`}
function pkFoot(){if(ui.sheet.browse||ui.sheet.swap!=null)return'';const n=(ui.sheet.sel||[]).length;return`<button class="btn primary block" data-a="pkadd" ${n?'':'disabled'}>${n?`Ajouter ${n} exercice${n>1?'s':''}`:'Touche un ou plusieurs exercices'}</button>`}
function pkEq(){const ee=ui.sheet.e||'';return`<button data-a="pke" data-e="" aria-pressed="${!ee}">Tout équipement</button>`+Object.entries(EQUIP).map(([k,v])=>`<button data-a="pke" data-e="${k}" aria-pressed="${ee===k}">${v}</button>`).join('')}
function pkChips(){const gg=ui.sheet.g||'';return`<button data-a="pkg" data-g="" aria-pressed="${!gg}">Tous</button><button data-a="pkg" data-g="fav" aria-pressed="${gg==='fav'}">★ Favoris</button>`+Object.entries(GROUPS).map(([k,v])=>`<button data-a="pkg" data-g="${k}" aria-pressed="${gg===k}" style="--gc:var(--g-${k})"><i></i>${v}</button>`).join('')}
function sheetPicker(){
  const s=ui.sheet;
  return`<div class="sheet-h"><h2 id="sh-t">${s.swap!=null?'Remplacer par…':s.m?esc(MUSCLES[s.m][0]):s.browse?'Bibliothèque':'Ajouter un exercice'}</h2><button class="btn sm ghost" data-a="${s.prev?'back':'close'}">${s.prev?'Retour':'Fermer'}</button></div>
   <input id="pk-q" class="in" type="search" placeholder="Rechercher : squat, pecs, élastique, curl…" value="${esc(s.q||'')}" autocomplete="off" aria-label="Rechercher un exercice">
   <div class="chips" id="pk-g" role="group" aria-label="Groupe musculaire">${pkChips()}</div>
   <div class="chips" id="pk-e" role="group" aria-label="Équipement">${pkEq()}</div>
   <div class="pk-list" id="pk-list">${pickList()}</div>
   ${s.browse||s.swap!=null?'':`<details class="custom"><summary>Créer un exercice personnalisé</summary><div>
     <label class="field"><span>Nom</span><input id="pk-new" placeholder="Ex. Presse Hammer de ma salle"></label>
     <div class="row"><label class="field"><span>Groupe</span><select id="pk-ng">${Object.entries(GROUPS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>
     <label class="field"><span>Mesure</span><select id="pk-nt">${Object.entries(TYPES).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>
     <label class="field"><span>Type</span><select id="pk-nk"><option value="i">Isolation</option><option value="c">Polyarticulaire</option></select></label></div>
     <label class="row" style="align-items:center;gap:8px;font-size:.88rem"><input type="checkbox" id="pk-nu" style="flex:0 0 auto;width:22px;height:22px"> <span>Unilatéral (gauche et droite séparés)</span></label>
     <button class="btn primary" data-a="mkex">Créer et ajouter</button></div></details>
   <div class="pk-foot" id="pk-foot">${pkFoot()}</div>`}`;
}
function sheetExInfo(s){
  const name=s.name,i=exInfo(name),[pr,sec,why]=anatOf(name),rr=repRange(name),h=exHistory(name),last=h.slice(-3).reverse(),rs=restFor(name);
  const best=i.t==='w'?Math.max(0,...h.map(x=>x.e1)):0,maxKg=Math.max(0,...h.map(x=>x.max));
  const swp=s.prev&&(s.prev.type==='swap'||s.prev.swap!=null),inPick=!swp&&s.prev&&s.prev.type==='picker'&&!s.prev.browse,sel=inPick&&(s.prev.sel||[]).includes(name);
  return`<div class="sheet-h"><div class="ex-id">${demoOf(name)?'':pic(name,'lg')}<div><span class="chip" style="--gc:var(--g-${i.g})">${GROUPS[i.g]}</span><h2 id="sh-t" style="font-size:1.4rem">${esc(name)}</h2></div></div><button class="btn sm ghost" data-a="${s.prev?'back':'close'}">${s.prev?'Retour':'Fermer'}</button></div>
  ${demoWrap(name)}
  <dl class="info-k">
    ${pr?`<dt>Cible</dt><dd><b>${esc(pr)}</b></dd>`:''}${sec&&sec!=='—'?`<dt>Aussi</dt><dd>${esc(sec)}</dd>`:''}
    <dt>Matériel</dt><dd>${esc(EQUIP[equipOf(name)]||'—')}</dd>
    <dt>Type</dt><dd>${i.g==='mobilite'?'Mobilité, étirement':i.t==='c'?'Cardio':i.k==='c'?'Polyarticulaire (plusieurs articulations)':'Isolation (un seul muscle)'} · ${TYPES[i.t]}</dd>
    ${rr?`<dt>Répétitions</dt><dd>${rr[0]} à ${rr[1]} par série</dd>`:''}
    ${rs?`<dt>Repos</dt><dd>${fmtSec(rs)} min</dd>`:''}
  </dl>
  ${why?`<p class="small" style="margin:0"><b>Pourquoi :</b> ${esc(why)}</p>`:''}
  ${i.tip?`<p class="tip" style="margin:0;--gc:var(--g-${i.g})"><b>Technique :</b> ${esc(i.tip)}</p>`:''}
  ${h.length?`<div class="stack" style="gap:6px"><h3>Mes dernières séances</h3>${last.map(x=>`<div class="small"><b>${esc(fmtDs(x.date))}</b> · <span class="num">${x.sets.map(st=>setLabel(st,i.t)).join(' · ')}</span></div>`).join('')}
    ${best?`<p class="mini" style="margin:0">Record : ${fmtN(maxKg,2)} kg · 1RM estimé ${fmtN(best)} kg · ${h.length} séance${h.length>1?'s':''}</p>`:''}</div>`:'<p class="mini" style="margin:0">Pas encore fait. Commence léger pour apprendre le mouvement.</p>'}
  <div class="btn-row"><button class="btn" data-a="fav" data-name="${esc(name)}" aria-pressed="${isFav(name)}">${isFav(name)?'★ Retirer des favoris':'☆ Ajouter aux favoris'}</button>
   ${swp?`<button class="btn primary" data-a="swfrom" data-name="${esc(name)}">Prendre celui-ci</button>`:inPick?`<button class="btn primary" data-a="infosel" data-name="${esc(name)}">${sel?'Désélectionner':'Sélectionner'}</button>`:`<button class="btn primary" data-a="addex" data-name="${esc(name)}">${S.active?'Ajouter à la séance':'Démarrer avec cet exercice'}</button>`}
   ${h.length>=2?`<button class="btn" data-a="progof" data-name="${esc(name)}">Voir la courbe</button>`:''}</div>`;
}
function sheetWorkout(id){
  const w=S.workouts[id];if(!w)return`<p id="sh-t">Séance introuvable.</p><button class="btn" data-a="close">Fermer</button>`;
  const s=wStats(w);
  return`<div class="sheet-h"><div><div class="eyebrow">${esc(fmtD(w.date,{weekday:'long',day:'numeric',month:'long',year:'numeric'}))}</div><h2 id="sh-t" style="font-size:1.6rem">${esc(w.name||'Séance')}</h2></div><button class="btn sm ghost" data-a="close">Fermer</button></div>
   <div class="stats"><div class="stat"><b>${s.sets}</b><span>Séries</span></div><div class="stat"><b>${kgFmt(s.vol)}</b><span>Tonnage</span></div><div class="stat"><b>${w.durationMin?w.durationMin+' min':'–'}</b><span>Durée</span></div>${w.feel?`<div class="stat"><b>${w.feel}/5</b><span>Énergie</span></div>`:''}</div>
   ${w.notes?`<p class="small" style="margin:0;white-space:pre-wrap">${esc(w.notes)}</p>`:''}
   ${(()=>{const fl=ssFlags(w.exercises);return(w.exercises||[]).map((ex,k)=>{const i=exInfo(ex.name);return`<div class="dt-ex"><div class="ex-id">${pic(ex.name,'sm')}<div><span class="chip" style="--gc:var(--g-${i.g})">${GROUPS[i.g]}${ex.uni?' · G/D':''}${fl[k]?' · Superset':''}</span><strong>${esc(ex.name)}</strong></div></div><div class="dt-sets">${(ex.sets||[]).reduce((g,st)=>{if(st.drop&&g.length&&!st.warm)g[g.length-1].push(st);else g.push([st]);return g},[]).map(gr=>`<span class="${gr[0].warm?'w':''}">${gr[0].warm?'É ':''}${setsLabel(gr,i.t)}${gr[0].rpe?' @'+fmtN(gr[0].rpe):''}</span>`).join('')}</div>${ex.note?`<span class="muted small">${esc(ex.note)}</span>`:''}</div>`}).join('')})()}
   <div class="btn-row"><button class="btn" data-a="editw" data-id="${esc(id)}">Modifier</button><button class="btn" data-a="repeat" data-id="${esc(id)}">Refaire</button><button class="btn" data-a="tplfrom" data-id="${esc(id)}">Modèle</button><button class="btn danger" data-a="delw" data-id="${esc(id)}">Supprimer</button></div>`;
}
function sheetSummary(s){
  const w=S.workouts[s.id];if(!w)return'';const st=wStats(w);
  const prev=wList().find(x=>x.id!==s.id&&x.name===w.name&&x.date<=w.date);const pv=prev?wStats(prev).vol:0;const dv=pv?(st.vol-pv)/pv*100:null;
  return`${art(s.prs.length?'record':'haltere','sum-art')}<div class="eyebrow">Séance enregistrée</div><h2 id="sh-t" style="font-size:1.8rem">${esc(w.name||'Séance')}</h2>
   <div class="sum-big"><div class="stat"><b>${w.durationMin||0} min</b><span>Durée</span></div><div class="stat"><b>${st.sets}</b><span>Séries</span></div><div class="stat"><b>${fmtN(st.vol/1000,2)} t</b><span>Tonnage</span></div></div>
   ${dv!=null?`<p class="small" style="margin:0">Tonnage <b style="color:${dv>=0?'var(--ok)':'var(--accent)'}">${dv>=0?'+':''}${fmtN(dv,1)} %</b> par rapport à ta dernière séance « ${esc(w.name)} » (${esc(fmtDs(prev.date))}).</p>`:''}
   ${s.prs.length?`<div class="stack" style="gap:6px"><h3>Nouveaux records</h3>${s.prs.map(p=>`<div class="small"><span class="tag pr">PR</span> <b>${esc(p.name)}</b> · 1RM est. ${fmtN(p.v)} kg <span class="muted">(avant ${fmtN(p.prev)} kg)</span></div>`).join('')}</div>`:'<p class="muted small" style="margin:0">Pas de nouveau record cette fois. Ce qui compte, c’est d’ajouter une répétition ou un peu de charge chaque semaine.</p>'}
   <p class="small" style="margin:0"><b>Maintenant :</b> ${targets()?`${targets().prot} g de protéines sur la journée, dont 30 à 40 g dans les 2 heures.`:'30 à 40 g de protéines dans les 2 heures, et une bonne nuit.'}</p>
   ${backupDue()?`<p class="small" style="margin:0">${backupAgo()} <button class="btn sm" data-a="bk">Sauvegarder</button></p>`:''}<div class="btn-row"><button class="btn" data-a="tplfrom" data-id="${esc(s.id)}">Enregistrer comme modèle</button><button class="btn primary" data-a="close">Fermer</button></div>`;
}
function askConfirm(title,text,ok,fn){confirmFn=fn;ui.sheet={type:'confirm',title,text,ok};renderSheet()}

/* ---------- semaine légère : moins de charge et de séries quand plusieurs exercices plafonnent ---------- */
const DL_KG=.85;
const deloadOn=d=>{const x=S.settings.deload||{},t=d||today();return!!(x.from&&x.to&&t>=x.from&&t<=x.to)};
const deloadSoon=()=>{const x=S.settings.deload||{};return x.from&&x.from>today()?x.from:null};
const nSets=n=>deloadOn()?Math.max(1,Math.ceil(n*.65)):n;
function lastDl(){let d=null;for(const id in S.workouts){const w=S.workouts[id];if(w.dl&&(!d||w.date>d))d=w.date}const x=S.settings.deload||{};if(x.to&&x.to<today()&&(!d||x.to>d))d=x.to;return d}
function lightKg(name,kg){const i=exInfo(name),st=/haltère/i.test(name)?2:(i.inc||2.5);let v=Math.round(kg*DL_KG/st)*st;if(v>=kg)v=kg-st;return v>0?Math.round(v*100)/100:kg}
function deloadAdvice(){
  const x=S.settings.deload||{},t=today();if(deloadOn()||deloadSoon()||(x.snooze&&x.snooze>t))return null;
  const ws=wList().filter(w=>!w.demo);if(ws.length<8)return null;const ld=lastDl();if(ld&&daysBetween(ld,t)<28)return null;
  const names=[...new Set(ws.filter(w=>w.date>=addDays(t,-21)).flatMap(w=>(w.exercises||[]).map(e=>e.name)))].filter(n=>exInfo(n).t==='w'),stall=names.filter(n=>{const s=suggest(n);return s&&s.stall});
  const f=ws.slice(0,4).map(w=>w.feel).filter(Boolean),feel=f.length>=2?sum(f)/f.length:null,weeks=Math.min(weeksStreak(ws),ld?Math.floor(daysBetween(ld,t)/7):99);
  if(stall.length>=3)return{stall,why:`${stall.length} exercices ne progressent plus depuis 3 séances`};
  if(stall.length>=2&&feel!=null&&feel<=2.5)return{stall,why:`${stall.length} exercices plafonnent et ton énergie est basse (${fmtN(feel,1)}/5)`};
  if(stall.length>=1&&weeks>=8)return{stall,why:`${weeks} semaines d'affilée sans pause, et ${stall[0]} plafonne`};
  return null}
function lightList(names,n){const out=[];for(const nm of names){if(exInfo(nm).t!=='w')continue;const h=exHistory(nm).filter(y=>!y.dl),l=h[h.length-1];if(!l||!l.max)continue;out.push([nm,l.max,lightKg(nm,l.max)]);if(out.length>=n)break}return out}
function lightTable(l){return l.length?`<div class="dl-l">${l.map(([n,a,b])=>`<div><span>${esc(n)}</span><b>${fmtN(a,2)} → ${fmtN(b,2)} kg</b></div>`).join('')}</div>`:''}
function deloadCard(){
  const x=S.settings.deload||{};
  if(deloadOn())return`<section class="card hint dl-on"><b>Semaine légère en cours</b><p>Jusqu'au ${esc(fmtD(x.to,{weekday:'long',day:'numeric',month:'long'}))}. Charges à −15 % et environ un tiers de séries en moins : tout est déjà réglé dans tes objectifs.</p><div class="btn-row"><button class="btn sm ghost" data-a="dlstop">Arrêter maintenant</button></div></section>`;
  const so=deloadSoon();if(so)return`<section class="card hint dl-on"><b>Semaine légère prévue</b><p>Elle commence ${esc(fmtD(so,{weekday:'long',day:'numeric',month:'long'}))}. D'ici là, rien ne change.</p><div class="btn-row"><button class="btn sm ghost" data-a="dlstop">Annuler</button></div></section>`;
  const ad=deloadAdvice();if(!ad)return'';
  return`<section class="card hint"><b>Une semaine légère te ferait du bien</b><p>${esc(ad.why)}. Souvent, c'est de la fatigue accumulée : une semaine plus facile, puis tu reprends tes charges et tu recommences à monter.</p>${lightTable(lightList([...ad.stall,...recentEx().filter(n=>!ad.stall.includes(n))],4))}
    <div class="btn-row"><button class="btn sm primary" data-a="dlgo" data-v="now">Commencer aujourd'hui</button><button class="btn sm" data-a="dlgo" data-v="mon">Dès lundi</button><button class="btn sm ghost" data-a="dlno">Pas maintenant</button></div></section>`}
function deloadTool(){const on=deloadOn()||deloadSoon();
  return`<section class="card stack"><h2>Semaine légère</h2><p class="small" style="margin:0">Sept jours à −15 % de charge et environ un tiers de séries en moins, pour récupérer sans perdre tes acquis. L'appli te la propose quand plusieurs exercices plafonnent, mais tu peux la lancer quand tu veux (fatigue, retour de maladie…). Ces séances ne comptent pas dans le calcul de tes prochains objectifs.</p>
    <div class="btn-row">${on?`<button class="btn" data-a="dlstop">${deloadOn()?'Arrêter la semaine légère':'Annuler la semaine légère prévue'}</button>`:`<button class="btn" data-a="dlgo" data-v="now">Commencer aujourd'hui</button><button class="btn" data-a="dlgo" data-v="mon">Dès lundi</button>`}</div></section>`}

/* ---------- carte des muscles : personnage 3D coloré selon la semaine ou la récupération ---------- */
const CM_SEM={0:['#8FA3B5','pas travaillé'],1:['#F6B07C','un peu'],2:['#E8483C','assez'],3:['#A3172A','beaucoup']};
const CM_REC={0:['#7CCB96','prêt'],1:['#F4C04E','presque prêt'],2:['#E8483C','encore fatigué']};
const cmGrid=(()=>{const c={};return v=>{if(c[v]===undefined){c[v]=typeof CARTE==='object'?CARTE.g[v].replace(/(\d*)([a-z.])/g,(_,n,k)=>k.repeat(+n||1)):''}return c[v]}})();
/* récupération : de 24 h (une ou deux séries) à 72 h (12 séries et plus), un peu plus court pour les petits muscles */
function recovery(){
  const r={},now=Date.now(),from=addDays(today(),-5);Object.keys(MUSCLES).forEach(m=>{r[m]={left:0,n:0}});
  wList().forEach(w=>{if(w.date<from)return;const end=w.endedAt&&dstr(new Date(w.endedAt))===w.date?w.endedAt:parseD(w.date).getTime()+18*36e5,v={};
    (w.exercises||[]).forEach(ex=>{const t=exInfo(ex.name).t,n=(ex.sets||[]).filter(s=>!s.warm&&!s.drop&&performed(s,t)).length;musclesOf(ex.name).forEach(([m,wt])=>{if(r[m])v[m]=(v[m]||0)+n*wt})});
    for(const m in v){if(v[m]<1)continue;let need=Math.min(72,20+v[m]*4.4);if(['avbras','mollets','abdos'].includes(m))need*=.75;if(w.dl)need*=.7;const left=(end+need*36e5-now)/36e5;if(left>r[m].left)r[m]={left,n:v[m]}}});
  return r}
function cmData(){
  const m0=dstr(monday(new Date())),v=muscleVol(m0,addDays(m0,7),true),rec=recovery(),o={};
  Object.entries(MUSCLES).forEach(([m,[lab,g,[lo,hi]]])=>{const n=v[m]||0,l=rec[m].left;o[m]={lab,g,lo,hi,n,d:v.direct[m]||0,left:l,sem:n<=0?0:n<lo?1:n>hi?3:2,rec:l<=0?0:l<=20?1:2}});return o}
function carteIn(){
  const c=ui.cm||(ui.cm={mode:'sem',m:null}),D=cmData(),rec=c.mode==='rec',P=rec?CM_REC:CM_SEM,lvl=m=>D[m][c.mode],lt=lastTrained();
  const view=(v,t)=>`<div class="cm" data-v="${v}" role="img" aria-label="${t} : ${CARTE.v[v].map(m=>D[m].lab+' '+P[lvl(m)][1]).join(', ')}"><img src="carte/${v}.webp" alt="" width="480" height="960" decoding="async" draggable="false">${CARTE.v[v].map(m=>{const l=lvl(m),on=c.m===m;return!on&&!rec&&!l?'':`<i class="${c.m?(on?'on':'off'):''}" style="background:${P[l][0]};-webkit-mask-image:url(carte/${v}-${m}.webp);mask-image:url(carte/${v}-${m}.webp)"></i>`}).join('')}<span>${t}</span></div>`;
  const late=Object.keys(D).filter(m=>D[m].sem===0),s=c.m&&D[c.m],h=s?Math.ceil(s.left):0,ago=c.m&&lt[c.m]?daysBetween(lt[c.m],today()):null;
  const tired=Object.keys(D).filter(m=>D[m].rec===2);
  return`<div class="section-h" style="margin:0"><h2>Tes muscles</h2><span class="muted small">${rec?'récupération':'cette semaine'}</span></div>
    <div class="seg" role="group" aria-label="Ce que montre la carte"><button data-a="cmmode" data-v="sem" aria-pressed="${!rec}">Travaillés</button><button data-a="cmmode" data-v="rec" aria-pressed="${rec}">Récupération</button></div>
    <div class="cms">${view('f','Face')}${view('d','Dos')}</div>
    <div class="cm-leg">${Object.values(P).map(([k,t])=>`<span><i style="background:${k}"></i>${t}</span>`).join('')}</div>
    <div class="chips" role="group" aria-label="Choisir un muscle">${Object.keys(D).map(m=>`<button data-a="cmsel" data-m="${m}" aria-pressed="${c.m===m}" style="--gc:${P[lvl(m)][0]}"><i></i>${D[m].lab}</button>`).join('')}</div>
    <div class="cm-d" aria-live="polite">${s?`<h3>${s.lab}</h3><p><b>${fmtN(s.n)} série${s.n>=2?'s':''}</b> cette semaine${s.n>s.d?`, dont ${fmtN(s.n-s.d)} en aide sur d'autres exercices`:''} (objectif ${s.lo} à ${s.hi}). ${ago==null?'Jamais travaillé.':`Dernière fois ${ago===0?"aujourd'hui":ago===1?'hier':`il y a ${ago} jours`}.`} ${s.left<=0?'Prêt à retravailler.':`Laisse-lui encore ${h<=24?`environ ${h} h`:`${fmtN(Math.round(h/12)/2)} jour${h>=42?'s':''}`}.`}</p><button class="btn sm" data-a="cmex" data-m="${c.m}">Voir les exercices</button>`
      :rec?`<p>${tired.length?`<b>À laisser au repos :</b> ${tired.map(m=>D[m].lab).join(', ')}.`:'Tous tes muscles ont récupéré ou presque.'} C'est une estimation d'après tes séries : si tu as encore des courbatures, fie-toi à elles.</p>`
      :`<p>${late.length?`<b>Pas encore cette semaine :</b> ${late.map(m=>D[m].lab).join(', ')}.`:'Tous tes muscles ont travaillé cette semaine.'} Touche un muscle pour le détail.</p>`}</div>`}
function carteCard(){return typeof CARTE==='object'?`<section class="card stack" id="carte">${carteIn()}</section>`:''}
function carteUpd(focus){const el=$('#carte');if(!el)return;const sc=el.querySelector('.chips').scrollLeft;el.innerHTML=carteIn();const ch=el.querySelector('.chips');ch.scrollLeft=sc;if(focus){const f=el.querySelector(focus);if(f)try{f.focus({preventScroll:true})}catch(e){}}
  const on=ch.querySelector('[aria-pressed="true"]');if(on){const x=on.offsetLeft-ch.offsetLeft;if(x<ch.scrollLeft||x+on.offsetWidth>ch.scrollLeft+ch.clientWidth)ch.scrollLeft=x-20}}

/* ---------- remplacer un exercice pendant la séance ---------- */
const swWords=n=>new Set(norm(anatOf(n)[0]||'').split(/[^a-z]+/).filter(w=>w.length>3&&!['grand','petit','moyen','muscle','faisceau','milieu'].includes(w)));
function similar(name){
  const a=Object.fromEntries(musclesOf(name)),i=exInfo(name),wa=swWords(name),na=Math.hypot(...Object.values(a))||1,inS=new Set((S.active?.exercises||[]).map(e=>e.name)),rec=new Set(recentEx());
  return allEx().filter(e=>e.name!==name&&!inS.has(e.name)&&(i.t==='c'||i.g==='mobilite'?e.g===i.g:e.g!=='cardio'&&e.g!=='mobilite')).map(e=>{
    const b=musclesOf(e.name),j=exInfo(e.name);let d=0,nb=0;b.forEach(([m,w])=>{d+=(a[m]||0)*w;nb+=w*w});let s=nb?d/(na*Math.sqrt(nb)):(e.g===i.g?.5:0);
    const wb=swWords(e.name);let c=0;wa.forEach(w=>{if(wb.has(w))c++});if(wa.size)s+=.35*c/Math.max(wa.size,wb.size);if(j.k===i.k)s+=.12;if(j.t===i.t)s+=.06;if(e.g===i.g)s+=.08;if(rec.has(e.name))s+=.07;if(isFav(e.name))s+=.05;return[e,s]}).filter(x=>x[1]>.75).sort((x,y)=>y[1]-x[1]).map(x=>x[0])}
function swList(){const s=ui.sheet,l=similar(s.name).filter(e=>!s.e||equipOf(e.name)===s.e).slice(0,12);
  return l.map(e=>{const h=exHistory(e.name),x=h[h.length-1],i=exInfo(e.name);
    return`<div class="pk-row"><button class="pk" data-a="swdo" data-name="${esc(e.name)}"><span class="pk-l">${pic(e.name,'sm')}<span class="nm">${isFav(e.name)?'<span aria-label="favori">★</span> ':''}${esc(e.name)}<span class="mini" style="display:block;font-weight:500">${[EQUIP[equipOf(e.name)],anatOf(e.name)[0]].filter(Boolean).map(esc).join(' · ')}</span><span class="mini sw-l">${x?`Dernière fois : <b>${setsLabel(x.sets.slice(0,3),i.t)}</b>`:'Jamais fait'}</span></span></span></button><button class="icon-btn pk-i" data-a="exinfo" data-name="${esc(e.name)}" aria-label="Fiche de ${esc(e.name)}">i</button></div>`}).join('')||'<p class="muted small">Rien de proche avec ce matériel. Essaie un autre matériel ou cherche dans toute la liste.</p>'}
function swEq(){const s=ui.sheet,av=new Set(similar(s.name).map(e=>equipOf(e.name)));return`<button data-a="sweq" data-e="" aria-pressed="${!s.e}">Tout matériel</button>`+Object.entries(EQUIP).filter(([k])=>av.has(k)).map(([k,v])=>`<button data-a="sweq" data-e="${k}" aria-pressed="${s.e===k}">${v}</button>`).join('')}
function sheetSwap(s,head){return head('Remplacer')+`<p class="small" style="margin:0"><b>${esc(s.name)}</b> n'est pas libre ? Voici ce qui travaille le plus le même muscle. Les séries déjà validées sont gardées.</p>
  <div class="chips" id="sw-e" role="group" aria-label="Matériel disponible">${swEq()}</div><div class="pk-list" id="sw-l">${swList()}</div><button class="btn" data-a="swall">Chercher dans toute la liste</button>`}
function doSwap(i,name){
  const a=S.active;if(!a||!a.exercises[i])return;syncFromScreen();const before=clone(a.exercises),ex=a.exercises[i],t=exInfo(ex.name).t;
  const kept=ex.sets.filter(s=>s.done&&performed(s,t)),work=ex.sets.filter(s=>!s.warm&&!s.drop).length,did=kept.filter(s=>!s.warm&&!s.drop).length;
  const nx={name,note:'',sets:Array.from({length:Math.max(1,work-did)},blankSet)};
  if(kept.length){const u=unitOf(i);ex.sets=kept;a.exercises.splice((u.ss?u.e:i)+1,0,nx)}else{if(ex.ss)nx.ss=ex.ss;a.exercises[i]=nx}
  ui.sheet=null;touchActive();render();const c=document.querySelector(`[data-ei="${a.exercises.indexOf(nx)}"]`);if(c)c.scrollIntoView({block:'start'});
  toast(`${ex.name} remplacé par ${name}.`,()=>{if(S.active!==a)return;a.exercises=before;touchActive();render()})}

/* ---------- sauvegarde ---------- */
const BK=()=>S.settings.backup||(S.settings.backup={last:0,snooze:0});
function backupDue(){if(inClaude()||ui.sync==='cloud')return false;const b=BK(),now=Date.now(),ws=wList().filter(w=>!w.demo);if(b.snooze>now||ws.length<3)return false;return!b.last||(now-b.last>=7*864e5-36e5&&ws.some(w=>(w.endedAt||0)>b.last))}
function backupAgo(){const l=BK().last;if(!l)return'Aucune sauvegarde pour le moment.';const d=daysBetween(dstr(new Date(l)),today());return`Dernière sauvegarde ${d<=0?"aujourd'hui":d===1?'hier':`il y a ${d} jours`}.`}
function backupCard(){if(!backupDue())return'';const n=wList().filter(w=>!w.demo&&(w.endedAt||0)>BK().last).length;
  return`<section class="card hint"><b>${BK().last?'C’est le moment de sauvegarder':'Mets tes séances à l’abri'}</b><p>${BK().last?`${backupAgo()} ${n} séance${n>1?'s':''} depuis.`:`Tes ${n} séances n'existent que sur ce téléphone. Une copie dans iCloud Drive, et tu ne perds rien si tu le changes ou le casses.`}</p><div class="btn-row"><button class="btn sm primary" data-a="bk">Sauvegarder</button><button class="btn sm ghost" data-a="bklater">Plus tard</button></div></section>`}
const blob64=b=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(r.error);r.readAsDataURL(b)});
async function backupText(){const photoData={};let ph=0;if(hasLocalPhotos())for(const p of S.body.photos||[]){if(p.url)continue;try{const b=await IDB.get(p.id);if(b){photoData[p.id]=await blob64(b);ph++}}catch(e){}}
  return{ph,text:JSON.stringify({app:'Carnet de Fonte',version:3,exportedAt:new Date().toISOString(),workouts:S.workouts,settings:S.settings,body:{...S.body,photos:(S.body.photos||[]).filter(p=>p.url||photoData[p.id])},...(ph?{photoData}:{})},null,ph?0:1)}}
async function importPhotos(o){if(!hasLocalPhotos()||!o||!o.photoData)return 0;let n=0;for(const p of(o.body&&o.body.photos)||[]){const d=o.photoData[p.id];if(typeof d!=='string'||!/^data:image\/(jpeg|png|webp);base64,/.test(d)||(S.body.photos||[]).some(x=>x.id===p.id))continue;
    try{const bin=atob(d.slice(d.indexOf(',')+1)),u8=new Uint8Array(bin.length);for(let k=0;k<bin.length;k++)u8[k]=bin.charCodeAt(k);const bl=new Blob([u8],{type:d.slice(5,d.indexOf(';'))});await IDB.put(p.id,bl);photoUrl[p.id]=URL.createObjectURL(bl);S.body.photos=[...(S.body.photos||[]),{id:p.id,date:p.date,local:true}];n++}catch(e){}}
  if(n){persist('body');if(ui.tab==='corps')softRender()}return n}
let bkFile=null;
function sheetBackup(s,head){const n=wList().length,ios=isIOS(),r=bkFile;
  return head('Sauvegarder')+`<p class="small" style="margin:0">Tout est dans un seul fichier : ${n} séance${n>1?'s':''}, réglages, pesées, nutrition${r&&r.ph?`, ${r.ph} photo${r.ph>1?'s':''}`:''}. ${backupAgo()}</p>
  ${ios?'<ol class="steps"><li>Touche <b>Enregistrer le fichier</b>.</li><li>Choisis <b>« Enregistrer dans Fichiers »</b>.</li><li>Choisis <b>iCloud Drive</b>, puis <b>Enregistrer</b>.</li></ol>':'<p class="small muted" style="margin:0">Enregistre-le dans ton espace en ligne (Google Drive, iCloud Drive…) plutôt que sur le téléphone seul.</p>'}
  <button class="btn primary" data-a="bkgo" ${r?'':'disabled'}>${r?'Enregistrer le fichier':'Préparation…'}</button>
  <button class="btn" data-a="bkics">Me le rappeler chaque dimanche (agenda)</button>
  <p class="mini" style="margin:0"><b>Pour tout récupérer</b> sur un nouveau téléphone : ouvre l'appli, puis Outils, « Importer un fichier », et choisis ce fichier dans iCloud Drive. Il contient tes données personnelles : ne le partage pas.</p>`}
function icsBackup(){const d=new Date();d.setHours(0,0,0,0);while(d.getDay()!==0||d.getTime()+19*36e5<Date.now())d.setDate(d.getDate()+1);const ds=dstr(d).replace(/-/g,''),st=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
  return['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Carnet de Fonte//FR','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT','UID:carnet-de-fonte-sauvegarde@carnet',`DTSTAMP:${st}`,`DTSTART:${ds}T190000`,'DURATION:PT5M','RRULE:FREQ=WEEKLY;BYDAY=SU','SUMMARY:Sauvegarder le Carnet de Fonte',`DESCRIPTION:Ouvre le carnet\\, touche Sauvegarder et enregistre dans iCloud Drive : ${APP_URL}`,'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Sauvegarder le Carnet de Fonte','TRIGGER:PT0M','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n')+'\r\n'}

/* ---------- fiche d'exercice : mouvement, gros plan sur le muscle, tour complet ---------- */
const TOUR_N=18,TOUR_C=6;let tourT=null;
const vueOk=(dm,k)=>typeof VUES==='object'&&!!VUES&&!(VUES[k]||[]).includes(dm.split('/').pop());
function demoWrap(name){const dm=demoOf(name);if(!dm)return'';const s=ui.sheet||{},v=s.view||'mv',slug=dm.split('/').pop(),g=vueOk(dm,'sansGros'),t=vueOk(dm,'sansTour');
  return`<div id="demo-w" data-name="${esc(name)}">${v==='tour'&&t?tourHtml(slug,name):demoFig(name,v==='gros'&&g?'gros-plan/'+slug:null)}
    ${g||t?`<div class="seg demo-seg" role="group" aria-label="Vue"><button data-a="demov" data-v="mv" aria-pressed="${v==='mv'}">Mouvement</button>${g?`<button data-a="demov" data-v="gros" aria-pressed="${v==='gros'}">Gros plan</button>`:''}${t?`<button data-a="demov" data-v="tour" aria-pressed="${v==='tour'}">Tourner</button>`:''}</div>`:''}</div>`}
function tourHtml(slug,name){return`<div class="demo tour load" id="tour" data-src="tour/${slug}.webp" data-i="0" role="slider" tabindex="0" aria-label="Tourner autour du personnage : ${esc(name)}" aria-valuemin="0" aria-valuemax="340" aria-valuenow="0" aria-valuetext="0 degré"><span class="tour-h">↔ Glisse pour tourner</span></div>${DEMO_LEG}`}
function tourSet(el,i){i=((Math.round(i)%TOUR_N)+TOUR_N)%TOUR_N;el.dataset.i=i;el.style.backgroundPosition=`${i%TOUR_C/(TOUR_C-1)*100}% ${Math.floor(i/TOUR_C)/(TOUR_N/TOUR_C-1)*100}%`;el.setAttribute('aria-valuenow',i*360/TOUR_N);el.setAttribute('aria-valuetext',i*360/TOUR_N+' degrés')}
function tourInit(){clearInterval(tourT);const el=$('#tour');if(!el)return;const im=new Image();
  im.onload=()=>{if(!el.isConnected)return;el.style.backgroundImage=`url(${el.dataset.src})`;el.classList.remove('load');tourSet(el,0);if(animOn()){let k=0;tourT=setInterval(()=>{if(!el.isConnected||++k>TOUR_N){clearInterval(tourT);return}tourSet(el,k)},130)}};
  im.onerror=()=>{const h=el.querySelector('.tour-h');if(h)h.textContent='Vue pas encore téléchargée : il faut du réseau la première fois.'};im.src=el.dataset.src;
  let x0=null,i0=0;el.addEventListener('pointerdown',e=>{clearInterval(tourT);x0=e.clientX;i0=+el.dataset.i;try{el.setPointerCapture(e.pointerId)}catch(_){}el.classList.add('drag')});
  el.addEventListener('pointermove',e=>{if(x0!=null)tourSet(el,i0-(e.clientX-x0)/(el.clientWidth/TOUR_N*1.1))});
  const up=()=>{x0=null;el.classList.remove('drag')};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  el.addEventListener('keydown',e=>{const d={ArrowLeft:1,ArrowRight:-1,ArrowUp:1,ArrowDown:-1}[e.key];if(d){e.preventDefault();clearInterval(tourT);tourSet(el,+el.dataset.i+d)}})}

/* ---------- actions ---------- */
const blankSet=()=>({kg:null,reps:null,repsL:null,repsR:null,rpe:null,sec:null,secL:null,secR:null,min:null,km:null,warm:false,drop:false,done:false});
function startFrom(name,exercises){
  ui.delEx=null;
  S.active={id:'w_'+newId(),name,date:today(),startedAt:Date.now(),notes:'',feel:null,exercises:exercises.map(e=>({name:e.name,note:'',...(e.ss?{ss:e.ss}:{}),sets:Array.from({length:nSets(Math.max(1,e.sets))},blankSet)}))};
  ui.tab='seance';ui.sheet=null;touchActive();keepAwake();render();window.scrollTo(0,0);
}
function ssRestore(objs,prev){if(!S.active)return;objs.forEach((o,x)=>{if(prev[x]==null)delete o.ss;else o.ss=prev[x]});touchActive();render()}
function moveFocus(i,dir,a){ui.delEx=null;const ns=moveUnit(i,dir);if(ns<0)return;touchActive();render();const u=unitOf(ns),b=document.querySelector(u.ss?`[data-ss="${ns}"] [data-a="${dir<0?'ssup':'ssdown'}"]`:`article[data-ei="${ns}"] [data-a="${dir<0?'exup':'exdown'}"]`);if(b)b.focus()}
function touchActive(){lastActiveEdit=Date.now();if(S.active)S.active.updatedAt=Date.now();persist('active')}
function guardActive(fn){if(S.active){askConfirm('Séance en cours','Une séance est déjà en cours. La remplacer fera perdre ce qui n’a pas été terminé.','Remplacer',fn)}else fn()}
function card(el){const c=el.closest('[data-ei]');return c?S.active.exercises[+c.dataset.ei]:null}
function rowSet(el){const ex=card(el),r=el.closest('[data-si]');return ex&&r?ex.sets[+r.dataset.si]:null}
function cardIdx(el){return+el.closest('[data-ei]').dataset.ei}
function rerenderCard(i,focusSel){if(!S.active.exercises[i]){render();return}const u=unitOf(i),c=document.querySelector(u.ss?`[data-ss="${u.s}"]`:`article[data-ei="${i}"]`);if(!c){render();return}
  const t=document.createElement('div');t.innerHTML=unitHtml(u);const nc=t.firstElementChild;c.replaceWith(nc);const ls=$('#live-stats');if(ls)ls.innerHTML=liveStats();
  if(focusSel){let f=null;if(u.ss){for(const z of nc.querySelectorAll(`[data-ei="${i}"]`)){f=z.querySelector(focusSel);if(f)break}if(!f)f=nc.querySelector('[data-a="ssround"]')}else f=nc.querySelector(focusSel);if(f)try{f.focus({preventScroll:true})}catch(e){}}}
function syncFromScreen(){
  if(!S.active)return;
  document.querySelectorAll('.set[data-si]').forEach(r=>{const c=r.closest('[data-ei]'),ex=c&&S.active.exercises[+c.dataset.ei];if(!ex)return;
    const st=ex.sets[+r.dataset.si];if(!st)return;r.querySelectorAll('input[data-k]').forEach(inp=>{st[inp.dataset.k]=pn(inp.value)})});
  const nm=$('#w-name');if(nm)S.active.name=nm.value;const nt=$('#w-notes');if(nt)S.active.notes=nt.value;
}
function finish(){
  syncFromScreen();
  const a=S.active;
  const keys=['kg','reps','repsL','repsR','rpe','sec','secL','secR','min','km'];
  const inSS=ssFlags(a.exercises);
  const exercises=a.exercises.map((ex,k)=>{const t=exInfo(ex.name).t;return{name:ex.name,note:ex.note||'',uni:t!=='c'&&isUni(ex.name),...(inSS[k]?{ss:ex.ss}:{}),sets:ex.sets.filter(s=>performed(s,t)).map(s=>{const o={warm:!!s.warm};if(s.drop&&!s.warm)o.drop=true;keys.forEach(k=>{if(s[k]!=null)o[k]=s[k]});return o})}}).filter(ex=>ex.sets.length);
  if(!exercises.length){toast('Remplis au moins une série avant de terminer.');return}
  const id=a.editingId||a.id,prev=S.workouts[a.editingId];
  const w={name:(a.name||'').trim()||'Séance',date:a.date||today(),startedAt:a.startedAt,endedAt:a.editingId?(prev?.endedAt||Date.now()):Date.now(),durationMin:a.editingId?(prev?.durationMin||0):Math.max(1,Math.round((Date.now()-a.startedAt)/60000)),notes:a.notes||'',feel:a.feel||null,...((a.editingId?prev&&prev.dl:deloadOn(a.date))?{dl:true}:{}),exercises};
  const prs=[];
  exercises.forEach(ex=>{if(exInfo(ex.name).t!=='w')return;const v=Math.max(0,...ex.sets.filter(s=>!s.warm).map(e1));const p=Math.max(0,...exHistory(ex.name,id).filter(h=>h.date<=w.date).map(h=>h.e1));if(p>0&&v>p+0.01)prs.push({name:ex.name,v,prev:p})});
  S.workouts[id]=w;persist(id);
  S.active=null;touchActive();lsSaveNow();releaseAwake();rest={end:0,total:0,over:0,label:''};restSync();ui.restBig=false;
  ui.sheet=a.editingId?null:{type:'summary',id,prs};
  if(a.editingId)toast('Séance modifiée.');
  if(prs.length)say(`Bravo, ${prs.length} nouveau${prs.length>1?'x':''} record${prs.length>1?'s':''}.`);
  render();window.scrollTo(0,0);
}
function compress(file){return new Promise((res,rej)=>{const img=new Image(),u=URL.createObjectURL(file);img.onload=()=>{const m=1100,sc=Math.min(1,m/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*sc);c.height=Math.round(img.height*sc);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(bb=>bb?res(bb):rej(),'image/jpeg',0.82)};img.onerror=()=>{URL.revokeObjectURL(u);rej()};img.src=u})}
function addExercises(names){
  if(!S.active)S.active={id:'w_'+newId(),name:'Séance du '+fmtD(today(),{weekday:'long'}),date:today(),startedAt:Date.now(),notes:'',feel:null,exercises:[]};
  const first=S.active.exercises.length;
  names.forEach(name=>{const hist=exHistory(name,S.active.editingId),last=hist.filter(h=>!h.dl).pop()||hist[hist.length-1];
    S.active.exercises.push({name,note:'',sets:Array.from({length:nSets(last?last.sets.filter(x=>!x.drop).length:(exInfo(name).g==='mobilite'?2:3))},blankSet)})});
  ui.sheet=null;ui.tab='seance';touchActive();keepAwake();render();
  const c=document.querySelector(`[data-ei="${first}"]`);if(c)c.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
  toast(names.length>1?`${names.length} exercices ajoutés.`:`${names[0]} ajouté.`);
}
function createCustom(px){
  const name=(($('#'+px+'-new')||{}).value||'').trim().replace(/\s+/g,' ');
  if(!name){toast("Donne un nom à l'exercice.");return null}
  if(name.length>60){toast('Nom trop long (60 caractères maximum).');return null}
  const ex=allEx().find(e=>e.name.toLowerCase()===name.toLowerCase());
  if(ex)return ex.name;
  const val=id=>{const el=$('#'+px+'-'+id);return el?el.value:''};
  S.settings.custom=[...(S.settings.custom||[]),{name,g:val('ng')||'pecs',t:val('nt')||'w',k:val('nk')||'i'}];
  const u=$('#'+px+'-nu');if(u&&u.checked)S.settings.uni={...(S.settings.uni||{}),[name]:true};
  persist('settings');return name;
}
function importData(o){
  if(!o||!o.workouts||typeof o.workouts!=='object')throw new Error('format');let n=0;
  /* téléphone neuf : on reprend aussi tous les réglages */
  if(!Object.keys(S.workouts).length&&!S.settings.bw.length&&!S.settings.templates.length&&o.settings&&o.settings.a11y)S.settings=normSettings({...clone(o.settings),hints:{...(o.settings.hints||{}),...S.settings.hints},backup:{...(S.settings.backup||{})}});
  for(const id in o.workouts){if(!/^w_[\w.~:@+-]+$/.test(id))continue;if(!S.workouts[id]){S.workouts[id]=o.workouts[id];persist(id);n++}}
  const st=o.settings||{};(st.templates||[]).forEach(x=>{if(!S.settings.templates.some(y=>y.id===x.id))S.settings.templates.push(x)});(st.custom||[]).forEach(x=>{if(!S.settings.custom.some(y=>y.name===x.name))S.settings.custom.push(x)});(st.bw||[]).forEach(x=>{if(!S.settings.bw.some(y=>y.date===x.date))S.settings.bw.push(x)});
  (st.fav||[]).forEach(x=>{if(!S.settings.fav.includes(x))S.settings.fav.push(x)});
  ['uni','rr','restEx'].forEach(k=>{S.settings[k]={...(st[k]||{}),...(S.settings[k]||{})}});
  if(st.plan&&!Object.keys(S.settings.plan||{}).length)S.settings.plan={...st.plan};
  if(st.profile&&!S.settings.profile.age)S.settings.profile={...S.settings.profile,...st.profile};
  ['rest','restC','bar'].forEach(k=>{if(st[k]!=null&&S.settings[k]===DEF_SETTINGS[k])S.settings[k]=st[k]});
  if(st.nutri){const N=NS(),sn=st.nutri;(sn.mine||[]).forEach(x=>{if(!N.mine.some(y=>y.id===x.id))N.mine.push(x)});(sn.recipes||[]).forEach(x=>{if(!N.recipes.some(y=>y.id===x.id))N.recipes.push(x)});(sn.fav||[]).forEach(x=>{if(!N.fav.some(y=>y.k===x.k))N.fav.push(x)});
    if(sn.goals&&N.goals.mode!=='custom'&&sn.goals.mode==='custom')N.goals={...sn.goals};}
  const bo=o.body||{};{const FD=foodDays();for(const d in(bo.food||{}))if(!FD[d]&&Array.isArray(bo.food[d]))FD[d]=bo.food[d]}for(const d in(bo.journal||{}))if(!S.body.journal[d])S.body.journal[d]=bo.journal[d];(bo.measures||[]).forEach(x=>{if(!S.body.measures.some(y=>y.date===x.date))S.body.measures.push(x)});
  persist('settings');persist('body');lsSaveNow();importPhotos(o);return n;
}
function downloadBlob(filename,text,type){
  try{const bl=new Blob([text],{type}),u=URL.createObjectURL(bl),a=document.createElement('a');a.href=u;a.download=filename;a.rel='noopener';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(u);a.remove()},4000);return true}catch(e){return false}
}
async function doExport(filename,text,type){
  if(inClaude()){let dl=null;try{dl=await window.claude.use('downloads')}catch(e){}
    if(dl){try{await dl.save({filename,data:new Blob([text],{type})});return true}catch(e){if(e&&e.code==='declined')return}}
    ui.sheet={type:'json',text};renderSheet();return}
  if(navigator.canShare&&/Android|iPhone|iPad/.test(navigator.userAgent)){try{const f=new File([text],filename,{type});if(navigator.canShare({files:[f]})){await navigator.share({files:[f],title:filename});return true}}catch(e){if(e&&e.name==='AbortError')return}}
  if(downloadBlob(filename,text,type)){toast('Fichier enregistré dans tes téléchargements.');return true}
  ui.sheet={type:'json',text};renderSheet();
}
function icsText(){
  const plan=S.settings.plan||{},r=S.settings.remind,[hh,mm]=(r.time||'18:00').split(':').map(Number),BY=['','MO','TU','WE','TH','FR','SA','SU'];
  const e=s=>String(s).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\n/g,'\\n');
  const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Carnet de Fonte//FR','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:Carnet de Fonte'];
  Object.keys(plan).sort().forEach(d=>{const t=findTpl(plan[d]);if(!t)return;
    const dt=new Date();dt.setHours(0,0,0,0);while(((dt.getDay()+6)%7)+1!==+d)dt.setDate(dt.getDate()+1);
    const ds=dstr(dt).replace(/-/g,'')+'T'+pad(hh)+pad(mm)+'00';
    L.push('BEGIN:VEVENT',`UID:carnet-de-fonte-${d}-${plan[d]}@carnet`,`DTSTAMP:${stamp}`,`DTSTART:${ds}`,'DURATION:PT1H15M',`RRULE:FREQ=WEEKLY;BYDAY=${BY[d]}`,
      `SUMMARY:${e('Séance '+t.name+' (Carnet de Fonte)')}`,`DESCRIPTION:${e('Au programme : '+t.exercises.map(x=>x.name).join(', ')+'.\nOuvre le carnet : '+APP_URL)}`,
      'BEGIN:VALARM','ACTION:DISPLAY',`DESCRIPTION:${e("C'est l'heure de ta séance "+t.name)}`,`TRIGGER:-PT${+r.before||0}M`,'END:VALARM','END:VEVENT')});
  L.push('END:VCALENDAR');return L.join('\r\n')+'\r\n';
}
const A={
  startempty:()=>guardActive(()=>startFrom('Séance du '+fmtD(today(),{weekday:'long'}),[])),
  starttpl:el=>{const t=findTpl(el.dataset.id);if(t)guardActive(()=>startFrom(t.name,t.exercises))},
  repeat:el=>{const w=S.workouts[el.dataset.id];if(w)guardActive(()=>startFrom(w.name,w.exercises.map(e=>({name:e.name,ss:e.ss,sets:e.sets.filter(s=>!s.warm&&!s.drop).length}))))},
  useprog:el=>{const p=PROGRAMS.find(x=>x.id===el.dataset.id);S.settings.plan={...p.plan};persist('settings');toast(`${p.name} : ta semaine est planifiée.`);render()},
  deltpl:el=>{const t=S.settings.templates.find(x=>x.id===el.dataset.id);askConfirm('Supprimer le modèle',`« ${t?.name} » sera retiré de tes modèles. Tes séances passées ne changent pas.`,'Supprimer',()=>{S.settings.templates=S.settings.templates.filter(x=>x.id!==el.dataset.id);for(const d in S.settings.plan)if(S.settings.plan[d]===el.dataset.id)delete S.settings.plan[d];persist('settings');ui.sheet=null;render()})},
  pick:()=>{ui.sheet={type:'picker',q:'',g:'',sel:[]};renderSheet()},
  browse:()=>{ui.sheet={type:'picker',q:'',g:'',sel:[],browse:true};renderSheet()},
  pke:el=>{ui.sheet.e=el.dataset.e;$('#pk-e').innerHTML=pkEq();$('#pk-list').innerHTML=pickList()},
  pkg:el=>{ui.sheet.g=el.dataset.g;if(ui.sheet.m){ui.sheet.m=null;const h=$('#sh-t');if(h)h.textContent=ui.sheet.browse?'Bibliothèque':'Ajouter un exercice'}$('#pk-g').innerHTML=pkChips();$('#pk-list').innerHTML=pickList()},
  pktoggle:el=>{const sh=ui.sheet;if(!sh)return;const n=el.dataset.name;if(sh.browse){A.exinfo(el);return}if(sh.swap!=null){doSwap(sh.swap,n);return}
    sh.sel=sh.sel||[];const i=sh.sel.indexOf(n);if(i<0)sh.sel.push(n);else sh.sel.splice(i,1);
    document.querySelectorAll('#pk-list .pk').forEach(b=>{if(b.dataset.name===n)b.setAttribute('aria-pressed',i<0)});const f=$('#pk-foot');if(f)f.innerHTML=pkFoot()},
  pkadd:()=>{const names=(ui.sheet&&ui.sheet.sel||[]).slice();if(!names.length)return;addExercises(names)},
  iosguide:()=>{ui.sheet={type:'iosguide'};renderSheet()},
  iosready:()=>{S.settings.iosTimer={...S.settings.iosTimer,on:true};S.settings.hints.ios=1;persist('settings');ui.sheet=null;renderSheet();softRender();toast("Minuteur de l'iPhone activé : test de 10 secondes.");startRest(10,'Test')},
  iostest:()=>{if(!S.settings.iosTimer.on){S.settings.iosTimer={...S.settings.iosTimer,on:true};persist('settings')}startRest(10,'Test');softRender()},
  demopp:el=>{const im=$('#demo-img');if(!im)return;const play=el.getAttribute('aria-pressed')!=='true',dm=im.dataset.dm;
    im.src=`${dm}${play?'':'-s'}.webp`;el.setAttribute('aria-pressed',play);el.textContent=play?'❚❚ Pause':'▶ Animer';el.setAttribute('aria-label',play?'Mettre l’animation en pause':'Lancer l’animation');announce(play?'Animation lancée':'Animation en pause')},
  demodl:async el=>{if(!('caches' in window)){toast('Ton navigateur ne permet pas de garder les animations.');return}
    const vues=el.dataset.v==='vues',l=[...new Set(Object.values(DEMO))],c=await caches.open(vues?'cdf-vues':'cdf-muscles');el.disabled=true;let n=0,ko=0;
    for(const s of l){for(const f of vues?[...(vueOk(s,'sansGros')?['gros-plan/'+s.split('/').pop()+'.webp','gros-plan/'+s.split('/').pop()+'-s.webp']:[]),...(vueOk(s,'sansTour')?['tour/'+s.split('/').pop()+'.webp']:[])]:[s+'.webp',s+'-s.webp']){const u=new URL(f,location.href).href;try{if(!(await c.match(u))){const r=await fetch(u);if(r.ok)await c.put(u,r);else ko++}}catch(e){ko++}}
      n++;el.textContent=`Téléchargement… ${Math.round(n/l.length*100)} %`}
    el.disabled=false;el.textContent='Animations gardées hors connexion ✓';toast(ko?`${ko} fichiers n'ont pas pu être téléchargés : réessaie avec du réseau.`:'Les animations marchent maintenant sans réseau.')},
  exinfo:el=>{const prev=ui.sheet&&(ui.sheet.type==='picker'||ui.sheet.type==='swap')?ui.sheet:null;if(prev){const l=$('.sheet .pn');prev.scroll=l?l.scrollTop:0}ui.sheet={type:'exinfo',name:el.dataset.name,prev};renderSheet();const p=$('.sheet .pn');if(p)p.scrollTop=0},
  back:()=>{const p=ui.sheet&&ui.sheet.prev;ui.sheet=p||null;renderSheet();if(p&&p.scroll!=null){const l=$('.sheet .pn');if(l)l.scrollTop=p.scroll}},
  infosel:el=>{const p=ui.sheet.prev,n=el.dataset.name;p.sel=p.sel||[];const i=p.sel.indexOf(n);if(i<0)p.sel.push(n);else p.sel.splice(i,1);A.back()},
  fav:el=>{const n=el.dataset.name,f=S.settings.fav||[];S.settings.fav=f.includes(n)?f.filter(x=>x!==n):[...f,n];persist('settings');ui.sheet._focus=false;renderSheet();ui.sheet._focus=true;toast(isFav(n)?`${n} ajouté aux favoris.`:`${n} retiré des favoris.`)},
  progof:el=>{ui.progEx=el.dataset.name;ui.metric=null;ui.sheet=null;ui.tab='prog';render();window.scrollTo(0,0)},
  addex:el=>addExercises([el.dataset.name]),
  mkex:()=>{const name=createCustom('pk');if(!name)return;addExercises([name])},
  cxadd:()=>{const name=createCustom('cx');if(name){toast(`${name} ajouté à ta bibliothèque.`);render()}},
  cxdel:el=>{const name=el.dataset.name,i=S.settings.custom.findIndex(c=>c.name===name);if(i<0)return;const c=S.settings.custom[i];
    S.settings.custom=S.settings.custom.filter(x=>x.name!==name);persist('settings');render();
    toast(`${name} retiré de la bibliothèque.`,()=>{S.settings.custom=[...S.settings.custom,c];persist('settings');render()})},
  addset:el=>{const ex=card(el),i=cardIdx(el),l=[...ex.sets].reverse().find(x=>!x.drop)||ex.sets[ex.sets.length-1];const s=blankSet();if(l&&!l.warm){['kg','reps','repsL','repsR','sec','secL','secR','min','km'].forEach(k=>s[k]=l[k]??null)}ex.sets.push(s);touchActive();rerenderCard(i,'[data-a="addset"]');announce('Série ajoutée.')},
  adddrop:el=>{const ex=card(el),i=cardIdx(el),U=unitOf(i);if(!ex.sets.length){toast("Ajoute d'abord une série.");return}
    let at=ex.sets.length;for(let j=ex.sets.length-1;j>=0;j--)if(ex.sets[j].done){at=j+1;while(ex.sets[at]&&ex.sets[at].drop)at++;break}
    ex.sets.splice(at,0,{...blankSet(),drop:true});touchActive();rerenderCard(i);
    const z=document.querySelector(`${U.ss?'.ss-row':'article'}[data-ei="${i}"] [data-si="${at}"] input`);if(z){z.scrollIntoView({block:'nearest'});try{z.focus({preventScroll:true})}catch(e){}}
    announce('Dégressive : baisse la charge et finis la série, sans repos.')},
  setdel:el=>{const ex=card(el),i=cardIdx(el);ex.sets.splice(+el.closest('[data-si]').dataset.si,1);touchActive();rerenderCard(i,'[data-a="addset"]');announce('Série supprimée.')},
  warm:el=>{const s=rowSet(el),si=el.closest('[data-si]').dataset.si;if(s.warm){s.warm=false;s.drop=+si>0}else if(s.drop)s.drop=false;else s.warm=true;
    announce(s.warm?'Échauffement':s.drop?'Fin de la série précédente en dégressive':'Série de travail');touchActive();rerenderCard(cardIdx(el),`[data-si="${si}"] .sn`)},
  warmup:el=>{const ex=card(el),i=cardIdx(el),info=exInfo(ex.name),sug=suggest(ex.name,S.active.editingId);
    const first=ex.sets.find(s=>!s.warm&&s.kg);const target=(first&&first.kg)||(sug&&sug.kg)||null;
    if(!target){toast("Entre d'abord la charge de ta première série.");return}
    const barW=S.settings.bar||20,isDb=/haltère/i.test(ex.name),stp=isDb?2:2.5;
    const scheme=isDb?[[0.5,10],[0.75,5]]:[[0,10],[0.4,8],[0.6,5],[0.8,3]];
    const w=[];scheme.forEach(([p,r])=>{let kg=p===0?barW:roundTo(target*p,stp);if(!isDb&&kg<barW)kg=barW;if(kg>=target)return;if(w.some(x=>x.kg===kg))return;w.push({...blankSet(),kg,reps:r,warm:true})});
    if(!w.length){toast('Charge trop légère pour un échauffement progressif.');return}
    ex.sets=[...w,...ex.sets.filter(s=>!(s.warm&&!s.done&&!performed(s,info.t)))];touchActive();rerenderCard(i);toast(`${w.length} séries d'échauffement ajoutées.`)},
  done:el=>{const s=rowSet(el),row=el.closest('[data-si]'),si=row.dataset.si,i=cardIdx(el),ex=card(el),t=exInfo(ex.name).t;
    if(!s.done){row.querySelectorAll('input[data-k]').forEach(inp=>{const k=inp.dataset.k,v=pn(inp.value);s[k]=v!=null?v:(inp.placeholder?pn(inp.placeholder):null)});
      if(!performed(s,t)){toast('Entre au moins les répétitions (ou la durée).');return}
      s.done=true;buzz(40);const u=unitOf(i),nd=ex.sets[+si+1];
      if(nd&&nd.drop&&!nd.warm&&!nd.done){touchActive();rerenderCard(i);const row=document.querySelector(`${u.ss?'.ss-row':'article'}[data-ei="${i}"] [data-si="${+si+1}"]`);
        if(row){try{row.querySelector('.tick').focus({preventScroll:true})}catch(e){}row.scrollIntoView({block:'nearest',behavior:RM.matches?'auto':'smooth'})}
        announce('Baisse la charge et finis la série, sans repos.');return}
      if(u.ss){const E=S.active.exercises,ord=[];for(let k=i+1;k<=u.e;k++)ord.push(k);for(let k=u.s;k<i;k++)ord.push(k);
        const nx=ord.find(k=>E[k].sets[+si]&&!E[k].sets[+si].done);
        if(nx!=null){touchActive();rerenderCard(i);const row=document.querySelector(`.ss-row[data-ei="${nx}"] [data-si="${si}"]`);
          if(row){const inp=[...row.querySelectorAll('input[data-k]')].find(x=>!x.value&&!x.placeholder);try{(inp||row.querySelector('.tick')).focus({preventScroll:true})}catch(e){}row.scrollIntoView({block:'nearest',behavior:RM.matches?'auto':'smooth'})}
          announce(`Enchaîne sans pause : ${E[nx].name}.`);return}
        let r=0;for(let k=u.s;k<=u.e;k++)r=Math.max(r,restFor(E[k].name));if(s.warm)r=Math.min(60,r);
        if(r)startRest(r,'Superset');announce(`Tour ${+si+1} terminé${r?', repos '+fmtSec(r):''}.`)}
      else{const r=s.warm?Math.min(60,restFor(ex.name)):restFor(ex.name);if(r)startRest(r,ex.name);announce(`Série validée${r?', repos '+fmtSec(r):''}.`)}}
    else s.done=false;
    touchActive();rerenderCard(i,`[data-si="${si}"] .tick`)},
  exup:el=>moveFocus(cardIdx(el),-1,'exup'),
  exdown:el=>moveFocus(cardIdx(el),1,'exdown'),
  ssup:el=>moveFocus(+el.dataset.g,-1,'ssup'),
  ssdown:el=>moveFocus(+el.dataset.g,1,'ssdown'),
  sslink:el=>{const E=S.active.exercises,i=el.dataset.i!=null?+el.dataset.i:cardIdx(el);if(!E[i+1])return;ui.delEx=null;
    const a=unitOf(i),b=unitOf(i+1),id=a.ss?E[a.s].ss:b.ss?E[b.s].ss:'g'+newId(),objs=E.slice(a.s,b.e+1),prev=objs.map(x=>x.ss);objs.forEach(x=>x.ss=id);
    touchActive();render();const c=document.querySelector(`[data-ss="${a.s}"]`);if(c){c.scrollIntoView({block:'nearest',behavior:RM.matches?'auto':'smooth'});const f=c.querySelector('.ss-round input');if(f)try{f.focus({preventScroll:true})}catch(e){}}
    toast(`Superset : ${objs.map(x=>x.name).join(' + ')}.`,()=>{ssRestore(objs,prev)})},
  ssunlink:el=>{const E=S.active.exercises,u=unitOf(+el.dataset.g),objs=E.slice(u.s,u.e+1),prev=objs.map(x=>x.ss);objs.forEach(x=>delete x.ss);touchActive();render();
    toast('Superset séparé.',()=>{ssRestore(objs,prev)})},
  ssround:el=>{const E=S.active.exercises,u=unitOf(+el.dataset.g);for(let k=u.s;k<=u.e;k++){const l=[...E[k].sets].reverse().find(x=>!x.drop),s=blankSet();if(l&&!l.warm)['kg','reps','repsL','repsR','sec','secL','secR','min','km'].forEach(x=>s[x]=l[x]??null);E[k].sets.push(s)}
    touchActive();rerenderCard(u.s,'[data-a="ssround"]');announce('Tour ajouté.')},
  exdel:el=>{const i=cardIdx(el),prev=ui.delEx;ui.delEx=i;if(prev!=null&&prev!==i&&S.active.exercises[prev])rerenderCard(prev);rerenderCard(i,'[data-a="exdelno"]')},
  exdelno:()=>{const i=ui.delEx;ui.delEx=null;if(i!=null)rerenderCard(i,'[data-a="exdel"]')},
  exdelyes:el=>{const i=cardIdx(el),ex=S.active.exercises[i];ui.delEx=null;if(!ex)return;
    S.active.exercises.splice(i,1);touchActive();render();
    toast(`${ex.name} retiré.`,()=>{if(!S.active)return;S.active.exercises.splice(Math.min(i,S.active.exercises.length),0,ex);touchActive();render()})},
  undo:()=>{const f=undoFn;undoFn=null;$('#toast').hidden=true;f&&f()},
  uni:el=>{const i=cardIdx(el),ex=S.active.exercises[i],on=!isUni(ex.name);
    S.settings.uni={...(S.settings.uni||{}),[ex.name]:on};persist('settings');
    ex.sets.forEach(s=>{if(on){if(s.reps!=null){s.repsL=s.repsL??s.reps;s.repsR=s.repsR??s.reps;s.reps=null}if(s.sec!=null){s.secL=s.secL??s.sec;s.secR=s.secR??s.sec;s.sec=null}}
      else{if(s.repsL!=null||s.repsR!=null){s.reps=Math.max(s.repsL||0,s.repsR||0)||null;s.repsL=s.repsR=null}if(s.secL!=null||s.secR!=null){s.sec=Math.max(s.secL||0,s.secR||0)||null;s.secL=s.secR=null}}});
    touchActive();rerenderCard(i,'[data-a="uni"]');toast(on?'Unilatéral : note gauche et droite séparément.':'Exercice repassé en bilatéral.')},
  rr:el=>{ui.sheet={type:'rr',name:card(el).name,i:cardIdx(el)};renderSheet()},
  restex:el=>{ui.sheet={type:'restex',name:card(el).name,i:cardIdx(el)};renderSheet()},
  restset:el=>{const s=ui.sheet,v=el.dataset.v,R={...(S.settings.restEx||{})};if(v==='def')delete R[s.name];else R[s.name]=+v;S.settings.restEx=R;persist('settings');ui.sheet=null;renderSheet();
    if(S.active){const i=S.active.exercises.findIndex(e=>e.name===s.name);if(i>=0)rerenderCard(i)}const r=restFor(s.name);toast(`${s.name} : repos ${r?fmtSec(r):'désactivé'}${v==='def'?' (par défaut)':''}.`)},
  rrpreset:el=>{const[a,bb]=el.dataset.v.split('-');$('#rr-lo').value=a;$('#rr-hi').value=bb},
  rrsave:()=>{const lo=Math.round(pn($('#rr-lo').value)),hi=Math.round(pn($('#rr-hi').value));if(!lo||!hi||lo<1||hi<lo||hi>50){toast('Fourchette invalide : le minimum doit être inférieur au maximum.');return}
    S.settings.rr={...(S.settings.rr||{}),[ui.sheet.name]:[lo,hi]};persist('settings');ui.sheet=null;render()},
  tip:el=>{const n=card(el).name;ui.tips[n]=!ui.tips[n];rerenderCard(cardIdx(el),'[data-a="tip"]')},
  feel:el=>{S.active.feel=+el.dataset.v;touchActive();document.querySelectorAll('.feel button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.v===el.dataset.v))},
  finish:()=>finish(),
  cancel:()=>askConfirm(S.active.editingId?'Annuler les modifications':'Abandonner la séance',S.active.editingId?'La séance enregistrée reste telle qu’elle était.':'Les séries notées dans cette séance seront perdues.',S.active.editingId?'Annuler les modifications':'Abandonner',()=>{S.active=null;touchActive();releaseAwake();rest={end:0,total:0,over:0,label:''};restSync();ui.sheet=null;ui.restBig=false;render()}),
  restadd:el=>{const v=+el.dataset.v;if(rest.native&&!ui.iosAddWarned){ui.iosAddWarned=true;toast("Le minuteur de l'iPhone garde sa durée : change-le dans Horloge si besoin.")}rest.end+=v*1000;rest.total=Math.max(1,rest.total+v);if(rest.end<=Date.now()+500){rest={end:0,total:0,over:0,label:''};ui.restBig=false}else{lastCount=null;if(rest.end-Date.now()>10500)warned10=false}restSync();renderRest()},
  reststop:()=>{rest={end:0,total:0,over:0,label:''};ui.restBig=false;restSync();renderRest();announce('Repos arrêté.')},
  restbig:()=>{ui.restBig=!ui.restBig;const el=$('#rest');el.dataset.mode='';renderRest();const b=el.querySelector('.rest-t');if(b)b.focus()},
  timer:el=>{if(el.dataset.v==='custom'){ui.sheet={type:'timer'};renderSheet();return}startRest(+el.dataset.v,'Minuteur')},
  timergo:()=>{const s=Math.round((pn($('#tm-m').value)||0)*60+(pn($('#tm-s').value)||0));if(s<5||s>3600){toast('Choisis une durée entre 5 secondes et 60 minutes.');return}ui.sheet=null;renderSheet();startRest(s,'Minuteur')},
  close:()=>{ui.sheet=null;confirmFn=null;renderSheet()},
  confirmok:()=>{const f=confirmFn;confirmFn=null;f&&f()},
  mon:el=>{const m=parseD(ui.month);m.setMonth(m.getMonth()+(+el.dataset.v));ui.month=dstr(m);ui.day=null;render()},
  day:el=>{ui.day=el.dataset.d&&ui.day!==el.dataset.d?el.dataset.d:null;render()},
  openw:el=>{ui.sheet={type:'workout',id:el.dataset.id};renderSheet()},
  editw:el=>{const id=el.dataset.id,w=S.workouts[id];guardActive(()=>{S.active={...clone(w),id,editingId:id,exercises:clone(w.exercises).map(e=>({...e,sets:e.sets.map(s=>({...blankSet(),...s,done:true}))}))};ui.sheet=null;ui.tab='seance';touchActive();render();window.scrollTo(0,0)})},
  delw:el=>{const id=el.dataset.id;askConfirm('Supprimer la séance','Cette séance et ses séries seront supprimées définitivement.','Supprimer',()=>{delete S.workouts[id];persist(id);ui.sheet=null;toast('Séance supprimée.');render()})},
  tplfrom:el=>{const w=S.workouts[el.dataset.id];ui.sheet={type:'tplname',name:w.name,src:el.dataset.id};renderSheet()},
  savetpl:()=>{const w=S.workouts[ui.sheet.src],name=($('#tpl-name').value||'').trim()||w.name;
    S.settings.templates.push({id:'t'+newId(),name,exercises:w.exercises.map(e=>({name:e.name,...(e.ss?{ss:e.ss}:{}),sets:Math.max(1,e.sets.filter(s=>!s.warm&&!s.drop).length)}))});persist('settings');ui.sheet=null;toast('Modèle enregistré.');render()},
  metric:el=>{ui.metric=el.dataset.v;render()},
  meas:el=>{ui.meas=el.dataset.v;render()},
  bwadd:()=>{const kg=pn($('#bw-kg').value),d=$('#bw-date').value||today();if(!kg||kg<20||kg>400){toast('Entre un poids valide en kg.');return}
    S.settings.bw=(S.settings.bw||[]).filter(x=>x.date!==d);S.settings.bw.push({date:d,kg});persist('settings');toast('Pesée ajoutée.');render()},
  bwdel:el=>{S.settings.bw=S.settings.bw.filter(x=>x.date!==el.dataset.d);persist('settings');render()},
  jadd:el=>{const d=ui.jdate||today(),k=el.dataset.k,v=+el.dataset.v;const j=S.body.journal[d]={...(S.body.journal[d]||{})};delete j.demo;j[k]=Math.max(0,Math.round(((j[k]||0)+v)*100)/100);persist('body');render();announce(`${k==='prot'?'Protéines':k==='kcal'?'Calories':'Eau'} : ${fmtIn(j[k])}`)},
  msadd:()=>{const d=$('#ms-date').value||today(),m={date:d};let any=false;MEAS.forEach(([k])=>{const v=pn($('#ms-'+k).value);if(v!=null&&v>0&&v<300){m[k]=v;any=true}});
    if(!any){toast('Entre au moins une mesure en cm.');return}
    S.body.measures=(S.body.measures||[]).filter(x=>x.date!==d);S.body.measures.push(m);persist('body');toast('Mesure enregistrée.');render()},
  phadd:()=>$('#ph-file').click(),
  phopen:el=>{ui.sheet={type:'photo',id:el.dataset.id};renderSheet()},
  phcmp:()=>{ui.sheet={type:'compare'};renderSheet()},
  phdel:el=>{const id=el.dataset.id;askConfirm('Supprimer la photo','La photo sera supprimée définitivement.','Supprimer',async()=>{const ph=S.body.photos.find(x=>x.id===id);S.body.photos=S.body.photos.filter(x=>x.id!==id);persist('body');ui.sheet=null;render();
    try{if(ph&&ph.url&&assetsApi)await assetsApi.delete(id);else{await IDB.del(id);if(photoUrl[id]){URL.revokeObjectURL(photoUrl[id]);delete photoUrl[id]}}}catch(e){}})},
  export:async()=>{const r=await backupText();if(await doExport(`carnet-de-fonte-${today()}.json`,r.text,'application/json')&&!inClaude()){S.settings.backup={last:Date.now(),snooze:0};persist('settings');if(ui.tab==='outils')softRender()}},
  csv:()=>{const rows=[['date','seance','exercice','groupe','serie','echauffement','degressive','kg','reps','reps_gauche','reps_droite','rpe','sec','sec_gauche','sec_droite','min','km']];
    wList().slice().reverse().forEach(w=>(w.exercises||[]).forEach(ex=>{const i=exInfo(ex.name);let n=0;(ex.sets||[]).forEach(s=>{if(!s.warm&&!s.drop)n++;rows.push([w.date,w.name,ex.name,GROUPS[i.g],s.warm?'':n,s.warm?'oui':'',s.drop?'oui':'',s.kg??'',s.reps??'',s.repsL??'',s.repsR??'',s.rpe??'',s.sec??'',s.secL??'',s.secR??'',s.min??'',s.km??''])})}));
    doExport(`carnet-de-fonte-${today()}.csv`,'\ufeff'+rows.map(r=>r.map(v=>{v=typeof v==='number'?String(v).replace('.',','):String(v);return/[;"\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(';')).join('\n'),'text/csv')},
  import:()=>$('#imp-file').click(),
  paste:()=>{ui.sheet={type:'paste'};renderSheet()},
  pasteok:()=>{const t=($('#paste-in').value||'').trim();if(!t){toast('Colle d’abord le texte de l’export.');return}
    try{const n=importData(JSON.parse(t));ui.sheet=null;toast(`${n} séance${n>1?'s':''} importée${n>1?'s':''}.`);render()}catch(e){toast("Texte non reconnu : colle un export JSON du Carnet de Fonte.")}},
  copyjson:()=>{const t=$('#json-out');try{navigator.clipboard.writeText(t.value).then(()=>toast('Copié.'),()=>{t.select();toast('Texte sélectionné : copie-le.')})}catch(e){t.select()}},
  demo:()=>{loadDemo();toast('Exemples chargés.');render()},
  cleardemo:()=>{Object.keys(S.workouts).forEach(id=>{if(S.workouts[id].demo){delete S.workouts[id];persist(id)}});S.settings.bw=(S.settings.bw||[]).filter(x=>!x.demo);
    for(const d in S.body.journal)if(S.body.journal[d].demo)delete S.body.journal[d];S.body.measures=(S.body.measures||[]).filter(x=>!x.demo);persist('settings');persist('body');toast('Exemples effacés.');render()},
  wipe:()=>askConfirm('Tout effacer','Toutes tes séances, modèles, pesées, mensurations et le journal seront supprimés. Pense à exporter avant.','Tout effacer',()=>{Object.keys(S.workouts).forEach(id=>{delete S.workouts[id];persist(id)});S.settings=clone(DEF_SETTINGS);persist('settings');S.body=clone(DEF_BODY);persist('body');S.active=null;touchActive();ui.sheet=null;toast('Données effacées.');render()}),
  notifon:()=>askNotif(),
  notiftest:()=>{if(!swPost({type:'rest',end:Date.now()+5000,label:'Test',force:true,vibrate:S.settings.a11y.vibrate}))setTimeout(()=>notifyNow('Repos terminé','Test : les notifications fonctionnent.','rest'),5000);toast('Verrouille ton téléphone : notification dans 5 secondes.')},
  hint:el=>{S.settings.hints={...(S.settings.hints||{}),[el.dataset.v]:true};persist('settings');render()},
  install:()=>{ui.sheet={type:'install'};renderSheet()},
  doinstall:async()=>{if(!installEvt)return;installEvt.prompt();try{await installEvt.userChoice}catch(e){}installEvt=null;render()},
  a11y:el=>{S.settings.a11y={...S.settings.a11y,[el.dataset.k]:el.dataset.v};persist('settings');render();const b=document.querySelector(`[data-a="a11y"][data-k="${el.dataset.k}"][data-v="${el.dataset.v}"]`);if(b)b.focus()},
  ics:()=>{if(!Object.keys(S.settings.plan||{}).length){toast('Choisis d’abord un programme ou ta semaine type.');return}doExport('carnet-de-fonte-rappels.ics',icsText(),'text/calendar')}
};
function loadDemo(){
  const plan=[
    {d:0,name:'Push',ex:[['Développé couché',[[60,10,1],[72.5,8],[72.5,8],[72.5,7]],2.5],['Développé incliné haltères',[[26,10],[26,9],[26,8]],1],['Développé militaire',[[45,8],[45,8],[45,7]],1.25],['Élévations latérales',[[10,15],[10,14],[10,12]],0],['Extension triceps poulie',[[30,12],[30,12],[30,10]],1.25]]},
    {d:2,name:'Pull',ex:[['Tractions',[[0,8],[0,7],[0,6],[0,6]],0],['Rowing barre',[[70,10],[70,9],[70,8],[70,8]],2.5],['Rowing haltère',[[30,10],[30,10],[30,9]],1],['Tirage vertical',[[60,10],[60,10],[60,9]],1.25],['Face pull',[[25,15],[25,15],[25,14]],0],['Curl haltères',[[14,10],[14,9],[14,8]],0.5]]},
    {d:4,name:'Legs',ex:[['Squat',[[60,8,1],[95,6],[95,6],[95,5],[95,5]],2.5],['Soulevé de terre roumain',[[90,8],[90,8],[90,8]],2.5],['Presse à cuisses',[[160,12],[160,11],[160,10]],5],['Leg curl',[[40,12],[40,11],[40,10]],1.25],['Mollets debout',[[60,15],[60,14],[60,13],[60,12]],2.5]]}
  ];
  const m0=monday(new Date());
  for(let wk=6;wk>=1;wk--){const k=6-wk;plan.forEach(p=>{const d=new Date(m0);d.setDate(m0.getDate()-7*wk+p.d);const ds=dstr(d);if(ds>=today())return;
    const id=`w_demo_${k}_${p.d}`,start=new Date(d.getFullYear(),d.getMonth(),d.getDate(),18,30).getTime();
    S.workouts[id]={demo:true,name:p.name,date:ds,startedAt:start,endedAt:start+64*60000,durationMin:58+((k*7+p.d)%14),feel:3+(k+p.d)%3,notes:k===3&&p.d===4?'Genou un peu raide à l’échauffement, ok ensuite.':'',
      exercises:p.ex.map(([name,sets,inc])=>({name,note:'',uni:UNI_DEF.has(name),sets:sets.map(([kg,reps,warm])=>{const t=exInfo(name).t;const s={warm:!!warm,reps:warm?reps:reps+(k%2===1&&reps<15?1:0)};if(kg||t==='w')s.kg=warm?kg:Math.round((kg+inc*Math.floor(k/1.5))*100)/100;if(name==='Tractions'&&k>=3)s.kg=2.5*(k-2);if(!warm&&t==='w')s.rpe=7+(k%3)*0.5;
        if(UNI_DEF.has(name)){s.repsL=s.reps;s.repsR=Math.max(1,s.reps-(k<3?2:1));delete s.reps}return s})}))};
    persist(id)})}
  [78.6,78.3,78.4,78.6,78.8,78.7,79.0,79.1,79.3,79.2,79.5,79.6].forEach((kg,i)=>{const ds=addDays(dstr(m0),-42+i*3+1);if(ds<today()&&!(S.settings.bw||[]).some(x=>x.date===ds))S.settings.bw.push({date:ds,kg,demo:true})});
  for(let i=1;i<=10;i++){const ds=addDays(today(),-i);if(!S.body.journal[ds])S.body.journal[ds]={demo:true,prot:120+((i*37)%55),kcal:2700+((i*173)%500),water:2+((i*3)%4)*0.25,sleep:6.5+((i*7)%4)*0.5}}
  [[-42,{bras:36.5,poitrine:101,taille:82,cuisse:57,epaules:116}],[-14,{bras:37.2,poitrine:102.5,taille:82.5,cuisse:58,epaules:117.5}]].forEach(([o,m])=>{const ds=addDays(today(),o);if(!(S.body.measures||[]).some(x=>x.date===ds))S.body.measures.push({date:ds,...m,demo:true})});
  if(!S.settings.profile.age)S.settings.profile={...S.settings.profile,age:24,height:180};
  persist('settings');persist('body');
}

/* ---------- nutrition : journal alimentaire ---------- */
/* nutriments, dans l'ordre des valeurs : kcal, protéines, glucides, sucres, lipides, saturés, fibres, sel (pour 100 g) */
const NU=[['kcal','Calories','kcal',0],['p','Protéines','g',1],['c','Glucides','g',1],['su','dont sucres','g',1],['f','Lipides','g',1],['sa','dont saturés','g',1],['fi','Fibres','g',1],['na','Sel','g',2]];
const MEALS=['Petit-déjeuner','Déjeuner','Dîner','Collations'];
const MEAL_ART=['au petit-déjeuner','au déjeuner','au dîner','aux collations'];
const DEF_NUTRI={mine:[],recipes:[],fav:[],goals:{mode:'auto',kcal:null,prot:null,carb:null,fat:null},train:{on:false,kcal:200},adapt:false};
function NS(){const n=S.settings.nutri;if(!n||typeof n!=='object'){S.settings.nutri=clone(DEF_NUTRI);return S.settings.nutri}
  for(const k in DEF_NUTRI)if(n[k]==null)n[k]=clone(DEF_NUTRI[k]);return n}
function foodDays(){if(!S.body.food||typeof S.body.food!=='object')S.body.food={};return S.body.food}
const nrm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe').replace(/[^a-z0-9%]+/g,' ').trim();
const r1=x=>Math.round(x*10)/10;
function entNut(e){return e.v.map(x=>(x||0)*e.g/100)}
function sumNut(list){const t=[0,0,0,0,0,0,0,0];list.forEach(e=>entNut(e).forEach((x,i)=>t[i]+=x));return t}
function dayEntries(d){return foodDays()[d]||[]}
function dayKP(d){const E=dayEntries(d);if(E.length){const t=sumNut(E);return{kcal:t[0],prot:t[1],logged:true}}const j=S.body.journal[d]||{};return{kcal:j.kcal||null,prot:j.prot||null,logged:false}}
function isTrainDay(d){if(Object.values(S.workouts).some(w=>w.date===d))return true;if(d<today())return false;const dw=((parseD(d).getDay()+6)%7)+1;return!!(S.settings.plan||{})[dw]}
function adaptiveTdee(){
  const from=addDays(today(),-28),days=[];for(let i=1;i<=28;i++){const d=addDays(today(),-i),E=dayEntries(d);if(E.length){const k=sumNut(E)[0];if(k>800)days.push(k)}}
  const bw=(S.settings.bw||[]).filter(x=>x.date>=from&&!x.demo).sort((a,b)=>a.date<b.date?-1:1);
  if(days.length<10||bw.length<4||daysBetween(bw[0].date,bw[bw.length-1].date)<14)return null;
  const xs=bw.map(x=>daysBetween(bw[0].date,x.date)),ys=bw.map(x=>x.kg),mx=sum(xs)/xs.length,my=sum(ys)/ys.length;
  const slope=sum(xs.map((x,i)=>(x-mx)*(ys[i]-my)))/sum(xs.map(x=>(x-mx)**2)),intake=sum(days)/days.length;
  const tdee=Math.round((intake-slope*7700)/10)*10;if(tdee<1200||tdee>5500)return null;
  return{tdee,intake:Math.round(intake),days:days.length,kgWeek:slope*7};
}
function targets(d){
  const p=S.settings.profile||{},w=latestBw(),N=NS(),G=N.goals||{},gl=GOALS[p.goal]||GOALS.lean;
  let bmr=null,tdee=null;if(w&&p.age&&p.height){bmr=10*w+6.25*p.height-5*p.age+(p.sex==='f'?-161:5);tdee=bmr*(p.activity||1.55)}
  const formula=tdee,ad=adaptiveTdee(),useAd=!!(N.adapt&&ad);if(useAd)tdee=ad.tdee;
  let kcal,prot,fat,carbs;const custom=G.mode==='custom'&&G.kcal>0;
  if(custom){kcal=G.kcal;prot=G.prot||Math.round((w||75)*2);fat=G.fat||Math.round(kcal*0.27/9);carbs=G.carb!=null&&G.carb!==''?G.carb:Math.max(0,Math.round((kcal-prot*4-fat*9)/4))}
  else{if(!tdee||!w)return null;kcal=Math.round((tdee+gl[1])/10)*10;prot=Math.round(w*(p.goal==='cut'?2.2:2));fat=Math.round(w*0.9);carbs=Math.max(0,Math.round((kcal-prot*4-fat*9)/4))}
  let train=false,bonus=0;if(d&&N.train&&N.train.on&&isTrainDay(d)){train=true;bonus=N.train.kcal||200;kcal+=bonus;carbs+=Math.round(bonus/4)}
  return{w,bmr:bmr&&Math.round(bmr),tdee:tdee&&Math.round(tdee),formula:formula&&Math.round(formula),kcal,prot,fat,carbs,
    fiber:Math.max(25,Math.round(kcal/1000*14)),sugar:Math.round(kcal*0.1/4),sat:Math.round(kcal*0.1/9),salt:5,
    water:w?Math.round(w*0.035*10)/10:2.5,rate:gl[2],goal:gl[0],train,bonus,adaptive:useAd,custom};
}
/* aliments : base locale, mes aliments, favoris, récents */
function dbFood(f){return{k:'db:'+f.n,n:f.n,v:f.v,p:f.p,src:'db',a:f.a}}
function foodFromEntry(e){return{k:e.k,n:e.n,b:e.b,v:e.v,p:e.p||(e.u?[e.u]:[]),src:e.src,ns:e.ns,code:e.code}}
function mineFoods(){return NS().mine.map(m=>({k:'mine:'+m.id,n:m.n,b:m.b,v:m.v,p:m.p||[],src:'mine',code:m.code,id:m.id}))}
function recents(meal){
  const map={};for(let i=0;i<60;i++){const d=addDays(today(),-i);dayEntries(d).forEach(e=>{if(!e.k||e.src==='quick')return;const r=map[e.k]||(map[e.k]={f:foodFromEntry(e),n:0,nm:0,g:e.g,u:e.u,q:e.q,last:d});r.n++;if(e.m===meal)r.nm++})}
  return Object.values(map).sort((a,b)=>(b.nm-a.nm)||(b.n-a.n)||(a.last<b.last?1:-1)).slice(0,30);
}
function isFavK(k){return NS().fav.some(f=>f.k===k)}
function searchLocal(q){
  const t=nrm(q).split(' ').filter(Boolean);if(!t.length)return[];
  const pool=[...mineFoods(),...NS().fav,...recents(-1).map(r=>r.f).filter(f=>f.src==='off'),...FOODS.map(dbFood)],seen=new Set(),out=[];
  pool.forEach(f=>{if(seen.has(f.k))return;seen.add(f.k);const hay=nrm(f.n+' '+(f.b||'')+' '+(f.a||''));if(!t.every(w=>hay.includes(w)))return;
    const nn=nrm(f.n);let s=nn.startsWith(t[0])?0:(' '+nn).includes(' '+t[0])?1:2;if(f.src!=='db')s-=0.5;out.push([s,nn.length,f])});
  return out.sort((a,b)=>a[0]-b[0]||a[1]-b[1]).slice(0,40).map(x=>x[2]);
}
/* Open Food Facts : produits de marque (en ligne) */
const OFF_FIELDS='code,product_name,product_name_fr,brands,nutriments,serving_quantity,serving_size,nutrition_grades';
function offFood(p){if(!p)return null;const n=p.nutriments||{};let k=n['energy-kcal_100g'];if(k==null&&n.energy_100g!=null)k=n.energy_100g/4.184;if(k==null)return null;
  const g=x=>{const v=+n[x];return isFinite(v)?Math.max(0,v):0};const name=(p.product_name_fr||p.product_name||'').trim();if(!name)return null;
  const sq=+p.serving_quantity,pp=sq>0&&sq<2000?[['1 portion',sq]]:[];
  return{k:'off:'+p.code,n:name.slice(0,80),b:String(p.brands||'').split(',')[0].trim().slice(0,40),v:[Math.round(k),r1(g('proteins_100g')),r1(g('carbohydrates_100g')),r1(g('sugars_100g')),r1(g('fat_100g')),r1(g('saturated-fat_100g')),r1(g('fiber_100g')),Math.round(g('salt_100g')*100)/100],p:pp,src:'off',code:String(p.code||''),ns:/^[a-e]$/.test(p.nutrition_grades||'')?p.nutrition_grades:null}}
async function offFetch(url){const ac=new AbortController(),t=setTimeout(()=>ac.abort(),15000);try{const r=await fetch(url,{signal:ac.signal});if(!r.ok)throw new Error('http '+r.status);return await r.json()}finally{clearTimeout(t)}}
async function offSearch(q){const j=await offFetch(`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=30&lc=fr&cc=fr&fields=${OFF_FIELDS}`);return(j.products||[]).map(offFood).filter(Boolean)}
async function offBarcode(code){const j=await offFetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${OFF_FIELDS}`);return j&&j.status===1?offFood({...j.product,code}):null}
/* rendu */
const nsBadge=ns=>ns?`<span class="nsc ns-${ns}" aria-label="Nutri-Score ${ns.toUpperCase()}">${ns.toUpperCase()}</span>`:'';
const kc=x=>Math.round(x).toLocaleString('fr-FR');
function uLab(u,q,g){const one=/^1 /.test(u[0]);return(q===1?u[0]:`${fmtN(q,2)} × ${one?u[0].slice(2):u[0]}`)+` · ${fmtN(g,0)} g`}
function qtyLabel(e){if(e.src==='quick')return'ajout rapide';if(e.u&&e.q!=null)return uLab(e.u,e.q,e.g);return`${fmtN(e.g,0)} g`}
function nbar(lab,val,goal,unit,col,kind){const pct=goal?Math.min(100,val/goal*100):0,over=goal&&val>goal*(kind==='max'?1:1.1);
  return`<div class="nb ${over&&kind==='max'?'over':''}" style="--mc:${col}"><span class="lb">${lab}</span><span class="vl">${fmtN(val,unit==='g'&&val<10?1:0)}<span> / ${goal!=null?fmtN(goal,unit==='g'&&goal<10?1:0):'–'} ${unit}${kind==='max'?' max':kind==='min'?' min':''}</span></span><span class="t" aria-hidden="true"><i style="width:${pct}%"></i></span></div>`}
function ringSvg(eaten,goal){const r=52,c=2*Math.PI*r,p=goal?Math.min(1,eaten/goal):0,over=goal&&eaten>goal;
  return`<svg class="ring" viewBox="0 0 128 128" aria-hidden="true"><circle cx="64" cy="64" r="${r}" class="rt"/><circle cx="64" cy="64" r="${r}" class="rv ${over?'over':''}" stroke-dasharray="${(c*p).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 64 64)"/></svg>`}
function vNutri(){
  const d=ui.ndate||today(),E=dayEntries(d),T=sumNut(E),tg=targets(d),N=NS(),j=S.body.journal[d]||{};
  const left=tg?tg.kcal-T[0]:null,isT=d===today();
  const dayLab=isT?"Aujourd'hui":d===addDays(today(),-1)?'Hier':fmtD(d,{weekday:'long',day:'numeric',month:'long'});
  const meals=MEALS.map((mn,m)=>{const L=E.filter(e=>e.m===m),t=sumNut(L);
    return`<section class="card meal" aria-label="${mn}"><div class="meal-h"><h3>${mn}</h3><span class="num">${L.length?kc(t[0])+' kcal':''}</span></div>
      ${L.length?`<p class="mini" style="margin:0">P ${fmtN(t[1],0)} g · G ${fmtN(t[2],0)} g · L ${fmtN(t[4],0)} g</p><ul class="fl">${L.map(e=>`<li><button class="fe" data-a="fedit" data-id="${esc(e.id)}" aria-label="${esc(e.n)}, ${esc(qtyLabel(e))}, ${kc(entNut(e)[0])} kilocalories. Modifier"><span class="fn">${esc(e.n)}${e.b?` <small>${esc(e.b)}</small>`:''}</span><span class="fq">${esc(qtyLabel(e))}</span><span class="fk">${kc(entNut(e)[0])}</span></button></li>`).join('')}</ul>`:''}
      <div class="btn-row meal-f"><button class="btn sm primary" data-a="fadd" data-m="${m}" aria-label="Ajouter un aliment ${MEAL_ART[m]}">+ Ajouter</button>
        ${L.length?`<button class="btn sm" data-a="fsavemeal" data-m="${m}">Enregistrer le repas</button>`:`<button class="btn sm" data-a="fcopy" data-m="${m}" aria-label="Copier le ${mn.toLowerCase()} de la veille">Copier la veille</button>`}</div></section>`}).join('');
  const days=Array.from({length:7},(_,i)=>addDays(d,i-6)),wk=days.map(x=>({d:x,...dayKP(x),tg:targets(x)}));
  const lg=wk.filter(x=>x.kcal),avgK=lg.length?sum(lg.map(x=>x.kcal))/lg.length:null,lp=wk.filter(x=>x.prot),avgP=lp.length?sum(lp.map(x=>x.prot))/lp.length:null;
  const onT=wk.filter(x=>x.kcal&&x.tg&&Math.abs(x.kcal-x.tg.kcal)<=x.tg.kcal*0.1).length,mx=Math.max(1,...wk.map(x=>Math.max(x.kcal||0,x.tg?x.tg.kcal:0)));
  const ad=adaptiveTdee(),p=S.settings.profile,G=N.goals;
  return`<div class="stack">
  <div class="nd-nav"><button class="icon-btn" data-a="nday" data-v="-1" aria-label="Jour précédent">‹</button>
    <label class="nd-d"><span>${esc(dayLab)}</span><input id="n-date" type="date" value="${d}" max="${today()}" aria-label="Choisir le jour"></label>
    <button class="icon-btn" data-a="nday" data-v="1" aria-label="Jour suivant" ${isT?'disabled':''}>›</button></div>
  <section class="card nsum">
    ${tg?`<div class="nsum-top">${art('nutrition','nsum-art')}<div class="ring-w">${ringSvg(T[0],tg.kcal)}<div class="ring-c"><b>${kc(Math.abs(left))}</b><span>${left>=0?'restantes':'en trop'}</span></div></div>
      <div class="nsum-k"><div><span>Objectif</span><b>${kc(tg.kcal)}</b></div><div><span>Mangé</span><b>${kc(T[0])}</b></div>
        ${tg.train?`<p class="tag up" style="margin:0">Jour d'entraînement · +${tg.bonus} kcal</p>`:isTrainDay(d)?`<p class="mini" style="margin:0">Jour d'entraînement</p>`:''}</div></div>`
      :`<div class="nsum-top">${art('nutrition','nsum-art')}<div><span class="eyebrow">Mangé</span><p class="big-k">${kc(T[0])} kcal</p></div></div><p class="small muted" style="margin:0">Remplis ton profil plus bas (ou fixe tes objectifs) pour voir ce qu'il te reste à manger.</p>`}
    <div class="mac">
      ${nbar('Protéines',T[1],tg&&tg.prot,'g','var(--g-pecs)')}
      ${nbar('Glucides',T[2],tg&&tg.carbs,'g','var(--g-jambes)')}
      ${nbar('Lipides',T[4],tg&&tg.fat,'g','var(--g-dos)')}
    </div>
    <details class="custom"><summary>Fibres, sucres, sel…</summary><div class="mac" style="padding-top:8px">
      ${nbar('Fibres',T[6],tg&&tg.fiber,'g','var(--g-epaules)','min')}
      ${nbar('Sucres',T[3],tg&&tg.sugar,'g','var(--g-mobilite)','max')}
      ${nbar('Acides gras saturés',T[5],tg&&tg.sat,'g','var(--g-avbras)','max')}
      ${nbar('Sel',T[7],tg&&tg.salt,'g','var(--g-abdos)','max')}
      ${T[0]>0?`<p class="mini" style="margin:0">Répartition des calories : protéines ${Math.round(T[1]*4/T[0]*100)} % · glucides ${Math.round(T[2]*4/T[0]*100)} % · lipides ${Math.round(T[4]*9/T[0]*100)} %. Repères : sucres et graisses saturées sous 10 % des calories, sel sous 5 g, fibres au moins 25 à 30 g.</p>`:''}
    </div></details>
  </section>
  ${meals}
  <section class="card stack" aria-label="Eau"><div class="meal-h"><h3>Eau</h3><span class="num">${fmtN(j.water||0,2)} / ${fmtN(tg?tg.water:2.5,1)} L</span></div>
    <span class="wbar" aria-hidden="true"><i style="width:${Math.min(100,(j.water||0)/(tg?tg.water:2.5)*100)}%"></i></span>
    <div class="btn-row"><button class="btn sm" data-a="nwater" data-v="0.25">+ 25 cl</button><button class="btn sm" data-a="nwater" data-v="0.5">+ 50 cl</button><button class="btn sm ghost" data-a="nwater" data-v="-0.25" aria-label="Retirer 25 centilitres">− 25 cl</button></div></section>
  <section class="card stack"><div class="section-h" style="margin:0"><h2>7 derniers jours</h2><span class="muted small">${onT} jour${onT>1?'s':''} dans l'objectif</span></div>
    <div class="wk" role="img" aria-label="Calories des 7 derniers jours">${wk.map(x=>`<div class="wk-d ${x.d===d?'cur':''}"><span class="wk-b"><i style="height:${(x.kcal||0)/mx*100}%" class="${x.tg&&x.kcal>x.tg.kcal*1.1?'over':''}"></i>${x.tg?`<em style="bottom:${x.tg.kcal/mx*100}%"></em>`:''}</span><small>${esc(fmtD(x.d,{weekday:'narrow'}))}</small><small class="num">${x.kcal?fmtN(x.kcal/1000,1)+'k':'–'}</small></div>`).join('')}</div>
    <p class="small" style="margin:0">Moyenne : <b>${avgK?kc(avgK)+' kcal':'–'}</b> · <b>${avgP?Math.round(avgP)+' g':'–'}</b> de protéines par jour${tg?` (objectif ${kc(tg.kcal)} kcal · ${tg.prot} g)`:''}.</p></section>
  <section class="card stack" id="n-goals"><h2>Mes objectifs</h2>
    ${tg?`<div class="tgt">
      <div class="rec"><span>Calories</span><b>${kc(tg.kcal)}</b><small>${tg.custom?'fixées par toi':tg.adaptive?'dépense estimée '+kc(tg.tdee):'maintien '+kc(tg.tdee)+' kcal'}</small></div>
      <div class="rec"><span>Protéines</span><b>${tg.prot} g</b><small>${tg.w?fmtN(tg.prot/tg.w,1)+' g/kg':''}</small></div>
      <div class="rec"><span>Glucides</span><b>${tg.carbs} g</b><small>carburant de l'entraînement</small></div>
      <div class="rec"><span>Lipides</span><b>${tg.fat} g</b><small>hormones, santé</small></div></div>`:''}
    <div class="seg" role="group" aria-label="Mode de calcul"><button data-a="ngmode" data-v="auto" aria-pressed="${G.mode!=='custom'}">Calcul automatique</button><button data-a="ngmode" data-v="custom" aria-pressed="${G.mode==='custom'}">Mes chiffres</button></div>
    ${G.mode==='custom'?`<div class="grid2">
      <label class="field"><span>Calories (kcal)</span><input id="ng-kcal" inputmode="numeric" value="${G.kcal??''}" placeholder="2 800"></label>
      <label class="field"><span>Protéines (g)</span><input id="ng-prot" inputmode="numeric" value="${G.prot??''}" placeholder="${tg?tg.prot:160}"></label>
      <label class="field"><span>Lipides (g)</span><input id="ng-fat" inputmode="numeric" value="${G.fat??''}" placeholder="${tg?tg.fat:75}"></label>
      <label class="field"><span>Glucides (g)</span><input id="ng-carb" inputmode="numeric" value="${G.carb??''}" placeholder="le reste"></label></div>
      <p class="mini" style="margin:0">Laisse les glucides vides : ils prennent les calories qui restent après les protéines et les lipides.</p>`
    :`<p class="small muted" style="margin:0">${tg?`${esc(tg.goal)} : vise ${tg.rate[0]>0?'+':''}${fmtN(tg.rate[0],2)} à ${tg.rate[1]>0?'+':''}${fmtN(tg.rate[1],2)} % du poids par semaine. `:''}Formule Mifflin-St Jeor avec ton poids le plus récent (onglet Corps), 2 g de protéines par kg, 0,9 g de lipides par kg, le reste en glucides.</p>
    <div class="grid2">
      <label class="field"><span>Sexe</span><select id="pf-sex"><option value="h" ${p.sex==='h'?'selected':''}>Homme</option><option value="f" ${p.sex==='f'?'selected':''}>Femme</option></select></label>
      <label class="field"><span>Âge</span><input id="pf-age" inputmode="numeric" value="${p.age??''}" placeholder="25"></label>
      <label class="field"><span>Taille (cm)</span><input id="pf-height" inputmode="numeric" value="${p.height??''}" placeholder="178"></label>
      <label class="field"><span>Objectif</span><select id="pf-goal">${Object.entries(GOALS).map(([k,v])=>`<option value="${k}" ${p.goal===k?'selected':''}>${v[0]}</option>`).join('')}</select></label>
    </div>
    <label class="field"><span>Activité</span><select id="pf-act">${ACTS.map(([v,l])=>`<option value="${v}" ${p.activity===v?'selected':''}>${l}</option>`).join('')}</select></label>
    ${latestBw()?'':'<p class="small" style="margin:0"><b>Il manque ton poids :</b> ajoute une pesée dans l’onglet Corps.</p>'}
    <div class="adapt">${ad?`<p class="small" style="margin:0"><b>Dépense réelle estimée : ${kc(ad.tdee)} kcal par jour.</b> Calculée sur ${ad.days} jours de journal (${kc(ad.intake)} kcal en moyenne) et l'évolution de ton poids (${ad.kgWeek>0?'+':''}${fmtN(ad.kgWeek,2)} kg par semaine).${tg&&tg.formula?` La formule donnait ${kc(tg.formula)} kcal.`:''}</p>${sw('n-adapt',N.adapt,'Utiliser ma dépense estimée','Plus juste que la formule : elle suit ton vrai métabolisme')}`
      :`<p class="mini" style="margin:0"><b>Dépense réelle estimée :</b> disponible après 10 jours de journal et 4 pesées sur 2 semaines. Le carnet compare ce que tu manges à l'évolution de ton poids pour trouver ta vraie dépense.</p>`}</div>`}
    ${sw('n-train',N.train.on,"Plus de glucides les jours d'entraînement",'Les jours de séance (faite ou prévue dans ta semaine type)')}
    ${aiKey()?`<div class="adapt"><p class="small" style="margin:0"><b>Analyse photo :</b> clé API enregistrée sur ce téléphone.</p><button class="btn sm" data-a="phkeydel">Effacer la clé</button></div>`:''}
    ${N.train.on?`<label class="field"><span>Bonus des jours d'entraînement</span><select id="n-trainkcal">${[100,150,200,250,300,400].map(v=>`<option value="${v}" ${v===N.train.kcal?'selected':''}>+${v} kcal (≈ ${Math.round(v/4)} g de glucides)</option>`).join('')}</select></label>`:''}
  </section>
  </div>`;
}
/* feuilles : recherche, quantité, scanner, ajout rapide, nouvel aliment, repas enregistré */
function fRow(f,i,extra){const v=f.v;return`<li class="fr"><button class="fr-m" data-a="fpick" data-i="${i}"><span class="fn">${esc(f.n)}${f.b?` <small>${esc(f.b)}</small>`:''} ${nsBadge(f.ns)}</span><span class="mini">${extra?esc(extra)+' · ':''}${kc(v[0])} kcal · P ${fmtN(v[1],1)} · G ${fmtN(v[2],1)} · L ${fmtN(v[4],1)} /100 g</span></button><button class="fr-q" data-a="fqadd" data-i="${i}" aria-label="Ajouter ${esc(f.n)}, ${esc(defQty(f).lab)}">+</button></li>`}
function defQty(f,r){if(r&&r.g){return{g:r.g,u:r.u,q:r.q,lab:r.u&&r.q!=null?uLab(r.u,r.q,r.g):`${fmtN(r.g,0)} g`}}
  const p=(f.p||[])[0];return p?{g:p[1],u:p,q:1,lab:uLab(p,1,p[1])}:{g:100,lab:'100 g'}}
function foodList(){const s=ui.sheet,q=(s.q||'').trim();s.items=[];s.rq=[];let h='';
  const add=(f,extra,r)=>{s.items.push(f);s.rq.push(r||null);return fRow(f,s.items.length-1,extra||(r?defQty(f,r).lab:''))};
  if(q){const L=searchLocal(q);h+=L.length?`<ul class="fl2">${L.map(f=>add(f,f.src==='mine'?'mon aliment':f.src==='off'?'déjà utilisé':'')).join('')}</ul>`:`<p class="small muted">Rien dans la base du carnet pour « ${esc(q)} ».</p>`;
    h+=`<div id="fd-off">${s.off&&s.off.q===q?(s.off.err?`<p class="small" role="alert">${esc(s.off.err)}</p>`:s.off.list?`<h3 class="fd-h">Produits de marque</h3>${s.off.list.length?`<ul class="fl2">${s.off.list.map(f=>add(f)).join('')}</ul>`:'<p class="small muted">Aucun produit trouvé.</p>'}`:'<p class="small muted" aria-live="polite">Recherche dans Open Food Facts…</p>'):`<button class="btn block" data-a="foff">Chercher « ${esc(q)} » dans les produits de marque</button><p class="mini" style="margin:4px 0 0">Open Food Facts : plus de 3 millions de produits du commerce. Il faut du réseau.</p>`}</div>`;return h}
  const tab=s.tab||'rec';
  if(tab==='rec'){const R=recents(s.m);h=R.length?`<ul class="fl2">${R.map(r=>add(r.f,null,r)).join('')}</ul>`:'<p class="small muted">Les aliments que tu ajoutes apparaîtront ici, en commençant par ceux que tu prends le plus souvent à ce repas.</p>'}
  else if(tab==='fav'){const L=NS().fav;h=L.length?`<ul class="fl2">${L.map(f=>add(f)).join('')}</ul>`:'<p class="small muted">Touche ☆ dans la fiche d’un aliment pour le mettre en favori.</p>'}
  else if(tab==='mine'){const L=mineFoods();h=(L.length?`<ul class="fl2">${L.map(f=>add(f)).join('')}</ul>`:'<p class="small muted">Crée tes aliments à partir de leur étiquette : ils seront toujours là, même sans réseau.</p>')+`<button class="btn block" data-a="fnew">Créer un aliment</button>`}
  else if(tab==='rcp'){const L=NS().recipes;h=L.length?`<ul class="fl2">${L.map(r=>{const t=sumNut(r.items);return`<li class="fr"><button class="fr-m" data-a="frcp" data-id="${esc(r.id)}"><span class="fn">${esc(r.n)}</span><span class="mini">${r.items.length} aliment${r.items.length>1?'s':''} · ${kc(t[0])} kcal · P ${fmtN(t[1],0)} g</span></button><button class="fr-q del" data-a="frcpdel" data-id="${esc(r.id)}" aria-label="Supprimer le repas ${esc(r.n)}">✕</button></li>`}).join('')}</ul>`:'<p class="small muted">Après un repas, touche « Enregistrer le repas » : tu pourras le remettre en un geste (ton petit-déj habituel, ton shaker…).</p>'}
  return h}
function sheetFood(s,head){const tab=s.tab||'rec';
  return head(`Ajouter ${MEAL_ART[s.m]}`)+`<div class="fd-s"><input id="fd-q" type="search" class="in" placeholder="Chercher : riz, skyr, poulet…" value="${esc(s.q||'')}" aria-label="Chercher un aliment" autocomplete="off" enterkeyhint="search">
    <button class="btn" data-a="fscan" aria-label="Scanner un code-barres"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 7V4h3M21 7V4h-3M3 17v3h3M21 17v3h-3M7 8v8M10 8v8M13 8v8M17 8v8"/></svg></button></div>
    ${s.q?'':`<button class="btn block ph-open" data-a="fphoto"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>Photo du plat : calcul automatique</button>`}
    ${s.q?'':`<div class="seg" role="group" aria-label="Listes">${[['rec','Récents'],['fav','Favoris'],['mine','Mes aliments'],['rcp','Mes repas']].map(([k,l])=>`<button data-a="ftab" data-v="${k}" aria-pressed="${tab===k}">${l}</button>`).join('')}</div>`}
    <div id="fd-list">${foodList()}</div>
    <div class="btn-row"><button class="btn sm" data-a="fquick">Ajout rapide (kcal)</button>${tab!=='mine'||s.q?'<button class="btn sm" data-a="fnew">Créer un aliment</button>':''}</div>`}
function qtyUnits(f){return[['g',1],...(f.p||[]).filter(x=>x&&x[1]>0)]}
function sheetQty(s,head){const f=s.f,U=qtyUnits(f),ui0=s.ui||0,u=U[ui0],g=s.amt!=null?s.amt*u[1]:0,v=f.v.map(x=>x*g/100),fav=isFavK(f.k);
  return head(s.eid?'Modifier':'Quantité',!s.eid&&s.prev)+`<div class="fq-h"><div><p class="fq-n">${esc(f.n)} ${nsBadge(f.ns)}</p>${f.b?`<p class="mini" style="margin:0">${esc(f.b)}</p>`:''}</div>${f.src!=='quick'&&f.k?`<button class="icon-btn" data-a="ffav" aria-pressed="${fav}" aria-label="${fav?'Retirer des favoris':'Ajouter aux favoris'}">${fav?'★':'☆'}</button>`:''}</div>
    <div class="row"><label class="field" style="flex:1"><span>Quantité</span><input id="fq-n" inputmode="decimal" value="${fmtIn(s.amt)}" autocomplete="off"></label>
      <label class="field" style="flex:1.4"><span>Unité</span><select id="fq-u">${U.map((x,i)=>`<option value="${i}" ${i===ui0?'selected':''}>${esc(x[0])}${i?` (${fmtN(x[1],0)} g)`:''}</option>`).join('')}</select></label></div>
    <div class="fq-quick">${(ui0===0?[50,100,150,200,250]:[0.5,1,1.5,2,3]).map(x=>`<button class="btn sm" data-a="fqset" data-v="${x}">${fmtIn(x)}${ui0===0?' g':''}</button>`).join('')}</div>
    <div class="fq-p" id="fq-p">${qtyPreview(v,g)}</div>
    <label class="field"><span>Repas</span><select id="fq-m">${MEALS.map((mn,i)=>`<option value="${i}" ${i===s.m?'selected':''}>${mn}</option>`).join('')}</select></label>
    <div class="btn-row">${s.eid?`<button class="btn danger" data-a="fdel">Supprimer</button>`:''}<button class="btn primary" data-a="fqok" style="flex:1">${s.eid?'Enregistrer':'Ajouter'}</button></div>`}
function qtyPreview(v,g){return`<div class="fq-k"><b>${kc(v[0])}</b> kcal <span class="muted">pour ${fmtN(g,0)} g</span></div><div class="fq-m"><span><b>${fmtN(v[1],1)}</b> g protéines</span><span><b>${fmtN(v[2],1)}</b> g glucides</span><span><b>${fmtN(v[4],1)}</b> g lipides</span></div><p class="mini" style="margin:0">Fibres ${fmtN(v[6],1)} g · sucres ${fmtN(v[3],1)} g · saturés ${fmtN(v[5],1)} g · sel ${fmtN(v[7],2)} g</p>`}
function sheetScan(s,head){return head('Scanner un code-barres',s.prev)+`<div class="scan"><video id="sc-v" playsinline muted aria-label="Caméra"></video><span class="scan-l" aria-hidden="true"></span></div>
  <p class="small" id="sc-st" role="status" style="margin:0">${esc(s.st||'Démarrage de la caméra…')}</p>
  <div class="row"><label class="field" style="flex:1"><span>Ou tape le code</span><input id="sc-code" inputmode="numeric" placeholder="3017620422003" autocomplete="off"></label><button class="btn" data-a="fcode" style="flex:0 0 auto">Chercher</button></div>`}
function sheetQuick(s,head){return head('Ajout rapide',s.prev)+`<p class="small muted" style="margin:0">Quand tu connais juste les calories (resto, plat préparé…). Les macros sont facultatives.</p>
  <label class="field"><span>Nom</span><input id="qk-n" placeholder="Repas au resto" autocomplete="off"></label>
  <div class="grid2"><label class="field"><span>Calories (kcal)</span><input id="qk-k" inputmode="numeric"></label><label class="field"><span>Protéines (g)</span><input id="qk-p" inputmode="decimal"></label>
  <label class="field"><span>Glucides (g)</span><input id="qk-c" inputmode="decimal"></label><label class="field"><span>Lipides (g)</span><input id="qk-f" inputmode="decimal"></label></div>
  <button class="btn primary" data-a="fquickok">Ajouter ${MEAL_ART[s.m]}</button>`}
function sheetNew(s,head){return head('Créer un aliment',s.prev)+`<p class="small muted" style="margin:0">Recopie l'étiquette (valeurs <b>pour 100 g</b> ou 100 ml).</p>
  <label class="field"><span>Nom</span><input id="nf-n" value="${esc(s.n||'')}" placeholder="Skyr vanille" autocomplete="off"></label>
  <label class="field"><span>Marque (facultatif)</span><input id="nf-b" autocomplete="off"></label>
  <div class="grid2">${NU.map(([k,l,u])=>`<label class="field"><span>${l} (${u})</span><input id="nf-${k}" inputmode="decimal"></label>`).join('')}</div>
  <div class="grid2"><label class="field"><span>Portion (facultatif)</span><input id="nf-pn" placeholder="1 pot"></label><label class="field"><span>Poids de la portion (g)</span><input id="nf-pg" inputmode="decimal" placeholder="150"></label></div>
  <label class="field"><span>Code-barres (facultatif)</span><input id="nf-code" inputmode="numeric" value="${esc(s.code||'')}"></label>
  <button class="btn primary" data-a="fnewok">Enregistrer l'aliment</button>`}
const NSHEETS={food:sheetFood,fqty:sheetQty,fscan:sheetScan,fquick:sheetQuick,fnew:sheetNew,
  fsavemeal:(s,head)=>head('Enregistrer le repas')+`<label class="field"><span>Nom du repas</span><input id="rc-n" value="${esc(s.name||'')}" autocomplete="off"></label><p class="small muted" style="margin:0">${s.items.length} aliment${s.items.length>1?'s':''} · ${kc(sumNut(s.items)[0])} kcal. Tu le retrouveras dans « Mes repas » quand tu ajoutes un aliment.</p><button class="btn primary" data-a="frcpok">Enregistrer</button>`};
/* actions */
function openQty(f,m,r,prev){const U=qtyUnits(f);let ui0=0,amt=100;const dq=defQty(f,r);if(dq.u){const k=U.findIndex(x=>x[0]===dq.u[0]);if(k>0){ui0=k;amt=dq.q}else amt=dq.g}else amt=dq.g;
  ui.sheet={type:'fqty',f,m,ui:ui0,amt,prev};renderSheet();const n=$('#fq-n');if(n)try{n.focus();n.select()}catch(e){}}
function addEntry(f,m,g,u,q,d){const day=d||ui.ndate||today(),FD=foodDays();const e={id:'f'+newId(),k:f.k||null,n:f.n,b:f.b||'',m,g:Math.round(g*10)/10,v:f.v,src:f.src||'db'};
  if(u&&q!=null){e.u=u;e.q=q}if(f.p&&f.p.length)e.p=f.p;if(f.ns)e.ns=f.ns;if(f.code)e.code=f.code;FD[day]=[...(FD[day]||[]),e];persist('body');return e}
function findEntry(id){for(const d in foodDays()){const i=foodDays()[d].findIndex(e=>e.id===id);if(i>=0)return[d,i]}return null}
let scanReader=null;
function stopScan(){try{scanReader&&scanReader.reset()}catch(e){}scanReader=null;const v=$('#sc-v');if(v&&v.srcObject){v.srcObject.getTracks().forEach(t=>t.stop());v.srcObject=null}}
function loadZxing(){return window.ZXing?Promise.resolve():new Promise((res,rej)=>{const sc=document.createElement('script');sc.src='vendor/zxing.min.js';sc.onload=res;sc.onerror=()=>rej(new Error('lib'));document.head.appendChild(sc)})}
function scanStatus(t){const el=$('#sc-st');if(el)el.textContent=t;if(ui.sheet&&ui.sheet.type==='fscan')ui.sheet.st=t}
async function startScan(){
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){scanStatus('La caméra n’est pas disponible ici : tape le code sous le produit.');return}
  try{await loadZxing()}catch(e){scanStatus('Le lecteur ne s’est pas chargé (réseau ?). Tape le code sous le produit.');return}
  if(!ui.sheet||ui.sheet.type!=='fscan')return;
  const Z=window.ZXing,hints=new Map();hints.set(Z.DecodeHintType.POSSIBLE_FORMATS,[Z.BarcodeFormat.EAN_13,Z.BarcodeFormat.EAN_8,Z.BarcodeFormat.UPC_A,Z.BarcodeFormat.UPC_E]);
  scanReader=new Z.BrowserMultiFormatReader(hints,300);
  try{await scanReader.decodeFromConstraints({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}},'sc-v',(res)=>{if(res&&scanReader){const code=res.getText();buzz(60);stopScan();lookupCode(code)}});
    scanStatus('Vise le code-barres, bien à plat et éclairé.')}
  catch(e){stopScan();scanStatus(e&&e.name==='NotAllowedError'?'Accès à la caméra refusé. Autorise-le dans Réglages › Safari › Caméra, ou tape le code.':'Caméra indisponible. Tape le code sous le produit.')}
}
async function lookupCode(code){code=String(code||'').replace(/\D/g,'');if(code.length<6){toast('Code-barres incomplet.');return}
  const m=ui.sheet&&ui.sheet.m!=null?ui.sheet.m:0,mine=mineFoods().find(f=>f.code===code);if(mine){openQty(mine,m);return}
  const prev=recents(-1).map(r=>r.f).find(f=>f.code===code)||NS().fav.find(f=>f.code===code);if(prev){openQty(prev,m);return}
  scanStatus(`Code ${code} : recherche du produit…`);
  try{const f=await offBarcode(code);if(!ui.sheet)return;if(f){openQty(f,m);return}
    ui.sheet={type:'fnew',m,code,prev:{type:'food',m}};renderSheet();toast('Produit inconnu : recopie son étiquette, il sera gardé dans tes aliments.')}
  catch(e){scanStatus('Pas de réseau : impossible de chercher ce produit. Réessaie, ou crée-le à la main.')}
}
const NA={
  ntab:()=>{ui.tab='nutri';ui.sheet=null;render();window.scrollTo(0,0);try{history.replaceState(null,'','#nutri')}catch(err){}},
  nday:el=>{const d=addDays(ui.ndate||today(),+el.dataset.v);ui.ndate=d>=today()?null:d;render()},
  fadd:el=>{ui.sheet={type:'food',m:+el.dataset.m,tab:'rec',q:''};renderSheet();const q=$('#fd-q');if(q&&!isIOS())q.focus()},
  ftab:el=>{ui.sheet.tab=el.dataset.v;ui.sheet._focus=false;renderSheet();ui.sheet._focus=true},
  fpick:el=>{const s=ui.sheet,f=s.items[+el.dataset.i];if(f)openQty(f,s.m,s.rq[+el.dataset.i],{...s,_focus:true})},
  fqadd:el=>{const s=ui.sheet,i=+el.dataset.i,f=s.items[i];if(!f)return;const dq=defQty(f,s.rq[i]);addEntry(f,s.m,dq.g,dq.u,dq.q);buzz(30);toast(`${f.n} : ${dq.lab} ajouté.`);render(true);el.closest('.fr').classList.add('added')},
  foff:async()=>{const s=ui.sheet,q=(s.q||'').trim();if(!q)return;s.off={q};$('#fd-list').innerHTML=foodList();
    try{const L=await offSearch(q);if(ui.sheet!==s||s.q.trim()!==q)return;s.off={q,list:L}}catch(e){if(ui.sheet!==s)return;s.off={q,err:navigator.onLine===false?'Pas de réseau : la recherche de produits de marque a besoin d’internet. La base du carnet, tes aliments et tes repas marchent hors ligne.':'Open Food Facts ne répond pas pour le moment. Réessaie dans un instant, ou scanne le code-barres.'}}
    const l=$('#fd-list');if(l)l.innerHTML=foodList();announce(s.off.list?`${s.off.list.length} produits trouvés.`:'Recherche impossible.')},
  fqset:el=>{ui.sheet.amt=+el.dataset.v;ui.sheet._focus=false;renderSheet();ui.sheet._focus=true},
  fqok:()=>{const s=ui.sheet,U=qtyUnits(s.f),u=U[s.ui||0],amt=pn($('#fq-n').value),m=+$('#fq-m').value;if(!amt||amt<=0){toast('Entre une quantité.');return}
    const g=amt*u[1],ux=(s.ui||0)>0?u:null;
    if(s.eid){const fe=findEntry(s.eid);if(fe){const[d,i]=fe,e=foodDays()[d][i];e.g=Math.round(g*10)/10;e.m=m;if(ux){e.u=ux;e.q=amt}else{delete e.u;delete e.q}persist('body')}ui.sheet=null;renderSheet();render();toast('Modifié.');return}
    addEntry(s.f,m,g,ux,ux?amt:null);buzz(30);const back=s.prev;ui.sheet=back&&back.type==='food'?{...back,q:'',off:null,m}:null;renderSheet();render(true);toast(`${s.f.n} ajouté ${MEAL_ART[m]}.`);const q=$('#fd-q');if(q&&ui.sheet)q.value=''},
  fedit:el=>{const fe=findEntry(el.dataset.id);if(!fe)return;const[d,i]=fe,e=foodDays()[d][i];
    if(e.src==='quick'){askConfirm(e.n,`${kc(e.v[0])} kcal · P ${fmtN(e.v[1],0)} g · G ${fmtN(e.v[2],0)} g · L ${fmtN(e.v[4],0)} g`,'Supprimer',()=>{foodDays()[d].splice(i,1);persist('body');ui.sheet=null;renderSheet();render()});return}
    const f=foodFromEntry(e),U=qtyUnits(f);let ui0=0,amt=e.g;if(e.u){const k=U.findIndex(x=>x[0]===e.u[0]);if(k>0){ui0=k;amt=e.q}}
    ui.sheet={type:'fqty',f,m:e.m,ui:ui0,amt,eid:e.id};renderSheet()},
  fdel:()=>{const fe=findEntry(ui.sheet.eid);if(fe){const[d,i]=fe,e=foodDays()[d].splice(i,1)[0];persist('body');ui.sheet=null;renderSheet();render();toast(`${e.n} supprimé.`,()=>{foodDays()[d]=[...(foodDays()[d]||[]),e];persist('body');render()})}},
  ffav:()=>{const f=ui.sheet.f,N=NS();if(isFavK(f.k))N.fav=N.fav.filter(x=>x.k!==f.k);else N.fav=[{k:f.k,n:f.n,b:f.b||'',v:f.v,p:f.p||[],src:f.src,ns:f.ns||null,code:f.code||''},...N.fav].slice(0,100);persist('settings');ui.sheet._focus=false;renderSheet();ui.sheet._focus=true;toast(isFavK(f.k)?'Ajouté aux favoris.':'Retiré des favoris.')},
  fcopy:el=>{const m=+el.dataset.m,d=ui.ndate||today();let src=null;for(let i=1;i<=7&&!src;i++){const L=dayEntries(addDays(d,-i)).filter(e=>e.m===m);if(L.length)src=[addDays(d,-i),L]}
    if(!src){toast(`Rien à copier : pas de ${MEALS[m].toLowerCase()} noté ces 7 derniers jours.`);return}
    const FD=foodDays(),add=src[1].map(e=>({...clone(e),id:'f'+newId()}));FD[d]=[...(FD[d]||[]),...add];persist('body');render();
    toast(`${add.length} aliment${add.length>1?'s':''} copié${add.length>1?'s':''} (${fmtD(src[0],{weekday:'long'})}).`,()=>{const ids=new Set(add.map(e=>e.id));FD[d]=FD[d].filter(e=>!ids.has(e.id));persist('body');render()})},
  fsavemeal:el=>{const m=+el.dataset.m,L=dayEntries(ui.ndate||today()).filter(e=>e.m===m);ui.sheet={type:'fsavemeal',m,items:clone(L),name:MEALS[m]+' habituel'};renderSheet();const n=$('#rc-n');if(n)n.select()},
  frcpok:()=>{const s=ui.sheet,n=($('#rc-n').value||'').trim()||MEALS[s.m];NS().recipes.unshift({id:'r'+newId(),n,items:s.items.map(e=>{const x={...e};delete x.id;delete x.m;return x})});persist('settings');ui.sheet=null;renderSheet();toast(`« ${n} » enregistré dans Mes repas.`)},
  frcp:el=>{const r=NS().recipes.find(x=>x.id===el.dataset.id),s=ui.sheet;if(!r)return;const d=ui.ndate||today(),FD=foodDays();FD[d]=[...(FD[d]||[]),...r.items.map(e=>({...clone(e),id:'f'+newId(),m:s.m}))];persist('body');ui.sheet=null;renderSheet();render();toast(`${r.n} ajouté ${MEAL_ART[s.m]}.`)},
  frcpdel:el=>{const N=NS(),r=N.recipes.find(x=>x.id===el.dataset.id);N.recipes=N.recipes.filter(x=>x.id!==el.dataset.id);persist('settings');$('#fd-list').innerHTML=foodList();toast(`${r?r.n:'Repas'} supprimé.`,()=>{if(r){N.recipes.unshift(r);persist('settings');const l=$('#fd-list');if(l)l.innerHTML=foodList()}})},
  fscan:()=>{const s=ui.sheet;ui.sheet={type:'fscan',m:s?s.m:0,prev:s&&s.type==='food'?s:null};renderSheet();startScan()},
  fcode:()=>{const c=($('#sc-code').value||'').trim();stopScan();lookupCode(c)},
  fquick:()=>{const s=ui.sheet;ui.sheet={type:'fquick',m:s.m,prev:s};renderSheet();const k=$('#qk-k');if(k)k.focus()},
  fquickok:()=>{const s=ui.sheet,k=pn($('#qk-k').value);if(!k||k<=0){toast('Entre au moins les calories.');return}
    const v=[k,pn($('#qk-p').value)||0,pn($('#qk-c').value)||0,0,pn($('#qk-f').value)||0,0,0,0],n=($('#qk-n').value||'').trim()||'Ajout rapide';
    addEntry({n,v,src:'quick'},s.m,100);ui.sheet=null;renderSheet();render();toast(`${n} : ${kc(k)} kcal ajoutées.`)},
  fnew:()=>{const s=ui.sheet;ui.sheet={type:'fnew',m:s?s.m:0,n:s&&s.q||'',prev:s};renderSheet()},
  fnewok:()=>{const s=ui.sheet,n=($('#nf-n').value||'').trim();if(!n){toast('Donne un nom à l’aliment.');return}
    const v=NU.map(([k])=>Math.max(0,pn($('#nf-'+k).value)||0));if(!v[0]&&(v[1]||v[2]||v[4]))v[0]=Math.round(v[1]*4+v[2]*4+v[4]*9);if(!v[0]){toast('Entre au moins les calories pour 100 g.');return}
    if(v[3]>v[2])v[3]=v[2];if(v[5]>v[4])v[5]=v[4];
    const pg=pn($('#nf-pg').value),pnm=($('#nf-pn').value||'').trim()||'1 portion',m={id:newId(),n,b:($('#nf-b').value||'').trim(),v,p:pg>0?[[pnm,pg]]:[],code:($('#nf-code').value||'').replace(/\D/g,'')};
    NS().mine.unshift(m);persist('settings');toast(`${n} ajouté à tes aliments.`);const f=mineFoods().find(x=>x.id===m.id);openQty(f,s.m,null,s.prev&&s.prev.type==='food'?s.prev:null)},
  nwater:el=>{const d=ui.ndate||today(),j=S.body.journal[d]={...(S.body.journal[d]||{})};delete j.demo;j.water=Math.max(0,Math.round(((j.water||0)+(+el.dataset.v))*100)/100);persist('body');render();announce(`Eau : ${fmtN(j.water,2)} litre${j.water>=2?'s':''}`)},
  ngmode:el=>{NS().goals={...NS().goals,mode:el.dataset.v};if(el.dataset.v==='custom'&&!NS().goals.kcal){const tg=targets();if(tg)Object.assign(NS().goals,{kcal:tg.kcal,prot:tg.prot,fat:tg.fat,carb:null})}persist('settings');render()},
};
function nutriInput(e){const t=e.target,s=ui.sheet;
  if(t.id==='fd-q'&&s&&s.type==='food'){const had=!!s.q;s.q=t.value;if(had!==!!s.q){s._focus=false;renderSheet();s._focus=true;const q=$('#fd-q');if(q){q.focus();const n=q.value.length;try{q.setSelectionRange(n,n)}catch(err){}}}else $('#fd-list').innerHTML=foodList();return true}
  if(t.id==='fq-n'&&s&&s.type==='fqty'){s.amt=pn(t.value);const U=qtyUnits(s.f),g=(s.amt||0)*U[s.ui||0][1];$('#fq-p').innerHTML=qtyPreview(s.f.v.map(x=>x*g/100),g);return true}
  return false}
function nutriChange(e){const t=e.target,s=ui.sheet;
  if(t.id==='fq-u'&&s){const U=qtyUnits(s.f),old=U[s.ui||0][1]*(s.amt||0),k=+t.value;s.ui=k;s.amt=k===0?Math.round(old)||100:Math.round(old/U[k][1]*100)/100||1;s._focus=false;renderSheet();s._focus=true;return true}
  if(t.id==='fq-m'&&s){s.m=+t.value;return true}
  if(t.id==='n-date'){ui.ndate=t.value&&t.value<today()?t.value:null;render();return true}
  if(t.id==='n-adapt'){NS().adapt=t.checked;persist('settings');render();toast(t.checked?'Objectif calculé sur ta dépense réelle estimée.':'Objectif calculé avec la formule.');return true}
  if(t.id==='n-train'){NS().train={...NS().train,on:t.checked};persist('settings');render();return true}
  if(t.id==='n-trainkcal'){NS().train={...NS().train,kcal:+t.value};persist('settings');render();return true}
  if(/^ng-(kcal|prot|fat|carb)$/.test(t.id)){const v=pn(t.value);NS().goals={...NS().goals,[t.id.slice(3)]:v&&v>0?Math.round(v):null};persist('settings');render();return true}
  return false}
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='fd-q'){e.preventDefault();A.foff()}if(e.key==='Enter'&&e.target.id==='sc-code'){e.preventDefault();A.fcode()}if(e.key==='Enter'&&e.target.id==='fq-n'){e.preventDefault();A.fqok()}});
Object.assign(A,NA);
Object.assign(NSHEETS,{swap:sheetSwap,backup:sheetBackup});
Object.assign(A,{
  dlgo:el=>{const mon=el.dataset.v==='mon';let f=today();if(mon){f=dstr(monday(new Date()));f=addDays(f,7)}S.settings.deload={...(S.settings.deload||{}),from:f,to:addDays(f,6),snooze:null};persist('settings');toast(mon?'Semaine légère prévue lundi.':'Semaine légère lancée : tes objectifs sont allégés.');render()},
  dlno:()=>{S.settings.deload={...(S.settings.deload||{}),snooze:addDays(today(),10)};persist('settings');render()},
  dlstop:()=>{const x=S.settings.deload||{};S.settings.deload=x.from&&x.from<today()?{...x,to:addDays(today(),-1)}:{from:null,to:null,snooze:null};persist('settings');toast('Tes charges normales sont de retour.');render()},
  cmmode:el=>{ui.cm.mode=el.dataset.v;carteUpd(`[data-a="cmmode"][data-v="${el.dataset.v}"]`)},
  cmsel:el=>{const m=el.dataset.m;ui.cm.m=ui.cm.m===m?null:m;carteUpd(`[data-a="cmsel"][data-m="${m}"]`)},
  cmex:el=>{ui.sheet={type:'picker',q:'',g:'',sel:[],m:el.dataset.m,browse:!S.active};renderSheet()},
  swap:el=>{const i=cardIdx(el);syncFromScreen();ui.sheet={type:'swap',i,name:S.active.exercises[i].name,e:''};renderSheet()},
  sweq:el=>{ui.sheet.e=el.dataset.e;$('#sw-e').innerHTML=swEq();$('#sw-l').innerHTML=swList()},
  swdo:el=>doSwap(ui.sheet.i,el.dataset.name),
  swfrom:el=>{const p=ui.sheet.prev;doSwap(p.type==='swap'?p.i:p.swap,el.dataset.name)},
  swall:()=>{const s=ui.sheet;ui.sheet={type:'picker',q:'',g:'',sel:[],swap:s.i,prev:s};renderSheet()},
  bk:()=>{bkFile=null;ui.sheet={type:'backup'};renderSheet();const s=ui.sheet;backupText().then(r=>{bkFile=r;if(ui.sheet===s)renderSheet()}).catch(()=>toast("La sauvegarde n'a pas pu être préparée. Réessaie."))},
  bkgo:async()=>{if(!bkFile)return;if(await doExport(`carnet-de-fonte-${today()}.json`,bkFile.text,'application/json')){S.settings.backup={last:Date.now(),snooze:0};persist('settings');if(ui.sheet&&ui.sheet.type==='backup')ui.sheet=null;toast('Sauvegarde faite.');render()}},
  bklater:()=>{S.settings.backup={...BK(),snooze:Date.now()+3*864e5};persist('settings');render()},
  bkics:()=>doExport('sauvegarde-carnet.ics',icsBackup(),'text/calendar'),
  demov:el=>{if(!ui.sheet)return;ui.sheet.view=el.dataset.v;const w=$('#demo-w');if(!w)return;w.outerHTML=demoWrap(w.dataset.name);tourInit();const f=document.querySelector(`[data-a="demov"][data-v="${el.dataset.v}"]`);if(f)f.focus({preventScroll:true})}
});
document.addEventListener('click',e=>{const f=e.target.closest&&e.target.closest('.cm');if(!f||!ui.cm)return;const r=f.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)/r.width*48),y=Math.floor((e.clientY-r.top)/r.height*96);if(x<0||y<0||x>47||y>95)return;
  const k=cmGrid(f.dataset.v)[y*48+x],m=k&&k!=='.'?CARTE.m[k.charCodeAt(0)-97]:null;if(m===ui.cm.m&&!m)return;ui.cm.m=m&&ui.cm.m!==m?m:null;carteUpd()});

A.hardreload=()=>{lsSaveNow();const go=()=>location.reload();if(window.caches)caches.keys().then(ks=>Promise.all(ks.filter(k=>/^cdf-v/.test(k)).map(k=>caches.delete(k)))).then(go,go);else go()};
/* ---------- photo du plat : analyse par Claude ---------- */
/* La photo part chez Anthropic seulement quand on touche « Analyser ». La clé API reste sur ce téléphone
   (hors des données du carnet : jamais exportée ni synchronisée). */
const AIK='cdf-anthropic-key',AIM='cdf-anthropic-model';
const aiKey=()=>{try{return localStorage.getItem(AIK)||''}catch(e){return''}};
function loadSdk(){return window.AnthropicSDK?Promise.resolve():new Promise((res,rej)=>{const sc=document.createElement('script');sc.src='vendor/anthropic-sdk.js';sc.onload=res;sc.onerror=()=>rej(new Error('lib'));document.head.appendChild(sc)})}
/* le modèle Opus le plus récent proposé par l'API, retenu une semaine */
async function aiModel(client){
  try{const c=JSON.parse(localStorage.getItem(AIM)||'null');if(c&&c.id&&Date.now()-c.t<7*864e5)return c.id}catch(e){}
  const L=[];for await(const m of client.models.list({limit:100}))L.push(m);
  const op=L.filter(m=>/^claude-opus-/.test(m.id)).sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)));
  if(!op.length)throw new Error('nomodel');
  try{localStorage.setItem(AIM,JSON.stringify({id:op[0].id,t:Date.now()}))}catch(e){}return op[0].id}
/* réduit la photo (bord long 1600 px, JPEG) : assez pour reconnaître le plat, moins cher et plus rapide à envoyer */
function shrinkPhoto(file){return new Promise((res,rej)=>{const u=URL.createObjectURL(file),im=new Image();
  im.onload=()=>{const k=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight)),w=Math.round(im.naturalWidth*k),h=Math.round(im.naturalHeight*k),c=document.createElement('canvas');c.width=w;c.height=h;
    c.getContext('2d').drawImage(im,0,0,w,h);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',0.85))};
  im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('img'))};im.src=u})}
const PER100=['kcal','prot','carb','sugar','fat','sat','fiber','salt'];
const AI_SCHEMA={type:'object',additionalProperties:false,required:['dish','items','questions','notes'],properties:{
  dish:{type:'string'},notes:{type:'string'},questions:{type:'array',items:{type:'string'}},
  items:{type:'array',items:{type:'object',additionalProperties:false,required:['name','ref','grams','grams_min','grams_max','per100','confidence','hidden','basis'],properties:{
    name:{type:'string'},ref:{type:'integer'},grams:{type:'number'},grams_min:{type:'number'},grams_max:{type:'number'},
    per100:{type:'object',additionalProperties:false,required:PER100,properties:Object.fromEntries(PER100.map(k=>[k,{type:'number'}]))},
    confidence:{type:'string',enum:['faible','moyenne','haute']},hidden:{type:'boolean'},basis:{type:'string'}}}}}};
const AI_RULES=`Tu es diététicien. On te montre la photo d'un repas (parfois 2 angles) et tu estimes ce qu'il contient, aliment par aliment, pour un journal alimentaire. Réponds en français.
Méthode :
1. Décompose le plat en composants séparés (féculent, viande, légumes, sauce, fromage, pain, boisson…). Un plat composé (lasagnes, pizza, burger) peut rester un seul élément s'il est homogène.
2. Pour chaque composant, estime le poids tel que servi (cuit si c'est cuit) en grammes. Appuie-toi sur des repères visibles et dis lequel dans "basis" : assiette plate standard ≈ 26–27 cm, assiette creuse ≈ 22 cm, fourchette ≈ 19 cm, cuillère à soupe ≈ 15 ml, main, canette 33 cl, emballage. Donne une fourchette réaliste grams_min–grams_max.
3. Ajoute les matières grasses probables mais invisibles (huile de cuisson, beurre, sauce absorbée, vinaigrette) comme éléments séparés avec hidden=true, seulement si le mode de cuisson le rend probable (poêlé, frit, rôti, gratiné, sauté). N'en invente pas pour un plat vapeur ou cru.
4. ref : numéro de l'aliment le plus proche dans la liste de référence ci-dessous, dans le MÊME état (cuit/cru, égoutté, avec ou sans peau). S'il n'y a pas d'équivalent fidèle, mets -1. Ne force jamais une correspondance approximative.
5. per100 : valeurs nutritionnelles pour 100 g de CE composant tel que servi (kcal, protéines, glucides, dont sucres, lipides, dont saturés, fibres, sel en g). Remplis-les toujours, même quand ref n'est pas -1.
6. Les précisions écrites par l'utilisateur sont prioritaires sur ce que tu vois (quantités, ingrédients, cuisson).
7. questions : au plus 3 questions courtes dont la réponse changerait le plus l'estimation (ex. « Le riz est-il cuit à l'huile ? »). Liste vide si rien d'important.
8. Si l'image ne montre pas de nourriture, renvoie items vide et explique-le dans notes.
Sois honnête sur l'incertitude : confidence faible si le composant est caché, mélangé ou mal éclairé.`;
function aiRefList(){return FOODS.map((f,i)=>`${i}|${f.n}`).join('\n')}
function sane(p){const g=k=>{const v=+p[k];return isFinite(v)&&v>0?v:0};
  let v=[Math.min(g('kcal'),900),Math.min(g('prot'),100),Math.min(g('carb'),100),Math.min(g('sugar'),100),Math.min(g('fat'),100),Math.min(g('sat'),100),Math.min(g('fiber'),100),Math.min(g('salt'),50)];
  if(v[3]>v[2])v[3]=v[2];if(v[5]>v[4])v[5]=v[4];
  const k2=v[1]*4+v[2]*4+v[4]*9+v[6]*2;if(k2>0&&Math.abs(v[0]-k2)>Math.max(v[0],k2)*0.25)v[0]=Math.round(k2);
  return v.map((x,i)=>i===0?Math.round(x):Math.round(x*10)/10)}
/* transforme la réponse en lignes vérifiées : valeurs de la table du carnet quand la correspondance tient, sinon l'estimation */
function aiItems(r){return(r.items||[]).filter(x=>x&&x.name&&+x.grams>0).slice(0,15).map(x=>{
  const own=sane(x.per100||{}),base=Number.isInteger(x.ref)&&x.ref>=0&&FOODS[x.ref]?FOODS[x.ref]:null;
  const agree=base&&own[0]>0?Math.abs(base.v[0]-own[0])<=Math.max(base.v[0],own[0])*0.4:!!base;
  const g=Math.min(2000,Math.round(+x.grams)),lo=Math.max(0,Math.round(+x.grams_min||g*0.8)),hi=Math.max(g,Math.round(+x.grams_max||g*1.2));
  return{n:String(x.name).slice(0,80),base:agree?base:null,v:agree?base.v:own,g,lo:Math.min(lo,g),hi,conf:x.confidence||'moyenne',hidden:!!x.hidden,basis:String(x.basis||'').slice(0,120),on:true}})}
async function analyzePhoto(){
  const s=ui.sheet,key=aiKey();if(!s||!s.imgs||!s.imgs.length)return;
  s.st='busy';s.err=null;renderSheet();const t0=Date.now();
  try{
    await loadSdk();const A=window.AnthropicSDK,client=new A({apiKey:key,dangerouslyAllowBrowser:true,maxRetries:1,timeout:150000});
    const model=await aiModel(client);
    const content=[...s.imgs.map(d=>({type:'image',source:{type:'base64',media_type:'image/jpeg',data:d.split(',')[1]}})),
      {type:'text',text:`Repas : ${MEALS[s.m].toLowerCase()}.${s.hint&&s.hint.trim()?`\nPrécisions de l'utilisateur : ${s.hint.trim().slice(0,600)}`:''}\nAnalyse ce repas.`}];
    const msg=await client.beta.messages.create({model,max_tokens:16000,betas:['server-side-fallback-2026-07-01'],fallbacks:'default',
      output_config:{effort:'high',format:{type:'json_schema',schema:AI_SCHEMA}},
      system:[{type:'text',text:AI_RULES+'\n\nListe de référence (numéro|aliment, valeurs pour 100 g connues du carnet) :\n'+aiRefList(),cache_control:{type:'ephemeral'}}],
      messages:[{role:'user',content}]});
    if(ui.sheet!==s)return;
    if(msg.stop_reason==='refusal')throw Object.assign(new Error('refus'),{ui:'Claude a refusé d’analyser cette photo. Essaie une autre photo, ou ajoute les aliments à la main.'});
    if(msg.stop_reason==='max_tokens')throw Object.assign(new Error('trop long'),{ui:'La réponse a été coupée. Réessaie avec une photo plus simple.'});
    const tb=msg.content.find(b=>b.type==='text');if(!tb)throw Object.assign(new Error('vide'),{ui:'Réponse vide. Réessaie.'});
    const r=JSON.parse(tb.text);s.res={dish:String(r.dish||'').slice(0,80),notes:String(r.notes||'').slice(0,400),questions:(r.questions||[]).slice(0,3).map(q=>String(q).slice(0,160)),items:aiItems(r)};
    s.st='review';s.secs=Math.round((Date.now()-t0)/1000);renderSheet();announce(`${s.res.items.length} aliments reconnus.`)
  }catch(e){if(ui.sheet!==s)return;s.st='pick';s.err=aiErr(e);renderSheet()}
}
function aiErr(e){const A=window.AnthropicSDK;if(e&&e.ui)return e.ui;
  if(e&&e.message==='lib')return'Le module d’analyse ne s’est pas chargé (réseau ?). Réessaie.';
  if(e&&e.message==='nomodel')return'Aucun modèle disponible pour cette clé.';
  if(A){if(e instanceof A.AuthenticationError)return'Clé API refusée : vérifie-la (elle commence par « sk-ant- »).';
    if(e instanceof A.PermissionDeniedError)return'Cette clé n’a pas le droit d’utiliser l’API. Vérifie ton compte sur platform.claude.com.';
    if(e instanceof A.RateLimitError)return'Trop de demandes d’un coup. Attends une minute et réessaie.';
    if(e instanceof A.BadRequestError)return/credit|balance|billing/i.test(e.message)?'Plus de crédit sur ton compte API : recharge-le sur platform.claude.com (Billing).':'Demande refusée par l’API : '+String(e.message).slice(0,140);
    if(e instanceof A.APIConnectionError)return navigator.onLine===false?'Pas de réseau : l’analyse photo a besoin d’internet.':'Connexion impossible avec l’API. Réessaie.';
    if(e instanceof A.APIError)return'L’API ne répond pas correctement pour le moment ('+(e.status||'?')+'). Réessaie dans un instant.'}
  if(e instanceof SyntaxError)return'Réponse illisible. Réessaie.';
  return'Analyse impossible : '+String(e&&e.message||e).slice(0,120)}
/* sans clé : passer par l'app Claude (abonnement), puis coller la réponse */
const AI_APP_PROMPT=AI_RULES.replace(/4\. ref :[^\n]*\n/,'4. ref : mets toujours -1.\n')+`\n\nRéponds uniquement avec un bloc JSON de cette forme, sans texte autour :\n{"dish":"…","notes":"…","questions":["…"],"items":[{"name":"…","ref":-1,"grams":0,"grams_min":0,"grams_max":0,"per100":{"kcal":0,"prot":0,"carb":0,"sugar":0,"fat":0,"sat":0,"fiber":0,"salt":0},"confidence":"moyenne","hidden":false,"basis":"…"}]}`;
function parsePasted(t){t=String(t||'');const f=t.match(/```(?:json)?\s*([\s\S]*?)```/);if(f)t=f[1];const a=t.indexOf('{'),b=t.lastIndexOf('}');if(a<0||b<a)throw new SyntaxError('json');return JSON.parse(t.slice(a,b+1))}
function photoTotals(items){const on=items.filter(x=>x.on),k=x=>x.v[0]/100;return{k:sum(on.map(x=>x.g*k(x))),lo:sum(on.map(x=>x.lo*k(x))),hi:sum(on.map(x=>x.hi*k(x))),p:sum(on.map(x=>x.g*x.v[1]/100)),c:sum(on.map(x=>x.g*x.v[2]/100)),f:sum(on.map(x=>x.g*x.v[4]/100)),n:on.length}}
function photoRows(items){return items.map((x,i)=>`<li class="pi ${x.on?'':'off'}">
  <label class="pi-c"><input type="checkbox" data-pi="${i}" ${x.on?'checked':''} aria-label="Garder ${esc(x.n)}"></label>
  <div class="pi-m"><span class="fn">${esc(x.n)}</span>
    <span class="mini">${x.hidden?'<b>supposé</b> · ':''}${x.base?'valeurs de la table du carnet':'valeurs estimées'} · confiance ${esc(x.conf)}${x.basis?' · '+esc(x.basis):''}</span>
    <div class="pi-q"><button class="icon-btn" data-a="pistep" data-i="${i}" data-v="-1" aria-label="Moins de ${esc(x.n)}">−</button><input id="pi-g-${i}" data-pig="${i}" inputmode="numeric" value="${x.g}" aria-label="Grammes de ${esc(x.n)}"><span>g</span><button class="icon-btn" data-a="pistep" data-i="${i}" data-v="1" aria-label="Plus de ${esc(x.n)}">+</button><span class="mini">(${x.lo}–${x.hi} g)</span></div></div>
  <span class="fk num" id="pi-k-${i}">${kc(x.g*x.v[0]/100)}</span></li>`).join('')}
function photoSum(items){const t=photoTotals(items);return`<div><b class="num">${kc(t.k)} kcal</b> <span class="muted small">(entre ${kc(t.lo)} et ${kc(t.hi)})</span></div><div class="small">P ${fmtN(t.p,0)} g · G ${fmtN(t.c,0)} g · L ${fmtN(t.f,0)} g</div>`}
function sheetPhoto(s,head){const key=aiKey();
  if(s.st==='busy')return head('Photo du plat')+`<div class="ph-busy" role="status"><span class="spin" aria-hidden="true"></span><p style="margin:0"><b>Analyse en cours…</b><br><span class="small muted">Claude identifie chaque aliment et estime les quantités. Compte 15 à 60 secondes.</span></p></div>`;
  if(s.st==='review'){const r=s.res;return head(r.items.length?'Vérifie avant d’ajouter':'Rien de reconnu')+
    (r.items.length?`<p class="small" style="margin:0"><b>${esc(r.dish||'Ton plat')}</b>. Ajuste les grammes si besoin : c’est ce qui compte le plus pour la précision.</p>
    <ul class="pil">${photoRows(r.items)}</ul>
    <div class="fq-p" id="pi-sum">${photoSum(r.items)}</div>
    ${r.questions.length?`<div class="ins warn" style="border-top:0;padding:0"><i></i><div><b>Pour être plus précis</b><span>${r.questions.map(esc).join('<br>')}</span><span class="mini" style="display:block;margin-top:4px">Réponds dans « Précisions » puis relance l’analyse, ou corrige les grammes toi-même.</span></div></div>`:''}
    ${r.notes?`<p class="mini" style="margin:0">${esc(r.notes)}</p>`:''}
    <label class="field"><span>Repas</span><select id="pi-m">${MEALS.map((mn,i)=>`<option value="${i}" ${i===s.m?'selected':''}>${mn}</option>`).join('')}</select></label>
    <div class="btn-row"><button class="btn" data-a="phretry">Corriger et relancer</button><button class="btn primary" data-a="phok" style="flex:1">Ajouter</button></div>
    <p class="mini muted" style="margin:0">Estimation à partir d’une photo : compte environ 20 % d’écart, surtout sur l’huile et les sauces. Pèse de temps en temps pour te recaler.</p>`
    :`<p class="small" style="margin:0">${esc(r.notes||'Aucun aliment reconnu sur cette photo.')}</p><button class="btn" data-a="phretry">Réessayer</button>`)}
  if(s.st==='paste')return head('Réponse de Claude')+`<p class="small" style="margin:0">Dans l’app Claude, envoie la photo avec la consigne (déjà copiée : colle-la si elle n’apparaît pas). Puis copie toute la réponse et colle-la ici.</p>
    <textarea id="ph-paste" class="in" rows="7" placeholder='{"dish": …}'></textarea>${s.err?`<p class="small" role="alert" style="margin:0;color:var(--accent)">${esc(s.err)}</p>`:''}<button class="btn primary" data-a="phpasteok">Lire la réponse</button>`;
  return head('Photo du plat',!!s.prev)+`
    <div class="ph-imgs">${(s.imgs||[]).map((d,i)=>`<figure><img src="${d}" alt="Photo ${i+1} du plat"><button class="icon-btn" data-a="phdelimg" data-i="${i}" aria-label="Retirer la photo ${i+1}">✕</button></figure>`).join('')}</div>
    ${(s.imgs||[]).length<2?`<div class="btn-row"><button class="btn ${(s.imgs||[]).length?'':'primary'}" data-a="phcam">${(s.imgs||[]).length?'+ 2e angle (de côté)':'Prendre une photo'}</button><button class="btn" data-a="phlib">Galerie</button></div>`:''}
    ${(s.imgs||[]).length?'':`<ul class="mini steps" style="margin:0;padding-left:18px"><li>Tout le plat dans le cadre, vu d’au-dessus et un peu de biais, bien éclairé.</li><li>Laisse un repère à côté : fourchette, main, canette ou emballage.</li><li>Une 2e photo de côté aide à juger la hauteur (riz, pâtes, purée).</li></ul>`}
    <label class="field"><span>Précisions (facultatif mais très utile)</span><textarea id="ph-hint" class="in" rows="2" placeholder="Ex. 2 œufs au beurre, 150 g de riz cuit, sauce soja">${esc(s.hint||'')}</textarea></label>
    ${s.err?`<p class="small" role="alert" style="margin:0;color:var(--accent)">${esc(s.err)}</p>`:''}
    ${key?`<button class="btn primary block" data-a="phgo" ${(s.imgs||[]).length?'':'disabled'}>Analyser la photo</button><p class="mini muted" style="margin:0">La photo est envoyée à Claude (Anthropic) avec ta clé, seulement maintenant. Coût : quelques centimes par photo sur ton compte API.</p>`
    :`<div class="card-in stack"><b>Analyse automatique</b><p class="small" style="margin:0">Il faut une clé de l’API Claude (compte séparé de l’abonnement, payé à l’usage : quelques centimes par photo). Crée-la sur <b>platform.claude.com</b>, rubrique <b>API keys</b>, après avoir ajouté du crédit dans <b>Billing</b>. Elle reste sur ce téléphone, jamais dans tes exports.</p>
      <label class="field"><span>Clé API</span><input id="ph-key" type="password" autocomplete="off" placeholder="sk-ant-…" spellcheck="false"></label><button class="btn primary" data-a="phkey">Enregistrer la clé</button></div>`}
    ${(s.imgs||[]).length?`<button class="btn ${key?'ghost':''} block" data-a="phapp">${key?'Ou p':'P'}asser par l’app Claude (sans clé)</button>`:''}`}
NSHEETS.fphoto=sheetPhoto;
function pickPhoto(cam){const inp=document.createElement('input');inp.type='file';inp.accept='image/*';if(cam)inp.setAttribute('capture','environment');inp.style.display='none';
  inp.onchange=async()=>{const f=inp.files&&inp.files[0];inp.remove();const s=ui.sheet;if(!f||!s||s.type!=='fphoto')return;
    try{const d=await shrinkPhoto(f);s.imgs=[...(s.imgs||[]),d].slice(0,2);s.err=null;s._focus=false;renderSheet();s._focus=true}catch(e){toast('Photo illisible. Essaie une autre.')}};
  document.body.appendChild(inp);inp.click()}
function syncPhotoForm(){const s=ui.sheet,h=$('#ph-hint');if(s&&h)s.hint=h.value}
Object.assign(A,{
  fphoto:()=>{const s=ui.sheet;ui.sheet={type:'fphoto',m:s?s.m:0,imgs:[],hint:'',st:'pick',prev:s&&s.type==='food'?{...s,q:''}:null};renderSheet()},
  phcam:()=>{syncPhotoForm();pickPhoto(true)},phlib:()=>{syncPhotoForm();pickPhoto(false)},
  phdelimg:el=>{syncPhotoForm();ui.sheet.imgs.splice(+el.dataset.i,1);ui.sheet._focus=false;renderSheet();ui.sheet._focus=true},
  phkey:()=>{const v=($('#ph-key').value||'').trim();if(!/^sk-ant-[\w-]{20,}$/.test(v)){toast('Ça ne ressemble pas à une clé API (elle commence par « sk-ant- »).');return}
    syncPhotoForm();try{localStorage.setItem(AIK,v);localStorage.removeItem(AIM)}catch(e){}ui.sheet._focus=false;renderSheet();ui.sheet._focus=true;toast('Clé enregistrée sur ce téléphone.')},
  phkeydel:()=>{askConfirm('Effacer la clé API ?','L’analyse photo automatique sera désactivée sur ce téléphone.','Effacer',()=>{try{localStorage.removeItem(AIK);localStorage.removeItem(AIM)}catch(e){}ui.sheet=null;renderSheet();render();toast('Clé effacée.')})},
  phgo:()=>{syncPhotoForm();analyzePhoto()},
  phretry:()=>{const s=ui.sheet;s.st='pick';s.res=null;renderSheet();const h=$('#ph-hint');if(h)h.focus()},
  pistep:el=>{const it=ui.sheet.res.items[+el.dataset.i],d=+el.dataset.v,st=it.g<60?5:it.g<200?10:25;it.g=Math.max(0,it.g+d*st);const inp=$('#pi-g-'+el.dataset.i);if(inp)inp.value=it.g;updPhoto(+el.dataset.i)},
  phok:()=>{const s=ui.sheet,m=+$('#pi-m').value,L=s.res.items.filter(x=>x.on&&x.g>0);if(!L.length){toast('Aucun aliment coché.');return}
    L.forEach(x=>addEntry(x.base?{k:'db:'+x.base.n,n:x.base.n,v:x.base.v,p:x.base.p,src:'db'}:{k:'ai:'+nrm(x.n),n:x.n,v:x.v,src:'photo'},m,x.g));
    const t=photoTotals(L.map(x=>({...x,on:true})));ui.sheet=null;renderSheet();render();buzz(30);toast(`${L.length} aliment${L.length>1?'s':''} ajouté${L.length>1?'s':''} ${MEAL_ART[m]} : ${kc(t.k)} kcal.`)},
  phapp:async()=>{const s=ui.sheet;syncPhotoForm();const txt=AI_APP_PROMPT+(s.hint&&s.hint.trim()?`\n\nPrécisions : ${s.hint.trim()}`:'');
    try{await navigator.clipboard.writeText(txt)}catch(e){}
    try{const files=await Promise.all(s.imgs.map(async(d,i)=>new File([await(await fetch(d)).blob()],`plat-${i+1}.jpg`,{type:'image/jpeg'})));
      if(navigator.canShare&&navigator.canShare({files}))await navigator.share({files,text:txt})}catch(e){if(e&&e.name==='AbortError')return}
    s.st='paste';s.err=null;renderSheet()},
  phpasteok:()=>{const s=ui.sheet;try{const r=parsePasted($('#ph-paste').value);(r.items||[]).forEach(x=>{if(x)x.ref=-1});
      s.res={dish:String(r.dish||'').slice(0,80),notes:String(r.notes||'').slice(0,400),questions:(r.questions||[]).slice(0,3).map(String),items:aiItems(r)};s.st='review';renderSheet()}
    catch(e){s.err='Je n’arrive pas à lire cette réponse. Copie toute la réponse de Claude (le bloc qui commence par « { »).';renderSheet()}},
});
function updPhoto(i){const s=ui.sheet,it=s.res.items[i],k=$('#pi-k-'+i);if(k)k.textContent=kc(it.g*it.v[0]/100);const sm=$('#pi-sum');if(sm)sm.innerHTML=photoSum(s.res.items)}
document.addEventListener('input',e=>{const t=e.target,s=ui.sheet;if(!s||s.type!=='fphoto'||!s.res)return;
  if(t.dataset.pig!=null){const it=s.res.items[+t.dataset.pig],v=pn(t.value);it.g=v&&v>0?Math.min(3000,Math.round(v)):0;updPhoto(+t.dataset.pig)}});
document.addEventListener('change',e=>{const t=e.target,s=ui.sheet;if(!s||s.type!=='fphoto'||!s.res)return;
  if(t.dataset.pi!=null){s.res.items[+t.dataset.pi].on=t.checked;t.closest('.pi').classList.toggle('off',!t.checked);updPhoto(+t.dataset.pi)}});

/* ---------- événements ---------- */
document.addEventListener('click',e=>{
  const tb=e.target.closest('#tabs button');if(tb){ui.delEx=null;ui.tab=tb.dataset.tab;ui.sheet=null;render();window.scrollTo(0,0);try{history.replaceState(null,'','#'+ui.tab)}catch(err){}return}
  const el=e.target.closest('[data-a]');if(!el)return;const f=A[el.dataset.a];if(f){e.preventDefault();try{f(el,e)}catch(err){toast('Oups, action impossible : '+(err&&err.message||err))}}
});
document.addEventListener('input',e=>{
  if(nutriInput(e))return;
  const t=e.target;
  if(t.dataset.k&&S.active){const s=rowSet(t);if(!s)return;s[t.dataset.k]=pn(t.value);touchActive();
    const row=t.closest('[data-si]'),ex=card(t),info=exInfo(ex.name);
    if(info.t==='w'){const best=Math.max(0,...exHistory(ex.name,S.active.editingId).map(h=>h.e1));row.classList.toggle('pr',best>0&&e1(s)>best+0.01)}
    const ls=$('#live-stats');if(ls)ls.innerHTML=liveStats();return}
  if(t.dataset.exnote!=null&&S.active){S.active.exercises[+t.dataset.exnote].note=t.value;touchActive();return}
  if(t.id==='w-name'&&S.active){S.active.name=t.value;touchActive();return}
  if(t.id==='w-notes'&&S.active){S.active.notes=t.value;touchActive();return}
  if(t.id==='pk-q'){ui.sheet.q=t.value;$('#pk-list').innerHTML=pickList();return}
  if(t.id==='rm-kg'||t.id==='rm-reps'){calcRM();return}
  if(t.id==='pl-kg'){calcPlates();return}
  if(/^j-(prot|kcal|water|sleep)$/.test(t.id)){const d=ui.jdate||today(),k=t.id.slice(2);const j=S.body.journal[d]={...(S.body.journal[d]||{})};delete j.demo;const v=pn(t.value);if(v==null)delete j[k];else j[k]=v;persist('body');return}
});
document.addEventListener('change',e=>{
  if(nutriChange(e))return;
  const t=e.target;
  if(t.id==='w-date'&&S.active){S.active.date=t.value||today();touchActive();return}
  if(t.id==='prog-ex'){ui.progEx=t.value;ui.metric=null;render();return}
  if(t.id==='pl-bar'){S.settings.bar=+t.value;persist('settings');calcPlates();return}
  if(t.id==='set-rest'||t.id==='set-restC'){S.settings[t.id.slice(4)]=+t.value;persist('settings');toast('Repos réglé.');return}
  if(t.id==='j-date'){ui.jdate=t.value&&t.value!==today()?t.value:null;render();return}
  if(/^j-(prot|kcal|water|sleep)$/.test(t.id)){render();return}
  if(t.id==='ios-on'){S.settings.iosTimer={...S.settings.iosTimer,on:t.checked};persist('settings');if(t.checked&&!S.settings.hints.iosGuided){S.settings.hints.iosGuided=1;A.iosguide()}else softRender();return}
  if(t.id==='ios-name'){S.settings.iosTimer={...S.settings.iosTimer,name:t.value.trim()||'Repos Fonte'};persist('settings');return}
  if(/^plan-\d$/.test(t.id)){const d=t.id.slice(5);S.settings.plan={...(S.settings.plan||{})};if(t.value)S.settings.plan[d]=t.value;else delete S.settings.plan[d];persist('settings');return}
  if(/^a-\w+$/.test(t.id)){const k=t.id.slice(2);S.settings.a11y={...S.settings.a11y,[k]:t.checked};persist('settings');applyA11y();
    if(k==='voice'&&t.checked)say('Annonces vocales activées.');if(k==='sound'&&t.checked)beep();if(k==='vibrate'&&t.checked)buzz(200);
    if(k==='bgAudio'&&t.checked)toast("Activé : le bip sonnera même téléphone verrouillé.");if(k==='rpe'&&S.active)render();return}
  if(t.id==='rm-time'||t.id==='rm-before'){S.settings.remind={...S.settings.remind,[t.id==='rm-time'?'time':'before']:t.id==='rm-time'?(t.value||'18:00'):+t.value};persist('settings');swState();return}
  if(t.id==='rm-on'){S.settings.remind={...S.settings.remind,on:t.checked};persist('settings');
    (async()=>{if(t.checked&&notifState()==='default')await askNotif();await setupPeriodic();swState();if(ui.tab==='outils')softRender();
      if(t.checked)toast(notifState()==='granted'?'Rappel activé.':"Active d'abord les notifications pour recevoir le rappel.")})();return}
  if(/^pf-/.test(t.id)){const p={...S.settings.profile},k=t.id.slice(3);
    if(k==='sex'||k==='goal')p[k]=t.value;else if(k==='act')p.activity=+t.value;else{const v=pn(t.value);p[k]=v&&v>0?v:null}
    S.settings.profile=p;persist('settings');render();return}
  if(t.id==='ph-file'){const f=t.files&&t.files[0];t.value='';if(!f||!photosOk())return;toast('Ajout de la photo…');
    if(assetsApi){compress(f).then(bl=>assetsApi.upload(bl,{type:'image/jpeg'})).then(r=>{S.body.photos=[...(S.body.photos||[]),{id:r.id,url:r.url,date:today()}];persist('body');toast('Photo ajoutée.');render()})
      .catch(err=>toast(err&&err.code==='too_large'?'Photo trop lourde.':err&&err.code==='not_uploader'?"Tu n'as pas le droit d'ajouter des photos ici.":"La photo n'a pas pu être envoyée. Réessaie."));return}
    compress(f).then(async bl=>{const id='ph_'+newId();await IDB.put(id,bl);photoUrl[id]=URL.createObjectURL(bl);S.body.photos=[...(S.body.photos||[]),{id,date:today(),local:true}];persist('body');toast('Photo ajoutée.');render()}).catch(()=>toast("La photo n'a pas pu être enregistrée."));return}
  if(t.id==='imp-file'){const f=t.files&&t.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const n=importData(JSON.parse(r.result));toast(`${n} séance${n>1?'s':''} importée${n>1?'s':''}.`);render()}catch(err){toast("Fichier non reconnu : choisis un export JSON du Carnet de Fonte.")}t.value=''};r.readAsText(f)}
});
document.addEventListener('touchstart',e=>{if(e.target.closest&&e.target.closest('#pk-list')){const a=document.activeElement;if(a&&a.id==='pk-q')a.blur()}},{passive:true});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){if(ui.restBig){ui.restBig=false;$('#rest').dataset.mode='';renderRest();return}if(ui.sheet){if(ui.sheet.prev)A.back();else{ui.sheet=null;renderSheet()}}}
  if(e.key==='Tab'&&ui.sheet){const pn2=$('.sheet .pn');if(pn2){const f=[...pn2.querySelectorAll('button,input,select,textarea,summary,a[href],[tabindex]:not([tabindex="-1"])')].filter(x=>!x.disabled&&x.offsetParent!==null);if(f.length){const a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}}}
  if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.k){const ins=[...document.querySelectorAll('.set input[data-k]')];const i=ins.indexOf(e.target);if(ins[i+1])ins[i+1].focus();e.preventDefault()}});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;if(ui.tab==='outils'||(ui.tab==='seance'&&!S.active))softRender()});
window.addEventListener('appinstalled',()=>{installEvt=null;toast('Appli installée : retrouve-la sur ton écran d\'accueil.');softRender()});
window.addEventListener('appinstalled',()=>{installEvt=null;toast('Appli installée.');if(ui.tab==='outils')softRender()});
window.addEventListener('pagehide',lsSaveNow);
window.addEventListener('storage',e=>{if(e.key===LS&&!isTyping()){lsLoad();softRender()}});

/* ---------- démarrage ---------- */
lsLoad();
{const h=(location.hash||'').slice(1);if(['seance','histo','prog','nutri','corps','outils'].includes(h))ui.tab=h}
if(/[?&]timer=1/.test(location.search))ui.tab='outils';
if(S.active)keepAwake();
render();
connect();
loadLocalPhotos();
if(swOk()){navigator.serviceWorker.register('sw.js').then(r=>{swReg=r;swState();if(S.settings.remind.on)setupPeriodic().then(()=>{if(ui.tab==='outils')softRender()})}).catch(()=>{});
  navigator.serviceWorker.addEventListener('message',e=>{const d=e.data||{};if(d.type==='open'&&d.tab){ui.tab=d.tab;render()}});}
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
})();
