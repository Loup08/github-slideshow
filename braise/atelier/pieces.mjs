// Sort la géométrie des pièces de js/ville.js pour la cuisson d'occlusion : node atelier/pieces.mjs sortie.json
import fs from 'fs'; import { PIECES } from '../js/ville.js';
const J = {}; for (const [k, f] of Object.entries(PIECES)) for (const d of ['maison', 'auberge', 'tourelle', 'pagode', 'temple'].includes(k) ? [1, 0] : [1]) { const M = f(d); J[k + d] = { p: M.p.map(v => +v.toFixed(3)), i: M.i }; console.log(k + d, M.p.length / 3, M.i.length / 3); }
fs.writeFileSync(process.argv[2], JSON.stringify(J));
