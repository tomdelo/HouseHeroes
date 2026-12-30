// Tagebuch: ein Eintrag pro Tag und die Zusammenfassungen von Hieper. Ohne DOM.
//
// Einträge bleiben auf dem Gerät. Nur wenn state.digest.on gesetzt ist, gehen die nicht gesperrten
// Einträge seit der letzten Zusammenfassung über den eigenen Server an OpenAI.
import { DAY, dayKey } from './core.js';
import { guard } from './ki.js';

export const MOODS = [['ouch', 'Mies'], ['dizzy', 'Schwer'], ['yawn', 'Geht so'], ['happy', 'Gut'], ['love', 'Super']]; // Stimmung 1 bis 5
export const WEEK = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
export const MAX = 1200, HOUR = 18; // Zeichen pro Eintrag, ab dieser Uhrzeit wird zusammengefasst
const KEEP = 20, SEND = 14;

export const entryOf = (state, now) => state.diary.find((e) => dayKey(e.t) === dayKey(now));

/** Speichert den Eintrag von heute oder ändert einen alten. Leerer Text löscht nichts, sondern wird abgelehnt. */
export function write(state, { id, text, mood, own }, now, newId) {
  text = String(text).trim().slice(0, MAX);
  if (!text) return null;
  const old = id ? state.diary.find((e) => e.id === id) : entryOf(state, now), e = old ?? { id: newId(), t: now };
  Object.assign(e, { text, mood: Math.min(5, Math.max(0, Math.round(Number(mood)) || 0)), own: !!own });
  if (!old) { state.diary.push(e); state.diary.sort((a, b) => a.t - b.t); }
  return e;
}

/** Was Hieper lesen darf: nichts Gesperrtes und nichts über Gesundheit oder Notlagen. */
export const readable = (e) => !e.own && !guard(e.text, false);
const last = (state) => state.digest.list.at(-1)?.t ?? 0;
export const fresh = (state, now) => state.diary.filter((e) => e.t > Math.max(last(state), now - 31 * DAY) && e.t <= now && readable(e)).slice(-SEND);

/** Der letzte Zeitpunkt, an dem eine Zusammenfassung dran war. */
function dueAt(days, now) {
  for (let i = 0; i < 8; i++) {
    const n = new Date(now), d = new Date(n.getFullYear(), n.getMonth(), n.getDate() - i, HOUR);
    if (d.getTime() <= now && days.includes(d.getDay())) return d.getTime();
  }
  return 0;
}
export function due(state, now) {
  const { on, days } = state.digest, at = on ? dueAt(days, now) : 0;
  if (!at || last(state) >= at) return false;
  if (dayKey(now) === dayKey(at) && !entryOf(state, now)) return false; // am selben Abend erst den Eintrag von heute abwarten
  return fresh(state, now).filter((e) => dayKey(e.t) <= dayKey(at)).length >= (days.length > 3 ? 1 : 2);
}
export const parcel = (entries) => entries.map((e) => ({ day: new Date(e.t).getDay(), mood: e.mood, text: e.text }));
export function keep(state, digest, entries, now) {
  state.digest.list.push({ t: now, from: entries[0].t, to: entries.at(-1).t, title: digest.title, text: digest.text, line: digest.line, seen: false });
  state.digest.list = state.digest.list.slice(-KEEP);
}

/** Prüft gespeicherte Daten beim Laden. */
export function restore(state) {
  const str = (x) => typeof x === 'string', d = state.digest && typeof state.digest === 'object' ? state.digest : {};
  state.diary = (Array.isArray(state.diary) ? state.diary : []).filter((e) => e && Number.isFinite(e.t) && str(e.text) && e.text)
    .map((e) => ({ id: String(e.id).replace(/[^\w-]/g, '_'), t: e.t, text: e.text.slice(0, MAX), mood: Math.min(5, Math.max(0, Math.round(e.mood) || 0)), own: !!e.own })).sort((a, b) => a.t - b.t);
  const days = (Array.isArray(d.days) ? d.days : []).filter((x) => Number.isInteger(x) && x >= 0 && x < 7);
  state.digest = { on: d.on === true, days: days.length ? [...new Set(days)] : [0],
    list: (Array.isArray(d.list) ? d.list : []).filter((x) => x && [x.t, x.from, x.to].every(Number.isFinite) && str(x.title) && str(x.text) && str(x.line)).slice(-KEEP) };
  return state;
}
