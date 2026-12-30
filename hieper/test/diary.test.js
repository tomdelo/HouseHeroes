import test from 'node:test';
import assert from 'node:assert/strict';
import { newId, newState, normalize } from '../js/core.js';
import { due, entryOf, fresh, keep, parcel, restore, write } from '../js/diary.js';

const at = (d, h = 20) => new Date(2026, 11, d, h).getTime(); // 27.12.2026 ist ein Sonntag
const book = (days, on = true) => { const s = newState(); s.digest.on = on; for (const d of days) write(s, { text: `Tag ${d}`, mood: 4 }, at(d), newId); return s; };

test('Ein Eintrag pro Tag, alte lassen sich ändern', () => {
  const s = book([21, 22]);
  write(s, { text: 'neu', mood: 9, own: true }, at(22, 23), newId);
  assert.deepEqual(s.diary.map((e) => [e.text, e.mood, e.own]), [['Tag 21', 4, false], ['neu', 5, true]]);
  write(s, { id: s.diary[0].id, text: 'anders' }, at(26), newId);
  assert.equal(s.diary.length, 2); assert.equal(s.diary[0].t, at(21)); assert.equal(entryOf(s, at(26)), undefined);
  assert.equal(write(s, { text: '  ' }, at(26), newId), null);
});

test('Zusammengefasst wird am gewählten Tag ab 18 Uhr, auch verspätet, aber nur einmal', () => {
  const s = book([22, 24]);
  assert.equal(due(s, at(27, 17)), false); assert.equal(due(s, at(27, 21)), false); assert.equal(due(s, at(29, 9)), true);
  write(s, { text: 'Sonntag' }, at(27, 19), newId); assert.equal(due(s, at(27, 20)), true);
  keep(s, { title: 'a', text: 'b', line: 'c' }, fresh(s, at(29, 9)), at(29, 9));
  assert.deepEqual([s.digest.list[0].from, s.digest.list[0].to], [at(22), at(27, 19)]);
  write(s, { text: 'x' }, at(29), newId); write(s, { text: 'y' }, at(30), newId);
  assert.equal(due(s, at(31)), false); assert.equal(due(s, new Date(2027, 0, 4, 9).getTime()), true);
  assert.deepEqual(fresh(s, at(31)).map((e) => e.text), ['x', 'y']);
});

test('Ohne Erlaubnis nie, ein einzelner Eintrag reicht nur bei vielen Tagen', () => {
  assert.equal(due(book([22, 24], false), at(28)), false); assert.equal(due(book([22, 24]), at(28)), true);
  const s = book([26]); assert.equal(due(s, at(28, 9)), false);
  s.digest.days = [0, 4, 5, 6]; assert.equal(due(s, at(28, 9)), true);
});

test('Gesperrtes, Gesundheit und Notlagen gehen nicht mit', () => {
  const s = newState();
  write(s, { text: 'geheim', own: true }, at(21), newId); write(s, { text: 'Zucker war mies' }, at(22), newId); write(s, { text: 'will nicht mehr leben' }, at(23), newId); write(s, { text: 'Schöner Spaziergang', mood: 5 }, at(24), newId);
  assert.deepEqual(parcel(fresh(s, at(25))), [{ day: 4, mood: 5, text: 'Schöner Spaziergang' }]);
});

test('Laden: alles bleibt, Kaputtes fällt weg, alte Stände bekommen Vorgaben', () => {
  const s = book([21]); keep(s, { title: 'a', text: 'b', line: 'c' }, s.diary, at(22)); s.digest.days = [3, 5];
  const back = restore(normalize(JSON.parse(JSON.stringify(s))));
  assert.deepEqual([back.diary, back.digest], [s.diary, s.digest]);
  const old = JSON.parse(JSON.stringify(newState())); delete old.diary; delete old.digest;
  assert.deepEqual(restore(normalize(old)).digest, { on: false, days: [0], list: [] });
  const bad = restore({ diary: [null, { t: 'x' }, { t: 1, text: '' }], digest: { on: 'ja', days: [9, 'a'], list: [{}] } });
  assert.deepEqual([bad.diary, bad.digest], [[], { on: false, days: [0], list: [] }]);
});
