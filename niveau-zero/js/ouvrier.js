// L'ouvrier : il refait le sol cassé pendant que la page continue de dessiner.
import { mailler } from './mailler.js';
onmessage = ({ data: o }) => { if (o.pret) return postMessage({ pret: 1 }); const g = mailler(o.D, ...o.a, o.al, o.leger); postMessage({ id: o.id, g }, g ? [g.p, g.n, g.m, g.i, g.l].filter(Boolean).map(t => t.buffer) : []); };
