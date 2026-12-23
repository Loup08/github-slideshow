// Étape 2 : calcul de haute qualité. node lumiere_calcul.js <dossier> <sortie> id…  → id.rgb (brut) + id.bin ; la planche est ensuite compressée en webp
const fs = require('fs'), zlib = require('zlib'), LUM = require('../js/lumiere.js');
const half = (() => { const f = new Float32Array(1), i = new Int32Array(f.buffer); return (v) => { f[0] = Math.max(-65504, Math.min(65504, v)); const x = i[0], s = (x >> 16) & 0x8000, e = ((x >> 23) & 0xff) - 112, m = x & 0x7fffff; if (e <= 0) { if (e < -10) return s; return s | (((m | 0x800000) >> (14 - e))); } return s | (e << 10) | (m >> 13); }; })();
const [dir, out, ...ids] = process.argv.slice(2);
for (const id of ids) {
  const J = JSON.parse(fs.readFileSync(`${dir}/${id}.json`)), D = {}; for (const k in J.D) { const v = J.D[k]; D[k] = v && v.t && v.v ? new globalThis[v.t](v.v) : v; }
  const t = Date.now(), Q = { px: 10, wx: 12, wy: 16, ray: +(process.env.RAY || 1024), dir: 16, rebonds: 4 }, r = LUM.calcule(D, Q);
  const n = r.AW * r.AH, rgb = Buffer.alloc(n * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) rgb[i * 3 + c] = r.planche[i * 4 + c]; fs.writeFileSync(`${dir}/${id}.ppm`, Buffer.concat([Buffer.from(`P6 ${r.AW} ${r.AH} 255\n`), rgb]));
  const s = new Uint16Array(r.sonde.length); for (let i = 0; i < s.length; i++) s[i] = half(r.sonde[i]);
  let j = JSON.stringify({ e: J.e, AW: r.AW, AH: r.AH, SW: r.SW, SH: r.SH, wx: r.wx, wy: r.wy, col: r.col, hs: r.hs }); while ((j.length + 4) % 4) j += ' '; const h = Buffer.alloc(4); h.writeUInt32LE(j.length);
  fs.writeFileSync(`${out}/${id}.bin`, zlib.gzipSync(Buffer.concat([h, Buffer.from(j), Buffer.from(s.buffer)]), { level: 9 })); console.log(id, r.AW, r.AH, ((Date.now() - t) / 1000).toFixed(0) + ' s');
}
