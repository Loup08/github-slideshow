/* L'ŒIL caché dans la version courte : pendant « LE MIROIR EST VIDE », il regarde par la porte, dans le miroir. À charger après sale.js. */
let TM=0;const large0=large,glace0=glace;large=function(t){TM=t;large0(t)};
glace=function(v){glace0(v);const a=22.35,b=23.45;if(TM<a||TM>b)return;
  const u=min(floor((TM-a)*12)/3,floor((b-TM)*12)/3,1),x=MX+37,y=MY+9;rect(x+1,y,9,MH-9,n_);rect(x+9,y,1,MH-9,bois+2);
  const cx=round(mix(x+15,x+5,u)),cy=y+15,cl=TM>22.95&&TM<23.05,SL=CL;CL=[x+1,y,x+9,MY+MH];
  forme(cx,cy+5,[[0,4],[2,6],[40,7]],(i,j,w)=>i<-w+2?vert+2:vert+1);
  for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){if(hypot(i,j)>5.4)continue;const p=cl||j<-1;px(cx+i,cy+j,p?vert+(j===-2||cl&&j===1?1:3):abs(i+1)<=1&&abs(j-1)<=1?(i===-1&&j===1?n_:vert+4):blanc+5,p?0:1)}CL=SL};
