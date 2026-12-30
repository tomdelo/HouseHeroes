// Macht einen Hieper lebendig: Federung, Blick, Eigenleben und Reaktionen auf Finger.
import { KEYS, setMood, shape } from './monster.js';
import { ROOM, STILL, painter } from './smoke.js';

const NS = 'http://www.w3.org/2000/svg';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const any = (list) => list[Math.floor(Math.random() * list.length)];

/** Welche Stelle wurde getroffen? Koordinaten in der Zeichenfläche 200 x 210. */
export function zone(x, y) {
  if (y < 50) return 'curl';
  if (y > 174) return 'ember';
  if (x < 40 || x > 160) return 'hand';
  if (Math.hypot(x - 77, y - 115) < 18 || Math.hypot(x - 123, y - 115) < 18) return 'eye';
  return y > 150 ? 'belly' : 'cheek';
}

/** Eine gedämpfte Feder, ein Rechenschritt. Bleibt auch bei langen Pausen stabil. */
export function spring(s, dt, k = 170, c = 13) {
  const n = Math.ceil(dt / 0.008), h = dt / n;
  for (let i = 0; i < n; i++) { s.v += (k * (s.to - s.x) - c * s.v) * h; s.x += s.v * h; }
  return s.x;
}

export const REACTIONS = {
  curl: { mood: 'ouch', say: ['Heiß! Das ist Glut!', 'He, meine Rauchfahne!', 'Puh, jetzt qualmt es.'] },
  eye: { mood: 'ouch', say: ['Autsch, mein Auge!', 'He, ich sehe dich!'] },
  belly: { mood: 'laugh', say: ['Hihi, das kitzelt!', 'Nicht der Bauch!', 'Hör auf, ich platze!'] },
  cheek: { mood: 'happy', say: ['Na du?', 'Stups!', 'Du bist stärker als ich.', 'Schön, dass du da bist.', 'Zieh mal an mir.', 'Streicheln geht auch.'] },
  hand: { mood: 'happy', say: ['Schlag ein!', 'High Five!', 'Gutes Team, wir zwei.'] },
  ember: { mood: 'wow', say: ['Hopp!', 'Vorsicht, Glut!'] },
  love: { mood: 'love', say: ['Mmh, weiter so.', 'Das tut gut.'], ms: 2600 },
  fling: { mood: 'wow', say: ['Huiii!', 'Nochmal!', 'Boing!'] },
  dizzy: { mood: 'dizzy', say: ['Mir dreht sich alles.', 'Pause, mir ist schwindelig.'], ms: 3600 },
  wake: { mood: 'wow', say: ['Huch, wer weckt mich?', 'Bin wach, bin wach!'] },
  sneeze: { mood: 'ouch', say: ['Hatschi!'], ms: 1100 },
};

const SHAPES = {
  puff: '<image href="img/puff.webp" x="-13" y="-13" width="26" height="26"/>',
  heart: '<path d="M0 9C-14 0-10-10-4-9-1-9 0-6 0-5 0-6 1-9 4-9 10-10 14 0 0 9z" class="heart"/>',
  star: '<path d="M0-9l2.700 6 6.300.6-4.700 4.200L5.700 8 0 4.700-5.700 8l1.400-6.200L-9-2.400l6.300-.6z" class="star"/>',
  spark: '<path d="M0-4L1.200-1 4 0 1.200 1 0 4-1.200 1-4 0-1.200-1z" class="coal"/>',
  ring: '<path d="M-12 0C-12-8 12-8 12 0 12 7-10 8-12 1" class="smokering"/>',
  drop: '<path d="M0-6q6 8 0 11-6-3 0-11z" class="drop"/>',
};

/* Ein Rauchzeichner für die ganze App. Er zieht dorthin um, wo der Hieper gerade lebt. */
let brush = null, lost = null, res = 1.6;
const born = performance.now();
function takeBrush(frame) {
  if (brush === null) {
    const canvas = document.createElement('canvas');
    canvas.addEventListener('webglcontextlost', () => { lost = canvas.parentNode; canvas.remove(); if (brush?.canvas === canvas) brush = null; });
    // Die Malfläche ragt weit über das Standbild hinaus, beide liegen deckungsgleich
    const pc = (x) => `${(x / STILL[2]) * 100}%`;
    Object.assign(canvas.style, { left: pc(ROOM[0] - STILL[0]), top: pc(ROOM[1] - STILL[1]), width: pc(ROOM[2]), height: pc(ROOM[3]) });
    const paint = painter(canvas, ROOM);
    brush = paint ? { canvas, paint } : false; // false: geht auf diesem Gerät nicht, das Standbild bleibt
  }
  if (brush) { frame.prepend(brush.canvas); fitBrush(); }
  return brush;
}
function fitBrush() {
  const { canvas } = brush, px = clamp(Math.round(canvas.parentNode.clientWidth * Math.min(devicePixelRatio, res)), 120, 900) / STILL[2], w = Math.round(px * ROOM[2]);
  if (canvas.width !== w) { canvas.width = w; canvas.height = Math.round(px * ROOM[3]); }
}

