// Ce qu'on fait dans les maisons : dormir, ouvrir un coffre.
import { hy2 } from './calc.js';
import DEDANS from './interieurs.js';
import { climat } from './commun.js';
import * as G from './jeu.js';
import { jet, ETOILE, lueur } from './effets.js';

const $ = i => document.getElementById(i), va = (a, b) => a + Math.random() * (b - a);
const place = (b, [x, z]) => { const c = Math.cos(b.ry), s = Math.sin(b.ry); return [b.x + (c * x + s * z) * b.s, b.z + (-s * x + c * z) * b.s]; };
const jours = () => climat.vivant && !G.J.env; // à la base, l'heure ne passe pas
const nuit = () => climat.h > 540 && climat.h < 930;
const LIT = { lieu: 'lit', get texte() { return !jours() ? 'Se reposer' : nuit() ? 'Dormir jusqu’au matin' : 'Dormir jusqu’à la nuit'; } }, COFFRE = { lieu: 'coffre', texte: 'Ouvrir le coffre' };
export function lieuProche(J) { const b = J.dedans; if (!b || J.vol) return null; const l = DEDANS[b.t].lieux; for (const [k, o] of [['coffre', COFFRE], ['lit', LIT]]) { if (!l[k] || k === 'coffre' && b.vide) continue; const [x, z] = place(b, l[k]); if (hy2(x - J.p.x, z - J.p.z) < 1.9) { o.b = b; return o; } } return null; }
let dort = false;
export async function utiliser(o, ctx) { const J = G.J, b = o.b;
  if (o.lieu === 'coffre') { b.vide = true; const [x, z] = place(b, DEDANS[b.t].lieux.coffre), y = J.p.y + .5; ctx.son.joue('rang', .6); lueur(x, y + .3, z, 7, [2.6, 1.7, .5], 1.2, 1.1); for (let i = 0; i < 26; i++) jet(ETOILE, x + va(-.3, .3), y, z + va(-.3, .3), va(-.9, .9), va(1.4, 3.4), va(-.9, .9), va(.6, 1.2), va(.04, .10), [2.6, 1.7, .5]);
    if (J.niv < G.NMAX) { G.niveaux(.5); ctx.annonce('Un vieux grimoire', 'Tu apprends plus vite que prévu.'); } else ctx.annonce('Un vieux grimoire', 'Tu l’as déjà lu. Deux fois.'); ctx.sauver(true); return; }
  if (dort) return; if (G.F.actuel || G.ennemis.some(e => !e.mort && !e.D.fixe && e.c.distanceTo(J.p) < 40)) return ctx.dire('Pas maintenant : il y a des monstres tout près.');
  dort = true; ctx.relacher(); const v = $('voile'), n = nuit(); v.style.transitionDuration = '.9s'; v.style.opacity = 1; J.joue = false; J.inv = 6; await new Promise(r => setTimeout(r, 1500));
  J.vie = 1; J.mana = G.manaMax(); if (jours()) { climat.h = n ? 1000 : 700; climat.v = null; } J.joue = true; v.style.opacity = ''; setTimeout(() => { v.style.transitionDuration = ''; }, 1200); dort = false; ctx.annonce(n || !jours() ? 'Bien reposé' : 'La nuit est tombée', 'Vie et mana au maximum'); ctx.sauver(true); }
