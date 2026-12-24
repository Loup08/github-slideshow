// La page « Mon deck » : les six sorts qu'on emporte au combat, choisis parmi ceux qu'on possède.
// cases[i] : numéro du sort rangé dans la case i (-1 : vide)   fixe[i] : le joueur a choisi cette case, le jeu n'y touche plus
const $ = i => document.getElementById(i);
const ATTAQUE = new Set(['trait', 'rayon', 'nova', 'pluie', 'chaine', 'foudre', 'pics', 'zone', 'tornade', 'trou_noir', 'meteore', 'lame', 'arsenal', 'colonne', 'vague', 'orbital', 'dragon', 'seisme', 'domaine', 'execution']);
export function brancherDeck({ J, G, EL, POUVOIRS, FAMILLES, cases, fixe, neufs, ouvert, rond, xy, peindreCases }) {
  let filtre = '', choisi = -1, avant = null, tire = null, glisse = false, ouverte = 0;
  const filtres = $('l-filtres'), grille = $('l-grille'), deck = $('l-cases');
  filtres.innerHTML = '<button data-e="">Tous</button>' + Object.entries(EL).map(([k, e]) => `<button data-e="${k}" style="--c:${e.css}">${e.nom}</button>`).join('');
  const place = () => cases.indexOf(choisi), aPlacer = () => choisi >= 0 && ouvert(choisi) && place() < 0;

  function peindre() { // la liste entière ; maj() suffit quand seul le deck change
    for (const b of filtres.children) b.setAttribute('aria-pressed', b.dataset.e === filtre);
    grille.innerHTML = POUVOIRS.filter(p => !filtre || p.el === filtre).sort((a, b) => ouvert(b.i) - ouvert(a.i) || (ouvert(a.i) ? b.i - a.i : a.i - b.i)).map(p => `<button data-i="${p.i}" class="${ouvert(p.i) ? '' : 'clos'}">${rond(p)}<i></i><span>${p.nom}</span></button>`).join('');
    maj();
  }
  function maj() {
    const n = cases.filter(k => k >= 0).length, plein = n === cases.length, p = POUVOIRS[choisi], c = place(), pose = aPlacer();
    $('l-compte').textContent = `${n} sur ${cases.length}`;
    $('l-aide').textContent = !p ? 'Touche un sort de la liste pour l\'ajouter, ou la croix d\'une case pour l\'enlever.' : !ouvert(choisi) ? `${p.nom} se débloque au niveau ${G.affiche(p.niv)}.` : !pose ? plein ? 'La croix enlève un sort. Glisse-le pour changer sa place.' : POUVOIRS.some(q => ouvert(q.i) && !cases.includes(q.i)) ? 'Touche un sort de la liste pour remplir une case libre.' : 'Monte de niveau pour gagner d\'autres sorts.' : plein ? 'Deck plein : touche ici le sort à remplacer.' : 'Touche « Ajouter », ou une case libre.';
    $('livre').classList.toggle('remplace', pose && plein);
    deck.innerHTML = cases.map((k, i) => `<button data-c="${i}" class="${k < 0 ? 'vide' : ''} ${k === choisi && k >= 0 ? 'vise' : ''}" aria-label="Case ${i + 1} : ${k < 0 ? 'vide' : POUVOIRS[k].nom}">${k < 0 ? '<span class="ic" style="--c:#8a93a8"><svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg></span>' : rond(POUVOIRS[k])}<i>${i + 1}</i>${k < 0 ? '' : '<u data-x></u>'}<span>${k < 0 ? 'Libre' : POUVOIRS[k].nom}</span></button>`).join('');
    for (const b of grille.children) { const i = +b.dataset.i, r = cases.indexOf(i); b.setAttribute('aria-pressed', i === choisi); b.classList.toggle('neuf', neufs().has(i)); b.classList.toggle('pris', r >= 0); b.children[1].textContent = r >= 0 ? r + 1 : ''; }
    $('l-fiche').innerHTML = p ? `<header>${rond(p)}<div><b>${p.nom}</b><em style="--c:${EL[p.el].css}">${EL[p.el].nom}, ${FAMILLES[p.f].toLowerCase()}</em></div></header><p>${p.dit}</p><small>${ouvert(choisi) ? `${p.m} mana, attente ${String(p.cd).replace('.', ',')} s` : `Niveau ${G.affiche(p.niv)}`}</small>` : '';
    const b = $('l-agir'); b.hidden = !p; b.disabled = !p || !ouvert(choisi) || pose && plein; b.classList.toggle('retire', c >= 0);
    b.textContent = !p ? '' : !ouvert(choisi) ? 'Pas encore débloqué' : c >= 0 ? 'Retirer du deck' : plein ? 'Choisis la case à remplacer' : 'Ajouter au deck';
    $('l-auto').textContent = avant ? 'Annuler' : 'Remplir pour moi';
  }
  // dès que le joueur touche à son deck, ses choix ne bougent plus tout seuls
  function garder(...touchees) { avant = null; cases.forEach((k, i) => { if (k >= 0 || touchees.includes(i)) fixe[i] = true; }); peindreCases(); maj(); }
  function poser(i, c) { const a = cases.indexOf(i); if (a >= 0) cases[a] = cases[c]; cases[c] = i; garder(); }
  function voir(i) { choisi = i; neufs().delete(i); maj(); }

  function remplir() {
    if (avant) { avant.cases.forEach((k, i) => { cases[i] = k; fixe[i] = avant.fixe[i]; }); avant = null; peindreCases(); return maj(); }
    const garde = { cases: [...cases], fixe: [...fixe] }, L = POUVOIRS.filter(p => ouvert(p.i)).reverse(), pris = [], prendre = f => { const p = L.find(q => !pris.includes(q) && f(q)); if (p) pris.push(p); }, vu = p => pris.some(q => q.f === p.f), att = p => ATTAQUE.has(p.f) && !vu(p);
    prendre(p => att(p) && p.cd <= 3); for (let k = 0; k < 3; k++) prendre(att); // de quoi frapper souvent, puis fort
    prendre(p => p.f === 'soin' || p.f === 'bouclier'); prendre(p => ['invocation', 'relever', 'avatar', 'teleport'].includes(p.f));
    while (pris.length < cases.length && pris.length < L.length) prendre(() => true);
    cases.forEach((_, i) => { cases[i] = pris[i]?.i ?? -1; fixe[i] = false; }); avant = garde; peindreCases(); maj();
  }

  // au doigt comme à la souris, on agit au relâcher et non au clic : Safari perd le clic d'un bouton redessiné entre-temps. Le clic ne sert plus qu'au clavier
  const appui = (zone, f) => { let q = null; zone.addEventListener('pointerdown', e => { const b = e.target.closest('button'); q = b && e.isPrimary && !(e.button > 0) ? { b, x: e.clientX, y: e.clientY } : null; }); zone.addEventListener('pointerup', e => { const p = q; q = null; if (p && !glisse && performance.now() - ouverte > 300 && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 14) f(p.b.dataset); }); zone.addEventListener('pointercancel', () => { q = null; }); zone.onclick = e => { const b = e.target.closest('button'); if (b && !e.detail) f(b.dataset); }; };
  appui(filtres, d => { filtre = d.e; peindre(); grille.scrollTop = 0; }); appui(grille, d => +d.i === choisi && aPlacer() ? (choisi = -1, maj()) : voir(+d.i)); // retoucher un sort le lâche
  // une case : la croix enlève le sort ; sinon on y pose le sort choisi si elle est libre ou si le deck est plein, et on regarde ce qu'elle contient dans les autres cas
  const oter = c => { choisi = cases[c]; cases[c] = -1; garder(c); };
  const toucher = (c, croix) => { if (croix) oter(c); else if (aPlacer() && (cases[c] < 0 || !cases.includes(-1))) poser(choisi, c); else if (cases[c] >= 0) voir(cases[c]); };
  deck.onclick = e => { const b = e.target.closest('button'); if (b && !e.detail) toucher(+b.dataset.c); }; // clavier ; doigt et souris : lacher()
  $('livre').addEventListener('click', e => { if (e.detail && performance.now() - ouverte < 300) e.stopPropagation(); }, true); // l'appui qui ouvre la page ne doit rien toucher dedans
  $('l-agir').onclick = () => { const c = place(); if (c >= 0) oter(c); else if (aPlacer()) { const v = cases.indexOf(-1); if (v >= 0) poser(choisi, v); } };
  $('l-auto').onclick = remplir;

  // glisser : une case vers une autre, ou à la souris un sort de la liste vers une case
  const fantome = $('l-fantome'), sous = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('#l-cases button');
  $('livre').addEventListener('pointerdown', e => { glisse = false; const b = e.target.closest('#l-cases button,#l-grille button'); if (!b || !e.isPrimary || e.button > 0) return; const c = b.dataset.c, i = c !== undefined ? cases[c] : +b.dataset.i; if (c === undefined && (e.pointerType !== 'mouse' || !ouvert(i))) return; tire = { id: e.pointerId, i, c: c === undefined ? -1 : +c, croix: !!e.target.closest('[data-x]'), seuil: e.pointerType === 'mouse' ? 7 : 14, x: e.clientX, y: e.clientY }; });
  addEventListener('pointermove', e => { if (tire?.id !== e.pointerId || tire.i < 0) return; if (!glisse) { if (Math.hypot(e.clientX - tire.x, e.clientY - tire.y) < tire.seuil) return; glisse = true; fantome.innerHTML = rond(POUVOIRS[tire.i]); fantome.hidden = false; } const [x, y] = xy(e); fantome.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; const s = sous(e); for (const b of deck.children) b.classList.toggle('sous', b === s); });
  // un doigt qui tremble sur sa case compte comme un appui
  const lacher = e => { if (tire?.id !== e.pointerId) return; const { i, c, croix } = tire, s = glisse && e.type === 'pointerup' && sous(e); fermer(); if (!glisse) { if (c >= 0 && e.type === 'pointerup' && performance.now() - ouverte > 300 && +sous(e)?.dataset.c === c) toucher(c, croix); return; } if (!s) return maj(); if (+s.dataset.c === c) return toucher(c, croix); choisi = i; neufs().delete(i); poser(i, +s.dataset.c); };
  addEventListener('pointerup', lacher); addEventListener('pointercancel', lacher);
  function fermer() { tire = null; fantome.hidden = true; }

  return {
    ouvrir(i) { ouverte = performance.now(); glisse = false; avant = null; if (i >= 0) { choisi = i; if (filtre && POUVOIRS[i].el !== filtre) filtre = ''; } else if (choisi < 0 || !ouvert(choisi)) choisi = cases.find(k => k >= 0) ?? -1; neufs().delete(choisi); peindre(); grille.scrollTop = 0; if (i >= 0) grille.querySelector(`[data-i="${i}"]`)?.scrollIntoView({ block: 'nearest' }); },
    fermer, remplir, get choisi() { return choisi; },
  };
}
