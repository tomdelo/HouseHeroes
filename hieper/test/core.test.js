import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/core.js';
import { CHALLENGES, PLACES, pick, pool, target } from '../js/challenges.js';

const at = (d, h = 12) => new Date(2026, 2, d, h).getTime(); // März, enthält die Zeitumstellung
const make = (events = [], quit = at(1, 8)) => { const s = C.newState(); s.settings.quitAt = quit; s.events = events; return s; };
const crave = (t, o = {}) => ({ type: 'craving', t, won: true, points: 15, before: 4, after: 2, rounds: 1, ...o });

test('Rauchfreie Tage: nur volle Tage ohne Zigarette, auch über die Zeitumstellung', () => {
  assert.equal(C.cleanDays(make(), at(1, 23)), 0);
  assert.equal(C.cleanDays(make(), at(2, 0)), 1);
  assert.equal(C.cleanDays(make(), at(31, 12)), 30);
  assert.equal(C.cleanDays(make([{ type: 'smoke', t: at(3) }]), at(5)), 3);
});

test('Eine Zigarette setzt die Uhr zurück, kostet aber keine Punkte', () => {
  const a = make([crave(at(2))]);
  const before = C.points(a, at(3)).earned;
  a.events.push({ type: 'smoke', t: at(3, 13) });
  assert.equal(C.points(a, at(3, 14)).earned, before);
  assert.equal(C.smokeFreeSince(a), at(3, 13));
});

test('Einlösen senkt den Kontostand, nicht das Level', () => {
  const s = make([crave(at(1, 9), { points: 200 }), { type: 'redeem', t: at(1, 10), cost: 150 }]);
  assert.deepEqual(C.points(s, at(1, 11)), { earned: 200, balance: 50 });
});

test('Level steigt genau an der Schwelle', () => {
  assert.equal(C.level(99).n, 1);
  assert.equal(C.level(100).n, 2);
  assert.equal(C.level(299).n, 2);
  assert.equal(C.level(300).n, 3);
});

test('Ersparnis zählt ab Rauchstopp und zieht Gerauchtes ab', () => {
  const s = make([{ type: 'smoke', t: at(1, 9) }]);
  const r = C.savings(s, at(2, 8));
  assert.equal(r.cigs, 19);
  assert.ok(Math.abs(r.money - 19 * 8.5 / 20) < 1e-9);
  assert.equal(C.savings(s, at(1, 7)).money, 0);
});

test('Wiegen wird höchstens einmal pro Woche belohnt, unabhängig vom Gewicht', () => {
  const w = (d, kg) => ({ type: 'weight', t: at(d), kg });
  assert.equal(C.paidWeighIns(make([w(1, 70), w(2, 69), w(8, 75), w(9, 60)])), 2);
});

test('Bewegte Last nutzt das jeweils gültige Gewicht', () => {
  const s = make([{ type: 'weight', t: at(2), kg: 60 }, crave(at(3), { squats: 10 }), { type: 'weight', t: at(9), kg: 70 }, crave(at(10), { squats: 10 })]);
  assert.ok(Math.abs(C.liftedKg(s) - 910) < 1e-9);
  assert.equal(C.liftedKg(make()), null);
});

test('Import lehnt Unsinn ab und repariert fehlende Felder', () => {
  assert.equal(C.normalize({}), null);
  assert.equal(C.normalize('x'), null);
  const s = C.normalize({ v: 1, settings: { packSize: 0 }, events: [{ type: 'quatsch', t: 1 }, { type: 'smoke', t: 5 }, { type: 'smoke', t: 2 }], rewards: [] });
  assert.equal(s.settings.packSize, 20);
  assert.equal(s.settings.onboarded, false);
  assert.deepEqual(s.events.map((e) => e.t), [2, 5]);
});

test('Für jeden Ort gibt es Übungen, auch im Schonmodus', () => {
  for (const place of Object.keys(PLACES)) for (const gentle of [true, false]) {
    assert.ok(pool({ place, gentle }).length >= 3, place + gentle);
    const a = pick({ place, gentle });
    assert.notEqual(pick({ place, gentle, recent: [a.id] }).id, a.id);
  }
});

test('Stärkerer Hieper bedeutet mehr Umfang', () => {
  for (const c of CHALLENGES) assert.ok(target(c, 5, 1) > target(c, 1, 1), c.id);
});

test('Diabetes: im ruhigen Modus nie eine anstrengende Übung', () => {
  for (const place of Object.keys(PLACES)) for (let i = 0; i < 1; i += 0.1) {
    assert.ok(['breath', 'water'].includes(pick({ place, gentle: false, calm: true, random: () => i }).id));
    assert.notEqual(pick({ place, gentle: true, random: () => i }).id, 'water');
  }
});

test('Diabetes: unsinnige Grenzen fallen auf die Vorgabe zurück', () => {
  const load = (sugarLow, sugarHigh) => { const r = C.normalize({ v: 1, settings: { sugarLow, sugarHigh }, events: [], rewards: [] }).settings; return [r.sugarLow, r.sugarHigh]; };
  assert.deepEqual(load(120, 240), [120, 240]);
  assert.deepEqual(load(40, 240), [100, 250]);
  assert.deepEqual(load('x', 240), [100, 250]);
});
