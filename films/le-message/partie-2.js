/* =====================================================================
   LE MESSAGE · PARTIE 2 · « La porte »
   Temps de l'histoire « ts » (0 = juste après le noir de la partie 1, 23 h 48).
   Le film commence par une accroche de 4,8 s, d'où OFF.
   Chaque plan est une entrée de SHOTS : [début, fin, fonction(ts, u)], u allant de 0 à 1.
   La chose ne dit que ce qu'elle a déjà entendu, mot pour mot.
   ===================================================================== */
(() => {
const{FL,W,H,track,E,clamp,flashAt,hash,shot}=F;
const{mix,smooth,rgb,soft,glow,drift,layer,put,lit}=K;
const OFF=4.8,BLACK=90.3,CARD=90.9,STORY_END=96.6,DUR=OFF+STORY_END;

/* ---------- répliques ---------- */
const VO=[[7.5,'p01'],[10.5,'m01'],[15.2,'s01'],[20.8,'m02'],[24.3,'p01'],[27.2,'m03'],[37.1,'p02'],
  [50.9,'t01'],[53.9,'t02'],[56.8,'r01'],[67.9,'c00'],[73.9,'r02'],[76.4,'r03'],[80.6,'m04'],[83.5,'n01'],[87.0,'n02']];
const COLD_VO=[[.9,'p02']];
const VOL={lea:1.15,porte:.95,souvenir:.8,robot:.85,chose:1.5,maman:.95,msg:1};
/* volume de la voix de Léa à l'instant ts : fait bouger ses lèvres */
function lips(ts){const ix=EP.voiceIndex||{};for(const[s,id]of VO){const v=ix[id];if(!v||v.role!=='lea'||ts<s||ts>s+v.dur)continue;const f=(ts-s)*30,i=Math.floor(f),e=v.env||[];return clamp(mix(e[i]||0,e[i+1]||0,f-i)*.8)}return 0}

/* ---------- lumière ---------- */
const LIGHTNING=[[.7,.55],[12.2,.35],[43.1,.6],[89.75,1.3]];
const FLICK=[[1.6,2.5,.6],[22.9,24.1,.25],[64.6,64.95,1],[66.05,66.4,1],[67.4,67.75,1],[69.2,69.9,.5]];
function lamp(ts){
  if(ts<1.6)return 0;
  let v=ts<1.75?E.p2out((ts-1.6)/.15):1;
  for(const[a,b,d]of FLICK)if(ts>=a&&ts<b){if(d===1)v*=.03;else{const n=Math.floor(ts*22);if(hash(n+(a*97|0))<d)v*=.12+.3*hash(n*7+3)}}
  return v*(.97+.03*Math.sin(ts*31));
}
const under=ts=>ts<61.4?1:ts<61.7?(hash(Math.floor(ts*30))<.5?1:.15):0;
function feet(ts){if(ts<59.3)return{a:1,dx:0};if(ts<60.9){const u=(ts-59.3)/1.6;return{a:1,dx:560*E.p2in(u)+16*Math.sin(u*14)}}return null}
const ROLL0=71.3,ROLL1=72.5;
const clock=ts=>{if(ts<13)return'23:48';if(ts<28)return'23:49';if(ts<45.9)return'23:50';if(ts<ROLL0)return'23:51';if(ts<ROLL1){const k=Math.min(7,Math.floor((ts-ROLL0)/(ROLL1-ROLL0)*8));return'23:'+(51-k)}return'23:44'};
const blink=(ts,list)=>list.reduce((s,b)=>Math.max(s,Math.abs(ts-b)<.09?1-Math.abs(ts-b)/.09:0),0);
const kick=(ts,list)=>list.reduce((s,[t0,a])=>{const d=ts-t0;return d>=0&&d<.4?s+a*(1-d/.4)**2*Math.sin(d*85):s},0);

/* ---------- Léa, plans larges (profil) ---------- */
const LEA={
  x:track([[10.6,-60],[13.6,520],[42.2,560],[43.5,150,'p2out'],[72,150],[72.1,60]]),
  face:t=>t<60?1:-1,
  head:track([[10.2,-.05],[13,.06],[42.2,-.2],[43.6,-.05],[72,0],[74.6,.05],[75.4,.16]]),
  sh1:track([[10.2,.1],[42.2,1.5],[43.5,.7],[72,.08]]),el1:track([[10.2,.35],[42.2,.3],[43.6,1.0],[72,.3]]),
  sh2:track([[10.2,-.05],[42.2,1.1],[43.6,.7],[72,-.05]]),el2:track([[10.2,.35],[42.2,.5],[43.6,1.1],[72,.3]]),
  taps:[],hops:[],startles:[[42.3,1.6]],pony:[[10.6,.4],[13.6,.4],[42.3,1],[43.5,-.8]],panic:[42,46],phone:[999,999],hunch:[42.3,46]
};

/* ---------- plan : visage de Léa, vu depuis la porte ---------- */
const FC={x:700,y:-90,z:330,f:1300,cx:640,cy:900};
function faceShot(ts,P,o={}){
  const lp=lamp(ts),ud=o.under??under(ts),fl=flashAt(ts,LIGHTNING),z=o.zoom||1,hx=drift(ts,1)*9+(o.kx||0),hy=drift(ts,2)*9+(o.ky||0);
  const L={amb:[.05,.06,.095],lamp:lp,flash:fl*.8,under:0};
  const C={...FC,cx:FC.cx-hx*.4-(z-1)*120,f:FC.f*(1+(z-1)*.5),cy:FC.cy-hy*.4};
  const sp=o.thing?[{x:o.thing.x,draw:(g,Pj)=>{const q=o.thing,[x,y]=Pj(q.x,FL,q.z),u=y-Pj(q.x,FL-1,q.z)[1];K.thing(g,x,y,u*(q.k||1),{tilt:q.tilt,eyes:q.eyes*(.35+.65*lp),t:ts,rim:[255,176,100,.35*lp]})}}]:[];
  put(layer('bg',o.focus??9,g=>K.drawRoomP(g,C,L,{sprites:sp})));
  const red=o.red||0,X=(P.x??400)+hx,Y=(P.y??860)+hy,s=(P.s||1.35)*z;
  const light=g=>{
    g.fillStyle=rgb(40+130*fl,43+150*fl,60+190*fl);g.fillRect(0,0,W,H);g.globalCompositeOperation='lighter';
    if(ud>0)soft(g,X+30,Y+760*s,1400*s,255,184,128,.66*ud*(o.uk??1));
    if(lp>0){soft(g,1180,Y-160,1050,255,168,90,.62*lp);soft(g,X-20,Y-20*s,640*s,226,186,158,.42*lp)}
    if(red>0)soft(g,X+560,Y+420,1250,255,30,22,.85*red);
    if(o.hush)soft(g,X,Y,900,120,136,190,.25*o.hush);
  };
  put(K.face({...P,x:X,y:Y,s,mouth:Math.max(P.mouth||0,lips(ts)),breath:P.breath??Math.sin(ts*(P.fear>.5?5.2:2.4))},light));
  /* liseré chaud de la lampe sur les cheveux */
  if(lp>0){const c=F.ctx();F.screen(c);c.save();c.translate(X,Y);c.scale(s,s);c.translate(0,300);c.rotate(P.tilt||0);c.translate(0,-300);c.globalCompositeOperation='lighter';c.lineCap='round';for(const[w,a]of[[26,.035],[15,.05],[8,.07],[3,.12]]){c.strokeStyle=rgb(255,176,96,a*lp);c.lineWidth=w;c.beginPath();c.moveTo(70,-344);c.bezierCurveTo(170,-322,234,-236,238,-80);c.stroke();c.beginPath();c.moveTo(262,-150);c.bezierCurveTo(316,-20,298,200,262,340);c.stroke()}c.restore()}
  if(o.over)o.over(F.ctx(),X,Y,s);
  K.film(o.tf??ts,{ca:o.ca||0,vig:.7});
}

/* ---------- plan : œil au judas (la lumière du couloir fait un disque sur son œil) ---------- */
function eyeShot(ts,P){
  const{ex=0,open=1.1,gx=0,gy=0,bl=0,lampOn=1,pupil=1}=P;
  put(lit('eyeC',g=>{g.translate(540+ex+drift(ts,3)*7,860+drift(ts,4)*7);g.scale(4.6,4.6);g.translate(90,16);K.paintFace(g,{open,gx,gy,blink:bl,fear:.7,pupil})},
    g=>{g.fillStyle='rgb(20,21,31)';g.fillRect(0,0,W,H);g.globalCompositeOperation='lighter';soft(g,540,2000,1000,255,170,100,.32);soft(g,1200,500,900,255,160,90,.12);if(lampOn>0){glow(g,540,850,300,[[0,rgb(255*lampOn,218*lampOn,170*lampOn)],[.8,rgb(236*lampOn,188*lampOn,132*lampOn)],[.93,rgb(200*lampOn,140*lampOn,90*lampOn,.4)],[1,'rgba(0,0,0,0)']]);soft(g,540,850,620,255,180,110,.16*lampOn)}}));
  K.film(ts,{bloom:.45});
}

/* ---------- plan : combiné au bout de son fil ---------- */
function handsetShot(ts,o={}){
  const lp=lamp(ts),fl=flashAt(ts,LIGHTNING),a=.13*Math.sin(ts*2.1+.6)*Math.exp(-(o.age||0)*.18)+(o.a0||0),hx=drift(ts,5)*8;
  const C={x:330,y:120,z:300,f:1100*(o.z||1),cx:600+hx*.5,cy:800};
  put(layer('bg',11,g=>K.drawRoomP(g,C,{amb:[.05,.06,.1],lamp:lp,flash:fl,under:0})));
  put(lit('hs',g=>K.handset(g,{ang:a,x:430+hx,y0:-90,len:o.len||620,s:o.s||1.2,buzz:o.buzz||0,t:ts}),
    g=>{g.fillStyle=rgb(84+150*fl,86+160*fl,110+145*fl);g.fillRect(0,0,W,H);g.globalCompositeOperation='lighter';soft(g,1050,720,1300,255,188,116,.95*lp);if(o.red)soft(g,900,200,1300,255,30,20,.8*o.red)}));
  K.film(ts,{});
}

/* ---------- plan : le judas ---------- */
function judasShot(ts){
  let l=1,who=null,eye=null,lz=330;const n=Math.floor(ts*24);
  if(ts<36){l=ts>35.2&&hash(n)<.4?.35:1;who={z:250,tilt:.02*Math.sin(ts)}}
  else if(ts<36.5)l=0;
  else if(ts<40.3){const u=smooth(37.3,39.8,ts);l=ts<36.75?(hash(n)<.5?.2:1):1;lz=190;who={z:mix(112,98,smooth(36.5,40.3,ts)),tilt:.04+.52*u,eyes:.75*u,sx:3*Math.sin(ts*31)*u,sy:0}}
  else if(ts<41.2)l=0;
  else{const u=ts-41.2,j=hash(Math.floor(u*9)),j2=hash(Math.floor(u*9)+40);l=1;eye={open:u<.07?.3:u>.62&&u<.74?.05:1.08,gx:(j-.5)*(u<.5?1.1:.15),gy:(j2-.5)*(u<.5?.9:.1),sx:kick(ts,[[41.2,26]]),sy:kick(ts,[[41.2,18]])}}
  const c=F.ctx();K.judas({t:ts,lamp:l,lz,who:l>.05?who:null,eye});
  if(ts<33.45){F.screen(c);c.fillStyle=`rgba(0,0,0,${1-(ts-33.2)/.25})`;c.fillRect(0,0,W,H)}
  K.film(ts,{ca:eye?9*Math.exp(-(ts-41.2)*4):0,vig:.2});
}

/* ---------- plan : l'escalier, d'en bas ---------- */
function stairsShot(ts,u){
  const fl=flashAt(ts,LIGHTNING),lp=.8*(.88+.12*Math.sin(ts*1.7)),C={x:-190-46*E.sine(u),y:90-22*u,z:112,f:820,cx:540+drift(ts,7)*6,cy:1330-60*u+drift(ts,8)*6};
  const on=fl>.25;
  put(layer('st',0,g=>K.drawRoomP(g,C,{amb:[.03,.038,.07],lamp:lp*(fl>.2?.3:1),flash:fl,under:0},{n:2,noTable:1,sprites:on?[{x:-960,draw:(g,P)=>{const[x,y]=P(-968,-330,112),q=y-P(-968,-331,112)[1];K.thing(g,x,y,q*.66,{tilt:.42,eyes:.9,t:ts,rim:[170,190,240,.45]})}}]:[]})));
  K.film(ts,{vig:.75});
}

/* ---------- plan : porte ---------- */
const KN1=[[6.0,1],[6.45,1],[6.9,1.2]],KN2=[[22.9,1.8],[23.12,1.8],[23.36,2],[23.62,2],[23.9,2.6]];
function doorShot(ts,o={}){
  const kn=[...KN1,...KN2],sh=kick(ts,kn.map(([t,a])=>[t,a*7]));
  const d=KN2.map(([t])=>ts-t).filter(v=>v>=0);
  K.doorFront({t:ts,x:540+drift(ts,9)*5+kick(ts,kn.map(([t,a])=>[t,a*3])),y:960+drift(ts,10)*5,shake:sh,under:under(ts),feet:feet(ts),lamp:lamp(ts),flash:flashAt(ts,LIGHTNING),dust:d.length?Math.max(...d):0,...o});
  K.film(ts,{});
}
/* main et poignée */
const HU=track([[13.5,0],[14.9,.86],[15.4,.93],[17.2,.95],[17.55,0,'p2in']]),LEV=track([[18.1,0],[19.2,1],[19.62,.94],[19.72,0,'p2out']]);
function handleShot(ts,u){
  const h=HU(ts),zz=mix(2.2,2.5,E.sine(u)),pulse=ts>15.2&&ts<17.8?.5+.5*Math.sin((ts-15.2)*7):0;
  K.doorFront({t:ts,zoom:zz,x:664+drift(ts,11)*3,y:890+drift(ts,12)*3+kick(ts,[[19.72,5]]),lever:LEV(ts)+(ts>19.2&&ts<19.6?.05*Math.sin(ts*70):0)+kick(ts,[[19.72,.12]]),under:1,lamp:1.1*lamp(ts),key:.42,flash:0,shake:kick(ts,[[19.45,4]])});
  if(h>.01)put(lit('hand',g=>K.hand(g,mix(-420,462,h)+drift(ts*1.6,13)*7,mix(1720,1136,h)+drift(ts*1.6,14)*7,1.25,-.62,.1+.12*Math.sin(ts*1.3)+(ts>17.1?.5*smooth(17.1,17.35,ts):0),ts),
    g=>{g.fillStyle='rgb(62,60,76)';g.fillRect(0,0,W,H);g.globalCompositeOperation='lighter';soft(g,-60,820,1300,255,184,118,.9);soft(g,900,1800,900,255,170,100,.45)}));
  if(pulse>0){const c=F.ctx();F.screen(c);c.save();c.globalCompositeOperation='lighter';soft(c,-120,500,1300,255,24,14,.2*pulse);c.restore()}
  K.film(ts,{});
}
const wideShot=(ts,C,o={})=>{const kx=kick(ts,[[42.3,14]]);K.wide({t:ts,C:{...C,x:C.x+drift(ts,15)*4+kx,y:C.y+drift(ts,16)*4},lamp:lamp(ts),flash:flashAt(ts,LIGHTNING),under:under(ts),feet:feet(ts),clock:clock(ts),count:'1',S:F.leaPose(ts,LEA),handsetAng:.12*Math.sin(ts*2.1),...o});K.film(ts,{})};
const clockShot=(ts,u)=>{const z=1.04+.1*u;put(layer('ck',0,g=>{g.translate(540,960);g.scale(z,z);g.translate(-540+drift(ts,17)*4,-960+drift(ts,18)*4);K.clockFace(g,clock(ts),{a:.9+.1*Math.sin(ts*40)*(ts>ROLL0&&ts<ROLL1?3:.4),lamp:.9*lamp(ts)})}));K.film(ts,{})};
const machineShot=(ts,u,o={})=>{const z=1.02+.12*u;put(layer('ma',0,g=>{g.translate(540,960);g.scale(z,z);g.translate(-540+drift(ts,19)*4,-960+drift(ts,20)*4);K.machine(g,{t:ts,lamp:.75*lamp(ts),count:'1',reel:ts*3.2,led:1,...o})}));K.film(ts,{})};

/* ---------- découpage ---------- */
const SHOTS=[
[0,3.4,ts=>handsetShot(ts,{age:ts})],
[3.4,6.47,(ts,u)=>{const look=track([[3.4,-.1],[4.0,-.1],[4.2,.95,'expoOut'],[5.0,.95],[5.2,-.7,'expoOut'],[5.9,-.6],[6.05,0,'expoOut']]);faceShot(ts,{open:ts>6.02?1.32:1.06,gx:look(ts),fear:ts>6?1:.55,mouth:.1+.06*Math.sin(ts*2.4),blink:blink(ts,[3.75,4.1,5.1]),tilt:.03*look(ts),pupil:1.1},{zoom:1+.05*u,ky:kick(ts,[[6.02,12]])})}],
[6.47,10.2,(ts,u)=>doorShot(ts,{zoom:1+.09*E.sine(u),y:975+30*u})],
[10.2,13.4,(ts,u)=>wideShot(ts,shot(track([[10.2,90],[13.4,520]])(ts),1.62,1430))],
[13.4,20.3,handleShot],
[20.3,22.85,(ts,u)=>faceShot(ts,{open:1.12,gx:.05,gy:ts<20.7?.6:0,fear:.85,tilt:-.03,blink:blink(ts,[20.6]),pupil:1.25,mouth:.05},{zoom:1.1+.05*u})],
[22.85,26.2,(ts,u)=>doorShot(ts,{zoom:1.12+.12*E.sine(u),y:940})],
[26.2,30.7,(ts,u)=>faceShot(ts,{open:1.1+.1*smooth(29.9,30.4,ts),gx:.03*Math.sin(ts*3),fear:.75,tilt:.04*Math.sin(ts*.7),blink:blink(ts,[26.9,29.98]),pupil:1.2,mouth:.04},{zoom:1.14+.12*u})],
[30.7,33.2,(ts,u)=>{const g=track([[30.7,0],[32.3,0],[32.42,.35,'expoOut'],[32.9,.35]]);eyeShot(ts,{ex:track([[30.7,-330],[31.7,0,'p2out']])(ts),open:1.0+.22*smooth(32.2,32.5,ts),gx:g(ts),bl:blink(ts,[31.75]),pupil:1.25-.45*smooth(31.4,32.2,ts)})}],
[33.2,42.3,judasShot],
[42.3,43.55,(ts,u)=>wideShot(ts,shot(track([[42.3,560],[43.55,260,'p2out']])(ts),1.6,1430))],
[43.55,45.0,(ts,u)=>faceShot(ts,{open:1.3,gx:track([[43.5,0],[44.5,0],[44.62,.8,'expoOut']])(ts),gy:ts>44.55?.25:0,fear:1,mouth:.3+.16*Math.sin(ts*9),blink:blink(ts,[44.5]),pupil:.75,tilt:.05*Math.sin(ts*3)},{zoom:1.22-.05*u,ky:8*Math.sin(ts*9)})],
[45.0,46.9,clockShot],
[46.9,50.6,(ts,u)=>handsetShot(ts,{age:3,buzz:[46.4,48.4].some(r=>ts>=r&&ts<r+1.2)?1:0,s:1.3+.1*u,len:600,z:1+.04*u,red:ts>50?.7:0})],
[50.6,53.6,(ts,u)=>machineShot(ts,u)],
[53.6,56.6,(ts,u)=>faceShot(ts,{open:1.12,gx:.75,gy:.12,fear:1,tear:smooth(54.2,56.4,ts),tilt:.05,blink:blink(ts,[54.1]),pupil:1.2,mouth:.12+.05*Math.sin(ts*5)},{zoom:1.12+.08*u,red:.75+.1*Math.sin(ts*9)})],
[56.6,58.8,(ts,u)=>machineShot(ts,.6+.4*u,{led:ts<58.5?1:0,reel:Math.min(ts,58.4)*3.2})],
[58.8,62.4,(ts,u)=>doorShot(ts,{zoom:1.02+.05*u,y:980})],
[62.4,69.9,(ts,u)=>{
  /* la peur retombe, elle ferme les yeux. Derrière elle, à chaque coupure de courant, la chose est plus près. */
  const th=ts<64.7?null:ts<66.2?{x:-300,z:172,tilt:.1,eyes:.55}:ts<67.55?{x:-20,z:196,tilt:.3,eyes:.75}:{x:262,z:250,tilt:.42+.12*smooth(67.6,69.4,ts),eyes:.95,k:.94};
  const cl=smooth(63.0,63.5,ts)*(1-smooth(68.15,68.3,ts));
  faceShot(ts,{x:360,y:800,open:mix(1.0,1.36,smooth(68.15,68.4,ts)),gx:track([[68.4,0],[68.9,0],[69.1,1,'expoOut']])(ts),fear:mix(.35,1,smooth(68.1,68.5,ts)),blink:cl,tilt:track([[62.4,.02],[63.6,-.05],[68.1,-.05],[68.4,0,'expoOut']])(ts),pupil:.85,mouth:ts<64.6?.22*smooth(62.8,63.3,ts)*(1-smooth(63.8,64.6,ts)):.16*smooth(68.2,68.6,ts),breath:ts<68?Math.sin(ts*1.9):.9},
    {zoom:1+.14*u,thing:th,under:0,focus:mix(9,4.5,smooth(65,68,ts)),hush:1,over:(c,X,Y,s)=>{const q=clamp((ts-68.45)/1.0);if(q>0){c.save();c.translate(X-360,(Y-800)*.8);K.fingers(c,q,ts);c.restore()}},ca:ts>69.3?14*(ts-69.3):0})}],
[69.9,ROLL0,(ts,u)=>{const b=61.8-59.5*E.p2in(u*.55+.45*u*u);draw(Math.max(.75,b))}],
[ROLL0,73.2,clockShot],
[73.2,77.7,(ts,u)=>wideShot(ts,shot(mix(-70,-110,E.sine(u)),1.86+.16*E.sine(u),1430),{portrait:1,led:ts%1<.5?1:0,under:0,feet:null})],
[77.7,82.6,(ts,u)=>faceShot(ts,{open:mix(1.05,1.25,smooth(79.6,80.1,ts)),gx:ts<80.2?.7:0,gy:ts<80.2?.1:0,fear:mix(.6,1,smooth(79.4,80.2,ts)),blink:blink(ts,[78.3,80.2,81.9]),tilt:.03*Math.sin(ts),pupil:1.2,mouth:.06},{zoom:1.05+.12*u,under:0,hush:.8,red:ts%1<.5?.3:.05})],
[82.6,85.7,(ts,u)=>machineShot(ts,u,{led:ts<82.9?0:1})],
[85.7,BLACK,stairsShot]
];
function draw(ts){for(const[a,b,fn]of SHOTS)if(ts>=a&&ts<b){K.black();fn(ts,(ts-a)/(b-a));return}K.black()}

/* ---------- textes à l'écran ---------- */
function titles(ts){
  const c=F.ctx();
  if(ts>.5&&ts<3.4){
    const out=clamp((3.35-ts)/.4),word='LE MESSAGE';F.screen(c);c.font='118px "Special Elite", Georgia, serif';c.textAlign='left';c.textBaseline='alphabetic';let x=540-c.measureText(word).width/2;
    [...word].forEach((ch,i)=>{const u=clamp((ts-.5-i*.07)/.2),fl=hash(Math.floor(ts*20)+i*31)<.1?.35:1;c.fillStyle=`rgba(236,232,222,${u*out*fl})`;c.fillText(ch,x,F.plate?760:1420);x+=c.measureText(ch).width});
    F.textAt('PARTIE 2 · LA PORTE',540,F.plate?836:1496,'700 42px Inter, system-ui, sans-serif',`rgba(255,72,58,${clamp((ts-1.35)/.3)*out})`);
  }
  if(ts>=CARD){
    const u=clamp((ts-CARD)/.4),u2=clamp((ts-CARD-.7)/.2),fl=ts<CARD+1.4&&hash(Math.floor(ts*18))<.45?.25:1,u3=clamp((ts-CARD-1.7)/.5);
    F.screen(c);c.save();c.globalCompositeOperation='lighter';soft(c,540,960,640,255,36,24,.32*u2*fl);c.restore();
    F.textAt('À SUIVRE',540,800,'120px "Special Elite", Georgia, serif',`rgba(236,232,222,${u})`);
    F.textAt('PARTIE 3',540,1000,'190px VT323, monospace',`rgba(255,59,48,${u2*fl})`);
    F.textAt('Tu monterais, toi ?',540,1130+(1-E.expoOut(u3))*18,'700 58px Inter, system-ui, sans-serif',`rgba(240,240,244,${u3})`);
    K.film(ts,{bloom:.3,vig:.3});
  }
}

/* ---------- une image du film ---------- */
function frame(t){
  if(F.plate&&(t<3.35||t>=OFF))F.plate(t);          /* version 3D : l'image vient de Blender (tools/render-3d.js) */
  else if(t<3.35){                                       /* accroche : son œil au judas, et sa propre voix de l'autre côté */
    K.black();const u=t/3.35;eyeShot(t,{ex:track([[0,-60],[.7,0,'p2out']])(t),open:1.0+.34*smooth(1.0,1.5,t),gx:track([[1.2,0],[1.35,.3,'expoOut'],[2.2,.3],[2.35,-.2,'expoOut']])(t),bl:blink(t,[.55]),pupil:1.2-.55*smooth(.9,1.6,t),lampOn:t>2.9?(hash(Math.floor(t*24))<.5?.25:1):1});
    if(t>3.2)K.black();
  }else if(t<OFF){
    K.black();const u=clamp((t-3.4)/.12),o=clamp((OFF-.05-t)/.2),fl=hash(Math.floor(t*16))<.2?.5:1;
    F.textAt('23:48',540,930,'200px VT323, monospace',`rgba(255,59,48,${u*fl*o})`);
    F.typed('Deux minutes plus tôt',540,1050,'56px "Special Elite", Georgia, serif',`rgba(232,228,218,${o})`,3.5,t,.03);K.film(t,{bloom:.5,vig:.3});
  }else{
    draw(t-OFF);
  }
  if(t>=OFF){
    const ts=t-OFF;
    if(ts>=69.6&&ts<ROLL1+.2){const a=ts<69.9?(ts-69.6)/.3:ts<ROLL0?1:.7*(1-(ts-ROLL0)/(ROLL1+.2-ROLL0));F.glitch(ts,a);
      if(ts>=69.9&&ts<ROLL0){F.textAt('◀◀',150,380,'90px VT323, monospace','rgba(255,255,255,.85)','left')}}
    titles(ts);
  }
  F.subtitle(cue(t),t);
}

/* ---------- sous-titres ---------- */
function cue(t){
  const idx=EP.voiceIndex||{};
  for(const[g,id]of[...COLD_VO,...VO.map(([s,id])=>[s+OFF,id])]){const v=idx[id];if(v&&t>=g&&t<g+Math.max(v.dur,1)+.3)return{start:g,dur:Math.max(v.dur,1),role:v.role,sub:v.sub,mots:v.mots}}
  return null;
}

/* ---------- son ---------- */
const STEPS=[];{let prev=null;for(let ts=10;ts<45;ts+=.005){const P=F.leaPose(ts,LEA),kk=Math.floor(P.ph/Math.PI);if(prev!==null&&kk!==prev&&P.amp>.12)STEPS.push(ts);prev=kk}}
const beats=(a,b,p0,p1)=>{const l=[];let x=a;while(x<b){l.push(x);x+=mix(p0,p1,(x-a)/(b-a))}return l};
function sound(S,out,from,base,voices){
  const T=g=>base+(g-from),at=(g,fn)=>{if(g>=from-.001)fn(T(g))},st=ts=>ts+OFF,A=(ts,fn)=>at(st(ts),fn);
  const sil=S.gain(out),amb=S.gain(sil),echo=S.echoBus(out);   /* sil : silences complets, amb : ambiance qui baisse sous les voix */
  const span=(g0,g1,fn)=>{if(g1>from+.05)fn(T(Math.max(g0,from)),T(g1),Math.max(g0,from))};
  const hiss=(g0,g1,v=.04)=>span(st(g0),st(g1),(a,b)=>{const g=S.ac.createGain();g.gain.setValueAtTime(.0001,a);g.gain.linearRampToValueAtTime(v,a+.15);g.gain.setValueAtTime(v,Math.max(a+.16,b-.1));g.gain.linearRampToValueAtTime(.0001,b);g.connect(out);S.noise(S.filt(g,'bandpass',2200,0,a,0,.6),a,b-a,true)});
  /* accroche */
  at(.02,x=>S.breath(out,x,.8,.09,1));at(1.7,x=>S.breath(out,x,.5,.1,1));for(const h of[.1,.95,1.75,2.4,2.95])at(h,x=>S.heart(out,x));
  span(0,3.2,(a,b)=>S.drone(amb,a,b,.05,.16));at(3.2,x=>S.impact(out,x));
  for(let i=0;i<21;i++)at(3.5+i*.03,x=>S.type(out,x));
  /* retour : combiné décroché */
  A(.7,x=>S.thunder(amb,x+.5,.55,false));for(let s=.15;s<3.3;s+=.5)A(s,x=>S.busy(out,x,.075));for(let s=3.65;s<6;s+=.5)A(s,x=>S.busy(out,x,.018));
  A(1.6,x=>S.click(out,x,.15));
  A(3.6,x=>S.breath(out,x,.8,.05,1));A(4.6,x=>S.breath(out,x,.9,.04,-1));A(6.05,x=>S.breath(out,x,.3,.08,1));
  for(const[s,a]of KN1)A(s,x=>S.knock(out,x));
  for(const s of STEPS)A(s,x=>S.step(out,x,.14));
  A(12.2,x=>S.thunder(amb,x+1,.35,false));
  /* la poignée */
  A(13.8,x=>S.breath(out,x,1.1,.035,1));A(15.1,x=>S.sting(out,x));A(17.3,x=>S.breath(out,x,.35,.09,1));
  A(18.1,x=>S.metal(out,x,1.15,.13));for(const s of[19.22,19.34,19.46,19.56])A(s,x=>S.click(out,x,.2));A(19.72,x=>{S.click(out,x,.35);S.heavy(out,x,null)});
  span(st(18),st(19.7),(a,b)=>S.riser(out,a,b-a));
  for(const h of beats(18.2,22.8,.8,.7))A(h,x=>S.heart(out,x));
  /* on refrappe */
  for(const[s]of KN2)A(s,x=>{S.knock(out,x);S.heavy(out,x,echo)});
  A(30.75,x=>S.breath(out,x,1,.035,1));A(32.35,x=>S.breath(out,x,.4,.05,1));
  /* le judas */
  span(st(33.2),st(40.3),(a,b)=>{S.drone(out,a,b,.02,.12,[49,51.9,73.4]);const g=S.gain(out,.012);S.osc('square',S.filt(g,'lowpass',900,0,a,0),a,b-a,100)});
  for(const s of[35.2,35.45,35.8,36.0,36.5,36.6])A(s,x=>S.click(out,x,.1));A(36.5,x=>S.sting(out,x));
  span(st(37.6),st(40.3),(a,b)=>S.strings(out,a,b-a,.012,410));A(40.3,x=>S.click(out,x,.22));
  A(41.2,x=>{S.scare(out,x);S.strings(out,x,1.7,.085,620);S.impact(out,x)});
  A(43.1,x=>S.thunder(amb,x+.3,.7,true));
  for(const h of beats(42.4,46.2,.42,.55))A(h,x=>S.heart(out,x));A(42.5,x=>S.breath(out,x,.35,.09,1));A(43.2,x=>S.breath(out,x,.5,.07,-1));A(43.9,x=>S.breath(out,x,.45,.08,1));
  A(45.9,x=>S.tick(out,x,.12));
  /* il est décroché, et il sonne */
  for(const s of[46.4,48.4])A(s,x=>S.ring(out,x,1.2));
  A(50.0,x=>S.click(out,x,.25));A(50.2,x=>S.beep(out,x));hiss(50.3,56.5,.045);A(56.5,x=>S.click(out,x,.25));A(58.5,x=>S.click(out,x,.2));
  /* on s'en va */
  for(const[s,v]of[[59.35,.17],[59.85,.13],[60.35,.09],[60.8,.05]])A(s,x=>S.step(out,x,v));A(61.7,x=>S.click(out,x,.16));
  A(62.9,x=>S.breath(out,x,1.7,.07,-1));
  /* derrière elle */
  for(const s of[64.6,64.95,66.05,66.4,67.4,67.75])A(s,x=>S.click(out,x,.09));
  A(66.4,x=>S.creak(out,x,.8,.05,70));A(66.8,x=>S.breath(out,x,.9,.05,-1));
  span(st(64.9),st(69.9),(a,b)=>S.drone(amb,a,b,.01,.24,[36.7,38.9,55]));A(69.15,x=>S.strings(out,x,1.2,.075,560));A(69.0,x=>S.breath(out,x,.3,.11,1));
  span(st(69.75),st(ROLL1),(a,b)=>S.rewind(out,a,b-a));for(let s=69.9;s<ROLL1;s+=.1+.08*hash(Math.round(s*100)))A(s,x=>S.glitch(out,x));
  A(ROLL1,x=>S.impact(out,x));
  for(let s=74;s<82.4;s+=1)A(s,x=>S.tick(out,x,.02));A(80.2,x=>S.breath(out,x,.35,.06,1));
  A(82.9,x=>{S.click(out,x,.2);S.beep(out,x+.08)});hiss(83.1,88.9,.045);
  /* « Monte l'escalier. » */
  A(86.95,x=>S.sting(out,x));span(st(87.6),st(89.75),(a,b)=>S.riser(out,a,b-a));A(88.4,x=>S.creak(out,x,1.1,.08,75));
  A(89.75,x=>{S.thunder(out,x,.9,true);S.strings(out,x,.55,.07,700)});A(BLACK,x=>S.impact(out,x));A(CARD+.7,x=>S.sting(out,x));
  /* nappes */
  span(st(0),st(BLACK),(a,b)=>S.rain(amb,a,b,.075));
  span(st(1.6),st(30.3),(a,b,g0)=>S.drone(amb,a,b,.03+.07*clamp((g0-OFF)/30),.11));
  span(st(42.3),st(61.7),(a,b)=>S.drone(amb,a,b,.1,.05));
  span(st(72.5),st(BLACK),(a,b)=>S.drone(amb,a,b,.03,.12,[55,58.3,27.5]));
  span(st(CARD),DUR,(a,b)=>S.drone(amb,a,b,.08,.0001,[41.2,43.6]));
  /* voix */
  const idx=EP.voiceIndex||{};amb.gain.setValueAtTime(1,base);
  for(const[g,id]of[...COLD_VO,...VO.map(([s,id])=>[s+OFF,id])]){const v=idx[id];if(!v)continue;if(g>=from-.001)S.voice(out,T(g),voices[id],VOL[v.role]||1);
    if(g+v.dur>from){amb.gain.setTargetAtTime(.4,T(Math.max(g,from)),.08);amb.gain.setTargetAtTime(1,T(g+v.dur),.25)}}
  /* silences complets : avant le judas, dans le noir du couloir, quand il s'éteint, avant l'éclair */
  for(const[s0,s1]of[[30.3,33.2],[40.3,41.2],[61.75,62.8],[72.6,73.3]]){
    if(st(s1)<=from)continue;const a=T(Math.max(st(s0),from));
    sil.gain.setValueAtTime(1,Math.max(base,a-.03));sil.gain.linearRampToValueAtTime(.0001,Math.max(base+.001,a));sil.gain.setValueAtTime(.0001,T(st(s1)));sil.gain.linearRampToValueAtTime(1,T(st(s1))+.4);
  }
}

const EP={dur:DUR,voices:'voix/partie-2/',frame,sound,voiceIndex:null};
window.EPISODE=EP;
})();
