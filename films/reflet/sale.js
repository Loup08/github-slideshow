/* Rendu sale, comme TERMINUS : à charger après film.js. Les scènes restent celles de film.js ; seules changent la matière,
   la lumière, la crasse et la palette. Image finale : 216 × 384, agrandie 5 fois. Les visages et les mains restent nets, sans grain. */
const GW=216,GH=384,GN=GW*GH;PC.width=GW;PC.height=GH;const GI=PG.createImageData(GW,GH);
const lis=(x,y,s)=>{const i=floor(x),j=floor(y),u=IO(x-i),v=IO(y-j);return mix(mix(h2(i,j,s),h2(i+1,j,s),u),mix(h2(i,j+1,s),h2(i+1,j+1,s),u),v)},fb=(x,y,s)=>lis(x,y,s)*.55+lis(x*2.3,y*2.3,s+1)*.3+lis(x*5,y*5,s+2)*.15;
const PAL='050406 0b0a0c 131214 1e1b1c 2e2927 443b36 645649 897a66 b8a88a ece2c4 210d0c 41180f 6d2a17 9d4520 cb7431 10170f 202b1a 384624 5e6c32 929c4b 3c070b 7d0f17 d32626 141d20 263a3c 4a6463'.split(' ').map(h=>[0,2,4].map(i=>parseInt(h.substr(i,2),16)));
const LUT=new Uint8Array(32768);for(let r=0;r<32;r++)for(let g=0;g<32;g++)for(let b=0;b<32;b++){let m=1e9,k=0;PAL.forEach((p,i)=>{const x=r*8.2-p[0],y=g*8.2-p[1],z=b*8.2-p[2],d=x*x*.9+y*y*1.4+z*z*.7;if(d<m){m=d;k=i}});LUT[r<<10|g<<5|b]=k}
const BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>v/16-.47);
/* matières : une couleur par rampe et par cran */
const MAT={n:'070608 070608 070608 070608 070608 070608',car:'141412 34332b 8c8a72 a8a588 c0bb9a dcd6b4',ora:'341409 6e3112 a4501f ce702c e08a3c f0b060',rouge:'240808 541014 90201f b03028 d84034 f08a70',bois:'1c120e 40291c 744a2e a06a3c cc9a58 fff0b8',blanc:'161514 38352f 6e685a a09880 c8be9e fff6d8',bleu:'0a0e10 1a2628 2c4244 54767a 88a8a4 cfe0d0',vert:'0c120c 1c2a18 3a4e24 607034 98a44c c8d080',chev:'0c0a0c 1a1618 2c2629 443c40 66595c 8c7c7c'};
const ALB=new Float32Array(COUL.length*3);RN.forEach((k,i)=>{const m=MAT[k]&&MAT[k].split(' ');for(let j=0;j<6;j++)for(let c=0;c<3;c++)ALB[(i*6+j)*3+c]=m?parseInt(m[j].substr(c*2,2),16):COUL[i*6+j][c]});
const NETC=COUL.map(p=>{p=p.slice();if(p[2]>p[0]&&p[0]<150){const g=(p[0]+p[1]+p[2])/3;p=[mix(p[0],g,.6)*1.08,mix(p[1],g,.6)*.94,mix(p[2],g,.6)*.92]}return[p[0]*.95,p[1]*.92,p[2]*.84].map(round)});
/* textures fixes : grain de matière, rouille du carrelage, coulures, crasse de l'objectif */
const GR=new Float32Array(GN),ROU=new Float32Array(GN),COU=new Float32Array(GN),CRA=new Float32Array(GN);
for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const i=y*GW+x;GR[i]=.66+fb(x*.05,y*.045,20)*.62+(h2(x,y,21)-.5)*.16;ROU[i]=fb(x*.026+3,y*.024,22)>.645?.7+h2(x>>3,y>>2,23)*.5:0;COU[i]=lis(x*.42,3,25)>.66?clamp(1.1-y/(90+h2(x>>1,0,26)*250)):0;const b=min(x,GW-1-x,y*.7,(GH-1-y)*.7);CRA[i]=.42+.58*clamp((clamp((b+2)/30+(fb(x*.06,y*.06,90)+(h2(x,y,91)-.5)*.22)*.75-.12))*1.35)}
for(let i=0;i<26;i++){const x=h2(i,1,93)*GW,y=h2(i,2,93)*GH,r=1+h2(i,3,93)*4;if(abs(x-108)<62&&y>60&&y<230)continue;for(let k=0;k<44;k++){const q=h2(i,k,94)*r*2.6,a=h2(i,k,95)*6.3,u=round(x+cos(a)*q),v=round(y+sin(a)*q);if(u>=0&&v>=0&&u<GW&&v<GH)CRA[v*GW+u]*=.35}}
const G2=new Uint8Array(GN);
rendu=function(lum,sx=0,sy=0,gl=0,f=0){const D=GI.data;
  // agrandissement ×2 qui adoucit les escaliers du décor, sans toucher aux visages
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,p=C[i],o=y*2*GW+x*2;let a=p,b=p,c=p,d=p;if(!V[i]&&!FX[i]&&x&&y&&x<W-1&&y<H-1){const A=C[i-W],B=C[i+1],E=C[i-1],G=C[i+W];if(E===A&&E!==G&&A!==B)a=A;if(A===B&&A!==E&&B!==G)b=B;if(G===E&&G!==B&&E!==A)c=E;if(B===G&&B!==A&&G!==E)d=G}G2[o]=a;G2[o+1]=b;G2[o+GW]=c;G2[o+GW+1]=d}
  const ra=[];for(let i=0;i<3;i++)if(h2(floor(f/3),i,101)>.55)ra.push(floor(h2(floor(f/3),i,102)*GW));const salle=lum.salle,K=salle?1+lum.k*.42:0,ht=3+floor(h2(f,7,103)*9);
  for(let y=0;y<GH;y++){const bn=floor(y/ht),dc=gl&&h2(bn,f,104)<.42*gl?round((h2(bn,f,105)-.5)*54*gl):0;for(let x=0;x<GW;x++){const X0=clamp(x+sx*2+dc,0,GW-1),Y0=clamp(y+sy*2,0,GH-1),i=Y0*GW+X0,lx=X0>>1,ly=Y0>>1,s=ly*W+lx,c=G2[i],q=(y*GW+x)*4,ra6=c-c%6,e=FX[s],peauv=ra6===peau||ra6===mort;let R0,G0,B0;const L=salle?0:lum(lx,ly);
    if(V[s]||peauv){const k=e?c:ra6+clamp(c%6+(salle?lum.k+(ly>150?-1:0):round(L)),0,5),p=!V[s]&&L<=-4?PAL[0]:NETC[k];D[q]=p[0];D[q+1]=p[1];D[q+2]=p[2];D[q+3]=255;continue}
    R0=ALB[c*3];G0=ALB[c*3+1];B0=ALB[c*3+2];let r,g,b;
    if(e){const n=(h2(x,y,f+200)-.5)*7;r=R0+n;g=G0+n;b=B0+n}
    else{let m=GR[i];if(ra6===car){const t=ROU[i];if(t&&c%6>1){R0=mix(R0,128*t,.85);G0=mix(G0,64*t,.85);B0=mix(B0,40*t,.85)}m*=1-COU[i]*.42}else if(ra6===n_)m=1;
      const dx=X0-108,dy=Y0-32,d=hypot(dx,dy);let k;if(salle){const an=dy>0?abs(dx)/(dy+60):2,co=clamp(1.5-an*1.05);k=K*(.13+1.0*co/(1+d*d*.0000165))}else k=clamp(1.18-hypot(dx,Y0+10)/470,.2,1)*max(.0,L<=-4?.05:1+L*.24);
      r=R0*k*m;g=G0*k*.985*m;b=B0*k*.80*m;if(salle&&K>.4&&dy>0){const an=abs(dx)/(dy+60),h=clamp(1.2-an*1.15)*(7+7*lis(X0*.05+f*.03,Y0*.04-f*.012,72))/(1+d*d*.00002)*K;r+=h;g+=h*.98;b+=h*.6}}
    const cr=e?mix(1,CRA[y*GW+x],.35):CRA[y*GW+x],n=e?0:(h2(x,y,f+300)-.5)*(9+gl*16),am=e?4:9+min(24,(r+g+b)/3*.30),bd=BAY[(x&3)+4*(y&3)]*am;r=r*cr+n+bd;g=g*cr+n+bd;b=b*cr+n+bd;if(!e&&ra.includes(x)&&h2(y>>3,f,106)>.35){r+=18;g+=17;b+=13}
    const p=PAL[LUT[clamp(r/8.2,0,31)<<10|clamp(g/8.2,0,31)<<5|clamp(b/8.2,0,31)]];D[q]=p[0];D[q+1]=p[1];D[q+2]=p[2];D[q+3]=255}}
  PG.putImageData(GI,0,0);X.imageSmoothingEnabled=false;X.drawImage(PC,0,0,cv.width,cv.height)};

