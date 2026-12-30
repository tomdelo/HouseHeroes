// Zeichnet Hieper flieg und Wolkenpuzzle und nimmt die Eingaben an. Die Regeln stehen in flight.js und puzzle.js.
import * as F from './flight.js';
import * as P from './puzzle.js';
import { gummi } from './press.js';
import * as G from './games.js';
import { POINTS } from './core.js';

const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const buzz = (ms) => navigator.vibrate?.(ms);
const nice = (n) => n.toLocaleString('de-DE');
const mix = (a, b, t) => a + (b - a) * t;

// Rekorde liegen getrennt vom Spielstand der App
const STORE = G.RECORDS;
let best = {};
try { best = JSON.parse(localStorage.getItem(STORE)) ?? {}; } catch { /* dann ohne Rekorde */ }
const record = (name) => ({ score: Number(best[name]?.score) || 0, level: Number(best[name]?.level) || 1 });
function keep(name, score, level) {
  const old = record(name);
  best[name] = { score: Math.max(old.score, score), level: Math.max(old.level, level) };
  try { localStorage.setItem(STORE, JSON.stringify(best)); } catch { /* Speicher voll */ }
  return score > old.score;
}
try { document.documentElement.dataset.look = JSON.parse(localStorage.getItem('hieper.v1'))?.settings?.look ?? 'koralle'; } catch { /* Farben wie im Original */ }

// Bilder von Hieper
const pics = Object.fromEntries(['angry', 'happy', 'laugh', 'love', 'wow', 'ouch', 'dizzy', 'sleep'].map((n) => { const i = new Image(); i.src = `img/${n}.webp`; return [n, i]; }));

/* Rauch: weiches Rauschen, das sich nahtlos wiederholt */
const N = 128, noise = new Float32Array(N * N);
{
  let seed = 42; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let o = 0, cells = 4, amp = 0.5; o < 5; o++, cells *= 2, amp /= 2) {
    const v = Array.from({ length: cells * cells }, rnd), s = (t) => t * t * (3 - 2 * t);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const fx = (x / N) * cells, fy = (y / N) * cells, i = fx | 0, j = fy | 0, a = s(fx - i), b = s(fy - j), at = (p, q) => v[(q % cells) * cells + (p % cells)];
      noise[y * N + x] += amp * mix(mix(at(i, j), at(i + 1, j), a), mix(at(i, j + 1), at(i + 1, j + 1), a), b);
    }
  }
}
const grain = (x, y) => noise[((y | 0) & (N - 1)) * N + ((x | 0) & (N - 1))];
const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
/** Rauch in einer Form. inside(x, y) sagt, wie tief der Punkt drinnen liegt, in Pixeln. */
function fog(w, h, inside, light, dark, seed = 0) {
  const c = sheet(w, h), g = c.getContext('2d'), img = g.createImageData(c.width, c.height), d = img.data;
  const thick = (x, y) => inside(x, y) / 16 + (grain(x * 0.8 + seed, y * 0.8 + seed * 3) - 0.5) * 3.4;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    const t = thick(x, y); if (t <= 0) continue;
    // Licht von oben links: wo der Rauch in diese Richtung dünner wird, ist er hell
    const l = Math.max(0, Math.min(1, 0.52 + (t - thick(x - 5, y - 7)) * 0.34)), i = (y * c.width + x) * 4;
    for (let k = 0; k < 3; k++) d[i + k] = mix(dark[k], light[k], l);
    d[i + 3] = Math.min(1, t * 0.9) * 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}
const veil = (r, g, b) => { // Rauschen als durchsichtige Farbe
  const c = sheet(N, N), x = c.getContext('2d'), img = x.createImageData(N, N);
  for (let i = 0; i < N * N; i++) { img.data.set([r, g, b, Math.max(0, Math.min(1, (noise[i] - 0.44) * 3.6)) * 255], i * 4); }
  x.putImageData(img, 0, 0); return c;
};
const WISP = veil(255, 255, 255), SOOT = veil(40, 10, 60);

/* Rauchwölkchen, die verfliegen */
const COLORS = ['#ff5570', '#ffc52e', '#17d3b0', '#a06bff', '#ff86d3', '#3fa9ff', '#a9e022', '#ff8a3c', '#5b7bff'];
const tints = new Map();
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** Drei zerfranste Wölkchen je Farbe, damit keins wie ein Kreis aussieht. */
function wisp(color = '#cfc6f5', n = 0) {
  if (!tints.has(color)) {
    const c = rgb(color), light = c.map((v) => mix(v, 255, 0.62)), dark = c.map((v) => v * 0.78);
    tints.set(color, [0, 1, 2].map((i) => fog(72, 72, (x, y) => 17 - Math.hypot((x - 36) * (i === 1 ? 0.8 : 1.15), (y - 36) * (i === 1 ? 1.35 : 1)) * 0.95, light, dark, 11 + i * 41)));
  }
  return tints.get(color)[n];
}
function puffs(list, g, dt, unit) {
  for (const p of list) {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 1.4;
    const a = p.t / p.life; if (a >= 1) continue;
    const s = p.size * (0.5 + a) * unit; g.globalAlpha = (1 - a) * (p.a ?? 0.85); p.n ??= Math.floor(Math.random() * 3); p.r ??= Math.random() * 6;
    g.save(); g.translate(p.x * unit, p.y * unit); g.rotate(p.r + p.t * 0.8); g.drawImage(wisp(p.color, p.n), -s * 0.75, -s * 0.75, s * 1.5, s * 1.5); g.restore();
  }
  g.globalAlpha = 1;
  return list.filter((p) => p.t < p.life);
}

