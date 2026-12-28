// Les règles du combat, sans aucune image : cartes, fusions, dégâts, ennemis.
export const HEROS = {
	chevalier: { nom: 'Brann', pv: 1500, att: 118, coul: '#ffb43a', cartes: ['taille', 'rempart'], ultime: 'jugement' },
	mage: { nom: 'Isaure', pv: 1050, att: 132, coul: '#3fc4ff', cartes: ['deferlante', 'rosee'], ultime: 'lame' },
	rodeuse: { nom: 'Vesna', pv: 1200, att: 126, coul: '#ff5f8f', cartes: ['entaille', 'danse'], ultime: 'petales' },
};
// f : force par niveau d'étoile, en part de l'attaque du héros
export const CARTES = {
	taille: { nom: "Taille d'aube", f: [1.5, 2.4, 3.8], cible: 'un', txt: 'Frappe un ennemi.' },
	rempart: { nom: 'Rempart', f: [.30, .45, .65], cible: 'allies', txt: 'Protège toute la garde.' },
	deferlante: { nom: 'Déferlante', f: [.8, 1.25, 2.0], cible: 'tous', txt: 'Touche tous les ennemis.' },
	rosee: { nom: 'Rosée', f: [1.5, 2.3, 3.4], cible: 'allies', txt: 'Soigne toute la garde.' },
	entaille: { nom: 'Double entaille', f: [1.6, 2.5, 4.0], cible: 'un', coups: 2, txt: 'Deux coups rapides.' },
	danse: { nom: 'Danse des lames', f: [1.2, 1.9, 3.0], cible: 'un', saigne: .4, txt: 'Fait saigner sa cible.' },
	jugement: { nom: 'Jugement du phare', f: [6.2], cible: 'un', ultime: true, txt: 'La lumière du phare tombe.' },
	lame: { nom: 'Lame de fond', f: [3.6], cible: 'tous', ultime: true, txt: 'La mer emporte tout.' },
	petales: { nom: 'Mille pétales', f: [6.0], cible: 'un', coups: 6, ultime: true, txt: 'Un tourbillon de lames.' },
};
export const ENNEMIS = {
	sbire: { nom: 'Noyé', pv: 390, att: 235, geste: 'taille' }, larron: { nom: 'Pilleur', pv: 360, att: 265, geste: 'tir' },
	sorcier: { nom: 'Sorcière des sels', pv: 560, att: 240, geste: 'sort' }, guerrier: { nom: 'Le Capitaine', pv: 1900, att: 400, geste: 'hache', chef: true, taille: 1.2 },
};
export const VAGUES = [['sbire', 'larron', 'sbire'], ['sorcier', 'guerrier', 'larron']];
export const MAIN = 7, ACTIONS = 3, JAUGE = 5;

