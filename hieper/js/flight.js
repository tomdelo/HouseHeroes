// Hieper flieg, nur die Regeln. Ohne DOM. Die Welt ist immer 640 hoch, gezeichnet wird in play.js.
export const H = 640, GROUND = 588, X = 96, R = 23, W = 66; // R: Größe zum Anstoßen, kleiner als er aussieht. W: Breite der Hindernisse
const GRAVITY = 1250, LIFT = -395, HEARTS = 3, PER_LEVEL = 8;

export const gap = (level) => Math.max(158, 232 - level * 10);
export const speed = (level) => Math.min(265, 138 + level * 11);
const spacing = (level) => W + 2 * R + speed(level) * Math.max(0.92, 1.12 - level * 0.02); // immer etwa eine Sekunde Zeit bis zur nächsten Lücke

export function create(level = 1, random = Math.random) {
  return { y: 290, v: 0, x: 0, t: 0, on: false, over: false, hearts: HEARTS, safe: 0, score: 0, stars: 0, passed: 0, left: PER_LEVEL, level, walls: [], items: [], nextWall: 520, last: 300, id: 0, random };
}
export function flap(g) { if (g.over) return false; g.on = true; g.v = LIFT; return true; }

function build(g, wide) {
  while (g.nextWall < g.x + wide + 200) {
    const h = gap(g.level), min = 60 + h / 2, max = GROUND - 70 - h / 2;
    const c = Math.max(min, Math.min(max, g.last + (g.random() * 2 - 1) * 140)), x = g.nextWall, step = spacing(g.level);
    g.walls.push({ id: ++g.id, x, top: c - h / 2, bottom: c + h / 2, kind: Math.floor(g.random() * 3) });
    // Sterne liegen auf dem Weg: einer in der Lücke, manchmal ein Bogen davor
    g.items.push({ id: ++g.id, x: x + W / 2, y: c, heart: g.hearts < HEARTS && g.random() < 0.22 });
    if (g.random() < 0.55) for (const f of [0.38, 0.52, 0.66]) g.items.push({ id: ++g.id, x: x - step + W / 2 + step * f, y: g.last + (c - g.last) * f });
    g.last = c; g.nextWall += step;
  }
}
const hit = (g, w) => {
  const px = g.x + X, near = Math.max(w.x, Math.min(px, w.x + W)), dx = px - near;
  if (Math.abs(dx) >= R) return false;
  const reach = Math.sqrt(R * R - dx * dx);
  return g.y - reach < w.top || g.y + reach > w.bottom;
};

/** Ein Schritt. Liefert Ereignisse: pass, star, heart, hit, level, over. */
export function tick(g, dt, wide = 360) {
  const out = [];
  g.t += dt;
  if (!g.on) { g.y = 290 + Math.sin(g.t * 2.6) * 10; build(g, wide); return out; }
  if (g.over) { g.v += GRAVITY * dt; g.y = Math.min(GROUND - R, g.y + g.v * dt); return out; }
  g.v = Math.min(560, g.v + GRAVITY * dt); g.y += g.v * dt; g.x += speed(g.level) * dt; g.safe = Math.max(0, g.safe - dt);
  if (g.y < R) { g.y = R; g.v = Math.max(0, g.v); }
  build(g, wide);
  const floor = g.y > GROUND - R;
  if (floor) { g.y = GROUND - R; g.v = LIFT * 1.05; } // er federt vom Boden wieder hoch
  if (!g.safe && (floor || g.walls.some((w) => hit(g, w)))) {
    g.hearts--; g.safe = 1.8; out.push('hit');
    if (g.hearts <= 0) { g.over = true; g.v = -260; out.push('over'); return out; }
  }
  for (const w of g.walls) if (!w.passed && w.x + W < g.x + X - R) {
    w.passed = true; g.passed++; g.left--; g.score += 10; out.push('pass');
    if (g.left <= 0) { g.level++; g.left = PER_LEVEL; g.score += 50; out.push('level'); }
  }
  for (const s of g.items) if (!s.got && Math.hypot(s.x - g.x - X, s.y - g.y) < R + 20) {
    s.got = true;
    if (s.heart) { g.hearts = Math.min(HEARTS, g.hearts + 1); out.push('heart'); } else { g.stars++; g.score += 5; out.push('star'); }
  }
  g.walls = g.walls.filter((w) => w.x > g.x - 160); g.items = g.items.filter((s) => !s.got && s.x > g.x - 60);
  return out;
}
