/* TERMINUS. Pixel art sale : 180 × 320 vrais pixels, éclairés un par un, puis ramenés à 26 couleurs par tramage. */
const W=180,H=320,N=W*H,DUR=18.5,{sin,cos,abs,min,max,floor,hypot,PI,exp,round}=Math;
const cv=document.getElementById('c'),X=cv.getContext('2d'),PC=Object.assign(document.createElement('canvas'),{width:W,height:H}),PG=PC.getContext('2d',{willReadFrequently:true}),IM=PG.createImageData(W,H);
const h2=(x,y=0,s=0)=>{let n=(x|0)*374761393+(y|0)*668265263+(s|0)*1274126177|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,k)=>a+(b-a)*k,at=(t,a,d)=>clamp((t-a)/d),IO=k=>{k=clamp(k);return k*k*(3-2*k)},mod=(a,b)=>((a%b)+b)%b;
const vn=(x,y,s)=>{const i=floor(x),j=floor(y),u=IO(x-i),v=IO(y-j);return mix(mix(h2(i,j,s),h2(i+1,j,s),u),mix(h2(i,j+1,s),h2(i+1,j+1,s),u),v)},fb=(x,y,s)=>vn(x,y,s)*.55+vn(x*2.3,y*2.3,s+1)*.3+vn(x*5,y*5,s+2)*.15;

/* ---------- le minutage ---------- */
const T={rat:1,gronde:2.7,entre:4.5,gp1:5.7,gp1f:7,arret:8.3,ouvre:8.8,yeux:9.8,gp2:10.5,regard:11,gp2f:11.9,ferme:13.6,part:14.05,vide:15.7,etui:16.3,noir:17.3,gp3:16.1};

/* ---------- pixels ---------- */
let A=new Float32Array(N*3),E=new Float32Array(N),M=new Uint8Array(N),MK=0,CL=null,NET=null; // NET : pixels à rendre tels quels, sans grain ni tramage (0 = aucun) ; CL : bornes [x0, x1] quand on est derrière une ouverture
const px=(x,y,c,e=0)=>{x|=0;y|=0;if(x<0||y<0||x>=W||y>=H||CL&&(x<CL[0]||x>=CL[1]))return;const i=y*W+x;A[i*3]=c[0];A[i*3+1]=c[1];A[i*3+2]=c[2];E[i]=e;M[i]=MK;if(NET)NET[i]=0};
const sale=(c,x,y,a)=>{const k=1+(h2(x,y,5)-.5)*a+(vn(x*.18,y*.18,6)-.5)*a*1.3;return[c[0]*k,c[1]*k,c[2]*k]};
const rect=(x,y,w,h,c,e=0,a=0)=>{x=round(x);y=round(y);w=round(w);h=round(h);for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)px(i,j,a?sale(c,i-x,j-y,a):c,e)};
const poly=(p,c,e=0,a=0)=>{let y0=1e9,y1=-1e9;for(const q of p){y0=min(y0,q[1]);y1=max(y1,q[1])}const ox=round(p[0][0]),oy=round(p[0][1]);for(let y=max(0,floor(y0));y<=min(H-1,y1);y++){const Y=y+.5,xs=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];if(a[1]<=Y&&b[1]>Y||b[1]<=Y&&a[1]>Y)xs.push(a[0]+(Y-a[1])/(b[1]-a[1])*(b[0]-a[0]))}xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2)for(let x=round(xs[i]);x<round(xs[i+1]);x++)px(x,y,a?sale(c,x-ox,y-oy,a):c,e)}};
const disc=(x,y,r,c,e=0,ry=r)=>{for(let j=-Math.ceil(ry);j<=ry;j++)for(let i=-Math.ceil(r);i<=r;i++)if(i*i/(r*r)+j*j/(ry*ry)<=1)px(round(x+i),round(y+j),c,e)};
const line=(x0,y0,x1,y1,c,e=0,w=1)=>{const n=max(abs(x1-x0),abs(y1-y0),1);for(let i=0;i<=n;i++)for(let k=0;k<w;k++)px(round(mix(x0,x1,i/n))+k,round(mix(y0,y1,i/n)),c,e)};
const FT={A:'0E11111F111111',B:'1E11111E11111E',C:'0E11101010110E',D:'1E11111111111E',E:'1F10101E10101F',I:'0E04040404040E',M:'111B1515111111',N:'11191915131311',O:'0E11111111110E',P:'1E11111E101010',R:'1E11111E141211',S:'0F10100E01011E',T:'1F040404040404',U:'1111111111110E',' ':'00000000000000'};
const texte=(s,x,y,c,e=0,z=1,j=0)=>[...s].forEach((ch,k)=>{const f=FT[ch];for(let r=0;r<7;r++){const b=parseInt(f.substr(r*2,2),16);for(let q=0;q<5;q++)if(b>>(4-q)&1){const X0=x+(k*6+q)*z+(j?round((h2(k,r,3)-.5)*j):0),Y0=y+r*z+(j?round((h2(k,1,4)-.5)*j*2.5):0);for(let a=0;a<z;a++)for(let d=0;d<z;d++)px(X0+a,Y0+d,c,e)}}});

/* ---------- palette et tramage ---------- */
const PAL='050406 0b0a0c 131214 1e1b1c 2e2927 443b36 645649 897a66 b8a88a ece2c4 210d0c 41180f 6d2a17 9d4520 cb7431 10170f 202b1a 384624 5e6c32 929c4b 3c070b 7d0f17 d32626 141d20 263a3c 4a6463'.split(' ').map(h=>[0,2,4].map(i=>parseInt(h.substr(i,2),16)));
const LUT=new Uint8Array(32768);for(let r=0;r<32;r++)for(let g=0;g<32;g++)for(let b=0;b<32;b++){let m=1e9,k=0;const R=r*8.2,G=g*8.2,B=b*8.2;PAL.forEach((p,i)=>{const dr=R-p[0],dg=G-p[1],db=B-p[2],d=dr*dr*.9+dg*dg*1.4+db*db*.7;if(d<m){m=d;k=i}});LUT[r<<10|g<<5|b]=k}
const BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>v/16-.47);

