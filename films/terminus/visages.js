/* Fichier fabriqué par tools/visages.py, ne pas modifier à la main. VISAGE(grand, options) rend { l, h, cx, c, e } : couleurs (-1 = vide) et pixels lumineux. */
const VISAGE=(()=>{
/* Moteur pixel art : 108 × 192 pixels, chacun agrandi 10 fois. Pas de grain, pas de flou, pas de dégradé.
   Un pixel = une rampe de couleur + un cran d'ombre (0 sombre … 5 clair). La lumière ne fait que monter ou descendre de cran. */
const W=108,H=192,N=W*H,{sin,cos,abs,min,max,floor,ceil,hypot,PI,round,sign}=Math;
const cv=document.getElementById('c'),X=cv.getContext('2d'),PC=Object.assign(document.createElement('canvas'),{width:W,height:H}),PG=PC.getContext('2d',{willReadFrequently:true}),IM=PG.createImageData(W,H);
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,k)=>a+(b-a)*k,at=(t,a,d)=>clamp((t-a)/d),IO=k=>{k=clamp(k);return k*k*(3-2*k)},mod=(a,b)=>((a%b)+b)%b;
const h2=(x,y=0,s=0)=>{let n=(x|0)*374761393+(y|0)*668265263+(s|0)*1274126177|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
const RAMPES={n:'08060c 08060c 08060c 08060c 08060c 08060c',peau:'2a1322 562a38 93503f c9845e ecb98c fbe0b8',chev:'0d0913 191224 2a2140 40345c 5f5080 8a7cab',ora:'2c0f16 66221a a53f1e dc6b28 f5a043 fdd27c',car:'0a0f18 13232d 1f3d48 326068 528d87 8cbfa8',blanc:'14131f 33334a 60627b 969aab cfcfcb f7f3e2',rouge:'1b060d 4a0a16 8a1422 c92632 f3524c ff9f86',bois:'1a100f 3d261c 6d462c a5763f daae5e fdeca2',vert:'0a130f 152e1e 2a5232 528d49 92c55f d3ef8b',mort:'17131f 3a344c 6b6480 9f98ae d0cad0 f3efe6',bleu:'0b0d1c 171c38 283258 43558a 6d8bbd a9c9e6'};
const RN=Object.keys(RAMPES),COUL=RN.flatMap(k=>RAMPES[k].split(' ').map(h=>[0,2,4].map(i=>parseInt(h.substr(i,2),16)))),R=Object.fromEntries(RN.map((k,i)=>[k,i*6]));
const [n_,peau,chev,ora,car,blanc,rouge,bois,vert,mort,bleu]=RN.map(k=>R[k]);
/* C : couleur (rampe + cran), FX : 1 si le pixel brille tout seul. 255 = vide */
let C=new Uint8Array(N),FX=new Uint8Array(N),CL=null,MIR=null; // MIR : axe de symétrie, pour dessiner la même chose à l'envers
const px=(x,y,c,e=0)=>{x=round(x);if(MIR!==null)x=2*MIR-x;y=round(y);if(x<0||y<0||x>=W||y>=H||CL&&(x<CL[0]||y<CL[1]||x>=CL[2]||y>=CL[3]))return;const i=y*W+x;C[i]=c;FX[i]=e};
const rect=(x,y,w,h,c,e)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)px(x+i,y+j,c,e)};
const line=(x0,y0,x1,y1,c,e,w=1)=>{x0=round(x0);y0=round(y0);x1=round(x1);y1=round(y1);const n=max(abs(x1-x0),abs(y1-y0),1);for(let i=0;i<=n;i++)for(let k=0;k<w;k++)px(x0+(x1-x0)*i/n+k,y0+(y1-y0)*i/n,c,e)};
const poly=(p,c,e)=>{const y0=ceil(min(...p.map(q=>q[1]))),y1=floor(max(...p.map(q=>q[1])));for(let y=y0;y<=y1;y++){const xs=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],Y=y+.01;if(a[1]<=Y&&b[1]>Y||b[1]<=Y&&a[1]>Y)xs.push(a[0]+(Y-a[1])/(b[1]-a[1])*(b[0]-a[0]))}xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2)for(let x=round(xs[i]);x<=round(xs[i+1]);x++)px(x,y,c,e)}};
/* rangées : largeur par ligne, interpolée entre des repères [y, demi-largeur] */
const larg=(T,y)=>{for(let i=1;i<T.length;i++)if(y<=T[i][0])return round(mix(T[i-1][1],T[i][1],(y-T[i-1][0])/(T[i][0]-T[i-1][0])));return T[T.length-1][1]};
const forme=(cx,y0,T,f)=>{for(let y=T[0][0];y<=T[T.length-1][0];y++){const w=larg(T,y);for(let x=-w;x<=w;x++){const c=typeof f==='function'?f(x,y,w):f;if(c>=0)px(cx+x,y0+y,c)}}};
/* un calque : ce que dessine f reçoit un contour noir d'un pixel, puis se pose sur l'image */
function calque(f,o={}){const S=C,SF=FX,SL=CL;C=new Uint8Array(N).fill(255);FX=new Uint8Array(N);CL=null;f();const c=C,e=FX,mi=MIR;MIR=null;C=S;FX=SF;CL=SL;const dx=o.dx||0,dy=o.dy||0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(c[i]!==255)px(x+dx,y+dy,o.map?o.map(c[i]):c[i],e[i]);else if(!o.nu&&(x&&c[i-1]!==255||x<W-1&&c[i+1]!==255||y&&c[i-W]!==255||y<H-1&&c[i+W]!==255))px(x+dx,y+dy,n_)}MIR=mi}
const dessin=(x,y,L,P,flip)=>L.forEach((s,j)=>[...s].forEach((ch,i)=>{const c=P[ch];if(c!==undefined)px(x+(flip?s.length-1-i:i),y+j,c)}));
const LUM=new Int8Array(N);
/* rendu : lum(x,y) donne un nombre de crans, arrondi ; jamais de dégradé */
function rendu(lum,sx=0,sy=0,gl=0,f=0){const D=IM.data;for(let y=0;y<H;y++){const b=floor(y/6),d=gl&&h2(b,f,9)<gl*.5?round((h2(b,f,8)-.5)*22*gl):0;for(let x=0;x<W;x++){const X0=clamp(x+sx+d,0,W-1),Y0=clamp(y+sy,0,H-1),i=Y0*W+X0;let c=C[i];if(!FX[i]){const r=c-c%6;c=r+clamp(c%6+round(lum(X0,Y0)),0,5)}const q=(y*W+x)*4,p=COUL[c];D[q]=p[0];D[q+1]=p[1];D[q+2]=p[2];D[q+3]=255}}
  PG.putImageData(IM,0,0);X.imageSmoothingEnabled=false;X.drawImage(PC,0,0,cv.width,cv.height)}

