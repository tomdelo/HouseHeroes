// Der Hieper: Rauchwolke, Gegner und Maskottchen der App. Mit jeder Wiederholung wird er kleiner.
// Hier steht nur, wie er aussieht. Bewegung und Reaktionen kommen aus mascot.js.
// Bausteine von hinten nach vorn, jeder Bausch hat seinen eigenen Licht- und Schattenverlauf.
const TUFTS = [[27, 150, 13], [33, 104, 14], [47, 72, 14], [173, 148, 14], [170, 102, 15], [158, 68, 14], [97, 42, 15], [38, 168, 13], [163, 167, 13]];
const BACK = [[48, 134, 30], [153, 132, 31], [60, 92, 31], [143, 90, 33], [80, 62, 27], [118, 58, 29]];
const FRONT = [[70, 154, 30], [131, 154, 30], [100, 160, 30], [58, 118, 32], [144, 116, 32], [82, 82, 34], [120, 80, 35]];
const dots = (list) => list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');

const both = (draw) => draw(77, 1) + draw(123, -1);
const eyes = ({ dx = 0, dy = 0, pupil = 6, iris = 10.5, lid = () => '' } = {}) => `<g class="eyes">${both((x, s) => `<ellipse cx="${x}" cy="106" rx="16" ry="18" class="white"/>`)}
<g class="look">${both((x, s) => `<circle cx="${x + dx * s}" cy="${108 + dy}" r="${iris}" class="iris"/><circle cx="${x + dx * s}" cy="${108 + dy}" r="${iris - 2.2}" class="ring"/><circle cx="${x + dx * s}" cy="${108 + dy}" r="${pupil}" class="ink"/><circle cx="${x + dx * s - 4}" cy="${103 + dy}" r="3.600" class="spark"/><circle cx="${x + dx * s + 4}" cy="${112 + dy}" r="1.800" class="spark"/>`)}</g>
${both((x) => `<path d="M${x - 15} 101a16 18 0 0 1 30 0q-15-8-30 0z" class="shadow"/>`)}${both(lid)}</g>`;
const brows = (d, thin = ' thin') => `<path d="${d}" class="brow${thin}"/>`;
const cheeks = `<ellipse cx="56" cy="127" rx="10" ry="6" class="blush"/><ellipse cx="144" cy="127" rx="10" ry="6" class="blush"/><path d="M52 129l3-5M57 130l3-5M141 130l3-5M146 129l3-5" class="hatch"/><g class="freckle"><circle cx="66" cy="132" r="1.500"/><circle cx="71" cy="135" r="1.200"/><circle cx="134" cy="132" r="1.500"/><circle cx="129" cy="135" r="1.200"/></g>`;
const hand = (x, y, turn = 0, side = 1) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${side} 1)"><circle r="14" class="puff"/><circle cx="-9" cy="8" r="7" class="puff"/><circle cx="-12" cy="-2" r="7" class="puff"/><circle cx="-6" cy="-10" r="7" class="puff"/><circle cx="9" cy="-9" r="6.500" class="puff"/><path d="M-10 3q4 1 5 4M-9-6q4 1 5 4" class="crease"/></g>`;
const arms = (l, r, wave = '') => `<g class="arm l">${hand(...l)}</g><g class="arm r ${wave}">${hand(...r, -1)}</g>`;
const grin = '<path d="M74 132q26 9 52 0-2 28-26 28t-26-28z" class="ink"/><path d="M85 152q15-11 30 0-6 8-15 8t-15-8z" class="tongue"/><path d="M80 134q20 6 40 0l-2 6q-18 5-36 0z" class="spark"/>';
const heart = (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 9C-14 0-10-10-4-9-1-9 0-6 0-5 0-6 1-9 4-9 10-10 14 0 0 9z" class="heart"/>`;

const CAP = '<g class="cap"><path d="M61 66C58 55 58 46 63 37 50 42 42 52 35 70 26 36 58 6 100 13c26 5 36 22 35 44q-37-13-74 9z" class="cloth"/><path d="M42 32q8 4 12 11M64 18q8 10 9 32M92 14q8 12 7 32M116 20q7 12 6 28" class="stripe"/><path d="M61 65q36-20 75-9" class="fur"/><circle cx="34" cy="74" r="9" class="spark pom"/><path d="M30 73q4-4 8 0" class="crease"/></g>';
const BAND = '<g class="band"><path d="M48 80Q98 54 154 77l-1 10Q98 65 50 91z" class="cloth"/><path d="M50 85Q98 60 153 82" class="stripe"/></g>';

const MOODS = {
  angry: {
    label: 'Der Hieper schaut frech', arms: arms([22, 122, -14], [178, 120, 14]),
    face: `${eyes({ dx: 3, dy: 1, lid: (x, s) => `<path d="M${x - 15 * s} 93A17.500 19.500 0 0 ${s > 0 ? 1 : 0} ${x + 17 * s} 102z" class="lid"/>` })}${brows('M56 85q20 1 36 15M144 85q-20 1-36 15', '')}${cheeks}
<path d="M76 136q24 9 48-3-2 25-24 25-21 0-24-22z" class="ink"/><path d="M86 153q14-11 28-2-6 7-14 7-9 0-14-5z" class="tongue"/><path d="M83 138.500l5 9 6-7.500zM106 139.500l6 7.500 5-10z" class="spark"/>`,
  },
  dizzy: {
    label: 'Dem Hieper ist schwindelig', arms: arms([26, 150, 30], [174, 150, -30]),
    face: `<g class="swirl"><path d="M77 107q0-4 4-4 6 0 6 6 0 8-9 8-11 0-11-11 0-13 13-13"/><path d="M123 107q0-4-4-4-6 0-6 6 0 8 9 8 11 0 11-11 0-13-13-13"/></g>
${brows('M60 88q12-9 26-5M140 88q-12-9-26-5')}${cheeks}<path d="M78 142q7-9 14 0t14 0 14 0" class="mouth"/><path d="M106 144q8 5 13 0v7q-1 7-7 6-6 0-6-7z" class="tongue"/>
<g class="stars"><path d="M44 40l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1zM154 32l2.500 6 6 .5-4.500 4 1.500 6-5.500-3-5.500 3 1.500-6-4.500-4 6-.5z"/></g>`,
  },
  sleep: {
    label: 'Der Hieper schläft', arms: arms([66, 158, 18], [134, 158, -18]), hat: CAP,
    face: `<path d="M62 107q15 13 30 0M108 107q15 13 30 0" class="mouth"/><path d="M66 113l-4 5M77 116v6M134 113l4 5M123 116v6" class="lash"/>${brows('M62 90q12-6 24-2M138 90q-12-6-24-2')}${cheeks}
<ellipse cx="100" cy="136" rx="7" ry="8" class="ink"/><ellipse cx="100" cy="140" rx="4.500" ry="3.500" class="tongue"/><g class="bubble"><circle cx="116" cy="131" r="10"/><path d="M111 127q2-4 6-4"/></g>
<g class="zzz"><path d="M163 38h13l-13 15h13M181 14h9l-9 11h9"/></g>`,
  },
  happy: {
    label: 'Der Hieper freut sich', arms: arms([22, 130, 0], [180, 88, 24], 'wave'),
    face: `${eyes({ dy: -1 })}${brows('M60 82q14-10 28-3M140 82q-14-10-28-3')}${cheeks}${grin}`,
  },
  laugh: {
    label: 'Der Hieper lacht', arms: arms([48, 150, 24], [152, 150, -24]),
    face: `<path d="M62 112q15-20 30 0M108 112q15-20 30 0" class="mouth"/>${brows('M60 86q14-10 28-3M140 86q-14-10-28-3')}${cheeks}${grin}<path d="M56 112q-7 9-2 12 6 2 6-4 0-4-4-8zM144 112q7 9 2 12-6 2-6-4 0-4 4-8z" class="drop"/>`,
  },
  love: {
    label: 'Der Hieper genießt das Streicheln', arms: arms([58, 146, 34], [142, 146, -34]),
    face: `${heart(77, 107, 1.55)}${heart(123, 107, 1.55)}${brows('M62 84q13-8 26 0M138 84q-13-8-26 0')}${cheeks}<path d="M80 134q20 20 40 0" class="mouth"/><path d="M92 143q8 4 16 0 0 11-8 11t-8-11z" class="tongue"/>`,
  },
  ouch: {
    label: 'Der Hieper kneift die Augen zu', arms: arms([30, 104, -30], [170, 104, 30]),
    face: `<path d="M65 96l22 11-22 11M135 96l-22 11 22 11" class="mouth"/>${brows('M60 90q14-3 26 4M140 90q-14-3-26 4')}${cheeks}
<rect x="78" y="132" width="44" height="20" rx="9" class="ink"/><path d="M83 136h34v5H83zM83 144h34v4q-17 3-34 0z" class="spark"/><path d="M92 135v14M100 135v14M108 135v14" class="gap"/>`,
  },
  wow: {
    label: 'Der Hieper staunt', arms: arms([20, 100, -20], [180, 100, 20]),
    face: `${eyes({ pupil: 3.6, iris: 8 })}${brows('M60 76q14-11 28-4M140 76q-14-11-28-4')}${cheeks}<ellipse cx="100" cy="143" rx="11" ry="14" class="ink"/><ellipse cx="100" cy="151" rx="7" ry="5" class="tongue"/>`,
  },
  yawn: {
    label: 'Der Hieper gähnt', arms: arms([26, 92, -34], [122, 152, -10]),
    face: `<path d="M62 104q15 9 30 0M108 104q15 9 30 0" class="mouth"/>${brows('M60 86q14-9 27-2M140 86q-14-9-27-2')}${cheeks}<ellipse cx="100" cy="142" rx="19" ry="21" class="ink"/><path d="M86 153q14-10 28 0-5 10-14 10t-14-10z" class="tongue"/><path d="M89 125q11-5 22 0l-2 5q-9-3-18 0z" class="spark"/><path d="M56 106q-7 9-2 12 6 2 6-4 0-4-4-8z" class="drop"/>`,
  },
};
export const MOOD_NAMES = Object.keys(MOODS);

/** Wechselt Gesicht, Hände und Kopfbedeckung an einem gezeichneten Hieper. */
export function setMood(svg, mood) {
  const m = MOODS[mood];
  svg.classList.remove(...MOOD_NAMES); svg.classList.add(mood);
  svg.setAttribute('aria-label', m.label);
  svg.querySelector('.face').innerHTML = m.face;
  svg.querySelector('.arms').innerHTML = m.arms;
  svg.querySelector('.hat').innerHTML = m.hat ?? (svg.classList.contains('sporty') ? BAND : '');
}

const curl = (side, d, x, y) => `<g class="curl ${side}"><path d="${d}" class="rim"/><path d="${d}"/><circle cx="${x}" cy="${y}" r="15" class="ember"/><circle cx="${x}" cy="${y}" r="5" class="coal"/><circle cx="${x - 1.500}" cy="${y - 1.500}" r="1.600" class="spark"/></g>`;
let count = 0; // eigene Kennungen, damit mehrere Hieper auf einer Seite ihre Verläufe behalten
export function monster(mood = 'angry', size = 1, sporty = false) {
  const m = MOODS[mood], id = `h${++count}`;
  return `<svg class="monster ${mood}${sporty ? ' sporty' : ''}" viewBox="0 0 200 210" role="img" aria-label="${m.label}" style="--s:${size.toFixed(3)};--puff:url(#${id}p);--core:url(#${id}c);--iris:url(#${id}i);--ember:url(#${id}e);--bounce:url(#${id}b)">
<defs><radialGradient id="${id}p" cx=".36" cy=".28" r=".78"><stop offset="0" class="s0"/><stop offset=".5" class="s1"/><stop offset="1" class="s2"/></radialGradient>
<radialGradient id="${id}c" cx=".42" cy=".36" r=".62"><stop offset="0" class="s0"/><stop offset=".72" class="s1"/><stop offset="1" class="s1" stop-opacity="0"/></radialGradient>
<radialGradient id="${id}i" cx=".5" cy=".75" r=".75"><stop offset="0" stop-color="#ffd23f"/><stop offset="1" stop-color="#ff6a1a"/></radialGradient>
<radialGradient id="${id}b"><stop offset="0" class="sf" stop-opacity=".5"/><stop offset="1" class="sf" stop-opacity="0"/></radialGradient>
<radialGradient id="${id}e"><stop offset="0" stop-color="#fff3a6"/><stop offset=".35" stop-color="#ffa62b"/><stop offset="1" stop-color="#ff4d1a" stop-opacity="0"/></radialGradient></defs>
<g class="ground"><ellipse cx="100" cy="193" rx="66" ry="8" class="cast"/></g>
<g class="body"><g class="breath">
<g class="wisps">${curl('l', 'M76 48C60 38 62 22 74 20s14 12 5 13', 79, 33)}${curl('r', 'M124 44c18-8 18-26 5-29s-16 11-7 13', 122, 28)}</g>
<g class="feet">${[['l', 76], ['r', 124]].map(([s, x]) => `<g class="foot ${s}"><ellipse cx="${x}" cy="183" rx="17" ry="10" class="puff"/><path d="M${x - 5} 186v5M${x + 3} 187v5" class="crease"/></g>`).join('')}</g>
<g class="puff">${dots(TUFTS)}${dots(BACK)}${dots(FRONT)}</g>
<ellipse cx="100" cy="180" rx="62" ry="24" class="bounce"/>
<g class="front"><ellipse cx="100" cy="120" rx="60" ry="50" class="core"/>
<path d="M54 74q-2-12 9-15 9-1 8 7-2 5-7 3M137 66q10-4 15 4 3 9-5 11-6 0-5-5M46 146q-4 9 5 13 8 2 9-5M147 150q9 1 9-7M92 60q6-8 15-3M96 173q6 5 11-1 1-6-5-6-4 1-3 4M32 128q-4 6 0 11M168 124q5 5 2 12" class="crease"/>
<path d="M68 62q5-8 13-10M112 52q5-3 10-2" class="shine"/><circle cx="62" cy="71" r="3" class="spark"/></g>
<g class="hat">${m.hat ?? (sporty ? BAND : '')}</g><g class="face">${m.face}</g><g class="arms">${m.arms}</g></g>
<g class="motes puff"><circle cx="24" cy="78" r="6"/><circle cx="14" cy="62" r="3.500"/><circle cx="184" cy="158" r="5"/><circle cx="192" cy="142" r="3"/></g><g class="fx"></g></g></svg>`;
}