/* ---------- le décor fixe : une fois pour toutes ---------- */
const NU=new Float32Array(N*3);
const MUR=(()=>{const a=new Float32Array(N*3),SA=A,SE=E;A=a;E=new Float32Array(N);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){let c;
    if(y<40){const k=.7+fb(x*.06,y*.1,20)*.7;c=[70*k,64*k,60*k]}
    else if(y<228){const R=floor((y-40)/8),o=(R&1)*7,tx=floor((x+o)/14),gx=(x+o)%14,gy=(y-40)%8,v=h2(tx,R,21),cr=fb(x*.03+3,y*.028,22);
      if((cr>.63||v>.965)&&!(x>108&&y>118&&y<172)){const by=y%5,bx=(x+(floor(y/5)&1)*5)%10;const k=.6+h2(floor(x/10),floor(y/5),23)*.6;c=by===0||bx===0?[42,34,30]:[128*k,66*k,42*k]}
      else if(gx===0||gy===0)c=[48,46,38];else{const k=.78+v*.3;c=[156*k,152*k,126*k];if(gx===1||gy===1)c=c.map(q=>q*1.18);if(v>.86&&abs(gx-gy*1.6-1)<.9)c=[50,46,38]}
      const g=fb(x*.05,y*.016,24)*(x>108&&y>118&&y<172?.55:1.1)+(y-40)/188*.38,dr=vn(x*.45,3,25)>.63?clamp(1.15-(y-40)/(60+h2(floor(x/2),0,26)*170)):0;const m=clamp(1.42-g-dr*.55,.2,1.1);c=[c[0]*m+dr*14,c[1]*m+dr*3,c[2]*m*.96]}
    else if(y<246){const k=.35+h2(x,y,27)*.35;c=[40*k,36*k,34*k]}
    else{const k=.62+fb(x*.05,y*.11,28)*.72+(h2(x,y,29)-.5)*.16;c=[104*k,98*k,88*k];const P=(x-90)/(y-205)*46;if(y===262||y===286||mod(P,38)<.7)c=[42,38,34]}
    px(x,y,c)}
  // tuyaux, câbles
  for(const[y,h,c]of[[8,7,[112,70,44]],[19,4,[92,92,80]],[27,9,[88,52,36]]]){for(let x=0;x<W;x++)for(let j=0;j<h;j++){const s=sin(PI*(j+.8)/(h+.6));px(x,y+j,sale(c.map(q=>q*(.35+s*.9)),x,j+y,.6))}for(let x=22;x<W;x+=61)rect(x,y-1,4,h+2,[60,46,38],0,.4)}
  for(const[x0,x1,d]of[[12,64,26],[104,176,34],[40,150,12]])for(let i=0;i<=60;i++){const u=i/60;px(mix(x0,x1,u),40+d*4*u*(1-u),[18,16,16])}
  // panneau
  rect(41,86,98,21,[24,22,22]);rect(43,88,94,17,[196,186,152],0,.35);texte('TERMINUS',43,89,[30,26,26],0,2);for(let i=0;i<150;i++)px(43+h2(i,1,30)*94,88+h2(i,2,30)*17,[92,48,26]);line(118,86,126,107,[60,50,42]);
  // affiche arrachée : un œil barré
  poly([[7,126],[36,124],[38,170],[28,168],[25,175],[17,168],[8,173]],[186,168,128],0,.5);disc(22,144,10,[40,32,30],0,6);disc(22,144,7,[186,168,128],0,4);disc(22,144,3,[150,24,26]);line(11,133,33,156,[150,20,22],0,2);rect(12,161,20,2,[60,50,42]);
  // graffiti
  NU.set(a); // le mur avant le graffiti
  for(const[m,x,y]of[['PERSONNE',119,124],['NE',131,137],['DESCEND',122,150]]){texte(m,x+1,y+1,[60,14,14],0,1,1);texte(m,x,y,[232,34,32],0,1,1)}line(120,161,166,159,[214,30,30],0,2);for(const[x,l]of[[127,14],[141,24],[142,17],[158,9]])for(let j=0;j<l;j++)px(x,162+j,[200-j*3,28,28]);
  // rails, bord du quai
  rect(0,236,W,2,[150,140,122],0,.4);rect(0,238,W,3,[60,44,34],0,.4);rect(0,245,W,5,[176,168,140],0,.4);for(let x=0;x<W;x++)if(h2(x>>1,4,31)>.3)rect(x,246,1,3,[176,138,44],0,.5);rect(0,250,W,1,[30,27,26]);
  A=SA;E=SE;return a})();
const FLQ=(()=>{const m=new Float32Array(N);for(let y=252;y<H;y++)for(let x=0;x<W;x++){const v=fb(x*.028+7,y*.075,40);m[y*W+x]=v>.53?clamp((v-.53)*14):0}return m})();

