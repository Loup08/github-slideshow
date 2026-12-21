// Séance du jour : le programme Push Pull Épaules Legs 6 jours du Carnet de Fonte (lundi Push A ... samedi Pull B, dimanche repos).
// Une plaque de fonte dont l'anneau a un segment par exercice : il se remplit à chaque exercice coché.
const SESS = [
  ["Push A", "Pecs, triceps", [["Développé couché", 4], ["Incliné haltères", 3], ["Dips", 3], ["Fly poulie bas-haut", 3], ["Triceps poulie", 3], ["Extension nuque", 3]]],
  ["Pull A", "Dos, biceps", [["Tractions", 4], ["Rowing barre", 4], ["Tirage vertical", 3], ["Face pull", 3], ["Curl barre EZ", 3], ["Curl marteau", 3]]],
  ["Épaules", "Épaules, trapèzes", [["Développé militaire", 4], ["Élévations latérales", 4], ["Latérales poulie", 3], ["Oiseau machine", 3], ["Face pull", 3], ["Shrugs haltères", 3]]],
  ["Legs", "Jambes, abdos", [["Squat", 4], ["Soulevé roumain", 4], ["Presse à cuisses", 3], ["Leg extension", 3], ["Leg curl assis", 3], ["Mollets debout", 4], ["Relevé de jambes", 3]]],
  ["Push B", "Pecs, triceps", [["Développé haltères", 4], ["Presse pectorale", 3], ["Couché prise serrée", 3], ["Fly poulie bas-haut", 3], ["Triceps corde", 3], ["Élévations latérales", 3]]],
  ["Pull B", "Dos, biceps", [["Tirage prise serrée", 4], ["Rowing haltère", 3], ["Rowing machine", 3], ["Pull-over poulie", 3], ["Curl incliné", 3], ["Lombaires banc 45°", 3]]],
];
const PLAN = [null, 0, 1, 2, 3, 4, 5];   // par jour de la semaine, 0 = dimanche : repos
const LET = ["L", "M", "M", "J", "V", "S", "D"], DAYN = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];

const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o, hidden: undefined })),
    quiet: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o, hidden: undefined })),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

const P = (light, dark) => ({ light, dark }), LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const S = system({ ground: P("#FEC4BE", "#431614"), well: P("#FFABA3", "#572220"), ink: P("#371210", "#FFEDEB"), gray: P("#371210BF", "#FFEDEBB8"), accent: P("#8A0314", "#FFB0A9"), muted: P("#371210B8", "#FFEDEB9E") });
const { t, second, quiet, well: WELL, ink: INK, gray: GRAY, accent: ACC, muted: MUTED } = S, FAINT = { color: INK, opacity: 0.18 };

// le carnet : log[jour] = exercices cochés, dans l'ordre ; extra[jour] = séance choisie un dimanche
const todayOf = ctx => dayOf(ctx.now, ctx.timeZone), wdOf = d => partsOf(d).weekday;
const sessOn = (st, d) => PLAN[wdOf(d)] ?? st.extra?.[d] ?? null;
const ticksOn = (st, d) => st.log?.[d] ?? [];
const doneOn = (st, d) => { const s = sessOn(st, d); return s != null && ticksOn(st, d).length >= SESS[s][2].length; };
const catchup = (st, d) => { for (const x of weekOf(d, 1)) if (x < d && PLAN[wdOf(x)] != null && !doneOn(st, x)) return [PLAN[wdOf(x)], true]; return [0, false]; };
const prune = (st, d) => { for (const k of ["log", "extra"]) for (const key of Object.keys(st[k])) if (+key < d - 35) delete st[k][key]; };
const vm = ctx => {
  const st = ctx.state, d = todayOf(ctx), s = sessOn(st, d), tk = ticksOn(st, d), ex = s == null ? [] : SESS[s][2], wk = weekOf(d, 1);
  const [cu, missed] = catchup(st, d), tw = PLAN[wdOf(d + 1)];
  return { st, d, s, tk, ex, n: ex.length, k: tk.length, rest: s == null, done: s != null && tk.length >= ex.length, wk, weekDone: wk.filter(x => x <= d && doneOn(st, x)).length, cu, missed,
    title: s == null ? "Repos" : SESS[s][0], tomorrow: "Demain : " + (tw == null ? "repos" : SESS[tw][0]), train: missed ? "Rattraper " + SESS[cu][0] : "Séance en plus" };
};

