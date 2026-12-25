// Plusieurs mages dans le même monde. Tout le code des sorts parle d'un seul mage, « J » : ici, on glisse un autre mage
// à sa place le temps d'exécuter ses sorts, puis on remet le joueur. Chaque sort en cours se souvient de qui l'a lancé.
export const natif = Math.random.bind(Math);
export const X = { m: 0, g: null, distant: false, iJ: 0, iC: 0 }; // qui agit, avec quel hasard, et si ses coups sont décidés ailleurs
// Le même sort doit donner la même chose sur les deux écrans : à deux, chaque sort tire dans son propre hasard, semé par celui qui lance.
const tirer = f => { let t = f.s = f.s + 0x6D2B79F5 | 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
Math.random = () => X.g ? tirer(X.g) : natif();
export const flux = s => ({ s: s | 0 }), divise = () => X.g ? flux(tirer(X.g) * 4294967296) : null;
export const semer = (g, f) => { const a = X.g; X.g = g; try { return f(); } finally { X.g = a; } };

export const MAGES = [{ i: 0, sacs: [], equipe: 0 }]; // le joueur est toujours le premier
const casiers = [];
// un casier : l'objet vivant dont on échange le contenu, et ce qu'il contient pour un mage tout neuf
export function casier(obj, neuf, sauf = []) { const s = new Set(sauf); return casiers.push({ neuf, sortir(m, sac) { for (const k in obj) if (!s.has(k)) sac[k] = obj[k]; }, entrer(m, sac) { for (const k in obj) if (!s.has(k)) obj[k] = sac[k]; for (const k in sac) if (!(k in obj)) obj[k] = sac[k]; } }) - 1; }
export function tiroir(neuf, prendre, rendre, jeter) { casiers.push({ neuf, jeter, sortir(m, sac) { Object.assign(sac, prendre()); }, entrer(m, sac) { rendre(sac); } }); }
export const passage = { avant: null, apres: null }; // les listes d'êtres (jeu.js) : l'ennemi de l'un est l'allié de l'autre
function passer(m) { const a = X.m; if (a === m) return; const A = MAGES[a], M = MAGES[m]; passage.avant?.(a); for (let i = 0; i < casiers.length; i++) { const c = casiers[i]; c.sortir(a, A.sacs[i] ||= {}); c.entrer(m, M.sacs[i]); } X.m = m; X.distant = !!M.distant; passage.apres?.(m); }
export function sous(m, f) { const a = X.m; if (a === m || !MAGES[m]) return f(); passer(m); try { return f(); } finally { passer(a); } }
export function chacun(f) { for (let i = 0; i < MAGES.length; i++) sous(i, () => f(MAGES[i], i)); } // le joueur, puis les autres
export function ajouter(o = {}) { const M = { i: MAGES.length, equipe: MAGES.length, sacs: [], ...o }; for (const c of casiers) M.sacs.push(c.neuf(M)); MAGES.push(M); return M; }
export function retirer() { if (X.m) throw Error('retirer depuis un autre mage'); for (const M of MAGES.splice(1)) casiers.forEach((c, i) => c.jeter?.(M.sacs[i])); }
export const seul = () => MAGES.length === 1;
