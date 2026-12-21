const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o, hidden: undefined })),
    quiet: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o, hidden: undefined })),
    round: (icon, label, action, args, o) => Button({ action, args, hidden: o?.hidden }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o, hidden: undefined })),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };

// Felt table, cream cards, gold move. Rules: French casino, no hole card, dealer stands on 17, double on 9, 10 or 11.
const P = (light, dark) => ({ light, dark });
const FELT = P("#0E6343", "#0A4A32"), CREAM = "#FBF7EE", NAVY = "#1C2340", RED = "#B3182D", GOLD = "#E5BD55", PINK = "#FFB4AD";
const { t, second, main, quiet, round, root: base } = system({ ground: FELT, well: P("#0B5238", "#083A27"), ink: CREAM, gray: P("#FBF7EEB3", "#FBF7EEB3"), accent: GOLD, muted: P("#FBF7EE9E", "#FBF7EE8C") });
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10"];
const NM = { H: "Tirer", S: "Rester", D: "Doubler", P: "Séparer" };
const LETTER = { H: "T", S: "R", D: "D", P: "S" };

const val = r => (r === "A" ? 11 : +r);
const tot = cs => { let n = 0, a = 0; for (const r of cs) { const v = val(r); n += v; if (v === 11) a++; } while (n > 21 && a) { n -= 10; a--; } return { n, soft: a > 0 }; };
// Basic strategy, the same table as the blackjack game of this repo.
function rec(up, cs) {
  const { n, soft } = tot(cs), two = cs.length === 2, cd = two && [9, 10, 11].includes(n);
  if (two && val(cs[0]) === val(cs[1])) { const x = val(cs[0]); if ({ 11: up < 11, 10: 0, 9: up <= 9 && up !== 7, 8: up <= 9, 7: up <= 7, 6: up <= 6, 5: 0, 4: up === 5 || up === 6, 3: up <= 7, 2: up <= 7 }[x]) return "P"; }
  if (soft && n < 21) return n >= 19 ? "S" : n === 18 ? (up <= 8 ? "S" : "H") : "H";
  if (n >= 17) return "S"; if (n >= 13) return up <= 6 ? "S" : "H"; if (n === 12) return up >= 4 && up <= 6 ? "S" : "H";
  if (n === 11 || n === 10) return cd && up <= 9 ? "D" : "H"; if (n === 9) return cd && up >= 3 && up <= 6 ? "D" : "H"; return "H";
}
const handName = cs => { const { n, soft } = tot(cs); if (cs.length === 2 && val(cs[0]) === val(cs[1])) return cs[0] === "A" ? "Paire d'As" : "Paire de " + val(cs[0]); return n + (soft && n < 21 ? " souple" : " dur"); };
// What to show: a label over the move.
function verdict(s) {
  const v = (a, b, word, sep = " ", bad, short = a) => ({ a, b, word, label: a + sep + b, bad, short });
  if (!s.d) return v("Carte visible", "du croupier", "Sa carte", " ", false, "Croupier");
  const U = s.d === "A" ? "un As" : s.d;
  if (s.p.length < 2) return v("Croupier " + (s.d === "A" ? "As" : s.d), s.p.length ? "ta 2e carte" : "tes 2 cartes", "À toi", " · ", false, "Ta main");
  const { n } = tot(s.p);
  if (n > 21) return v(n + " points", "main perdue", "Sauté", " · ", true);
  if (s.p.length === 2 && n === 21) return v("21 en 2 cartes", "payé 3 pour 2", "Blackjack", " · ", false, "3 pour 2");
  if (n === 21) return v("21", "contre " + U, "Rester");
  return v(handName(s.p), "contre " + U, NM[rec(val(s.d), s.p)]);
}

// A playing card: cream, its rank in the corner. An empty place is the same card, faint.
const SUIT = ["spade", "heart", "club", "diamond"];
const card = (r, w, i) => ZStack({ width: w, height: Math.round(w * 1.4), label: r ? "Carte " + (r === "A" ? "As" : r) : "Pas encore de carte" }, RoundedRectangle({ fill: r ? CREAM : { color: CREAM, opacity: 0.18 }, radius: Math.round(w * 0.14) }),
  Icon(SUIT[i % 4], { font: Math.round(w * 0.42), style: "fill", color: r ? (i % 2 ? RED : NAVY) : { color: CREAM, opacity: 0.35 }, padding: { top: r ? Math.round(w * 0.3) : 0 } }),
  r ? Text(r, { font: w >= 40 ? 20 : 13, weight: "bold", color: i % 2 ? RED : NAVY, padding: { top: 4, leading: w >= 40 ? 6 : 4 }, ...FULL, frameAlign: "topLeading" }) : null);
const hand = (cs, w, max) => cs.length ? HStack({ spacing: -Math.round(w * 0.45) }, cs.slice(-max).map((r, i) => card(r, w, i + 1))) : max <= 2 ? card(null, w) : HStack({ spacing: 6 }, card(null, w), card(null, w));
const key = (r, w, h) => Button({ action: "card", args: { r } }, Text(r, { font: 20, weight: "bold", color: NAVY, width: w, height: h, background: CREAM, cornerRadius: 10, label: r === "A" ? "As" : r === "10" ? "10 ou figure" : r }));
const pad = (w, h, gap) => { const kw = (w - 4 * gap) / 5; return VStack({ spacing: gap }, [0, 5].map(i => HStack({ spacing: gap }, RANKS.slice(i, i + 5).map(r => key(r, kw, h))))); };
const total = s => { if (!s.p.length) return ""; const { n, soft } = tot(s.p); return soft && n < 21 ? (n - 10) + " ou " + n : String(n); };

