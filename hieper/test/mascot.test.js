import test from 'node:test';
import assert from 'node:assert/strict';
import { REACTIONS, spring, zone } from '../js/mascot.js';
import { MOOD_NAMES } from '../js/monster.js';

test('Jede Stelle am Hieper hat eine Reaktion', () => {
  const at = { curl: [80, 30], eye: [77, 115], belly: [100, 162], cheek: [100, 128], hand: [22, 122], ember: [76, 184] };
  for (const [name, [x, y]] of Object.entries(at)) assert.equal(zone(x, y), name);
  for (let x = -20; x <= 220; x += 7) for (let y = -10; y <= 215; y += 7) assert.ok(REACTIONS[zone(x, y)]);
});

test('Reaktionen haben Stimmung und kurze Sätze ohne Gedankenstrich', () => {
  for (const [name, r] of Object.entries(REACTIONS)) {
    assert.ok(MOOD_NAMES.includes(r.mood), name);
    for (const t of r.say) assert.ok(t.length <= 32 && !/[–—]| - /.test(t), t);
  }
});

test('Die Federung kommt zur Ruhe und explodiert auch bei Rucklern nicht', () => {
  for (const dt of [0.004, 0.016, 0.05]) {
    const s = { x: 0, v: 500, to: 10 };
    for (let t = 0; t < 6; t += dt) assert.ok(Math.abs(spring(s, dt)) < 200);
    assert.ok(Math.abs(s.x - 10) < 0.5, `dt ${dt}: ${s.x}`);
  }
});
