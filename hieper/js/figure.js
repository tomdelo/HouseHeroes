// Die Trainerin: eine gezeichnete Person, die jede Übung vormacht.
//
// Jede Übung besteht aus Haltungen (Keyframes). Angegeben werden nur Hüfte,
// Neigung, Füße und Hände, Knie und Ellbogen rechnet joint() aus. So bleiben alle
// Gliedmaßen gleich lang und die Proportionen natürlich. scene() liefert einfache Formen (Linien, Kreise,
// Flächen) für die Umgebung. Die Person selbst zeichnet person.js räumlich, die flache Fassung hier springt ein,
// solange das nicht bereit ist oder das Gerät kein WebGL kann.
//
// Koordinaten: Bühne 240 x 215, Boden bei y = 199, Knöchel im Stand bei y = 194.
import { EDGE, trainer } from './person.js';

export const W = 240, H = 215, GROUND = 199;
export const BONES = { torso: 47, thigh: 36, shin: 36, upper: 26, fore: 26 };

// Endet eine Farbe auf _S, ist sie der Schattenton. 2 = ferner Arm oder fernes Bein.
const INK = '#2b1a1f', SKIN = '#e0a684', SKIN_S = '#c98a68', SKIN2 = '#c08464', SKIN2_S = '#a96f52', LIP = '#c0665f', IRIS = '#5a7a4a',
  TOP = '#1aa79c', TOP_S = '#128279', TOP2 = '#117c73', TOP2_S = '#0c635c', LEGS = '#39425f', LEGS_S = '#2a3149', LEGS2 = '#282f47', LEGS2_S = '#1f2538',
  HAIR = '#4b2c20', HAIR_S = '#3d2319', HAIR_L = '#76482f', SHOE = '#ff6b57', SHOE_S = '#cf4f3f',
  PROP = '#d3c8df', PROP2 = '#ab9abd', SHADOW = '#b7a8c8', MOVE = '#ff6b57', WATER = '#6fc3ee';

// n = naher, f = ferner Arm oder Bein (seitlich). Von vorn: n = links, f = rechts im Bild.
// ms = Zeit bis zu dieser Haltung, hold = so lange halten, cap = Ansage dabei.
const stand = { hip: [110, 123], lean: 2, nf: [112, 194], ff: [107, 194], nh: [117, 121], fh: [109, 121] };
const front = { hip: [120, 122.2], lean: 0, nf: [108, 194], ff: [132, 194], nh: [97, 119], fh: [143, 119] };
const sit = { hip: [88, 156], lean: 0, nf: [124, 191], ff: [121, 191], nh: [104, 150], fh: [102, 150] };

