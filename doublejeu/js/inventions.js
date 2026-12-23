/* DOUBLE JEU — l'Atelier impossible : machine à écrire, théière, bocal de piranhas, bonsaï.
   Modèles et animations : blender/inventions.py et blender/fpinvent.py. S'ajoute à curiosites.js. */
(() => {
  'use strict';
  const DJ = (window.DJ = window.DJ || {}), T = window.THREE, M = DJ.MAU, R = Math.random, PI = Math.PI;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (x) => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); }, rs = () => R() - 0.5;

  M.ATELIER = ['machine', 'theiere', 'bocal', 'bonsai'];
  M.ORDRE.push(...M.ATELIER);
  M.groupe = (w) => (M.ATELIER.includes(w) ? 'Atelier impossible' : M.CURIEUX.includes(w) ? 'Cabinet de curiosités' : M.WEAP[w] ? 'Collection maudite' : 'Armes');
  Object.assign(M.WEAP, {
    machine: { name: 'La Machine à écrire', dmg: 21, rpm: 600, mag: 48, res: 240, spread: 0.02, reload: 3.0, noise: 15, pellets: 1, kick: 0.0045, price: 11500, col: 0xfff0c8, fl: 9 },
    theiere: { name: 'La Théière', dmg: 34, rpm: 105, mag: 8, res: 40, spread: 0, reload: 3.0, noise: 12, pellets: 1, kick: 0.024, price: 13500, proj: 'the', n: 3, col: 0xff9a40, fl: 8 },
    bonsai: { name: 'Le Bonsaï', dmg: 17, rpm: 74, mag: 6, res: 36, spread: 0.075, reload: 3.0, noise: 22, pellets: 9, kick: 0.042, price: 15500, col: 0xffa8c8, fl: 10 },
    bocal: { name: 'Le Bocal', dmg: 38, rpm: 96, mag: 6, res: 30, spread: 0, reload: 3.1, noise: 9, pellets: 1, kick: 0.022, price: 17000, proj: 'piranha', col: 0x70e0ff, fl: 6 },
  });
  Object.assign(M.VISE, { machine: [54, 0.30], theiere: [58, 0.36], bocal: [58, 0.38], bonsai: [58, 0.34] });
  Object.assign(M.GROS, { bonsai: 1 });
  Object.assign(M.DESC, {
    machine: 'Mitraille des lettres de plomb qui écrivent sur les murs. On change la feuille, on ramène le chariot : ding !',
    theiere: 'Trois giclées de thé bouillant en cloche, et des flaques brûlantes. Deux sucres, et elle se remet à siffler.',
    bocal: 'Des piranhas qui volent vers l’ennemi, le mordent, puis sautent sur le suivant. On en verse un nouveau sachet.',
    bonsai: 'Une gerbe d’épines et de pétales : des fleurs poussent aux impacts. On l’arrose, et il refleurit.',
  });
  Object.assign(M.VPROJ, { the: [16, 2.6], piranha: [11, 1.6] }); Object.assign(M.BPROJ, { the: 10, piranha: 8 });

  /* ------------------------------------------------------------ pièces vivantes en vue subjective */
  const O_ = M.outils, doux = O_.doux, COURSE = 0.04;
  Object.assign(O_.PIECES, {
    machine: { n: [], sur: {} }, theiere: { n: ['vitre_v', 'niveau'], sur: {} },
    bocal: { n: ['vitre_v', 'poiss0', 'poiss1', 'poiss2', 'poiss3', 'poiss4', 'poiss5'], sur: {} },
    bonsai: { n: [0, 1, 2, 3, 4, 5].map((i) => 'fleur' + i), sur: { fleur0: 'feuill0', fleur1: 'feuill1', fleur2: 'feuill2', fleur3: 'feuill3', fleur4: 'feuill0', fleur5: 'feuill1' } },
  });
  // verre du bocal : teinté d'eau jusqu'à la surface, reflet de fenêtre
  const bocalM = () => { const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: 'varying vec3 vN,vV;varying float vH;void main(){vec3 h=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec3 q=mat3(modelViewMatrix)*position;vH=dot(q,h)/length(modelViewMatrix[0].xyz);vec4 p=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 vN,vV;varying float vH;void main(){vec3 n=normalize(vN),v=normalize(vV);n*=sign(dot(n,v));float f=pow(1.-abs(dot(n,v)),2.4);vec3 r=reflect(-v,n);vec2 w=(r.xy-vec2(-.42,.66))*vec2(6.5,5.);float s=smoothstep(1.,.86,max(abs(w.x),abs(w.y)))*(1.-.75*smoothstep(.12,.06,min(abs(w.x),abs(w.y))))*step(0.,r.z)*.55;float o=smoothstep(.0252,.0242,vH),l=exp(-pow((vH-.0246)*900.,2.))*.35;vec3 c=vec3(.55,.70,.72)*f+vec3(.05,.34,.40)*o*(.35+f*.6)+vec3(.6,.9,.95)*l+vec3(1.1)*s;gl_FragColor=vec4(c,.03+f*.42+o*.20+l*.6+s*.8);}' }); m.userData.partage = true; return m; };
  let eauM = null, boM = null; const anime0 = M.anime, eu = new T.Euler(), qE = new T.Quaternion(), qF = new T.Quaternion(), pE = new T.Vector3();
  M.anime = function (g, w, a, m, rel, dt, viseK) {
    if (!M.ATELIER.includes(w)) return anime0(g, w, a, m, rel, dt, viseK);
    const u = g.userData; if (!u.sup) O_.prepare(u, g, w); const s = u.sup, t = performance.now() / 1000, tt = u.t, ts = !rel && tt < 0.6 ? tt : 9;
    if (w === 'machine') { // le chariot avance d'un cran par lettre ; l'axe X de Blender est −X ici
      const c = COURSE * (1 - a / m); if (!rel) { u.c0 = c; const d = doux(u, 'ch', c, dt, 30); for (const n of ['chariot', 'papier', 'levier']) if (u.pi[n]) u.pi[n].position.x -= d; } else { const d = (u.c0 == null ? 0 : u.c0 - COURSE) * (1 - ss(rel / 0.10)); for (const n of ['chariot', 'papier', 'levier']) if (u.pi[n]) u.pi[n].position.x -= d; u.k.ch = 0; }
    } else if (w === 'theiere') {
      const f = rel ? (rel > 0.56 ? Math.max(a / m, ss((rel - 0.56) / 0.18)) : a / m) : a / m, k = doux(u, 'n', f, dt, 10); if (s.niveau) { s.niveau.visible = k > 0.02; s.niveau.scale.set(1, Math.max(0.02, k), 1); }
      const F = u.pi.flamme, q = rel > 0.7 && rel < 0.9 ? 1.7 : 1; if (F) F.scale.set(0.9 + 0.12 * Math.sin(t * 31), q * (1 + 0.16 * Math.sin(t * 23) + 0.1 * Math.sin(t * 41)), 0.9 + 0.12 * Math.sin(t * 27));
    } else if (w === 'bocal') {
      const E = u.pi.eau; if (E && !u.eauOk) { u.eauOk = 1; if (s.vitre_v) s.vitre_v.traverse((o) => { if (o.isMesh) o.material = boM || (boM = bocalM()); }); E.traverse((o) => { if (o.isMesh) { if (!eauM) { eauM = new T.MeshStandardMaterial({ color: 0x3fb4c4, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.5, depthWrite: false }); eauM.userData.partage = true; } o.material = eauM; o.renderOrder = 5; } }); }
      if (E && E.parent) { const q = E.parent.getWorldQuaternion(qE).invert(), h = pE.set(0, 0.0242, 0).applyQuaternion(q); if (!u.eau0) u.eau0 = E.position.clone(); const agi = (ts < 0.6 ? 0.10 * (1 - ts / 0.6) : 0) + (rel > 0.5 && rel < 0.85 ? 0.09 : 0) + 0.012; E.quaternion.copy(q).multiply(qF.setFromEuler(eu.set(agi * Math.sin(t * 17), 0, agi * Math.cos(t * 13)))); E.position.copy(E.userData.b0 || u.eau0).add(h); E.position.y -= 0.0242; }
      const ag = ts < 0.5 || (rel > 0.5 && rel < 0.9) ? 2.6 : 1; u.nage = (u.nage || 0) + dt * ag;
      for (let i = 0; i < 6; i++) { const o = s['poiss' + i]; if (!o) continue; if (!o.userData.p0) o.userData.p0 = o.position.clone(); const on = i < Math.ceil((a / m) * 6 - 1e-4) || rel > 0.565 + i * 0.012, k = doux(u, 'p' + i, on ? 1 : 0, dt, 14); o.visible = k > 0.05; o.scale.setScalar(Math.max(0.02, k)); const sg = i % 2 ? 1 : -1, an = u.nage * (0.75 + i * 0.11) * sg + i * 1.05, r = 0.024 + 0.010 * Math.sin(i * 2.3 + u.nage * 0.4); o.position.copy(o.userData.p0); o.position.x += Math.cos(an) * r; o.position.z += Math.sin(an) * r; o.position.y += -0.018 + (i % 3) * 0.013 + 0.004 * Math.sin(u.nage * 1.7 + i); eu.set(0, Math.atan2(Math.sin(an) * sg, -Math.cos(an) * sg) + 0.22 * Math.sin(u.nage * 13 + i), 0); o.quaternion.setFromEuler(eu); }
    } else { // bonsaï : une grappe de fleurs par coup restant
      for (let i = 0; i < 6; i++) { const o = s['fleur' + i]; if (!o) continue; const on = i < Math.ceil((a / m) * 6 - 1e-4) || rel > 0.60 + i * 0.035, k = doux(u, 'f' + i, on ? 1 : 0, dt, on ? 9 : 26); o.visible = k > 0.04; o.scale.setScalar(Math.max(0.02, k * (1 + 0.05 * Math.sin(t * 2 + i)))); }
    }
  };

  /* ------------------------------------------------------------ sons */
  const sons0 = M.sons, KOTO = [293.7, 311.1, 392, 440, 466.2, 587.3], PENTA = [392, 440, 523.3, 587.3, 659.3, 784]; let iK = 0;
  function sonsAtelier(AU, GUN) {
    const N = (...a) => AU.noise(...a), S = (...a) => AU.tone(...a), clac = (d, v = 0.2, f = 2400) => { N(0.035, f, 2.5, v, 'bandpass', d); S(f * 0.32, 0.03, v * 0.3, 'square', null, d); };
    const koto = (f, v, d = 0, o) => { S(f, 0.7, v, 'triangle', f * 0.992, d, null, Object.assign({ rv: 0.45 }, o)); S(f * 2.01, 0.28, v * 0.4, 'sawtooth', null, d, null, o); N(0.012, 3400, 2, v * 0.9, 'bandpass', d, o); };
    const glou = (d, f, v = 0.2, o) => S(f, 0.075, v, 'sine', f * 2.1, d, null, o), porcelaine = (d, v = 0.2) => { S(2350, 0.16, v * 0.5, 'sine', null, d, null, { rv: 0.3 }); S(3890, 0.10, v * 0.3, 'sine', null, d, null, { rv: 0.3 }); N(0.02, 4200, 2, v, 'bandpass', d); }, ding = (d, v) => { S(2093, 1.5, v, 'sine', null, d, null, { rv: 0.6 }); S(4218, 0.7, v * 0.4, 'sine', null, d, null, { rv: 0.6 }); S(6270, 0.3, v * 0.2, 'sine', null, d); };
    GUN.machine = (k, o) => { const f = 1500 + R() * 700; N(0.026, f * 1.6, 2.2, 0.5 * k, 'bandpass', 0, o); N(0.05, 520, 1.3, 0.42 * k, 'bandpass', 0.004, o); S(178 + R() * 30, 0.05, 0.26 * k, 'square', 80, 0, null, o); S(f, 0.02, 0.08 * k, 'square', null, 0, null, o); N(0.018, 3800, 3, 0.16 * k, 'bandpass', 0.036, o); };
    GUN.theiere = (k, o) => { N(0.30, 2600, 0.7, 0.34 * k, 'bandpass', 0, Object.assign({ f2: 900 }, o)); S(150, 0.12, 0.34 * k, 'sine', 420, 0, null, o); for (let i = 0; i < 3; i++) glou(0.05 + i * 0.045, 330 + R() * 260, 0.15 * k, o); S(2500, 0.16, 0.035 * k, 'sine', 3100, 0, null, Object.assign({ rv: 0.4 }, o)); };
    GUN.bocal = (k, o) => { S(110, 0.16, 0.46 * k, 'sine', 330, 0, null, o); N(0.16, 800, 0.9, 0.42 * k, 'bandpass', 0.02, Object.assign({ f2: 2400 }, o)); for (let i = 0; i < 5; i++) glou(0.06 + i * 0.05 * R(), 420 + R() * 700, 0.10 * k, o); clac(0.09, 0.26 * k, 1300); };
    GUN.bonsai = (k, o) => { N(0.16, 900, 0.7, 0.72 * k, 'lowpass', 0, Object.assign({ f2: 200 }, o)); S(130, 0.13, 0.4 * k, 'triangle', 52, 0, null, o); S(520, 0.05, 0.2 * k, 'square', 260, 0, null, o); koto(KOTO[iK++ % 6], 0.13 * k, 0.02, o); N(0.4, 5200, 0.9, 0.12 * k, 'highpass', 0.05, Object.assign({ att: 0.05 }, o)); };
    Object.assign(M.REL, {
      machine: [[0.165, (d) => { for (let i = 0; i < 9; i++) N(0.02, 2600 + i * 160, 1.6, 0.15, 'bandpass', d + i * 0.022); N(0.24, 3400, 0.9, 0.2, 'bandpass', d, { f2: 5200 }); }], [0.27, (d) => { for (let i = 0; i < 5; i++) N(0.03, 1800 + R() * 1600, 1.4, 0.10, 'bandpass', d + i * 0.05); }], [0.555, (d) => N(0.12, 3000, 1.2, 0.12, 'bandpass', d, { f2: 1600 })]].concat([0, 1].map((i) => [0.625 + i * 0.06, (d) => { for (let j = 0; j < 6; j++) clac(d + j * 0.018, 0.12, 2700 + j * 60); }]), [[0.765, (d) => { for (let i = 0; i < 16; i++) clac(d + i * 0.0155, 0.10, 1500 + i * 45); N(0.26, 700, 1, 0.24, 'bandpass', d, { f2: 1500 }); }], [0.85, (d) => { clac(d, 0.36, 900); ding(d + 0.02, 0.17); }]]),
      theiere: [[0.125, (d) => porcelaine(d, 0.26)], [0.19, (d) => { porcelaine(d, 0.12); N(0.4, 4200, 0.6, 0.07, 'highpass', d, { att: 0.1 }); }], [0.36, (d) => { for (let i = 0; i < 4; i++) N(0.03, 3600 + R() * 1500, 2, 0.10, 'bandpass', d + i * 0.05); }], [0.567, (d) => { glou(d, 520, 0.28); N(0.09, 1200, 1.4, 0.24, 'bandpass', d); }], [0.622, (d) => { glou(d, 610, 0.28); N(0.09, 1300, 1.4, 0.24, 'bandpass', d); }], [0.707, (d) => porcelaine(d, 0.4)], [0.735, (d) => { for (let i = 0; i < 6; i++) porcelaine(d + 0.07 * i, 0.06); S(1900, 0.5, 0.085, 'sine', 2900, d, null, { att: 0.16, rv: 0.4 }); S(1935, 0.5, 0.05, 'triangle', 2950, d, null, { att: 0.2, rv: 0.4 }); N(0.5, 5600, 0.7, 0.16, 'highpass', d, { att: 0.2 }); }]],
      bocal: [[0.17, (d) => { for (let i = 0; i < 9; i++) N(0.02, 4200 + R() * 3000, 2.4, 0.11, 'bandpass', d + R() * 0.4); }], [0.30, (d) => { for (let i = 0; i < 4; i++) glou(d + i * 0.07, 500 + R() * 400, 0.09); }], [0.47, (d) => { N(0.42, 1500, 0.8, 0.3, 'bandpass', d, { f2: 700, att: 0.06 }); for (let i = 0; i < 9; i++) glou(d + i * 0.042, 300 + R() * 500, 0.17); }], [0.575, (d) => { N(0.22, 900, 0.8, 0.34, 'bandpass', d, { f2: 300 }); S(170, 0.15, 0.2, 'sine', 70, d); }], [0.785, (d) => { S(1480, 0.35, 0.14, 'sine', null, d, null, { rv: 0.3 }); S(3120, 0.12, 0.07, 'sine', null, d); N(0.012, 2600, 2, 0.24, 'bandpass', d); }], [0.845, (d) => { S(1480, 0.35, 0.16, 'sine', null, d, null, { rv: 0.3 }); S(3120, 0.12, 0.08, 'sine', null, d); N(0.012, 2600, 2, 0.26, 'bandpass', d); for (let i = 0; i < 5; i++) clac(d + 0.1 + i * 0.05, 0.1, 2300 + R() * 700); }]],
      bonsai: [[0.16, (d) => { S(610, 0.35, 0.07, 'triangle', null, d, null, { rv: 0.3 }); S(1430, 0.2, 0.04, 'sine', null, d); }], [0.37, (d) => { N(0.72, 3600, 0.7, 0.17, 'bandpass', d, { att: 0.1, f2: 2700 }); for (let i = 0; i < 12; i++) glou(d + i * 0.055 + R() * 0.02, 700 + R() * 900, 0.05); }]].concat(PENTA.map((f, i) => [0.605 + i * 0.035, (d) => { koto(f, 0.11, d); N(0.05, 2400, 1.5, 0.07, 'bandpass', d); }]), [[0.86, (d) => { for (const [a, b, q] of [[2900, 3700, 0], [3300, 2600, 0.11], [2900, 3900, 0.2], [3500, 3100, 0.31]]) S(a, 0.07, 0.035, 'sine', b, d + q, null, { rv: 0.5 }); }]]),
    });
    AU.eclabousse = (d) => { const k = 1 / (1 + d * 0.12); N(0.16, 1600, 0.8, 0.34 * k, 'bandpass', 0, { f2: 500 }); N(0.9, 5600, 0.7, 0.15 * k, 'highpass', 0.05, { att: 0.05 }); S(260, 0.1, 0.16 * k, 'sine', 110); };
    AU.croc = (d) => { const k = 1 / (1 + d * 0.12); clac(0, 0.4 * k, 1700 + R() * 500); N(0.07, 560, 1.4, 0.42 * k, 'bandpass', 0.012, { f2: 260 }); S(95, 0.06, 0.24 * k, 'square', 60); };
    AU.frappe = (d) => { const k = 1 / (1 + d * 0.14); N(0.02, 2900, 2.4, 0.2 * k, 'bandpass'); S(420, 0.03, 0.08 * k, 'square', 200); };
    AU.eclot = (d) => { const k = 1 / (1 + d * 0.14); koto(PENTA[Math.floor(R() * 6)] * 2, 0.04 * k, 0); };
  }
  M.sons = (AU, GUN) => { sons0(AU, GUN); sonsAtelier(AU, GUN); }; if (DJ.AU) sonsAtelier(DJ.AU, DJ.AU.GUN);

  /* ------------------------------------------------------------ matières des effets */
  let sc = null, X = null, B = null; const o3 = new T.Object3D(), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), v4 = new T.Vector3(), cT = new T.Color(), Z = new T.Vector3(0, 0, 1), HAUT = new T.Vector3(0, 1, 0), NUL = new T.Vector3(), m4 = new T.Matrix4(), uT = { value: 0 };
  const BRUIT = 'float h_(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n_(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h_(i),h_(i+vec2(1,0)),f.x),mix(h_(i+vec2(0,1)),h_(i+vec2(1,1)),f.x),f.y);}';
  function inst(geo, mat, n, ordre) { const m = new T.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; m.renderOrder = ordre; m.setColorAt(0, new T.Color(1, 1, 1)); m.userData.max = n; mat.userData.partage = true; geo.userData.partage = true; return m; }
  const sh = (v, f, o = {}) => new T.ShaderMaterial(Object.assign({ transparent: true, depthWrite: false, uniforms: { uT }, vertexShader: v, fragmentShader: f }, o));
  const PLAN = 'varying vec2 vU;varying vec3 vC;void main(){vU=uv*2.-1.;vC=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}';
  const TEXTE = 'HAUTLESMAINSCECIESTUNBRAQUAGEDOUBLEJEUTOUCHEZPASAUFROMAGEMERCIPOURLECOFFREAZERTYUIOP';
  function texLettres() { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.font = 'bold 66px "Courier New",Courier,monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i < 26; i++) { const a = (i % 8) * 64 + 32, b = Math.floor(i / 8) * 64 + 34; x.fillText(String.fromCharCode(65 + i), a, b); } x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 2600; i++) { x.globalAlpha = R() * 0.55; x.fillRect(R() * 512, R() * 256, 1 + R() * 1.6, 1 + R() * 1.6); } const t = new T.CanvasTexture(c); t.generateMipmaps = true; return t; }
  function geoFleur() { // cinq pétales échancrés et creusés, tournés vers +Z
    const P = [], C = [], I = []; for (let k = 0; k < 5; k++) { const a = (k / 5) * 2 * PI, L = [[0, 0.05, 0.02], [-0.30, 0.45, 0.10], [0.30, 0.45, 0.10], [0, 0.55, 0.06], [-0.24, 0.92, 0.30], [0.24, 0.92, 0.30], [0, 0.82, 0.22]], b = P.length / 3; for (const [x, y, z] of L) { P.push(x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z); C.push(y); } for (const [i, j, l] of [[0, 2, 3], [0, 3, 1], [1, 3, 4], [3, 6, 4], [3, 5, 6], [2, 5, 3]]) I.push(b + i, b + j, b + l); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aR', new T.Float32BufferAttribute(C, 1)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  function monte() {
    const pl = new T.PlaneGeometry(2, 2), sph = new T.IcosahedronGeometry(1, 2); B = {};
    B.lettre = inst(pl, sh('varying vec2 vU;varying vec3 vC;void main(){vC=instanceColor;float i=floor(vC.r*26.+.5);vU=vec2((mod(i,8.)+uv.x)/8.,1.-(floor(i/8.)+1.-uv.y)/4.);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', 'uniform sampler2D tL;varying vec2 vU;varying vec3 vC;void main(){float a=texture2D(tL,vU).a;if(a<.03)discard;vec3 c=mix(vec3(.012,.010,.016),vec3(3.2,2.3,1.1),vC.b);gl_FragColor=vec4(c,a*vC.g);}', { uniforms: { uT, tL: { value: texLettres() } }, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 170, 3);
    // giclée de thé : goutte ambrée, vivante, avec reflet
    B.the = inst(sph, sh('uniform float uT;varying vec3 vN,vV,vC;void main(){vC=instanceColor;vec3 p=position;p*=1.+.10*sin(p.x*4.+uT*17.+vC.r*20.)+.08*sin(p.y*5.-uT*21.);vec4 q=modelViewMatrix*instanceMatrix*vec4(p,1.);vN=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal);vV=-q.xyz;gl_Position=projectionMatrix*q;}', 'varying vec3 vN,vV,vC;void main(){vec3 n=normalize(vN),v=normalize(vV);float f=pow(1.-max(dot(n,v),0.),1.8),s=pow(max(dot(reflect(-v,n),normalize(vec3(.4,.85,.3))),0.),40.);gl_FragColor=vec4(mix(vec3(.62,.20,.02),vec3(1.7,.95,.28),f)+s*2.4,min(1.,.78+f*.3+s));}'), 48, 3);
    B.flaque = inst(pl, sh(PLAN, BRUIT + 'uniform float uT;varying vec2 vU;varying vec3 vC;void main(){float r=length(vU),a=atan(vU.y,vU.x);float e=r+.24*(n_(vec2(a*2.+vC.b*40.,2.))-.5)+.12*(n_(vU*5.+vC.b*20.)-.5);float al=smoothstep(.86,.79,e);if(al<.01)discard;float b=0.;for(int i=0;i<3;i++){float k=float(i);vec2 g=vU*(4.5+k*2.)+vC.b*30.+k*7.;vec2 c=floor(g);float h=h_(c),t=fract(uT*(.9+h)+h*9.);float d=length(fract(g)-.5);b+=smoothstep(.05,.0,abs(d-t*.34))*(1.-t)*step(.5,h);}float br=smoothstep(.62,.84,e);vec3 c=mix(vec3(.10,.030,.004),vec3(.42,.17,.03),br*.8+n_(vU*3.+uT*.7)*.3)+b*vec3(.55,.34,.14);gl_FragColor=vec4(c,al*vC.r*.80);}', { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 24, 1);
    const FL = 'attribute float aR;varying float vR;varying vec3 vN,vC;void main(){vR=aR;vC=instanceColor;vN=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}';
    B.fleur = inst(geoFleur(), sh(FL, 'varying float vR;varying vec3 vN,vC;void main(){vec3 n=normalize(vN);float d=.62+.38*abs(dot(n,normalize(vec3(.25,.8,.55))));vec3 c=mix(vec3(.72,.05,.20),mix(vec3(1.,.50,.66),vec3(1.,.82,.88),vC.g),smoothstep(.12,.85,vR));c=mix(vec3(1.3,.85,.15),c,smoothstep(.10,.24,vR));gl_FragColor=vec4(c*d*.95,vC.r);}', { side: T.DoubleSide, depthWrite: true }), 90, 2);
    const pt = new T.BufferGeometry(); pt.setAttribute('position', new T.Float32BufferAttribute([0, -1, 0, -0.6, 0.1, 0.18, 0.6, 0.1, 0.18, 0, 0.8, 0.05], 3)); pt.setAttribute('aR', new T.Float32BufferAttribute([0.3, 0.7, 0.7, 0.9], 1)); pt.setIndex([0, 2, 3, 0, 3, 1]); pt.computeVertexNormals();
    B.petale = inst(pt, B.fleur.material, 240, 2);
    B.epine = inst(new T.ConeGeometry(0.16, 1, 5).translate(0, -0.2, 0), sh('varying vec3 vN;void main(){vN=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', 'varying vec3 vN;void main(){float d=.45+.55*max(0.,dot(normalize(vN),normalize(vec3(.3,.8,.5))));gl_FragColor=vec4(vec3(.62,.42,.20)*d,1.);}', { depthWrite: true, transparent: false }), 90, 0);
    B.tige = inst(new T.CylinderGeometry(0.10, 0.16, 1, 5).translate(0, 0.5, 0), sh('varying vec3 vN;void main(){vN=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', 'varying vec3 vN;void main(){float d=.4+.6*max(0.,dot(normalize(vN),normalize(vec3(.3,.8,.5))));gl_FragColor=vec4(vec3(.10,.26,.05)*d,1.);}', { depthWrite: true, transparent: false }), 90, 0);
    B.poisson = null;
  }
  const depart = {};
  function pose(n, p, s, r = 1, g = 1, b = 1, q) { const m = B[n]; if (!m) return; const i = depart[n]; if (i >= m.userData.max) return; o3.position.copy(p); if (q) o3.quaternion.copy(q); else o3.quaternion.identity(); if (s.isVector3) o3.scale.copy(s); else o3.scale.setScalar(s); o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); m.setColorAt(i, cT.setRGB(r, g, b)); depart[n] = i + 1; }

  /* ------------------------------------------------------------ listes vivantes */
  const pj = [], vols = [], murs = [], flaques = [], fleurs = [], petales = [], epines = [], L_ = [pj, vols, murs, flaques, fleurs, petales, epines];
  const pA = () => DJ.GFX.fx && DJ.GFX.fx.add, pL = () => DJ.GFX.fx && DJ.GFX.fx.alpha, dJ = (x, z) => { const P = X.P(); return Math.hypot(P.x - x, P.z - z); };
  const lie0 = M.lie, att0 = M.attache, vide0 = M.vide, proj0 = M.projectile, maj0 = M.maj, etats0 = M.etats, trait0 = M.trait, impact0 = M.impact, evt0 = M.evt, pe0 = M.poseEtat, actif0 = M.actif;
  M.lie = (x) => { X = x; lie0(x); };
  M.vide = () => { vide0(); for (const L of L_) L.length = 0; if (B) for (const k in B) if (B[k]) B[k].count = 0; };
  M.attache = (scene) => { att0(scene); sc = scene; if (!B) monte(); if (B.poisson && !DJ.MD.piece('bocal', 'poiss0')) B.poisson = null; for (const k in B) if (B[k]) sc.add(B[k]); };
  // ennemis touchables en mouvement
  const haut = (e) => (e.K.veh || e.K.fly ? X.volumes(e)[0][0] : (X.libre() && e.y > 0.01 ? e.y : 0) + 1.2 * e.s);
  const vapeur = (x, y, z, n, s = 0.12) => { const F = pL(); if (F) for (let i = 0; i < n; i++) F.emit(x + rs() * 0.3, y, z + rs() * 0.3, rs() * 0.5, 0.6 + R() * 0.7, rs() * 0.5, 0.8 + R() * 0.7, s, s * 5, 0.75, 0.74, 0.72, 0.16, 1.2, -0.25); };
  const gouttes = (x, y, z, n, v, c = [0.62, 0.28, 0.06], g = [2.2, 1.0, 0.25]) => { const F = pL(), G = pA(); if (F) for (let i = 0; i < n; i++) { const a = R() * 6.28, q = v * (0.4 + R() * 0.7); F.emit(x, y, z, Math.cos(a) * q, R() * v * 0.9, Math.sin(a) * q, 0.4 + R() * 0.4, 0.075, 0.03, c[0], c[1], c[2], 0.9, 0.8, 11); if (G && i % 4 === 0) G.emit(x, y, z, Math.cos(a) * q, R() * v, Math.sin(a) * q, 0.25 + R() * 0.3, 0.04, 0.01, g[0], g[1], g[2], 1, 1, 9); } };
  const petale = (p, v, vie, s = 0.032) => { if (petales.length < 230) petales.push({ p: p.clone(), v: v.clone(), t: 0, d: vie, s: s * (0.7 + R() * 0.6), a: R() * 6, w: 3 + R() * 5, g: R(), x: new T.Vector3(rs(), rs(), rs()).normalize() }); };
  // repère collé à une surface : Z = normale, Y = vers le haut
  function surFace(n, roul, q) { const z = v2.copy(n).normalize(); if (Math.abs(z.y) > 0.92) { if (X.dir) v3.copy(X.dir); else v3.set(0, 0, -1); } else v3.copy(HAUT); const x = v4.crossVectors(v3, z).normalize(); const y = v3.crossVectors(z, x).normalize(); m4.makeBasis(x, y, z); return q.setFromRotationMatrix(m4).multiply(new T.Quaternion().setFromAxisAngle(Z, roul)); }

  // les lettres s'alignent comme sur une feuille centrée sur le premier impact : douze par ligne, cinq lignes, puis page neuve
  const PG = { o: new T.Vector3(), n: new T.Vector3(), d: new T.Vector3(), t: -9, i: 0 }, colle = (p, n) => X.rayon(p.x + n.x * 0.12, p.y + n.y * 0.12, p.z + n.z * 0.12, -n.x, -n.y, -n.z, 0.2) < 0.16;
  function ligneDe(p, n) {
    const t = performance.now() / 1000; if (Math.abs(n.y) > 0.5) return p.clone();
    if (t - PG.t > 3 || PG.n.dot(n) < 0.97 || PG.o.distanceTo(p) > 0.8 || PG.i >= 60) { if (PG.i >= 60 && t - PG.t < 3) for (const f of murs) f.d = Math.min(f.d, f.t + 0.6); PG.o.copy(p); PG.n.copy(n); PG.d.set(n.z, 0, -n.x).normalize(); PG.i = 0; }
    PG.t = t; for (let k = 0; k < 13 && PG.i < 60; k++) { const c = PG.i % 12, l = Math.floor(PG.i / 12), q = PG.o.clone().addScaledVector(PG.d, (c - 5.5) * 0.106 + rs() * 0.008); q.y += 0.16 - l * 0.15 + rs() * 0.006; PG.i++; if (colle(q, n)) return q; }
    return p.clone();
  }
  let iL = -1, tL = 0; const lettre = () => { const t = performance.now(); if (t - tL > 9) { iL++; tL = t; } return TEXTE.charCodeAt(iL % TEXTE.length) - 65; };
  M.trait = function (w, k, a, b) {
    if (w === 'machine') { const l = a.distanceTo(b), d = v1.subVectors(b, a).normalize(); if (vols.length < 40) vols.push({ a: a.clone(), d: d.clone(), l, t: 0, c: lettre() }); const F = pL(); if (F && R() < 0.5) F.emit(a.x, a.y, a.z, d.x * 2 + rs(), d.y * 2 + 0.6, d.z * 2 + rs(), 0.35, 0.05, 0.22, 0.5, 0.48, 0.45, 0.14, 2, 0); DJ.GFX.tracer(a, b, 0xfff0d0, 0.55); return true; }
    if (w === 'bonsai') {
      const l = a.distanceTo(b), d = v1.subVectors(b, a).normalize().clone(); if (epines.length < 80) epines.push({ a: a.clone(), d, l, t: 0, q: new T.Quaternion().setFromUnitVectors(HAUT, d) });
      if (k < 9) for (let i = 0; i < 2; i++) petale(v2.copy(a).addScaledVector(d, 0.1 + R() * 0.4).clone(), v3.copy(d).multiplyScalar(3 + R() * 9).add(v4.set(rs() * 2.4, rs() * 2 + 0.6, rs() * 2.4)).clone(), 1.6 + R() * 1.4); return true;
    }
    return trait0(w, k, a, b);
  };
  M.impact = function (w, p, n) {
    if (w === 'machine') { const pl_ = ligneDe(p, n), q = surFace(n, rs() * 0.07, new T.Quaternion()); if (murs.length > 110) murs.shift(); murs.push({ p: pl_.addScaledVector(n, 0.012), q, c: lettre(), t: -Math.min(0.25, dJ(p.x, p.z) / 60), d: 14, s: 0.085 + R() * 0.015 }); const F = pL(); if (F) for (let i = 0; i < 3; i++) F.emit(p.x, p.y, p.z, n.x * 1.4 + rs(), n.y * 1.4 + rs() + 0.4, n.z * 1.4 + rs(), 0.35 + R() * 0.3, 0.03, 0.14, 0.32, 0.30, 0.28, 0.32, 2, 1.5); if (R() < 0.6) DJ.AU.frappe(dJ(p.x, p.z)); return true; }
    if (w === 'bonsai') { if (fleurs.length > 80) fleurs.shift(); const nn = v1.set(n.x + rs() * 0.7, n.y + rs() * 0.7 + 0.25, n.z + rs() * 0.7).normalize().clone(); fleurs.push({ p: p.clone(), n: nn, q: new T.Quaternion().setFromUnitVectors(Z, nn).multiply(new T.Quaternion().setFromAxisAngle(Z, R() * 6)), q2: new T.Quaternion().setFromUnitVectors(HAUT, nn), h: 0.06 + R() * 0.13, s: 0.055 + R() * 0.045, t: -R() * 0.18, d: 6 + R() * 2.5, g: R() }); for (let i = 0; i < 2; i++) petale(v2.copy(p).addScaledVector(n, 0.05).clone(), v3.set(n.x * 2 + rs() * 2, n.y * 2 + R() * 1.6, n.z * 2 + rs() * 2).clone(), 1.6 + R()); if (R() < 0.25) DJ.AU.eclot(dJ(p.x, p.z)); return true; }
    return impact0(w, p, n);
  };

  /* ------------------------------------------------------------ projectiles : l'hôte décide, tout le monde voit */
  M.projectile = function (m) {
    if (m.g === 'the') { // l'écartement des giclées est le même chez les deux joueurs
      const n = m.n || 3, v = new T.Vector3(...m.v); for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.085; pj.push({ id: m.id, i, g: 'the', p: new T.Vector3(...m.p), v: v.clone().applyAxisAngle(HAUT, a).multiplyScalar(1 - 0.09 * (i % 2)), t: 0, by: m.by, d: m.d }); } vapeur(m.p[0], m.p[1], m.p[2], 4, 0.05); gouttes(m.p[0], m.p[1], m.p[2], 5, 1.4); return;
    }
    if (m.g === 'piranha') { pj.push({ id: m.id, i: 0, g: 'piranha', p: new T.Vector3(...m.p), v: new T.Vector3(...m.v), t: 0, by: m.by, d: m.d, nb: 0, e: null, vu: null, a: R() * 6, dir: new T.Vector3(...m.v).normalize() }); gouttes(m.p[0], m.p[1], m.p[2], 8, 1.8, [0.45, 0.72, 0.80], [0.8, 1.8, 2.2]); return; }
    return proj0(m);
  };
  const r2 = (v) => [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)];
  M.evt = function (m) {
    if (m.a === 'the') {
      const k = pj.findIndex((q) => q.id === m.id && q.i === m.i); if (k >= 0) pj.splice(k, 1); if (m.by === X.moi() && m.h) X.marque(); gouttes(m.x, m.h2, m.z, 16, 3.4); vapeur(m.x, m.h2 + 0.1, m.z, 5, 0.14); if (m.s && flaques.length < 22) flaques.push({ x: m.x, y: m.y, z: m.z, t: 0, d: 3.4, r: 1.15, s: 0, st: 'bouil', by: m.by, tk: 0, g: R() }); DJ.AU.eclabousse(dJ(m.x, m.z) + m.i * 2);
    } else if (m.a === 'mord') {
      const q = pj.find((x) => x.id === m.id && x.g === 'piranha'), e = X.ennemis().find((x) => x.id === m.e); if (q && !X.hote()) { q.p.set(...m.p); q.e = e || null; q.nb = m.n; q.tm = 0.3; } if (q) q.cr = 0.16; if (m.by === X.moi()) X.marque(); const d = dJ(m.p[0], m.p[2]); DJ.AU.croc(d); v1.set(...m.p); if (m.m) { const G = pA(); if (G) for (let i = 0; i < 6; i++) G.emit(m.p[0], m.p[1], m.p[2], rs() * 5, rs() * 4 + 1, rs() * 5, 0.2 + R() * 0.2, 0.04, 0.01, 3, 2, 0.7, 1, 1, 8); } else DJ.GORE.touche(v1, v2.set(rs(), 0.2, rs()).normalize(), 0.45, false);
    } else if (m.a === 'finpi') { const q = pj.find((x) => x.id === m.id && x.g === 'piranha'); if (q) { q.mort = 0.001; q.e = null; q.p.set(...m.p); q.v.set(rs() * 2, 2.4, rs() * 2); } }
    else evt0(m);
  };
  function cible(q) { let b = null, bd = 20; for (const e of X.ennemis()) { if (e.dead || e.friendly || (q.vu === e && q.t - q.tv < 0.8)) continue; const y = haut(e), dx = e.x - q.p.x, dy = y - q.p.y, dz = e.z - q.p.z, d = Math.hypot(dx, dy, dz), al = (dx * q.dir.x + dy * q.dir.y + dz * q.dir.z) / (d || 1), c = d * (1.5 - 0.5 * al) + (e === q.but ? -2 : 0); if (c < bd && d < 20 && (q.nb || al > -0.1) && X.voit(q.p.x, q.p.y, q.p.z, e.x, y, e.z)) { bd = c; b = e; } } return b; }
  function touche(p, r) { for (const e of X.ennemis()) { if (e.dead || e.friendly) continue; for (const v of X.volumes(e)) if (Math.hypot(e.x - p.x, v[0] - p.y, e.z - p.z) < v[1] + r) return e; } return null; }
  const fini = (q) => { q.mort = 0.001; X.emit({ k: 'cur', a: 'finpi', id: q.id, p: r2(q.p), by: q.by }); };
  function simPj(dt) {
    const H = X.hote();
    for (let k = pj.length - 1; k >= 0; k--) {
      const q = pj[k]; q.t += dt; if (q.t > 9) { pj.splice(k, 1); continue; } if (q.att) { if ((q.att -= dt) <= 0) pj.splice(k, 1); continue; }
      if (q.g === 'the') {
        let fin = null; for (let j = 0; j < 2 && !fin; j++) { const h = dt / 2; q.v.y -= 13 * h; const l = q.v.length() * h; v1.copy(q.v).normalize(); const w = X.rayon(q.p.x, q.p.y, q.p.z, v1.x, v1.y, v1.z, l + 0.15); if (w < l + 0.1) { q.p.addScaledVector(v1, Math.max(0, w - 0.1)); fin = [null]; } else q.p.addScaledVector(q.v, h); const c = touche(q.p, 0.2); if (c) fin = [c]; }
        if (q.t > 3) fin = fin || [null]; if (R() < dt * 30) gouttes(q.p.x, q.p.y, q.p.z, 1, 0.4); if (R() < dt * 16) vapeur(q.p.x, q.p.y, q.p.z, 1, 0.06);
        if (fin) { if (H) eclate(q, fin[0]); else q.att = 0.8; }
      } else if (q.mort) { // il frétille par terre, puis disparaît
        q.mort += dt; if (q.mort > 1.9) { pj.splice(k, 1); continue; } q.v.y -= 9.8 * dt; q.p.addScaledVector(q.v, dt); const y = (X.libre() ? X.sol(q.p.x, q.p.y + 0.3, q.p.z) : 0) + 0.05; if (q.p.y < y) { q.p.y = y; q.v.y = 0.9 + R() * 0.9; q.v.x = rs() * 1.4; q.v.z = rs() * 1.4; }
      } else if (q.e) { // accroché : il mord
        const e = q.e; q.cr = Math.max(0, (q.cr || 0) - dt); if (e.dead || !X.ennemis().includes(e)) { q.vu = e; q.tv = q.t; q.e = null; q.v.set(rs() * 4, 4, rs() * 4); if (H && q.nb >= 5) fini(q); continue; }
        const a = q.a + q.t * 3.2, y = haut(e) + 0.22 * Math.sin(q.t * 5), r = e.K.veh ? 1.3 : 0.36 * e.s; v1.set(e.x + Math.cos(a) * r, y, e.z + Math.sin(a) * r); q.p.lerp(v1, Math.min(1, dt * 16)); q.dir.set(e.x - q.p.x, 0.15 * Math.sin(q.t * 9), e.z - q.p.z).normalize(); q.tm -= dt;
        if (H && q.tm <= 0) { q.tm = 0.27; q.nb++; const metal = e.K.veh || e.K.fly || e.K.turret; X.emit({ k: 'cur', a: 'mord', id: q.id, e: e.id, p: r2(q.p), n: q.nb, m: metal ? 1 : 0, by: q.by }); X.blesse(e, q.d * (e.K.veh ? 0.4 : e.K.armor || 1), q.by, { x: q.p.x, z: q.p.z }, { dx: +q.dir.x.toFixed(2), dz: +q.dir.z.toFixed(2), fort: 0, pres: 0 }); if (q.nb >= 5) fini(q); }
      } else { // il nage dans l'air vers sa proie
        const b = (q.but = cible(q)), sp = 10.5; if (b && q.t > 0.12) { v2.set(b.x - q.p.x, haut(b) - q.p.y, b.z - q.p.z); const d = v2.length(); v2.multiplyScalar(sp / d); q.v.lerp(v2, Math.min(1, dt * (d < 3 ? 14 : 5.5))); if (d < (b.K.veh ? 1.7 : 0.55)) { q.e = b; q.tm = H ? 0.05 : 0.4; continue; } } else if (!b) { q.v.y -= 7 * dt; } q.v.y += Math.cos(q.t * 11) * 2.4 * dt * 4;
        const l = q.v.length() * dt; v1.copy(q.v).normalize(); q.dir.lerp(v1, Math.min(1, dt * 12)).normalize(); const w = X.rayon(q.p.x, q.p.y, q.p.z, v1.x, v1.y, v1.z, l + 0.15); if (w < l + 0.12) { const N = X.normale(); v2.set(N.x, N.y, N.z); q.v.addScaledVector(v2, -1.6 * q.v.dot(v2)); q.nr = (q.nr || 0) + 1; if (H && !b && (v2.y > 0.6 || q.nr > 3)) { fini(q); continue; } } else q.p.addScaledVector(q.v, dt);
        if (H && q.t > 5) { fini(q); continue; } if (R() < dt * 40) gouttes(q.p.x, q.p.y, q.p.z, 1, 0.5, [0.45, 0.72, 0.80], [0.8, 1.8, 2.2]);
      }
    }
  }
  function eclate(q, e0) {
    const x = q.p.x, h = Math.max(0.12, q.p.y), z = q.p.z, y = X.libre() ? X.sol(x, h, z) : 0; let nb = 0; const T_ = []; for (const e of X.ennemis()) { if (e.dead || e.friendly) continue; const ey = e.K.veh || e.K.fly ? X.volumes(e)[0][0] : 1.1, d = Math.hypot(e.x - x, (ey - h) * 0.6, e.z - z); if (d > 1.5 || (e !== e0 && !X.voit(x, h + 0.1, z, e.x, ey, e.z))) continue; nb++; T_.push([e, d]); }
    q.att = 0.01; X.emit({ k: 'cur', a: 'the', id: q.id, i: q.i, x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2), h2: +h.toFixed(2), s: h - y < 1.9 ? 1 : 0, h: nb, by: q.by }); for (const [e, d] of T_) { X.etat(e, 'bouil', 2.2, q.by); X.blesse(e, q.d * (e === e0 ? 1 : 1 - d / 2.4) * (e.K.veh ? 1.1 : 1), q.by, { x, z }, { dx: +((e.x - x) || 0.01).toFixed(2), dz: +((e.z - z) || 0.01).toFixed(2), fort: 0, pres: 0 }); } X.barils(x, z, 1.0, q.by, 40);
  }
  const qa = new T.Quaternion(), qb = new T.Quaternion();
  function dessine(dt) {
    for (const k in B) depart[k] = 0;
    if (!B.poisson && pj.some((q) => q.g === 'piranha')) { const o = DJ.MD.piece('bocal', 'poiss0'); if (o) { const g = o.geometry.clone(); g.computeBoundingBox(); const b = g.boundingBox; g.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -(b.min.z + b.max.z) / 2); B.poisson = inst(g, DJ.MD.matiere(o.material), 16, 0); sc.add(B.poisson); } } if (depart.poisson == null) depart.poisson = 0;
    for (const q of pj) {
      if (q.att) continue; if (q.g === 'the') { const s = 0.085 * Math.min(1, 0.4 + q.t * 7); qa.setFromUnitVectors(Z, v1.copy(q.v).normalize()); pose('the', q.p, v2.set(s, s, s * 1.8), (q.i + 1) / 5, 1, 1, qa); pose('the', v3.copy(q.p).addScaledVector(v1, -0.17), s * 0.55, 0.9, 1, 1); pose('the', v3.copy(q.p).addScaledVector(v1, -0.29), s * 0.35, 0.2, 1, 1); }
      else if (B.poisson) { m4.lookAt(NUL, q.dir, HAUT); qa.setFromRotationMatrix(m4); if (q.mort) qa.multiply(qb.setFromAxisAngle(Z, PI / 2 + 0.5 * Math.sin(q.t * 26))); qa.multiply(qb.setFromAxisAngle(HAUT, (q.mort ? 0.5 : 0.30) * Math.sin(q.t * (q.e ? 44 : 27)))); const s = 4.4 * Math.min(1, 0.25 + q.t * 5) * (q.mort > 1.5 ? Math.max(0.02, (1.9 - q.mort) / 0.4) : 1); pose('poisson', q.p, v2.set(s, s * (1 + 0.25 * (q.cr || 0) * 6), s), 1, 1, 1, qa); }
    }
    for (let k = vols.length - 1; k >= 0; k--) { const f = vols[k]; f.t += dt; const x = 0.3 + f.t * 62; if (x > f.l) { vols.splice(k, 1); continue; } const P = X.P(); v1.copy(f.a).addScaledVector(f.d, x); v2.set(P.x - v1.x, 0, P.z - v1.z); if (v2.lengthSq() < 0.01) v2.copy(f.d).negate(); v2.normalize(); pose('lettre', v1, 0.055 + Math.min(0.05, x * 0.004), f.c / 26, 1, 1, surFace(v4.copy(v2), f.t * 9, qa)); }
    for (let k = murs.length - 1; k >= 0; k--) { const f = murs[k]; f.t += dt; if (f.t > f.d) { murs.splice(k, 1); continue; } if (f.t < 0) continue; pose('lettre', f.p, f.s * (1 + 0.5 * Math.max(0, 1 - f.t * 12)), f.c / 26, cl((f.d - f.t) / 2, 0, 0.92), Math.max(0, 0.7 - f.t * 2.4), f.q); }
    for (let k = epines.length - 1; k >= 0; k--) { const f = epines[k]; f.t += dt; const x = 0.2 + f.t * 75; if (x > f.l) { epines.splice(k, 1); continue; } pose('epine', v1.copy(f.a).addScaledVector(f.d, x), 0.16, 1, 1, 1, f.q); }
    for (let k = fleurs.length - 1; k >= 0; k--) { const f = fleurs[k]; f.t += dt; if (f.t > f.d) { fleurs.splice(k, 1); continue; } if (f.t < 0) continue; const a = ss(f.t / 0.22), b = ss((f.t - 0.12) / 0.3), z = f.d - f.t < 0.9 ? (f.d - f.t) / 0.9 : 1, h = f.h * a * z, u = b * (1 + 0.25 * Math.sin(PI * cl((f.t - 0.12) / 0.45, 0, 1))) * z; pose('tige', f.p, v1.set(0.05, h, 0.05), 1, 1, 1, f.q2); if (u > 0.02) pose('fleur', v2.copy(f.p).addScaledVector(f.n, h), f.s * u, 1, f.g, 0, f.q); if (z < 1 && !f.pt) { f.pt = 1; for (let i = 0; i < 3; i++) petale(v2, v3.set(rs(), R() * 0.6, rs()), 1.6 + R()); } }
    for (let k = petales.length - 1; k >= 0; k--) { const f = petales[k]; f.t += dt; if (f.t > f.d) { petales.splice(k, 1); continue; } f.v.multiplyScalar(1 - Math.min(0.9, dt * 3.4)); f.v.y -= dt * 2.2; const y = X.libre() ? (f.y0 == null ? (f.y0 = X.sol(f.p.x, f.p.y + 0.3, f.p.z)) : f.y0) : 0; if (f.p.y > y + 0.02) { f.p.addScaledVector(f.v, dt); f.p.x += Math.sin(f.t * 4 + f.a) * dt * 0.35; f.p.z += Math.cos(f.t * 3.3 + f.a) * dt * 0.35; f.r = f.a + f.t * f.w; } qa.setFromAxisAngle(f.x, f.r || 0); pose('petale', f.p, f.s * cl((f.d - f.t) / 0.4, 0, 1), 1, f.g, 0, qa); }
    qa.setFromUnitVectors(Z, HAUT);
    for (let k = flaques.length - 1; k >= 0; k--) { const f = flaques[k]; f.t += dt; if (f.t > f.d) { flaques.splice(k, 1); continue; } const v = cl((f.d - f.t) / 1.1, 0, 1), s = f.r * 1.2 * (0.35 + 0.65 * ss(f.t / 0.22)); pose('flaque', v1.set(f.x, f.y + 0.022, f.z), s, v, 1, f.g, qa); if (R() < dt * 8 * v) vapeur(f.x + rs() * f.r, f.y + 0.08, f.z + rs() * f.r, 1, 0.10); if (R() < dt * 5 * v) gouttes(f.x + rs() * f.r, f.y + 0.05, f.z + rs() * f.r, 1, 0.9); f.tk -= dt; if (f.tk <= 0 && X.hote()) { f.tk = 0.3; X.brule(f); } }
    for (const k in B) { const m = B[k]; if (!m) continue; m.count = depart[k]; if (m.count) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } }
  }
  M.maj = function (dt, camera) { maj0(dt, camera); if (!sc || !B || !X) return; uT.value = (uT.value + dt) % 600; if (camera) { X.dir = X.dir || new T.Vector3(); camera.getWorldDirection(X.dir); X.dir.y = 0; X.dir.normalize(); } simPj(dt); dessine(dt); };
  // ébouillanté : de la vapeur s'échappe
  M.poseEtat = function (e, m) { if (m.s !== 'bouil') return pe0(e, m); e.bouT = m.d + 0.2; return true; };
  M.etats = function (e, dt) { etats0(e, dt); if (e.bouT > 0) { e.bouT -= dt; if (R() < dt * 14) vapeur(e.x, 0.6 + R() * 1.1, e.z, 1, 0.12); if (R() < dt * 10) gouttes(e.x + rs() * 0.4, 0.4 + R(), e.z + rs() * 0.4, 1, 0.6); } };
  M.actif = (e) => e.bouT > 0 || actif0(e);
})();