export class Combat {
	constructor(alea = Math.random) {
		this.alea = alea; this.tour = 0; this.vague = -1; this.main = []; this.choix = []; this.id = 0;
		this.heros = Object.entries(HEROS).map(([type, h]) => ({ camp: 'heros', type, ...h, pvmax: h.pv, jauge: 0, garde: 0, saigne: 0 })); this.ennemis = [];
	}
	vagueSuivante() { this.vague++; this.ennemis = VAGUES[this.vague].map(type => ({ camp: 'ennemis', type, ...ENNEMIS[type], pvmax: ENNEMIS[type].pv, garde: 0, saigne: 0, rage: 0 })); this.cible = this.ennemis.findIndex(e => !e.chef); return this.ennemis; }
	vivants(camp) { return this[camp].filter(p => p.pv > 0); }
	heros_(type) { return this.heros.find(h => h.type === type); }
	carte(hero, art, niv = 0) { return { id: ++this.id, hero, art, niv }; }
	piocher() { // complète la main ; un ultime prêt arrive en premier
		this.tour++; this.choix = []; this.main = this.main.filter(c => this.heros_(c.hero).pv > 0); const neuves = [];
		for (const h of this.vivants('heros')) if (h.jauge >= JAUGE && !this.main.some(c => c.art === h.ultime)) { const c = this.carte(h.type, h.ultime); this.main.unshift(c); neuves.push(c); }
		while (this.main.length < MAIN) { const v = this.vivants('heros'), h = v[Math.floor(this.alea() * v.length)], c = this.carte(h.type, h.cartes[Math.floor(this.alea() * 2)]); this.main.push(c); neuves.push(c); }
		const f = this.fusionner(false); this.depart = this.photo(); return { neuves, fusions: f };
	}
	photo() { return { main: this.main.map(c => ({ ...c })), jauges: this.heros.map(h => h.jauge) }; }
	charge(hero, n = 1) { const h = this.heros_(hero); h.jauge = Math.min(JAUGE, h.jauge + n); }
	fusionner(gain = true) { // deux cartes identiques voisines n'en font qu'une, plus forte
		const faites = [];
		for (let i = 0; i < this.main.length - 1; i++) { const a = this.main[i], b = this.main[i + 1]; if (a.hero === b.hero && a.art === b.art && a.niv === b.niv && a.niv < 2 && !CARTES[a.art].ultime) { a.niv++; this.main.splice(i + 1, 1); if (gain) this.charge(a.hero); faites.push({ garde: a.id, perdue: b.id }); i = -1; } }
		return faites;
	}
	reste() { return this.main.length ? ACTIONS - this.choix.length : 0; } // une main vidée par les fusions termine le tour
	jouer(id) { const i = this.main.findIndex(c => c.id === id); if (i < 0 || !this.reste()) return null; const [c] = this.main.splice(i, 1); this.choix.push({ carte: c, cible: this.cible }); if (CARTES[c.art].ultime) this.heros_(c.hero).jauge = 0; else this.charge(c.hero); return this.fusionner(); }
	deplacer(id, vers) { const i = this.main.findIndex(c => c.id === id); if (i < 0 || i === vers || !this.reste()) return null; const [c] = this.main.splice(i, 1); this.main.splice(vers, 0, c); this.choix.push({ deplace: c }); this.charge(c.hero); return this.fusionner(); }
	annuler() { this.main = this.depart.main.map(c => ({ ...c })); this.heros.forEach((h, i) => h.jauge = this.depart.jauges[i]); this.choix = []; }
	viser(i) { const e = this.ennemis[i ?? this.cible]; if (!e || e.pv <= 0) this.cible = this.ennemis.findIndex(x => x.pv > 0); else if (i != null) this.cible = i; return this.ennemis[this.cible]; }
	infliger(de, a, brut) { const crit = this.alea() < .18, q = Math.round(brut * (crit ? 1.5 : 1) * (.94 + this.alea() * .12) * (1 - a.garde)); a.pv = Math.max(0, a.pv - q); return { a, q, crit, mort: a.pv <= 0 }; }
	// Prépare les effets d'une carte : la mise en scène appelle ensuite chaque coup au bon moment.
	effet(c, cible) {
		const k = CARTES[c.art], h = this.heros_(c.hero), f = k.f[c.niv]; if (h.pv <= 0) return null;
		if (c.art === 'rempart') return { h, k, soutien: () => this.vivants('heros').map(a => (a.garde = f, { a, garde: f })) };
		if (c.art === 'rosee') return { h, k, soutien: () => this.vivants('heros').map(a => { const q = Math.min(a.pvmax - a.pv, Math.round(h.att * f)); a.pv += q; a.saigne = 0; return { a, soin: q }; }) };
		const cibles = k.cible === 'tous' ? this.vivants('ennemis') : [this.viser(this.ennemis[cible]?.pv > 0 ? cible : undefined)], n = k.coups ?? 1;
		return { h, k, cibles, n, coup: () => cibles.filter(a => a.pv > 0).map(a => { const r = this.infliger(h, a, h.att * f / n); if (k.saigne && !r.mort) a.saigne = Math.round(h.att * f * k.saigne / 2); return r; }) };
	}
	intentions() { return this.vivants('ennemis').map(e => { e.rage++; const v = this.vivants('heros'), fort = e.chef && e.rage % 3 === 0; return { e, fort, cibles: fort || e.geste === 'sort' ? v : [v[Math.floor(this.alea() * v.length)]] }; }); }
	riposte(i) { return i.cibles.filter(a => a.pv > 0).map(a => this.infliger(i.e, a, i.e.att * (i.fort ? 1.5 : i.cibles.length > 1 ? .55 : 1))); }
	finTour(camp) { const r = []; for (const p of this.vivants(camp)) if (p.saigne) { p.pv = Math.max(0, p.pv - p.saigne); r.push({ a: p, q: p.saigne, mort: p.pv <= 0 }); p.saigne = 0; } return r; }
}
