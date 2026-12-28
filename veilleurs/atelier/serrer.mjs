// Range les triangles et compresse les modèles (meshopt) : node serrer.mjs DOSSIER_SORTIE fichier.glb…
// L'ordre « triangles avec trait, puis sans trait » de couture.py est conservé : persos.js s'en sert.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'; import fs from 'fs'; import path from 'path';
await MeshoptDecoder.ready; await MeshoptEncoder.ready; const [, , OUT, ...F] = process.argv, io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
for (const f of F) {
	const d = await io.read(f), traits = d.getRoot().listScenes()[0].getExtras().traits; let pi = 0;
	for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
		const ix = p.getIndices(); if (!ix || !traits) continue; const I = Uint32Array.from(ix.getArray()), c = traits[pi++], n = p.getAttribute('POSITION').getCount(), S = [];
		for (const [a, b] of [[0, c], [c, I.length]]) { const s = I.slice(a, b); if (!s.length) continue; const [remap] = MeshoptEncoder.reorderMesh(s, true, true), inv = new Uint32Array(n); remap.forEach((x, i) => { if (x !== 0xffffffff) inv[x] = i; }); for (const x of s) S.push(inv[x]); }
		const neuf = new Int32Array(n).fill(-1), ordre = []; const J = S.map(x => { if (neuf[x] < 0) { neuf[x] = ordre.length; ordre.push(x); } return neuf[x]; });
		ix.setArray(ordre.length < 65536 ? Uint16Array.from(J) : Uint32Array.from(J)); const trie = a => { const A = a.getArray(), k = a.getElementSize(), B = new A.constructor(ordre.length * k); ordre.forEach((o, i) => { for (let q = 0; q < k; q++) B[i * k + q] = A[o * k + q]; }); a.setArray(B); };
		const vus = new Set(); for (const a of [...p.listAttributes(), ...p.listTargets().flatMap(t => t.listAttributes())]) if (!vus.has(a)) { vus.add(a); trie(a); }
	}
	d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE }); const o = path.join(OUT, path.basename(f)); await io.write(o, d); console.log(path.basename(f), fs.statSync(f).size >> 10, '->', fs.statSync(o).size >> 10, 'Ko');
}
