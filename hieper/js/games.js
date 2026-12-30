// Verbindung zwischen App und Spielen. Ohne DOM.
//
// Die Spiele laufen auf einer eigenen Seite (spiele.html). Gespielte Runden legen sie in PLAYED ab,
// die App holt sie ab und macht daraus Punkte. Ein laufender Hieper wartet solange in FIGHT.
import { POINTS, GAMES_A_DAY, dayKey } from './core.js';

export const PLAYED = 'hieper.played', FIGHT = 'hieper.fight', RECORDS = 'hieper.games', PAGE = 'spiele.html';
const HOLD = 2 * 36e5; // so lange wartet ein Hieper

const parse = (text) => { try { return JSON.parse(text); } catch { return null; } };
const list = (text) => { const x = parse(text); return Array.isArray(x) ? x.filter((p) => p && typeof p.id === 'string' && Number.isFinite(p.t)) : []; };

/** Runden, die heute noch Punkte bringen. played sind Runden, die die App noch nicht abgeholt hat. */
export function left(events, now, played = '') {
  const ids = new Set([...events.filter((e) => e.type === 'game'), ...list(played)].filter((e) => dayKey(e.t) === dayKey(now)).map((e) => e.id));
  return Math.max(0, GAMES_A_DAY - ids.size);
}
/** Trägt abgeholte Runden ein. Liefert die neuen Punkte. */
export function collect(state, played, now) {
  let sum = 0;
  for (const p of list(played)) {
    if (p.t > now || state.events.some((e) => e.id === p.id) || !left(state.events, p.t)) continue;
    state.events.push({ id: p.id, t: p.t, type: 'game', game: p.game === 'flight' ? 'flight' : 'puzzle', points: POINTS.game }); sum += POINTS.game;
  }
  state.events.sort((a, b) => a.t - b.t);
  return sum;
}
export const pack = (fight, now) => JSON.stringify({ t: now, fight: { ...fight, asking: false, motion: false } });
/** Der wartende Hieper. Nach einer Runde geht es mit der Frage nach der Stärke weiter. */
export function unpack(text, now, played) {
  const x = parse(text), f = x?.fight;
  if (!f || !(now - x.t < HOLD) || !f.c || !Array.isArray(f.used)) return null;
  return { ...f, step: played ? 'after' : f.step };
}
