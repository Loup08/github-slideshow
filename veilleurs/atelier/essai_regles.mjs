// Joue 400 combats tout seul pour régler la difficulté : node essai_regles.mjs
import { Combat, CARTES, VAGUES } from '../js/regles.js';
for (const [nom, soin] of [['au hasard', false], ['appliqué', true]]) { let v = 0, T = 0, dernier = 0;
	for (let g = 0; g < 400; g++) { const c = new Combat(); c.vagueSuivante(); let fin = 0;
		while (!fin) { c.piocher(); if (c.main.length > 7) throw 'main';
			while (c.reste()) { let l = c.main; if (soin) { const mal = c.heros.some(h => h.pv > 0 && h.pv < h.pvmax * .5); l = [...c.main].sort((a, b) => n(b) - n(a)); function n(x) { return (CARTES[x.art].ultime ? 9 : 0) + x.niv * 2 + (x.art === 'rosee' ? (mal ? 5 : -3) : x.art === 'rempart' ? (mal ? 1 : -2) : 1); } } c.jouer(soin ? l[0].id : l[Math.floor(Math.random() * l.length)].id); }
			for (const x of c.choix) { if (!c.vivants('ennemis').length) break; const e = c.effet(x.carte, x.cible); if (!e) continue; if (e.soutien) e.soutien(); else for (let i = 0; i < e.n; i++) e.coup(); }
			c.finTour('ennemis'); if (!c.vivants('ennemis').length) { if (c.vague === VAGUES.length - 1) fin = 1; else c.vagueSuivante(); continue; }
			for (const i of c.intentions()) if (c.vivants('heros').length) { i.cibles = i.cibles.filter(a => a.pv > 0); if (!i.cibles.length) i.cibles = [c.vivants('heros')[0]]; c.riposte(i); } c.heros.forEach(h => h.garde = 0); if (!c.vivants('heros').length) fin = 2; }
		T += c.tour; if (fin === 1) { v++; dernier += c.vivants('heros').length; } }
	console.log(nom, 'victoires', (v / 4).toFixed(0) + '%', 'tours', (T / 400).toFixed(1), 'héros debout', (dernier / v).toFixed(1)); }