/* ---------- la capuche, comme dans le métro ---------- */
const orange=(x,y,w)=>x<-w+3?ora+4:x>w*.6?ora+2:ora+3,portrait0=portrait,petit0=petit,dos0=dos;
portrait=function(cx,y0,o={}){if(o.corps!==0){calque(()=>{forme(cx,y0,[[52,20],[58,33],[64,40],[74,46],[150,50]],orange);for(const s of[-1,1]){line(cx+s*30,y0+70,cx+s*27,y0+96,ora+1);line(cx+s*31,y0+71,cx+s*28,y0+92,ora+2)}rect(cx,y0+66,1,86,ora+1);for(let i=0;i<5;i++)rect(cx+3,y0+72+i*14,3,3,bois+4)});
    calque(()=>forme(cx,y0-8,[[0,4],[3,13],[8,21],[16,27],[32,30],[50,29],[62,24],[70,17]],(x,y,w)=>x<-w+3?ora+4:x>w-6?ora+2:ora+3));forme(cx,y0-4,[[0,5],[4,14],[12,22],[28,25],[46,24],[56,19],[62,12]],(x,y,w)=>abs(x)>w-1||y<2?ora+0:ora+1);forme(cx,y0+49,[[0,6],[4,12],[10,13],[12,9]],blanc+1)}
  VIS=1;portrait0(cx,y0,{...o,corps:0});VIS=0};