export const MOVES = {
  // Keine Übung: Die Trainerin feiert Meilensteine mit
  cheer: { view: 'front', key: 1, confetti: true, frames: [
    { hip: [120, 129], lean: 0, nf: [106, 194], ff: [134, 194], nh: [84, 92], fh: [156, 92], ms: 380, hold: 60, cap: '' },
    { hip: [120, 114], lean: 0, nf: [104, 183], ff: [136, 183], nh: [88, 36], fh: [152, 36], ms: 340, hold: 90, cap: '' }] },
  squat: { view: 'side', key: 1, frames: [
    { ...stand, nh: [160, 82], fh: [158, 80], ms: 1100, hold: 350, cap: 'Hoch, Po anspannen' },
    { hip: [84, 160], lean: 38, nf: [112, 194], ff: [107, 194], nh: [162, 108], fh: [160, 106], ms: 1500, hold: 450, cap: 'Po nach hinten, langsam runter' }] },
  jack: { view: 'front', key: 2, linear: true, frames: [
    { ...front, nf: [112, 194], ff: [128, 194], ms: 260, hold: 160, cap: 'Zu' },
    { hip: [120, 113], lean: 0, nf: [100, 183], ff: [140, 183], nh: [56, 66], fh: [184, 66], ms: 220, hold: 0, cap: 'Auf' },
    { hip: [120, 128], lean: 0, nf: [88, 194], ff: [152, 194], nh: [98, 31], fh: [142, 31], ms: 220, hold: 200, cap: 'Auf' },
    { hip: [120, 113], lean: 0, nf: [100, 183], ff: [140, 183], nh: [56, 66], fh: [184, 66], ms: 220, hold: 0, cap: 'Zu' }] },
  lunge: { view: 'side', key: 1, frames: [
    { ...stand, nh: [118, 112], fh: [116, 112], ms: 1000, hold: 250, cap: 'Zurück in den Stand' },
    { hip: [106, 158], lean: 2, nf: [148, 194], ff: [60, 187], nh: [114, 147], fh: [112, 147], ms: 1200, hold: 450, cap: 'Großer Schritt, Knie Richtung Boden' },
    { ...stand, nh: [118, 112], fh: [116, 112], ms: 1000, hold: 250, cap: 'Zurück in den Stand' },
    { hip: [106, 158], lean: 2, nf: [60, 187], ff: [148, 194], nh: [114, 147], fh: [112, 147], ms: 1200, hold: 450, cap: 'Jetzt das andere Bein' }] },
  box: { view: 'side', hand: 'fist', key: 1, frames: [
    { hip: [106, 131], lean: 8, nf: [124, 194], ff: [88, 194], nh: [139, 68], fh: [133, 64], ms: 220, hold: 260, cap: 'Deckung hoch' },
    { hip: [111, 131], lean: 11, nf: [124, 194], ff: [88, 194], nh: [170, 76], fh: [136, 64], ms: 150, hold: 110, cap: 'Links!' },
    { hip: [106, 131], lean: 8, nf: [124, 194], ff: [88, 194], nh: [139, 68], fh: [133, 64], ms: 200, hold: 160, cap: 'Deckung hoch' },
    { hip: [113, 131], lean: 13, nf: [124, 194], ff: [90, 191], nh: [138, 68], fh: [174, 74], ms: 150, hold: 110, cap: 'Rechts!' }] },
  dance: { view: 'front', key: 0, notes: true, frames: [
    { hip: [109, 129], lean: 9, nf: [100, 194], ff: [140, 194], nh: [70, 48], fh: [170, 98], ms: 420, hold: 80, cap: 'Hüfte nach links' },
    { hip: [120, 125], lean: 0, nf: [100, 194], ff: [140, 194], nh: [66, 78], fh: [174, 78], ms: 300, hold: 0, cap: 'und' },
    { hip: [131, 129], lean: -9, nf: [100, 194], ff: [140, 194], nh: [70, 98], fh: [170, 48], ms: 420, hold: 80, cap: 'Hüfte nach rechts' },
    { hip: [120, 125], lean: 0, nf: [100, 194], ff: [140, 194], nh: [66, 78], fh: [174, 78], ms: 300, hold: 0, cap: 'und' }] },
  pushup: { view: 'side', key: 1, hand: 'up', wall: 172.5, frames: [
    { hip: [106, 125], lean: 15, nf: [88, 194], ff: [84, 194], nh: [169, 82], fh: [169, 78], ms: 1100, hold: 300, cap: 'Kräftig wegdrücken' },
    { hip: [118, 129], lean: 25, nf: [88, 194], ff: [84, 193], nh: [169, 82], fh: [169, 78], ms: 1400, hold: 350, cap: 'Brust langsam zur Wand' }] },
  plank: { view: 'side', hand: 'fist', key: 0, head: 80, mat: true, frames: [
    { hip: [108, 178], lean: 82, nf: [37, 187], ff: [40, 187], nh: [181, 195], fh: [180, 194], ms: 1600, hold: 500, cap: 'Bauch fest, Po nicht hängen lassen' },
    { hip: [108, 176], lean: 80, nf: [37, 187], ff: [40, 187], nh: [181, 195], fh: [180, 194], ms: 1600, hold: 500, cap: 'Ruhig weiteratmen' }] },
  wall: { view: 'side', key: 1, wallLeft: 78.5, frames: [
    { hip: [90, 135], lean: 0, nf: [126, 194], ff: [122, 194], nh: [98, 133], fh: [96, 133], ms: 1200, hold: 300, cap: 'Rücken an die Wand' },
    { hip: [90, 158], lean: 0, nf: [126, 194], ff: [122, 194], nh: [116, 146], fh: [113, 146], ms: 1500, hold: 3000, cap: 'Knie im rechten Winkel, halten' }] },
  calf: { view: 'side', key: 1, farHand: 'up', wall: 159.5, frames: [
    { ...stand, fh: [156, 92], ms: 1100, hold: 250, cap: 'Langsam absenken' },
    { hip: [117, 114], lean: 1, nf: [119.5, 185], ff: [114.5, 185], nh: [121, 112], fh: [156, 86], ms: 800, hold: 600, cap: 'Auf die Zehenspitzen' }] },
  stairs: { view: 'side', farHand: 'fist', key: 1, linear: true, scroll: 'stairs', frames: [
    { hip: [108, 126], lean: 7, nf: [92, 194], ff: [126, 176], nh: [134, 112], fh: [146, 102], ms: 420, hold: 0, cap: 'Ganzen Fuß aufsetzen' },
    { hip: [109, 119], lean: 7, nf: [112, 166], ff: [109, 185], nh: [116, 116], fh: [146, 102], ms: 420, hold: 0, cap: 'Ganzen Fuß aufsetzen' },
    { hip: [108, 126], lean: 7, nf: [126, 176], ff: [92, 194], nh: [100, 114], fh: [146, 102], ms: 420, hold: 0, cap: 'Aus dem Bein hochdrücken' },
    { hip: [109, 119], lean: 7, nf: [109, 185], ff: [112, 166], nh: [116, 116], fh: [146, 102], ms: 420, hold: 0, cap: 'Aus dem Bein hochdrücken' }] },
  walk: { view: 'side', hand: 'fist', key: 0, linear: true, scroll: 'floor', frames: [
    { hip: [110, 127], lean: 4, nf: [131, 194], ff: [90, 189], nh: [90, 114], fh: [142, 106], ms: 300, hold: 0, cap: 'Große Schritte' },
    { hip: [110, 124], lean: 4, nf: [110.5, 194], ff: [106, 180], nh: [113, 122], fh: [117, 122], ms: 300, hold: 0, cap: 'Große Schritte' },
    { hip: [110, 127], lean: 4, nf: [90, 189], ff: [131, 194], nh: [142, 106], fh: [90, 114], ms: 300, hold: 0, cap: 'Arme schwingen mit' },
    { hip: [110, 124], lean: 4, nf: [106, 180], ff: [110.5, 194], nh: [117, 122], fh: [113, 122], ms: 300, hold: 0, cap: 'Arme schwingen mit' }] },
  sprint: { view: 'side', hand: 'fist', key: 0, linear: true, scroll: 'lamp', frames: [
    { hip: [108, 124], lean: 11, nf: [126, 194], ff: [74, 170], nh: [94, 102], fh: [143, 82], ms: 190, hold: 0, cap: 'Locker traben' },
    { hip: [108, 127], lean: 11, nf: [102, 194], ff: [114, 172], nh: [116, 104], fh: [120, 104], ms: 190, hold: 0, cap: 'Locker traben' },
    { hip: [108, 124], lean: 11, nf: [74, 170], ff: [126, 194], nh: [143, 82], fh: [94, 102], ms: 190, hold: 0, cap: 'Locker traben' },
    { hip: [108, 127], lean: 11, nf: [114, 172], ff: [102, 194], nh: [120, 104], fh: [116, 104], ms: 190, hold: 0, cap: 'Locker traben' }] },
  press: { view: 'front', hand: 'up', key: 0, squeeze: true, frames: [
    { ...front, nh: [121.6, 99], fh: [118.4, 99], ms: 500, hold: 2200, cap: 'Fest drücken, weiteratmen' },
    { ...front, nh: [118, 102], fh: [122, 102], ms: 500, hold: 700, cap: 'Kurz lockern' }] },
  legs: { view: 'side', key: 1, chair: true, frames: [
    { ...sit, ms: 900, hold: 200, cap: 'Langsam ab' },
    { ...sit, nf: [158, 152], ms: 900, hold: 700, cap: 'Bein strecken, Zehen hoch' },
    { ...sit, ms: 900, hold: 200, cap: 'Langsam ab' },
    { ...sit, ff: [158, 152], ms: 900, hold: 700, cap: 'Andere Seite' }] },
  breath: { view: 'front', key: 0, air: true, start: 6000, frames: [
    { ...front, hip: [120, 122.2], nh: [111, 104], fh: [129, 104], ms: 4000, hold: 0, cap: 'Durch die Nase ein, 4 Sekunden' },
    { ...front, hip: [120, 122.7], nh: [114, 109], fh: [126, 109], ms: 6000, hold: 0, cap: 'Durch den Mund aus, 6 Sekunden' }] },
  water: { view: 'side', hand: 'fist', key: 1, chair: true, glass: true, frames: [
    { ...sit, nh: [128, 126], ms: 1000, hold: 700, cap: 'Schultern locker' },
    { ...sit, lean: -3, nh: [102.5, 96.5], ms: 1000, hold: 1600, cap: 'Kleine Schlucke' }] },
};

