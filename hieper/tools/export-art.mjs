// Zeichnet App-Symbole und die Bilder für die Uhr aus js/monster.js.
// Braucht Playwright: node tools/export-art.mjs
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { monster } from '../js/monster.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('..', import.meta.url)), res = (m) => `${root}../android/${m}/src/main/res`;
const css = readFileSync(`${root}app.css`, 'utf8').replace(/@font-face\{[^}]*\}/, '');
const browser = await chromium.launch(), page = await browser.newPage({ reducedMotion: 'reduce' });
const draw = async (w, h, bg, share, mood, path) => {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<style>${css} html,body{background:${bg}}body{display:grid;place-items:center}svg.monster{height:${share}%;width:${share}%}.motes{display:${share < 100 ? 'none' : 'inline'}}</style>${monster(mood)}`);
  await page.screenshot({ path, omitBackground: true });
};
for (const n of [180, 192, 512]) await draw(n, n, '#ff6b57', 74, 'angry', `${root}icons/icon-${n}.png`);
for (const m of ['app', 'wear']) await draw(192, 192, '#ff6b57', 74, 'angry', `${res(m)}/mipmap-xxxhdpi/ic_launcher.png`);
mkdirSync(`${res('wear')}/drawable-nodpi`, { recursive: true });
for (const mood of ['angry', 'sleep']) await draw(240, 252, 'transparent', 100, mood, `${res('wear')}/drawable-nodpi/hieper_${mood}.png`);
await browser.close();
