// Schreibt die Vorführungen der Uhren-Übungen als Bilderfolgen in die Uhren-App.
// Aufruf: node tools/export-wear.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { MOVES, cycle, scene } from '../js/figure.js';

export const WATCH = ['squat', 'jack', 'box', 'dance', 'calf', 'walk', 'breath', 'water']; // wie Training.all in Training.kt
export const TARGET = new URL('../../android/wear/src/main/assets/moves/', import.meta.url);

export function encode(id) {
  // Langsame Übungen brauchen weniger Bilder, die Uhr blendet dazwischen über
  const total = cycle(id), n = Math.round(total / (total > 8000 ? 250 : total > 2500 ? 160 : 100)), step = Math.floor(total / n), start = MOVES[id].start ?? 0;
  const rows = Array.from({ length: n }, (_, i) => {
    const { cap, shapes } = scene(id, start + (i / n) * total);
    return `${cap}\t${shapes.map(([type, color, ...v]) => [type, color.slice(1), ...v.map((x) => Math.round(x * 10) / 10)].join(' ')).join(';')}`;
  });
  return `${step}\n${rows.join('\n')}\n`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  mkdirSync(TARGET, { recursive: true });
  for (const id of WATCH) writeFileSync(new URL(`${id}.txt`, TARGET), encode(id));
}
