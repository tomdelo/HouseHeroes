// Der Hieper: ein Rauchwesen, das mit jeder Wiederholung kleiner wird.
const PUFFS = [[100, 118, 58], [56, 128, 36], [146, 126, 38], [70, 82, 36], [128, 78, 40], [100, 58, 30], [84, 150, 34], [124, 150, 32]];
const FACES = {
  angry: `<path d="M66 88l22 10M134 88l-22 10" class="line"/><circle cx="80" cy="108" r="9" class="eye"/><circle cx="120" cy="108" r="9" class="eye"/><circle cx="82" cy="110" r="4" class="pupil"/><circle cx="118" cy="110" r="4" class="pupil"/><path d="M78 138q22-16 44 0l-5 8q-17-10-34 0z" class="pupil"/><path d="M88 134l4 7 4-8M106 133l4 8 4-6" class="tooth"/>`,
  dizzy: `<path d="M72 100l15 15m0-15l-15 15M113 100l15 15m0-15l-15 15" class="line"/><path d="M80 138q6-8 12 0t12 0 12 0" class="line"/>`,
  sleep: `<path d="M70 108q10 9 20 0M110 108q10 9 20 0" class="line"/><ellipse cx="100" cy="134" rx="6" ry="7" class="pupil"/>`,
};
export function monster(mood = 'angry', size = 1) {
  const c = PUFFS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
  return `<svg class="monster ${mood}" viewBox="0 0 200 210" role="img" aria-label="Der Hieper" style="--s:${size.toFixed(3)}">
<ellipse cx="100" cy="192" rx="74" ry="9" class="cast"/>
<g class="body"><g class="wisps"><path d="M58 42q-14-14 0-26t4-16M146 38q14-12 2-24t-2-14" /></g>
<g class="shade">${c}</g><g class="light" transform="translate(-6 -8) scale(.97)">${c}</g>
<ellipse cx="72" cy="66" rx="15" ry="8" class="shine" transform="rotate(-32 72 66)"/>${FACES[mood]}</g></svg>`;
}