// Zweigliedrige Kette: Wo liegt das Gelenk zwischen a und b? sign wählt die Beugerichtung.
export function joint(a, b, l1, l2, sign) {
  let dx = b[0] - a[0], dy = b[1] - a[1];
  const raw = Math.hypot(dx, dy) || 1e-6, d = Math.min(raw, l1 + l2 - 0.01);
  dx /= raw; dy /= raw;
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d), off = Math.sqrt(Math.max(0, l1 * l1 - along * along)) * sign;
  return { mid: [a[0] + dx * along + dy * off, a[1] + dy * along - dx * off], end: [a[0] + dx * d, a[1] + dy * d] };
}

export const cycle = (id) => MOVES[id].frames.reduce((s, f) => s + f.ms + f.hold, 0);
const mix = (a, b, k) => (Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * k) : a + (b - a) * k);

// Haltung zum Zeitpunkt t. Die Runde beginnt am Ende der ersten Haltung.
export function pose(id, t) {
  const { frames, linear } = MOVES[id], total = cycle(id);
  let x = ((t % total) + total) % total;
  const phase = x / total;
  for (let i = 0; i < frames.length; i++) {
    const a = frames[i], b = frames[(i + 1) % frames.length];
    const out = (k, cap) => ({ ...Object.fromEntries(['hip', 'lean', 'nf', 'ff', 'nh', 'fh'].map((p) => [p, mix(a[p], b[p], k)])), cap, phase, at: (i + k) % frames.length });
    if (x < a.hold) return out(0, a.cap);
    x -= a.hold;
    if (x < b.ms) { const k = x / b.ms; return out(linear ? k : k * k * (3 - 2 * k), b.cap); }
    x -= b.ms;
  }
  return { ...frames[0], phase: 0, at: 0 };
}

const rad = Math.PI / 180;
const dir = (deg, len) => [Math.sin(deg * rad) * len, -Math.cos(deg * rad) * len];
const plus = (a, b) => [a[0] + b[0], a[1] + b[1]];

export function skeleton(id, p) {
  const m = MOVES[id], isFront = m.view === 'front', B = BONES;
  const neck = plus(p.hip, dir(p.lean, B.torso));
  const s = isFront ? 14 : 0, h = isFront ? 7.5 : 0, side = dir(p.lean + 90, 1);
  const at = (o, d) => [o[0] + side[0] * d, o[1] + side[1] * d];
  const nS = at(neck, -s), fS = at(neck, s), nH = at(p.hip, -h), fH = at(p.hip, h);
  return {
    neck, nS, fS, nH, fH,
    nLeg: joint(nH, p.nf, B.thigh, B.shin, isFront ? -1 : 1), fLeg: joint(fH, p.ff, B.thigh, B.shin, 1),
    nArm: joint(nS, p.nh, B.upper, B.fore, isFront && p.nh[1] < nS[1] ? 1 : -1),
    fArm: joint(fS, p.fh, B.upper, B.fore, isFront && p.fh[1] >= fS[1] ? 1 : -1),
  };
}

