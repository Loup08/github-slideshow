// La page « Mon deck » : les huit sorts qu'on emporte au combat, choisis parmi ceux qu'on possède.
// cases[i] : numéro du sort rangé dans la case i (-1 : vide)   fixe[i] : le joueur a choisi cette case, le jeu n'y touche plus
const $ = i => document.getElementById(i);
export const ATTAQUE = new Set(['trait', 'rayon', 'nova', 'pluie', 'chaine', 'foudre', 'pics', 'zone', 'tornade', 'trou_noir', 'meteore', 'lame', 'arsenal', 'colonne', 'vague', 'orbital', 'dragon', 'seisme', 'domaine', 'execution', 'canon', 'vrille', 'percee', 'danse', 'iai', 'effacer', 'oeil', 'rafale', 'portails', 'brisure', 'gueule', 'serieux', 'nuee', 'miroirs', 'poigne', 'legion', 'souffle', 'suspens', 'jugement', 'offrande', 'satellite', 'incantation', 'royaume', 'cage', 'fronde', 'rebond', 'moisson', 'fontaine', 'croix', 'cascade', 'toile', 'fleur', 'pendule', 'jaillir', 'anneaux', 'echiquier', 'toupie', 'envol', 'marteau', 'spirale', 'tambour', 'comete', 'sceaux', 'tenaille']);
// Un deck tiré au sort, mais qui tient debout : de quoi frapper sans attendre, un gros coup, une défense, un coup de main, et le reste au gré du thème.
// Le thème vient d'un ou deux éléments, ou d'aucun. Les sorts puissants sortent plus souvent ; ceux des derniers tirages, presque jamais.
const SOUTIEN = new Set(['invocation', 'relever', 'avatar', 'forme', 'gardien']), FUITE = new Set(['teleport', 'controle', 'temps', 'mur', 'buff', 'pas', 'nuage', 'repousser', 'renaissance']), GROS = new Set(['fin', 'combo', 'genese', 'ruptures', 'montagnes', 'meteore', 'domaine', 'dragon', 'execution', 'trou_noir', 'seisme', 'royaume', 'effacer', 'offrande', 'satellite', 'incantation', 'jugement', 'serieux', 'zero']);
export function tirerDeck(L, n, avant = [], hasard = Math.random) {
  const haut = Math.max(1, ...L.map(p => p.niv)), els = p => p.de || [p.el], tous = [...new Set(L.flatMap(els))], un = l => l[hasard() * l.length | 0], theme = new Set(hasard() < .72 ? [un(tous), un(tous)] : []), usure = new Map, pris = [];
  avant.forEach((d, k) => { for (const i of d) if (i >= 0) usure.set(i, Math.max(usure.get(i) || 0, (k + 1) / avant.length)); });
  const poids = p => (.12 + (p.niv / haut) ** 1.6) * (els(p).some(e => theme.has(e)) ? 5 : 1) * (p.fus || p.sec ? .7 : 1) * (p.f === 'drole' ? .35 : 1) * (1 - .97 * (usure.get(p.i) || 0)) * (pris.some(q => q.f === p.f) ? .12 : 1);
  const prendre = f => { const l = L.filter(p => !pris.includes(p) && f(p)); let t = 0; for (const p of l) t += p.pds = poids(p); t *= hasard(); for (const p of l) if ((t -= p.pds) <= 0) { pris.push(p); return p; } const p = l.pop(); if (p) pris.push(p); return p; };
  const att = p => ATTAQUE.has(p.f); prendre(p => att(p) && p.cd <= 3); prendre(p => att(p) && p.cd <= 6); prendre(att); prendre(p => GROS.has(p.f) || att(p) && p.cd >= 7);
  prendre(p => p.f === 'soin' || p.f === 'bouclier'); prendre(p => SOUTIEN.has(p.f)); prendre(p => FUITE.has(p.f)); while (pris.length < Math.min(n, L.length)) prendre(() => true);
  return pris.slice(0, n);
}
export function brancherDeck({ J, G, EL, POUVOIRS, FAMILLES, cases, fixe, DECKS, changerDeck, sauver, neufs, ouvert, rond, xy, peindreCases, A, prendreArme }) {
  const sortis = []; let filtre = '', choisi = -1, avant = null, tire = null, glisse = false, ouverte = 0;
  const BANDES = [[0, 200], [201, 400], [401, 600], [601, 800], [801, 999]], bande = p => { const n = +filtre.slice(1), b = BANDES.find(x => x[0] === n), k = G.affiche(p.niv); return !p.fus && !p.sec && k >= b[0] && k <= b[1]; }; let mots = '';
  const nu = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const filtres = $('l-filtres'), grille = $('l-grille'), deck = $('l-cases');
  filtres.innerHTML = '<button data-e="">Tous</button><button data-e="@armes" style="--c:#ffcf7a">Armes</button><button data-e="@fus" style="--c:#f08cff">Fusions</button><button data-e="@sec" style="--c:#8affd0">Secrets</button><button data-e="@neuf" style="--c:#ffe9a8">Nouveaux</button>' + BANDES.map(([a, b]) => `<button data-e="@${a}" style="--c:#ffe9a8">${a ? a + ' à ' + b : 'Jusqu\'à 200'}</button>`).join('') + Object.entries(EL).map(([k, e]) => `<button data-e="${k}" style="--c:${e.css}">${e.nom}</button>`).join('');
  const place = () => cases.indexOf(choisi), aPlacer = () => choisi >= 0 && ouvert(choisi) && place() < 0;

  let arme = null; const main = () => '<span class="ic" style="--c:#ffcf7a"><svg viewBox="0 0 24 24"><path d="M6 11V7.500a1.700 1.700 0 013.400 0V6a1.700 1.700 0 013.400 0v.8a1.700 1.700 0 013.400 0v1.400a1.600 1.600 0 013 .8V14c0 4-2.600 7-6.600 7S5.600 18.500 5 15.500l-1-3a1.600 1.600 0 012-1.500z"/></svg></span>', dessin = w => w.id === 'mains' ? main() : `<span class="ic arme" style="--c:${w.E.css}"><img src="img/icone-${w.id}.webp" alt="" draggable="false"></span>`;
  // les onglets : un appui change de deck, un appui sur celui qu'on a déjà le renomme
  const onglets = $('l-decks'); let nomme = false;
  function peindreDecks() { if (nomme) return; onglets.innerHTML = DECKS.l.map((d, i) => `<button data-n="${i}" aria-pressed="${i === DECKS.actif}"></button>`).join(''); [...onglets.children].forEach((b, i) => { b.textContent = DECKS.l[i].nom; }); }
  function renommer() { const d = DECKS.l[DECKS.actif], b = onglets.children[DECKS.actif], t = document.createElement('input'); nomme = true; t.value = d.nom; t.maxLength = 14; t.setAttribute('aria-label', 'Nom du deck'); t.enterKeyHint = 'done'; b.replaceWith(t); t.focus(); t.select(); const fini = () => { if (!nomme) return; nomme = false; d.nom = t.value.trim() || `Deck ${DECKS.actif + 1}`; peindreDecks(); sauver(); }; t.onblur = fini; t.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') t.blur(); }; }
  onglets.onclick = e => { const b = e.target.closest('button'); if (!b) return; const n = +b.dataset.n; if (n === DECKS.actif) return renommer(); avant = null; changerDeck(n); choisi = cases.find(k => k >= 0) ?? -1; maj(); };
  const cache = p => !ouvert(p.i) && (p.fus || p.sec), titre = p => !cache(p) ? p.nom : p.fus ? p.de.map(e => EL[e].nom).join(' + ') : '???', mystere = p => `<span class="ic mys" style="--c:${EL[p.fus ? p.de[0] : p.el].css};--c2:${EL[p.fus ? p.de[1] : p.el].css}"><b>?</b></span>`;
  const est = p => p.el === filtre || EL[p.el].vers === filtre; const montre = p => mots ? !cache(p) && nu(p.nom + ' ' + EL[p.el].nom + ' ' + FAMILLES[p.f]).includes(mots) : filtre === '@fus' ? p.fus : filtre === '@sec' ? p.sec : filtre === '@neuf' ? neufs().has(p.i) : filtre[0] === '@' ? bande(p) : (p.fus || p.sec) ? ouvert(p.i) && (!filtre || p.de?.includes(filtre) || p.el === filtre) : !filtre || est(p);
  function peindreArmes() { const w = A.parId(arme) || A.ARMES[0], a = A.acquis(w), L = A.ARMES.filter(A.acquis).length; $('l-compte').textContent = `${L} arme${L > 1 ? 's' : ''} sur ${A.ARMES.length}`; $('l-aide').textContent = 'Le bouton de l\'arme, à côté de l\'attaque, passe de la magie au corps à corps.'; $('livre').classList.remove('remplace'); for (const b of grille.children) { b.setAttribute('aria-pressed', b.dataset.w === w.id); b.classList.toggle('pris', b.dataset.w === J.arme); } $('l-fiche').innerHTML = `<header>${dessin(w)}<div><b>${w.nom}</b><em style="--c:${w.E.css}">${w.E.nom}, corps à corps</em></div></header><p>${w.dit}</p><small>${a ? 'Appuie plusieurs fois pour enchaîner. En l\'air ou en pleine course, le coup change.' : A.condition(w)}</small>`; const b = $('l-agir'); b.hidden = false; b.disabled = !a; b.classList.toggle('retire', a && J.arme === w.id); b.textContent = !a ? 'Pas encore à toi' : J.arme === w.id ? 'En main' : 'Prendre en main'; }
  function peindre() { // la liste entière ; maj() suffit quand seul le deck change
    for (const b of filtres.children) b.setAttribute('aria-pressed', !mots && b.dataset.e === filtre);
    if (filtre === '@armes') { grille.innerHTML = A.ARMES.map(w => `<button data-w="${w.id}" class="${A.acquis(w) ? '' : 'clos'}">${dessin(w)}<i></i><span>${w.nom}</span></button>`).join(''); arme ||= J.arme || J.armeG || 'mains'; return maj(); }
    grille.innerHTML = POUVOIRS.filter(montre).sort((a, b) => ouvert(b.i) - ouvert(a.i) || (ouvert(a.i) ? b.niv - a.niv || b.i - a.i : a.niv - b.niv || a.i - b.i)).map(p => `<button data-i="${p.i}" class="${ouvert(p.i) ? '' : 'clos'}">${cache(p) ? mystere(p) : rond(p)}<i></i><span>${titre(p)}</span></button>`).join('') || `<p>${mots ? 'Aucun sort ne porte ce nom.' : 'Rien ici pour l\'instant.'}</p>`;
    maj();
  }
  function maj() { peindreDecks();
    const n = cases.filter(k => k >= 0).length, plein = n === cases.length, p = POUVOIRS[choisi], c = place(), pose = aPlacer();
    $('l-compte').textContent = `${n} sur ${cases.length}`;
    $('l-aide').textContent = !p ? 'Touche un sort de la liste pour l\'ajouter, ou la croix d\'une case pour l\'enlever.' : !ouvert(choisi) ? p.fus ? 'Lance ces deux éléments l\'un juste après l\'autre pour découvrir ce qui en sort.' : p.sec ? 'Personne ne te dira comment. Relis bien l\'énigme.' : `${p.nom} se débloque au niveau ${G.affiche(p.niv)}.` : !pose ? plein ? 'La croix enlève un sort. Glisse-le pour changer sa place.' : POUVOIRS.some(q => ouvert(q.i) && !cases.includes(q.i)) ? 'Touche un sort de la liste pour remplir une case libre.' : 'Monte de niveau pour gagner d\'autres sorts.' : plein ? 'Deck plein : touche ici le sort à remplacer.' : 'Touche « Ajouter », ou une case libre.';
    $('livre').classList.toggle('remplace', pose && plein);
    deck.innerHTML = cases.map((k, i) => `<button data-c="${i}" class="${k < 0 ? 'vide' : ''} ${k === choisi && k >= 0 ? 'vise' : ''}" aria-label="Case ${i + 1} : ${k < 0 ? 'vide' : POUVOIRS[k].nom}">${k < 0 ? '<span class="ic" style="--c:#8a93a8"><svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg></span>' : rond(POUVOIRS[k])}<i>${i + 1}</i>${k < 0 ? '' : '<u data-x></u>'}<span>${k < 0 ? 'Libre' : POUVOIRS[k].nom}</span></button>`).join('');
    $('l-auto').textContent = avant ? 'Autre idée' : 'Remplir pour moi'; $('l-retour').hidden = !avant; if (filtre === '@armes') return peindreArmes();
    const nf = neufs(); for (const b of grille.children) { if (!b.dataset.i) continue; const i = +b.dataset.i, r = cases.indexOf(i), v = String(i === choisi), t = r >= 0 ? String(r + 1) : ''; if (b.getAttribute('aria-pressed') !== v) b.setAttribute('aria-pressed', v); b.classList.toggle('neuf', nf.has(i)); b.classList.toggle('pris', r >= 0); if (b.children[1].textContent !== t) b.children[1].textContent = t; }
    const genre = p && (p.fus ? p.de.map(e => EL[e].nom).join(' et ') : p.sec ? 'Sort secret' : `${EL[p.el].nom}, ${FAMILLES[p.f].toLowerCase()}`);
    $('l-fiche').innerHTML = p && cache(p) ? `<header>${mystere(p)}<div><b>${p.fus ? 'Fusion inconnue' : 'Sort secret'}</b><em style="--c:${EL[p.el].css}">${genre}</em></div></header><p>${p.sec ? p.enigme : 'Deux éléments, un pouvoir que tu n\'as encore jamais vu.'}</p>` : p ? `<header>${rond(p)}<div><b>${p.nom}</b><em style="--c:${EL[p.el].css}">${genre}</em></div></header><p>${p.dit}</p><small>${ouvert(choisi) ? `${p.m} mana, attente ${String(p.cd).replace('.', ',')} s` : `Niveau ${G.affiche(p.niv)}`}</small>` : '';
    const b = $('l-agir'); b.hidden = !p; b.disabled = !p || !ouvert(choisi) || pose && plein; b.classList.toggle('retire', c >= 0);
    b.textContent = !p ? '' : !ouvert(choisi) ? p.fus ? 'À découvrir' : 'Pas encore débloqué' : c >= 0 ? 'Retirer du deck' : plein ? 'Choisis la case à remplacer' : 'Ajouter au deck';
  }
  // dès que le joueur touche à son deck, ses choix ne bougent plus tout seuls
  function garder(...touchees) { avant = null; cases.forEach((k, i) => { if (k >= 0 || touchees.includes(i)) fixe[i] = true; }); peindreCases(); maj(); }
  function poser(i, c) { const a = cases.indexOf(i); if (a >= 0) cases[a] = cases[c]; cases[c] = i; garder(); }
  function voir(i) { choisi = i; neufs().delete(i); maj(); }

  function remplir() {
    if (!avant) avant = { cases: [...cases], fixe: [...fixe] };
    const pris = tirerDeck(POUVOIRS.filter(p => ouvert(p.i)), cases.length, [...sortis, cases]); sortis.push(pris.map(p => p.i)); if (sortis.length > 3) sortis.shift();
    cases.forEach((_, i) => { cases[i] = pris[i]?.i ?? -1; fixe[i] = false; }); if (choisi >= 0 && !cases.includes(choisi)) choisi = cases[0]; peindreCases(); maj();
  }
  function annuler() { if (!avant) return; avant.cases.forEach((k, i) => { cases[i] = k; fixe[i] = avant.fixe[i]; }); avant = null; if (!cases.includes(choisi)) choisi = cases.find(k => k >= 0) ?? -1; peindreCases(); maj(); }

  // au doigt comme à la souris, on agit au relâcher et non au clic : Safari perd le clic d'un bouton redessiné entre-temps. Le clic ne sert plus qu'au clavier
  const appui = (zone, f) => { let q = null; zone.addEventListener('pointerdown', e => { const b = e.target.closest('button'); q = b && e.isPrimary && !(e.button > 0) ? { b, x: e.clientX, y: e.clientY } : null; }); zone.addEventListener('pointerup', e => { const p = q; q = null; if (p && !glisse && performance.now() - ouverte > 300 && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 14) f(p.b.dataset); }); zone.addEventListener('pointercancel', () => { q = null; }); zone.onclick = e => { const b = e.target.closest('button'); if (b && !e.detail) f(b.dataset); }; };
  const cherche = $('l-cherche'); let tc = 0; cherche.oninput = () => { clearTimeout(tc); tc = setTimeout(() => { mots = nu(cherche.value.trim()); if (filtre === '@armes') filtre = ''; peindre(); grille.scrollTop = 0; }, 140); }; cherche.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') cherche.blur(); }; const oublier = () => { mots = cherche.value = ''; };
  appui(filtres, d => { filtre = d.e; oublier(); peindre(); grille.scrollTop = 0; }); appui(grille, d => d.w ? (arme === d.w && A.acquis(A.parId(d.w)) ? prendreArme(d.w) : arme = d.w, maj()) : +d.i === choisi && aPlacer() ? (choisi = -1, maj()) : voir(+d.i)); // retoucher un sort le lâche
  // une case : la croix enlève le sort ; sinon on y pose le sort choisi si elle est libre ou si le deck est plein, et on regarde ce qu'elle contient dans les autres cas
  const oter = c => { choisi = cases[c]; cases[c] = -1; garder(c); };
  const toucher = (c, croix) => { if (croix) oter(c); else if (aPlacer() && (cases[c] < 0 || !cases.includes(-1))) poser(choisi, c); else if (cases[c] >= 0) voir(cases[c]); };
  deck.onclick = e => { const b = e.target.closest('button'); if (b && !e.detail) toucher(+b.dataset.c); }; // clavier ; doigt et souris : lacher()
  $('livre').addEventListener('click', e => { if (e.detail && performance.now() - ouverte < 300) e.stopPropagation(); }, true); // l'appui qui ouvre la page ne doit rien toucher dedans
  $('l-agir').onclick = () => { if (filtre === '@armes') { if (A.acquis(A.parId(arme))) prendreArme(arme); return maj(); } const c = place(); if (c >= 0) oter(c); else if (aPlacer()) { const v = cases.indexOf(-1); if (v >= 0) poser(choisi, v); } };
  $('l-auto').onclick = remplir; $('l-retour').onclick = annuler;

  // glisser : une case vers une autre, ou à la souris un sort de la liste vers une case
  const fantome = $('l-fantome'), sous = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('#l-cases button');
  $('livre').addEventListener('pointerdown', e => { glisse = false; const b = e.target.closest('#l-cases button,#l-grille button'); if (!b || b.dataset.w || !e.isPrimary || e.button > 0) return; const c = b.dataset.c, i = c !== undefined ? cases[c] : +b.dataset.i; if (c === undefined && (e.pointerType !== 'mouse' || !ouvert(i))) return; tire = { id: e.pointerId, i, c: c === undefined ? -1 : +c, croix: !!e.target.closest('[data-x]'), seuil: e.pointerType === 'mouse' ? 7 : 14, x: e.clientX, y: e.clientY }; });
  addEventListener('pointermove', e => { if (tire?.id !== e.pointerId || tire.i < 0) return; if (!glisse) { if (Math.hypot(e.clientX - tire.x, e.clientY - tire.y) < tire.seuil) return; glisse = true; fantome.innerHTML = rond(POUVOIRS[tire.i]); fantome.hidden = false; } const [x, y] = xy(e); fantome.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; const s = sous(e); for (const b of deck.children) b.classList.toggle('sous', b === s); });
  // un doigt qui tremble sur sa case compte comme un appui
  const lacher = e => { if (tire?.id !== e.pointerId) return; const { i, c, croix } = tire, s = glisse && e.type === 'pointerup' && sous(e); fermer(); if (!glisse) { if (c >= 0 && e.type === 'pointerup' && performance.now() - ouverte > 300 && +sous(e)?.dataset.c === c) toucher(c, croix); return; } if (!s) return maj(); if (+s.dataset.c === c) return toucher(c, croix); choisi = i; neufs().delete(i); poser(i, +s.dataset.c); };
  addEventListener('pointerup', lacher); addEventListener('pointercancel', lacher);
  function fermer() { cherche.blur(); if (nomme) onglets.querySelector('input')?.blur(); tire = null; fantome.hidden = true; }

  return {
    ouvrir(i) { ouverte = performance.now(); glisse = false; avant = null; oublier(); if (i >= 0) { choisi = i; if (filtre && !montre(POUVOIRS[i])) filtre = ''; } else if (choisi < 0 || !ouvert(choisi)) choisi = cases.find(k => k >= 0) ?? -1; neufs().delete(choisi); peindre(); grille.scrollTop = 0; if (i >= 0) grille.querySelector(`[data-i="${i}"]`)?.scrollIntoView({ block: 'nearest' }); },
    fermer, remplir, get choisi() { return choisi; },
  };
}
