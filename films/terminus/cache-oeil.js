/* L'ŒIL caché dans la partie 3 : à la fin, un des passagers n'a qu'un seul œil, vert. À charger après partie-3.js. */
const ombre0=ombre;
ombre=function(x,y,s,t,o={}){if(!(t>T3.leve&&o.k===4&&!o.debout))return ombre0(x,y,s,t,o);ombre0(x,y,s,t,{...o,yeux:0});if(!o.yeux)return;
  const tour=o.tourne||0,cx=round(x+tour*(5*s+2)),cy=round(y-114*s+vac(t,o.k)*.8+abs(tour)*2),ferme=mod(t+.75,2.2)<.12,ouvre=at(t,T3.leve+1.3,.3),haut=mix(5,-2,ouvre);
  for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++){const d=hypot(i,j);if(d>6.4)continue;const X=cx+i,Y=cy+j,paup=ferme||j<haut-(i*i)*-.03,q=hypot(i+1,j-1);
    if(paup)px(X,Y,d>5.4?[20,34,24]:[52,84,54],.55);else px(X,Y,q<1.2?[6,8,6]:q<3.4?[96,176,70]:[222,212,176],1)}
  if(!ferme&&ouvre>=1)px(cx-2,cy,[255,250,225],1)};
