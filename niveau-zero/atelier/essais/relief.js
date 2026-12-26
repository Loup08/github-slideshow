// hauteurs, arbres et maisons autour d'un point. VOLET x,z,demi,pas
const {T,J,MONDE}=B,[X,Z,R,P]=VOLET.split(',').map(Number),o=[]; for(let z=Z-R;z<=Z+R;z+=P){ let l=''; for(let x=X-R;x<=X+R;x+=P) l+=String(Math.round(T.hauteur(x,z))).padStart(4); o.push(l+'  z'+z); }
return {g:'\n'+o.join('\n'),arb:MONDE.arbres.filter(a=>Math.abs(a[1]-X)<R&&Math.abs(a[3]-Z)<R).length,bat:MONDE.batis.filter(a=>Math.abs(a[1]-X)<R&&Math.abs(a[3]-Z)<R).map(a=>a.slice(0,4).join(' ')),dep:[J.p.x,J.p.z],vil:MONDE.villages.map(v=>[v.nom,v.x,v.z,v.y]),nat:MONDE.natures.length};
