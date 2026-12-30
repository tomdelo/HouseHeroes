// Reine Spiellogik, ohne DOM. Alles wird aus Einstellungen und Ereignissen
// berechnet, damit Punkte und Zähler nie auseinanderlaufen können.

export const DAY = 86400000;
export const POINTS = { craving: 10, round: 5, boss: 50, day: 25, weighIn: 15, game: 5 };
export const GAMES_A_DAY = 4; // so viele Spielrunden am Tag bringen Punkte

export const TRIGGERS = ['Kaffee', 'Stress', 'Langeweile', 'Nach dem Essen', 'Alkohol', 'Gesellschaft', 'Einfach so'];

export function newState() {
  return {
    v: 1,
    settings: {
      name: '', cigsPerDay: 20, packPrice: 8.5, packSize: 20, quitAt: null,
      gentle: false, hideWeight: false, diabetes: false, sugarLow: 100, sugarHigh: 250, place: 'home', look: 'koralle', cheered: '', role: 'quit', onboarded: false,
    },
    events: [],
    diary: [], // { id, t, text, mood, own }, siehe diary.js
    digest: { on: false, days: [0], list: [] }, // Zusammenfassungen, days: 0 = Sonntag
    ai: null, // { code, lines, week } oder null, siehe ki.js
    team: null, // { token, code, joined, data } oder null, siehe team.js
    rewards: [
      { id: 'r1', title: 'Kaffee und Kuchen gehen', cost: 150 },
      { id: 'r2', title: 'Massage, 20 Minuten', cost: 300 },
      { id: 'r3', title: 'Filmabend, du suchst aus', cost: 600 },
      { id: 'r4', title: 'Schick essen gehen', cost: 2000 },
    ],
  };
}

// Grenzen für Sport bei Diabetes in mg/dl. Unter 70 beginnt die Unterzuckerung.
export const validLimits = (low, high) => low >= 70 && low <= 180 && high > low && high <= 350;

// Darf gerade Sport gemacht werden? Dieselbe Regel steht in android/core/Sugar.kt.
// Älter als 10 Minuten gilt als unbekannt, ab 1 mg/dl pro Minute abwärts als fallend.
export const SUGAR_MAX_AGE = 10 * 60000;
export function sugarGate(g, { sugarLow, sugarHigh }, now) {
  if (!g || !Number.isFinite(g.mgdl) || g.mgdl <= 0 || !Number.isFinite(g.time)) return 'unknown';
  if (now - g.time > SUGAR_MAX_AGE || g.time - now > 60000) return 'unknown';
  if (g.mgdl < sugarLow) return 'low';
  if (g.mgdl > sugarHigh) return 'high';
  if (!Number.isFinite(g.rate)) return 'unknown';
  return g.rate <= -1 ? 'low' : 'ok';
}
export function sugarTrend(rate) {
  if (!Number.isFinite(rate)) return 'Trend unbekannt';
  if (rate <= -2) return 'fällt schnell';
  if (rate <= -1) return 'fällt';
  if (rate < 1) return 'stabil';
  return rate < 2 ? 'steigt' : 'steigt schnell';
}

// Übernimmt einen auf der Uhr besiegten Hieper. Doppelte Übertragungen zählen nur einmal.
export function addWatchResult(state, r) {
  const int = (x, lo, hi) => Math.min(hi, Math.max(lo, Math.round(Number(x) || 0)));
  if (!r || !r.id || !Number.isFinite(r.t) || state.events.some((e) => e.id === r.id)) return false;
  const rounds = int(r.rounds, 0, 3);
  state.events.push({ id: String(r.id), t: r.t, type: 'craving', won: true, before: int(r.before, 1, 5), after: int(r.after, 1, 5),
    trigger: '', rounds, squats: int(r.squats, 0, 500), challenges: [], points: cravingPoints(rounds) });
  state.events.sort((a, b) => a.t - b.t);
  return true;
}