function pop(text) {
  $('pop').textContent = text;
  $('pop').animate([{ opacity: 0, transform: 'scale(.5)' }, { opacity: 1, transform: 'scale(1.12)', offset: 0.2 }, { opacity: 1, transform: 'none', offset: 0.7 }, { opacity: 0, transform: 'translateY(-34px)' }], { duration: 1100, easing: 'ease-out' });
}
/** Passt die Zeichenfläche an ihre Größe auf dem Bildschirm an. */
function fit(c, w = c.clientWidth, h = c.clientHeight) {
  const d = Math.min(2, devicePixelRatio || 1), W = Math.round(w * d), H = Math.round(h * d);
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; return true; }
  return false;
}

/* ---------- Hieper flieg ---------- */
const SCENES = [
  { sky: ['#1d86ee', '#7fdcf5', '#ffe9b8'], far: '#7fb7dc', near: '#3f7fb8', win: '#d9f3ff', ground: ['#5ccf62', '#2f9a4d'], sun: '#fff6cf', lit: 0.25 },
  { sky: ['#ff5f8a', '#ff9d57', '#ffe08a'], far: '#d76a8c', near: '#93386f', win: '#ffe58a', ground: ['#c2518c', '#7c2a6a'], sun: '#fff0a8', lit: 0.5 },
  { sky: ['#1b1560', '#4d2aa8', '#c04fb8'], far: '#4a3aa0', near: '#241a63', win: '#ffd65c', ground: ['#3a2a8c', '#1a1250'], sun: '#fdf3ff', lit: 0.8, stars: true },
  { sky: ['#03313f', '#0b8b8b', '#a5f0c0'], far: '#2b8f93', near: '#0c5261', win: '#e8ffd0', ground: ['#18a57a', '#0a6457'], sun: '#eafff2', lit: 0.4 },
];
const strips = new Map();
/** Eine Häuserzeile, einmal gezeichnet und dann endlos aneinandergelegt. */
function skyline(n, near, k) {
  const key = `${n}${near}${k.toFixed(3)}`;
  if (strips.has(key)) return strips.get(key);
  const s = SCENES[n], w = 960, h = near ? 230 : 300, c = sheet(w * k, h * k), g = c.getContext('2d');
  let seed = near ? 911 : 377; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.scale(k, k); const color = near ? s.near : s.far;
  for (let x = 0; x < w;) {
    const b = Math.min(w - x, 46 + r() * 58), t = near ? 60 + r() * 110 : 110 + r() * 160, y = h - t, roof = r();
    const shade = g.createLinearGradient(x, 0, x + b, 0); shade.addColorStop(0, color); shade.addColorStop(1, near ? '#0003' : '#fff2');
    g.fillStyle = color; g.beginPath();
    if (roof < 0.34) { g.moveTo(x, h); g.lineTo(x, y); g.lineTo(x + b / 2, y - b * 0.42); g.lineTo(x + b, y); g.lineTo(x + b, h); } else if (roof < 0.6) { g.moveTo(x, h); g.lineTo(x, y); g.lineTo(x + b * 0.2, y); g.lineTo(x + b * 0.2, y - 14); g.lineTo(x + b * 0.8, y - 14); g.lineTo(x + b * 0.8, y); g.lineTo(x + b, y); g.lineTo(x + b, h); } else g.rect(x, y, b, t);
    g.fill(); g.fillStyle = shade; g.fill();
    if (roof > 0.82) { g.fillRect(x + b * 0.5, y - 30, 2.5, 30); g.fillRect(x + b * 0.5 - 7, y - 22, 16, 2.5); }
    for (let wy = y + 12; wy < h - 14; wy += 17) for (let wx = x + 9; wx < x + b - 11; wx += 14) { g.globalAlpha = r() < s.lit ? (near ? 0.95 : 0.6) : 0.12; g.fillStyle = s.win; g.fillRect(wx, wy, 6.5, 9); }
    g.globalAlpha = 1; x += b;
  }
  strips.set(key, c);
  return c;
}
let storm = [], fair = [], stormAt = 0;
function clouds(k) { // werden einmal je Bildschirmgröße gerechnet
  if (stormAt === k) return;
  stormAt = k; strips.clear();
  const q = Math.min(k, 1), w = 150, h = 460;
  storm = [0, 1].map((i) => fog(w * q, h * q, (x, y) => { const X = x / q, Y = y / q; 
    // unten eine dicke Wolke, darüber türmen sich kleinere auf
    let d = 46 - Math.hypot((X - 75) * 0.72, (Y - 398) * 1.05);
    for (let j = 1; j < 9; j++) d = Math.max(d, 33 - Math.hypot((X - 75 - Math.sin(j * 2.3 + i * 2) * 15) * 0.72, (Y - 398 + j * 52) * 0.85));
    return d * 1.15; }, [158, 170, 232], [34, 24, 84], i * 37));
  fair = [0, 1, 2].map((i) => fog(190, 86, (x, y) => 34 - Math.hypot((x - 95) / 2.5, (y - 50) * 1.15) , [255, 255, 255], [196, 214, 246], 20 + i * 29));
}
function star(g, x, y, r, turn) {
  g.save(); g.translate(x, y); g.rotate(turn); g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.52 : r; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  g.closePath(); g.lineJoin = 'round'; g.lineWidth = r * 0.42; g.strokeStyle = '#c96a00'; g.stroke(); g.lineWidth = r * 0.2; g.strokeStyle = '#ffe14d';
  const f = g.createLinearGradient(-r, -r, r, r); f.addColorStop(0, '#fff7a8'); f.addColorStop(0.5, '#ffd21f'); f.addColorStop(1, '#ff9d0a'); g.fillStyle = f; g.fill(); g.stroke(); g.restore();
}
function heart(g, x, y, r) {
  g.save(); g.translate(x, y); g.beginPath(); g.moveTo(0, r); g.bezierCurveTo(-r * 1.9, -r * 0.2, -r * 0.9, -r * 1.35, 0, -r * 0.45); g.bezierCurveTo(r * 0.9, -r * 1.35, r * 1.9, -r * 0.2, 0, r);
  g.lineJoin = 'round'; g.lineWidth = r * 0.36; g.strokeStyle = '#fff'; g.stroke(); const f = g.createLinearGradient(0, -r, 0, r); f.addColorStop(0, '#ff6f96'); f.addColorStop(1, '#e8194f'); g.fillStyle = f; g.fill(); g.restore();
}
/** Das mürrische Gesicht der Gewitterwolke. */
function grump(g, x, y, look) {
  g.lineCap = 'round';
  for (const s of [-1, 1]) {
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x + s * 5, y - 1); g.lineTo(x + s * 23, y - 10); g.quadraticCurveTo(x + s * 25, y + 8, x + s * 13, y + 9); g.quadraticCurveTo(x + s * 4, y + 8, x + s * 5, y - 1); g.fill();
    g.fillStyle = '#e6283c'; g.beginPath(); g.ellipse(x + s * 13 + look * 4, y + 1.5, 4, 5, 0, 0, 7); g.fill(); g.fillStyle = '#1a0f3c'; g.beginPath(); g.ellipse(x + s * 13 + look * 4, y + 1.5, 1.9, 2.8, 0, 0, 7); g.fill();
    g.strokeStyle = '#1a0f3c'; g.lineWidth = 5; g.beginPath(); g.moveTo(x + s * 3, y - 2); g.lineTo(x + s * 25, y - 13); g.stroke();
  }
  g.lineWidth = 3.5; g.beginPath(); g.moveTo(x - 11, y + 23); g.quadraticCurveTo(x, y + 15, x + 11, y + 23); g.stroke();
}
/** Drei Arten von Türmen: Ziegelschornstein, Hochhaus, gestreifter Schlot. */
function tower(g, w, kind, scene) {
  const { x, bottom: y } = w, W = F.W, h = F.GROUND - y + 4;
  const body = g.createLinearGradient(x, 0, x + W, 0);
  const [a, b, c] = [['#f08a5d', '#d95d45', '#8f2f3b'], ['#8fd3ff', '#4a90e8', '#274a9e'], ['#fff8f0', '#f1dfe4', '#a98fb8']][kind];
  body.addColorStop(0, b); body.addColorStop(0.28, a); body.addColorStop(1, c);
  g.fillStyle = body; g.fillRect(x + 5, y + 14, W - 10, h - 14);
  g.save(); g.beginPath(); g.rect(x + 5, y + 14, W - 10, h - 14); g.clip();
  if (kind === 0) { g.fillStyle = '#5d1a2e55'; for (let r = 0; r * 12 < h; r++) { g.fillRect(x, y + 14 + r * 12, W, 2); for (let i = 0; i < 4; i++) g.fillRect(x + (r % 2 ? 2 : 11) + i * 18, y + 14 + r * 12, 2, 12); } }
  if (kind === 1) for (let r = 0; r * 21 < h; r++) for (let i = 0; i < 3; i++) { g.fillStyle = (r * 3 + i * 5 + w.id) % 7 < 3 + scene.lit * 3 ? '#fff1a6' : '#1f3b86'; g.fillRect(x + 13 + i * 15, y + 26 + r * 21, 9, 12); }
  if (kind === 2) for (let r = 0; r * 56 < h; r++) { const s = g.createLinearGradient(x, 0, x + W, 0); s.addColorStop(0, '#e92f55'); s.addColorStop(0.3, '#ff6478'); s.addColorStop(1, '#8f1240'); g.fillStyle = s; g.fillRect(x, y + 22 + r * 56, W, 28); }
  g.restore();
  const cap = g.createLinearGradient(x, 0, x + W, 0); cap.addColorStop(0, b); cap.addColorStop(0.3, '#fff'); cap.addColorStop(0.45, a); cap.addColorStop(1, c);
  g.fillStyle = cap; g.beginPath(); g.roundRect(x, y, W, 17, 5); g.fill(); g.fillStyle = '#0003'; g.fillRect(x + 5, y + 17, W - 10, 5);
}
const HEART = '<svg viewBox="0 0 24 24" class="CLASS"><path d="M12 21C3 14 2 9.5 4.5 6.5 7 4 10.5 5 12 8c1.5-3 5-4 7.5-1.500C22 9.5 21 14 12 21z"/></svg>';