// Formen: ['l', Farbe, Breite, x, y, ...] Linie mit runden Enden, ['c', Farbe, x, y, Radius],
// ['p', Farbe, x, y, ...] eckige Fläche, ['s', Farbe, x, y, ...] weich gerundete Fläche durch diese Punkte
export function scene(id, t) {
  const m = MOVES[id], p = pose(id, t), k = skeleton(id, p), isFront = m.view === 'front', out = [];
  const line = (c, w, ...pts) => out.push(['l', c, w, ...pts.flat()]);
  // Weicher Bogen von a über b nach d
  const curve = (c, w, a, b, d) => line(c, w, ...[0, 0.25, 0.5, 0.75, 1].map((u) => [0, 1].map((i) => a[i] * (1 - u) * (1 - 2 * u) + b[i] * 4 * u * (1 - u) + d[i] * u * (2 * u - 1))));
  const dot = (c, [x, y], r) => out.push(['c', c, x, y, r]);
  const poly = (c, ...pts) => out.push(['p', c, ...pts.flat()]);
  const soft = (c, pts) => out.push(['s', c, ...pts.flat()]);
  const box = (c, x, y, w, h) => poly(c, [x, y], [x + w, y], [x + w, y + h], [x, y + h]);

  /* Umgebung, reicht seitlich über die Bühne hinaus */
  if (m.scroll === 'stairs') {
    const run = 34, rise = 18, shift = (p.phase * 2) % 1;
    for (let i = -5; i < 8; i++) {
      const x = 80 + (i - shift) * run, y = GROUND - (i - shift) * rise;
      box(PROP, x, y, run + 0.5, 180);
      line(PROP2, 2, [x, y], [x + run, y]); line(PROP2, 2, [x, y], [x, y + rise]);
    }
    line(PROP2, 5, [16, 173], [330, 6.7]);
  } else {
    box(PROP, -W, GROUND, W * 3, 60);
    if (m.scroll) {
      const shift = (p.phase * (m.scroll === 'lamp' ? 96 : 82)) % 41;
      for (let i = -3; i < 10; i++) line(PROP2, 2.5, [i * 41 - shift, 207], [i * 41 - shift + 16, 207]);
    }
    if (m.scroll === 'lamp') {
      const x = 290 - (((t / 16) % 380) + 380) % 380;
      line(PROP2, 5, [x, GROUND], [x, 40], [x + 16, 34]); dot('#ffe14d', [x + 18, 38], 8);
    }
  }
  if (m.wall) { box(PROP, m.wall, -60, W, GROUND + 60); line(PROP2, 2, [m.wall, -60], [m.wall, GROUND]); }
  if (m.wallLeft) { box(PROP, -W, -60, W + m.wallLeft, GROUND + 60); line(PROP2, 2, [m.wallLeft, -60], [m.wallLeft, GROUND]); }
  if (m.mat) line('#5f8f8b', 4, [20, 200], [214, 200]);
  if (!m.scroll || m.scroll !== 'stairs') { // Schatten auf dem Boden
    const xs = m.mat ? [40, 178] : [p.nf[0], p.ff[0], p.hip[0]], a = Math.min(...xs) - 10, b = Math.max(...xs) + 16, y = GROUND + 2.5;
    if (!m.mat) soft(SHADOW, [[a, y], [(a + b) / 2, y - 2.5], [b, y], [(a + b) / 2, y + 2.5]]);
  }
  if (m.chair) { line(PROP2, 5, [73, 104], [73, GROUND - 2]); line(PROP2, 5, [73, 168], [112, 168]); line(PROP2, 5, [110, 168], [110, GROUND - 2]); }

  const before = out.length; let glass = [], glassAt = 0;
  /* Bausteine */
  // Körperteil von a nach b. profile: [Stelle 0..1, Radius hinten, Radius vorn]. Die hintere Seite liegt im Schatten.
  const part = (a, b, profile, color, shade) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], n = [d[1], -d[0]];
    const at = (u, v) => [a[0] + (b[0] - a[0]) * u + n[0] * v, a[1] + (b[1] - a[1]) * u + n[1] * v];
    const back = profile.map(([u, r]) => at(u, -r)), ahead = profile.map(([u, , r]) => at(u, r));
    soft(color, [...ahead, ...back.reverse()]);
    if (shade) soft(shade, [...profile.map(([u, r], i) => at(u, -r * (i === 0 || i === profile.length - 1 ? 0.8 : 0.35))), ...profile.map(([u, r]) => at(u, -r)).reverse()]);
  };
  const leg = (hip, l, near) => {
    const c = near ? LEGS : LEGS2, s = near ? LEGS_S : LEGS2_S;
    const foot = () => (isFront ? frontShoe(l.end, l.end[0] < p.hip[0] ? -1 : 1) : sideShoe(l, near));
    foot();
    part(l.mid, l.end, isFront ? [[-0.08, 4, 4], [0.1, 5.6, 5.6], [0.32, 6.2, 6], [0.65, 4.3, 4.3], [0.93, 3.1, 3.1], [1.02, 2.8, 2.8]] : [[-0.08, 4, 4], [0.08, 5.6, 5.4], [0.3, 7, 4.6], [0.62, 4.6, 3.8], [0.93, 3.1, 3.1], [1.02, 2.8, 2.8]], c, s);
    part(hip, l.mid, isFront ? [[-0.14, 5, 5], [0.05, 8.8, 8.8], [0.35, 8.4, 8.4], [0.75, 6.4, 6.4], [0.97, 5.8, 5.8], [1.08, 4, 4]] : [[-0.2, 5, 5], [0, 10, 9], [0.3, 9, 9.2], [0.7, 6.6, 7.4], [0.95, 5.6, 6], [1.09, 3.6, 4]], c, s);
  };
  const sideShoe = (l, near) => {
    const [x, y] = l.end, dy = GROUND - 1 - y, shin = [(x - l.mid[0]) / BONES.shin, (y - l.mid[1]) / BONES.shin];
    const stairs = m.scroll === 'stairs';
    const toe = !stairs && dy <= 15 && dy >= 0 ? [Math.sqrt(256 - dy * dy), dy - 1] : stairs ? [15.7, 3] : [shin[1] * 15, -shin[0] * 15];
    const a = Math.atan2(toe[1], toe[0]) - Math.atan2(3, 15.7), c = Math.cos(a), s = Math.sin(a);
    const q = ([u, v]) => [x + u * c - v * s, y + u * s + v * c];
    soft(near ? SHOE : SHOE_S, [[-4.2, -3.4], [3.4, -3.8], [7, -0.6], [12, 0.8], [15.2, 2.8], [14.8, 4.2], [4, 4.2], [-5, 4.2], [-5.4, 0.6]].map(q));
    line(near ? '#fffafa' : '#d5cfdc', 1.9, q([-4.6, 4]), q([6, 4.3]), q([14.4, 3.8]));
    line(near ? '#fffafa' : '#d5cfdc', 0.9, q([4.4, -1.8]), q([6.4, 0.6])); line(near ? '#fffafa' : '#d5cfdc', 0.9, q([6.8, -0.4]), q([8.6, 1.4]));
  };
  const frontShoe = ([x, y], s) => {
    soft(SHOE, [[x - 3.2, y - 3], [x + 3.2, y - 3], [x + 4 + s, y + 1.5], [x + 4.6 + s * 2, y + 5], [x + s * 2, y + 6.6], [x - 4.6 + s * 2, y + 5], [x - 4 + s, y + 1.5]]);
    line('#ffffff', 1.7, [x - 4.2 + s * 2, y + 5.4], [x + s * 2, y + 6.4], [x + 4.2 + s * 2, y + 5.4]);
    line('#ffffff', 0.9, [x - 2 + s, y + 0.4], [x + 2 + s, y + 0.4]); line('#ffffff', 0.9, [x - 2.2 + s, y + 2.4], [x + 2.4 + s, y + 2.4]);
  };
  const arm = (sh, a, near, kind) => {
    const c = near ? SKIN : SKIN2, s = near ? SKIN_S : SKIN2_S;
    const L = Math.hypot(a.end[0] - a.mid[0], a.end[1] - a.mid[1]) || 1, f = [(a.end[0] - a.mid[0]) / L, (a.end[1] - a.mid[1]) / L];
    const wrist = [a.end[0] - f[0] * 4.5, a.end[1] - f[1] * 4.5];
    part(sh, a.mid, [[0.3, 4.4, 4.4], [0.4, 4.7, 4.9], [0.75, 3.8, 3.9], [1, 3.5, 3.5], [1.1, 2.4, 2.4]], c, s);
    // Hand
    const d = kind === 'up' ? [0, -1] : f, n = [d[1], -d[0]];
    const q = (u, v) => [wrist[0] + d[0] * u + n[0] * v, wrist[1] + d[1] * u + n[1] * v];
    if (kind === 'fist') {
      soft(c, [q(0.5, -2.6), q(4, -4.1), q(8, -3.6), q(9.2, 0), q(8, 3.5), q(4, 4), q(0.5, 2.6)]);
      line(s, 0.8, q(6, -3), q(6.4, 1.6)); line(s, 0.9, q(3.4, 1), q(5.6, 2.4), q(7.6, 1.6));
    } else {
      const side = kind === 'up' ? -1 : 1;
      line(c, 2.3, q(2, 1.8 * side), q(5.4, 4 * side), q(8, 4.2 * side)); // Daumen
      soft(c, [q(-0.5, -2.4), q(4, -3.5), q(8.5, -3.2), q(12.6, -1.7), q(13.4, 0.2), q(12, 1.9), q(8, 2.9), q(4, 3.2), q(-0.5, 2.4)]);
      line(s, 0.6, q(8.2, -1.1), q(12.2, -0.5)); line(s, 0.6, q(8.2, 0.9), q(12, 0.8));
    }
    part(a.mid, wrist, [[-0.12, 2.4, 2.4], [0.04, 3.7, 3.7], [0.3, 4.1, 4], [0.7, 3.1, 3], [0.97, 2.5, 2.4], [1.06, 2, 2]], c, s);
    const top = near ? TOP : TOP2; // Ärmel
    part(sh, a.mid, isFront ? [[-0.12, 2.2, 2.2], [0.04, 5.2, 5.2], [0.25, 5.9, 5.9], [0.46, 5.8, 5.8], [0.48, 4.5, 4.5]] : [[-0.2, 3.4, 3.4], [0, 6.2, 6.2], [0.25, 6.1, 6.1], [0.46, 5.8, 5.8], [0.48, 4.5, 4.5]], top, near ? TOP_S : TOP2_S);
  };

  /* Kopf */
  const headAt = m.head ?? p.lean * 0.55, head = plus(k.neck, dir(headAt, 22)), tilt = isFront ? headAt : headAt * (m.head ? 0.75 : 0.7);
  const ct = Math.cos(tilt * rad), st = Math.sin(tilt * rad), h = (x, y) => [head[0] + x * ct - y * st, head[1] + x * st + y * ct];
  const swing = Math.sin(p.phase * Math.PI * 4) * (m.scroll || id === 'jack' ? 3 : 1), blink = t % 3400 > 3270;
  const exhale = m.air && p.at > 0 && p.at < 1;
  const tail = () => {
    if (isFront) { soft(HAIR_S, [h(6, -6), h(10, -3), h(12 + swing * 0.4, 6), h(11.5 + swing, 17), h(9 + swing, 22), h(7.6 + swing * 0.6, 14), h(6, 4)]); return; }
    // Der Zopf hängt immer nach unten, egal wie der Kopf geneigt ist
    const r = h(-9, -5), g = (x, y) => [r[0] + x, r[1] + y];
    soft(HAIR_S, [r, g(-4, -2.6), g(-8.5 - swing * 0.3, 2), g(-9.5 - swing * 0.6, 11), g(-7 - swing, 20), g(-5 - swing * 0.7, 12), g(-3.4, 5)]);
    line(HAIR_L, 0.8, g(-3, -1), g(-7 - swing * 0.3, 3), g(-7.8 - swing * 0.6, 11));
  };
  const drawHead = () => {
    if (isFront) {
      soft(HAIR, [h(0, -13.6), h(6.5, -11.6), h(9.4, -5), h(8.8, 2.5), h(6, 5), h(-6, 5), h(-8.8, 2.5), h(-9.4, -5), h(-6.5, -11.6)]);
      for (const x of [-8, 8]) dot(SKIN_S, h(x, 1.2), 1.9);
      soft(SKIN, [h(0, -10.4), h(5.6, -8.6), h(7.7, -3), h(7.4, 3), h(5.6, 8), h(2.4, 11.6), h(-2.4, 11.6), h(-5.6, 8), h(-7.4, 3), h(-7.7, -3), h(-5.6, -8.6)]);
      soft(SKIN_S, [h(-7.5, -2), h(-7.3, 3), h(-5.5, 8), h(-2.4, 11.5), h(-4.4, 7.4), h(-5.9, 2.6)]);
      soft(HAIR, [h(0.5, -13.4), h(6.4, -11.4), h(8.8, -4.6), h(7.7, -0.6), h(6.6, -5), h(2.6, -9), h(-2, -7.6), h(-6.4, -4.4), h(-7.7, -0.6), h(-8.8, -4.6), h(-6, -11.4)]);
      curve(HAIR_L, 0.8, h(2, -11.6), h(-3, -9.6), h(-6.8, -5.6)); curve(HAIR_L, 0.7, h(3, -11.4), h(6, -8.8), h(7.6, -5));
      for (const s of [-1, 1]) {
        curve(HAIR, 0.9, h(s * 1.8, -2.9), h(s * 3.8, -3.6), h(s * 5.5, -2.5));
        if (blink || (m.air && !exhale)) curve(INK, 0.8, h(s * 1.9, 0.2), h(s * 3.4, 0.8), h(s * 4.9, 0.1));
        else { soft('#ffffff', [h(s * 1.8, 0.2), h(s * 3.4, -1), h(s * 5, 0), h(s * 3.4, 1)]); dot(IRIS, h(s * 3.4, 0), 1.05); dot(INK, h(s * 3.4, 0), 0.55); curve(INK, 0.7, h(s * 1.7, 0.1), h(s * 3.4, -1.1), h(s * 5.2, -0.3)); }
      }
      line(SKIN_S, 0.8, h(0.9, -0.4), h(1.2, 3), h(1.5, 4.2), h(-0.6, 4.7));
      if (exhale) soft('#8e3f3c', [h(-1.4, 7.6), h(0, 6.4), h(1.4, 7.6), h(0, 8.8)]);
      else { curve(LIP, 1.3, h(-2.2, 7.3), h(0, 8.3), h(2.2, 7.3)); curve('#9a4a45', 0.5, h(-3, 6.6), h(0, 7.7), h(3, 6.6)); }
      return;
    }
    soft(HAIR, [h(4, -11.6), h(-2, -13), h(-8, -9.6), h(-10.2, -3), h(-8.6, 3), h(-5, 6), h(-1, 3), h(4, -4)]);
    // Gesicht im Profil: Stirn, Nase, Lippen, Kinn, Kiefer
    soft(SKIN, [h(2, -11), h(6.6, -9), h(8.2, -5), h(8, -2), h(9.2, 0.6), h(10.7, 2.9), h(8.9, 4.1), h(9.3, 5.7), h(8.6, 6.7), h(8.9, 8), h(8, 9.2), h(7.9, 11), h(5.4, 12.2), h(1, 9.8), h(-3, 5.6), h(-4, 0), h(-2, -7)]);
    soft(SKIN_S, [h(5.4, 12.1), h(1, 9.7), h(-3, 5.5), h(-2.6, 2), h(-0.4, 6), h(3, 9.4)]);
    soft(HAIR, [h(6.8, -9.6), h(3, -12.8), h(-3, -13.2), h(-8.6, -9.2), h(-10.2, -3), h(-8.8, 2.6), h(-5.4, 4.6), h(-3.6, 1), h(-1.6, -1.4), h(0.4, 0.4), h(0.8, -3.4), h(3.6, -7.4)]);
    curve(HAIR_L, 0.8, h(4.4, -10), h(-1, -9.6), h(-7, -5.6)); curve(HAIR_L, 0.8, h(0.6, -5.6), h(-3.6, -5), h(-8, -4.4));
    line('#ff6b57', 2.2, h(-8.4, -6.6), h(-9.8, -3.4)); // Haargummi
    soft(SKIN, [h(-2.4, -0.6), h(-0.6, -0.4), h(-0.8, 2), h(-2, 3.6), h(-3.2, 1.6)]); curve(SKIN_S, 0.6, h(-2.2, 0.4), h(-1.2, 0.8), h(-1.9, 2.4));
    curve(HAIR, 0.9, h(4, -3.6), h(6, -4.3), h(7.8, -3.6));
    if (blink) line(INK, 0.8, h(5, -0.6), h(7.4, -0.3));
    else { soft('#ffffff', [h(4.8, -0.5), h(6.4, -1.7), h(7.6, -1.2), h(7.2, 0.1), h(6, 0.1)]); dot(IRIS, h(6.7, -0.8), 0.95); dot(INK, h(6.85, -0.8), 0.5); curve(INK, 0.75, h(4.4, -0.6), h(6.2, -1.9), h(7.9, -1.6)); }
    line(SKIN_S, 0.6, h(8.3, 3.9), h(7.7, 3.2));
    line(LIP, 1, h(8.7, 5.9), h(7.4, 6.5)); curve('#9a4a45', 0.55, h(8.6, 6.8), h(7.2, 6.8), h(5.9, 5.9)); line(LIP, 0.9, h(8.4, 7.6), h(7.2, 7.4));
  };

  /* Rumpf: u läuft von der Hüfte zum Hals, v nach vorn (seitlich) oder nach rechts (von vorn) */
  const up = dir(p.lean, BONES.torso), ahead = dir(p.lean + 90, 1);
  const b = (u, v) => [p.hip[0] + up[0] * u + ahead[0] * v, p.hip[1] + up[1] * u + ahead[1] * v];
  const breath = m.air ? 1 + (p.at < 1 ? 1 - p.at : p.at - 1) * 0.09 : 1 + Math.sin(t / 600) * 0.012;
  const neckPart = () => { part(plus(k.neck, dir(p.lean, -3)), h(isFront ? 0 : -2.5, 6), [[-0.2, 5, 5], [0.2, 4.6, 4.2], [0.7, 4, 3.8], [1.1, 4, 3.8]], isFront ? SKIN : SKIN, SKIN_S); };
  const trunk = () => {
    const w = breath;
    if (isFront) {
      soft(LEGS, [b(-0.17, 0), b(-0.1, 14), b(0.03, 16.4), b(0.2, 13), b(0.3, 8), b(0.3, -8), b(0.2, -13), b(0.03, -16.4), b(-0.1, -14)]);
      soft(TOP, [b(0.16, 14.6), b(0.42, 10.8), b(0.62, 12.4 * w), b(0.8, 14 * w), b(0.95, 18), b(1.05, 14), b(1.1, 6), b(1.03, 0), b(1.1, -6), b(1.05, -14), b(0.95, -18), b(0.8, -14 * w), b(0.62, -12.4 * w), b(0.42, -10.8), b(0.16, -14.6), b(0.13, 0)]);
      soft(TOP_S, [b(0.18, -14.2), b(0.42, -10.6), b(0.62, -12.2 * w), b(0.8, -13.8 * w), b(0.62, -8), b(0.4, -6.6), b(0.18, -8)]);
      line(TOP_S, 1, b(0.24, 10), b(0.3, 6)); 
      return;
    }
    soft(LEGS, [b(-0.2, 2), b(-0.12, 8), b(0.1, 8.8), b(0.3, 4), b(0.36, -4), b(0.2, -7), b(0.04, -11.4), b(-0.16, -8)]);
    soft(TOP, [b(0.14, 9), b(0.36, 7.4 * w), b(0.58, 8.8 * w), b(0.71, 11.4 * w), b(0.86, 8.4 * w), b(1, 4.6), b(1.09, 1), b(1.07, -4.6), b(0.94, -8.2), b(0.74, -9.4), b(0.48, -7), b(0.3, -7), b(0.13, -11), b(0.1, 0)]);
    soft(TOP_S, [b(1.05, -4.6), b(0.94, -8), b(0.74, -9.3), b(0.48, -6.9), b(0.3, -6.9), b(0.14, -10.8), b(0.18, -5), b(0.5, -3), b(0.8, -5)]);
    line(TOP_S, 0.9, b(0.24, 7), b(0.33, 3)); 
  };

  if (isFront) {
    tail(); leg(k.fH, k.fLeg, true); leg(k.nH, k.nLeg, true);
    neckPart(); trunk(); drawHead();
    arm(k.fS, k.fArm, true, m.hand); arm(k.nS, k.nArm, true, m.hand);
  } else {
    arm(k.fS, k.fArm, false, m.farHand ?? m.hand); leg(k.fH, k.fLeg, false);
    tail(); neckPart(); trunk(); leg(k.nH, k.nLeg, true); drawHead();
    if (m.glass) { glassAt = out.length;
      const lift = p.at < 1 ? p.at : 2 - p.at, a = -68 * lift, g = plus(k.nArm.end, [3.5, 0]);
      const q = (x, y) => plus(g, [x * Math.cos(a * rad) - y * Math.sin(a * rad), x * Math.sin(a * rad) + y * Math.cos(a * rad)]);
      const level = -4 + lift * 3;
      poly('#cfe3ee', q(-6, -11), q(6, -11), q(4.8, 8), q(-4.8, 8)); poly(WATER, q(-5.4, level + lift * 5), q(5.4, level - lift * 5), q(4.4, 7), q(-4.4, 7));
      line('#9dbccc', 0.9, q(-6, -11), q(-4.8, 8), q(4.8, 8), q(6, -11)); line('#ffffff', 0.9, q(3.6, -8), q(3, 4)); glass = out.slice(glassAt).map(zoom);
    }
    arm(k.nS, k.nArm, true, m.hand);
  }

  const after = out.length;
  /* Hinweise */
  if (m.squeeze && p.at === 0) for (const s of [-1, 1]) { const x = 120 + s * 46; line(MOVE, 5, [x + s * 15, 98], [x, 98]); line(MOVE, 5, [x + s * 7, 91], [x, 98], [x + s * 7, 105]); }
  if (m.notes) for (const [x, y, o] of [[38, 70, 0], [202, 56, 0.5]]) { const dy = Math.sin((p.phase + o) * Math.PI * 2) * 8; dot(MOVE, [x, y + dy], 5); line(MOVE, 3, [x + 4, y + dy], [x + 4, y - 18 + dy], [x + 11, y - 14 + dy]); }
  if (m.confetti) for (let i = 0; i < 26; i++) {
    const x = 8 + ((i * 53) % 224) + Math.sin(t / 400 + i) * 5, y = 20 + ((i * 71 + t * (0.035 + (i % 4) * 0.008)) % 200), a = t / 260 + i;
    line(['#ff6b57', '#e6c619', '#1aa79c', '#ab9abd'][i % 4], 4, [x, y], [x + Math.cos(a) * 5, y + Math.sin(a) * 5]);
  }
  if (m.air) { // Luftwölkchen: beim Einatmen herein, beim Ausatmen hinaus
    const inhale = p.at >= 1 || p.at === 0, q = inhale ? 1 - (p.at === 0 ? 1 : p.at - 1) : p.at;
    for (const [x, y, r] of [[-26, 8, 3.5], [-40, 0, 5], [-56, 7, 7]]) if (q > 0.03) dot(PROP2, [head[0] + x * (0.45 + q * 0.75), head[1] + 6 + y * q], Math.max(0.5, r * q));
  }
  return { shapes: out.map(zoom), cap: p.cap, before, after, glass };
}

