// « Chacun sa proie » : chacun chasse un autre joueur caché dans la foule, et quelqu'un le chasse aussi.
// L'hôte (ou le joueur seul) tient les rôles et le score ; les autres reçoivent seulement ce qu'ils ont le droit de savoir.
import { TETES, COUL } from './foule.js';
const DAMES = ['colombine', 'chat'], RIVAUX = ['Basile', 'Rosalie', 'Octave'], PORTEE = 2.1, melange = l => { for (let i = l.length - 1; i > 0; i--) { const k = Math.random() * (i + 1) | 0; [l[i], l[k]] = [l[k], l[i]]; } return l; };
const ent = (v, a, b) => Number.isFinite(v) ? Math.min(b, Math.max(a, Math.round(v))) : a, txt = (s, n = 90) => String(s ?? '').slice(0, n), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) + Math.abs(a.h - b.h);
export const TOTAL = 5;

export class Proie {
  constructor(F, N, h) { Object.assign(this, { F, N, h, on: false, joueurs: [], vue: null, carnet: null, manche: 0, tE: 0, tP: 0, coups: [], bals: [], peur: 0, frappe: false }); }
  // ---------- qui est qui, sur le réseau ----------
  ref(g) { if (g === this.F.moi) return 100 + this.N.id; for (const [id, o] of this.F.autres) if (o === g) return 100 + id; return this.F.gens.indexOf(g); }
  qui(r) { return r >= 100 ? (r - 100 === this.N.id ? this.F.moi : this.F.autres.get(r - 100)) : this.F.gens[r]; }
  a(j, m) { if (j.g === this.F.moi) this.recu(m); else if (j.de) this.N.net?.dire(m, j.de); }
  tous(m) { this.N.net?.dire(m); this.recu(m); }
  // ---------- début ----------
  lancer() {
    const F = this.F, N = this.N; if (!N.maitre) return; for (const d of [...F.duos]) F.terminer(d); N.att = []; for (const g of F.gens) { g.absent = false; g.pilote = false; }
    const H = N.role === 'solo' ? [{ id: 0, nom: 'Toi', g: F.moi }] : [...N.gens.values()].filter(j => j.g === F.moi || j.vivant).map(j => ({ id: j.id, nom: j.nom, g: j.g, de: j.de, cle: j.cle }));
    const M = melange(F.gens.filter(g => g.marche)); this.joueurs = H; for (let i = 0; H.length < 4; i++) H.push({ id: 20 + i, nom: RIVAUX[i], g: M[i], ia: true });
    for (const j of H) Object.assign(j, { score: 0, n: 0, prises: 0, frappe: false, pris: false, revele: 0, dT: 0, danse: false, cible: null }); for (const j of H) this.costume(j);
    const C = melange([...H]); C.forEach((j, i) => { j.cible = C[(i + 1) % C.length]; this.indices(j); });
    Object.assign(this, { on: true, fini: false, manche: 0, nuitAv: 0, bals: [], tBal: 6, coups: [], tFin: 0 }); F.restes = []; this.h.horloge(51); this.tous({ t: 'regles' }); for (const j of H) this.noter(j); this.etat();
  }
  costume(j) { const g = j.g; this.F.tenue(g); g.absent = false; this.F.arriver(g); if (j.ia) this.F.reprendre(g); else if (g !== this.F.moi) { g.attend = performance.now() + 500; this.a(j, { t: 'renais', te: [TETES.indexOf(g.tete), COUL.indexOf(g.c)] }); } else this.recu({ t: 'renais' }); }
  /** quelqu'un arrive en cours de partie, ou revient après une coupure */
  arrive(p) { if (!this.on || this.joueurs.some(j => j.g === p.g)) return; let j = this.joueurs.find(j => j.cle && j.cle === p.cle); if (!j) { j = { cle: p.cle, score: 0, prises: 0, n: 0 }; this.joueurs.push(j); } Object.assign(j, { id: p.id, nom: p.nom, g: p.g, de: p.de, parti: false, frappe: true, pris: false, revele: 0, dT: 0, danse: false }); const r = this.joueurs.find(o => o.ia && !o.parti); if (r && this.joueurs.filter(o => !o.parti).length > 4) this.partir(r.g); this.assigner(j); this.costume(j); this.noter(j); for (const c of this.joueurs) if (c.cible === j) { c.n = 0; this.indices(c); this.noter(c); } this.etat(); }
  partir(g) { const j = this.joueurs.find(j => j.g === g); if (!j) return; j.parti = true; j.g.pilote = false; for (const c of this.joueurs) if (c.cible === j) { this.assigner(c); this.noter(c); } this.etat(); }
  assigner(j) { const av = j.cible, L = melange(this.joueurs.filter(o => o !== j && !o.parti)), nb = o => this.joueurs.filter(c => c !== j && c.cible === o).length + (o === av ? 9 : 0); j.cible = L.sort((a, b) => nb(a) - nb(b))[0] || null; j.n = 0; this.indices(j); }
  // ---------- carnet : ce que chacun sait de sa proie ----------
  indices(j) { const g = j.cible?.g; if (!g) return; const c = COUL.indexOf(g.c), t = TETES.indexOf(g.tete), da = DAMES.includes(g.tete), autres = melange(COUL.map((_, i) => i).filter(i => i !== c)); j.sait = { da, c4: melange([c, ...autres.slice(0, 3)]), c2: melange([c, autres[0]]), m2: melange([t, melange(TETES.map((_, i) => i).filter(i => i !== t && DAMES.includes(TETES[i]) === da))[0]]), t }; }
  lieu(g) { return g.duo?.e === 2 ? 'en train de danser' : g.z < -5.8 ? 'dans l’escalier' : g.z > 8.3 ? 'près des portes' : g.x < -5.3 ? 'près des fenêtres' : g.x > 5.3 ? 'près des miroirs' : 'autour de la piste'; }
  noter(j, dit) { if (j.ia || !j.cible) return; const s = j.sait, n = j.n; this.a(j, { t: 'carnet', nom: j.cible.nom, n, da: s.da ? 1 : 0, c: n >= (s.da ? 2 : 3) ? s.c2 : n >= 1 ? s.c4 : [], m: s.da ? (n >= 3 ? [s.t] : []) : n >= 2 ? s.m2 : [], l: n >= 4 ? this.lieu(j.cible.g) : '', dit: dit || '' }); }
  // ---------- la frappe ----------
  /** la personne visée : juste devant, à portée de griffes */
  viser(g) { let v = null, b = PORTEE; for (const o of this.F.tous()) { if (o === g || o.absent) continue; const dx = o.x - g.x, dz = o.z - g.z, q = Math.hypot(dx, dz); if (q >= b || Math.abs(o.h - g.h) > .8) continue; let a = (Math.atan2(dx, dz) - g.cap) % 6.2832; if (a > Math.PI) a -= 6.2832; if (a < -Math.PI) a += 6.2832; if (Math.abs(a) < 1.15 || q < 1) { v = o; b = q; } } return v; }
  tenter() { const v = this.vise; if (!v || this.frappe || this.F.moi.absent || this.h.nuit() !== 1) return; this.frappe = true; if (this.N.maitre) this.frapper(this.joueurs.find(j => j.g === this.F.moi), v); else { this.N.net.dire({ t: 'frappe', r: this.ref(v) }); this.ok = false; setTimeout(() => { if (!this.ok) this.frappe = false; }, 1300); } }
  frapper(j, v) {
    if (!this.on || !j || !v || this.h.nuit() !== 1 || j.frappe || j.pris || v === j.g || v.absent || dist(j.g, v) > PORTEE + 1.1) return; j.frappe = true; const p = this.joueurs.find(o => o.g === v && !o.parti); if (p?.pris) return; let prend = true, m;
    if (p && p === j.cible) { j.score += 2; j.prises++; j.neuf = true; m = `Tu as attrapé ${p.nom} ! Deux points.`; } else if (p && p.cible === j) { j.score++; m = `C’était ${p.nom}, qui te chassait ! Un point.`; } else { j.score = Math.max(0, j.score - 1); j.revele = 1; prend = !p; m = p ? `C’était ${p.nom}, mais pas ta proie. Tu perds un point.` : 'Ce n’était qu’un invité. Tu perds un point et on va te reconnaître.'; }
    if (p && prend) { p.pris = true; p.score = Math.max(0, p.score - 1); this.a(p, { t: 'pris', nom: j.nom }); } this.tous({ t: 'coup', a: this.ref(j.g), v: this.ref(v), p: prend ? 1 : 0 }); this.a(j, { t: 'bilan', m, ok: prend && p ? 1 : 0 }); this.etat();
  }
  // ---------- temps qui passe (hôte) ----------
  maj(dt) {
    this.animer(dt); if (!this.on || !this.N.maitre) return; const F = this.F, n = this.h.nuit();
    if (n !== this.nuitAv) { this.nuitAv = n; if (n === 1) this.tombee(); if (n === 2) this.aube(); }
    if (n !== 1 && !this.fini) { // une danse assez longue donne un indice, une fois par bal
      for (const j of this.joueurs) { if (j.parti || !j.g) continue; if (j.g.duo?.e === 2) { j.dT += dt; if (j.dT > 6.5 && !j.danse) { j.danse = true; j.n = Math.min(4, j.n + 1); this.noter(j, 'Ton partenaire te murmure un indice.'); } } else j.dT = 0; }
      if ((this.tBal -= dt) < 0) { this.tBal = 5 + Math.random() * 6; this.couple(); } for (const b of [...this.bals]) if ((b.t -= dt) < 0 || !F.duos.includes(b.d)) { this.bals.splice(this.bals.indexOf(b), 1); if (F.duos.includes(b.d)) F.terminer(b.d); }
    }
    if (n === 1) for (const j of this.joueurs) if (j.ia) this.rival(j, dt);
    if (this.fini && this.tFin > 0 && (this.tFin -= dt) <= 0) { this.on = false; for (const j of this.joueurs) j.revele = 0; this.etat(true); }
    if ((this.tP += dt) > .35) { this.tP = 0; for (const j of this.joueurs) { if (j.ia || j.parti) continue; let k = 0; if (n === 1 && !j.pris) for (const c of this.joueurs) if (c.cible === j && !c.frappe && !c.pris && !c.parti) k = Math.max(k, 1 - Math.max(0, dist(c.g, j.g) - 1.5) / 3.5); k = Math.round(k * 5) / 5; if (k !== j.peur) { j.peur = k; this.a(j, { t: 'peur', k }); } } }
    if ((this.tE += dt) > .5) { this.tE = 0; this.etat(); }
  }
  /** deux personnes de la foule vont danser : souvent un rival venu chercher son indice, parfois de simples invités */
  couple() { const F = this.F, libre = o => o.bot && !this.joueurs.some(j => j.g === o); if (F.duos.length > 3) return; const R = this.joueurs.filter(j => j.ia && !j.danse && !j.g.duo && !j.g.but && !j.g.absent), g = R.length && Math.random() < .6 ? R[Math.random() * R.length | 0].g : melange(F.gens.filter(o => o.marche && libre(o) && !o.duo && !o.but && !o.absent))[0]; if (!g) return; const r = F.chercher(g, libre); if (!r.p || F.commencer(g, r.p)) return; this.bals.push({ d: g.duo, t: 15 + Math.random() * 6 }); }
  tombee() { const F = this.F; this.manche++; for (const d of [...F.duos]) F.terminer(d); this.bals = []; this.N.att = []; for (const j of this.joueurs) { j.frappe = !!j.parti; j.pris = false; j.neuf = false; if (j.ia) { const p = [.2, .3, .45, .6, .75][j.n], c = j.cible?.g; let v = c; if (!c || Math.random() > p) v = melange([...F.tous()].filter(o => o !== j.g && !o.absent && o.h < .1 && dist(o, j.g) < 9 && DAMES.includes(o.tete) === !!j.sait?.da))[0] || c; j.plan = { v, t: 1.5 + Math.random() * 5 }; } } this.etat(); }
  rival(j, dt) { const p = j.plan, g = j.g; if (!p || j.frappe || j.pris || g.absent) { g.pilote = false; return; } if ((p.t -= dt) > 0) return; if (!p.v || p.v.absent || g.duo) { j.frappe = true; g.pilote = false; return; } g.pilote = true; const d = this.F.vers(g, p.v.x, p.v.z, dt, 1.75, p.v); if (d < 1.45 && Math.abs(p.v.h - g.h) < .8) { this.frapper(j, p.v); g.vx = g.vz = 0; g.pilote = false; } }
  aube() {
    const F = this.F; for (const g of F.gens) { g.pilote = false; if (g.absent && !this.joueurs.some(j => j.g === g)) { g.absent = false; g.x = g.x0; g.z = g.z0; g.vx = g.vz = 0; if (g.marche) F.reprendre(g); } }
    const P = this.joueurs.filter(j => j.pris); for (const j of P) this.costume(j); for (const j of this.joueurs) { if (j.parti) continue; j.danse = false; j.dT = 0; if (j.neuf) { this.assigner(j); this.noter(j, 'Une nouvelle proie t’attend.'); } else if (P.includes(j.cible)) { j.n = 0; this.indices(j); this.noter(j, 'Ta proie a changé de costume.'); } else { j.n = Math.min(4, j.n + 1); this.noter(j, 'Un nouvel indice dans ton carnet.'); } j.pris = false; }
    if (this.manche >= TOTAL) { this.fini = true; this.tFin = 3.5; } this.tR = 12; this.etat(); }
  etat(fin) {
    if (this.tR > 0) { this.tR -= .5; if (this.tR <= 0) for (const j of this.joueurs) j.revele = 0; } const F = this.F, L = this.joueurs.filter(j => !j.parti), n = this.h.nuit(); const abs = [...F.gens, ...F.autres.values(), F.moi].filter(g => g.absent).map(g => this.ref(g));
    this.tous({ t: 'pr', on: this.on ? 1 : 0, m: this.manche, r: n ? 0 : Math.round(this.h.reste()), s: L.map(j => [j.id, j.nom, j.score, j.prises]), rev: n === 1 ? [] : L.filter(j => j.revele).map(j => [this.ref(j.g), j.nom]), abs, cos: this.joueurs.filter(j => j.ia).map(j => [this.ref(j.g), TETES.indexOf(j.g.tete), COUL.indexOf(j.g.c)]), fin: fin ? 1 : 0 });
  }
  // ---------- ce que chacun voit ----------
  recu(d) {
    const F = this.F, m = F.moi;
    if (d.t === 'pr' && Array.isArray(d.s)) { this.vue = { on: !!d.on, m: ent(d.m, 0, 99), r: ent(d.r, 0, 999), s: d.s.slice(0, 12).map(s => [ent(s?.[0], 0, 99), txt(s?.[1], 14), ent(s?.[2], 0, 999), ent(s?.[3], 0, 99)]), rev: (Array.isArray(d.rev) ? d.rev : []).slice(0, 8).map(r => [ent(r?.[0], 0, 107), txt(r?.[1], 14)]) };
      if (!this.N.maitre) { this.on = !!d.on; const A = new Set((Array.isArray(d.abs) ? d.abs : []).map(r => this.qui(r))); for (const c of this.coups) A.add(this.qui(c.v)); for (const g of [...F.gens, ...F.autres.values()]) g.absent = A.has(g) && !this.coups.some(c => this.qui(c.v) === g && c.t < .55); for (const c of Array.isArray(d.cos) ? d.cos.slice(0, 4) : []) { const g = F.gens[ent(c?.[0], 0, 21)]; g.tete = TETES[ent(c[1], 0, 5)]; g.c = COUL[ent(c[2], 0, 9)]; } }
      if (d.fin) this.h.fin(this.vue); this.h.vue(); return; }
    if (d.t === 'regles') { this.carnet = null; this.frappe = false; this.coups = []; F.restes = []; this.on = true; return this.h.regles(); }
    if (d.t === 'carnet') { const L = (l, x) => (Array.isArray(l) ? l : []).slice(0, 4).map(v => ent(v, 0, x)); this.carnet = { nom: txt(d.nom, 14), n: ent(d.n, 0, 4), da: !!d.da, c: L(d.c, 9), m: L(d.m, 5), l: txt(d.l, 40) }; this.h.vue(); if (d.dit) this.h.indice(txt(d.dit)); return; }
    if (d.t === 'renais') { if (Array.isArray(d.te)) { m.tete = TETES[ent(d.te[0], 0, 5)]; m.c = COUL[ent(d.te[1], 0, 9)]; F.arriver(m); } m.absent = false; m.loup = 0; return this.h.renais(); }
    if (d.t === 'pris') { this.h.dire(`${txt(d.nom, 14)} t’a attrapé. Tu reviendras sous un nouveau masque.`, 6500); this.h.pris(); return; }
    if (d.t === 'bilan') { this.frappe = this.ok = true; this.h.dire(txt(d.m, 120), 5200); return; }
    if (d.t === 'peur') { this.peur = Math.min(1, Math.max(0, +d.k || 0)); return; }
    if (d.t === 'coup') { const c = { a: ent(d.a, 0, 107), v: ent(d.v, 0, 107), p: !!d.p, t: 0 }, g = this.qui(c.a), v = this.qui(c.v); if (!g || !v) return; this.coups.push(c); g.loup = 2.8; if (g === m || g.bot) g.cap = Math.atan2(v.x - g.x, v.z - g.z); this.h.coup(g, v); }
  }
  animer(dt) {
    const F = this.F; for (const g of F.tous()) if (g.loup > 0) g.loup = Math.max(0, g.loup - dt);
    for (const c of [...this.coups]) { const av = c.t; c.t += dt; if (av < .55 && c.t >= .55 && c.p) { const v = this.qui(c.v); if (v) { this.h.plumes(v.x, v.h + 1, v.z, 1); F.restes.push({ x: v.x, z: v.z, h: v.h, r: Math.random() * 6.28, c: v.c }); if (F.restes.length > 12) F.restes.shift(); v.absent = true; } } if (c.t > 2) this.coups.splice(this.coups.indexOf(c), 1); }
    const n = this.h.nuit(); if (n !== this.nV) { if (n === 1) this.frappe = false; if (n !== 1) this.peur = 0; if (n === 0) F.restes = []; this.nV = n; } this.vise = this.on && n === 1 && !this.frappe && !F.moi.absent ? this.viser(F.moi) : null;
  }
}
