import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/core.js';
import * as S from '../js/streak.js';

const at = (d, h = 12) => new Date(2026, 2, d, h).getTime(); // März, enthält die Zeitumstellung
const make = (events) => ({ ...C.newState(), settings: { ...C.newState().settings, quitAt: at(1, 0) }, events: events.sort((a, b) => a.t - b.t) });
const on = (...days) => days.map((d) => ({ type: 'checkin', t: at(d) }));
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const brief = ({ n, shields, today }) => [n, shields, today];

test('Serie: leer, erster Tag, offener Tag bricht nichts', () => {
  assert.deepEqual(brief(S.streak(make([]), at(5))), [0, 1, false]);
  assert.deepEqual(brief(S.streak(make(on(5)), at(5, 23))), [1, 1, true]);
  assert.deepEqual(brief(S.streak(make(on(4, 5)), at(6, 23))), [2, 1, false]);
});

test('Schild fängt einen Tag ab, ohne Schild beginnt die Serie neu', () => {
  const s = S.streak(make(on(1, 2, 4)), at(4));
  assert.deepEqual(brief(s), [3, 0, true]);
  assert.equal(s.days.get(C.dayKey(at(3))), 'shield');
  assert.equal(S.streak(make(on(1, 2)), at(4, 9)).saved, true);
  const t = S.streak(make(on(1, 2, 3, 6)), at(6));
  assert.deepEqual([...brief(t), t.best], [1, 1, true, 3]);
});

test('Alle 5 Tage ein Schild, höchstens zwei, auch über die Zeitumstellung', () => {
  assert.equal(S.streak(make(on(...range(1, 5))), at(5)).shields, 2);
  assert.deepEqual(brief(S.streak(make(on(...range(1, 31))), at(31))), [31, 2, true]);
  assert.deepEqual(brief(S.streak(make(on(...range(1, 5), 8)), at(8))), [6, 0, true]);
});

test('Eine Zigarette beendet die Serie nicht, Einlösen allein zählt nicht als dabei', () => {
  assert.equal(S.streak(make([...on(1, 2), { type: 'smoke', t: at(3) }]), at(3)).n, 3);
  assert.equal(S.streak(make([...on(1), { type: 'redeem', t: at(2), cost: 1 }]), at(2)).today, false);
});

test('Aufgaben: drei am Tag, keine Wiederholung am Folgetag, Kennungen eindeutig', () => {
  const ids = S.QUESTS.flat().map(([id]) => id);
  assert.equal(new Set(ids).size, ids.length);
  for (const d of range(1, 60)) {
    const a = S.quests(make([]), at(d)).list, b = S.quests(make([]), at(d + 1)).list;
    assert.equal(a.length, 3);
    a.forEach((q, i) => assert.notEqual(q.id, b[i].id));
  }
});

test('Truhe: erst nach allen drei Aufgaben, einmal am Tag, zählt für Punkte', () => {
  const list = S.quests(make([]), at(3)).list.map((q) => ({ type: 'quest', q: q.id, t: at(3) }));
  assert.equal(S.quests(make(list.slice(0, 2)), at(3)).ready, false);
  assert.equal(S.quests(make(list), at(3)).ready, true);
  assert.equal(S.quests(make(list), at(4)).done, 0);
  const s = make([...list, { type: 'chest', t: at(3), points: 30 }]);
  assert.equal(S.quests(s, at(3)).ready, false);
  const base = C.points(make(list), at(3)).earned;
  assert.equal(C.points(s, at(3)).earned, base + 30);
  s.events.push({ type: 'chest', t: at(3, 13), points: 30 });
  assert.equal(C.points(s, at(3)).earned, base + 30);
  for (const x of [0, 0.5, 0.999]) assert.ok(S.chestPoints(() => x) >= 10 && S.chestPoints(() => x) <= 40);
});

test('Sicherung behält Serie und Truhe, unsinnige Truhen werden begrenzt', () => {
  const s = C.normalize(JSON.parse(JSON.stringify(make([...on(1), { type: 'chest', t: at(1), points: 9999 }]))));
  assert.deepEqual(s.events.map((e) => e.type), ['checkin', 'chest']);
  assert.equal(s.events[1].points, 40);
});

test('Meilensteine der rauchfreien Zeit', () => {
  assert.deepEqual([0.9, 1, 6.9, 7, 400].map(S.freeCheer), [0, 1, 3, 7, 365]);
});
