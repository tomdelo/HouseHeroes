import test from 'node:test';
import assert from 'node:assert/strict';
import { DAILY, bossHp, damageOf, handle, weekOf } from '../lib/team.mjs';

const DAY = 86400000, NOW = Date.parse('2026-12-23T12:00:00+01:00'); // Mittwoch
const memory = () => {
  const m = new Map();
  return { m, get: async (k) => (m.has(k) ? JSON.parse(m.get(k)) : null), delete: async (k) => { m.delete(k); }, list: async (p) => [...m.keys()].filter((k) => k.startsWith(p)),
    set: async (k, v, once) => { if (!once || !m.has(k)) m.set(k, JSON.stringify(v)); } };
};
const hits = (n, t, tag = 'a') => Array.from({ length: n }, (_, i) => ({ id: `${tag}-${t}-${i}`, t: t + i * 1000 }));
const fails = (p, code) => assert.rejects(p, (e) => e.message === code);
async function pair(now = NOW) {
  const s = memory(), a = await handle(s, { op: 'create', name: 'Eins' }, now), b = await handle(s, { op: 'join', code: a.code.toLowerCase(), name: 'Zwei' }, now);
  return { s, a, b };
}

test('Woche beginnt am Montag in deutscher Zeit, auch bei Zeitumstellung', () => {
  assert.equal(weekOf(NOW), '2026-12-21');
  assert.equal(weekOf(Date.parse('2026-12-20T23:59:00+01:00')), '2026-12-14');
  assert.equal(weekOf(Date.parse('2026-12-21T00:01:00+01:00')), '2026-12-21');
  assert.equal(weekOf(Date.parse('2026-03-29T23:59:00+02:00')), '2026-03-23');
});

test('Gründen, beitreten und gemeinsam Schaden machen', async () => {
  const { s, a, b } = await pair();
  assert.equal(b.hp, bossHp(2, 0)); assert.deepEqual(b.members.map((m) => [m.name, m.me]), [['Eins', false], ['Zwei', true]]);
  await handle(s, { op: 'sync', token: a.token, hits: hits(2, NOW) }, NOW + 9000);
  const v = await handle(s, { op: 'sync', token: b.token, hits: hits(3, NOW, 'b') }, NOW + 9000);
  assert.equal(v.damage, 50); assert.deepEqual(v.members.map((m) => m.damage), [20, 30]);
  assert.equal(JSON.stringify(v).includes('hash') || JSON.stringify(v).includes('hits'), false);
});

test('Doppelt gesendete Treffer zählen einmal, am Tag höchstens sechs', async () => {
  const { s, a } = await pair(), h = hits(9, NOW);
  await handle(s, { op: 'sync', token: a.token, hits: h }, NOW + 9000);
  const v = await handle(s, { op: 'sync', token: a.token, hits: h }, NOW + 9000);
  assert.equal(v.damage, DAILY * 10); assert.equal(v.today, 9);
  assert.equal(damageOf({ x: NOW }, '2026-12-14'), 0);
});

test('Unsinnige Treffer werden verworfen', async () => {
  const { s, a } = await pair();
  const v = await handle(s, { op: 'sync', token: a.token, hits: [{ id: 'z', t: NOW + DAY }, { id: 'alt', t: NOW - 9 * DAY }, { id: '../x', t: NOW }, { id: 'n', t: 'x' }, null, { id: '__proto__', t: NOW }] }, NOW);
  assert.ok(v.damage <= 10);
  assert.equal((await handle(s, { op: 'sync', token: a.token, hits: 'quatsch' }, NOW)).damage, v.damage);
});

test('Besiegt: einmal gewertet, Preis bleibt, nächster Boss ist stärker', async () => {
  const { s, a, b } = await pair(Date.parse('2026-12-21T08:00:00+01:00'));
  await handle(s, { op: 'prize', token: b.token, text: ' Kino ' }, NOW);
  const late = Date.parse('2026-12-27T20:00:00+01:00');
  for (let d = 0; d < 3; d++) for (const x of [a, b]) await handle(s, { op: 'sync', token: x.token, hits: hits(6, NOW + d * DAY, 'd') }, NOW + d * DAY + 9000);
  const v = await handle(s, { op: 'sync', token: a.token }, late);
  assert.equal(v.damage, 360); assert.equal(v.won, true); assert.deepEqual(v.wins, [{ week: '2026-12-21', prize: 'Kino' }]);
  await handle(s, { op: 'prize', token: a.token, text: 'Essen' }, late);
  const next = await handle(s, { op: 'sync', token: b.token }, late + DAY);
  assert.equal(next.won, false); assert.equal(next.damage, 0); assert.equal(next.hp, bossHp(2, 1)); assert.equal(next.wins[0].prize, 'Kino'); assert.equal(next.total, 1);
});

test('Sonntagstreffer dürfen am Montag ankommen', async () => {
  const { s, a, b } = await pair(Date.parse('2026-12-21T08:00:00+01:00')), all = [2, 3, 4].flatMap((d) => hits(6, NOW + (d - 1) * DAY, 'd'));
  await handle(s, { op: 'sync', token: a.token, hits: all }, NOW + 5 * DAY);
  const v = await handle(s, { op: 'sync', token: b.token, hits: all }, NOW + 5 * DAY);
  assert.equal(v.week, '2026-12-28'); assert.deepEqual(v.wins.map((w) => w.week), ['2026-12-21']);
});

test('Fremde kommen nicht hinein, Schlüssel liegen nur als Prüfsumme da', async () => {
  const { s, a } = await pair(), [code, id, secret] = a.token.split('.');
  await fails(handle(s, { op: 'sync', token: `${code}.${id}.falsch` }, NOW), 'token');
  await fails(handle(s, { op: 'sync', token: `${code}.../..` }, NOW), 'token');
  await fails(handle(s, { op: 'sync' }, NOW), 'token');
  await fails(handle(s, { op: 'join', code: 'ZZZZZZZZ', name: 'X' }, NOW), 'code');
  await fails(handle(s, { op: 'join', code: '../m', name: 'X' }, NOW), 'code');
  await fails(handle(s, { op: 'join', code, name: ' ' }, NOW), 'name');
  await fails(handle(s, { op: 'constructor' }, NOW), 'op');
  assert.ok(![...s.m.values()].some((v) => v.includes(secret)));
});

test('Höchstens vier, gleicher Name übernimmt den alten Platz', async () => {
  const { s, a, b } = await pair();
  await handle(s, { op: 'sync', token: b.token, hits: hits(2, NOW) }, NOW + 9000);
  const back = await handle(s, { op: 'join', code: a.code, name: 'zwei' }, NOW + 9000);
  assert.equal(back.members.length, 2); assert.equal(back.members[1].damage, 20);
  await fails(handle(s, { op: 'sync', token: b.token }, NOW), 'token');
  for (const n of ['Drei', 'Vier']) await handle(s, { op: 'join', code: a.code, name: n }, NOW);
  await fails(handle(s, { op: 'join', code: a.code, name: 'Fünf' }, NOW), 'full');
});

test('Wer geht, dessen Daten sind weg. Der Letzte löscht das Team', async () => {
  const { s, a, b } = await pair();
  await handle(s, { op: 'prize', token: a.token, text: 'Kino' }, NOW);
  await handle(s, { op: 'leave', token: b.token }, NOW);
  assert.equal((await handle(s, { op: 'sync', token: a.token }, NOW)).members.length, 1);
  await handle(s, { op: 'leave', token: a.token }, NOW);
  assert.equal(s.m.size, 0);
});
