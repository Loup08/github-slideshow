/* Le montage : tout dépend d'une seule variable, le temps t. Même t, même image. */
const W=1080,H=1920,CORAL='#e8785a',INK='#f5efe9';
const cv=document.getElementById('c'),X=cv.getContext('2d');
const LN=VOIX.lignes,DUR=VOIX.dur,B=LN.map((l,i)=>i?l.t-.12:-9),w_=(l,k)=>LN[l].mots[k].t;
const E3=k=>1-Math.pow(1-clamp(k),3),EX=k=>k>=1?1:1-Math.pow(2,-10*clamp(k)),IO=k=>{k=clamp(k);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2};
const BK=(k,s=1.7)=>{k=clamp(k);return 1+(s+1)*Math.pow(k-1,3)+s*Math.pow(k-1,2)};
const at=(t,a,d)=>clamp((t-a)/d);
const mkc=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const F=(w,s)=>`${w} ${s}px Inter`,M=(w,s)=>`${w} ${s}px Mono`;
const txt=(g,s,x,y,f,c,al='left',ls=0)=>{g.font=f;g.fillStyle=c;g.textAlign=al;g.textBaseline='alphabetic';g.letterSpacing=ls+'px';g.fillText(s,x,y);g.letterSpacing='0px'};
const rr=(g,x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r)};
const AQ=0,ES=1,EN=2,PI_=3,VI=4,PA=5,HU=6,ME=7,BDX=8;

