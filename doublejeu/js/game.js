/* DOUBLE JEU — logique du jeu : joueurs, gardes, quêtes, synchro réseau, interface. */
(function () {
  'use strict';
  const DJ = window.DJ, E = DJ.E, T = THREE, CELL = DJ.CELL, net = DJ.net;
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const wrapA = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  const NAMES = ['NOX', 'VEGA'], LOOK = ['nox', 'vega'];
  const isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ================================================================ progression (sur l'appareil) */
  const PKEY = 'doublejeu.progress.v1';
  const defProg = () => ({ unlocked: 1, flags: {}, ducks: [false, false, false, false, false, false], weapons: ['pistol'], best: {}, sens: 1, quality: isTouch ? 1 : 2, music: 1 });
  let prog = defProg();
  try { const p = JSON.parse(localStorage.getItem(PKEY)); if (p) prog = Object.assign(defProg(), p); } catch (e) {}
  const saveProg = () => { try { localStorage.setItem(PKEY, JSON.stringify(prog)); } catch (e) {} };
  function mergeProg(o) {
    if (!o) return;
    prog.unlocked = Math.max(prog.unlocked, o.unlocked || 1);
    Object.assign(prog.flags, o.flags || {});
    (o.ducks || []).forEach((d, i) => { if (d) prog.ducks[i] = true; });
    (o.weapons || []).forEach((w) => { if (!prog.weapons.includes(w)) prog.weapons.push(w); });
    saveProg();
  }

  /* ================================================================ sons (synthétisés) */
  const AU = {
    c: null,
    init() {
      if (this.c) { if (this.c.state === 'suspended') this.c.resume(); return; }
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      const c = (this.c = new C());
      this.m = c.createGain(); this.m.gain.value = 0.8; this.m.connect(c.destination);
      this.sfx = c.createGain(); this.sfx.connect(this.m);
      this.mus = c.createGain(); this.mus.gain.value = prog.music ? 0.28 : 0; this.mus.connect(this.m);
      const n = c.sampleRate;
      this.nb = c.createBuffer(1, n, n);
      const d = this.nb.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    },
    noise(dur, f, q, vol, type = 'bandpass', delay = 0) {
      if (!this.c) return;
      const c = this.c, t = c.currentTime + delay;
      const s = c.createBufferSource(); s.buffer = this.nb;
      const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
      const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      s.connect(fl); fl.connect(g); g.connect(this.sfx);
      s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
    },
    tone(f, dur, vol, type = 'sine', f2, delay = 0, dest) {
      if (!this.c) return;
      const c = this.c, t = c.currentTime + delay;
      const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(dest || this.sfx); o.start(t); o.stop(t + dur + 0.02);
    },
    shot(w) {
      if (w === 'pistol') { this.noise(0.09, 2600, 1.2, 0.28); this.tone(320, 0.05, 0.08, 'square', 120); }
      else if (w === 'smg') { this.noise(0.08, 1500, 0.6, 0.38); this.tone(160, 0.05, 0.1, 'square', 60); }
      else if (w === 'shotgun') { this.noise(0.35, 700, 0.5, 0.6, 'lowpass'); this.tone(90, 0.2, 0.25, 'sine', 40); }
      else { this.noise(0.12, 1200, 0.6, 0.45); this.tone(130, 0.08, 0.15, 'square', 50); }
    },
    eshot(d) { const v = 0.45 / (1 + d * 0.12); this.noise(0.11, 1300, 0.7, v); this.tone(140, 0.05, v * 0.3, 'square', 60); },
    hit() { this.tone(1100, 0.05, 0.12, 'square'); },
    kill() { this.tone(520, 0.16, 0.16, 'square', 200); },
    hurt() { this.noise(0.18, 400, 0.8, 0.45, 'lowpass'); },
    door() { this.noise(0.6, 260, 0.6, 0.25, 'lowpass'); this.tone(80, 0.5, 0.15, 'sawtooth', 50); },
    pick() { this.tone(880, 0.08, 0.15, 'triangle'); this.tone(1320, 0.14, 0.15, 'triangle', null, 0.07); },
    beep(ok) { this.tone(ok ? 1200 : 300, 0.1, 0.12, 'square'); },
    duck() { [660, 880, 990, 1320, 1760].forEach((f, i) => this.tone(f, 0.25, 0.14, 'triangle', null, i * 0.09)); },
    click() { this.tone(2000, 0.02, 0.08, 'square'); },
    reload() { this.noise(0.05, 3000, 2, 0.15); this.noise(0.06, 2000, 2, 0.15, 'bandpass', 0.25); },
    thunder() { this.noise(2.2, 120, 0.3, 0.6, 'lowpass'); },
    siren(on) {
      if (!this.c) return;
      if (on && !this.sir) {
        const c = this.c, o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), g = c.createGain();
        o.type = 'square'; o.frequency.value = 700; l.frequency.value = 1.2; lg.gain.value = 220;
        l.connect(lg); lg.connect(o.frequency); g.gain.value = 0.035; o.connect(g); g.connect(this.sfx);
        o.start(); l.start(); this.sir = { o, l };
      } else if (!on && this.sir) { try { this.sir.o.stop(); this.sir.l.stop(); } catch (e) {} this.sir = null; }
    },
    // petite musique d'ambiance : basse + charleston, plus nerveuse en alerte
    musicOn() {
      if (!this.c || this.seq) return;
      const base = [55, 55, 65.4, 49, 55, 55, 73.4, 61.7];
      let step = 0, next = this.c.currentTime + 0.1;
      this.seq = setInterval(() => {
        if (!this.c) return;
        const tense = G.W && G.W.alarm;
        const spb = tense ? 0.12 : 0.17;
        while (next < this.c.currentTime + 0.3) {
          const bar = Math.floor(step / 16) % 8, s = step % 16;
          const d = next - this.c.currentTime;
          if (s % 4 === 0) this.tone(base[bar] * (s === 8 ? 1.5 : 1), spb * 3, 0.35, 'triangle', null, d, this.mus);
          if (s % 2 === 1) this.noiseM(0.03, 8000, d, tense ? 0.12 : 0.06);
          if (tense && s % 8 === 0) this.tone(110, 0.15, 0.4, 'sine', 40, d, this.mus);
          if (s === 0 && bar % 2 === 0) this.tone(base[bar] * 4, spb * 14, 0.05, 'sawtooth', null, d, this.mus);
          next += spb; step++;
        }
      }, 100);
    },
    noiseM(dur, f, delay, vol) {
      const c = this.c, t = c.currentTime + delay;
      const s = c.createBufferSource(); s.buffer = this.nb;
      const fl = c.createBiquadFilter(); fl.type = 'highpass'; fl.frequency.value = f;
      const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      s.connect(fl); fl.connect(g); g.connect(this.mus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
    },
    musicOff() { clearInterval(this.seq); this.seq = null; },
    setMusic(v) { if (this.mus) this.mus.gain.value = v ? 0.28 : 0; },
  };

  /* ================================================================ armes et ennemis */
  const WEAP = {
    pistol: { name: 'Pistolet silencieux', dmg: 24, rpm: 320, mag: 12, res: Infinity, spread: 0.012, reload: 1.1, noise: 7, pellets: 1, kick: 0.012 },
    smg: { name: 'Mitraillette', dmg: 15, rpm: 700, mag: 30, res: 180, spread: 0.035, reload: 1.7, noise: 20, pellets: 1, kick: 0.006 },
    shotgun: { name: 'Fusil à pompe', dmg: 13, rpm: 75, mag: 6, res: 36, spread: 0.085, reload: 2.2, noise: 24, pellets: 8, kick: 0.04 },
    rifle: { name: "Fusil d'assaut", dmg: 30, rpm: 470, mag: 25, res: 150, spread: 0.016, reload: 1.9, noise: 22, pellets: 1, kick: 0.009 },
  };
  const WORDER = ['pistol', 'smg', 'shotgun', 'rifle'];
  const KIND = {
    g: { hp: 60, spd: 2.5, dmg: 6, rate: 0.95, acc: 0.6, pref: 9, range: 26 },
    h: { hp: 160, spd: 2.1, dmg: 9, rate: 0.8, acc: 0.64, pref: 7, range: 26 },
    B: { hp: 1700, spd: 2.4, dmg: 7, rate: 0.2, acc: 0.58, pref: 8, range: 32, burst: 4 },
  };
  const INAME = { keycard: "la carte d'accès", chip: 'jetons VIP', baronKey: 'la clé du Baron' };

  /* ================================================================ état global */
  const G = { mode: null, me: 0, state: 'title', mi: 0, L: null, W: null, sel: 0, ready: [false, false], paused: false };
  window.DJG = G; // pour le débogage
  let P = null; // joueur local
  let R = null; // partenaire (affichage)
  let enemies = [];
  const byId = new Map();

  /* ================================================================ rendu */
  const renderer = new T.WebGLRenderer({ canvas: $('cv'), antialias: !isTouch, powerPreference: 'high-performance' });
  renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(75, 1, 0.05, 160);
  camera.rotation.order = 'YXZ';
  scene.add(camera);
  const hemi = new T.HemisphereLight(0xffffff, 0x222222, 1);
  scene.add(hemi);
  const NL = 6;
  const lights = [];
  for (let i = 0; i < NL; i++) { const l = new T.PointLight(0xffffff, 0, 15, 1.6); scene.add(l); lights.push(l); }
  // vue de l'arme
  const vScene = new T.Scene();
  const vCam = new T.PerspectiveCamera(60, 1, 0.01, 10);
  vScene.add(new T.HemisphereLight(0xffffff, 0x444444, 2.2));
  const vGun = new T.Group();
  vScene.add(vGun);
  const guns = {};
  function buildGuns() {
    const dark = E.col(0x34373f), metal = E.col(0x6a707a), wood = E.col(0x7a5030);
    const mk = (parts) => { const g = new T.Group(); parts.forEach(([w, h, d, x, y, z, m]) => E.mesh(E.box(w, h, d), m, x, y, z, g)); return g; };
    guns.pistol = mk([[0.06, 0.09, 0.26, 0, 0, 0, dark], [0.05, 0.13, 0.07, 0, -0.09, 0.08, dark], [0.045, 0.045, 0.2, 0, 0.01, -0.2, metal]]);
    guns.smg = mk([[0.07, 0.1, 0.4, 0, 0, 0, dark], [0.05, 0.16, 0.06, 0, -0.12, -0.02, metal], [0.04, 0.04, 0.18, 0, 0.01, -0.28, metal], [0.06, 0.08, 0.12, 0, -0.04, 0.24, dark]]);
    guns.shotgun = mk([[0.08, 0.1, 0.5, 0, 0, 0, wood], [0.06, 0.06, 0.45, 0, 0.05, -0.35, metal], [0.07, 0.06, 0.18, 0, -0.05, -0.25, wood]]);
    guns.rifle = mk([[0.07, 0.11, 0.55, 0, 0, 0, dark], [0.04, 0.04, 0.3, 0, 0.02, -0.4, metal], [0.05, 0.14, 0.06, 0, -0.12, -0.05, metal], [0.06, 0.05, 0.12, 0, 0.09, -0.05, metal]]);
    for (const k in guns) { guns[k].visible = false; vGun.add(guns[k]); }
    const fl = new T.Mesh(new T.PlaneGeometry(0.22, 0.22), new T.MeshBasicMaterial({ color: 0xffd070, transparent: true, opacity: 0.9, depthWrite: false }));
    fl.position.set(0, 0.01, -0.5); fl.visible = false; vGun.add(fl); guns.flash = fl;
    E.mesh(E.box(0.07, 0.07, 0.07), E.col(0xc99778), 0, -0.1, 0.1, vGun);
  }
  buildGuns();
  // traceurs et impacts
  const fx = [];
  const tracerM = new T.LineBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.8 });
  function tracer(a, b) {
    const g = new T.BufferGeometry().setFromPoints([a, b]);
    const l = new T.Line(g, tracerM);
    scene.add(l); fx.push({ o: l, t: 0.06, g });
  }
  const sparkM = new T.MeshBasicMaterial({ color: 0xffd060 });
  const sparkG = new T.BoxGeometry(0.08, 0.08, 0.08);
  function spark(p, c) {
    const m = new T.Mesh(sparkG, c ? new T.MeshBasicMaterial({ color: c }) : sparkM);
    m.position.copy(p); scene.add(m); fx.push({ o: m, t: 0.12 });
  }
  let sky = null, rain = null, flashT = 0;

  function resize() {
    const w = innerWidth, h = innerHeight;
    const q = prog.quality;
    const dpr = window.devicePixelRatio || 1;
    renderer.setPixelRatio(Math.min(dpr, q === 0 ? 0.75 : q === 1 ? (isTouch ? 1.1 : 1.25) : 2) * G.dynRes);
    renderer.setSize(w, h, false);
    camera.aspect = vCam.aspect = w / h;
    camera.updateProjectionMatrix(); vCam.updateProjectionMatrix();
  }
  G.dynRes = 1;
  addEventListener('resize', resize);
  resize();

  /* ================================================================ interface */
  const scr = (id) => { document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('on', s.id === id)); };
  function toast(t, gold) {
    const d = document.createElement('div');
    d.textContent = t;
    if (gold) d.className = 'gold';
    $('toasts').appendChild(d);
    setTimeout(() => d.remove(), gold ? 6000 : 3200);
    while ($('toasts').children.length > 4) $('toasts').firstChild.remove();
  }
  const radioQ = [];
  let radioT = 0;
  function radio(who, text) { radioQ.push([who, text]); if (radioT <= 0) nextRadio(); }
  function nextRadio() {
    const r = radioQ.shift();
    if (!r) { $('radio').style.display = 'none'; radioT = 0; return; }
    const [who, text] = r;
    const av = $('rAv');
    const img = { NOX: 'img/nox.jpg', VEGA: 'img/vega.jpg', BARON: 'img/baron.jpg' }[who];
    av.style.background = img ? `#333 url(${img}) center/cover` : '#7a2ad8';
    av.textContent = img ? '' : who[0];
    $('rWho').textContent = who === 'LOU' ? 'LOU (radio)' : who;
    $('rTxt').textContent = text;
    $('radio').style.display = 'flex';
    radioT = 2.5 + text.length * 0.055;
    AU.beep(true);
  }

  /* ================================================================ niveau */
  function clearLevel() {
    if (G.L) scene.remove(G.L.group);
    for (const e of enemies) if (e.model.parent) e.model.parent.remove(e.model);
    enemies = []; byId.clear();
    if (R && R.model.parent) R.model.parent.remove(R.model);
    if (sky) scene.remove(sky), (sky = null);
    if (rain) scene.remove(rain), (rain = null);
    fx.forEach((f) => scene.remove(f.o)); fx.length = 0;
    AU.siren(false);
  }

  function addEnemy(id, kind, x, z, tag, drop, hp) {
    const K = KIND[kind];
    const e = {
      id, kind, x, z, yaw: Math.random() * 6.28, hp: hp || K.hp, max: hp || K.hp, dead: false, deadT: 0, tag, drop,
      st: 'patrol', model: E.makeHuman(kind), tx: x, tz: z, tyaw: 0, moving: false, seeT: 0, lostT: 0, cool: 1 + Math.random(),
      path: null, pathT: 0, wanderT: Math.random() * 3, home: { x, z }, last: null, shots: 0, burst: 0, combatT: 0, goal: null, strafe: 1, strT: 0,
      s: E.LOOKS[kind].big || 1,
    };
    e.tyaw = e.yaw;
    e.model.position.set(x, 0, z);
    G.L.group.add(e.model);
    enemies.push(e); byId.set(id, e);
    return e;
  }

  function startMission(mi, o) {
    clearLevel();
    G.mi = mi;
    const L = (G.L = E.buildLevel(mi));
    const M = L.M, th = L.th;
    scene.add(L.group);
    scene.background = new T.Color(th.sky);
    scene.fog = new T.Fog(th.fog[0], th.fog[1], th.fog[2]);
    hemi.color.setHex(th.hemi[0]); hemi.groundColor.setHex(th.hemi[1]); hemi.intensity = th.hemi[2];
    lights.forEach((l) => l.color.setHex(th.lamp));
    if (th.stars) {
      const pts = [];
      for (let i = 0; i < 700; i++) { const a = Math.random() * 6.28, b = Math.random() * 1.3 + 0.1, r = 120; pts.push(Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r, Math.sin(a) * Math.cos(b) * r); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
      sky = new T.Points(g, new T.PointsMaterial({ color: 0xffffff, size: 1.2, sizeAttenuation: false, fog: false }));
      const moon = new T.Mesh(new T.CircleGeometry(7, 24), new T.MeshBasicMaterial({ color: 0xfff2c8, fog: false }));
      moon.position.set(60, 70, -80); moon.lookAt(0, 0, 0); sky.add(moon);
      scene.add(sky);
    }
    if (th.rain) {
      const pts = [];
      for (let i = 0; i < 900; i++) { const x = (Math.random() - 0.5) * 40, y = Math.random() * 14, z = (Math.random() - 0.5) * 40; pts.push(x, y, z, x + 0.05, y + 0.5, z); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
      rain = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0x9fb8ff, transparent: true, opacity: 0.35 }));
      scene.add(rain);
    }
    const W = (G.W = {
      stage: -1, stageT: 0, S: {}, inv: {}, cash: 0, alarm: false, alarmLock: false, lastSpot: -99, codes: o.codes || {}, flags: o.flags || {},
      t: 0, kills: [0, 0], ducks: [], cp: null, nextEnemy: 0, nextEnt: L.ents.length, waves: [], reinfT: 4, holders: {}, spawned: {},
      ended: false, wipeT: 0, wipes: 0, sigSent: '', progT: 0, snapT: 0, dyn: [], n: o.n || 1, bossPhase: 0,
    });
    Object.assign(W.S, M.init || {});
    for (const f in M.flagInit || {}) if (W.flags[f]) Object.assign(W.S, M.flagInit[f]);
    // ennemis
    const scale = 1 + 0.35 * ((o.n || 1) - 1);
    L.enemies.forEach((d, i) => { const e = addEnemy(i, d.kind, d.x, d.z, d.tag, d.drop, KIND[d.kind].hp * scale); if (d.tag) W.spawned[d.tag] = true; e.cool = 1.5 + Math.random() * 2; });
    W.nextEnemy = L.enemies.length;
    if (L.enemies.some((d) => d.kind === 'B')) W.bossMax = KIND.B.hp * scale;
    // joueurs
    const sp = L.spawns[G.me][0] || L.spawns[0][0];
    const owned = o.weapons || ['pistol'];
    P = {
      x: sp.x, z: sp.z, yaw: Math.PI, pitch: 0, hp: 100, armor: W.flags.armor ? 50 : 0, down: false, vx: 0, vz: 0, bob: 0, inv: 2,
      w: owned[owned.length - 1], owned: owned.slice(), ammo: {}, reloadT: 0, fireCD: 0, lastDmg: -99, kick: 0, mv: false, sendT: 0, used: {},
    };
    for (const w of WORDER) P.ammo[w] = { mag: WEAP[w].mag, res: WEAP[w].res };
    // orienter vers l'intérieur
    P.yaw = faceOpen(L, sp.x, sp.z);
    const oi = 1 - G.me;
    const rsp = L.spawns[oi][0] || sp;
    R = { idx: oi, x: rsp.x, z: rsp.z, tx: rsp.x, tz: rsp.z, yaw: 0, tyaw: 0, pitch: 0, hp: 100, down: false, w: 'pistol', mv: false, seen: false, model: E.makeHuman(LOOK[oi]), deadT: 0, lastP: 0 };
    const tag = new T.Sprite(new T.SpriteMaterial({ map: E.labelTex(NAMES[oi], oi ? '#7ab8ff' : '#ff7a6a'), depthTest: false, transparent: true }));
    tag.scale.set(1.2, 0.3, 1); tag.position.y = 2.25; R.model.add(tag); R.tag = tag;
    R.model.visible = false;
    L.group.add(R.model);
    for (const k in guns) if (k !== 'flash') guns[k].visible = k === P.w;
    $('meN').textContent = NAMES[G.me];
    $('meN').style.color = G.me ? '#7ab8ff' : '#ff7a6a';
    $('mate').querySelector('b').textContent = NAMES[oi];
    buildMini(L);
    if (G.mode !== 'guest') setStage(0);
    if (o.world) applyWorld(o.world);
    refreshSignals();
    G.state = 'play';
    G.paused = false;
    scr('none');
    $('hud').classList.add('on');
    document.body.classList.add('playing');
    document.body.classList.toggle('touch', isTouch);
    $('mate').classList.toggle('on', G.mode !== 'solo');
    updateObjective();
    AU.musicOn();
    if (isTouch) {
      try { const d = document.documentElement; if (d.requestFullscreen && !document.fullscreenElement) d.requestFullscreen().catch(() => {}); } catch (e) {}
      try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {}); } catch (e) {}
    }
    try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {}); } catch (e) {}
    lightT = 0;
  }
  function faceOpen(L, x, z) {
    let best = 0, bd = -1;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const dx = -Math.sin(a), dz = -Math.cos(a);
      const d = E.rayWorld(L, x, 1.5, z, dx, 0, dz, 40);
      if (d > bd) { bd = d; best = a; }
    }
    return best;
  }

  /* ================================================================ signaux, portes, états */
  function sigVal(x) {
    const W = G.W;
    if (x == null) return false;
    if (Array.isArray(x)) return x.some(sigVal);
    if (typeof x === 'object') { if (x.all) return x.all.every(sigVal); if (x.any) return x.any.some(sigVal); return false; }
    if (W.S[x]) return true;
    const d = G.L.M.signals && G.L.M.signals[x];
    return d ? sigVal(d) : false;
  }
  const ent = (id) => G.L.ents[id];

  function setDoorLocal(e, open) {
    if (!e || e.open === open) return;
    e.open = open;
    G.L.solid[e.cz * G.L.W + e.cx] = open ? 0 : 99;
    if (e.lamp) e.lamp.color.setHex(open ? 0x30ff80 : 0xff3030);
    const d = Math.hypot(P.x - e.x, P.z - e.z);
    if (d < 30) AU.door();
    if (!open) { // ne pas enfermer quelqu'un dans la porte
      const c = { x: P.x, z: P.z };
      if (Math.floor(c.x / CELL) === e.cx && Math.floor(c.z / CELL) === e.cz) { E.collide(G.L, P, 0.33); }
    }
  }
  function refreshSignals() {
    const L = G.L;
    for (const e of L.lasers) { e.active = !sigVal(e.off); e.beams.visible = e.active; }
    for (const e of L.cams) { e.active = !sigVal(e.off); e.cone.visible = e.active; e.camLight.color.setHex(e.active ? 0xff2020 : 0x333333); }
    for (const e of L.plates) e.light.color.setHex(sigVal(e.sig) ? 0x30ff80 : 0xffc020);
    for (const e of L.ents) {
      if (e.showIf && !e.gone) { const s = sigVal(e.showIf); if (s !== e.shown) { e.shown = s; e.mesh.visible = s; } }
      if (e.t === 'keypad') e.screen.color.setHex(sigVal(e.sig) ? 0x30ff80 : 0xff3030);
      if (e.t === 'term') e.screen.color.setHex(e.on ? 0x30ff80 : e.p > 0 ? 0xffc020 : 0x1a6aff);
      if (e.t === 'switch' && e.light) { e.light.color.setHex(e.on ? 0x30ff80 : e.model === 'goldslot' ? 0xffd040 : 0xff3030); if (e.lever) e.lever.rotation.x = e.on ? 0.6 : -0.6; }
      if (e.t === 'door' && e.lamp && !e.open) {
        const ok = (e.need && (G.W.inv[e.need] || 0) >= (e.n || 1)) || (e.flag && G.W.flags[e.flag]);
        e.lamp.color.setHex(ok ? 0xffc020 : 0xff3030);
      }
    }
  }

  /* ================================================================ événements (hôte → tous) */
  function emit(m) {
    m.t = 'ev';
    applyEv(m);
    if (G.mode === 'host') net.send(m);
  }
  function msgTo(to, text) { if (to === G.me) toast(text); else if (G.mode === 'host') net.send({ t: 'ev', k: 'msg', to, text }); }

  function applyEv(m) {
    const W = G.W, L = G.L;
    if (!W) return;
    switch (m.k) {
      case 'door': setDoorLocal(ent(m.id), m.open); break;
      case 'gone': {
        const e = ent(m.id); if (!e || e.gone) break;
        e.gone = true;
        if (e.container) { /* le sarcophage reste */ } else { e.mesh.visible = false; }
        if (e.t === 'fake') { L.solid[e.cz * L.W + e.cx] = 0; AU.door(); }
        else if (Math.hypot(P.x - e.x, P.z - e.z) < 6) AU.pick();
        break;
      }
      case 'sw': { const e = ent(m.id); e.on = m.on; e.cnt = m.cnt || 0; refreshSignals(); if (Math.hypot(P.x - e.x, P.z - e.z) < 12) AU.click(); break; }
      case 'term': { const e = ent(m.id); e.on = true; e.p = 1; refreshSignals(); AU.beep(true); break; }
      case 'prog': { const e = ent(m.id); if (e) { e.p = m.p; e.started = m.s; } break; }
      case 'sig': W.S = m.s; refreshSignals(); break;
      case 'stage': W.stage = m.i; updateObjective(true); break;
      case 'say': radio(m.who, m.text); break;
      case 'alarm': W.alarm = m.on; W.alarmLock = !!m.lock; AU.siren(m.on); if (m.on) toast('ALARME ! Les renforts arrivent.'); break;
      case 'spawn': if (!byId.has(m.id)) { const e = addEnemy(m.id, m.kind, m.x, m.z, m.tag, null, m.hp); e.st = 'combat'; } break;
      case 'kill': {
        const e = byId.get(m.id); if (!e || e.dead) break;
        e.dead = true; e.deadT = 0;
        if (m.by === G.me) { hitmark(true); }
        if (Math.hypot(P.x - e.x, P.z - e.z) < 25) AU.kill();
        if (m.by != null) W.kills[m.by] = (W.kills[m.by] || 0) + 1;
        break;
      }
      case 'dmg': if (m.to === G.me) takeDamage(m.n, m.fx, m.fz); break;
      case 'heal': if (m.to === G.me) { P.hp = Math.min(100, P.hp + 50); toast('+50 santé'); } break;
      case 'ammo': if (m.to === G.me) { for (const w of P.owned) if (WEAP[w].res !== Infinity) P.ammo[w].res = Math.min(WEAP[w].res * 1.5, P.ammo[w].res + Math.ceil(WEAP[w].res * 0.5)); toast('Munitions'); } break;
      case 'revive': if (m.to === G.me) { P.down = false; P.hp = 45; P.inv = 2; toast('Réanimé !'); } break;
      case 'wipe': {
        const sp = { x: m.x + (G.me ? 0.9 : 0), z: m.z };
        P.x = sp.x; P.z = sp.z; E.collide(L, P, 0.33);
        P.hp = 100; P.armor = W.flags.armor ? 50 : 0; P.down = false; P.inv = 3;
        for (const w of P.owned) if (WEAP[w].res !== Infinity) P.ammo[w].res = Math.max(P.ammo[w].res, WEAP[w].res * 0.6);
        toast('Vous êtes tombés tous les deux… retour au dernier point de contrôle.');
        break;
      }
      case 'cash': W.cash = m.n; break;
      case 'inv': W.inv = m.inv; refreshSignals(); updateObjective(); break;
      case 'weapon':
        if (!P.owned.includes(m.w)) P.owned.push(m.w);
        P.owned.sort((a, b) => WORDER.indexOf(a) - WORDER.indexOf(b));
        if (!prog.weapons.includes(m.w)) prog.weapons.push(m.w), saveProg();
        switchWeapon(m.w);
        toast('Nouvelle arme : ' + WEAP[m.w].name, true);
        break;
      case 'duck':
        prog.ducks[m.n] = true; prog.flags[m.flag] = true; W.flags[m.flag] = true; saveProg();
        if (!W.ducks.includes(m.n)) W.ducks.push(m.n);
        if (m.flag === 'armor') P.armor = Math.max(P.armor, 50);
        toast(m.msg, true); AU.duck();
        break;
      case 'msg': if (m.to == null || m.to === G.me) toast(m.text); break;
      case 'drop': makeDrop(m); break;
      case 'flash': flashT = 0.15; break;
      case 'end': endMission(m); break;
    }
  }
  function makeDrop(m) {
    const L = G.L;
    if (L.ents[m.id]) return;
    const cx = Math.floor(m.x / CELL), cz = Math.floor(m.z / CELL);
    const e = { t: m.et, item: m.item, name: m.name, model: m.model, id: m.id, ch: '_', cx, cz, x: m.x, z: m.z, open: false, gone: false, on: false, p: 0, cnt: 0, shown: true, dyn: true };
    L.ents[m.id] = e;
    const g = new T.Group(); g.position.set(m.x, 0, m.z); L.group.add(g); e.mesh = g;
    const it = E.itemModel(m.et === 'ammo' ? 'ammo' : m.et === 'med' ? 'med' : m.model);
    it.position.y = m.et === 'item' ? 0.9 : 0.35; g.add(it); e.float = it;
    G.W.dyn.push(m);
  }

  /* ================================================================ hôte : simulation */
  function players() {
    const out = [{ idx: G.me, x: P.x, z: P.z, down: P.down, mv: P.mv, inv: P.inv }];
    if (G.mode === 'host' && net.connected && R.seen) out.push({ idx: R.idx, x: R.tx, z: R.tz, down: R.down, mv: R.mv, inv: 0 });
    return out;
  }
  const solo = () => G.mode === 'solo' || !net.connected;

  function hostReq(from, m) {
    const W = G.W, L = G.L;
    if (!W || W.ended) return;
    switch (m.t) {
      case 'use': hUse(from, m.id); break;
      case 'hold': {
        const h = (W.holders[m.id] = W.holders[m.id] || new Set());
        if (m.on) h.add(from); else h.delete(from);
        break;
      }
      case 'code': {
        const e = ent(m.id); if (!e || e.t !== 'keypad') break;
        if (String(m.v) === String(W.codes[e.code])) { W.S[e.sig] = true; emit({ k: 'msg', text: NAMES[from] + ' a ouvert le coffre !' }); }
        else msgTo(from, 'Code incorrect.');
        break;
      }
      case 'hit': {
        const e = byId.get(m.id); if (!e || e.dead) break;
        e.hp -= m.d;
        if (e.st !== 'combat') { e.st = 'combat'; e.combatT = 0; e.last = from === G.me ? { x: P.x, z: P.z } : { x: R.tx, z: R.tz }; }
        e.seeT = 2;
        if (e.kind === 'B') bossPhase(e);
        if (e.hp <= 0) killEnemy(e, from);
        break;
      }
      case 'revive': emit({ k: 'revive', to: m.to }); break;
      case 'noise': noise(m.x, m.z, m.r, from); break;
    }
  }
  function noise(x, z, r, from) {
    for (const e of enemies) {
      if (e.dead || e.st === 'combat') continue;
      if (Math.hypot(e.x - x, e.z - z) < r) { e.st = 'combat'; e.combatT = 0; e.last = { x, z }; e.lostT = 0; }
    }
  }
  function bossPhase(e) {
    const W = G.W, f = e.hp / e.max;
    if (W.bossPhase === 0 && f < 0.66) { W.bossPhase = 1; emit({ k: 'say', who: 'BARON', text: 'Gardes ! Occupez-vous de ces deux rats !' }); W.waves.push({ tag: 'adds', kind: 'g', left: 4, every: 1.5, t: 0 }); W.spawned.adds = true; }
    if (W.bossPhase === 1 && f < 0.33) { W.bossPhase = 2; emit({ k: 'say', who: 'BARON', text: "Vous croyez que ce livre changera quelque chose ? J'ACHÈTE cette ville !" }); W.waves.push({ tag: 'adds2', kind: 'h', left: 3, every: 2, t: 0 }); }
  }
  function killEnemy(e, by) {
    const W = G.W;
    emit({ k: 'kill', id: e.id, by });
    const drop = (et, extra) => { const id = W.nextEnt++; emit(Object.assign({ k: 'drop', id, et, x: e.x + (Math.random() - 0.5) * 0.6, z: e.z + (Math.random() - 0.5) * 0.6 }, extra || {})); };
    if (e.drop) {
      const names = { keycard: "Carte d'accès du chef de la sécurité", baronKey: 'Clé de la salle forte du Baron' };
      drop('item', { item: e.drop, name: names[e.drop] || e.drop, model: e.drop === 'keycard' ? 'card' : 'key' });
      emit({ k: 'msg', text: 'Il a laissé tomber quelque chose…' });
    } else if (Math.random() < 0.28) drop('ammo');
    else if (Math.random() < 0.1) drop('med');
  }
  function give(item) { const W = G.W; W.inv[item] = (W.inv[item] || 0) + 1; emit({ k: 'inv', inv: W.inv }); }

  function hUse(from, id) {
    const W = G.W, e = ent(id);
    if (!e || e.gone) return;
    switch (e.t) {
      case 'door': {
        if (e.open) return;
        if (e.hack) return; // se crochète en maintenant
        if (e.sig) { msgTo(from, e.lockedMsg || 'Verrouillé : il faut trouver le mécanisme.'); return; }
        if (e.need && (W.inv[e.need] || 0) < (e.n || 1)) {
          const have = W.inv[e.need] || 0;
          msgTo(from, 'Il faut ' + (INAME[e.need] || e.need) + (e.n > 1 ? ` (${have}/${e.n})` : '') + '.');
          return;
        }
        if (e.flag && !W.flags[e.flag]) { msgTo(from, e.lockedMsg || 'Verrouillé.'); return; }
        emit({ k: 'door', id, open: true });
        break;
      }
      case 'switch': {
        if (e.count) {
          if (e.on) return;
          const cnt = e.cnt + 1;
          emit({ k: 'sw', id, on: cnt >= e.count, cnt });
          if (cnt >= e.count) { W.S[e.sig] = true; } else msgTo(from, ['Perdu…', 'Presque ! Encore une fois…', 'Encore !'][cnt % 3]);
          break;
        }
        if (e.on) return;
        e.onT = W.t;
        emit({ k: 'sw', id, on: true });
        if (e.dual) {
          const grp = G.L.ents.filter((x) => x.dual === e.dual);
          const win = solo() ? 15 : 2.5;
          if (grp.every((x) => x.on && W.t - x.onT <= win)) { W.S[e.dual] = true; grp.forEach((x) => (x.latched = true)); emit({ k: 'msg', text: 'Synchronisé !' }); }
          else msgTo(from, solo() ? "Vite, l'autre levier ! (15 s)" : 'Actionnez l\'autre EN MÊME TEMPS !');
        } else if (e.sig) W.S[e.sig] = true;
        break;
      }
      case 'item': {
        if (!e.shown) return;
        emit({ k: 'gone', id });
        give(e.item);
        emit({ k: 'msg', text: NAMES[from] + ' a pris : ' + (e.name || e.item) });
        if (e.weapon) emit({ k: 'weapon', w: e.weapon });
        break;
      }
      case 'egg': {
        if (!e.shown) return;
        emit({ k: 'gone', id });
        emit({ k: 'duck', n: e.duck, flag: e.flag, msg: e.msg });
        W.cash += 2000; emit({ k: 'cash', n: W.cash });
        break;
      }
      case 'fake': emit({ k: 'gone', id }); emit({ k: 'msg', text: NAMES[from] + ' a trouvé un passage secret !' }); break;
      case 'cash': emit({ k: 'gone', id }); W.cash += e.v || 250; emit({ k: 'cash', n: W.cash }); break;
      case 'med': emit({ k: 'gone', id }); emit({ k: 'heal', to: from }); break;
      case 'ammo': emit({ k: 'gone', id }); emit({ k: 'ammo', to: from }); break;
    }
  }

  function setAlarm(on, lock) {
    const W = G.W;
    if (lock) W.alarmLock = true;
    if (!on && W.alarmLock) return;
    if (W.alarm === on && !lock) return;
    emit({ k: 'alarm', on, lock: W.alarmLock });
    if (on) W.lastSpot = W.t;
  }
  function runActions(list) {
    const W = G.W;
    for (const a of list || []) {
      if (a.say) emit({ k: 'say', who: a.say[0], text: a.say[1] });
      if (a.sayIf && W.flags[a.sayIf[0]]) emit({ k: 'say', who: a.sayIf[1], text: a.sayIf[2] });
      if ('alarm' in a) { if (a.alarm === 'lock') setAlarm(true, true); else setAlarm(a.alarm); }
      if (a.wave) { W.waves.push({ tag: a.wave.tag, kind: a.wave.kind, left: a.wave.n, every: a.wave.every, t: 0.5 }); W.spawned[a.wave.tag] = true; }
      if (a.sig) { if (Array.isArray(a.sig)) W.S[a.sig[0]] = a.sig[1]; else W.S[a.sig] = true; }
      if (a.msg) emit({ k: 'msg', text: a.msg });
    }
  }
  function condOk(c) {
    const W = G.W, L = G.L;
    if (!c) return false;
    if (c.or) return c.or.some(condOk);
    if (c.sig) return sigVal(c.sig);
    if (c.item) return (W.inv[c.item] || 0) >= (c.n || 1);
    if (c.door) { const ds = L.byLetter[c.door] || []; return c.any ? ds.some((d) => d.open) : ds.length > 0 && ds.every((d) => d.open); }
    if (c.kills) return !!W.spawned[c.kills] && !enemies.some((e) => !e.dead && e.tag === c.kills) && !W.waves.some((w) => w.tag === c.kills && w.left > 0);
    if (c.zone || c.any) {
      const z = L.zones[c.zone || c.any] || [];
      const inZ = (p) => z.some((e) => Math.abs(p.x - e.x) < CELL * 0.6 && Math.abs(p.z - e.z) < CELL * 0.6);
      const pl = players().filter((p) => !p.down);
      if (!pl.length) return false;
      return c.zone ? pl.every(inZ) : pl.some(inZ);
    }
    return false;
  }
  function setStage(i) {
    const W = G.W, M = G.L.M;
    W.stage = i; W.stageT = 0;
    const p = players().find((p) => !p.down);
    if (p && i > 0) W.cp = { x: p.x, z: p.z };
    emit({ k: 'stage', i });
    runActions(M.stages[i].start);
  }
  function stageCheck() {
    const W = G.W, st = G.L.M.stages;
    if (W.ended || W.stage < 0) return;
    let best = -1;
    for (let j = W.stage; j < st.length; j++) { if (condOk(st[j].cond)) best = j; if (!st[j].skip) break; }
    if (best < 0) return;
    for (let j = W.stage; j <= best; j++) runActions(st[j].done);
    if (best + 1 >= st.length) finishMission();
    else setStage(best + 1);
  }
  function finishMission() {
    const W = G.W;
    W.ended = true;
    emit({ k: 'end', mi: G.mi, time: Math.round(W.t), cash: W.cash, kills: W.kills, ducks: W.ducks.slice() });
  }

  function spawnEnemy(kind, tag) {
    const W = G.W, L = G.L;
    if (!L.spawners.length) return;
    if (enemies.filter((e) => !e.dead).length > 16) return false;
    const pl = players();
    let cands = L.spawners.filter((s) => pl.every((p) => Math.hypot(p.x - s.x, p.z - s.z) > 9));
    if (!cands.length) cands = L.spawners;
    const s = cands[Math.floor(Math.random() * cands.length)];
    const id = W.nextEnemy++;
    const hp = KIND[kind].hp * (1 + 0.35 * (W.n - 1));
    emit({ k: 'spawn', id, kind, x: s.x + (Math.random() - 0.5), z: s.z + (Math.random() - 0.5), tag, hp });
    const e = byId.get(id);
    const t = pl[Math.floor(Math.random() * pl.length)];
    e.last = { x: t.x, z: t.z };
    e.combatT = 0;
    return true;
  }

  function hostUpdate(dt) {
    const W = G.W, L = G.L, M = L.M;
    if (W.ended) return;
    W.t += dt; W.stageT += dt;
    const pl = players();
    // plaques de pression
    for (const e of L.plates) {
      const on = pl.some((p) => !p.down && Math.hypot(p.x - e.x, p.z - e.z) < 1.2);
      if (on) e.hold = solo() ? 20 : 0.6;
      else e.hold = Math.max(0, (e.hold || 0) - dt);
      W.S[e.sig] = e.hold > 0;
    }
    // leviers doubles : retombent s'ils ne sont pas synchronisés
    const win = solo() ? 15 : 2.5;
    for (const e of L.ents) if (e.t === 'switch' && e.dual && e.on && !e.latched && W.t - e.onT > win) emit({ k: 'sw', id: e.id, on: false });
    // terminaux et portes à crocheter
    W.progT -= dt;
    const sendProg = W.progT <= 0;
    if (sendProg) W.progT = 0.2;
    for (const e of L.ents) {
      if ((e.t !== 'term' && !(e.t === 'door' && e.hack)) || e.on || (e.t === 'door' && e.open)) continue;
      const h = W.holders[e.id];
      if (h) for (const i of [...h]) { const p = pl.find((q) => q.idx === i); if (!p || p.down || Math.hypot(p.x - e.x, p.z - e.z) > 3.4) h.delete(i); }
      const held = h && h.size > 0;
      const before = e.p;
      if (e.t === 'term' && e.sync && !solo()) {
        const grp = L.ents.filter((x) => x.sync === e.sync);
        const all = grp.every((x) => x.on || (W.holders[x.id] && W.holders[x.id].size > 0));
        if (all) e.p += dt / e.time;
        else e.p = Math.max(0, e.p - dt * 0.6);
      } else if (e.t === 'term' && e.auto) {
        if (!e.started && held) { e.started = true; runActions(e.start); if (e.alarm) setAlarm(true); }
        if (e.started && pl.some((p) => !p.down && Math.hypot(p.x - e.x, p.z - e.z) < 14)) e.p += dt / e.time;
      } else if (held) {
        if (e.alarm && !e.started) { e.started = true; setAlarm(true); }
        e.p += dt / (e.time || e.hack);
      }
      if (e.p >= 1) {
        e.p = 1;
        if (e.t === 'door') { e.forced = true; emit({ k: 'door', id: e.id, open: true }); }
        else {
          emit({ k: 'term', id: e.id });
          if (!e.sync || L.ents.every((x) => x.sync !== e.sync || x.on)) W.S[e.sig] = true;
          else msgTo(G.me, 'Terminal piraté. Il reste l\'autre !');
          runActions(e.done);
        }
        if (W.holders[e.id]) W.holders[e.id].clear();
      } else if (sendProg && Math.abs(e.p - (e.pSent || 0)) > 0.001) { e.pSent = e.p; emit({ k: 'prog', id: e.id, p: +e.p.toFixed(3), s: e.started }); }
      void before;
    }
    // portes commandées par des signaux
    for (const e of L.ents) {
      if (e.t !== 'door' || !e.sig) continue;
      let want = sigVal(e.sig) || e.forced;
      if (e.latch !== false && e.open) want = true;
      if (e.forced && e.latch === false && !sigVal(e.sig)) want = e.open; // porte forcée : reste ouverte
      if (want !== e.open) emit({ k: 'door', id: e.id, open: want });
    }
    // lasers
    for (const e of L.lasers) {
      if (!e.active) continue;
      for (const p of pl) {
        if (p.down || p.inv > 0) continue;
        if (Math.abs(p.x - e.x) < CELL * 0.5 && Math.abs(p.z - e.z) < CELL * 0.5) {
          e.lh = e.lh || {};
          if (W.t - (e.lh[p.idx] || -9) > 1.2) { e.lh[p.idx] = W.t; dealDamage(p.idx, 18, e.x, e.z); msgTo(p.idx, 'Laser ! Ça brûle et ça sonne…'); setAlarm(true); }
        }
      }
    }
    // caméras
    for (const e of L.cams) {
      e.yaw = e.baseYaw + Math.sin(W.t * 0.45 + e.id) * 0.75;
      if (!e.active) continue;
      const cy = L.wallH - 0.5;
      let seen = false;
      for (const p of pl) {
        if (p.down) continue;
        const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz);
        if (d > 12) continue;
        const a = Math.atan2(-dx, -dz);
        if (Math.abs(wrapA(a - e.yaw)) > 0.5) continue;
        if (!E.los(L, e.x, cy, e.z, p.x, 1.4, p.z)) continue;
        seen = true;
        e.seeT = (e.seeT || 0) + dt;
        if (e.seeT > 0.6) { if (!W.alarm) { emit({ k: 'msg', text: 'Une caméra vous a repérés !' }); setAlarm(true); } W.lastSpot = W.t; noise(p.x, p.z, 30); }
      }
      if (!seen) e.seeT = 0;
    }
    // ennemis
    for (const e of enemies) if (!e.dead) aiUpdate(e, dt, pl);
    // vagues et renforts
    for (const w of W.waves) {
      if (w.left <= 0) continue;
      w.t -= dt;
      if (w.t <= 0) { if (spawnEnemy(w.kind, w.tag) !== false) w.left--; w.t = w.every; }
    }
    W.waves = W.waves.filter((w) => w.left > 0);
    if (W.alarm && M.reinf) {
      W.reinfT -= dt;
      if (W.reinfT <= 0) {
        W.reinfT = M.reinf.every;
        const n = enemies.filter((e) => !e.dead && e.tag === 'reinf').length;
        if (n < M.reinf.max) { spawnEnemy(M.reinf.kind, 'reinf'); if (n + 1 < M.reinf.max) spawnEnemy(M.reinf.kind, 'reinf'); }
      }
    }
    if (W.alarm && !W.alarmLock && W.t - W.lastSpot > 40) setAlarm(false);
    // points de contrôle
    for (const c of L.checkpoints) for (const p of pl) if (!p.down && Math.hypot(p.x - c.x, p.z - c.z) < 2) W.cp = { x: c.x, z: c.z };
    // tous à terre ?
    if (pl.length && pl.every((p) => p.down)) {
      W.wipeT += dt;
      if (W.wipeT > 2.5) {
        W.wipeT = 0; W.wipes++;
        const sp = W.cp || L.spawns[0][0];
        for (const e of enemies) { e.st = 'patrol'; e.last = null; e.seeT = 0; e.combatT = 0; e.cool = 3; }
        if (!W.alarmLock) setAlarm(false);
        emit({ k: 'wipe', x: sp.x, z: sp.z });
      }
    } else W.wipeT = 0;
    // signaux (envoi si changement)
    const s = JSON.stringify(W.S);
    if (s !== W.sigSent) { W.sigSent = s; emit({ k: 'sig', s: JSON.parse(s) }); }
    stageCheck();
    // instantané des ennemis
    W.snapT -= dt;
    if (W.snapT <= 0 && G.mode === 'host' && net.connected) {
      W.snapT = 0.1;
      const boss = enemies.find((e) => e.kind === 'B' && !e.dead);
      net.send({ t: 'snap', e: enemies.filter((e) => !e.dead).map((e) => [e.id, +e.x.toFixed(2), +e.z.toFixed(2), +e.yaw.toFixed(2), e.moving ? 1 : 0, e.shots]), b: boss ? +(boss.hp / boss.max).toFixed(3) : null });
    }
  }

  /* ---------------------------------------------------------------- IA des gardes */
  function aiUpdate(e, dt, pl) {
    const K = KIND[e.kind], W = G.W, L = G.L;
    let best = null, bd = 1e9;
    for (const p of pl) {
      if (p.down) continue;
      const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz);
      if (d > K.range) continue;
      const a = Math.atan2(-dx, -dz);
      const inFov = d < 3.5 || Math.abs(wrapA(a - e.yaw)) < 1.05 || e.st === 'combat';
      if (!inFov) continue;
      if (!E.los(L, e.x, 1.55 * e.s, e.z, p.x, 1.45, p.z)) continue;
      if (d < bd) { bd = d; best = p; }
    }
    if (best) {
      e.seeT += dt * (bd < 8 ? 2.5 : 1.1) * (W.alarm ? 1.7 : 1);
      e.last = { x: best.x, z: best.z }; e.lostT = 0;
      if (e.st !== 'combat' && e.seeT > 0.75) enterCombat(e);
      if (e.st === 'combat') W.lastSpot = W.t;
    } else e.seeT = Math.max(0, e.seeT - dt * 0.4);
    e.moving = false;
    if (e.st === 'combat') {
      e.combatT += dt;
      if (!W.alarm && e.combatT > 5 && best && L.M.reinf) { setAlarm(true); emit({ k: 'msg', text: 'Un garde a donné l\'alerte !' }); }
      if (best) {
        const a = Math.atan2(-(best.x - e.x), -(best.z - e.z));
        e.yaw += clamp(wrapA(a - e.yaw), -dt * 5, dt * 5);
        e.strT -= dt;
        if (e.strT <= 0) { e.strT = 1 + Math.random() * 2; e.strafe = Math.random() < 0.5 ? -1 : 1; }
        if (bd > K.pref) moveTo(e, best.x, best.z, K.spd, dt);
        else if (bd < 3) step(e, Math.sin(e.yaw), Math.cos(e.yaw), K.spd * 0.6, dt);
        else step(e, Math.cos(e.yaw) * e.strafe, -Math.sin(e.yaw) * e.strafe, K.spd * 0.45, dt);
        e.cool -= dt;
        if (e.cool <= 0 && Math.abs(wrapA(a - e.yaw)) < 0.3) fireAt(e, best, bd, K);
      } else {
        e.lostT += dt;
        if (W.alarm && (!e.last || e.lostT % 5 < dt)) { const t = nearest(e, pl); if (t) e.last = { x: t.x, z: t.z }; }
        if (e.last && Math.hypot(e.last.x - e.x, e.last.z - e.z) > 1.5) {
          moveTo(e, e.last.x, e.last.z, K.spd * 0.9, dt);
          const a = Math.atan2(-(e.last.x - e.x), -(e.last.z - e.z));
          e.yaw += clamp(wrapA(a - e.yaw), -dt * 3, dt * 3);
        } else e.yaw += dt * 0.8;
        if (e.lostT > (W.alarm ? 25 : 10)) { e.st = 'patrol'; e.combatT = 0; e.last = null; }
      }
    } else {
      if (W.alarm) { const t = nearest(e, pl); if (t) { e.st = 'combat'; e.last = { x: t.x, z: t.z }; e.combatT = 0; } }
      e.wanderT -= dt;
      if (e.kind === 'B') return;
      if (!e.goal || e.wanderT <= 0) {
        e.wanderT = 4 + Math.random() * 5;
        const hx = Math.floor(e.home.x / CELL), hz = Math.floor(e.home.z / CELL);
        e.goal = null;
        for (let k = 0; k < 8; k++) {
          const gx = hx + Math.round((Math.random() - 0.5) * 8), gz = hz + Math.round((Math.random() - 0.5) * 8);
          if (!E.isSolid(L, gx, gz)) { e.goal = { x: (gx + 0.5) * CELL, z: (gz + 0.5) * CELL }; break; }
        }
      }
      if (e.goal && Math.hypot(e.goal.x - e.x, e.goal.z - e.z) > 0.6) {
        moveTo(e, e.goal.x, e.goal.z, K.spd * 0.42, dt);
        const a = Math.atan2(-(e.goal.x - e.x), -(e.goal.z - e.z));
        e.yaw += clamp(wrapA(a - e.yaw), -dt * 2.5, dt * 2.5);
      }
    }
  }
  function nearest(e, pl) { let b = null, bd = 1e9; for (const p of pl) { if (p.down) continue; const d = Math.hypot(p.x - e.x, p.z - e.z); if (d < bd) { bd = d; b = p; } } return b; }
  function enterCombat(e) {
    e.st = 'combat'; e.combatT = 0; e.lostT = 0;
    for (const o of enemies) if (!o.dead && o !== e && o.st !== 'combat' && Math.hypot(o.x - e.x, o.z - e.z) < 14) { o.st = 'combat'; o.combatT = 0; o.last = e.last; }
  }
  function step(e, dx, dz, spd, dt) {
    const d = Math.hypot(dx, dz) || 1;
    e.x += (dx / d) * spd * dt; e.z += (dz / d) * spd * dt;
    // éviter les autres
    for (const o of enemies) {
      if (o === e || o.dead) continue;
      const ox = e.x - o.x, oz = e.z - o.z, od = Math.hypot(ox, oz);
      if (od < 0.75 && od > 0.001) { e.x += (ox / od) * (0.75 - od) * 0.5; e.z += (oz / od) * (0.75 - od) * 0.5; }
    }
    E.collide(G.L, e, 0.34);
    e.moving = true;
  }
  function moveTo(e, tx, tz, spd, dt) {
    const L = G.L;
    const d = Math.hypot(tx - e.x, tz - e.z);
    if (d < 0.3) return;
    if (d < 14 && E.los(L, e.x, 0.6, e.z, tx, 0.6, tz) && clearPath(e, tx, tz)) { step(e, tx - e.x, tz - e.z, spd, dt); return; }
    const tcx = Math.floor(tx / CELL), tcz = Math.floor(tz / CELL);
    e.pathT -= dt;
    if (!e.path || e.pathT <= 0 || e.pathGoal !== tcx + ',' + tcz) {
      e.path = E.path(L, Math.floor(e.x / CELL), Math.floor(e.z / CELL), tcx, tcz);
      e.pathT = 0.8 + Math.random() * 0.4; e.pathGoal = tcx + ',' + tcz;
    }
    if (!e.path || !e.path.length) { step(e, tx - e.x, tz - e.z, spd, dt); return; }
    const [px, pz] = e.path[0];
    const wx = (px + 0.5) * CELL, wz = (pz + 0.5) * CELL;
    if (Math.hypot(wx - e.x, wz - e.z) < 0.5) e.path.shift();
    step(e, wx - e.x, wz - e.z, spd, dt);
  }
  function clearPath(e, tx, tz) {
    // vérifie que la ligne droite ne frôle pas un coin (largeur du garde)
    const L = G.L, dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz);
    const nx = -dz / d * 0.33, nz = dx / d * 0.33;
    return E.los(L, e.x + nx, 0.6, e.z + nz, tx + nx, 0.6, tz + nz) && E.los(L, e.x - nx, 0.6, e.z - nz, tx - nx, 0.6, tz - nz);
  }
  function fireAt(e, p, d, K) {
    if (K.burst) { e.burst++; if (e.burst < K.burst) e.cool = 0.13; else { e.burst = 0; e.cool = 1.2 + Math.random() * 0.6; } }
    else e.cool = K.rate * (0.8 + Math.random() * 0.6);
    e.shots++;
    let acc = K.acc - d * 0.012 - (p.mv ? 0.15 : 0) - (e.combatT < 1.2 ? 0.3 : 0);
    acc = clamp(acc, 0.06, 0.88);
    enemyShotFx(e, p.idx === G.me ? null : p);
    if (Math.random() < acc) dealDamage(p.idx, K.dmg * (0.8 + Math.random() * 0.4), e.x, e.z);
  }
  function dealDamage(idx, n, fx, fz) {
    if (idx === G.me) takeDamage(n, fx, fz);
    else if (G.mode === 'host') net.send({ t: 'ev', k: 'dmg', to: idx, n: +n.toFixed(1), fx: +fx.toFixed(1), fz: +fz.toFixed(1) });
  }
  function enemyShotFx(e, target) {
    e.model.userData.flashT = 0.06;
    const d = Math.hypot(P.x - e.x, P.z - e.z);
    AU.eshot(d);
    const from = new T.Vector3(e.x - Math.sin(e.yaw) * 0.7, 1.3 * e.s, e.z - Math.cos(e.yaw) * 0.7);
    const to = target ? new T.Vector3(target.x + (Math.random() - 0.5), 1.2, target.z + (Math.random() - 0.5)) : new T.Vector3(P.x + (Math.random() - 0.5) * 1.2, 1.2 + Math.random() * 0.6, P.z + (Math.random() - 0.5) * 1.2);
    tracer(from, to);
  }

  /* ================================================================ joueur local */
  function takeDamage(n, fx, fz) {
    if (P.down || P.inv > 0 || G.W.ended) return;
    if (P.armor > 0) { const a = Math.min(P.armor, n * 0.6); P.armor -= a; n -= a; }
    P.hp -= n; P.lastDmg = G.W.t || performance.now() / 1000;
    P.lastDmgReal = performance.now();
    vig = Math.min(1, vig + 0.35 + n / 40);
    AU.hurt();
    if (fx != null) {
      const a = Math.atan2(-(fx - P.x), -(fz - P.z));
      const rel = wrapA(a - P.yaw);
      const i = document.createElement('i');
      i.style.transform = `rotate(${-rel}rad)`;
      $('dirs').appendChild(i);
      setTimeout(() => i.remove(), 700);
    }
    if (P.hp <= 0) {
      P.hp = 0; P.down = true;
      toast(G.mode === 'solo' ? 'À terre…' : 'À terre ! ' + NAMES[1 - G.me] + ' peut te réanimer.');
    }
  }
  let vig = 0;
  function hitmark(kill) {
    const h = $('hm');
    h.classList.add('on'); h.classList.toggle('kill', !!kill);
    $('xh').classList.add('hit');
    clearTimeout(hitmark.t);
    hitmark.t = setTimeout(() => { h.classList.remove('on'); $('xh').classList.remove('hit'); }, kill ? 220 : 90);
    if (!kill) AU.hit();
  }
  function req(m) {
    if (G.mode === 'guest') net.send(m);
    else hostReq(G.me, m);
  }
  function switchWeapon(w) {
    if (!P.owned.includes(w)) return;
    P.w = w; P.reloadT = 0; P.fireCD = 0.3;
    for (const k in guns) if (k !== 'flash') guns[k].visible = k === w;
    P.swapK = 1;
  }
  function cycleWeapon() {
    const i = P.owned.indexOf(P.w);
    switchWeapon(P.owned[(i + 1) % P.owned.length]);
  }
  function startReload() {
    const w = WEAP[P.w], a = P.ammo[P.w];
    if (P.reloadT > 0 || a.mag >= w.mag || a.res <= 0) return;
    P.reloadT = w.reload; AU.reload();
  }
  const _v = new T.Vector3(), _f = new T.Vector3(), _r = new T.Vector3(), _u = new T.Vector3();
  function fire() {
    const w = WEAP[P.w], a = P.ammo[P.w], L = G.L;
    if (P.reloadT > 0 || P.fireCD > 0 || P.down) return;
    if (a.mag <= 0) { if (a.res > 0) startReload(); else { AU.click(); P.fireCD = 0.3; } return; }
    P.fireCD = 60 / w.rpm; a.mag--;
    camera.updateMatrixWorld();
    camera.getWorldDirection(_f);
    _r.set(1, 0, 0).applyQuaternion(camera.quaternion);
    _u.set(0, 1, 0).applyQuaternion(camera.quaternion);
    const o = camera.position;
    const dmgs = {};
    let anyHit = false;
    const assist = isTouch ? 0.22 : 0.05;
    const muzzle = new T.Vector3(0.22, -0.2, -0.6).applyMatrix4(camera.matrixWorld);
    for (let k = 0; k < w.pellets; k++) {
      const sp = w.spread * (P.mv ? 1.4 : 1);
      _v.copy(_f).addScaledVector(_r, (Math.random() - 0.5) * 2 * sp).addScaledVector(_u, (Math.random() - 0.5) * 2 * sp).normalize();
      const wd = E.rayWorld(L, o.x, o.y, o.z, _v.x, _v.y, _v.z, 90);
      let bt = wd, be = null, head = false;
      for (const e of enemies) {
        if (e.dead) continue;
        if (Math.abs(e.x - o.x) > 90 || Math.abs(e.z - o.z) > 90) continue;
        const th = E.raySphere(o.x, o.y, o.z, _v.x, _v.y, _v.z, e.x, 1.08 * e.s, e.z, 0.42 * e.s + assist);
        const hh = E.raySphere(o.x, o.y, o.z, _v.x, _v.y, _v.z, e.x, 1.64 * e.s, e.z, 0.2 * e.s + assist * 0.5);
        const legs = E.raySphere(o.x, o.y, o.z, _v.x, _v.y, _v.z, e.x, 0.5, e.z, 0.32 + assist * 0.5);
        if (hh > 0 && hh < bt) { bt = hh; be = e; head = true; }
        if (th > 0 && th < bt) { bt = th; be = e; head = false; }
        if (legs > 0 && legs < bt) { bt = legs; be = e; head = false; }
      }
      const hp = o.clone().addScaledVector(_v, Math.min(bt, 90));
      if (k < 3) tracer(muzzle, hp);
      if (be) {
        const fall = bt > 25 ? 0.75 : 1;
        dmgs[be.id] = (dmgs[be.id] || 0) + w.dmg * (head ? 2 : 1) * fall;
        be.model.userData.hurtT = 0.1;
        anyHit = true;
        spark(hp, 0xff3020);
      } else if (bt < 90) spark(hp);
    }
    for (const id in dmgs) req({ t: 'hit', id: +id, d: +dmgs[id].toFixed(1) });
    if (anyHit) hitmark(false);
    P.pitch = clamp(P.pitch + w.kick, -1.45, 1.45);
    P.kick = 1;
    guns.flash.visible = true; guns.flash.rotation.z = Math.random() * 3;
    setTimeout(() => (guns.flash.visible = false), 45);
    AU.shot(P.w);
    // bruit et affichage chez le partenaire
    if (G.mode === 'host') { noise(P.x, P.z, w.noise, G.me); net.send({ t: 'shot', a: [muzzle.x, muzzle.y, muzzle.z].map((v) => +v.toFixed(2)), b: [o.x + _f.x * 30, o.y + _f.y * 30, o.z + _f.z * 30].map((v) => +v.toFixed(2)), w: P.w }); }
    else if (G.mode === 'guest') net.send({ t: 'shot', a: [muzzle.x, muzzle.y, muzzle.z].map((v) => +v.toFixed(2)), b: [o.x + _f.x * 30, o.y + _f.y * 30, o.z + _f.z * 30].map((v) => +v.toFixed(2)), w: P.w, x: P.x, z: P.z, r: w.noise });
    else noise(P.x, P.z, w.noise, 0);
  }

  /* ---------------------------------------------------------------- entrées */
  const keys = {};
  const inp = { jx: 0, jy: 0, fire: false, use: false };
  let lookDX = 0, lookDY = 0;
  addEventListener('keydown', (e) => {
    if (G.state !== 'play' || isModal()) return;
    keys[e.code] = true;
    if (e.code === 'KeyE' || e.code === 'KeyF') useDown();
    if (e.code === 'KeyR') startReload();
    if (e.code === 'KeyQ' || e.code === 'KeyX') cycleWeapon();
    if (/^Digit[1-4]$/.test(e.code)) switchWeapon(WORDER[+e.code[5] - 1]);
    if (e.code === 'Escape' || e.code === 'KeyP') openPause();
  });
  addEventListener('keyup', (e) => { keys[e.code] = false; if (e.code === 'KeyE' || e.code === 'KeyF') useUp(); });
  const cv = $('cv');
  cv.addEventListener('mousedown', (e) => {
    if (G.state !== 'play' || isTouch) return;
    if (document.pointerLockElement !== cv) { try { cv.requestPointerLock(); } catch (_) {} return; }
    if (e.button === 0) inp.fire = true;
  });
  addEventListener('mouseup', (e) => { if (e.button === 0) inp.fire = false; });
  addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === cv && G.state === 'play') { lookDX += e.movementX * 0.0022; lookDY += e.movementY * 0.0022; }
  });
  addEventListener('wheel', () => { if (G.state === 'play' && document.pointerLockElement === cv) cycleWeapon(); });
  // tactile
  const touch = $('touch'), joy = $('joy');
  let joyId = null, lookId = null, jbx = 0, jby = 0, lx = 0, ly = 0;
  touch.addEventListener('pointerdown', (e) => {
    AU.init();
    if (e.clientX < innerWidth * 0.42 && joyId === null) {
      joyId = e.pointerId; jbx = e.clientX; jby = e.clientY;
      joy.style.display = 'block'; joy.style.left = jbx + 'px'; joy.style.top = jby + 'px';
      joy.firstChild.style.transform = '';
    } else if (lookId === null) { lookId = e.pointerId; lx = e.clientX; ly = e.clientY; }
    try { touch.setPointerCapture(e.pointerId); } catch (_) {}
  });
  touch.addEventListener('pointermove', (e) => {
    if (e.pointerId === joyId) {
      let dx = e.clientX - jbx, dy = e.clientY - jby;
      const d = Math.hypot(dx, dy), mx = 55;
      if (d > mx) { dx *= mx / d; dy *= mx / d; }
      inp.jx = dx / mx; inp.jy = dy / mx;
      joy.firstChild.style.transform = `translate(${dx}px,${dy}px)`;
    } else if (e.pointerId === lookId) {
      lookDX += (e.clientX - lx) * 0.0058; lookDY += (e.clientY - ly) * 0.0058;
      lx = e.clientX; ly = e.clientY;
    }
  });
  const tEnd = (e) => {
    if (e.pointerId === joyId) { joyId = null; inp.jx = inp.jy = 0; joy.style.display = 'none'; }
    if (e.pointerId === lookId) lookId = null;
  };
  touch.addEventListener('pointerup', tEnd);
  touch.addEventListener('pointercancel', tEnd);
  // bouton de tir : on peut aussi viser en glissant le doigt dessus
  const bFire = $('bFire');
  let fireId = null, fx0 = 0, fy0 = 0;
  bFire.addEventListener('pointerdown', (e) => { AU.init(); fireId = e.pointerId; fx0 = e.clientX; fy0 = e.clientY; inp.fire = true; try { bFire.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault(); });
  bFire.addEventListener('pointermove', (e) => { if (e.pointerId !== fireId) return; lookDX += (e.clientX - fx0) * 0.0058; lookDY += (e.clientY - fy0) * 0.0058; fx0 = e.clientX; fy0 = e.clientY; });
  const fUp = (e) => { if (e.pointerId === fireId) { fireId = null; inp.fire = false; } };
  bFire.addEventListener('pointerup', fUp); bFire.addEventListener('pointercancel', fUp);
  const bUse = $('bUse');
  bUse.addEventListener('pointerdown', (e) => { e.preventDefault(); AU.init(); useDown(); });
  bUse.addEventListener('pointerup', () => useUp()); bUse.addEventListener('pointercancel', () => useUp());
  $('bReload').addEventListener('pointerdown', (e) => { e.preventDefault(); startReload(); });
  $('bSwap').addEventListener('pointerdown', (e) => { e.preventDefault(); cycleWeapon(); });
  $('bMenu').addEventListener('click', () => openPause());
  const isModal = () => document.querySelector('.modal.on') !== null;

  /* ---------------------------------------------------------------- interactions */
  let target = null, holding = null, reviveT = 0;
  function interInfo(e) {
    const W = G.W;
    if (e.gone || !e.shown) return null;
    switch (e.t) {
      case 'door':
        if (e.open) return null;
        if (e.hack) return { label: (e.label || 'Crocheter') + ' (maintenir)', mode: 'hold', r: 2.6 };
        if (e.sig) return e.kind === 'vault' || e.kind === 'gate' ? null : { label: e.label ? e.label + ' : verrouillé' : 'Verrouillé', mode: 'tap', r: 2.4 };
        if (e.need) return { label: (e.label || 'Ouvrir') + ((W.inv[e.need] || 0) >= (e.n || 1) ? '' : ' (verrouillé)'), mode: 'tap', r: 2.6 };
        return { label: e.label || 'Ouvrir', mode: 'tap', r: 2.4 };
      case 'switch': if (e.on) return null; return { label: e.label || 'Actionner', mode: 'tap', r: 2.6 };
      case 'term': if (e.on || (e.auto && e.started)) return null; return { label: (e.label || 'Pirater') + ' (maintenir)', mode: 'hold', r: 2.6 };
      case 'keypad': if (sigVal(e.sig)) return null; return { label: e.label || 'Entrer le code', mode: 'keypad', r: 3.0 };
      case 'clue': return { label: e.model === 'painting' ? 'Examiner le tableau' : e.model === 'pc' ? "Lire l'écran" : 'Lire la note', mode: 'clue', r: 2.6 };
      case 'item': return { label: 'Prendre : ' + e.name, mode: 'tap', r: 2.0 };
      case 'egg': return { label: e.container ? e.label || 'Examiner' : 'Prendre le canard doré', mode: 'tap', r: e.container ? 2.6 : 2.0 };
      case 'fake': return { label: 'Examiner le mur', mode: 'tap', r: 2.2, facing: 0.75 };
    }
    return null;
  }
  function findTarget() {
    const L = G.L;
    if (P.down) return null;
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
    if (R.seen && R.down && Math.hypot(R.x - P.x, R.z - P.z) < 2.4) return { revive: true, label: 'Réanimer ' + NAMES[R.idx] + ' (maintenir)', mode: 'revive' };
    let best = null, bs = 1e9;
    for (const e of L.ents) {
      if (!e) continue;
      const dx = e.x - P.x, dz = e.z - P.z;
      if (Math.abs(dx) > 3.2 || Math.abs(dz) > 3.2) continue;
      const info = interInfo(e);
      if (!info) continue;
      const d = Math.hypot(dx, dz);
      if (d > info.r) continue;
      const dot = (dx * fx + dz * fz) / (d || 1);
      if (d > 1.4 && dot < (info.facing || 0.35)) continue;
      const s = d - dot * 0.9;
      if (s < bs) { bs = s; best = Object.assign({ e }, info); }
    }
    return best;
  }
  function useDown() {
    AU.init();
    const t = target;
    if (!t) return;
    if (t.mode === 'revive') { holding = t; reviveT = 0; return; }
    const e = t.e;
    if (t.mode === 'tap') req({ t: 'use', id: e.id });
    else if (t.mode === 'hold') { holding = t; req({ t: 'hold', id: e.id, on: true }); }
    else if (t.mode === 'keypad') openKeypad(e);
    else if (t.mode === 'clue') openNote(e);
  }
  function useUp() {
    if (holding && holding.e) req({ t: 'hold', id: holding.e.id, on: false });
    holding = null; reviveT = 0;
  }

  /* ---------------------------------------------------------------- mise à jour du joueur */
  function playerUpdate(dt) {
    const L = G.L, W = G.W;
    // regard
    const sens = prog.sens || 1;
    P.yaw -= lookDX * sens; P.pitch -= lookDY * sens;
    lookDX = lookDY = 0;
    P.pitch = clamp(P.pitch, -1.45, 1.45);
    // déplacement
    let f = 0, s = 0;
    if (keys.KeyW || keys.ArrowUp) f += 1;
    if (keys.KeyS || keys.ArrowDown) f -= 1;
    if (keys.KeyA || keys.ArrowLeft) s -= 1;
    if (keys.KeyD || keys.ArrowRight) s += 1;
    f -= inp.jy; s += inp.jx;
    const mag = Math.min(1, Math.hypot(f, s));
    const run = keys.ShiftLeft || keys.ShiftRight || Math.hypot(inp.jx, inp.jy) > 0.92;
    const spd = P.down ? 0 : run ? 6.4 : 4.4;
    let mx = 0, mz = 0;
    if (mag > 0.05) {
      const k = (mag / Math.hypot(f, s)) * spd;
      mx = (-Math.sin(P.yaw) * f + Math.cos(P.yaw) * s) * k;
      mz = (-Math.cos(P.yaw) * f - Math.sin(P.yaw) * s) * k;
    }
    const acc = Math.min(1, dt * 12);
    P.vx += (mx - P.vx) * acc; P.vz += (mz - P.vz) * acc;
    P.x += P.vx * dt; P.z += P.vz * dt;
    E.collide(L, P, 0.33);
    const sp = Math.hypot(P.vx, P.vz);
    P.mv = sp > 1;
    P.bob += dt * sp * 1.9;
    if (P.inv > 0) P.inv -= dt;
    // santé : régénération après 6 s sans dégât
    if (!P.down && P.hp < 100 && performance.now() - (P.lastDmgReal || 0) > 6000) P.hp = Math.min(100, P.hp + dt * 7);
    // caméra
    camera.position.set(P.x, P.down ? 0.45 : 1.6 + Math.sin(P.bob) * 0.05, P.z);
    camera.rotation.set(P.pitch, P.yaw, P.down ? 0.4 : 0);
    // arme
    P.fireCD -= dt;
    if (P.reloadT > 0) {
      P.reloadT -= dt;
      if (P.reloadT <= 0) { const w = WEAP[P.w], a = P.ammo[P.w]; const take = Math.min(w.mag - a.mag, a.res); a.mag += take; if (a.res !== Infinity) a.res -= take; }
    }
    if (inp.fire && !isModal()) fire();
    P.kick = Math.max(0, P.kick - dt * 8);
    P.swapK = Math.max(0, (P.swapK || 0) - dt * 4);
    const reloadDip = P.reloadT > 0 ? Math.sin((1 - P.reloadT / WEAP[P.w].reload) * Math.PI) * 0.25 : 0;
    vGun.scale.setScalar(0.72);
    vGun.position.set(0.17 + Math.cos(P.bob * 0.5) * 0.012, -0.16 + Math.abs(Math.sin(P.bob * 0.5)) * 0.012 - reloadDip - P.swapK * 0.3, -0.42 + P.kick * 0.05);
    vGun.rotation.set(P.kick * 0.15 + reloadDip * 1.5, 0.06, 0);
    vGun.visible = !P.down;
    // ramassage automatique
    for (const e of L.ents) {
      if (!e || e.gone || (e.t !== 'cash' && e.t !== 'med' && e.t !== 'ammo')) continue;
      if (Math.abs(e.x - P.x) > 1.3 || Math.abs(e.z - P.z) > 1.3) continue;
      if (e.t === 'med' && P.hp >= 100) continue;
      if (performance.now() - (P.used[e.id] || 0) < 1500) continue;
      P.used[e.id] = performance.now();
      req({ t: 'use', id: e.id });
    }
    // interaction
    target = findTarget();
    if (holding) {
      if (!target || (holding.e ? target.e !== holding.e : !target.revive)) useUp();
      else if (holding.revive) {
        reviveT += dt;
        if (reviveT >= 2.5) { req({ t: 'revive', to: R.idx }); holding = null; reviveT = 0; }
      }
    }
    // envoi de la position
    P.sendT -= dt;
    if (P.sendT <= 0 && G.mode !== 'solo') {
      P.sendT = 0.066;
      net.send({ t: 'p', x: +P.x.toFixed(2), z: +P.z.toFixed(2), y: +P.yaw.toFixed(3), pi: +P.pitch.toFixed(2), hp: Math.round(P.hp), dn: P.down ? 1 : 0, w: P.w, mv: P.mv ? 1 : 0 });
    }
  }

  /* ---------------------------------------------------------------- monde vivant (visuel commun) */
  let lightT = 0;
  function worldUpdate(dt) {
    const L = G.L, W = G.W;
    const t = performance.now() / 1000;
    // lampes les plus proches
    lightT -= dt;
    if (lightT <= 0) {
      lightT = 0.35;
      const n = prog.quality === 0 ? 3 : NL;
      const ls = L.lamps.map((l) => [l, (l.x - P.x) ** 2 + (l.z - P.z) ** 2]).sort((a, b) => a[1] - b[1]);
      lights.forEach((li, i) => {
        const l = i < n && ls[i] ? ls[i][0] : null;
        if (l) { li.position.set(l.x, l.y - 0.3, l.z); li.intensity = l.out ? 40 : 26; li.distance = l.out ? 22 : 15; }
        else li.intensity = 0;
      });
    }
    // portes, objets flottants, caméras
    for (const e of L.ents) {
      if (!e) continue;
      if (e.t === 'door') {
        const k = e.open ? 1 : 0;
        e.openK += clamp(k - e.openK, -dt * 2.5, dt * 2.5);
        const off = e.openK * CELL * 0.92 * e.slide;
        if (e.axisX) e.panel.position.x = off; else e.panel.position.z = off;
      } else if (e.float && !e.gone) { e.float.rotation.y += dt * 1.6; e.float.position.y = (e.t === 'item' || e.t === 'egg' ? 1.0 : 0.35) + Math.sin(t * 2 + e.id) * 0.08; }
      else if (e.t === 'cam') { if (G.mode === 'guest') e.yaw = e.baseYaw + Math.sin(t * 0.45 + e.id) * 0.75; e.head.rotation.y = e.yaw; }
      else if (e.t === 'zone') e.mesh.visible = goalLetters().includes(e.ch);
    }
    for (const e of L.lasers) if (e.active) e.beams.children.forEach((b, i) => (b.material.opacity = 0.6 + Math.sin(t * 20 + i) * 0.25));
    for (const f of L.anim) f(dt);
    // ennemis (animation + interpolation chez l'invité)
    for (const e of enemies) {
      if (G.mode === 'guest' && !e.dead) {
        const k = Math.min(1, dt * 10);
        e.x += (e.tx - e.x) * k; e.z += (e.tz - e.z) * k;
        e.yaw += wrapA(e.tyaw - e.yaw) * k;
      }
      if (e.dead) e.deadT += dt;
      e.model.position.set(e.x, 0, e.z);
      e.model.rotation.y = e.yaw;
      E.animHuman(e.model, dt, e.moving, e.dead, e.deadT);
      if (e.dead && e.deadT > 12) e.model.visible = false;
    }
    // partenaire
    if (R && R.seen) {
      const k = Math.min(1, dt * 12);
      R.x += (R.tx - R.x) * k; R.z += (R.tz - R.z) * k;
      R.yaw += wrapA(R.tyaw - R.yaw) * k;
      R.model.position.set(R.x, 0, R.z);
      R.model.rotation.y = R.yaw;
      if (R.down) R.deadT += dt; else R.deadT = 0, (R.model.rotation.x = 0), (R.model.position.y = 0);
      E.animHuman(R.model, dt, R.mv, R.down, R.deadT);
      R.model.visible = G.mode !== 'solo' && net.connected;
    }
    // effets
    for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t -= dt; if (f.t <= 0) { scene.remove(f.o); if (f.g) f.g.dispose(); fx.splice(i, 1); } }
    if (sky) sky.position.set(P.x, 0, P.z);
    if (rain) {
      rain.position.set(P.x, 0, P.z);
      const a = rain.geometry.attributes.position;
      for (let i = 0; i < a.count; i += 2) { let y = a.getY(i) - dt * 16; if (y < 0) y += 14; a.setY(i, y); a.setY(i + 1, y + 0.5); }
      a.needsUpdate = true;
      if (Math.random() < dt * 0.05) { flashT = 0.18; setTimeout(() => AU.thunder(), 600); }
    }
    if (flashT > 0) { flashT -= dt; hemi.intensity = L.th.hemi[2] * (flashT > 0 ? 3 : 1); } else hemi.intensity = L.th.hemi[2];
    if (radioT > 0) { radioT -= dt; if (radioT <= 0) nextRadio(); }
  }

  /* ---------------------------------------------------------------- HUD */
  const mini = $('mini'), mctx = mini.getContext('2d');
  let miniBg = null;
  function buildMini(L) {
    const c = document.createElement('canvas'), s = 6;
    c.width = L.W * s; c.height = L.H * s;
    const x = c.getContext('2d');
    for (let z = 0; z < L.H; z++) for (let i = 0; i < L.W; i++) {
      const h = L.solid[z * L.W + i], ch = L.ch(i, z);
      x.fillStyle = h >= 99 ? 'rgba(200,210,230,.85)' : ch === '~' ? 'rgba(40,90,160,.8)' : h > 0 ? 'rgba(120,130,150,.6)' : 'rgba(20,24,36,.55)';
      x.fillRect(i * s, z * s, s, s);
    }
    miniBg = c;
  }
  function goalLetters() { const st = G.L.M.stages[G.W.stage]; return (st && st.goal) || ''; }
  function goalPoint() {
    const L = G.L, g = goalLetters();
    let best = null, bd = 1e9;
    for (const ch of g) for (const e of L.byLetter[ch] || []) {
      if (e.gone || !e.shown) continue;
      if ((e.t === 'switch' || e.t === 'term') && e.on) continue;
      if (e.t === 'door' && e.open) continue;
      if (e.t === 'keypad' && sigVal(e.sig)) continue;
      const d = Math.hypot(e.x - P.x, e.z - P.z);
      if (d < bd) { bd = d; best = e; }
    }
    // objets lâchés par un garde (carte, clé)
    for (const e of L.ents) if (e && e.dyn && e.t === 'item' && !e.gone) { const d = Math.hypot(e.x - P.x, e.z - P.z); if (d < bd) { bd = d; best = e; } }
    return best;
  }
  function updateObjective(flash) {
    const W = G.W, st = G.L.M.stages[W.stage];
    if (!st) return;
    $('objT').textContent = st.text;
    $('obj').querySelector('small').textContent = `OBJECTIF ${W.stage + 1}/${G.L.M.stages.length}`;
    if (flash) { AU.beep(true); $('obj').animate([{ background: 'rgba(255,201,40,.6)' }, { background: 'rgba(10,12,22,.78)' }], { duration: 900 }); }
    const inv = Object.entries(W.inv).filter(([, n]) => n > 0).map(([k, n]) => `<span>${esc({ kit: 'Matériel', keycard: "Carte d'accès", ledger1: 'Grand Livre 1', ledger2: 'Grand Livre 2', chip: 'Jeton VIP', diamond: "Œil d'Azur", shotgun: 'Fusil à pompe', rifle: "Fusil d'assaut", baronKey: 'Clé du Baron' }[k] || k)}${n > 1 ? ' ×' + n : ''}</span>`);
    $('inv').innerHTML = inv.join('');
  }
  let hudT = 0;
  const _p = new T.Vector3();
  function hudUpdate(dt) {
    const W = G.W, L = G.L;
    // marqueur d'objectif
    const g = goalPoint();
    const mk = $('mark');
    if (g) {
      _p.set(g.x, 1.6, g.z).project(camera);
      let x = _p.x, y = _p.y;
      if (_p.z > 1) { x = -x; y = -y; }
      const out = _p.z > 1 || Math.abs(x) > 0.92 || Math.abs(y) > 0.85;
      if (out) { const m = Math.max(Math.abs(x) / 0.92, Math.abs(y) / 0.85); x /= m; y /= m; }
      mk.style.display = 'block';
      mk.style.left = ((x + 1) / 2) * innerWidth + 'px';
      mk.style.top = ((1 - y) / 2) * innerHeight + 'px';
      $('markD').textContent = Math.round(Math.hypot(g.x - P.x, g.z - P.z)) + ' m';
    } else mk.style.display = 'none';
    // mini-carte
    const s = 6, view = 30;
    mctx.clearRect(0, 0, 256, 256);
    mctx.save();
    mctx.beginPath(); mctx.arc(128, 128, 126, 0, 7); mctx.clip();
    const px = (P.x / CELL) * s, pz = (P.z / CELL) * s;
    mctx.drawImage(miniBg, px - view * s / 2, pz - view * s / 2, view * s, view * s, 0, 0, 256, 256);
    const k = 256 / (view * s);
    const toM = (wx, wz) => [128 + ((wx / CELL) * s - px) * k, 128 + ((wz / CELL) * s - pz) * k];
    if (g) { const [gx, gy] = toM(g.x, g.z); mctx.fillStyle = '#ffc928'; mctx.beginPath(); mctx.arc(clamp(gx, 8, 248), clamp(gy, 8, 248), 7, 0, 7); mctx.fill(); }
    for (const e of enemies) if (!e.dead && e.st === 'combat' && Math.hypot(e.x - P.x, e.z - P.z) < 30) { const [ex, ey] = toM(e.x, e.z); mctx.fillStyle = '#ff3b30'; mctx.fillRect(ex - 4, ey - 4, 8, 8); }
    if (R.seen && G.mode !== 'solo') { const [rx, ry] = toM(R.x, R.z); mctx.fillStyle = R.idx ? '#5aa0ff' : '#ff5a4a'; mctx.beginPath(); mctx.arc(clamp(rx, 8, 248), clamp(ry, 8, 248), 7, 0, 7); mctx.fill(); }
    mctx.translate(128, 128); mctx.rotate(-P.yaw);
    mctx.fillStyle = '#fff'; mctx.beginPath(); mctx.moveTo(0, -12); mctx.lineTo(8, 9); mctx.lineTo(-8, 9); mctx.closePath(); mctx.fill();
    mctx.restore();
    // bouton utiliser / invite
    const lab = target ? target.label : '';
    const bu = $('bUse');
    if (bu.textContent !== (lab || 'UTILISER')) bu.textContent = lab || 'UTILISER';
    bu.classList.toggle('on', !!target);
    const pr = $('prompt');
    pr.style.display = lab && !isTouch ? 'block' : 'none';
    if (lab) pr.textContent = '[E] ' + lab;
    // progression d'un maintien
    let hp = -1;
    if (holding && holding.e) hp = holding.e.p;
    else if (holding && holding.revive) hp = reviveT / 2.5;
    $('hold').style.display = hp >= 0 ? 'block' : 'none';
    if (hp >= 0) $('holdC').setAttribute('stroke-dashoffset', String(201 * (1 - clamp(hp, 0, 1))));
    vig = Math.max(0, vig - dt * 0.8);
    $('vig').style.opacity = String(Math.max(vig, P.hp < 35 ? 0.35 + Math.sin(performance.now() / 200) * 0.1 : 0));
    $('down').style.display = P.down ? 'flex' : 'none';
    hudT -= dt;
    if (hudT > 0) return;
    hudT = 0.1;
    $('meHp').style.width = P.hp + '%';
    $('meHp').style.background = P.hp < 35 ? '#ff4a3a' : '';
    $('meArB').style.display = P.armor > 0 ? 'block' : 'none';
    $('meAr').style.width = P.armor * 2 + '%';
    const a = P.ammo[P.w];
    $('ammoN').textContent = P.reloadT > 0 ? '…' : a.mag + ' / ' + (a.res === Infinity ? '∞' : a.res);
    $('ammoW').textContent = WEAP[P.w].name;
    $('cash').textContent = W.cash ? W.cash.toLocaleString('fr-FR') + ' €' : '';
    $('alarm').style.display = W.alarm ? 'block' : 'none';
    // partenaire
    if (G.mode !== 'solo') {
      const ok = net.connected && R.seen;
      $('mateHp').style.width = (ok ? R.hp : 0) + '%';
      $('mateS').textContent = !ok ? 'hors ligne' : R.down ? 'À TERRE !' : Math.round(Math.hypot(R.x - P.x, R.z - P.z)) + ' m';
      $('mateS').style.color = !ok || R.down ? '#ff6a5e' : '';
    }
    // boss
    let bf = null;
    if (G.mode === 'guest') bf = G.bossF;
    else { const b = enemies.find((e) => e.kind === 'B' && !e.dead); if (b) bf = b.hp / b.max; }
    $('boss').style.display = bf != null && bf > 0 && W.stage >= 3 ? 'block' : 'none';
    if (bf != null) $('bossHp').style.width = bf * 100 + '%';
  }

  /* ---------------------------------------------------------------- fenêtres */
  let kpE = null;
  function openKeypad(e) {
    kpE = e; $('kpD').textContent = '';
    $('keypad').classList.add('on');
    inp.fire = false;
    if (document.pointerLockElement) document.exitPointerLock();
  }
  (function () {
    const g = $('kpG');
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'C'].forEach((k) => {
      const b = document.createElement('button'); b.textContent = k;
      b.onclick = () => { const d = $('kpD'); AU.click(); if (k === '⌫') d.textContent = d.textContent.slice(0, -1); else if (k === 'C') d.textContent = ''; else if (d.textContent.length < 6) d.textContent += k; };
      g.appendChild(b);
    });
    $('kpOk').onclick = () => { if (kpE) req({ t: 'code', id: kpE.id, v: $('kpD').textContent }); $('keypad').classList.remove('on'); };
    $('kpX').onclick = () => $('keypad').classList.remove('on');
  })();
  function openNote(e) {
    const W = G.W;
    let txt = e.text.replace(/\{(\w+?)(\d)?\}/g, (m, k, i) => { const v = String(W.codes[k] || '????'); return i != null ? v[+i] : v; });
    $('nT').textContent = e.title || 'Note';
    $('nX').textContent = txt;
    $('note').classList.add('on');
    inp.fire = false;
    if (document.pointerLockElement) document.exitPointerLock();
  }
  $('nOk').onclick = () => $('note').classList.remove('on');
  function openPause() {
    if (G.state !== 'play') return;
    $('sens').value = prog.sens; $('qual').value = prog.quality; $('mus').value = prog.music;
    $('pInfo').textContent = G.mode === 'solo' ? 'Partie solo (le jeu est en pause).' : 'Partie à deux — le jeu continue pendant la pause. Code : ' + net.code;
    $('pQuit').textContent = G.mode === 'guest' ? 'Quitter la partie' : 'Abandonner la mission';
    $('pause').classList.add('on');
    inp.fire = false;
    if (G.mode === 'solo') G.paused = true;
    if (document.pointerLockElement) document.exitPointerLock();
  }
  $('pResume').onclick = () => { $('pause').classList.remove('on'); G.paused = false; };
  $('sens').oninput = (e) => { prog.sens = +e.target.value; saveProg(); };
  $('qual').onchange = (e) => { prog.quality = +e.target.value; G.dynRes = 1; saveProg(); resize(); };
  $('mus').onchange = (e) => { prog.music = +e.target.value; AU.setMusic(prog.music); saveProg(); };
  $('pQuit').onclick = () => {
    $('pause').classList.remove('on'); G.paused = false;
    if (G.mode === 'guest') { net.close(); toTitle(); return; }
    leavePlay();
    if (G.mode === 'host') net.send({ t: 'toLobby' });
    showLobby();
  };

  /* ---------------------------------------------------------------- monde complet (rejoindre en cours) */
  function worldSnap() {
    const W = G.W, L = G.L;
    return {
      stage: W.stage, S: W.S, inv: W.inv, cash: W.cash, alarm: W.alarm, alarmLock: W.alarmLock, dyn: W.dyn, hx: +P.x.toFixed(2), hz: +P.z.toFixed(2),
      ents: L.ents.slice(0, L.ents.length).map((e) => (e ? [e.open ? 1 : 0, e.gone ? 1 : 0, e.on ? 1 : 0, +(e.p || 0).toFixed(2), e.cnt || 0, e.started ? 1 : 0] : null)),
      en: enemies.map((e) => [e.id, e.kind, +e.x.toFixed(2), +e.z.toFixed(2), e.dead ? 1 : 0, e.tag, Math.round(e.max)]),
    };
  }
  function applyWorld(w) {
    const W = G.W, L = G.L;
    W.stage = w.stage; W.S = w.S; W.inv = w.inv; W.cash = w.cash; W.alarm = w.alarm; W.alarmLock = w.alarmLock;
    for (const d of w.dyn || []) makeDrop(d);
    w.ents.forEach((s, i) => {
      const e = L.ents[i]; if (!s || !e) return;
      if (s[0]) setDoorLocal(e, true);
      if (s[1]) { e.gone = true; if (!e.container) e.mesh.visible = false; if (e.t === 'fake') L.solid[e.cz * L.W + e.cx] = 0; }
      e.on = !!s[2]; e.p = s[3]; e.cnt = s[4]; e.started = !!s[5];
    });
    for (const e of enemies) L.group.remove(e.model);
    enemies = []; byId.clear();
    for (const [id, kind, x, z, dead, tag, max] of w.en) { const e = addEnemy(id, kind, x, z, tag, null, max); if (dead) { e.dead = true; e.deadT = 20; e.model.visible = false; } }
    AU.siren(W.alarm);
    if (w.hx != null) { P.x = w.hx + 0.8; P.z = w.hz; E.collide(L, P, 0.33); }
  }

  /* ================================================================ réseau : messages */
  net.onmsg = (m) => {
    if (G.mode === 'host') return onHostMsg(m);
    onGuestMsg(m);
  };
  function onHostMsg(m) {
    switch (m.t) {
      case 'hello':
        mergeProg(m.prog);
        $('p1s').textContent = 'Connecté'; $('p1s').classList.add('ok');
        if (G.state === 'play' && G.W && !G.W.ended) {
          net.send({ t: 'start', mi: G.mi, codes: G.W.codes, flags: G.W.flags, weapons: P.owned, n: G.W.n, world: worldSnap() });
          toast(NAMES[1] + ' a rejoint la partie !');
        } else { sendLobby(); if (G.state === 'brief') net.send({ t: 'brief', mi: G.sel, r: G.ready }); }
        break;
      case 'ready': G.ready[1] = true; updRdy(); net.send({ t: 'rdy', r: G.ready }); maybeStart(); break;
      case 'p': gotPlayer(m); break;
      case 'shot': remoteShot(m); if (G.state === 'play') noise(m.x, m.z, m.r, 1); break;
      default: if (G.state === 'play') hostReq(1, m);
    }
  }
  function onGuestMsg(m) {
    switch (m.t) {
      case 'full': toast('Cette partie est déjà complète.'); net.close(); toTitle(); break;
      case 'lobby': mergeProg(m.prog); G.hostProg = m.prog; G.sel = m.sel; if (G.state !== 'play') showLobby(); break;
      case 'brief': G.sel = m.mi; G.ready = m.r || [false, false]; showBrief(m.mi); break;
      case 'rdy': G.ready = m.r; updRdy(); break;
      case 'start': startMission(m.mi, { codes: m.codes, flags: m.flags, weapons: m.weapons, n: m.n, world: m.world }); break;
      case 'toLobby': leavePlay(); showLobby(); toast("L'hôte a quitté la mission."); break;
      case 'ev': applyEv(m); break;
      case 'snap': gotSnap(m); break;
      case 'p': gotPlayer(m); break;
      case 'shot': remoteShot(m); break;
    }
  }
  function gotPlayer(m) {
    if (!R) return;
    if (!R.seen) { R.x = m.x; R.z = m.z; }
    R.seen = true;
    R.tx = m.x; R.tz = m.z; R.tyaw = m.y; R.pitch = m.pi; R.hp = m.hp; R.down = !!m.dn; R.mv = !!m.mv; R.w = m.w;
  }
  function gotSnap(m) {
    if (G.state !== 'play') return;
    G.bossF = m.b;
    const seen = new Set();
    for (const [id, x, z, yaw, mv, shots] of m.e) {
      const e = byId.get(id);
      if (!e) continue;
      seen.add(id);
      e.tx = x; e.tz = z; e.tyaw = yaw; e.moving = !!mv;
      if (shots > e.shots) { if (e.shots > 0 || shots - e.shots < 3) enemyShotFx(e, null); e.shots = shots; }
    }
  }
  function remoteShot(m) {
    if (G.state !== 'play') return;
    tracer(new T.Vector3(...m.a), new T.Vector3(...m.b));
    if (R) R.model.userData.flashT = 0.06;
    const d = Math.hypot(m.a[0] - P.x, m.a[2] - P.z);
    if (m.w === 'pistol') AU.noise(0.08, 2600, 1.2, 0.2 / (1 + d * 0.1)); else AU.eshot(d * 0.7);
  }
  net.onstatus = (s) => {
    if (s === 'open') {
      if (G.mode === 'guest') net.send({ t: 'hello', prog });
      return;
    }
    if (s === 'close') {
      if (G.mode === 'host') {
        $('p1s').textContent = 'Déconnecté — même code pour revenir'; $('p1s').classList.remove('ok');
        G.ready[1] = false;
        if (G.state === 'play') { toast(NAMES[1] + ' a perdu la connexion. Il peut revenir avec le code ' + net.code + '.'); if (R) R.seen = false; if (G.W) for (const k in G.W.holders) G.W.holders[k].delete(1); }
      } else if (G.mode === 'guest') {
        $('lostT').textContent = "La connexion avec l'hôte (" + NAMES[0] + ') a été coupée.';
        $('lost').classList.add('on');
      }
    }
  };
  $('lostR').onclick = async () => {
    $('lost').classList.remove('on');
    const code = net.code;
    $('load').style.display = 'flex';
    try { await net.join(code); $('load').style.display = 'none'; }
    catch (e) { $('load').style.display = 'none'; leavePlay(); toTitle(); $('terr').textContent = DJ.netError(e); }
  };
  $('lostM').onclick = () => { $('lost').classList.remove('on'); net.close(); leavePlay(); toTitle(); };

  /* ================================================================ menus */
  function toTitle() {
    leavePlay();
    G.mode = null; G.state = 'title';
    scr('title');
  }
  function leavePlay() {
    if (G.state === 'play') { clearLevel(); G.L = null; G.W = null; }
    $('hud').classList.remove('on');
    document.body.classList.remove('playing');
    AU.musicOff(); AU.siren(false);
    if (document.pointerLockElement) document.exitPointerLock();
    G.state = 'menu';
    holding = null; target = null; inp.fire = false;
  }
  function sendLobby() { if (G.mode === 'host') net.send({ t: 'lobby', prog: { unlocked: prog.unlocked, ducks: prog.ducks, flags: prog.flags, weapons: prog.weapons }, sel: G.sel }); }
  function showLobby() {
    G.state = 'lobby';
    G.ready = [false, false];
    scr('lobby');
    const host = G.mode !== 'guest';
    $('lCode').textContent = G.mode === 'solo' ? 'SOLO' : net.code || '····';
    $('lInfo').textContent = G.mode === 'solo' ? 'Partie en solo' : host ? 'Donne ce code à ton partenaire' : 'Connecté à la partie';
    $('p0s').textContent = 'Connecté'; $('p0s').classList.add('ok');
    if (G.mode === 'solo') { $('p1s').textContent = 'Absent (solo)'; $('p1s').classList.remove('ok'); }
    else if (G.mode === 'guest') { $('p1s').textContent = 'Connecté (toi)'; $('p1s').classList.add('ok'); }
    else { $('p1s').textContent = net.connected ? 'Connecté' : 'En attente…'; $('p1s').classList.toggle('ok', net.connected); }
    const pr = G.mode === 'guest' && G.hostProg ? G.hostProg : prog;
    const nd = (pr.ducks || []).filter(Boolean).length;
    $('lDucks').textContent = nd ? '🦆 ' + nd + '/6 canards dorés' : '';
    const ml = $('mlist');
    ml.innerHTML = DJ.MISSIONS.map((m, i) => {
      const lock = i + 1 > pr.unlocked;
      return `<button class="mc${lock ? ' lock' : ''}${i === G.sel ? ' sel' : ''}" data-i="${i}" ${lock || !host ? 'tabindex="-1"' : ''}><img src="${m.img}" alt=""><span class="duck">${pr.ducks && pr.ducks[i] ? '🦆 trouvé' : lock ? '🔒' : '🦆 ?'}</span><span class="lbl"><small>Mission ${i + 1}</small><strong>${esc(m.name)}</strong></span></button>`;
    }).join('');
    ml.querySelectorAll('.mc').forEach((b) => (b.onclick = () => {
      if (!host) return;
      const i = +b.dataset.i;
      if (i + 1 > prog.unlocked) { $('lHint').textContent = 'Terminez les missions précédentes pour débloquer celle-ci.'; return; }
      G.sel = i; showLobby(); sendLobby();
    }));
    $('bGo').style.display = host ? '' : 'none';
    $('lHint').textContent = host ? (G.mode === 'host' && !net.connected ? 'Tu peux attendre ton partenaire, ou lancer seul et il te rejoindra en cours de route.' : '') : "L'hôte (" + NAMES[0] + ') choisit la mission.';
  }
  function showBrief(mi) {
    G.state = 'brief';
    const M = DJ.MISSIONS[mi];
    scr('brief');
    $('bNum').textContent = 'Mission ' + (mi + 1) + ' / ' + DJ.MISSIONS.length;
    $('bTitle').textContent = M.name;
    $('bImg').src = M.img;
    $('bText').innerHTML = M.brief.map((p) => `<p>${esc(p)}</p>`).join('') + `<p class="st">Tu joues <b style="color:${G.me ? '#7ab8ff' : '#ff7a6a'}">${NAMES[G.me]}</b>. ${G.mode === 'solo' ? 'En solo, les mécanismes à deux te laissent plus de temps.' : 'Parlez-vous : chacun voit des indices que l\'autre ne voit pas.'}</p>`;
    $('bReady').disabled = false;
    $('bBack').style.display = G.mode === 'guest' ? 'none' : '';
    updRdy();
  }
  function updRdy() {
    if (G.mode === 'solo') { $('bRdy').textContent = ''; return; }
    $('bRdy').textContent = `${NAMES[0]} : ${G.ready[0] ? 'prêt' : '…'} · ${NAMES[1]} : ${G.ready[1] ? 'prêt' : net.connected ? '…' : 'absent'}`;
  }
  function maybeStart() {
    if (G.mode === 'guest' || G.state !== 'brief') return;
    if (!G.ready[0]) return;
    if (G.mode === 'host' && net.connected && !G.ready[1]) return;
    const M = DJ.MISSIONS[G.sel];
    const codes = {};
    for (const k in M.codes || {}) { let s = ''; for (let i = 0; i < M.codes[k]; i++) s += Math.floor(Math.random() * 10); codes[k] = s; }
    const n = G.mode === 'host' && net.connected ? 2 : 1;
    const o = { codes, flags: Object.assign({}, prog.flags), weapons: prog.weapons.slice().sort((a, b) => WORDER.indexOf(a) - WORDER.indexOf(b)), n };
    if (G.mode === 'host') net.send(Object.assign({ t: 'start', mi: G.sel }, o));
    startMission(G.sel, o);
  }
  function endMission(m) {
    const W = G.W, M = DJ.MISSIONS[m.mi];
    if (!W) return;
    W.ended = true;
    prog.unlocked = Math.max(prog.unlocked, Math.min(DJ.MISSIONS.length, m.mi + 2));
    const best = prog.best[M.id];
    if (!best || m.time < best.time) prog.best[M.id] = { time: m.time, cash: m.cash };
    saveProg();
    setTimeout(() => {
      leavePlay();
      G.state = 'end';
      scr('end');
      const last = m.mi === DJ.MISSIONS.length - 1;
      $('eNum').textContent = 'Mission ' + (m.mi + 1) + ' réussie';
      $('eTitle').textContent = last ? 'Le Baron est tombé' : M.name;
      const mm = Math.floor(m.time / 60), ss = String(m.time % 60).padStart(2, '0');
      const nd = prog.ducks.filter(Boolean).length;
      $('eStats').innerHTML = [['Temps', mm + ':' + ss], ['Butin', m.cash.toLocaleString('fr-FR') + ' €'], [NAMES[0] + ' — gardes', m.kills[0] || 0], [NAMES[1] + ' — gardes', m.kills[1] || 0], ['Canards dorés', nd + ' / 6']].map(([a, b]) => `<div>${esc(a)}<b>${esc(b)}</b></div>`).join('');
      let txt = '';
      if (m.ducks && m.ducks.length) txt += '<p>Vous avez trouvé le canard doré de cette mission !</p>';
      else txt += '<p class="st">Un canard doré est caché dans cette mission… vous ne l\'avez pas trouvé.</p>';
      if (last) {
        txt += M.ending.map((p) => `<p>${esc(p)}</p>`).join('');
        if (nd >= 6) txt += M.secretEnding.map((p) => `<p style="color:var(--gold)">${esc(p)}</p>`).join('');
        else txt += `<p class="st">Il existe une fin secrète… pour ceux qui trouvent les 6 canards dorés.</p>`;
      }
      $('eText').innerHTML = txt;
      $('eGo').style.display = G.mode === 'guest' ? 'none' : '';
      $('eHint').textContent = G.mode === 'guest' ? "En attente de l'hôte…" : '';
    }, 1800);
    toast(m.mi === DJ.MISSIONS.length - 1 ? 'Les preuves sont parties. C\'est fini pour le Baron.' : 'Mission réussie !', true);
  }
  $('eGo').onclick = () => {
    if (G.mode === 'host' || G.mode === 'solo') {
      G.sel = Math.min(DJ.MISSIONS.length - 1, Math.max(G.sel, prog.unlocked - 1));
      if (G.mode === 'host') { net.send({ t: 'toLobby' }); }
      showLobby(); sendLobby();
    }
  };

  $('bHost').onclick = async () => {
    AU.init();
    $('terr').textContent = '';
    $('load').style.display = 'flex';
    try {
      await net.host();
      G.mode = 'host'; G.me = 0;
      G.sel = Math.min(prog.unlocked - 1, DJ.MISSIONS.length - 1);
      showLobby();
    } catch (e) { console.warn(e); $('terr').textContent = DJ.netError(e); }
    $('load').style.display = 'none';
  };
  $('bJoin').onclick = async () => {
    AU.init();
    const code = $('code').value.trim().toUpperCase();
    if (code.length !== 4) { $('terr').textContent = 'Entre le code à 4 lettres de ton partenaire.'; return; }
    $('terr').textContent = '';
    $('load').style.display = 'flex';
    G.mode = 'guest'; G.me = 1;
    try { await net.join(code); G.state = 'lobby'; $('load').style.display = 'none'; scr('lobby'); $('lCode').textContent = code; $('mlist').innerHTML = ''; $('lInfo').textContent = 'Connexion…'; }
    catch (e) { console.warn(e); G.mode = null; $('terr').textContent = DJ.netError(e); $('load').style.display = 'none'; }
  };
  $('code').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('bJoin').click(); });
  $('bSolo').onclick = () => { AU.init(); G.mode = 'solo'; G.me = 0; G.sel = Math.min(prog.unlocked - 1, DJ.MISSIONS.length - 1); showLobby(); };
  $('bLeave').onclick = () => { net.close(); toTitle(); };
  $('bGo').onclick = () => { showBrief(G.sel); if (G.mode === 'host') net.send({ t: 'brief', mi: G.sel, r: G.ready }); };
  $('bBack').onclick = () => { if (G.mode === 'guest') return; G.ready = [false, false]; showLobby(); sendLobby(); };
  $('bReady').onclick = () => {
    AU.init();
    $('bReady').disabled = true;
    if (G.mode === 'guest') { net.send({ t: 'ready' }); G.ready[1] = true; updRdy(); return; }
    G.ready[0] = true; updRdy();
    if (G.mode === 'host') net.send({ t: 'rdy', r: G.ready });
    maybeStart();
  };
  if (!isTouch) $('joyHint').remove();

  /* ================================================================ boucle */
  let last = performance.now(), fpsAcc = 0, fpsN = 0, fpsT = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (G.state !== 'play' || !G.L) return;
    if (!G.paused) {
      playerUpdate(dt);
      if (G.mode !== 'guest') hostUpdate(dt);
      else G.W.t += dt;
      worldUpdate(dt);
    }
    hudUpdate(dt);
    vCam.position.set(0, 0, 0);
    renderer.autoClear = true;
    renderer.render(scene, camera);
    G.calls = renderer.info.render.calls;
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(vScene, vCam);
    // résolution dynamique si le téléphone rame
    fpsAcc += dt; fpsN++; fpsT += dt;
    if (fpsT > 3) {
      const fps = fpsN / fpsAcc;
      if (fps < 32 && G.dynRes > 0.6) { G.dynRes -= 0.12; resize(); }
      else if (fps > 55 && G.dynRes < 1) { G.dynRes = Math.min(1, G.dynRes + 0.06); resize(); }
      fpsAcc = fpsN = fpsT = 0;
    }
  }
  requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) last = performance.now(); });

  // Débogage : ?debug donne accès à quelques raccourcis dans la console
  G.debug = { info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles }), req, emit, hostReq, setStage, enemies: () => enemies, P: () => P, R: () => R, sigVal, startMission, ent };
})();
