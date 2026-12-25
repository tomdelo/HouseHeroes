// Gummi-Effekt für alle Knöpfe: beim Drücken platt, beim Loslassen wabbelt er nach.

/** Wie stark ein Knopf nachgibt. Gerechnet in Pixeln, damit große und kleine gleich weich wirken. */
export function squash(width, height) {
  return { x: Math.min(0.09, 14 / width), y: Math.min(0.17, 11 / height) };
}
const frame = (x, y) => ({ transform: `scale(${(1 + x).toFixed(4)},${(1 + y).toFixed(4)})`, transformOrigin: '50% 100%' });
export function wobble({ x, y }) {
  return [[x, -y], [-x * 1.1, y * 0.85], [x * 0.75, -y * 0.45], [-x * 0.4, y * 0.3], [x * 0.2, -y * 0.12], [0, 0]].map(([a, b]) => frame(a, b));
}

const WHO = 'button:not(.pet, [data-act=day]), a.big';
const size = (b) => squash(b.offsetWidth || 1, b.offsetHeight || 1);
const stop = (b) => { for (const a of b.getAnimations()) if (a.id === 'gummi') a.cancel(); };
function press(b) {
  stop(b);
  const { x, y } = size(b);
  b.animate([frame(0, 0), frame(x, -y)], { duration: 80, easing: 'ease-out', fill: 'forwards', id: 'gummi' });
}
function release(b) {
  stop(b);
  b.animate(wobble(size(b)), { duration: 560, easing: 'ease-in-out', id: 'gummi' });
}

export function gummi(buzz = () => {}) {
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  let held = null;
  addEventListener('pointerdown', (e) => {
    const b = e.target.closest?.(WHO);
    if (!b || b.disabled || calm.matches) return;
    held = b; press(b); buzz(8);
  }, { passive: true });
  addEventListener('pointerup', () => { if (held) release(held); held = null; });
  addEventListener('pointercancel', () => { if (held) stop(held); held = null; }); // es wird gescrollt
  // Viele Tipps zeichnen die Seite neu. Dann wabbelt der Knopf weiter, der an derselben Stelle steht.
  addEventListener('click', (e) => {
    const b = e.target.closest?.(WHO);
    if (!b || calm.matches) return;
    const { act, v } = b.dataset, byKey = e.detail === 0;
    requestAnimationFrame(() => {
      if (b.isConnected) { if (byKey) release(b); return; }
      if (!act) return;
      const twin = [...document.querySelectorAll(`[data-act="${act}"]`)].find((x) => x.dataset.v === v && x.matches(WHO) && x.offsetWidth);
      if (twin) release(twin);
    });
  }, true);
}
