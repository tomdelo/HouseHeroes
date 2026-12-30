import test from 'node:test';
import assert from 'node:assert/strict';
import { newState } from '../js/core.js';
import { ALL, next, personal, pool } from '../js/quotes.js';

const NOW = new Date(2026, 11, 30, 14).getTime(), DAY = 864e5;
const quit = (days) => { const s = newState(); s.settings.quitAt = NOW - days * DAY; return s; };
const texts = (s, now = NOW) => { const p = pool(s, now); return [...p.own, ...p.rest].map((x) => x.text); };

test('Viele Sprüche, alle verschieden, kurz und ohne Gedankenstrich', () => {
  const all = Object.values(ALL).flat();
  assert.ok(all.length >= 110, `${all.length}`); assert.equal(new Set(all).size, all.length);
  for (const [k, list] of Object.entries(ALL)) for (const t of list) assert.ok(t.length <= 64 && !/[–—]| - /.test(t), `${k}: ${t}`);
});

test('Passt zur Lage: vor dem Stopp, nach einem Ausrutscher, tagsüber und abends', () => {
  const prep = texts(quit(-3)), fresh = quit(10); fresh.events.push({ id: 'x', type: 'smoke', t: NOW - 3600e3 });
  assert.ok(prep.includes(ALL.PREP[0])); assert.ok(!prep.some((t) => ALL.FREE.includes(t) || /rauchfrei\./.test(t)));
  assert.ok(!texts(fresh).some((t) => ALL.FREE.includes(t) || /rauchfrei\. Du/.test(t))); assert.ok(texts(quit(10)).includes(ALL.FREE[0]));
  assert.ok(!texts(quit(1)).includes(ALL.evening[0])); assert.ok(texts(quit(1), NOW + 5 * 3600e3).includes(ALL.evening[0]));
});

test('Eigene Zahlen stimmen und passen in die Sprechblase', () => {
  const own = personal(quit(10), NOW).map((x) => x.text);
  assert.ok(own.includes('10 Tage rauchfrei. Du bist der Wahnsinn!') && own.includes('200 Zigaretten nicht geraucht. Wow!') && own.includes('85 Euro gespart. Gönn dir was!'));
  assert.ok(personal(quit(4000), NOW).every((x) => x.text.length <= 64)); assert.deepEqual(personal(quit(0), NOW), []);
});

test('Kein Spruch kommt doppelt, bevor alle dran waren, danach nie zweimal hintereinander', () => {
  const s = quit(10), said = [], n = texts(s).length + 1, seen = Array.from({ length: n }, () => next(s, NOW, said, ['Neu von heute']));
  assert.equal(new Set(seen).size, n); assert.ok(seen.includes('Neu von heute'));
  let last = seen.at(-1); for (let i = 0; i < n * 3; i++) { const t = next(s, NOW, said, ['Neu von heute']); assert.notEqual(t, last); last = t; }
});
