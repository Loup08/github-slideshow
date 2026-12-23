// Étape 1 : ouvre le jeu et extrait les données d'éclairage des lieux de l'histoire. node lumiere_donnees.js <url> <dossier> ids…
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const [url, dir, ...mi] = process.argv.slice(2); const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto(url); await p.waitForFunction(() => window.DJG && DJ.GFX.r); await p.evaluate(() => DJ.E.preload());
  for (const i of mi) {
    const J = await p.evaluate((i) => { const M = DJ.MISSIONS[i], L = DJ.E.layout(M); DJ.LX.fabrique(); DJ.LX.plan(L); L.faces = DJ.LX.faces(L); const D = DJ.LX.donnees(L); const o = {}; for (const k in D) { const v = D[k]; o[k] = ArrayBuffer.isView(v) ? { t: v.constructor.name, v: Array.from(v) } : v; } return { id: M.id, e: DJ.E.empreinte(D), D: o }; }, +i);
    fs.writeFileSync(`${dir}/${J.id}.json`, JSON.stringify(J)); console.log(J.id, J.D.W, J.D.H, J.D.lampes.length);
  }
  await b.close();
})();
