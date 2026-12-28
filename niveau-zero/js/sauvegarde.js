// La partie est gardée dans l'appareil, et aussi dans le compte Claude quand le jeu est ouvert depuis Claude : on reprend sur un autre écran.
import { COMBAT } from './quel.js';
const CLEF = COMBAT ? 'haute-tension-partie' : 'niveau-zero-partie', DOC = id => `data/users/${id}/parties/${COMBAT ? 'combattants' : 'principale'}`;
const local = { lire() { try { return JSON.parse(localStorage.getItem(CLEF)); } catch { return null; } }, ecrire(v) { try { localStorage.setItem(CLEF, JSON.stringify(v)); } catch {} } };
const delai = (p, ms) => Promise.race([p, new Promise((_, ko) => setTimeout(() => ko(Error('trop long')), ms))]);
export class Sauvegarde {
  constructor() { this.etat = 'appareil'; this.doc = null; this.lu = this.pret = false; this.envoi = null; this.attend = null; this.dernier = 0; this.surEtat = null; this.surPlusRecente = null; this.promesse = this.relier(); }
  async relier() { // jamais d'écriture tant qu'on n'a pas lu ce qui existe déjà
    if (!globalThis.claude?.use) return null; try { const [db, u] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !u) return null; const id = await u.id(); if (!id) return null; this.doc = db.doc(DOC(id)); const s = await this.doc.get(); if (!s.exists && s.metadata?.fromCache) throw Error('pas encore lu'); this.lu = true; this.dire('compte'); const v = s.exists ? s.data() : null; return v ? JSON.parse(JSON.stringify(v)) : null; }
    catch (e) { console.warn('compte injoignable', e); this.dire('appareil'); return null; } }
  dire(e) { this.etat = e; this.surEtat?.(e); }
  async lire(ms = 6000) { const a = local.lire(); let b = null; try { b = await delai(this.promesse, ms); this.accepter(); } catch { this.promesse.then(v => { if (v && plus(v, a) && this.surPlusRecente) this.surPlusRecente(v); else this.accepter(); }); } return plus(b, a) ? b : a; }
  accepter() { this.pret = true; if (this.attend) this.pousser(); } // à partir d'ici, la partie en cours a le droit de remplacer celle du compte
  ecrire(v, vite) { v = { ...v, t: Date.now() }; local.ecrire(v); this.attend = v; if (!this.lu || !this.pret) return; const d = Date.now() - this.dernier; if (vite || d > 20000) this.pousser(); else this.minuteur ||= setTimeout(() => { this.minuteur = null; this.pousser(); }, 20000 - d); }
  async pousser() { if (!this.lu || !this.pret || this.envoi || !this.attend) return; const v = this.attend; this.attend = null; this.dernier = Date.now(); this.envoi = this.doc.set(v); try { await this.envoi; this.dire('compte'); } catch (e) { console.warn('sauvegarde en ligne refusée', e); this.dire('retard'); this.attend ||= v; } this.envoi = null; }
}
export const plus = (a, b) => !!a && (!b || (a.t || 0) > (b.t || 0));
