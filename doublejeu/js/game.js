/* DOUBLE JEU — logique du jeu : joueurs, gardes, quêtes, synchro réseau, interface, progression.
   L'hôte fait autorité : l'invité envoie des demandes, l'hôte simule et diffuse des événements. */
(function () {
  'use strict';
  const DJ = window.DJ, E = DJ.E, MD = DJ.MD, GFX = DJ.GFX, A = DJ.A, AU = DJ.AU, T = THREE, CELL = DJ.CELL, net = DJ.net;
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const wrapA = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  const NAMES = ['NOX', 'VEGA'], COLS = ['#ff7a6a', '#7ab8ff'];
  const isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Math.round(n).toLocaleString('fr-FR') + ' €';
  const now = () => performance.now() / 1000;

  /* ================================================================ progression (sur l'appareil) */
  const PKEY = 'doublejeu.progress.v2';
  const defProg = () => ({
    v: 2, unlocked: 1, flags: {}, ducks: [false, false, false, false, false, false], silver: [], money: 0,
    owned: ['pistol'], up: {}, vest: 0, hpLvl: 0, nadeLvl: 0, cdLvl: 0, skin: ['nox', 'vega'], skins: ['nox', 'vega'],
    medals: {}, best: {}, siege: [0, 0, 0], cSeed: 1 + Math.floor(Math.random() * 900), cDone: 0,
    sens: 1, quality: isTouch ? 1 : 2, music: 1, sfx: 1, diff: 1, char: 0, help: false, stats: { kills: 0, heists: 0, earned: 0, takedowns: 0 },
  });
  let prog = defProg();
  try {
    const p = JSON.parse(localStorage.getItem(PKEY));
    if (p) prog = Object.assign(defProg(), p);
    else {
      const o = JSON.parse(localStorage.getItem('doublejeu.progress.v1'));
      if (o) {
        const u = o.unlocked || 1;
        prog.unlocked = Math.min(7, u + (u >= 3 ? 1 : 0));
        prog.flags = o.flags || {}; prog.ducks = o.ducks || prog.ducks;
        prog.owned = Array.from(new Set(['pistol'].concat(o.weapons || [])));
        prog.money = 1500 * Math.max(0, u - 1);
      }
    }
  } catch (e) {}
  const saveProg = () => { try { localStorage.setItem(PKEY, JSON.stringify(prog)); } catch (e) {} };
  saveProg();
  AU.setVol(prog.sfx); AU.setMusic(prog.music);
  const allDucks = (pr) => (pr.ducks || []).every(Boolean);

  /* ================================================================ armes, ennemis, difficulté */
  const MAU = DJ.MAU, DU = DJ.DUEL; DJ.VERSION = 11;
  const WEAP = {
    pistol: { name: 'Pistolet silencieux', dmg: 26, rpm: 330, mag: 12, res: Infinity, spread: 0.011, reload: 1.45, noise: 5, pellets: 1, kick: 0.014, price: 0, sil: true },
    smg: { name: 'Mitraillette', dmg: 16, rpm: 720, mag: 30, res: 180, spread: 0.032, reload: 1.6, noise: 22, pellets: 1, kick: 0.007, price: 3000 },
    shotgun: { name: 'Fusil à pompe', dmg: 14, rpm: 78, mag: 6, res: 36, spread: 0.085, reload: 2.2, noise: 26, pellets: 8, kick: 0.045, price: 4500 },
    rifle: { name: "Fusil d'assaut", dmg: 31, rpm: 480, mag: 25, res: 150, spread: 0.015, reload: 1.9, noise: 24, pellets: 1, kick: 0.01, price: 7000 },
    magnum: { name: 'Magnum .44', dmg: 78, rpm: 140, mag: 6, res: 42, spread: 0.006, reload: 2.3, noise: 30, pellets: 1, kick: 0.06, price: 6000, pierce: true },
    lmg: { name: 'Mitrailleuse lourde', dmg: 23, rpm: 760, mag: 80, res: 240, spread: 0.04, reload: 3.6, noise: 28, pellets: 1, kick: 0.008, price: 12000, slow: 0.86 },
    launcher: { name: 'Lance-grenades', dmg: 0, rpm: 70, mag: 4, res: 12, spread: 0.004, reload: 2.8, noise: 30, pellets: 1, kick: 0.05, price: 15000, proj: true },
    ...MAU.WEAP,
  };
  // visée : champ de vision, distance de l'œil à l'organe de visée
  const VISE = { pistol: [58, .30], smg: [54, .25], shotgun: [60, .30], rifle: [42, .24], magnum: [48, .34], lmg: [48, .27], launcher: [58, .30], ...MAU.VISE };
  const GROS = { shotgun: 1, magnum: 1, launcher: 1, sniper: 1, ...MAU.GROS }; // calibres qui arrachent
  const WORDER = ['pistol', 'smg', 'shotgun', 'rifle', 'magnum', 'lmg', 'launcher', ...MAU.ORDRE];
  const FUSILS = ['veuve', 'narval'], fusil = () => (FUSILS.includes(prog.fusil) ? prog.fusil : 'veuve'); // choix du fusil en duel
  const SAC = 6; // armes emportées en mission
  const sac = (pr) => { const o = WORDER.filter((w) => pr.owned.includes(w)); const c = (pr.sac || o.slice(-SAC)).filter((w) => o.includes(w)).slice(0, SAC); return WORDER.filter((w) => c.includes(w) || (!c.length && w === 'pistol')); };
  const wstat = (w) => {
    const b = WEAP[w], l = DU.on ? 0 : prog.up[w] || 0;
    return { dmg: b.dmg * (1 + 0.12 * l), mag: Math.round(b.mag * (1 + 0.15 * l)), reload: b.reload * (1 - 0.08 * l), res: b.res === Infinity ? Infinity : Math.round(b.res * (1 + 0.15 * l)) };
  };
  const KIND = {
    g: { name: 'Garde', hp: 70, spd: 2.6, dmg: 9, rate: 0.85, acc: 0.6, pref: 9, range: 28, mag: 10, rel: 1.8, snd: 'enemy' },
    h: { name: 'Lourd', hp: 210, spd: 2.1, dmg: 14, rate: 1.0, acc: 0.68, pref: 6, range: 22, mag: 6, rel: 2.4, armor: 0.72, headK: 1.6, falloff: true, snd: 'shotgun', nade: true },
    n: { name: "Tireur d'élite", hp: 65, spd: 2.0, dmg: 50, rate: 3.4, acc: 0.94, pref: 24, range: 50, mag: 5, rel: 2.5, sniper: true, aimT: 1.35, snd: 'sniper' },
    q: { name: 'Bouclier', hp: 120, spd: 2.0, dmg: 8, rate: 0.75, acc: 0.55, pref: 6, range: 24, mag: 12, rel: 2, shield: true, snd: 'enemy' },
    w: { name: 'Cogneur', hp: 140, spd: 4.7, dmg: 24, rate: 0.9, acc: 1, pref: 1.2, range: 22, melee: true },
    o: { name: 'Drone', hp: 45, spd: 3.6, dmg: 5, rate: 0.42, acc: 0.45, pref: 7, range: 22, mag: 20, rel: 2.5, fly: true, snd: 'turret' },
    j: { name: 'Tourelle', hp: 170, spd: 0, dmg: 7, rate: 0.16, acc: 0.5, pref: 99, range: 26, mag: 30, rel: 2.5, turret: true, snd: 'turret' },
    B: { name: 'Boss', hp: 1900, spd: 2.4, dmg: 10, rate: 0.2, acc: 0.58, pref: 8, range: 32, burst: 5, boss: true, nade: true, snd: 'magnum' },
    K: { name: 'Moto', hp: 85, spd: 9, dmg: 6, rate: 0.6, acc: 0.42, veh: 'bike', snd: 'enemy' },
    C: { name: 'Berline', hp: 260, spd: 8, dmg: 7, rate: 0.16, acc: 0.42, burst: 3, veh: 'car', snd: 'enemy' },
    A: { name: 'Blindé', hp: 650, spd: 7, dmg: 11, rate: 0.12, acc: 0.48, burst: 6, veh: 'suv', snd: 'lmg' },
    Z: { name: 'Hélicoptère', hp: 2600, spd: 6, dmg: 7, rate: 0.1, acc: 0.42, burst: 8, veh: 'heli', snd: 'lmg' },
  };
  const DIFF = [
    { name: 'Détente', desc: 'Pour découvrir l\'histoire. Les gardes visent mal, la santé revient vite.', edmg: 0.6, eacc: 0.85, ehp: 0.85, react: 1.35, regenCap: 100, regenDelay: 5, regenRate: 12, bleed: 45, lives: Infinity, reward: 0.75 },
    { name: 'Braqueur', desc: "L'expérience prévue. La santé ne remonte qu'à 60 % : trouvez des trousses de soin.", edmg: 1.15, eacc: 1, ehp: 1, react: 1, regenCap: 60, regenDelay: 6, regenRate: 6, bleed: 30, lives: Infinity, reward: 1 },
    { name: 'Légende', desc: 'Les gardes ne pardonnent rien. 2 échecs autorisés, au 3e la mission est perdue. Gains ×1,75.', edmg: 1.6, eacc: 1.12, ehp: 1.25, react: 0.72, regenCap: 30, regenDelay: 7, regenRate: 4, bleed: 20, lives: 2, reward: 1.75 },
  ];
  const ABIL = [
    { name: 'Scan', key: 'C', cd: 30, dur: 8, desc: 'Révèle les ennemis à 40 m à travers les murs (pour vous deux). Pirate 35 % plus vite.' },
    { name: 'Rage', key: 'C', cd: 40, dur: 8, desc: "−60 % de dégâts subis, cadence +35 %, chargeur infini pendant 8 s. Réanime 2× plus vite, porte les sacs sans ralentir." },
  ];
  const BAGN = { gold: "Sac d'or", cash: 'Sac de billets', art: 'Toile de maître', jewel: 'Sac de bijoux' };

  /* ================================================================ état global */
  const G = { mode: null, me: 0, state: 'title', L: null, W: null, sel: { mode: 'story', i: 0, tier: 1, seed: 1, arena: 0 }, diff: prog.diff, ready: [false, false], paused: false, M: null, dynRes: 1 };
  window.DJG = G;
  let P = null; // joueur local
  let R = null; // partenaire (affichage)
  let enemies = [];
  const trepas = []; // corps au sol, les plus anciens s'effacent
  const byId = new Map();
  const D = () => DIFF[G.W ? G.W.diff : G.diff];

  /* ================================================================ rendu */
  const renderer = GFX.init($('cv'));
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(74, 1, 0.05, 220);
  camera.rotation.order = 'YXZ';
  scene.add(camera);
  GFX.attach(scene);
  // lampes torches (toujours présentes : le nombre de lumières reste constant)
  const flash = { intensity: 0 }, flash2 = { intensity: 0, p: new T.Vector3(), d: new T.Vector3() }, FLC = new T.Color(0xfff0d8);
  // arme en vue subjective
  const vScene = new T.Scene();
  const vCam = new T.PerspectiveCamera(58, 1, 0.01, 10);
  const vGun = new T.Group();
  vScene.add(vGun);
  let guns = {};
  const mflash = new T.Mesh(new T.PlaneGeometry(0.3, 0.3), new T.MeshBasicMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(0.3, 'rgba(255,190,80,.9)'); g.addColorStop(1, 'rgba(255,120,20,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 6; i++) { x.save(); x.translate(32, 32); x.rotate(i); x.fillStyle = 'rgba(255,220,140,.6)'; x.fillRect(-1.5, 0, 3, 32); x.restore(); } return new T.CanvasTexture(c); })(), color: new T.Color(3, 2.6, 2), transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
  mflash.visible = false;
  function buildGuns(look) {
    vGun.clear(); guns = {};
    for (const k of P ? P.owned : ['pistol']) monteArme(k, look);
    if (!DU.on) monteArme('grenade', look);
  }
  function monteArme(k, look) { if (guns[k] || !MD.prete(k)) return; const g = MD.viewGun(k, look); g.visible = false; vGun.add(g); guns[k] = g; }
  let sky = null, sea = null, rain = null, thunderT = 0, flashT = 0;

  // taille réellement affichée : pendant une rotation, l'iPhone donne encore l'ancienne taille dans innerWidth
  let tL = 0, tH = 0;
  const cvs = $('cv'), taille = () => [cvs.clientWidth || innerWidth, cvs.clientHeight || innerHeight];
  const mauvaise = () => { const [w, h] = taille(); return w !== tL || h !== tH; };
  function resize() {
    const [w, h] = taille(); tL = w; tH = h;
    const q = prog.quality;
    const dpr = window.devicePixelRatio || 1;
    const pr = Math.min(dpr, q === 0 ? 0.7 : q === 1 ? (isTouch ? 1.0 : 1.25) : isTouch ? 1.5 : 2) * G.dynRes;
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    A.q = q; GFX.setup(Math.round(w * pr), Math.round(h * pr), q);
    camera.aspect = vCam.aspect = w / h;
    camera.updateProjectionMatrix(); vCam.updateProjectionMatrix();
  }
  addEventListener('resize', resize); addEventListener('orientationchange', () => { for (const t of [60, 300, 800]) setTimeout(() => mauvaise() && resize(), t); });
  resize();

  /* ================================================================ interface */
  const scr = (id) => { document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('on', s.id === id)); };
  function toast(t, gold) {
    const d = document.createElement('div');
    d.textContent = t;
    if (gold) d.className = 'gold';
    $('toasts').appendChild(d);
    setTimeout(() => d.remove(), gold ? 6500 : 3400);
    while ($('toasts').children.length > 4) $('toasts').firstChild.remove();
  }
  function banner(big, small, dur = 2.6) {
    const b = $('banner');
    b.innerHTML = `<b>${esc(big)}</b>${small ? `<small>${esc(small)}</small>` : ''}`;
    b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
    clearTimeout(banner.t); banner.t = setTimeout(() => b.classList.remove('on'), dur * 1000);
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
    radioT = 2.6 + text.length * 0.055;
    AU.beep(true);
  }

  /* ================================================================ niveau */
  const sprites = { icon: [], mark: [] };
  function clearLevel() {
    DU.quitte(); vGun.visible = true;
    if (G.L) { scene.remove(G.L.group); E.jette(G.L); }
    for (const e of enemies) MD.libere(e.model);
    enemies = []; byId.clear(); trepas.length = 0; DJ.GORE.vide();
    if (R && R.model.parent) R.model.parent.remove(R.model);
    for (const o of [sky, sea, rain, chaseW && chaseW.group]) if (o) scene.remove(o);
    if (sky && sky.userData.stat) scene.remove(sky.userData.stat);
    sky = sea = rain = null; chaseW = null;
    for (const n of nades) scene.remove(n.m);
    nades.length = 0; MAU.vide();
    for (const m of marks) scene.remove(m.s);
    marks.length = 0;
    if (laserG) laserG.visible = false;
    AU.stopAll();
    radioQ.length = 0; radioT = 0; $('radio').style.display = 'none';
    flash.intensity = 0; flash2.intensity = 0;
  }

  function enemyModel(kind) {
    const K = KIND[kind];
    let m;
    if (K.veh === 'bike') m = MD.bike();
    else if (K.veh === 'car' || K.veh === 'suv') { m = MD.car(K.veh === 'suv'); const r = MD.rider(); r.position.set(-0.75, 0.75, 0.1); r.rotation.y = 0; m.add(r); m.userData.rider = r; }
    else if (K.veh === 'heli') m = MD.heli();
    else if (kind === 'o') m = MD.drone();
    else if (kind === 'j') m = MD.turret();
    else m = MD.human(kind);
    // icône d'état (? ! ◆)
    const icon = new T.Sprite(new T.SpriteMaterial({ map: MD.iconTex('?'), depthTest: false, transparent: true, fog: false }));
    icon.scale.set(0.42, 0.42, 1); icon.position.y = K.veh ? 3 : kind === 'o' ? 0.6 : 2.3; icon.visible = false; icon.renderOrder = 20;
    m.add(icon); m.userData.icon = icon;
    return m;
  }
  function addEnemy(id, kind, x, z, tag, drop, hp) {
    const K = KIND[kind];
    const e = {
      id, kind, K, x, z, y: K.fly ? 2.4 : K.veh === 'heli' ? 10 : 0, yaw: Math.random() * 6.28, hp, max: hp, dead: false, deadT: 0, tag, drop,
      st: 'patrol', model: enemyModel(kind), tx: x, tz: z, ty: 0, tyaw: 0, moving: false, sus: 0, lostT: 0, cool: 1 + Math.random(), ammo: K.mag || 99, relT: 0,
      path: null, pathT: 0, wanderT: Math.random() * 3, home: { x, z }, last: null, shots: 0, burst: 0, combatT: 0, goal: null, strafe: 1, strT: 0, s: (MD.LOOKS[kind] && MD.LOOKS[kind].big) || 1,
      aimT: 0, aimAt: -1, nadeCD: 8 + Math.random() * 8, friendly: false, hackP: 0, pitch: 0, pingT: 0, scanT: 0, found: false, alertT: 0, vel: 0, lane: 0,
    };
    e.tyaw = e.yaw;
    if (K.turret) { e.yaw = Math.random() * 6.28; e.baseYaw = e.yaw; }
    e.model.position.set(x, e.y, z);
    G.L.group.add(e.model); DJ.GORE.prepare(e.model);
    enemies.push(e); byId.set(id, e);
    return e;
  }
  const ehp = (kind, n) => Math.round(KIND[kind].hp * D().ehp * (1 + 0.4 * ((n || 1) - 1)));

  function missionFor(spec) {
    if (spec.kind === 'contract') return DJ.PROC.contract(spec.seed, spec.tier);
    if (spec.kind === 'siege') return DJ.PROC.siege(spec.arena);
    if (spec.kind === 'stand') return DJ.PROC.stand();
    if (spec.kind === 'duel') return DU.mission(spec.map);
    return DJ.MISSIONS[spec.mi];
  }
  function startMission(spec, o) {
    clearLevel();
    const M = missionFor(spec);
    G.spec = spec; G.M = M;
    const th = M.theme;
    if (th.moon) { th.moonDir = th.moon.dir; th.moonCol = th.moon.c; }
    const L = (G.L = M.libre ? DU.construit(M) : E.buildLevel(M));
    scene.add(L.group);
    scene.background = null;
    scene.fog = new T.Fog(th.fog[0], th.fog[1], th.fog[2]);
    const cx = (L.W * CELL) / 2, cz = (L.H * CELL) / 2;
    sky = M.libre ? DU.ciel(M) : GFX.makeSky(th, cx, cz); scene.add(sky); scene.add(sky.userData.stat);
    if (th.sea) { sea = GFX.makeSea(th, cx, cz); scene.add(sea); }
    if (th.rain) {
      const pts = [];
      for (let i = 0; i < 1100; i++) { const x = (Math.random() - 0.5) * 44, y = Math.random() * 16, z = (Math.random() - 0.5) * 44; pts.push(x, y, z, x + 0.04, y + 0.55, z); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
      rain = new T.LineSegments(g, new T.LineBasicMaterial({ color: new T.Color(0.5, 0.6, 0.8), transparent: true, opacity: 0.3, fog: true }));
      rain.frustumCulled = false;
      scene.add(rain);
    }
    camera.position.set(L.spawns[0][0].x, 1.6, L.spawns[0][0].z); E.cam.copy(camera.position); E.reflets(L, scene);
    const n = o.n || 1;
    const W = (G.W = {
      stage: -1, stageT: 0, S: {}, inv: {}, cash: 0, alarm: false, alarmLock: false, lastSpot: -99, codes: o.codes || {}, flags: o.flags || {},
      t: 0, kills: [0, 0], ducks: [], silver: false, cp: null, nextEnemy: 0, nextEnt: L.ents.length, waves: [], reinfT: 4, holders: {}, spawned: {},
      ended: false, wipeT: 0, wipes: 0, sigSent: '', progT: 0, snapT: 0, dyn: [], n, diff: o.diff != null ? o.diff : G.diff, bossPhase: 0,
      detected: false, downs: 0, secured: 0, carry: [null, null], nadeId: 1, supplyT: 25, siege: null, chase: null, bodiesSeen: new Set(), scanT: 0, rocketT: 4,
    });
    Object.assign(W.S, M.init || {});
    for (const f in M.flagInit || {}) if (W.flags[f]) Object.assign(W.S, M.flagInit[f]);
    // ennemis
    L.enemies.forEach((d, i) => { const e = addEnemy(i, d.kind, d.x, d.z, d.tag, d.drop, ehp(d.kind, n)); if (d.tag) W.spawned[d.tag] = true; e.cool = 1.5 + Math.random() * 2; });
    W.nextEnemy = L.enemies.length;
    // joueurs
    const meIdx = G.me;
    const sp = L.spawns[meIdx][0] || L.spawns[0][0];
    const look = o.skins ? o.skins[meIdx] : prog.skin[meIdx];
    const owned = M.libre ? [fusil()] : sac(prog);
    const maxHp = 100 + 15 * prog.hpLvl;
    P = {
      x: sp.x, z: sp.z, yaw: Math.PI, pitch: 0, hp: maxHp, max: maxHp, armor: [0, 25, 50, 75][prog.vest] + (W.flags.armor ? 25 : 0), down: false, out: false, outT: 0, bleed: 0, adren: 1,
      vx: 0, vz: 0, bob: 0, inv: 2, w: prog.main && owned.includes(prog.main) ? prog.main : owned.includes('rifle') ? 'rifle' : owned.includes('smg') ? 'smg' : owned[0], owned, ammo: {}, reloadT: 0, fireCD: 0, lastDmg: -99, kick: 0, mv: false, run: false, sendT: 0, used: {},
      nades: 2 + prog.nadeLvl, nadeMax: 2 + prog.nadeLvl, abT: 0, abCD: 0, ab: meIdx, look, bag: null, fl: false, vis: 1, stepT: 0, swayX: 0, swayY: 0, recoil: 0,
    };
    P.armorMax = P.armor;
    for (const w of WORDER) { const s = wstat(w); P.ammo[w] = { mag: s.mag, res: s.res }; }
    P.yaw = faceOpen(L, sp.x, sp.z);
    buildGuns(look);
    for (const k in guns) guns[k].visible = k === P.w;
    vGun.add(mflash);
    const oi = 1 - meIdx;
    const rsp = L.spawns[oi][0] || sp;
    const rlook = o.skins ? o.skins[oi] : prog.skin[oi];
    R = { idx: oi, x: rsp.x, z: rsp.z, tx: rsp.x, tz: rsp.z, yaw: 0, tyaw: 0, pitch: 0, hp: 100, max: 100, down: false, out: false, w: 'pistol', mv: false, seen: false, model: MD.human(rlook), deadT: 0, fl: false, ab: false, bag: null, vis: 1 };
    const tag = new T.Sprite(new T.SpriteMaterial({ map: MD.labelTex(NAMES[oi], COLS[oi]), depthTest: false, transparent: true, fog: false }));
    tag.scale.set(1.2, 0.3, 1); tag.position.y = 2.25; tag.renderOrder = 21; R.model.add(tag); R.tag = tag;
    const rb = MD.item('bag_gold'); rb.position.set(0, 0.95, 0.3); rb.rotation.set(0.1, 0, 0.5); rb.visible = false; R.model.add(rb); R.bagM = rb;
    R.model.visible = false;
    L.group.add(R.model);
    $('meN').textContent = NAMES[meIdx];
    $('meN').style.color = COLS[meIdx];
    $('mate').querySelector('b').textContent = NAMES[oi];
    $('abN').textContent = ABIL[P.ab].name;
    buildMini(L);
    if (M.type === 'chase') setupChase(L);
    if (M.type === 'siege') W.siege = { wave: 0, phase: 'inter', t: 10, best: 0 };
    W.stand = M.type === 'stand' ? { r: [] } : null; document.body.classList.toggle('stand', !!W.stand); $('dgt').textContent = '';
    if (G.mode !== 'guest' && !M.libre) setStage(0);
    if (o.world && !M.libre) applyWorld(o.world);
    refreshSignals();
    DJ.GORE.niveau = prog.gore == null ? 1 : prog.gore; DJ.GORE.attache(scene, L); MAU.attache(scene);
    G.state = 'play';
    G.paused = false;
    scr('none');
    $('hud').classList.add('on');
    document.body.classList.add('playing');
    document.body.classList.toggle('touch', isTouch);
    $('mate').classList.toggle('on', G.mode !== 'solo');
    $('lives').style.display = D().lives !== Infinity && M.type !== 'siege' ? 'block' : 'none';
    updateObjective();
    if (M.libre) DU.debut(o);
    AU.init();
    AU.tension = 0;
    AU.musicOn(M.libre ? 'duel' : M.type === 'siege' ? 'cavale' : M.type === 'stand' ? 'titre' : AU.LIEUX[M.id] || ['noir', 'mirage', 'pulse', 'cavale'][M.contract ? M.contract.seed % 4 : 0]);
    if (M.type === 'chase') AU.loop('truck', true, 140, 0.35);
    if (th.sea) AU.loop('sea', true, 380, 0.05);
    if (th.rain) AU.loop('rain', true, 2600, 0.06);
    if (isTouch) {
      try { const d = document.documentElement; if (d.requestFullscreen && !document.fullscreenElement) d.requestFullscreen().catch(() => {}); } catch (e) {}
      try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {}); } catch (e) {}
    }
    try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {}); } catch (e) {}
    banner(M.name, M.libre ? 'Le premier à 5 gagne' : M.type === 'siege' ? 'Tenez le plus longtemps possible' : DIFF[W.diff].name, 3);
    if (!prog.help && !M.libre && !W.stand) { prog.help = true; saveProg(); setTimeout(() => toast(isTouch ? 'Astuce : approche un garde de dos et appuie sur UTILISER pour le neutraliser.' : 'Astuce : approche un garde de dos et appuie sur E pour le neutraliser. G : grenade, C : capacité, T : marquer, L : lampe.'), 4000); }
  }
  function faceOpen(L, x, z) {
    let best = 0, bd = -1;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const d = E.rayWorld(L, x, 1.5, z, -Math.sin(a), 0, -Math.cos(a), 40);
      if (d > bd) { bd = d; best = a; }
    }
    return best;
  }

  /* ================================================================ course-poursuite : décor qui défile */
  let chaseW = null;
  const ROADY = -1.4;
  // La Fuite : le camion est fixe, l'autoroute défile par tronçons de 72 m
  function setupChase(L) {
    const g = new T.Group(), cx = 8.5 * CELL, cz = 36, LG = 72, NT = 5, R = Math.random;
    const ca = A.objet('camion'); ca.position.set(cx, 0, 38.75); g.add(ca);
    const mR = A.surface('route', { vc: true, env: GFX.env }), mH = A.surface('herbe', { vc: true, env: GFX.env }), mP = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, envMap: GFX.env }), mV = new T.MeshBasicMaterial({ map: A.pl, vertexColors: true, side: T.DoubleSide }); A.patche(mP, {}); mV.color.setScalar(0.62);
    // lumière au sol : flaque claire sous chaque lampadaire (tous les 36 m)
    const cl = (x, z) => { const dz = ((((z % 36) + 36) % 36) - 18), d = Math.abs(Math.abs(x) - 11); return 0.4 + 1.9 * Math.exp(-(dz * dz) / 70 - (d * d) / 60); };
    const plan = (x0, x1, nx, nz, y, k, m, f) => { const b = { p: [], n: [], u: [], c: [], i: [] }; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + ((x1 - x0) * i) / nx, z = (LG * j) / nz; b.p.push(x, y, z); b.n.push(0, 1, 0); b.u.push(x / k, -z / k); const v = cl(x, z) * f; b.c.push(v, v * 0.93, v * 0.82); } for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; b.i.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); } return new T.Mesh(DJ.LX.geom(b), m); };
    const tr = [];
    for (let t = 0; t < NT; t++) {
      const G_ = new T.Group(); G_.add(plan(-13, 13, 13, 24, 0, 4, mR, 1), plan(13, 90, 6, 12, -0.12, 3, mH, 0.8), plan(-90, -13, 6, 12, -0.12, 3, mH, 0.8));
      const q = { p: [], n: [], c: [], u: [], i: [] }, tait = (x, z, w, l, k) => { const a = q.p.length / 3; q.p.push(x - w, 0.012, z, x + w, 0.012, z, x + w, 0.012, z + l, x - w, 0.012, z + l); for (let i = 0; i < 4; i++) { const v = 0.5 * cl(x, z + (i > 1 ? l : 0)); q.n.push(0, 1, 0); q.u.push(0, 0); q.c.push(v * k[0], v * k[1], v * k[2]); } q.i.push(a, a + 2, a + 1, a, a + 3, a + 2); };
      for (let z = 0; z < LG; z += 4) for (const x of [-12.2, 12.2]) tait(x, z, 0.11, 4, [1, 1, 1]); for (let z = 1; z < LG; z += 12) for (const x of [-8.2, -4.3, 4.3, 8.2]) tait(x, z, 0.075, 4, [1, 1, 1]); G_.add(new T.Mesh(DJ.LX.geom(q), mP));
      const as = new A.Assemblage(1e4); for (let z = 2; z < LG; z += 4) for (const s of [-1, 1]) as.pose('glissiere', s * 13.3, 0, z, s > 0 ? Math.PI : 0, 1, null, 'g');
      for (const z of [18, 54]) for (const s of [-1, 1]) as.pose('lampadaire', s * 14.3, -0.1, z, 0, 1, null, 'g');
      if (t === 1) as.pose('portique', 0, 0, 36, 0, 1, null, 'g'); if (t % 2 === 0) for (let i = 0; i < 7; i++) as.pose(R() < 0.6 ? 'pin' : 'cypres', (R() < 0.5 ? -1 : 1) * (18 + R() * 14), -0.1, R() * LG, R() * 6, 0.8 + R() * 0.5, null, 'g'); G_.add(as.finit());
      // immeubles de part et d'autre
      const b = { p: [], n: [], u: [], c: [], i: [] };
      for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, w = 10 + R() * 9, d = 10 + R() * 8, h = 9 + R() * R() * 46, x = s * (34 + R() * 26), z = ((i + R() * 0.8) / 9) * LG, [cu, cv, cw, ch] = A.inf.planche['ville' + Math.floor(R() * 4)];
        for (const [nx, nz, W, br] of [[-s, 0, d, 0.72], [0, 1, w, 0.5], [0, -1, w, 0.5]]) { const a = b.p.length / 3, tx = nz, tz = -nx; for (const [u, v] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) { b.p.push(x + (nx * w) / 2 + tx * u * W, v * h - 0.2, z + (nz * d) / 2 + tz * u * W); b.n.push(0, 1, 0); b.u.push(cu + cw * (u + 0.5) * Math.min(1, W / 20), cv + ch * (1 - v * Math.min(1, h / 30))); b.c.push(br, br * 0.97, br); } b.i.push(a, a + 1, a + 2, a, a + 2, a + 3); } }
      G_.add(new T.Mesh(DJ.LX.geom(b), mV)); G_.position.set(cx, ROADY, -190 + t * LG); g.add(G_); tr.push(G_);
    }
    chaseW = { group: g, tr, LG, NT, cx, cz, speed: 24, pulse: 0 }; L.group.add(g);
  }
  function updateChase(dt) {
    const C = chaseW; if (!C) return; let near = 0;
    for (const t of C.tr) { t.position.z += C.speed * dt; if (t.position.z > 130) t.position.z -= C.LG * C.NT; for (const z of [18, 54]) { const d = Math.abs(t.position.z + z - P.z); if (d < 14) near = Math.max(near, 1 - d / 14); } }
    C.pulse += (near - C.pulse) * Math.min(1, dt * 8); A.U.uGain.value = 0.85 + C.pulse * 0.9;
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
  const pdist = (e) => Math.hypot(P.x - e.x, P.z - e.z);

  function setDoorLocal(e, open) {
    if (!e || e.open === open) return;
    e.open = open;
    G.L.solid[e.cz * G.L.W + e.cx] = open ? 0 : 99;
    if (e.lamp) e.lamp.color.setRGB(open ? 0.2 : 3, open ? 3 : 0.2, 0.2);
    if (pdist(e) < 30) AU.door();
    if (!open && Math.floor(P.x / CELL) === e.cx && Math.floor(P.z / CELL) === e.cz) E.collide(G.L, P, 0.33);
  }
  const setC = (m, r, g, b) => m && m.color.setRGB(r, g, b);
  function refreshSignals() {
    const L = G.L;
    for (const e of L.lasers) { e.active = !sigVal(e.off); e.beams.visible = e.active; }
    for (const e of L.cams) { e.active = !sigVal(e.off); e.cone.visible = e.active; setC(e.camLight, e.active ? 4 : 0.1, e.active ? 0.3 : 0.1, e.active ? 0.3 : 0.1); }
    for (const e of L.plates) { const on = sigVal(e.sig); setC(e.light, on ? 0.3 : 3, on ? 3 : 2, on ? 0.8 : 0.3); }
    for (const e of L.ents) {
      if (!e) continue;
      if (e.showIf && !e.gone) { const s = sigVal(e.showIf); if (s !== e.shown) { e.shown = s; e.mesh.visible = s; } }
      if (e.t === 'keypad') { const on = sigVal(e.sig); setC(e.screen, on ? 0.2 : 3, on ? 3 : 0.2, 0.2); }
      if (e.t === 'term') { if (e.on) setC(e.screen, 0.3, 3, 0.6); else if (e.jammed) setC(e.screen, 3, 0.3, 0.2); else if (e.p > 0) setC(e.screen, 3, 2, 0.2); else setC(e.screen, 0.3, 1, 3); }
      if (e.t === 'switch' && e.light) { if (e.on) setC(e.light, 0.3, 3, 0.6); else if (e.model === 'goldslot') setC(e.light, 3, 2.4, 0.6); else setC(e.light, 3, 0.2, 0.2); if (e.lever) e.lever.rotation.x = e.on ? 0.6 : -0.6; }
      if (e.t === 'door' && e.lamp && !e.open) {
        const ok = (e.need && (G.W.inv[e.need] || 0) >= (e.n || 1)) || (e.flag && G.W.flags[e.flag]);
        setC(e.lamp, 3, ok ? 2 : 0.2, 0.2);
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
  const V3 = (a) => new T.Vector3(a[0], a[1], a[2]);

  function applyEv(m) {
    const W = G.W, L = G.L;
    if (!W) return;
    switch (m.k) {
      case 'door': setDoorLocal(ent(m.id), m.open); break;
      case 'gone': {
        const e = ent(m.id); if (!e || e.gone) break;
        e.gone = true;
        if (!e.container) e.mesh.visible = false;
        if (e.t === 'fake') { L.solid[e.cz * L.W + e.cx] = 0; AU.door(); GFX.fxDust(new T.Vector3(e.x, 1.2, e.z), 30, 0x8a8070); }
        else if (e.t === 'barrel') L.solid[e.cz * L.W + e.cx] = 0;
        else if (pdist(e) < 6) e.t === 'cash' ? AU.cash() : AU.pick();
        break;
      }
      case 'sw': { const e = ent(m.id); e.on = m.on; e.cnt = m.cnt || 0; refreshSignals(); if (pdist(e) < 12) AU.click(); break; }
      case 'term': { const e = ent(m.id); e.on = true; e.p = 1; e.jammed = false; refreshSignals(); AU.beep(true); break; }
      case 'prog': { const e = ent(m.id); if (e) { e.p = m.p; e.started = m.s; } break; }
      case 'jam': { const e = ent(m.id); if (!e) break; e.jammed = m.on; refreshSignals(); if (m.on) { AU.jam(); toast(e.label && e.label.includes('perceuse') ? 'La perceuse est bloquée ! Relancez-la.' : 'Le téléchargement a planté ! Relancez-le.'); } break; }
      case 'sig': W.S = m.s; refreshSignals(); break;
      case 'stage': W.stage = m.i; W.stageT = 0; updateObjective(true); break;
      case 'say': radio(m.who, m.text); break;
      case 'alarm':
        W.alarm = m.on; W.alarmLock = !!m.lock; AU.siren(m.on);
        if (m.on) { toast('ALARME ! Les renforts arrivent.'); if (m.why) W.detected = true; }
        break;
      case 'spawn': if (!byId.has(m.id)) { const e = addEnemy(m.id, m.kind, m.x, m.z, m.tag, null, m.hp); e.st = 'combat'; e.sus = 1; if (m.y != null) e.y = m.y; } break;
      case 'kill': {
        const e = byId.get(m.id); if (!e || e.dead) break;
        e.dead = true; e.deadT = 0; e.silent = !!m.silent; if (m.c && ((m.c.gel && MAU.fige(e)) || (m.c.ph && MAU.portrait(e)))) { e.statue = true; } else if (e.model.userData.ecl) { DJ.GORE.mort(e.model, e.x, e.y > 0.01 && !e.K.fly ? e.y : 0, e.z, e.model.rotation.y, Object.assign({ muet: !!m.silent }, m.c)); trepas.push(e); while (trepas.length > (A.q ? 14 : 8)) trepas.shift().model.visible = false; }
        if (m.by === G.me) { hitmark(true); prog.stats.kills++; }
        const d = pdist(e);
        if (e.K.veh) { GFX.fxExplosion(new T.Vector3(e.x, e.y + (e.K.veh === 'heli' ? 0 : ROADY + 0.8), e.z), true); AU.boom(d, true); GFX.shake(0.5 / (1 + d * 0.05)); }
        else if (e.kind === 'o' || e.kind === 'j') { GFX.fxSpark(new T.Vector3(e.x, e.y + 1, e.z), 24, 0xffc060); GFX.fxSmoke(new T.Vector3(e.x, e.y + 1, e.z)); if (d < 45) AU.casse(ouie(e)); if (d < 25) AU.boom(d * 2, false); }
        else if (d < 45 && !m.silent && !e.statue) AU.mort(e, m.c, m.by === G.me, ouie(e));
        if (m.by != null && m.by >= 0) W.kills[m.by] = (W.kills[m.by] || 0) + 1;
        e.model.userData.icon.visible = false;
        if (G.mode !== 'guest') W.bodies = (W.bodies || 0) + 1;
        break;
      }
      case 'memb': { const e = byId.get(m.id); if (!e || e.dead) break; const u = e.model.userData; DJ.GORE.arrache(e.model, m.m, m.n, { x: m.dx, z: m.dz }); if (m.v) { e.ampute = true; MD.blesse(e.model, m.m.slice(-1)); if (pdist(e) < 45) AU.hurle(e, ouie(e)); } if (u.flash) u.flash.visible = false; break; }
      case 'dmg': if (m.to === G.me) takeDamage(m.n, m.fx, m.fz, m.src); break;
      case 'heal': if (m.to === G.me) { P.hp = Math.min(P.max, P.hp + (m.n || 50)); P.armor = Math.min(P.armorMax, P.armor + 10); toast('+' + (m.n || 50) + ' santé'); AU.pick(); } break;
      case 'ammo': if (m.to === G.me) { refillAmmo(0.5); P.nades = Math.min(P.nadeMax, P.nades + 1); toast('Munitions + 1 grenade'); AU.reload(0.5); } break;
      case 'revive': if (m.to === G.me) { P.down = false; P.out = false; P.hp = P.max * 0.45; P.inv = 2; toast('Réanimé !'); } break;
      case 'wipe': {
        const sp = { x: m.x + (G.me ? 0.9 : 0), z: m.z };
        P.x = sp.x; P.z = sp.z; E.collide(L, P, 0.33);
        P.hp = P.max; P.armor = P.armorMax; P.down = false; P.out = false; P.inv = 3; P.adren = 1; P.bag = null;
        refillAmmo(0.6, true);
        W.wipes = m.wipes;
        toast(m.lives != null ? `Vous êtes tombés… Retour au point de contrôle. Échecs restants : ${m.lives}` : 'Vous êtes tombés tous les deux… retour au dernier point de contrôle.');
        break;
      }
      case 'fail': endMission(Object.assign({ fail: true }, m)); break;
      case 'cp': W.cp = { x: m.x, z: m.z }; P.adren = 1; break;
      case 'cash': W.cash = m.n; break;
      case 'inv': W.inv = m.inv; refreshSignals(); updateObjective(); break;
      case 'weapon':
        if (!P.owned.includes(m.w)) { P.owned.push(m.w); P.owned.sort((a, b) => WORDER.indexOf(a) - WORDER.indexOf(b)); const w = m.w, lk = P.look; MD.charge([], null, [w]).then(() => { if (P) monteArme(w, lk); }); }
        if (!prog.owned.includes(m.w)) { prog.owned.push(m.w); saveProg(); }
        switchWeapon(m.w);
        toast('Nouvelle arme : ' + WEAP[m.w].name + ' (gardée pour toujours)', true);
        break;
      case 'duck':
        prog.ducks[m.n] = true; prog.flags[m.flag] = true; W.flags[m.flag] = true; saveProg();
        if (!W.ducks.includes(m.n)) W.ducks.push(m.n);
        if (m.flag === 'armor') { P.armor += 25; P.armorMax += 25; }
        toast(m.msg, true); AU.duck(); banner('CANARD DORÉ', (prog.ducks.filter(Boolean).length) + ' / 6');
        break;
      case 'silver':
        W.silver = true; toast(m.msg, true); AU.duck(); banner('CANARD ARGENTÉ', 'Contrat n°' + (G.spec.seed || ''));
        break;
      case 'msg': if (m.to == null || m.to === G.me) toast(m.text); break;
      case 'drop': makeDrop(m); break;
      case 'nade': addNade(m); break;
      case 'lance': { const e = enemies.find((x) => x.id === m.id); if (e && !e.dead) MD.lance(e.model); break; }
      case 'proj': MAU.projectile(m); if (m.by === G.me) P.projN = 1; break;
      case 'feu': MAU.brasier(m); break;
      case 'finp': MAU.finProj(m.id, m.i); break;
      case 'cur': MAU.evt(m); break;
      case 'dgt': if (m.by === G.me) degats(m); break;
      case 'etat': { const e = byId.get(m.id); if (e) { if (MAU.poseEtat(e, m)) break; if (m.s === 'choc') { e.chocT = m.d; MD.choc(e.model, Math.random() - 0.5, Math.random() - 0.5, 1.4); } else e.feuT = m.d + 0.2; } break; }
      case 'boom': {
        const i = nades.findIndex((n) => n.id === m.id); if (i >= 0) { scene.remove(nades[i].m); nades.splice(i, 1); }
        const p = new T.Vector3(m.x, m.y, m.z), d = Math.hypot(P.x - m.x, P.z - m.z);
        GFX.fxExplosion(p, !!m.big); if (m.y < 0.6 || G.L.solid[Math.floor(m.z / CELL) * L.W + Math.floor(m.x / CELL)] <= 0) GFX.scorchAt(new T.Vector3(m.x, 0.03, m.z));
        AU.boom(d, m.big); GFX.shake(clamp(1.2 - d / 14, 0, 1));
        break;
      }
      case 'carry': {
        if (m.who === G.me) { P.bag = m.bag ? { bag: m.bag, v: m.v } : null; if (m.bag) { AU.pick(); toast(BAGN[m.bag] + ' (' + fmt(m.v) + ') — ' + (isTouch ? 'UTILISER' : 'E') + ' pour le lancer'); } }
        else if (R) R.bag = m.bag || null;
        W.carry[m.who] = m.bag ? { bag: m.bag, v: m.v } : null;
        break;
      }
      case 'secure':
        W.secured = m.n; W.cash = m.cash; AU.cash();
        toast(`Sac sécurisé : +${fmt(m.v)} (${m.n} au total)`, true);
        updateObjective();
        break;
      case 'turret': { const e = byId.get(m.id); if (e) { e.friendly = true; e.st = 'patrol'; toast('Tourelle piratée : elle tire pour vous !', true); AU.beep(true); } break; }
      case 'scan': {
        W.scanT = 8; AU.scan();
        for (const e of enemies) if (!e.dead && Math.hypot(e.x - m.x, e.z - m.z) < 40) e.scanT = 8;
        if (m.by !== G.me) toast(NAMES[m.by] + ' a scanné la zone.');
        break;
      }
      case 'ping': addMark(m); break;
      case 'rocket': addMark({ x: m.x, y: 0.05, z: m.z, rocket: m.t }); AU.laser(); break;
      case 'siege': {
        W.siege = Object.assign(W.siege || {}, m.s);
        if (m.s.phase === 'fight') { banner('VAGUE ' + m.s.wave, m.s.wave % 5 === 0 ? 'Un commandant arrive !' : PROC_WAVE_TXT(m.s.wave), 2.6); AU.alert(); }
        else if (m.s.phase === 'inter' && m.s.wave > 0) { banner('VAGUE ' + m.s.wave + ' REPOUSSÉE', 'Ravitaillez-vous au centre', 2.6); for (const e of L.ents) if (e && e.t === 'supply') e.used = {}; }
        updateObjective();
        break;
      }
      case 'supply': { const e = ent(m.id); if (e) { e.used = e.used || {}; e.used[m.who] = true; } break; }
      case 'flash': flashT = 0.15; break;
      case 'end': endMission(m); break;
    }
  }
  const PROC_WAVE_TXT = (n) => (n < 3 ? 'Des gardes, rien de méchant' : n < 5 ? 'Boucliers et cogneurs' : n < 8 ? 'Lourds et tireurs d\'élite' : 'Tout ce qu\'ils ont');
  function makeDrop(m) {
    const L = G.L;
    if (L.ents[m.id]) return;
    const cx = Math.floor(m.x / CELL), cz = Math.floor(m.z / CELL);
    const e = { t: m.et, item: m.item, name: m.name, model: m.model, bag: m.bag, v: m.v, id: m.id, ch: '_', cx, cz, x: m.x, z: m.z, open: false, gone: false, on: false, p: 0, cnt: 0, shown: true, dyn: true };
    L.ents[m.id] = e;
    const g = new T.Group(); g.position.set(m.x, 0, m.z); L.group.add(g); e.mesh = g;
    const it = MD.item(m.et === 'ammo' ? 'ammo' : m.et === 'med' ? 'med' : m.et === 'loot' ? 'bag_' + m.bag : m.model);
    it.position.y = m.et === 'item' ? 0.9 : m.et === 'loot' ? 0 : 0.35; g.add(it);
    if (m.et !== 'loot') e.float = it; else it.rotation.y = Math.random() * 6;
    G.W.dyn.push(m);
  }
  function refillAmmo(k, full) {
    for (const w of P.owned) { const s = wstat(w); if (s.res !== Infinity) P.ammo[w].res = full ? Math.max(P.ammo[w].res, Math.round(s.res * k)) : Math.min(Math.round(s.res * 1.5), P.ammo[w].res + Math.ceil(s.res * k)); }
  }

  /* ================================================================ grenades et projectiles (simulés chez tous) */
  const nades = [];
  const nadeGeo = new T.SphereGeometry(0.09, 8, 6);
  const nadeM = new T.MeshLambertMaterial({ color: 0x3a4a2a });
  const nadeLM = new T.MeshBasicMaterial({ color: new T.Color(4, 0.3, 0.2) });
  function addNade(m) {
    if (nades.some((n) => n.id === m.id)) return;
    const g = new T.Group();
    const gm = !m.impact && MD.nue('grenade'); if (gm) { gm.scale.setScalar(1.7); g.add(gm); } else g.add(new T.Mesh(nadeGeo, m.impact ? MD.lam(0x5a5a5a) : nadeM));
    const blink = new T.Mesh(new T.SphereGeometry(0.035, 6, 4), nadeLM); blink.position.y = gm ? -0.085 : 0.09; if (gm) blink.scale.setScalar(0.5); g.add(blink);
    g.position.set(m.p[0], m.p[1], m.p[2]);
    scene.add(g);
    nades.push({ id: m.id, x: m.p[0], y: m.p[1], z: m.p[2], vx: m.v[0], vy: m.v[1], vz: m.v[2], fuse: m.fuse, impact: !!m.impact, by: m.by, m: g, blink, t: 0, big: !!m.big });
    if (!m.impact) AU.cuillere(P ? Math.hypot(P.x - m.p[0], P.z - m.p[2]) * (m.by === G.me ? 0 : 1) : 0);
  }
  function simNades(dt) {
    const L = G.L;
    for (let i = nades.length - 1; i >= 0; i--) {
      const n = nades[i];
      n.t += dt; n.fuse -= dt;
      const sub = 3, h = dt / sub;
      let hit = false;
      for (let s = 0; s < sub && !hit; s++) {
        n.vy -= (n.impact ? 5 : 14) * h;
        let nx = n.x + n.vx * h, ny = n.y + n.vy * h, nz = n.z + n.vz * h;
        if (ny < 0.09) {
          if (n.impact) { hit = true; ny = 0.1; }
          else { ny = 0.09; if (Math.abs(n.vy) > 1.2) AU.nadeBounce(Math.hypot(P.x - n.x, P.z - n.z), Math.abs(n.vy)); n.vy = -n.vy * 0.32; n.vx *= 0.62; n.vz *= 0.62; }
        }
        // rebond sur la vraie forme des murs et des objets
        const mx = nx - n.x, my = ny - n.y, mz = nz - n.z, ml = Math.hypot(mx, my, mz);
        if (ml > 1e-4) {
          const t = E.tir(L, n.x, n.y, n.z, mx / ml, my / ml, mz / ml, ml + 0.07);
          if (t < ml + 0.07) {
            if (n.impact) hit = true;
            else {
              const q = E.hitN, vn = n.vx * q.x + n.vy * q.y + n.vz * q.z, f = Math.abs(q.y) > 0.6 ? 0.62 : 0.8;
              if (vn < 0) { const r = vn * (Math.abs(q.y) > 0.6 ? 0.32 : 0.45); if (vn < -1.2) AU.nadeBounce(Math.hypot(P.x - n.x, P.z - n.z), -vn); n.vx = (n.vx - vn * q.x) * f - r * q.x; n.vy = (n.vy - vn * q.y) * f - r * q.y; n.vz = (n.vz - vn * q.z) * f - r * q.z; }
              const u = Math.max(0, t - 0.07) / ml; nx = n.x + mx * u + q.x * 0.004; ny = Math.max(0.09, n.y + my * u + q.y * 0.004); nz = n.z + mz * u + q.z * 0.004;
            }
          }
        }
        if (n.y < L.wallH && ny >= L.wallH - 0.1 && L.ceil[Math.floor(nz / CELL) * L.W + Math.floor(nx / CELL)]) { ny = L.wallH - 0.1; n.vy = -Math.abs(n.vy) * 0.3; if (n.impact) hit = true; }
        if (n.impact) for (const e of enemies) if (!e.dead && Math.hypot(e.x - nx, e.z - nz) < 0.7 && ny < e.y + 2) hit = true;
        n.x = nx; n.y = ny; n.z = nz;
      }
      n.m.position.set(n.x, n.y, n.z);
      n.m.rotation.x += dt * 8;
      n.blink.visible = Math.sin(n.t * (n.fuse < 0.8 ? 40 : 14)) > 0;
      if (hit || n.fuse <= 0) {
        if (G.mode !== 'guest') { explode(n.x, Math.max(0.3, n.y), n.z, n.big ? 6 : 5.2, n.big ? 150 : 120, n.by, n.id); }
        else if (n.fuse < -0.6) { scene.remove(n.m); nades.splice(i, 1); }
        if (G.mode !== 'guest') { scene.remove(n.m); const j = nades.indexOf(n); if (j >= 0) nades.splice(j, 1); }
      }
    }
  }

  /* ================================================================ marques (ping, roquettes) */
  const marks = [];
  const ringT = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.strokeStyle = '#fff'; x.lineWidth = 10; x.beginPath(); x.arc(64, 64, 54, 0, 7); x.stroke(); x.lineWidth = 6; x.beginPath(); x.arc(64, 64, 26, 0, 7); x.stroke(); const t = new T.CanvasTexture(c); return t; })();
  function addMark(m) {
    if (m.rocket) {
      const s = new T.Mesh(new T.PlaneGeometry(6.4, 6.4), new T.MeshBasicMaterial({ map: ringT, color: new T.Color(4, 0.3, 0.2), transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
      s.rotation.x = -Math.PI / 2; s.position.set(m.x, 0.06, m.z); scene.add(s);
      marks.push({ s, t: m.rocket, rocket: true });
      return;
    }
    if (m.e != null) { const e = byId.get(m.e); if (e) { e.pingT = 7; AU.ping(); if (m.by !== G.me) toast(NAMES[m.by] + ' a marqué : ' + e.K.name); return; } }
    const s = new T.Sprite(new T.SpriteMaterial({ map: MD.iconTex('ping'), depthTest: false, transparent: true, fog: false }));
    s.scale.set(0.5, 0.5, 1); s.position.set(m.x, m.y + 0.4, m.z); s.renderOrder = 22;
    scene.add(s);
    marks.push({ s, t: 7, by: m.by });
    AU.ping();
    if (m.by !== G.me) toast(NAMES[m.by] + ' a marqué un endroit.');
  }

  /* ================================================================ hôte : simulation */
  function players() {
    const out = [{ idx: G.me, x: P.x, z: P.z, down: P.down || P.out, mv: P.mv, run: P.run, inv: P.inv, vis: P.vis }];
    if (G.mode === 'host' && net.connected && R.seen) out.push({ idx: R.idx, x: R.tx, z: R.tz, down: R.down || R.out, mv: R.mv, run: R.run, inv: 0, vis: R.vis });
    return out;
  }
  const solo = () => G.mode === 'solo' || !net.connected;
  const inZone = (id, x, z) => (G.L.zones[id] || []).some((e) => Math.abs(x - e.x) < CELL * 0.6 && Math.abs(z - e.z) < CELL * 0.6);

  function hostReq(from, m) {
    const W = G.W, L = G.L;
    if (!W || W.ended) return;
    const pos = from === G.me ? P : R ? { x: R.tx, z: R.tz } : P;
    switch (m.t) {
      case 'use': hUse(from, m.id); break;
      case 'hold': {
        const k = m.id;
        const h = (W.holders[k] = W.holders[k] || new Set());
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
        if (m.st) etat(e, m.st, DUREE_ETAT[m.st] || 2.5, from);
        if (m.r && !e.K.veh && !e.K.turret && !e.K.boss) { e.rx = (e.rx || 0) + m.dx * m.r * 5; e.rz = (e.rz || 0) + m.dz * m.r * 5; }
        const mb = m.mb && arrache(e, m, from); if (e.dead) break;
        blesse(e, mb && mb.jb ? Math.max(m.d, e.hp + 1) : m.d, from, pos, { jb: mb ? mb.jb : undefined, dx: m.dx || 0, dz: m.dz || 0, tete: m.z, gel: m.st === 'gel' ? 1 : undefined, ph: m.st === 'photo' ? 1 : undefined, fort: GROS[m.w] ? 1 : 0, pres: Math.hypot(e.x - pos.x, e.z - pos.z) < (GROS[m.w] ? 5 : 2.5) ? 1 : 0 });
        break;
      }
      case 'hitb': { const e = ent(m.id); if (!e || e.gone || e.t !== 'barrel') break; e.hp -= m.d; if (e.hp <= 0) barrelBoom(e, from); break; }
      case 'take': {
        const e = byId.get(m.id); if (!e || e.dead || e.st === 'combat' || e.K.boss) break;
        if (Math.hypot(e.x - pos.x, e.z - pos.z) > 2.6) break;
        killEnemy(e, from, true);
        break;
      }
      case 'revive': emit({ k: 'revive', to: m.to }); break;
      case 'noise': noise(m.x, m.z, m.r, from, m.soft); break;
      case 'fete': MAU.demande(m, from); break;
      case 'proj': emit({ k: 'proj', id: W.nadeId++, g: m.g, p: m.p, v: m.v, n: m.n, d: m.d, by: from }); noise(pos.x, pos.z, MAU.BPROJ[m.g] || 12, from); break;
      case 'nade': {
        if (m.impact) { emit({ k: 'nade', id: W.nadeId++, p: m.p, v: m.v, fuse: 4, impact: true, by: from }); noise(pos.x, pos.z, 26, from); }
        else emit({ k: 'nade', id: W.nadeId++, p: m.p, v: m.v, fuse: 2.2, by: from });
        break;
      }
      case 'throw': {
        const c = W.carry[from]; if (!c) break;
        const d = Math.hypot(m.dx, m.dz) || 1, dx = m.dx / d, dz = m.dz / d;
        const lim = E.rayWorld(L, m.x, 0.8, m.z, dx, 0, dz, 5);
        const t = Math.max(0, Math.min(4.6, lim - 0.6));
        const x = m.x + dx * t, z = m.z + dz * t;
        emit({ k: 'carry', who: from, bag: null });
        if (inZone('exit', x, z)) secure(c.v);
        else emit({ k: 'drop', id: W.nextEnt++, et: 'loot', bag: c.bag, v: c.v, x, z });
        break;
      }
      case 'ping': emit({ k: 'ping', x: m.x, y: m.y, z: m.z, e: m.e, by: from }); break;
      case 'scan': emit({ k: 'scan', x: m.x, z: m.z, by: from }); break;
      case 'down': { W.downs++; const c = W.carry[from]; if (c) { emit({ k: 'carry', who: from, bag: null }); emit({ k: 'drop', id: W.nextEnt++, et: 'loot', bag: c.bag, v: c.v, x: pos.x, z: pos.z }); } break; }
    }
  }
  // un gros calibre a frappé un bras ou une jambe : l'hôte décide si le membre part. Une jambe tue ; sans un bras, l'ennemi lâche tout et se vide
  function arrache(e, m, from) {
    if (e.friendly || e.K.veh || e.K.fly || e.K.turret || !e.model.userData.ecl) return null; const reste = e.hp - m.d * MAU.faible(e), dur = e.K.boss || e.kind === 'h' || e.kind === 'w'; if (dur && reste > (e.K.boss ? 0 : 0.5 * e.max)) return null;
    let r = null; for (const [k, niv] of m.mb) { e.mb = e.mb || {}; if (e.mb[k] != null && e.mb[k] <= niv) continue; e.mb[k] = niv; emit({ k: 'memb', id: e.id, m: k, n: niv, dx: m.dx, dz: m.dz, v: k[0] === 'b' && reste > 0 ? 1 : 0 }); r = r || {}; if (k[0] === 'j') r.jb = k.slice(-1); else if (reste > 0 && !e.K.boss && !(e.saigne > 0)) { e.saigne = 3.3; e.sBy = from; e.sD = { dx: m.dx, dz: m.dz }; e.sus = 1; e.st = 'combat'; } }
    return r;
  }
  function vacille(e, dt) { // il recule, titube, puis s'écroule
    e.saigne -= dt; e.aimAt = -1; const t = 3.3 - e.saigne, a = Math.atan2(e.sD.dx, e.sD.dz) + 0.9 * Math.sin(t * 2.3 + e.id), v = t < 0.35 ? 1.7 : t < 2.6 ? 0.75 : 0.25; e.moving = true; step(e, Math.sin(a), Math.cos(a), v, dt); e.yaw += Math.sin(t * 3.1 + e.id * 2) * dt * 0.7;
    if (e.saigne <= 0) killEnemy(e, e.sBy, false, { dx: +(e.sD.dx * 0.3).toFixed(2), dz: +(e.sD.dz * 0.3).toFixed(2), exs: 1 });
  }
  function blesse(e, d, from, pos, cause) {
    if (G.W.stand) emit({ k: 'dgt', n: Math.round(Math.min(d, 9999)), by: from, z: cause && cause.tete ? 1 : 0 });
    if (e.hp > 0) d *= MAU.faible(e);
    e.hp -= d;
    if (!e.friendly && e.st !== 'combat') { e.st = 'combat'; e.sus = 1; e.combatT = 0.6; e.last = { x: pos.x, z: pos.z }; e.alertT = 1.5; }
    if (e.kind === 'B') bossPhase(e);
    if (e.hp <= 0) killEnemy(e, from, false, cause);
  }
  // paralysie électrique ou brûlure : décidée par l'hôte, montrée partout
  const DUREE_ETAT = { choc: 1.1, gel: 1.8, lent: 1.6, son: 0.8, acide: 2.7, bouil: 2.2, photo: 2.2, oeil: 6 };
  function etat(e, st, t, by) { if (e.dead) return; if (st === 'feu' && e.feuT > t - 0.4) return; if ((st === 'acide' || st === 'bouil') && e.brule > t - 0.4) return; if (st === 'lent') { if (e.K.turret && e.friendly) return; const neuf = !(e.lentT > t - 0.5); e.lentT = t; if (!neuf) return; } else if (st === 'gel') { if (e.K.veh) return; if (e.K.boss) { e.lentT = t; } else e.stunT = Math.max(e.stunT || 0, t); } else if (st === 'photo') { if (e.K.veh) return; if (e.K.boss) { e.lentT = t; st = 'lent'; } else e.stunT = Math.max(e.stunT || 0, t); } else if (st === 'oeil') { if (e.friendly) return; } else if (st === 'son') { if (!e.K.boss && !e.K.veh) e.stunT = Math.max(e.stunT || 0, t); } else if (st === 'choc') { e.stunT = e.K.boss || e.K.veh ? 0.25 : t; } else { e.brule = t; e.bruleur = by; e.bT = 0.3; } emit({ k: 'etat', id: e.id, s: st, d: t }); }
  MAU.lie({
    P: () => P, ennemis: () => enemies, volumes: hitVolumes, hote: () => G.mode !== 'guest', libre: () => !!G.L.libre,
    voit: (...a) => E.los(G.L, ...a), rayon: (...a) => E.tir(G.L, ...a), normale: () => E.hitN,
    emit: (m) => emit(m), dit: (t) => toast(t), moi: () => G.me, marque: () => hitmark(false), blesse, etat, bruit: (x, z, r, by) => noise(x, z, r, by), sol: (x, y, z) => (G.L.libre ? G.L.sol(x, y, z) : 0),
    barils: (x, z, r, by, d) => { for (const b of G.L.barrels) if (!b.gone && b.hp > 0 && Math.hypot(b.x - x, b.z - z) < r) { b.hp -= d; if (b.hp <= 0) barrelBoom(b, by); } },
    piqure: (q, e) => { emit({ k: 'finp', id: q.id, i: q.i }); if (q.by === G.me) hitmark(false); blesse(e, q.d * (e.K.veh ? 0.4 : e.K.armor || 1), q.by, { x: q.p.x, z: q.p.z }, { dx: q.v.x / 9, dz: q.v.z / 9, fort: 0 }); },
    impactFeu: (q) => {
      const L = G.L, x = q.p.x, h = Math.max(0.15, q.p.y), z = q.p.z, y = L.libre ? L.sol(x, h, z) : 0; emit({ k: 'feu', id: q.id, x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2), h: +h.toFixed(2), by: q.by, sol: h - y < 2.4 });
      for (const e of enemies) { if (e.dead || e.friendly) continue; const ey = e.K.veh || e.K.fly ? hitVolumes(e)[0][0] : 1.1, d = Math.hypot(e.x - x, ey - h, e.z - z); if (d > 2.7 || (e !== q.e && !E.los(L, x, h + 0.1, z, e.x, ey, e.z))) continue; etat(e, 'feu', 2.6, q.by); blesse(e, q.d * (e === q.e ? 1 : 1 - d / 3.4) * (e.K.veh ? 1.3 : 1), q.by, { x, z }, { dx: +((e.x - x) || q.v.x * 0.05).toFixed(2), dz: +((e.z - z) || q.v.z * 0.05).toFixed(2), fort: 1, pres: 0 }); if (q.by === G.me) hitmark(false); }
      for (const b of L.barrels) if (!b.gone && Math.hypot(b.x - x, b.z - z) < 1.9) { b.hp = 0; barrelBoom(b, q.by); }
      noise(x, z, 20, q.by);
    },
    brule: (f) => { for (const e of enemies) if (!e.dead && !e.friendly && !e.K.fly && Math.hypot(e.x - f.x, e.z - f.z) < f.r) etat(e, f.st || 'feu', 1.8, f.by); for (const p of players()) if (!p.down && f.s && Math.hypot(p.x - f.x, p.z - f.z) < f.r * 0.7) dealDamage(p.idx, 3, f.x, f.z, 'boom'); },
  });
  function secure(v) { const W = G.W; W.secured++; W.cash += v; emit({ k: 'secure', n: W.secured, cash: W.cash, v }); }
  // bruit : tirs (alerte immédiate) ou pas de course (soupçon)
  function noise(x, z, r, from, soft) {
    for (const e of enemies) {
      if (e.dead || e.st === 'combat' || e.friendly || e.K.veh) continue;
      const d = Math.hypot(e.x - x, e.z - z);
      if (d > r) continue;
      if (soft) { e.sus = Math.min(1, e.sus + 0.55); e.last = { x, z }; if (e.sus >= 1) enterCombat(e); else e.st = 'search'; }
      else { e.st = 'combat'; e.sus = 1; e.combatT = 0; e.last = { x, z }; e.lostT = 0; e.alertT = 1.5; }
    }
  }
  function bossPhase(e) {
    const W = G.W, f = e.hp / e.max;
    if (W.bossPhase === 0 && f < 0.66) { W.bossPhase = 1; emit({ k: 'say', who: 'BARON', text: 'Gardes ! Occupez-vous de ces deux rats !' }); W.waves.push({ tag: 'adds', kind: 'gqg', left: 5, every: 1.5, t: 0, i: 0 }); W.spawned.adds = true; }
    if (W.bossPhase === 1 && f < 0.33) { W.bossPhase = 2; emit({ k: 'say', who: 'BARON', text: "Vous croyez que ce livre changera quelque chose ? J'ACHÈTE cette ville !" }); W.waves.push({ tag: 'adds2', kind: 'hw', left: 4, every: 2, t: 0, i: 0 }); }
  }
  function killEnemy(e, by, silent, c) {
    const W = G.W;
    emit({ k: 'kill', id: e.id, by, silent: !!silent, c: c || null, x: +e.x.toFixed(2), z: +e.z.toFixed(2) });
    if (silent && by === G.me) prog.stats.takedowns++;
    if (e.K.veh) return;
    const drop = (et, extra) => { const id = W.nextEnt++; emit(Object.assign({ k: 'drop', id, et, x: e.x + (Math.random() - 0.5) * 0.6, z: e.z + (Math.random() - 0.5) * 0.6 }, extra || {})); };
    if (W.stand) return;
    if (e.drop) {
      const names = { keycard: "Carte d'accès du chef de la sécurité", baronKey: 'Clé de la salle forte du Baron' };
      drop('item', { item: e.drop, name: names[e.drop] || e.drop, model: e.drop === 'keycard' ? 'card' : 'key' });
      emit({ k: 'msg', text: 'Il a laissé tomber quelque chose…' });
    } else if (e.kind === 'B' && G.L.M.type === 'siege') drop('med');
    else if (Math.random() < (G.W.diff === 2 ? 0.2 : 0.3)) drop('ammo');
    else if (Math.random() < 0.08) drop('med');
  }
  function give(item) { const W = G.W; W.inv[item] = (W.inv[item] || 0) + 1; emit({ k: 'inv', inv: W.inv }); }

  function hUse(from, id) {
    const W = G.W, e = ent(id);
    if (!e || e.gone) return;
    switch (e.t) {
      case 'door': {
        if (e.open) return;
        if (e.hack) return;
        if (e.sig) { msgTo(from, e.lockedMsg || 'Verrouillé : il faut trouver le mécanisme.'); return; }
        if (e.need && (W.inv[e.need] || 0) < (e.n || 1)) {
          const have = W.inv[e.need] || 0;
          msgTo(from, 'Il faut ' + (DJ.INAME[e.need] || e.need).toLowerCase() + (e.n > 1 ? ` (${have}/${e.n})` : '') + '.');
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
          if (cnt >= e.count) W.S[e.sig] = true; else msgTo(from, ['Perdu…', 'Presque ! Encore une fois…', 'Encore !'][cnt % 3]);
          break;
        }
        if (e.on) return;
        e.onT = W.t;
        emit({ k: 'sw', id, on: true });
        if (e.dual) {
          const grp = G.L.ents.filter((x) => x && x.dual === e.dual);
          const win = solo() ? 15 : 2.5;
          if (grp.every((x) => x.on && W.t - x.onT <= win)) { W.S[e.dual] = true; grp.forEach((x) => (x.latched = true)); emit({ k: 'msg', text: 'Synchronisé !' }); }
          else msgTo(from, solo() ? "Vite, l'autre levier ! (15 s)" : "Actionnez l'autre EN MÊME TEMPS !");
        } else if (e.sig) W.S[e.sig] = true;
        break;
      }
      case 'term': if (e.jammed) { emit({ k: 'jam', id, on: false }); e.jamT = 9 + Math.random() * 8; } break;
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
        if (e.silver) { emit({ k: 'silver', msg: e.msg }); W.cash += 1500; }
        else { emit({ k: 'duck', n: e.duck, flag: e.flag, msg: e.msg }); W.cash += 2000; }
        emit({ k: 'cash', n: W.cash });
        break;
      }
      case 'loot': {
        if (W.carry[from]) { msgTo(from, 'Tu portes déjà un sac. Lance-le d\'abord.'); return; }
        emit({ k: 'gone', id });
        emit({ k: 'carry', who: from, bag: e.bag || 'gold', v: e.v || 2500 });
        break;
      }
      case 'supply': {
        e.used = e.used || {};
        if (e.used[from]) { msgTo(from, 'Déjà servi. La caisse se remplit entre deux vagues.'); return; }
        emit({ k: 'supply', id, who: from });
        if (e.kind === 'med') emit({ k: 'heal', to: from, n: 100 }); else emit({ k: 'ammo', to: from });
        break;
      }
      case 'fake': emit({ k: 'gone', id }); emit({ k: 'msg', text: NAMES[from] + ' a trouvé un passage secret !' }); break;
      case 'cash': emit({ k: 'gone', id }); W.cash += e.v || 250; emit({ k: 'cash', n: W.cash }); break;
      case 'med': emit({ k: 'gone', id }); emit({ k: 'heal', to: from }); break;
      case 'ammo': emit({ k: 'gone', id }); emit({ k: 'ammo', to: from }); break;
    }
  }
  function barrelBoom(e, by) {
    emit({ k: 'gone', id: e.id });
    explode(e.x, 0.8, e.z, 6, 140, by, null, true);
  }
  // explosion : dégâts sur l'hôte, effets chez tous
  function explode(x, y, z, r, dmg, by, nid, big) {
    const W = G.W, L = G.L;
    emit({ k: 'boom', x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2), big: !!big, id: nid });
    for (const e of enemies) {
      if (e.dead) continue;
      const ey = e.y + (e.K.veh === 'heli' ? 0 : e.K.veh ? ROADY + 0.6 : 1);
      const d = Math.hypot(e.x - x, ey - y, e.z - z);
      if (d > r + (e.K.veh ? 1.5 : 0)) continue;
      if (!e.K.veh && !E.los(L, x, y + 0.3, z, e.x, ey, e.z)) continue;
      e.hp -= dmg * (1 - d / (r + 2)) * (e.K.veh ? 1.4 : 1);
      if (e.st !== 'combat' && !e.friendly) { e.st = 'combat'; e.sus = 1; e.last = { x, z }; }
      if (e.kind === 'B') bossPhase(e);
      if (e.hp <= 0) killEnemy(e, by, false, { dx: +(e.x - x).toFixed(2), dz: +(e.z - z).toFixed(2), boum: 1, pres: d < 2.6 ? 1 : 0 });
    }
    for (const p of players()) {
      if (p.down) continue;
      const d = Math.hypot(p.x - x, 1 - y, p.z - z);
      if (d > r || !E.los(L, x, y + 0.3, z, p.x, 1.2, p.z)) continue;
      let n = dmg * (1 - d / r);
      if (by >= 0 && by != null) n *= 0.4; else n *= D().edmg * 0.8;
      dealDamage(p.idx, n, x, z, 'boom');
    }
    for (const b of L.barrels) if (!b.gone && Math.hypot(b.x - x, b.z - z) < r * 0.8) { b.hp = 0; W.pend = W.pend || []; if (!b.chain) { b.chain = true; W.pend.push({ t: 0.18, f: () => barrelBoom(b, by) }); } }
    noise(x, z, 32, by);
  }

  function setAlarm(on, lock, why) {
    const W = G.W;
    if (lock) W.alarmLock = true;
    if (!on && W.alarmLock) return;
    if (W.alarm === on && !lock) return;
    emit({ k: 'alarm', on, lock: W.alarmLock, why: why || null });
    if (on) W.lastSpot = W.t;
  }
  function runActions(list) {
    const W = G.W;
    for (const a of list || []) {
      if (a.say) emit({ k: 'say', who: a.say[0], text: a.say[1] });
      if (a.sayIf && W.flags[a.sayIf[0]]) emit({ k: 'say', who: a.sayIf[1], text: a.sayIf[2] });
      if ('alarm' in a) { if (a.alarm === 'lock') setAlarm(true, true); else setAlarm(a.alarm); }
      if (a.wave) { W.waves.push({ tag: a.wave.tag, kind: a.wave.kind, left: Math.ceil(a.wave.n * (W.n > 1 ? 1.3 : 1)), every: a.wave.every, t: 0.5, i: 0 }); W.spawned[a.wave.tag] = true; }
      if (a.sig) { if (Array.isArray(a.sig)) W.S[a.sig[0]] = a.sig[1]; else W.S[a.sig] = true; }
      if (a.msg) emit({ k: 'msg', text: a.msg });
    }
  }
  function condOk(c) {
    const W = G.W, L = G.L;
    if (!c || c.never) return false;
    if (c.or) return c.or.some(condOk);
    if (c.sig) return sigVal(c.sig);
    if (c.item) return (W.inv[c.item] || 0) >= (c.n || 1);
    if (c.secured) return W.secured >= c.secured;
    if (c.timer) return W.stageT >= c.timer;
    if (c.door) { const ds = L.byLetter[c.door] || []; return c.any ? ds.some((d) => d.open) : ds.length > 0 && ds.every((d) => d.open); }
    if (c.kills) return !!W.spawned[c.kills] && !enemies.some((e) => !e.dead && e.tag === c.kills) && !W.waves.some((w) => w.tag === c.kills && w.left > 0);
    if (c.zone || c.any) {
      const pl = players().filter((p) => !p.down);
      if (!pl.length) return false;
      const f = (p) => inZone(c.zone || c.any, p.x, p.z);
      return c.zone ? pl.every(f) : pl.some(f);
    }
    return false;
  }
  function setStage(i) {
    const W = G.W, M = G.L.M;
    W.stage = i; W.stageT = 0;
    const p = players().find((p) => !p.down);
    if (p && i > 0) setCp(p.x, p.z);
    emit({ k: 'stage', i });
    runActions(M.stages[i].start);
  }
  function setCp(x, z) { const W = G.W; if (W.cp && Math.hypot(W.cp.x - x, W.cp.z - z) < 1) return; emit({ k: 'cp', x: +x.toFixed(2), z: +z.toFixed(2) }); }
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
  function finishMission(extra) {
    const W = G.W;
    W.ended = true;
    emit(Object.assign({ k: 'end', spec: G.spec, time: Math.round(W.t), cash: W.cash, kills: W.kills, ducks: W.ducks.slice(), silver: W.silver, secured: W.secured, detected: W.detected, downs: W.downs, diff: W.diff }, extra || {}));
  }

  function spawnEnemy(kind, tag, hpK = 1) {
    const W = G.W, L = G.L, K = KIND[kind];
    if (enemies.filter((e) => !e.dead).length > (K.veh ? 9 : 18)) return false;
    const pl = players();
    let x, z, y;
    if (K.veh) {
      const cx = 8.5 * CELL;
      if (K.veh === 'heli') { x = cx; z = 72; y = 12; }
      else { x = cx + (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 7); z = 70 + Math.random() * 3; }
    } else {
      if (!L.spawners.length) return false;
      let cands = L.spawners.filter((s) => pl.every((p) => Math.hypot(p.x - s.x, p.z - s.z) > 9));
      if (!cands.length) cands = L.spawners;
      const s = cands[Math.floor(Math.random() * cands.length)];
      x = s.x + (Math.random() - 0.5); z = s.z + (Math.random() - 0.5);
    }
    const id = W.nextEnemy++;
    emit({ k: 'spawn', id, kind, x: +x.toFixed(2), z: +z.toFixed(2), y, tag, hp: Math.round(ehp(kind, W.n) * hpK) });
    const e = byId.get(id);
    const t = pl[Math.floor(Math.random() * pl.length)];
    e.last = { x: t.x, z: t.z };
    e.combatT = 0.5;
    if (K.veh) { e.lane = Math.random() < 0.5 ? -1 : 1; e.slotT = 0; }
    return true;
  }

  function hostUpdate(dt) {
    const W = G.W, L = G.L, M = L.M;
    if (W.ended) return;
    W.t += dt; W.stageT += dt; if (M.libre) return;
    const pl = players();
    if (W.pend) for (let i = W.pend.length - 1; i >= 0; i--) { const p = W.pend[i]; p.t -= dt; if (p.t <= 0) { W.pend.splice(i, 1); p.f(); } }
    // plaques de pression
    for (const e of L.plates) {
      const on = pl.some((p) => !p.down && Math.hypot(p.x - e.x, p.z - e.z) < 1.2);
      if (on) e.hold = solo() ? 20 : 0.6;
      else e.hold = Math.max(0, (e.hold || 0) - dt);
      W.S[e.sig] = e.hold > 0;
    }
    const win = solo() ? 15 : 2.5;
    for (const e of L.ents) if (e && e.t === 'switch' && e.dual && e.on && !e.latched && W.t - e.onT > win) emit({ k: 'sw', id: e.id, on: false });
    // terminaux, perceuses, portes à crocheter
    W.progT -= dt;
    const sendProg = W.progT <= 0;
    if (sendProg) W.progT = 0.2;
    for (const e of L.ents) {
      if (!e || (e.t !== 'term' && !(e.t === 'door' && e.hack)) || e.on || (e.t === 'door' && e.open)) continue;
      const h = W.holders[e.id];
      if (h) for (const i of [...h]) { const p = pl.find((q) => q.idx === i); if (!p || p.down || Math.hypot(p.x - e.x, p.z - e.z) > 3.4) h.delete(i); }
      const held = h && h.size > 0;
      const speed = held && [...h].some((i) => i === 0) ? 1.35 : 1; // NOX pirate plus vite
      if (e.t === 'term' && e.sync && !solo()) {
        const grp = L.ents.filter((x) => x && x.sync === e.sync);
        const all = grp.every((x) => x.on || (W.holders[x.id] && W.holders[x.id].size > 0));
        if (all) e.p += dt / e.time; else e.p = Math.max(0, e.p - dt * 0.6);
      } else if (e.t === 'term' && e.auto) {
        if (!e.started && held) { e.started = true; runActions(e.start); if (e.alarm) setAlarm(true); e.jamT = 10 + Math.random() * 6; }
        if (e.started && !e.jammed && pl.some((p) => !p.down && Math.hypot(p.x - e.x, p.z - e.z) < 14)) {
          e.p += dt / e.time;
          if (e.jam) { e.jamT -= dt; if (e.p < 0.93 && e.jamT <= 0) { e.jamT = (W.diff === 0 ? 14 : 9) + Math.random() * 8; emit({ k: 'jam', id: e.id, on: true }); } }
        }
      } else if (held) {
        if (e.alarm && !e.started) { e.started = true; setAlarm(true); }
        e.p += (dt / (e.time || e.hack)) * speed;
      }
      if (e.p >= 1) {
        e.p = 1;
        if (e.t === 'door') { e.forced = true; emit({ k: 'door', id: e.id, open: true }); }
        else {
          emit({ k: 'term', id: e.id });
          if (!e.sync || L.ents.every((x) => !x || x.sync !== e.sync || x.on)) W.S[e.sig] = true;
          else msgTo(G.me, "Terminal piraté. Il reste l'autre !");
          runActions(e.done);
        }
        if (W.holders[e.id]) W.holders[e.id].clear();
      } else if (sendProg && Math.abs(e.p - (e.pSent || 0)) > 0.001) { e.pSent = e.p; emit({ k: 'prog', id: e.id, p: +e.p.toFixed(3), s: e.started }); }
    }
    // piratage des tourelles (maintenir UTILISER derrière elles)
    for (const e of enemies) {
      if (e.dead || !e.K.turret || e.friendly) continue;
      const h = W.holders['e' + e.id];
      if (h) for (const i of [...h]) { const p = pl.find((q) => q.idx === i); if (!p || p.down || Math.hypot(p.x - e.x, p.z - e.z) > 2.8) h.delete(i); }
      if (h && h.size) {
        e.hackP += dt / ([...h].includes(0) ? 2 : 3);
        if (e.hackP >= 1) { e.friendly = true; emit({ k: 'turret', id: e.id }); h.clear(); }
      } else e.hackP = Math.max(0, e.hackP - dt * 0.5);
    }
    // portes commandées par des signaux
    for (const e of L.ents) {
      if (!e || e.t !== 'door' || !e.sig) continue;
      let want = sigVal(e.sig) || e.forced;
      if (e.latch !== false && e.open) want = true;
      if (e.forced && e.latch === false && !sigVal(e.sig)) want = e.open;
      if (want !== e.open) emit({ k: 'door', id: e.id, open: want });
    }
    // lasers
    for (const e of L.lasers) {
      if (!e.active) continue;
      for (const p of pl) {
        if (p.down || p.inv > 0) continue;
        if (Math.abs(p.x - e.x) < CELL * 0.5 && Math.abs(p.z - e.z) < CELL * 0.5) {
          e.lh = e.lh || {};
          if (W.t - (e.lh[p.idx] || -9) > 1.2) { e.lh[p.idx] = W.t; dealDamage(p.idx, 20 * D().edmg, e.x, e.z); msgTo(p.idx, 'Laser ! Ça brûle et ça sonne…'); setAlarm(true, false, 'laser'); }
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
        if (Math.abs(wrapA(Math.atan2(-dx, -dz) - e.yaw)) > 0.5) continue;
        if (!E.los(L, e.x, cy, e.z, p.x, 1.4, p.z)) continue;
        seen = true;
        e.seeT = (e.seeT || 0) + dt * (p.vis || 1) / D().react;
        if (e.seeT > 0.7) { if (!W.alarm) { emit({ k: 'msg', text: 'Une caméra vous a repérés !' }); setAlarm(true, false, 'cam'); } W.lastSpot = W.t; noise(p.x, p.z, 30); }
      }
      if (!seen) e.seeT = Math.max(0, (e.seeT || 0) - dt);
    }
    // ennemis
    for (const e of enemies) if (!e.dead) { if (e.K.veh) vehAI(e, dt, pl); else aiUpdate(e, dt, pl); }
    // vagues et renforts
    for (const w of W.waves) {
      if (w.left <= 0) continue;
      w.t -= dt;
      if (w.t <= 0) { const k = w.kind[w.i % w.kind.length]; if (spawnEnemy(k, w.tag, w.hpK) !== false) { w.left--; w.i++; } w.t = w.every; }
    }
    W.waves = W.waves.filter((w) => w.left > 0);
    if (W.alarm && M.reinf) {
      W.reinfT -= dt;
      if (W.reinfT <= 0) {
        W.reinfT = M.reinf.every * (W.diff === 0 ? 1.4 : W.diff === 2 ? 0.8 : 1);
        const n = enemies.filter((e) => !e.dead && e.tag === 'reinf').length;
        const mx = M.reinf.max + (W.n > 1 ? 1 : 0);
        const rk = () => M.reinf.kind[Math.floor(Math.random() * M.reinf.kind.length)];
        if (n < mx) { spawnEnemy(rk(), 'reinf'); if (n + 1 < mx) spawnEnemy(rk(), 'reinf'); }
      }
    }
    if (W.alarm && !W.alarmLock && W.t - W.lastSpot > 45) setAlarm(false);
    // sacs : sécurisés dans la zone de sortie
    for (const p of pl) { const c = W.carry[p.idx]; if (c && !p.down && inZone('exit', p.x, p.z)) { emit({ k: 'carry', who: p.idx, bag: null }); secure(c.v); } }
    for (const e of L.ents) if (e && e.dyn && e.t === 'loot' && !e.gone && inZone('exit', e.x, e.z)) { emit({ k: 'gone', id: e.id }); secure(e.v); }
    // points de contrôle
    for (const c of L.checkpoints) for (const p of pl) if (!p.down && Math.hypot(p.x - c.x, p.z - c.z) < 2) setCp(c.x, c.z);
    // mode Siège
    if (W.siege) siegeUpdate(dt);
    if (W.stand) standUpdate(dt);
    // course-poursuite : ravitaillement et roquettes
    if (M.type === 'chase') {
      W.supplyT -= dt;
      if (W.supplyT <= 0) {
        W.supplyT = 26 + Math.random() * 8;
        const cx = 7 + Math.floor(Math.random() * 3), cz = 12 + Math.floor(Math.random() * 7);
        if (L.solid[cz * L.W + cx] <= 0) { emit({ k: 'drop', id: W.nextEnt++, et: Math.random() < 0.6 ? 'ammo' : 'med', x: (cx + 0.5) * CELL, z: (cz + 0.5) * CELL }); emit({ k: 'msg', text: 'Lou : caisse de ravitaillement sur le plateau !' }); }
      }
    }
    // tous à terre ?
    if (pl.length && pl.every((p) => p.down)) {
      W.wipeT += dt;
      if (W.wipeT > 3.2) {
        W.wipeT = 0; W.wipes++;
        if (W.siege) { finishMission({ siegeWave: W.siege.wave }); return; }
        const lives = D().lives;
        if (lives !== Infinity && W.wipes > lives) { W.ended = true; emit({ k: 'fail', spec: G.spec, time: Math.round(W.t), cash: W.cash, kills: W.kills, diff: W.diff, reason: 'Trop d\'échecs : la Couronne vous a eus.' }); return; }
        const sp = W.cp || L.spawns[0][0];
        for (const e of enemies) { if (e.K.veh) continue; e.st = 'patrol'; e.last = null; e.sus = 0; e.combatT = 0; e.cool = 3; }
        for (const k in W.carry) W.carry[k] = null;
        if (!W.alarmLock) setAlarm(false);
        emit({ k: 'wipe', x: sp.x, z: sp.z, wipes: W.wipes, lives: lives === Infinity ? null : lives - W.wipes + 1 - 1 + 0 });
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
      const boss = enemies.find((e) => (e.kind === 'B' || e.kind === 'Z') && !e.dead);
      net.send({ t: 'snap', e: enemies.filter((e) => !e.dead).map((e) => [e.id, +e.x.toFixed(2), +e.z.toFixed(2), +e.yaw.toFixed(2), e.moving ? 1 : 0, e.shots, stCode(e), +e.y.toFixed(2), e.aimAt, +e.pitch.toFixed(2)]), b: boss ? +(boss.hp / boss.max).toFixed(3) : null });
    }
  }
  const stCode = (e) => (e.friendly ? 3 : e.st === 'combat' ? 2 : e.sus > 0.1 ? 1 : 0) + (e.alertT > 0 ? 4 : 0);

  // stand de tir : chaque cible revient à sa place trois secondes après sa chute
  function standUpdate(dt) {
    const W = G.W, C = G.L.M.cibles, r = W.stand.r;
    C.forEach(([kind, x, y, a], i) => {
      const q = (r[i] = r[i] || { t: 0.2 }), e = q.id != null ? byId.get(q.id) : null; if (e && !e.dead) return; if (e && !q.mort) { q.mort = true; q.t = 3; } q.t -= dt; if (q.t > 0) return;
      const id = (q.id = W.nextEnemy++); q.mort = false; emit({ k: 'spawn', id, kind, x: +(x * CELL).toFixed(2), z: +(y * CELL).toFixed(2), tag: 'cible', hp: Math.round(ehp(kind, 1)) }); const n = byId.get(id); n.va = a; n.ph = i * 1.3; n.yaw = Math.PI;
    });
  }
  function cibleUpdate(e, dt) { // elle marche d'un bord à l'autre et ne tire jamais
    e.st = 'patrol'; e.sus = 0; e.pitch = 0; e.ph += dt * (e.va ? 1.5 / e.va : 0); const tx = e.home.x + Math.sin(e.ph) * (e.va || 0), dx = tx - e.x, dz = e.home.z - e.z, d = Math.hypot(dx, dz); e.moving = d > 0.12;
    if (d > 0.04) { const v = Math.min(d, (e.K.fly ? 2.4 : 1.7) * dt); e.x += (dx / d) * v; e.z += (dz / d) * v; } const a = e.moving && !e.K.fly ? Math.atan2(-dx, -dz) : Math.PI; e.yaw += clamp(wrapA(a - e.yaw), -dt * 5, dt * 5);
  }
  function siegeUpdate(dt) {
    const W = G.W, S = W.siege;
    if (S.phase === 'inter') {
      S.t -= dt;
      if (S.t <= 0) {
        S.wave++;
        const wv = DJ.PROC.wave(S.wave);
        W.waves.push({ tag: 'sw', kind: wv.kinds, left: Math.ceil(wv.kinds.length * (W.n > 1 ? 1.35 : 1)), every: wv.every, t: 0.3, i: 0, hpK: wv.hpK });
        W.spawned.sw = true;
        S.phase = 'fight';
        emit({ k: 'siege', s: { wave: S.wave, phase: 'fight' } });
        setAlarm(true, true);
      }
    } else if (condOk({ kills: 'sw' })) {
      S.phase = 'inter'; S.t = 14;
      W.cash += 250 * S.wave; emit({ k: 'cash', n: W.cash });
      emit({ k: 'siege', s: { wave: S.wave, phase: 'inter', t: 14 } });
      for (const e of enemies) if (e.dead) e.model.visible = false;
    }
  }

  /* ---------------------------------------------------------------- IA */
  const eyeY = (e) => (e.K.fly ? e.y : e.K.turret ? 1.25 : 1.55 * e.s);
  function aiUpdate(e, dt, pl) {
    const K = e.K, W = G.W, L = G.L, Df = D();
    if (e.alertT > 0) e.alertT -= dt;
    if (e.brule > 0 && !e.friendly) { e.brule -= dt; e.bT -= dt; if (e.bT <= 0) { e.bT = 0.3; blesse(e, 6 * (K.boss ? 0.5 : 1), e.bruleur, e.last || e, { dx: 0, dz: 0, fort: 0 }); if (e.dead) return; } }
    if (e.lentT > 0) { e.lentT -= dt; dt *= K.boss ? 0.6 : 0.3; }
    if (e.happe > 0) { e.happe -= dt; e.moving = false; }
    if (e.rx || e.rz) { const k = Math.min(1, dt * 7); e.x += e.rx * dt; e.z += e.rz * dt; e.rx *= 1 - k; e.rz *= 1 - k; if (Math.abs(e.rx) + Math.abs(e.rz) < 0.05) e.rx = e.rz = 0; E.collide(L, e, 0.35); }
    if (e.happe > 0) return;
    if (e.saigne > 0) return vacille(e, dt);
    if (e.stunT > 0) { e.stunT -= dt; e.moving = false; e.cool = Math.max(e.cool || 0, 0.35); return; }
    if (W.stand) return cibleUpdate(e, dt);
    if (e.lan && (e.lan.t -= dt) <= 0) lacheNade(e);
    if (e.relT > 0) { e.relT -= dt; if (e.relT <= 0) e.ammo = K.mag; }
    if (e.friendly) return friendlyTurret(e, dt);
    let best = null, bd = 1e9;
    const fov = K.turret ? 0.9 : K.fly ? 1.3 : 1.05;
    for (const p of pl) {
      if (p.down) continue;
      const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz);
      if (d > K.range * (p.vis < 0.6 && e.st !== 'combat' ? 0.6 : 1)) continue;
      const inFov = (d < 2.5 && !K.turret) || Math.abs(wrapA(Math.atan2(-dx, -dz) - e.yaw)) < fov || (e.st === 'combat' && !K.turret);
      if (!inFov) continue;
      if (!E.los(L, e.x, eyeY(e), e.z, p.x, 1.45, p.z)) continue;
      if (d < bd) { bd = d; best = p; }
    }
    // découverte d'un corps
    if (!best && e.st !== 'combat' && !K.turret) {
      e.bodyT = (e.bodyT || 0) - dt;
      if (e.bodyT <= 0) {
        e.bodyT = 0.35;
        for (const o of enemies) {
          if (!o.dead || o.found || o.K.veh || o.K.fly || o.K.turret) continue;
          const dx = o.x - e.x, dz = o.z - e.z, d = Math.hypot(dx, dz);
          if (d > 12 || Math.abs(wrapA(Math.atan2(-dx, -dz) - e.yaw)) > fov || !E.los(L, e.x, eyeY(e), e.z, o.x, 0.4, o.z)) continue;
          o.found = true;
          e.last = { x: o.x, z: o.z };
          enterCombat(e);
          if (!W.alarm && L.M.reinf) { setAlarm(true, false, 'body'); emit({ k: 'msg', text: 'Un garde a trouvé un corps ! Alerte !' }); }
          break;
        }
      }
    }
    if (best) {
      if (e.st !== 'combat') {
        const rate = 1.3 * (best.vis || 1) * (bd < 5 ? 2.6 : bd < 10 ? 1.4 : 0.75) * (W.alarm ? 2 : 1) * (best.run ? 1.3 : 1) / Df.react;
        const before = e.sus;
        e.sus = Math.min(1, e.sus + dt * rate);
        if (before <= 0.1 && e.sus > 0.1) e.susSnd = true;
        e.last = { x: best.x, z: best.z };
        if (e.sus >= 1) enterCombat(e);
        else if (e.sus > 0.3) e.st = 'search';
      } else { e.last = { x: best.x, z: best.z }; e.lostT = 0; W.lastSpot = W.t; }
    } else if (e.st !== 'combat') e.sus = Math.max(0, e.sus - dt * 0.1);
    e.moving = false;
    if (K.turret) return turretAI(e, dt, best, bd);
    if (e.st === 'combat') {
      e.combatT += dt;
      if (!W.alarm && e.combatT > 4 && best && L.M.reinf) { setAlarm(true, false, 'guard'); emit({ k: 'msg', text: "Un garde a donné l'alerte !" }); }
      if (best) {
        const a = Math.atan2(-(best.x - e.x), -(best.z - e.z));
        e.yaw += clamp(wrapA(a - e.yaw), -dt * 5, dt * 5);
        e.pitch = 0;
        if (K.melee) {
          moveTo(e, best.x, best.z, K.spd, dt);
          e.cool -= dt;
          if (bd < 1.6 && e.cool <= 0) { e.cool = K.rate; e.shots++; e.model.userData.flashT = 0.25; dealDamage(best.idx, K.dmg * Df.edmg * (0.85 + Math.random() * 0.3), e.x, e.z, 'melee'); }
          return;
        }
        if (K.sniper) {
          if (bd < 7) step(e, Math.sin(e.yaw), Math.cos(e.yaw), K.spd, dt);
          e.aimAt = best.idx;
          e.aimT += dt;
          e.cool -= dt;
          if (e.aimT >= K.aimT * Df.react && e.cool <= 0) { e.aimT = 0; e.cool = K.rate; fireAt(e, best, bd, K); }
          return;
        }
        e.strT -= dt;
        if (e.strT <= 0) { e.strT = 1 + Math.random() * 2; e.strafe = Math.random() < 0.5 ? -1 : 1; }
        const pref = K.pref * (K.boss ? 1 : 1);
        if (bd > pref + 1) moveTo(e, best.x, best.z, K.spd, dt);
        else if (bd < pref * 0.5) step(e, Math.sin(e.yaw), Math.cos(e.yaw), K.spd * 0.6, dt);
        else step(e, Math.cos(e.yaw) * e.strafe, -Math.sin(e.yaw) * e.strafe, K.spd * (K.shield ? 0.3 : 0.45), dt);
        e.cool -= dt;
        if (e.relT <= 0 && e.cool <= 0 && Math.abs(wrapA(a - e.yaw)) < 0.3) fireAt(e, best, bd, K);
        // grenades
        if (K.nade) { e.nadeCD -= dt; if (e.nadeCD <= 0 && bd > 5 && bd < 16 && (K.boss ? W.bossPhase >= 1 : Math.random() < 0.3)) { throwNade(e, best); e.nadeCD = (K.boss ? 6 : 13) * (W.diff === 0 ? 2 : 1) + Math.random() * 4; } }
      } else {
        e.aimT = Math.max(0, e.aimT - dt); e.aimAt = -1;
        e.lostT += dt;
        if (K.nade && e.last && e.lostT > 2.5) { e.nadeCD -= dt; const d = Math.hypot(e.last.x - e.x, e.last.z - e.z); if (e.nadeCD <= 0 && d > 5 && d < 16 && W.diff > 0) { throwNade(e, e.last); e.nadeCD = 14 + Math.random() * 4; } }
        if (W.alarm && (!e.last || e.lostT % 5 < dt)) { const t = nearest(e, pl); if (t) e.last = { x: t.x, z: t.z }; }
        if (e.last && Math.hypot(e.last.x - e.x, e.last.z - e.z) > 1.5 && !K.sniper) {
          moveTo(e, e.last.x, e.last.z, K.spd * 0.9, dt);
          const a = Math.atan2(-(e.last.x - e.x), -(e.last.z - e.z));
          e.yaw += clamp(wrapA(a - e.yaw), -dt * 3, dt * 3);
        } else e.yaw += dt * 0.8;
        if (e.lostT > (W.alarm ? 25 : 12)) { e.st = 'patrol'; e.combatT = 0; e.last = null; e.sus = 0.2; }
      }
    } else if (e.st === 'search') {
      e.aimAt = -1;
      if (e.last && Math.hypot(e.last.x - e.x, e.last.z - e.z) > 1.2) {
        moveTo(e, e.last.x, e.last.z, K.spd * 0.55, dt);
        const a = Math.atan2(-(e.last.x - e.x), -(e.last.z - e.z));
        e.yaw += clamp(wrapA(a - e.yaw), -dt * 3, dt * 3);
      } else e.yaw += dt * 1.2;
      if (e.sus < 0.2) { e.st = 'patrol'; e.goal = null; }
      if (W.alarm) { const t = nearest(e, pl); if (t) { e.st = 'combat'; e.last = { x: t.x, z: t.z }; e.combatT = 0; } }
    } else {
      e.aimAt = -1;
      if (W.alarm) { const t = nearest(e, pl); if (t) { e.st = 'combat'; e.sus = 1; e.last = { x: t.x, z: t.z }; e.combatT = 0; } }
      e.wanderT -= dt;
      if (K.boss || K.sniper) { e.yaw += Math.sin(W.t * 0.4 + e.id) * dt * 0.5; return; }
      if (!e.goal || e.wanderT <= 0) {
        e.wanderT = 4 + Math.random() * 5;
        const hx = Math.floor(e.home.x / CELL), hz = Math.floor(e.home.z / CELL);
        e.goal = null;
        for (let k = 0; k < 8; k++) {
          const gx = hx + Math.round((Math.random() - 0.5) * 8), gz = hz + Math.round((Math.random() - 0.5) * 8);
          if (gx >= 0 && gz >= 0 && gx < L.W && gz < L.H && (K.fly ? L.solid[gz * L.W + gx] < 99 : !E.isSolid(L, gx, gz))) { e.goal = { x: (gx + 0.5) * CELL, z: (gz + 0.5) * CELL }; break; }
        }
      }
      if (e.goal && Math.hypot(e.goal.x - e.x, e.goal.z - e.z) > 0.6) {
        moveTo(e, e.goal.x, e.goal.z, K.spd * 0.42, dt);
        const a = Math.atan2(-(e.goal.x - e.x), -(e.goal.z - e.z));
        e.yaw += clamp(wrapA(a - e.yaw), -dt * 2.5, dt * 2.5);
      }
    }
  }
  function turretAI(e, dt, best, bd) {
    const K = e.K;
    if (best && (e.st === 'combat' || e.sus > 0.5)) {
      e.st = 'combat';
      const a = Math.atan2(-(best.x - e.x), -(best.z - e.z));
      e.yaw += clamp(wrapA(a - e.yaw), -dt * 2.2, dt * 2.2);
      e.pitch = Math.atan2(1.25 - 1.3, bd) ;
      e.cool -= dt;
      if (e.relT <= 0 && e.cool <= 0 && Math.abs(wrapA(a - e.yaw)) < 0.15) fireAt(e, best, bd, K);
    } else {
      if (!best && e.st === 'combat') { e.lostT += dt; if (e.lostT > 4) { e.st = 'patrol'; e.sus = 0; e.lostT = 0; } }
      e.yaw = e.baseYaw + Math.sin(G.W.t * 0.5 + e.id) * 1.0;
    }
  }
  function friendlyTurret(e, dt) {
    const L = G.L;
    let best = null, bd = 1e9;
    for (const o of enemies) {
      if (o.dead || o === e || o.friendly || o.K.veh) continue;
      const d = Math.hypot(o.x - e.x, o.z - e.z);
      if (d > 26 || d > bd) continue;
      if (!E.los(L, e.x, 1.25, e.z, o.x, eyeY(o) - 0.3, o.z)) continue;
      bd = d; best = o;
    }
    if (!best) { e.yaw += dt * 0.6; return; }
    const a = Math.atan2(-(best.x - e.x), -(best.z - e.z));
    e.yaw += clamp(wrapA(a - e.yaw), -dt * 3, dt * 3);
    e.cool -= dt;
    if (e.cool <= 0 && Math.abs(wrapA(a - e.yaw)) < 0.2) {
      e.cool = 0.18; e.shots++;
      enemyShotFx(e, { x: best.x, z: best.z, y: eyeY(best) - 0.3 });
      if (Math.random() < 0.6) { best.hp -= 9; if (best.st !== 'combat') { best.st = 'combat'; best.sus = 1; best.last = { x: e.x, z: e.z }; } if (best.hp <= 0) killEnemy(best, -1); }
    }
  }
  // véhicules de la course-poursuite (repère du camion)
  function vehAI(e, dt, pl) {
    const K = e.K, W = G.W, cx = 8.5 * CELL;
    e.slotT -= dt;
    if (K.veh === 'heli') {
      e.orb = (e.orb || 0) + dt * 0.22;
      e.tx = cx + Math.cos(e.orb) * 15; e.tz = 40 + Math.sin(e.orb) * 20; e.ty = 10 + Math.sin(e.orb * 2.3) * 1.5;
      W.rocketT -= dt;
      if (W.rocketT <= 0) {
        W.rocketT = W.diff === 2 ? 4 : 5.5;
        const t = pl[Math.floor(Math.random() * pl.length)];
        if (t && !t.down) {
          const x = t.x + (Math.random() - 0.5) * 2, z = t.z + (Math.random() - 0.5) * 2;
          emit({ k: 'rocket', x: +x.toFixed(2), z: +z.toFixed(2), t: 1.7 });
          W.pend = W.pend || []; W.pend.push({ t: 1.7, f: () => explode(x, 0.4, z, 3.6, 75, -1, null, true) });
        }
      }
    } else {
      if (e.slotT <= 0) {
        e.slotT = 4 + Math.random() * 4;
        const side = Math.random() < 0.55;
        if (side) { e.tx = cx + e.lane * (6.2 + Math.random() * 3); e.tz = 30 + Math.random() * 16; }
        else { e.tx = cx + (Math.random() - 0.5) * 8; e.tz = 52 + Math.random() * 10; }
      }
    }
    const tx = e.tx + Math.sin(W.t * 0.9 + e.id) * 1.2, tz = e.tz;
    const k = Math.min(1, dt * 0.8);
    let nx = e.x + clamp((tx - e.x) * k, -K.spd * dt, K.spd * dt), nz = e.z + clamp((tz - e.z) * k, -K.spd * dt, K.spd * dt);
    if (K.veh !== 'heli' && nz < 50 && Math.abs(nx - cx) < 5.6) nx = cx + Math.sign(nx - cx || e.lane) * 5.6;
    e.yaw = clamp((e.x - nx) * 2, -0.35, 0.35);
    e.moving = true;
    e.x = nx; e.z = nz;
    if (e.ty) e.y += (e.ty - e.y) * Math.min(1, dt);
    // tir
    e.cool -= dt;
    if (e.cool <= 0 && e.z < 66) {
      const t = nearest(e, pl);
      if (t) {
        const gy = K.veh === 'heli' ? e.y - 0.6 : ROADY + 1.8;
        if (E.los(G.L, e.x, gy, e.z, t.x, 1.4, t.z)) fireAt(e, t, Math.hypot(t.x - e.x, t.z - e.z), K);
        else e.cool = 0.4;
      }
    }
  }
  function throwNade(e, t) { // le geste d'abord ; la grenade part au lâcher (sauf si le lanceur meurt avant)
    e.lan = { t: 0.6, x: t.x, z: t.z }; e.cool = Math.max(e.cool, 1.2); emit({ k: 'lance', id: e.id });
  }
  function lacheNade(e) {
    const W = G.W, t = e.lan; e.lan = null;
    const tt = 1.15, g = 14, s = Math.sin(e.yaw), c = Math.cos(e.yaw);
    const x0 = e.x - c * 0.25 - s * 0.35, y0 = 1.95, z0 = e.z + s * 0.25 - c * 0.35;
    const vx = (t.x - x0) / tt, vz = (t.z - z0) / tt, vy = (0.1 - y0) / tt + 0.5 * g * tt;
    emit({ k: 'nade', id: W.nadeId++, p: [+x0.toFixed(2), y0, +z0.toFixed(2)], v: [+vx.toFixed(2), +vy.toFixed(2), +vz.toFixed(2)], fuse: 2.3, by: -1 });
  }
  function nearest(e, pl) { let b = null, bd = 1e9; for (const p of pl) { if (p.down) continue; const d = Math.hypot(p.x - e.x, p.z - e.z); if (d < bd) { bd = d; b = p; } } return b; }
  function enterCombat(e) {
    if (e.st !== 'combat') e.alertT = 1.6;
    e.st = 'combat'; e.combatT = 0; e.lostT = 0; e.sus = 1;
    for (const o of enemies) if (!o.dead && o !== e && !o.friendly && o.st !== 'combat' && !o.K.veh && Math.hypot(o.x - e.x, o.z - e.z) < 14) { o.st = 'combat'; o.sus = 1; o.combatT = 0; o.last = e.last; o.alertT = 1.6; }
  }
  function step(e, dx, dz, spd, dt) {
    const d = Math.hypot(dx, dz) || 1;
    e.x += (dx / d) * spd * dt; e.z += (dz / d) * spd * dt;
    for (const o of enemies) {
      if (o === e || o.dead || o.K.veh) continue;
      const ox = e.x - o.x, oz = e.z - o.z, od = Math.hypot(ox, oz);
      if (od < 0.75 && od > 0.001) { e.x += (ox / od) * (0.75 - od) * 0.5; e.z += (oz / od) * (0.75 - od) * 0.5; }
    }
    E.collide(G.L, e, 0.34, e.K.fly);
    e.moving = true;
  }
  function moveTo(e, tx, tz, spd, dt) {
    const L = G.L, fly = !!e.K.fly;
    const d = Math.hypot(tx - e.x, tz - e.z);
    if (d < 0.3) return;
    if (d < 14 && (fly ? E.passage(L, e.x, e.y, e.z, tx, e.y, tz) : E.passage(L, e.x, 0.6, e.z, tx, 0.6, tz) && clearPath(e, tx, tz))) { step(e, tx - e.x, tz - e.z, spd, dt); return; }
    const tcx = Math.floor(tx / CELL), tcz = Math.floor(tz / CELL);
    e.pathT -= dt;
    if (!e.path || e.pathT <= 0 || e.pathGoal !== tcx + ',' + tcz) {
      e.path = E.path(L, Math.floor(e.x / CELL), Math.floor(e.z / CELL), tcx, tcz, 2200, fly);
      e.pathT = 0.8 + Math.random() * 0.4; e.pathGoal = tcx + ',' + tcz;
    }
    if (!e.path || !e.path.length) { step(e, tx - e.x, tz - e.z, spd, dt); return; }
    const [px, pz] = e.path[0];
    const wx = (px + 0.5) * CELL, wz = (pz + 0.5) * CELL;
    if (Math.hypot(wx - e.x, wz - e.z) < 0.5) e.path.shift();
    step(e, wx - e.x, wz - e.z, spd, dt);
  }
  function clearPath(e, tx, tz) {
    const L = G.L, dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz);
    const nx = (-dz / d) * 0.33, nz = (dx / d) * 0.33;
    return E.passage(L, e.x + nx, 0.6, e.z + nz, tx + nx, 0.6, tz + nz) && E.passage(L, e.x - nx, 0.6, e.z - nz, tx - nx, 0.6, tz - nz);
  }
  function fireAt(e, p, d, K) {
    const Df = D();
    if (K.burst) { e.burst++; if (e.burst < K.burst) e.cool = K.veh ? 0.11 : 0.13; else { e.burst = 0; e.cool = (K.veh ? 1.6 : 1.2) + Math.random() * 0.6; } }
    else e.cool = K.rate * (0.8 + Math.random() * 0.5);
    if (K.mag && !K.boss && !K.veh) { e.ammo--; if (e.ammo <= 0) e.relT = K.rel; }
    e.shots++;
    let acc = K.acc * Df.eacc - d * 0.011 - (p.run ? 0.25 : p.mv ? 0.14 : 0) - (e.combatT < 1.0 && !K.sniper ? 0.35 : 0) - ((p.vis || 1) < 0.6 ? 0.1 : 0);
    if (K.sniper) acc = K.acc * Df.eacc * (p.run ? 0.45 : p.mv ? 0.7 : 1);
    acc = clamp(acc, 0.05, 0.92);
    enemyShotFx(e, p.idx === G.me ? null : p);
    if (Math.random() < acc) {
      let n = K.dmg * Df.edmg * (0.8 + Math.random() * 0.4);
      if (K.falloff) n *= 1 - Math.min(0.7, d / 20);
      dealDamage(p.idx, n, e.x, e.z, K.sniper ? 'sniper' : null);
    }
  }
  function dealDamage(idx, n, fx, fz, src) {
    if (idx === G.me) takeDamage(n, fx, fz, src);
    else if (G.mode === 'host') net.send({ t: 'ev', k: 'dmg', to: idx, n: +n.toFixed(1), fx: +fx.toFixed(1), fz: +fz.toFixed(1), src });
  }
  const _a = new T.Vector3(), _b = new T.Vector3();
  function enemyShotFx(e, target) {
    const u = e.model.userData;
    if (u.rider) u.rider.userData.flashT = 0.06; else u.flashT = 0.06;
    const d = pdist(e);
    const pan = clamp(Math.sin(wrapA(Math.atan2(-(e.x - P.x), -(e.z - P.z)) - P.yaw)) * -1, -1, 1);
    AU.shot(e.K.snd || 'enemy', d, pan);
    const gy = e.K.veh === 'heli' ? e.y - 0.6 : e.K.veh ? ROADY + 1.8 : e.K.fly ? e.y : e.K.turret ? 1.25 : 1.3 * e.s;
    _a.set(e.x - Math.sin(e.yaw) * 0.7, gy, e.z - Math.cos(e.yaw) * 0.7);
    if (target) _b.set(target.x + (Math.random() - 0.5), target.y != null ? target.y : 1.2, target.z + (Math.random() - 0.5));
    else _b.set(P.x + (Math.random() - 0.5) * 1.4, 1.1 + Math.random() * 0.7, P.z + (Math.random() - 0.5) * 1.4);
    GFX.tracer(_a, _b, e.K.sniper ? 0xff6050 : 0xffd080, e.K.sniper ? 2 : 1);
    GFX.flash(_a, 0xffb060, 18, 8, 0.06);
  }

  /* ================================================================ joueur local : dégâts, tir, actions */
  let laserG = null;
  const laserPool = [];
  function laserLine(i) {
    if (!laserG) { laserG = new T.Group(); scene.add(laserG); }
    if (!laserPool[i]) {
      const g = new T.BoxGeometry(0.018, 0.018, 1); g.translate(0, 0, 0.5);
      const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(5, 0.2, 0.15), transparent: true, opacity: 0.7, depthWrite: false, blending: T.AdditiveBlending }));
      m.frustumCulled = false; laserPool[i] = m; laserG.add(m);
    }
    return laserPool[i];
  }
  const req = (m) => { if (G.mode === 'guest') net.send(m); else hostReq(G.me, m); };
  const dirs = [];
  let dmgV = 0;
  function takeDamage(n, fx, fz, src) {
    if (!P || P.down || P.out || P.inv > 0 || !G.W || G.W.ended || G.W.stand) return;
    if (P.abT > 0 && P.ab === 1) n *= 0.4;
    if (P.armor > 0) { const a = Math.min(P.armor, n * 0.7); P.armor -= a; n -= a; AU.armorHit(); }
    P.hp -= n;
    P.lastDmg = now();
    dmgV = Math.min(1, dmgV + n / 35 + 0.15);
    dirs.push({ a: Math.atan2(-(fx - P.x), -(fz - P.z)), t: 1.2 });
    if (dirs.length > 5) dirs.shift();
    AU.hurt();
    GFX.shake(Math.min(0.6, n / 50) + (src === 'sniper' || src === 'boom' ? 0.3 : 0));
    if (P.hp <= 0) goDown(src);
  }
  function goDown(src) {
    if (DU.on) { P.hp = 0; DU.jeMeurs(src); return; }
    P.hp = 0;
    const W = G.W;
    if (solo() && P.adren > 0 && W.diff < 2) {
      P.adren = 0; P.hp = P.max * 0.35; P.inv = 2.5;
      toast('Adrénaline ! Tu te relèves… (une fois par point de contrôle)', true);
      AU.heart();
      return;
    }
    P.down = true; P.bleed = D().bleed; P.holding = null;
    if (P.reloadT > 0) P.reloadT = 0;
    req({ t: 'down' });
    toast(solo() ? 'À terre…' : 'À terre ! ' + NAMES[1 - G.me] + ' doit te réanimer.');
  }
  let dgS = 0, dgT = 0; // stand : total des dégâts du dernier coup (les plombs et les rebonds s'additionnent)
  function degats(m) { const t = now(); dgS = t - dgT < 0.45 ? dgS + m.n : m.n; dgT = t; const h = $('dgt'); h.textContent = dgS; h.classList.remove('on', 'z'); void h.offsetWidth; h.classList.add('on'); if (m.z) h.classList.add('z'); }
  // d'où vient un bruit, pour mes oreilles : distance et côté
  function ouie(q) { const x = q.x - P.x, z = q.z - P.z, d = Math.hypot(x, z); return { d, pan: d < 0.8 ? 0 : (x * Math.cos(P.yaw) - z * Math.sin(P.yaw)) / d * 0.8 }; }
  function impactSur(e, tete) { const m = e.K.veh || e.K.fly || e.K.turret, o = ouie(e); AU.touche(m ? 'metal' : 'chair', tete, o); return m ? null : o; }
  $('hm').addEventListener('animationend', (ev) => ev.currentTarget.classList.remove('on', 'k')); // sinon la croix resterait affichée
  function hitmark(kill, bruit) {
    const h = $('hm');
    h.classList.remove('on', 'k'); void h.offsetWidth; h.classList.add('on'); if (kill) h.classList.add('k');
    if (!kill && !bruit) AU.touche('chair', false, { d: 6 });
  }

  // volumes de tir des ennemis : [y, rayon, zone]
  function hitVolumes(e) {
    const K = e.K, s = e.s;
    if (K.veh === 'heli') return [[e.y, 2.2, 'veh']];
    if (K.veh === 'bike') return [[ROADY + 1.3, 0.45, 'head'], [ROADY + 0.8, 0.9, 'veh']];
    if (K.veh) return [[ROADY + 2.3, 0.32, 'head', -0.75, 0.1], [ROADY + 0.9, 1.25, 'veh', 0, -1.1], [ROADY + 0.9, 1.25, 'veh', 0, 1.1]];
    if (K.fly) return [[e.y, 0.4, 'torso']];
    if (K.turret) return [[1.25, 0.45, 'torso'], [0.6, 0.3, 'legs']];
    return [[1.63 * s, 0.16 * s, 'head'], [1.15 * s, 0.33 * s, 'torso'], [0.5 * s, 0.3 * s, 'legs']];
  }
  const _o = new T.Vector3(), _d = new T.Vector3(), _m = new T.Vector3(), _h = new T.Vector3(), _n = new T.Vector3();
  function fire() {
    const w = P.w, B = WEAP[w], s = wstat(w), a = P.ammo[w], L = G.L, mo = MAU.mode(w);
    if (P.reloadT > 0 || P.fireCD > 0 || P.swapT > 0 || P.lanT > 0) return false;
    const rage = P.abT > 0 && P.ab === 1;
    if (a.mag <= 0) { AU.empty(); P.fireCD = 0.3; startReload(); return; }
    if (B.monte) P.chauf = Math.min(1, (P.chauf || 0) + 0.055); P.tirT = now();
    P.fireCD = 60 / (B.rpm * (B.monte ? 1 + (B.monte - 1) * P.chauf : 1)) / (rage ? 1.35 : 1);
    if (!rage) a.mag--;
    camera.getWorldPosition(_o);
    const g = guns[w];
    if (g && g.userData.muzzle) { g.userData.muzzle.getWorldPosition(_m); _m.applyMatrix4(vCam.matrixWorldInverse); _m.applyMatrix4(camera.matrixWorld); } else _m.copy(_o);
    camera.getWorldDirection(_d);
    // aide à la visée (tactile) : légère correction vers une cible proche du réticule
    let assist = null;
    if (isTouch) {
      let best = 0.075 * (1 - 0.45 * (P.vk || 0));
      const precis = enemies.some((e) => { if (e.dead || e.friendly || !e.model.userData.ecl) return false; const m = MD.membre(e.model, _o.x, _o.y, _o.z, _d.x, _d.y, _d.z, 14, 0.9); if (!m) return false; for (const v of hitVolumes(e)) if (v[2] !== 'legs' && E.raySphere(_o.x, _o.y, _o.z, _d.x, _d.y, _d.z, e.x, v[0], e.z, v[1]) > 0) return false; return true; }); // le réticule est déjà sur un bras ou une jambe : on n'y touche pas
      if (!precis) for (const e of enemies) {
        if (e.dead || e.friendly) continue;
        const v = hitVolumes(e)[e.K.veh ? 1 : 1] || hitVolumes(e)[0];
        _h.set(e.x, v[0], e.z).sub(_o);
        const dist = _h.length(); if (dist > 45) continue;
        _h.normalize();
        const ang = Math.acos(clamp(_h.dot(_d), -1, 1));
        if (ang < best && E.los(L, _o.x, _o.y, _o.z, e.x, v[0], e.z)) { best = ang; assist = _h.clone(); }
      }
      if (assist) _d.lerp(assist, 0.75).normalize();
    }
    const vk = P.vk || 0, spread = B.lunette && vk > 0.9 ? (P.mv ? 0.004 : 0.0003) + (P.sol === false ? 0.02 : 0) : B.spread * (P.mv ? 1.5 : 1) * (P.run ? 2 : 1) * (1 + P.recoil * 5 * (1 - vk * 0.6)) * (isTouch ? 0.8 : 1) * (1 - vk * (B.pellets > 1 ? 0.3 : 0.78)) * (mo && mo.sp ? mo.sp : 1), perce = (mo && mo.perce) || B.pierce;
    P.arc = null;
    if (B.arc) tirArc(B, s, w);
    else if (B.onde) tirOnde(B, s, w);
    else if (B.proj && B.proj !== true) {
      const wall = E.tir(L, _o.x, _o.y, _o.z, _d.x, _d.y, _d.z, 1.2), k = Math.min(0.55, wall - 0.15); _h.copy(_o).addScaledVector(_d, k); _h.y -= 0.1; const [v0, vh] = MAU.VPROJ[B.proj];
      req({ t: 'proj', g: B.proj, n: B.n || 1, d: Math.round(s.dmg), p: [+_h.x.toFixed(2), +_h.y.toFixed(2), +_h.z.toFixed(2)], v: [_d.x * v0, _d.y * v0 + vh, _d.z * v0].map((x) => +x.toFixed(2)) }); P.lastShot = [_m.x, _m.y, _m.z, _h.x, _h.y, _h.z];
    } else if (B.proj) {
      const v = [_d.x * 26, _d.y * 26 + 2.5, _d.z * 26];
      req({ t: 'nade', impact: true, p: [+_o.x.toFixed(2), +(_o.y - 0.15).toFixed(2), +_o.z.toFixed(2)], v: v.map((x) => +x.toFixed(2)) });
    } else {
      const hits = {}, hm = {}; // hm : plombs reçus par chaque membre
      for (let k = 0; k < B.pellets; k++) {
        const dx = _d.x + (Math.random() - 0.5) * 2 * spread, dy = _d.y + (Math.random() - 0.5) * 2 * spread, dz = _d.z + (Math.random() - 0.5) * 2 * spread;
        const ln = Math.hypot(dx, dy, dz), ux = dx / ln, uy = dy / ln, uz = dz / ln;
        let wall = E.tir(L, _o.x, _o.y, _o.z, ux, uy, uz, L.libre ? 160 : 90);
        const wn = { x: E.hitN.x, y: E.hitN.y, z: E.hitN.z };
        // cibles touchées sur la trajectoire
        const cands = [];
        for (const e of enemies) {
          if (e.dead || e.friendly) continue;
          let bt = -1, bz = null;
          for (const v of hitVolumes(e)) {
            let cx = e.x, cz = e.z;
            if (v[3] || v[4]) { const c = Math.cos(e.yaw), sn = Math.sin(e.yaw); cx += (v[3] || 0) * c + (v[4] || 0) * sn; cz += -(v[3] || 0) * sn + (v[4] || 0) * c; }
            const t = E.raySphere(_o.x, _o.y, _o.z, ux, uy, uz, cx, v[0], cz, v[1]);
            if (t > 0 && t < wall && (bt < 0 || t < bt || (v[2] === 'head' && t < bt + 0.3))) { bt = t; bz = v[2]; }
          }
          // bras et jambes réels : un plomb dans le bras compte pour le bras, même hors du torse
          let mb = null; if (e.model.userData.ecl && bz !== 'head') { mb = MD.membre(e.model, _o.x, _o.y, _o.z, ux, uy, uz, wall); if (mb && bt < 0) { bt = mb.t; bz = mb.k[0] === 'b' ? 'bras' : 'legs'; } }
          if (bt > 0) cands.push([bt, e, bz, mb]);
        }
        cands.sort((p, q) => p[0] - q[0]);
        let end = wall, blood = null;
        if (DU.on) { const t = DU.tir(_o.x, _o.y, _o.z, ux, uy, uz, wall, _h); if (t > 0) { end = t; blood = 'blood'; } }
        const maxPierce = perce === true ? 2 : perce || 1;
        for (let c = 0; c < Math.min(maxPierce, cands.length); c++) {
          const [t, e, zone, mb] = cands[c];
          const K = e.K;
          // bouclier : bloque les tirs de face sur le corps
          if (K.shield && zone !== 'head' && e.st !== 'dead' && !e.ampute) {
            const fwdX = -Math.sin(e.yaw), fwdZ = -Math.cos(e.yaw);
            if (fwdX * -ux + fwdZ * -uz > 0.35 && !perce) {
              end = t; _h.set(_o.x + ux * t, _o.y + uy * t, _o.z + uz * t);
              GFX.fxImpact(_h, _n.set(-ux, 0, -uz), 'shield'); if (k === 0) AU.ricochet(t); blood = 'shield';
              break;
            }
          }
          let d = s.dmg * (mo ? mo.d : 1);
          if (zone === 'head') d *= K.headK || (K.veh ? 3 : 2.4);
          else if (zone === 'legs' || zone === 'bras') d *= 0.75;
          if (zone === 'veh') d *= 0.55;
          if (K.armor && zone !== 'head') d *= K.armor;
          if (w === 'shotgun' || B.chute) d *= Math.max(0.3, 1 - t / (B.chute || 18));
          if (e.st !== 'combat' && !K.veh && !K.boss) d *= 1.6; // attaque surprise
          hits[e.id] = (hits[e.id] || 0) + d; if (mb && GROS[w]) { const q = (hm[e.id] = hm[e.id] || {}), z = (q[mb.k] = q[mb.k] || [0, 0, 0]); z[0]++; z[1] += d; z[2] += mb.niv; }
          end = t;
          _h.set(_o.x + ux * t, _o.y + uy * t, _o.z + uz * t);
          blood = K.veh || K.fly || K.turret ? 'metal' : 'blood';
          if (blood === 'metal') GFX.fxImpact(_h, _n.set(-ux, -uy, -uz), blood); else if (k < 3) DJ.GORE.touche(_h, { x: ux, y: uy, z: uz }, GROS[w] ? 1 : B.dmg > 24 ? 0.5 : 0.25, zone === 'head');
          e.model.userData.hurtT = 0.09; if (e.model.userData.ecl) MD.choc(e.model, ux, uz, GROS[w] ? 1.6 : 0.8);
          if (zone === 'head') hits[e.id + 't'] = 1;
        }
        // barils
        if (!blood || perce) for (const b of L.barrels) {
          if (b.gone) continue;
          const t = E.raySphere(_o.x, _o.y, _o.z, ux, uy, uz, b.x, 0.55, b.z, 0.5);
          if (t > 0 && t <= wall + 0.6 && t < end + 0.01) { req({ t: 'hitb', id: b.id, d: s.dmg }); end = t; blood = 'metal'; _h.set(_o.x + ux * t, _o.y + uy * t, _o.z + uz * t); GFX.fxImpact(_h, _n.set(-ux, -uy, -uz), 'metal'); break; }
        }
        _h.set(_o.x + ux * end, _o.y + uy * end, _o.z + uz * end);
        if (!blood && end < (L.libre ? 160 : 90)) {
          _n.set(wn.x, wn.y, wn.z);
          if (B.rayon) { MAU.brulure(_h, _n); if (Math.random() < 0.5) GFX.hole(_h, _n); } else if (!MAU.impact(w, _h, _n)) { GFX.fxImpact(_h, _n, 'metal'); GFX.hole(_h, _n); }
          if (k === 0 && Math.random() < 0.25) AU.impact(end);
        }
        if (B.rayon) { MAU.rayon(0, _m, _h); if (blood) MAU.brulure(_h, _n.set(-ux, -uy, -uz)); } else if (MAU.trait(w, k, _m, _h)); else if (k < 3) GFX.tracer(_m, _h, w === 'pistol' ? 0xffe0a0 : 0xffc060, w === 'lmg' || w === 'magnum' ? 1.6 : 1);
        if (k === 0) { P.lastShot = [_m.x, _m.y, _m.z, _h.x, _h.y, _h.z]; if (mo && mo.boum) req({ t: 'fete', a: 'cerise', d: Math.round((mo.boum * s.dmg) / B.dmg), p: [_h.x - ux * 0.12, _h.y - uy * 0.12, _h.z - uz * 0.12].map((v) => +v.toFixed(2)) }); }
      }
      for (const id in hits) {
        if (id.endsWith('t')) continue;
        const e = byId.get(+id), om = e && !e.dead ? impactSur(e, !!hits[id + 't']) : null;
        let mb; if (hm[id] && e && !hits[id + 't']) { const c = MD.membre(e.model, _o.x, _o.y, _o.z, _d.x, _d.y, _d.z, 60, 1.15), L2 = []; for (const k in hm[id]) { const [n, dg, nv] = hm[id][k]; if (B.pellets > 1 ? n >= 3 || (c && c.k === k && n * dg > 6 && Math.hypot(e.x - P.x, e.z - P.z) < 11) : dg > 45) L2.push([k, nv / n >= (B.pellets > 1 ? 0.8 : 0.5) ? 1 : 0, dg]); } if (L2.length) mb = L2.sort((p, q) => q[2] - p[2]).slice(0, 2).map((x) => [x[0], x[1]]); }
        req({ t: 'hit', id: +id, d: Math.round(hits[id]), mb, w, z: hits[id + 't'] ? 1 : 0, dx: +_d.x.toFixed(2), dz: +_d.z.toFixed(2), r: B.recul || 0, st: (mo && mo.st) || B.st });
        if (e && !e.dead) { if (e.hp - hits[id] <= 0 && G.mode === 'guest') hitmark(true); else { hitmark(false, true); if (om) AU.mal(e, om); } if (G.mode === 'guest') e.hp -= hits[id]; }
      }
    }
    // bruit
    if (B.sil) req({ t: 'noise', x: +P.x.toFixed(1), z: +P.z.toFixed(1), r: B.noise, soft: true });
    else { P.noiseT = (P.noiseT || 0); if (now() - P.noiseT > 0.4) { P.noiseT = now(); req({ t: 'noise', x: +P.x.toFixed(1), z: +P.z.toFixed(1), r: B.noise }); } }
    // effets
    AU.shot(w, 0, 0);
    if (!B.col && !P.lu) GFX.fxMuzzle(_m, _d, GROS[w] ? 1.7 : 1);
    GFX.flash(_m, B.col || 0xffb060, B.fl || (B.sil ? 10 : B.rayon ? 16 : 34), 9, B.col ? 0.1 : 0.05);
    if (g) g.userData.t = 0;
    mflash.visible = !B.col; mflash.userData.t = 0.05; mflash.rotation.z = Math.random() * 6;
    if (g && g.userData.muzzle) { g.userData.muzzle.getWorldPosition(mflash.position); }
    P.kick = Math.min(1, P.kick + 0.5);
    P.recoil = Math.min(0.3, P.recoil + B.kick);
    P.pitch = clamp(P.pitch + B.kick * (isTouch ? 0.4 : 0.8) * (1 - 0.35 * (P.vk || 0)), -1.45, 1.45);
    P.yaw += (Math.random() - 0.5) * B.kick * 0.5;
    GFX.shake(B.kick * 2.5);
    if (P.lastShot) net.connected && net.send({ t: 'shot', w, a: P.lastShot.map((v) => +v.toFixed(2)), b: P.arc || undefined, x: (mo && mo.k) || undefined });
    if (a.mag === 0 && !rage) setTimeout(() => P && P.ammo[w].mag === 0 && startReload(), 180);
  }
  function startReload() {
    const w = P.w, s = wstat(w), a = P.ammo[w];
    if (P.reloadT > 0 || P.lanT > 0 || a.mag >= s.mag || a.res <= 0 || P.down) return;
    P.reloadT = s.reload; P.reloadMax = s.reload;
    AU.reload(s.reload, w);
  }
  // la Murène : l'éclair cherche une cible dans un cône puis saute de proche en proche
  function tirArc(B, s, w) {
    const L = G.L, viv = enemies.filter((e) => !e.dead && !e.friendly), haut = (e) => hitVolumes(e)[e.K.veh || e.K.fly ? 0 : 1][0], pts = [_m.x, _m.y, _m.z]; let c = null, bd = 1e9;
    const mur = E.tir(L, _o.x, _o.y, _o.z, _d.x, _d.y, _d.z, 17);
    for (const e of viv) { const y = haut(e); _h.set(e.x - _o.x, y - _o.y, e.z - _o.z); const d = _h.length(); if (d > 17) continue; const a = Math.acos(clamp(_h.dot(_d) / d, -1, 1)), lim = Math.max(P.vk > 0.5 ? 0.09 : 0.17, Math.atan(0.7 / d)); if (a > lim) continue; const q = d + a * 40; if (q < bd && E.los(L, _o.x, _o.y, _o.z, e.x, y, e.z)) { bd = q; c = e; } }
    let baril = null; if (!c) for (const b of L.barrels) { if (b.gone) continue; const t = E.raySphere(_o.x, _o.y, _o.z, _d.x, _d.y, _d.z, b.x, 0.55, b.z, 0.6); if (t > 0 && t < mur + 0.6) baril = b; }
    if (c) {
      const vu = new Set(); let k = 0, p = c;
      while (p && k < 4) {
        vu.add(p); const y = haut(p); pts.push(p.x, y, p.z); const d = Math.round(s.dmg * [1, 0.7, 0.5, 0.35][k] * (p.st !== 'combat' && !p.K.veh && !p.K.boss ? 1.5 : 1)); p.model.userData.hurtT = 0.12;
        req({ t: 'hit', id: p.id, d, w, z: 0, dx: +_d.x.toFixed(2), dz: +_d.z.toFixed(2), st: 'choc' }); if (G.mode === 'guest') { hitmark(p.hp - d <= 0); p.hp -= d; } else hitmark(false);
        let n = null, nd = 6; for (const e of viv) { if (vu.has(e) || e.dead) continue; const q = Math.hypot(e.x - p.x, e.z - p.z); if (q < nd && E.los(L, p.x, y, p.z, e.x, haut(e), e.z)) { nd = q; n = e; } } p = n; k++;
      }
    } else if (baril) { pts.push(baril.x, 0.6, baril.z); req({ t: 'hitb', id: baril.id, d: s.dmg }); }
    else { const t = Math.min(mur, 11); _h.copy(_o).addScaledVector(_d, t); pts.push(_h.x, _h.y, _h.z); if (mur < 11) { _n.set(E.hitN.x, E.hitN.y, E.hitN.z); GFX.fxImpact(_h, _n, 'metal'); } }
    MAU.eclair(pts); P.arc = pts.slice(6).map((v) => +v.toFixed(2)); P.lastShot = pts.slice(0, 6);
  }
  // la Diva : l'onde balaie un cône, traverse les corps et repousse tout le monde
  function tirOnde(B, s, w) {
    const L = G.L, D = B.portee || 13, [al, av] = B.angle || [0.40, 0.26], haut = (e) => hitVolumes(e)[e.K.veh || e.K.fly ? 0 : 1][0], mur = E.tir(L, _o.x, _o.y, _o.z, _d.x, _d.y, _d.z, D); let n = 0, mort = false;
    for (const e of enemies) {
      if (e.dead || e.friendly) continue; const y = haut(e); _h.set(e.x - _o.x, y - _o.y, e.z - _o.z); const d = _h.length(); if (d > D) continue; const a = Math.acos(clamp(_h.dot(_d) / d, -1, 1)), lim = Math.max(P.vk > 0.5 ? av : al, Math.atan(0.8 / d)); if (a > lim || !E.los(L, _o.x, _o.y, _o.z, e.x, y, e.z)) continue;
      const k = (1 - 0.55 * (d / D)) * (1 - 0.35 * (a / lim)), l = Math.hypot(_h.x, _h.z) || 1, D_ = Math.round(s.dmg * k * (e.K.veh ? 0.7 : 1) * (e.st !== 'combat' && !e.K.veh && !e.K.boss ? 1.4 : 1)); n++; e.model.userData.hurtT = 0.09; if (e.model.userData.ecl) MD.choc(e.model, _h.x / l, _h.z / l, 1.7);
      req({ t: 'hit', id: e.id, d: D_, w, z: 0, dx: +(_h.x / l).toFixed(2), dz: +(_h.z / l).toFixed(2), r: B.recul * (1 - d / 20), st: B.st || 'son' }); if (e.hp - D_ <= 0) mort = true; if (G.mode === 'guest') e.hp -= D_;
    }
    if (n) hitmark(G.mode === 'guest' && mort);
    for (const b of L.barrels) { if (b.gone) continue; _h.set(b.x - _o.x, 0.6 - _o.y, b.z - _o.z); const d = _h.length(); if (d < 10 && _h.dot(_d) / d > 0.92 && E.los(L, _o.x, _o.y, _o.z, b.x, 0.9, b.z)) req({ t: 'hitb', id: b.id, d: s.dmg }); }
    MAU.onde(_m, _d, w); _h.copy(_m).addScaledVector(_d, Math.min(mur, 12)); P.lastShot = [_m.x, _m.y, _m.z, _h.x, _h.y, _h.z];
  }
  // visée (clic droit maintenu, ou bouton VISER : un appui pour viser, un appui pour quitter)
  let vise = false;
  function viser(on) { vise = !!on; const b = $('bVise'); if (b) b.classList.toggle('on', vise); }
  // vrai pendant un tir (et un court instant après) : on ne sprinte pas en tirant
  const tirOuvert = () => (fireHeld && !modalOpen()) || P.tirAtt > 0 || now() - Math.max(P.tirT || 0, P.veutT || 0) < 0.4;
  const viseOk = () => vise && P && !P.down && !P.out && !P.holding && P.reloadT <= 0 && !(P.lanT > 0) && !(P.takeT > 0) && P.swapT <= 0.1 && !modalOpen();
  const zoomSens = () => (P && P.vk ? Math.tan((camera.fov * Math.PI) / 360) / Math.tan((FOV * Math.PI) / 360) * (1 - P.vk * 0.1) : 1);
  // respiration dans la lunette : elle se calme si l'on reste immobile ; Maj retient le souffle un instant
  const NUL = [0, 0], sf = [0, 0]; let calme = 1, air = 1;
  function souffle(dt, sp) { const t = now(), ret = keys.ShiftLeft && air > 0; air = clamp(air + (ret ? -dt / 3.5 : dt / 4), 0, 1); if (air <= 0) keys.ShiftLeft = false; const c = ret ? 0.04 : clamp(0.3 + sp * 0.5, 0.3, 1.8); calme += (c - calme) * Math.min(1, dt * 3); sf[0] = (Math.sin(t * 0.9) + Math.sin(t * 2.17) * 0.35) * 0.0042 * calme; sf[1] = (Math.sin(t * 1.63) + Math.cos(t * 0.71) * 0.4) * 0.0036 * calme; return sf; }
  const FOV = 74, VFOV = 58;
  function majVise(dt) {
    const k0 = P.vk || 0, V = VISE[P.w] || VISE.pistol, ok = viseOk(); P.va = clamp((P.va || 0) + (ok ? dt : -dt) * (WEAP[P.w].slow ? 4 : 6), 0, 1); const k = (P.vk = P.va * P.va * (3 - 2 * P.va));
    const lu = WEAP[P.w].lunette && k > 0.82; if (lu !== !!P.lu) { P.lu = lu; $('lunette').style.display = lu ? 'block' : 'none'; $('lunette').classList.toggle('gel', P.w === 'narval'); $('hud').classList.toggle('lu', lu); if (lu) AU.tic(); }
    $('pt').style.opacity = !lu && k > 0.8 ? 1 : 0;
    if (k !== k0 || P.vf !== V[0]) { P.vf = V[0]; camera.fov = FOV + (V[0] - FOV) * k; camera.updateProjectionMatrix(); vCam.fov = VFOV - 14 * k; vCam.updateProjectionMatrix(); $('xh').style.opacity = k > 0.35 ? 0 : 1; }
    return k;
  }
  function switchWeapon(w) {
    if (!P || P.lanT > 0 || !P.owned.includes(w) || P.w === w || !guns[w]) return;
    P.w = w; P.reloadT = 0; P.swapT = 0.32; P.chauf = 0; viser(false); AU.coupe();
    for (const k in guns) guns[k].visible = k === w;
    AU.swap();
  }
  function cycleWeapon(d) { const L_ = P.owned.filter((w) => guns[w]), i = L_.indexOf(P.w); switchWeapon(L_[(i + d + L_.length) % L_.length]); }
  // lancer : l'arme s'abaisse, on dégoupille, on arme le bras, on lance — la grenade ne part qu'au moment du geste
  const LAN = { bas: 0.14, d: 1.1, lache: 0.6 };
  function throwGrenade() {
    if (!P || P.down || P.out || P.holding || P.lanT > 0 || P.nades <= 0 || P.nadeCD > 0) return;
    if (P.reloadT > 0) { P.reloadT = 0; AU.coupe(); } viser(false);
    P.lanT = LAN.bas + LAN.d; P.lanP = P.lanG = false; if (net.connected) net.send({ t: 'lance' });
  }
  function majLancer(dt) {
    if (!(P.lanT > 0)) return;
    if (P.down || P.out) { P.lanT = 0; return; }
    P.lanT = Math.max(0, P.lanT - dt); const k = (LAN.d - P.lanT) / LAN.d;
    if (!P.lanG && k > 0.28) { P.lanG = true; AU.pin(); }
    if (!P.lanP && k >= LAN.lache) { P.lanP = true; lacheGrenade(); }
    if (P.lanT === 0) P.swapT = 0.3;
  }
  function lacheGrenade() {
    P.nades--; P.nadeCD = 0.25; AU.lance();
    camera.getWorldPosition(_o); camera.getWorldDirection(_d);
    const v = [_d.x * 15, _d.y * 15 + 3.5, _d.z * 15];
    const av = Math.max(0, Math.min(0.5, E.tir(G.L, _o.x, _o.y, _o.z, _d.x, _d.y, _d.z, 0.7) - 0.15));
    req({ t: 'nade', p: [+(_o.x + _d.x * av).toFixed(2), +(_o.y + 0.02).toFixed(2), +(_o.z + _d.z * av).toFixed(2)], v: v.map((x) => +x.toFixed(2)) });
  }
  function useAbility() {
    if (!P || P.down || P.abCD > 0) return;
    const A = ABIL[P.ab];
    P.abCD = A.cd * (1 - 0.12 * prog.cdLvl); P.abT = A.dur;
    if (P.ab === 0) req({ t: 'scan', x: +P.x.toFixed(1), z: +P.z.toFixed(1) });
    else { AU.rage(); toast('RAGE !'); if (net.connected) net.send({ t: 'rage' }); }
  }
  function doPing() {
    if (!P || P.down) return;
    if (P.pingCD > 0) return;
    P.pingCD = 0.6;
    camera.getWorldPosition(_o); camera.getWorldDirection(_d);
    const L = G.L;
    const wall = E.tir(L, _o.x, _o.y, _o.z, _d.x, _d.y, _d.z, 60);
    let be = null, bt = wall;
    for (const e of enemies) {
      if (e.dead) continue;
      for (const v of hitVolumes(e)) { const t = E.raySphere(_o.x, _o.y, _o.z, _d.x, _d.y, _d.z, e.x, v[0], e.z, v[1] * 1.8); if (t > 0 && t < bt) { bt = t; be = e; } }
    }
    const x = _o.x + _d.x * (bt - 0.2), y = _o.y + _d.y * (bt - 0.2), z = _o.z + _d.z * (bt - 0.2);
    req({ t: 'ping', x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2), e: be ? be.id : null });
  }
  function toggleFlash() { if (!P) return; P.fl = !P.fl; AU.click(); }

  /* ================================================================ interactions */
  function behind(e, x, z) {
    const fx = -Math.sin(e.yaw), fz = -Math.cos(e.yaw);
    const dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz) || 1;
    return (fx * dx + fz * dz) / d < -0.2;
  }
  function interInfo() {
    if (!P || P.down || P.out || !G.W) return null;
    const L = G.L, W = G.W;
    camera.getWorldDirection(_d);
    const fx = _d.x, fz = _d.z, fl = Math.hypot(fx, fz) || 1;
    let best = null, bs = -1;
    const consider = (o) => { if (o.score > bs) { bs = o.score; best = o; } };
    // partenaire à terre
    if (R && R.seen && R.down && !R.out) {
      const d = Math.hypot(R.x - P.x, R.z - P.z);
      if (d < 2.4) consider({ k: 'revive', label: 'Réanimer ' + NAMES[R.idx], hold: true, time: P.abT > 0 && P.ab === 1 ? 1.5 : 3, score: 10 });
    }
    // gardes : neutralisation / piratage de tourelle
    for (const e of enemies) {
      if (e.dead || e.K.veh) continue;
      const d = Math.hypot(e.x - P.x, e.z - P.z);
      if (d > 2.6) continue;
      const facing = ((e.x - P.x) * fx + (e.z - P.z) * fz) / (d * fl);
      if (facing < 0.3) continue;
      if (e.K.turret) { if (!e.friendly && behind(e, P.x, P.z) && d < 2.4) consider({ k: 'turret', e, id: 'e' + e.id, label: 'Pirater la tourelle', hold: true, time: P.ab === 0 ? 2 : 3, score: 6 + facing }); continue; }
      if (e.K.fly || e.K.boss || e.st === 'combat') continue;
      if ((behind(e, P.x, P.z) && d < 2.2) || (e.sus < 0.3 && d < 1.5)) consider({ k: 'take', e, label: 'Neutraliser', score: 8 + facing });
    }
    // objets
    for (const e of L.ents) {
      if (!e || e.gone || !e.shown) continue;
      const t = e.t;
      if (t === 'zone' || t === 'laser' || t === 'cam' || t === 'plate' || t === 'deco' || t === 'barrel') continue;
      const d = Math.hypot(e.x - P.x, e.z - P.z);
      const range = t === 'door' || t === 'keypad' || t === 'fake' ? 2.6 : 2.3;
      if (d > range) continue;
      const facing = d < 0.9 ? 1 : ((e.x - P.x) * fx + (e.z - P.z) * fz) / (d * fl);
      if (facing < 0.45) continue;
      const score = facing * 2 - d * 0.3;
      let o = null;
      switch (t) {
        case 'door':
          if (e.open) break;
          if (e.hack) o = { k: 'hold', label: 'Crocheter la serrure', hold: true, time: e.hack };
          else if (e.sig) o = { k: 'use', label: 'Porte verrouillée' };
          else o = { k: 'use', label: e.need && (W.inv[e.need] || 0) < (e.n || 1) ? 'Porte verrouillée' : 'Ouvrir' };
          break;
        case 'switch': if (!e.on || e.count) o = { k: 'use', label: e.label || (e.dual ? 'Actionner (ensemble !)' : 'Actionner') }; break;
        case 'term':
          if (e.on) break;
          if (e.jammed) o = { k: 'use', label: 'Relancer !' };
          else if (e.auto && e.started) break;
          else if (e.sync && solo()) o = { k: 'hold', label: (e.label || 'Pirater') + ' (seul : plus lent)', hold: true, time: e.time };
          else o = { k: 'hold', label: e.label || 'Pirater le terminal', hold: true, time: e.time };
          break;
        case 'keypad': if (!sigVal(e.sig)) o = { k: 'keypad', label: 'Entrer le code' }; break;
        case 'clue': o = { k: 'clue', label: e.label || 'Examiner' }; break;
        case 'item': o = { k: 'use', label: 'Prendre : ' + (e.name || e.item) }; break;
        case 'egg': o = { k: 'use', label: e.label || 'Ramasser… un canard ?' }; break;
        case 'loot': o = { k: 'use', label: P.bag ? 'Les mains pleines' : 'Prendre : ' + BAGN[e.bag || 'gold'] + ' (' + fmt(e.v || 2500) + ')' }; break;
        case 'cash': o = { k: 'use', label: 'Prendre ' + fmt(e.v || 250) }; break;
        case 'med': o = { k: 'use', label: 'Trousse de soin' }; break;
        case 'ammo': o = { k: 'use', label: 'Munitions' }; break;
        case 'supply': o = { k: 'use', label: e.kind === 'med' ? 'Caisse médicale' : 'Caisse de munitions' }; break;
        case 'fake': o = { k: 'use', label: 'Ce mur sonne creux… Pousser' }; break;
      }
      if (o) { o.e = e; o.id = e.id; o.score = score; consider(o); }
    }
    return best;
  }
  let curInter = null;
  function useDown() {
    if (!P || G.paused) return;
    if (P.down) return;
    const t = curInter;
    if (!t) {
      if (P.bag) { camera.getWorldDirection(_d); req({ t: 'throw', x: +P.x.toFixed(2), z: +P.z.toFixed(2), dx: +_d.x.toFixed(3), dz: +_d.z.toFixed(3) }); P.bag = null; AU.swap(); }
      return;
    }
    switch (t.k) {
      case 'revive': P.holding = { k: 'revive', t: 0, time: t.time }; break;
      case 'turret': P.holding = { k: 'turret', id: t.id, t: 0, time: t.time, e: t.e }; req({ t: 'hold', id: t.id, on: true }); break;
      case 'hold': P.holding = { k: 'hold', id: t.id, e: t.e, time: t.time }; req({ t: 'hold', id: t.id, on: true }); AU.click(); break;
      case 'take': req({ t: 'take', id: t.e.id }); AU.takedown(); P.takeT = 0.35; t.e.model.userData.hurtT = 0.2; break;
      case 'keypad': openKeypad(t.e); break;
      case 'clue': openNote(t.e); break;
      default: req({ t: 'use', id: t.id });
    }
  }
  function useUp() {
    if (!P || !P.holding) return;
    if (P.holding.id != null) req({ t: 'hold', id: P.holding.id, on: false });
    P.holding = null;
  }

  /* ================================================================ commandes */
  const keys = {};
  const joy = { id: null, x: 0, y: 0, ox: 0, oy: 0, run: false };
  const look = { id: null, x: 0, y: 0 };
  let fireHeld = false, fireTouch = null;
  const canvas = $('cv');
  addEventListener('keydown', (ev) => {
    if (G.state !== 'play') return;
    if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
    keys[ev.code] = true;
    if (ev.repeat) return;
    if (ev.code === 'KeyB' && G.W && G.W.stand && !G.paused) { if ($('arsenal').classList.contains('on')) $('arsenal').classList.remove('on'); else openArsenal(); return; }
    if (ev.code === 'Escape' && $('arsenal').classList.contains('on')) { $('arsenal').classList.remove('on'); return; }
    if (ev.code === 'Escape' || ev.code === 'KeyP') { togglePause(); return; }
    if (G.paused || modalOpen()) return;
    if (DU.on) { if (ev.code === 'Space') { ev.preventDefault(); DU.saute(); } else if (ev.code === 'KeyC') DU.accroupi(); else if (ev.code === 'KeyR') startReload(); return; }
    switch (ev.code) {
      case 'KeyE': case 'KeyF': useDown(); break;
      case 'KeyR': startReload(); break;
      case 'KeyG': throwGrenade(); break;
      case 'KeyC': case 'KeyQ': useAbility(); break;
      case 'KeyT': case 'KeyV': doPing(); break;
      case 'KeyL': toggleFlash(); break;
      case 'Tab': ev.preventDefault(); cycleWeapon(1); break;
      default: if (/^Digit[1-9]$/.test(ev.code)) { const w = P.owned[+ev.code[5] - 1]; if (w) switchWeapon(w); }
    }
  });
  addEventListener('keyup', (ev) => { keys[ev.code] = false; if (ev.code === 'KeyE' || ev.code === 'KeyF') useUp(); });
  addEventListener('blur', () => { viser(false); for (const k in keys) keys[k] = false; fireHeld = false; useUp(); });
  canvas.addEventListener('mousedown', (ev) => {
    if (G.state !== 'play' || isTouch) return;
    if (document.pointerLockElement !== canvas) { canvas.requestPointerLock && canvas.requestPointerLock(); return; }
    if (ev.button === 0) fireHeld = true;
    if (ev.button === 2) viser(true);
    if (ev.button === 1) { ev.preventDefault(); doPing(); }
  });
  addEventListener('mouseup', (ev) => { if (ev.button === 0) fireHeld = false; if (ev.button === 2) viser(false); });
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());
  addEventListener('wheel', (ev) => { if (G.state === 'play' && P && !G.paused) cycleWeapon(ev.deltaY > 0 ? 1 : -1); });
  addEventListener('mousemove', (ev) => {
    if (document.pointerLockElement !== canvas || !P || G.paused) return;
    const k = 0.0022 * prog.sens * zoomSens();
    P.yaw -= ev.movementX * k; P.pitch = clamp(P.pitch - ev.movementY * k, -1.45, 1.45);
  });
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement !== canvas && G.state === 'play' && !G.paused && !modalOpen() && !isTouch) togglePause(true); });

  // tactile
  const tz = $('touch');
  tz.addEventListener('touchstart', (ev) => {
    if (G.state !== 'play' || G.paused) return;
    ev.preventDefault();
    for (const t of ev.changedTouches) {
      if (t.clientX < innerWidth * 0.42 && joy.id === null) { joy.id = t.identifier; joy.ox = t.clientX; joy.oy = t.clientY; joy.x = joy.y = 0; showJoy(true); }
      else if (look.id === null) { look.id = t.identifier; look.x = t.clientX; look.y = t.clientY; look.t = now(); look.moved = 0; }
    }
  }, { passive: false });
  tz.addEventListener('touchmove', (ev) => {
    ev.preventDefault();
    for (const t of ev.changedTouches) {
      if (t.identifier === joy.id) {
        let dx = t.clientX - joy.ox, dy = t.clientY - joy.oy;
        const R0 = 60, d = Math.hypot(dx, dy);
        if (d > R0 * 1.3) { joy.ox += (dx / d) * (d - R0 * 1.3); joy.oy += (dy / d) * (d - R0 * 1.3); dx = t.clientX - joy.ox; dy = t.clientY - joy.oy; }
        joy.x = clamp(dx / R0, -1, 1); joy.y = clamp(dy / R0, -1, 1);
        joy.run = Math.hypot(dx, dy) > R0 * 1.12;
        showJoy(true);
      } else if (t.identifier === look.id) { lookDrag(t.clientX - look.x, t.clientY - look.y); look.moved += Math.abs(t.clientX - look.x) + Math.abs(t.clientY - look.y); look.x = t.clientX; look.y = t.clientY; }
    }
  }, { passive: false });
  const tend = (ev) => {
    for (const t of ev.changedTouches) {
      if (t.identifier === joy.id) { joy.id = null; joy.x = joy.y = 0; joy.run = false; showJoy(false); }
      if (t.identifier === look.id) { look.id = null; }
    }
  };
  tz.addEventListener('touchend', tend); tz.addEventListener('touchcancel', tend);
  function lookDrag(dx, dy) {
    if (!P) return;
    const k = 0.0058 * prog.sens * (fireHeld ? 0.8 : 1) * zoomSens();
    P.yaw -= dx * k; P.pitch = clamp(P.pitch - dy * k * 0.85, -1.45, 1.45);
  }
  function showJoy(on) {
    const j = $('joy');
    j.style.display = on ? 'block' : 'none';
    if (on) { j.style.left = joy.ox + 'px'; j.style.top = joy.oy + 'px'; j.firstElementChild.style.transform = `translate(${joy.x * 34}px,${joy.y * 34}px)`; j.classList.toggle('run', joy.run); }
    $('joyHint').style.display = on ? 'none' : '';
  }
  function tbtn(id, down, up, drag) {
    const b = $(id);
    let tid = null, lx = 0, ly = 0;
    b.addEventListener('touchstart', (ev) => {
      ev.preventDefault(); ev.stopPropagation();
      if (G.state !== 'play') return;
      const t = ev.changedTouches[0]; tid = t.identifier; lx = t.clientX; ly = t.clientY;
      b.classList.add('on');
      if (!G.paused || id === 'bMenu') down && down();
    }, { passive: false });
    b.addEventListener('touchmove', (ev) => {
      ev.preventDefault(); ev.stopPropagation();
      for (const t of ev.changedTouches) if (t.identifier === tid && drag) { drag(t.clientX - lx, t.clientY - ly); lx = t.clientX; ly = t.clientY; }
    }, { passive: false });
    const e = (ev) => { for (const t of ev.changedTouches) if (t.identifier === tid) { tid = null; b.classList.remove('on'); up && up(); } };
    b.addEventListener('touchend', e); b.addEventListener('touchcancel', e);
    b.addEventListener('mousedown', (ev) => { if (!isTouch) return; ev.preventDefault(); });
  }
  tbtn('bFire', () => (fireHeld = true), () => (fireHeld = false), lookDrag);
  tbtn('bUse', () => (DU.on ? DU.saute() : useDown()), useUp);
  tbtn('bReload', startReload);
  tbtn('bVise', () => viser(!vise), () => viser(vise), lookDrag);
  tbtn('bSwap', () => cycleWeapon(1));
  tbtn('bNade', () => { if (DU.on) keys.ShiftLeft = true; else throwGrenade(); }, () => { if (DU.on) keys.ShiftLeft = false; });
  tbtn('bAb', () => (DU.on ? DU.accroupi() : useAbility()));
  tbtn('bFl', toggleFlash);
  tbtn('bPing', doPing);
  tbtn('bMenu', () => togglePause());

  /* ================================================================ mise à jour du joueur */
  const _c = new T.Color();
  function playerUpdate(dt) {
    const L = G.L, W = G.W;
    P.inv = Math.max(0, P.inv - dt);
    P.fireCD -= dt; P.swapT = Math.max(0, (P.swapT || 0) - dt); majLancer(dt); P.nadeCD = Math.max(0, (P.nadeCD || 0) - dt); P.pingCD = Math.max(0, (P.pingCD || 0) - dt);
    P.abCD = Math.max(0, P.abCD - dt); P.abT = Math.max(0, P.abT - dt);
    P.recoil = Math.max(0, P.recoil - dt * 0.9);
    P.kick = Math.max(0, P.kick - dt * 7);
    P.takeT = Math.max(0, (P.takeT || 0) - dt); P.throwT = Math.max(0, (P.throwT || 0) - dt);
    if (P.reloadT > 0) {
      P.reloadT -= dt;
      if (P.reloadT <= 0) { const s = wstat(P.w), a = P.ammo[P.w]; const n = Math.min(s.mag - a.mag, a.res); a.mag += n; if (a.res !== Infinity) a.res -= n; }
    }
    // à terre / hors-jeu
    if (P.out) {
      P.outT -= dt;
      if (P.outT <= 0 && R && R.seen && !R.down) {
        const sp = W.cp || L.spawns[G.me][0];
        P.x = sp.x; P.z = sp.z; E.collide(L, P, 0.33);
        P.out = false; P.down = false; P.hp = P.max * 0.5; P.inv = 3; refillAmmo(0.3);
        toast('De retour au point de contrôle !');
      }
    } else if (P.down) {
      P.bleed -= dt;
      if (P.bleed <= 0 && !solo()) { P.out = true; P.outT = 12; toast('Hors-jeu. Retour dans 12 s si ' + NAMES[1 - G.me] + ' tient bon.'); }
    } else if (!DU.on) {
      // régénération partielle
      const Df = D();
      if (now() - P.lastDmg > Df.regenDelay && P.hp < P.max * Df.regenCap / 100) P.hp = Math.min(P.max * Df.regenCap / 100, P.hp + Df.regenRate * dt);
    }
    // déplacement
    let mx = 0, mz = 0;
    if (!P.down && !P.out && !G.paused && !modalOpen()) {
      if (keys.KeyW || keys.ArrowUp) mz -= 1;
      if (keys.KeyS || keys.ArrowDown) mz += 1;
      if (keys.KeyA || keys.ArrowLeft) mx -= 1;
      if (keys.KeyD || keys.ArrowRight) mx += 1;
      mx += joy.x; mz += joy.y;
    }
    const ml = Math.hypot(mx, mz);
    if (ml > 1) { mx /= ml; mz /= ml; }
    const run = (keys.ShiftLeft || keys.ShiftRight || joy.run) && ml > 0.5 && !P.holding && !viseOk() && !P.acc && !tirOuvert();
    const rage = P.abT > 0 && P.ab === 1;
    let spd = 4.4 * (run ? 1.5 : 1) * (P.bag && !rage && P.ab !== 1 ? 0.72 : 1) * (WEAP[P.w].slow || 1) * (P.holding ? 0.25 : 1) * (1 - 0.42 * (P.vk || 0)) * (P.acc ? 0.5 : 1);
    const c = Math.cos(P.yaw), s = Math.sin(P.yaw);
    const tvx = (mx * c + mz * s) * spd, tvz = (-mx * s + mz * c) * spd;
    const acc = Math.min(1, dt * (DU.on && !P.sol ? 2 : 11));
    P.vx += (tvx - P.vx) * acc; P.vz += (tvz - P.vz) * acc;
    if (DU.on) DU.joueur(dt); else { P.x += P.vx * dt; P.z += P.vz * dt; E.collide(L, P, 0.33); }
    if (R && R.seen && !R.down && !DU.on) { const dx = P.x - R.x, dz = P.z - R.z, d = Math.hypot(dx, dz); if (d < 0.6 && d > 0.01) { P.x += (dx / d) * (0.6 - d) * 0.5; P.z += (dz / d) * (0.6 - d) * 0.5; } }
    const sp = Math.hypot(P.vx, P.vz);
    P.mv = sp > 0.5; P.run = run && sp > 4;
    // pas, bruit de course
    if (P.mv && (!DU.on || P.sol)) {
      P.bob += dt * sp * 2.1;
      P.stepT -= dt * sp;
      if (P.stepT <= 0) {
        P.stepT = 2.1;
        const th = L.th;
        if (DU.on) DU.bruitPas(P.run); if (!DU.on || !P.acc) AU.step(P.run, th.pas ? th.pas : th.tech ? 'metal' : th.out ? 'soft' : null);
        if (P.run && !(P.abT > 0 && P.ab === 1)) req({ t: 'noise', x: +P.x.toFixed(1), z: +P.z.toFixed(1), r: 6.5, soft: true });
      }
    }
    // visibilité (lumière ambiante, lampe, course)
    L.probeAt(P.x, P.z, _c);
    const lum = ((_c.r + _c.g + _c.b) / 3 - 1) * L.amb / 0.9;
    P.vis = clamp(0.45 + lum * 1.3, 0.45, 1.3) * (P.fl ? 1.6 : 1) * (P.run ? 1.25 : !P.mv ? 0.85 : 1) * (P.bag ? 1.15 : 1);
    // tir
    if (P.chauf > 0 && now() - (P.tirT || 0) > 0.25) P.chauf = Math.max(0, P.chauf - dt * 0.9);
    const wantFire = fireHeld && !P.down && !P.out && !G.paused && !modalOpen() && !P.holding;
    if (wantFire && !P.fired) P.tirAtt = 0.5; else if (P.tirAtt > 0) P.tirAtt -= dt;
    if (wantFire) P.veutT = now(); // l'arme doit être épaulée avant que la balle parte : on casse la course, puis on tire
    if ((P.runK || 0) < 0.22) { if ((wantFire && (WEAP[P.w].rpm >= 300 || !P.fired)) || P.tirAtt > 0) { if (fire() !== false) P.tirAtt = 0; } }
    P.fired = wantFire;
    // maintien (piratage, crochetage, réanimation)
    curInter = DU.on ? null : interInfo();
    if (P.holding) {
      const h = P.holding;
      let ok = !P.down;
      if (h.k === 'revive') { ok = ok && R && R.down && !R.out && Math.hypot(R.x - P.x, R.z - P.z) < 2.6; h.t += dt; if (ok && h.t >= h.time) { req({ t: 'revive', to: R.idx }); R.down = false; P.holding = null; AU.pick(); } }
      else if (h.k === 'turret') { ok = ok && h.e && !h.e.dead && !h.e.friendly && Math.hypot(h.e.x - P.x, h.e.z - P.z) < 2.8; h.t += dt; }
      else { ok = ok && h.e && !h.e.on && !h.e.open && Math.hypot(h.e.x - P.x, h.e.z - P.z) < 3.3; }
      if (!ok && P.holding) useUp();
    }
    // caméra
    const down = P.down || P.out;
    let ey = DU.on ? DU.oeil() : down ? 0.45 : 1.62;
    if (!down) ey += Math.sin(P.bob * 2) * 0.035 * Math.min(1, sp / 4);
    if (P.out && R && !DU.on) { camera.position.set(R.x + Math.sin(R.yaw) * 2.6, 2.4, R.z + Math.cos(R.yaw) * 2.6); camera.rotation.set(-0.35, R.yaw, 0); }
    else {
      camera.position.set(P.x, ey, P.z);
      const so = P.lu ? souffle(dt, sp) : NUL; camera.rotation.set(P.pitch + P.kick * 0.012 + so[1], P.yaw + so[0], down ? 0.35 : Math.sin(P.bob) * 0.004 * Math.min(1, sp / 4));
    }
    // arme en vue subjective
    const lan = P.lanT > 0 && P.lanT <= LAN.d && guns.grenade, g = lan ? guns.grenade : guns[P.w];
    if (g) {
      P.swayX += (-(mx * 0.02) - P.swayX) * Math.min(1, dt * 6);
      const bobX = Math.sin(P.bob) * 0.012 * Math.min(1, sp / 4), bobY = Math.abs(Math.cos(P.bob)) * 0.012 * Math.min(1, sp / 4);
      const rl = P.reloadT > 0 ? Math.sin(Math.PI * (1 - P.reloadT / (P.reloadMax || 1))) : 0;
      const sw = lan ? 0 : P.lanT > 0 ? Math.min(1, (LAN.d + LAN.bas - P.lanT) / LAN.bas) : P.swapT > 0 ? P.swapT / 0.32 : 0;
      const runK = P.run && !tirOuvert() ? 1 : 0;
      P.runK = (P.runK || 0) + (runK - (P.runK || 0)) * Math.min(1, dt * (runK ? 8 : tirOuvert() ? 24 : 12)); const rk = P.runK * (rl || lan ? 0 : 1);
      vGun.position.set(0.15 + bobX * (1 + rk) + P.swayX + rk * 0.02, -0.175 - bobY * (1 + rk) - sw * 0.3 - (P.takeT > 0 ? 0.25 : 0) - (P.holding ? 0.3 : 0) - (down ? 0.5 : 0) - rk * 0.03 + (P.vyk || 0), -0.37 + P.kick * 0.045);
      vGun.rotation.set(P.kick * 0.05 - rk * 0.28 - sw * 0.5, rk * 0.55, rk * 0.12 + P.swayX * 2);
      for (const k in guns) if (guns[k].visible !== (guns[k] === g)) guns[k].visible = guns[k] === g;
      const vk = majVise(dt), V = VISE[P.w] || VISE.pistol, vp = g.userData.viseur;
      if (vk > 0 && vp) { // le guidon vient se placer pile au centre de l'écran
        const v = g.userData.v0, q = 1 - vk, br = Math.sin(now() * 1.3) * 0.0006;
        vGun.position.set(vGun.position.x * q + (-v.x + bobX * 0.18) * vk, vGun.position.y * q + (-v.y - bobY * 0.18 + br) * vk, vGun.position.z * q + (-V[1] - v.z + P.kick * 0.03) * vk);
        vGun.rotation.set(vGun.rotation.x * q + P.kick * 0.012 * vk, vGun.rotation.y * q, vGun.rotation.z * q);
      }
      const rl_ = P.reloadT > 0 ? 1 - P.reloadT / (P.reloadMax || 1) : 0; if (lan) MD.animGun(g, dt, Math.max(0.0001, 1 - P.lanT / LAN.d)); else MD.animGun(g, dt, rl_); if (!lan) MAU.anime(g, P.w, P.ammo[P.w].mag, wstat(P.w).mag, rl_, dt);
      g.visible = !P.lu || !!lan;
    }
    if (mflash.visible) { mflash.userData.t -= dt; if (mflash.userData.t <= 0) mflash.visible = false; }
    // lampe torche
    flash.intensity = P.fl && !P.out ? 5 : 0;
    camera.updateMatrixWorld();
    if (flash.intensity) { camera.getWorldDirection(_fd); _fd.y -= 0.03; A.lumiere(2, _fp.set(0.16, -0.12, 0).applyMatrix4(camera.matrixWorld), FLC, flash.intensity, 26, _fd.normalize(), 0.885); } else A.eteint(2);
    // envoi de la position
    P.sendT -= dt;
    if (P.sendT <= 0 && net.connected) {
      P.sendT = DU.on ? 1 / 22 : 1 / 15;
      if (DU.on) net.send({ t: 'p', x: +P.x.toFixed(3), y: +P.y.toFixed(3), z: +P.z.toFixed(3), yaw: +P.yaw.toFixed(4), pitch: +P.pitch.toFixed(3), hp: Math.round(P.hp), max: 100, d: 0, o: P.out ? 1 : 0, w: P.w, mv: P.mv ? 1 : 0, run: P.run ? 1 : 0, ac: P.acc ? 1 : 0, lu: P.lu ? 1 : 0, rl: P.reloadT > 0 ? 1 : 0 });
      else net.send({ t: 'p', x: +P.x.toFixed(2), z: +P.z.toFixed(2), yaw: +P.yaw.toFixed(3), pitch: +P.pitch.toFixed(2), hp: Math.round(P.hp), max: P.max, d: P.down ? 1 : 0, o: P.out ? 1 : 0, w: P.w, mv: P.mv ? 1 : 0, run: P.run ? 1 : 0, fl: P.fl ? 1 : 0, ab: P.abT > 0 && P.ab === 1 ? 1 : 0, vis: +P.vis.toFixed(2) });
    }
  }

  /* ================================================================ monde (chez tous) */
  const _q = new T.Vector3(), _fp = new T.Vector3(), _fd = new T.Vector3();
  let hbT = 0;
  function worldUpdate(dt) {
    const L = G.L, W = G.W;
    if (G.mode === 'guest') { W.t += dt; W.stageT += dt; }
    // portes
    for (const e of L.ents) {
      if (!e) continue;
      if (e.t === 'door') {
        const tgt = e.open ? 1 : 0;
        if (e.openK !== tgt) {
          e.openK += clamp(tgt - e.openK, -dt * 2.2, dt * 2.2);
          const off = e.openK * (CELL - 0.15) * e.slide;
          if (e.axisX) e.panel.position.x = off; else e.panel.position.z = off;
        }
      } else if (e.float && !e.gone) { e.float.rotation.y += dt * 1.6; e.float.position.y = (e.t === 'item' || e.t === 'egg' ? 1.0 : 0.35) + Math.sin(W.t * 2.4 + e.id) * 0.06; }
      if (e.t === 'term' && e.auto && e.started && !e.on && !e.jammed && pdist(e) < 18) { e.sparkT = (e.sparkT || 0) - dt; if (e.sparkT <= 0) { e.sparkT = 0.15; GFX.fxSpark(new T.Vector3(e.x, 1.2, e.z), 3, 0xffd080); } }
    }
    for (const f of L.anim) f(dt);
    // caméras (mouvement identique chez les deux)
    for (const e of L.cams) { e.yaw = e.baseYaw + Math.sin(W.t * 0.45 + e.id) * 0.75; e.head.rotation.y = e.yaw - e.baseYaw; }
    for (const e of L.lasers) if (e.active) e.beamM.opacity = 0.6 + Math.sin(W.t * 20 + e.id) * 0.25;
    for (const e of L.zones.exit || []) e.mesh.visible = !!(P.bag || (G.L.M.stages[W.stage] && G.L.M.stages[W.stage].goal && G.L.M.stages[W.stage].goal.includes(e.ch)));
    // grenades
    simNades(dt); MAU.maj(dt, camera);
    if (W.stand && P) { P.ammo[P.w].res = Math.max(P.ammo[P.w].res, wstat(P.w).res); P.nades = P.nadeMax; }
    // ennemis : interpolation (invité) et animation
    let li = 0;
    let warn = null;
    for (const e of enemies) {
      const K = e.K; if (e.feuT > 0 || e.chocT > 0 || MAU.actif(e)) MAU.etats(e, dt);
      if (G.mode === 'guest' && !e.dead) {
        const k = Math.min(1, dt * 12);
        e.x += (e.tx - e.x) * k; e.z += (e.tz - e.z) * k;
        if (K.fly || K.veh === 'heli') e.y += (e.ty - e.y) * k;
        e.yaw += wrapA(e.tyaw - e.yaw) * k;
        if (e.shotsN > e.shots) { e.shots = e.shotsN; enemyShotFx(e, e.aimAt === G.me || e.aimAt < 0 ? null : R); }
      }
      if (e.dead) {
        if (e.libre) continue; e.deadT += dt; if (W.stand && e.deadT > 7) e.model.visible = false;
        if (!e.model.visible && e.deadT > 3) { e.libre = true; MD.libere(e.model); continue; }
        if (e.K.veh) { e.model.visible = e.deadT < 0.15; continue; }
        if (e.statue) { MD.anim(e.model, 0, { fige: true }); continue; }
        if (e.model.userData.chute) { if (e.model.visible && !e.fini) { L.probeAt(e.x, e.z, e.model.userData.probe); e.fini = !DJ.GORE.suit(e.model, dt); MD.anim(e.model, dt, { dead: true, deadT: e.deadT }); } continue; }
      }
      const m = e.model;
      const vy = K.veh === 'heli' ? e.y : K.veh ? ROADY : 0;
      m.position.set(e.x, vy, e.z);
      m.rotation.y = e.yaw;
      if (K.veh === 'heli') { m.rotation.z = Math.sin(W.t * 0.6) * 0.08; m.rotation.x = 0.1; }
      if (K.veh && K.veh !== 'heli') { m.position.y += Math.sin(W.t * 9 + e.id) * 0.02; }
      if (!K.veh) { L.probeAt(e.x, e.z, m.userData.probe); }
      MD.anim(m, m.userData.gelV ? 0 : m.userData.lentV ? dt * 0.35 : dt, { mv: e.moving ? (e.st === 'combat' ? 1 : 0.5) : 0, dead: e.dead, deadT: e.deadT, pitch: e.pitch, y: e.y, friendly: e.friendly, aim: e.st === 'combat', rel: e.relT > 0, rage: K.boss && W.bossPhase >= 2 });
      if (m.userData.rider) MD.animOther(m.userData.rider, dt, {});
      // icône d'état
      const ic = m.userData.icon;
      if (!e.dead) {
        e.pingT = Math.max(0, e.pingT - dt); e.scanT = Math.max(0, e.scanT - dt);
        let k = null;
        if (e.pingT > 0 || e.scanT > 0) k = 'dia';
        else if (e.alertT > 0) k = '!';
        else if (e.st !== 'combat' && e.sus > 0.12 && !e.friendly) k = '?';
        ic.visible = !!k;
        if (k) {
          const tex = MD.iconTex(k);
          if (ic.material.map !== tex) { ic.material.map = tex; ic.material.needsUpdate = true; }
          ic.material.depthTest = k !== 'dia' ? true : false;
          const sc = k === '?' ? 0.3 + e.sus * 0.25 : 0.42;
          ic.scale.set(sc, sc, 1);
        }
        if (e.susSnd) { e.susSnd = false; if (pdist(e) < 20) AU.sus(); }
        if (e.alertT > 1.5 && !e.alertSnd) { e.alertSnd = true; if (pdist(e) < 25) AU.alert(); } else if (e.alertT <= 0) e.alertSnd = false;
      }
      // laser de visée des tireurs d'élite
      if (!e.dead && K.sniper && e.aimAt >= 0) {
        const tgt = e.aimAt === G.me ? { x: P.x, z: P.z } : R ? { x: R.x, z: R.z } : null;
        if (tgt) {
          const ln = laserLine(li++);
          ln.visible = true;
          ln.position.set(e.x - Math.sin(e.yaw) * 0.5, 1.45 * e.s, e.z - Math.cos(e.yaw) * 0.5);
          _q.set(tgt.x, e.aimAt === G.me ? 1.35 : 1.3, tgt.z);
          ln.lookAt(_q);
          ln.scale.z = ln.position.distanceTo(_q);
          ln.material.opacity = 0.45 + Math.sin(W.t * 18) * 0.25;
          if (e.aimAt === G.me) warn = warn || 'sniper';
        }
      }
    }
    for (let i = li; i < laserPool.length; i++) laserPool[i].visible = false;
    // grenades proches
    for (const n of nades) if (!n.impact && n.by !== G.me && Math.hypot(n.x - P.x, n.z - P.z) < 7) warn = 'nade';
    $('nadeWarn').className = warn ? 'on ' + warn : '';
    // marques
    for (let i = marks.length - 1; i >= 0; i--) {
      const m = marks[i];
      m.t -= dt;
      if (m.rocket) { m.s.material.opacity = 0.5 + Math.sin(m.t * 30) * 0.4; m.s.scale.setScalar(0.6 + (1 - m.t / 1.7) * 0.4); }
      if (m.t <= 0) { scene.remove(m.s); marks.splice(i, 1); }
    }
    // partenaire
    if (DU.on) { DU.maj(dt); DU.adversaire(dt); }
    else if (R && R.seen) {
      const k = Math.min(1, dt * 12);
      R.x += (R.tx - R.x) * k; R.z += (R.tz - R.z) * k;
      R.yaw += wrapA(R.tyaw - R.yaw) * k;
      R.model.visible = !R.out;
      R.model.position.set(R.x, 0, R.z);
      R.model.rotation.y = R.yaw;
      if (R.down) R.deadT += dt; else R.deadT = 0;
      L.probeAt(R.x, R.z, R.model.userData.probe);
      MD.anim(R.model, dt, { mv: R.mv ? (R.run ? 1 : 0.6) : 0, dead: R.down, deadT: R.deadT, down: true, pitch: R.pitch, aim: !R.run, rage: R.ab, carry: !!R.bag });
      R.bagM.visible = !!R.bag && !R.down;
      R.tag.visible = true;
      if (R.fl && !R.down) A.lumiere(3, _fp.set(R.x, 1.4, R.z), FLC, 4, 24, _fd.set(-Math.sin(R.yaw), Math.sin(R.pitch) - 0.05, -Math.cos(R.yaw)).normalize(), 0.885); else A.eteint(3);
    }
    // pluie, ciel, mer
    if (G.L.clarte) { const k = Math.max(0.3, Math.min(1.6, Math.pow(0.36 / (G.L.clarte(P.x, P.z) + 0.07), 0.65))); P.oeil = P.oeil ? P.oeil + (k - P.oeil) * Math.min(1, dt * 1.8) : k; }
    if (rain) { rain.visible = G.L.libre ? E.rayWorld(G.L, camera.position.x, camera.position.y, camera.position.z, 0, 1, 0, 30) >= 30 : !G.L.ceil[Math.floor(P.z / CELL) * G.L.W + Math.floor(P.x / CELL)]; rain.position.set(camera.position.x, (G.L.libre ? camera.position.y - 6 : 0) - ((W.t * 14) % 8), camera.position.z); }
    if (sky) { sky.position.set(camera.position.x, G.L.libre ? camera.position.y : 0, camera.position.z); if (GFX.uCiel) GFX.uCiel.uT.value = W.t; }
    if (sea) { sea.material.uniforms.uCam.value.copy(camera.position); }
    if (G.L.th.rain) {
      thunderT -= dt;
      if (thunderT <= 0) { thunderT = 14 + Math.random() * 20; flashT = 0.35; setTimeout(() => AU.thunder(), 600 + Math.random() * 1500); }
    }
    if (flashT > 0) flashT -= dt;
    if (sky && sky.userData.dome) sky.userData.dome.material.uniforms.uFlash.value = Math.max(0, flashT) * 2.5;
    if (G.L.M.type === 'chase') updateChase(dt);
    // ambiance musicale
    const fight = enemies.some((e) => !e.dead && e.st === 'combat' && !e.friendly);
    const sus = enemies.some((e) => !e.dead && e.sus > 0.3 && e.st !== 'combat');
    AU.tension = W.stand ? 0 : DU.on ? (DU.balle() ? 2 : 0) : W.alarm || fight ? 2 : sus ? 1 : 0; AU.musicT(dt);
    // battement de cœur quand la santé est basse
    hbT -= dt;
    if (P.hp < P.max * 0.3 && !P.down && hbT <= 0) { hbT = 0.9; AU.heart(); }
    W.scanT = Math.max(0, W.scanT - dt);
  }

  /* ================================================================ interface en jeu */
  function stageGoalEnts() {
    const W = G.W, L = G.L, st = L.M.stages[W.stage];
    const out = [];
    if (!st) return out;
    if (P && P.bag) { for (const e of L.zones.exit || []) out.push(e); return out.slice(0, 1); }
    if (!st.goal) return out;
    for (const ch of st.goal) for (const e of L.byLetter[ch] || []) {
      if (e.gone || (e.t === 'door' && e.open) || (e.t === 'term' && e.on) || (e.t === 'switch' && e.on && !e.count) || (e.t === 'keypad' && sigVal(e.sig)) || !e.shown) continue;
      out.push(e);
    }
    for (const ch of st.goal) if (ch === 'h' || ch === 'H') for (const e of enemies) if (!e.dead && (e.drop || e.kind === 'B')) out.push(e);
    return out;
  }
  function updateObjective(flashIt) {
    const W = G.W, M = G.L.M;
    if (!W) return;
    let t = '';
    if (W.siege) t = W.siege.phase === 'fight' ? `Vague ${W.siege.wave} — éliminez tous les ennemis` : `Préparez-vous : vague ${W.siege.wave + 1}`;
    else if (W.stage >= 0 && M.stages[W.stage]) t = M.stages[W.stage].text;
    if (M.loot && W.secured) t += ` · Sacs : ${W.secured}`;
    $('objT').textContent = t;
    if (flashIt) { const o = $('obj'); o.classList.remove('flash'); void o.offsetWidth; o.classList.add('flash'); AU.beep(true); }
    const inv = [];
    for (const k in W.inv) if (W.inv[k] > 0) inv.push((DJ.INAME[k] || k) + (W.inv[k] > 1 ? ' ×' + W.inv[k] : ''));
    $('inv').textContent = inv.join(' · ');
  }
  // minicarte
  let miniBase = null;
  function buildMini(L) {
    const c = document.createElement('canvas'), s = 6;
    c.width = L.W * s; c.height = L.H * s;
    const x = c.getContext('2d');
    x.fillStyle = 'rgba(10,12,18,0.85)'; x.fillRect(0, 0, c.width, c.height);
    for (let j = 0; j < L.H; j++) for (let i = 0; i < L.W; i++) {
      const v = L.solid[j * L.W + i];
      if (v >= 99) x.fillStyle = 'rgba(150,160,180,0.55)';
      else if (v > 0.06) x.fillStyle = 'rgba(80,90,110,0.55)';
      else if (v > 0) continue;
      else x.fillStyle = L.ceil[j * L.W + i] ? 'rgba(40,46,60,0.9)' : 'rgba(30,40,40,0.9)';
      x.fillRect(i * s, j * s, s, s);
    }
    miniBase = c;
  }
  const mini = $('mini'), mctx = mini.getContext('2d');
  function drawMini() {
    const L = G.L, s = 6, V = 32 * s;
    if (mini.width !== V) { mini.width = mini.height = V; }
    mctx.save();
    mctx.clearRect(0, 0, V, V);
    mctx.beginPath(); mctx.arc(V / 2, V / 2, V / 2, 0, 7); mctx.clip();
    mctx.fillStyle = 'rgba(5,6,10,0.7)'; mctx.fillRect(0, 0, V, V);
    mctx.translate(V / 2, V / 2);
    mctx.rotate(P.yaw);
    mctx.translate(-(P.x / CELL) * s, -(P.z / CELL) * s);
    mctx.drawImage(miniBase, 0, 0);
    const px = (v) => (v / CELL) * s;
    // portes
    for (const e of L.ents) {
      if (!e || e.gone) continue;
      if (e.t === 'door') { mctx.fillStyle = e.open ? '#3a8a5a' : e.lamp ? '#c03030' : '#a08050'; mctx.fillRect(px(e.x) - 3, px(e.z) - 3, 6, 6); }
      else if (e.t === 'loot' && e.shown) { mctx.fillStyle = '#ffc928'; mctx.fillRect(px(e.x) - 2, px(e.z) - 2, 4, 4); }
      else if (e.t === 'supply') { mctx.fillStyle = '#7adf7a'; mctx.fillRect(px(e.x) - 3, px(e.z) - 3, 6, 6); }
    }
    for (const c of L.cams) if (c.active) { mctx.fillStyle = 'rgba(255,60,60,0.25)'; mctx.beginPath(); mctx.moveTo(px(c.x), px(c.z)); mctx.arc(px(c.x), px(c.z), px(12), -c.yaw - Math.PI / 2 - 0.5, -c.yaw - Math.PI / 2 + 0.5); mctx.fill(); }
    // objectifs
    for (const e of stageGoalEnts()) { mctx.fillStyle = '#ffc928'; mctx.beginPath(); mctx.arc(px(e.x), px(e.z), 4 + Math.sin(G.W.t * 6) * 1.2, 0, 7); mctx.fill(); }
    // ennemis : visibles si en vue, marqués, scannés ou en alerte proche
    for (const e of enemies) {
      if (e.dead || e.K.veh) continue;
      const seen = e.pingT > 0 || e.scanT > 0 || (Math.hypot(e.x - P.x, e.z - P.z) < 26 && E.los(L, P.x, 1.5, P.z, e.x, 1.4, e.z));
      if (!seen) continue;
      mctx.fillStyle = e.friendly ? '#4fdf8a' : e.st === 'combat' ? '#ff3b30' : e.sus > 0.12 ? '#ffb020' : '#e8e8e8';
      mctx.beginPath(); mctx.arc(px(e.x), px(e.z), 3, 0, 7); mctx.fill();
      if (!e.K.turret && !e.K.fly) { mctx.strokeStyle = mctx.fillStyle; mctx.globalAlpha = 0.4; mctx.beginPath(); mctx.moveTo(px(e.x), px(e.z)); mctx.lineTo(px(e.x - Math.sin(e.yaw) * 4), px(e.z - Math.cos(e.yaw) * 4)); mctx.stroke(); mctx.globalAlpha = 1; }
    }
    for (const m of marks) if (!m.rocket) { mctx.fillStyle = '#ffc928'; mctx.fillRect(px(m.s.position.x) - 3, px(m.s.position.z) - 3, 6, 6); }
    if (R && R.seen) { mctx.fillStyle = COLS[R.idx]; mctx.beginPath(); mctx.arc(px(R.x), px(R.z), 4, 0, 7); mctx.fill(); }
    mctx.restore();
    // joueur au centre
    mctx.fillStyle = COLS[G.me];
    mctx.beginPath(); mctx.moveTo(V / 2, V / 2 - 7); mctx.lineTo(V / 2 + 5, V / 2 + 5); mctx.lineTo(V / 2 - 5, V / 2 + 5); mctx.closePath(); mctx.fill();
  }
  const _p = new T.Vector3();
  let hudT = 0;
  function hud(dt) {
    const W = G.W;
    dmgV = Math.max(0, dmgV - dt * 0.8);
    hudT -= dt;
    // indicateurs de direction des dégâts
    const dEl = $('dirs');
    for (let i = dirs.length - 1; i >= 0; i--) { dirs[i].t -= dt; if (dirs[i].t <= 0) dirs.splice(i, 1); }
    while (dEl.children.length < dirs.length) dEl.appendChild(document.createElement('i'));
    [...dEl.children].forEach((c, i) => { const d = dirs[i]; if (!d) { c.style.opacity = 0; return; } c.style.opacity = Math.min(1, d.t); c.style.transform = `rotate(${-(wrapA(d.a - P.yaw)) * 57.3}deg)`; });
    // marqueur d'objectif
    const goals = stageGoalEnts();
    const mk = $('mark');
    let g = null, gd = 1e9;
    for (const e of goals) { const d = Math.hypot(e.x - P.x, e.z - P.z); if (d < gd) { gd = d; g = e; } }
    if (g && !P.out) {
      _p.set(g.x, g.t ? 1.4 : 1.8, g.z).project(camera);
      const behindCam = _p.z > 1;
      let sx = (_p.x * 0.5 + 0.5) * innerWidth, sy = (-_p.y * 0.5 + 0.5) * innerHeight;
      if (behindCam) { sx = innerWidth - sx; sy = innerHeight - 40; }
      sx = clamp(sx, 40, innerWidth - 40); sy = clamp(sy, 70, innerHeight - 60);
      mk.style.display = 'block'; mk.style.transform = `translate(${sx}px,${sy}px)`;
      if (hudT <= 0) $('markD').textContent = Math.round(gd) + ' m';
    } else mk.style.display = 'none';
    // prompt d'interaction
    const pr = $('prompt'), ho = $('hold');
    if (curInter && !P.holding) { pr.textContent = (isTouch ? '' : '[E] ') + curInter.label + (curInter.hold ? ' (maintenir)' : ''); pr.style.display = 'block'; }
    else if (!curInter && P.bag && !P.holding) { pr.textContent = (isTouch ? 'UTILISER' : '[E]') + ' : lancer le sac'; pr.style.display = 'block'; }
    else pr.style.display = 'none';
    if (isTouch && !DU.on) {
      const bu = $('bUse'), lab = curInter ? curInter.label.replace(/^Prendre : /, '').slice(0, 22) : P.bag ? 'LANCER LE SAC' : 'UTILISER';
      if (bu.textContent !== lab) bu.textContent = lab;
      bu.style.borderColor = curInter ? '#ffc928' : '';
    }
    if (P.holding) {
      const h = P.holding;
      let p = 0;
      if (h.k === 'revive' || h.k === 'turret') p = h.t / h.time;
      else if (h.e) p = h.e.p || 0;
      ho.style.display = 'block';
      $('holdC').style.strokeDashoffset = String(176 * (1 - clamp(p, 0, 1)));
    } else ho.style.display = 'none';
    // à terre
    const dn = $('down');
    if ((P.down || P.out) && !DU.on) { dn.style.display = 'flex'; if (hudT <= 0) $('downT').textContent = P.out ? `Hors-jeu — retour dans ${Math.ceil(Math.max(0, P.outT))} s` : solo() ? 'À terre…' : `À terre ! ${NAMES[1 - G.me]} doit te réanimer — ${Math.ceil(Math.max(0, P.bleed))} s`; }
    else dn.style.display = 'none';
    // vignette de dégâts (gérée aussi par le post-traitement)
    $('vig').style.opacity = clamp(dmgV * 0.8 + (P.hp < P.max * 0.3 ? 0.35 + Math.sin(W.t * 6) * 0.1 : 0), 0, 1);
    if (hudT > 0) return;
    hudT = 0.1;
    $('meHp').style.width = clamp(P.hp / P.max * 100, 0, 100) + '%';
    $('meHp').classList.toggle('low', P.hp < P.max * 0.3);
    $('meArB').style.display = P.armorMax > 0 ? 'block' : 'none';
    $('meAr').style.width = (P.armorMax > 0 ? clamp(P.armor / P.armorMax * 100, 0, 100) : 0) + '%';
    if (R) {
      $('mateHp').style.width = (R.seen ? clamp(R.hp / R.max * 100, 0, 100) : 0) + '%';
      $('mateS').textContent = !net.connected ? 'déconnecté' : !R.seen ? '…' : R.out ? 'hors-jeu' : R.down ? 'À TERRE !' : R.bag ? 'porte un sac' : '';
      $('mate').classList.toggle('dn', !!(R.down && !R.out));
    }
    const a = P.ammo[P.w], s = wstat(P.w);
    $('ammoN').innerHTML = P.reloadT > 0 ? '<small>recharge…</small>' : `${a.mag}<small> / ${a.res === Infinity ? '∞' : a.res}</small>`;
    $('ammoN').classList.toggle('low', a.mag <= Math.ceil(s.mag * 0.25));
    $('ammoW').textContent = WEAP[P.w].name;
    $('nadeN').textContent = P.nades;
    const A = ABIL[P.ab];
    const abEl = $('abI');
    abEl.style.setProperty('--p', P.abT > 0 ? 1 : 1 - P.abCD / (A.cd * (1 - 0.12 * prog.cdLvl)));
    abEl.classList.toggle('ready', P.abCD <= 0);
    abEl.classList.toggle('act', P.abT > 0);
    $('bAb').classList.toggle('ready', !DU.on && P.abCD <= 0);
    $('cash').textContent = fmt(W.cash);
    $('alarm').style.display = W.alarm ? 'block' : 'none';
    $('bagI').style.display = P.bag ? 'block' : 'none';
    if (P.bag) $('bagI').textContent = '💰 ' + BAGN[P.bag.bag] + ' · ' + fmt(P.bag.v);
    if (D().lives !== Infinity && !W.siege) $('lives').textContent = '♥'.repeat(Math.max(0, D().lives - W.wipes + 1)) + '♡'.repeat(Math.min(D().lives + 1, W.wipes));
    // barre de boss
    const boss = enemies.find((e) => (e.kind === 'B' || e.kind === 'Z' || e.kind === 'A') && !e.dead);
    $('radio').classList.toggle('bas', !!boss);
    if (boss) { $('boss').style.display = 'block'; $('bossN').textContent = boss.kind === 'B' ? 'LE BARON' : boss.K.name.toUpperCase(); $('bossHp').style.width = clamp(boss.hp / boss.max * 100, 0, 100) + '%'; }
    else $('boss').style.display = 'none';
    $('fl').classList.toggle('on', P.fl);
    $('bFl').classList.toggle('lit', P.fl);
    if (!DU.on) drawMini();
  }

  /* ================================================================ fenêtres */
  /* stand de tir : râtelier complet, chaque arme est chargée quand on la prend */
  let prendT = 0;
  function openArsenal() {
    if (!G.W || !G.W.stand || !P) return; const gr = [['Armes', WORDER.filter((w) => !MAU.WEAP[w])], ...['Collection maudite', 'Cabinet de curiosités', 'Atelier impossible', 'Fête foraine'].map((g) => [g, MAU.ORDRE.filter((w) => MAU.groupe(w) === g)])];
    $('arsL').innerHTML = gr.map(([n, L]) => `<h4>${n}</h4>` + L.map((w) => `<button data-w="${w}" class="${P.w === w ? 'sel' : ''}"><img src="img/a_${w}.webp" alt=""><b>${esc(WEAP[w].name)}</b><small>${prog.owned.includes(w) ? 'à toi' : fmt(WEAP[w].price)}</small></button>`).join('')).join('');
    $('arsL').querySelectorAll('button').forEach((b) => (b.onclick = () => prendre(b.dataset.w))); $('arsenal').classList.add('on'); releaseInput();
  }
  async function prendre(w) {
    const n = ++prendT, p = P; $('arsenal').classList.remove('on'); if (!guns[w]) { toast('Lou va chercher : ' + WEAP[w].name + '…'); try { await MD.charge([], null, [w]); } catch (e) { toast('Cette arme n’a pas pu être chargée. Vérifie ta connexion.'); return; } if (P !== p || !G.W || !G.W.stand) return; monteArme(w, P.look); }
    if (!P.owned.includes(w)) P.owned.push(w); P.ammo[w] = { mag: wstat(w).mag, res: wstat(w).res }; if (n !== prendT) return; P.lanT = 0; if (P.w === w) { P.reloadT = 0; AU.coupe(); return; } switchWeapon(w); toast(WEAP[w].name + (MAU.DESC[w] ? ' — ' + MAU.DESC[w] : ''));
  }
  $('bArs').onclick = openArsenal; $('arsX').onclick = () => $('arsenal').classList.remove('on');
  const modalOpen = () => ['keypad', 'note', 'pause', 'lost', 'arsenal'].some((id) => $(id).classList.contains('on'));
  function releaseInput() { fireHeld = false; for (const k in keys) keys[k] = false; useUp(); if (document.pointerLockElement) document.exitPointerLock(); }
  let kpE = null;
  function openKeypad(e) { kpE = e; $('kpD').textContent = ''; $('keypad').classList.add('on'); releaseInput(); }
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
  addEventListener('keydown', (ev) => {
    if (!$('keypad').classList.contains('on')) return;
    if (/^[0-9]$/.test(ev.key)) { const d = $('kpD'); if (d.textContent.length < 6) d.textContent += ev.key; AU.click(); }
    else if (ev.key === 'Backspace') $('kpD').textContent = $('kpD').textContent.slice(0, -1);
    else if (ev.key === 'Enter') $('kpOk').click();
    else if (ev.key === 'Escape') $('kpX').click();
  });
  function openNote(e) {
    const W = G.W;
    const txt = String(e.text || '').replace(/\{(\w+?)(\d)?\}/g, (m, k, i) => { const v = String(W.codes[k] || '????'); return i != null ? v[+i] : v; });
    $('nT').textContent = e.title || 'Note';
    $('nX').textContent = txt;
    $('note').classList.add('on');
    releaseInput();
  }
  $('nOk').onclick = () => $('note').classList.remove('on');
  function togglePause(force) {
    if (G.state !== 'play') return;
    const on = $('pause').classList.contains('on');
    if (on && force !== true) { $('pause').classList.remove('on'); G.paused = false; return; }
    if (on) return;
    $('sens').value = prog.sens; $('qual').value = prog.quality; $('mus').value = prog.music; $('sfxV').value = prog.sfx; $('gore').value = prog.gore == null ? 1 : prog.gore;
    const W = G.W;
    $('pInfo').innerHTML = (G.mode === 'solo' ? 'Partie solo (le jeu est en pause).' : 'Partie à deux — le jeu continue pendant la pause. Code : <b>' + esc(net.code) + '</b>') +
      `<br>${DU.on ? 'Duel de snipers' : `Difficulté : <b>${DIFF[W.diff].name}</b>`} · Temps : ${Math.floor(W.t / 60)}:${String(Math.floor(W.t % 60)).padStart(2, '0')}` +
      `<br><small>${isTouch ? 'Joystick à gauche (poussé à fond = courir), glisser à droite pour viser. Le bouton de tir se glisse aussi pour viser.' : 'ZQSD/WASD, Maj courir, E utiliser, R recharger, G grenade, C capacité, clic droit viser, T marquer, L lampe, molette/1-7 armes.'}</small>`;
    $('pQuit').textContent = G.mode === 'guest' ? 'Quitter la partie' : W.stand ? 'Quitter le stand' : 'Abandonner la mission';
    $('pause').classList.add('on');
    releaseInput();
    if (G.mode === 'solo') G.paused = true;
  }
  $('pResume').onclick = () => togglePause();
  $('sens').oninput = (e) => { prog.sens = +e.target.value; saveProg(); };
  $('qual').onchange = (e) => { prog.quality = +e.target.value; G.dynRes = 1; saveProg(); resize(); };
  $('mus').oninput = (e) => { prog.music = +e.target.value; AU.setMusic(prog.music); saveProg(); };
  $('gore').onchange = (e) => { prog.gore = +e.target.value; DJ.GORE.niveau = prog.gore; saveProg(); };
  $('sfxV').oninput = (e) => { prog.sfx = +e.target.value; AU.setVol(prog.sfx); saveProg(); };
  $('pQuit').onclick = () => {
    $('pause').classList.remove('on'); G.paused = false;
    if (G.mode === 'guest') { net.close(); toTitle(); return; }
    leavePlay();
    if (G.mode === 'host') net.send({ t: 'toLobby' });
    showLobby(); sendLobby();
  };

  /* ================================================================ monde complet (rejoindre en cours) */
  function worldSnap() {
    const W = G.W, L = G.L;
    return {
      stage: W.stage, S: W.S, inv: W.inv, cash: W.cash, alarm: W.alarm, alarmLock: W.alarmLock, dyn: W.dyn, hx: +P.x.toFixed(2), hz: +P.z.toFixed(2), t: W.t, stageT: W.stageT,
      carry: W.carry, secured: W.secured, siege: W.siege, wipes: W.wipes, cp: W.cp, detected: W.detected,
      ents: L.ents.map((e) => (e ? [e.open ? 1 : 0, e.gone ? 1 : 0, e.on ? 1 : 0, +(e.p || 0).toFixed(2), e.cnt || 0, e.started ? 1 : 0, e.jammed ? 1 : 0] : null)),
      en: enemies.map((e) => [e.id, e.kind, +e.x.toFixed(2), +e.z.toFixed(2), e.dead ? 1 : 0, e.tag, Math.round(e.max), e.friendly ? 1 : 0, +e.y.toFixed(2)]),
    };
  }
  function applyWorld(w) {
    const W = G.W, L = G.L;
    Object.assign(W, { stage: w.stage, S: w.S, inv: w.inv, cash: w.cash, alarm: w.alarm, alarmLock: w.alarmLock, t: w.t || 0, stageT: w.stageT || 0, carry: w.carry || [null, null], secured: w.secured || 0, siege: w.siege, wipes: w.wipes || 0, cp: w.cp, detected: w.detected });
    for (const d of w.dyn || []) makeDrop(d);
    w.ents.forEach((s, i) => {
      const e = L.ents[i]; if (!s || !e) return;
      if (s[0]) setDoorLocal(e, true);
      if (s[1]) { e.gone = true; if (!e.container) e.mesh.visible = false; if (e.t === 'fake' || e.t === 'barrel') L.solid[e.cz * L.W + e.cx] = 0; }
      e.on = !!s[2]; e.p = s[3]; e.cnt = s[4]; e.started = !!s[5]; e.jammed = !!s[6];
    });
    for (const e of enemies) MD.libere(e.model);
    enemies = []; byId.clear();
    for (const [id, kind, x, z, dead, tag, max, fr, y] of w.en) {
      const e = addEnemy(id, kind, x, z, tag, null, max);
      if (y != null) e.y = e.ty = y;
      e.friendly = !!fr;
      if (dead) { e.dead = true; e.deadT = 20; e.model.visible = false; }
    }
    if (W.carry[G.me]) P.bag = W.carry[G.me];
    if (R) R.bag = W.carry[R.idx] ? W.carry[R.idx].bag : null;
    AU.siren(W.alarm);
    if (w.hx != null) { P.x = w.hx + 0.8; P.z = w.hz; E.collide(L, P, 0.33); }
    updateObjective();
  }

  /* ================================================================ réseau : messages */
  const GUEST_REQ = ['use', 'hold', 'code', 'hit', 'hitb', 'take', 'revive', 'noise', 'nade', 'proj', 'throw', 'ping', 'scan', 'down'];
  net.onmsg = (m) => { if (G.mode === 'host') onHostMsg(m); else if (G.mode === 'guest') onGuestMsg(m); };
  function onHostMsg(m) {
    switch (m.t) {
      case 'hello':
        if (m.v !== DJ.VERSION) toast('Vous n’avez pas la même version du jeu : rechargez la page tous les deux.', true);
        G.guestSkin = m.skin || 'vega'; G.guestMoney = m.money;
        $('p1s').textContent = 'Connecté'; $('p1s').classList.add('ok');
        if (G.state === 'play' && G.W && !G.W.ended) {
          if (DU.on) { const spec = G.spec, o = { n: 2, diff: G.W.diff, skins: [prog.skin[0], G.guestSkin], score: DU.score() }; net.send({ t: 'start', spec, o }); launch(spec, o); toast(NAMES[1] + ' est là : le duel reprend !'); break; }
          net.send({ t: 'start', spec: G.spec, o: { codes: G.W.codes, flags: G.W.flags, n: G.W.n, diff: G.W.diff, skins: [prog.skin[0], G.guestSkin], world: worldSnap() } });
          toast(NAMES[1] + ' a rejoint la partie !');
        } else { sendLobby(); if (G.state === 'brief') net.send({ t: 'brief', spec: G.spec, r: G.ready }); }
        break;
      case 'skin': G.guestSkin = m.skin; break;
      case 'ready': G.ready[1] = true; G.guestSkin = m.skin || G.guestSkin; updRdy(); net.send({ t: 'rdy', r: G.ready }); maybeStart(); break;
      case 'p': gotPlayer(m); break;
      case 'shot': remoteShot(m); break;
      case 'rage': if (R) R.ab = true; break;
      case 'lance': if (R && R.model) MD.lance(R.model); break;
      case 'dt': case 'dm': case 'ds': case 'dr': DU.recoit(m); break;
      default: if (G.state === 'play' && GUEST_REQ.includes(m.t)) hostReq(1, m);
    }
  }
  function onGuestMsg(m) {
    switch (m.t) {
      case 'full': toast('Cette partie est déjà complète.'); net.close(); toTitle(); break;
      case 'lobby': if (m.v !== DJ.VERSION && !G.vDit) { G.vDit = true; toast('Vous n’avez pas la même version du jeu : rechargez la page tous les deux.', true); } G.hostProg = m.prog; G.sel = m.sel; G.diff = m.diff; if (G.state !== 'play') showLobby(); break;
      case 'brief': G.ready = m.r || [false, false]; showBrief(m.spec); break;
      case 'rdy': G.ready = m.r; updRdy(); break;
      case 'start': launch(m.spec, m.o); break;
      case 'toLobby': if (G.state === 'play') leavePlay(); showLobby(); if (G.state !== 'end') toast("L'hôte est revenu au salon."); break;
      case 'dt': case 'dm': case 'ds': case 'dr': DU.recoit(m); break;
      case 'ev': if (G.state === 'play') applyEv(m); break;
      case 'snap': gotSnap(m); break;
      case 'p': gotPlayer(m); break;
      case 'shot': remoteShot(m); break;
      case 'rage': if (R) R.ab = true; break;
      case 'lance': if (R && R.model) MD.lance(R.model); break;
    }
  }
  function gotPlayer(m) {
    if (!R || G.state !== 'play') return;
    if (DU.on) { DU.position(m); return; }
    if (!R.seen) { R.x = m.x; R.z = m.z; }
    R.seen = true;
    R.tx = m.x; R.tz = m.z; R.tyaw = m.yaw; R.pitch = m.pitch; R.hp = m.hp; R.max = m.max || 100; R.down = !!m.d; R.out = !!m.o; R.mv = !!m.mv; R.run = !!m.run; if (R.w !== m.w && WEAP[m.w]) MD.tient(R.model, m.w); R.w = m.w; R.fl = !!m.fl; R.ab = !!m.ab; R.vis = m.vis || 1;
  }
  function gotSnap(m) {
    if (G.state !== 'play') return;
    for (const [id, x, z, yaw, mv, shots, st, y, aimAt, pitch] of m.e) {
      const e = byId.get(id);
      if (!e || e.dead) continue;
      e.tx = x; e.tz = z; e.tyaw = yaw; e.moving = !!mv; e.ty = y; e.aimAt = aimAt; e.pitch = pitch || 0;
      const c = st & 3;
      e.friendly = c === 3;
      const wasCombat = e.st === 'combat';
      e.st = c === 2 ? 'combat' : c === 1 ? 'search' : 'patrol';
      e.sus = c >= 2 ? 1 : c === 1 ? Math.max(e.sus, 0.5) : Math.max(0, e.sus - 0.05);
      if (c === 1 && e.sus < 0.15) e.susSnd = true;
      if (st & 4) { if (!wasCombat && e.alertT <= 0) e.alertT = 1.6; } else if (e.alertT > 0) e.alertT -= 0.1;
      if (e.shotsN == null) { e.shotsN = shots; e.shots = shots; } else e.shotsN = shots;
    }
  }
  function remoteShot(m) {
    if (G.state !== 'play' || !R) return;
    const a = m.a; MAU.tm = m.x > 0 && m.x < 4 ? Math.floor(m.x) : 0; MAU.distant = true;
    const B = WEAP[m.w] || {}, pa = new T.Vector3(a[0], a[1], a[2]), pb = new T.Vector3(a[3], a[4], a[5]);
    if (B.arc) MAU.eclair(a.concat(Array.isArray(m.b) ? m.b.slice(0, 9) : [])); else if (B.rayon) MAU.rayon(1, pa, pb); else if (B.onde) MAU.onde(pa, pb.clone().sub(pa).normalize(), m.w); else if (MAU.trait(m.w, 0, pa, pb)); else if (!B.proj) GFX.tracer(pa, pb, 0xffc060, 1);
    GFX.flash(pa, B.col || 0xffb060, B.fl || (B.sil ? 8 : 26), 8, 0.05);
    if (!B.proj && !B.onde) { const nr = new T.Vector3().subVectors(pa, pb).normalize(); if (!MAU.impact(m.w, pb, nr)) GFX.fxImpact(pb, nr, 'metal'); }
    MAU.distant = false; if (R.model) MD.fire(R.model);
    const d = Math.hypot(a[0] - P.x, a[2] - P.z);
    const pan = clamp(-Math.sin(wrapA(Math.atan2(-(a[0] - P.x), -(a[2] - P.z)) - P.yaw)), -1, 1);
    AU.shot(m.w, DU.on ? d * 0.45 : d, pan); if (DU.on) DU.siffle(a.slice(0, 3), a.slice(3));
  }
  net.onstatus = (s) => {
    if (s === 'open') { if (G.mode === 'guest') net.send({ t: 'hello', v: DJ.VERSION, skin: prog.skin[1], money: prog.money, w: sac(prog) }); return; }
    if (s === 'close') {
      if (G.mode === 'host') {
        $('p1s').textContent = 'Déconnecté — même code pour revenir'; $('p1s').classList.remove('ok');
        G.ready[1] = false;
        if (G.state === 'play') { toast(NAMES[1] + ' a perdu la connexion. Il peut revenir avec le code ' + net.code + '.'); if (R) { R.seen = false; R.model.visible = false; } if (G.W) for (const k in G.W.holders) G.W.holders[k].delete(1); }
      } else if (G.mode === 'guest') {
        $('lostT').textContent = "La connexion avec l'hôte (" + NAMES[0] + ') a été coupée.';
        $('lost').classList.add('on');
        releaseInput();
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
    refreshTitle();
  }
  function refreshTitle() {
    const nd = prog.ducks.filter(Boolean).length;
    $('tStats').textContent = prog.unlocked > 1 || prog.money ? `${fmt(prog.money)} · ${nd}/6 canards dorés · ${prog.silver.length} canards argentés · record Siège : vague ${Math.max(...prog.siege)}` : '';
  }
  function leavePlay() {
    if (G.state === 'play' || G.L) { clearLevel(); G.L = null; G.W = null; }
    $('hud').classList.remove('on');
    document.body.classList.remove('playing');
    ['keypad', 'note', 'pause', 'arsenal'].forEach((id) => $(id).classList.remove('on')); document.body.classList.remove('stand');
    AU.tension = 0; if (!AU.enFin()) AU.musicOn('titre'); AU.siren(false);
    releaseInput();
    G.state = 'menu';
    G.paused = false;
  }
  const hostProg = () => (G.mode === 'guest' && G.hostProg ? G.hostProg : prog);
  function storyList(pr) { return DJ.MISSIONS.map((m, i) => ({ m, i })).filter(({ m }) => !m.secret || allDucks(pr) || (pr.medals && pr.medals[m.id])); }
  function offers(pr) { const b = pr.cSeed || 1; return [1, 2, 3].map((tier, k) => ({ seed: b + k, tier })); }
  function specOf(sel, pr) {
    if (sel.mode === 'contract') { const o = offers(pr)[sel.i] || offers(pr)[0]; return { kind: 'contract', seed: o.seed, tier: o.tier }; }
    if (sel.mode === 'siege') return { kind: 'siege', arena: sel.arena || 0 };
    if (sel.mode === 'stand') return { kind: 'stand' };
    if (sel.mode === 'duel') return { kind: 'duel', map: sel.i };
    return { kind: 'story', mi: sel.i };
  }
  function sendLobby() {
    if (G.mode !== 'host') return;
    net.send({ t: 'lobby', v: DJ.VERSION, prog: { unlocked: prog.unlocked, ducks: prog.ducks, flags: prog.flags, medals: prog.medals, cSeed: prog.cSeed, siege: prog.siege, silver: prog.silver }, sel: G.sel, diff: G.diff });
  }
  const medalIcons = (md) => (md ? ['done', 'ghost', 'speed', 'pro', 'legend'].map((k) => `<i class="md ${k}${md[k] ? ' on' : ''}" title="${MEDN[k]}"></i>`).join('') : '');
  const MEDN = { done: 'Mission réussie', ghost: 'Fantôme : jamais repérés', speed: 'Éclair : sous le temps de référence', pro: 'Pro : personne à terre', legend: 'Légende : réussie en difficulté Légende' };
  function showLobby() {
    G.state = 'lobby';
    G.ready = [false, false];
    scr('lobby');
    const host = G.mode !== 'guest';
    const pr = hostProg();
    $('lCode').textContent = G.mode === 'solo' ? 'SOLO' : net.code || '····';
    $('lInfo').textContent = G.mode === 'solo' ? 'Partie en solo' : host ? 'Donne ce code à ton partenaire' : 'Connecté à la partie de ' + NAMES[0];
    $('p0s').textContent = G.mode === 'guest' ? 'Hôte' : 'Toi'; $('p0s').classList.add('ok');
    if (G.mode === 'solo') { $('p1s').textContent = 'Absent (solo)'; $('p1s').classList.remove('ok'); }
    else if (G.mode === 'guest') { $('p1s').textContent = 'Toi'; $('p1s').classList.add('ok'); }
    else { $('p1s').textContent = net.connected ? 'Connecté' : 'En attente…'; $('p1s').classList.toggle('ok', net.connected); }
    const nd = (pr.ducks || []).filter(Boolean).length;
    $('lDucks').textContent = `🦆 ${nd}/6 dorés · ${(prog.silver || []).length} argentés`;
    $('lMoney').textContent = fmt(prog.money);
    // onglets
    const cOk = pr.unlocked >= 2, sOk = pr.unlocked >= 3;
    $('tabs').innerHTML = [['story', 'Histoire', true], ['contract', 'Contrats', cOk], ['siege', 'Siège', sOk], ['duel', 'Duel 1 contre 1', true], ['stand', 'Stand de tir', true]].map(([k, n, ok]) => `<button data-m="${k}" class="${G.sel.mode === k ? 'sel' : ''}${ok ? '' : ' lock'}">${n}${ok ? '' : ' 🔒'}</button>`).join('');
    $('tabs').querySelectorAll('button').forEach((b) => (b.onclick = () => {
      if (!host) return;
      const k = b.dataset.m;
      if (k === 'contract' && !cOk) { $('lHint').textContent = 'Les Contrats se débloquent après Les Docks.'; return; }
      if (k === 'siege' && !sOk) { $('lHint').textContent = 'Le Siège se débloque après La Banque Centrale.'; return; }
      G.sel = { mode: k, i: k === 'story' ? Math.min(prog.unlocked - 1, 6) : 0, arena: 0 }; showLobby(); sendLobby();
    }));
    const ml = $('mlist');
    let html = '';
    if (G.sel.mode === 'story') {
      html = storyList(pr).map(({ m, i }) => {
        const lock = i + 1 > pr.unlocked && !(m.secret && allDucks(pr));
        const md = pr.medals && pr.medals[m.id];
        const duck = m.duck != null ? (pr.ducks && pr.ducks[m.duck] ? '🦆 trouvé' : '🦆 ?') : m.secret ? '★ secrète' : '';
        return `<button class="mc${lock ? ' lock' : ''}${i === G.sel.i ? ' sel' : ''}" data-i="${i}"><img src="${m.img}" alt=""><span class="duck">${lock ? '🔒' : duck}</span><span class="lbl"><small>${m.secret ? 'Mission secrète' : 'Mission ' + (i + 1)}</small><strong>${esc(m.name)}</strong><span class="mds">${medalIcons(md)}</span></span></button>`;
      }).join('');
    } else if (G.sel.mode === 'contract') {
      html = offers(pr).map((o, k) => {
        const d = DJ.PROC.describe(o.seed, o.tier);
        return `<button class="mc ct${k === G.sel.i ? ' sel' : ''}" data-i="${k}"><img src="img/m_contract.jpg" alt=""><span class="duck">${'★'.repeat(o.tier)}${'☆'.repeat(3 - o.tier)}</span><span class="lbl"><small>Contrat n°${o.seed} · ${['', 'Facile', 'Sérieux', 'Gros coup'][o.tier]}</small><strong>${esc(d.name)}</strong><span class="sub">${esc(DJ.PROC.VARIANTS[d.variant])} · ${esc(d.bag)}</span></span></button>`;
      }).join('') + (host ? '<button class="mc reroll" data-i="r"><span class="lbl"><strong>↻ Nouveaux contrats</strong><small>Lou passe quelques coups de fil</small></span></button>' : '');
    } else if (G.sel.mode === 'stand') {
      html = `<button class="mc st1 sel" data-i="0"><img src="img/m_stand.jpg" alt=""><span class="duck">${WORDER.length} armes</span><span class="lbl"><small>Libre-service, munitions infinies</small><strong>Le stand de Lou</strong><span class="sub">Essaie toutes les armes du jeu avant de les acheter</span></span></button>`;
    } else if (G.sel.mode === 'duel') {
      html = DU.CARTES.map((c, k) => `<button class="mc du${k === G.sel.i ? ' sel' : ''}" data-i="${k}"><img src="${c.img}" alt=""><span class="duck">🎯 5</span><span class="lbl"><small>Au premier à 5</small><strong>${esc(c.name)}</strong><span class="sub">${esc(c.desc)}</span></span></button>`).join('');
    } else {
      html = DJ.PROC.ARENAS.map((a, k) => `<button class="mc${k === (G.sel.arena || 0) ? ' sel' : ''}" data-i="${k}"><img src="img/m_siege.jpg" alt=""><span class="duck">record : vague ${(pr.siege || [])[k] || 0}</span><span class="lbl"><small>Siège · vagues infinies</small><strong>${esc(a.name)}</strong></span></button>`).join('');
    }
    ml.innerHTML = html;
    ml.querySelectorAll('.mc').forEach((b) => (b.onclick = () => {
      if (!host) return;
      const v = b.dataset.i;
      if (v === 'r') { prog.cSeed += 3; saveProg(); AU.click(); showLobby(); sendLobby(); return; }
      const i = +v;
      if (G.sel.mode === 'story') {
        const m = DJ.MISSIONS[i];
        if (i + 1 > prog.unlocked && !(m.secret && allDucks(prog))) { $('lHint').textContent = 'Terminez les missions précédentes pour débloquer celle-ci.'; return; }
        G.sel.i = i;
      } else if (G.sel.mode === 'contract' || G.sel.mode === 'duel') G.sel.i = i;
      else G.sel.arena = i;
      AU.click(); showLobby(); sendLobby();
    }));
    // difficulté
    $('diffs').innerHTML = DIFF.map((d, k) => `<button data-k="${k}" class="${G.diff === k ? 'sel' : ''}">${d.name}</button>`).join('') + `<p>${G.sel.mode === 'duel' ? (G.mode === 'solo' || !net.connected ? "Règle l'adresse de L'Araignée, le robot tireur que tu affrontes sans adversaire humain." : 'Sans effet entre vous deux : mêmes armes, même santé.') : esc(DIFF[G.diff].desc)}</p>`;
    $('diffs').querySelectorAll('button').forEach((b) => (b.onclick = () => { if (!host) return; G.diff = +b.dataset.k; prog.diff = G.diff; saveProg(); AU.click(); showLobby(); sendLobby(); }));
    // personnage (solo)
    $('charSel').style.display = G.mode === 'solo' ? '' : 'none';
    if (G.mode === 'solo') {
      $('charSel').innerHTML = 'Jouer : ' + [0, 1].map((k) => `<button data-k="${k}" class="${prog.char === k ? 'sel' : ''}" style="color:${COLS[k]}">${NAMES[k]} <small>${ABIL[k].name}</small></button>`).join('');
      $('charSel').querySelectorAll('button').forEach((b) => (b.onclick = () => { prog.char = +b.dataset.k; saveProg(); G.me = prog.char; AU.click(); showLobby(); }));
    }
    $('bGo').style.display = host ? '' : 'none';
    $('lHint').textContent = host ? (G.mode === 'host' && !net.connected ? 'Tu peux attendre ton partenaire, ou lancer seul : il te rejoindra en cours de route.' + (G.sel.mode === 'duel' ? " D'ici là, tu affrontes un robot." : '') : '') : "L'hôte (" + NAMES[0] + ') choisit la mission et la difficulté. Toi, passe à La Planque pour t\'équiper !';
  }
  function briefOf(spec, M) {
    if (spec.kind === 'siege') return ["Lou a trouvé une planque à défendre. La Couronne veut la récupérer, et elle enverra tout ce qu'elle a.", 'Tenez le plus longtemps possible. Entre deux vagues, les caisses du centre se remplissent : munitions et soins.', 'Toutes les 5 vagues, un commandant de la Couronne vient en personne. Chaque vague rapporte de l\'argent, même si vous tombez.'];
    return M.brief || [];
  }
  function showBrief(spec) {
    G.state = 'brief';
    G.spec = spec;
    const M = missionFor(spec);
    G.briefM = M;
    scr('brief');
    $('bNum').textContent = spec.kind === 'story' ? (M.secret ? 'Mission secrète' : 'Mission ' + (spec.mi + 1) + ' / 7') : spec.kind === 'contract' ? 'Contrat n°' + spec.seed + ' · ' + '★'.repeat(spec.tier) : spec.kind === 'duel' ? 'Duel de snipers' : spec.kind === 'stand' ? 'Stand de tir' : 'Siège';
    $('bTitle').textContent = M.name;
    $('bImg').src = M.img || 'img/m_siege.jpg';
    const extra = spec.kind === 'contract' ? `<p class="st">Gain : ×${M.reward} · Sacs de butin à ramener à la camionnette. Un canard argenté se cache peut-être derrière un mur creux…</p>` : '';
    $('bText').innerHTML = briefOf(spec, M).map((p) => `<p>${esc(p)}</p>`).join('') + extra +
      `<p class="st">Difficulté : <b>${DIFF[G.diff].name}</b>. Tu joues <b style="color:${COLS[G.me]}">${NAMES[G.me]}</b> — capacité <b>${ABIL[G.me].name}</b> : ${esc(ABIL[G.me].desc)}</p>` +
      `<p class="st">${G.mode === 'solo' ? 'En solo, les mécanismes à deux te laissent plus de temps, et l\'adrénaline te relève une fois par point de contrôle.' : "Parlez-vous ! Un garde de dos se neutralise sans bruit. Si l'un tombe, l'autre a quelques secondes pour le relever."}</p>`;
    if (spec.kind === 'duel') $('bText').innerHTML = M.brief.map((p) => `<p>${esc(p)}</p>`).join('') + `<p class="st">${isTouch ? '<b>VISER</b> ouvre la lunette, <b>SOUFFLE</b> (maintenu) la stabilise, <b>BAISSER</b> et <b>SAUTER</b> pour jouer avec les murets.' : 'Clic droit : lunette · Maj dans la lunette : retenir son souffle · C : s\'accroupir · Espace : sauter · R : recharger.'}</p>` + `<p class="st">${G.mode !== 'guest' && !net.connected ? `Adversaire : <b>L'Araignée</b> (robot, niveau ${DIFF[G.diff].name}).` : 'Adversaire : <b style="color:' + COLS[1 - G.me] + '">' + NAMES[1 - G.me] + '</b>. Mêmes armes pour les deux, les améliorations ne comptent pas.'}</p>`;
    const cf = $('bFus'); cf.innerHTML = spec.kind !== 'duel' ? '' : 'Ton fusil : ' + FUSILS.map((w) => `<button data-w="${w}" class="${fusil() === w ? 'sel' : ''}"><img src="img/a_${w}.webp" alt="">${WEAP[w].name}</button>`).join('');
    cf.querySelectorAll('button').forEach((b) => (b.onclick = () => { prog.fusil = b.dataset.w; saveProg(); AU.click(); cf.querySelectorAll('button').forEach((x) => x.classList.toggle('sel', x === b)); }));
    $('bReady').disabled = false;
    $('bBack').style.display = G.mode === 'guest' ? 'none' : '';
    updRdy();
  }
  function updRdy() {
    if (G.mode === 'solo') { $('bRdy').textContent = ''; return; }
    $('bRdy').textContent = `${NAMES[0]} : ${G.ready[0] ? 'prêt' : '…'} · ${NAMES[1]} : ${G.ready[1] ? 'prêt' : net.connected ? '…' : 'absent'}`;
  }
  async function launch(spec, o) {
    $('load').style.display = 'flex';
    $('loadT').textContent = 'Chargement du niveau…';
    G.state = G.state === 'play' ? 'charge' : G.state;
    try { const M = missionFor(spec), sk = o.skins || prog.skin; DJ.GORE.charge(); MD.armes = M.libre ? [fusil()] : sac(prog); await E.prepare(M, [sk[G.me], sk[1 - G.me]], (k, t) => { $('loadT').textContent = `${t}… ${Math.round(k * 100)} %`; }); }
    catch (e) { console.error(e); toast('Chargement incomplet : ' + e.message); }
    await DJ.GORE.charge();
    await new Promise((r) => setTimeout(r, 30));
    try { startMission(spec, o); }
    catch (e) { console.error(e); toast('Erreur au chargement : ' + e.message); }
    $('load').style.display = 'none';
  }
  function maybeStart() {
    if (G.mode === 'guest' || G.state !== 'brief') return;
    if (!G.ready[0]) return;
    if (G.mode === 'host' && net.connected && !G.ready[1]) return;
    const spec = G.spec, M = missionFor(spec);
    const codes = {};
    for (const k in M.codes || {}) { let s = ''; for (let i = 0; i < M.codes[k]; i++) s += Math.floor(Math.random() * 10); codes[k] = s; }
    const n = G.mode === 'host' && net.connected ? 2 : 1;
    const o = { codes, flags: Object.assign({}, prog.flags), n, diff: G.diff, skins: G.mode === 'solo' ? prog.skin.slice() : [prog.skin[0], G.guestSkin || 'vega'] };
    if (G.mode === 'host') net.send({ t: 'start', spec, o });
    launch(spec, o);
  }

  /* ---------------------------------------------------------------- fin de mission */
  function endMission(m) {
    const W = G.W;
    if (!W || W.shown) return;
    W.ended = true; W.shown = true; AU.fin(!m.fail);
    const spec = m.spec || G.spec, M = missionFor(spec);
    const Df = DIFF[m.diff != null ? m.diff : W.diff];
    let reward = 0, medals = null, newMed = [];
    const lines = [];
    if (spec.kind === 'siege') {
      const wv = m.siegeWave || (W.siege && W.siege.wave) || 0;
      const done = Math.max(0, wv - 1);
      reward = Math.round((m.cash || 0) * Df.reward + 300 * done);
      if (done > (prog.siege[spec.arena] || 0)) { prog.siege[spec.arena] = done; lines.push('Nouveau record : vague ' + done + ' !'); }
    } else if (!m.fail) {
      const key = spec.kind === 'story' ? M.id : 'contract' + spec.tier;
      medals = { done: true, ghost: !m.detected, speed: m.time <= (M.par || 600), pro: !m.downs, legend: m.diff === 2 };
      const old = prog.medals[key] || {};
      for (const k in medals) if (medals[k] && !old[k]) newMed.push(k);
      prog.medals[key] = Object.assign({}, old, Object.fromEntries(Object.entries(medals).filter(([, v]) => v)));
      reward = Math.round(((m.cash || 0) + 1500) * Df.reward * (spec.kind === 'contract' ? M.reward : 1) + newMed.length * 1000);
      if (spec.kind === 'story') {
        prog.unlocked = Math.max(prog.unlocked, Math.min(7, spec.mi + 2));
        if (G.mode !== 'guest') for (const f in W.flags) prog.flags[f] = prog.flags[f] || W.flags[f];
      } else {
        prog.cDone++;
        if (G.mode !== 'guest' && spec.seed >= prog.cSeed && spec.seed < prog.cSeed + 3) prog.cSeed += 3;
        if (m.silver && !prog.silver.includes(spec.seed)) prog.silver.push(spec.seed);
      }
      prog.stats.heists++;
      const best = prog.best[key];
      if (!best || m.time < best.time) prog.best[key] = { time: m.time, cash: m.cash };
    } else reward = Math.round((m.cash || 0) * 0.25);
    prog.money += reward; prog.stats.earned += reward;
    saveProg();
    toast(m.fail ? 'Mission échouée…' : spec.kind === 'siege' ? 'Le Siège est tombé.' : 'Mission réussie !', true);
    setTimeout(() => {
      leavePlay();
      G.state = 'end';
      scr('end');
      $('eNum').textContent = m.fail ? 'Mission échouée' : spec.kind === 'siege' ? 'Siège terminé' : spec.kind === 'contract' ? 'Contrat rempli' : 'Mission réussie';
      $('eTitle').textContent = M.name;
      const t = m.time || 0, mm = Math.floor(t / 60), ss = String(t % 60).padStart(2, '0');
      const st = [['Temps', mm + ':' + ss], ['Butin', fmt(m.cash || 0)], [NAMES[0] + ' — éliminés', (m.kills || [])[0] || 0], [NAMES[1] + ' — éliminés', (m.kills || [])[1] || 0]];
      if (spec.kind === 'siege') st.unshift(['Vagues tenues', Math.max(0, (m.siegeWave || 1) - 1)]);
      if (m.secured) st.push(['Sacs sécurisés', m.secured]);
      st.push(['Ta part', '+' + fmt(reward)]);
      $('eStats').innerHTML = st.map(([a, b]) => `<div>${esc(a)}<b>${esc(b)}</b></div>`).join('');
      $('eMedals').innerHTML = medals ? Object.keys(MEDN).map((k) => `<div class="medal${medals[k] ? ' on' : ''}${newMed.includes(k) ? ' new' : ''}"><i class="md ${k}${medals[k] ? ' on' : ''}"></i>${MEDN[k]}${newMed.includes(k) ? ' <b>+1 000 €</b>' : ''}</div>`).join('') : '';
      let txt = lines.map((l) => `<p class="gold">${esc(l)}</p>`).join('');
      if (m.fail) txt += `<p>${esc(m.reason || 'Vous êtes tombés.')}</p><p class="st">Vous gardez un quart du butin ramassé. Essayez une difficulté plus basse, ou améliorez votre équipement à La Planque.</p>`;
      if (!m.fail && spec.kind === 'story') {
        if (M.duck != null) txt += m.ducks && m.ducks.length ? '<p class="gold">Vous avez trouvé le canard doré de cette mission !</p>' : '<p class="st">Un canard doré est caché dans cette mission… vous ne l\'avez pas trouvé.</p>';
        if (M.ending) {
          txt += M.ending.map((p) => `<p>${esc(p)}</p>`).join('');
          if (M.secretEnding) txt += allDucks(prog) ? M.secretEnding.map((p) => `<p class="gold">${esc(p)}</p>`).join('') : '<p class="st">Il existe une fin secrète… pour ceux qui trouvent les 6 canards dorés.</p>';
        }
      }
      if (!m.fail && m.silver) txt += `<p class="gold">Canard argenté trouvé ! (${prog.silver.length}/5 pour débloquer la tenue « Vega Néon »)</p>`;
      $('eText').innerHTML = txt;
      $('eGo').style.display = G.mode === 'guest' ? 'none' : '';
      $('eRetry').style.display = G.mode === 'guest' ? 'none' : '';
      $('eHint').textContent = G.mode === 'guest' ? "En attente de l'hôte…" : '';
      $('eMoney').textContent = 'Total : ' + fmt(prog.money);
    }, 2200);
  }
  // fin d'un duel : chacun sur son écran
  function finDuel(r) {
    if (G.W) G.W.ended = true; leavePlay(); AU.fin(r.gagne); G.state = 'end'; scr('end'); const inv = G.mode === 'guest';
    $('eNum').textContent = r.gagne ? 'Duel gagné' : 'Duel perdu'; $('eTitle').textContent = r.titre; $('eStats').innerHTML = r.stats.map(([a, b]) => `<div>${esc(a)}<b>${esc(b)}</b></div>`).join(''); $('eMedals').innerHTML = '';
    $('eText').innerHTML = `<p class="${r.gagne ? 'gold' : ''}">${r.gagne ? 'Une balle, un nom de moins sur la liste.' : "Raté cette fois. La revanche n'attend pas."}</p>`; $('eGo').style.display = inv ? 'none' : ''; $('eRetry').style.display = inv ? 'none' : ''; $('eHint').textContent = inv ? "En attente de l'hôte…" : ''; $('eMoney').textContent = 'Total : ' + fmt(prog.money);
  }
  $('eGo').onclick = () => {
    if (G.mode === 'guest') return;
    if (G.sel.mode === 'story') G.sel.i = Math.min(6, Math.max(G.sel.i, prog.unlocked - 1));
    if (G.mode === 'host') net.send({ t: 'toLobby' });
    showLobby(); sendLobby();
  };
  $('eRetry').onclick = () => {
    if (G.mode === 'guest') return;
    const spec = G.spec.kind === 'contract' ? specOf(G.sel, prog) : G.spec;
    G.ready = [false, false];
    showBrief(spec);
    if (G.mode === 'host') net.send({ t: 'brief', spec, r: G.ready });
  };

  /* ---------------------------------------------------------------- La Planque (boutique) */
  const SKINS = { nox: ['NOX', 0, 0], nox1: ['NOX « Ombre »', 0, 6000], nox2: ['NOX « Or »', 0, 'ducks'], vega: ['VEGA', 1, 0], vega1: ['VEGA « Rouge »', 1, 6000], vega2: ['VEGA « Néon »', 1, 'silver'] };
  function shopItems() {
    const it = [];
    for (const w of WORDER) {
      const B = WEAP[w];
      if (!prog.owned.includes(w)) it.push({ g: MAU.groupe(w), w, n: B.name, d: weapDesc(w), p: B.price, buy: () => { const c = sac(prog); prog.owned.push(w); if (c.length < SAC) c.push(w); prog.sac = c; } });
      else {
        const l = prog.up[w] || 0;
        if (l < 3) it.push({ g: 'Améliorations', n: B.name + ' niv. ' + (l + 1), d: '+12 % dégâts, +15 % chargeur et réserve, rechargement −8 %', p: [2000, 4000, 7000][l], buy: () => { prog.up[w] = l + 1; } });
      }
    }
    { const c = sac(prog); const h = it.filter((x) => x.g !== 'Améliorations').sort((a, b) => (a.g < b.g ? -1 : a.g > b.g ? 1 : 0)), a = it.filter((x) => x.g === 'Améliorations'); it.length = 0; it.push(...h);
      for (const w of WORDER) if (prog.owned.includes(w)) it.push({ g: `Râtelier — armes emportées (${c.length}/${SAC})`, w, n: WEAP[w].name, d: c.includes(w) ? 'Emportée en mission' : c.length >= SAC ? 'Sac plein : reposez une arme d’abord' : 'Laissée à la Planque', p: c.length >= SAC && !c.includes(w) ? null : 0, own: true, lbl: c.includes(w) ? '✓' : 'Prendre', sel: c.includes(w), buy: () => { prog.sac = c.includes(w) ? (c.length > 1 ? c.filter((x) => x !== w) : c) : c.concat(w); } });
      it.push(...a); }
    const lv = (k, prices, n, d) => { const l = prog[k]; if (l < prices.length) it.push({ g: 'Équipement', n: n + ' ' + (l + 1) + '/' + prices.length, d, p: prices[l], buy: () => { prog[k] = l + 1; } }); };
    lv('vest', [2500, 5000, 9000], 'Gilet pare-balles', "+25 d'armure (absorbe 70 % des dégâts)");
    lv('hpLvl', [3000, 6000], 'Endurance', '+15 points de santé');
    lv('nadeLvl', [2500, 5000, 8000], 'Ceinture à grenades', '+1 grenade par mission');
    lv('cdLvl', [4000, 8000], 'Entraînement', 'Capacité spéciale rechargée 12 % plus vite');
    for (const k in SKINS) {
      const [n, who, price] = SKINS[k];
      const owned = prog.skins.includes(k);
      if (owned) { it.push({ g: 'Tenues', n, d: prog.skin[who] === k ? 'Portée' : 'Cliquer pour porter', p: 0, own: true, sel: prog.skin[who] === k, buy: () => { prog.skin[who] = k; if (G.mode === 'guest' && who === 1) net.send({ t: 'skin', skin: k }); } }); continue; }
      if (price === 'ducks') it.push({ g: 'Tenues', n, d: 'Trouvez les 6 canards dorés', p: allDucks(prog) ? 0 : null, buy: () => { prog.skins.push(k); prog.skin[who] = k; } });
      else if (price === 'silver') it.push({ g: 'Tenues', n, d: `Trouvez 5 canards argentés dans les Contrats (${prog.silver.length}/5)`, p: prog.silver.length >= 5 ? 0 : null, buy: () => { prog.skins.push(k); prog.skin[who] = k; } });
      else it.push({ g: 'Tenues', n, d: 'Tenue alternative', p: price, buy: () => { prog.skins.push(k); prog.skin[who] = k; } });
    }
    return it;
  }
  function weapDesc(w) {
    const B = WEAP[w];
    return MAU.DESC[w] || { smg: 'Cadence élevée, peu précise de loin', shotgun: 'Dévastateur au contact', rifle: 'Polyvalent et précis', magnum: 'Énorme, traverse les boucliers et deux ennemis', lmg: '80 balles, ralentit un peu', launcher: 'Grenades à impact. Pour les blindés.' }[w] || '' + (B.sil ? ' (silencieux)' : '');
  }
  function showShop() {
    G.state = 'shop';
    scr('shop');
    $('shopMoney').textContent = fmt(prog.money);
    const items = shopItems();
    let html = '', grp = '';
    items.forEach((it, k) => {
      if (it.g !== grp) { grp = it.g; html += `<h3>${esc(grp)}</h3>`; }
      const can = it.p != null && prog.money >= it.p;
      const lbl = it.lbl ? it.lbl : it.own ? (it.sel ? '✓' : 'Porter') : it.p == null ? '🔒' : it.p === 0 ? 'Gratuit' : fmt(it.p);
      html += `<button class="si${can ? '' : ' no'}${it.sel ? ' sel' : ''}" data-k="${k}">${it.w ? `<img src="img/a_${it.w}.webp" alt="" loading="lazy">` : ''}<span><b>${esc(it.n)}</b><small>${esc(it.d)}</small></span><em>${lbl}</em></button>`;
    });
    $('shopList').innerHTML = html;
    $('shopList').querySelectorAll('.si').forEach((b) => (b.onclick = () => {
      const it = items[+b.dataset.k];
      if (it.p == null || prog.money < it.p) { AU.empty(); return; }
      prog.money -= it.p; it.buy(); saveProg(); AU.cash(); showShop();
    }));
  }
  $('bShop').onclick = () => { AU.init(); showShop(); };
  $('shopBack').onclick = () => { showLobby(); };
  $('shopStand').onclick = () => { if (G.mode === 'guest') { toast(NAMES[0] + ' (l’hôte) peut lancer le stand de tir pour vous deux.'); return; } G.sel = { mode: 'stand', i: 0, arena: 0 }; AU.click(); showLobby(); sendLobby(); };

  /* ---------------------------------------------------------------- écran titre */
  $('bHost').onclick = async () => {
    AU.init();
    $('terr').textContent = '';
    $('load').style.display = 'flex'; $('loadT').textContent = 'Ouverture de la partie…';
    try {
      await net.host();
      G.mode = 'host'; G.me = 0; G.diff = prog.diff;
      G.sel = { mode: 'story', i: Math.min(prog.unlocked - 1, 6), arena: 0 };
      showLobby();
    } catch (e) { console.warn(e); $('terr').textContent = DJ.netError(e); }
    $('load').style.display = 'none';
  };
  $('bJoin').onclick = async () => {
    AU.init();
    const code = $('code').value.trim().toUpperCase();
    if (code.length !== 4) { $('terr').textContent = 'Entre le code à 4 lettres de ton partenaire.'; return; }
    $('terr').textContent = '';
    $('load').style.display = 'flex'; $('loadT').textContent = 'Connexion…';
    G.mode = 'guest'; G.me = 1;
    try { await net.join(code); G.state = 'lobby'; scr('lobby'); $('lCode').textContent = code; $('mlist').innerHTML = ''; $('lInfo').textContent = 'Connexion…'; }
    catch (e) { console.warn(e); G.mode = null; $('terr').textContent = DJ.netError(e); }
    $('load').style.display = 'none';
  };
  $('code').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('bJoin').click(); });
  $('bSolo').onclick = () => { AU.init(); G.mode = 'solo'; G.me = prog.char || 0; G.diff = prog.diff; G.sel = { mode: 'story', i: Math.min(prog.unlocked - 1, 6), arena: 0 }; showLobby(); };
  $('bLeave').onclick = () => { net.close(); toTitle(); };
  $('bGo').onclick = () => {
    AU.init();
    const spec = specOf(G.sel, prog);
    G.ready = [false, false];
    showBrief(spec);
    if (G.mode === 'host') net.send({ t: 'brief', spec, r: G.ready });
  };
  $('bBack').onclick = () => { if (G.mode === 'guest') return; G.ready = [false, false]; showLobby(); sendLobby(); };
  $('bReady').onclick = () => {
    AU.init();
    $('bReady').disabled = true;
    if (G.mode === 'guest') { net.send({ t: 'ready', skin: prog.skin[1] }); G.ready[1] = true; updRdy(); return; }
    G.ready[0] = true; updRdy();
    if (G.mode === 'host') net.send({ t: 'rdy', r: G.ready });
    maybeStart();
  };
  if (!isTouch) { const jh = $('joyHint'); if (jh) jh.remove(); }
  refreshTitle();
  E.preload().catch(() => {});

  /* ================================================================ boucle */
  let nImg = 0, aRegler = false, last = performance.now(), fpsAcc = 0, fpsN = 0, fpsT = 0;
  const _sh = new T.Vector3();
  function frame(tm) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (tm - last) / 1000);
    last = tm;
    if (G.state !== 'play' || !G.L || !P) return;
    if (aRegler || (++nImg % 12 === 0 && mauvaise())) { aRegler = false; resize(); } // juste avant de dessiner : redimensionner efface l'écran
    if (!G.paused) {
      playerUpdate(dt);
      if (G.mode !== 'guest') hostUpdate(dt);
      worldUpdate(dt);
    }
    if (G.state !== 'play' || !G.L) return;
    const cine = DU.on && DU.camera(dt); if (vGun.visible === cine) vGun.visible = !cine;
    if (G.state !== 'play' || !G.L) return;
    hud(dt);
    if (radioT > 0) { radioT -= dt; if (radioT <= 0) nextRadio(); }
    // tremblement de caméra
    const sa = GFX.shakeA || 0;
    if (sa > 0) { _sh.set((Math.random() - 0.5) * sa * 0.08, (Math.random() - 0.5) * sa * 0.08, 0); camera.position.add(_sh); camera.rotation.z += (Math.random() - 0.5) * sa * 0.02; }
    E.cam.copy(camera.position); camera.updateMatrixWorld(); MD.monde.value.copy(camera.matrixWorld);
    GFX.update(dt, camera, innerHeight * renderer.getPixelRatio());
    const gr = G.L.th.grade || {};
    const low = P.hp < P.max * 0.3 && !P.down ? 1 : 0;
    const rage = P.abT > 0 && P.ab === 1, scan = G.W.scanT > 0;
    const tint = (gr.tint || [1, 1, 1]).slice();
    if (rage) { tint[0] *= 1.12; tint[2] *= 0.9; }
    if (scan) { tint[2] *= 1.12; tint[0] *= 0.94; }
    GFX.render(scene, camera, vScene, vCam, {
      exposure: (gr.exposure || 1) * (P.oeil || 1), bloom: 0.62 * (gr.bloom != null ? gr.bloom : 0.8), sat: (gr.sat || 1) * (P.down ? 0.25 : low ? 0.7 : 1), con: gr.con || 1.05,
      tint, lift: gr.lift || [0, 0, 0], vig: (gr.vig || 0.5) + low * 0.25 + (P.down ? 0.4 : 0), dmg: Math.max(dmgV, low * 0.25), ab: dmgV * 0.8 + (rage ? 0.35 : 0), grain: 0.5 * 0.045, flash: Math.max(0, flashT) * 2,
    });
    MAU.apresRendu(renderer.domElement, camera);
    // résolution dynamique si le téléphone rame
    fpsAcc += dt; fpsN++; fpsT += dt;
    if (fpsT > 3) {
      const fps = fpsN / fpsAcc;
      G.fps = fps;
      if (fps < 30 && G.dynRes > 0.55) { G.dynRes -= 0.1; aRegler = true; }
      else if (fps > 54 && G.dynRes < 1) { G.dynRes = Math.min(1, G.dynRes + 0.05); aRegler = true; }
      fpsAcc = fpsN = fpsT = 0;
    }
  }
  requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) last = performance.now(); });

  DU.lie({ G, scene, camera, NAMES, COLS, P: () => P, R: () => R, prog: () => prog, saveProg, takeDamage, hitmark, banner, toast, viser, remoteShot, fin: finDuel });
  // Débogage (console) : DJG.debug
  G.debug = { viser, tire: () => { P.fireCD = 0; P.swapT = 0; fire(); }, arme: (w) => { if (!P.owned.includes(w)) P.owned.push(w); if (!P.ammo[w]) P.ammo[w] = { mag: wstat(w).mag, res: 99 }; switchWeapon(w); }, mem: () => renderer.info.memory, info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, fps: G.fps, dyn: G.dynRes }), req, emit, hostReq, setStage, enemies: () => enemies, P: () => P, R: () => R, W: () => G.W, sigVal, launch, ent, prog: () => prog, saveProg, showShop, showLobby, interInfo, spawnEnemy, killAll: () => enemies.forEach((e) => !e.dead && killEnemy(e, 0)), fire, throwGrenade, useAbility, doPing, useDown, useUp, takeDamage, setAlarm, nades: () => nades, keys, setFire: (v) => (fireHeld = v) };
})();