const flight = {
  name: 'flight', title: 'Hieper flieg', canvas: $('air'),
  how: ['Tippen lässt Hieper steigen, loslassen lässt ihn sinken.', 'Weich Türmen und Gewitterwolken aus.', 'Sterne geben Punkte, Herzen ein neues Leben.'],
  start(level) { this.g = F.create(level); this.fx = []; this.squash = 0; this.mood = ['happy', 0]; this.scene = this.old = (level - 1) % SCENES.length; this.fade = 1; this.shake = 0; this.flash = 0; this.tilt = 0; this.hud(); },
  hud() {
    const g = this.g; $('f-score').textContent = nice(g.score); $('f-level').textContent = `Level ${g.level}`;
    if (this.shown !== g.hearts || !$('f-hearts').childElementCount) { this.shown = g.hearts; $('f-hearts').innerHTML = [0, 1, 2].map((i) => HEART.replace('CLASS', i < g.hearts ? '' : 'gone')).join(''); $('f-hearts').ariaLabel = `${g.hearts} Leben`; }
  },
  feel(mood, s) { this.mood = [mood, s]; },
  up() { if (!F.flap(this.g)) return; this.squash = 1; buzz(6); for (let i = 0; i < 3; i++) this.fx.push({ x: F.X - 14 + i * 8, y: this.g.y + 26, vx: -40 - i * 20, vy: 90, size: 26, life: 0.45, t: 0, a: 0.7 }); },
  step(dt) {
    const g = this.g, wide = this.wide ?? 360;
    for (let left = dt; left > 0; left -= 1 / 120) for (const e of F.tick(g, Math.min(left, 1 / 120), wide)) {
      if (e === 'star') { this.feel('laugh', 0.5); for (let i = 0; i < 5; i++) this.fx.push({ x: F.X + 20, y: g.y, vx: Math.cos(i * 1.26) * 90, vy: Math.sin(i * 1.26) * 90, size: 20, life: 0.5, t: 0, color: '#ffd21f' }); }
      if (e === 'heart') { this.feel('love', 1); buzz(20); }
      if (e === 'hit') { this.feel('ouch', 0.9); this.shake = 1; this.flash = 1; buzz([40, 30, 40]); for (let i = 0; i < 9; i++) this.fx.push({ x: F.X, y: g.y, vx: Math.cos(i * 0.7) * 150, vy: Math.sin(i * 0.7) * 150, size: 38, life: 0.7, t: 0 }); }
      if (e === 'level') { this.old = this.scene; this.scene = (g.level - 1) % SCENES.length; this.fade = 0; pop(`Level ${g.level}`); this.feel('love', 1); buzz(30); }
      if (e === 'over') { this.feel('dizzy', 9); setTimeout(() => { if (game === this) finish(this, g.score, g.level); }, 1100); }
      this.hud();
    }
    this.trail = (this.trail ?? 0) + dt;
    if (this.trail > 0.05 && g.on) { this.trail = 0; this.fx.push({ x: F.X - 20, y: g.y + 6 + Math.random() * 10, vx: -F.speed(g.level) * 0.75, vy: -8, size: 30, life: 0.75, t: 0, a: 0.5 }); }
    this.squash = Math.max(0, this.squash - dt * 4); this.shake = Math.max(0, this.shake - dt * 3); this.flash = Math.max(0, this.flash - dt * 4); this.fade = Math.min(1, this.fade + dt * 0.8); this.mood[1] -= dt;
    this.tilt += (Math.max(-0.4, Math.min(0.62, g.v / 900)) - this.tilt) * Math.min(1, dt * 9);
  },
  draw(dt) {
    const c = this.canvas, g = c.getContext('2d'), s = this.g; fit(c);
    const k = c.height / F.H, wide = this.wide = c.width / k, still = calm.matches; clouds(k);
    const look = (n) => {
      const S = SCENES[n], sky = g.createLinearGradient(0, 0, 0, F.GROUND); S.sky.forEach((q, i) => sky.addColorStop(i / 2, q));
      g.fillStyle = sky; g.fillRect(0, 0, wide, F.H);
      if (S.stars) { g.fillStyle = '#fff'; for (let i = 0; i < 46; i++) { g.globalAlpha *= 1; const a = 0.4 + 0.5 * Math.abs(Math.sin(s.t * 1.3 + i)); const was = g.globalAlpha; g.globalAlpha = was * a; g.fillRect((i * 97) % wide, (i * 61) % 330, i % 5 ? 1.6 : 2.8, i % 5 ? 1.6 : 2.8); g.globalAlpha = was; } }
      const sx = wide * 0.76, sy = 170, glow = g.createRadialGradient(sx, sy, 8, sx, sy, 130); glow.addColorStop(0, S.sun); glow.addColorStop(0.24, S.sun); glow.addColorStop(0.27, `${S.sun}66`); glow.addColorStop(1, `${S.sun}00`); g.fillStyle = glow; g.fillRect(sx - 130, sy - 130, 260, 260);
      const was = g.globalAlpha; g.globalAlpha = was * (S.stars ? 0.28 : 0.85);
      for (let i = 0; i < 5; i++) { const span = wide + 260, x = ((i * 157 - s.x * 0.1 - s.t * 5) % span + span) % span - 200; g.drawImage(fair[i % 3], x, 60 + ((i * 83) % 230), 190 * (0.7 + (i % 3) * 0.25), 86 * (0.7 + (i % 3) * 0.25)); }
      g.globalAlpha = was;
      for (const [near, rate, h] of [[false, 0.2, 300], [true, 0.45, 230]]) { const st = skyline(n, near, k), off = (s.x * rate) % 960; for (let x = -off; x < wide; x += 960) g.drawImage(st, x, F.GROUND - h, 960 + 0.6, h); }
    };
    g.setTransform(k, 0, 0, k, 0, 0); g.globalAlpha = 1;
    if (!still && this.shake) g.translate(Math.sin(s.t * 70) * 6 * this.shake, Math.cos(s.t * 83) * 5 * this.shake);
    if (this.fade < 1) { look(this.old); g.globalAlpha = this.fade; } look(this.scene); g.globalAlpha = 1;
    const S = SCENES[this.scene];
    g.save(); g.translate(-s.x, 0);
    for (const w of s.walls) {
      if (w.x - s.x > wide + 60) continue;
      tower(g, w, w.kind, S);
      const im = storm[w.id % 2]; const sway = Math.sin(s.t * 1.4 + w.id) * 1.5; g.drawImage(im, w.x - 42, w.top - 444 + sway, 150, 460); grump(g, w.x + 33, w.top - 50 + sway, Math.max(-1, Math.min(1, (s.x + F.X - w.x) / 120)));
      if ((s.t * 0.8 + w.id * 0.37) % 1 < 0.09) { g.globalAlpha = 0.85; g.fillStyle = '#fff79a'; const X = w.x + 62, Y = w.top - 34; g.beginPath(); g.moveTo(X + 12, Y); g.lineTo(X - 6, Y + 32); g.lineTo(X + 6, Y + 30); g.lineTo(X - 2, Y + 58); g.lineTo(X + 22, Y + 22); g.lineTo(X + 10, Y + 23); g.lineTo(X + 24, Y); g.closePath(); g.fill(); g.globalAlpha = 1; }
    }
    for (const it of s.items) { const y = it.y + Math.sin(s.t * 3 + it.x) * 3; if (it.heart) heart(g, it.x, y, 15 + Math.sin(s.t * 6) * 1.5); else star(g, it.x, y, 13, Math.sin(s.t * 2.4 + it.x) * 0.3); }
    g.restore();
    const gr = g.createLinearGradient(0, F.GROUND, 0, F.H); gr.addColorStop(0, S.ground[0]); gr.addColorStop(1, S.ground[1]); g.fillStyle = gr; g.fillRect(-10, F.GROUND, wide + 20, F.H - F.GROUND + 10);
    g.fillStyle = S.ground[0]; g.beginPath(); for (let i = -1; i < wide / 15 + 2; i++) { const x = i * 15 - (s.x % 15); g.moveTo(x, F.GROUND + 3); g.lineTo(x + 6 , F.GROUND - 8 - (Math.abs(Math.floor(s.x / 15) + i) * 7) % 5); g.lineTo(x + 13, F.GROUND + 3); } g.fill();
    g.fillStyle = '#ffffff22'; g.fillRect(-10, F.GROUND + 3, wide + 20, 4);
    this.fx = puffs(this.fx, g, dt, 1);
    // Hieper selbst: neigt sich, wird platt und lang
    const mood = this.mood[1] > 0 ? this.mood[0] : s.v > 330 ? 'wow' : 'happy', im = pics[mood], z = 104, b = still ? 0 : Math.sin(this.squash * Math.PI * 2) * 0.16 * this.squash;
    { g.save(); if (s.safe && !s.over && Math.floor(s.t * 9) % 2) g.globalAlpha = 0.45; g.translate(F.X, s.y); g.rotate(this.tilt); g.scale(1 + b + this.tilt * 0.06, 1 - b); if (im.naturalWidth) g.drawImage(im, -z / 2, -z * 0.54, z, z); g.restore(); }
    if (this.flash && !still) { g.globalAlpha = this.flash * 0.35; g.fillStyle = '#fff'; g.fillRect(-10, -10, wide + 20, F.H + 20); g.globalAlpha = 1; }
    if (!s.on) { g.textAlign = 'center'; g.font = '800 25px Rubik'; g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = '#2b1230'; g.fillStyle = '#fff'; const y = 392 + Math.sin(s.t * 4) * 4; g.strokeText('Tippen zum Losfliegen', wide / 2, y); g.fillText('Tippen zum Losfliegen', wide / 2, y); }
  },
};
flight.canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); if (game === flight && !paused) flight.up(); });

