// L'ouvrier : il refait le sol cassé pendant que la page continue de dessiner.
import { mailler } from './mailler.js';
onmessage = ({ data: o }) => { if (o.pret) return postMessage({ pret: 1 }); const g = mailler(o.D, ...o.a, o.al, o.leger); const rendu = [o.D.buffer, o.al.d.buffer]; postMessage({ id: o.id, g, rendu }, g ? [g.p, g.n, g.m, g.i, g.l].filter(Boolean).map(t => t.buffer).concat(rendu) : rendu); }; // les copies de roche repartent avec : elles resserviront