/* ---------- le métro : une longue bande de pixels ---------- */
const TL=1130,TH=148,TY=94,CAR=378,TR={c:new Float32Array(TL*TH*3),e:new Float32Array(TL*TH)},GL=new Float32Array(TL),YX=[],PORTE=[];
const kind=u=>{const v=mod(u,CAR);if(v<4||v>CAR-5)return['joint',0];const q=mod(v-6,92);return v>6&&q<38&&v<CAR-20?['porte',q]:q>=44&&q<88&&v<CAR-10?['vitre',q-44]:['tole',0]};
(()=>{const S=(u,y,c,e=0)=>{if(u<0||y<0||u>=TL||y>=TH)return;const i=(y|0)*TL+(u|0);TR.c.set(c,i*3);TR.e[i]=e};
  for(let u=0;u<TL;u++)for(let y=0;y<TH;y++){const[k,q]=kind(u);if(y<7&&(u<7-y||u>TL-8+y))continue;let c,e=0;
    if(k==='joint'){c=y%6<3?[26,24,24]:[12,11,12]}
    else{const m=.62+fb(u*.05,y*.05,50)*.75+(h2(u,y,51)-.5)*.15,ro=fb(u*.035+9,y*.06,52)+(y>100?.1:0);c=ro>.62?[140*m,68*m,36*m]:[112*m,114*m,104*m];if(y>108&&y<118)c=[134*m,26*m,28*m];if(y<4)c=c.map(z=>z*.55);if(y%30===6)c=c.map(z=>z*.6);if(y>132)c=[30*m,27*m,26*m];if(vn(u*.7,2,53)>.74&&y>72)c=c.map(z=>z*.62)}
    const V=k==='vitre'&&y>=30&&y<72,P=k==='porte'&&y>=20&&y<134;
    if(k==='vitre'&&(y===28||y===29||y===72||y===73)||k==='vitre'&&y>28&&y<73&&(q<2||q>41))c=[34,31,30];
    else if(V){const s=fb(u*.09,y*.09,54);e=.62+.2*sin(y*.12)-(s>.6?.22:0);c=[176,166,92];if(y<34)c=[236,226,160];if(q===21)c=[30,28,26],e=0}
    if(P){const d=min(q,37-q);c=d<2?[30,28,27]:[92,90,82].map(z=>z*(.6+fb(u*.08,y*.05,55)*.75));if(q===18||q===19)c=[16,15,15];if(y>=32&&y<78&&(q>5&&q<16||q>21&&q<32)){c=[150,142,80];e=.5}}
    S(u,y,c,e)}
  // les passagers : des ombres, tous de face
  for(let v=0;v<TL;v++){const[k,q]=kind(v);if(k==='vitre'&&q===0)for(let j=0;j<3;j++){if(h2(v,j,56)<.12)continue;const cx=v+9+j*13+floor(h2(v,j,57)*3),top=44+floor(h2(v,j,58)*9),r=4+floor(h2(v,j,59)*2);for(let y=top-r;y<72;y++)for(let x=-9;x<=9;x++){const tete=x*x/(r*r)+(y-top)**2/((r+1.5)**2)<=1,ep=y>top+r&&abs(x)<min(8,3+(y-top-r)*2);if((tete||ep)&&cx+x>v+1&&cx+x<v+42&&abs(cx+x-v-21)>0)S(cx+x,y,[7,6,7],.9)}YX.push([cx,top,h2(v,j,60)])}if(k==='porte'&&q===0)PORTE.push(v)}
  // tags sur la tôle
  const tag=(u0,y0,c,s)=>{let u=u0,y=y0;for(let i=0;i<110;i++){u+=.9+sin(i*.21+s)*1.1;y+=sin(i*.37+s*2)*2.3;for(let a=0;a<3;a++)for(let b=0;b<3;b++)if(y+b>76&&y+b<130)S(u+a,y+b,c)}};tag(50,100,[150,150,70],1);tag(330,96,[170,30,32],4);tag(610,102,[180,172,140],2);tag(880,98,[150,150,70],5);
  for(let u=0;u<TL;u++){let s=0;for(let k=-14;k<=14;k++){const z=kind(clamp(u+k,0,TL-1))[0];s+=z==='vitre'?1:z==='porte'?.45:0}GL[u]=s/29}})();
const PT=PORTE[4],XA=90-(PT+19); // la porte PT s'arrête au centre
const posT=t=>t<T.entre?400:t<T.arret?XA+(W+10-XA)*Math.pow(1-at(t,T.entre,T.arret-T.entre),2.15):t<T.part?XA:XA-1500*Math.pow((t-T.part)/1.75,2.3);
const ouv=t=>IO(at(t,T.ouvre,.5))*(1-IO(at(t,T.ferme,.35)));
function metro(t){const p=posT(t),v=(posT(t+.017)-posT(t-.017))/.034;if(p>W||p+TL<0)return 0;const n=clamp(round(abs(v)/110),1,7),o=ouv(t);
  for(let y=0;y<TH;y++)for(let x=0;x<W;x++){let r=0,g=0,b=0,e=0,m=0;for(let k=0;k<n;k++){const u=floor(x-p+(n>1?(k/n-.5)*v/30:0));if(u<0||u>=TL)continue;const i=y*TL+u;if(!TR.c[i*3]&&!TR.e[i])continue;r+=TR.c[i*3];g+=TR.c[i*3+1];b+=TR.c[i*3+2];e+=TR.e[i];m++}if(m>=n*.5)px(x,TY+y,[r/m,g/m,b/m],e/m*(.8+.2*lampeT(t)))}
  // porte ouverte : lumière rouge et silhouettes debout au fond
  if(o>0){const x0=p+PT+2,w=34,g=round(17*o),mid=x0+17;for(let y=TY+22;y<TY+134;y++)for(let x=round(mid-g);x<mid+g;x++){const d=(y-TY-22)/112,k=.45+.5*exp(-((x-mid)**2)/150)*(1-d*.3)+(h2(x,y,61)-.5)*.1;px(x,y,[215*k,34*k,30*k],.95)}
    for(const[dx,h]of[[-11,72],[11,76],[0,82]]){if(abs(dx)+4>g)continue;const X0=mid+dx,Y0=TY+134-h;disc(X0,Y0,4,[8,5,6],1,5);poly([[X0-3,Y0+4],[X0+3,Y0+4],[X0+8,Y0+11],[X0+7,TY+134],[X0-7,TY+134],[X0-8,Y0+11]],[8,5,6],1);if(t>T.yeux+.1)oeil(X0,Y0,2,t,3)}
    for(const s of[-1,1])for(let y=TY+20;y<TY+134;y++)px(mid+s*g+(s<0?-1:0),y,[20,18,18])}
  // tous les yeux s'ouvrent, l'un après l'autre
  if(t>T.yeux&&abs(v)<900)for(const[u,y,h]of YX)if(t>T.yeux+h*.32)oeil(round(p+u),TY+y,2,t,h*50);
  // il part avec eux, le regard collé à la vitre
  if(t>=T.part&&abs(v)<800){MK=1;const c=round(p+PT+19);for(let y=TY+60;y<TY+78;y++)for(let x=-13;x<=13;x++)if(abs(x)>0&&x*x/169+(y-TY-78)**2/300<=1)px(c+x,y,[9,6,8],1);oeil(c,TY+72,3,t,1);MK=0}
  return 1}
