// sauvegarde : fausse base de compte, deux appareils
const {Sauvegarde}=await import('/niveau-zero/js/sauvegarde.js'); const R=[]; const K='niveau-zero-partie'; const boite={}; let ecrits=0;
const faux=(lent=0,panne=false)=>{ window.claude={use:async n=>{ await new Promise(r=>setTimeout(r,lent)); if(n==='user')return{id:async()=>'u1'}; return {doc:p=>({get:async()=>{ if(panne)throw Error('panne'); return {exists:p in boite,data:()=>Object.freeze({...boite[p]}),metadata:{fromCache:false}}},set:async v=>{ecrits++;boite[p]=JSON.parse(JSON.stringify(v));}})}; }}; };
const t=ms=>new Promise(r=>setTimeout(r,ms));
delete window.claude; localStorage.removeItem(K); let s=new Sauvegarde; R.push(['sans compte',await s.lire(100)]); s.ecrire({niv:3}); R.push(JSON.parse(localStorage.getItem(K)).niv===3);
localStorage.removeItem(K); faux(); s=new Sauvegarde; R.push(['compte vide',await s.lire(500)]); s.ecrire({niv:5},true); await t(30); R.push(['écrit',Object.values(boite)[0]?.niv,s.etat]);
localStorage.removeItem(K); s=new Sauvegarde; R.push(['autre appareil',(await s.lire(500))?.niv]);
localStorage.removeItem(K); faux(400); s=new Sauvegarde; let offre=null; s.surPlusRecente=v=>offre=v.niv; R.push(['lent, rien',await s.lire(60)]); s.ecrire({niv:0},true); await t(900); R.push(['compte intact',Object.values(boite)[0].niv,'offre',offre]); await t(50); s.accepter(); await t(50); R.push(['après refus',Object.values(boite)[0].niv]);
faux(0,true); s=new Sauvegarde; R.push(['panne',(await s.lire(300))?.niv,s.etat]); delete window.claude; localStorage.removeItem(K); R.push(ecrits); return R;
