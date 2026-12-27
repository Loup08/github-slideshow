/* Photo de profil de L'ŒIL : t=0 calme, t=1 en rechute, t=0.5 calme sans cigarette. Carré 1080 × 1080 dessiné en haut du canevas, pensé pour être coupé en rond. */
FILM.frame=t=>{const r=t>=1,nu=t===.5;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;plein(rr(0,0,1080,1920,0),r?rad(540,500,760,'#ff5a3a','#8a0f1e'):rad(540,500,760,'#ffb03a','#e2562a'));rayons(540,500,14,.11,r?'rgba(255,200,80,.16)':'rgba(255,240,170,.22)');
  lum(-.7,-.7,r?'rgba(255,190,120,.9)':'rgba(255,240,200,.85)','rgba(12,8,46,.42)');pl(520,1220,2.35,0,()=>corps(.4));
  pl(520,475,2.35,-.05,()=>tete(.4,{yeux:r?'rage':'mi',x:r?{}:{o:.5,b:.7},col:r?SANG:0,v:r?.95:.3,rx:r?0:.12,ry:.1,cligne:0,clope:nu?0:[40,142,-.34]}));if(!nu)fumee(925,690,.35,7,430,.55,'255,250,240')};
FILM.jpg=t=>{FILM.frame(t);return cv.toDataURL('image/jpeg',.97).split(',')[1]};