// The hard-hand chart: what to do with 9 to 16 against each dealer card.
const UPS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "A"], ROWS = [11, 12, 13, 14, 15, 16];
const chart = (s, w, rh) => {
  const cw = (w - 30) / 10, mine = s.d && s.p.length >= 2 && !tot(s.p).soft && !(s.p.length === 2 && val(s.p[0]) === val(s.p[1])) ? tot(s.p).n : null;
  const cell = (txt, color, on, o = {}) => Text(txt, { font: 13, weight: "bold", color: on ? NAVY : color, width: cw, height: rh, background: on ? GOLD : null, cornerRadius: 6, ...o });
  return VStack({ spacing: 0, align: "leading" },
    HStack({ spacing: 0 }, Rectangle({ fill: "clear", width: 30, height: rh }), UPS.map(u => cell(u, { color: CREAM, opacity: 0.7 }, false, { weight: "regular" }))),
    ROWS.map(n => HStack({ spacing: 0 }, Text(String(n), { font: 13, weight: "semibold", color: CREAM, width: 30, height: rh, frameAlign: "leading" }),
      UPS.map(u => { const a = rec(val(u), n === 11 ? ["5", "6"] : ["10", String(n - 10)]), on = mine === n && s.d === u;
        return cell(LETTER[a], a === "D" ? GOLD : a === "S" ? PINK : CREAM, on); }))));
};

widget = {
  layout: 2,
  initialState: { d: null, p: [], log: [] },
  actions: {
    card(ctx, a) { const s = ctx.state; if (!RANKS.includes(a?.r)) return;
      if (!s.d) { s.d = a.r; s.log = [...s.log, "d"]; return; }
      if (s.p.length >= 8 || tot(s.p).n > 21) return;
      s.p = [...s.p, a.r]; s.log = [...s.log, "p"]; },
    undo(ctx) { const s = ctx.state, w = s.log[s.log.length - 1]; if (!w) return; s.log = s.log.slice(0, -1); if (w === "d") s.d = null; else s.p = s.p.slice(0, -1); },
    clear(ctx) { ctx.state.d = null; ctx.state.p = []; ctx.state.log = []; },
  },
  leftOut: { small: ["card", "undo"] },
  render(ctx) {
    const f = ctx.family, s = ctx.state, v = verdict(s), W = ctx.width - 40, H = ctx.height - 40;
    const hero = (size, o = {}) => t(v.word, size, "bold", { color: v.bad ? PINK : GOLD, accentable: true, contentTransition: "interpolate", ...o });
    const back = round("arrow-bend-up-left", "Effacer la dernière carte", "undo", null, { hidden: !s.log.length, color: CREAM });
    const root = { ...base };
    if (f === "small") {
      return VStack({ ...root, spacing: 4, align: "leading" },
        HStack({ spacing: 8, height: 42 }, card(s.d, 30, 0), hand(s.p, 30, 3), Spacer({ minLength: 0 })),
        Spacer({ minLength: 0 }),
        hero(17, LEFT),
        Spacer({ minLength: 0 }),
        main("Nouvelle main", "clear", null, { height: 36, font: 13, padding: { horizontal: 10 }, maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 } }));
    }
    if (f === "medium") {
      const kw = 184;
      return HStack({ ...root, spacing: 12, align: "top" },
        VStack({ spacing: 4, align: "leading", width: W - kw - 12, maxHeight: "infinity", frameAlign: "topLeading" },
          HStack({ spacing: 8 }, card(s.d, 46, 0), hand(s.p, 30, 2)),
          Spacer({ minLength: 0 }),
          second(v.short, 15, LEFT), hero(20, { minScale: 0.85, ...LEFT })),
        VStack({ spacing: 8, width: kw }, pad(kw, 32, 6),
          HStack({ spacing: 8, width: kw }, quiet("Nouvelle main", "clear", null, { maxWidth: "infinity" }), back)));
    }
    // large, extraLarge and the iPad's wide size share these parts
    const table = w => HStack({ spacing: 16, align: "top", width: w, height: 82 },
      VStack({ spacing: 4, align: "leading" }, second("Croupier", 13), card(s.d, 44, 0)),
      VStack({ spacing: 4, align: "leading", ...LEFT }, second(s.p.length ? "Ta main · " + total(s) : "Ta main", 13), hand(s.p, 44, 6)));
    const move = w => VStack({ spacing: 2, align: "leading", width: w }, second(v.label, 15, { minScale: 0.87, ...LEFT }), hero(34, { minScale: 0.8, ...LEFT }));
    const buttons = w => HStack({ spacing: 8, width: w }, back, Spacer({ minLength: 0 }), main("Nouvelle main", "clear"));
    const keys = w => pad(w, 40, 8);
    const block = (w, rh) => VStack({ spacing: 6, align: "leading", width: w },
      t("Mains dures : T tirer · R rester · D doubler", 15, "semibold", { minScale: 0.87 }), chart(s, w, rh));
    if (f === "extraWide") {
      const cw = (W - 32) / 2;
      return HStack({ ...root, spacing: 32, align: "top" },
        VStack({ spacing: 12, width: cw, maxHeight: "infinity" }, table(cw), move(cw), Spacer({ minLength: 0 }), keys(cw)),
        VStack({ spacing: 12, width: cw, maxHeight: "infinity" }, block(cw, 26), Spacer({ minLength: 0 }), buttons(cw)));
    }
    return VStack({ ...root, spacing: 12 },
      table(W), move(W),
      f === "extraLarge" ? [Spacer({ minLength: 0 }), block(W, 20)] : null,
      Spacer({ minLength: 0 }), keys(W), buttons(W));
  },
  extraWide: ctx => widget.render(ctx),
};
