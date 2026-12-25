// Der Hieper: Rauchwolke, Gegner und Maskottchen der App. Mit jeder Wiederholung wird er kleiner.
// Bausteine von hinten nach vorn, jeder Bausch hat seinen eigenen Licht- und Schattenverlauf.
const BACK = [[48, 134, 30], [153, 132, 31], [60, 92, 31], [143, 90, 33], [80, 62, 27], [118, 58, 29]];
const FRONT = [[70, 154, 30], [131, 154, 30], [100, 160, 30], [58, 118, 32], [144, 116, 32], [82, 82, 34], [120, 80, 35]];
const dots = (list, more = '') => list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"${more}/>`).join('');

const eye = (x, look = [0, 0], lid = '') => `<ellipse cx="${x}" cy="106" rx="16" ry="18" class="white"/><g class="look"><circle cx="${x + look[0]}" cy="${108 + look[1]}" r="10.5" class="iris"/><circle cx="${x + look[0]}" cy="${108 + look[1]}" r="6" class="ink"/><circle cx="${x - 4 + look[0]}" cy="${103 + look[1]}" r="3.6" class="spark"/><circle cx="${x + 4 + look[0]}" cy="${112 + look[1]}" r="1.8" class="spark"/></g>${lid}`;
const cheeks = '<ellipse cx="56" cy="127" rx="10" ry="6" class="blush"/><ellipse cx="144" cy="127" rx="10" ry="6" class="blush"/>';
const hand = (x, y, turn = 0, side = 1) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${side} 1)"><circle r="14" class="puff"/><circle cx="9" cy="-9" r="6.5" class="puff"/><path d="M-9 0q3 3 0 6M-3 5q3 2 1 6" class="crease"/></g>`;

const MOODS = {
  angry: {
    label: 'Der Hieper schaut frech',
    arms: hand(22, 122, -14) + hand(178, 120, 14, -1),
    face: `${eye(77, [3, 1], '<path d="M58 84h38v18z" class="lid"/>')}${eye(123, [-3, 1], '<path d="M142 84h-38v18z" class="lid"/>')}
<path d="M56 85q20 1 36 15" class="brow"/><path d="M144 85q-20 1-36 15" class="brow"/>${cheeks}
<path d="M76 136q24 9 48-3-2 25-24 25-21 0-24-22z" class="ink"/><path d="M86 153q14-11 28-2-6 7-14 7-9 0-14-5z" class="tongue"/><path d="M83 138.500l5 9 6-7.500zM106 139.500l6 7.500 5-10z" class="spark"/>`,
  },
  dizzy: {
    label: 'Dem Hieper ist schwindelig',
    arms: hand(26, 150, 30) + hand(174, 150, -30, -1),
    face: `<g class="swirl"><path d="M77 107q0-4 4-4 6 0 6 6 0 8-9 8-11 0-11-11 0-13 13-13"/><path d="M123 107q0-4-4-4-6 0-6 6 0 8 9 8 11 0 11-11 0-13-13-13"/></g>
<path d="M60 88q12-9 26-5M140 88q-12-9-26-5" class="brow thin"/>${cheeks}<path d="M78 142q7-9 14 0t14 0 14 0" class="mouth"/><path d="M106 144q8 5 13 0v7q-1 7-7 6-6 0-6-7z" class="tongue"/>
<g class="stars"><path d="M44 40l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1zM154 32l2.500 6 6 .5-4.500 4 1.500 6-5.500-3-5.500 3 1.500-6-4.500-4 6-.5z"/></g>`,
  },
  sleep: {
    label: 'Der Hieper schläft',
    arms: hand(66, 158, 18) + hand(134, 158, -18, -1),
    face: `<path d="M62 107q15 13 30 0M108 107q15 13 30 0" class="mouth"/><path d="M66 113l-4 5M77 116v6M134 113l4 5M123 116v6" class="lash"/><path d="M62 90q12-6 24-2M138 90q-12-6-24-2" class="brow thin"/>${cheeks}
<ellipse cx="100" cy="136" rx="7" ry="8" class="ink"/><ellipse cx="100" cy="140" rx="4.500" ry="3.500" class="tongue"/><g class="bubble"><circle cx="116" cy="131" r="10"/><path d="M111 127q2-4 6-4"/></g>
<g class="zzz"><path d="M163 38h13l-13 15h13M181 14h9l-9 11h9"/></g>`,
  },
  happy: {
    label: 'Der Hieper freut sich',
    arms: hand(22, 130, 0) + `<g class="wave">${hand(180, 88, 24, -1)}</g>`,
    face: `${eye(77, [0, -1])}${eye(123, [0, -1])}<path d="M60 82q14-10 28-3M140 82q-14-10-28-3" class="brow thin"/>${cheeks}
<path d="M74 132q26 9 52 0-2 28-26 28t-26-28z" class="ink"/><path d="M85 152q15-11 30 0-6 8-15 8t-15-8z" class="tongue"/><path d="M80 134q20 6 40 0l-2 6q-18 5-36 0z" class="spark"/>`,
  },
};
export const MOOD_NAMES = Object.keys(MOODS);

