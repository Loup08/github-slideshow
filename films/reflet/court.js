/* LE REFLET, version courte (20 s), qui boucle : la dernière image et la première sont le même rire. Rejoue des morceaux de film.js. */
const COUPE=[[17.95,19,1],[3.5,5.9,1],[10.3,12.15,1],[14.2,15.35,1],[17.1,18.9,1],[19,19.95,1],[21.75,23.65,1],[28.75,29.9,1],[30.9,32.1,1],[33.3,35.9,1.6],[38,39.9,1],[46.05,47.85,1],[59.5,61.4,1]]; // début, fin, vitesse
const DITC=[[3.55,5.9,['REGARDE BIEN','SON REFLET.']],[11.05,12.15,['IL EST','EN RETARD.']],[21.95,23.65,['LE MIROIR','EST VIDE.']],[38.1,39.9,['PERSONNE','NE T\'ENTEND.']],[46.1,47.85,['MAINTENANT,','C\'EST CHEZ LUI.']]];
DIT.length=0;DIT.push(...DITC);const DC=COUPE.reduce((s,[a,b,v])=>s+(b-a)/v,0),source=t=>{for(const[a,b,v]of COUPE){const d=(b-a)/v;if(t<d)return a+t*v;t-=d}return COUPE[COUPE.length-1][1]-.01};
const frameC=t=>frame(source(clamp(t,0,DC-.001)+1e-6));
window.FILM={dur:DC,sons:[],beats:{},frame:frameC,ready:Promise.resolve(),jpg:t=>{frameC(t);return cv.toDataURL('image/jpeg',.96).split(',')[1]}};
