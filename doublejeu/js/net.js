/* DOUBLE JEU — réseau pair-à-pair (PeerJS / WebRTC). L'hôte garde le code de la partie ouvert,
   le partenaire s'y connecte avec le code à 4 lettres. */
(function () {
  'use strict';
  const DJ = (window.DJ = window.DJ || {});
  const PFX = 'doublejeu-coop-v1-';
  const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

  function genCode() {
    let s = '';
    for (let i = 0; i < 4; i++) s += ABC[Math.floor(Math.random() * ABC.length)];
    return s;
  }
  function openPeer(id) {
    return new Promise((ok, ko) => {
      let done = false;
      const p = id ? new window.Peer(id, { debug: 0 }) : new window.Peer({ debug: 0 });
      p.on('open', () => { if (!done) { done = true; ok(p); } });
      p.on('error', (e) => { if (!done) { done = true; try { p.destroy(); } catch (_) {} ko(e); } });
      setTimeout(() => { if (!done) { done = true; try { p.destroy(); } catch (_) {} ko({ type: 'timeout' }); } }, 15000);
    });
  }

  const net = {
    peer: null, conn: null, code: '', isHost: false, connected: false,
    onmsg: () => {}, onstatus: () => {},
    async host() {
      this.close();
      this.isHost = true;
      let peer = null, code = '';
      for (let i = 0; i < 5 && !peer; i++) {
        code = genCode();
        try { peer = await openPeer(PFX + code); } catch (e) { if (e.type !== 'unavailable-id') throw e; }
      }
      if (!peer) throw { type: 'server-error' };
      this.peer = peer; this.code = code;
      peer.on('connection', (c) => {
        if (this.conn && this.conn.open) {
          c.on('open', () => { c.send({ t: 'full' }); setTimeout(() => c.close(), 400); });
          return;
        }
        this._bind(c);
      });
      peer.on('disconnected', () => { try { peer.reconnect(); } catch (_) {} });
      peer.on('error', (e) => console.warn('peer', e));
      return code;
    },
    async join(code) {
      this.close();
      this.isHost = false;
      code = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
      const peer = await openPeer(null);
      this.peer = peer; this.code = code;
      const c = peer.connect(PFX + code, { reliable: true, serialization: 'json' });
      return new Promise((ok, ko) => {
        let done = false;
        const fail = (e) => { if (!done) { done = true; ko(e); } };
        peer.on('error', (e) => fail(e));
        c.on('open', () => { if (!done) { done = true; ok(code); } });
        this._bind(c);
        setTimeout(() => fail({ type: 'timeout' }), 15000);
      });
    },
    _bind(c) {
      this.conn = c;
      c.on('open', () => { this.connected = true; this.onstatus('open'); });
      c.on('data', (d) => { try { this.onmsg(d); } catch (e) { console.error(e); } });
      c.on('close', () => { if (this.conn === c) { this.connected = false; this.conn = null; this.onstatus('close'); } });
      c.on('error', (e) => console.warn('conn', e));
    },
    send(m) {
      if (this.conn && this.conn.open) {
        try { this.conn.send(m); } catch (e) { console.warn(e); }
      }
    },
    close() {
      try { if (this.conn) this.conn.close(); } catch (_) {}
      try { if (this.peer) this.peer.destroy(); } catch (_) {}
      this.conn = null; this.peer = null; this.connected = false;
    },
  };
  DJ.net = net;
  DJ.netError = (e) => {
    const t = e && e.type;
    if (t === 'peer-unavailable') return "Aucune partie avec ce code. Vérifie les 4 lettres.";
    if (t === 'timeout') return "La connexion met trop de temps. Vérifie ton réseau et réessaie.";
    if (t === 'network' || t === 'server-error' || t === 'socket-error') return "Serveur de mise en relation injoignable. Réessaie dans un instant.";
    if (t === 'browser-incompatible') return "Ce navigateur ne gère pas le jeu en ligne (WebRTC).";
    return "Connexion impossible (" + (t || 'erreur') + ").";
  };
})();