// Vergrößert alles um den Fußpunkt, damit die Person die Bühne füllt
export const Z = 1.14;
const zx = (x) => 120 + (x - 120) * Z, zy = (y) => GROUND + (y - GROUND) * Z;
function zoom([type, color, ...v]) {
  if (type === 'c') return [type, color, zx(v[0]), zy(v[1]), v[2] * Z];
  const xy = (list) => list.map((x, i) => (i % 2 ? zy(x) : zx(x)));
  return type === 'l' ? [type, color, v[0] * Z, ...xy(v.slice(1))] : [type, color, ...xy(v)];
}

export function paint(ctx, shapes) {
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const [type, color, ...v] of shapes) {
    ctx.beginPath();
    if (type === 'c') { ctx.fillStyle = color; ctx.arc(v[0], v[1], v[2], 0, 7); ctx.fill(); continue; }
    if (type === 's') { // Catmull-Rom durch alle Punkte, geschlossen
      const n = v.length / 2, g = (i) => [v[((i + n) % n) * 2], v[((i + n) % n) * 2 + 1]];
      ctx.moveTo(v[0], v[1]);
      for (let i = 0; i < n; i++) {
        const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
        ctx.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
      }
      ctx.fillStyle = color; ctx.fill(); continue;
    }
    const pts = type === 'l' ? v.slice(1) : v;
    ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    if (type === 'l') { ctx.strokeStyle = color; ctx.lineWidth = v[0]; ctx.stroke(); } else { ctx.fillStyle = color; ctx.fill(); }
  }
}

