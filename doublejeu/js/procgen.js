/* DOUBLE JEU — génération procédurale : contrats (braquages infinis, reproductibles par leur numéro)
   et arènes du mode Siège (vagues de plus en plus dures). */
(function () {
  'use strict';
  const DJ = (window.DJ = window.DJ || {});
  const PROC = (DJ.PROC = {});

  function rng(seed) {
    let a = seed >>> 0;
    const f = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    f.int = (a, b) => a + Math.floor(f() * (b - a + 1));
    f.pick = (arr) => arr[Math.floor(f() * arr.length)];
    f.shuffle = (arr) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
    return f;
  }
  PROC.rng = rng;

  const NAMES = [
    ['Bijouterie Lumière', 'jewel'], ['Banque Privée Azur', 'gold'], ['Galerie Montclair', 'art'], ['Entrepôt Duval', 'cash'], ["Le Coffre de l'Amiral", 'gold'],
    ['Hôtel Belvédère', 'jewel'], ['Salle des ventes Ferrand', 'art'], ['Coffre du Port Franc', 'cash'], ['Banque Mutuelle du Sud', 'gold'], ['Club Le Saphir', 'jewel'],
    ['Fondation Varenne', 'art'], ['Change Riviera', 'cash'],
  ];
  const THEMES = ['bank', 'museum', 'casino', 'datacenter'];
  const VARIANTS = {
    code: 'Code du coffre en deux moitiés',
    card: "Carte d'accès sur le chef de la sécurité",
    drill: 'Perceuse à protéger (elle se bloque)',
    sync: 'Piratage synchronisé à deux',
  };
  PROC.VARIANTS = VARIANTS;

  /* ---------------------------------------------------------------- contrat */
  PROC.contract = function (seed, tier) {
    for (let k = 0; k < 12; k++) {
      const m = tryContract(seed, tier, k);
      if (m) return m;
    }
    throw new Error('contrat impossible');
  };
  PROC.describe = function (seed, tier) {
    const r = rng(seed * 7919 + tier);
    const nm = NAMES[Math.floor(r() * NAMES.length)];
    const variant = Object.keys(VARIANTS)[Math.floor(r() * 4)];
    const th = THEMES[Math.floor(r() * THEMES.length)];
    return { name: nm[0], bag: nm[1], variant, theme: th };
  };

  function tryContract(seed, tier, attempt) {
    const d = PROC.describe(seed, tier);
    const r = rng(seed * 104729 + tier * 31 + attempt * 7);
    const W = 40, H = 30;
    const g = DJ.GRID(W, H);
    // rue (départ + camionnette)
    g.room(1, 25, 38, 4, ':');
    // découpage BSP du bâtiment (lignes 1..23)
    const leaves = [];
    (function split(x, y, w, h, depth) {
      const canH = w >= 12, canV = h >= 10;
      if (depth > 4 || (!canH && !canV) || (depth > 2 && r() < 0.25 && w * h < 140)) { leaves.push({ x, y, w, h }); return; }
      const horiz = canH && (!canV || w > h * 1.3 || (w >= h && r() < 0.6));
      if (horiz) { const s = r.int(5, w - 6); split(x, y, s, h, depth + 1); split(x + s + 1, y, w - s - 1, h, depth + 1); }
      else { const s = r.int(4, h - 5); split(x, y, w, s, depth + 1); split(x, y + s + 1, w, h - s - 1, depth + 1); }
    })(1, 1, 38, 23, 0);
    leaves.forEach((L, i) => { L.id = i; g.room(L.x, L.y, L.w, L.h, '.'); });
    // ouvertures entre pièces voisines
    const cellRoom = new Int16Array(W * H).fill(-1);
    leaves.forEach((L) => { for (let j = L.y; j < L.y + L.h; j++) for (let i = L.x; i < L.x + L.w; i++) cellRoom[j * W + i] = L.id; });
    const links = new Map();
    for (let y = 1; y < 24; y++) for (let x = 1; x < W - 1; x++) {
      if (g.at(x, y) !== '#') continue;
      const a = cellRoom[y * W + x - 1], b = cellRoom[y * W + x + 1], c = cellRoom[(y - 1) * W + x], e = cellRoom[(y + 1) * W + x];
      let p = null;
      if (a >= 0 && b >= 0 && a !== b) p = [a, b]; else if (c >= 0 && e >= 0 && c !== e) p = [c, e];
      if (!p) continue;
      const key = Math.min(p[0], p[1]) + '-' + Math.max(p[0], p[1]);
      if (!links.has(key)) links.set(key, []);
      links.get(key).push([x, y]);
    }
    // arbre couvrant + quelques boucles
    const adj = leaves.map(() => []);
    const keys = r.shuffle([...links.keys()]);
    const parent = leaves.map((_, i) => i);
    const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
    const doors = [];
    for (const k of keys) {
      const [a, b] = k.split('-').map(Number);
      const loop = find(a) === find(b);
      if (loop && r() > 0.3) continue;
      parent[find(a)] = find(b);
      const cells = links.get(k);
      const [x, y] = cells[Math.floor(cells.length / 2 + (r() - 0.5) * Math.max(0, cells.length - 2))];
      doors.push({ x, y, a, b });
      adj[a].push({ to: b, door: doors.length - 1 });
      adj[b].push({ to: a, door: doors.length - 1 });
    }
    if (leaves.some((_, i) => find(i) !== find(0))) return null;
    // entrée : pièce qui touche la rue
    const bottom = leaves.filter((L) => L.y + L.h === 24);
    if (!bottom.length) return null;
    const entry = r.pick(bottom);
    const ex = entry.x + Math.floor(entry.w / 2);
    // distances depuis l'entrée
    const dist = leaves.map(() => 1e9);
    dist[entry.id] = 0;
    const q = [entry.id];
    while (q.length) { const c = q.shift(); for (const n of adj[c]) if (dist[n.to] > dist[c] + 1) { dist[n.to] = dist[c] + 1; q.push(n.to); } }
    // coffre : pièce lointaine dont le retrait ne coupe pas le bâtiment
    const cand = leaves.filter((L) => L !== entry && L.w * L.h >= 16).sort((a, b) => dist[b.id] - dist[a.id]);
    let vault = null;
    for (const v of cand) {
      const seen = new Set([entry.id]); const qq = [entry.id];
      while (qq.length) { const c = qq.shift(); for (const n of adj[c]) if (n.to !== v.id && !seen.has(n.to)) { seen.add(n.to); qq.push(n.to); } }
      if (seen.size === leaves.length - 1) { vault = v; break; }
    }
    if (!vault) return null;
    // une seule porte pour le coffre
    const vDoors = adj[vault.id].map((n) => n.door);
    const keepDoor = vDoors[0];
    for (const di of vDoors.slice(1)) doors[di].closed = true;
    for (const [i, dd] of doors.entries()) {
      if (dd.closed) continue;
      if (i === keepDoor) g.put(dd.x, dd.y, 'V');
      else g.put(dd.x, dd.y, r() < 0.4 ? 'd' : '.');
    }
    g.put(ex, 24, 'H');
    const others = leaves.filter((L) => L !== vault && L !== entry);
    const freeCells = (L, margin = 1) => {
      const out = [];
      for (let j = L.y + margin; j < L.y + L.h - margin; j++) for (let i = L.x + margin; i < L.x + L.w - margin; i++) if (g.at(i, j) === '.') out.push([i, j]);
      return out;
    };
    const wallCells = (L) => {
      const out = [];
      for (let j = L.y; j < L.y + L.h; j++) for (let i = L.x; i < L.x + L.w; i++) {
        if (g.at(i, j) !== '.') continue;
        const nearDoor = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => 'dVH.'.includes(g.at(i + dx, j + dy)) && !(i + dx >= L.x && i + dx < L.x + L.w && j + dy >= L.y && j + dy < L.y + L.h));
        const touch = i === L.x || i === L.x + L.w - 1 || j === L.y || j === L.y + L.h - 1;
        if (touch && !nearDoor) out.push([i, j]);
      }
      return out;
    };
    const take = (arr) => { if (!arr.length) return null; const i = Math.floor(r() * arr.length); return arr.splice(i, 1)[0]; };
    const used = new Set();
    const putFree = (L, ch, margin = 1) => {
      const cells = freeCells(L, margin).filter(([i, j]) => !used.has(i + ',' + j));
      const c = take(cells);
      if (!c) return false;
      g.put(c[0], c[1], ch); used.add(c[0] + ',' + c[1]); return c;
    };
    const putWall = (L, ch) => {
      const cells = wallCells(L).filter(([i, j]) => !used.has(i + ',' + j));
      const c = take(cells);
      if (!c) return false;
      g.put(c[0], c[1], ch); used.add(c[0] + ',' + c[1]); return c;
    };
    // contenu du coffre
    const nb = 2 + tier;
    for (let i = 0; i < nb; i++) putFree(vault, 'l', 0);
    for (let i = 0; i < 3; i++) putFree(vault, '$', 0);
    putFree(vault, '*', 1) || putFree(vault, '*', 0);
    // objectif selon la variante
    const legend = {
      H: { t: 'door', hack: 3 + tier, label: 'Crocheter l\'entrée' },
      E: { t: 'zone', id: 'exit' },
      l: { t: 'loot', bag: d.bag, v: [0, 2500, 4000, 6000][tier] },
      T: { t: 'term', sig: 'cams', time: 4, label: 'Couper les caméras', done: [{ alarm: false }, { msg: 'Caméras coupées.' }] },
      C: { t: 'cam', off: 'cams' },
      F: { t: 'fake' },
      Q: { t: 'egg', silver: true, msg: 'Canard ARGENTÉ ! Lou les collectionne : +1 500 € et un pas de plus vers une tenue secrète.' },
      G: { t: 'enemy', kind: 'h' },
    };
    const codes = {};
    const stages = [{ text: "Entrez dans le bâtiment (crochetez l'entrée de service)", goal: 'H', cond: { door: 'H' }, start: [{ say: ['LOU', `Contrat : ${d.name}. ${VARIANTS[d.variant]}. Ne vous faites pas voir, et ramenez les sacs à la camionnette.`] }] }];
    const vd = doors[keepDoor];
    const outsideOfVault = (vd.a === vault.id ? leaves[vd.b] : leaves[vd.a]);
    const farRooms = others.slice().sort((a, b) => dist[b.id] - dist[a.id]);
    if (d.variant === 'code') {
      codes.vault = 4;
      legend.V = { t: 'door', sig: 'vault', kind: 'vault' };
      legend.K = { t: 'keypad', code: 'vault', sig: 'vault', label: 'Clavier du coffre' };
      legend.N = { t: 'clue', model: 'paper', title: 'Note froissée', text: 'Code coffre, début : {vault0} {vault1} _ _' };
      legend.M = { t: 'clue', model: 'pc', title: 'Messagerie interne', text: '« La fin du code coffre : _ _ {vault2} {vault3}. Effacez ce message. »' };
      // clavier : mur voisin de la porte du coffre, côté couloir
      const horizDoor = g.at(vd.x - 1, vd.y) === '#' && g.at(vd.x + 1, vd.y) === '#';
      const opts = horizDoor ? [[vd.x - 1, vd.y], [vd.x + 1, vd.y]] : [[vd.x, vd.y - 1], [vd.x, vd.y + 1]];
      let placed = false;
      for (const [kx, ky] of opts) {
        if (g.at(kx, ky) !== '#') continue;
        const side = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => cellRoom[(ky + dy) * W + kx + dx] === outsideOfVault.id);
        if (side) { g.put(kx, ky, 'K'); placed = true; break; }
      }
      if (!placed) return null;
      const r1 = farRooms[0] || entry, r2 = farRooms[1] || farRooms[0] || entry;
      if (!putWall(r1, 'N') || !putWall(r2 === r1 ? entry : r2, 'M')) return null;
      stages.push({ text: 'Trouvez les deux moitiés du code et ouvrez le coffre', goal: 'NMK', cond: { sig: 'vault' }, skip: true, start: [{ say: ['LOU', "Le code du coffre est coupé en deux. Une note quelque part, et un ordinateur. Fouillez."] }] });
    } else if (d.variant === 'card') {
      legend.V = { t: 'door', need: 'keycard', kind: 'vault', label: 'Coffre (carte)' };
      legend.h = { t: 'enemy', kind: 'h', drop: 'keycard' };
      if (!putFree(farRooms[0] || entry, 'h')) return null;
      stages.push({ text: 'Prenez la carte du chef de la sécurité', goal: 'V', cond: { item: 'keycard' }, skip: true, start: [{ say: ['LOU', "Le chef de la sécu a la carte du coffre sur lui. Un garde lourd, casque rouge. Neutralisez-le."] }] });
      stages.push({ text: 'Ouvrez le coffre avec la carte', goal: 'V', cond: { door: 'V' }, skip: true });
    } else if (d.variant === 'drill') {
      legend.V = { t: 'door', sig: 'drill', kind: 'vault' };
      legend.D = { t: 'term', sig: 'drill', time: 32 + tier * 8, auto: true, jam: true, label: 'Installer la perceuse', start: [{ alarm: true }, { wave: { tag: 'dw', kind: ['', 'ggq', 'ggqh', 'ghqwo'][tier], n: 4 + tier * 3, every: 4 } }, { say: ['LOU', "Perceuse lancée ! Elle va faire du bruit et se bloquer. Restez près d'elle."] }] };
      if (!putFree(outsideOfVault, 'D', 1) && !putFree(outsideOfVault, 'D', 0)) return null;
      stages.push({ text: 'Installez la perceuse devant le coffre et protégez-la', goal: 'D', cond: { sig: 'drill' }, skip: true, start: [{ say: ['LOU', "Pas de code pour ce coffre. La perceuse, et beaucoup de patience."] }] });
    } else {
      legend.V = { t: 'door', sig: 'vault', kind: 'vault' };
      legend.A = { t: 'term', sig: 'vault', sync: 'vault', time: 5, label: 'Piratage synchronisé' };
      legend.B = { t: 'term', sig: 'vault', sync: 'vault', time: 5, label: 'Piratage synchronisé' };
      const r1 = farRooms[0] || entry, r2 = farRooms[farRooms.length - 1] || entry;
      if (!putWall(r1, 'A') || !putWall(r2 === r1 ? entry : r2, 'B')) return null;
      stages.push({ text: 'Piratage synchronisé : tenez les DEUX terminaux en même temps', goal: 'AB', cond: { sig: 'vault' }, skip: true, start: [{ say: ['LOU', "Deux terminaux, loin l'un de l'autre. Il faut les pirater ensemble."] }] });
    }
    const need = Math.min(nb, 1 + tier);
    const finalStart = [{ say: ['LOU', `Le coffre est ouvert ! Il me faut au moins ${need} sac${need > 1 ? 's' : ''}. Lancez-les vers la camionnette.`] }];
    if (tier >= 3) finalStart.unshift({ alarm: 'lock' }, { wave: { tag: 'fw', kind: 'ghqwo', n: 8, every: 4 } });
    stages.push({ text: `Ramenez au moins ${need} sac${need > 1 ? 's' : ''} à la camionnette`, goal: 'lE', cond: { secured: need }, start: finalStart });
    stages.push({ text: 'Montez dans la camionnette, tous les deux', goal: 'E', cond: { zone: 'exit' }, start: [{ say: ['LOU', 'Parfait. On décolle dès que vous êtes montés.'] }] });
    // salle de sécurité + caméras
    if (tier >= 1 && others.length) {
      const sec = r.pick(others);
      putWall(sec, 'T');
      const big = leaves.filter((L) => L !== vault && L.w * L.h >= 30);
      for (const L of r.shuffle(big).slice(0, 1 + tier)) putWall(L, 'C');
    }
    // gardes
    const KINDS = [['g'], ['g', 'g', 'g', 'q'], ['g', 'g', 'h', 'q', 'n', 'o'], ['g', 'h', 'q', 'n', 'o', 'w', 'j']][tier];
    const nGuards = 4 + tier * 3;
    const rooms = leaves.filter((L) => L !== entry);
    for (let i = 0; i < nGuards; i++) { const L = rooms[i % rooms.length]; const k = r.pick(KINDS); putFree(L, k === 'h' ? 'G' : k, 0); }
    putFree(entry.h > 4 ? farRooms[0] || vault : vault, 'g', 0);
    // décor, lampes, soins
    const PROPS = { bank: 'tts', museum: 'uue', casino: 'mmrx', datacenter: 'sst' }[d.theme];
    for (const L of leaves) {
      if (L !== vault) putFree(L, '*', 1) || putFree(L, '*', 0);
      if (L.w * L.h > 40) putFree(L, '*', 1);
      if (L === vault) continue;
      const n = Math.floor((L.w * L.h) / 18);
      for (let i = 0; i < n; i++) putWall(L, PROPS[Math.floor(r() * PROPS.length)]);
      if (r() < 0.25) putWall(L, 'b');
    }
    putFree(r.pick(others.length ? others : [entry]), '+', 0);
    putFree(r.pick(others.length ? others : [entry]), 'a', 0);
    // sac bonus hors du coffre
    if (others.length && r() < 0.7) putFree(r.pick(others), 'l', 0);
    // canard argenté dans un placard derrière un faux mur
    for (let k = 0; k < 200; k++) {
      const x = r.int(2, W - 3), y = r.int(2, 22);
      if (g.at(x, y) !== '#') continue;
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      const dd = dirs.find(([dx, dy]) => g.at(x + dx, y + dy) === '.' && g.at(x - dx, y - dy) === '#');
      if (!dd) continue;
      const bx = x - dd[0], by = y - dd[1];
      if (bx < 1 || by < 1 || bx > W - 2 || by > 23) continue;
      if (dirs.some(([dx, dy]) => (bx + dx !== x || by + dy !== y) && g.at(bx + dx, by + dy) !== '#')) continue;
      g.put(x, y, 'F'); g.put(bx, by, 'Q');
      break;
    }
    // rue
    g.put(4, 27, '1').put(5, 27, '2').room(33, 26, 3, 2, 'E').put(30, 25, 'v').put(31, 25, 'v').put(10, 26, '*').put(26, 26, '*');
    g.put(2, 25, 'R').put(37, 28, 'R').put(18, 28, 'R');
    for (const L of others.slice(0, 2)) putFree(L, 'R', 0);
    const map = g.rows();
    // validation : tout ce qui compte doit être atteignable
    const SOL = '#=Wctpsmvryueixzb';
    const blocked = (c) => SOL.includes(c) || (legend[c] && ['term', 'keypad', 'switch'].includes(legend[c].t)) || (legend[c] && legend[c].t === 'clue');
    const seen = new Set(['4,27']); const qq = [[4, 27]];
    while (qq.length) { const [x, y] = qq.shift(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = nx + ',' + ny; if (seen.has(k) || nx < 0 || ny < 0 || nx >= W || ny >= H) continue; if (blocked(map[ny][nx])) continue; seen.add(k); qq.push([nx, ny]); } }
    const reach = (x, y) => seen.has(x + ',' + y) || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen.has(x + dx + ',' + (y + dy)));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = map[y][x]; if ('VKNMABDlhETH'.includes(c) && !reach(x, y)) return null; }
    const th = Object.assign({}, DJ.THEMES[d.theme]);
    th.floorOut = 'asphalt'; th.moon = th.moon || { dir: [0.4, 0.6, 0.6], c: 0x9ab0e0, i: 0.3 }; th.skyline = th.skyline || { h: 50 };
    const reward = [0, 1, 1.6, 2.4][tier];
    return {
      id: 'contract', contract: { seed, tier, variant: d.variant }, name: d.name, img: 'img/m_contract.jpg', theme: th, map, legend, stages, codes,
      reinf: { kind: KINDS.filter((k) => k !== 'j').join(''), max: 2 + tier, every: 16 - tier * 2 }, par: 360 + tier * 120, loot: true, reward,
      brief: [
        `Contrat n°${seed} — ${d.name}. Difficulté du contrat : ${'★'.repeat(tier)}${'☆'.repeat(3 - tier)}.`,
        `Accès au coffre : ${VARIANTS[d.variant]}. Gardes : ${nGuards + 1}${tier >= 1 ? ', caméras (coupables depuis la salle de sécurité)' : ''}.`,
        `Il faut au moins ${need} sac${need > 1 ? 's' : ''}, mais tout ce que vous ramenez est à vous. Un canard argenté se cache peut-être derrière un mur qui sonne creux…`,
      ],
    };
  }

  /* ---------------------------------------------------------------- arènes du Siège */
  PROC.ARENAS = [
    { id: 'quai', name: 'Le Quai 9', theme: 'docks' },
    { id: 'serveurs', name: 'La Salle des Serveurs', theme: 'datacenter' },
    { id: 'jardin', name: 'Les Jardins du Baron', theme: 'villa' },
  ];
  PROC.siege = function (ai) {
    const A = PROC.ARENAS[ai % PROC.ARENAS.length];
    const r = rng(1234 + ai * 99);
    const W = 34, H = 28;
    const g = DJ.GRID(W, H);
    const out = A.theme !== 'datacenter';
    g.room(1, 1, W - 2, H - 2, out ? ':' : '.');
    const cx = Math.floor(W / 2), cy = Math.floor(H / 2);
    // couvertures symétriques
    const cover = out ? (A.theme === 'villa' ? 'yc=' : '#cc') : 'ss=';
    for (let k = 0; k < 26; k++) {
      const x = r.int(3, cx - 2), y = r.int(3, cy - 2);
      const ch = cover[Math.floor(r() * cover.length)];
      const w = ch === '#' || ch === '=' ? r.int(1, 3) : 1;
      for (const [sx, sy] of [[x, y], [W - 1 - x, y], [x, H - 1 - y], [W - 1 - x, H - 1 - y]]) for (let i = 0; i < w; i++) { const xx = sx + (sx < cx ? i : -i); if (Math.abs(xx - cx) > 2 || Math.abs(sy - cy) > 2) g.put(xx, sy, ch); }
    }
    if (A.theme === 'villa') g.room(cx - 3, 3, 7, 2, '~').room(cx - 3, H - 5, 7, 2, '~');
    // centre : ravitaillement
    g.room(cx - 2, cy - 2, 5, 5, out ? ':' : '.');
    g.put(cx - 1, cy, '1').put(cx + 1, cy, '2').put(cx, cy - 2, 'A').put(cx, cy + 2, 'M').put(cx - 2, cy - 2, 'b').put(cx + 2, cy + 2, 'b');
    g.put(cx - 2, cy + 2, 'k');
    // lampes et arrivées
    for (const [x, y] of [[cx, cy], [6, 6], [W - 7, 6], [6, H - 7], [W - 7, H - 7], [cx, 3], [cx, H - 4], [3, cy], [W - 4, cy]]) if (g.at(x, y) === (out ? ':' : '.')) g.put(x, y, '*');
    for (const [x, y] of [[1, 1], [W - 2, 1], [1, H - 2], [W - 2, H - 2], [cx, 1], [cx, H - 2], [1, cy], [W - 2, cy]]) g.put(x, y, 'R');
    const th = Object.assign({}, DJ.THEMES[A.theme]);
    return {
      id: 'siege', type: 'siege', arena: ai, name: 'Siège — ' + A.name, img: 'img/m_siege.jpg', theme: th, map: g.rows(), par: 0,
      legend: { A: { t: 'supply', kind: 'ammo' }, M: { t: 'supply', kind: 'med' } },
      stages: [{ text: 'Survivez aux vagues', cond: { never: true } }],
      brief: [
        `${A.name}. La Couronne veut vos têtes et envoie tout ce qu'elle a, vague après vague.`,
        'Entre deux vagues, les caisses du centre se remplissent. Tous les 5 vagues, un commandant arrive avec son escorte.',
        'Combien de vagues tiendrez-vous ? Le record est enregistré sur ton téléphone.',
      ],
    };
  };
  // le stand de tir : trois couloirs, des cibles qui reviennent, toutes les armes en libre-service
  PROC.stand = function () {
    const W = 15, H = 18, g = DJ.GRID(W, H); g.room(1, 1, W - 2, H - 2, '.');
    for (const x of [4, 10]) for (const y of [3, 6, 9]) g.put(x, y, 'p');
    for (const [x, y] of [[2, 5], [7, 7], [12, 4], [6, 11]]) g.put(x, y, 'c');
    for (const [x, y] of [[7, 2], [2, 8], [12, 8], [7, 9], [2, 14], [12, 14], [7, 13], [2, 2], [12, 2]]) g.put(x, y, '*');
    g.put(6, 15, '1').put(8, 15, '2');
    return {
      id: 'stand', type: 'stand', name: 'Le stand de Lou', img: 'img/m_stand.jpg', theme: Object.assign({}, DJ.THEMES.museum), map: g.rows(), par: 0, legend: {}, stages: [{ text: 'Essaie toutes les armes : bouton ARMES', cond: { never: true } }],
      // [genre, case x, case y, amplitude du va-et-vient en mètres]
      cibles: [['g', 7, 10, 0], ['h', 2.6, 7, 0], ['q', 12, 7, 0], ['g', 7, 5, 2.6], ['w', 2.4, 3.4, 1.6], ['n', 11.8, 2.6, 1.4], ['g', 6.2, 3, 0], ['g', 7.8, 3, 0], ['o', 7, 6.4, 3]],
      brief: ["Sous le bar, Lou a gardé l'ancien stand de tir. Toutes les armes du jeu y sont en libre-service, même celles que tu n'as pas encore achetées.", 'Les cibles ne tirent pas et reviennent toutes seules. Les munitions sont infinies, et les dégâts de chaque tir s’affichent.', 'Le bouton ARMES ouvre le râtelier. Prends, tire, compare, puis achète ce qui te plaît à La Planque.'],
    };
  };
  // composition d'une vague du Siège
  PROC.wave = function (n) {
    const pool = ['g'];
    if (n >= 2) pool.push('g', 'q');
    if (n >= 3) pool.push('w', 'o');
    if (n >= 4) pool.push('h', 'n');
    if (n >= 7) pool.push('h', 'w', 'o');
    const count = Math.min(26, 4 + Math.floor(n * 1.7));
    let kinds = '';
    const r = rng(n * 977);
    for (let i = 0; i < count; i++) kinds += pool[Math.floor(r() * pool.length)];
    if (n % 5 === 0) kinds = 'B' + kinds.slice(1);
    return { kinds, every: Math.max(0.8, 2.6 - n * 0.12), hpK: 1 + Math.max(0, n - 6) * 0.08 };
  };
})();