// la plaque : un segment d'anneau par exercice, plein quand il est fait
const plate = (D, k, n, center, label) => ZStack({ width: D, height: D, label },
  Circle({ fill: WELL }),
  Array.from({ length: n }, (_, j) => { const step = 360 / n, gap = Math.min(24, step * 0.4), a0 = -90 + j * step + gap / 2;
    return Path({ d: [["A", 0.5, 0.5, 0.38, a0, a0 + step - gap]], stroke: j < k ? ACC : FAINT, lineWidth: D * 0.1, lineCap: "round", width: D, height: D }); }),
  center);
const plateOf = (v, D, font) => plate(D, v.rest ? 0 : v.k, v.rest ? 6 : v.n,
  v.rest ? Icon("bed", { font: Math.min(font + 4, 28), color: GRAY, label: "Repos" }) : font ? t(v.k + "/" + v.n, font, "bold", { contentTransition: "numericText" }) : null,
  v.rest ? "Repos" : v.k + " exercices faits sur " + v.n);

const ring = (v, i, font) => { const on = v.tk.includes(i);
  return Icon(on ? "check-circle" : "circle", { style: on ? "fill" : "regular", font, color: on ? ACC : GRAY, hidden: v.rest, label: (on ? "Fait, " : "À faire, ") + v.ex[i]?.[0] }); };
const header = (v, short) => short ? (v.rest ? "Lundi" : v.done ? "Faite" : (v.n - v.k) + " à faire") : v.rest ? "Lundi : Push A" : v.done ? v.tomorrow : count(v.n - v.k, "exercice") + " à faire";
const exList = (v, h, font, rowH, two) => {
  const ex = v.rest ? SESS[0][2] : v.ex;   // le dimanche : la séance de lundi, pour la voir venir
  const row = (e, i) => { const on = v.tk.includes(i), name = t(e[0], font, "semibold", on || v.rest ? { color: MUTED, ...LEFT } : LEFT), sets = second(count(e[1], "série"), font, { fixedSize: true });
    const body = HStack({ spacing: two ? 8 : 12, height: rowH, maxWidth: "infinity" }, ring(v, i, two ? 17 : 20), two ? VStack({ align: "leading", spacing: 2, ...LEFT }, name, sets) : name, two ? null : sets);
    return v.rest ? body : Button({ action: "tick", args: { i } }, body); };
  return List({ id: "ex", spacing: 0 }, Header({ height: 32 }, t(header(v, two), h, "semibold", { minScale: 0.9, ...LEFT })), ex.map(row));
};
const hero = v => HStack({ align: "top", spacing: 12 },
  VStack({ align: "leading", spacing: 2, ...LEFT },
    second(v.rest ? "Dimanche" : v.missed && PLAN[wdOf(v.d)] == null ? "Rattrapage" : SESS[v.s][1], 15),
    t(v.title, 34, "bold", { accentable: true }),
    Spacer({ minLength: 6, maxHeight: 6 }), ZStack({ height: 32, frameAlign: "leading" },
      v.rest ? quiet(v.train, "train", {}, { icon: "barbell", margin: { leading: -4 } })
        : v.done ? second("Séance faite", 15) : quiet("Tout fait", "finish", {}, { icon: "checks", margin: { leading: -4 } }))),
  plateOf(v, 88, 20));
const week = v => VStack({ align: "leading", spacing: 8, maxWidth: "infinity" },
  HStack(t("Cette semaine", 15, "semibold", LEFT), second(v.weekDone + " sur 6", 15)),
  HStack({ spacing: 0 }, v.wk.map((x, j) => { const on = doneOn(v.st, x);
    return VStack({ spacing: 4, maxWidth: "infinity" }, Text(LET[j], { font: 13, color: GRAY }),
      ZStack({ width: 30, height: 30, label: DAYN[j] + (on ? ", faite" : PLAN[wdOf(x)] == null ? ", repos" : ", pas faite") }, Circle({ fill: on ? ACC : FAINT, width: 22, height: 22 }), x === v.d ? Circle({ stroke: INK, lineWidth: 2 }) : null)); })));

