// fausse salle : deux pages du même navigateur, 40 ms de trajet, un message sur cinquante perdu
(()=>{ const id=Math.random().toString(36).slice(2,10), C=new BroadcastChannel('salle'), RET=40; window.__perdu=0; window.__n=0; window.__o=0;
const salles={}; const env=(o)=>{ const t=JSON.stringify(o); window.__n++; window.__o+=t.length; setTimeout(()=>C.postMessage(JSON.parse(t)),RET+Math.random()*25); };
const faire=nom=>{ const pr={}, vus=new Map, L=[], PL=[]; let moi={}; const s={ name:nom, connected:()=>true, onConnection(){}, async leave(){ env({nom,de:id,bye:1}); delete salles[nom]; },
 async emit(topic,data){ const t=JSON.stringify(data); if(t.length>4096) { window.__gros=(window.__gros||0)+1; throw {code:'invalid_argument'}; } if(Math.random()<.02){window.__perdu++;return;} env({nom,de:id,topic,data}); },
 on(t,f){ L.push([t,f]); return ()=>{}; }, async presence(p){ moi={...moi,...p}; if(JSON.stringify(moi).length>4096){window.__gros=(window.__gros||0)+1;throw {code:'invalid_argument'};} env({nom,de:id,pres:moi}); }, peers:()=>[...vus.values()], onPeers(f){ PL.push(f); return ()=>{}; },
 recu(m){ if(m.bye) vus.delete(m.de); else if(m.pres) vus.set(m.de,{peer:m.de,presence:m.pres}); else for(const [t,f] of L) if(t===m.topic) f({peer:m.de,sameTab:false,isMe:true,topic:t,data:m.data}); if(m.pres||m.bye) for(const f of PL) f({peers:[...vus.values()]}); } }; return salles[nom]=s; };
C.onmessage=e=>salles[e.data.nom]?.recu(e.data);
window.claude={ use:async n=>n==='room'?{ join:async nom=>faire(nom) }:null }; })();