petit=function(cx,y,o={}){petit0(cx,y,o);const HD=[[0,5],[1,6],[3,8],[6,9],[14,9],[18,8]];for(let j=0;j<=18;j++)for(let i=-larg(HD,j);i<=larg(HD,j);i++){const x=cx+i,yy=y+j;if(x<0||yy<0||x>=W||yy>=H||CL&&(x<CL[0]||yy<CL[1]||x>=CL[2]||yy>=CL[3]))continue;const k=yy*W+x;if(C[k]-C[k]%6!==ora)V[k]=1}
  forme(cx,y-4,[[0,3],[2,8],[5,11],[10,13],[20,13],[25,10]],(x,j,w)=>{const jj=j-4;if(jj>=-1&&jj<=18&&abs(x)<=larg(HD,max(0,jj)))return-1;if(jj>18&&abs(x)<4)return blanc+1;return abs(x)===w||j===0?ora+0:x<-w+4?ora+4:x>w-4?ora+2:ora+3})};
const capuche=(cx,y)=>{calque(()=>forme(cx,y,[[0,4],[2,8],[5,11],[11,13],[19,12],[25,9]],orange));rect(cx,y+1,1,23,ora+1);rect(cx-8,y+24,17,1,ora+1)};
dos=function(cx,y,o={}){dos0(cx,y,o);capuche(cx,y-3+(o.penche||0)*15)};
nuque=function(cx,y){calque(()=>forme(cx,y,[[0,7],[1,12],[3,18],[7,24],[14,28],[26,29],[60,28]],(x,j,w)=>x<-w+3?ora+3:x>w-8?ora+1:ora+2));rect(cx,y+1,1,60,ora+1)};
