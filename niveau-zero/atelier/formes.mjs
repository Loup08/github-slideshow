// node formes.mjs dossier : écrit la forme de chaque modèle de la collection, pour occlusion.py
globalThis.document ??= { createElement: () => ({ getContext: () => null }), body: {}, getElementById: () => null }; globalThis.window ??= globalThis; globalThis.location ??= { search: '' };
import fs from 'fs'; const { PIECES, COLLECTION } = await import('../js/pieces.js'), D = process.argv[2]; fs.mkdirSync(D, { recursive: true });
for (const t in COLLECTION) for (const f of [0, 1]) { const M = PIECES[t](f); fs.writeFileSync(`${D}/${t}${f}.json`, JSON.stringify({ p: M.p, n: M.n, i: M.i })); console.log(t + f, M.p.length / 3, M.i.length / 3); }