/* ---------- Wolkenpuzzle ---------- */
const tiles = new Map();
/** Ein Rauchstein. m sind die Verbindungen zu seinen Nachbarn, odd wechselt die Maserung. */
function tile(k, m, odd, S) {
  const key = `${k},${m},${odd},${S}`;
  if (tiles.has(key)) return tiles.get(key);
  const c = sheet(S, S), g = c.getContext('2d'), i = Math.max(1, S * 0.035), r = S * 0.32, up = m & 1, ri = m & 2, dn = m & 4, le = m & 8;
  const x0 = le ? 0 : i, y0 = up ? 0 : i, x1 = ri ? S : S - i, y1 = dn ? S : S - i;
  g.beginPath(); g.roundRect(x0, y0, x1 - x0, y1 - y0, [up || le ? 0 : r, up || ri ? 0 : r, dn || ri ? 0 : r, dn || le ? 0 : r]); g.fillStyle = COLORS[k]; g.fill();
  g.globalCompositeOperation = 'source-atop';
  const ox = (odd & 1) * S, oy = (odd >> 1) * S; // zwei Steine breit, dadurch ohne Naht
  g.globalAlpha = 0.5; g.drawImage(SOOT, -ox, -oy, S * 2, S * 2); g.globalAlpha = 0.78; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) g.drawImage(WISP, -ox + (a - 0.42) * S * 2, -oy + (b - 0.6) * S * 2, S * 2, S * 2);
  g.globalAlpha = 1;
  const edge = (x, y, x2, y2, from) => { const f = g.createLinearGradient(x, y, x2, y2); f.addColorStop(0, from); f.addColorStop(1, `${from.slice(0, 7)}00`); g.fillStyle = f; g.fillRect(0, 0, S, S); };
  if (!up) edge(0, y0, 0, S * 0.42, '#ffffffc0'); if (!le) edge(x0, 0, S * 0.3, 0, '#ffffff50'); if (!dn) edge(0, y1, 0, S * 0.55, '#26063fb0'); if (!ri) edge(x1, 0, S * 0.72, 0, '#26063f60');
  tiles.set(key, c);
  return c;
}
function eyes(g, x, y, S, look, open) {
  for (const s of [-1, 1]) {
    const ex = x + s * S * 0.21, w = S * 0.165, h = S * 0.21 * open;
    g.fillStyle = '#fff'; g.strokeStyle = '#2b1230'; g.lineWidth = Math.max(1, S * 0.045); g.beginPath(); g.ellipse(ex, y, w, Math.max(h, 0.5), s * 0.12, 0, 7); if (open > 0.25) g.fill(); g.stroke();
    if (open > 0.25) { g.fillStyle = '#2b1230'; g.beginPath(); g.ellipse(ex + look[0] * S * 0.05, y + look[1] * S * 0.07, S * 0.085, S * 0.11 * open, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(ex + look[0] * S * 0.05 - S * 0.045, y + look[1] * S * 0.07 - S * 0.07, S * 0.05, S * 0.05); }
  }
}
function piece(g, cells, k, x, y, S, face) {
  const m = P.links(cells);
  cells.forEach(([a, b], i) => g.drawImage(tile(k, m[i], (a & 1) | ((b & 1) << 1), S), Math.round((x + a) * S), Math.round((y + b) * S)));
  if (!face) return;
  const mx = cells.reduce((n, [a]) => n + a, 0) / cells.length, my = cells.reduce((n, [, b]) => n + b, 0) / cells.length, at = cells.slice().sort((p, q) => Math.hypot(p[0] - mx, p[1] - my) - Math.hypot(q[0] - mx, q[1] - my))[0];
  eyes(g, (x + at[0] + 0.5) * S, (y + at[1] + 0.48) * S, S, face.look, face.open);
}
const PRAISE = ['', 'Puff!', 'Doppelt!', 'Dreifach!', 'Vierfach!'];

const puzzle = {
  name: 'puzzle', title: 'Wolkenpuzzle', canvas: $('board'),
  how: ['Volle Reihen lösen sich in Rauch auf und machen Hieper kleiner.', 'Wischen bewegt, Tippen dreht, schnell nach unten wischen lässt fallen.', 'Vier Reihen füllen deine Lunge. Dann pustest du zwei Reihen weg.'],
  start(level) { this.g = P.create(level); this.fx = []; this.fall = Array(P.ROWS).fill(0); this.thump = 0; this.t = 0; this.px = this.g.piece.x; this.py = -1; this.foe('angry'); this.hud(); },
  hud() {
    const g = this.g, goal = P.need(g.level), b = Math.max(record('puzzle').score, g.score);
    $('p-score').textContent = nice(g.score); $('p-level').textContent = `Level ${g.level}`; $('p-best').textContent = b ? `Rekord ${nice(b)}` : '';
    $('p-left').textContent = `Noch ${g.left} ${g.left === 1 ? 'Reihe' : 'Reihen'}`; $('p-bar').style.setProperty('--p', 1 - g.left / goal);
    $('foe').style.setProperty('--s', 0.62 + 0.38 * (g.left / goal)); $('blow').style.setProperty('--p', g.gust / P.GUST); $('blow').classList.toggle('full', g.gust >= P.GUST); $('blow').setAttribute('aria-disabled', g.gust < P.GUST);
  },
  foe(mood, s = 0) { this.back = s; $('foe').src = `img/${mood}.webp`; if (s) { const f = $('foe').parentElement; f.classList.remove('hit'); void f.offsetWidth; f.classList.add('hit'); } },
  happen(e) {
    if (!e) return;
    const g = this.g; this.thump = 1; this.py = g.piece.y - 1; this.px = g.piece.x;
    if (e.full.length) {
      e.gone.forEach(({ x, y, k }, i) => { for (let j = 0; j < 3; j++) this.fx.push({ x: x + 0.5, y: y + 0.5, vx: (Math.random() - 0.5) * 5 + (e.blow ? 7 : 0), vy: -3 - Math.random() * 7, size: 1.7, life: 0.5 + Math.random() * 0.6 + (i % 9) * 0.02, t: 0, color: COLORS[k] }); });
      let to = P.ROWS - 1; const fall = Array(P.ROWS).fill(0);
      for (let from = P.ROWS - 1; from >= 0; from--) if (!e.full.includes(from)) { fall[to] = from - to + this.fall[from]; to--; }
      this.fall = fall; buzz(e.full.length > 1 ? [20, 30, 40] : 22);
      this.foe(e.blow ? 'wow' : e.full.length > 2 ? 'dizzy' : 'ouch', 1.1); if (!e.up) pop(e.blow ? 'Pffft!' : PRAISE[e.full.length]);
    } else { buzz(8); for (const [x, y] of e.at) this.fx.push({ x: x + 0.5, y: y + 0.9, vx: (Math.random() - 0.5) * 3, vy: -0.6, size: 1, life: 0.35, t: 0, a: 0.35 }); }
    if (e.up) { pop(`Level ${g.level}`); const f = $('foe').parentElement; f.classList.add('away'); setTimeout(() => { f.classList.remove('away'); this.foe('angry'); }, 900); }
    this.hud();
    if (g.over) { this.foe('happy'); setTimeout(() => { if (game === this) finish(this, g.score, g.level); }, 800); }
  },
  key(k) {
    const g = this.g; if (paused || g.over) return;
    if (k === 'left') { if (P.move(g, -1)) buzz(5); } else if (k === 'right') { if (P.move(g, 1)) buzz(5); } else if (k === 'turn') { if (P.turn(g)) buzz(8); } else if (k === 'down') { if (P.sink(g)) { g.score++; this.hud(); } } else if (k === 'drop') this.happen(P.drop(g));
    else if (k === 'blow') { const e = P.blow(g); if (e) this.happen(e); else pop(`Noch ${P.GUST - g.gust} ${P.GUST - g.gust === 1 ? 'Reihe' : 'Reihen'}`); }
  },
  step(dt) {
    this.t += dt; this.happen(P.tick(this.g, dt));
    const p = this.g.piece, q = Math.min(1, dt * 26); this.px += (p.x - this.px) * q; this.py += (p.y - this.py) * q;
    this.fall = this.fall.map((f) => (Math.abs(f) < 0.01 ? 0 : f * Math.exp(-dt * 11))); this.thump = Math.max(0, this.thump - dt * 6);
    if (this.back > 0 && (this.back -= dt) <= 0) this.foe(this.g.grid.slice(0, 6).some((r) => r.some(Boolean)) ? 'laugh' : 'angry');
  },
  size() {
    const box = $('field'), css = Math.floor(Math.min(box.clientWidth / P.COLS, box.clientHeight / P.ROWS)), c = this.canvas;
    if (css < 1) return 0;
    if (this.css !== css) { this.css = css; c.style.width = `${css * P.COLS}px`; c.style.height = `${css * P.ROWS}px`; }
    const S = Math.round(css * Math.min(2, devicePixelRatio || 1)); if (this.S !== S) { this.S = S; tiles.clear(); c.width = S * P.COLS; c.height = S * P.ROWS; this.bg = null; }
    return S;
  },
  back2(S) { // dunkler Grund mit feinem Rauch und kaum sichtbaren Feldern
    const c = sheet(S * P.COLS, S * P.ROWS), g = c.getContext('2d'), f = g.createLinearGradient(0, 0, 0, c.height); f.addColorStop(0, '#2c1450'); f.addColorStop(1, '#150726'); g.fillStyle = f; g.fillRect(0, 0, c.width, c.height);
    g.globalAlpha = 0.09; g.drawImage(WISP, 0, 0, c.width, c.width); g.drawImage(WISP, 0, c.width, c.width, c.width); g.globalAlpha = 1; g.fillStyle = '#ffffff0b';
    for (let y = 0; y < P.ROWS; y++) for (let x = 0; x < P.COLS; x++) { g.beginPath(); g.roundRect((x + 0.07) * S, (y + 0.07) * S, S * 0.86, S * 0.86, S * 0.24); g.fill(); }
    return c;
  },
  draw(dt) {
    const S = this.size(); if (!S) return;
    const c = this.canvas, g = c.getContext('2d'), s = this.g, p = s.piece; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.bg ??= this.back2(S), 0, 0);
    if (!calm.matches) g.translate(0, Math.sin(this.thump * Math.PI) * S * 0.09);
    s.grid.forEach((row, y) => row.forEach((q, x) => { if (q) g.drawImage(tile(q.k, q.m, (x & 1) | ((y & 1) << 1), S), x * S, Math.round((y + this.fall[y]) * S)); }));
    if (!s.over) {
      const land = P.landing(s); if (land > p.y) { g.globalAlpha = 0.24; piece(g, p.cells, p.k, p.x, land, S); g.globalAlpha = 1; }
      const near = land - p.y < 2; piece(g, p.cells, p.k, this.px, Math.min(this.py, land), S, { look: [Math.sin(this.t * 1.7) * 0.7, 1], open: this.t % 3.1 < 0.12 ? 0.1 : near ? 1.12 : 1 });
    }
    g.setTransform(1, 0, 0, 1, 0, 0); this.fx = puffs(this.fx, g, dt, S);
    const n = $('next'), ng = n.getContext('2d'); fit(n); const q = P.PIECES[s.next], xs = q.cells.map(([a]) => a), ys = q.cells.map(([, b]) => b), w = Math.max(...xs) + 1, h = Math.max(...ys) - Math.min(...ys) + 1, T = Math.floor(Math.min(n.width / 4, n.height / 2));
    if (this.nextShown !== `${s.next},${T}`) { this.nextShown = `${s.next},${T}`; ng.setTransform(1, 0, 0, 1, 0, 0); ng.clearRect(0, 0, n.width, n.height); ng.translate(Math.round(n.width - w * T), Math.round((n.height - h * T) / 2)); piece(ng, q.cells, s.next, 0, -Math.min(...ys), T, { look: [-1, 0], open: 1 }); }
  },
};
{ // Wischen und Tippen auf dem Feld
  let d = null; const c = puzzle.canvas;
  c.addEventListener('pointerdown', (e) => { e.preventDefault(); c.setPointerCapture(e.pointerId); d = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp, moved: false, p: puzzle.g?.piece }; });
  c.addEventListener('pointermove', (e) => {
    if (!d || d.p !== puzzle.g.piece) return; // ein neues Teil braucht einen neuen Finger
    const S = puzzle.css, dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.abs(dx) >= S * 0.8 && Math.abs(dx) > Math.abs(dy)) { puzzle.key(dx > 0 ? 'right' : 'left'); d.x += Math.sign(dx) * S * 0.8; d.y = e.clientY; d.moved = true; }
    else if (dy >= S * 0.9 && e.timeStamp - d.t > 180) { puzzle.key('down'); d.y += S * 0.9; d.x = e.clientX; d.moved = true; }
  });
  c.addEventListener('pointerup', (e) => {
    if (!d) return;
    const dx = e.clientX - d.x0, dy = e.clientY - d.y0, ms = e.timeStamp - d.t, same = d.p === puzzle.g.piece;
    if (same && dy > 45 && dy > Math.abs(dx) * 1.5 && dy / ms > 0.45) puzzle.key('drop'); else if (!d.moved && Math.hypot(dx, dy) < 14 && ms < 400) puzzle.key('turn');
    d = null;
  });
  c.addEventListener('pointercancel', () => { d = null; });
  let hold = 0; const stop = () => { clearTimeout(hold); hold = 0; };
  for (const b of document.querySelectorAll('[data-key]')) {
    const k = b.dataset.key, slide = k === 'left' || k === 'right';
    b.addEventListener('pointerdown', () => { puzzle.key(k); if (slide) { stop(); const again = () => { puzzle.key(k); hold = setTimeout(again, 60); }; hold = setTimeout(again, 210); } });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, stop);
    b.addEventListener('click', (e) => { if (e.detail === 0) puzzle.key(k); }); // Tastatur und Vorlesehilfe
  }
}

