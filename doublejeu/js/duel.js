/* DOUBLE JEU — mode Duel : un contre un à la lunette, sur des cartes construites pour ça (blender/duel.py).
   Cartes libres (hauteurs, toits, escaliers), collisions par volumes, règles, robot, caméras de mort, réseau. */
(function () {
  'use strict';
  const DJ = (window.DJ = window.DJ || {}), T = window.THREE, A = DJ.A, E = DJ.E, GFX = DJ.GFX, MD = DJ.MD, AU = DJ.AU, RN = Math.random;
  const M = (DJ.DUEL = { on: false });
  const V = '?v=11', cl = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, k) => a + (b - a) * k, PI = Math.PI, now = () => performance.now() / 1000;
  const wrap = (a) => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };
  const $ = (id) => document.getElementById(id);
  const BUT = 5;

  /* ================================================================ les cartes */
  M.CARTES = [
    { id: 'village', name: 'Les Deux Clochers', desc: 'Village perché, soleil couchant. Deux clochers se font face : tout le monde les surveille.', img: 'img/d_village.jpg',
      theme: { fog: [0xe8b890, 90, 620], grade: { exposure: 0.62, sat: 1.08, con: 1.06, vig: 0.42, tint: [1.03, 1, 0.96], bloom: 0.7 }, out: true, amb: 1, pas: 'dur', ciel: [-12, 78, 1], poussiere: 0xffd8a0 } },
    { id: 'port', name: 'Minuit au port', desc: "Conteneurs, portiques et passerelles sous l'orage. Chaque éclair trahit une silhouette.", img: 'img/d_port.jpg',
      theme: { fog: [0x141a24, 40, 300], grade: { exposure: 1.05, sat: 1, con: 1.08, vig: 0.5, tint: [0.97, 1, 1.05], bloom: 0.95 }, out: true, amb: 0.5, pas: 'dur', ciel: [-12, 78, 1], rain: true, mouille: 0.8 } },
    { id: 'polaire', name: 'Station Aurore', desc: 'Base polaire, aurore boréale. La neige crisse, le vent couvre les pas, et rien ne cache une ombre.', img: 'img/d_polaire.jpg',
      theme: { fog: [0x3c5870, 60, 420], grade: { exposure: 0.72, sat: 1.05, con: 1.05, vig: 0.42, tint: [0.97, 1, 1.04], bloom: 0.85 }, out: true, amb: 0.8, pas: 'neige', ciel: [-12, 78, 1], neige: true } },
  ];
  M.mission = function (i) {
    const c = M.CARTES[i] || M.CARTES[0];
    return { id: 'duel_' + c.id, type: 'duel', libre: true, carte: c, name: c.name, img: c.img, theme: Object.assign({}, c.theme), stages: [], init: {}, brief: [c.desc, `Un contre un, chacun avec le fusil de son choix : La Veuve ou Le Narval. Le premier à ${BUT} éliminations gagne.`, "Une balle dans la tête tue net. Au corps, il en faut deux. Le reflet de la lunette trahit celui qui vise trop longtemps : tirez, puis changez de place."] };
  };

  /* ================================================================ chargement */
  let paquet = null; // dernière carte chargée
  const image = (u) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error('image ' + u)); i.src = u + V; });
  M.prepare = async function (Mi, looks, av) {
    const a = (k, t) => av && av(k, t); await A.init((k) => a(k * 0.4, 'Décors')); A.libere([]);
    let n = 0; const id = Mi.carte.id, pas = (p) => p.then((r) => { a(0.4 + 0.12 * ++n, 'Carte'); return r; }), chars = pas(MD.charge([...new Set(looks)], looks[0], ['veuve', 'narval']));
    if (!paquet || paquet.id !== id) {
      paquet = null; const [u, lum, ciel] = await Promise.all([pas(fetch('assets/duel/' + id + '.carte' + V).then((r) => { if (!r.ok) throw new Error('carte ' + id); return r.arrayBuffer(); }).then((b) => { const x = new Uint8Array(b); return x[0] === 0x1f ? T.gunzip(x) : x; })), pas(image('assets/duel/' + id + '_lum.webp')), pas(image('assets/duel/' + id + '_ciel.webp'))]);
      const b = u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength), nj = new DataView(b).getUint32(0, true); paquet = { id, J: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, nj))), b, o: 4 + nj, lum, ciel };
    }
    await chars; a(1, 'Assemblage');
  };

  /* ================================================================ volumes : [cx, cz, angle, demi-x, demi-z, base, haut(−z), haut(+z), genre] */
  const MC = 4;
  function volumes(L, J) {
    const W = Math.ceil(J.zone[0] / MC) + 1, H = Math.ceil(J.zone[1] / MC) + 1, G = Array.from({ length: W * H }, () => []); let id = 0;
    const O = J.col.map(([cx, cz, a, hx, hz, yb, y0, y1, f]) => ({ id: id++, cx, cz, c: Math.cos(a), s: Math.sin(a), hx, hz, yb, y0, y1, k: (y1 - y0) / (2 * hz), hm: Math.max(y0, y1), f, m: 0 }));
    for (const o of O) { const ex = Math.abs(o.c) * o.hx + Math.abs(o.s) * o.hz + 0.05, ez = Math.abs(o.s) * o.hx + Math.abs(o.c) * o.hz + 0.05; for (let j = Math.max(0, Math.floor((o.cz - ez) / MC)); j <= Math.min(H - 1, Math.floor((o.cz + ez) / MC)); j++) for (let i = Math.max(0, Math.floor((o.cx - ex) / MC)); i <= Math.min(W - 1, Math.floor((o.cx + ex) / MC)); i++) G[j * W + i].push(o); }
    const VIDE = [], cel = (x, z) => { const i = Math.floor(x / MC), j = Math.floor(z / MC); return i < 0 || j < 0 || i >= W || j >= H ? VIDE : G[j * W + i]; };
    let marque = 1; const N = E.hitN;
    // relief continu (neige) : hauteurs au mètre, interpolées
    const RL = J.relief, RH = RL && new Int16Array(paquet.b, paquet.o + RL.h[0], RL.h[1]), haut = !RL ? null : (L.haut = (x, z) => { const i = cl(Math.floor(x), 0, RL.nx - 2), j = cl(Math.floor(z), 0, RL.nz - 2), u = cl(x - i, 0, 1), v = cl(z - j, 0, 1), q = j * RL.nx + i; return (lerp(lerp(RH[q], RH[q + 1], u), lerp(RH[q + RL.nx], RH[q + RL.nx + 1], u), v)) / 200; });
    // plus haut appui sous (x, y + tol, z), semelle de rayon r
    L.appui = function (x, y, z, tol = 0.45, r = 0) { let b = haut ? haut(x, z) : -50; for (const o of cel(x, z)) { if (o.f === 3) continue; const dx = x - o.cx, dz = z - o.cz, lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c; if (Math.abs(lx) > o.hx + r || Math.abs(lz) > o.hz + r) continue; const t = o.y0 + o.k * (cl(lz, -o.hz, o.hz) + o.hz); if (t <= y + tol && t > b) b = t; } return b; };
    // pour le sang et les débris : dessus du volume où se trouve le point, sinon appui en dessous
    L.sol = function (x, y, z) { let b = haut ? haut(x, z) : -50; for (const o of cel(x, z)) { if (o.f !== 1) continue; const dx = x - o.cx, dz = z - o.cz, lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c; if (Math.abs(lx) > o.hx || Math.abs(lz) > o.hz) continue; const t = o.y0 + o.k * (lz + o.hz); if ((t <= y + 0.02 || o.yb <= y) && t > b) b = t; } return b; };
    L.mur = function (x, z, y = 1) { if (haut && y < haut(x, z)) return true; for (const o of cel(x, z)) { if (o.f !== 1) continue; const dx = x - o.cx, dz = z - o.cz, lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c; if (Math.abs(lx) <= o.hx && Math.abs(lz) <= o.hz && y >= o.yb && y <= o.y0 + o.k * (lz + o.hz)) return true; } return false; };
    // repousse un cylindre (pieds p.y, hauteur h) hors des volumes
    L.pousse = function (p, r, h = 1.7, pas = 0.45) {
      let bouge = false; for (let it = 0; it < 3; it++) {
        let ok = true; const v = cel(p.x, p.z), i0 = Math.floor((p.x - r) / MC), i1 = Math.floor((p.x + r) / MC), j0 = Math.floor((p.z - r) / MC), j1 = Math.floor((p.z + r) / MC);
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (const o of i < 0 || j < 0 || i >= W || j >= H ? VIDE : G[j * W + i]) {
          if (o.f === 3 || o.hm <= p.y + pas || o.yb >= p.y + h) continue; const dx = p.x - o.cx, dz = p.z - o.cz; let lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c; const qx = cl(lx, -o.hx, o.hx), qz = cl(lz, -o.hz, o.hz);
          if (o.y0 + o.k * (qz + o.hz) <= p.y + pas) continue; let ex = lx - qx, ez = lz - qz; const d2 = ex * ex + ez * ez; if (d2 >= r * r) continue;
          if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; ex *= k; ez *= k; } else { const a = o.hx - Math.abs(lx), b = o.hz - Math.abs(lz); if (a < b) { ex = (lx < 0 ? -1 : 1) * (a + r); ez = 0; } else { ez = (lz < 0 ? -1 : 1) * (b + r); ex = 0; } }
          p.x += ex * o.c + ez * o.s; p.z += -ex * o.s + ez * o.c; ok = false; bouge = true;
        }
        if (ok) break;
      }
      return bouge;
    };
    // le feuillage arrête le regard, pas les balles
    const FE = O.filter((o) => o.f === 3).map((o) => ({ o, r: Math.hypot(o.hx, o.hz) }));
    L.feuillage = function (ox, oy, oz, dx, dy, dz, max) { const h = dx * dx + dz * dz; for (const { o, r } of FE) { const px = o.cx - ox, pz = o.cz - oz, t = (px * dx + pz * dz) / (h || 1), d = r * 0.7; if (t < 0.5 || t > max) continue; const ex = px - dx * t, ez = pz - dz * t, y = oy + dy * t; if (ex * ex + ez * ez < d * d && y > o.yb && y < o.hm) return true; } return false; };
    // rayon contre les volumes convexes (déplacements, caméra)
    L.rayon = function (ox, oy, oz, dx, dy, dz, max) {
      const mk = ++marque; let best = max, cx = Math.floor(ox / MC), cz = Math.floor(oz / MC); const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, ax = Math.abs(dx) > 1e-9 ? 1 / Math.abs(dx) : 1e9, az = Math.abs(dz) > 1e-9 ? 1 / Math.abs(dz) : 1e9; let tx = (dx > 0 ? (cx + 1) * MC - ox : ox - cx * MC) * ax, tz = (dz > 0 ? (cz + 1) * MC - oz : oz - cz * MC) * az; N.x = 0; N.y = 0; N.z = 0; E.hitCell = -1;
      for (let n = 0; n < 160; n++) {
        const te = Math.min(tx, tz);
        if (cx >= 0 && cz >= 0 && cx < W && cz < H) for (const o of G[cz * W + cx]) {
          if (o.m === mk || o.f === 2) continue; o.m = mk; const px = ox - o.cx, pz = oz - o.cz, lx = px * o.c - pz * o.s, lz = px * o.s + pz * o.c, vx = dx * o.c - dz * o.s, vz = dx * o.s + dz * o.c; let a = -1e9, b = best, nx = 0, ny = 0, nz = 0, no = false;
          if (Math.abs(vx) < 1e-9) { if (Math.abs(lx) > o.hx) continue; } else { const i = 1 / vx; let t0 = (-o.hx - lx) * i, t1 = (o.hx - lx) * i; if (t0 > t1) { const t = t0; t0 = t1; t1 = t; } if (t0 > a) { a = t0; nx = vx > 0 ? -1 : 1; ny = nz = 0; } if (t1 < b) b = t1; if (a > b) continue; }
          if (Math.abs(vz) < 1e-9) { if (Math.abs(lz) > o.hz) continue; } else { const i = 1 / vz; let t0 = (-o.hz - lz) * i, t1 = (o.hz - lz) * i; if (t0 > t1) { const t = t0; t0 = t1; t1 = t; } if (t0 > a) { a = t0; nz = vz > 0 ? -1 : 1; nx = ny = 0; } if (t1 < b) b = t1; if (a > b) continue; }
          if (Math.abs(dy) < 1e-9) { if (oy < o.yb) continue; } else { const t = (o.yb - oy) / dy; if (dy > 0) { if (t > a) { a = t; ny = -1; nx = nz = 0; } } else if (t < b) b = t; if (a > b) continue; }
          const f0 = oy - o.y0 - o.k * (lz + o.hz), fv = dy - o.k * vz; // dessous du plan supérieur
          if (Math.abs(fv) < 1e-9) { if (f0 > 0) continue; } else { const t = -f0 / fv; if (fv < 0) { if (t > a) { a = t; const q = Math.hypot(1, o.k); ny = 1 / q; nz = -o.k / q; nx = 0; } } else if (t < b) b = t; if (a > b) continue; }
          if (a > 1e-4 && a < best) { best = a; N.x = nx * o.c + nz * o.s; N.y = ny; N.z = -nx * o.s + nz * o.c; }
        }
        if (best <= te || te > max) break; if (tx < tz) { tx += MC * ax; cx += sx; } else { tz += MC * az; cz += sz; }
      }
      if (haut) { // avance par pas proportionnels à la garde au sol, puis dichotomie
        let a = 0, g = oy - haut(ox, oz); if (g > 0) for (let n = 0; n < 220 && a < best; n++) { const t = Math.min(best, a + Math.max(0.35, g * 0.7)), q = oy + dy * t - haut(ox + dx * t, oz + dz * t); if (q < 0) { let u = a, v = t; for (let i = 0; i < 9; i++) { const c = (u + v) / 2; if (oy + dy * c > haut(ox + dx * c, oz + dz * c)) u = c; else v = c; } best = u; const x = ox + dx * u, z = oz + dz * u, e = 0.3, gx = haut(x - e, z) - haut(x + e, z), gz = haut(x, z - e) - haut(x, z + e), l = Math.hypot(gx, 2 * e, gz); N.x = gx / l; N.y = (2 * e) / l; N.z = gz / l; break; } a = t; g = q; if (dy > 0 && oy + dy * a > 9) break; }
      }
      return best;
    };
    L.nvol = O.length; return O;
  }

  /* ================================================================ construction */
  const vsEau = 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
  M.construit = function (Mi) {
    const { J, b, o } = paquet, th = Mi.theme, C = E.CELL, W = Math.ceil(J.zone[0] / C), H = Math.ceil(J.zone[1] / C), vide = () => [];
    const L = { M: Mi, th, W, H, libre: true, ch: () => '.', murV: () => false, defOf: vide, entDe: () => null, wallH: 60, solid: new Float32Array(W * H), ceil: new Uint8Array(W * H), solC: [], ents: [], enemies: [], spawns: [[], []], lamps: [], spawners: [], checkpoints: [], byLetter: {}, group: new T.Group(), anim: [], lasers: [], cams: [], plates: [], zones: {}, barrels: [], lights3: [], amb: th.amb, jet: [], J };
    volumes(L, J); L.spawns = J.departs.map((s) => s.map(([x, y, z, a]) => ({ x, y, z, a }))); L.postes = J.postes;
    const lire = (Ty, [p, n]) => new Ty(b, o + p, n), U = A.U;
    // sondes
    const nx = J.W, nz = J.H, sd = lire(Uint16Array, J.sonde), so = new T.DataTexture(sd, nx * 4, nz * 2, T.RGBAFormat, T.HalfFloatType); so.minFilter = so.magFilter = T.LinearFilter; so.needsUpdate = true; L.jet.push(so);
    U.uSonde.value = so; U.uSD.value.set(nx, nz, J.cell, 60); U.uSH.value.set(J.hs[0], J.hs[1]); U.uGain.value = 1; U.uEcl.value.setRGB(0, 0, 0); U.uPlaf.value = (A._vp = A._vp || new T.DataTexture(new Uint8Array(4), 1, 1)); A._vp.needsUpdate = true;
    const hf = T.DataUtils.fromHalfFloat; L.clarte = (x, z, y = 1.4) => { const i = cl(Math.floor(x / J.cell), 0, nx - 1), j = cl(Math.floor(z / J.cell), 0, nz - 1), f = (l) => { const q = ((j + l * nz) * nx * 4 + i) * 4; return 0.3 * hf(sd[q]) + 0.5 * hf(sd[q + 1]) + 0.2 * hf(sd[q + 2]); }; return lerp(f(0), f(1), cl((y - J.hs[0]) / (J.hs[1] - J.hs[0]), 0, 1)); };
    L.probeAt = (x, z, c) => c.setRGB(1, 1, 1);
    // planche de lumière
    let im = paquet.lum; if (A.q < 1) { const c = document.createElement('canvas'); c.width = c.height = im.width / 2; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); im = c; }
    const lm = new T.Texture(im); lm.flipY = false; lm.channel = 1; lm.generateMipmaps = false; lm.minFilter = lm.magFilter = T.LinearFilter; lm.needsUpdate = true; L.jet.push(lm);
    const env = GFX.envL || GFX.env, mlm = A.patche(new T.MeshStandardMaterial({ vertexColors: true, map: A.blanc, normalMap: A.plat, normalScale: new T.Vector2(1, 1), envMap: env, lightMap: lm }), { couches: true, p3: true, mouille: th.mouille });
    L.det = [];
    for (const m of J.mail) {
      const g = new T.BufferGeometry(), at = (n, Ty, k, s, no) => g.setAttribute(n, new T.BufferAttribute(lire(Ty, k), s, no)); at('position', Int16Array, m.p, 4); at('normal', Int8Array, m.n, 4, true); at('uv', Float32Array, m.u, 2); if (m.k === 'lum') at('color', Float32Array, m.c, 4); else at('color', Uint8Array, m.c, 4, true); if (m.k2) at('couche', Uint8Array, m.k2, 1); if (m.l) at('uv1', Uint16Array, m.l, 2, true);
      g.setIndex(new T.BufferAttribute(lire(m.g ? Uint32Array : Uint16Array, m.i), 1)); g.computeBoundingSphere(); const q = new T.Mesh(g, m.k === 'lm' ? mlm : A.matObjet(m.k)); q.position.set(...m.o); q.scale.setScalar(1 / 400); q.updateMatrix(); q.matrixAutoUpdate = false; if (m.k === 'verre') q.renderOrder = 4; L.group.add(q); if (m.k === 'couches') L.det.push(q);
    }
    // objets de la bibliothèque
    const asm = (L.asm = new A.Assemblage(20)); for (const [n, x, y, z, ry, s, t] of J.objets) asm.pose(n, x, y, z, ry, s, t); L.group.add(asm.finit());
    E.formes(L, J.mail.filter((m) => m.k !== 'verre' && m.k !== 'feuilles').map((m) => ({ pos: lire(Int16Array, m.p), pas: 4, ix: lire(m.g ? Uint32Array : Uint16Array, m.i), o: m.o, k: 400 }))); let tv = 0; const dl = [14, 26, 40][A.q] || 26;
    L.anim.push((dt) => { tv -= dt; if (tv > 0) return; tv = 0.2; const zo = GFX.zoomK || 1; asm.maj(E.cam.x, E.cam.z, dl * zo); for (const q of L.det) q.visible = Math.hypot(q.position.x - E.cam.x, q.position.z - E.cam.z) < ([38, 60, 110][A.q] || 60) * zo; });
    // eau des bassins
    for (const [x, y, z, r, r2] of J.eaux) {
      if (r2) { // grande eau noire : vagues, reflet du ciel et de la ville, traînées des lampes
        const la = J.lampes.filter((l) => l[4] >= 2).sort((a, b) => Math.abs(a[2] - z) - Math.abs(b[2] - z)).slice(0, 8), u = { uT: { value: 0 }, tC: { value: null }, uB: { value: new T.Vector4(0, 1, 1, 0) }, uFlash: { value: 0 }, uL: { value: Array.from({ length: 8 }, (_, i) => (la[i] ? new T.Vector3(la[i][0], la[i][1], la[i][2]) : new T.Vector3(0, -99, 0))) }, uLc: { value: Array.from({ length: 8 }, (_, i) => new T.Color(la[i] ? la[i][3] : 0)) } };
        const w = new T.Mesh(new T.PlaneGeometry(r * 2, r2 * 2), new T.ShaderMaterial({ uniforms: u, vertexShader: vsEau, fragmentShader: `precision highp float;varying vec3 vW;uniform float uT,uFlash;uniform sampler2D tC;uniform vec4 uB;uniform vec3 uL[8];uniform vec3 uLc[8];
          float h(vec2 p){return sin(p.x*1.3+uT*.9)*.5+sin(p.y*2.1-uT*1.2+p.x*.6)*.42+sin((p.x*.8+p.y)*3.9+uT*1.9)*.2+sin((p.x-p.y*1.2)*7.3-uT*2.7)*.09+sin(p.x*13.7+p.y*11.1+uT*4.1)*.035;}
          vec3 ciel(vec3 d){float la=asin(clamp(d.y,-1.,1.));vec3 c=textureLod(tC,vec2(.5+atan(-d.x,d.z)/6.2831853,clamp(1.-(la-uB.x)/(uB.y-uB.x),.001,.999)),0.).rgb;c*=c;return c/(1.004-c)*uB.z;}
          void main(){vec3 v=normalize(vW-cameraPosition);float di=length(vW-cameraPosition),k=.05/(1.+di*.03);vec2 p=vW.xz;p+=.55*vec2(sin(p.y*.83+uT*.31+sin(p.x*.47)),sin(p.x*.71-uT*.27+sin(p.y*.39)))+.16*vec2(sin(p.y*3.1-uT*.7),cos(p.x*2.7+uT*.8));float e=.05,a=h(p);vec3 n=normalize(vec3((a-h(p+vec2(e,0.)))/e*k,1.,(a-h(p+vec2(0.,e)))/e*k));vec3 r=reflect(v,n);r.y=abs(r.y)+.015;r=normalize(r);float f=.03+.97*pow(1.-max(0.,dot(-v,n)),5.);
          vec3 c=mix(vec3(.004,.010,.013),ciel(r),f);for(int i=0;i<8;i++){vec3 l=uL[i]-vW;float d2=dot(l,l);l=normalize(l);float s=pow(max(0.,dot(r,l)),90.)*1.6+pow(max(0.,dot(r,l)),900.)*14.;c+=uLc[i]*s*min(1.,260./d2)*(.12+f);}c+=vec3(.55,.65,.95)*uFlash*f*.5;gl_FragColor=vec4(c,1.);}` }));
        w.rotation.x = -PI / 2; w.position.set(x, y, z); L.group.add(w); L.anim.push((dt) => { u.uT.value += dt; const c = GFX.uCiel; if (c) { u.tC.value = c.tC.value; u.uB.value.copy(c.uB.value); u.uFlash.value = c.uFlash.value; } }); continue;
      }
      const m = new T.Mesh(r2 ? new T.PlaneGeometry(r * 2, r2 * 2) : new T.CircleGeometry(r, 36), new T.ShaderMaterial({ transparent: true, uniforms: { uT: { value: 0 }, uE: { value: L.clarte(x, z, y) } }, vertexShader: vsEau, fragmentShader: `varying vec3 vW;uniform float uT,uE;float h(vec2 p){return sin(p.x*3.1+uT*1.3)*.5+sin(p.y*4.3-uT*1.7)*.4+sin((p.x+p.y)*7.7+uT*2.9)*.22+sin((p.x-p.y)*13.1-uT*3.7)*.1;}void main(){vec3 v=normalize(cameraPosition-vW);float e=.04;vec3 n=normalize(vec3((h(vW.xz)-h(vW.xz+vec2(e,0.)))*.9,1.,(h(vW.xz)-h(vW.xz+vec2(0.,e)))*.9));float f=.05+.95*pow(1.-max(dot(n,v),0.),4.);vec3 r=reflect(-v,n);vec3 c=mix(vec3(.02,.09,.10),vec3(.75,.72,.70)*(.5+.5*r.y),f)*uE*1.6+pow(max(0.,h(vW.xz*2.3)-.85),2.)*uE*3.;gl_FragColor=vec4(c,.82+.18*f);}` }));
      m.rotation.x = -PI / 2; m.position.set(x, y, z); m.renderOrder = 3; L.group.add(m); L.anim.push((dt) => { m.material.uniforms.uT.value += dt; });
    }
    // halos des lampes
    if (J.lampes.length) {
      const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,.35)'); gr.addColorStop(0.5, 'rgba(255,255,255,.07)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); const tx = new T.CanvasTexture(c); L.jet.push(tx); const co = {};
      for (const [lx, ly, lz, col, k] of J.lampes) { if (!k) continue; const s = new T.Sprite((co[col] = co[col] || new T.SpriteMaterial({ map: tx, color: new T.Color(col).multiplyScalar(0.9), blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false }))); s.scale.setScalar(1.6 * k); s.position.set(lx, ly, lz); L.group.add(s); }
    }
    if (th.neige || th.poussiere) L.anim.push(flocons(L, th));
    L.pReflet = new T.Vector3(L.postes[0] ? J.zone[0] / 2 + 7 : J.zone[0] / 2, 2.2, J.zone[1] / 2 + 4); return L;
  };
  function flocons(L, th) { // neige portée par le vent, ou poussière dorée dans le soleil
    const n = th.neige ? (A.q ? 1400 : 700) : 260, D = th.neige ? 26 : 16, p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([RN() * D, RN() * D * 0.6, RN() * D], i * 3); s[i] = RN(); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('s', new T.BufferAttribute(s, 1)); const u = { uT: { value: 0 }, uC: { value: new T.Vector3() }, uCo: { value: new T.Color(th.neige ? 0xe8f2ff : th.poussiere) }, uH: { value: 500 }, uIn: { value: 0 } }; let tt = 0, toit = 0;
    const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: th.neige ? T.NormalBlending : T.AdditiveBlending, uniforms: u, vertexShader: `attribute float s;uniform float uT,uH,uIn;uniform vec3 uC;varying float vA;void main(){vec3 d=vec3(${D.toFixed(1)},${(D * 0.6).toFixed(1)},${D.toFixed(1)});vec3 p=position+${th.neige ? 'vec3(2.6+sin(uT*.7+s*9.),-1.3-s*1.2,1.1+cos(uT*.5+s*7.))' : 'vec3(sin(uT*.2+s*20.)*.12,cos(uT*.15+s*31.)*.08,.06)'}*uT;p=mod(p-uC,d)-d*.5+uC;vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;float z=-v.z;gl_PointSize=min(9.,(${th.neige ? '.022+.03*s' : '.010+.012*s'})*uH/max(z,.4));vA=smoothstep(.3,1.4,z)*(1.-smoothstep(${(D * 0.32).toFixed(1)},${(D * 0.5).toFixed(1)},z))*${th.neige ? '.85' : '.35*(.4+.6*sin(uT*1.3+s*40.))'};vA*=mix(1.,smoothstep(5.,7.,z),uIn);}`, fragmentShader: 'uniform vec3 uCo;varying float vA;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(uCo,vA*smoothstep(.5,.15,r));}' }));
    m.frustumCulled = false; m.renderOrder = 6; L.group.add(m); return (dt) => { u.uT.value += dt; if (th.neige) { if ((tt -= dt) <= 0) { tt = 0.15; const c = E.cam; toit = L.rayon(c.x, c.y, c.z, 0, 1, 0, 12) < 11.5 ? 1 : 0; } u.uIn.value += (toit - u.uIn.value) * Math.min(1, dt * 6); } // sous un toit, il ne neige que dehors
      u.uC.value.copy(E.cam); u.uH.value = innerHeight * GFX.r.getPixelRatio() * (GFX.zoomK || 1); };
  }
  // ciel et lointains rendus dans Blender
  M.ciel = function (Mi) {
    const g = new T.Group(), th = Mi.theme, [bas, haut, k] = th.ciel, t = new T.Texture(paquet.ciel); t.generateMipmaps = false; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = T.RepeatWrapping; t.flipY = false; t.needsUpdate = true; const u = { tC: { value: t }, uB: { value: new T.Vector4((bas * PI) / 180, (haut * PI) / 180, k, 0) }, uFlash: { value: 0 }, uT: { value: 0 }, uAu: { value: th.neige ? 1 : 0 } };
    const d = new T.Mesh(new T.SphereGeometry(200, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader: `precision highp float;varying vec3 vD;uniform sampler2D tC;uniform vec4 uB;uniform float uFlash,uT,uAu;
        float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(fract(sin(i*127.1)*43758.5),fract(sin((i+1.)*127.1)*43758.5),f);}
        void main(){vec3 d=normalize(vD);float la=asin(clamp(d.y,-1.,1.));vec2 q=vec2(.5+atan(-d.x,d.z)/6.2831853,1.-(la-uB.x)/(uB.y-uB.x));vec3 c=textureLod(tC,vec2(q.x,clamp(q.y,.001,.999)),0.).rgb;c*=c;c=c/(1.004-c)*uB.z;
        if(uAu>0.&&d.y>.05){vec2 p=d.xz/(d.y+.35);for(int i=0;i<3;i++){float f=float(i);float w=p.y*1.3+f*1.1+sin(p.x*1.1+uT*.05+f*2.)*.5+n1(p.x*2.3+uT*.08+f*7.)*.55-1.2;float r=exp(-abs(w)*(5.+3.*n1(p.x*9.+uT*.2+f)))*step(0.,w)+exp(-abs(w)*26.)*step(w,0.);float ray=.55+.45*n1(p.x*26.+uT*.35+f*13.);c+=mix(vec3(.10,.95,.45),vec3(.55,.15,.85),clamp(w*1.7,0.,1.))*r*ray*.34*smoothstep(.05,.3,d.y)*(.6+.4*sin(uT*.11+f*2.));}}
        if(uAu>0.&&d.y>.3){vec3 g=d*92.,f=floor(g);float h=fract(sin(dot(f,vec3(127.1,311.7,74.7)))*43758.5453);if(h>.90){vec3 o=vec3(fract(h*91.7),fract(h*517.3),fract(h*1931.1))*.6+.2;float r=length(g-f-o);float m=pow(fract(h*7331.),5.);c+=mix(vec3(.75,.85,1.),vec3(1.,.86,.7),fract(h*777.))*(.25+2.4*m)*smoothstep(.10+.07*m,0.,r)*(.75+.25*sin(uT*(2.+h*5.)+h*900.))*smoothstep(.3,.45,d.y);}}
        c+=vec3(.55,.65,.95)*uFlash*(.25+.5*max(0.,1.-d.y*1.5));gl_FragColor=vec4(c,1.);}` }));
    d.renderOrder = -10; d.frustumCulled = false; g.add(d); g.userData = { dome: d, stat: new T.Group() }; GFX.uCiel = u; return g;
  };

  /* ================================================================ la partie */
  let api = null, D = null, G = null, scene = null, cam = null;
  M.lie = (x) => { api = x; G = x.G; scene = x.scene; cam = x.camera; };
  const P_ = () => api.P(), R_ = () => api.R();
  const vie = { head: 160, torse: 74, jambes: 46 };
  const HAUTEUR = 1.62, BAS = 0.98;
  M.debut = function (o) {
    M.on = true; const P = P_(), R = R_(), L = G.L; D = M.D = { s: (o && o.score) || [0, 0], seul: !DJ.net.connected, fin: false, t: 0, tir: 0, robot: null, mort: null, cam: null, series: 0, corps: null, lueur: null, dist: 0, tetes: [0, 0], best: [0, 0] };
    Object.assign(P, { y: 0, vy: 0, acc: false, ak: 0, sol: true, hp: 100, max: 100, armor: 0, armorMax: 0, nades: 0, bag: null }); for (const w of ['veuve', 'narval']) P.ammo[w] = { mag: DJ.MAU.WEAP[w].mag, res: Infinity };
    Object.assign(R, { y: 0, ty: 0, acc: 0, ak: 0, lu: 0, w: 'veuve', mort: false, hp: 100 }); MD.tient(R.model, 'veuve'); R.tag.visible = false; R.tag.material.opacity = 0;
    place(P, G.me, 0); const s = L.spawns[1 - G.me][0]; R.x = R.tx = s.x; R.z = R.tz = s.z; R.y = R.ty = s.y; R.yaw = R.tyaw = s.a;
    D.lueur = new T.Sprite(new T.SpriteMaterial({ map: eclat(), color: new T.Color(2.2, 2.3, 2.6), blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); D.lueur.visible = false; D.lueur.renderOrder = 12; scene.add(D.lueur);
    if (D.seul) { D.robot = robot(L); R.seen = true; }
    $('dA').textContent = api.NAMES[G.me]; $('dB').textContent = D.seul ? "L'Araignée" : api.NAMES[1 - G.me]; $('dA').style.color = api.COLS[G.me]; $('dB').style.color = D.seul ? '#c9d0de' : api.COLS[1 - G.me];
    document.body.classList.add('duel'); for (const [id, t] of [['bUse', 'SAUTER'], ['bAb', 'BAISSER'], ['bNade', 'SOUFFLE']]) { const b = $(id); b.dataset.av = b.dataset.av || b.textContent; b.textContent = t; b.style.borderColor = ''; } affiche();
  };
  M.quitte = function () {
    if (!M.on) return; M.on = false; document.body.classList.remove('duel', 'cine'); for (const id of ['bUse', 'bAb', 'bNade']) { const b = $(id); if (b.dataset.av) b.textContent = b.dataset.av; b.classList.remove('lit'); }
    if (D) { if (D.lueur) scene.remove(D.lueur); if (D.corps) scene.remove(D.corps); if (D.balle) scene.remove(D.balle); } GFX.zoomK = 1; D = M.D = null; cam.fov = 74; cam.updateProjectionMatrix();
  };
  function eclat() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.08, 'rgba(255,255,255,.9)'); g.addColorStop(0.25, 'rgba(180,210,255,.22)'); g.addColorStop(1, 'rgba(120,160,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); x.globalCompositeOperation = 'lighter'; for (const a of [0, PI / 2, 0.8, 2.36]) { x.save(); x.translate(64, 64); x.rotate(a); const l = a === 0 ? 62 : a < 1.6 && a > 1 ? 40 : 26, q = x.createLinearGradient(-l, 0, l, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.5, 'rgba(255,255,255,.95)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(-l, -1.3, 2 * l, 2.6); x.restore(); } return new T.CanvasTexture(c); }
  M.balle = () => !!D && !D.fin && Math.max(...D.s) >= BUT - 1; // plus qu'un point : la musique monte
  function affiche() { $('dSA').textContent = D.s[G.me]; $('dSB').textContent = D.s[1 - G.me]; }
  M.score = () => (D ? D.s.slice() : [0, 0]);
  // réapparaît loin de l'adversaire, hors de sa vue
  function place(P, qui, i) {
    const L = G.L, R = P === P_() ? R_() : P_(); let b = null, bs = -1e9; const S = i === 0 ? [L.spawns[qui][0]] : L.spawns[0].concat(L.spawns[1]);
    for (const s of S) { const d = Math.hypot(s.x - R.x, s.z - R.z), vu = i !== 0 && E.los(L, s.x, s.y + 1.4, s.z, R.x, (R.y || 0) + 1.5, R.z); const k = Math.min(d, 62) - (vu ? 45 : 0) + RN() * 9; if (k > bs) { bs = k; b = s; } }
    P.x = b.x; P.z = b.z; P.y = b.y; P.vx = P.vz = P.vy = 0; P.yaw = b.a; P.pitch = 0; P.acc = false; if (P.tx !== undefined) { P.tx = b.x; P.tz = b.z; P.ty = b.y; P.tyaw = b.a; }
    if (i !== 0) { const dx = J2().zone[0] / 2 - b.x, dz = J2().zone[1] / 2 - b.z; P.yaw = Math.atan2(-dx, -dz); if (P.tyaw !== undefined) P.tyaw = P.yaw; }
  }
  const J2 = () => G.L.J;

  /* ---------------------------------------------------------------- déplacement : pas, chute, saut, accroupi */
  M.marche = function (p, vx, vz, dt, saut) {
    const L = G.L, n = Math.max(1, Math.ceil(Math.hypot(vx, vz) * dt / 0.16)), h = p.acc ? 1.2 : 1.72; for (let i = 0; i < n; i++) { p.x += (vx * dt) / n; p.z += (vz * dt) / n; L.pousse(p, 0.32, h); }
    p.x = cl(p.x, 0.6, L.J.zone[0] - 0.6); p.z = cl(p.z, 0.6, L.J.zone[1] - 0.6);
    const g = L.appui(p.x, p.y, p.z, 0.46, 0.14);
    if (p.sol && saut) { p.vy = 5.4; p.sol = false; }
    if (p.sol) { if (g < p.y - 0.55) { p.sol = false; p.vy = 0; } else p.y += (g - p.y) * Math.min(1, dt * (g > p.y ? 18 : 24)); }
    if (!p.sol) { p.vy -= 15.5 * dt; const y1 = p.y + p.vy * dt; if (p.vy > 0) { const t = L.rayon(p.x, p.y + h - 0.1, p.z, 0, 1, 0, p.vy * dt + 0.15); if (t < p.vy * dt + 0.12) p.vy = 0; } p.y = p.vy > 0 ? y1 : Math.max(y1, g > -40 ? g : -1e9); if (p.vy <= 0 && g > -40 && p.y <= g + 0.001) { p.sol = true; p.choc = -p.vy; p.vy = 0; } }
    for (const [x, y, z, a, b] of L.J.eaux) if (b && p.y < y - 0.25 && Math.abs(p.x - x) < a && Math.abs(p.z - z) < b && !p.perdu) { p.perdu = true; p.y = y - 0.3; if (AU.noise) AU.noise(0.7, 900, 0.6, 0.7, 'lowpass', 0, { f2: 180 }); DJ.GORE.gerbe && DJ.GORE.gerbe(p.x, y, p.z); }
    if (p.y < -6) p.perdu = true;
  };
  M.joueur = function (dt, keys) { // avant la caméra
    const P = P_(); if (P.out) return; const saut = P.veutSaut && P.sol && !P.acc; if (P.veutSaut && P.acc && P.sol) P.acc = false; P.veutSaut = false; M.marche(P, P.vx, P.vz, dt, saut); if (saut) AU.noise && AU.noise(0.08, 500, 1, 0.1, 'bandpass', 0);
    if (P.choc) { const c = P.choc; P.choc = 0; if (c > 3) { AU.step(true, 'metal'); P.kick = Math.min(1, P.kick + c * 0.05); } if (c > 11) api.takeDamage((c - 11) * 14, P.x, P.z, 'chute'); }
    if (P.perdu) { P.perdu = false; api.takeDamage(999, P.x, P.z, 'chute'); }
    P.ak += ((P.acc ? 1 : 0) - P.ak) * Math.min(1, dt * 11); P.yl = P.yl == null || Math.abs(P.yl - P.y) > 1.2 ? P.y : P.yl + (P.y - P.yl) * Math.min(1, dt * 20);
  };
  M.oeil = () => { const P = P_(); return P.yl + lerp(HAUTEUR, BAS, P.ak); };
  M.accroupi = (v) => { const P = P_(); if (!P || P.out) return; const n = v === undefined ? !P.acc : v; if (!n && P.acc && G.L.rayon(P.x, P.y + 1, P.z, 0, 1, 0, 0.75) < 0.75) return; P.acc = n; $('bAb').classList.toggle('lit', n); };
  M.saute = () => { const P = P_(); if (P) P.veutSaut = true; };

  /* ---------------------------------------------------------------- toucher l'adversaire */
  const VOL = (q) => { const k = q.ak || 0, y = q.y || 0; return [[y + 1.60 - 0.44 * k, 0.155, 'head'], [y + 1.18 - 0.42 * k, 0.29, 'torse'], [y + 0.88 - 0.32 * k, 0.26, 'torse'], [y + 0.42 - 0.12 * k, 0.24, 'jambes']]; };
  M.touche = function (q, ox, oy, oz, dx, dy, dz, mur) { let bt = -1, bz = null; const fx = -Math.sin(q.yaw), fz = -Math.cos(q.yaw), av = 0.10 * (q.ak || 0); for (const [y, r, z] of VOL(q)) { const s = z === 'head' ? 1 : 0.4, t = E.raySphere(ox, oy, oz, dx, dy, dz, q.x + fx * av * s, y, q.z + fz * av * s, r); if (t > 0 && t < mur && (bt < 0 || t < bt || (z === 'head' && t < bt + 0.25))) { bt = t; bz = z; } } return bt > 0 ? [bt, bz] : null; };
  // appelé par le tir du joueur ; renvoie la distance touchée ou −1
  M.tir = function (ox, oy, oz, dx, dy, dz, mur, h) {
    const R = R_(); D.tir++; bruit(P_()); if (!R || !R.seen || R.mort || D.fin) return -1; const c = M.touche(R, ox, oy, oz, dx, dy, dz, mur); if (!c) return -1;
    const [t, z] = c, p = [ox + dx * t, oy + dy * t, oz + dz * t], d = vie[z]; h.set(...p); DJ.GORE.touche(h, { x: dx, y: dy, z: dz }, 1, z === 'head'); AU.touche('chair', z === 'head', { d: t }); R.model.userData.hurtT = 0.09; if (R.model.userData.ecl) MD.choc(R.model, dx, dz, 1.6);
    const m = { t: 'dt', z, d, o: [ox, oy, oz].map(r2), p: p.map(r2), v: [dx, dy, dz].map(r2) }; D.dist = t; api.hitmark(false, true); if (D.robot) robotTouche(m); else DJ.net.send(m); return t;
  };
  const r2 = (v) => +v.toFixed(3);
  // je suis touché
  function recu(m) { const P = P_(); if (!P || P.out || D.fin || P.inv > 0) return; D.coup = m; api.takeDamage(m.d, m.o[0], m.o[2], 'sniper'); }
  // ma vie tombe à zéro (appelé par le jeu à la place de « à terre »)
  M.jeMeurs = function (src) {
    const P = P_(); if (P.out) return; const c = src === 'sniper' ? D.coup : null; P.out = true; P.outT = 1e9; P.reloadT = 0; AU.coupe && AU.coupe(); const msg = { t: 'dm', z: c ? c.z : 'chute', o: c ? c.o : [P.x, P.y + 5, P.z], p: c ? c.p : [P.x, P.y + 1, P.z], v: c ? c.v : [0, -1, 0], w: [P.x, P.y, P.z, P.yaw].map(r2), a: P.acc ? 1 : 0 };
    if (!D.robot) DJ.net.send(msg); tombe(G.me, msg);
  };
  // quelqu'un tombe : qui = numéro du joueur mort
  function tombe(qui, m) {
    const moi = qui === G.me, R = R_(), P = P_(), tete = m.z === 'head', av = 1 - qui, dist = Math.hypot(m.p[0] - m.o[0], m.p[1] - m.o[1], m.p[2] - m.o[2]); let mo;
    if (moi) { if (D.corps) scene.remove(D.corps); mo = D.corps = MD.human(P.look); MD.tient(mo, P.w); mo.position.set(P.x, P.y, P.z); mo.rotation.y = P.yaw; scene.add(mo); D.corpsT = 0; } else { mo = R.model; R.mort = true; R.deadT = 0; R.x = R.tx = m.w[0]; R.y = R.ty = m.w[1]; R.z = R.tz = m.w[2]; mo.position.set(R.x, R.y, R.z); }
    const go = () => { let jb; if (mo.userData.os && !tete && m.z !== 'chute') { mo.updateWorldMatrix(true, true); let c = MD.membre(mo, ...m.o, ...m.v, 400, 1.2); if (!c && m.z === 'jambes') c = { k: Math.round(m.p[0] * 100) % 2 ? 'jambe_l' : 'jambe_r', niv: 0 }; if (c) { DJ.GORE.arrache(mo, c.k, c.niv, { x: m.v[0], z: m.v[2] }, 1.3); if (c.k[0] === 'j') jb = c.k.slice(-1); } } if (mo.userData.os) DJ.GORE.mort(mo, mo.position.x, mo.position.y, mo.position.z, mo.rotation.y, { dx: m.v[0], dz: m.v[2], tete, fort: true, jb }); };
    if (!moi) { if (m.z !== 'chute') { D.tetes[G.me] += tete ? 1 : 0; D.best[G.me] = Math.max(D.best[G.me], dist); D.series++; api.hitmark(true); AU.mort({ K: {}, id: 5 }, { tete, fort: true }, true, { d: Math.min(dist, 30) * 0.5, pan: 0 }); } } else D.series = 0;
    if (G.mode !== 'guest') { D.s[av]++; const fin = D.s[av] >= BUT; if (!D.robot) DJ.net.send({ t: 'ds', s: D.s, fin, m, qui }); marque(fin, qui, m, dist); if (fin) { finale(qui, m, mo, go); return; } } else D.attend = { qui, m, mo, go };
    if (G.mode !== 'guest') { go(); suite(moi, m); }
  }
  function marque(fin, qui, m, dist) { affiche(); const moi = qui === G.me, n = m.z === 'head' ? 'Tir à la tête' : m.z === 'chute' ? 'Chute' : 'Éliminé'; if (!fin) api.banner(moi ? (m.z === 'chute' ? 'Tu es tombé' : 'Éliminé') : m.z === 'chute' ? 'Il est tombé tout seul' : n + (D.series >= 3 ? ' · série de ' + D.series : ''), m.z === 'chute' ? '' : Math.round(dist) + ' m', 2.2); AU.beep(!moi); }
  function suite(moi, m) { if (moi) { D.cam = { t: 0, o: m.o, chute: m.z === 'chute' }; D.retour = m.z === 'chute' ? 1.6 : 3.4; } else D.rretour = 3.4; }
  // score reçu de l'hôte
  function score(m) { D.s = m.s; const a = D.attend; D.attend = null; const dist = Math.hypot(m.m.p[0] - m.m.o[0], m.m.p[1] - m.m.o[1], m.m.p[2] - m.m.o[2]); marque(m.fin, m.qui, m.m, dist); if (!a) return; if (m.fin) finale(a.qui, a.m, a.mo, a.go); else { a.go(); suite(a.qui === G.me, a.m); } }
  M.recoit = function (m) { if (!M.on || G.state !== 'play') return; if (m.t === 'dt') recu(m); else if (m.t === 'dm') tombe(1 - G.me, m); else if (m.t === 'ds') score(m); else if (m.t === 'dr') { const R = R_(); vivant(R); R.x = R.tx = m.x; R.y = R.ty = m.y; R.z = R.tz = m.z; } };
  function vivant(R) { R.mort = false; R.deadT = 0; R.hp = 100; D.rretour = 0; const u = R.model.userData; if (u.chute || u.armeT) { const n = MD.human(u.key); R.model.parent.add(n); R.model.parent.remove(R.model); R.model.remove(R.tag); n.add(R.tag); R.model = n; MD.tient(n, 'veuve'); } }
  function reviens() { const P = P_(); if (D.corps) { scene.remove(D.corps); D.corps = null; } D.cam = null; document.body.classList.remove('cine'); cam.fov = 74; cam.updateProjectionMatrix(); P.out = false; P.down = false; P.hp = 100; P.inv = 1.2; P.vk = P.va = 0; P.ammo.veuve.mag = 5; P.acc = false; $('bAb').classList.remove('lit'); P.sol = true; P.yl = null; api.viser(false); place(P, G.me, 1); if (!D.robot) DJ.net.send({ t: 'dr', x: r2(P.x), y: r2(P.y), z: r2(P.z) }); }

  /* ---------------------------------------------------------------- balle de match : on suit la balle */
  let gBalle = null;
  function balle() { if (!gBalle) { const p = [[0, 0.5], [0.05, 0.46], [0.13, 0.32], [0.19, 0.12], [0.2, 0], [0.2, -0.34], [0.165, -0.42], [0.15, -0.5], [0, -0.5]].map(([r, y]) => new T.Vector2(r, y)); gBalle = new T.LatheGeometry(p.reverse(), 20); gBalle.rotateX(-PI / 2); gBalle.userData.partage = true; } const m = new T.Mesh(gBalle, new T.MeshStandardMaterial({ color: 0xd08a50, metalness: 1, roughness: 0.22, envMap: GFX.envL || GFX.env, envMapIntensity: 1.6 })); m.scale.setScalar(0.10); m.frustumCulled = false; return m; }
  function finale(qui, m, mo, go) {
    D.fin = true; P_().inv = 99; document.body.classList.add('cine'); api.viser(false); const o = new T.Vector3(...m.o), p = new T.Vector3(...m.p), d = p.clone().sub(o), l = d.length(); if (l > 0.01) d.divideScalar(l);
    D.balle = balle(); D.balle.position.copy(o); D.balle.lookAt(p); D.balle.visible = m.z !== 'chute'; scene.add(D.balle); D.fina = { t: 0, qui, o, p, d, l, go, mo, vol: m.z === 'chute' ? 0.1 : cl(1.3 + l * 0.022, 1.5, 3.2), fait: false }; AU.noise && AU.noise(1.6, 300, 0.7, 0.3, 'bandpass', 0, { f2: 1200, att: 0.3 });
  }
  const _v = new T.Vector3(), _w = new T.Vector3(), HAUTV = new T.Vector3(0, 1, 0);
  function camFinale(dt) {
    const F = D.fina; F.t += dt; const k = cl(F.t / F.vol, 0, 1), e = k < 0.12 ? k * 0.25 : 0.03 + (k - 0.12) * 1.1023, s = F.l * Math.min(1, e); cam.fov = 60; cam.updateProjectionMatrix();
    if (k < 1) { D.balle.position.copy(F.o).addScaledVector(F.d, s); D.balle.rotateZ(dt * 40); const a = F.t * 1.1 + 0.6, r = 0.62 - 0.2 * k; _w.crossVectors(F.d, HAUTV).normalize(); cam.position.copy(D.balle.position).addScaledVector(F.d, -r * Math.cos(a * 0.5) - 0.12).addScaledVector(_w, r * 0.8 * Math.sin(a * 0.5) + 0.08); cam.position.y += 0.13; _v.copy(D.balle.position).addScaledVector(F.d, 1.2); cam.lookAt(_v); return; }
    if (!F.fait) { F.fait = true; D.balle.visible = false; F.go(); GFX.shake(0.5); AU.eclate && AU.eclate(2); F.t1 = 0; _w.crossVectors(F.d, HAUTV).normalize(); let best = -1; for (const q of [1, -1]) { for (const g of [0.2, 0.9, 1.6]) { _v.set(F.p.x + _w.x * q * Math.sin(g) * 3 - F.d.x * Math.cos(g) * 3, F.p.y + 0.35, F.p.z + _w.z * q * Math.sin(g) * 3 - F.d.z * Math.cos(g) * 3); const n = _v.clone().sub(F.p), l = n.length(); n.divideScalar(l); const t = Math.min(l, G.L.rayon(F.p.x, F.p.y, F.p.z, n.x, n.y, n.z, l) - 0.2); if (t > best + 0.2) { best = t; F.c = F.p.clone().addScaledVector(n, Math.max(0.5, t)); } } } }
    F.t1 += dt; cam.position.copy(F.c); cam.position.y += F.t1 * 0.12; const u = F.mo.userData.os; if (u && u.spine_03) u.spine_03.getWorldPosition(_v); else _v.copy(F.p); F.vu = F.vu || _v.clone(); F.vu.lerp(_v, Math.min(1, dt * 5)); cam.lookAt(F.vu);
    if (F.t1 > 3.4 && !F.clos) { F.clos = true; M.termine(F.qui === G.me); }
  }
  // place dégagée autour du corps (jamais derrière un mur ni au-dessus d'un toit)
  function libre(P) {
    let b = null, bs = -1; const y = P.y + 0.7; for (const h of [2, 1.1, 0.4]) for (let i = 0; i < 8; i++) { const a = P.yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.785, n = _w.set(Math.sin(a) * 2.6, h, Math.cos(a) * 2.6), l = n.length(); n.divideScalar(l); const t = Math.min(l, G.L.rayon(P.x, y, P.z, n.x, n.y, n.z, l + 0.3) - 0.3), s = t - i * 0.06 + h * 0.12; if (s > bs) { bs = s; b = new T.Vector3(P.x, y, P.z).addScaledVector(n, Math.max(0.4, t)); } } return b;
  }
  M.camera = function (dt) { // renvoie vrai si la caméra est prise en main
    if (!D) return false; if (D.fina) { camFinale(dt); return true; } const P = P_(); if (!P.out || !D.cam) return false;
    const c = D.cam; c.t += dt; document.body.classList.add('cine'); const u = D.corps && D.corps.userData.os; if (u && u.spine_03) u.spine_03.getWorldPosition(_v); else _v.set(P.x, P.y + 1, P.z); c.vu = c.vu || _v.clone(); c.vu.lerp(_v, Math.min(1, dt * 6));
    if (c.chute || c.t < 0.15) { cam.fov = 60; if (!c.p0) c.p0 = libre(P); cam.position.copy(c.p0); } else { const d = Math.hypot(c.o[0] - c.vu.x, c.o[1] - c.vu.y, c.o[2] - c.vu.z); cam.fov = cl((Math.atan(2.6 / d) * 360) / PI, 5, 60) * (1.25 - 0.25 * cl(c.t / 1.2, 0, 1)); cam.position.set(c.o[0], c.o[1] + 0.05, c.o[2]); } // vu par le tireur
    cam.updateProjectionMatrix(); cam.lookAt(c.vu); return true;
  };
  M.termine = function (perdu) {
    const pr = api.prog(), g = !perdu; pr.duel = pr.duel || { v: 0, d: 0, best: 0 }; pr.duel[g ? 'v' : 'd']++; pr.duel.best = Math.max(pr.duel.best || 0, Math.round(D.best[G.me])); const gain = (g ? 2200 : 700) + D.tetes[G.me] * 150; pr.money += gain; pr.stats.earned += gain; api.saveProg(); const s = D.s.slice(), me = G.me, tetes = D.tetes[me], best = Math.round(D.best[me]), tirs = D.tir, name = G.L.M.name, adv = D.seul ? "L'Araignée" : api.NAMES[1 - me];
    api.fin({ gagne: g, titre: name, stats: [['Score', s[me] + ' – ' + s[1 - me]], ['Adversaire', adv], ['Tirs à la tête', tetes], ['Plus long tir', best ? best + ' m' : '—'], ['Balles tirées', tirs], ['Victoires / défaites', pr.duel.v + ' / ' + pr.duel.d], ['Ta part', '+' + gain.toLocaleString('fr-FR') + ' €']] });
  };

  /* ================================================================ chaque image */
  M.position = function (m) { const R = R_(); if (!R || R.mort) return; if (!R.seen) { R.x = m.x; R.y = m.y; R.z = m.z; R.seen = true; } R.tx = m.x; R.ty = m.y; R.tz = m.z; R.tyaw = m.yaw; R.pitch = m.pitch; R.hp = m.hp; R.mv = !!m.mv; R.run = !!m.run; R.acc = !!m.ac; R.lu = !!m.lu; R.rel = !!m.rl; if (m.w && m.w !== R.w && DJ.MAU.WEAP[m.w]) { R.w = m.w; MD.tient(R.model, m.w); } };
  M.adversaire = function (dt) { // interpolation et animation de l'autre tireur
    const R = R_(); if (!R || !R.seen) { if (R) R.model.visible = false; return; } R.model.visible = !(D && D.cam && !D.cam.chute && D.cam.t >= 0.15 && P_().out && !D.fina); R.tag.visible = false; if (R.bagM) R.bagM.visible = false; if (R.mort) return; const k = Math.min(1, dt * 16);
    if (!D.robot) { if (Math.hypot(R.tx - R.x, R.tz - R.z) > 5) { R.x = R.tx; R.z = R.tz; R.y = R.ty; } R.x += (R.tx - R.x) * k; R.z += (R.tz - R.z) * k; R.yaw += wrap(R.tyaw - R.yaw) * k; } R.model.position.set(R.x, R.y, R.z); R.model.rotation.y = R.yaw; if (R.model.userData.probe) R.model.userData.probe.setRGB(1, 1, 1);
    MD.anim(R.model, dt, { mv: R.mv ? (R.run ? 1 : 0.6) : 0, dead: false, deadT: 0, pitch: R.pitch, aim: !R.run, bas: !!R.acc, rel: !!R.rel });
  };
  M.maj = function (dt) {
    if (!M.on || !D) return; const P = P_(), R = R_(), L = G.L; D.t += dt; GFX.zoomK = Math.min(5, 0.7535 / Math.tan((cam.fov * PI) / 360));
    if (P.out && !D.fin) { if (D.retour != null) { D.retour -= dt; if (D.retour <= 0) { D.retour = null; reviens(); } } }
    if (D.robot) robotMaj(D.robot, dt);
    if (R.mort && D.robot && !D.fin) { D.rretour -= dt; if (D.rretour <= 0) { vivant(R); place(R, 1 - G.me, 1); D.robot.reset(); } }
    // l'adversaire : hauteur, posture
    const k = Math.min(1, dt * 14); if (!R.mort) { R.y += (R.ty - R.y) * (Math.abs(R.ty - R.y) > 2.5 ? 1 : k); R.ak += ((R.acc ? 1 : 0) - R.ak) * Math.min(1, dt * 10); }
    const co = [[R.model, R.mort, 'r'], [D.corps, true, 'c']]; for (const [m, mort] of co) if (m && mort && m.userData.chute) { m.userData.dT = (m.userData.dT || 0) + dt; DJ.GORE.suit(m, dt); MD.anim(m, dt, { dead: true, deadT: m.userData.dT }); }
    // reflet dans sa lunette quand il me vise
    const s = D.lueur; s.visible = false; if (R.seen && R.lu && !R.mort && !P.out) {
      const ey = R.y + lerp(1.55, 1.05, R.ak), fx = -Math.sin(R.yaw) * Math.cos(R.pitch), fy = Math.sin(R.pitch), fz = -Math.cos(R.yaw) * Math.cos(R.pitch), x = R.x + fx * 0.55, y = ey, z = R.z + fz * 0.55; _v.set(cam.position.x - x, cam.position.y - y, cam.position.z - z); const d = _v.length(), a = (_v.x * fx + _v.y * fy + _v.z * fz) / d;
      if (a > 0.955 && E.los(L, cam.position.x, cam.position.y, cam.position.z, x, y, z)) { s.visible = true; const q = cl((a - 0.955) / 0.04, 0, 1); s.position.set(x, y, z).addScaledVector(_v, 0.25 / d); s.scale.setScalar((0.25 + d * 0.030) * (0.35 + 0.65 * q) * (0.85 + 0.15 * Math.sin(D.t * 9)) * (P.lu ? 0.5 : 1)); s.material.opacity = 0.25 + 0.75 * q; }
    }
    // récupération
    if (!P.out && now() - P.lastDmg > 5 && P.hp < 100) P.hp = Math.min(100, P.hp + 9 * dt);
  };

  /* ================================================================ le robot : « L'Araignée » */
  function bruit(p) { if (D && D.robot) D.robot.entend(p); }
  M.bruitPas = (fort) => { const r = D && D.robot; if (!r) return; const P = P_(), R = R_(); if (Math.hypot(P.x - R.x, P.z - R.z) < (fort ? 16 : 7)) r.entend(P); };
  function reseau(L, g = 0.625) { // points où l'on peut marcher, en simulant de vrais pas
    const N = [], K = new Map(), cle = (i, j, y) => i + ',' + j + ',' + Math.round(y / 0.9), Q = [], aj = (i, j, y) => { for (const d of [0, 1, -1]) { const q = K.get(i + ',' + j + ',' + (Math.round(y / 0.9) + d)); if (q !== undefined && Math.abs(N[q].y - y) < 0.7) return q; } const n = { i, j, x: (i + 0.5) * g, y, z: (j + 0.5) * g, v: [] }; K.set(cle(i, j, y), N.length); N.push(n); Q.push(N.length - 1); return N.length - 1; };
    const p = { x: 0, y: 0, z: 0 }; for (const s of L.spawns.flat()) { const i = Math.floor(s.x / g), j = Math.floor(s.z / g); p.x = (i + 0.5) * g; p.y = s.y; p.z = (j + 0.5) * g; L.pousse(p, 0.32, 1.7); if (Math.hypot(p.x - (i + 0.5) * g, p.z - (j + 0.5) * g) < 0.15) aj(i, j, L.appui(p.x, s.y, p.z)); }
    for (let q = 0; q < Q.length && N.length < 30000; q++) { const n = N[Q[q]]; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { p.x = n.x; p.y = n.y; p.z = n.z; const tx = n.x + dx * g, tz = n.z + dz * g; let ok = true; for (let k = 1; k <= 3; k++) { p.x += (dx * g) / 3; p.z += (dz * g) / 3; if (L.pousse(p, 0.33, 1.72, 0.38)) { ok = Math.hypot(p.x - (n.x + (dx * g * k) / 3), p.z - (n.z + (dz * g * k) / 3)) < 0.12; if (!ok) break; } const s = L.appui(p.x, p.y, p.z, 0.39, 0.14); if (s < p.y - 0.6) { ok = false; break; } p.y = s; } if (!ok || Math.hypot(p.x - tx, p.z - tz) > 0.2) continue; const m = aj(n.i + dx, n.j + dz, p.y); if (m !== Q[q]) n.v.push(m); } }
    // passages étroits tracés à la main (escalier du clocher)
    for (const v of L.J.voies || []) { let a = -1; v.forEach(([x, y, z], k) => { const m = N.length; N.push({ x, y, z, v: [] }); if (a >= 0) { N[a].v.push(m); N[m].v.push(a); } a = m; if (k === 0 || k === v.length - 1) for (let i = 0; i < m; i++) if (Math.hypot(N[i].x - x, N[i].z - z) < 0.9 && Math.abs(N[i].y - y) < 0.35) { N[i].v.push(m); N[m].v.push(i); } }); }
    // supprime les culs-de-sac sans retour (on y descend, on n'en ressort qu'accroupi)
    const inv = N.map(() => []); N.forEach((n, i) => { for (const v of n.v) inv[v].push(i); }); const ok = new Uint8Array(N.length), F = [0]; ok[0] = 1; for (let i = 0; i < F.length; i++) for (const v of inv[F[i]]) if (!ok[v]) { ok[v] = 1; F.push(v); } for (const n of N) n.v = n.v.filter((v) => ok[v]);
    return N;
  }
  M.reseau = reseau;
  function chemin(N, a, b) { if (a === b) return [b]; const n = N.length, d = new Float32Array(n).fill(1e9), pr = new Int32Array(n).fill(-1), T_ = [[]]; d[a] = 0; const F = [[a]]; for (let c = 0; c < F.length && c < 900; c++) { const l = F[c]; if (!l) continue; for (let k = 0; k < l.length; k++) { const q = l[k]; if (Math.floor(d[q] * 2) !== c) continue; if (q === b) { const o = []; for (let x = b; x !== a; x = pr[x]) o.push(x); return o.reverse(); } for (const v of N[q].v) { const w = d[q] + Math.hypot(N[v].x - N[q].x, N[v].z - N[q].z) + Math.abs(N[v].y - N[q].y) * 0.6 + N[v].ex; if (w < d[v] - 1e-3) { d[v] = w; pr[v] = q; const i = Math.floor(w * 2); (F[i] = F[i] || []).push(v); } } } } return null; }
  const DIFR = [{ reac: 2.2, err: 0.0135, champ: 0.6, relache: 2.6, vit: 0.86, tete: 0.15 }, { reac: 1.15, err: 0.0058, champ: 0.78, relache: 1.7, vit: 1, tete: 0.3 }, { reac: 0.68, err: 0.0030, champ: 0.95, relache: 1.25, vit: 1.12, tete: 0.55 }];
  function robot(L) {
    const N = reseau(L), B = { N, S: DIFR[G.diff] || DIFR[1], P: [], but: null, ch: null, i: 0, st: 'va', t: 0, vu: 0, der: null, derT: -99, cool: 2, aim: 0, tirs: 0, mun: 5, bl: 0, coince: 0 }; for (const n of N) n.ex = 0;
    B.pres = (x, y, z) => { let b = -1, bd = 1e9; for (let i = 0; i < N.length; i++) { const n = N[i], d = (n.x - x) ** 2 + (n.z - z) ** 2 + ((n.y - y) * 2) ** 2; if (d < bd) { bd = d; b = i; } } return b; };
    for (const [x, y, z] of L.postes) { const i = B.pres(x, y, z); if (i >= 0 && Math.hypot(N[i].x - x, N[i].z - z) < 2.5 && Math.abs(N[i].y - y) < 1) B.P.push(i); }
    B.reset = () => { B.ch = null; B.but = null; B.st = 'va'; B.vu = 0; B.aim = 0; B.cool = 1; B.mun = 5; B.hp = 100; R_().hp = 100; }; B.entend = (p) => { B.der = { x: p.x + (RN() - 0.5) * 3, y: p.y || 0, z: p.z + (RN() - 0.5) * 3 }; B.derT = D.t; }; B.hp = 100; return B;
  }
  function robotTouche(m) { const B = D.robot, R = R_(); if (R.mort) return; B.hp -= m.d; R.hp = B.hp; B.entend(P_()); B.vu = Math.max(B.vu, 0.4); B.cool = Math.max(B.cool, 0.4); if (B.st === 'guette' && RN() < 0.7) B.st = 'pars'; if (B.hp <= 0) tombe(1 - G.me, { z: m.z, o: m.o, p: m.p, v: m.v, w: [R.x, R.y, R.z, R.yaw], a: R.acc }); }
  function robotMaj(B, dt) {
    const R = R_(), P = P_(), L = G.L, S = B.S; if (R.mort || D.fin) return; B.t += dt; B.cool -= dt; if (B.bl > 0) { B.bl -= dt; if (B.bl <= 0) B.mun = 5; }
    if (now() - (B.dc || 0) > 6 && B.hp < 100) R.hp = B.hp = Math.min(100, B.hp + 8 * dt);
    const oy = R.y + lerp(HAUTEUR, BAS, R.ak), py = P.y + lerp(1.5, 0.95, P.ak || 0); // voit-il le joueur ?
    const dx = P.x - R.x, dy = py - oy, dz = P.z - R.z, d = Math.hypot(dx, dy, dz), cap = Math.atan2(-dx, -dz), ec = Math.abs(wrap(cap - R.yaw)); B.vt = (B.vt || 0) - dt; if (B.vt <= 0) { B.vt = 0.1; B.libre = !P.out && (E.los(L, R.x, oy, R.z, P.x, py, P.z) || E.los(L, R.x, oy, R.z, P.x, P.y + lerp(1.62, 1.1, P.ak || 0), P.z)); B.haut = !P.out && !P.acc ? false : false; }
    const voit = B.libre && ec < S.champ * (B.vu > 0.3 ? 1.6 : 1); B.vu = cl(B.vu + (voit ? dt * (P.lu ? 1.5 : 1) * (P.mv ? 1.25 : 0.85) * (d < 18 ? 2 : 1) : -dt * 0.5), 0, 2.5); if (voit && B.vu > 0.25) { B.der = { x: P.x, y: P.y, z: P.z }; B.derT = D.t; }
    let mx = 0, mz = 0, vy = R.yaw, vp = 0, acc = 0, lu = 0;
    if (voit && B.vu > 0.25) { // il vise
      vy = cap; vp = Math.asin(cl(dy / d, -1, 1)); lu = d > 9 && B.bl <= 0 ? 1 : 0; if (B.bl <= 0) B.aim += dt; acc = B.st === 'guette' && B.bas ? 1 : 0;
      if (B.aim > S.reac && B.cool <= 0 && B.mun > 0 && B.bl <= 0 && ec < 0.06 && !P.out && P.inv <= 0) robotTire(B, R, P, oy, d);
      if (B.st === 'va' && d > 9 && B.aim > 0.15) { const q = Math.sin(D.t * 1.7) > 0 ? 1 : -1; mx = Math.cos(cap) * q * 0.45; mz = -Math.sin(cap) * q * 0.45; }
    } else {
      B.aim = Math.max(0, B.aim - dt * 1.5);
      if (B.st === 'guette') { // tient son poste, balaie les lignes de tir, s'accroupit pour recharger
        B.g -= dt; acc = B.bas || B.bl > 0 ? 1 : 0; const f = B.der && D.t - B.derT < 9 ? B.der : { x: J2().zone[0] / 2, y: 1, z: J2().zone[1] / 2 }; const a = Math.atan2(-(f.x - R.x), -(f.z - R.z)); vy = a + Math.sin(D.t * 0.55 + B.ph) * (B.der && D.t - B.derT < 9 ? 0.16 : 0.6); vp = Math.atan2((f.y || 0) + 1.2 - oy, Math.hypot(f.x - R.x, f.z - R.z)); lu = B.g < B.g0 - 0.6 && B.bl <= 0 ? 1 : 0; if (B.g <= 0) B.st = 'pars';
      }
      if (B.st === 'pars') { B.st = 'va'; B.ch = null; B.tirs = 0; }
      if (B.st === 'va') {
        if (!B.ch) { // choisit un poste : à bonne distance du dernier contact, pas le même que tout à l'heure
          const f = B.der || { x: P.x, z: P.z }, C = B.P.map((i) => { const n = B.N[i], q = Math.hypot(n.x - f.x, n.z - f.z), e = Math.hypot(n.x - R.x, n.z - R.z); return [i, (q < 14 ? -30 : 0) - Math.abs(q - 38) * 0.5 - e * 0.35 + (i === B.but ? -40 : 0) + n.y * 0.8 + RN() * 22]; }).sort((a, b) => b[1] - a[1]); if (!C.length) return; B.but = C[0][0]; B.ch = chemin(B.N, B.pres(R.x, R.y, R.z), B.but); B.i = 0; if (!B.ch) { B.but = null; B.ph = 0; B.essai = (B.essai || 0) + 1; if (B.essai > 5) { B.essai = 0; place(R, 1 - G.me, 1); } return; }
        }
        const n = B.N[B.ch[B.i]]; if (!n) { B.st = 'guette'; B.ph = RN() * 6; B.g = B.g0 = 4 + RN() * 6; B.bas = RN() < 0.35; } else {
          const ax = n.x - R.x, az = n.z - R.z, e = Math.hypot(ax, az); if (e < 0.35) { B.i++; B.coince = 0; } else { mx = ax / e; mz = az / e; } B.coince += dt; if (B.coince > 2.2) { B.coince = 0; B.ch = null; }
          const c2 = B.der && D.t - B.derT < 3 ? Math.atan2(-(B.der.x - R.x), -(B.der.z - R.z)) : Math.atan2(-mx, -mz); vy = mx || mz ? c2 : R.yaw;
        }
      }
    }
    if (B.mun <= 0 && B.bl <= 0) { B.bl = 3; }
    const v = (acc ? 1.7 : B.der && D.t - B.derT < 5 ? 5.6 : 4.4) * S.vit; R.vx = (R.vx || 0) + (mx * v - (R.vx || 0)) * Math.min(1, dt * 9); R.vz = (R.vz || 0) + (mz * v - (R.vz || 0)) * Math.min(1, dt * 9); if (R.sol === undefined) { R.sol = true; R.vy = 0; } const y0 = R.y; R.y = R.ty; R.acc = acc; M.marche(R, R.vx, R.vz, dt, false); R.choc = 0; if (R.perdu) { R.perdu = false; place(R, 1 - G.me, 1); B.reset(); } R.ty = R.y; R.y = y0; R.tx = R.x; R.tz = R.z;
    R.yaw += wrap(vy - R.yaw) * Math.min(1, dt * (B.vu > 0.25 ? 7 : 5)); R.tyaw = R.yaw = wrap(R.yaw); R.pitch += (vp - R.pitch) * Math.min(1, dt * 8); R.lu = lu; R.mv = Math.hypot(R.vx, R.vz) > 0.5; R.run = Math.hypot(R.vx, R.vz) > 3.5 && !lu;
    if (R.mv && !acc) { B.pas = (B.pas || 0) - Math.hypot(R.vx, R.vz) * dt; if (B.pas <= 0) { B.pas = 2.1; pasLointain(R, d); } }
  }
  function pasLointain(R, d) { if (d > 20) return; const P = P_(), k = (1 - d / 20) ** 2, a = wrap(Math.atan2(-(R.x - P.x), -(R.z - P.z)) - P.yaw); AU.noise && AU.noise(0.07, 420, 1.1, 0.35 * k, 'bandpass', 0, { pan: cl(-Math.sin(a), -1, 1) }); }
  function robotTire(B, R, P, oy, d) {
    const S = B.S, L = G.L, tete = RN() < S.tete, k = (1 + (P.mv ? 1.1 : 0) + (P.run ? 0.8 : 0)) * (B.tirs ? 0.85 : 1.15), g = () => (RN() + RN() + RN() - 1.5) * 1.15, e = S.err * k; B.mun--; B.tirs++; B.aim = S.reac * 0.35; B.cool = S.relache + RN() * 0.8;
    const ty = P.y + (tete ? lerp(1.6, 1.12, P.ak) : lerp(1.2, 0.8, P.ak)); let ux = P.x - R.x, uy = ty - oy, uz = P.z - R.z; const l = Math.hypot(ux, uy, uz); ux = ux / l + g() * e; uy = uy / l + g() * e; uz = uz / l + g() * e; const q = Math.hypot(ux, uy, uz); ux /= q; uy /= q; uz /= q;
    const mur = E.tir(L, R.x, oy, R.z, ux, uy, uz, 140), c = M.touche(P, R.x, oy, R.z, ux, uy, uz, mur), t = c ? c[0] : mur; const p = [R.x + ux * t, oy + uy * t, R.z + uz * t], o = [R.x - Math.sin(R.yaw) * 0.9, oy - 0.08, R.z - Math.cos(R.yaw) * 0.9]; api.remoteShot({ w: 'veuve', a: [...o, ...p].map(r2), n: [E.hitN.x, E.hitN.y, E.hitN.z] }); if (B.tirs >= 2 && RN() < 0.75) B.st = 'pars'; if (c) recu({ t: 'dt', z: c[1], d: vie[c[1]], o: [R.x, oy, R.z].map(r2), p: p.map(r2), v: [ux, uy, uz].map(r2) });
  }
  // une balle qui passe près : sifflement
  M.siffle = function (a, b) { const c = cam.position, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l2 = dx * dx + dy * dy + dz * dz || 1, k = cl(((c.x - a[0]) * dx + (c.y - a[1]) * dy + (c.z - a[2]) * dz) / l2, 0, 1), d = Math.hypot(a[0] + dx * k - c.x, a[1] + dy * k - c.y, a[2] + dz * k - c.z); if (d < 4 && k > 0.02 && AU.noise) { const v = (1 - d / 4) * 0.5; AU.noise(0.16, 3800, 3, v, 'bandpass', 0, { f2: 900 }); GFX.shake(0.12 * v); } };
  M.etat = () => D;
})();
