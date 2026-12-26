/* Outils des animations originales (os.js, graal.js) : aplats, lampes, rotation, et le montage qui tape sur les basses. À charger après outils-clip.js. */
const BT=60/130,b_=n=>n*BT,F12=t=>floor(t*12)/12;let TK=0,TXT=null;DIT.length=0;
const fond=c=>{FX.fill(0);rect(0,0,W,H,c)},net=f=>{VIS=1;f();VIS=0},ovale=(cx,cy,rx,ry,c,e)=>{for(let y=-ceil(ry);y<=ry;y++)for(let x=-ceil(rx);x<=rx;x++)if(x*x/(rx*rx+.4)+y*y/(ry*ry+.4)<=1){const k=typeof c==='function'?c(x,y):c;if(k>=0)px(cx+x,cy+y,k,e)}};
const bat=(d=.1)=>der(coups,TK)<d?1:0,gribou=(x,y)=>h2(x,y,900);
function volute(x,y,t,n=10,h=70,a=6){for(let i=0;i<n;i++){const u=mod(t*.45+i/n,1),r=1+u*4;ovale(x+sin(u*7+i*.6+t*2)*a*u,y-u*h,r,r*.8,blanc+(u<.5?3:2))}}
const lampe=(cx,cy,r,c=2,b=-2)=>(x,y)=>{const d=hypot(x-cx,(y-cy)*.9);return d<r*.5?c:d<r?c-1:d<r*1.6?0:b};
function tourne(f,cx,cy,a){const S=[C,FX,V];C=new Uint8Array(N).fill(255);FX=new Uint8Array(N);V=new Uint8Array(N);f();const[c,e,v]=[C,FX,V];[C,FX,V]=S;const ca=cos(a),sa=sin(a);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const X=round(cx+(x-cx)*ca+(y-cy)*sa),Y=round(cy-(x-cx)*sa+(y-cy)*ca);if(X<0||Y<0||X>=W||Y>=H)continue;const i=Y*W+X;if(c[i]!==255){const j=y*W+x;C[j]=c[i];FX[j]=e[i];V[j]=v[i]}}}
/* suite : [[temps de départ, plan]…] ; drop, calme, fin en temps ; titre : les mots affichés, jusqu'à la seconde « jusque » */
function monte(suite,{drop,calme,fin,titre=[],jusque=0,y=6,bas=0}){const L=suite.map(([a,f],i)=>({a:b_(a),b:b_(suite[i+1]?suite[i+1][0]:fin),f})),cherche=t=>L.find(p=>t>=p.a&&t<p.b)||L[L.length-1],rendu1=rendu;
  rendu=function(lum,sx=0,sy=0,gl=0,f=0){if(TXT)TXT();const p=cherche(TK),ap=TK>=b_(drop)&&TK<b_(calme),c=der(coups,TK),k=der(claps,TK),v=ap?(c<.045?3:c<.09?-2:c<.13?1:0):0,co=TK-p.a<.07&&p.a>1?.5:0;rendu1(lum,sx+(ap&&k<.05?2:0),sy+v,max(gl,co,ap&&k<.07?.3:0),f)};
  const image=t=>{t=clamp(t,0,DK-.001);TK=t;const p=cherche(t);TXT=titre.length&&t>=titre[0].a-.03&&t<jusque?()=>textes(titre,t,y,{bas}):null;p.f(t,t-p.a,at(t,p.a,p.b-p.a))};
  window.FILM={dur:DK,sons:[],beats:{},frame:image,ready:Promise.resolve(),jpg:t=>{image(t);return cv.toDataURL('image/jpeg',.96).split(',')[1]}}}