const oeil=(x,y,d,t,s)=>{if(mod(t+s*.37,3.1)<.1)return;px(x-d,y,[255,250,225],1);px(x+d,y,[255,250,225],1)};
const lampeT=t=>h2(floor(t*9),3,62)>.12?1:.3;

/* ---------- la silhouette à la capuche ---------- */
function perso(x,y,s,{croix=1,face=0,pas=0,vent=0,yeux=0,t=0}){MK=1;const P=(p,c,a=.5)=>poly(p.map(q=>[x+q[0]*s,y+q[1]*s]),c,0,a),sw=[96,86,82],so=[62,54,54],je=[116,120,126],bo=[46,40,38],br=sin(t*1.9)*.7;
  for(const k of[-1,1]){const l=max(0,sin(pas*PI*2+(k>0?PI:0)))*6*(pas?1:0),lx=k*6.5;P([[lx-5,-36],[lx+5,-36],[lx+4.5,-6-l],[lx-4.5,-6-l]],je);P([[lx-4,-22-l*.5],[lx+2,-21-l*.5],[lx+1,-17-l*.5],[lx-3,-18-l*.5]],[150,128,106],0);P([[lx-5.5,-8-l],[lx+5.5,-8-l],[lx+(face?6:6.5),-l],[lx-6.5,-l]],bo)}
  const w=vent*6,b=br*.6;P([[-19,-60-b],[-23,-36],[-20,-30],[-14,-32],[-13,-58]],so);P([[19,-60-b],[23,-36],[20,-30],[14,-32],[13,-58]],so);
  P([[-11,-66-b],[11,-66-b],[19,-60-b],[18,-40],[19+w*.5,-27],[13+w,-24],[9+w,-28],[3+w,-23],[-3+w*.7,-27],[-9+w*.6,-23],[-14+w*.4,-28],[-18+w*.3,-26],[-18,-40],[-19,-60-b]],sw);
  for(const[a,c,d,e]of[[-10,-56,-13,-34],[11,-55,12,-33],[3,-40,5,-28]])line(x+a*s,y+c*s,x+d*s,y+e*s,[44,38,38]);
  if(!face){if(croix)for(const q of[-1,1])line(x-7*s,y+(-46-q*7)*s,x+7*s,y+(-46+q*7)*s,[196,28,30],0,2)}else{line(x,y-62*s,x,y-30*s,[36,31,31]);line(x-4*s,y-62*s,x-5*s,y-50*s,[168,156,130]);line(x+4*s,y-62*s,x+5*s,y-52*s,[168,156,130])}
  const v=vent*2;P([[-12,-62-b],[-14,-73-b],[-9+v,-83-b],[0+v,-87-b],[8+v,-83-b],[14,-73-b],[12,-62-b],[0,-59-b]],sw);if(!face){line(x+v*s,y-(85+b)*s,x+1*s,y-62*s,[52,45,45]);line(x-8*s,y-66*s,x+8*s,y-65*s,[52,45,45])}
  else{disc(x,y-(72+b)*s,8*s,[6,5,7],0,9.5*s);if(yeux>0)oeil(round(x),round(y-(73+b)*s),3,t,1)}MK=0}
function etui(x,y,k,t){const c=[70,58,52],l=[112,82,50];poly([[x-13,y],[x-15,y-22],[x-9,y-34],[x-5,y-40],[x-5,y-64],[x-3,y-70],[x+4,y-70],[x+6,y-64],[x+6,y-40],[x+10,y-34],[x+16,y-22],[x+14,y]],c,0,.6);line(x-13,y-1,x-15,y-22,l);line(x+15,y-22,x+13,y-1,l);line(x-5,y-64,x-5,y-40,l);for(const j of[-54,-30,-12])rect(x+(j<-40?5:12),y+j,3,3,[186,170,120]);poly([[x-9,y-16],[x-3,y-18],[x-1,y-12],[x-8,y-10]],[150,26,28],0,.4);
  if(k>0){const g=6*k;poly([[x-1,y-62],[x+1+g*.5,y-60],[x+2+g*.6,y-40],[x+3+g*1.3,y-22],[x+1+g,y-4],[x-1-g*.2,y-4],[x-1-g*.5,y-22],[x-1-g*.2,y-40]],[3,2,4],1);if(t>T.etui+.55&&!(t>17&&t<17.09))for(const dy of[-24]){px(x-1,y+dy,[255,250,225],1);px(x+4,y+dy,[255,250,225],1);px(x-1,y+dy+1,[190,170,140],1);px(x+4,y+dy+1,[190,170,140],1)}}}

