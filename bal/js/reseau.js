// Liaison entre appareils (PeerJS / WebRTC). L'hôte garde le code ouvert, les autres se connectent à lui ; tout passe par lui.
// Le serveur public de PeerJS ne sert qu'à se trouver. Rien de ce qui arrive n'est cru sur parole : voir partie.js.
const PFX = 'bal-des-masques-v1-', ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ', MUET = 12000;
export const nettoyer = c => String(c || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
export const dansClaude = () => !!globalThis.claude?.use;      // la page de Claude interdit les liaisons directes
export const possible = () => !dansClaude() && !!globalThis.RTCPeerConnection;
const ERR = { 'peer-unavailable': 'Aucun bal avec ce code. Vérifie les quatre lettres.', trop: 'La connexion met trop de temps. Vérifie ton réseau, ou passe du wifi à la 4G.', 'browser-incompatible': 'Ce navigateur ne sait pas jouer en ligne.', network: 'Pas de réseau. Réessaie dans un instant.' };
export const clair = e => e?.clair || ERR[e?.type] || 'La connexion n’a pas marché. Réessaie dans un instant.';
let lib; const charger = () => lib ||= new Promise((ok, ko) => { if (globalThis.Peer) return ok(); const s = document.createElement('script'); s.src = 'lib/peerjs.min.js'; s.onload = ok; s.onerror = () => { lib = null; ko({ type: 'network' }); }; document.head.append(s); });
const ouvrir = id => new Promise((ok, ko) => { const o = globalThis.BAL_SERVEUR || {}, p = id ? new Peer(id, o) : new Peer(o), t = setTimeout(() => { p.destroy(); ko({ type: 'trop' }); }, 14000); p.on('open', () => { clearTimeout(t); ok(p); }); p.on('error', e => { clearTimeout(t); ko(e); }); });

export class Reseau {
  constructor() { this.liens = new Map(); this.vu = new Map(); this.surMessage = this.surDepart = () => {}; this.n = 0; }
  async heberger() {
    await charger(); this.hote = true; for (let i = 0; ; i++) { const c = Array.from({ length: 4 }, () => ABC[Math.random() * ABC.length | 0]).join(''); try { this.peer = await ouvrir(PFX + c); this.code = c; break; } catch (e) { if (e.type !== 'unavailable-id' || i > 5) throw e; } }
    this.peer.on('connection', c => c.on('open', () => this.brancher(c, 'c' + ++this.n))); this.garder(); return this.code;
  }
  async rejoindre(code) {
    await charger(); this.hote = false; this.code = code; this.peer = await ouvrir(null);
    await new Promise((ok, ko) => { const c = this.peer.connect(PFX + code, { reliable: true, serialization: 'json' }), t = setTimeout(() => { this.peer.destroy(); ko({ type: 'trop' }); }, 16000); this.peer.on('error', e => { clearTimeout(t); this.peer.destroy(); ko(e); }); c.on('open', () => { clearTimeout(t); this.brancher(c, 'hote'); ok(); }); }); this.garder();
  }
  garder() { // le serveur de rencontre peut couper : sans lui, la partie continue mais personne d'autre n'entre
    this.peer.on('disconnected', () => { if (!this.fini && !this.peer.destroyed) setTimeout(() => { try { this.peer.reconnect(); } catch {} }, 1500); });
    this.b = setInterval(() => { this.dire({ t: 'pouls' }); const n = Date.now(), pause = n - (this.der || n) > 4000; this.der = n; for (const [id, t] of [...this.vu]) if (pause) this.vu.set(id, n); else if (n - t > MUET) this.partir(id); }, 1500);
  }
  brancher(c, id) { this.liens.set(id, c); this.vu.set(id, Date.now()); c.on('data', d => { if (this.liens.get(id) !== c || !d || typeof d !== 'object') return; this.vu.set(id, Date.now()); if (d.t === 'pouls') return; try { this.surMessage(id, d); } catch (e) { console.error(e); } }); c.on('close', () => this.partir(id)); c.on('error', () => this.partir(id)); }
  partir(id) { const c = this.liens.get(id); if (!c) return; this.liens.delete(id); this.vu.delete(id); try { c.close(); } catch {} if (!this.fini) this.surDepart(id); }
  dire(d, id) { for (const [k, c] of this.liens) if ((id === undefined || k === id) && c.open && !(d.t === 'e' && c.dataChannel?.bufferedAmount > 40000)) try { c.send(d); } catch (e) { console.warn('envoi', e); } }
  fermer() { if (this.fini) return; this.dire({ t: 'adieu' }); this.fini = true; clearInterval(this.b); setTimeout(() => this.peer?.destroy(), 300); }
}
