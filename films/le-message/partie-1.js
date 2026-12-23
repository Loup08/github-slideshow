/* =====================================================================
   LE MESSAGE · PARTIE 1
   Temps de l'histoire « ts » (0 = Léa ouvre la porte, 23 h 44).
   Le film commence par une accroche de 4,5 s (la fin, au ralenti), d'où OFF.
   ===================================================================== */
(() => {
const{FL,track,E,clamp,wob,shot,lerpShot,flashAt,hash}=F;
const OFF=4.5,BLACK=69.0,STORY_END=93.8,DUR=OFF+STORY_END;

/* ---------- répliques (temps de l'histoire, id du fichier dans voix/partie-1) ---------- */
const VO=[[4.4,'l01'],[8.4,'l02'],[11.6,'l03'],[14.0,'l04'],[20.0,'l05'],[25.2,'l06'],[30.6,'l07'],[35.6,'l08'],[41.2,'l09'],
  [49.6,'l10'],[59.6,'l11'],[63.9,'l12'],[66.5,'l13'],[71.0,'l14'],[73.4,'l03'],[75.9,'l16'],[80.4,'l17'],[83.2,'l18']];
const COLD_VO=[[.2,'l13']];                       /* accroche, en temps du film */
const VOL={lea:1,msg:.9,robot:.85,chose:1.15,maman:.9};

/* ---------- lumière ---------- */
const LIGHTNING=[[0.8,.5,1.6],[9.5,.35,1.8],[22,.4,1.7],[38.05,.9,.7],[46.8,1.25,.08],[67.9,1.3,.05]];
const FLICK=[[47,49.2,.5],[52,56,.38],[60,61,.3],[63,66,.45],[67.4,BLACK,.6]];
function lamp(ts){
  if(ts<10.6||ts>=BLACK)return 0;
  let v=ts<10.75?E.p2out((ts-10.6)/.15):1;
  for(const[a,b,d]of FLICK)if(ts>=a&&ts<b){const n=Math.floor(ts*22);if(hash(n+a*977)<d)v*=.12+.3*hash(n*7+3)}
  if(ts>=46.8&&ts<47.1)v*=.2;
  return v;
}
const DOOR=track([[1.6,0],[1.75,.07,'p2out'],[2.05,.07],[3.1,1]]);
const clock=ts=>ts<40?'23:44':ts<51?'23:45':ts<59?'23:46':'23:47';
const ledOn=ts=>ts>=59.6&&ts<BLACK?1:ts<11.2?(ts%1<.5?1:0):ts>=73?(ts%.5<.25?1:0):ts>=BLACK+1.5?(ts%1<.5?1:0):0;
const count=ts=>ts<11.2?'1':ts<73?'0':'1';

/* ---------- Léa ---------- */
const faceT=track([[58.55,-1],[58.9,1]]);
const LEA={
  x:track([[0,860],[3.0,860],[6.6,600],[8.5,600],[11.0,70],[47.2,70],[50.2,180],[55.4,180],[56.35,72,'p2out']]),
  face:ts=>ts<58.55?-1:faceT(ts),
  head:track([[0,0],[6.6,0],[7.0,-.12],[8.3,-.12],[8.6,.1],[18.6,.1],[19.0,.3,'p2out'],[23.8,.3],[24.5,.16],[37.5,.16],[38.7,-.4,'expoOut'],[46.5,-.4],[47.3,-.1],[56,-.08],[56.4,.15],[58.4,.15],[58.9,.32]]),
  sh1:track([[0,.08],[10.85,.08],[11.05,-.2,'p2out'],[11.22,1.25,'expoOut'],[11.7,1.25],[12.4,.08],[47.2,.08],[47.6,.6,'expoOut'],[56.05,.6],[56.3,1.15,'expoOut'],[56.6,1.15],[57.0,.35]]),
  el1:track([[0,.3],[10.85,.3],[11.22,.12],[11.7,.12],[12.4,.3],[47.2,.3],[47.6,1.9,'expoOut'],[56.05,1.9],[56.3,.2],[56.6,.2],[57.0,2.7]]),
  sh2:track([[0,-.05],[47.2,-.05],[47.6,.5,'expoOut'],[56.3,.5],[56.6,1.0,'expoOut'],[58.4,1.0],[58.75,.55]]),
  el2:track([[0,.3],[47.2,.3],[47.6,1.7,'expoOut'],[56.3,1.7],[56.6,.5],[58.4,.5],[58.75,2.0]]),
  taps:[0,1,2,3,4,5].map(i=>56.75+i*.3),
  hops:[[38.6,38.88,14],[46.8,47.05,10]],
  startles:[[38.6,1],[46.8,1.6]],
  pony:[[6.6,.3],[11,.3],[38.6,.7],[46.8,1],[50.2,-.3],[56.35,-.45],[58.9,.7]],
  panic:[38.6,BLACK],phone:[56.38,BLACK],hunch:[58.9,BLACK]
};

/* ---------- la chose ---------- */
const TX=track([[46.8,-955],[53,-955],[53.25,-830,'expoOut'],[54.4,-830],[54.65,-700,'expoOut'],[55.6,-700],[55.85,-470,'expoOut'],[59.2,-470],[66.6,-120],[BLACK,-90]]);
const TY=track([[46.8,-330],[53,-330],[53.25,-170,'expoOut'],[54.4,-170],[54.65,-10,'expoOut'],[55.6,-10],[55.85,FL,'expoOut']]);
const TS=track([[46.8,.6],[53,.6],[55.85,.85],[66.6,1.0],[BLACK,1.05]]);
const REACH=track([[67.6,0],[68.5,1,'expoOut']]);
const thingOn=ts=>(ts>=46.8&&ts<47.25)||(ts>=53&&ts<55.95)||(ts>=59.2&&ts<BLACK);
function eyesA(ts){
  if(ts>=46.8&&ts<47.25)return 1;
  if(ts>=47.25&&ts<48.6)return .55*(1-(ts-47.25)/1.35);
  if(ts>=53&&ts<55.95)return .3+.1*Math.sin(ts*3);
  if(ts>=59.2&&ts<66.6){let a=.15+.75*(ts-59.2)/7.4;if(ts>61.5&&ts<61.62)a*=.05;return a}
  if(ts>=66.6&&ts<BLACK)return 1;
  return 0;
}

/* ---------- caméra (format vertical) ---------- */
const CX1=track([[0,720],[3,730],[6.6,560],[8.5,540],[11,-60],[18.6,-120]]),CS1=track([[0,1.5],[8.5,1.56],[11,1.72],[18.6,1.82]]);
const CS3=track([[24.3,1.9],[38,2.15]]);
const CS5=track([[47.2,1.12],[56.2,1.2]]);const CX5=track([[47.2,-300],[53,-430],[55.9,-430],[56.2,-250]]);
const CX6=track([[56.2,-280],[60,-40]]),CS6=track([[56.2,1.2],[66.6,1.7],[BLACK,1.85]]);
function cam(ts){
  let C;
  if(ts<19)C=shot(CX1(ts),CS1(ts),1400);
  else if(ts<24.3){const u=ts-19,s=2.6*(u<.6?1+.07*(1-E.expoOut(u/.6)):1)+Math.max(0,u-.6)*.04;C={x:-94,y:FL-179+100/s,s}}
  else if(ts<38.5)C=shot(-110,CS3(ts),1400);
  else if(ts<47.2){C=lerpShot(shot(-110,1.95,1400),{x:-900,y:-480,s:1.6},E.sine(clamp((ts-38.5)/3.5)));C.s*=1+.12*clamp((ts-42)/4.8)}
  else if(ts<56.2)C=shot(CX5(ts),CS5(ts),1400);
  else if(ts<BLACK)C=shot(CX6(ts),CS6(ts),1400);
  else if(ts>=85.7&&ts<87.4)C={x:840,y:FL-110,s:2.0};
  else C={x:-180,y:FL-150,s:2.4};
  const hh=ts<38.5?1.2:ts<BLACK?4.5:0;
  C.x+=hh*(Math.sin(ts*1.1)+.6*Math.sin(ts*2.7+1.3));C.y+=hh*(Math.cos(ts*1.37)+.5*Math.sin(ts*3.1));
  for(const[te,a]of[[38.6,2.5],[46.8,9],[68.45,6],[86.0,3],[86.4,3],[86.8,4]]){const d=ts-te;if(d>=0&&d<.3){const f=a*(1-d/.3)**2;C.x+=f*Math.sin(d*90);C.y+=f*Math.cos(d*77)}}
  return C;
}

/* ---------- une image de l'histoire ---------- */
function story(ts,tf){
  if(F.plate){F.plate(tf);return}                   /* version 3D : l'image vient de Blender (tools/render-3d.js) */
  const c=F.ctx(),C=cam(ts);
  c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.fillStyle='#000';c.fillRect(0,0,c.canvas.width,c.canvas.height);
  if(ts<BLACK){
    const lp=lamp(ts),fl=flashAt(ts,LIGHTNING),o=DOOR(ts);
    F.setCam(c,C);F.drawRoom(C);F.drawStairs();F.drawDoor(o);
    let eyes=null;
    if(thingOn(ts))eyes=F.drawThing({x:TX(ts),y:TY(ts),s:TS(ts),reach:REACH(ts),tilt:.15+.1*Math.sin(ts*.7)});
    else if(ts>=47.25&&ts<48.6)eyes=F.thingEyes(TX(47),TY(47),TS(47));
    const held=ts>=56.38;
    F.drawTable(!held);
    const hand=ts>=2.45?F.drawLea(F.leaPose(ts,LEA)):null;
    if(hand)F.drawCord(hand);
    F.setCam(c,C,1.3);F.drawFore();
    const ea=eyesA(ts);
    F.lightMap(C,{lamp:lp,flash:fl,door:o,eyes,eyesA:ea});
    F.emissive(C,{t:ts,led:ledOn(ts),clock:clock(ts),clockBoost:ts>=59&&ts<59.5?1.6:1,count:count(ts),lamp:lp,flash:fl,eyes,eyesA:ea});
    if(ts>=67.9&&ts<68.1)F.whiteFlash(.25*(1-(ts-67.9)/.2));
  }else if(ts>=85.7&&ts<87.4){
    /* la porte d'entrée dans le noir : un trait de lumière dessous, des pieds qui le coupent */
    F.setCam(c,C);c.globalCompositeOperation='lighter';
    const fl=.75+.25*Math.sin(ts*40)*(ts>85.9?1:0);
    const g=c.createLinearGradient(0,FL-30,0,FL);g.addColorStop(0,'rgba(255,190,120,0)');g.addColorStop(1,`rgba(255,200,140,${.9*fl})`);
    c.fillStyle=g;c.fillRect(766,FL-30,148,30);
    c.fillStyle=`rgba(255,214,160,${fl})`;c.fillRect(766,FL-5,148,5);
    c.fillStyle=`rgba(255,200,140,${.035*fl})`;c.fillRect(740,FL,200,40);
    c.globalCompositeOperation='source-over';
    const sh=clamp((ts-85.8)/.4);
    c.fillStyle='#000';c.fillRect(800+Math.sin(ts*2)*3,FL-6,26*sh,8);c.fillRect(858+Math.sin(ts*2+1)*3,FL-6,26*sh,8);
    c.strokeStyle='rgba(120,110,100,.07)';c.lineWidth=6;c.strokeRect(756,FL-436,168,436);
  }else if(ts<87.4){
    F.emissive(C,{t:ts,led:ledOn(ts),clock:ts<BLACK+1.2?null:clock(ts),clockBoost:.45,count:ts>=BLACK+1.2?count(ts):null,lamp:0});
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
    F.textAt('PARTIE 1',540,470,'700 40px Inter, system-ui, sans-serif',`rgba(255,59,48,${clamp((ts-1.8)/.4)*out})`);
  }
  if(ts>=87.7){
    const c=F.ctx(),u=clamp((ts-87.7)/.5);
    F.textAt('À SUIVRE',540,800,'120px "Special Elite", Georgia, serif',`rgba(236,232,222,${u})`);
    const u2=clamp((ts-88.5)/.3),fl=ts<89.2&&hash(Math.floor(ts*18))<.45?.25:1;
    F.screen(c);c.globalCompositeOperation='lighter';
    const g=c.createRadialGradient(540,950,0,540,950,380);g.addColorStop(0,`rgba(255,40,30,${.2*u2*fl})`);g.addColorStop(1,'rgba(255,40,30,0)');
    c.fillStyle=g;c.fillRect(160,570,760,760);c.globalCompositeOperation='source-over';
    F.textAt('PARTIE 2',540,1000,'190px VT323, monospace',`rgba(255,59,48,${u2*fl})`);
    const u3=clamp((ts-89.7)/.5);
    F.textAt('Abonne-toi pour ne pas la rater',540,1110+(1-E.expoOut(u3))*18,'600 44px Inter, system-ui, sans-serif',`rgba(210,214,222,${u3*.9})`);
  }
}

/* ---------- une image du film ---------- */
function frame(t){
  if(t<2.6){                                        /* accroche : la fin, au ralenti */
    const ts=67.45+t*(1.15/2.6);story(ts,t);
  }else if(t<OFF){                                  /* « trois minutes plus tôt » */
    const c=F.ctx();c.setTransform(1,0,0,1,0,0);c.fillStyle='#000';c.fillRect(0,0,c.canvas.width,c.canvas.height);
    const u=clamp((t-2.9)/.3),fl=hash(Math.floor(t*16))<.2?.4:1;
    F.textAt('23:44',540,900,'170px VT323, monospace',`rgba(255,59,48,${u*fl*clamp((OFF-.1-t)/.3)})`);
    F.typed('Trois minutes plus tôt',540,1030,'56px "Special Elite", Georgia, serif',`rgba(232,228,218,${clamp((OFF-.1-t)/.3)})`,3.05,t,.045);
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
  for(const[g,id]of list){const v=idx[id];if(v&&t>=g&&t<g+Math.max(v.dur,1)+.3)return{start:g,dur:Math.max(v.dur,1),role:v.role,sub:v.sub,mots:v.mots}}
  return null;
}

/* ---------- son ---------- */
const STEPS=[];{let prev=null;for(let ts=2.45;ts<BLACK;ts+=.005){const P=F.leaPose(ts,LEA),kk=Math.floor(P.ph/Math.PI);if(prev!==null&&kk!==prev&&P.amp>.12)STEPS.push(ts);prev=kk}}
const HEARTS=[];{let x=48;while(x<66){HEARTS.push(x);x+=1.0-.55*((x-48)/18)}}
function sound(S,out,from,base,voices){
  const T=g=>base+(g-from),at=(g,fn)=>{if(g>=from-.001)fn(T(g))},st=ts=>ts+OFF;
  const amb=S.gain(out),echo=S.echoBus(out);
  const span=(g0,g1,fn)=>{if(g1>from+.05)fn(T(Math.max(g0,from)),T(g1),Math.max(g0,from))};
  /* accroche */
  span(0,2.6,(a,b)=>{S.rain(amb,a,b,.05);S.drone(amb,a,b,.1,.12)});
  at((67.9-67.45)/(1.15/2.6),x=>S.scare(out,x));
  at(2.6,x=>S.impact(out,x));
  for(let g=2.9;g<OFF;g+=.5)at(g,x=>S.tick(out,x,.05));
  for(let i=0;i<22;i++)at(3.05+i*.045,x=>S.type(out,x));
  /* histoire */
  for(const[te,a,dl]of LIGHTNING)at(st(te+dl),x=>S.thunder(amb,x,a,dl<.2));
  at(st(1.6),x=>S.creak(out,x,.35,.08,120));at(st(2.05),x=>S.creak(out,x,1.1,.17,92));
  for(const s of STEPS)at(st(s),x=>S.step(out,x));
  at(st(10.6),x=>S.click(out,x,.15));at(st(11.22),x=>S.click(out,x,.25));
  at(st(19),x=>S.sting(out,x));at(st(24.5),x=>S.beep(out,x));
  for(const s of[38.6,39.7,40.9])at(st(s),x=>S.heavy(out,x,echo));
  at(st(46.8),x=>S.scare(out,x));
  for(const h of HEARTS)at(st(h),x=>S.heart(out,x));
  for(const[s,f]of[[53,80],[54.4,75],[55.6,70]])at(st(s),x=>{S.creak(out,x,.6,.15,f);S.heavy(out,x,echo)});
  at(st(56.35),x=>S.clatter(out,x));
  LEA.taps.forEach((d,i)=>at(st(d),x=>S.dtmf(out,x,i)));
  at(st(59),x=>S.sting(out,x));
  at(st(67.9),x=>S.scare(out,x));at(st(BLACK),x=>S.impact(out,x));
  for(let s=BLACK+1.5;s<73;s+=1)at(st(s),x=>S.tick(out,x));
  at(st(72.9),x=>S.click(out,x,.2));for(let s=73;s<79.4;s+=.5)at(st(s),x=>S.tick(out,x,.025));
  at(st(79.7),x=>S.beep(out,x));
  for(const s of[86.0,86.4,86.8])at(st(s),x=>S.knock(out,x));
  at(st(87.7),x=>S.impact(out,x));at(st(88.5),x=>S.sting(out,x));
  /* nappes */
  span(st(0),st(BLACK),(a,b)=>S.rain(amb,a,b));
  span(st(0),st(66),(a,b,g0)=>S.drone(amb,a,b,.03+.1*clamp((g0-OFF)/66),.13));
  span(st(BLACK+.5),st(85.6),(a,b)=>S.drone(amb,a,b,.05,.05,[41.2,43.6]));
  span(st(87.7),DUR,(a,b)=>S.drone(amb,a,b,.06,.0001,[41.2,43.6]));
  span(st(24.6),st(38),(a,b)=>{const g=S.ac.createGain();g.gain.setValueAtTime(.0001,a);g.gain.linearRampToValueAtTime(.045,a+.2);g.gain.setValueAtTime(.045,b-.3);g.gain.linearRampToValueAtTime(.0001,b);g.connect(out);S.noise(S.filt(g,'bandpass',2200,0,a,0,.6),a,b-a,true)});
  span(st(79.9),st(85.5),(a,b)=>{const g=S.ac.createGain();g.gain.setValueAtTime(.0001,a);g.gain.linearRampToValueAtTime(.04,a+.2);g.gain.setValueAtTime(.04,b-.2);g.gain.linearRampToValueAtTime(.0001,b);g.connect(out);S.noise(S.filt(g,'bandpass',2200,0,a,0,.6),a,b-a,true)});
  span(st(10.6),st(BLACK),(a,b,g0)=>{const g=S.ac.createGain();g.connect(amb);for(let x=g0-OFF;x<BLACK;x+=1/22)g.gain.setValueAtTime(.025*lamp(x),T(x+OFF));g.gain.setValueAtTime(0,b);S.osc('sawtooth',S.filt(g,'lowpass',420,0,a,0),a,b-a,100)});
  span(st(59),st(66),(a,b)=>S.riser(out,a,b-a));
  /* voix, et l'ambiance qui baisse dessous */
  const idx=EP.voiceIndex||{};
  amb.gain.setValueAtTime(1,base);
  for(const[g,id]of[...COLD_VO,...VO.map(([s,id])=>[s+OFF,id])]){
    const v=idx[id];if(!v)continue;
    if(g>=from-.001)S.voice(out,T(g),voices[id],VOL[v.role]||1);
    if(g+v.dur>from){amb.gain.setTargetAtTime(.45,T(Math.max(g,from)),.08);amb.gain.setTargetAtTime(1,T(g+v.dur),.25)}
  }
  /* silence total juste avant « Trop tard » : on coupe aussi la pluie et la lampe */
  if(st(66.5)>from){amb.gain.cancelScheduledValues(T(Math.max(st(66),from)));amb.gain.setValueAtTime(.0001,T(Math.max(st(66),from)));amb.gain.setValueAtTime(.45,T(st(66.5)));amb.gain.setTargetAtTime(1,T(st(69.4)),.25)}
}

const EP={dur:DUR,voices:'voix/partie-1/',frame,sound,voiceIndex:null};
window.EPISODE=EP;
})();