let count = 0; // eigene Kennungen, damit mehrere Hieper auf einer Seite ihre Verläufe behalten
export function monster(mood = 'angry', size = 1) {
  const m = MOODS[mood], id = `h${++count}`;
  return `<svg class="monster ${mood}" viewBox="0 0 200 210" role="img" aria-label="${m.label}" style="--s:${size.toFixed(3)};--puff:url(#${id}p);--core:url(#${id}c);--iris:url(#${id}i);--ember:url(#${id}e)">
<defs><radialGradient id="${id}p" cx=".36" cy=".28" r=".78"><stop offset="0" class="s0"/><stop offset=".5" class="s1"/><stop offset="1" class="s2"/></radialGradient>
<radialGradient id="${id}c" cx=".42" cy=".36" r=".62"><stop offset="0" class="s0"/><stop offset=".72" class="s1"/><stop offset="1" class="s1" stop-opacity="0"/></radialGradient>
<radialGradient id="${id}i" cx=".5" cy=".75" r=".75"><stop offset="0" stop-color="#ffd23f"/><stop offset="1" stop-color="#ff6a1a"/></radialGradient>
<radialGradient id="${id}e"><stop offset="0" stop-color="#fff3a6"/><stop offset=".35" stop-color="#ffa62b"/><stop offset="1" stop-color="#ff4d1a" stop-opacity="0"/></radialGradient></defs>
<ellipse cx="100" cy="193" rx="66" ry="8" class="cast"/>
<g class="body"><g class="breath">
<g class="wisps"><path d="M76 48C60 38 62 22 74 20s14 12 5 13M124 44c18-8 18-26 5-29s-16 11-7 13" class="rim"/><path d="M76 48C60 38 62 22 74 20s14 12 5 13M124 44c18-8 18-26 5-29s-16 11-7 13"/><circle cx="79" cy="33" r="15" class="ember"/><circle cx="122" cy="28" r="15" class="ember"/><circle cx="79" cy="33" r="5" class="coal"/><circle cx="122" cy="28" r="5" class="coal"/></g>
<g class="feet"><ellipse cx="76" cy="183" rx="17" ry="10" class="puff"/><ellipse cx="124" cy="183" rx="17" ry="10" class="puff"/></g>
<g class="puff">${dots(BACK)}${dots(FRONT)}</g><ellipse cx="100" cy="120" rx="60" ry="50" class="core"/>
<path d="M54 74q-2-12 9-15 9-1 8 7-2 5-7 3M137 66q10-4 15 4 3 9-5 11-6 0-5-5M46 146q-4 9 5 13 8 2 9-5M147 150q9 1 9-7M92 60q6-8 15-3" class="crease"/>
<path d="M68 62q5-8 13-10" class="shine"/><circle cx="62" cy="71" r="3" class="spark"/>
<g class="face">${m.face}</g><g class="arms">${m.arms}</g></g>
<g class="motes puff"><circle cx="24" cy="78" r="6"/><circle cx="14" cy="62" r="3.500"/><circle cx="184" cy="152" r="5"/><circle cx="192" cy="138" r="3"/></g></g></svg>`;
}