// Prüft gespeicherte oder importierte Daten und ergänzt fehlende Felder.
// Farbwelten, die Farben selbst stehen in app.css.
export const LOOKS = { koralle: 'Koralle', polarlicht: 'Polarlicht', flamingo: 'Flamingo', lagune: 'Lagune', safran: 'Safran' };

export function normalize(raw) {
  if (!raw || typeof raw !== 'object' || raw.v !== 1 || !Array.isArray(raw.events) || !Array.isArray(raw.rewards)) return null;
  const base = newState();
  const s = { ...base.settings, ...raw.settings };
  for (const k of ['cigsPerDay', 'packPrice', 'packSize']) {
    s[k] = Number(s[k]);
    if (!(s[k] > 0)) s[k] = base.settings[k];
  }
  for (const k of ['sugarLow', 'sugarHigh']) s[k] = Number(s[k]);
  if (!validLimits(s.sugarLow, s.sugarHigh)) Object.assign(s, { sugarLow: 100, sugarHigh: 250 });
  s.quitAt = Number.isFinite(s.quitAt) ? s.quitAt : null;
  if (s.role !== 'support') s.role = 'quit'; // support: spielt nur mit und hört nicht selbst auf
  if (s.quitAt === null && s.role === 'quit') s.onboarded = false;
  s.name = String(s.name ?? '').slice(0, 40);
  if (!Object.hasOwn(LOOKS, s.look)) s.look = 'koralle';
  s.cheered = String(s.cheered ?? '').slice(0, 40);
  const num = (x) => (Number.isFinite(x) ? x : 0);
  const events = raw.events
    .filter((e) => e && Number.isFinite(e.t) && ['craving', 'smoke', 'weight', 'redeem', 'checkin', 'quest', 'chest', 'train', 'boss', 'game'].includes(e.type))
    .filter((e) => e.type !== 'weight' || Number.isFinite(e.kg))
    .map((e) => ({
      ...e,
      id: String(e.id ?? newId()),
      ...(e.type === 'craving' && { points: num(e.points), before: num(e.before), after: num(e.after), squats: num(e.squats) }),
      ...(e.type === 'train' && { points: Math.min(POINTS.round, Math.max(0, num(e.points))), rounds: num(e.rounds), squats: num(e.squats) }),
      ...(e.type === 'game' && { points: Math.min(POINTS.game, Math.max(0, num(e.points))) }),
      ...(e.type === 'boss' && { points: Math.min(POINTS.boss, Math.max(0, num(e.points))), week: String(e.week) }),
      ...(e.type === 'redeem' && { cost: num(e.cost), title: String(e.title ?? '') }),
      ...(e.type === 'chest' && { points: Math.min(40, Math.max(0, num(e.points))) }),
    }))
    .sort((a, b) => a.t - b.t);
  const rewards = raw.rewards
    .filter((r) => r && r.title && r.cost > 0)
    .map((r) => ({ id: String(r.id), title: String(r.title).slice(0, 60), cost: Math.round(Number(r.cost)) }));
  const t = raw.team, team = t && typeof t.token === 'string' && typeof t.code === 'string' ? { token: t.token, code: t.code, joined: num(t.joined), data: t.data && Array.isArray(t.data.members) ? t.data : null } : null;
  return { v: 1, settings: s, events, rewards, team, diary: raw.diary, digest: raw.digest, ai: raw.ai && typeof raw.ai === 'object' ? raw.ai : null }; // Rest prüfen ki.js und diary.js
}

let counter = 0;
export const newId = () => Date.now().toString(36) + (counter++).toString(36) + Math.random().toString(36).slice(2, 6);

