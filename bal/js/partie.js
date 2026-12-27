// La partie : seul, hôte ou invité. L'hôte fait vivre la foule, l'horloge et les danses ; dix fois par seconde il dit à tous où en est le bal.
// Chacun fait marcher son propre personnage chez lui ; le reste est montré avec un léger retard, assez pour rester fluide.
import { Reseau } from './reseau.js';
import { Invite, TETES, COUL } from './foule.js';
export const MAX = 8; const V = 2, PAS = .1, RETARD = 190;
const c2 = v => Math.round(v * 100), al = (a, b, t) => a + (b - a) * t, ang = (a, b, t) => { let d = (b - a) % 6.28318531; if (d > Math.PI) d -= 6.28318531; if (d < -Math.PI) d += 6.28318531; return a + d * t; };
const num = (v, a, b, d = 0) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d, ent = (v, a, b) => Math.round(num(v, a, b, a));
export const prenom = s => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 14) || 'Invité';

export class Partie {
  constructor(F, h) { Object.assign(this, { F, h, role: 'solo', id: 0, nom: 'Moi', gens: new Map(), ouvert: false, noms: true, att: [], tE: 0, vus: [], dec: null, invitation: 0, cle: Math.random().toString(36).slice(2) }); }
  get maitre() { return this.role !== 'invite'; }
  // ---------- salon ----------
  async creer(nom) { const r = new Reseau(); this.nom = prenom(nom); this.brancher(r); const code = await r.heberger(); this.role = 'hote'; this.net = r; this.code = code; this.gens.set(0, { id: 0, nom: this.nom, g: this.F.moi }); this.F.tenue(this.F.moi); this.liste(); return code; }
  async entrer(code, nom) { this.nom = prenom(nom); this.code = code; const r = new Reseau(); this.brancher(r); await r.rejoindre(code); this.net = r; this.role = 'invite'; const m = this.F.moi; await new Promise((ok, ko) => { this.repond = { ok, ko }; const t = setTimeout(() => ko({ type: 'trop' }), 9000); this.repond.fin = () => clearTimeout(t); r.dire({ t: 'salut', v: V, nom: this.nom, cle: this.cle, te: this.dedans ? [TETES.indexOf(m.tete), COUL.indexOf(m.c)] : null }); }).catch(e => { this.net = null; r.fermer(); throw e; }); this.lie = true; this.F.maitre = false; }
  brancher(r) { r.surMessage = (de, d) => r.hote ? this.recuHote(de, d) : this.recuInvite(d); r.surDepart = de => r.hote ? this.sorti(de) : this.lie && this.net === r && this.coupe(); }
  ouvrir() { this.ouvert = true; this.net.dire({ t: 'bal' }); }
  montrerNoms(b) { this.noms = b; this.liste(); }
  liste() { this.l = [...this.gens.values()].map(j => ({ id: j.id, nom: j.nom })); this.net?.dire({ t: 'liste', l: this.l, noms: this.noms }); this.h.liste(); }
  fermer() { this.net?.fermer(); }
  async coupe() { // réseau perdu côté invité : on retente avant d'abandonner
    if (this.fini) return; this.lie = false; this.net?.fermer(); this.h.coupe(true); for (let i = 0; i < 5 && !this.fini; i++) { await new Promise(r => setTimeout(r, 700 + i * 1500)); if (document.hidden) { i--; continue; } try { this.vus = []; this.dec = null; await this.entrer(this.code, this.nom); return this.h.coupe(false); } catch (e) { if (e?.clair) break; } } this.perdu('La connexion avec l’hôte est perdue.'); }
  perdu(m) { if (this.fini) return; this.fini = true; this.lie = false; this.net?.fermer(); this.h.perdu(m); }
  // ---------- hôte ----------
  recuHote(de, d) {
    let j = [...this.gens.values()].find(j => j.de === de);
    if (d.t === 'salut') { if (j) return; const non = m => { this.net.dire({ t: 'non', m }, de); setTimeout(() => this.net.partir(de), 600); }; if (d.v !== V) return non('Vous n’avez pas la même version du jeu. Rechargez la page tous les deux.'); const vieux = [...this.gens.values()].find(j => j.cle && j.cle === d.cle); if (vieux) { const k = vieux.de; this.sorti(k); this.net.partir(k); }
      if (this.gens.size >= MAX) return non('Le bal est complet : huit joueurs au maximum.'); let id = 1; while (this.gens.has(id)) id++; const g = new Invite('volto', COUL[0], 0, 9.3, Math.PI); if (Array.isArray(d.te)) { g.tete = TETES[ent(d.te[0], 0, 5)]; g.c = COUL[ent(d.te[1], 0, COUL.length - 1)]; } if (!Array.isArray(d.te) || !this.F.unique(g)) this.F.tenue(g);
      this.gens.set(id, { id, nom: prenom(d.nom), cle: String(d.cle).slice(0, 20), de, g, vivant: false }); this.net.dire({ t: 'oui', id, te: [TETES.indexOf(g.tete), COUL.indexOf(g.c)], bal: this.ouvert }, de); this.liste(); if (this.ouvert) this.h.dire(`${prenom(d.nom)} arrive au bal`); return; }
    if (!j) return; const g = j.g;
    if (d.t === 'adieu') { this.net.partir(de); return; }
    if (d.t === 'j' && Array.isArray(d.s) && d.s.every(Number.isFinite) && d.s.length >= 10) { const s = d.s, q = { x: num(s[0] / 100, -9, 9), z: num(s[1] / 100, -13, 13), h: num(s[2] / 100, 0, 3), cap: s[3] / 100, vx: num(s[4] / 100, -3, 3), vz: num(s[5] / 100, -3, 3), ly: num(s[6] / 100, -1, 1), t: performance.now() }; if (g.attend > q.t) return; g.cible = q; if (!this.jeu?.on) { g.tete = TETES[ent(s[7], 0, 5)]; g.c = COUL[ent(s[8], 0, COUL.length - 1)]; } if (g.ns !== undefined && s[9] !== g.nsR) g.saluer(); g.nsR = s[9]; if (!j.vivant) { j.vivant = true; Object.assign(g, { x: q.x, z: q.z, h: q.h, cap: q.cap, capP: q.cap }); this.F.autres.set(j.id, g); this.jeu?.arrive(j); } return; }
    if (d.t === 'frappe' && j.vivant) return this.jeu?.frapper(this.jeu.joueurs.find(q => q.g === g), this.jeu.qui(ent(d.r, 0, 107)));
    if (d.t === 'danse' && j.vivant) return this.inviter(g); if (d.t === 'accepte') return this.accord(g); if (d.t === 'stop' && g.duo) return this.F.terminer(g.duo);
  }
  sorti(de) { const j = [...this.gens.values()].find(j => j.de === de); if (!j) return; if (j.g.duo) this.F.terminer(j.g.duo); this.jeu?.partir(j.g); this.att = this.att.filter(a => a.a !== j.g && a.p !== j.g); this.gens.delete(j.id); this.F.autres.delete(j.id); this.liste(); this.h.dire(`${j.nom} est parti`); }
  a_dire(g, m) { if (g === this.F.moi) return this.h.dire(m); const j = [...this.gens.values()].find(j => j.g === g); if (j) this.net.dire({ t: 'mot', m }, j.de); }
  // ---------- danse : on tend la main, l'autre accepte (un joueur choisit, un bot dit oui au bout d'un instant) ----------
  danser() { if (this.maitre) this.inviter(this.F.moi); else this.net.dire({ t: 'danse' }); }
  arreter() { const d = this.F.moi.duo; if (!d) return; if (this.maitre) this.F.terminer(d); else this.net.dire({ t: 'stop' }); }
  accepter() { this.invitation = 0; if (this.maitre) this.accord(this.F.moi); else this.net.dire({ t: 'accepte' }); }
  inviter(a) { if (a.absent || this.att.some(q => q.a === a)) return; const r = this.h.nuit() ? { non: 'Pas de valse dans le noir. Attends le retour des bougies.' } : this.F.chercher(a, p => !this.att.some(q => q.p === p || q.a === p)); if (r.non) return this.a_dire(a, r.non); const bot = !this.F.estJoueur(r.p); this.att.push({ a, p: r.p, bot, t: 0, d: bot ? .5 + Math.random() * 1.3 : 9 }); this.a_dire(a, 'Tu tends la main à quelqu’un…'); if (!bot) { if (r.p === this.F.moi) this.invite(); else this.net.dire({ t: 'invite' }, [...this.gens.values()].find(j => j.g === r.p).de); } }
  invite() { this.invitation = 9; this.h.dire('On t’invite à danser. Tu acceptes ?'); }
  accord(p) { const q = this.att.find(q => q.p === p); if (!q) return; this.att.splice(this.att.indexOf(q), 1); this.lancer(q); }
  lancer({ a, p, bot }) { const d = Math.hypot(a.x - p.x, a.z - p.z); if (d > (bot ? 6 : 3)) { this.a_dire(a, bot ? 'Trop loin. Rapproche-toi pour danser.' : 'Rapprochez-vous pour danser.'); if (!bot) this.a_dire(p, 'Rapprochez-vous pour danser.'); return; } const m = this.F.commencer(a, p); if (m) this.a_dire(a, m); }
  attente(dt) { for (const q of [...this.att]) if ((q.t += dt) > q.d) { this.att.splice(this.att.indexOf(q), 1); if (q.bot) this.lancer(q); else this.a_dire(q.a, 'Pas de réponse.'); } }
  // ---------- invité ----------
  recuInvite(d) {
    if (d.t === 'oui') { this.id = ent(d.id, 1, 7); const m = this.F.moi; if (Array.isArray(d.te)) { m.tete = TETES[ent(d.te[0], 0, 5)]; m.c = COUL[ent(d.te[1], 0, COUL.length - 1)]; } this.repond?.fin(); this.repond?.ok(); if (d.bal) this.h.bal(); return; }
    if (d.t === 'non') { this.repond?.fin(); this.repond?.ko({ clair: String(d.m).slice(0, 120) }); return; }
    if (d.t === 'liste' && Array.isArray(d.l)) { this.l = d.l.slice(0, MAX).map(j => ({ id: ent(j?.id, 0, 7), nom: prenom(j?.nom) })); this.noms = !!d.noms; return this.h.liste(); }
    if (['pr', 'regles', 'carnet', 'renais', 'pris', 'bilan', 'peur', 'coup'].includes(d.t)) return this.jeu?.recu(d);
    if (d.t === 'bal') return this.h.bal(); if (d.t === 'adieu') return this.perdu('L’hôte a fermé le bal.'); if (d.t === 'mot') return this.h.dire(String(d.m).slice(0, 120)); if (d.t === 'invite') return this.invite(); if (d.t === 'ecl') return this.h.eclair(num(d.k, 0, 1));
    if (d.t === 'e' && Number.isFinite(d.h) && Array.isArray(d.g) && Array.isArray(d.j) && Array.isArray(d.d)) { const n = performance.now(), e = n - d.h; this.dec = this.dec === null || Math.abs(e - this.dec) > 3000 ? e : e < this.dec ? e : al(this.dec, e, .01); if (d.h > (this.vus.at(-1)?.h ?? -1e9)) this.vus.push(d); if (this.vus.length > 30) this.vus.shift(); this.recuA = n; }
  }
  /** remet le bal dans l'état où l'hôte l'a montré il y a un instant */
  rejouer() {
    const F = this.F, L = this.vus; if (!L.length) return; const T = performance.now() - this.dec - RETARD; let i = L.length - 1; while (i > 0 && L[i].h > T) i--; const a = L[i], b = L[i + 1] || a, D = Math.max(1, b.h - a.h), u = b === a ? 0 : num((T - a.h) / D, 0, 1), der = b, ref = r => r >= 100 ? (r - 100 === this.id ? F.moi : F.autres.get(r - 100)) : F.gens[r];
    F.phase = al(a.p, b.p, u); this.h.heure(num(al(a.m, b.m, u), 0, 60), ent(der.n, 0, 2)); const vus = new Set();
    const mettre = (g, A, B, k) => { g.x = al(A[1], B[1], u) / 100; g.z = al(A[2], B[2], u) / 100; g.cap = ang(A[k] / 100, B[k] / 100, u); const s = b === a ? 0 : 10 / D; g.vx = (B[1] - A[1]) * s; g.vz = (B[2] - A[2]) * s; if (Math.hypot(g.vx, g.vz) > 4) g.vx = g.vz = 0; };
    for (const B of b.g) { const g = F.gens[B?.[0]]; if (!g) continue; const A = a.g.find(q => q[0] === B[0]) || B; mettre(g, A, B, 3); g.net = true; vus.add(g); if (g.nsR !== B[4] && g.nsR !== undefined) g.saluer(); g.nsR = B[4]; } for (const g of F.gens) if (g.net && !vus.has(g)) { g.net = false; g.nsR = undefined; g.x = g.x0; g.z = g.z0; g.vx = g.vz = 0; }
    const la = new Set(); for (const B of b.j) { const id = ent(B?.[0], 0, 7); if (id === this.id) continue; la.add(id); const A = a.j.find(q => q[0] === id) || B; let g = F.autres.get(id); if (!g) { g = new Invite('volto', COUL[0], 0, 0, B[4] / 100); F.autres.set(id, g); } mettre(g, A, B, 4); g.h = al(A[3], B[3], u) / 100; g.ly = al(A[5], B[5], u) / 100; g.tete = TETES[ent(B[6], 0, 5)]; g.c = COUL[ent(B[7], 0, COUL.length - 1)]; if (g.nsR !== B[8] && g.nsR !== undefined) g.saluer(); g.nsR = B[8]; } for (const id of [...F.autres.keys()]) if (!la.has(id)) F.autres.delete(id);
    const ds = []; for (const B of b.d) { const x = ref(B[1]), y = ref(B[2]); if (!x || !y) continue; const A = a.d.find(q => q[0] === B[0] && q[3] === B[3]) || B; let d = F.duos.find(d => d.k === B[0]); if (!d) d = { k: B[0], e: -1 }; const e0 = d.e; Object.assign(d, { a: x, p: y, e: ent(B[3], 0, 2), t: al(A[4], B[4], u) / 100, i: B[8] }); if (d.e === 2) { d.c ||= F.costumes(d); d.c.a = B[7] / 100; d.c.x = al(A[5], B[5], u) / 100; d.c.z = al(A[6], B[6], u) / 100; } if (e0 !== d.e && d.e === 1) F.face(d); ds.push(d); }
    const mien = F.moi.duo; F.duos = ds; for (const g of F.tous()) g.duo = null; for (const d of ds) d.a.duo = d.p.duo = d; if (mien?.e === 2 && !F.moi.duo) F.ressortir(F.moi, mien);
  }
  // ---------- à chaque image ----------
  avant(dt) { if (this.invitation > 0) this.invitation = Math.max(0, this.invitation - dt); if (!this.maitre) return this.rejouer(); this.attente(dt); const n = performance.now(); for (const g of this.F.autres.values()) { const q = g.cible; if (!q || g.duo?.e === 2) continue; const a = Math.min(.25, (n - q.t) / 1000), k = 1 - Math.exp(-dt * 11); g.x = al(g.x, q.x + q.vx * a, k); g.z = al(g.z, q.z + q.vz * a, k); if (Math.hypot(g.x - q.x, g.z - q.z) > 3) { g.x = q.x; g.z = q.z; } g.h = al(g.h, q.h, k); g.cap = ang(g.cap, q.cap, k); g.ly = al(g.ly, q.ly, k); g.vx = q.vx; g.vz = q.vz; } }
  apres(dt) {
    if (this.role === 'solo' || !this.net || (this.tE += dt) < PAS) return; this.tE = Math.min(PAS, this.tE - PAS); const F = this.F, m = F.moi, te = g => [TETES.indexOf(g.tete), COUL.indexOf(g.c)];
    if (!this.maitre) return this.net.dire({ t: 'j', s: [c2(m.x), c2(m.z), c2(m.h), c2(m.cap), c2(m.vx), c2(m.vz), c2(m.ly), ...te(m), m.ns] });
    const J = [[0, m]]; for (const [id, g] of F.autres) J.push([id, g]); const ref = g => { const j = J.find(q => q[1] === g); return j ? 100 + j[0] : F.gens.indexOf(g); }, [min, nuit] = this.h.etat();
    this.net.dire({ t: 'e', h: Math.round(performance.now()), p: +F.phase.toFixed(3), m: +min.toFixed(3), n: nuit, g: F.gens.flatMap((g, i) => g.marche || g.but || g.duo ? [[i, c2(g.x), c2(g.z), c2(g.cap), g.ns]] : []), j: J.map(([id, g]) => [id, c2(g.x), c2(g.z), c2(g.h), c2(g.cap), c2(g.ly), ...te(g), g.ns]), d: F.duos.map(d => [d.k, ref(d.a), ref(d.p), d.e, c2(d.t), c2(d.c?.x || 0), c2(d.c?.z || 0), c2(d.c?.a || 0), d.i]) });
  }
  silence() { return this.role === 'invite' && this.recuA && performance.now() - this.recuA > 3500; }
}
