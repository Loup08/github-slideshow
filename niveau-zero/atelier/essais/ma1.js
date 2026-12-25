const {J,G,F}=B, R={ok:0,n:0,rate:[]}; document.getElementById('jouer').click(); pas(1); F.attente=1e9; J.niv=20; J.inv=1e9; J.calme=true; const D=await import('/niveau-zero/js/decor.js'), Mu=await import('/niveau-zero/js/murs.js'); R.arbres=D.arbres.length;
const L=D.batis.filter(b=>Mu.CREUX[b.t]); const C=[[262,132],[469,424],[470,440],[-90,-470]]; const pris=L.filter((b,i)=>C.some(c=>Math.hypot(b.x-c[0],b.z-c[1])<30)||i%6===4); for(const b of pris){ const c=Math.cos(b.ry),s=Math.sin(b.ry),W=(x,z)=>[b.x+(c*x+s*z)*b.s,b.z+(-s*x+c*z)*b.s]; const so={maison:6,auberge:7,tourelle:5.5,pagode:13.5,temple:13.9}[b.t]; const [X,Z]=W(0,so+5.6); J.p.set(X,B.T.hauteur(X,Z)+.4,Z); J.v.set(0,0,0); J.vol=false; J.cam.l=b.ry+Math.PI; J.cam.t=.18; pas(.5); let k=0; for(;k<130&&!J.dedans;k++){ J.mz=1; J.mx=0; pas(1/30); } J.mz=0; R.n++; if(J.dedans===b) R.ok++; else R.rate.push([b.t,b.x|0,b.z|0]); }
if(4===0){ // démolir une maison creuse en étant dedans, puis bâtir
 const b=L.find(b=>b.t==='maison'); J.p.set(b.x,b.y+Mu.CREUX.maison.y*b.s+.3,b.z); pas(.6); R.dedans=J.dedans===b; const n=D.batis.length; G.degats(b.x,b.y+2,b.z,6,{f:9999,camp:0,force:20}); pas(1.5); R.demolie=[n-D.batis.length,!!J.dedans]; await photo('demol'); 
 J.niv=200; pas(.2); const id=B.POUVOIRS.findIndex(p=>p.nom==='Hameau'); const n2=D.batis.length; J.p.set(-60,B.T.hauteur(-60,112)+.2,112); J.cam.p.copy(J.p); pas(.5); B.caster?.(id); pas(6); R.batis=D.batis.length-n2; await photo('hameau'); }
else { // le lit d'une maison
 const b=L.find(b=>b.t==='maison'); R.ob=(Mu.CREUX.maison.objets||[]).length; }
return R;
