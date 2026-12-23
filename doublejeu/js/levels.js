/* DOUBLE JEU — missions, cartes, thèmes et scénario.
   Chaque carte est construite avec un petit outil (G) : tout est mur au départ,
   on creuse des pièces puis on pose les objets avec des lettres.
   Lettres communes (GLOBAL dans engine.js) :
   #  mur        =  mur secondaire   W  vitre    .  sol intérieur   ,  sol intérieur bis   :  sol extérieur
   1 2 départs   g garde  h lourd  n tireur d'élite  q bouclier  w cogneur  o drone  j tourelle  B boss
   $ billets  + soin  a munitions  * lampe  b baril explosif  l sac de butin
   c caisses  t bureau  p pilier  s étagère/serveur  m machine à sous  r roulette  v voiture  y palmier
   u statue  e plante  i lingots  x canapé  z rocher  f tableau  ~ eau  d porte  k point de contrôle  R renforts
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
      room(x, y, ww, hh, c = '.') { for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) set(i, j, c); return api; },
      put(x, y, s) { for (let k = 0; k < s.length; k++) if (s[k] !== ' ') set(x + k, y, s[k]); return api; },
      col(x, y, s) { for (let k = 0; k < s.length; k++) if (s[k] !== ' ') set(x, y + k, s[k]); return api; },
      at: (x, y) => g[y][x],
      rows: () => g.map((r) => r.join('')),
    };
    api.fill = api.room;
    return api;
  }
  DJ.GRID = G;

  /* ---------------------------------------------------------------- 1. LES DOCKS */
  const docks = (() => {
    const g = G(40, 23);
    g.room(1, 1, 38, 1, '~').room(1, 2, 38, 20, ':');
    g.fill(3, 6, 4, 3, '#').put(4, 7, 'Q:F');
    [10, 17, 24].forEach((x) => { g.fill(x, 6, 4, 2, '#'); g.fill(x, 9, 4, 2, '#'); });
    g.fill(31, 9, 3, 2, '#');
    g.fill(10, 12, 10, 9, '=').room(11, 13, 8, 7, '.').put(14, 12, 'DD');
    g.put(12, 14, 'c..*.c').put(13, 15, 'g').put(16, 16, 'g').put(12, 17, 'c...c').put(14, 18, 'K').put(12, 19, 'c....g');
    g.put(16, 13, 'l').put(18, 16, 'l');
    g.put(3, 12, 'A').put(36, 12, 'B');
    g.put(2, 3, '1').put(2, 4, '2');
    g.fill(35, 5, 2, 2, 'V').fill(36, 3, 3, 2, 'E');
    g.put(3, 2, '*').put(13, 2, '*').put(25, 2, '*').put(33, 2, '*').put(22, 11, '*').put(29, 18, '*').put(5, 18, '*');
    g.put(6, 4, 'cc').put(30, 4, 'cc').put(7, 10, 'c').put(5, 14, 'c').put(29, 13, 'c').put(25, 18, 'c').put(31, 17, 'cc');
    g.put(9, 4, 'b').put(22, 4, 'b').put(28, 12, 'b').put(8, 13, 'b').put(34, 18, 'b');
    g.put(19, 3, 'g').put(16, 8, 'g').put(35, 9, 'g').put(26, 15, 'g').put(30, 7, 'q').put(37, 19, 'n');
    g.put(21, 11, 'k').put(8, 19, 'a').put(33, 19, '+').put(23, 20, 'a');
    g.put(2, 16, 'R').put(36, 16, 'R').put(3, 21, 'R').put(35, 21, 'R');
    return g.rows();
  })();

  /* ---------------------------------------------------------------- 2. LA BANQUE */
  const bank = (() => {
    const g = G(44, 30);
    g.room(16, 1, 12, 5, '.').put(16, 1, '.$.$.$.$.$.$').put(16, 2, '$..........$').put(20, 3, '*J').put(16, 4, '$..........$').put(16, 5, '.$.$....$.$.');
    g.put(18, 3, 'l').put(25, 3, 'l').put(23, 2, 'i');
    g.put(21, 6, 'VK');
    g.room(14, 7, 16, 2, '.').put(19, 7, 'C').put(24, 7, '*').put(18, 9, '.').put(25, 9, '.');
    g.room(10, 10, 24, 11, ',');
    g.put(10, 10, 'C').put(33, 10, 'C').put(12, 11, 'p').put(31, 11, 'p').put(12, 15, 'p').put(31, 15, 'p');
    g.put(14, 13, 'tttttt').put(24, 13, 'tttttt').put(17, 14, 'g').put(26, 14, 'g');
    g.put(12, 16, 'O').put(21, 16, '*').put(21, 18, 'g').put(10, 20, 'P').put(28, 19, 'R').put(33, 19, 'f').put(15, 11, '*').put(28, 11, '*');
    g.put(16, 19, 'e').put(27, 19, 'e');
    g.room(1, 10, 8, 8, '.').put(2, 10, 's.s.s').put(2, 11, 's.s.s').put(2, 14, 's.s.sN').put(2, 15, 's.s.s');
    g.put(7, 16, 'U').put(3, 17, 'g').put(9, 13, 'Z').put(5, 12, '*');
    g.room(35, 10, 8, 8, '.').put(40, 10, '#Q').put(40, 11, 'F').fill(40, 12, 3, 1, '#');
    g.put(37, 12, 'tM').put(38, 10, '*').put(38, 16, 'g').put(34, 13, 'X').put(42, 16, 'f').put(36, 16, 'x');
    g.room(1, 19, 8, 10, ':').put(2, 26, '12').put(2, 20, 'R').put(6, 22, 'c').put(7, 27, 'cc').put(4, 24, '*');
    g.room(10, 22, 24, 2, '.').put(9, 23, 'H').put(34, 22, 'S').put(21, 21, 'd').put(16, 22, '*').put(28, 23, 'k');
    g.room(10, 25, 7, 4, '.').room(18, 25, 7, 4, '.').room(26, 25, 8, 4, '.');
    g.put(13, 24, 'd').put(21, 24, 'd').put(29, 24, 'd');
    g.put(12, 25, 't.t').put(13, 26, 'Y').put(10, 27, 'g').put(14, 28, '*');
    g.put(18, 26, 'T').put(18, 27, 't').put(24, 25, 't').put(22, 27, 'g').put(22, 28, '*');
    g.put(26, 25, 's.s.s.s').put(29, 27, '+').put(31, 27, 'a').put(26, 28, 's.s.s.s');
    g.room(35, 19, 8, 10, '.').fill(37, 20, 2, 2, 'v').fill(39, 24, 2, 2, 'v').put(35, 26, 'R').fill(41, 26, 2, 3, 'E').put(38, 22, '*').put(36, 23, 'b');
    return g.rows();
  })();

  /* ---------------------------------------------------------------- 3. LA FUITE (course-poursuite sur un camion plateau) */
  const chase = (() => {
    const g = G(17, 30);
    g.room(0, 0, 17, 30, 'O');
    g.room(7, 9, 3, 3, 'Q');
    g.room(7, 12, 3, 7, ':');
    g.put(7, 14, 'c').put(9, 16, 'c');
    g.put(8, 13, '1').put(8, 17, '2');
    return g.rows();
  })();

  /* ---------------------------------------------------------------- 4. LE CASINO */
  const casino = (() => {
    const g = G(44, 30);
    g.room(1, 1, 8, 5, '.').put(1, 1, '$.$.$.$.').put(1, 5, '$.$.$.$.').put(4, 3, 'J').put(6, 3, '*').put(9, 3, 'V').put(2, 3, 'l').put(7, 3, 'l');
    g.room(10, 1, 5, 5, '.').put(12, 1, 'T').put(12, 4, '*').put(10, 5, 'Y');
    g.room(15, 3, 20, 2, '.');
    [18, 22, 26, 30].forEach((x) => g.col(x, 3, 'LL'));
    g.room(16, 1, 19, 1, '.').put(16, 1, 'T').put(19, 1, 'O').fill(16, 2, 18, 1, 'W');
    g.room(35, 1, 8, 6, '.').put(36, 2, 't').put(40, 2, 't').put(38, 4, '*').put(41, 5, 'h').put(38, 7, 'U').put(42, 1, 'j').put(36, 5, 'x');
    g.room(1, 6, 1, 13, '.').put(1, 19, 'Z');
    g.room(3, 8, 10, 11, '.').put(3, 8, 'A').put(12, 18, 'B').put(13, 13, 'S').put(6, 19, 'd');
    g.put(5, 10, 's.s.s').put(5, 15, 's.s.s').put(8, 12, 'g').put(7, 17, '*').put(11, 9, 'N').put(4, 13, '+');
    g.room(14, 8, 29, 15, ',');
    g.put(15, 9, 'm.m.m.m.m').put(15, 11, 'm.m.m.m.m').put(15, 14, 'm.m.m.m.m').put(15, 16, 'm.m.m.m.X').put(24, 16, 'Q');
    g.put(27, 11, 'rr').put(27, 15, 'rr').put(32, 13, 'rr').put(27, 12, 'K');
    g.put(35, 9, 'ttttttt').put(38, 8, 'K');
    g.put(19, 12, '*').put(29, 13, '*').put(38, 12, '*').put(23, 20, '*').put(16, 19, '*').put(35, 20, '*');
    g.put(25, 12, 'g').put(34, 15, 'g').put(20, 19, 'g').put(30, 20, 'g').put(37, 11, 'h').put(16, 8, 'R').put(22, 18, 'k').put(29, 18, 'q');
    g.fill(35, 17, 8, 1, '=').fill(35, 17, 1, 6, '=').room(36, 18, 7, 5, ',').put(35, 20, 'H');
    g.put(40, 20, 'K').put(38, 19, '$').put(41, 21, '$').put(39, 21, 'h').put(39, 18, '*').put(37, 22, 'a').put(42, 22, 'j');
    g.room(1, 20, 12, 9, ':').put(3, 26, '12').fill(5, 22, 2, 1, 'v').fill(9, 22, 2, 1, 'v').fill(8, 27, 2, 1, 'v').put(6, 24, '*').put(11, 26, 'b');
    g.room(14, 24, 29, 5, ':').put(28, 23, 'D').fill(38, 25, 3, 3, 'E').put(15, 27, 'R').put(42, 24, 'R').put(20, 25, 'cc').put(33, 27, 'c').put(24, 27, 'b').put(30, 25, '*');
    return g.rows();
  })();

  /* ---------------------------------------------------------------- 5. LE MUSÉE */
  const museum = (() => {
    const g = G(44, 30);
    g.room(15, 1, 14, 5, '.').put(17, 2, 'S').put(20, 2, 'u').put(24, 2, 'u').put(27, 1, 'U').put(22, 4, '*').put(28, 5, 'R').put(16, 5, 'g').put(18, 4, 'l').put(26, 4, 'l');
    g.put(21, 6, 'Y');
    g.room(15, 7, 14, 11, '.');
    g.put(20, 11, 'LLL').put(20, 12, 'LJL').put(20, 13, 'LLL');
    g.put(15, 7, 'O').put(28, 17, 'P').put(17, 9, 'g').put(26, 15, 'g').put(24, 9, 'h').put(17, 15, 'u').put(26, 9, 'u');
    g.put(18, 8, '*').put(25, 16, '*').put(14, 12, 'Y').put(29, 12, 'Y').put(21, 18, 'Y').put(18, 16, '*').put(25, 8, '*');
    g.room(1, 1, 13, 17, '.').fill(5, 4, 1, 8, '=').fill(9, 8, 1, 8, '=').put(1, 1, 'A').put(5, 6, 'g').put(9, 4, 'g').put(11, 14, 'g').put(7, 3, '*').put(3, 14, '*').put(2, 2, 'R');
    g.put(3, 9, 'u').put(7, 12, 'u').put(12, 2, '+').put(1, 16, 'a').put(7, 8, 'o').put(11, 10, '*');
    g.room(30, 1, 13, 17, '.').fill(34, 1, 1, 9, '=').fill(38, 8, 1, 9, '=').put(42, 17, 'B').put(36, 4, 'g').put(40, 12, 'g').put(32, 15, 'h').put(36, 3, '*').put(40, 15, '*');
    g.put(32, 6, 'u').put(41, 3, 'u').put(36, 15, '+').put(41, 1, 'n').put(32, 10, '*');
    g.room(1, 19, 42, 2, '.').put(6, 18, 'd').put(36, 18, 'd').put(40, 20, 'R').fill(1, 19, 2, 2, 'E').put(12, 19, '*').put(31, 20, '*').put(26, 19, 'k');
    g.room(12, 22, 10, 7, '.').put(16, 21, 'd').put(13, 23, 'cc').put(19, 26, 'c').put(14, 27, 'c').put(17, 24, '*').put(20, 23, 'g').put(20, 27, 'b');
    g.room(1, 22, 10, 7, ':').put(11, 25, 'H').put(3, 25, '1').put(3, 26, '2').put(6, 23, 'v').put(7, 23, 'v').put(8, 27, 'c').put(5, 27, '*');
    return g.rows();
  })();

  /* ---------------------------------------------------------------- 6. LE DATA CENTER */
  const datacenter = (() => {
    const g = G(44, 30);
    g.room(1, 13, 4, 4, '.').put(2, 14, '1').put(2, 15, '2').put(3, 13, '*');
    g.room(5, 14, 10, 2, '.').put(9, 14, '*');
    g.room(6, 8, 8, 5, '.').put(9, 13, 'd').put(9, 9, 'h').put(12, 9, 'N').put(7, 11, 'tt').put(11, 11, '+').put(8, 9, '*');
    g.room(6, 17, 8, 4, '.').put(9, 16, 'd').put(7, 18, 'g').put(12, 19, 'a').put(10, 18, '*').put(8, 20, '+');
    g.put(15, 14, 'X');
    g.room(16, 3, 25, 24, '.');
    [5, 8, 11, 17, 20, 23].forEach((y) => g.put(18, y, 'ssssss.ssssss.ssssss'));
    g.put(17, 4, 'A').put(39, 14, 'B').put(17, 25, 'U').put(28, 14, 'M').put(41, 12, 'F').put(42, 13, 'Q').room(42, 12, 1, 1, '.');
    g.put(20, 6, 'g').put(30, 9, 'g').put(36, 12, 'g').put(24, 18, 'g').put(34, 21, 'g').put(38, 25, 'g').put(28, 16, 'G').put(22, 13, 'g');
    g.put(25, 14, 'o').put(35, 15, 'o').put(30, 13, 'q').put(16, 9, 'j');
    [[20, 4], [33, 4], [20, 14], [34, 14], [20, 24], [33, 24], [26, 10], [26, 19]].forEach(([x, y]) => g.put(x, y, '*'));
    g.fill(38, 3, 3, 2, 'E').put(16, 26, 'R').put(40, 26, 'R').put(24, 3, 'R').put(40, 8, 'R').put(17, 14, 'k');
    g.put(30, 15, 'a').put(25, 26, '+').put(40, 19, 'a').put(37, 7, 'b').put(21, 22, 'b');
    return g.rows();
  })();

  /* ---------------------------------------------------------------- 7. LA VILLA DU BARON */
  const villa = (() => {
    const g = G(44, 32);
    g.room(1, 27, 42, 4, ':').put(20, 29, '12').put(3, 28, 'A').put(40, 28, 'J').put(20, 26, 'DDD');
    g.put(8, 29, 'v').put(9, 29, 'v').put(33, 28, 'v').put(34, 28, 'v').put(6, 28, 'g').put(37, 29, 'g').put(14, 28, '*').put(28, 28, '*');
    g.put(42, 26, 'Z').room(42, 8, 1, 18, '.').put(41, 9, '.');
    g.room(1, 13, 40, 13, ':').fill(14, 17, 16, 4, '~');
    [[4, 15], [10, 22], [33, 15], [37, 22], [6, 24], [24, 23], [12, 14], [31, 24]].forEach(([x, y]) => g.put(x, y, 'y'));
    g.fill(4, 19, 5, 1, '=').fill(34, 19, 5, 1, '=');
    g.put(8, 16, 'g').put(18, 15, 'g').put(27, 22, 'g').put(36, 17, 'g').put(22, 24, 'h').put(11, 20, 'g').put(30, 14, 'h').put(25, 15, 'w');
    g.put(2, 24, 'n').put(39, 14, 'n');
    g.put(2, 14, 'R').put(39, 24, 'R').put(20, 22, 'k').put(16, 23, 'c').put(29, 16, 'c').put(9, 17, '+').put(35, 23, 'a').put(12, 24, 'b').put(28, 15, 'b');
    g.put(10, 16, '*').put(32, 21, '*').put(21, 14, '*').put(4, 21, '*').put(38, 17, '*');
    g.put(21, 12, 'd');
    g.room(15, 7, 14, 5, '.').fill(16, 8, 12, 1, 'I').put(17, 10, 'p').put(26, 10, 'p').put(21, 9, '*').put(14, 9, 'd').put(29, 9, 'd').put(19, 10, 'g');
    g.room(1, 7, 12, 5, '.').put(2, 8, 's.s.s.s').put(3, 10, 'g').put(8, 10, 'g').put(11, 8, '+').put(6, 9, '*').put(1, 11, 'a');
    g.room(30, 7, 11, 5, '.').put(38, 8, 'T').put(33, 10, 'h').put(35, 8, '*').put(31, 11, 'tt');
    g.put(13, 9, '.');
    g.room(10, 1, 24, 5, '.').put(21, 6, 'H').put(21, 2, 'B').put(13, 2, 'p').put(13, 4, 'p').put(30, 2, 'p').put(30, 4, 'p');
    g.put(15, 3, 'g').put(28, 3, 'g').put(11, 1, 'R').put(32, 5, 'R').put(17, 1, '*').put(26, 1, '*').put(21, 4, 'k').put(17, 4, 'u').put(25, 4, 'u');
    g.room(1, 1, 8, 5, '.').put(9, 3, 'd').put(3, 1, '#').put(3, 2, 'F').fill(1, 3, 2, 1, '#').put(1, 1, 'Q').put(5, 4, 'tt').put(6, 1, '*').put(8, 5, 'f');
    g.room(35, 1, 7, 5, '.').put(34, 3, 'V').put(38, 1, 'M').put(36, 4, '$.$.$').put(39, 3, '*').put(40, 5, '$').put(37, 2, 'l');
    return g.rows();
  })();

  /* ---------------------------------------------------------------- 8. L'ÎLE DU LEVANT (secrète) */
  const island = (() => {
    const g = G(44, 32);
    g.room(1, 25, 42, 5, ':').room(1, 30, 42, 1, '~');
    g.put(5, 27, '1').put(6, 27, '2').fill(20, 28, 3, 2, 'E');
    g.put(9, 26, 'z').put(17, 27, 'z').put(26, 26, 'z').put(35, 27, 'z').put(38, 25, 'z').put(13, 28, 'y').put(30, 28, 'y').put(3, 25, 'y');
    g.put(12, 26, 'j').put(31, 26, 'j').put(24, 25, 'g').put(36, 28, 'g').put(10, 29, '*').put(33, 29, '*').put(21, 26, '*');
    g.room(1, 14, 42, 11, ':');
    g.fill(6, 16, 1, 6, '=').fill(12, 18, 6, 1, '=').fill(22, 15, 1, 7, '=').fill(28, 19, 7, 1, '=').fill(36, 15, 1, 6, '=');
    [[3, 17], [9, 15], [15, 21], [19, 16], [25, 23], [32, 15], [39, 21], [8, 23], [34, 23], [17, 15]].forEach(([x, y]) => g.put(x, y, 'y'));
    g.put(10, 20, 'z').put(26, 17, 'z').put(40, 17, 'z');
    for (let x = 2; x <= 41; x++) if (g.at(x, 22) === ':') g.put(x, 22, 'J');
    g.put(4, 15, 'A').put(40, 15, 'B');
    g.put(20, 15, 'n').put(33, 16, 'n').put(8, 18, 'g').put(15, 19, 'g').put(27, 21, 'g').put(38, 19, 'g').put(14, 16, 'o').put(30, 17, 'o');
    g.put(31, 17, 'h').put(29, 16, 'cc').put(33, 18, 'b').put(30, 20, 'b').put(35, 17, 'c').put(31, 18, '*');
    g.put(2, 19, 'R').put(41, 23, 'R').put(21, 23, 'k').put(18, 20, 'a').put(24, 20, '+').put(12, 17, '*').put(25, 16, '*');
    g.put(21, 13, 'X');
    g.room(14, 8, 16, 5, '.').put(22, 10, 'k').put(16, 9, 'G').put(27, 11, 'q').put(18, 8, '*').put(25, 8, '*').put(16, 12, 'c').put(28, 12, 'b').put(22, 12, 'R');
    g.room(2, 6, 10, 6, '.').room(12, 10, 2, 1, '.').put(12, 10, 'd').put(3, 7, 's.s.s').put(9, 9, 'N').put(4, 10, '+').put(7, 11, 'a').put(6, 8, '*').put(10, 7, 'g');
    g.room(30, 9, 12, 3, '.').put(38, 10, 'D').put(33, 9, '*').put(40, 11, 'w').put(34, 11, 'a');
    g.room(33, 2, 9, 6, '.').put(37, 8, 'V').put(34, 3, 'l.l.l').put(35, 5, 'l.l').put(40, 3, 'iii').put(40, 6, '$').put(37, 4, '*');
    g.room(17, 2, 10, 5, '.').put(21, 7, 'd').put(18, 3, 'tt').put(22, 2, '*').put(25, 3, 'G').put(26, 6, 'F').room(27, 6, 3, 1, '.').put(28, 6, '$').put(29, 6, '$');
    return g.rows();
  })();

  /* ---------------------------------------------------------------- THÈMES */
  // amb : lumière ambiante ; lamp* : lampes ; moon : lumière extérieure ; grade : étalonnage de l'image
  const T = {
    docks: { floorOut: 'asphalt', floor: 'concrete', floor2: 'concrete', ceil: 'ceiling', out: true, wallH: 3.4, amb: 0.36,
      walls: { '#': { tex: 'container', tints: [0xd06a5a, 0x5a8ad0, 0x6ab07a, 0xe0b050, 0xb0b5bc] }, '=': { tex: 'brick' } },
      skyTop: 0x02040e, skyHor: 0x1a2438, fog: [0x0b1220, 20, 85], hemi: [0x8a9ab8, 0x3a332c], lamp: 0xffb868, lampI: 2.4, lampR: 12, door: 'metal',
      stars: true, moon: { dir: [0.45, 0.55, -0.7], c: 0xb8c8f0, i: 0.4 }, skyline: { arc: [Math.PI * 1.1, Math.PI * 1.9], h: 30 }, sea: true, seaCol: 0x03101c,
      clutter: ['box', 'pallet', 'trash', 'cable'], grade: { exposure: 1.1, sat: 1.05, con: 1.08, tint: [1.0, 1.0, 1.03], lift: [0.0, 0.01, 0.02], bloom: 0.7, vig: 0.45 } },
    bank: { floorOut: 'asphalt', floor: 'tiles', floor2: 'marble', ceil: 'ceiling', wallH: 3.8, amb: 0.32,
      walls: { '#': { tex: 'stone' }, '=': { tex: 'stone' } },
      skyTop: 0x05070d, skyHor: 0x1a1d28, fog: [0x1a1712, 22, 70], hemi: [0xfff0d8, 0x40342a], lamp: 0xffd9a0, lampI: 2.2, lampR: 10, door: 'wood',
      moon: { dir: [-0.4, 0.6, 0.6], c: 0x9ab0e0, i: 0.25 }, skyline: { h: 50 },
      clutter: ['paper', 'paper', 'box'], grade: { exposure: 1.0, sat: 1.0, con: 1.1, tint: [1.02, 1.0, 0.97], lift: [0.02, 0.01, 0.0], bloom: 0.7, vig: 0.55 } },
    chase: { floorOut: 'grate', floor: 'grate', ceil: 'ceiling', wallH: 3, amb: 0.5, noCeil: true, noCones: true, clutter: false,
      walls: { '#': { tex: 'concrete' }, '=': { tex: 'concrete' } },
      skyTop: 0x05040c, skyHor: 0x2a1a30, fog: [0x1a1424, 25, 120], hemi: [0xc0b0ff, 0x302020], lamp: 0xffb060, door: 'metal',
      stars: true, moon: { dir: [0.3, 0.6, -0.75], c: 0xb8c8ff, i: 0.3 }, skyline: { h: 60 }, lights: [[20, 2.6, 34, 0xffd8a0, 1.6, 9]],
      grade: { exposure: 1.05, sat: 1.15, con: 1.1, tint: [1.0, 0.96, 1.06], lift: [0.02, 0.0, 0.03], bloom: 1.0, vig: 0.5 } },
    casino: { floorOut: 'asphalt', floor: 'parquet', floor2: 'carpet', ceil: 'ceildark', wallH: 3.8, amb: 0.3,
      walls: { '#': { tex: 'wallpaper' }, '=': { tex: 'goldwall' } },
      skyTop: 0x0a0410, skyHor: 0x2a1030, fog: [0x1a0c18, 20, 65], hemi: [0xffc8e8, 0x301020], lamp: 0xff8fd8, lampI: 2.3, lampR: 10, door: 'gold',
      moon: { dir: [0.5, 0.5, 0.7], c: 0xd0a0ff, i: 0.25 }, skyline: { h: 70 },
      clutter: ['paper', 'box'], grade: { exposure: 1.05, sat: 0.92, con: 1.1, tint: [1.02, 0.99, 1.0], lift: [0.03, 0.0, 0.02], bloom: 1.1, vig: 0.5 } },
    museum: { floorOut: 'asphalt', floor: 'parquet', floor2: 'parquet', ceil: 'ceiling', wallH: 4.2, amb: 0.3,
      walls: { '#': { tex: 'gallery' }, '=': { tex: 'redwall' } },
      skyTop: 0x03060c, skyHor: 0x161e30, fog: [0x10141c, 20, 65], hemi: [0xdfe8ff, 0x302820], lamp: 0xd8e6ff, lampI: 2.1, lampR: 10, door: 'wood',
      moon: { dir: [-0.5, 0.5, 0.7], c: 0xa0b8ff, i: 0.3 }, skyline: { h: 40 },
      clutter: ['paper', 'box'], grade: { exposure: 1.0, sat: 1.0, con: 1.12, tint: [0.98, 1.0, 1.06], lift: [0.0, 0.01, 0.03], bloom: 0.7, vig: 0.55 } },
    datacenter: { floorOut: 'grate', floor: 'grate', floor2: 'grate', ceil: 'ceiling', wallH: 3.6, amb: 0.22, tech: true,
      walls: { '#': { tex: 'tech' }, '=': { tex: 'tech' } },
      skyTop: 0x020408, skyHor: 0x081018, fog: [0x050a14, 14, 55], hemi: [0x9fd8ff, 0x101820], lamp: 0x6ad0ff, lampI: 2.3, lampR: 10, door: 'metal',
      clutter: ['cable', 'cable', 'box'], grade: { exposure: 1.05, sat: 1.1, con: 1.15, tint: [0.95, 1.01, 1.05], lift: [0.0, 0.02, 0.04], bloom: 1.1, vig: 0.6 } },
    villa: { floorOut: 'paving', floor: 'marble', floor2: 'marble', ceil: 'ceiling', wallH: 4, amb: 0.3,
      walls: { '#': { tex: 'stucco' }, '=': { tex: 'hedge' } },
      skyTop: 0x04050c, skyHor: 0x1a2030, fog: [0x0d1020, 18, 75], hemi: [0xb0c0ff, 0x2a2018], lamp: 0xffc070, lampI: 2.3, lampR: 11, door: 'wood',
      stars: false, rain: true, moon: { dir: [0.3, 0.7, 0.6], c: 0x8aa0d0, i: 0.25 }, hills: 0x05070c,
      clutter: ['paper'], grade: { exposure: 1.0, sat: 0.95, con: 1.12, tint: [0.95, 1.0, 1.08], lift: [0.0, 0.01, 0.03], bloom: 0.8, vig: 0.6 } },
    island: { floorOut: 'sand', floor: 'concrete', floor2: 'concrete', ceil: 'ceiling', wallH: 3.6, amb: 0.4,
      walls: { '#': { tex: 'rock' }, '=': { tex: 'hedge' } },
      skyTop: 0x060a1c, skyHor: 0x3a3050, fog: [0x1a2034, 25, 95], hemi: [0xb8c8ff, 0x403020], lamp: 0xffb870, lampI: 2.2, lampR: 10, door: 'metal',
      stars: true, moon: { dir: [-0.3, 0.45, 0.85], c: 0xc0d0ff, i: 0.5 }, sea: true, seaCol: 0x041422, hills: 0x080a14,
      clutter: ['box', 'trash'], grade: { exposure: 1.08, sat: 1.12, con: 1.06, tint: [0.96, 1.0, 1.06], lift: [0.01, 0.02, 0.04], bloom: 0.9, vig: 0.5 } },
  };
  DJ.THEMES = T;

  /* ---------------------------------------------------------------- MISSIONS */
  DJ.MISSIONS = [
    {
      id: 'docks', name: 'Les Docks', img: 'img/m1.jpg', theme: T.docks, map: docks, par: 420, duck: 0, loot: true,
      brief: [
        "Port-Azur, 2 h du matin. Il y a trois ans, le Baron vous a vendus aux flics après le casse de la Banque de Nice. Trois ans de planque.",
        "Ce soir, Lou — votre ancienne receleuse — a retrouvé votre vieux matos : il dort dans l'entrepôt 7, sur les quais que la Couronne contrôle.",
        "Le portail de l'entrepôt s'ouvre avec deux leviers, un de chaque côté. Il faut les actionner en même temps. Bonus : la Couronne stocke du liquide dans l'entrepôt. Les sacs ramenés à la camionnette sont pour vous.",
      ],
      legend: {
        A: { t: 'switch', dual: 'gate', label: 'Levier du portail' },
        B: { t: 'switch', dual: 'gate', label: 'Levier du portail' },
        D: { t: 'door', sig: 'gate', kind: 'gate' },
        K: { t: 'item', item: 'kit', model: 'crate', name: 'Votre ancien matériel', weapon: 'smg' },
        E: { t: 'zone', id: 'exit' },
        V: { t: 'block', h: 2.4, model: 'van' },
        F: { t: 'fake' },
        l: { t: 'loot', bag: 'cash', v: 1500 },
        Q: { t: 'egg', duck: 0, flag: 'armor', msg: "Canard doré n°1 ! Un vieux gilet pare-balles était planqué avec : +25 d'armure au début de chaque mission." },
      },
      stages: [
        { text: "Ouvrez le portail de l'entrepôt 7 : actionnez les deux leviers EN MÊME TEMPS", goal: 'AB', cond: { sig: 'gate' }, skip: true,
          start: [{ say: ['LOU', "Les leviers sont aux deux bouts du quai. Un chacun, et vous tirez ensemble. Restez dans l'ombre : les gardes voient mal dans le noir."] }] },
        { text: "Récupérez votre ancien matériel dans l'entrepôt", goal: 'K', cond: { item: 'kit' },
          start: [{ say: ['LOU', "Portail ouvert. Le matos est dans une caisse au fond. Approchez un garde de dos pour le neutraliser sans bruit."] }] },
        { text: 'La Couronne débarque ! Repoussez les renforts', cond: { kills: 'w1' },
          start: [{ say: ['LOU', "Merde, quelqu'un a prévenu le Baron. Ils arrivent des deux côtés ! Les barils rouges, ça explose…"] }, { alarm: true }, { wave: { tag: 'w1', kind: 'ggwgqgo', n: 9, every: 2.2 } }] },
        { text: 'Filez à la camionnette, tous les deux (sacs de liquide en bonus)', goal: 'E', cond: { zone: 'exit' },
          start: [{ alarm: false }, { say: ['LOU', "Bien joué. La camionnette est au bout du quai. Si vous avez pris des sacs, jetez-les dedans !"] }] },
      ],
    },
    {
      id: 'bank', name: 'La Banque Centrale', img: 'img/m2.jpg', theme: T.bank, map: bank, codes: { vault: 4 }, reinf: { kind: 'ggq', max: 4, every: 15 }, par: 720, duck: 1, loot: true,
      brief: [
        "Le Baron garde un Grand Livre : tous ses comptes, ses flics achetés, ses juges. Il l'a coupé en trois parties, cachées dans trois coffres.",
        "La partie 1 dort dans le coffre de la Banque Centrale. Le code est coupé en deux : une moitié aux archives, l'autre chez le directeur.",
        "Coupez les caméras avant de vous faire repérer. Les sacs d'or du coffre sont lourds… mais ils valent une fortune.",
      ],
      legend: {
        H: { t: 'door', hack: 3, label: 'Crocheter la serrure' },
        T: { t: 'term', sig: 'cams', time: 4, label: 'Couper les caméras', done: [{ alarm: false }, { msg: 'Caméras coupées, alarme désactivée.' }] },
        C: { t: 'cam', off: 'cams' },
        Y: { t: 'item', item: 'keycard', model: 'card', name: "Carte d'accès du directeur" },
        X: { t: 'door', need: 'keycard', label: 'Bureau du directeur' },
        O: { t: 'plate', sig: 'archPlate', label: 'Plaque de pression' },
        Z: { t: 'door', sig: ['archPlate', 'archOpen'], latch: false, label: 'Archives' },
        U: { t: 'switch', sig: 'archOpen', label: 'Bloquer la porte ouverte' },
        N: { t: 'clue', model: 'paper', title: 'Archives — fiche 07', text: "« Combinaison du coffre, première moitié : {vault0} {vault1} _ _ »\nLa seconde moitié est chez le directeur." },
        M: { t: 'clue', model: 'pc', title: 'Ordinateur du directeur', text: "Mail interne : « Rappel : la fin du code coffre est _ _ {vault2} {vault3}. Ne l'écrivez nulle part. »" },
        P: { t: 'clue', model: 'painting', title: 'Un tableau de travers…', secret: true, text: "Derrière le tableau, un post-it jauni du directeur :\n« CODE COFFRE : {vault} »\nSérieusement…" },
        K: { t: 'keypad', code: 'vault', sig: 'vault', label: 'Clavier du coffre' },
        V: { t: 'door', sig: 'vault', kind: 'vault' },
        J: { t: 'item', item: 'ledger1', model: 'book', name: 'Grand Livre — partie 1' },
        S: { t: 'door', sig: 'garage', kind: 'gate' },
        E: { t: 'zone', id: 'exit' },
        F: { t: 'fake' },
        l: { t: 'loot', bag: 'gold', v: 3000 },
        Q: { t: 'egg', duck: 1, flag: 'passe', msg: "Canard doré n°2 ! Il tient dans son bec un passe-partout gravé d'une couronne… La porte de service secrète du casino." },
      },
      stages: [
        { text: 'Crochetez la porte de service (maintenez UTILISER)', goal: 'H', cond: { door: 'H' },
          start: [{ say: ['LOU', "Porte de service au fond de la ruelle. Crochetez-la. Ton pistolet est silencieux, pas les autres armes."] }] },
        { text: 'Coupez les caméras depuis la salle de sécurité', goal: 'T', cond: { sig: 'cams' }, skip: true,
          start: [{ say: ['LOU', "La salle de sécurité est dans le couloir du personnel. Si une caméra vous voit, toute la banque est en alerte."] }] },
        { text: 'Trouvez les deux moitiés du code et ouvrez le coffre', goal: 'NMK', cond: { sig: 'vault' }, skip: true,
          start: [{ say: ['LOU', "Archives à l'ouest : la porte ne tient ouverte que si quelqu'un reste sur la plaque. Le bureau du directeur à l'est demande sa carte."] }] },
        { text: "Prenez le Grand Livre dans le coffre (et les sacs d'or si vous osez)", goal: 'J', cond: { item: 'ledger1' },
          start: [{ say: ['LOU', "Le coffre est ouvert ! Le Grand Livre d'abord. Les sacs d'or ralentissent : lancez-les devant vous (UTILISER sans cible)."] }] },
        { text: 'Alarme ! Fuyez par le garage', goal: 'E', cond: { zone: 'exit' },
          start: [{ alarm: 'lock' }, { sig: 'garage' }, { say: ['LOU', "Alarme silencieuse ! Le garage vient de s'ouvrir. Un camion vous attend, foncez !"] }, { wave: { tag: 'w1', kind: 'hqgg', n: 7, every: 3.5 } }] },
      ],
    },
    {
      id: 'chase', name: 'La Fuite', img: 'img/m_chase.jpg', theme: T.chase, map: chase, type: 'chase', par: 330,
      brief: [
        "Vous avez la partie 1 du Grand Livre. Le problème : toute la Couronne vous colle au train.",
        "Lou vous a trouvé un camion plateau. Elle conduit, vous tenez l'arrière. Motos, voitures, un blindé… et le Baron a sûrement sorti son hélico.",
        "Visez les tireurs, les moteurs, et surveillez le ciel. Des caisses de ravitaillement vous seront jetées depuis les ponts.",
      ],
      legend: {
        O: { t: 'block', void: true, h: 0.05 },
        Q: { t: 'block', void: true, h: 2.6 },
      },
      stages: [
        { text: 'Des motos arrivent ! Abattez-les', cond: { kills: 'w1' },
          start: [{ say: ['LOU', "Je vois des phares derrière nous… des motos ! Tirez-leur dessus !"] }, { wave: { tag: 'w1', kind: 'KK', n: 6, every: 2.5 } }] },
        { text: 'Les voitures de la Couronne ! Visez les tireurs aux fenêtres', cond: { kills: 'w2' },
          start: [{ say: ['LOU', "Des berlines ! Visez les gars aux fenêtres, ou le moteur si vous avez des balles à perdre."] }, { wave: { tag: 'w2', kind: 'CKC', n: 7, every: 3.2 } }] },
        { text: 'Un blindé ! Concentrez vos tirs', cond: { kills: 'w3' },
          start: [{ say: ['LOU', "C'est quoi ce truc ?! Un blindé ! Tout ce que vous avez, sur le capot !"] }, { wave: { tag: 'w3', kind: 'AKK', n: 3, every: 2 } }] },
        { text: "L'hélico du Baron ! Abattez-le (esquivez les roquettes)", cond: { kills: 'heli' },
          start: [{ say: ['BARON', "Vous croyiez vraiment pouvoir rouler jusqu'au port ? Souriez, mes petits renards."] }, { wave: { tag: 'heli', kind: 'Z', n: 1, every: 1 } }, { wave: { tag: 'h2', kind: 'KC', n: 4, every: 8 } }] },
        { text: "Tenez jusqu'au port !", cond: { timer: 8 },
          start: [{ say: ['LOU', "Il est tombé ! On arrive au port, accrochez-vous !"] }] },
      ],
    },
    {
      id: 'casino', name: 'Casino Le Mirage', img: 'img/m3.jpg', theme: T.casino, map: casino, reinf: { kind: 'ggw', max: 5, every: 13 }, par: 900, duck: 2, loot: true,
      brief: [
        "La partie 2 du Grand Livre est dans le coffre VIP du Mirage, le casino du Baron.",
        "Pour y aller : l'ascenseur VIP demande trois jetons noirs, puis un couloir truffé de lasers et un piratage à deux, au même moment.",
        "Le salon VIP est gardé par des tourelles. On peut les pirater par derrière… elles tirent alors pour vous.",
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
        Z: { t: 'door', flag: 'passe', label: 'Porte de service rouillée', lockedMsg: 'Verrouillée. La serrure porte une petite couronne gravée…' },
        X: { t: 'switch', sig: 'jackpot', count: 3, label: 'Machine dorée (jouer)', model: 'goldslot' },
        Q: { t: 'egg', duck: 2, flag: 'museum', showIf: 'jackpot', msg: 'JACKPOT ! Canard doré n°3 ! Collé dessous : les codes du musée. Les lasers du diamant seront coupés.' },
        D: { t: 'door', sig: 'roof', kind: 'gate' },
        E: { t: 'zone', id: 'exit' },
        l: { t: 'loot', bag: 'jewel', v: 3500 },
      },
      stages: [
        { text: 'Entrez dans la salle de jeux : deux disjoncteurs à actionner ensemble', goal: 'AB', cond: { sig: 'staff' }, skip: true,
          start: [{ say: ['LOU', "Les disjoncteurs de l'aile du personnel ouvrent l'accès à la salle. Même principe qu'aux docks."] }, { sayIf: ['passe', 'VEGA', "Le passe-partout de la banque… il a une couronne gravée. Comme la porte rouillée du parking."] }] },
        { text: 'Volez les 3 jetons VIP noirs', goal: 'K', cond: { item: 'chip', n: 3 }, skip: true,
          start: [{ say: ['LOU', "Un jeton à la roulette, un derrière le bar, un dans la caisse grillagée. Il en faut trois pour l'ascenseur VIP."] }] },
        { text: "Couloir laser : l'un tient la plaque de contrôle, l'autre coupe les lasers au bout", goal: 'OY', cond: { sig: 'lasersOff' }, skip: true,
          start: [{ say: ['LOU', "La salle de contrôle longe le couloir derrière une vitre. Tant que quelqu'un est sur la plaque, les lasers sont coupés."] }] },
        { text: 'Piratage synchronisé : tenez les DEUX terminaux en même temps', goal: 'T', cond: { sig: 'vip' }, skip: true,
          start: [{ say: ['LOU', "Un terminal dans l'antichambre, l'autre au bout de la salle de contrôle. Lâchez pas avant la fin !"] }] },
        { text: 'Prenez la partie 2 du Grand Livre (et les bijoux)', goal: 'J', cond: { item: 'ledger2' },
          start: [{ say: ['LOU', "Le coffre VIP est à vous. Le Livre, et les sacs de bijoux si vous avez les bras."] }] },
        { text: "Montez sur le toit : l'hélico vous attend", goal: 'E', cond: { zone: 'exit' },
          start: [{ alarm: 'lock' }, { sig: 'roof' }, { say: ['LOU', "Tout le casino est en alerte. Porte du toit ouverte, l'hélico se pose, magnez-vous !"] }, { wave: { tag: 'w1', kind: 'ggwqg', n: 9, every: 3 } }] },
      ],
    },
    {
      id: 'museum', name: "Le Musée d'Art", img: 'img/m4.jpg', theme: T.museum, map: museum, init: { galleryOpen: true }, flagInit: { museum: { f1: true, f2: true, f3: true } }, reinf: { kind: 'ggo', max: 4, every: 14 }, par: 780, duck: 3, loot: true,
      signals: { power: { all: ['f1', 'f2', 'f3'] } },
      brief: [
        "La partie 3 du Grand Livre n'est pas dans un coffre : c'est un code gravé dans l'Œil d'Azur, le diamant que le Baron a « prêté » au musée.",
        "Le diamant est protégé par des lasers alimentés par trois fusibles, cachés dans les trois ailes. Un tireur d'élite surveille l'aile est : son laser rouge trahit sa visée.",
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
        l: { t: 'loot', bag: 'art', v: 4000 },
      },
      stages: [
        { text: 'Entrez par le quai de chargement (crochetez la porte)', goal: 'H', cond: { door: 'H' },
          start: [{ say: ['LOU', "Le quai de chargement est le point faible. Crochetez et entrez."] }, { sayIf: ['museum', 'NOX', "Les codes du casino ont marché : les lasers du diamant sont déjà coupés !"] }] },
        { text: "Coupez l'alimentation des lasers : 3 fusibles (ouest, est, nord)", goal: 'ABU', cond: { sig: 'power' }, skip: true,
          start: [{ say: ['LOU', "Trois fusibles, trois ailes. Il y a des toiles de maître dans la galerie nord… ça se revend très bien."] }] },
        { text: "Volez l'Œil d'Azur", goal: 'J', cond: { item: 'diamond' },
          done: [{ sig: ['galleryOpen', false] }, { alarm: 'lock' }, { wave: { tag: 'w1', kind: 'hgqg', n: 6, every: 4 } }],
          start: [{ say: ['LOU', "Lasers coupés. Le diamant est à vous… dès que vous le prenez, ça va sonner."] }] },
        { text: "Confinement ! Actionnez les deux leviers d'urgence ensemble (ou forcez une porte)", goal: 'OP', cond: { or: [{ sig: 'emerg' }, { door: 'Y', any: true }] },
          start: [{ say: ['LOU', "Les portes se sont fermées ! Deux leviers d'urgence dans les coins de la salle. Ensemble !"] }] },
        { text: "Fuyez par la bouche d'égout du couloir sud", goal: 'E', cond: { zone: 'exit' },
          start: [{ say: ['LOU', "Le couloir sud, tout au bout à l'ouest : la bouche d'égout. Allez !"] }, { wave: { tag: 'w2', kind: 'gwgo', n: 7, every: 3 } }] },
      ],
    },
    {
      id: 'datacenter', name: 'Le Data Center', img: 'img/m5.jpg', theme: T.datacenter, map: datacenter, flagInit: { admin: { s1: true } }, reinf: { kind: 'hgo', max: 4, every: 13 }, par: 720, duck: 4,
      signals: { virus: { all: ['s1', 's2', 's3'] } },
      brief: [
        "Avec le code du diamant, Lou a trouvé où le Baron synchronise son Grand Livre : un data center enterré sous le port.",
        "Une carte d'accès, trois serveurs à infecter, puis un téléchargement à protéger pendant qu'il tourne. Drones et tourelles au programme.",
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
        M: { t: 'term', sig: 'upload', time: 40, auto: true, jam: true, label: 'Lancer le téléchargement', start: [{ wave: { tag: 'w1', kind: 'ggqoh', n: 11, every: 3.4 } }, { say: ['LOU', "Téléchargement lancé ! Restez près du terminal. S'ils le coupent, relancez-le !"] }] },
        F: { t: 'fake' },
        Q: { t: 'egg', duck: 4, flag: 'tunnel', msg: 'Canard doré n°5 caché dans un vieux serveur ! Dedans : les plans de la villa du Baron… avec un tunnel secret.' },
        E: { t: 'zone', id: 'exit' },
      },
      stages: [
        { text: 'Récupérez la carte du chef de la sécurité (garde lourd)', goal: 'X', cond: { item: 'keycard' }, skip: true,
          start: [{ say: ['LOU', "Le chef de la sécu est dans la salle des gardes, au nord. Il y a aussi une armurerie, servez-vous."] }] },
        { text: 'Entrez dans la salle des serveurs', goal: 'X', cond: { door: 'X' }, skip: true,
          start: [{ say: ['LOU', "Vous avez la carte. Porte à l'est du couloir. Une tourelle garde l'entrée : piratez-la de dos."] }] },
        { text: 'Infectez les 3 serveurs (maintenez UTILISER)', goal: 'ABU', cond: { sig: 'virus' }, skip: true,
          start: [{ say: ['LOU', "Trois serveurs aux coins de la salle. Ça va déclencher l'alarme, couvrez-vous."] }, { sayIf: ['admin', 'VEGA', "Le badge du musée marche : un des serveurs est déjà à nous."] }] },
        { text: 'Lancez le téléchargement au terminal central et tenez 40 secondes', goal: 'M', cond: { sig: 'upload' },
          start: [{ say: ['LOU', "Virus en place. Terminal central, lancez le téléchargement."] }] },
        { text: 'Évacuez par le monte-charge (nord-est)', goal: 'E', cond: { zone: 'exit' },
          start: [{ alarm: 'lock' }, { say: ['LOU', "J'ai tout ! Le Grand Livre est complet. Monte-charge au nord-est, sortez de là."] }, { wave: { tag: 'w2', kind: 'hwo', n: 5, every: 3 } }] },
      ],
    },
    {
      id: 'villa', name: 'La Villa du Baron', img: 'img/m6.jpg', theme: T.villa, map: villa, reinf: { kind: 'hgw', max: 5, every: 12 }, par: 900, duck: 5,
      brief: [
        "Le Grand Livre est complet. Mais tant qu'il reste dans le serveur privé du Baron, il peut tout effacer d'un claquement de doigts.",
        "Il faut entrer dans sa villa, passer sa sécurité, l'affronter, et envoyer les preuves à la presse depuis sa propre salle forte.",
        "Ce soir, l'orage gronde sur Port-Azur. Deux tireurs d'élite tiennent la cour. Le Baron vous attend.",
      ],
      legend: {
        A: { t: 'switch', dual: 'gate', label: 'Commande du portail' },
        J: { t: 'switch', dual: 'gate', label: 'Commande du portail' },
        D: { t: 'door', sig: 'gate', kind: 'gate' },
        Z: { t: 'door', flag: 'tunnel', label: 'Grille du tunnel', lockedMsg: 'Une grille rouillée, cadenassée. Il faudrait connaître le chemin…' },
        I: { t: 'zone', id: 'inside' },
        T: { t: 'term', sig: 'sec', time: 5, label: 'Couper la sécurité', done: [{ say: ['LOU', "Sécurité coupée. La porte de la grande salle est ouverte… et le Baron est derrière."] }] },
        H: { t: 'door', sig: 'sec', kind: 'vault' },
        V: { t: 'door', need: 'baronKey', kind: 'vault', label: 'Salle forte du Baron' },
        M: { t: 'term', sig: 'sent', time: 6, label: 'Envoyer les preuves' },
        F: { t: 'fake' },
        l: { t: 'loot', bag: 'gold', v: 6000 },
        Q: { t: 'egg', duck: 5, flag: 'crown', msg: 'Canard doré n°6 ! Le canard préféré du Baron, en or massif. Vous avez trouvé tous les canards…' },
      },
      boss: { name: 'LE BARON', drop: 'baronKey' },
      stages: [
        { text: 'Ouvrez le grand portail : les deux commandes en même temps', goal: 'AJ', cond: { sig: 'gate' }, skip: true,
          start: [{ say: ['LOU', "Deux commandes, une de chaque côté de la route."] }, { sayIf: ['tunnel', 'NOX', "Les plans du data center… le tunnel commence derrière la grille à droite du portail !"] }] },
        { text: 'Traversez la cour et entrez dans la villa', goal: 'I', cond: { any: 'inside' }, skip: true,
          start: [{ say: ['LOU', "La cour est pleine de gardes. Repérez les lasers rouges des tireurs d'élite avant de traverser."] }] },
        { text: 'Coupez la sécurité de la villa (aile est)', goal: 'T', cond: { sig: 'sec' }, skip: true,
          start: [{ say: ['LOU', "Le panneau de sécurité est dans l'aile est. Sans ça, la grande salle reste scellée."] }] },
        { text: 'Affrontez le Baron', goal: 'H', cond: { kills: 'boss' },
          start: [{ say: ['BARON', "Mes petits renards… Vous auriez dû rester en prison. Là-bas, au moins, vous étiez vivants."] }] },
        { text: 'Ouvrez la salle forte avec la clé du Baron et envoyez les preuves', goal: 'VM', cond: { sig: 'sent' },
          start: [{ say: ['LOU', "Il est tombé ! Prenez sa clé, la salle forte est à l'est. Envoyez tout !"] }] },
      ],
      ending: [
        "À 6 h du matin, le Grand Livre fait la une de tous les journaux. Trois juges, deux préfets et la moitié du commissariat de Port-Azur sont arrêtés avant midi.",
        "NOX et VEGA sont blanchis pour le casse de Nice. Lou ouvre un bar sur le port. Officiellement, vous êtes à la retraite.",
        'Officiellement. (Les Contrats et le Siège vous attendent dans le salon.)',
      ],
      secretEnding: [
        "FIN SECRÈTE — Les six canards dorés, posés côte à côte, forment une carte : celle de la vraie fortune du Baron, enterrée sous l'île du Levant.",
        "« Une dernière ? » demande VEGA. NOX sourit sous sa capuche. Mission secrète débloquée : L'Île du Levant.",
      ],
    },
    {
      id: 'island', name: "L'Île du Levant", img: 'img/m_island.jpg', theme: T.island, map: island, secret: true, reinf: { kind: 'gon', max: 5, every: 12 }, par: 1200, loot: true,
      brief: [
        "Les six canards dorés mènent ici : l'île du Levant, une ancienne base militaire où la Couronne cache le trésor du Baron.",
        "Tourelles sur la plage, radars dans la jungle, tireurs d'élite, drones… et une salle des lingots qu'il faudra percer.",
        "Lou attend au large avec le bateau. Ramenez au moins trois sacs d'or. Chaque sac en plus, c'est pour vous.",
      ],
      legend: {
        J: { t: 'zone', id: 'jungle' },
        A: { t: 'term', sig: 'radar', sync: 'radar', time: 6, label: 'Saboter le radar' },
        B: { t: 'term', sig: 'radar', sync: 'radar', time: 6, label: 'Saboter le radar' },
        h: { t: 'enemy', kind: 'h', drop: 'keycard' },
        G: { t: 'enemy', kind: 'h' },
        X: { t: 'door', need: 'keycard', kind: 'metal', label: 'Bunker' },
        N: { t: 'item', item: 'lmg', model: 'crate', name: 'Mitrailleuse lourde', weapon: 'lmg' },
        D: { t: 'term', sig: 'drill', time: 50, auto: true, jam: true, label: 'Installer la perceuse', start: [{ wave: { tag: 'w1', kind: 'ggqowh', n: 12, every: 3.6 } }, { say: ['LOU', "La perceuse tourne ! Elle va se bloquer, c'est du matos volé : relancez-la à chaque fois."] }] },
        V: { t: 'door', sig: 'drill', kind: 'vault' },
        E: { t: 'zone', id: 'exit' },
        F: { t: 'fake' },
        l: { t: 'loot', bag: 'gold', v: 8000 },
      },
      stages: [
        { text: 'Débarquez et traversez la plage (les tourelles se piratent de dos)', goal: 'J', cond: { any: 'jungle' }, skip: true,
          start: [{ say: ['LOU', "Deux tourelles sur la plage. Contournez-les par l'arrière et piratez-les : elles tireront pour vous."] }] },
        { text: 'Sabotez les deux radars EN MÊME TEMPS', goal: 'AB', cond: { sig: 'radar' }, skip: true,
          start: [{ say: ['LOU', "Un radar à chaque bout de la jungle. Si un seul tombe, l'autre donne l'alerte : synchronisez-vous."] }] },
        { text: 'Prenez la carte du chef de la garnison (camp de la jungle)', goal: 'X', cond: { item: 'keycard' }, skip: true,
          start: [{ say: ['LOU', "Radars HS. Le chef de la garnison campe à l'est de la jungle. Sa carte ouvre le bunker."] }] },
        { text: 'Entrez dans le bunker', goal: 'X', cond: { door: 'X' }, skip: true,
          start: [{ say: ['LOU', "Le bunker est creusé dans la roche, au nord. L'armurerie à l'ouest cache une mitrailleuse lourde."] }] },
        { text: 'Lancez la perceuse sur la salle des lingots et protégez-la', goal: 'D', cond: { sig: 'drill' },
          start: [{ say: ['LOU', "La salle des lingots est au bout du couloir est. Installez la perceuse."] }] },
        { text: "Ramenez au moins 3 sacs d'or au bateau", goal: 'lE', cond: { secured: 3 },
          start: [{ alarm: 'lock' }, { say: ['LOU', "C'est ouvert ! Prenez l'or et ramenez-le au bateau sur la plage. Lancez les sacs, ça va plus vite !"] }, { wave: { tag: 'w2', kind: 'gogn', n: 8, every: 5 } }] },
        { text: "Tenez la plage jusqu'à l'arrivée du bateau", goal: 'E', cond: { timer: 50 },
          start: [{ say: ['LOU', "J'arrive ! Cinquante secondes, tenez la plage !"] }, { wave: { tag: 'w3', kind: 'hwgoqg', n: 12, every: 3.2 } }] },
      ],
      ending: [
        "Le bateau file vers le large, chargé d'or. Derrière vous, l'île du Levant s'illumine de gyrophares.",
        "Lou compte les lingots sans un mot, puis éclate de rire. « Bon. Qui veut des vacances ? »",
        "FIN — Merci d'avoir joué à DOUBLE JEU. Les Contrats et le Siège continuent de se renouveler.",
      ],
    },
  ];

  /* ---------------------------------------------------------------- noms d'objets */
  DJ.INAME = { kit: 'Matériel', keycard: "Carte d'accès", ledger1: 'Grand Livre 1', ledger2: 'Grand Livre 2', chip: 'Jeton VIP', diamond: "Œil d'Azur", shotgun: 'Fusil à pompe', rifle: "Fusil d'assaut", lmg: 'Mitrailleuse', baronKey: 'Clé du Baron' };
})();