/* ---------- lumière ---------- */
const lampe=t=>{if(t>T.noir)return 0;const f=h2(floor(t*12),1,70);let v=.92+.08*sin(t*50);for(const[a,b]of[[.55,.68],[2.95,3.1],[3.7,3.85],[4.25,4.6],[8.3,8.42],[15.75,16.05],[16.8,16.95]])if(t>a&&t<b)v=.12+f*.3;if(t>T.yeux&&t<T.gp2)v=.32;if(t>T.gp2f&&t<T.vide)v*=.5;return v};
const secousse=t=>t<T.gronde?0:t<T.entre?at(t,T.gronde,1.8)*1.4:t<T.arret?2.3*(1-at(t,6.8,1.5)*.7):t>T.part&&t<T.vide?1.6*(1-at(t,15,.7)):0;
const L=new Float32Array(N*3),F=new Float32Array(N*3);
function large(t){const q=floor(t*12)/12,I=lampe(t);A.set(MUR);E.fill(0);M.fill(0);
  const balance=(sin(t*2.6)*.05+(t>T.gronde?sin(t*5.2)*.24*at(t,T.gronde,1.6)*exp(-max(0,t-T.entre-.4)*.3):0)+(t>T.part?sin((t-T.part)*4.6)*.28*exp(-(t-T.part)*.55):0)),lx=90+sin(balance)*30,ly=40+cos(balance)*26;
  metro(t);const p=posT(t),tr=p<W&&p+TL>0;if(tr)for(let x=0;x<W;x++)if(x>=p&&x<p+TL)rect(x,242,1,3,[14,12,12]);
  // le personnage : il attend, entre, se retourne
  const m=at(t,12,1.15),dans=t>13.15,vent=t>T.gronde&&t<T.arret?at(t,3.4,1.4)*(.6+.4*sin(q*17))*(1-at(t,7.4,.8)):0;const ph=()=>{if(t<12)perso(76,284,1,{vent,t:q});else if(t<T.part){const s=mix(1,.86,m);perso(round(mix(76,90,m)),round(mix(284,229,m)),s,{face:dans,pas:m<1?(floor(t*9)/9)*1.6+.01:0,yeux:dans,t:q})}};
  const o=ouv(t);if(dans||t>12.75){if(dans)CL=[round(p+PT+2),round(p+PT+36)];ph();CL=null;if(o<1&&t>T.ferme){const x0=round(p+PT+2),g=17*o;for(let y=TY+22;y<TY+134;y++)for(let k=0;k<17-g;k++){for(const x of[x0+k,x0+33-k]){const u=x0+17,q2=k+(17-(17-g)),w=y>TY+32&&y<TY+78&&k>4&&k<16;if(!w)px(x,y,[58,56,52].map(z=>z*(.7+h2(k,y,71)*.4)));else{const i=y*W+x;if(M[i]){if(E[i]<1)px(x,y,[9,6,8],1);M[i]=0}else px(x,y,[150,142,80],.5)}}}}}
  // lampe
  line(90,40,lx,ly-6,[20,18,18]);poly([[lx-3,ly-7],[lx+3,ly-7],[lx+11,ly],[lx-11,ly]],[74,84,58],0,.5);rect(lx-5,ly,10,2,I>.05?[255,246,190]:[40,38,34],I>.05?min(1,I+.15):0);
  etui(134,280,IO(at(t,T.etui,.5))*(.75+.25*sin(t*9)*(t<17?1:0)),t);if(t<12.75)ph();
  // le rat
  if(t>T.rat&&t<2.7){const x=round(-14+(q-T.rat)*150-(q>1.75?min(.35,q-1.75)*150:0)),y=300;const h=floor(q*12)&1;MK=1;rect(x,y-5,11,5,[64,54,52]);rect(x+2,y-6,7,1,[64,54,52]);rect(x+10,y-5,5,3,[70,58,54]);px(x+11,y-6,[110,70,66]);px(x+13,y-4,[255,240,210],1);for(let i=0;i<10;i++)px(x-1-i,y-2-round(sin(i*.6+q*20)*1.4),[120,74,68]);rect(x+1+h*2,y,2,1,[90,60,56]);rect(x+8-h*2,y,2,1,[90,60,56]);MK=0}
  eclaire(t,q,I,lx,ly,balance,tr,p,o,t)}
