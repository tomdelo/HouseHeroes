// Erzeugt die Standbilder in img/, die App-Symbole und die Bilder für die Uhr aus js/smoke.js und js/monster.js.
// Braucht Playwright: node tools/export-art.mjs
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { monster, MOOD_NAMES } from '../js/monster.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('..', import.meta.url)), res = (m) => `${root}../android/${m}/src/main/res`;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ reducedMotion: 'reduce' });
const TYPES = { js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2' };
await page.route('http://hieper.test/**', (r) => {
  const path = new URL(r.request().url()).pathname;
  if (path === '/') return r.fulfill({ contentType: 'text/html', body: '<!DOCTYPE html><link rel="stylesheet" href="app.css"><body></body>' });
  return r.fulfill({ contentType: TYPES[path.split('.').pop()], body: readFileSync(root + path.slice(1)) });
});
await page.goto('http://hieper.test/');
mkdirSync(`${root}img`, { recursive: true });
const save = (name, url) => writeFileSync(`${root}img/${name}.webp`, Buffer.from(url.split(',')[1], 'base64'));
for (const mood of MOOD_NAMES) save(mood, await page.evaluate(async (mood) => {
  const { painter } = await import('/js/smoke.js'), { shape } = await import('/js/monster.js');
  const big = Object.assign(document.createElement('canvas'), { width: 960, height: 960 }), out = Object.assign(document.createElement('canvas'), { width: 480, height: 480 });
  painter(big)({}, shape(mood), { rim: [1, 0.7, 0.5], band: [0, 0.6, 0.55] }, 3);
  const c = out.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(big, 0, 0, 480, 480);
  return out.toDataURL('image/webp', 0.86);
}, mood));
// Eine einzelne Schwade, sie fliegt bei Treffern und Landungen davon
save('puff', await page.evaluate(() => {
  const n = 128, out = Object.assign(document.createElement('canvas'), { width: n, height: n }), c = out.getContext('2d');
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 90; i++) {
    const a = i * 0.42, r = 3 + (i / 90) * 34, x = n / 2 + Math.cos(a) * r + (rnd() - 0.5) * 12, y = n / 2 + Math.sin(a) * r * 0.8 + (rnd() - 0.5) * 12, w = 9 + rnd() * 11;
    const g = c.createRadialGradient(x - 3, y - 3, 0, x, y, w), tone = rnd() < 0.4 ? '188,172,228' : '255,255,255';
    g.addColorStop(0, `rgba(${tone},.34)`); g.addColorStop(1, `rgba(${tone},0)`); c.fillStyle = g; c.fillRect(0, 0, n, n);
  }
  return out.toDataURL('image/webp', 0.86);
}));
const draw = async (w, h, bg, share, mood, path) => {
  await page.setViewportSize({ width: w, height: h });
  await page.evaluate(([html, bg, share]) => {
    document.body.innerHTML = html; document.documentElement.style.background = bg;
    Object.assign(document.body.style, { background: bg, display: 'grid', placeItems: 'center', height: '100vh', color: '#fff', margin: 0 });
    Object.assign(document.querySelector('.monster').style, { height: `${share}vh`, maxWidth: 'none' });
    return document.querySelector('img').decode();
  }, [monster(mood), bg, share]);
  await page.screenshot({ path, omitBackground: true });
};
for (const n of [180, 192, 512]) await draw(n, n, '#ff6b57', 84, 'angry', `${root}icons/icon-${n}.png`);
for (const m of ['app', 'wear']) await draw(192, 192, '#ff6b57', 84, 'angry', `${res(m)}/mipmap-xxxhdpi/ic_launcher.png`);
mkdirSync(`${res('wear')}/drawable-nodpi`, { recursive: true });
for (const mood of ['angry', 'sleep']) await draw(240, 252, 'transparent', 100, mood, `${res('wear')}/drawable-nodpi/hieper_${mood}.png`);
await browser.close();