/* ---------- le portrait : 44 × 60 pixels ---------- */
const T_CHEV=[[0,7],[1,11],[2,14],[4,17],[7,19],[12,21],[24,22],[32,21],[37,19]],T_FACE=[[10,14],[30,15],[35,14],[39,12],[42,9],[44,6],[45,4]];
const MECHES=[[-20,-13,24],[-15,-7,20],[-9,-1,25],[-3,4,19],[2,9,23],[7,15,20],[13,20,26]];
/* yeux : normal, fatigue, ferme, peur, rouge, blanc ; bouche : neutre, sourire, cri, serre, petite */
function portrait(cx,y0,{yeux='normal',bouche='neutre',rx=0,ry=0,sourcil=0,sueur=-1,larme=0,pale=0,corps=1}={}){
  const P=(x,y,c,e)=>px(cx+x,y0+y,c,e),S=0,pe=pale?mort:peau;
  // cheveux derrière, capuche rabattue, épaules
  if(corps)calque(()=>{forme(cx,y0,[[44,16],[47,23],[52,26],[56,24]],(x,y)=>x<-15?ora+4:x>13?ora+2:ora+3);forme(cx,y0,[[54,24],[58,33],[64,40],[74,46],[150,50]],(x,y,w)=>x<-w+3?ora+4:x>w*.62?ora+2:ora+3);
    for(const s of[-1,1]){line(cx+s*9,y0+53,cx+s*22,y0+61,ora+1);line(cx+s*30,y0+70,cx+s*27,y0+96,ora+1);line(cx+s*31,y0+71,cx+s*28,y0+92,ora+2)}rect(cx,y0+58,1,92,ora+1);rect(cx+1,y0+58,1,92,ora+2);for(let i=0;i<4;i++){rect(cx+4,y0+66+i*14,3,3,bois+4);P(6,68+i*14,bois+2)}
    for(const s of[-1,1]){rect(cx+s*6-(s<0?1:0),y0+56,2,13,blanc+4);rect(cx+s*6-(s<0?1:0),y0+68,2,3,bois+3)}});
  calque(()=>forme(cx,y0,T_CHEV,(x,y,w)=>y>32&&(x+40)%5===2?-1:x>w-4?chev+1:chev+2));
  // cou
  calque(()=>forme(cx,y0,[[38,6],[50,6],[54,9]],(x,y)=>y<49-abs(x)*.3?pe+1:x>2?pe+2:pe+3),{nu:1});
  // oreilles puis visage : trois tons, lumière à gauche
  calque(()=>{for(const s of[-1,1]){rect(cx+(s<0?-17:15),y0+26,3,7,pe+(s<0?3:2)+S);P(s*16,29,pe+1)}
    forme(cx,y0,T_FACE,(x,y,w)=>{let k=3;if(x<-w+6&&y>26&&y<38)k=4;if(x>w-4-(y>34?2:0))k=2;if(y>41&&x>-2)k=2;if(y>43)k=2;return pe+k+S})});
  // front dans l'ombre de la frange, joue éclairée, nez
  for(let x=-14;x<=14;x++){const m=MECHES.find(m=>x>=m[0]&&x<=m[1])||MECHES[3],b=m[2]-abs(x-(m[0]+m[1])/2)*1.5;for(let y=12;y<b+2;y++)P(x,y,pe+2+S)}
  for(let y=29;y<34;y++)P(-1,y,pe+4+S);P(-2,34,pe+4+S);P(-1,34,pe+4+S);P(1,34,pe+2+S);P(2,34,pe+1+S);P(1,35,pe+1+S);P(-1,35,pe+2+S);P(0,35,pe+2+S);P(1,33,pe+2+S);
  // yeux
  for(const s of[-1,1]){const ex=s*8,ey=28,L=(a,b,y,c,e)=>{for(let x=a;x<=b;x++)P(ex+s*x,y,c,e)};
    if(yeux==='ferme'){L(-4,4,ey+1,n_);P(ex+s*5,ey,n_);L(-2,3,ey+3,pe+2+S);continue}
    const gr=yeux==='peur'||yeux==='rouge'||yeux==='blanc',hb=gr?ey+4:ey+3,ht=gr?ey-4:yeux==='fatigue'?ey-1:ey-2;
    for(let y=ht;y<=hb;y++)L(y===ht||y===hb?-3:-4,y===ht||y===hb?3:4,y,blanc+(y===ht?3:5),yeux==='blanc'?1:0);
    L(-3,4,ht-1,n_);if(yeux==='blanc'||!gr)L(-4,-4,ht,n_);P(ex+s*4,ht,n_);P(ex+s*5,ht-(gr?0:0),n_);if(!gr){P(ex+s*5,ht+1,n_);L(-1,4,ht-2,pe+1+S)}
    L(-2,3,hb+1,pe+1+S);L(-1,3,hb+3,pe+2+S);if(yeux==='fatigue'){L(-3,2,hb+2,pe+2+S);L(-2,3,hb+3,pe+1+S);L(-3,3,ht-2,pe+2+S)}
    if(yeux==='peur'){const ix=ex+rx,iy=ey+ry;for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++)P(ix+x,iy+y,x||y?car+2:n_);P(ix-1,iy-1,blanc+5)}
    else if(yeux==='rouge'){const ix=ex+rx,iy=ey+ry;for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++)P(ix+x,iy+y,x&&y?rouge+4:x||y?rouge+3:n_,1)}
    else if(yeux==='blanc'){for(const[k,l]of[[-2,7],[1,12],[3,5]])for(let y=0;y<floor(l*larme);y++)P(ex+k,hb+1+y,blanc+(y>l*larme-3?3:4),1)}
    else{const ix=ex+rx*1;for(let y=ht;y<=hb;y++)for(let x=-2;x<=2;x++){if(abs(x)===2&&(y===hb||y===ht))continue;P(ix+x,y,y===ht?car+1:y>ey+1?car+4:car+3)}for(let y=max(ht,ey-1);y<=ey+1;y++)for(let x=-1;x<=1;x++)P(ix+x,y,n_);P(ix-1,max(ht,ey-1),blanc+5);P(ix+2,ey+2,car+5)}}
  // sourcils : devant la frange
  // bouche
  const B=(x,y,c)=>P(x,y,c);
  if(bouche==='neutre'){for(let x=-3;x<=4;x++)B(x,39,pe+1+S);B(-4,38,pe+2+S);for(let x=-1;x<=2;x++)B(x,41,pe+2+S)}
  if(bouche==='petite'){for(let x=-1;x<=2;x++)for(let y=38;y<=40;y++)B(x,y,rouge+1);B(-1,38,n_);B(2,38,n_);B(0,38,n_);B(1,38,n_);for(let x=-1;x<=2;x++)B(x,42,pe+2+S)}
  if(bouche==='serre'){rect(cx-4,y0+38,9,3,blanc+4);for(let x=-4;x<=4;x++){B(x,37,n_);B(x,41,n_);if(x%2)B(x,39,n_)}for(let y=38;y<41;y++){B(-5,y,n_);B(5,y,n_)}}
  if(bouche==='sourire'){for(let x=-11;x<=11;x++){const c=round(x*x/22),y=40-c;const h=abs(x)>9?0:abs(x)>6?2:3;B(x,y-1,n_);for(let k=0;k<h;k++)B(x,y+k,mod(x,3)===1?blanc+2:blanc+(x>4?4:5));B(x,y+h,n_)}B(-12,34,n_);B(12,34,n_);B(-13,33,pe+1);B(13,33,pe+1)}
  if(bouche==='cri'){forme(cx,y0+36,[[0,3],[1,5],[7,5],[9,3]],(x,y,w)=>abs(x)===w||y===0||y===9?n_:y===1?blanc+5:y>6?rouge+3:rouge+1)}
  // frange : des mèches pleines, un liseré clair, une bande de reflet
  calque(()=>{forme(cx,y0,[[0,7],[1,11],[2,14],[4,17],[7,19],[13,20]],(x,y,w)=>x>w-5?chev+1:chev+2);for(const[a,b,v]of MECHES){const m=(a+b)/2+(a<0?1:-1);poly([[cx+a,y0+11],[cx+b,y0+11],[cx+m,y0+v]],chev+(a>5?1:2));line(cx+a+1,y0+12,cx+m-1,y0+v-3,chev+3)}},{});
  for(const[x,y,l]of[[-14,8,3],[-10,6,4],[-5,5,3],[-1,6,4],[4,5,3],[8,7,2]]){rect(cx+x,y0+y,l,1,chev+4);rect(cx+x+1,y0+y+1,l,1,chev+3)}for(const[x,y]of[[-9,1],[-3,0],[5,1]])line(cx+x,y0+y+1,cx+x-3,y0+y-2,chev+2);
  for(const s of[-1,1]){const y=22-(yeux==='peur'?1:0);line(cx+s*4,y0+y+sourcil,cx+s*11,y0+y-sourcil,chev+0,0);line(cx+s*5,y0+y+1+sourcil,cx+s*9,y0+y+1-sourcil,chev+0)}
  if(sueur>=0)for(const[x,y,d]of[[-11,34,0],[12,24,.5]]){const v=y+floor(mod(sueur*5+d*8,9));P(x,v,bleu+5);P(x,v+1,bleu+5);P(x+1,v+1,bleu+4);P(x,v+2,bleu+4)}}
