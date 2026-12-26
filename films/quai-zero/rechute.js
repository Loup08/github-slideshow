/* JOUR ZERO : edit de 24 s, calé sur 130 bpm. Un compteur de jours monte, puis retombe à zéro sur le drop. La dernière image ramène à la première. */
const BT=60/130,b_=n=>n*BT,LARGE0=3.45,passe=(f,a,b)=>(u,k)=>f(mix(a,b,k)),suit=(f,a,v=1)=>u=>f(a+u*v);DIT.length=0;window.SOL=104;window.TEL=136;
const TITRE=[{m:"J'AI",a:7.52,b:7.76},{m:'RECHUTÉ',a:7.77,b:8.68},{m:'HIER',a:8.69,b:9.1}]; // les mots du titre, quand ils sont chantés
/* [ début en temps, plan, jour affiché (null = rien) ] */
const SUITE=[
  [0,suit(large,LARGE0),1],[5,suit(wagon3,Z.quai+1.05),12],[9,(u,k)=>nuit(TK),31],[13,(u,k)=>telephone(TK,0),60],
  [16.2,passe(mains,T.main+.15,T.touche+.35),null],[18.75,passe(mains,T.saisit+.02,T.saisit+.75),null],[19.7,(u,k)=>chute(k),null],
  [21,suit(couloir3,Z.face+.6),0],[23,passe(duo,T.sourit+.4,T.sourit+1.3),0],[25,suit(course3,Z.course+2.1),0],[27,()=>double(TK),0],
  [29,passe(cabine3,Z.gueule+.9,Z.avale-.12),null],[33,()=>telephone(TK,1),0],[35,passe(visage4,29.7,31.1),0],[37,passe(wagon3,Z.n4+.35,Z.n4+1.9),0],
  [39,passe(autre,T.rouge-.25,T.rouge+.8),0],[41,suit(couloir3,Z.course2-1),0],[43,suit(course3,Z.course2+1.4),0],[45,suit(dedans,38),0],
  [48,passe(toi,T.claque-.12,T.claque+1),0],[51,passe(large,LARGE0-.93,LARGE0-.01),1]].map(([a,f,j],i,L)=>({a:b_(a),b:b_(L[i+1]?L[i+1][0]:53),f,j}));
function chiffre(s,y,z,c){const L=lettres(s),x=round(54-(L.length*6-1)*z/2);calque(()=>trace(L,x+1,y+1,z,rouge+1));calque(()=>trace(L,x,y,z,c))}
function chute(k){C.fill(n_);FX.fill(1);const n=round(60*(1-clamp(k*1.12))**2);chiffre('JOUR',52,4,blanc+5);chiffre(''+n,88,8,n?blanc+5:rouge+4);TXT=null;rendu(()=>0,0,0,k>.85?.5:0,floor(TK*24))}
function compteur(p,t){if(p.j===null)return;const u=t-p.a,vif=u<.09,tap=der(coups,t)<.07?1:0;const s='JOUR '+p.j,w=s.length*12-2+10,x=round(54-w/2),y=166+(vif?-3:0)-tap;rect(x,y,w,22,n_,1);for(const[a,b,c,d]of[[x+1,y+1,w-2,1],[x+1,y+20,w-2,1],[x+1,y+1,1,20],[x+w-2,y+1,1,20]])rect(a,b,c,d,p.j?blanc+4:rouge+3,1);trace(lettres(s),x+5,y+4,2,vif?blanc+5:p.j?blanc+5:rouge+4)}
let TXT=null,TK=0;const rendu1=rendu;rendu=function(lum,sx=0,sy=0,gl=0,f=0){if(TXT)TXT();const apres=TK>=b_(21)&&TK<b_(51),c=der(coups,TK),k=der(claps,TK),v=apres?(c<.045?3:c<.09?-2:c<.13?1:0):c<.05?1:0;rendu1(lum,sx+(apres&&k<.05?2:0),sy+v,max(gl*.6,k<.07?(apres?.4:.15):0),f)};
function edit(t){t=clamp(t,0,DK-.001);TK=t;window.PANNEAU=1;const p=SUITE.find(p=>t>=p.a&&t<p.b)||SUITE[SUITE.length-1],ti=t>=TITRE[0].a-.03&&t<b_(19.7);TXT=()=>{if(ti)textes(TITRE,t,8);compteur(p,t)};p.f(t-p.a,at(t,p.a,p.b-p.a))}
window.FILM={dur:DK,sons:[],beats:{},frame:edit,ready:Promise.resolve(),jpg:t=>{edit(t);return cv.toDataURL('image/jpeg',.96).split(',')[1]}};