/* éclairage du plan large, pixel par pixel. te : temps « partie 1 » qui déclenche poussière, étincelles et ombres */
function eclaire(t,q,I,lx,ly,balance,tr,p,o,te){
  const TG=tr?(t>T.yeux&&t<T.part?.75:1):0,rouge=o;
  for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){const dx=x-lx,dy=y-ly,d=hypot(dx,dy),ang=dy>0?abs(dx+balance*dy*-1)/(dy+7):9,cone=dy>-2?clamp(1.35-ang*.95):0,fa=1/(1+d*d*.000042),k=I*(cone*fa*1.25+.17*fa);let r=.075+k*1.02,g=.072+k*.98,b=.08+k*.68;
    if(M[i]&&I>.1&&(!M[i-W]||!M[i-W-1]||!M[i-W+1])){r+=k*.9+.12*I;g+=k*.88+.12*I;b+=k*.6+.07*I}
    if(TG){const u=floor(x-p),gl=u>=0&&u<TL?GL[u]:0,sol=y>244?gl*1.15*exp(-(y-244)*.022):y<TY?gl*.22*exp(-(TY-y)*.05):.10;let e=sol*TG;if(M[i]){e*=.32;const bord=!M[i-1]||!M[i+1]||!M[i-W];if(bord&&y>100)e+=.85*TG*(gl+.25)}r+=e*.98;g+=e*.9;b+=e*.52;if(rouge>0){const z=(y>240?exp(-((x-90)**2)/(260+(y-240)*22))*exp(-(y-240)*.017):0)*rouge*1.25*(M[i]?((!M[i-1]||!M[i+1])&&y>200?.9:0):1);r+=z*1.25;g+=z*.16;b+=z*.14}}
    // ombre portée sous la capuche et l'étui
    const j=i*3,e=E[i],sh=y>280&&y<290&&(abs(x-76)<22&&te<12.3||abs(x-134)<19)?1-.5*clamp((290-y)/8):1;F[j]=A[j]*(r*sh*(1-e)+e);F[j+1]=A[j+1]*(g*sh*(1-e)+e);F[j+2]=A[j+2]*(b*sh*(1-e)+e);
    if(cone>.1&&I>.1){const h=cone*I*fa*(8+6*vn(x*.06+t*.7,y*.05-t*.3,72))*(y>100?1:1.4);F[j]+=h;F[j+1]+=h*.98;F[j+2]+=h*.6}}
  // flaques : le quai renvoie la scène à l'envers
  for(let y=H-1;y>=252;y--)for(let x=0;x<W;x++){const i=y*W+x,w=FLQ[i];if(!w||M[i]===1)continue;const sy=max(0,round(252-(y-252)*1.7+(y>284?0:0))),sx=clamp(x+round(sin(y*.9+q*5)*1.3),0,W-1),s=(sy*W+sx)*3,j=i*3;for(let c=0;c<3;c++)F[j+c]=mix(F[j+c]*.45,F[s+c]*.62,w)+(w<.35?6:0)}
  // gouttes, poussière, étincelles
  const pt=(x,y,c,k=1)=>{x=round(x);y=round(y);if(x<0||y<0||x>=W||y>=H)return;const j=(y*W+x)*3;for(let a=0;a<3;a++)F[j+a]=mix(F[j+a],c[a],k)};
  for(let i=0;i<5;i++){const per=1.3+h2(i,0,73)*1.2,u=mod(t+h2(i,1,73)*3,per),x=[24,58,112,151,168][i],y=36+u*u*420,s=262+i*11;if(y<s)for(let k=0;k<4;k++)pt(x,y-k,[190,190,160],.7-k*.15);else if((y-s)/420<.35){const z=floor((y-s)/14);for(const a of[-1,1]){pt(x+a*(2+z),s-3+abs(z-2),[170,170,140],.6);pt(x+a*(3+z),s,[130,130,110],.4)}}}
  if(te>T.gronde&&te<9||te>T.part&&te<T.vide)for(let i=0;i<46;i++){const u=mod(t*.75+h2(i,2,74),1);pt(h2(i,3,74)*W+sin(t*3+i)*3,38+u*u*230,[170,152,120],.75*(1-u))}
  if(te>6.9&&te<8.35)for(let i=0;i<34;i++){const u=mod(t*2.6+h2(i,4,75),1),s=1-at(t,7.9,.45);if(h2(i,5,75)>s)continue;const x=40+(i%2)*92-u*60*(.4+h2(i,6,75)),y=238-u*34*h2(i,7,75)+u*u*30;pt(x,y,[255,214,120]);pt(x+1,y,[214,110,46])}
  for(let i=0;i<22;i++){const u=mod(t*.05+h2(i,8,76),1);pt(mod(h2(i,9,76)*W+t*4,W),70+u*170,[150,146,104],.4*I)}
  if(te>11.9&&te<14)for(let i=0;i<40;i++){const u=mod(t*.4+h2(i,1,77),1);pt(74+h2(i,2,77)*32+sin(t+i)*8+u*(i%2?14:-14),246-u*26,[120,30,30],.35*(1-u)*ouv(t))}}

