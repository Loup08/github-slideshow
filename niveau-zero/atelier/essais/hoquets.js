// ce qui fait sauter une image sur un vrai téléphone, mesuré sans lui : programmes compilés en plein jeu, textures et tampons envoyés d'un coup, cibles recréées
const {J,G,T,D,S,Du,Mg,Ev,Ul,POUVOIRS,U,A,X}=B, gl=B.rendu.r.getContext(), o={}; const V=globalThis.VOLET||'a';
Error.stackTraceLimit=60; let im={}, nom='', stock={}; const oct=(w,h,f,t)=>w*h*(t===gl.FLOAT?16:t===gl.HALF_FLOAT?8:4);
const note=(k,n)=>{ im[k]=(im[k]||0)+n; }; const ou=()=>(new Error).stack.split('\n').slice(3).map(l=>(l.match(/([\w$.]+) \(.*\/(\w[\w-]*\.js):(\d+)/)||l.match(/()\/(\w[\w-]*\.js):(\d+)/)||[]).slice(1).join(' ')).filter(s=>s&&!/three\.module/.test(s)).slice(0,4).join(' < ');
const env=(n,f)=>{ const v=gl[n].bind(gl), rien=/^draw/.test(n); gl[n]=(...a)=>{ f(a); if(!rien) return v(...a); }; }; // rien n'est dessiné pour de bon : on compte seulement, c'est cent fois plus rapide
const noms=()=>{ const s=new Set; for(const p of B.rendu.r.info.programs) s.add(p.id); return s; }; let progs=null;
const der=[]; env('shaderSource',a=>{ der.push(a[1]); if(der.length>2) der.shift(); }); globalThis.PROGS=[];
env('linkProgram',()=>{ note('prog',1); const s=der.map(q=>[...q.matchAll(/#define (?!varying|attribute|texture|gl_|PI|RECIP|EPS|saturate|white|HALF|TWO|INV|LOG|SHADER|HIGH|isOrth|NUM|num)([^\n]{2,40})/g)].map(m=>m[1]).slice(-7).join(',')+' … '+q.replace(/\s+/g,' ').slice(-260)); globalThis.PROGS.push(nom+' '+s.join(' ||| ')); (im.d||=[]).push('PROG '+ou()); });
env('texImage2D',a=>{ const n=a.length>6?a[3]*a[4]*4:(a[5]?.width||0)*(a[5]?.height||0)*4; note('tex',n); if(n>1e6)(im.d||=[]).push('TEX '+(n/1e6).toFixed(1)+' '+ou()); }); env('texStorage2D',a=>{ const n=a[3]*a[4]*4; note('cible',n); if(n>1e6)(im.d||=[]).push('STO '+(n/1e6).toFixed(1)+' '+ou()); });
env('texSubImage2D',a=>{ const n=a.length>7?a[4]*a[5]*4:(a[6]?.width||0)*(a[6]?.height||0)*4; note('tex',n); if(n>1e6)(im.d||=[]).push('SUB '+(n/1e6).toFixed(1)+' '+ou()); });
env('bufferData',a=>{ const n=typeof a[1]==='number'?a[1]:a[1]?.byteLength||0; note('tamp',n); if(n>1.5e6)(im.d||=[]).push('BUF '+(n/1e6).toFixed(1)+' '+ou()); }); env('bufferSubData',a=>{ const n=a[4]?a[4]*(a[2]?.BYTES_PER_ELEMENT||1):a[2]?.byteLength||0; note('tamp',n); });
env('drawElements',a=>{ note('app',1); note('tri',a[1]/3); }); env('drawElementsInstanced',a=>{ note('app',1); note('tri',a[1]/3*a[4]); }); env('drawArrays',a=>{ note('app',1); note('tri',a[2]/3); }); env('drawArraysInstanced',a=>{ note('app',1); note('tri',a[2]/3*a[3]); });
env('getError',()=>note('err',1)); env('readPixels',()=>note('lire',1));
B.rendu.q.ombre=.05; B.rendu.taille(64,64,1);
const med=(l,q)=>{ const s=[...l].sort((a,b)=>a-b); return s[Math.min(s.length-1,s.length*q|0)]||0; };
globalThis.mesure=async(n0,n,f)=>{ nom=n0; const l=[]; for(let i=0;i<n;i++){ im={}; const t0=performance.now(); f?.(i); B.simuler(1/30); im.js=performance.now()-t0; B.dessiner(); l.push(im); if(i%10===0) await new Promise(r=>setTimeout(r)); }
  const r={}; for(const k of ['js','tex','tamp','app','tri']) r[k]=[.5,.95,1].map(q=>{ const v=med(l.map(e=>e[k]||0),q); return k==='tex'||k==='tamp'||k==='tri'?+(v/1e6).toFixed(2):+v.toFixed(1); }).join('/'); r.prog=l.reduce((a,e)=>a+(e.prog||0),0); r.cible=+(l.reduce((a,e)=>a+(e.cible||0),0)/1e6).toFixed(1); r.lire=l.reduce((a,e)=>a+(e.lire||0),0);
  const c=new Map; l.forEach((e,i)=>e.d?.forEach(s=>{ const q=c.get(s)||[0,i]; q[0]++; c.set(s,q); })); r.d=[...c].sort((a,b)=>b[1][0]-a[1][0]).slice(0,14).map(([s,[n,i]])=>n+'× @'+i+' '+s); o[n0]=r; };
B.commencer(false,true); J.niv=999; J.toutes=true; J.calme=true; B.n(2); J.p.set(-60,T.hauteur(-60,114)+.05,114); pas(1); await mesure('chauffe',20);
