/* DOUBLE JEU — morts et sang : chutes physiques simulées dans Blender, armes lâchées, flaques qui s'étalent,
   éclaboussures sur les murs, morceaux.  Tout est purement visuel : chaque téléphone le calcule de son côté. */
(function () {
  'use strict';
  const DJ = window.DJ, T = THREE, A = DJ.A, GFX = DJ.GFX, E = DJ.E, MD = DJ.MD, AU = DJ.AU;
  const GO = (DJ.GORE = { niveau: 1 }); // 1 : violence complète, 0 : réduite
  const R = Math.random, _v = new T.Vector3(), _w = new T.Vector3(), _q = new T.Quaternion(), _q2 = new T.Quaternion(), _m = new T.Matrix4(), _c = new T.Color();
  let clips = null, morceaux = null, taches = null, L = null, scene = null, pret = null;
  const CELL = () => DJ.CELL;

  /* ------------------------------------------------------------ chargement */
  GO.charge = function () {
    if (pret) return pret;
    const bin = fetch('assets/morts.bin?v=11').then((r) => r.arrayBuffer()).then((b) => {
      let u = new Uint8Array(b); if (u[0] === 0x1f) u = T.gunzip(u); const dv = new DataView(u.buffer, u.byteOffset), n = dv.getUint32(0, true), J = JSON.parse(new TextDecoder().decode(u.subarray(4, 4 + n))), o0 = 4 + n, no = J.os.length; clips = {};
      for (const k in J.clips) {
        const C = J.clips[k], ts = new Float32Array(C.n), tr = [], P = new Float32Array(C.n * 3); for (let i = 0; i < C.n; i++) ts[i] = i / J.fps;
        const a = new Int16Array(u.slice(o0 + C.o, o0 + C.o + C.n * (no * 4 + 3) * 2).buffer);
        for (let j = 0; j < no; j++) { const q = new Float32Array(C.n * 4); for (let i = 0; i < C.n; i++) for (let l = 0; l < 4; l++) q[i * 4 + l] = a[(i * no + j) * 4 + l] / 32767; tr.push(new T.QuaternionKeyframeTrack(J.os[j] + '.quaternion', ts, q)); }
        const b0 = C.n * no * 4; for (let i = 0; i < C.n * 3; i++) P[i] = a[b0 + i] / 4096; tr.push(new T.VectorKeyframeTrack('pelvis.position', ts, P));
        clips[k] = { clip: new T.AnimationClip(k, (C.n - 1) / J.fps, tr), pts: C.pts, fin: C.fin, P, n: C.n, fps: J.fps };
      }
    });
    const tx = A.texture('sang.webp', false, A.q >= 1 ? 1 : 0.5, false).then((t) => { t.premultiplyAlpha = false; taches = t; });
    const gl = A.modele('gore').then((g) => { morceaux = {}; g.scene.traverse((o) => { if (o.isMesh) { o.geometry.userData.partage = true; morceaux[o.name.replace(/_\d+$/, '')] = o; } }); });
    return (pret = Promise.all([bin, tx, gl]).then(() => { GO.pret = true; }).catch((e) => { console.warn('sang', e); pret = null; }));
  };
  GO.clip = (k) => clips && clips[k];

  /* ------------------------------------------------------------ taches : un seul lot instancié, éclairé comme le décor */
  const N = 260; let im = null, aT = null, ti = 0; const pousse = [];
  function lot() {
    const g = new T.PlaneGeometry(2, 2); aT = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4); aT.setUsage(T.DynamicDrawUsage); g.setAttribute('aT', aT); g.userData.partage = true;
    const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, envMap: GFX.envL || GFX.env, envMapIntensity: 1.4 });
    A.patche(m, {}); m.defines.SANG = ''; m.userData.partage = true; const base = m.onBeforeCompile;
    m.onBeforeCompile = (s) => {
      base(s); s.uniforms.uSang = { value: taches };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aT;varying vec4 vT;varying vec2 vU;varying vec3 vTx,vTy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=aT;vU=(uv+vec2(mod(aT.x,4.),1.-floor(aT.x/4.)))/vec2(4.,2.);vTx=normalize(normalMatrix*mat3(instanceMatrix)*vec3(1.,0.,0.));vTy=normalize(normalMatrix*mat3(instanceMatrix)*vec3(0.,1.,0.));');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uSang;varying vec4 vT;varying vec2 vU;varying vec3 vTx,vTy;vec4 gS;')
        .replace('#include <color_fragment>', 'gS=texture2D(uSang,vU);{float a=smoothstep(.35,.6,gS.a)*vT.w;if(a<.02)discard;float h=smoothstep(.02,.22,gS.b);vec3 fr=mix(vec3(.125,.0015,.002),vec3(.056,.0006,.001),h),se=mix(vec3(.052,.004,.003),vec3(.020,.0012,.0012),h);diffuseColor=vec4(mix(fr,se,vT.y),a*mix(.86,.985,h));}')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+((gS.r-.5)*2.*vTx+(gS.g-.5)*2.*vTy)*.42);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>').replace('#include <lights_physical_fragment>', 'roughnessFactor=mix(.16,.46,vT.y);\n#include <lights_physical_fragment>\nmaterial.specularColor*=vec3(.62,.42,.40);').replace('#include <opaque_fragment>','{float q=dot(reflectedLight.indirectSpecular,vec3(.333));reflectedLight.indirectSpecular*=.10+.40*smoothstep(.25,1.2,q);}outgoingLight=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse+reflectedLight.directSpecular+reflectedLight.indirectSpecular;\n#include <opaque_fragment>');
    };
    const k0 = m.customProgramCacheKey; m.customProgramCacheKey = () => k0() + '|sang';
    im = new T.InstancedMesh(g, m, N); im.frustumCulled = false; im.renderOrder = 1; im.userData.partage = true; vide();
  }
  function vide() { _m.makeScale(0, 0, 0); for (let i = 0; i < N; i++) im.setMatrixAt(i, _m); im.instanceMatrix.needsUpdate = true; pousse.length = 0; ti = 0; }
  const o3 = new T.Object3D();
  function pose(i, p, n, s, rot) { o3.position.set(p.x + n.x * 0.008, p.y + n.y * 0.008, p.z + n.z * 0.008); o3.up.set(0, 1, 0); if (Math.abs(n.y) > 0.9) { o3.rotation.set(-Math.PI / 2 * Math.sign(n.y), 0, 0); } else o3.lookAt(o3.position.x + n.x, o3.position.y + n.y, o3.position.z + n.z); o3.rotateZ(rot); o3.scale.set(s, s, 1); o3.updateMatrix(); im.setMatrixAt(i, o3.matrix); im.instanceMatrix.needsUpdate = true; }
  // tache : case de la planche (0-1 flaque, 2-3 éclat, 4 gerbe, 5 coulures, 6 gouttes, 7 traînée)
  GO.tache = function (c, p, n, s, rot = R() * 6.28, duree = 0) {
    if (!im || !GO.pret) return; const i = ti; ti = (ti + 1) % N; for (let k = pousse.length - 1; k >= 0; k--) if (pousse[k].i === i) pousse.splice(k, 1);
    aT.setXYZW(i, c, 0, 0, 1); aT.needsUpdate = true; pose(i, p, n, duree ? s * 0.12 : s, rot); pousse.push({ i, p: p.clone(), n: { x: n.x, y: n.y, z: n.z }, s, rot, t: 0, d: duree, sec: 14 + R() * 10 });
  };
  // sur un mur : seulement un vrai mur (pas une colonne ni un meuble), et la tache ne dépasse pas de l'angle
  const vraiMur = (x, z, y) => { const c = CELL(); return L.libre ? L.mur(x, z, y) : L.murV(L.ch(Math.floor(x / c), Math.floor(z / c))); };
  function auMur(c, p, n, s, rot, d) {
    if (!vraiMur(p.x - n.x * 0.12, p.z - n.z * 0.12, p.y)) return false; const q = p.clone(), tx = -n.z, tz = n.x; const ok = (k) => vraiMur(q.x - n.x * 0.12 + tx * k, q.z - n.z * 0.12 + tz * k, q.y) && !vraiMur(q.x + n.x * 0.12 + tx * k, q.z + n.z * 0.12 + tz * k, q.y); const r = s * 0.78;
    for (let i = 0; i < 4; i++) { const a = ok(r), b = ok(-r); if (a && b) break; if (!a && !b) { s *= 0.6; break; } const m = (a ? 1 : -1) * r * 0.35; q.x += tx * m; q.z += tz * m; if (i === 3) s *= 0.7; }
    GO.tache(c, q, n, s, rot, d); return true;
  }
  const HAUT = { x: 0, y: 1, z: 0 };
  // hauteur du sol / de l'obstacle sous un point
  function haut(x, y, z) { if (L.libre) return L.sol(x, y, z); const c = CELL(), cx = Math.floor(x / c), cz = Math.floor(z / c); if (cx < 0 || cz < 0 || cx >= L.W || cz >= L.H) return 99; const h = L.solid[cz * L.W + cx]; return h > 0 ? h : 0; }
  GO.haut = haut;
  const plein = (x, y, z) => haut(x, y + 0.35, z) > y + 0.3;

  /* ------------------------------------------------------------ gouttes et brume */
  let ps = null; const lum = (x, z) => { if (L.clarte) return Math.max(0.12, Math.min(1.3, 0.25 + L.clarte(x, z) * 1.5)); return 0.7; };
  function goutte(p, vx, vy, vz, s, k, vie) { ps.emit(p.x, p.y, p.z, vx, vy, vz, vie || 0.5 + R() * 0.45, s, s * 0.55, 0.105 * k, 0.003 * k, 0.003 * k, 0.95, 0.25, 9.8); }
  function gerbe(p, d, n, f, k) { for (let i = 0; i < n; i++) { const a = 0.35 + R() * 1.1; goutte(p, (d.x * a + (R() - 0.5) * 0.9) * f, (d.y * a + (R() - 0.32) * 0.95) * f, (d.z * a + (R() - 0.5) * 0.9) * f, 0.022 + R() * R() * 0.055, k); } }
  function brume(p, d, k, s = 1) { for (let i = 0; i < 3; i++) ps.emit(p.x, p.y, p.z, d.x * (0.6 + R()) + (R() - 0.5) * 0.7, 0.2 + R() * 0.5, d.z * (0.6 + R()) + (R() - 0.5) * 0.7, 0.28 + R() * 0.25, 0.12 * s, 0.55 * s, 0.10 * k, 0.004 * k, 0.004 * k, 0.36, 3, 1.5); }

  /* impact sur un corps : p (point), d (direction de la balle), force 0..2 */
  GO.touche = function (p, d, force = 0.5, tete) {
    if (!GO.pret || !L) return; const k = lum(p.x, p.z), co = GO.niveau;
    gerbe(p, d, Math.round((co ? 12 : 5) + force * (co ? 16 : 3)), 2.2 + force * 1.8, k); brume(p, d, k, 0.8 + force * 0.4); if (co) gerbe(p, { x: -d.x, y: 0.2, z: -d.z }, 5, 1.6, k);
    // le mur derrière prend la gerbe
    const l = 1.6 + force * 1.8, t = E.tir(L, p.x, p.y, p.z, d.x, d.y, d.z, l);
    if (t < l - 0.01 && t > 0.05) { const n = { x: E.hitN.x, y: E.hitN.y, z: E.hitN.z }; _w.set(p.x + d.x * t, p.y + d.y * t, p.z + d.z * t); if (Math.abs(n.y) < 0.5) { const s = (0.28 + R() * 0.25 + force * 0.32) * (0.8 + t * 0.25) * (co ? 1 : 0.55); const vm = auMur(R() < 0.5 ? 2 : 3, _w, n, s); if (vm && co && (force > 0.7 || R() < 0.35)) auMur(5, _w, n, s * 1.05, (R() - 0.5) * 0.08, 5); } else GO.tache(2 + (R() < 0.5 ? 0 : 1), _w, n, 0.4 + force * 0.3); }
    if (R() < 0.35 + force * 0.5) { const q = 0.4 + R() * (0.8 + force); _w.set(p.x + d.x * q + (R() - 0.5) * 0.5, 0, p.z + d.z * q + (R() - 0.5) * 0.5); const h = haut(_w.x, p.y, _w.z); if (h < p.y - 0.2) { _w.y = h; GO.tache(R() < 0.6 ? 6 : 2, _w, HAUT, 0.3 + force * 0.35); } }
  };

  /* ------------------------------------------------------------ morceaux et armes qui tombent */
  const corps = [], MAXC = 34; let matG = null;
  function ajoute(o, p, v, w, r, opt) { if (corps.length >= MAXC) { let i = corps.findIndex((c) => !c.arme && !c.membre); if (i < 0) i = corps.findIndex((c) => !c.arme); const c = corps.splice(i < 0 ? 0 : i, 1)[0]; scene.remove(c.o); if (c.fin) c.fin(); } o.position.copy(p); scene.add(o); corps.push(Object.assign({ o, vx: v.x, vy: v.y, vz: v.z, w, r, t: 0, calme: false, tr: 0, ch: 0 }, opt)); }
  function morceau(n, s) { const src = morceaux[n]; if (!src) return null; if (!matG) { matG = MD.matiere(src.material); matG.roughness *= 1.35; matG.envMapIntensity = 0.45; matG.color.setRGB(0.92, 0.80, 0.80); } const o = new T.Mesh(src.geometry, matG); o.userData.partage = true; if (s) o.scale.setScalar(s); return o; }
  GO.morceau = morceau;
  function eclats(p, d, noms, f) { for (const n of noms) { const o = morceau(n, 0.85 + R() * 0.35); if (o) { o.quaternion.set(R(), R(), R(), R()).normalize(); ajoute(o, p, { x: d.x * f * R() + (R() - 0.5) * f * 0.9, y: 1.2 + R() * f * 0.8, z: d.z * f * R() + (R() - 0.5) * f * 0.9 }, new T.Vector3((R() - 0.5) * 18, (R() - 0.5) * 18, (R() - 0.5) * 18), n === 'cotes' ? 0.05 : 0.025, { sang: true }); } } }
  const X1 = new T.Vector3(1, 0, 0);
  function simule(dt) {
    for (let i = corps.length - 1; i >= 0; i--) {
      const c = corps[i], o = c.o, p = o.position; if (c.calme) continue; c.t += dt;
      const pas = Math.min(4, Math.max(1, Math.ceil(dt * 90))), h = dt / pas;
      for (let k = 0; k < pas; k++) {
        c.vy -= 12 * h; const nx = p.x + c.vx * h, nz = p.z + c.vz * h; if (plein(nx, p.y, nz)) { if (c.sang && !c.mur && Math.hypot(c.vx, c.vz) > 1.5) { c.mur = true; const n = { x: 0, y: 0, z: 0 }; if (plein(nx, p.y, p.z)) n.x = -Math.sign(c.vx); else n.z = -Math.sign(c.vz); const q = E.tir(L, p.x, p.y, p.z, -n.x, 0, -n.z, 1); if (q < 0.9) { _w.set(p.x - n.x * q, p.y, p.z - n.z * q); auMur(5, _w, n, 0.28, 0, 3); } } c.vx *= -0.3; c.vz *= -0.3; } else { p.x = nx; p.z = nz; }
        p.y += c.vy * h; if (p.y < c.r - 0.3) { c.calme = true; o.visible = false; break; } const s = haut(p.x, p.y + 0.3, p.z) + c.r;
        if (p.y < s && s < p.y + 0.6) { const v = -c.vy; p.y = s; c.vy = v > 1 ? v * (c.arme ? 0.22 : 0.18) : 0; c.vx *= 0.55; c.vz *= 0.55; c.w.multiplyScalar(0.5); if (v > 1.2 && c.ch < 3) { c.ch++; const di = Math.hypot(p.x - E.cam.x, p.z - E.cam.z); if (c.arme) AU.metalChute && AU.metalChute(di); else { if (c.ch < 3) { _w.set(p.x, s - c.r, p.z); GO.tache(R() < 0.5 ? 6 : 2, _w, HAUT, 0.16 + R() * 0.16); } AU.chair && AU.chair(di); } } c.sol = true; }
      }
      const a = c.w.length(); if (a > 0.05) { _q.setFromAxisAngle(_v.copy(c.w).divideScalar(a), a * dt); o.quaternion.premultiply(_q); }
      if (c.coude) { const x = c.coude, a = 0.42 * Math.sin(c.t * 12) * Math.exp(-c.t * 1.7); x.b.quaternion.setFromAxisAngle(x.ax, a).multiply(x.q0); }
      if (c.sol && (c.arme || c.plat)) { // l'arme (ou le membre) se couche à plat
        _v.copy(c.plat || X1).applyQuaternion(o.quaternion); _w.set(0, _v.y < 0 ? -1 : 1, 0); _q2.setFromUnitVectors(_v, _w); _q2.multiply(o.quaternion); o.quaternion.slerp(_q2, Math.min(1, dt * 14));
      }
      if (c.sang && !c.sol) { c.tr -= dt; if (c.tr <= 0) { c.tr = 0.03; goutte(p, c.vx * 0.2, c.vy * 0.2, c.vz * 0.2, 0.03 + R() * 0.02, lum(p.x, p.z), 0.5); } }
      if (c.sol && Math.hypot(c.vx, c.vz) < 0.05 && a < 0.4 && c.t > (c.membre ? 1.6 : 0.8) || c.t > 5) c.calme = true;
      if (c.bout && c.sol && !c.flq && c.t > 0.7) { c.flq = true; c.bout.getWorldPosition(_v); _v.y = haut(_v.x, _v.y, _v.z); GO.tache(R() < 0.5 ? 0 : 1, _v.clone(), HAUT, 0.30 + R() * 0.14, R() * 6.28, 5); }
    }
  }
  GO.lache = function (u, d, f = 1) { // l'arme quitte la main
    const h = u.os && u.os.arme; if (!h || !h.children.length || u.armeT) return; const w = h.children[0]; u.armeT = true; if (u.flash) u.flash.visible = false; w.updateWorldMatrix(true, true); const s = new T.Vector3(), p = new T.Vector3(), q = new T.Quaternion(); w.matrixWorld.decompose(p, q, s); h.remove(w); w.scale.copy(s); w.quaternion.copy(q);
    ajoute(w, p, { x: d.x * 1.3 * f + (R() - 0.5), y: 1.1 + R() * 0.8 * f, z: d.z * 1.3 * f + (R() - 0.5) }, new T.Vector3((R() - 0.5) * 9, (R() - 0.5) * 7, (R() - 0.5) * 9), 0.028, { arme: true });
  };

  /* ------------------------------------------------------------ mort d'un personnage */
  const libre = (x, y, z, X, Z) => { const dx = X - x, dz = Z - z, d = Math.hypot(dx, dz); if (d < 0.05) return true; return !plein(X, y, Z) && E.rayWorld(L, x, y + 0.45, z, dx / d, 0, dz / d, d + 0.12) >= d + 0.1; };
  function tient(k, x, y, z, yaw, s) { const C = clips[k], c = Math.cos(yaw), n = Math.sin(yaw); let ok = 0; for (const [px, pz] of C.pts) if (libre(x, y, z, x + (px * c + pz * n) * s, z + (-px * n + pz * c) * s)) ok++; return ok / C.pts.length; }
  // i : { dx, dz (sens du tir), tete, fort (gros calibre), boum, muet }
  GO.mort = function (m, x, y, z, yaw, i) {
    const u = m.userData, s = u.root ? u.root.scale.x : 1; if (!clips) return null; let d = Math.hypot(i.dx || 0, i.dz || 0); const dx = d > 0.01 ? i.dx / d : Math.sin(yaw), dz = d > 0.01 ? i.dz / d : Math.cos(yaw);
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), av = dx * fx + dz * fz, dr = dx * Math.cos(yaw) - dz * Math.sin(yaw), face = Math.atan2(dx, dz), dos = face + Math.PI; // yaw pour tomber en arrière / en avant dans le sens du tir
    let L1; const pick = (...a) => a.map((k) => [k[0], k[1], R() * (k[2] || 1)]).sort((p, q) => q[2] - p[2]);
    if (i.boum) L1 = av < 0 ? pick(['vol1', face]) : pick(['vol2', dos]);
    else if (i.jb) L1 = i.jb === 'l' ? pick(['gauche', yaw, 1.6], ['avant1', dos, 0.8]) : pick(['droite', yaw, 1.6], ['avant1', dos, 0.8]);
    else if (i.exs) L1 = pick(['tas', yaw, 1.2], ['avant1', yaw], ['genoux', yaw, u.mb && u.mb.bras_l == null ? 1 : 0]);
    else if (i.muet) L1 = pick(['tas', yaw], ['genoux', yaw, 0.7]);
    else if (i.tete) L1 = av < 0.2 ? pick(['tete1', face, 1.3], ['tete2', yaw], ['arriere1', face, 0.6]) : pick(['avant1', dos], ['tete2', yaw], ['tas', yaw, 0.7]);
    else if (av < -0.45) L1 = i.fort ? pick(['arriere1', face, 1.5], ['arriere2', face], ['vol1', face, i.pres ? 1.6 : 0]) : pick(['arriere1', face], ['arriere2', face], ['ventre', yaw, 0.9], ['genoux', yaw, 0.9], ['gauche', yaw, 0.5], ['droite', yaw, 0.5]);
    else if (av > 0.45) L1 = pick(['avant1', dos, 1.2], ['tas', yaw, 0.5], ['ventre', dos, 0.7]);
    else L1 = dr < 0 ? pick(['gauche', yaw, 1.4], ['arriere2', face], ['tas', yaw, 0.6]) : pick(['droite', yaw, 1.4], ['arriere2', face], ['tas', yaw, 0.6]);
    let ch = null, best = 0; const essai = (k, a) => { const t = tient(k, x, y, z, a, s); if (t > best + 0.01) { best = t; ch = [k, a]; } return t > 0.99; };
    let ok = false; for (const [k, a, w] of L1) if (w > 0 && (ok = essai(k, a))) break;
    if (!ok && av < 0.3) { // un mur juste derrière : il glisse contre
      const t = E.rayWorld(L, x, y + 0.9, z, dx, 0, dz, 1.5); if (t < 1.4 && Math.abs(E.hitN.y) < 0.5) { const a = Math.atan2(-E.hitN.x, -E.hitN.z), r = t * Math.abs(dx * E.hitN.x + dz * E.hitN.z) - 0.42 * s; ch = ['mur1', a]; ok = true; ch.gx = -E.hitN.x * r; ch.gz = -E.hitN.z * r; _w.set(x + dx * t, y + 1.25, z + dz * t); const n = { x: E.hitN.x, y: 0, z: E.hitN.z }; if (!i.muet) { auMur(3, _w, n, 0.55); _w.y = y + 0.72; auMur(7, _w, n, 0.62, 0, 0.8); } } }
    if (!ok) for (const k of ['tas', 'genoux', 'tete2', 'avant1', 'arriere2', 'gauche', 'droite']) { for (const a of [yaw, yaw + 1.57, yaw - 1.57, yaw + 3.14]) if ((ok = essai(k, a))) break; if (ok) break; }
    if (!ch) ch = ['tas', yaw];
    const M = (u.chute = { k: ch[0], yaw: ch[1], gx: ch.gx || 0, gz: ch.gz || 0, C: clips[ch[0]], x, y, z, s, i, t: 0, dx, dz, spurt: 0, flaque: false, imp: false });
    if (!i.muet && !i.exs) {
      const kf = GO.niveau, pt = _v.set(x, y + (i.tete ? 1.62 : 1.15) * s, z).clone(); GO.touche(pt, { x: dx, y: 0.1, z: dz }, i.fort || i.boum ? 1.6 : 0.9, i.tete); if (kf) { const k = lum(x, z); gerbe(pt, { x: dx, y: 0.35, z: dz }, i.fort || i.tete ? 46 : 22, 3.4, k); }
      if (kf && u.os) {
        if (i.tete && (i.fort || i.boum)) coupe(u, 'head', 'cou', M), eclats(pt, { x: dx, z: dz }, ['crane', 'cervelle', 'chair3', 'oeil', 'chair3', 'chair1'], 4.2), AU.eclate && AU.eclate(Math.hypot(x - E.cam.x, z - E.cam.z));
        else if (i.boum) { const ch2 = ['jambe_l', 'jambe_r', 'bras_l', 'bras_r', 'tete'].sort(() => R() - 0.5).slice(0, i.pres ? 3 : 1); for (const o of ch2) if (o === 'tete') coupe(u, 'head', 'cou', M); else GO.arrache(m, o, R() < 0.5 ? 0 : 1, { x: dx, z: dz }, 1.5); eclats(pt, { x: dx, z: dz }, ['os', 'chair1', 'chair2', 'chair3', 'cotes', 'chair1'].slice(0, i.pres ? 6 : 3), 6); }
        else if (i.fort && i.pres) eclats(pt, { x: dx, z: dz }, ['chair3', 'chair1', 'chair2'], 4);
      }
    }
    M.lache = 0.05 + R() * 0.12; return M;
  };
  /* ------------------------------------------------------------ membre arraché : k = bras_l…, niv 0 haut / 1 bas, d = sens du tir */
  const jets = [], _x = new T.Vector3();
  GO.arrache = function (m, k, niv, d, f = 1) {
    const u = m.userData, bras = k[0] === 'b'; if (!u.os || !GO.pret || !scene) return false; const di0 = Math.hypot(m.position.x - E.cam.x, m.position.z - E.cam.z);
    if (bras) { GO.lache(u, d, 1.4); if (u.grn) u.grn.visible = false; if (u.bou) lacheBou(m, u, d); }
    if (!GO.niveau) { AU.eclate && AU.eclate(di0); return true; }
    const q = MD.coupe(m, k, niv); if (!q) return false; const e = Math.min(1.5, (q.r * 0.94) / (q.bras ? 0.062 : 0.095)), l = lum(m.position.x, m.position.z);
    // moignon : chair, os brisé qui dépasse
    if (u.moi && u.moi[k]) { u.moi[k].parent.remove(u.moi[k]); } const st = morceau(q.bras ? 'moi_bras' : 'moi_jambe', e); st.position.copy(q.at); st.quaternion.setFromUnitVectors(Z1, q.ax); q.os.add(st); (u.moi = u.moi || {})[k] = st; st.updateWorldMatrix(true, false);
    for (let i = jets.length - 1; i >= 0; i--) if (jets[i].u === u && jets[i].k === k) jets.splice(i, 1); const j = { m: st, t: 0, u, k, tr: 0, d: 5, f: q.bras ? 1 : 1.25 }; jets.push(j); (u.jets = u.jets || []).push(j);
    // l'autre bout, collé au membre qui vole
    const bo = morceau(q.bras ? 'bout_bras' : 'bout_jambe', e); bo.position.copy(q.at); bo.quaternion.setFromUnitVectors(Z1, _x.copy(q.ax).negate()); q.rac.add(bo);
    const p = q.grp.position.clone(), o = _x.set(p.x - m.position.x, 0, p.z - m.position.z), h = o.length() || 1; o.multiplyScalar(1 / h); const vf = (q.bras ? 3.4 : 2.4) * f; const v = { x: d.x * vf * (0.7 + R() * 0.5) + o.x * 1.3 + (R() - 0.5), y: (q.bras ? 2.5 : 1.7) + R() * 1.2, z: d.z * vf * (0.7 + R() * 0.5) + o.z * 1.3 + (R() - 0.5) };
    ajoute(q.grp, p, v, new T.Vector3((R() - 0.5) * 6 + d.z * 7, (R() - 0.5) * 9, (R() - 0.5) * 6 - d.x * 7), (q.bras ? 0.052 : 0.080) * q.s * (niv ? 0.85 : 1), { sang: true, membre: true, plat: q.pl, bout: bo, fin: q.fin, coude: q.coude ? { b: q.coude, q0: q.coude.quaternion.clone(), ax: q.pl.clone().applyQuaternion(q.rac.quaternion.clone().invert()).normalize() } : null });
    // gerbe, brume, lambeaux, mur
    st.getWorldPosition(_v); const w = _v.clone(), dd = { x: d.x, y: 0.22, z: d.z }; gerbe(w, dd, 54, 3.6 * f, l); gerbe(w, { x: o.x * 0.6 - d.x * 0.4, y: 0.7, z: o.z * 0.6 - d.z * 0.4 }, 22, 2.4, l); brume(w, dd, l, 1.5); GO.touche(w, dd, 1.7); eclats(w, d, ['chair3', 'chair1', 'chair3', R() < 0.5 ? 'os' : 'chair2'], 3.6);
    for (let i = 0; i < 3; i++) { _w.set(w.x + d.x * (0.3 + i * 0.5) + (R() - 0.5) * 0.7, 0, w.z + d.z * (0.3 + i * 0.5) + (R() - 0.5) * 0.7); const y = haut(_w.x, w.y, _w.z); if (y < w.y - 0.2) { _w.y = y; GO.tache([6, 2, 3][i], _w, HAUT, 0.42 + R() * 0.35); } }
    AU.arrache && AU.arrache(di0); return true;
  };
  // prépare tout pendant les premières images de la mission (aucun à-coup au premier membre arraché)
  const file = []; let tiede = null, mode = null; GO.prepare = (m) => { if (m.userData.os) file.push(...MD.chauffe(m)); };
  function prechauffe() {
    if (tiede) { if (tiede.t-- <= 0) { for (const o of tiede.L) { scene.remove(o); if (o.skeleton) o.skeleton.dispose(); } tiede = null; } return; } if (mode !== GFX.post) { if (mode !== null) file.push(...MD.rechauffe()); mode = GFX.post; } if (!file.length || !GO.pret || !scene) return;
    const x = file.shift()(); if (!x) return; tiede = { t: 2, L: [x] }; const y = morceau('moi_bras', 1e-4); if (y) { y.frustumCulled = false; tiede.L.push(y); } for (const o of tiede.L) { o.position.set(E.cam.x, E.cam.y - 0.6, E.cam.z); scene.add(o); }
  }
  const Z1 = new T.Vector3(0, 1, 0); // axe des moignons (+z dans Blender)
  function lacheBou(m, u, d) { const b = u.bou, p = new T.Vector3(), q = new T.Quaternion(); b.updateWorldMatrix(true, false); b.getWorldPosition(p); b.getWorldQuaternion(q); const r = b.scale.x; m.remove(b); u.bou = null; b.quaternion.copy(q); b.scale.setScalar(r); if (b.children.length) ajouteBou(b, p, { dx: d.x, dz: d.z }); }
  // les artères battent : jets saccadés qui faiblissent, traces au sol
  function majJets(dt) {
    for (let i = jets.length - 1; i >= 0; i--) {
      const j = jets[i]; j.t += dt; let p = j.m, vu = true; while (p.parent) { if (!p.visible) vu = false; p = p.parent; } if (j.t > j.d || p !== scene) { jets.splice(i, 1); continue; } if (!vu || !GO.niveau) continue;
      const k = 1 - j.t / j.d, b = Math.pow(Math.max(0, Math.sin(j.t * (12 - 5 * (1 - k)))), 1.5), f = (0.25 + b) * (0.35 + 0.65 * k) * j.f; j.m.getWorldPosition(_v); const l = lum(_v.x, _v.z), o = _v.clone(); _w.copy(j.axe || Z1).applyQuaternion(j.m.getWorldQuaternion(_q)); const d = _w.clone();
      let n = dt * (30 + 190 * b * k); n = Math.floor(n) + (R() < n % 1 ? 1 : 0); for (let a = 0; a < n; a++) goutte(o, d.x * 3.1 * f + (R() - 0.5) * 0.55, d.y * 3.1 * f + (R() - 0.5) * 0.55 + 0.3 * f, d.z * 3.1 * f + (R() - 0.5) * 0.55, 0.026 + R() * 0.034, l, 0.75);
      j.tr -= dt; if (j.tr <= 0) { j.tr = 0.16 + R() * 0.14; _w.set(o.x + d.x * f * R() * 0.9 + (R() - 0.5) * 0.25, 0, o.z + d.z * f * R() * 0.9 + (R() - 0.5) * 0.25); const y = haut(_w.x, o.y, _w.z); if (y < o.y + 0.1) { _w.y = y; GO.tache(R() < 0.75 ? 6 : 2, _w, HAUT, 0.16 + R() * 0.2 * (0.4 + k)); } }
    }
  }
  function coupe(u, os, g, M) {
    const b = u.os[os]; if (!b || b.userData.coupe) return; b.userData.coupe = true; const m = morceau(g); b.scale.setScalar(0.001);
    if (m) { m.position.copy(b.position); if (os !== 'head') { _v.copy(b.position).normalize(); m.quaternion.setFromUnitVectors(HAUTV, _v); if (os.startsWith('lower')) m.scale.setScalar(0.72); m.position.addScaledVector(_v, -0.01); } else { m.position.y -= 0.012; m.scale.setScalar(1.02); } b.parent.add(m); const j = { m, t: 0, u, k: os, tr: 0, d: 2.6, f: 1.1, axe: HAUTV }; jets.push(j); (u.jets = u.jets || []).push(j); }
  }
  const HAUTV = new T.Vector3(0, 1, 0);
  // avance la chute ; renvoie vrai tant que ça bouge
  GO.suit = function (m, dt) {
    const u = m.userData, M = u.chute; if (!M) return false; M.t += dt; const k = Math.min(1, M.t / 0.22), g = Math.min(1, M.t / 0.35);
    if (M.lache != null && M.t > M.lache) { M.lache = null; GO.lache(u, { x: M.dx, z: M.dz }, M.i.boum ? 2.5 : 1); if (u.bou) lacheBou(m, u, { x: M.dx, z: M.dz }); }
    let da = M.yaw - m.rotation.y; while (da > Math.PI) da -= 6.28319; while (da < -Math.PI) da += 6.28319; if (M.y0 == null) M.y0 = m.rotation.y, M.da = da; m.rotation.y = M.y0 + M.da * k * (2 - k); m.position.x += M.gx * g; m.position.z += M.gz * g;
    if (M.i.muet) return M.t < M.C.clip.duration + 0.2;
    // choc au sol : poussière de sang, traces ; puis la flaque s'étale
    if (!M.imp && M.t > 0.5 && u.os && u.os.spine_03) { u.os.spine_03.getWorldPosition(_v); const h = haut(_v.x, _v.y, _v.z); if (_v.y < h + 0.42) { M.imp = true; AU.corps && AU.corps(Math.hypot(_v.x - E.cam.x, _v.z - E.cam.z)); _v.y = h; const p = _v.clone(); GO.tache(2 + (R() < 0.5 ? 0 : 1), p, HAUT, 0.55 + R() * 0.3); if (GO.niveau) for (let i = 0; i < 10; i++) goutte(p.clone().setY(h + 0.08), (R() - 0.5) * 3, 0.8 + R() * 1.2, (R() - 0.5) * 3, 0.03, lum(p.x, p.z)); } }
    if (!M.flaque && M.t > M.C.clip.duration * 0.85 && u.os && u.os.spine_03) { M.flaque = true; const cou = u.os.head && u.os.head.userData.coupe; (M.i.tete ? u.os.neck_01 : R() < 0.6 ? u.os.spine_03 : u.os.spine_01).getWorldPosition(_v); _v.y = haut(_v.x, _v.y, _v.z); GO.tache(R() < 0.5 ? 0 : 1, _v, HAUT, (GO.niveau ? 0.72 + R() * 0.4 + (M.i.fort || cou ? 0.35 : 0) : 0.4), R() * 6.28, 7 + R() * 4); if (u.jets && GO.niveau) for (const j of u.jets) { if (!j.m.parent) continue; j.m.getWorldPosition(_v); _v.y = haut(_v.x, _v.y, _v.z); GO.tache(R() < 0.5 ? 0 : 1, _v, HAUT, 0.42 + R() * 0.2, R() * 6.28, 5); } }
    return M.t < M.C.clip.duration + 0.4;
  };
  function ajouteBou(b, p, M) { ajoute(b, p, { x: M.dx * 1.2, y: 0.6, z: M.dz * 1.2 }, new T.Vector3((R() - 0.5) * 3, 0, (R() - 0.5) * 3), 0.05, { arme: true, bou: true }); }

  /* ------------------------------------------------------------ vie du système */
  GO.attache = function (sc, niveau) {
    const aFaire = file.slice(); GO.vide(); file.push(...aFaire); scene = sc; L = niveau; if (!GO.pret) { GO.charge().then(() => { if (scene === sc && L === niveau && GO.pret) GO.attache(sc, niveau); }); return; }
    if (!im) lot(); im.material.envMap = GFX.envL || GFX.env; vide(); sc.add(im); if (!ps) { ps = GFX.particules(420, false); } sc.add(ps.obj);
  };
  GO.vide = function () { file.length = 0; if (tiede) { for (const o of tiede.L) o.parent && o.parent.remove(o); tiede = null; } for (const c of corps) { if (scene) scene.remove(c.o); if (c.fin) c.fin(); } corps.length = 0; jets.length = 0; if (im) { vide(); if (scene) scene.remove(im); } if (ps && scene) scene.remove(ps.obj); };
  GO.majEnv = (e) => { if (im) im.material.envMap = e; if (matG) matG.envMap = e; };
  GO.update = function (dt, sc) {
    if (!L || !GO.pret || !ps) return; ps.mat.uniforms.uScale.value = sc; ps.update(dt); simule(dt); majJets(dt); prechauffe(); let ch = false;
    for (let i = pousse.length - 1; i >= 0; i--) { const q = pousse[i]; q.t += dt; if (q.d && q.t < q.d + 0.1) { const k = Math.min(1, q.t / q.d), e = 1 - Math.pow(1 - k, 2.4); pose(q.i, q.p, q.n, q.s * (0.12 + 0.88 * e), q.rot); } const s = Math.max(0, Math.min(1, (q.t - q.d) / q.sec)); if (Math.abs(aT.getY(q.i) - s) > 0.02) { aT.setY(q.i, s); ch = true; } if (s >= 1 && q.t > q.d) { aT.setY(q.i, 1); ch = true; pousse.splice(i, 1); } }
    if (ch) aT.needsUpdate = true;
  };
  GO.dbg = () => ({ par: !!im.parent, vis: im.visible, n: im.count, m: Array.from(im.instanceMatrix.array.slice(0, 16)), aT: Array.from(aT.array.slice(0, 8)), tex: taches && [taches.image.width, taches.version] });
  GO.etat = () => ({ corps: corps.length, taches: ti, pousse: pousse.length });
})();
