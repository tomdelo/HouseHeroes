// Der Hieper: neun Stimmungen als Zahlen und sein Platz auf der Seite.
// Gezeichnet wird er in smoke.js. img/ enthält Standbilder für ruhige Stellen und Geräte ohne WebGL.

/* Augen: open, lid (Oberlid), slant (schräg), low (Unterlid), crease (Bogen, wenn zu), iris, spin, heart
   Brauen: brow (Höhe), tilt. Mund: wide, gape (offen), smile, teeth. Hände: lx ly rx ry. glow: Glut */
const BASE = { open: 1, lid: 0.12, slant: 0, low: 0, crease: 0, brow: 0, tilt: 0, wide: 1, gape: 0.5, smile: 1, teeth: 0, iris: 1, spin: 0, heart: 0, lx: 24, ly: 150, rx: 214, ry: 150, glow: 1 };
const MOODS = {
  angry: { label: 'Der Hieper schaut frech', lid: 0.3, slant: 1, tilt: 1, brow: 3, low: 0.25, wide: 1.05, gape: 0.55, smile: 0.9, teeth: 1, lx: 26, ly: 146, rx: 212, ry: 146, glow: 1.25 },
  happy: { label: 'Der Hieper freut sich', lid: 0.05, low: 0.45, tilt: -0.35, brow: -3, gape: 0.8, smile: 1.15, ry: 96, rx: 212 },
  laugh: { label: 'Der Hieper lacht', open: 0, crease: -1, tilt: -0.35, brow: -2, wide: 1.12, gape: 1.05, smile: 1.2, lx: 40, ly: 168, rx: 200, ry: 168, glow: 1.3 },
  love: { label: 'Der Hieper genießt das Streicheln', lid: 0.02, heart: 1, tilt: -0.5, brow: -4, wide: 0.8, gape: 0.3, smile: 1.3, iris: 1.15, lx: 48, ly: 172, rx: 192, ry: 172, glow: 1.2 },
  wow: { label: 'Der Hieper staunt', lid: -0.1, brow: -9, tilt: -0.4, iris: 0.72, wide: 0.42, gape: 1.1, smile: 0, lx: 24, ly: 112, rx: 214, ry: 112 },
  ouch: { label: 'Der Hieper kneift die Augen zu', open: 0, crease: 0.15, tilt: 0.8, brow: 5, wide: 0.95, gape: 0.35, smile: -0.7, lx: 32, ly: 116, rx: 208, ry: 116, glow: 1.5 },
  dizzy: { label: 'Dem Hieper ist schwindelig', lid: 0.1, spin: 1, tilt: -0.6, brow: -2, wide: 0.75, gape: 0.4, smile: -0.4, ly: 170, ry: 170 },
  yawn: { label: 'Der Hieper gähnt', open: 0.12, lid: 0.5, crease: 0.6, tilt: -0.6, brow: -5, wide: 0.62, gape: 1.5, smile: 0, ly: 116, rx: 176, ry: 178, glow: 0.8 },
  sleep: { label: 'Der Hieper schläft', open: 0, crease: 1, tilt: -0.3, brow: 2, wide: 0.3, gape: 0.4, smile: 0, lx: 62, ly: 182, rx: 178, ry: 182, glow: 0.45 },
};
export const KEYS = Object.keys(BASE);
export const MOOD_NAMES = Object.keys(MOODS);
/** Das Gesicht einer Stimmung als Zahlen, zwischen denen sich weich überblenden lässt. */
export const shape = (mood) => { const { label, ...own } = MOODS[mood]; return { ...BASE, ...own }; };

const ZZZ = '<g class="zzz"><path d="M166 62h13l-13 15h13M184 38h9l-9 11h9"/></g>';

/** size: 0 bis 1, je kleiner, desto mehr löst er sich auf. sporty: mit Stirnband. */
export function monster(mood = 'angry', size = 1, sporty = false) {
  return `<div class="monster ${mood}${sporty ? ' sporty' : ''}" role="img" aria-label="${MOODS[mood].label}" style="--s:${size.toFixed(3)}"><div class="frame"><div class="smoke"><img src="img/${mood}.webp" alt="" draggable="false"></div><svg viewBox="0 0 200 210" aria-hidden="true">${ZZZ}<g class="fx"></g></svg></div></div>`;
}

/** Wechselt die Stimmung eines Hiepers auf der Seite. */
export function setMood(el, mood) {
  el.classList.remove(...MOOD_NAMES); el.classList.add(mood);
  el.setAttribute('aria-label', MOODS[mood].label);
  el.querySelector('img').src = `img/${mood}.webp`;
}
