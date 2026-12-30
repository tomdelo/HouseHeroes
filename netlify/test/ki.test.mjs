import test from 'node:test';
import assert from 'node:assert/strict';
import { DAILY, MODEL, facts, handle, tidy } from '../lib/ki.mjs';

const NOW = Date.parse('2026-12-30T12:00:00+01:00'), CODE = 'ABCD2345';
const memory = () => { const m = new Map(); return { get: async (k) => m.get(k) ?? null, set: async (k, v) => { m.set(k, v); } }; };
const reply = (json, status = 200) => ({ ok: status < 400, status, json: async () => json });
const says = (x) => reply({ status: 'completed', output: [{ type: 'reasoning' }, { type: 'message', content: [{ type: 'output_text', text: typeof x === 'string' ? x : JSON.stringify(x) }] }] });
function setup(answer, env = {}) {
  const sent = [], store = memory();
  const call = async (url, o) => { sent.push({ url, ...o, body: JSON.parse(o.body) }); return typeof answer === 'function' ? answer() : answer; };
  return { sent, store, run: (body, now = NOW) => handle({ env: { key: 'geheim', code: 'abcd-2345', ...env }, store, call }, { code: CODE, ...body }, now) };
}
const fails = (p, code) => assert.rejects(p, (e) => e.message === code);
const hello = { op: 'chat', messages: [{ me: true, text: 'Hallo' }] };

test('Ohne richtigen Code oder Schlüssel geht nichts nach außen', async () => {
  const x = setup(says({ text: 'x', action: 'none' }));
  await fails(x.run({ ...hello, code: 'FALSCH22' }), 'code'); await fails(x.run({ ...hello, code: undefined }), 'code');
  assert.deepEqual(await x.run({ op: 'check', code: 'abcd 2345' }), { ok: true });
  await fails(x.run({ op: 'constructor' }), 'op'); assert.equal(x.sent.length, 0);
  await fails(setup(null, { key: '' }).run(hello), 'off');
  for (const code of ['', undefined, 'kurz']) await fails(setup(null, { code }).run({ ...hello, code }), 'off');
});

test('Chat: Anfrage wird nicht gespeichert und enthält nur erlaubte Daten', async () => {
  const x = setup(says({ text: 'Halt durch — du schaffst das.', action: 'fight' }));
  const r = await x.run({ ...hello, name: 'Mia', data: { streak: 4, won: 2, total: 3, triggers: { Stress: 2, 'Böser Text': 9 }, name: 'Mia', kg: 65, sugar: 180, smoked: 3 } });
  assert.deepEqual(r, { text: 'Halt durch, du schaffst das.', action: 'fight' });
  const { url, headers, body } = x.sent[0], all = JSON.stringify(body);
  assert.equal(url, 'https://api.openai.com/v1/responses'); assert.equal(headers.authorization, 'Bearer geheim');
  assert.equal(body.store, false); assert.equal(body.model, MODEL); assert.equal(body.text.format.strict, true);
  assert.ok(all.includes('Stress 2 Mal') && all.includes('Serie: 4'));
  for (const no of ['Mia', '65', '180', 'Böser', 'geheim', CODE]) assert.equal(all.includes(no), false, no);
});

test('Verlauf: höchstens zehn Nachrichten, die letzte von der Person', async () => {
  const x = setup(says({ text: 'ok', action: 'none' }));
  await x.run({ op: 'chat', messages: Array.from({ length: 31 }, (_, i) => ({ me: i % 2 === 0, text: 'x'.repeat(900) })) });
  assert.equal(x.sent[0].body.input.length, 10); assert.equal(x.sent[0].body.input[0].content.length, 500); assert.equal(x.sent[0].body.input[9].role, 'user');
  for (const messages of [[], 'x', [{ me: true, text: '  ' }], [{ me: true, text: 'a' }, { text: 'b' }], [null]]) await fails(x.run({ op: 'chat', messages }), 'text');
  assert.equal(x.sent.length, 1);
});