const TAPS = ['curl', 'eye', 'belly', 'cheek', 'hand', 'ember', 'wake', 'love'];

/**
 * touch: reagiert auf Finger, idle: macht von allein etwas, entrance: Auftritt nach dem Sieg,
 * say(text): zeigt eine Sprechblase, buzz(muster): vibriert, shake: Schütteln macht schwindelig.
 */
export function live(el, { touch = true, idle = true, entrance = '', say = () => {}, buzz = () => {}, shake = false, quote = null } = {}) {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const stage = el.closest('.stage'), svg = el.querySelector('svg'), base = [...el.classList].find((c) => !['monster', 'sporty', 'live'].includes(c));
  const off = new AbortController(), on = (el, type, fn) => el.addEventListener(type, fn, { signal: off.signal, passive: true });
  const $ = (q) => svg.querySelector(q);
  const p = Object.fromEntries(['x', 'y', 'r', 'q', 'lx', 'ly', 'al', 'ar', 'brow', 'touch', 'talk', 'gone'].map((k) => [k, { x: 0, v: 0, to: 0 }]));
  const features = Object.fromEntries(Object.entries(shape(base)).map(([k, x]) => [k, { x, v: 0, to: x }]));
  const mold = () => { const to = shape(mood); for (const k of KEYS) features[k].to = to[k]; };
  const tint = (name) => { svg.style.color = `var(--${name})`; const c = getComputedStyle(svg).color.match(/[\d.]+/g).slice(0, 3).map((x) => x / 255); svg.style.color = ''; return c; };
  const look = { rim: tint('field2'), band: tint('won') }, size = () => parseFloat(el.style.getPropertyValue('--s')) || 1;
  const finger = [-99, -99];
  const timers = new Set();
  let mood = base, last = 0, frame = 0, blinkAt = 0, blink = 0, idleAt = 0, hands = 0, holdLook = 0, busy = 0, back = null, stopped = false;

  const later = (ms, fn) => { const t = setTimeout(() => { timers.delete(t); if (!stopped && el.isConnected) fn(); }, ms); timers.add(t); return t; };
  const face = (m) => { if (m !== mood) { mood = m; setMood(el, m); mold(); } };
  const push = (o) => { if (!calm) for (const k in o) p[k].v += o[k]; };
  const aim = (o) => { for (const k in o) p[k].to = o[k]; };

  function fx(type, x, y, { dx = 0, dy = -40, ms = 1100, from = 0.4, to = 1.2, spin = 0 } = {}) {
    const box = $('.fx');
    if (calm || !box || box.childElementCount > 36) return;
    const g = document.createElementNS(NS, 'g');
    g.innerHTML = SHAPES[type];
    box.append(g);
    const at = (a, b, k, r) => `translate(${a}px,${b}px) scale(${k}) rotate(${r}deg)`;
    g.animate([{ transform: at(x, y, from, 0), opacity: 1 }, { opacity: 0.9, offset: 0.6 }, { transform: at(x + dx, y + dy, to, spin), opacity: 0 }], { duration: ms, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => g.remove();
  }
  const burst = (type, x, y, n, reach = 60) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + Math.random(); fx(type, x, y, { dx: Math.cos(a) * reach, dy: Math.sin(a) * reach, spin: 200 * (Math.random() - 0.5), ms: 700 + Math.random() * 500 }); } };

  function settle(ms) { // zurück zur Grundstimmung, ein geweckter Hieper gähnt vorher
    clearTimeout(back); timers.delete(back);
    back = later(ms, () => {
      if (base !== 'sleep') return face(base);
      face('happy');
      back = later(4200, () => { face('yawn'); push({ q: -1.6 }); back = later(1500, () => face('sleep')); });
    });
  }
  function react(name) {
    const r = REACTIONS[name], ms = r.ms ?? 1700;
    face(r.mood); busy = performance.now() + ms; // Beim Antippen motiviert er meistens, ab und zu kommt der freche Spruch zur Stelle
    say((TAPS.includes(name) && Math.random() < 0.85 && quote?.()) || any(r.say)); settle(ms); for (let i = 0; i < 5; i++) later(i * 130, () => push({ talk: i % 2 ? -5 : 5 }));
    if (name === 'curl') { push({ gone: 5, q: 3 }); burst('spark', 100, 30, 9, 46); for (let i = 0; i < 5; i++) later(i * 90, () => fx('puff', 104, 24, { dx: 40 * (Math.random() - 0.5), dy: -50, ms: 1500 })); buzz([20, 30, 40]); }
    if (name === 'eye') { push({ x: 160, q: 3 }); buzz(35); }
    if (name === 'belly') { for (let i = 0; i < 7; i++) later(i * 110, () => push({ q: i % 2 ? 2.6 : -2.6, r: i % 2 ? 60 : -60 })); buzz([15, 40, 15, 40, 15, 40, 15]); }
    if (name === 'cheek') { push({ q: 3.2, y: -120 }); buzz(20); }
    if (name === 'hand') { push({ y: -190, al: -700, ar: 700 }); burst('star', 176, 84, 7, 44); buzz([30, 40, 60]); }
    if (name === 'ember') { push({ y: -420 }); burst('spark', 100, 180, 8, 50); buzz(30); }
    if (name === 'fling') { buzz([20, 60, 20]); burst('puff', 100, 186, 6, 60); }
    if (name === 'dizzy') { for (let i = 0; i < 8; i++) later(i * 260, () => push({ r: i % 2 ? 130 : -130 })); buzz([40, 60, 40, 60, 40]); }
    if (name === 'wake') { push({ y: -260, q: -3 }); buzz(30); }
    if (name === 'sneeze') { push({ q: 5, y: -90, gone: 6 }); fx('ring', 100, 146, { dy: 30, dx: 40, to: 3.4, ms: 1500 }); burst('puff', 100, 140, 6, 58); }
  }

  /* ---------- Eigenleben ---------- */
  const glance = (x, y, ms) => { holdLook = performance.now() + ms; aim({ lx: x, ly: y }); };
  const ANTICS = base === 'sleep' && !entrance ? [
    () => { push({ q: -2.2 }); later(700, () => push({ q: 2.6 })); fx('puff', 112, 124, { dx: 34, dy: -26, ms: 1700 }); }, // schnarcht kräftig
    () => push({ r: 90, al: 120 }), () => push({ gone: 1.6 }),
    () => { push({ q: 2 }); fx('puff', 100, 24, { dy: -46, ms: 1900 }); },
  ] : [
    () => { glance(-6, 1, 900); later(950, () => glance(6, 0, 900)); },
    () => { glance(0, -6, 1100); aim({ brow: -5 }); later(1100, () => aim({ brow: 0 })); },
    () => { push({ y: -300 }); later(420, () => push({ y: -230 })); },
    () => { push({ ar: 500 }); later(260, () => push({ ar: 420 })); later(520, () => push({ ar: 420 })); },
    () => { push({ gone: 2.4, q: 2 }); fx('ring', 104, 26, { dy: -38, to: 2, ms: 1700 }); later(350, () => fx('ring', 104, 26, { dy: -44, to: 2, ms: 1900 })); },
    () => { push({ r: 120 }); later(300, () => push({ r: -220 })); later(620, () => push({ r: 120 })); },
    () => react('sneeze'),
  ];

  /* ---------- Bild für Bild ---------- */
  function step(now) {
    if (stopped) return;
    if (!el.isConnected) return stop();
    frame = requestAnimationFrame(step);
    if (document.hidden) { last = now; return; }
    const dt = clamp((now - last) / 1000, 0.001, 0.05); last = now;
    if (idle && now > idleAt) { if (idleAt && now > busy && !held) any(ANTICS)(); idleAt = now + 3200 + Math.random() * 4200; }
    if (now > blinkAt) { blink = now; blinkAt = now + 1800 + Math.random() * 3800; }
    if (now > holdLook && !held) aim({ lx: Math.sin(now / 1700) * 1.5, ly: Math.cos(now / 2300) });

    // Die Hände hinken dem Körper hinterher
    p.al.v += p.y.v * 7 * dt; p.ar.v -= p.y.v * 7 * dt;
    for (const k in p) spring(p[k], dt, ...({ x: [150, 11], y: [130, 8], q: [260, 11], r: [140, 9], lx: [220, 26], ly: [220, 26], brow: [220, 24], touch: [90, 18], talk: [300, 16], gone: [70, 11] }[k] ?? [120, 8]));
    for (const k of KEYS) spring(features[k], dt, 130, 17);
    if (p.y.x > 0 && !held) { if (p.y.v > 60) { p.q.v += p.y.v / 75; if (p.y.v > 170) { fx('puff', 60, 190, { dx: -34, dy: -6, ms: 700 }); fx('puff', 140, 190, { dx: 34, dy: -6, ms: 700 }); } } p.y.x = 0; p.y.v *= -0.25; }
    // Bewegt er sich, wird jedes Bild gezeichnet, in Ruhe reicht jedes zweite. Das spart Akku.
    const wild = held || now < busy || now - blink < 220 || Math.abs(p.x.v) + Math.abs(p.y.v) > 12;
    if (now - drawn < (wild ? 14 : 30)) return;
    if (wild && now - drawn < 200) { slow += now - drawn; if (++count === 40) { if (slow / 40 > 26 && res > 1) { res = Math.max(1, res * 0.8); if (brush) fitBrush(); } slow = count = 0; } } else slow = count = 0;
    drawn = now; draw(now);
  }
  let drawn = 0, slow = 0, count = 0, mine = null;
  function draw(now) {
    if (brush === null && lost === smoke) mine = takeBrush(smoke); // Android hat den Zeichner weggeräumt
    if (!mine || mine.canvas.parentNode !== smoke) return; // er lebt gerade woanders, hier steht das Bild
    const g = (k, a, b) => clamp(p[k].x, a, b), idleSlow = mood === 'sleep' ? 1500 : mood === 'angry' ? 520 : 800, U = 1.25; // U: von 200 x 210 in Raucheinheiten
    const m = Object.fromEntries(KEYS.map((k) => [k, features[k].x]));
    m.brow += p.brow.x;
    mine.paint({
      x: p.x.x * U, y: Math.min(p.y.x, 14) * U, r: (g('r', -28, 28) * Math.PI) / 180, vx: p.x.v * U + p.r.v * 2,
      q: clamp(p.q.x + Math.sin(now / idleSlow) * (mood === 'sleep' ? 0.026 : 0.016), -0.28, 0.28),
      lx: g('lx', -9, 9) / 7, ly: g('ly', -8, 8) / 7, fx: finger[0], fy: finger[1], touch: clamp(p.touch.x, 0, 1.2),
      blink: 1 - Math.sin(clamp((now - blink) / 180, 0, 1) * Math.PI),
      left: g('al', -60, 60) * 0.7, right: -g('ar', -60, 60) * 0.7 + (mood === 'happy' ? Math.sin(now / 130) * 9 : 0),
      talk: p.talk.x + (mood === 'laugh' ? Math.sin(now / 70) * 0.1 : 0),
      gone: (1 - size()) * 0.75 + Math.max(0, p.gone.x), band: el.classList.contains('sporty') ? 1 : 0,
    }, m, look, 3 + (now - born) / 1000);
  }

  /* ---------- Finger ---------- */
  let held = null, taps = [], pull = 1;
  // Auf schmalen Geräten lässt er sich weniger weit ziehen, damit er nicht am Bildschirmrand verschwindet
  const roomy = () => clamp((innerWidth / 2 / ((smoke.clientWidth * size()) / 280) - 142) / 92, 0.3, 1);
  const spot = (e) => {
    const m = svg.getScreenCTM();
    if (!m) return [100, 120];
    const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()), s = size();
    return [100 + (q.x - 100) / s, 190 + (q.y - 190) / s];
  };
  const watch = (e) => { const [x, y] = spot(e); glance(clamp((x - 100) / 14, -8, 8), clamp((y - 115) / 16, -7, 7), 1600); finger[0] = 120 + (x - 100) * 1.25; finger[1] = 216 + (y - 190) * 1.25; };
  function tap(name) {
    const now = performance.now();
    taps = [...taps.filter((t) => now - t < 1900), now];
    if (taps.length >= 6) { taps = []; return react('dizzy'); }
    if (mood === 'dizzy' && now < busy) return push({ r: 120 });
    react(mood === 'sleep' ? 'wake' : name);
  }
  if (!calm || touch) on(document, 'pointerdown', (e) => { if (!held) watch(e); });
  if (!calm) on(document, 'pointermove', (e) => { if (!held) watch(e); });
  if (touch && stage) {
    on(stage, 'pointerdown', (e) => {
      if (held) return;
      const [x, y] = spot(e);
      held = { id: e.pointerId, x, y, px: x, dir: 0, turns: 0, far: 0, love: false, heart: 0 };
      pull = roomy();
      try { stage.setPointerCapture(e.pointerId); } catch { /* Finger schon weg */ }
      watch(e); aim({ q: 0.07, touch: 1 });
    });
    on(stage, 'pointermove', (e) => {
      const h = held;
      if (h?.id !== e.pointerId) return;
      const [x, y] = spot(e), dx = x - h.x, dy = y - h.y, step = x - h.px;
      h.far = Math.max(h.far, Math.hypot(dx, dy));
      if (Math.abs(step) > 12) { const dir = Math.sign(step); if (h.dir && dir !== h.dir) h.turns++; h.dir = dir; h.px = x; }
      watch(e);
      if (h.turns >= 3 && !calm || h.turns >= 3 && !h.love) {
        if (!h.love) { h.love = true; react('love'); }
        settle(1500); busy = performance.now() + 1500;
        aim({ x: clamp(dx * 0.12, -10, 10), r: clamp(dx * 0.12, -9, 9), q: 0.05, y: 0 });
        if (performance.now() > h.heart) { h.heart = performance.now() + 170; fx('heart', x, y - 10, { dx: 30 * (Math.random() - 0.5), dy: -56, ms: 1300 }); buzz(8); }
      } else if (h.far > 12) aim({ x: clamp(dx * 0.4, -34, 34) * pull, y: clamp(dy * 0.35, -36, 14), r: clamp(dx * 0.16, -16, 16) * pull, q: clamp(dy * 0.0024 - Math.abs(dx) * 0.0004, -0.24, 0.2), al: clamp(-dy * 0.3, -30, 30), ar: clamp(dy * 0.3, -30, 30) });
    });
    const release = (e) => {
      const h = held;
      if (h?.id !== e.pointerId) return;
      held = null;
      aim({ x: 0, y: 0, r: 0, q: 0, al: 0, ar: 0, touch: 0 });
      if (e.type === 'pointercancel' || h.love) return;
      if (h.far < 14) return tap(zone(h.x, h.y));
      if (h.far > 34) { push({ y: Math.min(-160, p.y.x * 8), x: -p.x.x * 9, r: -p.r.x * 9 }); react('fling'); }
    };
    on(stage, 'pointerup', release); on(stage, 'pointercancel', release);
    let lastUp = -1e9;
    on(stage, 'pointerup', () => { lastUp = performance.now(); });
    on(stage, 'click', () => { if (performance.now() - lastUp > 600) tap(any(['cheek', 'belly', 'hand', 'ember'])); }); // Tastatur und Vorlesehilfe
  }
  if (shake) {
    let hits = [];
    on(window, 'devicemotion', (e) => {
      const a = e.accelerationIncludingGravity, now = performance.now();
      if (!a || Math.hypot(a.x, a.y, a.z) < 23 || now < busy) return;
      hits = [...hits.filter((t) => now - t < 1200), now];
      if (hits.length >= 5) { hits = []; react('dizzy'); }
    });
  }

  function stop() { stopped = true; cancelAnimationFrame(frame); off.abort(); for (const t of timers) clearTimeout(t); timers.clear(); }
  let side = 1;
  const api = {
    react, stop,
    /** Treffer durch eine Wiederholung. */
    hit(strength = 1) {
      side = -side;
      face('ouch'); settle(420);
      push({ x: 230 * side * strength, r: 170 * side * strength, q: 3.4 * strength, gone: 6 * strength });
      burst('puff', 100 - 40 * side, 110, 4, 52); fx('star', 100 - 50 * side, 80, { dx: -40 * side, dy: -40, spin: 160 }); fx('drop', 100 + 40 * side, 70, { dx: 30 * side, dy: 30 });
    },
  };
  const smoke = el.querySelector('.smoke');
  if (!calm) {
    el.classList.add('live');
    mine = takeBrush(smoke); draw(performance.now()); // sofort zeichnen, damit nichts flackert
    frame = requestAnimationFrame((t) => { last = t; step(t); });
    if (entrance === 'poof') {
      face('dizzy');
      for (let i = 0; i < 4; i++) later(i * 220, () => push({ r: i % 2 ? 150 : -150 }));
      later(1000, () => { burst('puff', 100, 110, 12, 110); burst('star', 100, 110, 8, 120); push({ y: -340, q: -4, gone: 9 }); face('sleep'); });
    }
  }
  return api;
}