/* ---------- gros plan : ce qu'il y a sous la capuche ---------- */
function gros(t){const deux=t>T.gp2-.01,q=floor(t*12)/12;A.fill(0);E.fill(0);M.fill(0);const u0=deux?0:t*520;
  const rg=IO(at(t,T.regard,.16)),cx=90+(deux?0:round(sin(q*3)*1)),by=round(sin(q*2)*1.2)+(deux?0:round((h2(floor(t*24),1,80)-.5)*3));
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){let c;if(deux){const k=clamp(1.05-hypot(x-90,(y-150)*.62)/150)*(.8+fb(x*.04,y*.04+t*.2,81)*.5);c=[150*k,20*k,20*k]}else{const v=mod(x+u0,190),w=v<120&&y>52&&y<196;const k=w?.62+(y<64?.35:0)-.12*vn(x*.03+t*30,y*.1,82):.10+.08*vn(x*.02+t*20,y*.08,83);c=[170*k,158*k,92*k]}px(x,y,c,1)}
  if(deux)for(const[x,y,s]of[[22,150,1.3],[160,144,1.35],[-2,176,1.1],[182,170,1.2]]){disc(x,y,11*s,[8,5,6],1,14*s);poly([[x-6,y+10],[x+6,y+10],[x+24*s,y+30],[x+26*s,H],[x-26*s,H],[x-24*s,y+30]],[8,5,6],1);oeil(x,y,5,t,x);px(x-4,y,[255,250,225],1);px(x+6,y,[255,250,225],1)}
  MK=1;const P=(p,c,a=.55)=>poly(p.map(z=>[cx+z[0],z[1]+by]),c,0,a),w=deux?0:sin(q*15)*3;
  P([[-46,214],[46,214],[92,250],[100,330],[-100,330],[-92,250]],[88,78,76]);for(const[a,b,c,d]of[[-60,240,-70,320],[58,238,72,320],[-30,262,-36,320],[26,268,34,320]])line(cx+a,b+by,cx+c,d+by,[36,31,32],0,2);
  P([[-10+w,58],[14+w,60],[38,78],[54,112],[59,152],[54,190],[42,216],[20,230],[-20,230],[-42,216],[-54,190],[-59,152],[-54,112],[-38,78]],[104,92,88]);
  for(const s of[-1,1]){line(cx+s*12,70+by,cx+s*46,128+by,[56,48,48],0,2);line(cx+s*47,128+by,cx+s*44,196+by,[56,48,48],0,2);for(let i=0;i<12;i++)px(cx+s*(52-i*.3),120+i*7+by,[156,140,112])}
  P([[0,88],[24,98],[38,126],[41,158],[33,190],[17,208],[-17,208],[-33,190],[-41,158],[-38,126],[-24,98]],[9,7,9],0);
  // visage : juste ce que la lumière attrape
  P([[-24,146],[-17,136],[17,136],[24,146],[25,164],[17,188],[8,198],[-8,198],[-17,188],[-25,164]],[78,64,58],.7);P([[-24,130],[24,130],[27,150],[19,157],[5,153],[0,158],[-5,153],[-19,157],[-27,150]],[10,8,9],0);line(cx-1,156+by,cx-3,171+by,[34,27,26],0,1);rect(cx-4,172+by,8,2,[30,24,24]);line(cx-9,184+by,cx+9,184+by,[26,18,20],0,1);line(cx-6,187+by,cx+6,187+by,[96,74,68]);line(cx+13,162+by,cx+18,180+by,[124,40,38]);
  for(const[a,b,c,d]of[[-22,100,-17,162],[-14,96,-20,150],[17,98,21,158],[10,95,15,142],[-5,94,-8,136]])for(let i=0;i<=40;i++){const k=i/40;px(cx+mix(a,c,k)+sin(k*5+a)*2+w*k*.6,mix(b,d,k)+by,[40,33,32]);px(cx+1+mix(a,c,k)+sin(k*5+a)*2+w*k*.6,mix(b,d,k)+by,[58,48,44])}
  for(const s of[-1,1]){line(cx+s*17,226+by,cx+s*20+w,282+by,[176,162,132],0,2);rect(cx+s*20-1+w,282+by,4,6,[120,96,60])}MK=0;
  // les yeux s'allument
  if(deux&&rg>0)for(const s of[-1,1]){const x=cx+s*13,y=146+by,h=round(5*rg);disc(x,y,7,[255,250,226],1,max(.6,h));if(rg>.9){disc(x,y,1.4,[140,16,20],1);for(let i=0;i<floor(at(t,T.regard+.15,.7)*34);i++){px(x+s*2,y+5+i,[236,226,196],1);if(i<20)px(x-s*3,y+5+i*.7,[190,170,140],1)}}}
  for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){const j=i*3,e=E[i];let r,g,b;if(deux){const bd=clamp(abs(x-cx)/62)**2.2,k=.13+bd*.62,z=rg*clamp(1-hypot(x-cx,(y-150))/62)*.9;r=k*1.5+z;g=k*.34+z*.92;b=k*.32+z*.72}else{const v=mod(x*.55+u0*.6+y*.12,190),k=.11+(v<120?1:.12)*(.30+.62*clamp((x-cx+30)/90))*clamp((y-40)/70)*.72;r=k;g=k*.93;b=k*.58}
    F[j]=A[j]*(r*(1-e)+e);F[j+1]=A[j+1]*(g*(1-e)+e);F[j+2]=A[j+2]*(b*(1-e)+e)}}

/* ---------- dernier plan : l'étui resté sur le quai ---------- */
function etuiGros(t,O={}){const I=O.I??lampe(t),k=O.k??IO(at(t,16.55,.22))*.28+IO(at(t,16.95,.35))*.72,Z=3.5,cx=90,by=292,noir=O.noir??t>T.noir;A.fill(0);E.fill(0);M.fill(0);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){let c;if(y<246){const R=floor(y/27),o=(R&1)*24,gx=(x+o)%48,gy=y%27,v=h2(floor((x+o)/48),R,111),m=clamp(1.3-fb(x*.03,y*.012,112)*1.05-(vn(x*.22,2,113)>.66?.35:0),.2,1);c=gx<2||gy<2?[44,42,34]:[150,146,120].map(z=>z*m*(.8+v*.25)*(gx<4||gy<4?1.15:1))}else{const m=.6+fb(x*.03,y*.07,114)*.7+(h2(x,y,115)-.5)*.14;c=[108*m,100*m,90*m];if(y<249)c=[26,23,22]}px(x,y,c)}
  MK=1;const S=p=>p.map(q=>[cx+q[0]*Z,by+q[1]*Z]),bord=[[-13,0],[-15,-22],[-9,-34],[-5,-40],[-5,-64],[-3,-70],[4,-70],[6,-64],[6,-40],[10,-34],[16,-22],[14,0]];poly(S(bord),[84,70,62],0,.7);for(let i=0;i<bord.length-1;i++){const[a,b]=S([bord[i],bord[i+1]]);line(a[0],a[1],b[0],b[1],[136,100,62],0,2);line(a[0]*.96+cx*.04,a[1]*.97+160*.03,b[0]*.96+cx*.04,b[1]*.97+160*.03,[52,42,38])}
  poly(S([[-11,-17],[-4,-20],[-2,-12],[-9,-8]]),[164,28,30],0,.5);for(const[u,v,h]of[[-40,-150,18],[36,-60,26],[-44,-50,14],[30,-104,10]])line(cx+u,by+v,cx+u+5,by+v+h,[150,130,104]);
  for(const j of[-54,-30,-11]){const o=k>0?3:0,x=cx+(j<-40?5:12)*Z,y=by+j*Z;rect(x-3+o,y,11,8,[190,174,124],0,.6);rect(x-1+o,y+3,6,2,[60,50,36])}
  if(k>0){const g=k*15;poly([[cx+2,70],[cx+4+g*.35,74],[cx+3+g*.5,148],[cx+6+g*1.5,190],[cx+8+g*1.9,222],[cx+4+g*1.1,284],[cx-1-g*.2,284],[cx-3-g*1.25,222],[cx-2-g*.8,188],[cx-1-g*.15,146]],[3,2,4],1);
    // des doigts sur le bord, puis les yeux
    const d=IO(at(t,17,.2));if(d>0&&!noir)for(let i=0;i<4;i++){const y=196+i*8;rect(cx+5+g*1.55,y,round(12*d),4,[196,180,150],0,.4);rect(cx+5+g*1.55+round(12*d)-3,y+1,3,2,[60,30,30])}
    const e=O.e??IO(at(t,17.12,.12))*(1-IO(at(t,18.0,.07)))*(t>17.68&&t<17.78?.1:1);if(e>.05)for(const s of[-1,1]){disc(cx+3+s*8,214,4,[255,250,226],1,max(.6,4*e));if(e>.8)disc(cx+3+s*8,214,1,[150,16,20],1)}}
  O.fn?.();MK=0;const ey=O.e!==undefined?O.e*.5:k>0&&t>17.12&&t<18.05?.5:0;for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){const j=i*3,d=hypot(x-120,y+30),q=I*(1/(1+d*d*.000022))*1.15,bd=M[i]&&(!M[i+1]||!M[i-W])?.5*I:0,z=ey*exp(-hypot(x-93,y-214)/16),sh=!M[i]&&y>240?clamp(.35+abs(x-84)/90+(y-292)/60,.3,1):1;const e=E[i],r=(.02+q*sh+bd),v=[r+z,r*.96+z*.94,r*.68+z*.75];for(let c=0;c<3;c++)F[j+c]=A[j+c]*(v[c]*(1-e)+e)}}

