/* =====================================================================
   LE MESSAGE · PARTIE 2 · « La porte »
   Temps de l'histoire « ts » (0 = juste après le noir de la partie 1, 23 h 48).
   Le film commence par une accroche de 4,5 s (la voix derrière la porte), d'où OFF.
   La chose ne dit que ce qu'elle a déjà entendu : elle répète, mot pour mot.
   ===================================================================== */
(() => {
const{FL,SET,track,E,clamp,shot,lerpShot,flashAt,hash}=F;
const OFF=4.5,BLACK=80.3,CARD=80.8,STORY_END=86.6,DUR=OFF+STORY_END;
const HOOK0=32.25,HOOKS=1.2/2.6;                  /* l'accroche rejoue 32,25 → 33,45 au ralenti */

/* ---------- répliques (temps de l'histoire, id du fichier dans voix/partie-2) ---------- */
const VO=[[9.9,'p01'],[12.6,'m01'],[17.2,'s01'],[20.3,'m02'],[24.5,'p01'],[27.5,'m03'],[32.4,'p02'],
  [49.4,'t01'],[52.6,'t02'],[55.7,'r01'],[63.6,'r02'],[66.2,'r03'],[70.5,'m04'],[74.6,'c01']];
const COLD_VO=[[.2,'p02']];                       /* accroche, en temps du film */
const VOL={lea:1,porte:.95,souvenir:.8,robot:.85,chose:1.0,maman:.9};

/* ---------- lumière ---------- */
const LIGHTNING=[[1.0,.4,1.6],[14,.3,1.8],[38.5,.35,1.5],[67,.3,1.8],[76.2,1.25,.08]];
const FLICK=[[1.8,2.7,.6],[60.8,62.6,.55],[73.8,BLACK,.22]];
function lamp(ts){
  if(ts<1.8||ts>=BLACK)return 0;
  let v=ts<1.95?E.p2out((ts-1.8)/.15):1;
  for(const[a,b,d]of FLICK)if(ts>=a&&ts<b){const n=Math.floor(ts*22);if(hash(n+a*977)<d)v*=.12+.3*hash(n*7+3)}
  if(ts>=76.2&&ts<76.5)v*=.2;
  return v;
}
/* le couloir derrière la porte : allumé, puis éteint d'un coup */
const under=ts=>ts<60.0?1:ts<60.2?(hash(Math.floor(ts*30))<.5?1:.2):0;
function feet(ts){
  if(ts<57.7)return{a:1,dx:0};
  if(ts<58.9){const u=(ts-57.7)/1.2;return{a:1-E.p2in(u),dx:90*E.sine(u)}}
  return null;
}
const ROLL0=61.0,ROLL1=62.6;
function clock(ts){
  if(ts<14)return'23:48';if(ts<30)return'23:49';if(ts<42.2)return'23:50';if(ts<ROLL0)return'23:51';
  if(ts<ROLL1){const k=Math.min(7,Math.floor((ts-ROLL0)/(ROLL1-ROLL0)*8));return hash(Math.floor(ts*30))<.18?'88:88':'23:'+(51-k)}
  return'23:44';
}
const ledOn=ts=>ts>=48.4&&ts<55.1?1:ts>=ROLL1&&ts<BLACK?(ts%1<.5?1:0):0;
const count=ts=>ts>=ROLL0&&ts<ROLL1?String(Math.floor(hash(Math.floor(ts*20))*10)):'1';

/* ---------- Léa ---------- */
const faceT=track([[3.0,1],[3.4,-1],[9.15,-1],[9.45,1],[63.0,1],[63.35,-1]]);
const LEA={
  x:track([[0,72],[4.4,72],[5.7,-40],[12.9,-40],[16.4,650],[35.8,650],[39.6,160,'sine'],[63.2,160],[64.0,120]]),
  face:faceT,
  head:track([[0,.32],[2.2,.32],[2.8,.05],[3.6,-.05],[8.9,0],[9.15,-.15,'expoOut'],[12,-.05],[16.4,0],[19.5,.05],[20.2,.2],[22.8,.15],[23.05,-.1,'expoOut'],
    [30,-.05],[32.5,-.05],[32.8,-.22,'expoOut'],[39.6,-.1],[42.5,-.1],[42.7,-.2,'expoOut'],[55,-.05],[62.6,0],[63.4,.06],[69.8,.06],[70.6,.26],[73.9,.26],[74.4,-.3,'expoOut']]),
  sh1:track([[0,.35],[4.6,.35],[5.6,1.0],[6.3,1.0],[6.9,.08],[16.4,.08],[17.6,.85],[19.4,.85],[19.65,.3,'expoOut'],[22.6,.3],[23.4,.08],
    [35.6,.08],[36.1,.55,'expoOut'],[42.6,.55],[42.8,.75,'expoOut'],[48,.6],[62.6,.6],[63.4,.08],[70.3,.08],[70.8,.3,'expoOut']]),
  el1:track([[0,2.7],[4.6,2.7],[5.6,.4],[6.3,.4],[6.9,.3],[16.4,.3],[17.6,.55],[19.4,.55],[19.65,1.6,'expoOut'],[22.6,1.6],[23.4,.3],
    [35.6,.3],[36.1,.8,'expoOut'],[42.6,.8],[42.8,1.1,'expoOut'],[48,.9],[62.6,.9],[63.4,.3],[70.3,.3],[70.8,2.55,'expoOut']]),
  sh2:track([[0,.55],[5.5,.55],[6.9,-.05],[19.4,-.05],[19.7,.5,'expoOut'],[22.6,.5],[23.4,-.05],[35.6,-.05],[36.1,.3,'expoOut'],[62.6,.3],[63.4,-.05]]),
  el2:track([[0,2.0],[5.5,2.0],[6.9,.3],[19.4,.3],[19.7,1.7,'expoOut'],[22.6,1.7],[23.4,.3],[35.6,.3],[36.1,.8,'expoOut'],[62.6,.8],[63.4,.3]]),
  taps:[],
  hops:[[9.1,9.35,10],[42.6,42.85,8]],
  startles:[[9.1,1.2],[23.0,.6],[32.5,1.0],[42.6,1.3],[61,1.0],[74.4,.9]],
  pony:[[3.0,.6],[5.7,.3],[9.15,.8],[16.4,.3],[19.6,.5],[32.6,.7],[39.6,-.3],[42.6,.7],[63,.6],[74.4,.6]],
  panic:[32.5,BLACK],phone:[0,6.35],hunch:[0,2.6]
};

/* ---------- la chose : en haut de l'escalier, à la toute fin ---------- */
const TX=track([[78.9,-955],[79.15,-905,'expoOut']]),TS=track([[78.9,.6],[79.15,.66,'expoOut']]),TY=()=>-330;
function eyesA(ts){
  if(ts<73.8||ts>=BLACK)return 0;
  if(ts<74.6)return .9*E.p2in((ts-73.8)/.8);
  if(ts>=77.3&&ts<77.42)return .05;                /* un clignement */
  return .9+.1*Math.sin(ts*3);
}
const thingOn=ts=>ts>=76.2&&ts<76.45;

/* ---------- caméra (format vertical) ---------- */
const CX1=track([[0,0],[6.5,-60]]),CS1=track([[0,1.7],[9.4,1.82]]);
const CX3=track([[12.4,60],[16.6,560]]),CS3=track([[12.4,1.35],[16.6,1.6]]);
const CS4=track([[16.6,2.3],[22.6,2.5]]),CS5=track([[22.6,1.85],[32.3,2.08]]),CS6=track([[32.3,2.8],[35.6,3.05]]);
const CS7=track([[35.6,1.12],[41.6,1.2]]),CX9=track([[43.6,60],[57,110]]),CS9=track([[43.6,1.35],[57,1.72]]);
const CX12=track([[63.8,40],[71.8,60]]),CS12=track([[63.8,1.6],[71.8,1.88]]);
const DOOR_SHOT={x:840,y:FL-200,s:2.2};
const clockShot=(t0,ts)=>{const u=ts-t0,s=2.6*(u<.6?1+.07*(1-E.expoOut(u/.6)):1)+Math.max(0,u-.6)*.04;return{x:-110,y:FL-179+100/s,s}};
function cam(ts){
  let C;
  if(ts<9.4)C=shot(CX1(ts),CS1(ts),1400);
  else if(ts<12.4){C={...DOOR_SHOT};C.s*=1+.05*(ts-9.4)/3}
  else if(ts<16.6)C=shot(CX3(ts),CS3(ts),1400);
  else if(ts<22.6)C={x:700,y:FL-250,s:CS4(ts)};
  else if(ts<32.3)C=shot(560,CS5(ts),1400);
  else if(ts<35.6)C={x:845,y:FL-120,s:CS6(ts)};
  else if(ts<41.6)C=shot(480,CS7(ts),1400);
  else if(ts<43.6)C=clockShot(41.6,ts);
  else if(ts<57)C=shot(CX9(ts),CS9(ts),1400);
  else if(ts<60.8)C={...DOOR_SHOT};
  else if(ts<62)C=shot(120,1.7,1400);
  else if(ts<63.8)C=clockShot(62,ts);
  else if(ts<71.8)C=shot(CX12(ts),CS12(ts),1400);
  else if(ts<BLACK){C=lerpShot(shot(60,1.88,1400),{x:-900,y:-480,s:1.6},E.sine(clamp((ts-71.8)/3.2)));C.s*=1+.1*clamp((ts-75)/5)}
  else C={x:0,y:0,s:1};
  /* punch-in sur les coups frappés */
  for(const te of[9.4,23.0]){const d=ts-te;if(d>=0&&d<.6)C.s*=1+.07*(1-E.expoOut(d/.6))}
  const hh=ts<9?1.5:ts<60?3.5:ts<BLACK?4.5:0;
  C.x+=hh*(Math.sin(ts*1.1)+.6*Math.sin(ts*2.7+1.3));C.y+=hh*(Math.cos(ts*1.37)+.5*Math.sin(ts*3.1));
  for(const[te,a]of[[9.0,3],[9.4,3],[9.8,4],[23.0,4],[23.3,4],[23.6,5],[23.9,6],[32.4,2],[42.6,2.5],[ROLL1,6],[76.2,7],[78.9,5]]){const d=ts-te;if(d>=0&&d<.3){const f=a*(1-d/.3)**2;C.x+=f*Math.sin(d*90);C.y+=f*Math.cos(d*77)}}
  return C;
}

/* ---------- une image de l'histoire ---------- */
function story(ts,tf){
  const c=F.ctx(),C=cam(ts);
  c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.fillStyle='#000';c.fillRect(0,0,c.canvas.width,c.canvas.height);
  if(ts<BLACK){
    const lp=lamp(ts),fl=flashAt(ts,LIGHTNING),ud=under(ts);
    F.setCam(c,C);F.drawRoom(C);F.drawStairs();F.drawDoor(0);
    let eyes=null;
    if(thingOn(ts))eyes=F.drawThing({x:TX(ts),y:TY(ts),s:TS(ts),reach:0,tilt:.2});
    else if(eyesA(ts)>0)eyes=F.thingEyes(TX(ts),TY(ts),TS(ts));
    const held=ts<6.35;
    F.drawTable(!held);
    const hand=F.drawLea(F.leaPose(ts,LEA));
    if(hand)F.drawCord(hand);
    F.setCam(c,C,1.3);F.drawFore();
    const ea=eyesA(ts);
    F.lightMap(C,{lamp:lp,flash:fl,door:0,eyes,eyesA:ea,under:ud});
    F.emissive(C,{t:ts,led:ledOn(ts),clock:clock(ts),clockBoost:(ts>=42.2&&ts<42.7)||(ts>=ROLL0&&ts<ROLL1+.5)?1.6:1,count:count(ts),lamp:lp,flash:fl,eyes,eyesA:ea,under:ud,feet:feet(ts)});
    if(ts>=76.2&&ts<76.4)F.whiteFlash(.22*(1-(ts-76.2)/.2));
    /* le temps se rembobine */
    if(ts>=ROLL0-.2&&ts<ROLL1+.25)F.glitch(ts,ts<ROLL0?(ts-ROLL0+.2)/.2:ts<ROLL1?.6+.4*Math.sin((ts-ROLL0)*9)**2:1-(ts-ROLL1)/.25);
  }
  F.screenFX(tf);
}

/* ---------- textes à l'écran ---------- */
function titles(ts){
  if(ts>.6&&ts<5.4){
    const c=F.ctx(),out=clamp((5.4-ts)/.8),word='LE MESSAGE';
    F.screen(c);c.font='112px "Special Elite", Georgia, serif';c.textAlign='left';c.textBaseline='alphabetic';
    let x=540-c.measureText(word).width/2;
    [...word].forEach((ch,i)=>{const u=clamp((ts-.6-i*.09)/.25),fl=hash(Math.floor(ts*20)+i*31)<.12?.35:1;
      c.fillStyle=`rgba(232,228,218,${u*out*fl*.95})`;c.fillText(ch,x,400);x+=c.measureText(ch).width});
    F.textAt('PARTIE 2',540,470,'700 40px Inter, system-ui, sans-serif',`rgba(255,59,48,${clamp((ts-1.8)/.4)*out})`);
  }
  if(ts>=CARD){
    const c=F.ctx(),u=clamp((ts-CARD)/.5);
    F.textAt('À SUIVRE',540,800,'120px "Special Elite", Georgia, serif',`rgba(236,232,222,${u})`);
    const u2=clamp((ts-CARD-.8)/.3),fl=ts<CARD+1.5&&hash(Math.floor(ts*18))<.45?.25:1;
    F.screen(c);c.globalCompositeOperation='lighter';
    const g=c.createRadialGradient(540,950,0,540,950,380);g.addColorStop(0,`rgba(255,40,30,${.2*u2*fl})`);g.addColorStop(1,'rgba(255,40,30,0)');
    c.fillStyle=g;c.fillRect(160,570,760,760);c.globalCompositeOperation='source-over';
    F.textAt('PARTIE 3',540,1000,'190px VT323, monospace',`rgba(255,59,48,${u2*fl})`);
    const u3=clamp((ts-CARD-2)/.5);
    F.textAt('Abonne-toi pour ne pas la rater',540,1110+(1-E.expoOut(u3))*18,'600 44px Inter, system-ui, sans-serif',`rgba(210,214,222,${u3*.9})`);
  }
}

/* ---------- une image du film ---------- */
function frame(t){
  if(t<2.6){                                        /* accroche : la voix derrière la porte, au ralenti */
    story(HOOK0+t*HOOKS,t);
  }else if(t<OFF){                                  /* « deux minutes plus tôt » */
    const c=F.ctx();c.setTransform(1,0,0,1,0,0);c.fillStyle='#000';c.fillRect(0,0,c.canvas.width,c.canvas.height);
    const u=clamp((t-2.9)/.3),fl=hash(Math.floor(t*16))<.2?.4:1;
    F.textAt('23:48',540,900,'170px VT323, monospace',`rgba(255,59,48,${u*fl*clamp((OFF-.1-t)/.3)})`);
    F.typed('Deux minutes plus tôt',540,1030,'56px "Special Elite", Georgia, serif',`rgba(232,228,218,${clamp((OFF-.1-t)/.3)})`,3.05,t,.045);
    F.screenFX(t);
  }else{
    const ts=t-OFF;story(ts,t);titles(ts);
  }
  F.subtitle(cue(t),t);
}

/* ---------- sous-titres ---------- */
function cue(t){
  const idx=EP.voiceIndex||{};
  const list=[...COLD_VO.map(([g,id])=>[g,id]),...VO.map(([s,id])=>[s+OFF,id])];
  for(const[g,id]of list){const v=idx[id];if(v&&t>=g&&t<g+v.dur+.3)return{start:g,dur:v.dur,role:v.role,sub:v.sub}}
  return null;
}

/* ---------- son ---------- */
const STEPS=[];{let prev=null;for(let ts=0;ts<BLACK;ts+=.005){const P=F.leaPose(ts,LEA),kk=Math.floor(P.ph/Math.PI);if(prev!==null&&kk!==prev&&P.amp>.12)STEPS.push(ts);prev=kk}}
const HEARTS=[];{let x=.3;while(x<7){HEARTS.push(x);x+=.62+.5*(x/7)}}
const HEARTS2=[];{let x=35.2;while(x<42){HEARTS2.push(x);x+=.62-.18*((x-35.2)/7)}}
function sound(S,out,from,base,voices){
  const T=g=>base+(g-from),at=(g,fn)=>{if(g>=from-.001)fn(T(g))},st=ts=>ts+OFF;
  const sil=S.gain(out),amb=S.gain(sil),echo=S.echoBus(out);   /* sil : les silences complets, amb : l'ambiance qui baisse sous les voix */
  const span=(g0,g1,fn)=>{if(g1>from+.05)fn(T(Math.max(g0,from)),T(g1),Math.max(g0,from))};
  /* accroche */
  span(0,2.6,(a,b)=>{S.rain(amb,a,b,.05);S.drone(amb,a,b,.1,.12)});
  at(2.45,x=>S.scare(out,x));
  at(2.6,x=>S.impact(out,x));
  for(let g=2.9;g<OFF;g+=.5)at(g,x=>S.tick(out,x,.05));
  for(let i=0;i<21;i++)at(3.05+i*.045,x=>S.type(out,x));
  /* histoire */
  for(const[te,a,dl]of LIGHTNING)at(st(te+dl),x=>S.thunder(amb,x,a,dl<.2));
  for(const h of HEARTS)at(st(h),x=>S.heart(out,x));
  at(st(1.8),x=>S.click(out,x,.15));
  for(const s of STEPS)at(st(s),x=>S.step(out,x));
  at(st(6.35),x=>S.clatter(out,x));
  for(const s of[9.0,9.4,9.8])at(st(s),x=>S.knock(out,x));
  at(st(17.1),x=>S.sting(out,x));
  for(const s of[23.0,23.3,23.6,23.9])at(st(s),x=>{S.knock(out,x);S.knock(out,x+.012)});
  at(st(32.4),x=>S.scare(out,x));
  for(const h of HEARTS2)at(st(h),x=>S.heart(out,x));
  at(st(42.2),x=>S.tick(out,x,.08));
  for(const s of[42.6,44.8,47.0])at(st(s),x=>S.ring(out,x,1.2));
  at(st(48.4),x=>S.click(out,x,.22));at(st(48.8),x=>S.beep(out,x));
  at(st(55.1),x=>S.click(out,x,.25));
  for(const[s,v]of[[57.75,.09],[58.25,.06],[58.75,.035]])at(st(s),x=>S.step(out,x,v));
  at(st(60.2),x=>S.click(out,x,.12));
  span(st(ROLL0-.2),st(ROLL1),(a,b)=>S.rewind(out,a,b-a));
  for(let s=ROLL0;s<ROLL1;s+=.11+.09*hash(Math.round(s*100)))at(st(s),x=>S.glitch(out,x));
  at(st(ROLL1),x=>S.impact(out,x));
  for(let s=ROLL1+.5;s<63.6;s+=.5)at(st(s),x=>S.tick(out,x,.03));
  at(st(73.8),x=>S.creak(out,x,1.2,.12,80));
  at(st(76.2),x=>S.sting(out,x));
  at(st(78.9),x=>{S.creak(out,x,.5,.16,70);S.heavy(out,x,echo)});
  at(st(BLACK),x=>S.impact(out,x));
  at(st(CARD),x=>S.impact(out,x));at(st(CARD+.8),x=>S.sting(out,x));
  /* nappes */
  span(st(0),st(BLACK),(a,b)=>S.rain(amb,a,b));
  span(st(0),st(60.2),(a,b,g0)=>S.drone(amb,a,b,.04+.07*clamp((g0-OFF)/60),.11));
  span(st(62.6),st(BLACK),(a,b)=>S.drone(amb,a,b,.05,.14,[55,58.3,27.5,82.4]));
  span(st(CARD),DUR,(a,b)=>S.drone(amb,a,b,.06,.0001,[41.2,43.6]));
  /* souffle du haut-parleur pendant que le répondeur enregistre */
  span(st(48.9),st(55.1),(a,b)=>{const g=S.ac.createGain();g.gain.setValueAtTime(.0001,a);g.gain.linearRampToValueAtTime(.04,a+.2);g.gain.setValueAtTime(.04,b-.1);g.gain.linearRampToValueAtTime(.0001,b);g.connect(out);S.noise(S.filt(g,'bandpass',2200,0,a,0,.6),a,b-a,true)});
  span(st(1.8),st(BLACK),(a,b,g0)=>{const g=S.ac.createGain();g.connect(amb);for(let x=g0-OFF;x<BLACK;x+=1/22)g.gain.setValueAtTime(.025*lamp(x),T(x+OFF));g.gain.setValueAtTime(0,b);S.osc('sawtooth',S.filt(g,'lowpass',420,0,a,0),a,b-a,100)});
  span(st(71.5),st(74.6),(a,b)=>S.riser(out,a,b-a));
  /* voix, et l'ambiance qui baisse dessous */
  const idx=EP.voiceIndex||{};
  amb.gain.setValueAtTime(1,base);
  for(const[g,id]of[...COLD_VO,...VO.map(([s,id])=>[s+OFF,id])]){
    const v=idx[id];if(!v)continue;
    if(g>=from-.001)S.voice(out,T(g),voices[id],VOL[v.role]||1);
    if(g+v.dur>from){amb.gain.setTargetAtTime(.45,T(Math.max(g,from)),.08);amb.gain.setTargetAtTime(1,T(g+v.dur),.25)}
  }
  /* deux silences complets : avant la voix de Léa derrière la porte, et quand le couloir s'éteint */
  for(const[s0,s1]of[[30.6,32.35],[60.2,60.75]]){
    if(st(s1)<=from)continue;const a=T(Math.max(st(s0),from));
    sil.gain.setValueAtTime(1,Math.max(base,a-.03));sil.gain.linearRampToValueAtTime(.0001,a);sil.gain.setValueAtTime(.0001,T(st(s1)));sil.gain.linearRampToValueAtTime(1,T(st(s1))+.4);
  }
}

const EP={dur:DUR,voices:'voix/partie-2/',frame,sound,voiceIndex:null};
window.EPISODE=EP;
})();
