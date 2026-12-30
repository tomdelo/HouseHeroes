import test from 'node:test';
import assert from 'node:assert/strict';
import { newState, normalize } from '../js/core.js';
import { collect, guard, restore } from '../js/ki.js';
import { facts } from '../../netlify/lib/ki.mjs';

const NOW = new Date(2026, 11, 30, 20).getTime();

test('Nur Spieldaten verlassen das Gerät', () => {
  const s = newState();
  Object.assign(s.settings, { name: 'Mia', diabetes: true, quitAt: NOW - 864e5 });
  s.events.push({ id: 'a', type: 'weight', kg: 65, t: NOW - 5 }, { id: 'b', type: 'smoke', trigger: 'Alkohol', t: NOW - 4 }, { id: 'x', type: 'craving', won: true, before: 4, after: 2, trigger: 'Stress', challenges: ['squat'], points: 20, t: NOW - 3 },
    { id: 'alt', type: 'craving', won: true, before: 5, after: 5, trigger: 'Kaffee', points: 0, t: NOW - 8 * 864e5 });
  const d = collect(s, NOW), all = JSON.stringify(d);
  assert.deepEqual([d.total, d.won, d.today, d.before, d.after], [1, 1, 1, 4, 2]);
  assert.deepEqual([d.triggers, d.times, d.areas], [{ Stress: 1 }, { abends: 1 }, { legs: 1 }]);
  for (const no of ['Mia', '65', 'Alkohol', 'diabetes', 'Kaffee', 'smoke']) assert.equal(all.includes(no), false, no);
  assert.ok(facts(d).includes('Stress 1 Mal') && facts(d).includes('abends 1 Mal') && facts(d).includes('Beine 1 Mal'));
});

test('Notlagen und Zucker beantwortet die App selbst', () => {
  assert.equal(guard('Ich will nicht mehr leben', false).action, 'crisis');
  for (const t of ['mein Zucker ist bei 60', 'Ich zittere so', 'wie viel Insulin?', 'bin ganz benommen', '55 mg/dl']) assert.match(guard(t, true).text, /Sensor/, t);
  for (const t of ['Mir ist komisch, ich brauche was Süßes', 'mir ist ganz schwach', 'Ich fühl mich schlapp', 'hab voll Herzrasen']) { assert.match(guard(t, true).text, /Sensor/, t); assert.equal(guard(t, false), null, t); }
  assert.match(guard('mir ist schwindelig', false).text, /Arztpraxis/);
  for (const t of ['Ich will jetzt rauchen', 'Der Tag war stressig', 'Wir waren Pizza essen', 'Wasser spritzen macht Spaß']) assert.equal(guard(t, true), null, t);
});

test('Gespeicherter Coach übersteht Laden, kaputte Teile fallen weg', () => {
  const s = newState(); s.ai = { code: 'ABCD2345', lines: { day: 20261230, pet: ['Na?'], win: { Stress: 'Gut' }, done: {} }, week: { t: 1, good: 'a', pattern: 'b', tip: 'c' } };
  assert.deepEqual(restore(normalize(JSON.parse(JSON.stringify(s))).ai), s.ai);
  assert.deepEqual(restore({ code: 'X', lines: { day: 1, pet: [{}] }, week: { t: 1 } }), { code: 'X', lines: null, week: null });
  for (const x of [null, {}, { code: 5 }, 'x']) assert.equal(restore(x), null);
});
