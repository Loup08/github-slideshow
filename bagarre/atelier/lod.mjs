/* node lod.mjs <chemin de meshoptimizer> fichiers.bin… : ajoute à chaque modèle un second jeu de triangles, allégé, pour le combat (mêmes sommets). Rejouable. */
import fs from 'node:fs'; import zlib from 'node:zlib'; import { pathToFileURL } from 'node:url';
const { MeshoptSimplifier: M } = await import(pathToFileURL(process.argv[2]).href); await M.ready;
for (const f of process.argv.slice(3)) {
  const brut = fs.readFileSync(f), b = brut[0] === 0x1f ? zlib.gunzipSync(brut) : brut, n = b.readUInt32LE(0), h = JSON.parse(b.subarray(4, 4 + n).toString()); let o = 4 + n; const nv = h.nv, nb = h.bones.length;
  const pr = (T, k) => { const a = new T(b.buffer.slice(b.byteOffset + o, b.byteOffset + o + k * T.BYTES_PER_ELEMENT)); o += a.byteLength; o += (4 - (o - 0) % 4) % 4; return a; };
  const P = pr(Uint16Array, nv * 3), N = pr(Int8Array, nv * 4), C = pr(Uint8Array, nv * 4), X = pr(Uint8Array, nv * 2), S = pr(Uint8Array, nv * 4), I = pr(h.g32 ? Uint32Array : Uint16Array, h.nt * 3);
  const finI = o; for (const c of Object.values(h.clips)) { pr(Int16Array, c.n * nb * 4); pr(Int16Array, c.n * c.mv.length * 3); }
  const fin = o; // tout ce qui suit est un ancien allègement
  const pos = new Float32Array(nv * 3), at = new Float32Array(nv * 7); for (let i = 0; i < nv; i++) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = P[i * 3 + k] * h.sc; at[i * 7 + k] = N[i * 4 + k] / 127; at[i * 7 + 3 + k] = C[i * 4 + k] / 255; } at[i * 7 + 6] = C[i * 4 + 3] / 255; }
  const arene = f.includes('arenes'), obj = /objets/.test(f), but = arene ? .36 : obj ? .4 : Math.min(.6, Math.max(.24, 3600 / h.nt)); const e = arene ? .0022 : .014;
  // les triangles sont allégés os par os quand les pièces bougent séparément : on verrouille les sommets à cheval
  const [ix, err] = M.simplifyWithAttributes(new Uint32Array(I), pos, 3, at, 7, [.25, .25, .25, .8, .8, .8, .8], null, Math.floor(h.nt * but) * 3, e, ['Prune'].filter(() => !obj));
  // triangles rangés par sommet puis écrits en différences : bien plus compact une fois compressé
  const tr = []; for (let i = 0; i < ix.length; i += 3) { let [a, c, d] = [ix[i], ix[i + 1], ix[i + 2]]; while (a > c || a > d) [a, c, d] = [c, d, a]; tr.push([a, c, d]); } tr.sort((p, q) => p[0] - q[0] || p[1] - q[1]); const ord = tr.flat();
  if (arene) { // une arène n'est jamais vue de près : on ne garde que la version légère, et les sommets qu'elle utilise
    const vu = new Int32Array(nv).fill(-1); let m = 0; const garde = []; for (const i of ord) if (vu[i] < 0) { vu[i] = m++; garde.push(i); } const T32 = m > 65535, cut = (A, k) => { const R = new A.constructor(m * k); garde.forEach((g, i) => { for (let q = 0; q < k; q++) R[i * k + q] = A[g * k + q]; }); return R; };
    const ali = (a) => { const q = Buffer.from(a.buffer, a.byteOffset, a.byteLength); return Buffer.concat([q, Buffer.alloc((4 - q.length % 4) % 4)]); }; const reste = b.subarray(finI, fin); h.nv = m; h.nt = ord.length / 3; h.g32 = T32; delete h.nl; let j = Buffer.from(JSON.stringify(h)); j = Buffer.concat([j, Buffer.alloc((4 - (4 + j.length) % 4) % 4, 32)]); const t = Buffer.alloc(4); t.writeUInt32LE(j.length); const II = (T32 ? Uint32Array : Uint16Array).from(ord, (i) => vu[i]);
    fs.writeFileSync(f, zlib.gzipSync(Buffer.concat([t, j, ali(cut(P, 3)), ali(cut(N, 4)), ali(cut(C, 4)), ali(cut(X, 2)), ali(cut(S, 4)), ali(II), reste]), { level: 9 })); console.log(f.split('/').pop(), I.length / 3, '->', h.nt, err.toFixed(4), (brut.length / 1e3 | 0) + ' -> ' + (fs.statSync(f).size / 1e3 | 0) + ' Ko', nv, m); continue;
  }
  const v = new (h.g32 ? Uint32Array : Uint16Array)(ord.length); ord.forEach((i, k) => { v[k] = i - (k > 2 ? ord[k - 3] : 0); }); h.nl = ix.length / 3; const j = Buffer.from(JSON.stringify(h)); const pad = (4 - (4 + j.length) % 4) % 4; const jj = Buffer.concat([j, Buffer.alloc(pad, 32)]), t = Buffer.alloc(4); t.writeUInt32LE(jj.length);
  const corps = b.subarray(4 + n, fin); if ((4 + n) % 4) throw Error('entête non aligné ' + f); const out = Buffer.concat([t, jj, corps, Buffer.from(v.buffer, v.byteOffset, v.byteLength)]);
  fs.writeFileSync(f, zlib.gzipSync(out, { level: 9 })); console.log(f.split('/').pop(), h.nt, '->', h.nl, err.toFixed(4), (brut.length / 1e3 | 0) + ' -> ' + (fs.statSync(f).size / 1e3 | 0) + ' Ko');
}
