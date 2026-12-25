// Jouer à deux hors de Claude : une liaison directe entre les deux appareils (PeerJS), qui se présente comme une salle de Claude.
// Le serveur public de PeerJS ne sert qu'à se trouver avec le code ; la partie passe ensuite d'un appareil à l'autre.
const PREFIXE = 'niveau-zero-v2-', dire = t => Object.assign(Error(t), { clair: true });
let lib = null; const charger = () => lib ||= new Promise((ok, ko) => { if (globalThis.Peer) return ok(); const s = document.createElement('script'); s.src = 'lib/peerjs.min.js'; s.onload = ok; s.onerror = () => { lib = null; ko(dire('Pas de réseau. Réessaie dans un instant.')); }; document.head.append(s); });
const clair = e => dire({ 'peer-unavailable': 'Aucune partie avec ce code. Vérifie les quatre lettres.', 'unavailable-id': 'Ce code est déjà pris. Réessaie.', 'browser-incompatible': 'Ce navigateur ne sait pas jouer à deux.', trop: 'La connexion met trop de temps. Vérifiez vos réseaux et réessayez.' }[e?.type] || 'La connexion n’a pas marché. Réessaie dans un instant.');
const attendre = (f, ms) => new Promise((ok, ko) => { const t = setTimeout(() => ko({ type: 'trop' }), ms); f(v => { clearTimeout(t); ok(v); }, e => { clearTimeout(t); ko(e); }); });
export async function entrer(code, hote) {
  await charger(); const nom = PREFIXE + code.toLowerCase(), peer = hote ? new globalThis.Peer(nom) : new globalThis.Peer(); let lien = null, finie = false; const autre = { peer: 'autre', presence: null }, ecoute = [], pairs = []; let moi = {};
  const dehors = () => { for (const f of pairs) f({ peers: salle.peers() }); };
  const brancher = c => { lien = c; c.on('data', d => { if (c !== lien || !d || typeof d !== 'object') return; if (d.p) { autre.presence = d.p; dehors(); } else for (const [t, f] of ecoute) if (t === d.t) f({ peer: 'autre', sameTab: false, data: d.d }); }); const fin = () => { if (c !== lien) return; lien = null; autre.presence = null; if (!finie) dehors(); }; c.on('close', fin); c.on('error', fin); };
  const envoyer = m => { if (lien?.open) try { lien.send(m); } catch (e) { console.warn('envoi', e); } };
  const salle = { connected: () => !finie && !peer.destroyed && (hote || !!lien), peers: () => lien?.open ? [autre] : [], async emit(t, d) { envoyer({ t, d }); }, on(t, f) { ecoute.push([t, f]); }, onPeers(f) { pairs.push(f); }, async presence(p) { moi = { ...moi, ...p }; envoyer({ p: moi }); }, async leave() { finie = true; setTimeout(() => peer.destroy(), 250); } };
  try { await attendre((ok, ko) => { peer.on('open', ok); peer.on('error', ko); }, 15000);
    peer.on('disconnected', () => { if (!finie && !peer.destroyed) try { peer.reconnect(); } catch {} });
    if (hote) peer.on('connection', c => c.on('open', () => { if (lien?.open) return c.close(); brancher(c); dehors(); })); // un seul adversaire : la porte se ferme derrière lui
    else { const c = peer.connect(nom, { reliable: true, serialization: 'json' }); brancher(c); await attendre((ok, ko) => { c.on('open', ok); peer.on('error', ko); }, 15000); }
  } catch (e) { finie = true; peer.destroy(); throw e.clair ? e : clair(e); }
  return salle; }
