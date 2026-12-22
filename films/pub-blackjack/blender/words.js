/* Les mots, l'écran du téléphone et les cartels, dessinés en 2D par-dessus l'image. */
const DUR = 51.5;
// the 17 s cut is played as is up to P, then two new shots (count, shared table), then the original ending resumes at BO
const P = 11.9, BO = 12.15, TT = 22.5, Te = 45.4, Tb = Te, OFF = Te - BO;   // TT: end of the table shot, Te: the ending resumes
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, p) => a + (b - a) * p;
const E = {
  lin: x => x, sine: x => -(Math.cos(Math.PI * x) - 1) / 2, o2: x => 1 - (1 - x) ** 2, i2: x => x * x, o3: x => 1 - (1 - x) ** 3,
  i3: x => x * x * x, expo: x => x >= 1 ? 1 : 1 - 2 ** (-10 * x), back: x => 1 + 2.70158 * (x - 1) ** 3 + 1.70158 * (x - 1) ** 2,
  el: x => x <= 0 ? 0 : x >= 1 ? 1 : 2 ** (-10 * x) * Math.sin((x * 10 - .75) * 2 * Math.PI / 3) + 1
};
const k = (t, a, b, e = E.lin) => e(clamp((t - a) / (b - a), 0, 1));
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
const C = {wine: '#170e11', felt: '#0e6343', felt2: '#18865a', gold: '#e5bd55', cream: '#fbf7ee', navy: '#1c2340', red: '#b3182d', ink: '#22161a'};
const CHIPS = ['#c62828', '#1f5fbf', '#178a4c', '#1b1b1b', '#6b2a9a'];
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const suit = ART.suit, cardFace = (c, x, y, w, r, st) => { c.save(); c.translate(x, y); ART.card(c, w, r, st); c.restore(); }, cardBack = (c, x, y, w) => { c.save(); c.translate(x, y); ART.back(c, w); c.restore(); };
const chipFlat = (c, x, y, r, col, label) => { c.save(); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.clip(); c.translate(x - r, y - r); ART.chipFace(c, r * 2, col, label); c.restore(); };
function goldFill(g, y, size) { const gr = g.createLinearGradient(0, y - size * .85, 0, y + size * .12); gr.addColorStop(0, '#fff4c8'); gr.addColorStop(.32, '#f3d277'); gr.addColorStop(.58, '#d6a541'); gr.addColorStop(.8, '#9a661b'); gr.addColorStop(1, '#e8c56a'); return gr; }
function drawScreen(t) {
  const c = screenCv.getContext('2d'), u = t - 5.8, push = k(t, 9.6, 10.2, E.expo);
  c.fillStyle = C.wine; c.fillRect(0, 0, SW, SH);
  c.fillStyle = C.cream; c.font = '600 26px Inter, sans-serif'; c.textAlign = 'left'; c.fillText('21:00', 56, 62);
  c.fillStyle = '#000'; rr(c, SW / 2 - 80, 30, 160, 44, 22); c.fill();
  c.strokeStyle = C.cream; c.lineWidth = 2; rr(c, 500, 44, 44, 22, 6); c.stroke(); c.fillStyle = C.cream; c.fillRect(504, 48, 30, 14);
  c.fillStyle = C.gold; c.textAlign = 'center'; c.font = '700 50px Cinzel, Georgia, serif'; c.fillText('Blackjack', SW / 2, 152);
  c.save(); c.translate(-SW * push, 0);
  // table view
  const fg = c.createRadialGradient(SW / 2, 300, 40, SW / 2, 480, 420); fg.addColorStop(0, '#12804f'); fg.addColorStop(.6, '#0a5134'); fg.addColorStop(1, '#042818');
  rr(c, 30, 196, 540, 620, 44); c.fillStyle = fg; c.fill(); c.lineWidth = 10; c.strokeStyle = '#3a1f14'; c.stroke();
  c.fillStyle = '#f0d78cbb'; c.font = '600 22px Cinzel, Georgia, serif'; c.fillText('BLACKJACK PAIE 3 CONTRE 2', SW / 2, 470);
  c.font = '600 15px Cinzel, Georgia, serif'; c.fillText('LE CROUPIER TIRE À 16 ET RESTE À 17', SW / 2, 500);
  const deal = (rank, st, x, y, at, rot) => { const p = k(u, at, at + .45, E.expo); if (p <= 0) return; const w = 112, fx = mix(560, x, p), fy = mix(-60, y, p);
    c.save(); c.translate(fx + w / 2, fy + w * .7); c.rotate(mix(.6, rot, p)); c.scale(Math.abs(Math.cos((1 - p) * Math.PI / 2)) * (p < .5 ? -1 : 1) || .01, 1);
    c.shadowColor = '#0008'; c.shadowBlur = 16; c.shadowOffsetY = 6; p < .5 ? cardBack(c, -w / 2, -w * .7, w) : cardFace(c, -w / 2, -w * .7, w, rank, st); c.restore(); };
  deal('6', 'h', SW / 2 - 56, 236, .6, 0);
  deal('5', 's', 222, 560, .9, -.08); deal('6', 'd', 280, 566, 1.2, .07);
  const tp = k(u, 1.35, 1.6, E.back);
  if (tp > 0) { c.save(); c.translate(450, 606); c.scale(tp, tp); c.beginPath(); c.arc(0, 0, 36, 0, Math.PI * 2); c.fillStyle = C.cream; c.fill(); c.fillStyle = C.ink; c.font = '800 32px Inter, sans-serif'; c.fillText('11', 0, 11); c.restore(); }
  const pp = k(u, 1.7, 2.15, E.back);
  if (pp > 0) { c.save(); c.translate(SW / 2, 905); c.scale(.6 + .4 * pp, .6 + .4 * pp); c.globalAlpha = clamp(pp * 2, 0, 1);
    rr(c, -240, -46, 480, 92, 46); c.fillStyle = '#2a1b20'; c.fill(); c.lineWidth = 3; c.strokeStyle = C.gold; c.stroke();
    c.font = '600 30px Inter, sans-serif'; c.fillStyle = C.cream; c.textAlign = 'right'; c.fillText('Conseil :', 40, 11); c.font = '800 34px Inter, sans-serif'; c.fillStyle = C.gold; c.textAlign = 'left'; c.fillText(' Doubler', 40, 12); c.restore(); c.textAlign = 'center'; }
  ['Tirer', 'Rester', 'Doubler', 'Séparer'].forEach((b, i) => { const x = 36 + i * 134, hot = b === 'Doubler' && u > 1.85, pulse = hot ? .75 + .25 * Math.sin((u - 1.85) * 6) : 0;
    rr(c, x, 1000, 124, 76, 18); c.fillStyle = hot ? `rgba(229,189,85,${pulse})` : '#2a1b20'; c.fill(); c.fillStyle = hot ? '#1b1200' : C.cream; c.font = '700 26px Inter, sans-serif'; c.fillText(b, x + 62, 1047); });
  [5, 10, 25, 100, 500].forEach((v, i) => chipFlat(c, 78 + i * 111, 1170, 44, CHIPS[i], String(v)));
  // stats view
  c.translate(SW, 0);
  c.fillStyle = C.cream; c.textAlign = 'left'; c.font = '800 44px Inter, sans-serif'; c.fillText('Tes stats', 44, 262);
  const sv = t - 10;
  const row = (y, lab, val, bar) => { rr(c, 30, y, 540, 150, 28); c.fillStyle = '#22161a'; c.fill(); c.fillStyle = '#bfae9f'; c.font = '600 26px Inter, sans-serif'; c.fillText(lab, 60, y + 52); c.fillStyle = C.gold; c.font = '800 54px Inter, sans-serif'; c.fillText(val, 60, y + 116);
    if (bar != null) { rr(c, 330, y + 92, 210, 16, 8); c.fillStyle = '#ffffff22'; c.fill(); if (bar > 0) { rr(c, 330, y + 92, 210 * bar, 16, 8); c.fillStyle = '#5fcf8d'; c.fill(); } } };
  const pct = Math.round(92 * k(sv, 0, .9, E.o3)), cap = Math.round(1000 + 250 * k(sv, .2, 1.2, E.o3));
  row(310, 'Décisions justes', pct + ' %', pct / 100); row(482, 'Vrai compte', '+2,4'); row(654, 'Capital', cap.toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ') + ' €');
  rr(c, 30, 826, 540, 300, 28); c.fillStyle = '#22161a'; c.fill(); c.fillStyle = '#bfae9f'; c.font = '600 26px Inter, sans-serif'; c.fillText('Capital sur 30 mains', 60, 878);
  const pts = [0, .1, .06, .2, .18, .32, .28, .45, .52, .48, .66, .74, .9, 1], lp = k(sv, .3, 1.5, E.o2);
  c.beginPath(); pts.forEach((v, i) => { const x = 60 + i / (pts.length - 1) * 480, y = 1090 - v * 170; if (i / (pts.length - 1) <= lp + .001) i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = C.gold; c.stroke();
  c.restore();
  // home bar
  c.fillStyle = '#fbf7ee88'; rr(c, SW / 2 - 90, SH - 34, 180, 10, 5); c.fill();
  screenTex.needsUpdate = true;
}
const sgn = n => n > 0 ? '+' + n : n < 0 ? '−' + -n : '0';
function pill(g, x, y, text, font, fg, bgc, border, sc = 1, padX = 30, h = 76) {
  g.save(); g.translate(x, y); g.scale(sc, sc); g.font = font; const w = g.measureText(text).width + padX * 2;
  rr(g, -w / 2, -h / 2, w, h, h / 2); g.fillStyle = bgc; g.fill(); if (border) { g.lineWidth = 4; g.strokeStyle = border; g.stroke(); }
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 2); g.restore(); g.textBaseline = 'alphabetic';
}
const wrap = (g, text, maxW) => { const out = []; let line = ''; for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; } out.push(line); return out; };
function words(g, lines, t0, tOut, align = 'center') {
  if (t0 > tCur || tCur > tOut + .35) return;
  const out = k(tCur, tOut, tOut + .35, E.i2);
  g.save(); g.globalAlpha = 1 - out; g.translate(0, -60 * out);
  let n = 0;
  for (const ln of lines) {
    g.font = ln.font; const ws = ln.words, sp = g.measureText(' ').width, widths = ws.map(w => { g.font = w.font || ln.font; return g.measureText(w.t).width; });
    let x = W / 2 - (widths.reduce((a, b) => a + b, 0) + sp * (ws.length - 1)) / 2;
    ws.forEach((w, i) => { const p = k(tCur, t0 + n * .07, t0 + n * .07 + .55, E.expo); n++; g.font = w.font || ln.font;
      g.save(); g.beginPath(); g.rect(x - 10, ln.y - ln.size * 1.05, widths[i] + 20, ln.size * 1.4); g.clip();
      const col = w.color || ln.color, yy = ln.y + (1 - p) * ln.size * 1.25; g.fillStyle = col === C.gold ? goldFill(g, yy, ln.size) : col;
      g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 28; g.shadowOffsetY = 8; g.fillText(w.t, x, yy); g.restore(); x += widths[i] + sp; });
  }
  g.restore();
}
let tCur = 0;
function finger(g, x, y, a) { g.save(); g.globalAlpha *= a; g.shadowColor = '#0008'; g.shadowBlur = 18; g.beginPath(); g.arc(x, y, 42, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.85)'; g.fill(); g.shadowBlur = 0; g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(x, y, 54, 0, Math.PI * 2); g.stroke(); g.restore(); }
function visitHUD(g, T) {
  if (T < VA[0] - .5 || T > VUP + .5) return;
  const show = k(T, VA[0] - .5, VA[0] - .05, E.o3) * (1 - k(T, VUP, VUP + .45, E.i2)); if (show <= 0) return;
  let j = 0; for (let i = 1; i < 8; i++) if (T >= VA[i] - VG) j = i;
  const flip = j ? k(T, VA[j] - VG, VA[j] - VG + .45, E.o3) : 1;
  g.save(); g.globalAlpha = show; g.translate(0, (1 - show) * 80); g.textBaseline = 'alphabetic';
  // hint, top left
  const hp = k(T, VA[0] - .2, VA[0] + .3, E.o3) * (1 - k(T, VA[2], VA[2] + .5)); if (hp > 0) { g.save(); g.globalAlpha *= hp; g.font = '500 31px Inter, sans-serif'; const tx = 'Glisse pour passer d\'un jeu à l\'autre', tw = g.measureText(tx).width;
    rr(g, W / 2 - tw / 2 - 28, 44, tw + 56, 64, 32); g.fillStyle = '#000000aa'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#e5bd5544'; g.stroke(); g.fillStyle = '#c4b29b'; g.textAlign = 'left'; g.fillText(tx, W / 2 - tw / 2, 87); g.restore(); }
  // the card
  const x0 = 34, w = W - 68, y0 = H - 70 - 500, h = 500;
  rr(g, x0, y0, w, h, 54); const bg = g.createLinearGradient(x0, y0, x0 + w * .4, y0 + h); bg.addColorStop(0, '#2b0f17f0'); bg.addColorStop(1, '#140709f4'); g.fillStyle = bg; g.fill(); g.lineWidth = 3; g.strokeStyle = '#e5bd5566'; g.stroke();
  for (const [cx, ch] of [[x0 + 92, '‹'], [x0 + w - 92, '›']]) { g.beginPath(); g.arc(cx, y0 + 150, 58, 0, Math.PI * 2); g.fillStyle = '#00000066'; g.fill(); g.strokeStyle = '#e5bd5599'; g.lineWidth = 3; g.stroke(); g.fillStyle = C.cream; g.font = '400 72px Inter, sans-serif'; g.textAlign = 'center'; g.fillText(ch, cx, y0 + 172); }
  const [name, desc] = VGAMES[j];
  g.save(); g.globalAlpha *= flip; g.translate(0, (1 - flip) * 18); g.textAlign = 'center';
  g.fillStyle = C.gold; g.font = '700 30px Inter, sans-serif'; g.fillText(`${j + 1}  /  8`, W / 2, y0 + 70);
  let fs = 66; g.font = `700 ${fs}px Cinzel, Georgia, serif`; while (g.measureText(name).width > w - 350) { fs -= 2; g.font = `700 ${fs}px Cinzel, Georgia, serif`; }
  g.fillStyle = '#f6dc8c'; g.fillText(name, W / 2, y0 + 150);
  g.fillStyle = '#c4b29b'; g.font = '400 33px Inter, sans-serif'; wrap(g, desc, w - 350).slice(0, 2).forEach((ln, i) => g.fillText(ln, W / 2, y0 + 205 + i * 44));
  g.restore();
  const by = y0 + 300, press = Math.sin(Math.PI * k(T, 39.0, 39.3)); g.save(); g.translate(W / 2, by + 60); g.scale(1 - .03 * press, 1 - .03 * press); g.translate(-W / 2, -(by + 60));
  rr(g, x0 + 34, by, w - 68, 122, 38); const bt = g.createLinearGradient(0, by, 0, by + 122); bt.addColorStop(0, '#f6dc8c'); bt.addColorStop(1, '#d4a63c'); g.fillStyle = bt; g.fill();
  g.fillStyle = '#2a1a05'; g.font = '800 46px Inter, sans-serif'; g.textAlign = 'center'; g.fillText(j === 7 ? 'Retour à la table' : 'Jouer', W / 2, by + 77); g.restore();
  for (let i = 0; i < 8; i++) { const on = i === j, dx = W / 2 + (i - 3.5) * 62; g.fillStyle = on ? C.gold : '#e5bd5544'; rr(g, dx - (on ? 26 : 10), y0 + 455 - 10, on ? 52 : 20, 20, 10); g.fill(); }
  // the finger swipes the first two times, then taps "Jouer" at the billiards
  for (const i of [1, 2]) { const t0 = VA[i] - VG - .12, p = k(T, t0, t0 + .42, E.sine), al = k(T, t0 - .15, t0, E.o2) * (1 - k(T, t0 + .42, t0 + .62)); if (al <= 0) continue;
    const fx = mix(820, 260, p), fy = 980 - 30 * Math.sin(Math.PI * p);
    const tr = g.createLinearGradient(fx, 0, fx + 360 * p, 0); tr.addColorStop(0, `rgba(255,255,255,${.35 * al})`); tr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = tr; rr(g, fx, fy - 22, 360 * p, 44, 22); g.fill();
    finger(g, fx, fy, al); }
  { const al = k(T, 38.75, 38.95, E.o2) * (1 - k(T, 39.45, 39.7)); if (al > 0) { const rp = k(T, 39.15, 39.6, E.o2); g.beginPath(); g.arc(W / 2 + 120, by + 64, 40 + 90 * rp, 0, Math.PI * 2); g.strokeStyle = `rgba(255,255,255,${.6 * (1 - rp) * al})`; g.lineWidth = 5; g.stroke(); finger(g, W / 2 + 120, by + 64 + 20 * (1 - k(T, 38.75, 39.1, E.o3)), al); } }
  g.restore();
  // two lines of words, high in the frame
  words(g, [{y: 1222, size: 64, font: '800 64px Inter, sans-serif', color: C.cream, words: [{t: 'Visite'}, {t: 'le'}, {t: 'salon'}]}, {y: 1308, size: 72, font: '700 72px Cinzel, Georgia, serif', color: C.gold, words: [{t: 'en'}, {t: '3D.'}]}], VA[0] - .1, VA[1] - VG - .2);
  words(g, [{y: 1222, size: 60, font: '800 60px Inter, sans-serif', color: C.cream, words: [{t: 'Touche'}, {t: 'un'}, {t: 'jeu,'}]}, {y: 1308, size: 72, font: '700 72px Cinzel, Georgia, serif', color: C.gold, words: [{t: 'tu'}, {t: 'joues.'}]}], VA[6] - .05, VA[7] - VG - .15);
}
const VGAMES = [['Roulette française', 'Un seul zéro, annonces Voisins, Tiers et Orphelins.'],
  ['La Boule', 'Le jeu né dans les casinos français : neuf numéros, le 5 joue le rôle du zéro.'],
  ['Machine à sous', 'Trois rouleaux, cinq lignes, jackpot sur trois diamants.'],
  ['Punto Banco', 'Joueur, Banque ou Égalité. Sabot de 8 jeux, tableau de tirage officiel.'],
  ['Vidéo poker', 'Valets ou mieux, table de paiement 9/6. Garde tes cartes et tire une fois.'],
  ['Stud Poker', 'Cinq cartes contre la banque. La banque se qualifie avec As-Roi.'],
  ['Coin billard', 'Bille 8 contre l\'ordinateur ou à deux. Effets, rétro et bandes.'],
  ['Blackjack', 'Retour à ta table de blackjack, avec le même capital.']];
const COUNT = [['5', 'h', 1], ['R', 's', -1], ['3', 'd', 1], ['9', 'c', 0], ['2', 's', 1], ['6', 'h', 1], ['8', 'd', 0]];
const SEATS = [['Léa', '#1f5fbf', ['9', 'c'], ['7', 'd']], ['Max', '#6b2a9a', ['D', 'h'], ['8', 's']], ['Toi', '#c62828', ['A', 's'], ['R', 'h']], ['Inès', '#178a4c', ['5', 'd'], ['6', 'c']], ['Yanis', '#2a2a2a', ['2', 'h'], ['9', 's']]];
const tagAt = i => CC0 + i * CCs + .45;
const runCount = T => COUNT.reduce((n, c, i) => n + (T >= tagAt(i) ? c[2] : 0), 0);
