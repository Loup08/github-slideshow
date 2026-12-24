/* BAGARRE GÉNÉRALE — le bot. Tourne seulement chez l'hôte, ses ordres passent par le même canal que les joueurs. */
import { CARTES } from './cartes.js'; import { D, camp, posable, pouvoirPret, PONT, HZ } from './sim.js';
const bat = (e) => D(e).t === 'bat';
export function creerBot(ij, niv = 2) {
  let att = 40 + Math.random() * 40, couloir = Math.random() < .5 ? -1 : 1, seuil = 7;
  const lent = [0, 60, 32, 16][niv] || 30, bruit = [0, 1.6, .7, .3][niv];
  return function (S) {
    if (S.fin || --att > 0) return null; att = lent * (.6 + Math.random() * .8);
    const j = S.j[ij], c = camp(j.eq), eq = j.eq, S_e = S.e, dispo = j.main.map((k, s) => ({ k, s, d: CARTES[k] })).filter((o) => o.d && j.jus >= o.d.c); const enn = S_e.filter((e) => e.eq !== eq && !bat(e) && !e.inv && e.pv > 0), moi = S.e.filter((e) => e.eq === eq && !bat(e) && e.pv > 0);
    const men = enn.filter((e) => e.z * c > -2.5).sort((a, b) => b.z * c - a.z * c); const val = (e) => (D(e).c || 1) / (D(e).n || 1) + e.pv / 900;
    if (pouvoirPret(S, ij) && Math.random() < .12 * niv) { // pouvoir du patron
      const chez = enn.filter((e) => e.z * c > .5).reduce((a, e) => a + val(e), 0), dehors = moi.reduce((a, e) => a + val(e), 0);
      if (j.pat === 'germaine' ? j.jus < 6 : j.pat === 'lulu' || j.pat === 'petite' ? dehors > 7 && moi.some((e) => e.z * c < 0) : j.pat === 'majordome' ? enn.filter((e) => !D(e).vol && Math.abs(e.z) < 5 && e.z * c < 3).reduce((a, e) => a + val(e), 0) > 5 : chez > 6 || men.some((e) => e.z * c > 7 && val(e) > 3)) return { j: ij, p: 1 };
    }
    if (!dispo.length) return null;
    const go = (o, x, z) => { for (let i = 0; i < 9; i++) { const X = Math.round((x + (Math.random() - .5) * bruit * (1 + i)) * 2) / 2, Z = Math.round((z + (Math.random() - .5) * bruit * (1 + i)) * 2) / 2; if (posable(S, eq, o.k, X, Z)) return { j: ij, s: o.s, k: o.k, x: X, z: Z }; } return null; };
    // paquets ennemis pour les sorts
    const paquet = (L) => { let am = null, av = 0; for (const e of L) { let v = 0; for (const f of L) if (Math.hypot(e.x - f.x, e.z - f.z) < 2.6) v += val(f); if (v > av) { av = v; am = e; } } return [am, av]; }; const [am, av] = paquet(enn), [as, vs] = paquet(enn.filter((e) => !D(e).vol));
    const so = dispo.filter((o) => o.d.t === 'sort'); const S_ = (k) => so.find((o) => o.k === k); const pre = (e) => [e.x + e.dx * (e.v || 0) * .6, e.z + e.dz * (e.v || 0) * .6];
    if (am && niv > 1) { if (av > 4.2) for (const k of ['baguettes', 'feu14', 'sang', 'neige', 'heure']) { const o = S_(k); if (o && ((k !== 'neige' && k !== 'heure') || am.z * c > 0)) return go(o, ...pre(am)); } if (as) { const f = S_('fondue') || S_('mains'), o = S_('camion'); if (f && vs > 4.2) return go(f, ...pre(as)); if (o && vs > 4.5 && as.z * c > -8) return go(o, as.x, as.z + as.dz * (as.v || 0)); if (S_('train') && vs > 5) return go(S_('train'), as.x, as.z); const pi = S_('pieges'); if (pi && vs > 2.6 && as.z * c > 1 && !as.st) return go(pi, as.x + as.dx * 2.2, as.z + as.dz * 2.2); if (S_('banane') && vs > 2.6 && as.z * c > 1) return go(S_('banane'), as.x + as.dx * 2, as.z + as.dz * 2); } const w = S_('mistral') || S_('glas'); if (w && av > 3.6 && am.z * c > 1.5) return go(w, am.x, am.z); }
    const beau = niv > 1 && S_('reflet') && enn.find((e) => !D(e).jeton && (D(e).c || 0) / (D(e).n || 1) >= 5 && e.z * c > -3); if (beau) return go(S_('reflet'), ...pre(beau));
    const bondir = moi.find((e) => !D(e).vol && e.z * c > 1.5 && e.z * c < 7 && val(e) > 3.4 && e.v); if (bondir && S_('trampoline')) return go(S_('trampoline'), bondir.x + bondir.dx, bondir.z + bondir.dz * 1.2);
    const pousse = moi.filter((e) => e.z * c < -1); const pv = pousse.reduce((a, e) => a + val(e), 0); if (pv > 5 && pousse.length) { const m = pousse[0]; if (S_('greve') && pousse.some((e) => e.z * c < -4)) return go(S_('greve'), m.x, -9.6 * c); if (S_('cafe')) return go(S_('cafe'), m.x, m.z); const gl = S_('neige') || S_('heure'); if (gl && niv > 2 && m.z * c < -6) return go(gl, m.x, -9.4 * c); }
    const faible = S_e.find((e) => e.tour && e.eq !== eq && e.pv < 200); if (faible && so.length) { const o = S_('baguettes') || S_('feu14') || S_('fondue') || S_('sang') || S_('train') || S_('mains'); if (o) return go(o, faible.x, faible.z); }
    const tr = dispo.filter((o) => o.d.t !== 'sort');
    // défense
    if (men.length) {
      const m = men[0], menace = men.reduce((a, e) => a + val(e), 0), def = moi.filter((e) => Math.hypot(e.x - m.x, e.z - m.z) < 5).reduce((a, e) => a + val(e), 0);
      if (menace > def * 1.1 && tr.length) {
        const aer = D(m).vol, nuee = men.length > 3; const note = (o) => { let n = 3 - Math.abs(o.d.c - 4) * .3 + Math.random() * (niv === 1 ? 3 : 1); if (aer) n += o.d.cible === 'a' ? 5 : o.d.cible === 'sa' ? 3 : -6; else if (o.d.cible === 'a') n -= 9; if (nuee && (o.d.zone || o.d.cone || o.d.chaine)) n += 2.5; if (D(m).pv > 1800 && ['eiffel', 'marionnettiste', 'boucher', 'rat', 'concierge', 'peintre', 'voyante', 'pinces', 'baffes', 'momie', 'araignee', 'dame', 'affame', 'boite', 'bourreau', 'violoneux', 'jumelle', 'malle'].includes(o.k)) n += 2.5; if (nuee && ['jumelle', 'phalene', 'ver'].includes(o.k)) n += 1.5; if (o.d.cible === 'b') n -= 5; if (o.k === 'fontaine' || o.k === 'metro' || o.k === 'puits' || o.k === 'palpitant') n -= 4; if (o.k === 'hommecanon') n -= 1.5; if (o.d.t === 'bat' && D(m).cible === 'b') n += 3; return n; };
        const o = tr.map((o) => [note(o), o]).sort((a, b) => b[0] - a[0])[0]; if (o[0] > -1) { const loin = (o[1].d.portee || 0) > 3; if (o[1].k === 'malle') return go(o[1], m.x, Math.max(2.4, m.z * c + 2.6) * c); if (o[1].d.t === 'bat') return go(o[1], m.x * .45, 5.5 * c); const z = Math.max(2.2, m.z * c + (loin ? 4.5 : 1.8)); return go(o[1], m.x * (loin ? .8 : .95), Math.min(14.5, z) * c); }
      }
    }
    // attaque : soutien d'un tank déjà parti, sinon on économise puis on lance
    const tank = moi.find((e) => D(e).pv > 1700 && e.z * c < 9); if (tank && tr.length && j.jus > 3.5) { const o = tr.filter((o) => o.d.t === 'troupe' && o.d.pv < 1700).sort((a, b) => (b.d.portee || 0) - (a.d.portee || 0) + Math.random() - .5)[0]; if (o) return go(o, tank.x, Math.max(2, tank.z * c + 2.5) * c); }
    if (j.jus < seuil && S.phase < 2) return null; seuil = 6 + Math.random() * 3.6; if (Math.random() < .35) couloir = -couloir;
    const fo = tr.find((o) => o.k === 'fontaine' || o.k === 'metro' || o.k === 'puits' || o.k === 'palpitant'); if (fo && !men.length && Math.random() < .7) return go(fo, 0, 7.5 * c);
    const T = tr.filter((o) => o.d.t === 'troupe'); if (!T.length) return null; const o = T.map((o) => [(o.d.cible === 'b' ? 2.5 : 0) + o.d.c * .5 + Math.random() * 3, o]).sort((a, b) => b[0] - a[0])[0][1];
    if (o.k === 'hommecanon') { const q = S_e.filter((e) => e.k === 'colonne' && e.eq !== eq && e.pv > 0)[0] || S_e.find((e) => e.k === 'bistrot' && e.eq !== eq); if (q) return go(o, q.x + (q.x > 0 ? -1.8 : 1.8), q.z + 1.2 * c); }
    const gros = o.d.pv > 1700 && o.d.vit < 1.2, ouv = S_e.every((e) => !(e.k === 'colonne' && e.eq !== eq && e.x * couloir > 0)); return go(o, couloir * PONT, (gros ? 13.5 : ouv && Math.random() < .5 ? -4 : 3.2) * c);
  };
}