/* ---------- Drumherum ---------- */
const GAMES = { flight, puzzle };
let game = null, paused = true, last = 0;
// Kommt sie aus einem Hieper hierher, geht es danach dort weiter
let waiting = false, came = false;
try { waiting = !!sessionStorage.getItem(G.FIGHT); came = !!sessionStorage.getItem('hieper.from'); } catch { /* einfach so gespielt */ }
const events = () => { try { return JSON.parse(localStorage.getItem('hieper.v1'))?.events ?? []; } catch { return []; } };
const paid = () => G.left(events(), Date.now(), localStorage.getItem(G.PLAYED) ?? '');
/** Merkt die Runde für die App vor. Liefert die Punkte dafür. */
function book(name) {
  try {
    const plus = paid() > 0, old = JSON.parse(localStorage.getItem(G.PLAYED)) ?? [], t = Date.now();
    localStorage.setItem(G.PLAYED, JSON.stringify([...old, { id: `g${t.toString(36)}${Math.random().toString(36).slice(2, 6)}`, t, game: name }].slice(-20)));
    return plus ? POINTS.game : 0;
  } catch { return 0; }
}
const home = () => (came && history.length > 1 ? history.back() : location.replace('./'));
function show(id) { for (const m of ['menu', 'flight', 'puzzle']) $(m).hidden = m !== id; }
function menu() {
  game = null; paused = true; $('card').close(); show('menu');
  let n = 0; try { n = paid(); } catch { /* ohne Speicher */ }
  $('m-title').textContent = waiting ? 'Komm, wir spielen ihn weg' : 'Zeit für ein Spiel';
  $('m-text').textContent = n ? `Heute ${n === 1 ? 'bringt noch eine Runde' : `bringen noch ${n} Runden`} je ${POINTS.game} Punkte.` : 'Punkte gibt es morgen wieder, Rekorde immer.';
  $('m-home').textContent = waiting ? 'Zurück zum Hieper' : 'Zurück zur App';
  for (const b of document.querySelectorAll('[data-best]')) { const r = record(b.dataset.best); b.textContent = r.score ? `Rekord ${nice(r.score)}` : ''; }
  deco();
}
function deco() { // ein paar Steine für die Karte im Menü
  const c = $('deco'); if (!c.clientWidth) return; fit(c); const g = c.getContext('2d'), S = Math.round(c.height / 7.6); g.clearRect(0, 0, c.width, c.height); g.translate(c.width - S * 6.4, S * 0.4);
  for (const [k, x, y] of [[4, 0.6, 0], [2, 3.4, 0.6], [6, 1.2, 2.1], [1, 4.1, 3.1]]) piece(g, P.PIECES[k].cells, k, x, y, S, { look: [-0.6, 0.6], open: 1 });
  g.setTransform(1, 0, 0, 1, 0, 0);
}
function card(html) { const c = $('card'); c.innerHTML = html; if (!c.open) c.showModal(); }
function open(name) {
  game = GAMES[name]; paused = true; show(name); const r = record(name); game.start(1);
  card(`<img src="img/${name === 'flight' ? 'happy' : 'angry'}.webp" alt=""><h2>${game.title}</h2><ul>${game.how.map((t) => `<li>${t}</li>`).join('')}</ul><button class="big" data-act="play" data-v="${r.level}">${r.level > 1 ? `Weiter ab Level ${r.level}` : 'Los'}</button>${r.level > 1 ? '<button data-act="play" data-v="1">Bei Level 1 anfangen</button>' : ''}<button class="link" data-act="menu">Zurück</button>`);
}
function play(level) { $('card').close(); game.start(level); paused = false; game.canvas.focus({ preventScroll: true }); }
function pause() { if (!game || paused || game.g.over) return; paused = true; card('<img src="img/sleep.webp" alt=""><h2>Pause</h2><p>Atme einmal tief durch.</p><button class="big" data-act="resume">Weiter</button><button data-act="menu">Beenden</button>'); }
function resume() { $('card').close(); paused = false; }
function finish(which, score, level) {
  const old = record(which.name).score, fresh = keep(which.name, score, level); const plus = score > 0 ? book(which.name) : 0; paused = true; which.shown = null;
  card(`<img src="img/${fresh ? 'love' : 'happy'}.webp" alt=""><h2>${fresh && old ? 'Neuer Rekord!' : 'Gut gespielt!'}</h2><div class="num">${nice(score)}</div>${fresh ? '' : `<p>Dein Rekord: ${nice(old)}</p>`}<p>Du warst bis Level ${level} dabei.${plus ? ` Das bringt dir ${plus} Punkte.` : ''}</p>${waiting ? '<button class="big" data-act="home">Wie stark ist er noch?</button>' : ''}<button class="${waiting ? '' : 'big'}" data-act="play" data-v="${level}">Nochmal ab Level ${level}</button>${level > 1 ? '<button data-act="play" data-v="1">Bei Level 1 anfangen</button>' : ''}<button class="link" data-act="menu">${waiting ? 'Anderes Spiel' : 'Fertig'}</button>`);
}
const ACT = { home, pause, resume, menu, play: (v) => play(Number(v) || 1) };
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-act]'), t = e.target.closest('[data-game]');
  if (a) ACT[a.dataset.act]?.(a.dataset.v); else if (t) open(t.dataset.game);
});
$('card').addEventListener('cancel', (e) => { e.preventDefault(); $('card').querySelector('[data-act=resume],[data-act=menu]')?.click(); });
addEventListener('keydown', (e) => {
  if (!game || paused) return;
  if (e.key === 'Escape') return pause();
  if (e.target.closest?.('button')) return;
  if (game === flight) { if ([' ', 'ArrowUp', 'Enter'].includes(e.key) && !e.repeat) { e.preventDefault(); flight.up(); } return; }
  const k = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'turn', ArrowDown: 'down', ' ': 'drop', p: 'blow' }[e.key];
  if (k) { e.preventDefault(); puzzle.key(k); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
addEventListener('resize', () => { if (!game) deco(); });
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (game) { if (!paused) game.step(dt); game.draw(paused ? 0 : dt); }
  requestAnimationFrame(loop);
}
gummi(); menu(); requestAnimationFrame(loop);