widget = {
  layout: 2,
  initialState: { log: {}, extra: {} }, refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    tick(ctx, a) { const st = ctx.state, d = todayOf(ctx), s = sessOn(st, d); if (s == null || !(a?.i >= 0 && a.i < SESS[s][2].length)) return;
      const tk = ticksOn(st, d); st.log[d] = tk.includes(a.i) ? tk.filter(x => x !== a.i) : [...tk, a.i]; prune(st, d); },
    finish(ctx) { const st = ctx.state, d = todayOf(ctx); let s = sessOn(st, d);
      if (s == null) { s = catchup(st, d)[0]; st.extra[d] = s; }
      const tk = ticksOn(st, d); st.log[d] = [...tk, ...SESS[s][2].map((_, i) => i).filter(i => !tk.includes(i))]; prune(st, d); },
    train(ctx) { const st = ctx.state, d = todayOf(ctx); if (sessOn(st, d) == null) st.extra[d] = catchup(st, d)[0]; prune(st, d); },
  },
  leftOut: { small: ["finish"], medium: ["finish"] },
  render(ctx) {
    const f = ctx.family, v = vm(ctx), root = { ...S.root, design: "rounded", align: "leading", spacing: 0 }, gap = n => Spacer({ minLength: n, maxHeight: n });
    if (f === "small") {
      const key = { height: 44, spacing: 6, padding: { leading: 12, trailing: 8 }, background: WELL, cornerRadius: 16, maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 } };
      const next = v.ex.findIndex((_, i) => !v.tk.includes(i));
      const btn = v.rest ? Button({ action: "train" }, HStack(key, Icon("barbell", { font: 17, color: INK }), t(v.train, 13, "semibold", { lineLimit: 2, ...LEFT })))
        : v.done ? Button({ action: "tick", args: { i: v.tk.at(-1) } }, HStack(key, Icon("arrow-bend-up-left", { font: 17, color: INK }), t("Annuler", 15, "semibold", LEFT)))
        : Button({ action: "tick", args: { i: next } }, HStack(key, Icon("circle", { font: 17, color: INK, label: "À faire" }), t(v.ex[next][0], 13, "semibold", { lineLimit: 2, ...LEFT })));
      return VStack(root, HStack({ align: "top", spacing: 8 }, VStack({ align: "leading", spacing: 4, ...LEFT }, t(v.title, 15, "semibold", { accentable: true }), second(v.rest ? "Dimanche" : v.done ? "Faite" : v.k + " sur " + v.n, 13)), plateOf(v, 48, 0)), Spacer({ minLength: 8 }), btn);
    }
    if (f === "medium") return HStack({ ...root, align: "top", spacing: 12 },
      VStack({ align: "leading", spacing: 0, width: 112, maxHeight: "infinity" }, plateOf(v, 56, 15), gap(8), t(v.title, 17, "semibold", { accentable: true }), Spacer({ minLength: 0 }),
        ZStack({ height: 32, frameAlign: "bottomLeading" }, v.rest ? quiet("S'entraîner", "train", {}, { font: 13, margin: { leading: -4 } }) : second("Semaine " + v.weekDone + "/6", 13))),
      exList(v, 15, 13, 45, true));
    const h = ctx.height - 40, H0 = 103;
    if (f === "extraWide") return HStack({ ...root, align: "top", spacing: 32 },
      VStack({ align: "leading", spacing: 0, width: (ctx.width - 72) / 2, maxHeight: "infinity" }, hero(v), gap(16), week(v), Spacer({ minLength: 0 })),
      exList(v, 15, 15, Math.max(32, Math.floor((h - 32) / 6)), false));
    if (f === "extraLarge") return VStack(root, hero(v), gap(16), week(v), gap(16), exList(v, 15, 15, Math.max(32, Math.floor((h - H0 - 16 - 70 - 16 - 32) / 7)), false));
    return VStack(root, hero(v), gap(12), exList(v, 15, 15, Math.max(32, Math.floor((h - H0 - 12 - 32) / 5)), false));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const v = vm(ctx); return v.rest ? VStack({ spacing: 2 }, Icon("bed", { font: 17, label: "Repos" }), Text("Repos", { font: 13, lineLimit: 1, minScale: 0.6 }))
      : Gauge({ value: v.k, max: v.n, valueLabel: v.k + "/" + v.n, label: v.title, style: "circularCapacity" }); },
    rectangular: ctx => { const v = vm(ctx); return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      Text(v.title, { font: 15, weight: "semibold", lineLimit: 1 }),
      Text(v.rest ? v.tomorrow : v.done ? "Séance faite" : v.k + " sur " + count(v.n, "exercice"), { font: 15, lineLimit: 1, minScale: 0.6 }),
      v.rest ? Text("Dimanche", { font: 15, color: "secondary", lineLimit: 1 }) : Progress({ value: v.k, total: v.n })); },
    inline: ctx => { const v = vm(ctx); return Text(v.rest ? "Repos, " + v.tomorrow.toLowerCase() : v.title + " · " + v.k + " sur " + v.n); },
  },
  control: ctx => { const v = vm(ctx); return { title: "Séance faite", value: v.done ? "Faite" : "À faire", icon: "barbell", action: "finish" }; },
};
