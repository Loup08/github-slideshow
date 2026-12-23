/* DOUBLE JEU — modèles 3D : personnages (peu d'appels de dessin), drones, tourelles, véhicules, armes en vue subjective, objets. */
(function () {
  'use strict';
  const DJ = (window.DJ = window.DJ || {});
  const T = THREE, A = DJ.A;
  const MD = (DJ.MD = {});

  /* ------------------------------------------------------------ outils */
  const gcache = {};
  const BOX = (w, h, d) => gcache['b' + w + h + d] || (gcache['b' + w + h + d] = new T.BoxGeometry(w, h, d));
  const CAP = (r, l) => gcache['c' + r + l] || (gcache['c' + r + l] = new T.CapsuleGeometry(r, l, 2, 7));
  const CYL = (a, b, h, s = 10) => gcache['y' + a + b + h + s] || (gcache['y' + a + b + h + s] = new T.CylinderGeometry(a, b, h, s));
  const SPH = (r, w = 10, h = 8) => gcache['s' + r + w + h] || (gcache['s' + r + w + h] = new T.SphereGeometry(r, w, h));
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3(), _c = new T.Color();
  // p : [géométrie, couleur, x, y, z, rx, ry, rz, sx, sy, sz]
  function merge(parts) {
    const arrs = { position: [], normal: [], color: [] };
    for (const pt of parts) {
      const [geo, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1] = pt;
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
      g.applyMatrix4(_m);
      const pos = g.attributes.position.array, nor = g.attributes.normal.array;
      _c.setHex(c);
      for (let i = 0; i < pos.length; i++) { arrs.position.push(pos[i]); arrs.normal.push(nor[i]); }
      for (let i = 0; i < pos.length / 3; i++) arrs.color.push(_c.r, _c.g, _c.b);
      g.dispose();
    }
    const out = new T.BufferGeometry();
    out.setAttribute('position', new T.Float32BufferAttribute(arrs.position, 3));
    out.setAttribute('normal', new T.Float32BufferAttribute(arrs.normal, 3));
    out.setAttribute('color', new T.Float32BufferAttribute(arrs.color, 3));
    out.computeBoundingSphere();
    return out;
  }
  MD.merge = merge;
  const glowM = {};
  const glow = (hex, k = 3) => glowM[hex + '_' + k] || ((glowM[hex + '_' + k] = new T.MeshBasicMaterial({ color: new T.Color(hex).multiplyScalar(k) })).userData.partage = true, glowM[hex + '_' + k]);
  MD.glow = glow;
  const lamC = {};
  MD.lam = (c) => { const k = c + ''; if (lamC[k]) return lamC[k]; const m = A.patche(new T.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.1, envMap: DJ.GFX.envL || DJ.GFX.env }), {}); m.userData.partage = true; return (lamC[k] = m); };
  function mesh(geo, m, x = 0, y = 0, z = 0, parent, rx = 0, ry = 0, rz = 0) { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); if (parent) parent.add(o); return o; }
  MD.mesh = mesh; MD.BOX = BOX; MD.CYL = CYL; MD.SPH = SPH; MD.CAP = CAP;
  // ombre douce au sol
  const shadowG = new T.PlaneGeometry(1, 1);
  const shadowM = new T.ShaderMaterial({ vertexShader: 'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;void main(){float d=dot(v,v)*4.;gl_FragColor=vec4(0.,0.,0.,.62*pow(max(0.,1.-d),1.6));}', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  shadowG.userData = { partage: true }; shadowM.userData.partage = true;
  function blob(g, w, l) { const s = new T.Mesh(shadowG, shadowM); s.rotation.x = -Math.PI / 2; s.position.y = 0.015; s.scale.set(w, l || w, 1); s.renderOrder = 1; g.add(s); return s; }

  /* ------------------------------------------------------------ apparences */
  const SKIN = 0xc99a7c;
  MD.LOOKS = {
    nox: { skin: 0xd2a080, top: 0xa8241c, vest: 0x2a2226, legs: 0x1c1c22, boots: 0x111111, gloves: 0x151515, hat: 'hood', hatC: 0x8a1c16, mask: 0x111111, gun: 'smg' },
    nox1: { skin: 0xd2a080, top: 0x1d1d22, vest: 0x0e0e10, legs: 0x121216, boots: 0x0a0a0a, gloves: 0x0a0a0a, hat: 'hood', hatC: 0x101014, mask: 0x7a1010, gun: 'smg', glowC: 0xff2a2a },
    nox2: { skin: 0xd2a080, top: 0xc99a2a, vest: 0x3a2a08, legs: 0x241a08, boots: 0x111111, gloves: 0x3a2a08, hat: 'hood', hatC: 0xa8801c, mask: 0x111111, gun: 'smg', glowC: 0xffd24a },
    vega: { skin: 0xb98466, top: 0x1f5fbf, vest: 0x222630, legs: 0x23262e, boots: 0x111111, gloves: 0x151515, hat: 'cap', hatC: 0x111111, goggles: 0x33e0ff, gun: 'rifle' },
    vega1: { skin: 0xb98466, top: 0xe8e8ec, vest: 0x9aa0aa, legs: 0x2a2d34, boots: 0x111111, gloves: 0xe8e8ec, hat: 'cap', hatC: 0xe8e8ec, goggles: 0xff40c0, gun: 'rifle' },
    vega2: { skin: 0xb98466, top: 0x101820, vest: 0x0a0f14, legs: 0x0a0f14, boots: 0x050505, gloves: 0x0a0f14, hat: 'cap', hatC: 0x40ff90, goggles: 0x40ff90, gun: 'rifle' },
    g: { skin: SKIN, top: 0x2a3550, vest: 0x1a2238, legs: 0x1a1f2c, boots: 0x0e0e10, gloves: 0x101010, hat: 'cap', hatC: 0x1a2238, gun: 'pistol', badge: 0xd8b030 },
    h: { skin: 0x2a2d31, top: 0x1b1d20, vest: 0x2b2f33, legs: 0x15171a, boots: 0x0a0a0a, gloves: 0x0a0a0a, hat: 'helmet', hatC: 0x24272b, visor: 0xff3030, gun: 'shotgun', big: 1.14, pads: true },
    n: { skin: SKIN, top: 0x3a4430, vest: 0x2a3022, legs: 0x22281c, boots: 0x111111, gloves: 0x111111, hat: 'beret', hatC: 0x6a1010, gun: 'sniper', visor: 0xff2020, monocle: true },
    q: { skin: SKIN, top: 0x23283a, vest: 0x15192a, legs: 0x15192a, boots: 0x0a0a0a, gloves: 0x0a0a0a, hat: 'helmet', hatC: 0x1a1f30, visor: 0x30a0ff, gun: 'pistol', shield: true, big: 1.05 },
    w: { skin: SKIN, top: 0x7a2a10, vest: 0x2a1408, legs: 0x1a1a1a, boots: 0x0a0a0a, gloves: 0x0a0a0a, hat: 'bald', hatC: 0x2a1a10, gun: 'baton', big: 1.08, tank: true },
    B: { skin: 0xd8aa8a, top: 0xeeeadf, vest: 0xdcd6c8, legs: 0xdcd6c8, boots: 0x3a2a1a, gloves: 0xd8aa8a, hat: 'hair', hatC: 0xc0c0c0, gun: 'goldgun', big: 1.2, chain: 0xffd24a },
    m: { skin: SKIN, top: 0x2b2b2b, vest: 0x3a3a3a, legs: 0x1e1e1e, boots: 0x0a0a0a, gloves: 0x0a0a0a, hat: 'cap', hatC: 0x3a0a0a, gun: 'smg', mask: 0x222222 },
  };


  /* ------------------------------------------------------------ chargement des personnages et des armes */
  const CH = {}, AR = {}, FP = {}; let PIECES = null;
  const VUE = ['pistol', 'smg', 'shotgun', 'rifle', 'magnum', 'lmg', 'launcher'], ARME = { g: 'pistol', h: 'shotgun', n: 'sniper', q: 'pistol', w: 'baton', B: 'goldgun', m: 'smg' };
  MD.prete = (k) => !!(AR[k] && PIECES);
  MD.charge = async function (cles, moi, armes) {
    const L = [], un = (T_, n, f) => { if (!T_[n]) L.push(A.modele(f).then((g) => { T_[n] = g; prepare(g); })); };
    for (const k of cles) if (MD.LOOKS[k]) un(CH, k, 'char/' + k);
    for (const k of ['g', ...cles]) if (ARME[k]) un(AR, ARME[k], 'arme/' + ARME[k]);
    for (const k of armes || MD.armes || VUE) un(AR, k, 'arme/' + k); if (!armes) un(AR, 'grenade', 'arme/grenade');
    if (moi) { un(FP, moi, 'char/fp_' + moi); for (const k in FP) if (k !== moi) delete FP[k]; }
    if (!PIECES) L.push(fetch('assets/fp.json?v=11').then((r) => r.json()).then((j) => { PIECES = j; }));
    await Promise.all(L);
  };
  function prepare(g) { g.scene.traverse((o) => { if (o.isMesh) { o.geometry.userData.partage = true; const t = o.material; for (const k of ['map', 'normalMap', 'roughnessMap']) if (t[k]) t[k].anisotropy = 4; } }); }
  const mats = [], jetteMat = (m) => { const i = mats.indexOf(m); if (i >= 0) mats.splice(i, 1); };
  function matiere(src, ecl, monde, coupe) { // matériau PBR issu de Blender, éclairé par les sondes
    if (src.name.startsWith('lueur')) { const c = src.emissive.clone(); const m = new T.MeshBasicMaterial({ color: c.multiplyScalar(src.name === 'lueur' ? 3.2 : 2.6) }); m.userData.partage = true; return m; }
    const m = new T.MeshStandardMaterial({ map: src.map, normalMap: src.normalMap, normalScale: src.normalScale.clone(), roughnessMap: src.roughnessMap, metalnessMap: src.metalnessMap, roughness: src.roughness, metalness: src.metalness, color: src.color, envMap: DJ.GFX.envL || DJ.GFX.env });
    if (ecl) m.color.multiplyScalar(1.4); A.patche(m, { monde, ecl, coupe }); m.userData.partage = true; mats.push(m); return m;
  }
  MD.matiere = (src) => matiere(src);
  MD.majEnv = (e) => { if (DJ.GORE) DJ.GORE.majEnv(e); DJ.GFX.envL = e; for (const m of mats) m.envMap = e; for (const k in lamC) lamC[k].envMap = e; };
  // un corps effacé quitte la scène et rend sa mémoire (la géométrie et les programmes restent partagés)
  MD.libere = (g) => { if (g.parent) g.parent.remove(g); g.traverse((o) => { if (!o.isSkinnedMesh) return; if (o.skeleton) o.skeleton.dispose(); if (o.material.defines && 'ECL' in o.material.defines) { const i = mats.indexOf(o.material); if (i >= 0) mats.splice(i, 1); } }); };
  MD.oublie = () => { mats.length = 0; for (const k in armeM) delete armeM[k]; };
  const armeM = {};
  function matArme(k, src, monde) { const key = k + src.name + (monde ? '@' : ''); return (armeM[key] = armeM[key] || matiere(src, null, monde)); }
  function arme(k, monde) { // arme complète ; version légère pour les mains des personnages
    const g = AR[k]; if (!g) return null; const r = g.scene.clone(true);
    r.traverse((o) => { if (o.isMesh) { o.material = matArme(k, o.material, monde); } }); return r;
  }
  const uni = (n) => n.replace(/_\d+$/, '');
  const noeud = (MD.noeud = function (r, n) { let x = null; r.traverse((o) => { if (!x && (o.name === n || uni(o.name) === n)) x = o; }); return x; });
  MD.piece = (k, n) => { const o = AR[k] && noeud(AR[k].scene, n); let m = null; if (o) o.traverse((q) => { if (!m && q.isMesh) m = q; }); return m; };

  /* ------------------------------------------------------------ personnages */
  const _qa = new T.Quaternion(), _v = new T.Vector3(), X1 = new T.Vector3(1, 0, 0);
  const GAU = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 1, 32, 32, 32); g.addColorStop(0, 'rgba(255,250,225,1)'); g.addColorStop(0.25, 'rgba(255,200,100,.9)'); g.addColorStop(1, 'rgba(255,110,20,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); x.translate(32, 32); for (let i = 0; i < 5; i++) { x.rotate(1.2566); x.fillStyle = 'rgba(255,225,150,.55)'; x.beginPath(); x.moveTo(-3, 0); x.lineTo(0, -31); x.lineTo(3, 0); x.fill(); } return new T.CanvasTexture(c); })();
  const eclairM = () => { const m = new T.SpriteMaterial({ map: GAU, color: new T.Color(3, 2.6, 2), transparent: true, depthWrite: false, blending: T.AdditiveBlending }); m.userData.partage = true; return m; };
  const eM = eclairM();
  function eclair(p, s) { const f = new T.Sprite(eM); f.scale.setScalar(s); f.visible = false; p.add(f); return f; }
  function tient(u, k) { // arme (version légère) dans la main du personnage
    if (!u.os || !u.os.arme) return; const w = arme(k); if (!w) return; if (u.armeM) u.os.arme.remove(u.armeM); u.armeM = w; const lo = noeud(w, 'loin');
    if (lo) w.traverse((o) => { if (o.isMesh) { let p = o, l = false; while (p) { if (p === lo) l = true; p = p.parent; } o.visible = l; } });
    u.os.arme.add(w); const b = noeud(w, 'bouche'); if (b) { u.muzzle = b; if (!u.melee) u.flash = eclair(b, 0.42); }
  }
  MD.tient = function (g, k) { const u = g.userData; u.arme = k; MD.charge([], null, [k]).then(() => { if (u.arme !== k || !u.os) return; tient(u, k); const t = DJ.MAU.type(k); if (u.act && u.act['u_aim_' + t] && u.type !== t) { for (const n in u.act) if (n.startsWith('u_') && n.endsWith(u.type)) u.act[n].stop(); u.type = t; } }).catch(() => {}); };
  MD.human = function (key) {
    const L = MD.LOOKS[key], g = new T.Group(), u = (g.userData = { flashT: 0, hurtT: 0, kick: 0, probe: new T.Color(1, 1, 1), melee: L.gun === 'baton', key, ecl: { value: new T.Color(0, 0, 0) }, px: null, vit: 0, lod: -1, phase: Math.random(), poids: {}, flash: { visible: false } });
    u.ombre = blob(g, 0.95, 0.8);
    const root = (u.root = new T.Group()); g.add(root);
    const monte = (gl) => {
      const m = T.cloneSkinned(gl.scene); root.add(m); u.os = {}; const mt = {};
      m.traverse((o) => { if (o.isBone || o.name) { u.os[o.name] = u.os[o.name] || o; u.os[uni(o.name)] = u.os[uni(o.name)] || o; } if (o.isMesh) { const n = o.material.name; o.userData.src = o.material; o.material = mt[n] = mt[n] || matiere(o.material, u.ecl); o.frustumCulled = false; o.userData.partage = true; } });
      m.updateMatrixWorld(true); const ty = u.os.head.getWorldPosition(new T.Vector3()).y + 0.1; root.scale.setScalar((1.66 * (L.big || 1)) / ty);
      u.l0 = u.os.lod0; u.l1 = u.os.lod1; u.mix = new T.AnimationMixer(m); u.act = {};
      for (const c of gl.animations) { const a = u.mix.clipAction(c); u.act[c.name] = a; if (/^(death|u_fire|u_melee|u_reload|u_lance)/.test(c.name)) { a.setLoop(T.LoopOnce); a.clampWhenFinished = true; } }
      u.type = u.melee ? 'baton' : L.gun === 'pistol' ? 'pistol' : 'rifle'; if (!u.act['u_aim_' + u.type]) u.type = u.act.u_aim_rifle ? 'rifle' : 'pistol';
      tient(u, u.arme || (L.gun === 'pistol' || AR[L.gun] ? L.gun : 'smg'));
      if (L.shield) { const s = A.objet('bouclier'); u.bou = s; g.add(s); s.scale.setScalar(1.06); }
      if (u.os.pelvis) u.os.pelvis.userData.y0 = u.os.pelvis.position.y; u.mix.update(Math.random());
    };
    if (CH[key]) monte(CH[key]); else A.modele('char/' + key).then((gl) => { CH[key] = gl; prepare(gl); monte(gl); }).catch(() => {});
    return g;
  };
  /* ------------------------------------------------------------ membres : où passe la balle, et ce qui se détache */
  const MEMB = (MD.MEMB = { bras_l: ['upperarm_l', 'lowerarm_l', 'hand_l', null, 0], bras_r: ['upperarm_r', 'lowerarm_r', 'hand_r', null, 1], jambe_l: ['thigh_l', 'calf_l', 'foot_l', 'ball_l', 2], jambe_r: ['thigh_r', 'calf_r', 'foot_r', 'ball_r', 3] });
  const P3 = (o, v) => v.set(o.matrixWorld.elements[12], o.matrixWorld.elements[13], o.matrixWorld.elements[14]), _mb1 = new T.Vector3(), _mb2 = new T.Vector3(), _mb3 = new T.Vector3();
  // rayon contre les bras et les jambes, tels qu'ils sont à l'écran : { t, k, niv (0 : au-dessus du coude ou du genou, 1 : en dessous) }
  MD.membre = function (g, ox, oy, oz, dx, dy, dz, tm, large = 1) {
    const u = g.userData, os = u.os; if (!os || !os.upperarm_l || !u.root) return null; const s = u.root.scale.x; let b = null;
    for (const k in MEMB) {
      const N = MEMB[k], bras = N[4] < 2, r = (bras ? 0.078 : 0.105) * s * large, cut = u.mb && u.mb[k];
      for (let i = 0; i < 2; i++) {
        if (cut != null && i >= cut) continue; P3(os[N[i]], _mb1); P3(os[N[i + 1]], _mb2); if (i === 1) { _mb3.subVectors(_mb2, _mb1); _mb2.addScaledVector(_mb3, bras ? 0.35 : 0.12); }
        // distance entre le rayon et le segment
        const ex = _mb2.x - _mb1.x, ey = _mb2.y - _mb1.y, ez = _mb2.z - _mb1.z, wx = ox - _mb1.x, wy = oy - _mb1.y, wz = oz - _mb1.z, B = dx * ex + dy * ey + dz * ez, C = ex * ex + ey * ey + ez * ez, D = dx * wx + dy * wy + dz * wz, E2 = ex * wx + ey * wy + ez * wz, den = C - B * B;
        let v = den > 1e-6 ? (E2 - B * D) / den : 0; v = Math.max(0, Math.min(1, v)); const t = B * v - D; if (t < 0 || t > tm) continue; const X = wx + dx * t - ex * v, Y = wy + dy * t - ey * v, Z = wz + dz * t - ez * v, d = Math.sqrt(X * X + Y * Y + Z * Z);
        if (d < r && (!b || t < b.t)) { if (i === 0 && v < 0.12) continue; b = { t: Math.max(0, t - Math.sqrt(r * r - d * d) * 0.8), k, niv: i, v }; }
      }
    }
    return b;
  };
  // repères de repos : longueur des os, distance de chaque point le long de son membre
  const os0 = (sk, n) => sk.bones.findIndex((b) => uni(b.name) === n);
  function mesure(o) {
    const ge = o.geometry; if (ge.userData.mb !== undefined) return ge.userData.mb; const sk = o.skeleton; if (os0(sk, 'upperarm_l') < 0 || !ge.attributes.skinWeight) return (ge.userData.mb = null);
    const n = ge.attributes.position.count, X = ge.attributes.position, J = ge.attributes.skinIndex, W = ge.attributes.skinWeight, M = (ge.userData.mb = {}), a = new Int16Array(n * 4).fill(-16384), m = new T.Matrix4(), bp = (i) => new T.Vector3().setFromMatrixPosition(m.copy(sk.boneInverses[i]).invert());
    for (const k in MEMB) { const N = MEMB[k], i = N.map((x) => (x ? os0(sk, x) : -1)), A0 = bp(i[0]), B0 = bp(i[1]), C0 = bp(i[2]), L0 = A0.distanceTo(B0), L1 = B0.distanceTo(C0); M[k] = { i, A0, B0, C0, L0, L1, d0: B0.clone().sub(A0).divideScalar(L0), d1: C0.clone().sub(B0).divideScalar(L1) }; }
    const v = new T.Vector3();
    for (const k in M) { const q = M[k], c = MEMB[k][4]; for (let p = 0; p < n; p++) { let wh = 0, wb = 0; for (let l = 0; l < 4; l++) { const j = J.getComponent(p, l), w = W.getComponent(p, l); if (j === q.i[0]) wh += w; else if (j === q.i[1] || j === q.i[2] || j === q.i[3]) wb += w; } if (wh + wb < 0.3) continue; v.fromBufferAttribute(X, p); const th = v.clone().sub(q.A0).dot(q.d0); if (wh > wb) { const h = _mb3.copy(v).sub(q.A0).addScaledVector(q.d0, -th).length(); if (h > (c < 2 ? 0.125 : 0.21)) continue; } // le flanc et la hanche ne partent pas avec le membre
      let tb = q.L0 + v.sub(q.B0).dot(q.d1); if (wb > 0.5) tb = Math.max(tb, q.L0 * 0.8); a[p * 4 + c] = Math.max(-1, Math.min(1, (wh * th + wb * tb) / (wh + wb) / 2)) * 32767; } }
    ge.setAttribute('aMb', new T.BufferAttribute(a, 4, true));
    for (const k in M) { const q = M[k], c = MEMB[k][4]; q.cut = [0, 1].map((niv) => { const bras = c < 2, t = niv ? q.L0 + q.L1 * (bras ? 0.40 : 0.36) : q.L0 * (bras ? 0.74 : 0.60), ax = niv ? q.d1 : q.d0, or = niv ? q.B0 : q.A0, tl = niv ? t - q.L0 : t, S = []; let e = 0.02; const lo = new T.Vector3(9, 9, 9), hi = new T.Vector3(-9, -9, -9);
      for (; e < 0.09 && S.length < 10; e += 0.015) { S.length = 0; for (let p = 0; p < n; p++) if (Math.abs(a[p * 4 + c] / 16383.5 - t) < e) { let w = 0; for (let l = 0; l < 4; l++) if (q.i.includes(J.getComponent(p, l))) w += W.getComponent(p, l); if (w > 0.55) S.push(p); } } const P = S.map((p) => { const x = new T.Vector3().fromBufferAttribute(X, p).sub(or); x.addScaledVector(ax, -x.dot(ax)); return x; }).filter((x) => x.length() < (c < 2 ? 0.13 : 0.20)); for (const x of P) { lo.min(x); hi.max(x); } if (!P.length) { lo.set(0, 0, 0); hi.set(0, 0, 0); }
      const ce = lo.add(hi).multiplyScalar(0.5), R = P.map((x) => x.distanceTo(ce)).sort((x, y) => x - y); return { t, tl, ax, r: R.length ? R[Math.floor(R.length * 0.5)] : 0.07, ce }; }); }
    return M;
  }
  const partie = {}; // triangles d'un membre, gardés une fois pour toutes
  function morceauGeo(ge, c, t) {
    const id = ge.uuid + c + (t > 0.35 ? 'b' : 'h'); if (partie[id]) return partie[id]; const a = ge.attributes.aMb.array, ix = ge.index.array, L = [], s = (t - 0.05) * 16383.5; for (let i = 0; i < ix.length; i += 3) if (a[ix[i] * 4 + c] > s || a[ix[i + 1] * 4 + c] > s || a[ix[i + 2] * 4 + c] > s) { if (a[ix[i] * 4 + c] > -8000 && a[ix[i + 1] * 4 + c] > -8000 && a[ix[i + 2] * 4 + c] > -8000) L.push(ix[i], ix[i + 1], ix[i + 2]); }
    const g = new T.BufferGeometry(); for (const n in ge.attributes) g.setAttribute(n, ge.attributes[n]); g.setIndex(L); g.userData.partage = true; return (partie[id] = g);
  }
  const uniC = (plaie) => ({ uCut: { value: new T.Vector4(9, 9, 9, 9) }, uMin: { value: new T.Vector4(-9, -9, -9, -9) }, uPl: { value: plaie || new T.Vector4(0, 0, 0, 0.001) } });
  // au chargement, une étape par image : mesures des membres, puis un corps « coupé » microscopique pour compiler son matériau d'avance
  MD.chauffe = function (g) {
    const L = [], u = g.userData; if (!u.root || !u.os) return L; u.root.traverse((o) => { if (o.isSkinnedMesh && o.userData.src && !o.material.isMeshBasicMaterial) L.push(o); });
    return L.filter((o) => o.geometry.userData.mb === undefined).map((o) => () => { mesure(o); for (const k in MEMB) if (o.geometry.userData.mb) for (const c of o.geometry.userData.mb[k].cut) morceauGeo(o.geometry, MEMB[k][4], c.t); const n = o.userData.src.type + o.userData.src.name; if (chaud[n]) return null; chaud[n] = { m: matiere(o.userData.src, { value: new T.Color(0, 0, 0) }, null, uniC()), g: o.geometry }; return tiede(chaud[n]); });
  };
  const chaud = {}, tiede = (c) => { const x = new T.SkinnedMesh(c.g, c.m); x.bind(new T.Skeleton([new T.Bone()]), new T.Matrix4()); x.boundingSphere = new T.Sphere(new T.Vector3(), 1); x.frustumCulled = false; x.scale.setScalar(1e-4); x.userData.partage = true; return x; };
  MD.rechauffe = () => Object.values(chaud).map((c) => () => tiede(c)); // le rendu a changé de mode (qualité) : tout est à recompiler
  // détache le membre k (niv 0 : bras/cuisse, 1 : avant-bras/tibia). Renvoie de quoi poser le moignon et faire voler le morceau
  MD.coupe = function (g, k, niv) {
    const u = g.userData, N = MEMB[k], c = N[4]; if (!u.os || !u.l0) return null; const av = u.mb && u.mb[k]; if (av != null && av <= niv) return null;
    const sks = []; u.root.traverse((o) => { if (o.isSkinnedMesh && o.userData.src && !o.material.isMeshBasicMaterial) sks.push(o); }); const o0 = sks.find((o) => { let p = o; while (p) { if (p === u.l0) return true; p = p.parent; } return false; }) || sks[0]; if (!o0) return null;
    let M = null; for (const o of sks) { const m = mesure(o); if (o === o0) M = m; } if (!M) return null; const q = M[k], C = q.cut[niv], fin = av != null ? q.cut[av].t : 9;
    if (!u.coupe) { u.coupe = uniC(); const mt = {}; for (const o of sks) { const v = o.material; o.material = mt[v.uuid] = mt[v.uuid] || matiere(o.userData.src, u.ecl, null, u.coupe); jetteMat(v); } }
    u.coupe.uCut.value.setComponent(c, C.t); const w0 = (niv ? q.B0 : q.A0).clone().addScaledVector(C.ax, C.tl).add(C.ce); u.coupe.uPl.value.set(w0.x, w0.y, w0.z, c < 2 ? 0.40 : 0.34); (u.mb = u.mb || {})[k] = niv;
    // le morceau : mêmes sommets, ses propres os figés dans la pose du moment
    g.updateWorldMatrix(true, true); const near = u.l0.visible ? u.l0 : u.l1, os = N.map((n) => n && u.os[n]), s = u.root.scale.x, grp = new T.Group(), ctr = new T.Vector3(), t1 = new T.Vector3(); if (niv) P3(os[1], ctr).lerp(P3(os[2], t1), 0.5); else P3(os[1], ctr); grp.position.copy(ctr); grp.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(grp.matrixWorld).invert(), B = os.map((o) => (o ? new T.Bone() : null)), rac = B[niv]; const loc = (b, par, o) => { b.matrixAutoUpdate = true; const m = new T.Matrix4().multiplyMatrices(par, o.matrixWorld); m.decompose(b.position, b.quaternion, b.scale); };
    loc(rac, inv, os[niv]); grp.add(rac); const chaine = (i, p) => { if (!B[i]) return; loc(B[i], new T.Matrix4().copy(os[p].matrixWorld).invert(), os[i]); B[p].add(B[i]); }; if (niv) chaine(0, 1); else chaine(1, 0); chaine(2, 1); chaine(3, 2);
    const uc = uniC(new T.Vector4(w0.x, w0.y, w0.z, c < 2 ? 0.20 : 0.24)); uc.uMin.value.setComponent(c, C.t); uc.uCut.value.setComponent(c, fin); const ecl = { value: new T.Color(0, 0, 0) }, sks2 = [], mt2 = {}, squel = [];
    for (const o of sks) { let p = o, ok = false; while (p) { if (p === near) ok = true; p = p.parent; } if (!ok) continue; const sk = o.skeleton, bi = N.map((n) => (n ? os0(sk, n) : -1)); const sm = new T.SkinnedMesh(morceauGeo(o.geometry, c, C.t), (mt2[o.userData.src.uuid] = mt2[o.userData.src.uuid] || matiere(o.userData.src, ecl, null, uc))); const S = new T.Skeleton(sk.bones.map((_, i) => { const j = bi.indexOf(i); return j >= 0 ? B[j] : rac; }), sk.boneInverses.map((m, i) => (bi.indexOf(i) >= 0 ? m : sk.boneInverses[bi[niv]]))); sm.bind(S, new T.Matrix4()); sm.frustumCulled = false; sm.userData.partage = true; grp.add(sm); sks2.push(sm); squel.push(S); }
    // plan du coude ou du genou (pour se poser à plat), et axe du membre, dans le repère du morceau
    const a = P3(os[niv], new T.Vector3()), b = P3(os[1 + niv], new T.Vector3()), d = P3(os[2], new T.Vector3()), ax = b.clone().sub(a).normalize(), pl = new T.Vector3().crossVectors(ax, d.sub(b)); if (pl.length() < 0.02) pl.set(0.3, 0, 1).cross(ax); pl.normalize();
    return { bras: c < 2, cote: k.slice(-1), s, r: C.r, os: os[niv], at: C.ax.clone().multiplyScalar(C.tl).add(C.ce), ax: C.ax, grp, rac, coude: niv ? null : B[1], pl, axe: ax, fin: () => { for (const S of squel) S.dispose(); for (const n in mt2) { jetteMat(mt2[n]); mt2[n].dispose(); } } };
  };
  // le blessé serre son moignon de l'autre main (haut du corps, animé dans Blender)
  MD.blesse = function (g, c) { const u = g.userData; if (!u.mix || u.blesse) return; const n = 'u_blesse_' + c, C = DJ.GORE.clip('blesse_' + c); if (!C) return; if (!cmC[n]) { cmC[n] = new T.AnimationClip(n, C.clip.duration, C.clip.tracks.filter((t) => /^(spine|neck|head|clavicle|upperarm|lowerarm|hand)/.test(t.name))); } const a = (u.act[n] = u.mix.clipAction(cmC[n])); a.setLoop(T.LoopOnce); a.clampWhenFinished = true; a.reset(); u.blesse = n; if (u.un) { u.act[u.un].stop(); u.un = null; } if (u.relA) { u.relA.stop(); u.relA = null; } if (u.grn) u.grn.visible = false; u.lanU = false; };
  const cmC = {}; // chutes communes à tous, à la taille de chacun
  function clipMort(k, r) { const C = DJ.GORE && DJ.GORE.clip(k); if (!C) return null; const q = r.toFixed(2), n = k + q; if (cmC[n]) return cmC[n]; const c = C.clip.clone(), t = c.tracks[c.tracks.length - 1]; for (let i = 0; i < t.values.length; i++) t.values[i] *= +q; return (cmC[n] = c); }
  const vise = (u, n, w, dt, v = 7) => { const c = u.poids[n] || 0, k = c + (w - c) * Math.min(1, dt * v), a = u.act[n]; if (!a) return; u.poids[n] = k < 0.004 && !w ? 0 : k; if (u.poids[n] > 0) { if (!a.isRunning() && !a._un) a.play(); a.setEffectiveWeight(u.poids[n]); } else if (a.isRunning()) a.stop(); };
  // st : { mv (0..1), dead, deadT, pitch, carry, rage, aim, down, rel }
  MD.anim = function (g, dt, st) {
    const u = g.userData; if (!u.ecl) return animOther(g, dt, st);
    // couleur d'impact / rage
    if (u.hurtT > 0 && !u.gelV) { u.hurtT -= dt; u.ecl.value.setRGB(0.085 * Math.min(1, u.hurtT * 8), 0.004, 0.002); } else if (st.rage && !st.dead) u.ecl.value.setRGB(0.22 + Math.sin(performance.now() / 90) * 0.1, 0.01, 0); else u.ecl.value.setRGB(0, 0, 0);
    if (u.gelV && u.photoV) { const k = u.photoV > 2 ? 0 : u.photoV; u.ecl.value.r += 0.050 * k; u.ecl.value.g += 0.032 * k; u.ecl.value.b += 0.012 * k; } else if (u.gelV) { const k = u.statue ? 1 : 0.7; u.ecl.value.r += 0.004 * k; u.ecl.value.g += 0.02 * k; u.ecl.value.b += 0.045 * k; } else if (u.lentV) { u.ecl.value.r += 0.026; u.ecl.value.g += 0.012; } else if (u.acV) { u.ecl.value.g += 0.03; u.ecl.value.r += 0.008; }
    if (!u.mix || st.fige) return;
    const p = g.position, cam = DJ.E.cam, d = Math.hypot(p.x - cam.x, p.z - cam.z) / (DJ.GFX.zoomK || 1), lod = d > (A.q >= 2 ? 16 : 10) ? 1 : 0; if (u.l0 && u.l1 && lod !== u.lod) { u.lod = lod; u.l0.visible = !lod; u.l1.visible = !!lod; }
    // vitesse réelle, et sens de la marche
    if (!u.px) u.px = p.clone(); let sens = 1; if (dt > 0) { const vx = (p.x - u.px.x) / dt, vz = (p.z - u.px.z) / dt, v = Math.min(8, Math.hypot(vx, vz)); u.vit += (v - u.vit) * Math.min(1, dt * 8); if (v > 0.3) { u.av = (u.av || 0) + (((vx * -Math.sin(g.rotation.y) + vz * -Math.cos(g.rotation.y)) / v) - (u.av || 0)) * Math.min(1, dt * 8); } u.px.copy(p); } if ((u.av || 0) < -0.35) sens = -1;
    if (st.dead) {
      if (!u.mort) { if (u.grn) u.grn.visible = false; u.lanU = false;
        u.mort = st.down && u.act.down ? 'down' : 'chute'; let a = u.act[u.mort];
        if (u.mort === 'chute') { const r = (u.os.pelvis.userData.y0 || u.os.pelvis.position.y) / 0.985, C = clipMort(u.chute ? u.chute.k : Math.random() < 0.5 ? 'arriere1' : 'avant1', r); if (C) { a = u.act.chute = u.mix.clipAction(C); a.setLoop(T.LoopOnce); a.clampWhenFinished = true; } }
        for (const n in u.act) if (n !== u.mort && u.act[n].isRunning()) u.act[n].fadeOut(0.12); u.poids = {}; if (a) { a.reset(); a.setEffectiveWeight(1); a.fadeIn(0.1); a.play(); u.mortD = a.getClip().duration; } u.mortT = 0; if (st.deadT > 3) dt = 3; u.flash.visible = false;
      }
      u.mortT += dt; if (u.mortT < (u.mortD || 1.5) + 0.3 || u.mort === 'down') u.mix.update(dt); if (u.ombre) u.ombre.visible = st.deadT < 0.4; return;
    }
    if (u.mort) { for (const n in u.act) u.act[n].stop(); u.mort = null; u.poids = {}; if (u.ombre) u.ombre.visible = true; }
    u.sk = (u.sk || 0) + dt; if (d > 26 && u.sk < 0.066) return; dt = u.sk; u.sk = 0;
    const v = u.vit, wr = Math.max(0, Math.min(1, (v - 1.5) / 1.4)), wi = v < 0.25 ? 1 - v / 0.25 : 0, ww = Math.max(0, 1 - wr - wi);
    { const b = (u.bk = (u.bk || 0) + ((st.bas && u.act.l_bas ? 1 : 0) - (u.bk || 0)) * Math.min(1, dt * 10)); if (b > 0.01 || u.poids.l_bas) { const q = Math.min(1, v / 0.9); vise(u, 'l_bas', b < 0.02 ? 0 : b * (1 - q), dt, 30); vise(u, 'l_bas_marche', b < 0.02 ? 0 : b * q, dt, 30); if (u.act.l_bas_marche) u.act.l_bas_marche.timeScale = sens * Math.max(0.6, v / 0.95); } u.hk = 1 - b; }
    vise(u, 'l_idle', wi * u.hk, dt, 9); vise(u, 'l_walk', ww * u.hk, dt, 9); vise(u, 'l_run', wr * u.hk, dt, 9); if (u.act.l_walk) u.act.l_walk.timeScale = sens * Math.max(0.6, v / 1.05); if (u.act.l_run) u.act.l_run.timeScale = sens * Math.max(0.7, v / 3.6);
    if (u.act.l_run && u.act.l_walk && wr > 0 && ww > 0) u.act.l_run.time = (u.act.l_walk.time / 1.0) * 0.64;
    if (u.flashT > 0) { u.flashT -= dt; if (!u.melee) { u.flash.visible = true; if (u.flash.material) u.flash.material.rotation = Math.random() * 6; } if (!u.tire && !u.lanU) { u.tire = true; const n = u.melee ? 'u_melee' : 'u_fire_' + u.type, a = u.act[n]; if (a) { a.reset(); a.setEffectiveWeight(1); a.play(); u.unT = a.getClip().duration; u.un = n; } } } else { u.flash.visible = false; u.tire = false; }
    if (u.un) { u.unT -= dt; if (u.lanU && u.grn && u.unT < 0.5) u.grn.visible = false; if (u.unT <= 0) { u.act[u.un].stop(); u.un = null; u.lanU = false; } }
    if (st.rel && !u.relA && u.act['u_reload_' + u.type]) { u.relA = u.act['u_reload_' + u.type]; u.relA.reset(); u.relA.setEffectiveWeight(1); u.relA.play(); u.relT = u.relA.getClip().duration; } if (u.relA) { u.relT -= dt; if (u.relT <= 0) { u.relA.stop(); u.relA = null; } }
    const t = u.type, but = u.un || u.relA ? 0 : 1, aim = st.aim !== undefined ? st.aim : true; let up = aim ? 'u_aim_' + t : v > 2.4 ? 'u_run_' + (t === 'baton' ? 'pistol' : t) : 'u_low_' + t; if (st.carry && u.act.u_carry) up = 'u_carry'; else if (u.bou && u.act.u_shield) up = 'u_shield'; if (!u.act[up]) up = 'u_aim_' + t; if (u.blesse) up = u.blesse;
    for (const n of ['u_aim_' + t, 'u_low_' + t, 'u_run_' + t, 'u_run_pistol', 'u_carry', 'u_shield', ...(u.blesse ? [u.blesse] : [])]) vise(u, n, n === up ? but : 0, dt, u.un ? 30 : 8);
    u.mix.update(dt);
    u.kick = Math.max(0, u.kick - dt * 8); const pi = (st.pitch || 0) * (aim ? 1 : 0.2) + u.kick * 0.05; if (u.os.spine_03) { _qa.setFromAxisAngle(X1, pi * 0.6); u.os.spine_03.quaternion.premultiply(_qa); _qa.setFromAxisAngle(X1, pi * 0.4); u.os.spine_02.quaternion.premultiply(_qa); }
    if (u.choc > 0) { u.choc -= dt * 4.5; const k = Math.max(0, u.choc); if (u.os.spine_02) { _qa.setFromAxisAngle(_v.set(u.chx, u.chy, u.chz), k * k * 0.42 * (u.chf || 1)); u.os.spine_02.quaternion.premultiply(_qa); if (u.os.head) u.os.head.quaternion.premultiply(_qa); } }
    if (u.bou && u.os.hand_l) { u.os.hand_l.getWorldPosition(_v); g.worldToLocal(_v); u.bou.position.copy(_v); u.bou.position.z -= 0.05; u.bou.rotation.set(0, 0, 0); }
  };
  // choc d'une balle : dx, dz = sens du tir (monde)
  MD.choc = (g, dx, dz, f) => { const u = g.userData, y = g.rotation.y, c = Math.cos(y), n = Math.sin(y), lx = dx * c - dz * n, lz = dx * n + dz * c; u.choc = 1; u.chx = lz; u.chy = (Math.random() - 0.5) * 0.8; u.chz = -lx; const l = Math.hypot(u.chx, u.chy, u.chz) || 1; u.chx /= l; u.chy /= l; u.chz /= l; u.chf = f || 1; };
  MD.fire = (g) => { const u = g.userData; u.flashT = 0.06; u.kick = 1; };

  /* ------------------------------------------------------------ drone, tourelle */
  const rouge = () => { const m = new T.MeshBasicMaterial({ color: new T.Color(5, 0.3, 0.2) }); return m; };
  MD.drone = function () {
    const g = new T.Group(), root = new T.Group(); g.add(root); root.add(A.objet('drone_corps')); const rot = [];
    for (let i = 0; i < 4; i++) { const r = A.objet('drone_rotor' + i); r.position.copy(A.OBJ['drone_rotor' + i].pos); root.add(r); rot.push(r); }
    const eye = mesh(SPH(0.028, 10, 8), rouge(), 0, -0.07, -0.33, root), flash = eclair(root, 0.4); flash.position.set(0, -0.12, -0.5); blob(g, 0.8);
    g.userData = { kind: 'drone', root, rot, flash, flashT: 0, hurtT: 0, eye, phase: Math.random() * 6, probe: new T.Color(1, 1, 1) }; return g;
  };
  MD.turret = function () {
    const g = new T.Group(), k = 1.32, b = A.objet('tourelle_base'); b.scale.setScalar(k); g.add(b); const head = new T.Group(); head.position.y = 0.86 * k; g.add(head); const t = A.objet('tourelle_tete'); t.position.y = -0.86 * k; t.scale.setScalar(k); head.add(t);
    const lamp = mesh(BOX(0.09, 0.03, 0.02), rouge(), 0, 0.2, -0.36, head), flash = eclair(head, 0.6); flash.position.set(-0.05, 0.02, -1.35); blob(g, 1.4);
    g.userData = { kind: 'turret', head, flash, flashT: 0, hurtT: 0, lamp, probe: new T.Color(1, 1, 1) }; return g;
  };
  function animOther(g, dt, st) {
    const u = g.userData; if (u.perso) MD.anim(u.perso, dt, { mv: 0, aim: true, pitch: st.pitch || 0 });
    if (u.flashT > 0) { u.flashT -= dt; u.flash.visible = true; if (u.perso) { u.perso.userData.flashT = 0.05; } } else u.flash.visible = false;
    if (u.assis) u.assis(); if (u.hurtT > 0) u.hurtT -= dt;
    if (u.kind === 'drone') {
      for (const r of u.rot) r.rotation.y += dt * (st.dead ? 6 : 40);
      if (st.dead) { const k = Math.min(1, st.deadT * 1.5); u.root.position.y = Math.max(0.15, (st.y || 2.4) * (1 - k * k)); u.root.rotation.z = k * 1.2; u.eye.visible = false; return; }
      u.phase += dt * 3; u.root.position.y = (st.y || 2.4) + Math.sin(u.phase) * 0.08; u.root.rotation.x = -(st.mv || 0) * 0.22; u.root.rotation.z = Math.sin(u.phase * 0.7) * 0.05 + (u.hurtT > 0 ? 0.25 : 0);
    } else if (u.kind === 'turret') {
      u.head.rotation.x = st.dead ? -0.5 : st.pitch || 0; u.lamp.material.color.setRGB(st.friendly ? 0.3 : 4, st.friendly ? 4 : 0.3, 0.2); if (st.dead) u.lamp.material.color.setRGB(0.05, 0.05, 0.05);
    } else if (u.rotor) { u.rotor.rotation.y += dt * 30; if (u.queue) u.queue.rotation.x += dt * 40; }
  }
  MD.animOther = animOther;

  /* ------------------------------------------------------------ véhicules (course-poursuite) */
  // faisceau doux : s'efface vers le bout et sur les bords (vu de profil)
  const faisM = (c, k) => new T.ShaderMaterial({ uniforms: { c: { value: new T.Color(...c) }, k: { value: k } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: 'varying vec2 u;varying vec3 n,v;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader: 'uniform vec3 c;uniform float k;varying vec2 u;varying vec3 n,v;void main(){float f=abs(dot(normalize(n),normalize(v)));float a=u.y*u.y*smoothstep(1.,.93,u.y)*f*f;gl_FragColor=vec4(c*a*k,1.);}' });
  const faisceau = (w, l) => { const c = new T.Mesh(new T.ConeGeometry(w, l, 24, 1, true), faisM([1, 0.93, 0.78], 0.16)); c.rotation.x = Math.PI / 2; return c; };
  const phare = (g, x, y, z, s) => { const f = new T.Sprite(eM); f.scale.setScalar(s); f.position.set(x, y, z); g.add(f); };
  MD.car = function (armored) {
    const g = new T.Group(); g.add(A.objet(armored ? 'blinde' : 'berline' + Math.floor(Math.random() * 3))); for (const x of [0.68, -0.68]) { phare(g, x, armored ? 0.95 : 0.7, -2.42, 0.55); const c = faisceau(1.5, 9); c.position.set(x, 0.65, -6.9); g.add(c); } blob(g, 3, 5.6);
    g.userData = { kind: 'car', hurtT: 0, flashT: 0, flash: new T.Object3D(), probe: new T.Color(1, 1, 1) }; return g;
  };
  // pilote assis : on plie les jambes par-dessus l'animation
  function assis(h, cu, mo, buste) { return () => { const o = h.userData.os; if (!o || !h.userData.mix) return; for (const s of ['l', 'r']) { const c = o['thigh_' + s], m = o['calf_' + s]; if (c) c.quaternion.setFromEuler(new T.Euler(cu, 0, s === 'l' ? -0.22 : 0.22)); if (m) m.quaternion.setFromEuler(new T.Euler(mo, 0, 0)); } if (o.spine_01) { _qa.setFromAxisAngle(X1, buste); o.spine_01.quaternion.copy(_qa); } }; }
  MD.bike = function () {
    const g = new T.Group(); g.add(A.objet('moto')); const h = MD.human('m'); h.position.set(0, -0.12, 0.28); h.userData.ombre.visible = false; g.add(h); phare(g, 0, 0.92, -0.72, 0.5); const c = faisceau(1.1, 7); c.position.set(0, 0.8, -4.3); g.add(c); blob(g, 1.2, 2.6);
    g.userData = { kind: 'bike', hurtT: 0, flashT: 0, flash: { visible: false }, perso: h, assis: assis(h, 1.25, -1.5, -0.3), probe: new T.Color(1, 1, 1) }; return g;
  };
  MD.rider = function () { const g = new T.Group(), h = MD.human('m'); h.position.y = -1.0; h.userData.ombre.visible = false; g.add(h); g.userData = { kind: 'rider', hurtT: 0, flashT: 0, flash: { visible: false }, perso: h, assis: assis(h, 1.4, -1.5, 0), probe: new T.Color(1, 1, 1) }; return g; };
  MD.heli = function () {
    const g = new T.Group(), c = new T.Group(); c.position.y = -1.45; g.add(c); c.add(A.objet('helico_corps')); const r = A.objet('helico_rotor'), q = A.objet('helico_queue'); r.position.copy(A.OBJ.helico_rotor.pos); q.position.copy(A.OBJ.helico_queue.pos); c.add(r, q);
    const disc = new T.Mesh(new T.CircleGeometry(4.5, 40), new T.MeshBasicMaterial({ color: 0x9aa0a8, transparent: true, opacity: 0.025, side: T.DoubleSide, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.copy(r.position); c.add(disc);
    const beam = new T.Mesh(new T.ConeGeometry(4, 22, 24, 1, true), faisM([1, 1, 0.92], 0.22)); beam.geometry.translate(0, -11, 0); const bp = new T.Group(); bp.position.set(0, -1, -1.8); bp.add(beam); g.add(bp);
    mesh(SPH(0.07, 8, 6), glow(0xff2020, 8), 0, 0.6, 5.3, g); const flash = eclair(g, 1.1); flash.position.set(1.2, -0.7, -1.6);
    g.userData = { kind: 'heli', hurtT: 0, flashT: 0, flash, rotor: r, queue: q, beam: bp, probe: new T.Color(1, 1, 1) }; return g;
  };

  /* ------------------------------------------------------------ armes en vue subjective : vrais bras, pièces mobiles */
  MD.monde = { value: new T.Matrix4() };
  const _p0 = new T.Vector3(), _p1 = new T.Vector3(), _q0 = new T.Quaternion(), _q1 = new T.Quaternion();
  function piste(P, k, o) { const n = P.length - 1, x = Math.max(0, Math.min(1, k)) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i, a = P[i], b = P[i + 1]; _p0.fromArray(a); _p1.fromArray(b); _q0.fromArray(a, 3); _q1.fromArray(b, 3); if (_q0.dot(_q1) < 0) _q1.set(-_q1.x, -_q1.y, -_q1.z, -_q1.w); o.position.copy(_p0.lerp(_p1, f)); o.quaternion.copy(_q0.slerp(_q1, f)); if (o.userData.b0) o.position.add(o.userData.b0); }
  /* le bras suit l'anatomie : la torsion de la main se répartit dans l'avant-bras, le poignet plie en arrondi, les doigts s'ouvrent et se referment */
  const DOIGTS = ['index', 'middle', 'ring', 'pinky', 'thumb'], _rel = new T.Quaternion(), _tw = new T.Quaternion(), UN = new T.Quaternion();
  function bras(b) {
    const n = {}; b.traverse((o) => { if (o.name) n[o.name] = o; }); if (!n.poignet_l) return null; const B = { ep: n.epaule_l, epd: null, c: [] };
    for (const s of ['l', 'r']) { const ax = new T.Vector3().fromArray(n['poignet_' + s].userData.axe), d = []; DOIGTS.forEach((f, i) => { for (let j = 1; j < 4; j++) { const o = n[f + j + '_' + s]; d.push({ o, i, ou: new T.Quaternion().fromArray(o.userData.o), fe: new T.Quaternion().fromArray(o.userData.f) }); } }); B.c.push({ s, ax, d, hu: n['upperarm_' + s], av: n['lowerarm_' + s], ma: n['hand_' + s], t1: n['tors1_' + s], t2: n['tors2_' + s], po: n['poignet_' + s] }); }
    let sk = null; b.traverse((o) => { if (o.isSkinnedMesh) sk = o.skeleton; }); const pos = (o) => { const m = sk.boneInverses[sk.bones.indexOf(o)].elements; return new T.Vector3(-m[12], -m[13], -m[14]); };
    if (B.ep) { const h = pos(n.upperarm_l); B.epd = pos(B.ep).sub(h).addScaledVector(pos(n.lowerarm_l).sub(h).normalize(), -0.35); }
    return B;
  }
  function articule(B, M, k) {
    for (const c of B.c) {
      _rel.copy(c.av.quaternion).conjugate().multiply(c.ma.quaternion); const a = 2 * Math.atan2(_rel.x * c.ax.x + _rel.y * c.ax.y + _rel.z * c.ax.z, _rel.w), t = a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a;
      c.t1.quaternion.copy(c.av.quaternion).multiply(_tw.setFromAxisAngle(c.ax, t / 2)); c.t2.quaternion.copy(c.av.quaternion).multiply(_tw.setFromAxisAngle(c.ax, t)); c.t1.position.copy(c.av.position); c.t2.position.copy(c.av.position);
      c.po.position.copy(c.ma.position); c.po.quaternion.copy(c.t2.quaternion).slerp(c.ma.quaternion, 0.5);
      if (!M) continue; const n = M.length - 1, x = Math.max(0, Math.min(1, k)) * n, i = Math.max(0, Math.min(n - 1, Math.floor(x))), f = x - i, i1 = Math.min(n, i + 1), g = c.s === 'l' ? 0 : 5;
      for (const d of c.d) { const v = (M[i][g + d.i] * (1 - f) + M[i1][g + d.i] * f) / 100; d.o.quaternion.slerpQuaternions(UN, v < 0 ? d.ou : d.fe, Math.min(1, Math.abs(v))); }
    }
    // la manche gauche se prolonge derrière l'épaule, hors de l'écran
    if (B.ep) { const h = B.c[0]; B.ep.quaternion.copy(h.hu.quaternion); B.ep.position.copy(B.epd).applyQuaternion(h.hu.quaternion).add(h.hu.position); }
  }
  MD.viewGun = function (kind, look) {
    const g = new T.Group(), w = arme(kind, MD.monde), P = PIECES[kind], corps = new T.Group(); g.add(corps); corps.add(w); const lo = noeud(w, 'loin'); if (lo) lo.visible = false; w.traverse((o) => { o.frustumCulled = false; });
    const pi = {}; for (const c in P) if (P[c].p) for (const n in P[c].p) if (n !== 'arme' && !pi[n]) { const o = noeud(w, n); if (o) { o.userData.b0 = o.position.clone(); pi[n] = o; } }
    const u = (g.userData = { muzzle: noeud(w, 'bouche') || w, viseur: noeud(w, 'viseur'), ejection: noeud(w, 'ejection'), corps, pi, P, t: 9 });
    if (FP[look]) {
      const b = T.cloneSkinned(FP[look].scene); g.add(b); const mt = (FP[look].mt = FP[look].mt || {}); b.traverse((o) => { if (o.isMesh) { const n = o.material.name; if (!mt[n]) { mt[n] = matiere(o.material, null, MD.monde); if (mt[n].map) { mt[n].color.setScalar(0.62); mt[n].envMapIntensity = 0.75; } } o.material = mt[n]; o.frustumCulled = false; } });
      u.mix = new T.AnimationMixer(b); u.a = {}; for (const c of ['reload', 'tir']) { const cl = FP[look].animations.find((x) => x.name === c + '_' + kind); if (cl) { u.a[c] = u.mix.clipAction(cl); u.a[c].play(); u.a[c].paused = true; u.a[c].setEffectiveWeight(c === 'reload' ? 1 : 0); } } u.mix.update(0); u.br = bras(b); u.mb = /vega/.test(look) ? 'vega' : 'nox';
    }
    if (u.viseur) { piste(P.reload.p.arme, 0, corps); g.updateMatrixWorld(true); u.v0 = u.viseur.getWorldPosition(new T.Vector3()); }
    return g;
  };
  // rel : avancement du rechargement (0 = repos) ; u.t : temps depuis le dernier tir
  MD.animGun = function (g, dt, rel) {
    const u = g.userData, P = u.P; u.t += dt; const tir = !rel && u.t < P.tir.d ? u.t / P.tir.d : 0, c = tir ? 'tir' : rel || !P.repos ? 'reload' : 'repos'; let k = tir || rel || 0;
    if (c !== u.c) { u.c = c; u.rt = 0; u.fu = u.c0 ? 1 : 0; u.c0 = 1; if (u.fu) for (const o of [u.corps, ...Object.values(u.pi)]) { const d = o.userData; (d.p1 = d.p1 || new T.Vector3()).copy(o.position); (d.q1 = d.q1 || new T.Quaternion()).copy(o.quaternion); } }
    if (c === 'repos') { u.rt += dt; k = (u.rt / P.repos.d) % 1; }
    piste(P[c].p.arme, k, u.corps); for (const n in u.pi) if (P[c].p[n]) piste(P[c].p[n], k, u.pi[n]); else { u.pi[n].position.copy(u.pi[n].userData.b0); u.pi[n].quaternion.identity(); }
    if (u.fu > 0) { u.fu = Math.max(0, u.fu - dt / (c === 'tir' ? 0.04 : 0.12)); const f = u.fu * u.fu * (3 - 2 * u.fu); for (const o of [u.corps, ...Object.values(u.pi)]) { const d = o.userData; if (d.p1.distanceToSquared(o.position) < 0.25 && Math.abs(d.q1.dot(o.quaternion)) > 0.25) { o.position.lerp(d.p1, f); o.quaternion.slerp(d.q1, f); } } }
    if (P.caches) for (const n of P.caches) if (u.pi[n]) u.pi[n].visible = c === 'reload' && !!rel;
    if (u.mix) { const ca = c === 'repos' ? 'reload' : c, ka = c === 'repos' ? 0 : k; for (const n in u.a) { const a = u.a[n]; a.enabled = true; a.setEffectiveWeight(n === ca ? 1 : 0); a.time = Math.min(ka, 0.9995) * a.getClip().duration; } u.mix.update(0); if (u.br) articule(u.br, P[c].m[u.mb] || P[c].m.nox, k); }
  };

  // version légère d'une arme, seule (grenade en vol, grenade dans la main d'un personnage)
  MD.nue = function (k) { const w = arme(k); if (!w) return null; const lo = noeud(w, 'loin'); if (!lo) return w; w.traverse((o) => { if (o.isMesh) { let p = o, l = false; while (p) { if (p === lo) l = true; p = p.parent; } o.visible = l; } }); return w; };
  // lancer de grenade d'un personnage : la grenade reste dans la main gauche jusqu'au lâcher
  MD.lance = function (g) {
    const u = g.userData, n = 'u_lance_' + (u.type === 'pistol' ? 'pistol' : 'rifle'), a = u.act && u.act[n]; if (!a) return; if (u.un) u.act[u.un].stop(); if (u.relA) { u.relA.stop(); u.relA = null; }
    a.reset(); a.setEffectiveWeight(1); a.fadeIn(0.1); a.play(); u.un = n; u.unT = a.getClip().duration; u.lanU = true; u.tire = true;
    if (u.os.hand_l) { if (!u.grn) { u.grn = MD.nue('grenade'); if (u.grn) { u.grn.position.set(...GMAIN); u.os.hand_l.add(u.grn); } } if (u.grn) u.grn.visible = true; }
  };
  const GMAIN = [-0.016, -0.068, -0.075]; // creux de la main gauche (repère du poignet)

  /* ------------------------------------------------------------ objets à ramasser */
  const IT = { card: 'carte', book: 'registre', chip: 'jeton', diamond: 'diamant', key: 'cle', duck: 'canard', sduck: 'canard_argent', cash: 'billets', med: 'soin', ammo: 'munitions', nade: 'grenade', shell: 'obus', rocket: 'roquette', bag: 'sac_billets', bag_gold: 'sac_or', bag_art: 'sac_art', bag_jewel: 'sac_bijoux', bag_cash: 'sac_billets' };
  MD.item = function (kind) {
    const g = new T.Group(); if (kind === 'crate') { const c = A.objet('caisse_ravit'); c.scale.setScalar(0.7); c.position.y = -0.25; g.add(c); return g; }
    const c = A.objet(IT[kind] || 'munitions'); if (['card', 'chip', 'key', 'cash', 'ammo', 'med'].includes(kind)) c.scale.setScalar(1.25); if (kind === 'chip' || kind === 'card') c.rotation.x = 1.2; g.add(c); return g;
  };

  MD.labelTex = function (text, color) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const x = c.getContext('2d');
    x.font = '700 38px "Archivo Black", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 8; x.strokeStyle = 'rgba(0,0,0,.8)'; x.strokeText(text, 128, 34); x.fillStyle = color; x.fillText(text, 128, 34);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  };
  // icônes au-dessus des gardes : ? (soupçon) ! (alerte) ◆ (repéré par scan / ping)
  const iconT = {};
  MD.iconTex = function (k) {
    if (iconT[k]) return iconT[k];
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d');
    x.font = '900 52px "Archivo Black", system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 8; x.strokeStyle = '#000';
    if (k === 'dia') { x.fillStyle = '#ff3b30'; x.beginPath(); x.moveTo(32, 6); x.lineTo(56, 32); x.lineTo(32, 58); x.lineTo(8, 32); x.closePath(); x.stroke(); x.fill(); }
    else if (k === 'ping') { x.fillStyle = '#ffc928'; x.beginPath(); x.moveTo(32, 6); x.lineTo(56, 32); x.lineTo(32, 58); x.lineTo(8, 32); x.closePath(); x.stroke(); x.fill(); }
    else { x.fillStyle = k === '!' ? '#ff3b30' : '#ffc928'; x.strokeText(k, 32, 36); x.fillText(k, 32, 36); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; iconT[k] = t; return t;
  };
})();