export function dayKey(t) {
  const d = new Date(t);
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

function nextDay(t) {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
}

const of = (state, type) => state.events.filter((e) => e.type === type);

export const isPrep = (state, now) => now < state.settings.quitAt;

export function smokeFreeSince(state) {
  const smokes = of(state, 'smoke');
  return Math.max(state.settings.quitAt, smokes.length ? smokes[smokes.length - 1].t : 0);
}

// Volle Kalendertage seit dem Rauchstopp, an denen nicht geraucht wurde.
export function cleanDays(state, now) {
  if (state.settings.role === 'support') return 0;
  const smoked = new Set(of(state, 'smoke').map((e) => dayKey(e.t)));
  let n = 0;
  for (let t = state.settings.quitAt; nextDay(t) <= now; t = nextDay(t)) if (!smoked.has(dayKey(t))) n++;
  return n;
}

// Höchstens ein Wiegetag pro 7 Tage zählt. Belohnt wird das Draufsteigen, nie das Ergebnis.
export function paidWeighIns(state) {
  let last = -Infinity, n = 0;
  for (const e of of(state, 'weight')) if (e.t - last >= 6.5 * DAY) { n++; last = e.t; }
  return n;
}

export function points(state, now) {
  const chests = new Map(of(state, 'chest').map((e) => [dayKey(e.t), e.points || 0])); // eine Truhe pro Tag
  const bosses = new Map(of(state, 'boss').map((e) => [e.week, e.points || 0])); // ein Sieg pro Woche
  const games = new Map(); // je Tag nur begrenzt viele
  for (const e of of(state, 'game')) games.set(dayKey(e.t), Math.min(GAMES_A_DAY * POINTS.game, (games.get(dayKey(e.t)) ?? 0) + (e.points || 0)));
  const earned = [...games.values()].reduce((s, x) => s + x, 0) + [...of(state, 'craving'), ...of(state, 'train')].reduce((s, e) => s + (e.points || 0), 0) + [...chests.values()].reduce((s, x) => s + x, 0)
    + [...bosses.values()].reduce((s, x) => s + x, 0) + cleanDays(state, now) * POINTS.day + paidWeighIns(state) * POINTS.weighIn;
  const spent = of(state, 'redeem').reduce((s, e) => s + e.cost, 0);
  return { earned, balance: Math.max(0, earned - spent) };
}

export const cravingPoints = (rounds) => POINTS.craving + POINTS.round * Math.min(rounds, 3);

const LEVELS = ['Frischling', 'Dranbleiber', 'Hieperjäger', 'Rauchbrecher', 'Wolkenschubser', 'Lungenheld', 'Frischluftprofi', 'Unbeugsam', 'Legende'];
const need = (l) => 50 * l * (l + 1); // 100, 300, 600, 1000 ...

export function level(earned) {
  let l = 0;
  while (earned >= need(l + 1)) l++;
  return { n: l + 1, title: LEVELS[Math.min(l, LEVELS.length - 1)], from: need(l), to: need(l + 1), share: (earned - need(l)) / (need(l + 1) - need(l)) };
}

export function savings(state, now) {
  const { cigsPerDay, packPrice, packSize, quitAt } = state.settings;
  if (now < quitAt) return { cigs: 0, money: 0 };
  const smoked = of(state, 'smoke').filter((e) => e.t >= quitAt).length;
  const cigs = Math.max(0, ((now - quitAt) / DAY) * cigsPerDay - smoked);
  return { cigs: Math.floor(cigs), money: (cigs * packPrice) / packSize };
}

// Beim Kniebeugen bewegt man grob 70 % des Körpergewichts.
export function liftedKg(state) {
  const weights = of(state, 'weight');
  if (!weights.length) return null;
  let i = 0, sum = 0;
  for (const e of state.events.filter((x) => x.type === 'craving' || x.type === 'train')) {
    while (i + 1 < weights.length && weights[i + 1].t <= e.t) i++;
    sum += (e.squats || 0) * weights[i].kg * 0.7;
  }
  return sum;
}

const LIFTS = [[0, 'ein Anfang'], [500, 'ein Klavier'], [1200, 'ein Kleinwagen'], [5000, 'ein Elefant'], [12000, 'ein Linienbus'], [40000, 'ein voller Sattelzug'], [80000, 'eine Lokomotive']];
export function liftStage(kg) {
  let i = 0;
  while (i + 1 < LIFTS.length && kg >= LIFTS[i + 1][0]) i++;
  return { have: LIFTS[i][1], next: LIFTS[i + 1] ? { kg: LIFTS[i + 1][0], name: LIFTS[i + 1][1] } : null };
}

// Zeitmarken nach WHO, "Tobacco: Health benefits of smoking cessation".
export const BODY = [
  [20 / 1440, '20 Minuten', 'Puls und Blutdruck sinken.'],
  [0.5, '12 Stunden', 'Der Kohlenmonoxidwert im Blut ist wieder normal.'],
  [14, '2 Wochen', 'Ab jetzt bessern sich Kreislauf und Lungenfunktion, das zieht sich bis Woche 12.'],
  [30, '1 Monat', 'Husten und Kurzatmigkeit lassen in den nächsten Monaten nach.'],
  [365, '1 Jahr', 'Das Risiko für koronare Herzkrankheit ist etwa halb so hoch wie beim Weiterrauchen.'],
  [3652, '10 Jahre', 'Das Risiko, an Lungenkrebs zu sterben, ist etwa halb so hoch wie beim Weiterrauchen.'],
];

export function stats(state) {
  const c = of(state, 'craving');
  const won = c.filter((e) => e.won);
  const avg = (k) => (c.length ? c.reduce((s, e) => s + e[k], 0) / c.length : 0);
  const byTrigger = {};
  for (const e of c) if (e.trigger) byTrigger[e.trigger] = (byTrigger[e.trigger] || 0) + 1;
  return {
    total: c.length, won: won.length, before: avg('before'), after: avg('after'),
    triggers: Object.entries(byTrigger).sort((a, b) => b[1] - a[1]),
  };
}

export function lastDays(state, now, n = 14) {
  const out = [];
  const d = new Date(now);
  for (let i = n - 1; i >= 0; i--) {
    const t = new Date(d.getFullYear(), d.getMonth(), d.getDate() - i).getTime();
    out.push({ t, key: dayKey(t), won: 0, smoked: 0 });
  }
  const map = new Map(out.map((x) => [x.key, x]));
  for (const e of state.events) {
    const x = map.get(dayKey(e.t));
    if (!x) continue;
    if (e.type === 'craving' && e.won) x.won++;
    if (e.type === 'smoke') x.smoked++;
  }
  return out;
}

export function badges(state, now) {
  const s = stats(state);
  const days = isPrep(state, now) ? 0 : (now - smokeFreeSince(state)) / DAY;
  const best = Math.max(days, bestStreak(state));
  const cr = of(state, 'craving');
  const comeback = of(state, 'smoke').some((x) => cr.some((e) => e.won && e.t > x.t));
  return [
    ['Erster Sieg', 'Einen Hieper besiegt', s.won >= 1],
    ['Zehnerpack', '10 Hieper besiegt', s.won >= 10],
    ['Halbes Hundert', '50 Hieper besiegt', s.won >= 50],
    ['Hiepertod', '200 Hieper besiegt', s.won >= 200],
    ['Tag eins', '24 Stunden rauchfrei', best >= 1],
    ['Drei Tage', '3 Tage rauchfrei', best >= 3],
    ['Eine Woche', '7 Tage rauchfrei', best >= 7],
    ['Ein Monat', '30 Tage rauchfrei', best >= 30],
    ['Hundert', '100 Tage rauchfrei', best >= 100],
    ['Kaffee pur', '5 Kaffee-Hieper besiegt', cr.filter((e) => e.won && e.trigger === 'Kaffee').length >= 5],
    ['Aufgestanden', 'Nach einer Zigarette weitergemacht', comeback],
    ['Drei Runden', 'Einen Hieper über 3 Runden besiegt', cr.some((e) => e.won && e.rounds >= 3)],
  ].map(([title, text, done]) => ({ title, text, done }));
}

export function bestStreak(state) {
  let start = state.settings.quitAt, best = 0;
  for (const e of of(state, 'smoke')) if (e.t > start) { best = Math.max(best, (e.t - start) / DAY); start = e.t; }
  return best;
}