test('Tageslimit gilt für alles zusammen und beginnt am nächsten Tag neu', async () => {
  const x = setup(() => says({ text: 'ok', action: 'none' }));
  for (let i = 0; i < DAILY; i++) await x.run(hello);
  await fails(x.run(hello), 'limit'); assert.equal(x.sent.length, DAILY);
  await x.run(hello, NOW + 86400000);
});

test('Fehler von OpenAI werden verständlich weitergegeben', async () => {
  await fails(setup(reply({ error: { code: 'invalid_api_key' } }, 401)).run(hello), 'key');
  await fails(setup(reply({ error: { code: 'insufficient_quota' } }, 429)).run(hello), 'quota');
  await fails(setup(reply({ error: {} }, 500)).run(hello), 'ai');
  await fails(setup(says('{"text":"abgeschn')).run(hello), 'ai');
  await fails(setup(says({ text: ' ', action: 'none' })).run(hello), 'ai');
  await fails(setup(reply({ output: [{ type: 'message', content: [{ type: 'refusal', refusal: 'no' }] }] })).run(hello), 'refused');
  await fails(setup(() => { throw new TypeError('fetch failed'); }).run(hello), 'ai');
});

test('Sprüche und Rückblick haben immer alle Felder in passender Länge', async () => {
  const x = setup(() => { const s = x.sent[0].body.text.format.schema, fill = (y) => (y.type === 'object' ? Object.fromEntries(Object.entries(y.properties).map(([k, v]) => [k, fill(v)])) : y.type === 'array' ? Array(20).fill('Sehr langer Spruch ohne Ende und ohne Punkt und ohne Komma') : 'Lang. '.repeat(90)); return says(fill(s)); });
  const l = await x.run({ op: 'lines' });
  assert.equal(l.pet.length, 12); assert.ok(l.pet.every((t) => t.length <= 66)); assert.ok(l.win.Stress.length <= 95 && l.done.rest.length <= 70);
  x.sent.length = 0;
  const w = await x.run({ op: 'week' }); assert.ok(['good', 'pattern', 'tip'].every((k) => w[k] && w[k].length <= 220));
  assert.equal(tidy('**Ja** – gut', 50), 'Ja, gut'); assert.ok(facts(null).includes('keine Angabe'));
});

test('Tagebuch: Einträge kommen mit Wochentag und Stimmung an, Unsinn nicht', async () => {
  const x = setup(says({ title: 'Woche — gut', text: 'Du warst spazieren.', line: 'Ich werde kleiner.' }));
  const r = await x.run({ op: 'diary', entries: [{ day: 1, mood: 4, text: 'Spaziergang' }, { day: 9, text: 'x' }, { day: 2, mood: 99, text: 'Arbeit', name: 'Mia' }, null] });
  assert.equal(r.title, 'Woche, gut'); assert.equal(x.sent[0].body.input[0].content, 'Montag, Stimmung gut:\nSpaziergang\n\nDienstag:\nArbeit');
  await fails(x.run({ op: 'diary', entries: [] }), 'text'); await fails(x.run({ op: 'diary' }), 'text'); assert.equal(x.sent.length, 1);
});

test('Gespräch bei Stärke 5 kennt Stärke und Auslöser, aber keine fremden Werte', async () => {
  const x = setup(says({ text: 'Was genau stresst dich?', need: 'power', action: 'none' }));
  assert.equal((await x.run({ op: 'talk', messages: [{ text: 'Was ist los?' }, { me: true, text: 'Stress' }], data: { now: 5, trigger: 'Stress' } })).need, 'power');
  assert.ok(x.sent[0].body.instructions.includes('Stärke 5 von 5, Auslöser Stress'));
  assert.ok(x.sent[0].body.instructions.includes('endet mit dem Fragezeichen'));
  await x.run({ op: 'talk', messages: [1, 2, 3].map((n) => ({ me: true, text: `Antwort ${n}` })) }); assert.ok(x.sent[1].body.instructions.includes('Frag nicht weiter'));
  assert.equal(facts({ now: 5, trigger: 'Böse' }).includes('Böse'), false);
});
