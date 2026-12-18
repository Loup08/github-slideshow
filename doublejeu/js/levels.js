/* DOUBLE JEU — missions, cartes et scénario.
   Chaque carte est construite avec un petit outil (G) : tout est mur au départ,
   on creuse des pièces puis on pose les objets avec des lettres.
   Lettres communes (voir GLOBAL dans game.js) :
   #  mur          =  mur secondaire   W  vitre      .  sol intérieur   ,  sol intérieur bis   :  sol extérieur
   1 2 départs     g  garde  h  garde lourd  B  boss   $  billets   +  soin   a  munitions   *  lampe
   c  caisses   t  bureau/comptoir   p  pilier   s  étagère/serveur   m  machine à sous   r  roulette
   v  voiture   y  palmier   u  statue   f  tableau déco   ~  eau   d  porte simple   k  point de contrôle   R  arrivée des renforts
   Les autres lettres sont décrites dans la « legend » de chaque mission. */
(function () {
  const DJ = (window.DJ = window.DJ || {});

  function G(w, h) {
    const g = Array.from({ length: h }, () => Array(w).fill('#'));
    const set = (x, y, c) => {
      if (x < 0 || y < 0 || x >= w || y >= h) throw new Error('hors carte ' + x + ',' + y);
      g[y][x] = c;
    };
    const api = {
      room(x, y, ww, hh, c = '.') {
        for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) set(i, j, c);
        return api;
      },
      put(x, y, s) {
        for (let k = 0; k < s.length; k++) if (s[k] !== ' ') set(x + k, y, s[k]);
        return api;
      },
      col(x, y, s) {
        for (let k = 0; k < s.length; k++) if (s[k] !== ' ') set(x, y + k, s[k]);
        return api;
      },
      rows: () => g.map((r) => r.join('')),
    };
    api.fill = api.room;
    return api;
  }

  /* ---------------------------------------------------------------- 1. LES DOCKS */
  const docks = (() => {
    const g = G(40, 23);
    g.room(1, 1, 38, 1, '~').room(1, 2, 38, 20, ':');
    // conteneurs
    g.fill(3, 6, 4, 3, '#').put(4, 7, 'Q:F');
    [10, 17, 24].forEach((x) => { g.fill(x, 6, 4, 2, '#'); g.fill(x, 9, 4, 2, '#'); });
    g.fill(31, 9, 3, 2, '#');
    // entrepôt 7
    g.fill(10, 12, 10, 9, '=').room(11, 13, 8, 7, '.').put(14, 12, 'DD');
    g.put(12, 14, 'c..*.c').put(13, 15, 'g').put(16, 16, 'g').put(12, 17, 'c...c').put(14, 18, 'K').put(12, 19, 'c....g');
    // leviers du portail, départ, camionnette
    g.put(3, 12, 'A').put(36, 12, 'B');
    g.put(2, 3, '1').put(2, 4, '2');
    g.fill(35, 5, 2, 2, 'V').fill(36, 3, 3, 2, 'E');
    g.put(3, 2, '*').put(13, 2, '*').put(25, 2, '*').put(33, 2, '*').put(22, 11, '*');
    g.put(6, 4, 'cc').put(30, 4, 'cc').put(7, 10, 'c').put(5, 14, 'c').put(29, 13, 'c').put(25, 18, 'c').put(31, 17, 'cc');
    g.put(19, 3, 'g').put(16, 8, 'g').put(35, 9, 'g').put(26, 15, 'g');
    g.put(21, 11, 'k').put(8, 19, 'a').put(33, 19, '+');
    g.put(2, 16, 'R').put(36, 16, 'R').put(3, 21, 'R').put(35, 21, 'R');
    return g.rows();
  })();

  /* ---------------------------------------------------------------- 2. LA BANQUE */
  const bank = (() => {
    const g = G(44, 30);
    // coffre
    g.room(16, 1, 12, 5, '.').put(16, 1, '.$.$.$.$.$.$').put(16, 2, '$..........$').put(20, 3, '*J').put(16, 4, '$..........$').put(16, 5, '.$.$....$.$.');
    g.put(21, 6, 'VK');
    // couloir du coffre
    g.room(14, 7, 16, 2, '.').put(19, 7, 'C').put(24, 7, '*').put(18, 9, '.').put(25, 9, '.');
    // grand hall (marbre)
    g.room(10, 10, 24, 11, ',');
    g.put(10, 10, 'C').put(33, 10, 'C').put(12, 11, 'p').put(31, 11, 'p').put(12, 15, 'p').put(31, 15, 'p');
    g.put(14, 13, 'tttttt').put(24, 13, 'tttttt').put(17, 14, 'g').put(26, 14, 'g');
    g.put(12, 16, 'O').put(21, 16, '*').put(21, 18, 'g').put(10, 20, 'P').put(28, 19, 'R').put(33, 19, 'f');
    // archives (ouest)
    g.room(1, 10, 8, 8, '.').put(2, 10, 's.s.s').put(2, 11, 's.s.s').put(2, 14, 's.s.sN').put(2, 15, 's.s.s');
    g.put(7, 16, 'U').put(3, 17, 'g').put(9, 13, 'Z').put(5, 12, '*');
    // bureau du directeur (est) + cachette
    g.room(35, 10, 8, 8, '.').put(40, 10, '#Q').put(40, 11, 'F').fill(40, 12, 3, 1, '#');
    g.put(37, 12, 'tM').put(38, 10, '*').put(38, 16, 'g').put(34, 13, 'X').put(42, 16, 'f');
    // ruelle (départ)
    g.room(1, 19, 8, 10, ':').put(2, 26, '12').put(2, 20, 'R').put(6, 22, 'c').put(7, 27, 'cc');
    // couloir du personnel + pièces
    g.room(10, 22, 24, 2, '.').put(9, 23, 'H').put(34, 22, 'S').put(21, 21, 'd').put(16, 22, '*').put(28, 23, 'k');
    g.room(10, 25, 7, 4, '.').room(18, 25, 7, 4, '.').room(26, 25, 8, 4, '.');
    g.put(13, 24, 'd').put(21, 24, 'd').put(29, 24, 'd');
    g.put(12, 25, 't.t').put(13, 26, 'Y').put(10, 27, 'g').put(14, 28, '*');
    g.put(18, 26, 'T').put(18, 27, 't').put(24, 25, 't').put(22, 27, 'g').put(22, 28, '*');
    g.put(26, 25, 's.s.s.s').put(29, 27, '+').put(31, 27, 'a').put(26, 28, 's.s.s.s');
    // garage (sortie)
    g.room(35, 19, 8, 10, '.').fill(37, 20, 2, 2, 'v').fill(39, 24, 2, 2, 'v').put(35, 26, 'R').fill(41, 26, 2, 3, 'E').put(38, 22, '*');
    return g.rows();
  })();

  /* ---------------------------------------------------------------- 3. LE CASINO */
  const casino = (() => {
    const g = G(44, 30);
    // coffre VIP + antichambre
    g.room(1, 1, 8, 5, '.').put(1, 1, '$.$.$.$.').put(1, 5, '$.$.$.$.').put(4, 3, 'J').put(6, 3, '*').put(9, 3, 'V');
    g.room(10, 1, 5, 5, '.').put(12, 1, 'T').put(12, 4, '*').put(10, 5, 'Y');
    // couloir laser + salle de contrôle (derrière une vitre)
    g.room(15, 3, 20, 2, '.');
    [18, 22, 26, 30].forEach((x) => g.col(x, 3, 'LL'));
    g.room(16, 1, 19, 1, '.').put(16, 1, 'T').put(19, 1, 'O').fill(16, 2, 18, 1, 'W');
    // salon VIP
    g.room(35, 1, 8, 6, '.').put(36, 2, 't').put(40, 2, 't').put(38, 4, '*').put(41, 5, 'h').put(38, 7, 'U');
    // tunnel de service secret
    g.room(1, 6, 1, 13, '.').put(1, 19, 'Z');
    // aile du personnel
    g.room(3, 8, 10, 11, '.').put(3, 8, 'A').put(12, 18, 'B').put(13, 13, 'S').put(6, 19, 'd');
    g.put(5, 10, 's.s.s').put(5, 15, 's.s.s').put(8, 12, 'g').put(7, 17, '*').put(11, 9, 'N').put(4, 13, '+');
    // salle de jeux (moquette)
    g.room(14, 8, 29, 15, ',');
    g.put(15, 9, 'm.m.m.m.m').put(15, 11, 'm.m.m.m.m').put(15, 14, 'm.m.m.m.m').put(15, 16, 'm.m.m.m.X').put(24, 16, 'Q');
    g.put(27, 11, 'rr').put(27, 15, 'rr').put(32, 13, 'rr').put(27, 12, 'K');
    g.put(35, 9, 'ttttttt').put(38, 8, 'K');
    g.put(19, 12, '*').put(29, 13, '*').put(38, 12, '*').put(23, 20, '*');
    g.put(25, 12, 'g').put(34, 15, 'g').put(20, 19, 'g').put(30, 20, 'g').put(37, 11, 'h').put(16, 8, 'R').put(22, 18, 'k');
    // caisse grillagée
    g.fill(35, 17, 8, 1, '=').fill(35, 17, 1, 6, '=').room(36, 18, 7, 5, ',').put(35, 20, 'H');
    g.put(40, 20, 'K').put(38, 19, '$').put(41, 21, '$').put(39, 21, 'h').put(39, 18, '*').put(37, 22, 'a');
    // parking (départ) + toit / hélipad
    g.room(1, 20, 12, 9, ':').put(3, 26, '12').fill(5, 22, 2, 1, 'v').fill(9, 22, 2, 1, 'v').fill(8, 27, 2, 1, 'v').put(6, 24, '*');
    g.room(14, 24, 29, 5, ':').put(28, 23, 'D').fill(38, 25, 3, 3, 'E').put(15, 27, 'R').put(42, 24, 'R').put(20, 25, 'cc').put(33, 27, 'c');
    return g.rows();
  })();

  /* ---------------------------------------------------------------- 4. LE MUSÉE */
  const museum = (() => {
    const g = G(44, 30);
    // galerie nord (égyptienne)
    g.room(15, 1, 14, 5, '.').put(17, 2, 'S').put(20, 2, 'u').put(24, 2, 'u').put(27, 1, 'U').put(22, 4, '*').put(28, 5, 'R').put(16, 5, 'g');
    g.put(21, 6, 'Y');
    // grande salle du diamant
    g.room(15, 7, 14, 11, '.');
    g.put(20, 11, 'LLL').put(20, 12, 'LJL').put(20, 13, 'LLL');
    g.put(15, 7, 'O').put(28, 17, 'P').put(17, 9, 'g').put(26, 15, 'g').put(24, 9, 'h').put(17, 15, 'u').put(26, 9, 'u');
    g.put(18, 8, '*').put(25, 16, '*').put(14, 12, 'Y').put(29, 12, 'Y').put(21, 18, 'Y');
    // aile ouest
    g.room(1, 1, 13, 17, '.').fill(5, 4, 1, 8, '=').fill(9, 8, 1, 8, '=').put(1, 1, 'A').put(5, 6, 'g').put(9, 4, 'g').put(11, 14, 'g').put(7, 3, '*').put(3, 14, '*').put(2, 2, 'R');
    g.put(3, 9, 'u').put(7, 12, 'u').put(12, 2, '+').put(1, 16, 'a');
    // aile est
    g.room(30, 1, 13, 17, '.').fill(34, 1, 1, 9, '=').fill(38, 8, 1, 9, '=').put(42, 17, 'B').put(36, 4, 'g').put(40, 12, 'g').put(32, 15, 'h').put(36, 3, '*').put(40, 15, '*');
    g.put(32, 6, 'u').put(41, 3, 'u').put(36, 15, '+');
    // couloir sud, réserve, quai
    g.room(1, 19, 42, 2, '.').put(6, 18, 'd').put(36, 18, 'd').put(40, 20, 'R').fill(1, 19, 2, 2, 'E').put(12, 19, '*').put(31, 20, '*').put(26, 19, 'k');
    g.room(12, 22, 10, 7, '.').put(16, 21, 'd').put(13, 23, 'cc').put(19, 26, 'c').put(14, 27, 'c').put(17, 24, '*').put(20, 23, 'g');
    g.room(1, 22, 10, 7, ':').put(11, 25, 'H').put(3, 25, '1').put(3, 26, '2').put(6, 23, 'v').put(7, 23, 'v').put(8, 27, 'c');
    return g.rows();
  })();

  /* ---------------------------------------------------------------- 5. LE DATA CENTER */
  const datacenter = (() => {
    const g = G(44, 30);
    g.room(1, 13, 4, 4, '.').put(2, 14, '1').put(2, 15, '2').put(3, 13, '*');
    g.room(5, 14, 10, 2, '.').put(9, 14, '*');
    g.room(6, 8, 8, 5, '.').put(9, 13, 'd').put(9, 9, 'h').put(12, 9, 'N').put(7, 11, 'tt').put(11, 11, '+').put(8, 9, '*');
    g.room(6, 17, 8, 4, '.').put(9, 16, 'd').put(7, 18, 'g').put(12, 19, 'a').put(10, 18, '*').put(8, 20, '+');
    g.put(15, 14, 'X');
    // salle des serveurs
    g.room(16, 3, 25, 24, '.');
    [5, 8, 11, 17, 20, 23].forEach((y) => g.put(18, y, 'ssssss.ssssss.ssssss'));
    g.put(17, 4, 'A').put(39, 14, 'B').put(17, 25, 'U').put(28, 14, 'M').put(41, 12, 'F').put(42, 13, 'Q').room(42, 12, 1, 1, '.');
    g.put(20, 6, 'g').put(30, 9, 'g').put(36, 12, 'g').put(24, 18, 'g').put(34, 21, 'g').put(38, 25, 'g').put(28, 16, 'G').put(22, 13, 'g');
    [[20, 4], [33, 4], [20, 14], [34, 14], [20, 24], [33, 24], [26, 10], [26, 19]].forEach(([x, y]) => g.put(x, y, '*'));
    g.fill(38, 3, 3, 2, 'E').put(16, 26, 'R').put(40, 26, 'R').put(24, 3, 'R').put(40, 8, 'R').put(17, 14, 'k');
    g.put(30, 15, 'a').put(25, 26, '+').put(40, 19, 'a');
    return g.rows();
  })();

  /* ---------------------------------------------------------------- 6. LA VILLA DU BARON */
  const villa = (() => {
    const g = G(44, 32);
    // route + portail
    g.room(1, 27, 42, 4, ':').put(20, 29, '12').put(3, 28, 'A').put(40, 28, 'J').put(20, 26, 'DDD');
    g.put(8, 29, 'v').put(9, 29, 'v').put(33, 28, 'v').put(34, 28, 'v').put(6, 28, 'g').put(37, 29, 'g').put(14, 28, '*').put(28, 28, '*');
    // tunnel secret (est)
    g.put(42, 26, 'Z').room(42, 8, 1, 18, '.').put(41, 9, '.');
    // cour
    g.room(1, 13, 40, 13, ':').fill(14, 17, 16, 4, '~');
    [[4, 15], [10, 22], [33, 15], [37, 22], [6, 24], [24, 23], [12, 14], [31, 24]].forEach(([x, y]) => g.put(x, y, 'y'));
    g.fill(4, 19, 5, 1, '=').fill(34, 19, 5, 1, '=');
    g.put(8, 16, 'g').put(18, 15, 'g').put(27, 22, 'g').put(36, 17, 'g').put(22, 24, 'h').put(11, 20, 'g').put(30, 14, 'h');
    g.put(2, 14, 'R').put(39, 24, 'R').put(20, 22, 'k').put(16, 23, 'c').put(29, 16, 'c').put(9, 17, '+').put(35, 23, 'a');
    g.put(10, 16, '*').put(32, 21, '*').put(21, 14, '*');
    g.put(21, 12, 'd');
    // hall d'entrée
    g.room(15, 7, 14, 5, '.').fill(16, 8, 12, 1, 'I').put(17, 10, 'p').put(26, 10, 'p').put(21, 9, '*').put(14, 9, 'd').put(29, 9, 'd').put(19, 10, 'g');
    // ailes ouest (caserne) et est (sécurité)
    g.room(1, 7, 12, 5, '.').put(2, 8, 's.s.s.s').put(3, 10, 'g').put(8, 10, 'g').put(11, 8, '+').put(6, 9, '*').put(1, 11, 'a');
    g.room(30, 7, 11, 5, '.').put(38, 8, 'T').put(33, 10, 'h').put(35, 8, '*').put(31, 11, 'tt');
    g.put(13, 9, '.');
    // grande salle du Baron
    g.room(10, 1, 24, 5, '.').put(21, 6, 'H').put(21, 2, 'B').put(13, 2, 'p').put(13, 4, 'p').put(30, 2, 'p').put(30, 4, 'p');
    g.put(15, 3, 'g').put(28, 3, 'g').put(11, 1, 'R').put(32, 5, 'R').put(17, 1, '*').put(26, 1, '*').put(21, 4, 'k');
    // chambre du Baron + cachette
    g.room(1, 1, 8, 5, '.').put(9, 3, 'd').put(3, 1, '#').put(3, 2, 'F').fill(1, 3, 2, 1, '#').put(1, 1, 'Q').put(5, 4, 'tt').put(6, 1, '*').put(8, 5, 'f');
    // salle forte
    g.room(35, 1, 7, 5, '.').put(34, 3, 'V').put(38, 1, 'M').put(36, 4, '$.$.$').put(39, 3, '*').put(40, 5, '$');
    return g.rows();
  })();

  /* ---------------------------------------------------------------- THÈMES */
  const T = {
    docks: { floorOut: 'asphalt', floor: 'concrete', floor2: 'concrete', ceil: 'ceilmetal', out: true, wallH: 3.4,
      walls: { '#': { tex: 'container', tints: [0xb3473a, 0x2f6aa8, 0x3f8a52, 0xc48a2c, 0x8a8f96] }, '=': { tex: 'brick' } },
      sky: 0x0b1530, fog: [0x0b1530, 14, 75], hemi: [0x7a90c8, 0x2a2420, 1.05], lamp: 0xffa244, door: 'metal', stars: true },
    bank: { floorOut: 'asphalt', floor: 'tiles', floor2: 'marble', ceil: 'plaster', out: false, wallH: 3.8,
      walls: { '#': { tex: 'stone' }, '=': { tex: 'stone' } },
      sky: 0x10131c, fog: [0x1a1712, 18, 60], hemi: [0xfff0d8, 0x40342a, 0.95], lamp: 0xffd9a0, door: 'wood' },
    casino: { floorOut: 'asphalt', floor: 'wood', floor2: 'carpet', ceil: 'ceildark', out: false, wallH: 3.8,
      walls: { '#': { tex: 'wallpaper' }, '=': { tex: 'goldwall' } },
      sky: 0x150a1c, fog: [0x1a0c18, 16, 55], hemi: [0xffc8e8, 0x301020, 0.9], lamp: 0xff6fd0, door: 'gold' },
    museum: { floorOut: 'asphalt', floor: 'parquet', floor2: 'parquet', ceil: 'plaster', out: false, wallH: 4.2,
      walls: { '#': { tex: 'gallery' }, '=': { tex: 'redwall' } },
      sky: 0x0c1220, fog: [0x10141c, 16, 58], hemi: [0xdfe8ff, 0x302820, 0.95], lamp: 0xcfe0ff, door: 'wood' },
    datacenter: { floorOut: 'grate', floor: 'grate', floor2: 'grate', ceil: 'ceilmetal', out: false, wallH: 3.6,
      walls: { '#': { tex: 'tech' }, '=': { tex: 'tech' } },
      sky: 0x05080f, fog: [0x050a14, 12, 50], hemi: [0x9fd8ff, 0x101820, 0.85], lamp: 0x55c8ff, door: 'metal' },
    villa: { floorOut: 'paving', floor: 'marble', floor2: 'marble', ceil: 'plaster', out: false, wallH: 4,
      walls: { '#': { tex: 'stucco' }, '=': { tex: 'hedge' } },
      sky: 0x0d1020, fog: [0x0d1020, 16, 70], hemi: [0xb0c0ff, 0x2a2018, 1.0], lamp: 0xffc070, door: 'wood', stars: true, rain: true },
  };

  /* ---------------------------------------------------------------- MISSIONS */
  DJ.MISSIONS = [
    {
      id: 'docks', name: 'Les Docks', img: 'img/m1.jpg', theme: T.docks, map: docks,
      brief: [
        "Port-Azur, 2 h du matin. Il y a trois ans, le Baron vous a vendus aux flics après le casse de la Banque de Nice. Trois ans de planque.",
        "Ce soir, Lou — votre ancienne receleuse — a retrouvé votre vieux matos : il dort dans l'entrepôt 7, sur les quais que la Couronne contrôle.",
        "Le portail de l'entrepôt s'ouvre avec deux leviers, un de chaque côté. Il faut les actionner en même temps. Séparez-vous.",
      ],
      legend: {
        A: { t: 'switch', dual: 'gate', label: 'Levier du portail' },
        B: { t: 'switch', dual: 'gate', label: 'Levier du portail' },
        D: { t: 'door', sig: 'gate', kind: 'gate' },
        K: { t: 'item', item: 'kit', model: 'crate', name: 'Votre ancien matériel', weapon: 'smg' },
        E: { t: 'zone', id: 'exit' },
        V: { t: 'block', h: 2.4, model: 'van' },
        F: { t: 'fake' },
        Q: { t: 'egg', duck: 0, flag: 'armor', msg: "Canard doré n°1 ! Un vieux gilet pare-balles était planqué avec : vous commencerez chaque mission avec une armure." },
      },
      stages: [
        { text: "Ouvrez le portail de l'entrepôt 7 : actionnez les deux leviers EN MÊME TEMPS", goal: 'AB', cond: { sig: 'gate' }, skip: true,
          start: [{ say: ['LOU', "Les leviers sont aux deux bouts du quai. Un chacun, et vous tirez ensemble, sinon ça se reverrouille."] }] },
        { text: "Récupérez votre ancien matériel dans l'entrepôt", goal: 'K', cond: { item: 'kit' },
          start: [{ say: ['LOU', "Portail ouvert. Le matos est dans une caisse au fond. Les gars de la Couronne dorment pas tous, faites gaffe."] }] },
        { text: 'La Couronne débarque ! Repoussez les renforts', cond: { kills: 'w1' },
          start: [{ say: ['LOU', "Merde, quelqu'un a prévenu le Baron. Ils arrivent des deux côtés, tenez bon !"] }, { alarm: true }, { wave: { tag: 'w1', kind: 'g', n: 8, every: 2.2 } }] },
        { text: 'Filez à la camionnette, tous les deux', goal: 'E', cond: { zone: 'exit' },
          start: [{ alarm: false }, { say: ['LOU', "Bien joué. La camionnette est au bout du quai, moteur allumé. Montez !"] }] },
      ],
    },
    {
      id: 'bank', name: 'La Banque Centrale', img: 'img/m2.jpg', theme: T.bank, map: bank, codes: { vault: 4 }, reinf: { kind: 'g', max: 4, every: 16 },
      brief: [
        "Le Baron garde un Grand Livre : tous ses comptes, ses flics achetés, ses juges. Il l'a coupé en trois parties, cachées dans trois coffres.",
        "La partie 1 dort dans le coffre de la Banque Centrale. Le code est coupé en deux : une moitié aux archives, l'autre chez le directeur.",
        "Coupez les caméras avant de vous faire repérer. Et ouvrez l'œil : le directeur est connu pour être… négligent.",
      ],
      legend: {
        H: { t: 'door', hack: 3, label: 'Crocheter la serrure' },
        T: { t: 'term', sig: 'cams', time: 4, label: 'Couper les caméras', done: [{ alarm: false }, { msg: 'Caméras coupées, alarme désactivée.' }] },
        C: { t: 'cam', off: 'cams' },
        Y: { t: 'item', item: 'keycard', model: 'card', name: "Carte d'accès du directeur" },
        X: { t: 'door', need: 'keycard', label: 'Bureau du directeur' },
        O: { t: 'plate', sig: 'archPlate', label: 'Plaque de pression' },
        Z: { t: 'door', sig: ['archPlate', 'archOpen'], latch: false, label: 'Archives' },
        U: { t: 'switch', sig: 'archOpen', label: "Bloquer la porte ouverte" },
        N: { t: 'clue', model: 'paper', title: 'Archives — fiche 07', text: "« Combinaison du coffre, première moitié : {vault0} {vault1} _ _ »\nLa seconde moitié est chez le directeur." },
        M: { t: 'clue', model: 'pc', title: 'Ordinateur du directeur', text: "Mail interne : « Rappel : la fin du code coffre est _ _ {vault2} {vault3}. Ne l'écrivez nulle part. »" },
        P: { t: 'clue', model: 'painting', title: 'Un tableau de travers…', secret: true, text: "Derrière le tableau, un post-it jauni du directeur :\n« CODE COFFRE : {vault} »\nSérieusement…" },
        K: { t: 'keypad', code: 'vault', sig: 'vault', label: 'Clavier du coffre' },
        V: { t: 'door', sig: 'vault', kind: 'vault' },
        J: { t: 'item', item: 'ledger1', model: 'book', name: 'Grand Livre — partie 1' },
        S: { t: 'door', sig: 'garage', kind: 'gate' },
        E: { t: 'zone', id: 'exit' },
        F: { t: 'fake' },
        Q: { t: 'egg', duck: 1, flag: 'passe', msg: "Canard doré n°2 ! Il tient dans son bec un passe-partout gravé d'une couronne… La porte de service secrète du casino." },
      },
      stages: [
        { text: 'Crochetez la porte de service (maintenez UTILISER)', goal: 'H', cond: { door: 'H' },
          start: [{ say: ['LOU', "Porte de service au fond de la ruelle. Crochetez-la, et pas de bruit : vos flingues sont silencieux, profitez-en."] }] },
        { text: 'Coupez les caméras depuis la salle de sécurité', goal: 'T', cond: { sig: 'cams' }, skip: true,
          start: [{ say: ['LOU', "La salle de sécurité est dans le couloir du personnel. Si une caméra vous voit, toute la banque est en alerte."] }] },
        { text: 'Trouvez les deux moitiés du code et ouvrez le coffre', goal: 'NMK', cond: { sig: 'vault' }, skip: true,
          start: [{ say: ['LOU', "Archives à l'ouest : la porte ne tient ouverte que si quelqu'un reste sur la plaque. Le bureau du directeur à l'est demande sa carte."] }] },
        { text: 'Prenez le Grand Livre dans le coffre', goal: 'J', cond: { item: 'ledger1' },
          start: [{ say: ['LOU', "Le coffre est ouvert ! Le Grand Livre, et tout le liquide que vous pouvez porter."] }] },
        { text: 'Alarme ! Fuyez par le garage', goal: 'E', cond: { zone: 'exit' },
          start: [{ alarm: 'lock' }, { sig: 'garage' }, { say: ['LOU', "Le coffre avait une alarme silencieuse ! Le garage vient de s'ouvrir, foncez !"] }, { wave: { tag: 'w1', kind: 'h', n: 6, every: 4 } }] },
      ],
    },
    {
      id: 'casino', name: 'Casino Le Mirage', img: 'img/m3.jpg', theme: T.casino, map: casino, reinf: { kind: 'g', max: 5, every: 14 },
      brief: [
        "La partie 2 du Grand Livre est dans le coffre VIP du Mirage, le casino du Baron.",
        "Pour y aller : l'ascenseur VIP demande trois jetons noirs, puis un couloir truffé de lasers et un piratage à deux, au même moment.",
        "Si vous avez trouvé quelque chose d'utile à la banque… il paraît qu'un vieux tunnel de service passe sous le parking.",
      ],
      legend: {
        A: { t: 'switch', dual: 'staff', label: 'Disjoncteur' },
        B: { t: 'switch', dual: 'staff', label: 'Disjoncteur' },
        S: { t: 'door', sig: 'staff', label: 'Accès personnel' },
        N: { t: 'item', item: 'shotgun', model: 'crate', name: 'Fusil à pompe du vigile', weapon: 'shotgun' },
        K: { t: 'item', item: 'chip', model: 'chip', name: 'Jeton VIP noir' },
        H: { t: 'door', hack: 4, label: 'Forcer la caisse' },
        U: { t: 'door', need: 'chip', n: 3, label: 'Ascenseur VIP (3 jetons)' },
        L: { t: 'laser', off: ['laserPlate', 'lasersOff'] },
        O: { t: 'plate', sig: 'laserPlate', label: 'Plaque de coupure des lasers' },
        Y: { t: 'switch', sig: 'lasersOff', label: 'Couper les lasers' },
        T: { t: 'term', sig: 'vip', sync: 'vip', time: 5, label: 'Piratage synchronisé' },
        V: { t: 'door', sig: 'vip', kind: 'vault' },
        J: { t: 'item', item: 'ledger2', model: 'book', name: 'Grand Livre — partie 2' },
        Z: { t: 'door', flag: 'passe', label: 'Porte de service rouillée', lockedMsg: "Verrouillée. La serrure porte une petite couronne gravée…" },
        X: { t: 'switch', sig: 'jackpot', count: 3, label: 'Machine dorée (jouer)', model: 'goldslot' },
        Q: { t: 'egg', duck: 2, flag: 'museum', showIf: 'jackpot', msg: "JACKPOT ! Canard doré n°3 ! Collé dessous : les codes du musée. Les lasers du diamant seront coupés." },
        D: { t: 'door', sig: 'roof', kind: 'gate' },
        E: { t: 'zone', id: 'exit' },
      },
      stages: [
        { text: "Entrez dans la salle de jeux : deux disjoncteurs à actionner ensemble", goal: 'AB', cond: { sig: 'staff' }, skip: true,
          start: [{ say: ['LOU', "Les disjoncteurs de l'aile du personnel ouvrent l'accès à la salle. Même principe qu'aux docks."] }, { sayIf: ['passe', 'VEGA', "Le passe-partout de la banque… il a une couronne gravée. Comme la porte rouillée du parking."] }] },
        { text: 'Volez les 3 jetons VIP noirs', goal: 'K', cond: { item: 'chip', n: 3 }, skip: true,
          start: [{ say: ['LOU', "Un jeton à la roulette, un derrière le bar, un dans la caisse grillagée. Il en faut trois pour l'ascenseur VIP."] }] },
        { text: "Couloir laser : l'un tient la plaque de contrôle, l'autre coupe les lasers au bout", goal: 'OY', cond: { sig: 'lasersOff' }, skip: true,
          start: [{ say: ['LOU', "La salle de contrôle longe le couloir derrière une vitre. Tant que quelqu'un est sur la plaque, les lasers sont coupés."] }] },
        { text: 'Piratage synchronisé : tenez les DEUX terminaux en même temps', goal: 'T', cond: { sig: 'vip' }, skip: true,
          start: [{ say: ['LOU', "Un terminal dans l'antichambre, l'autre au bout de la salle de contrôle. Lâchez pas avant la fin !"] }] },
        { text: 'Prenez la partie 2 du Grand Livre', goal: 'J', cond: { item: 'ledger2' },
          start: [{ say: ['LOU', "Le coffre VIP est à vous. Prenez le Livre !"] }] },
        { text: "Montez sur le toit : l'hélico vous attend", goal: 'E', cond: { zone: 'exit' },
          start: [{ alarm: 'lock' }, { sig: 'roof' }, { say: ['LOU', "Tout le casino est en alerte. Porte du toit ouverte, l'hélico se pose, magnez-vous !"] }, { wave: { tag: 'w1', kind: 'g', n: 8, every: 3 } }] },
      ],
    },
    {
      id: 'museum', name: "Le Musée d'Art", img: 'img/m4.jpg', theme: T.museum, map: museum, init: { galleryOpen: true }, flagInit: { museum: { f1: true, f2: true, f3: true } }, reinf: { kind: 'g', max: 4, every: 15 },
      signals: { power: { all: ['f1', 'f2', 'f3'] } },
      brief: [
        "La partie 3 du Grand Livre n'est pas dans un coffre : c'est un code gravé dans l'Œil d'Azur, le diamant que le Baron a « prêté » au musée.",
        "Le diamant est protégé par des lasers alimentés par trois fusibles, cachés dans les trois ailes.",
        "Dès que vous le soulèverez, la grande salle sera confinée. Il faudra être deux pour en sortir.",
      ],
      legend: {
        H: { t: 'door', hack: 3, label: 'Crocheter le quai' },
        A: { t: 'switch', sig: 'f1', label: 'Fusible ouest' },
        B: { t: 'switch', sig: 'f2', label: 'Fusible est' },
        U: { t: 'switch', sig: 'f3', label: 'Fusible nord' },
        L: { t: 'laser', off: 'power' },
        J: { t: 'item', item: 'diamond', model: 'diamond', name: "L'Œil d'Azur" },
        Y: { t: 'door', sig: ['galleryOpen', 'emerg'], latch: false, hack: 7, label: 'Forcer la porte' },
        O: { t: 'switch', dual: 'emerg', label: "Levier d'urgence" },
        P: { t: 'switch', dual: 'emerg', label: "Levier d'urgence" },
        S: { t: 'egg', duck: 3, flag: 'admin', container: 'sarcophagus', label: 'Examiner le sarcophage', msg: "Canard doré n°4 dans le sarcophage ! Avec lui, un badge d'administrateur de la Couronne : un serveur du data center sera déjà infecté." },
        E: { t: 'zone', id: 'exit' },
      },
      stages: [
        { text: 'Entrez par le quai de chargement (crochetez la porte)', goal: 'H', cond: { door: 'H' },
          start: [{ say: ['LOU', "Le quai de chargement est le point faible. Crochetez et entrez."] }, { sayIf: ['museum', 'NOX', "Les codes du casino ont marché : les lasers du diamant sont déjà coupés !"] }] },
        { text: "Coupez l'alimentation des lasers : 3 fusibles (ouest, est, nord)", goal: 'ABU', cond: { sig: 'power' }, skip: true,
          start: [{ say: ['LOU', "Trois fusibles, trois ailes. Séparez-vous pour aller plus vite, mais gardez le contact."] }] },
        { text: "Volez l'Œil d'Azur", goal: 'J', cond: { item: 'diamond' },
          done: [{ sig: ['galleryOpen', false] }, { alarm: 'lock' }, { wave: { tag: 'w1', kind: 'h', n: 5, every: 4 } }],
          start: [{ say: ['LOU', "Lasers coupés. Le diamant est à vous… dès que vous le prenez, ça va sonner."] }] },
        { text: "Confinement ! Actionnez les deux leviers d'urgence ensemble (ou forcez une porte)", goal: 'OP', cond: { or: [{ sig: 'emerg' }, { door: 'Y', any: true }] },
          start: [{ say: ['LOU', "Les portes se sont fermées ! Deux leviers d'urgence dans les coins de la salle. Ensemble !"] }] },
        { text: "Fuyez par la bouche d'égout du couloir sud", goal: 'E', cond: { zone: 'exit' },
          start: [{ say: ['LOU', "Le couloir sud, tout au bout à l'ouest : la bouche d'égout. Allez !"] }, { wave: { tag: 'w2', kind: 'g', n: 6, every: 3 } }] },
      ],
    },
    {
      id: 'datacenter', name: 'Le Data Center', img: 'img/m5.jpg', theme: T.datacenter, map: datacenter, flagInit: { admin: { s1: true } }, reinf: { kind: 'h', max: 4, every: 14 },
      signals: { virus: { all: ['s1', 's2', 's3'] } },
      brief: [
        "Avec le code du diamant, Lou a trouvé où le Baron synchronise son Grand Livre : un data center enterré sous le port.",
        "Une carte d'accès, trois serveurs à infecter, puis un téléchargement à protéger pendant qu'il tourne.",
        "Le chef de la sécurité porte la carte sur lui. Il ne la donnera pas gentiment.",
      ],
      legend: {
        h: { t: 'enemy', kind: 'h', drop: 'keycard' },
        G: { t: 'enemy', kind: 'h' },
        N: { t: 'item', item: 'rifle', model: 'crate', name: "Fusil d'assaut", weapon: 'rifle' },
        X: { t: 'door', need: 'keycard', label: 'Salle des serveurs' },
        A: { t: 'term', sig: 's1', time: 6, label: 'Infecter le serveur', alarm: true },
        B: { t: 'term', sig: 's2', time: 6, label: 'Infecter le serveur', alarm: true },
        U: { t: 'term', sig: 's3', time: 6, label: 'Infecter le serveur', alarm: true },
        M: { t: 'term', sig: 'upload', time: 40, auto: true, label: 'Lancer le téléchargement', start: [{ wave: { tag: 'w1', kind: 'g', n: 10, every: 3.5 } }, { say: ['LOU', "Téléchargement lancé ! Restez près du terminal, ils vont tout faire pour le couper."] }] },
        F: { t: 'fake' },
        Q: { t: 'egg', duck: 4, flag: 'tunnel', msg: "Canard doré n°5 caché dans un vieux serveur ! Dedans : les plans de la villa du Baron… avec un tunnel secret." },
        E: { t: 'zone', id: 'exit' },
      },
      stages: [
        { text: 'Récupérez la carte du chef de la sécurité (garde lourd)', goal: 'X', cond: { item: 'keycard' }, skip: true,
          start: [{ say: ['LOU', "Le chef de la sécu est dans la salle des gardes, au nord. Il y a aussi une armurerie, servez-vous."] }] },
        { text: 'Entrez dans la salle des serveurs', goal: 'X', cond: { door: 'X' }, skip: true,
          start: [{ say: ['LOU', "Vous avez la carte. Porte à l'est du couloir."] }] },
        { text: 'Infectez les 3 serveurs (maintenez UTILISER)', goal: 'ABU', cond: { sig: 'virus' }, skip: true,
          start: [{ say: ['LOU', "Trois serveurs aux coins de la salle. Ça va déclencher l'alarme, couvrez-vous."] }, { sayIf: ['admin', 'VEGA', "Le badge du musée marche : un des serveurs est déjà à nous."] }] },
        { text: 'Lancez le téléchargement au terminal central et tenez 40 secondes', goal: 'M', cond: { sig: 'upload' },
          start: [{ say: ['LOU', "Virus en place. Terminal central, lancez le téléchargement."] }] },
        { text: 'Évacuez par le monte-charge (nord-est)', goal: 'E', cond: { zone: 'exit' },
          start: [{ alarm: 'lock' }, { say: ['LOU', "J'ai tout ! Le Grand Livre est complet. Monte-charge au nord-est, sortez de là."] }, { wave: { tag: 'w2', kind: 'h', n: 4, every: 3 } }] },
      ],
    },
    {
      id: 'villa', name: 'La Villa du Baron', img: 'img/m6.jpg', theme: T.villa, map: villa, reinf: { kind: 'h', max: 5, every: 13 },
      brief: [
        "Le Grand Livre est complet. Mais tant qu'il reste dans le serveur privé du Baron, il peut tout effacer d'un claquement de doigts.",
        "Il faut entrer dans sa villa, passer sa sécurité, l'affronter, et envoyer les preuves à la presse depuis sa propre salle forte.",
        "Ce soir, l'orage gronde sur Port-Azur. Le Baron vous attend. Il sait que vous venez.",
      ],
      legend: {
        A: { t: 'switch', dual: 'gate', label: 'Commande du portail' },
        J: { t: 'switch', dual: 'gate', label: 'Commande du portail' },
        D: { t: 'door', sig: 'gate', kind: 'gate' },
        Z: { t: 'door', flag: 'tunnel', label: 'Grille du tunnel', lockedMsg: "Une grille rouillée, cadenassée. Il faudrait connaître le chemin…" },
        I: { t: 'zone', id: 'inside' },
        T: { t: 'term', sig: 'sec', time: 5, label: 'Couper la sécurité', done: [{ say: ['LOU', "Sécurité coupée. La porte de la grande salle est ouverte… et le Baron est derrière."] }] },
        H: { t: 'door', sig: 'sec', kind: 'vault' },
        V: { t: 'door', need: 'baronKey', kind: 'vault', label: 'Salle forte du Baron' },
        M: { t: 'term', sig: 'sent', time: 6, label: 'Envoyer les preuves' },
        F: { t: 'fake' },
        Q: { t: 'egg', duck: 5, flag: 'crown', msg: "Canard doré n°6 ! Le canard préféré du Baron, en or massif. Vous avez trouvé tous les canards…" },
      },
      boss: { name: 'LE BARON', drop: 'baronKey' },
      stages: [
        { text: 'Ouvrez le grand portail : les deux commandes en même temps', goal: 'AJ', cond: { sig: 'gate' }, skip: true,
          start: [{ say: ['LOU', "Deux commandes, une de chaque côté de la route."] }, { sayIf: ['tunnel', 'NOX', "Les plans du data center… le tunnel commence derrière la grille à droite du portail !"] }] },
        { text: 'Traversez la cour et entrez dans la villa', goal: 'I', cond: { any: 'inside' }, skip: true,
          start: [{ say: ['LOU', "La cour est pleine de gardes. Restez à couvert derrière les palmiers."] }] },
        { text: "Coupez la sécurité de la villa (aile est)", goal: 'T', cond: { sig: 'sec' }, skip: true,
          start: [{ say: ['LOU', "Le panneau de sécurité est dans l'aile est. Sans ça, la grande salle reste scellée."] }] },
        { text: 'Affrontez le Baron', goal: 'H', cond: { kills: 'boss' },
          start: [{ say: ['BARON', "Mes petits renards… Vous auriez dû rester en prison. Là-bas, au moins, vous étiez vivants."] }] },
        { text: 'Ouvrez la salle forte avec la clé du Baron et envoyez les preuves', goal: 'VM', cond: { sig: 'sent' },
          start: [{ say: ['LOU', "Il est tombé ! Prenez sa clé, la salle forte est à l'est. Envoyez tout !"] }] },
      ],
      ending: [
        "À 6 h du matin, le Grand Livre fait la une de tous les journaux. Trois juges, deux préfets et la moitié du commissariat de Port-Azur sont arrêtés avant midi.",
        "NOX et VEGA sont blanchis pour le casse de Nice. Lou ouvre un bar sur le port. Officiellement, vous êtes à la retraite.",
        "Officiellement.",
      ],
      secretEnding: [
        "FIN SECRÈTE — Les six canards dorés, posés côte à côte, forment une carte : celle de la vraie fortune du Baron, enterrée sous l'île du Levant.",
        "« Une dernière ? » demande VEGA. NOX sourit sous sa capuche. Le Baron n'était que le début.",
      ],
    },
  ];
})();