// Startet die Vorführung in einem <canvas>. Endet von selbst, wenn es aus der Seite verschwindet.
export function play(canvas, id, onCaption) {
  const ctx = canvas.getContext('2d'), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const from = performance.now() - (MOVES[id].start ?? 0);
  let last, drawn = 0, fine = 1.6, slow = 0, count = 0, stalls = 0;
  const draw = (t, x, scale) => { ctx.save(); ctx.translate(x, 0); ctx.scale(scale, scale); if (still) { ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); } const s = scene(id, t), who = trainer();
    if (who) { // Umgebung, Trainerin, dann was davor liegt
      const px = Math.min(scale, (fine * scale) / devicePixelRatio);
      paint(ctx, s.shapes.slice(0, s.before));
      who.draw(id, t, px, Z); ctx.drawImage(who.canvas, -EDGE, -EDGE, who.canvas.width / px, who.canvas.height / px);
      paint(ctx, [...s.glass, ...s.shapes.slice(s.after)]);
    } else paint(ctx, s.shapes);
    ctx.restore(); return s.cap; };
  const frame = (now) => {
    if (!canvas.isConnected || !canvas.clientWidth) return; // weg oder Dialog zu
    if (!still) { // 30 Bilder je Sekunde reichen und sparen Akku. Ist das Gerät zu langsam, wird es etwas gröber.
      const gap = now - drawn;
      if (gap < 29) return requestAnimationFrame(frame);
      if (drawn && gap > 150 && ++stalls === 5) trainer()?.quit(); // viel zu langsam, dann lieber die flache Zeichnung
      if (gap < 1500) { slow += gap; if (++count === 15 || slow > 1500) { if (slow / count > 48) { if (fine > 0.9) fine *= 0.8; else trainer()?.quit(); } slow = count = 0; } }
      drawn = now;
    }
    const w = Math.round(canvas.clientWidth * devicePixelRatio), h = Math.round(canvas.clientHeight * devicePixelRatio);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx.clearRect(0, 0, w, h);
    if (still) { // ohne Bewegung: zwei Haltungen nebeneinander
      const { frames, key } = MOVES[id], other = key === 0 ? Math.min(1, frames.length - 1) : 0;
      const time = (n) => frames.slice(0, n).reduce((s, f, i) => s + f.hold + frames[(i + 1) % frames.length].ms, 0);
      const scale = Math.min(w / 2 / W, h / H);
      ctx.translate(0, (h - H * scale) / 2);
      draw(time(other), w / 2 - W * scale, scale); draw(time(key), w / 2, scale); ctx.setTransform(1, 0, 0, 1, 0, 0);
      onCaption?.(frames[key].cap);
      if (!trainer() && ++count < 40) setTimeout(frame, 100); // sobald sie fertig ist, ersetzt sie die Zeichnung
      if (id === last) return; last = id;
      new ResizeObserver(frame).observe(canvas);
      return;
    }
    const scale = Math.min(w / W, h / H);
    ctx.translate((w - W * scale) / 2, h - H * scale);
    const cap = draw(performance.now() - from, 0, scale);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (cap !== last) { last = cap; onCaption?.(cap); }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
