// Zeichnet die Vorführungen der Uhren-Übungen als Bilderfolgen in die Uhren-App.
// Braucht Playwright: node tools/export-wear.mjs
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { H, MOVES, W, cycle, scene } from '../js/figure.js';

export const WATCH = ['squat', 'jack', 'box', 'dance', 'calf', 'walk', 'sumo', 'highknee', 'sidestep', 'starstep', 'hook', 'kick', 'arms', 'reach', 'stork', 'breath', 'sigh', 'water']; // wie Training.all in Training.kt
export const TARGET = new URL('../../android/wear/src/main/assets/moves/', import.meta.url);
const SCALE = 0.9, COLUMNS = 6, root = fileURLToPath(new URL('..', import.meta.url));

// Langsame Übungen brauchen weniger Bilder
function plan(id) {
  const total = cycle(id), n = Math.round(total / (total > 8000 ? 250 : total > 2500 ? 110 : 70));
  return { n, step: Math.floor(total / n), times: Array.from({ length: n }, (_, i) => (MOVES[id].start ?? 0) + (i / n) * total) };
}

/** Beipackzettel zur Bilderfolge: Millisekunden je Bild, Spalten, Kennung der Zeichnung, dann je Bild die Ansage. */
export function encode(id) {
  const { step, times } = plan(id), mark = createHash('sha256');
  for (const f of ['moves', 'figure', 'person']) mark.update(readFileSync(`${root}js/${f}.js`, 'utf8'));
  return `${step} ${COLUMNS} ${mark.digest('hex').slice(0, 12)}\n${times.map((t) => scene(id, t).cap).join('\n')}\n`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  mkdirSync(TARGET, { recursive: true });
  await Promise.all([0, 1, 2, 3].map(async (lane) => {
    const page = await browser.newPage();
    await page.route('http://hieper.test/**', (r) => {
      const path = new URL(r.request().url()).pathname;
      return path === '/' ? r.fulfill({ contentType: 'text/html', body: '<body></body>' }) : r.fulfill({ contentType: 'text/javascript', body: readFileSync(root + path.slice(1)) });
    });
    await page.goto('http://hieper.test/');
    for (const id of WATCH.filter((_, i) => i % 4 === lane)) {
      const url = await page.evaluate(async ([id, times, w, h, cols]) => {
        const F = await import('/js/figure.js'), { EDGE, sculptor } = await import('/js/person.js');
        const who = window.who ??= sculptor(document.createElement('canvas'), true);
        while (!who.ready()) { if (who.state() !== 'wait') throw new Error('Kein WebGL'); await new Promise((r) => setTimeout(r, 50)); }
        const sheet = Object.assign(document.createElement('canvas'), { width: w * cols, height: h * Math.ceil(times.length / cols) }), x = sheet.getContext('2d');
        x.imageSmoothingQuality = 'high';
        times.forEach((t, i) => {
          const s = F.scene(id, t);
          x.save(); x.beginPath(); x.rect((i % cols) * w, Math.floor(i / cols) * h, w, h); x.clip();
          x.translate((i % cols) * w, Math.floor(i / cols) * h); x.scale(w / F.W, h / F.H);
          F.paint(x, s.shapes.slice(0, s.before));
          who.draw(id, t, 2, F.zoomOf(id)); x.drawImage(who.canvas, -EDGE, -EDGE, who.canvas.width / 2, who.canvas.height / 2);
          F.paint(x, [...s.glass, ...s.shapes.slice(s.after)]);
          x.restore();
        });
        return sheet.toDataURL('image/webp', 0.84);
      }, [id, plan(id).times, Math.round(W * SCALE), Math.round(H * SCALE), COLUMNS]);
      writeFileSync(new URL(`${id}.webp`, TARGET), Buffer.from(url.split(',')[1], 'base64'));
      writeFileSync(new URL(`${id}.txt`, TARGET), encode(id));
    }
  }));
  await browser.close();
}
