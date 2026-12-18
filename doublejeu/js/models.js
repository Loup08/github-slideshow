/* DOUBLE JEU — modèles 3D : personnages (peu d'appels de dessin), drones, tourelles, véhicules, armes en vue subjective, objets. */
(function () {
  'use strict';
  const DJ = (window.DJ = window.DJ || {});
  const T = THREE;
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
  const glow = (hex, k = 3) => glowM[hex + '_' + k] || (glowM[hex + '_' + k] = new T.MeshBasicMaterial({ color: new T.Color(hex).multiplyScalar(k) }));
  MD.glow = glow;
  const shadowG = new T.CircleGeometry(0.5, 14);
  const shadowM = new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.6, depthWrite: false, alphaMap: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.5, '#888'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })() });
  function blob(g, r) { const s = new T.Mesh(shadowG, shadowM); s.rotation.x = -Math.PI / 2; s.position.y = 0.02; s.scale.setScalar(r || 1); s.renderOrder = 1; g.add(s); return s; }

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

  function gunParts(kind) {
    const k = 0x1a1c20, mt = 0x4a4f58, wd = 0x6a4428, au = 0xd8a830;
    switch (kind) {
      case 'baton': return [[BOX(0.05, 0.05, 0.55), 0x111111, 0.12, -0.16, -0.5, -0.5, 0, 0]];
      case 'shotgun': return [[BOX(0.06, 0.08, 0.62), wd, 0.06, -0.08, -0.55], [CYL(0.022, 0.022, 0.5, 6), mt, 0.06, -0.04, -0.75, Math.PI / 2]];
      case 'sniper': return [[BOX(0.05, 0.07, 0.8), 0x2a3022, 0.06, -0.08, -0.6], [CYL(0.03, 0.03, 0.24, 8), k, 0.06, 0.0, -0.5, Math.PI / 2]];
      case 'goldgun': return [[BOX(0.08, 0.1, 0.6), au, 0.06, -0.08, -0.55], [CYL(0.04, 0.04, 0.3, 8), au, 0.06, -0.08, -0.85, Math.PI / 2]];
      case 'rifle': return [[BOX(0.06, 0.09, 0.62), k, 0.06, -0.08, -0.55], [BOX(0.03, 0.12, 0.05), mt, 0.06, -0.16, -0.5, 0.3, 0, 0]];
      case 'smg': return [[BOX(0.06, 0.09, 0.42), k, 0.06, -0.08, -0.5], [BOX(0.03, 0.14, 0.04), mt, 0.06, -0.17, -0.48]];
      default: return [[BOX(0.05, 0.08, 0.3), k, 0.06, -0.06, -0.5]];
    }
  }

  const humanCache = {};
  function humanGeo(key) {
    if (humanCache[key]) return humanCache[key];
    const L = MD.LOOKS[key];
    const s = 1;
    const body = [];
    // bassin, torse, gilet
    body.push([BOX(0.34, 0.2, 0.22), L.legs, 0, 0.94, 0]);
    body.push([CAP(0.16, 0.3), L.top, 0, 1.24, 0, 0, 0, 0, 1.32, 1, 0.82]);
    body.push([BOX(0.4, 0.4, 0.28), L.vest, 0, 1.24, 0.005, 0, 0, 0, L.tank ? 0.9 : 1, 1, L.tank ? 0.5 : 1]);
    body.push([BOX(0.38, 0.06, 0.25), 0x1a1410, 0, 1.02, 0]);
    if (L.badge) body.push([BOX(0.07, 0.07, 0.02), L.badge, -0.1, 1.33, -0.145]);
    if (L.pads) { body.push([SPH(0.11, 8, 6), L.vest, -0.24, 1.42, 0, 0, 0, 0, 1, 0.7, 1]); body.push([SPH(0.11, 8, 6), L.vest, 0.24, 1.42, 0, 0, 0, 0, 1, 0.7, 1]); }
    if (L.chain) body.push([BOX(0.2, 0.03, 0.02), L.chain, 0, 1.38, -0.15]);
    // cou + tête
    body.push([CYL(0.06, 0.07, 0.1, 8), L.skin, 0, 1.5, 0]);
    body.push([SPH(0.125, 12, 10), L.skin, 0, 1.64, 0, 0, 0, 0, 1, 1.12, 1.05]);
    body.push([BOX(0.035, 0.022, 0.02), 0x15100c, -0.045, 1.67, -0.118]);
    body.push([BOX(0.035, 0.022, 0.02), 0x15100c, 0.045, 1.67, -0.118]);
    if (L.mask) body.push([BOX(0.23, 0.1, 0.06), L.mask, 0, 1.59, -0.1]);
    switch (L.hat) {
      case 'hood': body.push([SPH(0.15, 12, 10), L.hatC, 0, 1.68, 0.025, 0, 0, 0, 1.05, 1.08, 1.08]); body.push([BOX(0.32, 0.16, 0.12), L.hatC, 0, 1.47, 0.1]); break;
      case 'cap': body.push([CYL(0.135, 0.135, 0.09, 12), L.hatC, 0, 1.76, 0]); body.push([BOX(0.24, 0.025, 0.14), L.hatC, 0, 1.73, -0.15]); break;
      case 'helmet': body.push([SPH(0.155, 12, 8), L.hatC, 0, 1.69, 0, 0, 0, 0, 1, 0.95, 1.05]); break;
      case 'beret': body.push([CYL(0.13, 0.14, 0.06, 12), L.hatC, 0.02, 1.77, 0, 0, 0, 0.25]); break;
      case 'hair': body.push([SPH(0.13, 12, 8), L.hatC, 0, 1.7, 0.02, 0, 0, 0, 1.02, 0.7, 1.05]); break;
      case 'bald': break;
    }
    // jambes (cuisse + tibia par côté)
    const thigh = merge([[CAP(0.085, 0.3), L.legs, 0, -0.21, 0]]);
    const shin = merge([[CAP(0.075, 0.28), L.legs, 0, -0.18, 0], [BOX(0.13, 0.1, 0.25), L.boots, 0, -0.4, -0.04]]);
    // bras + arme (pose de visée)
    const arm = [];
    const melee = L.gun === 'baton';
    arm.push([CAP(0.06, 0.22), L.top, 0.21, -0.12, -0.08, 1.15, 0, 0]);
    arm.push([CAP(0.055, 0.22), L.top, 0.14, -0.18, -0.3, 1.45, 0, 0.3]);
    arm.push([SPH(0.055, 8, 6), L.gloves, 0.08, -0.1, -0.42]);
    arm.push([CAP(0.06, 0.22), L.top, -0.21, -0.12, -0.08, 1.15, 0, 0]);
    arm.push([CAP(0.055, 0.22), L.top, -0.12, -0.16, -0.32, 1.45, 0, -0.45]);
    arm.push([SPH(0.055, 8, 6), L.gloves, melee ? -0.1 : 0.03, -0.1, melee ? -0.42 : -0.56]);
    for (const p of gunParts(L.gun)) arm.push(p);
    if (L.shield) {
      arm.push([BOX(0.62, 1.05, 0.06), 0x14181f, -0.06, -0.3, -0.62]);
      arm.push([BOX(0.4, 0.14, 0.065), 0x3a5a7a, -0.06, 0.08, -0.62]);
      arm.push([BOX(0.5, 0.05, 0.066), 0xd8b030, -0.06, -0.5, -0.62]);
    }
    const out = { body: merge(body), thigh, shin, arm: merge(arm), L };
    humanCache[key] = out;
    return out;
  }

  MD.human = function (key) {
    const G = humanGeo(key), L = G.L;
    const g = new T.Group();
    const mat = new T.MeshLambertMaterial({ vertexColors: true });
    const root = new T.Group(); g.add(root);
    const sc = L.big || 1;
    root.scale.setScalar(sc);
    const body = new T.Mesh(G.body, mat); root.add(body);
    const legs = [], knees = [];
    for (const sx of [-0.1, 0.1]) {
      const hip = new T.Group(); hip.position.set(sx, 0.9, 0); root.add(hip);
      hip.add(new T.Mesh(G.thigh, mat));
      const knee = new T.Group(); knee.position.set(0, -0.44, 0); hip.add(knee);
      knee.add(new T.Mesh(G.shin, mat));
      legs.push(hip); knees.push(knee);
    }
    const arms = new T.Group(); arms.position.set(0, 1.38, 0); root.add(arms);
    arms.add(new T.Mesh(G.arm, mat));
    let glowMesh = null;
    const gc = L.visor || L.goggles || L.glowC;
    if (gc) {
      glowMesh = new T.Mesh(BOX(0.2, 0.045, 0.03), glow(gc, 3));
      glowMesh.position.set(0, L.hat === 'hood' ? 1.665 : 1.665, -0.122);
      if (L.monocle) { glowMesh.scale.set(0.25, 1, 1); glowMesh.position.x = 0.045; }
      root.add(glowMesh);
    }
    const flash = new T.Mesh(SPH(0.09, 6, 4), glow(0xffc060, 6));
    flash.position.set(0.06, -0.06, L.gun === 'sniper' ? -1.02 : L.gun === 'pistol' ? -0.7 : -0.9);
    flash.visible = false;
    arms.add(flash);
    blob(g, 0.9 * sc);
    g.userData = { root, body, legs, knees, arms, flash, mat, glowMesh, phase: Math.random() * 6, flashT: 0, hurtT: 0, kick: 0, fall: Math.random() < 0.5 ? 1 : -1, side: (Math.random() - 0.5) * 0.6, melee: L.gun === 'baton', probe: new T.Color(1, 1, 1) };
    return g;
  };

  // st : { mv (0..1), dead, deadT, pitch, run }
  MD.anim = function (g, dt, st) {
    const u = g.userData;
    if (!u.legs) return animOther(g, dt, st);
    if (st.dead) {
      const k = Math.min(1, st.deadT * 2.6);
      const e = 1 - (1 - k) * (1 - k);
      u.root.rotation.x = u.fall * e * Math.PI * 0.49;
      u.root.rotation.z = u.side * e;
      u.root.position.y = e * 0.12;
      u.legs[0].rotation.x = u.legs[1].rotation.x = -u.fall * e * 0.6;
      u.knees[0].rotation.x = u.knees[1].rotation.x = e * 0.9 * (u.fall > 0 ? -1 : 0.4);
      u.arms.rotation.x = -e * 0.9 * u.fall;
      u.flash.visible = false;
      u.mat.emissive.setHex(0);
      if (u.glowMesh) u.glowMesh.visible = k < 1;
      return;
    }
    u.root.rotation.x = 0; u.root.rotation.z = 0; u.root.position.y = 0;
    if (u.glowMesh) u.glowMesh.visible = true;
    const mv = st.mv || 0;
    u.phase += dt * (5 + mv * 6) * (mv > 0.05 ? 1 : 0);
    const a = Math.sin(u.phase) * 0.75 * Math.min(1, mv * 1.4);
    u.legs[0].rotation.x = a; u.legs[1].rotation.x = -a;
    u.knees[0].rotation.x = -Math.max(0, Math.sin(u.phase + 1.4)) * 1.1 * Math.min(1, mv * 1.4);
    u.knees[1].rotation.x = -Math.max(0, Math.sin(u.phase + 1.4 + Math.PI)) * 1.1 * Math.min(1, mv * 1.4);
    u.body.position.y = Math.abs(Math.cos(u.phase)) * 0.035 * mv;
    u.kick = Math.max(0, u.kick - dt * 8);
    let ax = (st.pitch || 0) - u.kick * 0.25;
    if (u.melee && u.flashT > 0) ax -= 0.9;
    if (st.carry) ax = 0.5;
    u.arms.rotation.x = ax;
    u.arms.position.y = 1.38 + u.body.position.y;
    if (u.flashT > 0) { u.flashT -= dt; u.flash.visible = !u.melee; } else u.flash.visible = false;
    if (u.hurtT > 0) { u.hurtT -= dt; u.mat.emissive.setRGB(0.7, 0.05, 0.02); }
    else if (st.rage) u.mat.emissive.setRGB(0.35 + Math.sin(performance.now() / 90) * 0.15, 0.02, 0);
    else u.mat.emissive.setHex(0);
    u.mat.color.copy(u.probe);
  };
  MD.fire = (g) => { const u = g.userData; u.flashT = 0.06; u.kick = 1; };

  /* ------------------------------------------------------------ drone, tourelle */
  MD.drone = function () {
    const g = new T.Group();
    const mat = new T.MeshLambertMaterial({ vertexColors: true });
    const root = new T.Group(); g.add(root);
    const parts = [[BOX(0.42, 0.14, 0.42), 0x24282e, 0, 0, 0], [BOX(0.2, 0.1, 0.2), 0x111317, 0, -0.1, -0.05], [CYL(0.03, 0.03, 0.18, 6), 0x111111, 0, -0.12, -0.2, Math.PI / 2]];
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      parts.push([BOX(0.32, 0.03, 0.04), 0x34383e, x * 0.22, 0.02, z * 0.22, 0, Math.atan2(z, x) * -1 + Math.PI / 2, 0]);
      parts.push([CYL(0.03, 0.03, 0.06, 6), 0x111111, x * 0.33, 0.06, z * 0.33]);
    }
    root.add(new T.Mesh(merge(parts), mat));
    const disc = new T.Mesh(new T.CircleGeometry(0.17, 12), new T.MeshBasicMaterial({ color: 0x9aa4b0, transparent: true, opacity: 0.25, side: T.DoubleSide, depthWrite: false }));
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const d = disc.clone(); d.rotation.x = -Math.PI / 2; d.position.set(x * 0.33, 0.1, z * 0.33); root.add(d); }
    const eye = new T.Mesh(SPH(0.045, 8, 6), glow(0xff2020, 5)); eye.position.set(0, -0.1, -0.16); root.add(eye);
    const flash = new T.Mesh(SPH(0.07, 6, 4), glow(0xffc060, 6)); flash.position.set(0, -0.12, -0.32); flash.visible = false; root.add(flash);
    blob(g, 0.5);
    g.userData = { kind: 'drone', root, mat, flash, flashT: 0, hurtT: 0, eye, phase: Math.random() * 6, probe: new T.Color(1, 1, 1) };
    return g;
  };
  MD.turret = function () {
    const g = new T.Group();
    const mat = new T.MeshLambertMaterial({ vertexColors: true });
    g.add(new T.Mesh(merge([[CYL(0.35, 0.5, 0.15, 10), 0x2a2e34, 0, 0.08, 0], [CYL(0.1, 0.12, 0.9, 8), 0x3a3f46, 0, 0.6, 0], [BOX(0.3, 0.3, 0.3), 0x24282e, 0, 1.05, 0]]), mat));
    const head = new T.Group(); head.position.set(0, 1.25, 0); g.add(head);
    head.add(new T.Mesh(merge([[BOX(0.5, 0.32, 0.6), 0x3a4048, 0, 0, 0], [CYL(0.04, 0.04, 0.6, 6), 0x111111, 0.1, -0.02, -0.55, Math.PI / 2], [CYL(0.04, 0.04, 0.6, 6), 0x111111, -0.1, -0.02, -0.55, Math.PI / 2], [BOX(0.52, 0.08, 0.3), 0xd8a020, 0, 0.17, 0.05]]), mat));
    const lamp = new T.Mesh(BOX(0.12, 0.08, 0.04), new T.MeshBasicMaterial({ color: new T.Color(4, 0.3, 0.2) }));
    lamp.position.set(0, 0.06, -0.31); head.add(lamp);
    const flash = new T.Mesh(SPH(0.1, 6, 4), glow(0xffc060, 6)); flash.position.set(0, -0.02, -0.9); flash.visible = false; head.add(flash);
    blob(g, 0.8);
    g.userData = { kind: 'turret', head, mat, flash, flashT: 0, hurtT: 0, lamp, probe: new T.Color(1, 1, 1) };
    return g;
  };
  function animOther(g, dt, st) {
    const u = g.userData;
    if (u.flashT > 0) { u.flashT -= dt; u.flash.visible = true; } else u.flash.visible = false;
    if (u.hurtT > 0) { u.hurtT -= dt; u.mat.emissive.setRGB(0.8, 0.1, 0.05); } else u.mat.emissive.setHex(0);
    u.mat.color.copy(u.probe);
    if (u.kind === 'drone') {
      if (st.dead) { const k = Math.min(1, st.deadT * 1.5); u.root.position.y = Math.max(0.15, (st.y || 2.4) * (1 - k * k)); u.root.rotation.z = k * 1.2; u.eye.visible = false; return; }
      u.phase += dt * 3;
      u.root.position.y = (st.y || 2.4) + Math.sin(u.phase) * 0.08;
      u.root.rotation.x = (st.mv || 0) * 0.25;
      u.root.rotation.z = Math.sin(u.phase * 0.7) * 0.05;
    } else if (u.kind === 'turret') {
      u.head.rotation.x = st.dead ? 0.5 : (st.pitch || 0);
      u.lamp.material.color.setRGB(st.friendly ? 0.3 : 4, st.friendly ? 4 : 0.3, 0.2);
      if (st.dead) u.lamp.material.color.setRGB(0.05, 0.05, 0.05);
    } else if (u.kind === 'car' || u.kind === 'bike' || u.kind === 'heli') {
      if (u.rotor) u.rotor.rotation.y += dt * 30;
    }
  }
  MD.animOther = animOther;

  /* ------------------------------------------------------------ véhicules (course-poursuite) */
  MD.car = function (armored) {
    const g = new T.Group();
    const mat = new T.MeshLambertMaterial({ vertexColors: true });
    const c = armored ? 0x1c2420 : [0x15161a, 0x2a2e36, 0x3a0c0c][Math.floor(Math.random() * 3)];
    const parts = [[BOX(1.9, 0.6, 4.4), c, 0, 0.62, 0], [BOX(1.7, 0.55, 2.2), c, 0, 1.18, 0.3], [BOX(1.72, 0.45, 0.05), 0x0a1018, 0, 1.18, -0.82, -0.5, 0, 0], [BOX(1.6, 0.2, 0.1), 0x222222, 0, 0.45, -2.2]];
    for (const [x, z] of [[0.92, 1.4], [-0.92, 1.4], [0.92, -1.4], [-0.92, -1.4]]) parts.push([CYL(0.36, 0.36, 0.28, 10), 0x0e0e0e, x, 0.36, z, 0, 0, Math.PI / 2]);
    if (armored) { parts.push([BOX(2.0, 0.5, 0.3), 0x3a3f36, 0, 0.6, -2.3]); parts.push([BOX(1.9, 0.1, 2.3), 0x3a3f36, 0, 1.47, 0.3]); }
    g.add(new T.Mesh(merge(parts), mat));
    const hl = glow(0xfff2d0, 6);
    for (const x of [0.65, -0.65]) { const m = new T.Mesh(BOX(0.35, 0.12, 0.05), hl); m.position.set(x, 0.72, -2.22); g.add(m); }
    const tl = glow(0xff2010, 3);
    for (const x of [0.7, -0.7]) { const m = new T.Mesh(BOX(0.3, 0.1, 0.05), tl); m.position.set(x, 0.72, 2.22); g.add(m); }
    // cônes de phares
    const cone = new T.Mesh(new T.ConeGeometry(1.6, 9, 12, 1, true), new T.MeshBasicMaterial({ color: new T.Color(0.35, 0.33, 0.28), transparent: true, opacity: 0.18, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
    cone.rotation.x = -Math.PI / 2; cone.position.set(0, 0.7, -6.6); g.add(cone);
    g.userData = { kind: 'car', mat, hurtT: 0, flashT: 0, flash: new T.Object3D(), probe: new T.Color(1, 1, 1) };
    return g;
  };
  MD.bike = function () {
    const g = new T.Group();
    const mat = new T.MeshLambertMaterial({ vertexColors: true });
    const L = MD.LOOKS.m;
    g.add(new T.Mesh(merge([
      [CYL(0.33, 0.33, 0.12, 10), 0x0e0e0e, 0, 0.33, -0.7, 0, 0, Math.PI / 2], [CYL(0.33, 0.33, 0.14, 10), 0x0e0e0e, 0, 0.33, 0.7, 0, 0, Math.PI / 2],
      [BOX(0.3, 0.35, 1.2), 0x1a1a1a, 0, 0.65, 0], [BOX(0.32, 0.25, 0.5), 0x8a1010, 0, 0.9, -0.3],
      [CAP(0.16, 0.3), L.top, 0, 1.3, 0.1, -0.4, 0, 0], [SPH(0.14, 10, 8), 0x111111, 0, 1.68, -0.05], [CAP(0.08, 0.32), L.legs, 0.16, 0.85, 0.05, 1.2, 0, 0], [CAP(0.08, 0.32), L.legs, -0.16, 0.85, 0.05, 1.2, 0, 0],
      [CAP(0.055, 0.3), L.top, 0.2, 1.3, -0.2, 1.2, 0, 0.2], [BOX(0.05, 0.08, 0.35), 0x111111, 0.22, 1.22, -0.5],
    ]), mat));
    const hl = new T.Mesh(BOX(0.18, 0.12, 0.05), glow(0xfff2d0, 6)); hl.position.set(0, 0.95, -0.58); g.add(hl);
    const flash = new T.Mesh(SPH(0.08, 6, 4), glow(0xffc060, 6)); flash.position.set(0.22, 1.22, -0.75); flash.visible = false; g.add(flash);
    g.userData = { kind: 'bike', mat, hurtT: 0, flashT: 0, flash, probe: new T.Color(1, 1, 1) };
    return g;
  };
  MD.rider = function () {
    // buste de tireur penché à la fenêtre (cible séparée)
    const L = MD.LOOKS.m;
    const g = new T.Group();
    const mat = new T.MeshLambertMaterial({ vertexColors: true });
    g.add(new T.Mesh(merge([[CAP(0.16, 0.28), L.top, 0, 0.3, 0], [SPH(0.125, 10, 8), L.skin, 0, 0.66, 0], [BOX(0.24, 0.1, 0.06), L.mask, 0, 0.62, -0.1], [CYL(0.135, 0.135, 0.09, 10), L.hatC, 0, 0.77, 0],
      [CAP(0.055, 0.3), L.top, 0.18, 0.38, -0.25, 1.4, 0, 0], [CAP(0.055, 0.3), L.top, -0.1, 0.38, -0.28, 1.4, 0, -0.3], [BOX(0.06, 0.09, 0.45), 0x111111, 0.08, 0.36, -0.52]]), mat));
    const flash = new T.Mesh(SPH(0.08, 6, 4), glow(0xffc060, 6)); flash.position.set(0.08, 0.36, -0.82); flash.visible = false; g.add(flash);
    g.userData = { kind: 'rider', mat, hurtT: 0, flashT: 0, flash, probe: new T.Color(1, 1, 1) };
    return g;
  };
  MD.heli = function () {
    const g = new T.Group();
    const mat = new T.MeshLambertMaterial({ vertexColors: true });
    g.add(new T.Mesh(merge([
      [SPH(1.3, 14, 10), 0x1a1c22, 0, 0, 0, 0, 0, 0, 1, 0.9, 1.6], [BOX(0.35, 0.4, 4.2), 0x1a1c22, 0, 0.2, 3.4], [BOX(0.08, 1.1, 0.7), 0x1a1c22, 0, 0.7, 5.3],
      [BOX(0.12, 0.1, 2.8), 0x333333, 0.9, -1.25, 0], [BOX(0.12, 0.1, 2.8), 0x333333, -0.9, -1.25, 0], [BOX(1.4, 0.5, 1.2), 0x2a0c0c, 0, -0.1, -1.4],
      [BOX(0.6, 0.25, 0.25), 0x333333, 1.5, -0.4, -0.2], [BOX(0.6, 0.25, 0.25), 0x333333, -1.5, -0.4, -0.2],
    ]), mat));
    const glass = new T.Mesh(SPH(0.95, 10, 8), new T.MeshLambertMaterial({ color: 0x223040, emissive: 0x081018 })); glass.scale.set(1, 0.7, 0.9); glass.position.set(0, 0.25, -1.3); g.add(glass);
    const rotor = new T.Mesh(new T.CircleGeometry(5.5, 24), new T.MeshBasicMaterial({ color: 0x9aa0a8, transparent: true, opacity: 0.18, side: T.DoubleSide, depthWrite: false }));
    rotor.rotation.x = -Math.PI / 2; rotor.position.y = 1.45; g.add(rotor);
    const blades = new T.Mesh(BOX(10.5, 0.05, 0.3), new T.MeshLambertMaterial({ color: 0x111111 })); blades.position.y = 1.42;
    const bg = new T.Group(); bg.add(blades); const b2 = blades.clone(); b2.rotation.y = Math.PI / 2; bg.add(b2); g.add(bg);
    const red = new T.Mesh(SPH(0.08, 6, 4), glow(0xff2020, 8)); red.position.set(0, 1.3, 5.6); g.add(red);
    const beam = new T.Mesh(new T.ConeGeometry(4, 22, 16, 1, true), new T.MeshBasicMaterial({ color: new T.Color(0.4, 0.4, 0.35), transparent: true, opacity: 0.12, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
    beam.geometry.translate(0, -11, 0);
    const bp = new T.Group(); bp.position.set(0, -1, -1.8); bp.add(beam); g.add(bp);
    const flash = new T.Mesh(SPH(0.2, 6, 4), glow(0xffc060, 6)); flash.position.set(1.5, -0.4, -0.9); flash.visible = false; g.add(flash);
    g.userData = { kind: 'heli', mat, hurtT: 0, flashT: 0, flash, rotor: bg, beam: bp, probe: new T.Color(1, 1, 1) };
    return g;
  };

  /* ------------------------------------------------------------ armes en vue subjective */
  let stdCache = {};
  function std(c, metal, rough) {
    const k = c + '_' + metal + '_' + rough;
    return stdCache[k] || (stdCache[k] = new T.MeshStandardMaterial({ color: c, metalness: metal, roughness: rough, envMap: DJ.GFX && DJ.GFX.env, envMapIntensity: 1.1 }));
  }
  MD.resetStd = () => { stdCache = {}; };
  const VIEW = {
    pistol: (m) => [
      [BOX(0.034, 0.038, 0.2), m.metal, 0, 0.03, -0.06], [BOX(0.03, 0.026, 0.17), m.poly, 0, 0.0, -0.05], [BOX(0.03, 0.11, 0.045), m.poly, 0, -0.055, 0.02, 0.22],
      [CYL(0.018, 0.018, 0.15, 10), m.dark, 0, 0.03, -0.24, Math.PI / 2], [BOX(0.008, 0.012, 0.01), m.dark, 0, 0.055, -0.15],
    ],
    smg: (m) => [
      [BOX(0.05, 0.065, 0.28), m.poly, 0, 0.02, -0.08], [BOX(0.03, 0.16, 0.04), m.metal, 0, -0.08, -0.12, 0.1], [BOX(0.03, 0.1, 0.04), m.poly, 0, -0.06, 0.02, 0.25],
      [CYL(0.014, 0.014, 0.14, 8), m.dark, 0, 0.03, -0.28, Math.PI / 2], [BOX(0.02, 0.02, 0.2), m.metal, 0, 0.01, 0.14], [BOX(0.012, 0.02, 0.05), m.dark, 0, 0.065, -0.05],
    ],
    shotgun: (m) => [
      [CYL(0.02, 0.02, 0.6, 10), m.metal, 0, 0.03, -0.3, Math.PI / 2], [CYL(0.016, 0.016, 0.45, 8), m.dark, 0, -0.005, -0.25, Math.PI / 2], [BOX(0.05, 0.06, 0.2), m.dark, 0, 0.02, 0.02],
      [BOX(0.045, 0.05, 0.16), m.wood, 0, -0.005, -0.3], [BOX(0.04, 0.07, 0.26), m.wood, 0, -0.02, 0.2, -0.12],
    ],
    rifle: (m) => [
      [BOX(0.05, 0.07, 0.32), m.poly, 0, 0.02, -0.05], [BOX(0.045, 0.055, 0.22), m.dark, 0, 0.025, -0.3], [CYL(0.012, 0.012, 0.2, 8), m.metal, 0, 0.03, -0.5, Math.PI / 2],
      [BOX(0.03, 0.15, 0.05), m.metal, 0, -0.08, -0.08, 0.28], [BOX(0.03, 0.09, 0.04), m.poly, 0, -0.06, 0.06, 0.3], [BOX(0.035, 0.07, 0.2), m.poly, 0, 0.0, 0.22],
      [BOX(0.03, 0.035, 0.08), m.dark, 0, 0.075, -0.06], [BOX(0.026, 0.026, 0.01), m.glass, 0, 0.075, -0.1],
    ],
    magnum: (m) => [
      [CYL(0.032, 0.032, 0.06, 8), m.metal, 0, 0.02, -0.02, Math.PI / 2], [BOX(0.026, 0.035, 0.24), m.metal, 0, 0.03, -0.16], [BOX(0.03, 0.1, 0.045), m.wood, 0, -0.05, 0.05, 0.3],
      [BOX(0.03, 0.03, 0.1), m.metal, 0, 0.0, 0.02], [BOX(0.008, 0.015, 0.012), m.dark, 0, 0.055, -0.26],
    ],
    lmg: (m) => [
      [BOX(0.07, 0.09, 0.36), m.poly, 0, 0.02, -0.05], [CYL(0.016, 0.016, 0.42, 8), m.metal, 0, 0.03, -0.42, Math.PI / 2], [CYL(0.07, 0.07, 0.06, 14), m.dark, 0.0, -0.06, -0.05, 0, 0, Math.PI / 2],
      [BOX(0.035, 0.09, 0.04), m.poly, 0, -0.06, 0.1, 0.3], [BOX(0.04, 0.07, 0.22), m.poly, 0, 0.0, 0.25], [BOX(0.02, 0.05, 0.12), m.metal, 0, 0.09, -0.05],
    ],
    launcher: (m) => [
      [CYL(0.045, 0.045, 0.45, 12), m.dark, 0, 0.03, -0.18, Math.PI / 2], [CYL(0.065, 0.065, 0.1, 10), m.metal, 0, 0.0, 0.02, Math.PI / 2], [BOX(0.03, 0.1, 0.04), m.poly, 0, -0.07, 0.1, 0.25],
      [BOX(0.04, 0.06, 0.2), m.poly, 0, -0.01, 0.25], [BOX(0.02, 0.05, 0.03), m.glass, 0, 0.09, -0.12],
    ],
  };
  MD.viewGun = function (kind, sleeveC, gloveC) {
    const m = { metal: std(0x5a6068, 0.85, 0.32), dark: std(0x1a1c20, 0.6, 0.45), poly: std(0x24262a, 0.1, 0.7), wood: std(0x7a4a26, 0, 0.6), glass: new T.MeshBasicMaterial({ color: new T.Color(4, 0.4, 0.3) }) };
    const g = new T.Group();
    const parts = VIEW[kind](m);
    for (const [geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0] of parts) {
      const o = new T.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o);
    }
    // bras : manche + gant (main droite sur la crosse, main gauche devant)
    const sl = new T.MeshLambertMaterial({ color: sleeveC }), gl = new T.MeshLambertMaterial({ color: gloveC });
    const long = kind !== 'pistol' && kind !== 'magnum';
    const rArm = new T.Mesh(CAP(0.045, 0.32), sl); rArm.position.set(0.07, -0.17, 0.2); rArm.rotation.set(1.05, 0, -0.35); g.add(rArm);
    const rHand = new T.Mesh(BOX(0.06, 0.07, 0.09), gl); rHand.position.set(0.01, -0.06, 0.03); g.add(rHand);
    const lArm = new T.Mesh(CAP(0.045, 0.34), sl); lArm.position.set(long ? -0.1 : -0.08, -0.18, long ? -0.12 : 0.12); lArm.rotation.set(1.1, 0, long ? 0.75 : 0.6); g.add(lArm);
    const lHand = new T.Mesh(BOX(0.065, 0.06, 0.08), gl); lHand.position.set(long ? -0.012 : -0.022, long ? -0.03 : -0.06, long ? -0.28 : 0.01); g.add(lHand);
    const muzzle = new T.Object3D();
    muzzle.position.set(0, 0.03, { pistol: -0.33, smg: -0.36, shotgun: -0.62, rifle: -0.61, magnum: -0.29, lmg: -0.64, launcher: -0.42 }[kind]);
    g.add(muzzle);
    g.userData = { muzzle, lHand, lArm };
    return g;
  };

  /* ------------------------------------------------------------ objets et décor */
  const lamC = {};
  const lam = (c, e) => lamC[c + '_' + (e || 0)] || (lamC[c + '_' + (e || 0)] = new T.MeshLambertMaterial({ color: c, emissive: e || 0 }));
  MD.lam = lam;
  function mesh(geo, m, x = 0, y = 0, z = 0, parent, rx = 0, ry = 0, rz = 0) {
    const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); if (parent) parent.add(o); return o;
  }
  MD.mesh = mesh;
  MD.BOX = BOX; MD.CYL = CYL; MD.SPH = SPH; MD.CAP = CAP;
  const CELL = 2.5;
  MD.prop = function (kind, th, E) {
    const g = new T.Group();
    const R = Math.random;
    switch (kind) {
      case 'crate': {
        const t = E.matTex('crate');
        mesh(BOX(CELL * 0.9, 1.5, CELL * 0.9), t, 0, 0.75, 0, g);
        if (R() < 0.5) mesh(BOX(1.1, 0.8, 1.1), t, (R() - 0.5) * 0.6, 1.9, (R() - 0.5) * 0.6, g, 0, R() * 1.5);
        break;
      }
      case 'desk': {
        mesh(BOX(CELL * 0.95, 0.08, CELL * 0.62), lam(0x5a3a20), 0, 1.0, 0, g);
        mesh(BOX(CELL * 0.9, 0.95, CELL * 0.5), lam(0x3b2616), 0, 0.48, 0.03, g);
        if (R() < 0.6) { mesh(BOX(0.5, 0.34, 0.04), lam(0x15171a), 0.4, 1.25, 0.15, g); mesh(BOX(0.44, 0.28, 0.01), MD.glow(0x5ab0ff, 1.4), 0.4, 1.25, 0.125, g); }
        if (R() < 0.6) mesh(BOX(0.3, 0.02, 0.4), lam(0xeeeadf), -0.5, 1.05, 0, g, 0, R());
        break;
      }
      case 'pillar':
        mesh(CYL(0.5, 0.55, 6, 14), E.matTex('marble'), 0, 3, 0, g);
        mesh(BOX(1.3, 0.3, 1.3), lam(0xd8d2c4), 0, 0.15, 0, g);
        mesh(BOX(1.3, 0.3, 1.3), lam(0xd8d2c4), 0, (th.wallH || 4) - 0.15, 0, g);
        break;
      case 'shelf':
        if (th.tech) {
          mesh(BOX(CELL * 0.95, 2.5, CELL * 0.8), E.matTex('tech'), 0, 1.25, 0, g);
          for (let i = 0; i < 7; i++) {
            const c = R() < 0.7 ? 0x33ddff : R() < 0.5 ? 0x44ff99 : 0xff5040;
            mesh(BOX(CELL * 0.85, 0.03, 0.02), MD.glow(c, 2.2), 0, 0.3 + i * 0.32, -CELL * 0.41, g);
            mesh(BOX(CELL * 0.85, 0.03, 0.02), MD.glow(c, 2.2), 0, 0.3 + i * 0.32, CELL * 0.41, g);
          }
        } else {
          mesh(BOX(CELL * 0.95, 2.4, CELL * 0.6), lam(0x4a3826), 0, 1.2, 0, g);
          for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) mesh(BOX(0.36, 0.38, CELL * 0.62), lam([0x8a4a3a, 0x3a5a8a, 0xb09a6a, 0x5a7a4a, 0x6a2a4a][(i + j * 3) % 5]), -0.9 + j * 0.45, 0.3 + i * 0.55, 0, g);
        }
        break;
      case 'slot': {
        mesh(BOX(1.1, 1.85, 1.0), lam(0x3a0a20), 0, 0.92, 0, g);
        mesh(BOX(1.12, 0.12, 1.02), lam(0xc9a227), 0, 1.9, 0, g);
        const c = [0xff4fd8, 0x4ff0ff, 0xffe04f, 0x7aff5a][Math.floor(R() * 4)];
        mesh(BOX(0.8, 0.6, 0.05), MD.glow(c, 2), 0, 1.3, -0.52, g);
        mesh(BOX(1.0, 0.08, 0.05), MD.glow(0xffd060, 3), 0, 1.7, -0.52, g);
        mesh(BOX(0.08, 0.5, 0.08), lam(0xdddddd), 0.62, 1.2, 0, g);
        break;
      }
      case 'goldslot':
        mesh(BOX(1.1, 1.85, 1.0), lam(0xc9a227, 0x3a2a00), 0, 0.92, 0, g);
        mesh(BOX(0.8, 0.6, 0.05), MD.glow(0xfff0a0, 2.5), 0, 1.3, -0.52, g);
        mesh(BOX(0.08, 0.5, 0.08), lam(0xdddddd), 0.62, 1.2, 0, g);
        break;
      case 'roulette':
        mesh(BOX(CELL * 0.98, 0.9, CELL * 0.9), lam(0x2c1a10), 0, 0.45, 0, g);
        mesh(BOX(CELL * 0.92, 0.06, CELL * 0.84), lam(0x0f6a35), 0, 0.93, 0, g);
        mesh(CYL(0.45, 0.45, 0.12, 20), lam(0x8a5a20), 0.5, 1.0, 0, g);
        mesh(CYL(0.3, 0.3, 0.13, 16), lam(0x1a1010), 0.5, 1.0, 0, g);
        for (let i = 0; i < 5; i++) mesh(CYL(0.06, 0.06, 0.04 + R() * 0.1, 10), lam([0xe02020, 0x2020e0, 0x111111, 0xeeeeee, 0x20a040][i]), -0.6 + R() * 0.6, 0.98, (R() - 0.5) * 0.8, g);
        break;
      case 'car': {
        const c = [0x8a1c1c, 0x1c3a8a, 0x222222, 0xcfcfcf, 0x2a5a3a][Math.floor(R() * 5)];
        mesh(BOX(CELL * 0.85, 0.6, CELL * 0.98), lam(c), 0, 0.6, 0, g);
        mesh(BOX(CELL * 0.75, 0.5, CELL * 0.55), lam(c), 0, 1.15, 0.1, g);
        mesh(BOX(CELL * 0.76, 0.4, CELL * 0.5), lam(0x10181f), 0, 1.15, 0.1, g);
        for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) mesh(CYL(0.32, 0.32, 0.25, 10), lam(0x0e0e0e), x * CELL * 0.42, 0.32, z * CELL * 0.33, g, 0, 0, Math.PI / 2);
        break;
      }
      case 'van':
        mesh(BOX(CELL * 0.98, 2.1, CELL * 0.98), lam(0xdedede), 0, 1.25, 0, g);
        mesh(BOX(CELL * 0.99, 0.5, CELL * 0.3), lam(0x223040), 0, 1.8, 0, g);
        mesh(BOX(CELL * 0.99, 0.15, CELL * 0.99), lam(0x2a5aa8), 0, 1.1, 0, g);
        break;
      case 'palm': {
        for (let i = 0; i < 5; i++) mesh(CYL(0.2 - i * 0.015, 0.24 - i * 0.015, 1.05, 7), lam(0x6b4a2a), Math.sin(i * 0.5) * 0.15, 0.5 + i * 1.0, 0, g, 0, 0, Math.sin(i) * 0.05);
        const lm = new T.MeshLambertMaterial({ color: 0x2f7a32, side: T.DoubleSide });
        for (let i = 0; i < 8; i++) { const l = mesh(BOX(0.6, 0.03, 2.6), lm, 0, 5.1, 0, g); l.rotation.y = (i * Math.PI) / 4; l.rotation.x = 0.45; l.translateZ(1.2); }
        break;
      }
      case 'statue':
        mesh(BOX(0.9, 0.8, 0.9), lam(0xd8d4cc), 0, 0.4, 0, g);
        mesh(CAP(0.22, 0.6), lam(0xe8e4dc), 0, 1.4, 0, g);
        mesh(SPH(0.17, 10, 8), lam(0xe8e4dc), 0, 2.12, 0, g);
        mesh(CAP(0.07, 0.4), lam(0xe8e4dc), 0.3, 1.6, 0, g, 0, 0, 0.6);
        break;
      case 'sarcophagus':
        mesh(BOX(CELL * 0.6, 1.1, CELL * 0.95), lam(0xc9a23a, 0x201500), 0, 0.55, 0, g);
        mesh(BOX(CELL * 0.5, 0.1, CELL * 0.85), lam(0x1a4a8a), 0, 1.12, 0, g);
        mesh(SPH(0.25, 10, 8), lam(0xc9a23a, 0x201500), 0, 1.15, -CELL * 0.33, g);
        break;
      case 'console':
        mesh(BOX(1.0, 1.0, 0.8), lam(0x2a2f36), 0, 0.5, 0, g);
        mesh(BOX(1.02, 0.06, 0.82), lam(0x444a52), 0, 1.0, 0, g);
        break;
      case 'barrel':
        mesh(CYL(0.36, 0.36, 1.1, 14), lam(0xb01c10), 0, 0.55, 0, g);
        mesh(CYL(0.37, 0.37, 0.08, 14), lam(0x2a2a2a), 0, 0.3, 0, g);
        mesh(CYL(0.37, 0.37, 0.08, 14), lam(0x2a2a2a), 0, 0.8, 0, g);
        mesh(BOX(0.3, 0.2, 0.02), lam(0xffd020), 0, 0.6, -0.36, g);
        break;
      case 'gold':
        for (let i = 0; i < 6; i++) mesh(BOX(0.5, 0.15, 0.25), lam(0xe0b030, 0x3a2800), (i % 3) * 0.55 - 0.55, 0.08 + Math.floor(i / 3) * 0.16, (R() - 0.5) * 0.3, g, 0, (R() - 0.5) * 0.2);
        break;
      case 'plant':
        mesh(CYL(0.3, 0.22, 0.5, 10), lam(0x5a3a2a), 0, 0.25, 0, g);
        mesh(SPH(0.5, 8, 6), lam(0x2f6a2a), 0, 0.95, 0, g);
        break;
      case 'sofa':
        mesh(BOX(CELL * 0.9, 0.45, 0.9), lam(0x4a1020), 0, 0.3, 0, g);
        mesh(BOX(CELL * 0.9, 0.6, 0.25), lam(0x4a1020), 0, 0.65, 0.35, g);
        break;
      case 'rock':
        for (let i = 0; i < 3; i++) mesh(new T.DodecahedronGeometry(0.6 + R() * 0.5, 0), E.matTex('rock'), (R() - 0.5) * 1, 0.4, (R() - 0.5) * 1, g, R(), R(), R());
        break;
      default:
        mesh(BOX(1, 1, 1), lam(0x888888), 0, 0.5, 0, g);
    }
    return g;
  };

  MD.item = function (kind) {
    const g = new T.Group();
    switch (kind) {
      case 'card': mesh(BOX(0.5, 0.04, 0.32), lam(0x2f8fff, 0x0a3070), 0, 0, 0, g); break;
      case 'book': mesh(BOX(0.5, 0.14, 0.38), lam(0x5a2a10), 0, 0, 0, g); mesh(BOX(0.2, 0.15, 0.2), lam(0xd8a838, 0x402800), 0, 0, 0, g); break;
      case 'chip': mesh(CYL(0.22, 0.22, 0.06, 16), lam(0x111111, 0x101010), 0, 0, 0, g); mesh(CYL(0.12, 0.12, 0.07, 12), lam(0xd8a838, 0x302000), 0, 0, 0, g); break;
      case 'diamond': mesh(new T.OctahedronGeometry(0.32), new T.MeshBasicMaterial({ color: new T.Color(1.2, 2.4, 4) }), 0, 0, 0, g); break;
      case 'key': mesh(BOX(0.5, 0.08, 0.1), lam(0xe0b030, 0x503800), 0, 0, 0, g); mesh(new T.TorusGeometry(0.12, 0.04, 6, 12), lam(0xe0b030, 0x503800), -0.3, 0, 0, g); break;
      case 'duck': case 'sduck': {
        const gm = kind === 'duck' ? new T.MeshLambertMaterial({ color: 0xffc928, emissive: 0x7a4a00 }) : new T.MeshLambertMaterial({ color: 0xd8dde6, emissive: 0x30343a });
        mesh(SPH(0.26, 12, 8), gm, 0, 0, 0, g).scale.set(1, 0.8, 1.25);
        mesh(SPH(0.16, 10, 8), gm, 0, 0.24, -0.2, g);
        mesh(BOX(0.12, 0.05, 0.14), lam(0xff7a00), 0, 0.22, -0.38, g);
        break;
      }
      case 'crate': mesh(BOX(0.8, 0.5, 0.5), lam(0x3a4a2a), 0, 0, 0, g); mesh(BOX(0.82, 0.08, 0.52), lam(0xd8b030), 0, 0.12, 0, g); break;
      case 'cash': mesh(BOX(0.42, 0.18, 0.26), lam(0x3f9a4a, 0x0a2a0a), 0, 0, 0, g); mesh(BOX(0.1, 0.19, 0.27), lam(0xe8e0c0), 0, 0, 0, g); break;
      case 'med': mesh(BOX(0.42, 0.3, 0.3), lam(0xeeeeee), 0, 0, 0, g); mesh(BOX(0.3, 0.08, 0.31), MD.glow(0xe02020, 1.5), 0, 0, 0, g); mesh(BOX(0.08, 0.3, 0.31), MD.glow(0xe02020, 1.5), 0, 0, 0, g); break;
      case 'ammo': mesh(BOX(0.4, 0.26, 0.26), lam(0x4a5a2a), 0, 0, 0, g); mesh(BOX(0.42, 0.06, 0.27), lam(0xd8a020), 0, 0.06, 0, g); break;
      case 'nade': mesh(SPH(0.09, 8, 6), lam(0x3a4a2a), 0, 0, 0, g); mesh(CYL(0.03, 0.03, 0.06, 6), lam(0x888888), 0, 0.1, 0, g); break;
      case 'shell': mesh(CYL(0.04, 0.04, 0.16, 8), lam(0x3a3a2a), 0, 0, 0, g, Math.PI / 2); mesh(SPH(0.04, 6, 4), MD.glow(0xffa040, 2), 0, 0, -0.08, g); break;
      case 'rocket': mesh(CYL(0.12, 0.12, 1.1, 8), lam(0x3a3a3a), 0, 0, 0, g, Math.PI / 2); mesh(SPH(0.14, 6, 4), MD.glow(0xffa040, 4), 0, 0, 0.6, g); break;
      case 'bag': case 'bag_gold': case 'bag_art': case 'bag_jewel': case 'bag_cash': {
        const c = kind === 'bag_gold' ? 0x5a4a20 : kind === 'bag_art' ? 0x2a3a4a : kind === 'bag_jewel' ? 0x3a2048 : 0x1e2a1e;
        mesh(CAP(0.24, 0.5), lam(c), 0, 0.24, 0, g, 0, 0, Math.PI / 2);
        mesh(BOX(0.05, 0.05, 0.5), lam(0x111111), 0, 0.5, 0, g);
        mesh(BOX(0.3, 0.2, 0.02), MD.glow(kind === 'bag_gold' ? 0xffc928 : kind === 'bag_art' ? 0x7ad0ff : kind === 'bag_jewel' ? 0xd080ff : 0x60ff80, 1.2), 0, 0.3, -0.23, g);
        break;
      }
      default: mesh(BOX(0.4, 0.4, 0.4), lam(0xffffff), 0, 0, 0, g);
    }
    return g;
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