/* ---------- crasse, pellicule, dérèglements ---------- */
const CR=(()=>{const a=new Float32Array(N);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const b=min(x,W-1-x,y*.7,(H-1-y)*.7),v=fb(x*.07,y*.07,90)+(h2(x,y,91)-.5)*.22;let k=clamp((b+2)/26+v*.75-.12);if(vn(x*.9,y*.06,92)>.93)k*=.72;a[y*W+x]=.42+.58*clamp(k*1.35)}for(let i=0;i<26;i++){const x=h2(i,1,93)*W,y=h2(i,2,93)*H,r=1+h2(i,3,93)*3.5;if(abs(x-90)<62&&abs(y-190)<100)continue;for(let k=0;k<40;k++){const q=h2(i,k,94)*r*2.6,th=h2(i,k,95)*6.3,xx=round(x+cos(th)*q),yy=round(y+sin(th)*q);if(xx>=0&&yy>=0&&xx<W&&yy<H)a[yy*W+xx]*=.35}}return a})();
const CHOCS=[[T.gp1,.13,.7],[T.yeux,.3,1],[T.gp2,.12,.6],[T.regard,.36,1.3],[T.gp2f,.12,.6],[13.15,.16,.7],[T.gp3,.12,.6],[T.noir,.14,.6]];
function frame(t){t=clamp(t,0,DUR-.001);const gp=t>=T.gp1&&t<T.gp1f||t>=T.gp2&&t<T.gp2f;t>=T.gp3?etuiGros(t):gp?gros(t):large(t);let gl=0;for(const[a,d,g]of CHOCS)if(t>=a&&t<a+d)gl=max(gl,g*(1-(t-a)/d*.6));
  sortie(t,gl,gp||t>T.gp3?0:secousse(t),18.2)}
/* crasse, grain, dérèglements, puis réduction à la palette */
function sortie(t,gl,s,coupe){const f=floor(t*24),sx=round((h2(f,1,100)-.5)*2*s),sy=round((h2(f,2,100)-.5)*2*s)+(h2(f,3,100)>.965?1:0),D=IM.data;
  const ra=[];for(let i=0;i<3;i++)if(h2(floor(t*8),i,101)>.55)ra.push(floor(h2(floor(t*8),i,102)*W));
  for(let y=0;y<H;y++){const bande=floor(y/(3+floor(h2(f,7,103)*9))),dec=gl&&h2(bande,f,104)<.42*gl?round((h2(bande,f,105)-.5)*46*gl):0;for(let x=0;x<W;x++){const X0=clamp(x+sx+dec,0,W-1),Y0=clamp(y+sy,0,H-1),j=(Y0*W+X0)*3,i=y*W+x,k=CR[i],nt=NET?NET[Y0*W+X0]:0;if(nt){const q=i*4;D[q]=nt>>16&255;D[q+1]=nt>>8&255;D[q+2]=nt&255;D[q+3]=255;continue}const n=(h2(x,y,f+200)-.5)*(9+gl*16),bd=BAY[(x&3)+4*(y&3)];
      const lum=(F[j]+F[j+1]+F[j+2])/3,am=9+min(26,lum*.32);let r=F[j]*k+n+bd*am,g=F[j+1]*k+n+bd*am,b=F[j+2]*k+n+bd*am;if(ra.includes(x)&&h2(y>>3,f,106)>.35){r+=20;g+=19;b+=15}if(dec&&gl>.5){r+=14}
      const c=PAL[LUT[clamp(r/8.2,0,31)<<10|clamp(g/8.2,0,31)<<5|clamp(b/8.2,0,31)]],q=i*4;D[q]=c[0];D[q+1]=c[1];D[q+2]=c[2];D[q+3]=255}}
  if(t>coupe)for(let q=0;q<D.length;q+=4)D[q]=5,D[q+1]=4,D[q+2]=6;
  PG.putImageData(IM,0,0);X.imageSmoothingEnabled=false;X.drawImage(PC,0,0,cv.width,cv.height)}

window.FILM={dur:DUR,beats:T,frame,ready:Promise.resolve(),jpg:t=>{frame(t);return cv.toDataURL('image/jpeg',.96).split(',')[1]}};
