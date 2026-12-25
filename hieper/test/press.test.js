import test from 'node:test';
import assert from 'node:assert/strict';
import { squash, wobble } from '../js/press.js';

test('Gummi: spürbar bei jeder Größe, ohne über den Rand zu wachsen', () => {
  for (const [w, h] of [[360, 68], [180, 80], [44, 44], [90, 58], [390, 56]]) {
    const s = squash(w, h);
    assert.ok(s.x * w >= 3 && (s.x * w) / 2 <= 8, `Breite ${w}`);
    assert.ok(s.y * h >= 5 && s.y * h <= 14, `Höhe ${h}`);
    const f = wobble(s);
    assert.equal(f.at(-1).transform, 'scale(1.0000,1.0000)');
    assert.ok(f.every((x) => !/NaN/.test(x.transform)));
  }
});