function petit(cx,y,{yeux='normal',bouche='neutre',poing=-1,jambes=0,rx=0}={}){ // de face ; y : haut du crâne
  if(jambes)calque(()=>{for(const s of[-1,1]){rect(cx+s*6-4,y+58,8,24,bleu+(s<0?3:2));rect(cx+s*6-5,y+80,10,5,bois+2)}});
  if(0)calque(()=>{forme(cx,y+17,[[0,10],[4,12],[8,15],[14,17],[jambes?44:60,jambes?17:18]],(x,yy,w)=>x<-w+3?ora+4:x>w*.55?ora+2:ora+3);for(const s of[-1,1])rect(cx+s*12,y+32,1,jambes?20:40,ora+1);rect(cx,y+24,1,jambes?37:52,ora+1);for(let i=0;i<3;i++)rect(cx+2,y+28+i*9,2,2,bois+4)});
  if(jambes)calque(()=>{for(const s of[-1,1])rect(cx+s*15-2,y+55,5,5,peau+3)});
  const pe=yeux==='rouge'?mort:peau;calque(()=>{forme(cx,y,[[0,4],[1,6],[3,8],[6,9],[14,9],[17,8]],(x,yy,w)=>x>w-3?chev+1:chev+2)});forme(cx,y,[[6,7],[13,7],[16,5],[18,2]],(x,yy,w)=>pe+(x<-w+3&&yy>10?4:x>w-3?2:yy>16?2:3));
  for(let x=-7;x<=7;x++)for(let j=5;j<8+[1,2,0,1,2,1,0][mod(x,7)];j++)px(cx+x,y+j,chev+2);for(const x of[-5,-3,0,2])rect(cx+x,y+2,2,1,chev+4);
  for(const s of[-1,1]){const ex=cx+s*4;if(yeux==='ferme'){rect(ex-1,y+12,3,1,n_);continue}const g=yeux!=='normal';rect(ex-1,y+(g?10:11),3,g?4:3,blanc+5,yeux==='blanc'||yeux==='rouge'?1:0);if(yeux==='rouge')px(ex,y+12,rouge+3,1);else if(yeux==='peur')px(ex,y+12,n_);else if(yeux==='normal'){rect(ex-(s>0?1:0)+rx,y+11,2,3,car+1);px(ex-(s>0?1:0)+rx,y+11,blanc+5)}rect(ex-1,y+(g?9:10),3,1,n_)}
  if(bouche==='neutre')rect(cx-1,y+16,3,1,peau+1);if(bouche==='sourire'){for(let x=-5;x<=5;x++){const c=abs(x)>4?2:abs(x)>2?1:0;px(cx+x,y+16-c,blanc+5);px(cx+x,y+17-c,n_);px(cx+x,y+15-c,n_)}}if(bouche==='cri'){rect(cx-2,y+14,5,4,n_);rect(cx-1,y+15,3,2,rouge+3)}
  if(poing>=0)for(const s of[-1,1])calque(()=>{const h=(floor(poing*6)+(s>0?1:0))&1?3:0;rect(cx+s*17-3,y+14+h,7,8,peau+3);for(let i=0;i<4;i++)rect(cx+s*17-3+i*2,y+10+h+(i===0||i===3?1:0),1,4,peau+4);rect(cx+s*17-3,y+22+h,7,20,ora+(s<0?3:2))})}

return(grand,o)=>{C.fill(255);FX.fill(0);if(grand)portrait(54,10,{...o,corps:0});else petit(54,10,o);const l=108,h=grand?64:32,c=new Int16Array(l*h),e=new Uint8Array(l*h);for(let i=0;i<l*h;i++){c[i]=C[i]===255?-1:C[i];e[i]=FX[i]}return{l,h,cx:54,cy:10,c,e,COUL}}})();
