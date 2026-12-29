// Zusammen spielen: was ans Team geht und was zurückkommt. Ohne DOM.
//
// Geteilt werden nur der Name, die Kennung und Uhrzeit jedes Treffers und die gemeinsame Belohnung.
// Ein Treffer ist eine geschaffte Runde, egal ob gegen einen Hieper oder im Training.
import { DAY, dayKey } from './core.js';

// Die Webseite nimmt ihre eigene Adresse, die Android-App bekommt sie beim Bauen mit (hieper.site in local.properties).
export const SITE = globalThis.HieperNative?.site?.() || globalThis.location?.origin || 'http://localhost:8080';
export const DAMAGE = 10, DAILY = 6, WIN_POINTS = 50; // DAMAGE und DAILY wie in netlify/lib/team.mjs

const BOSSES = ['Qualmbert', 'Baron Asche', 'Die Dunstwalze', 'Rußputin', 'Käpt\'n Kippe', 'Lady Nebula', 'Graf Glimm', 'Stinkus Maximus'];
/** Jede Woche ein anderer Boss mit eigener Farbe, auf allen Handys derselbe. */
export function boss(week) {
  const n = Math.floor(Date.parse(week) / (7 * DAY));
  return { name: BOSSES[n % BOSSES.length], hue: [-70, 150, -35, 80, -110, 40, 110, 190][n % 8] };
}

const rounds = (e) => (e.type === 'craving' || e.type === 'train' ? Math.min(3, e.rounds || 0) : 0);
/** Alle Treffer der letzten acht Tage. Sie gehen jedes Mal komplett mit, doppelte erkennt der Server. */
export function hits(state, now) {
  return state.events.filter((e) => rounds(e) && e.t > now - 8 * DAY && e.t >= (state.team?.joined ?? 0))
    .flatMap((e) => Array.from({ length: rounds(e) }, (_, i) => ({ id: `${e.id}-${i}`.replace(/[^\w-]/g, '_').slice(-60), t: e.t })));
}
export const hitsLeft = (state, now) => Math.max(0, DAILY - hits(state, now).filter((h) => dayKey(h.t) === dayKey(now)).length);

/** Trägt neue Siege ein: Punkte einmal je Woche und die gemeinsame Belohnung als Gutschein. */
export function takeWins(state, data, now, newId) {
  const fresh = data.wins.filter((w) => !state.events.some((e) => e.type === 'boss' && e.week === w.week));
  for (const w of fresh) {
    state.events.push({ id: newId(), t: now, type: 'boss', week: w.week, points: WIN_POINTS });
    if (w.prize && state.settings.role !== 'support') state.events.push({ id: newId(), t: now, type: 'redeem', rewardId: 'team', title: w.prize, cost: 0, used: false });
  }
  return fresh;
}

export const prettyCode = (c) => `${c.slice(0, 4)} ${c.slice(4)}`;
export const inviteLink = (code) => `${SITE}/#team=${code}`;
export const codeFrom = (hash) => /^#team=([\w-]{8,9})$/.exec(hash)?.[1] ?? '';

const TEXT = {
  code: 'Diesen Code gibt es nicht. Schau nochmal genau hin.', name: 'Bitte gib einen Namen ein.', full: 'In diesem Team sind schon vier Leute.',
  token: 'Dieses Handy gehört nicht mehr zum Team. Tritt mit dem Code neu bei.',
};
export async function ask(op, args = {}) {
  let res, body;
  try {
    res = await fetch(`${SITE}/api/team`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op, ...args }), signal: AbortSignal.timeout(12000) });
    body = await res.json();
  } catch { throw Object.assign(new Error('Gerade keine Verbindung. Deine Treffer gehen nicht verloren.'), { code: 'offline' }); }
  if (!res.ok) throw Object.assign(new Error(TEXT[body.error] ?? 'Das hat nicht geklappt. Versuch es gleich nochmal.'), { code: body.error });
  return body;
}