/* ---------- les cartes ---------- */
const cache={};
function tableau(i,K,t){t=Math.round(t*30)/30;const k=i+'_'+K;let c=cache[k];if(!c){c=cache[k]=mkc(VW*K,VH*K);c.g=c.getContext('2d');c.g.K=K}if(c.t!==t){c.t=t;const g=c.g;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.save();g.scale(K,K);SCENES[i].f(g,t+i*.37+1);g.restore()}return c}
/* le vrai code source du tableau, celui qui vient de le dessiner */
const CODE={};
function code(i){if(CODE[i])return CODE[i];const c=mkc(720,1280),g=c.getContext('2d');g.fillStyle='#14100f';g.fillRect(0,0,720,1280);
  const src=SCENES[i].f.toString().replace(/([;{])(?=\S)/g,'$1\n').split('\n').map(s=>s.trim()).filter(Boolean);let y=58,d=0;
  for(const s of src){if(y>1270)break;if(s[0]==='}')d=max(0,d-1);let x=34+min(d,4)*22;g.font=M(500,23);g.textAlign='left';
    for(const tk of s.match(/\/\/.*|'[^']*'|\b(?:const|let|for|of|if|else|function|return)\b|-?\.?\d+\.?\d*|\w+|\s+|./g)||[]){g.fillStyle=/^\/\//.test(tk)?'#7c6a62':/^'/.test(tk)?'#a9c98f':/^(const|let|for|of|if|else|function|return)$/.test(tk)?'#ef8b6d':/^-?\.?\d/.test(tk)?'#f1c27a':/^\w/.test(tk)?'#e9ded6':'#8f8078';g.fillText(tk,x,y);x+=g.measureText(tk).width;if(x>720)break}
    if(/{$/.test(s))d++;y+=33}return CODE[i]=c}
const SH=(()=>{const c=mkc(300,460),g=c.getContext('2d');g.filter='blur(22px)';g.fillStyle='#000';rr(g,60,60,180,320,18);g.fill();return c})();
const face={},PERS=mkc(8,8);
function drawCard(i,p,t){
  if(p.a<=.01||p.w<4)return;const h=p.w*VH/VW;if(p.x+p.w<-60||p.x-p.w>W+60||p.y+h*.7<-60||p.y-h*.7>H+60)return;
  const K=p.blur>1?.5:p.w>640?2:p.w>370?1.6:1,pw=VW*K,ph=VH*K,fk=i+'_'+K;const c=face[fk]||(face[fk]=mkc(pw,ph)),g=c.g||(c.g=c.getContext('2d'));
  g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,pw,ph);g.save();rr(g,0,0,pw,ph,20*K);g.clip();
  const s=clamp(p.code);if(s<1)g.drawImage(tableau(i,K,t),0,0);
  if(s>0){const e=pw*(1-s);g.save();g.beginPath();g.rect(e,0,pw,ph);g.clip();g.drawImage(code(i),0,-ph*.012*(t%8),pw,ph*1.0);g.fillStyle='#14100f';g.fillRect(0,ph*(1-.012*(t%8)),pw,ph*.1);g.restore();
    if(s<1){g.globalCompositeOperation='lighter';g.fillStyle=lg(g,e-26*K,0,e+26*K,0,'rgba(255,120,80,0)','rgba(255,140,95,.75)','rgba(255,120,80,0)');g.fillRect(e-26*K,0,52*K,ph);g.fillStyle='#ffe6d8';g.fillRect(e-1.3*K,0,2.6*K,ph);g.globalCompositeOperation='source-over'}}
  if(p.dim>0){g.fillStyle=`rgba(12,6,5,${p.dim})`;g.fillRect(0,0,pw,ph)}
  g.lineWidth=(p.sel?7:3)*K;g.strokeStyle=p.sel?`rgba(240,130,98,${p.sel})`:'rgba(255,235,225,.2)';rr(g,0,0,pw,ph,20*K);g.stroke();g.restore();
  X.save();X.globalAlpha=p.a;X.translate(p.x,p.y);X.rotate(p.rz);const cs=cos(p.ry),sn=sin(p.ry);
  X.save();X.globalAlpha=p.a*.75;X.scale(p.w/180*max(.12,abs(cs)),p.w/180);X.drawImage(SH,-150,-196);X.restore();
  if(p.blur>1)X.filter=`blur(${p.blur}px)`;
  if(abs(p.ry)<.012)X.drawImage(c,-p.w/2,-h/2,p.w,h);
  else{ // perspective : colonnes de 2 px alignées sur la grille, puis une seule image inclinée
    const f=sn*.42,x0=floor(-p.w*cs/2/(1-f/2)),x1=Math.ceil(p.w*cs/2/(1+f/2)),hm=h/(1-abs(f)/2),ow=Math.ceil(x1-x0)+4,oh=Math.ceil(hm)+4;if(ow>5){const o=PERS;o.width=ow;o.height=oh;const q=o.getContext('2d');
      const U=x=>x/(p.w*cs-x*f);for(let x=x0;x<x1;x+=2){const a=clamp(U(x),-.5,.5),b=clamp(U(x+2),-.5,.5),hh=h/(1+(a+b)/2*f);if(b>a)q.drawImage(c,(a+.5)*pw,0,max(.5,(b-a)*pw),ph,x-x0+2,oh/2-hh/2,2,hh)}
      X.drawImage(o,x0-2,-oh/2)}}
  X.restore();
}

/* ---------- où est chaque carte, à chaque moment ---------- */
const P0={x:540,y:600,w:300,rz:0,ry:0,a:1,dim:0,blur:0,code:0,z:0,sel:0};
const fl=(i,t,a=8)=>({dx:sin(t*.9+i*1.9)*a,dy:cos(t*.75+i*2.3)*a*1.3,dr:sin(t*.6+i)*.012});
//            aqua            estampe         encre           pixel           vitrail         papier          huile            méduse         bd
const SC=[[205,455,470,-.11],[872,470,470,.09],[545,190,300,.03],[905,1545,410,-.07],[560,1690,350,.03],[190,1500,430,.08],[1010,1120,300,.12],[62,1050,300,-.13],[540,1390,260,-.06]];
const lab=[];
const LAY=[
 (i,t)=>{const s=SC[i],f=fl(i,t),d=i<2?-9:.16+[0,0,.0,.32,.55,.16,.72,.62,.85][i];const k=at(t,d,.75),e=EX(k);return{x:mix(540,s[0],e)+f.dx,y:mix(720,s[1],e)-sin(PI*e)*90+f.dy,w:mix(20,s[2],BK(k,1.1)),rz:mix(s[3]*9+2.2,s[3],e)+f.dr,ry:(1-e)*1.2,a:min(1,k*8),z:i<2?20:10-i,dim:[0,0,.12,.08,.2,.05,.25,.25,.15][i]}},
 (i,t)=>{const s=SC[i],f=fl(i,t);if(i===AQ){const a=w_(1,3);return{x:540+f.dx*.5,y:560+f.dy*.5,w:530,rz:-.025+f.dr,ry:sin(t*1.3)*.1,z:50,code:mix(0,.55,IO(at(t,a-.35,.6)))+.33*IO(at(t,w_(1,5)-.1,.5))}}
   return{x:540+(s[0]-540)*1.2+f.dx,y:830+(s[1]-830)*1.1+f.dy,w:s[2]*.85,rz:s[3]*1.3,dim:.55,blur:5,z:0,code:IO(at(t,w_(1,1)+i*.06,.6))}},
 (i,t)=>{const s=SC[i],f=fl(i,t);if(i===AQ)return{x:540+f.dx*.5,y:500+f.dy*.5,w:450,rz:.03+f.dr,ry:-.12+sin(t*1.3)*.1,z:50,code:mix(.88,.42,IO(at(t,B[2]+.5,1)))};
   return{x:540+(s[0]-540)*1.3+f.dx,y:830+(s[1]-830)*1.15+f.dy,w:s[2]*.8,rz:s[3]*1.5,dim:.72,blur:6,z:0,code:1}},
 (i,t)=>{const ord=[AQ,ES,PI_,VI,EN,HU,ME,BDX,PA],q=ord.indexOf(i),d=q-flow(t),ad=abs(d),sg=Math.sign(d),e=1-Math.exp(-ad*1.5);return{x:540+sg*e*(410+ad*45),y:600+ad*10+sin(t*1.2+i)*5,w:mix(590,360,clamp(ad)),rz:sg*min(ad,1)*.05,ry:-sg*min(ad,1)*.75,a:clamp(3.4-ad),dim:clamp(ad)*.45,z:50-ad}},
 (i,t)=>{const o=[EN,ES,HU,PI_,PA,ME,AQ,BDX,VI].indexOf(i),c=o%3-1,r=floor(o/3)-1,k=EX(at(t,CLIC,.5)),dip=sin(PI*at(t,CLIC-.09,.2))*.05,m=i===PA;const sc=IO(at(t,B[4]+.1,1.2));
   return{x:540+c*(352+k*24),y:700+r*(610+k*30)+mix(90,0,sc),w:334*(m?1+k*.34-dip:1),rz:m?-k*.035:0,dim:m?0:.1+k*.55,z:m?60:5,sel:m?k:0}},
 (i,t)=>{const s=SC[i],f=fl(i,t);if(i===PA)return{x:290,y:700+f.dy*.2,w:98,z:90,rz:-.04,sel:.8};return{x:540+(s[0]-540)*1.32+f.dx,y:830+(s[1]-830)*1.12+f.dy,w:s[2]*.85,rz:s[3]*1.4,dim:.62,blur:5}},
 (i,t)=>{const s=SC[i],f=fl(i,t);if(i===PA)return{x:207,y:310,w:190,z:90,a:0};return{x:540+(s[0]-540)*1.45+f.dx,y:830+(s[1]-830)*1.2+f.dy,w:s[2]*.8,rz:s[3]*1.6,dim:.75,blur:6}},
 (i,t)=>{const s=SC[i],f=fl(i,t);if(i===PA){const k=at(t,B[7],.8);return{x:540,y:625+f.dy*.6,w:640*(1+.035*at(t,B[7],3)),rz:mix(-.09,-.018,EX(k))+f.dr*.5,ry:mix(.7,0,EX(k)),z:90}}return{x:540+(s[0]-540)*1.5+f.dx,y:830+(s[1]-830)*1.2+f.dy,w:s[2]*.8,rz:s[3]*1.6,dim:.6,blur:5}},
 (i,t)=>{const q=[PA,HU,AQ,BDX,ME,ES,VI,PI_,EN].indexOf(i),a=q/9*TAU-(t-B[8])*.55*(1-.35*at(t,B[8],4))+.1,c=cos(a),s=sin(a),k=(c+1)/2;return{x:540+s*430,y:560-c*-36+sin(t+i)*5,w:mix(190,400,k*k),ry:-s*.85,rz:s*.03,dim:(1-k)*.62,z:c*50}},
];
function flow(t){let v=0;const S=[w_(3,1),w_(3,2),w_(3,4)];for(const s of S)v+=IO(at(t,s-.17,.36));const a=w_(3,5)-.12,b=LN[3].t+LN[3].dur+.12;return v+5*IO(at(t,a,b-a))}
const CLIC=w_(4,4)+.12;
const DEL=(b,i)=>b===3?0:b===7?(i===PA?0:.02*i):b===8?.025*i:.028*((i*5)%9);
function pose(i,t){let b=0;while(b<8&&t>=B[b+1])b++;let p={...P0,...LAY[0](i,t)};
  for(let j=1;j<=b;j++){const k=at(t,B[j]+DEL(j,i),.72);if(k<=0)break;const q={...P0,...LAY[j](i,t)};if(k>=1){p=q;continue}const e=IO(k*.55+.45*E3(k)),o={};for(const n in P0)o[n]=mix(p[n],q[n],e);const u=sin(PI*e);o.y-=u*34;o.rz+=u*.07*(i%2?1:-1);p=o}return p}

/* ---------- décor : rayons, lueur, étincelles ---------- */
function burst(x,y,R,t,a=1){X.save();X.translate(x,y);X.rotate(t*.35);X.globalAlpha=a;X.strokeStyle=CORAL;X.lineCap='round';for(let i=0;i<13;i++){const th=i/13*TAU,l=R*(.8+.2*n1(i*2.7,5)+.09*sin(t*5+i*2));X.lineWidth=R*.165;X.beginPath();X.moveTo(cos(th)*R*.12,sin(th)*R*.12);X.lineTo(cos(th)*l,sin(th)*l);X.stroke()}X.restore()}
const HIT=[0.05,...B.slice(1),CLIC,w_(7,4)];
const pulse=t=>{let v=0;for(const h of HIT)if(t>=h)v=max(v,Math.exp(-(t-h)*3));return v};
function decor(t){
  X.fillStyle='#0c0706';X.fillRect(0,0,W,H);const u=pulse(t),cy=t<B[1]?690:620;
  X.fillStyle=rg(X,540,cy,1150,`rgba(190,78,50,${.42+u*.3})`,`rgba(95,36,24,${.26+u*.12})`,'rgba(12,7,6,0)');X.fillRect(0,0,W,H);
  X.save();X.globalCompositeOperation='lighter';X.translate(540,cy);X.rotate(t*.035);const r=rng(3);
  for(let i=0;i<78;i++){const a=r()*TAU,o=r(),s=r(),w=.003+r()*.011,L=1500,d=mod(t*(.25+s*.35)+o,1);X.fillStyle=lg(X,cos(a)*150,sin(a)*150,cos(a)*L,sin(a)*L,'rgba(255,130,90,0)',`rgba(240,115,78,${(.10+u*.17)*(.4+s)})`,'rgba(255,130,90,0)');X.beginPath();X.moveTo(cos(a)*150,sin(a)*150);X.lineTo(cos(a-w)*L,sin(a-w)*L);X.lineTo(cos(a+w)*L,sin(a+w)*L);X.fill();
    if(i<26){const q=200+d*d*1300;X.strokeStyle=`rgba(255,205,180,${sin(PI*d)*.38})`;X.lineWidth=2.2;X.beginPath();X.moveTo(cos(a)*q,sin(a)*q);X.lineTo(cos(a)*(q+30+d*90),sin(a)*(q+30+d*90));X.stroke()}}
  X.restore();
  X.fillStyle=lg(X,0,1300,0,H,'rgba(9,5,5,0)','rgba(9,5,5,.72)');X.fillRect(0,1300,W,H-1300);
}
function sparks(t){for(let i=0;i<20;i++){const a=mod(t*(.14+n1(i,2)*.12)+n1(i,3),1),x=n1(i,4)*W+sin(t+i)*24,y=H*(1.05-a*1.1),s=(5+n1(i,6)*15)*sin(PI*a)*(.7+.3*sin(t*6+i*3));X.fillStyle=`rgba(255,${190+i%4*15},165,.85)`;X.beginPath();for(let k=0;k<8;k++){const q=k%2?s*.24:s,th=k/8*TAU;X.lineTo(x+cos(th)*q,y+sin(th)*q)}X.fill()}}

/* ---------- les mots ---------- */
const CY=[1080,1240,1240,1300,1500,1280,1290,1395,1130];
const GR=[];LN.forEach((l,b)=>{let g=[];l.mots.forEach((m,k)=>{let s=m.m.replace(b===8?/\.$/:/[.,]$/,'').replace("'",'’');if(!/^(Claude|Code|MP4)/.test(s)&&!(b===8&&k===0))s=s.toLowerCase();g.push({s,t:m.t});if(/,$/.test(m.m)&&b!==8||k===l.mots.length-1){GR.push({b,w:g});g=[]}})});
GR.forEach((g,i)=>{g.t0=g.w[0].t-.07;const n=GR[i+1];g.t1=n?min(n.w[0].t-.07,LN[g.b].t+LN[g.b].dur+(g===GR.filter(q=>q.b===g.b).at(-1)?1.3:9)):99});
const KEY=/studio|animation|code|musique|styles|aimes|sujet|MP4|quoi|aquarelle|estampe|pixel|^art$|vitrail/i;
function mots(t){for(const g of GR){if(t<g.t0||t>g.t1+.01)continue;const fs=g.b===8?116:g.w.length<3?110:g.w.length>5?88:96,mw=890;X.font=F(800,fs);X.letterSpacing=-fs*.045+'px';const sp=fs*.25;
    const L=[[]];let x=0;for(const w of g.w){w.wd=X.measureText(w.s).width;if(x+w.wd>mw&&L.at(-1).length){L.push([]);x=0}L.at(-1).push(w);x+=w.wd+sp}
    if(L.length>1&&L.at(-1).length===1&&L.at(-2).length>2)L.at(-1).unshift(L.at(-2).pop());
    const lw=L.map(l=>l.reduce((a,w)=>a+w.wd+sp,-sp)),pw=max(...lw)+84,lh=fs*1.06,ph=L.length*lh+54;const k=BK(at(t,g.t0,.3),1.5),o=at(t,g.t1-.14,.14),cy=CY[g.b];
    X.save();X.translate(540,cy+(1-k)*46-o*20);X.rotate((g.b%2?.012:-.016)*(1+(1-k)*4));const s=(.86+.14*k)*(1-o*.08);X.scale(s,s);X.globalAlpha=min(1,at(t,g.t0,.1))*(1-o);
    X.shadowColor='rgba(0,0,0,.6)';X.shadowBlur=44;X.shadowOffsetY=16;X.fillStyle='rgba(17,12,12,.94)';rr(X,-pw/2,-ph/2,pw,ph,30);X.fill();X.shadowColor='transparent';X.strokeStyle='rgba(255,190,165,.13)';X.lineWidth=2;X.stroke();
    X.textAlign='center';X.textBaseline='alphabetic';let y=-ph/2+27+fs*.83;L.forEach((l,j)=>{let x=-lw[j]/2;for(const w of l){const q=at(t,w.t-.05,.24);if(q>0){const nx=g.w[g.w.indexOf(w)+1],now=!nx||t<nx.t-.05,e=BK(q,2.4);X.save();X.translate(x+w.wd/2-fs*.02,y+(1-e)*24);X.scale(.55+.45*e,.55+.45*e);X.globalAlpha*=min(1,q*3);const c=now||KEY.test(w.s);if(now){X.shadowColor='rgba(232,110,78,.55)';X.shadowBlur=30}X.fillStyle=c?lg(X,0,-fs*.75,0,fs*.15,'#f79a7c','#dd6446'):lg(X,0,-fs*.75,0,fs*.15,'#ffffff','#d9d0c9');X.fillText(w.s,0,0);X.restore()}x+=w.wd+sp}y+=lh});X.restore();X.letterSpacing='0px'}X.letterSpacing='0px'}

/* ---------- petits éléments ---------- */
function pill(x,y,s,k,{f=M(600,30),c=INK,bg='rgba(16,11,11,.92)',dot=CORAL,rz=0}={}){if(k<=0)return;X.save();X.translate(x,y);X.rotate(rz);const e=BK(k,2);X.scale(e,e);X.globalAlpha=min(1,k*3);X.font=f;const w=X.measureText(s).width+(dot?78:52);X.shadowColor='rgba(0,0,0,.5)';X.shadowBlur=24;X.fillStyle=bg;rr(X,-w/2,-30,w,60,30);X.fill();X.shadowColor='transparent';X.strokeStyle='rgba(255,200,180,.22)';X.lineWidth=2;X.stroke();if(dot){X.fillStyle=dot;ell(X,-w/2+30,0,8,8);X.fill()}txt(X,s,-w/2+(dot?50:26),10,f,c);X.restore()}
function tick(x,y,r,k){if(k<=0)return;X.save();X.translate(x,y);const e=BK(k,2.6);X.scale(e,e);X.fillStyle='#49d17f';ell(X,0,0,r,r);X.fill();X.strokeStyle='#0b1a11';X.lineWidth=r*.24;X.lineCap=X.lineJoin='round';X.beginPath();X.moveTo(-r*.42,r*.02);X.lineTo(-r*.1,r*.34);X.lineTo(r*.46,-r*.3);X.stroke();X.restore()}
function panel(x,y,w,h,r=34){X.shadowColor='rgba(0,0,0,.65)';X.shadowBlur=70;X.shadowOffsetY=30;X.fillStyle=lg(X,0,y,0,y+h,'#2a2422','#1b1615');rr(X,x,y,w,h,r);X.fill();X.shadowColor='transparent';X.shadowOffsetY=0;X.strokeStyle='rgba(255,205,185,.2)';X.lineWidth=2;X.stroke()}
/* musique : une onde faite de caractères de code, qui bat avec le morceau */
const BEAT=60/112;
function onde(t){const k=EX(at(t,B[2]+.05,.7)),o=at(t,B[3]-.1,.3);if(k<=0||o>=1)return;X.save();X.globalAlpha=1-o;const G='{}()=>;0123/*+sin<>[]';X.textAlign='center';for(let i=0;i<41;i++){const d=abs(i-20)/20,b=1-mod(t,BEAT)/BEAT,am=(.25+.75*Math.pow(b,1.4))*(1-d*d*.8)*(.35+.65*n1(i*.9+t*9,3))*at(k,d*.55,.45),n=1+floor(am*6);for(let j=-n;j<=n;j++){const f=1-abs(j)/(n+1);X.font=M(700,25);X.fillStyle=`rgba(${mix(255,232,abs(j)/6)},${mix(225,110,abs(j)/6)},${mix(205,78,abs(j)/6)},${.35+f*.65})`;X.fillText(G[floor(n1(i*7+j*3+floor(t*12)*.31,9)*G.length)],82+i*22.9,1010+j*21)}}
  for(let i=0;i<6;i++){const a=mod(t*.75+i/6,1),x=150+i*156+sin(t*2+i)*18,y=970-a*230,s=.9+n1(i,3)*.6;X.globalAlpha=(1-o)*sin(PI*a)*k;X.save();X.translate(x,y);X.rotate(sin(t*3+i)*.25);X.scale(s,s);X.fillStyle=X.strokeStyle='#ffe3d6';ell(X,-12,16,11,8,-.35);X.fill();X.lineWidth=5;X.beginPath();X.moveTo(-2,14);X.lineTo(-2,-28);X.quadraticCurveTo(8,-14,20,-14);X.stroke();X.restore()}X.restore()}
const SUJET='anime un renard dans une forêt de papier',TY0=w_(5,3)-.1,TY1=LN[5].t+LN[5].dur+.05,ENV=TY1+.18;
function fenetre(t){const k=at(t,B[5]+.05,.6),o=at(t,B[6]-.02,.35);if(k<=0||o>=1)return;const e=BK(k,1.2);X.save();X.translate(540,640+(1-e)*900-o*o*1300);X.rotate(mix(.16,-.014,E3(k))+o*.12);const z=1+.03*at(t,B[5],2.6);X.scale(z,z);panel(-440,-400,880,800);
  X.fillStyle='rgba(255,220,205,.1)';X.fillRect(-440,-322,880,2);['#ff6b5e','#f6bd4f','#58c868'].forEach((c,i)=>{X.fillStyle=c;ell(X,-396+i*32,-361,9.5,9.5);X.fill()});txt(X,'Claude Code',0,-350,F(600,28),'#cfc3bb','center');
  X.restore();X.save();X.translate(540,640+(1-e)*900-o*o*1300);X.rotate(mix(.16,-.014,E3(k))+o*.12);X.scale(z,z);
  X.save();X.translate(-540,-640);burst(540,438,66+8*sin(t*4),t,1);X.restore();txt(X,'on dessine quoi ?',0,-84,F(700,50),INK,'center',-1.5);
  // la référence choisie
  const q=at(t,B[5]+.5,.4);X.globalAlpha=q;txt(X,'style choisi',-160,42,F(700,33),INK);txt(X,'papier découpé',-160,84,M(500,27),'#b7a79e');X.globalAlpha=1;
  X.fillStyle='#120d0c';rr(X,-390,166,780,186,26);X.fill();X.strokeStyle=t>TY0?'rgba(232,120,90,.75)':'rgba(255,205,185,.18)';X.lineWidth=2.5;X.stroke();
  const n=floor(SUJET.length*clamp((t-TY0)/(TY1-TY0))),s=SUJET.slice(0,n),cut=21;txt(X,n?s.slice(0,21):'ton sujet…',-352,232,F(500,39),n?INK:'#7f7069');if(n>21)txt(X,s.slice(21).trimStart(),-352,284,F(500,39),INK);
  if(n&&mod(t,.5)<.3||n&&n<SUJET.length){X.font=F(500,39);const lw=X.measureText(n>21?s.slice(21).trimStart():s).width;X.fillStyle=CORAL;X.fillRect(-352+lw+5,n>21?252:200,4,40)}
  const pr=sin(PI*at(t,ENV-.06,.22));X.save();X.translate(332,294);X.scale(1-pr*.2,1-pr*.2);X.fillStyle=n===SUJET.length?CORAL:'#5b4038';ell(X,0,0,37,37);X.fill();X.strokeStyle='#fff';X.lineWidth=6;X.lineCap=X.lineJoin='round';X.beginPath();X.moveTo(0,15);X.lineTo(0,-15);X.moveTo(-13,-3);X.lineTo(0,-16);X.lineTo(13,-3);X.stroke();X.restore();
  const rp=at(t,ENV,.4);if(rp>0&&rp<1){X.strokeStyle=`rgba(255,160,130,${1-rp})`;X.lineWidth=5;ell(X,332,294,37+rp*70,37+rp*70);X.stroke()}
  X.restore()}
const ET=[['prévoir les plans',w_(6,3)+.18],['dessiner en code',w_(6,5)+.2],['ajouter le son',w_(6,8)+.12],['exporter le MP4',w_(7,2)]];
const CR=[[0,0,1],[150,330,2.3],[60,60,1.7],[20,370,1.75]];
function etapes(t){const k=at(t,B[6]+.02,.6),o=at(t,B[7]+.0,.4);if(k<=0||o>=1)return;const e=BK(k,1.1);X.save();X.translate(540,600+(1-e)*900+o*o*1500);X.rotate(mix(-.13,.01,E3(k))-o*.15);
  // le storyboard : crayon d'abord, couleur ensuite
  for(let i=0;i<4;i++){const q=BK(at(t,B[6]+.3+i*.1,.4),1.8);if(q<=0)continue;const x=-333+i*222,y=-290,c=IO(at(t,w_(6,4)-.02+i*.11,.4));X.save();X.translate(x,y);X.rotate([-.03,.02,-.015,.03][i]);X.scale(q,q);X.shadowColor='rgba(0,0,0,.5)';X.shadowBlur=30;X.fillStyle='#f3ebe0';rr(X,-102,-170,204,340,16);X.fill();X.shadowColor='transparent';X.save();rr(X,-102,-170,204,340,16);X.clip();
    const[cx,cy,z]=CR[i],T=tableau(PA,1.6,t+i*.9),sw=VW/z*1.6,sh=sw*340/204,dr=()=>X.drawImage(T,cx*1.6,min(cy*1.6,T.height-sh),sw,sh,-102,-170,204,340);
    if(c<1){X.save();X.filter='grayscale(1) contrast(.75) brightness(1.55)';dr();X.restore();X.fillStyle='rgba(243,235,224,.55)';X.fillRect(-102,-170,204,340);X.strokeStyle='rgba(60,45,40,.5)';X.lineWidth=2;const r=rng(i+60);for(let j=0;j<15;j++){const a=-170+j*26+r()*8;X.beginPath();X.moveTo(-102,a);X.lineTo(102,a-46);X.globalAlpha=.25;X.stroke()}X.globalAlpha=1;txt(X,'plan '+(i+1),0,14,M(700,34),'#43332e','center')}
    if(c>0){const Y=-170+340*c;X.save();X.beginPath();X.rect(-102,-170,204,340*c);X.clip();dr();X.restore();if(c<1){X.fillStyle='#ff9b78';X.fillRect(-102,Y-3,204,6)}}
    X.restore();X.strokeStyle='rgba(255,235,225,.35)';X.lineWidth=3;rr(X,-102,-170,204,340,16);X.stroke();X.restore()}
  panel(-440,-80,880,500);
  ET.forEach(([s,a],i)=>{const y=-4+i*116,d=at(t,a,.3),run=t>(i?ET[i-1][1]:B[6]+.3)&&d<=0;X.fillStyle=d>0?'rgba(73,209,127,.10)':run?'rgba(232,120,90,.14)':'rgba(255,255,255,.03)';rr(X,-408,y-46,816,98,20);X.fill();X.strokeStyle=d>0?'rgba(73,209,127,.4)':run?'rgba(232,120,90,.7)':'rgba(255,255,255,.07)';X.lineWidth=2;X.stroke();
    X.strokeStyle=run?CORAL:'#6a5b55';X.lineWidth=5;X.lineCap='round';X.beginPath();run?X.arc(-356,y+3,20,t*9,t*9+4.2):X.arc(-356,y+3,20,0,TAU);X.stroke();tick(-356,y+3,25,d);txt(X,s,-308,y+18,F(650,43),d>0||run?INK:'#8d7d75','left',-1);
    if(i===2&&t>ET[1][1])for(let j=0;j<24;j++){const h=(8+44*n1(j*1.3,4)*(.5+.5*abs(sin(t*8+j*.8))))*E3(at(t,ET[1][1]+j*.02,.3));X.fillStyle=d>0?'#49d17f':CORAL;rr(X,96+j*12,y+3-h/2,6.5,h,3);X.fill()}});
  X.restore()}
function mp4(t){const k=at(t,w_(7,4)-.05,.45),o=at(t,B[8]-.05,.25);
  if(k>0&&o<1){const e=BK(k,1.9);X.save();X.translate(540,1130+o*80);X.rotate(.02);X.scale(e,e);X.globalAlpha=min(1,k*3)*(1-o);panel(-345,-62,690,124,30);X.fillStyle=CORAL;rr(X,-318,-38,76,76,18);X.fill();X.fillStyle='#fff';X.beginPath();X.moveTo(-291,-19);X.lineTo(-263,0);X.lineTo(-291,19);X.fill();txt(X,'renard-de-papier.mp4',-220,-3,M(700,33),INK);txt(X,'1080 × 1920',-220,37,M(500,26),'#b7a79e');tick(296,0,27,at(t,w_(7,4)+.2,.35));X.restore()}}
function curseur(t){const a=at(t,B[4]+.35,.2)*(1-at(t,CLIC+.5,.2));if(a<=0)return;const k=IO(at(t,B[4]+.35,CLIC-B[4]-.42)),x=mix(960,590,k),y=mix(1330,800,k)+sin(PI*k)*-90,d=sin(PI*at(t,CLIC-.09,.22));const r=at(t,CLIC,.45);if(r>0&&r<1){X.strokeStyle=`rgba(255,215,200,${1-r})`;X.lineWidth=7;ell(X,590,800,r*150,r*150);X.stroke()}
  X.save();X.globalAlpha=a;X.translate(x,y);X.scale(2.7*(1-d*.18),2.7*(1-d*.18));X.shadowColor='rgba(0,0,0,.6)';X.shadowBlur=18;poly(X,[[0,0],[0,29],[7,23],[12,34],[17,32],[12,21],[21,21]]);X.fillStyle='#fff';X.fill();X.shadowColor='transparent';X.strokeStyle='#17100e';X.lineWidth=2;X.stroke();X.restore()}
const IDEES=['un dragon','mon chat','une ville sous la mer'],ID0=LN[8].t+LN[8].dur-.1;
function fin(t){const k=at(t,LN[8].t+.35,.5);if(k<=0)return;X.save();X.translate(540,1330+(1-BK(k,1.5))*90);X.globalAlpha=min(1,k*2.5);panel(-400,-56,800,112,56);X.fillStyle=CORAL;ell(X,-342,0,32,32);X.fill();X.fillStyle='#fff';ell(X,-342,-8,10,10);X.fill();X.beginPath();X.arc(-342,20,17,PI,0);X.fill();
  let u=t-ID0,s='';IDEES.forEach((d,i)=>{const a=i*.72,q=u-a;if(q>=0&&(i===2||q<.72))s=d.slice(0,floor(i<2&&q>.55?max(0,d.length*(1-(q-.55)/.15)):q*(i===2?34:30)))});
  txt(X,s||(u<0?'ton idée en commentaire…':''),-288,14,F(s?700:500,42),s?INK:'#9d8d85','left',-.8);if(s||u>0){X.font=F(700,42);X.letterSpacing='-.8px';const w=X.measureText(s).width;X.letterSpacing='0px';if(mod(t,.6)<.38){X.fillStyle=CORAL;X.fillRect(-282+w,-24,4.5,48)}}
  X.restore()}

/* ---------- une image ---------- */
function frame(t){t=clamp(t,0,DUR);X.setTransform(1,0,0,1,0,0);X.globalAlpha=1;X.filter='none';const u=pulse(t);
  decor(t);
  // caméra : petit coup de zoom à chaque changement, secousse sur les impacts seulement
  let sk=0;for(const h of[CLIC,w_(7,4)])if(t>=h)sk+=Math.exp(-(t-h)*14)*7;const z=1+u*.022;X.save();X.translate(540+sin(t*91)*sk,800+cos(t*77)*sk);X.scale(z,z);X.translate(-540,-800);
  if(t<B[1]+.4){const o=at(t,B[1],.4),b=1+.2*sin(t*7)*Math.exp(-t);X.save();X.globalAlpha=1-o;X.fillStyle=rg(X,540,720,330,'rgba(255,150,110,.6)','rgba(255,120,80,0)');X.fillRect(200,380,680,680);X.restore();burst(540,720,(150+u*55)*b*(1-o),t)}
  if(t>B[8]){const k=BK(at(t,B[8]+.1,.6),1.6);X.fillStyle=rg(X,540,560,420,`rgba(255,150,110,${.4*clamp(k)})`,'rgba(255,120,80,0)');X.fillRect(120,140,840,840)}
  const ps=SCENES.map((s,i)=>[i,pose(i,t)]).sort((a,b)=>a[1].z-b[1].z);
  let bu=t<=B[8];for(const[i,p]of ps){if(i===PA&&t>B[5]&&t<B[7]+.9)continue;if(!bu&&p.z>0){burst(540,560,125*BK(at(t,B[8]+.1,.6),1.6)*(1+.06*sin(t*5)),t);bu=true}drawCard(i,p,t)}
  // nom du style sous la carte du centre
  if(t>B[3]+.2&&t<B[4]+.1){const f=flow(t),n=Math.round(f),d=abs(f-n);const o=[AQ,ES,PI_,VI,EN,HU,ME,BDX,PA];pill(540,1070,SCENES[o[n]].n,clamp(1-d*3.2)*at(t,B[3]+.2,.25)*(1-at(t,B[4]-.05,.15)),{f:M(700,34)})}
  onde(t);fenetre(t);const av=t>=B[6]&&t<B[7];if(av)drawCard(PA,pose(PA,t),t);etapes(t);
  if(!av&&t>B[5]&&t<B[7]+.9)drawCard(PA,pose(PA,t),t)
  if(t>CLIC&&t<B[5]+.1){pill(700,392,'choisi',at(t,CLIC+.06,.3)*(1-at(t,B[5]-.05,.15)),{bg:CORAL,c:'#fff',dot:'#fff',f:F(750,34),rz:-.035})}
  curseur(t);mp4(t);X.restore();sparks(t);
  if(t>B[7]&&t<B[7]+.5){X.fillStyle=`rgba(255,190,160,${.38*Math.exp(-(t-B[7])*9)})`;X.fillRect(0,0,W,H)}
  X.fillStyle=rg(X,540,900,1250,'rgba(0,0,0,0)','rgba(0,0,0,0)','rgba(0,0,0,.42)');X.fillRect(0,0,W,H);
  mots(t);fin(t)}

/* liste des sons, posée sur les mêmes temps que l'image (lue par tools/son.py) */
const SONS=[...B.slice(1).map((b,i)=>[b-.08,i===6?'boum':'souffle']),...[.16,.32,.48,.62,.72,.85].map(a=>[a,'carte']),
  [w_(1,3)-.3,'rayon'],[w_(1,5)-.1,'rayon'],...[1,2,4].map(k=>[w_(3,k)-.12,'glisse']),...[0,1,2,3,4].map(i=>[w_(3,5)-.05+i*(LN[3].t+LN[3].dur-w_(3,5)+.1)/5,'glisse']),
  [CLIC,'clic'],[CLIC+.06,'ding'],...Array.from({length:20},(_,i)=>[TY0+(TY1-TY0)*i/20,'touche']),[ENV,'clic'],[ENV+.03,'ding'],...ET.slice(0,3).map(e=>[e[1],'coche']),...[0,1,2,3].map(i=>[B[6]+.3+i*.1,'carte']),
  [w_(7,4)-.02,'impact'],[w_(7,4)+.2,'coche'],...Array.from({length:9},(_,i)=>[ID0+i*.033,'touche']),...Array.from({length:8},(_,i)=>[ID0+.72+i*.033,'touche']),...Array.from({length:21},(_,i)=>[ID0+1.44+i*.0295,'touche'])];
window.FILM={dur:DUR,sons:SONS,beats:B,frame,ready:Promise.all([document.fonts.load('800 90px Inter'),document.fonts.load('500 30px Mono'),document.fonts.load('700 30px Mono')]),jpg:t=>{frame(t);return cv.toDataURL('image/jpeg',.95).split(',')[1]}};
