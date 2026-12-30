// Dranbleib-Serie, Schutzschilde, Tagesaufgaben und Truhe. Ohne DOM.
//
// Die Serie belohnt das Dabeisein, nicht das Nichtrauchen: Auch wer eine Zigarette
// ehrlich einträgt, war dabei. Alles wird aus den Ereignissen berechnet.
import { DAY, dayKey } from './core.js';

const ACTIVE = ['checkin', 'quest', 'craving', 'train', 'smoke', 'weight', 'game'];
export const MAX_SHIELDS = 2;
export const SHIELD_EVERY = 5; // so viele Tage dabei ergeben einen neuen Schild
export const SERIES_CHEERS = [3, 7, 14, 30, 50, 100, 200, 365];
export const FREE_CHEERS = [1, 3, 7, 14, 30, 60, 100, 200, 365];

const shift = (t, days) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days).getTime(); };

// days: Tag -> 'on' (dabei), 'shield' (Schild hat geholfen) oder 'off' (verpasst).
// Ein heute noch offener Tag gilt nicht als verpasst.
export function streak(state, now) {
  const active = new Set(), days = new Map(), today = dayKey(now);
  let first = Infinity;
  for (const e of state.events) if (ACTIVE.includes(e.type) && e.t <= now) { active.add(dayKey(e.t)); first = Math.min(first, e.t); }
  let n = 0, best = 0, shields = 1;
  for (let t = shift(first, 0); t <= now; t = shift(t, 1)) {
    const key = dayKey(t);
    if (active.has(key)) {
      if (n === 0) shields = Math.max(shields, 1); // jede neue Serie startet mit einem Schild
      n++;
      if (n % SHIELD_EVERY === 0) shields = Math.min(MAX_SHIELDS, shields + 1);
      best = Math.max(best, n);
      days.set(key, 'on');
    } else if (key !== today) {
      if (n > 0 && shields > 0) { shields--; days.set(key, 'shield'); } else { n = 0; days.set(key, 'off'); }
    }
  }
  return { n, best, shields, today: active.has(today), days, saved: days.get(dayKey(shift(now, -1))) === 'shield', nextShield: SHIELD_EVERY - (n % SHIELD_EVERY) };
}

export function week(state, now) {
  const { days } = streak(state, now);
  return Array.from({ length: 7 }, (_, i) => { const t = shift(now, i - 6); return { t, status: days.get(dayKey(t)) ?? (i === 6 ? 'open' : 'none') }; });
}

// Alle Aufgaben gehen ohne Sport, ohne Essen und ohne Hieper. So passen sie auch bei
// Diabetes und niemand muss auf Rauchverlangen warten. Je Tag eine aus jeder Gruppe.
export const QUESTS = [
  [
    ['wasser', 'Trink ein großes Glas Wasser'],
    ['atmen', 'Atme eine Minute lang ruhig ein und aus', 'breath'],
    ['fenster', 'Stell dich fünf Minuten ans offene Fenster'],
    ['schultern', 'Lass zehnmal langsam die Schultern kreisen'],
    ['zaehne', 'Putz dir heute einmal extra die Zähne'],
    ['strecken', 'Streck dich einmal ganz lang'],
    ['handy', 'Leg das Handy heute zehn Minuten früher weg'],
  ],
  [
    ['feuerzeug', 'Räum ein Feuerzeug oder einen Aschenbecher aus dem Blickfeld'],
    ['kaffeeplatz', 'Trink Kaffee oder Tee heute an einem anderen Platz'],
    ['haende', 'Leg etwas bereit, das deine Hände beschäftigt'],
    ['pausenort', 'Such dir für deine Pause einen neuen Ort'],
    ['nein', 'Überleg dir einen Satz, mit dem du eine Zigarette ablehnst'],
    ['lueften', 'Lüfte einmal richtig durch'],
    ['waesche', 'Leg etwas in die Wäsche, das nach Rauch riecht'],
    ['plan', 'Überleg, was du beim nächsten Hieper als Erstes machst'],
  ],
  [
    ['stolz', 'Sag jemandem, worauf du heute stolz bist'],
    ['warum', 'Schreib dir auf, warum du aufhörst'],
    ['lied', 'Hör ein Lied, das dir gute Laune macht'],
    ['wunsch', 'Such dir aus, welche Belohnung du als Nächstes willst'],
    ['nachricht', 'Schick jemandem eine nette Nachricht'],
    ['schwer', 'Denk an etwas Schweres, das du schon geschafft hast'],
    ['zeit', 'Gönn dir zehn Minuten nur für dich'],
    ['foto', 'Mach ein Foto von etwas Schönem'],
    ['zukunft', 'Stell dir vor, wie du in einem Jahr ohne Zigaretten lebst'],
  ],
];

export function quests(state, now) {
  const d = new Date(now), n = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY), key = dayKey(now);
  const today = state.events.filter((e) => dayKey(e.t) === key);
  const list = QUESTS.map((group) => {
    const [id, text, demo] = group[n % group.length];
    return { id, text, demo, done: today.some((e) => e.type === 'quest' && e.q === id) };
  });
  const chest = today.find((e) => e.type === 'chest');
  return { list, done: list.filter((q) => q.done).length, ready: !chest && list.every((q) => q.done), chest };
}

const CHEST = [10, 15, 20, 25, 30, 40];
export const chestPoints = (random = Math.random) => CHEST[Math.floor(random() * CHEST.length)];

// Höchster erreichter Meilenstein der rauchfreien Zeit, 0 wenn noch keiner
export const freeCheer = (days) => FREE_CHEERS.filter((d) => d <= days).at(-1) ?? 0;
