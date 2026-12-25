import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import * as C from '../js/core.js';
import { KEYS, monster, MOOD_NAMES, shape } from '../js/monster.js';

const css = readFileSync(new URL('../app.css', import.meta.url), 'utf8');
const lum = (hex) => {
  const h = hex.length === 4 ? hex.slice(1).replace(/./g, '$&$&') : hex.slice(1);
  const [r, g, b] = h.match(/../g).map((x) => parseInt(x, 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('Jede Farbwelt ist vollständig und hell wie dunkel gut lesbar', () => {
  const pairs = [['on-field', 'field', 4.5], ['on-field', 'floor', 4.5], ['on-field', 'field2', 4.5], ['on-tile', 't1', 4.5], ['on-tile', 't2', 4.5], ['on-tile', 't3', 4.5], ['on-tile', 't4', 4.5], ['ink', 'bg', 7], ['ink', 'card', 7], ['soft', 'bg', 4.5], ['soft', 'card', 4.5],
    ['on-act', 'act', 4.5], ['act', 'dark', 4.5], ['won', 'bg', 3], ['won', 'card', 3], ['smoked', 'bg', 3], ['act', 'act2', 1.4]];
  const seen = new Set();
  for (const look of Object.keys(C.LOOKS)) {
    const block = css.match(new RegExp(`\\[data-look=${look}\\]\\{([^}]*)\\}`))?.[1];
    assert.ok(block, look);
    const val = (name, i) => { const m = block.match(new RegExp(`--${name}:(?:light-dark\\(([^,]+),([^)]+)\\)|([^;]+))`)); return m[3] ?? m[1 + i]; };
    seen.add(val('field', 0));
    for (const i of [0, 1]) {
      for (const [a, b, min] of pairs) assert.ok(contrast(val(a, i), val(b, i)) >= min, `${look} ${i ? 'dunkel' : 'hell'}: ${a} auf ${b} ${contrast(val(a, i), val(b, i)).toFixed(2)}`);
    }
  }
  assert.equal(seen.size, 5);
});

test('Unbekannte Farbwelt fällt auf Koralle zurück', () => {
  const s = C.newState();
  assert.equal(C.normalize({ ...s, settings: { ...s.settings, look: 'lagune' } }).settings.look, 'lagune');
  assert.equal(C.normalize({ ...s, settings: { ...s.settings, look: 'toString' } }).settings.look, 'koralle');
});

test('Maskottchen: jede Stimmung ist vollständig und hat ein Standbild', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const m of MOOD_NAMES) {
    assert.doesNotMatch(monster(m), /undefined|NaN/);
    const f = shape(m);
    assert.deepEqual(Object.keys(f), KEYS);
    assert.ok(KEYS.every((k) => Number.isFinite(f[k])), m);
    assert.ok(statSync(new URL(`../img/${m}.webp`, import.meta.url)).size > 4000, m);
    assert.ok(sw.includes(`'${m}'`), `${m} fehlt offline`);
  }
});
