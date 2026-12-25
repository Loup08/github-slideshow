const o={}; B.commencer(false,true); B.J.niv=200; pas(.3); const J=B.J,G=B.G; J.calme=true; J.p.set(-4,B.T.hauteur(-4,170)+.3,170); const c=B.cam;
const e=G.naitre('demon',-4,B.T.hauteur(-4,146),146,{cap:0,ne:2}); e.s.pause=9; pas(.4); const vue=async n=>{ const p=e.p; c.position.set(p.x+3,p.y+4,p.z+10); c.lookAt(p.x,p.y+3.5,p.z); c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert(); G.dessinerEtres(c,.001); B.rendu.neuf=true; B.dessiner(); B.dessiner(); await cap(n); }; J.film=1;
for(const s of [.3,.6,.8]){ e.sang=s; e.coup=0; await vue('g5_'+s*10); } return e.t0;
