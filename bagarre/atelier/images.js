/* node images.js cartes [noms…] | bustes : fabrique les images 2D (serveur local requis sur 8123, racine = dossier parent de bagarre) */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'); const [quoi, ...noms] = process.argv.slice(2);
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.stack.slice(0, 400))); p.on('console', (m) => { if (m.type() === 'error') console.log(m.text().slice(0, 300)); }); await p.goto('http://localhost:8123/bagarre/atelier/images.html'); await p.waitForFunction(() => globalThis.PRET, null, { timeout: 15000 });
  const ecris = (n, u) => { const d = Buffer.from(u.split(',')[1], 'base64'), f = path.join(__dirname, '../img', n); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, d); return d.length; };
  if (quoi === 'cartes') { const L = noms.length ? noms : await p.evaluate(() => A.LISTES.cartes); let t = 0; for (const k of L) t += ecris(`c/${k}.webp`, await p.evaluate((k) => A.carte(k), k)); console.log(L.length, 'cartes', t / 1e3 | 0, 'Ko'); }
  if (quoi === 'bustes') for (const [k, c, u, r, f] of [['germaine', 'idle', .6, .2, '#d8463a'], ['raymond', 'idle', .6, .15, '#2f6b55'], ['lulu', 'idle', .6, .15, '#8a5a9e'], ['maestro', 'idle', .6, .15, '#3b6fb6']]) console.log(k, ecris(`p/${k}.webp`, await p.evaluate((a) => A.buste(...a), [k, c, u, r, f])));
  if (quoi === 'arenes') for (const n of noms.length ? noms : ['marche', 'cuisine', 'toits', 'plage', 'foire', 'ski', 'volcan', 'metro', 'versailles', 'lune']) console.log(n, ecris(`a/${n}.webp`, await p.evaluate((n) => A.arene(n), n)));
  if (quoi === 'icones') for (const [k, o] of [['panier', { rot: .4 }]]) console.log(k, ecris(`i/${k}.webp`, await p.evaluate((a) => A.icone(...a), [k, o])));
  if (quoi === 'icones') for (const t of [192, 512]) ecris(`icone-${t}.png`, await p.evaluate((t) => A.appli(t), t));
  if (quoi === 'icones') for (const k of ['coupe', 'piece']) ecris(`i/${k}.webp`, await p.evaluate((k) => A.dessin(k), k));
  if (quoi === 'fond') console.log('fond', ecris('m/fond.webp', await p.evaluate(() => A.fondTour())));
  await b.close(); })().catch((e) => { console.log(e.message.slice(0, 900)); process.exit(1); });
