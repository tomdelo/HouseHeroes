// Coach, tägliche Sprüche und Wochenrückblick über die eigene Netlify-Seite. Ohne DOM.
//
// Mit gehen nur die Felder aus collect() und der selbst geschriebene Text. Name, Gewicht, Zuckerwerte und
// gerauchte Zigaretten bleiben auf dem Gerät. Den Schlüssel für OpenAI kennt nur der Server.
import { CHALLENGES } from './challenges.js';
import { DAY, dayKey, level, points } from './core.js';
import { streak } from './streak.js';
import { SITE } from './team.js';

const AREA = Object.fromEntries(CHALLENGES.map((c) => [c.id, c.area]));
const time = (t) => { const h = new Date(t).getHours(); return h < 5 || h >= 22 ? 'nachts' : h < 11 ? 'morgens' : h < 14 ? 'mittags' : h < 18 ? 'nachmittags' : 'abends'; };
const count = (list) => list.reduce((o, k) => { if (k) o[k] = (o[k] || 0) + 1; return o; }, {});
export const recent = (state, now) => state.events.filter((e) => e.type === 'craving' && e.t > now - 7 * DAY && e.t <= now);

/** Die Spieldaten der letzten sieben Tage, mehr verlässt das Gerät nicht. */
export function collect(state, now) {
  const c = recent(state, now), won = c.filter((e) => e.won), avg = (k) => (c.length ? Math.round(c.reduce((s, e) => s + e[k], 0) / c.length) : 0);
  return {
    hour: new Date(now).getHours(), streak: streak(state, now).n, level: level(points(state, now).earned).n,
    total: c.length, won: won.length, today: won.filter((e) => dayKey(e.t) === dayKey(now)).length, before: avg('before'), after: avg('after'),
    triggers: count(c.map((e) => e.trigger)), times: count(c.map((e) => time(e.t))), areas: count(c.flatMap((e) => e.challenges || []).map((id) => AREA[id])),
  };
}

// Bei diesen Themen antwortet die App selbst, sofort und auch ohne Netz. Der Text geht dann nicht ins Internet.
const CRISIS = /umbring|suizid|selbstmord|nicht mehr leben|will sterben|sterben will|leben nehmen|etwas antun|was antun|\britzen\b|geritzt|selbst verletz/i;
const HEALTH = /zucker|insulin|libre|sensor|katheter|pumpe|keton|mg ?\/ ?dl|\bhypo|bolus|basal|zittr|zitter|schwindel|schwindlig|schwindelig|benommen|kaltschwei|diabet/i;
// Kann bei Diabetes eine Unterzuckerung sein. Ohne Diabetes darf der Coach darauf antworten.
const LOW = /süß|suess|traubenzucker|heißhunger|komisch|schwummrig|schummrig|wackelig|wacklig|\bflau|kreislauf|umkipp|ohnmacht|schwitz|herzras|herzklopf|verschwommen|verwirrt|kribbel|mir ist (so |ganz |total |echt )?(schwach|schlecht|übel)|(fühle?|fühl) mich (so |ganz |total |echt )?(schwach|schlapp|schlecht|unwohl)/i;
export function guard(text, diabetes) {
  if (CRISIS.test(text)) return { text: 'Das klingt richtig schwer, und du musst da nicht allein durch. Bitte ruf jetzt jemanden an: Telefonseelsorge 0800 1110111, kostenlos und rund um die Uhr. Bist du in Gefahr, ruf die 112.', action: 'crisis' };
  if (HEALTH.test(text) || (diabetes && LOW.test(text))) return { text: diabetes ? 'Da geht dein Zucker vor. Schau jetzt auf den Sensor oder miss am Finger nach und mach es so, wie du es mit deinem Diabetesteam besprochen hast. Wirst du benommen oder verwirrt, hol sofort jemanden dazu oder ruf die 112.' : 'Bei Körper und Gesundheit kann ich dir nicht helfen, das gehört in die Arztpraxis. Fühlst du dich jetzt richtig schlecht, hol jemanden dazu. Im Notfall 112.', action: 'none' };
  return null;
}

/** Stärke 5: erst herausfinden, was los ist. Die Antworten hier gelten ohne KI, need lenkt die Auswahl der Übung. */
export const TALK = [
  ['stress', 'Der Stress', 'Dann muss Druck raus. Einmal kurz alles geben, danach ist im Kopf wieder mehr Platz.', 'power', 'Stress'],
  ['body', 'Unruhe im Körper', 'Das ist oft der Entzug, und der lässt meist nach ein paar Minuten nach. Wir bringen dich jetzt Atemzug für Atemzug runter.', 'calm'],
  ['hands', 'Leere Hände', 'Dann geben wir den Händen was zu tun. Nimm dir danach einen Stift oder ein Glas Wasser.', 'hands'],
  ['people', 'Alle rauchen hier', 'Geh erst mal ein paar Meter weg, nur für fünf Minuten. Du musst niemandem etwas erklären.', 'distract', 'Gesellschaft'],
  ['mood', 'Traurig oder wütend', 'Das darf da sein. Die Zigarette macht es nicht weg, sie schiebt es nur auf. Ruf gern jemanden an, der dir guttut.', 'calm'],
  ['unsure', 'Weiß ich nicht', 'Musst du auch nicht. Wir bringen einfach die nächsten fünf Minuten zusammen rum.', 'distract'],
];
export const NEEDS = { power: ['heart', 'legs'], calm: ['rest'], hands: ['arms'], distract: null };

export const prettyCode = (x) => String(x).toUpperCase().replace(/[^A-Z0-9]/g, '');
const TEXT = {
  code: 'Der Code stimmt nicht. Schau nochmal genau hin.', off: 'Der Coach ist noch nicht fertig eingerichtet.', key: 'Der Schlüssel für OpenAI stimmt nicht.',
  limit: 'Für heute ist Schluss mit Reden. Morgen bin ich wieder da.', quota: 'Das Guthaben bei OpenAI ist leer.', refused: 'Dazu kann ich nichts sagen. Erzähl mir lieber, wie es dir gerade geht.',
};
export async function ask(op, code, args = {}) {
  let res, body;
  try {
    res = await fetch(`${SITE}/api/ki`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op, code, ...args }), signal: AbortSignal.timeout(30000) });
    body = await res.json();
  } catch { throw Object.assign(new Error('Gerade keine Verbindung. Der Knopf "Ich hab Hieper!" geht immer.'), { code: 'offline' }); }
  if (!res.ok) throw Object.assign(new Error(TEXT[body.error] ?? 'Das hat nicht geklappt. Versuch es gleich nochmal.'), { code: body.error });
  return body;
}

/** Prüft den gespeicherten Teil beim Laden. */
export function restore(x) {
  if (!x || typeof x.code !== 'string' || !x.code) return null;
  const texts = (o) => o && typeof o === 'object' && Object.values(o).every((v) => typeof v === 'string');
  const l = x.lines, w = x.week;
  return {
    code: x.code,
    lines: l && Number.isFinite(l.day) && Array.isArray(l.pet) && l.pet.every((s) => typeof s === 'string') && texts(l.win) && texts(l.done) ? l : null,
    week: w && Number.isFinite(w.t) && ['good', 'pattern', 'tip'].every((k) => typeof w[k] === 'string') ? w : null,
  };
}
