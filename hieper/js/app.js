import * as C from './core.js';
import { AREAS, CHALLENGES, PLACES, pick, target } from './challenges.js';
import { MOVES, play } from './figure.js';
import { trainer } from './person.js';
import * as S from './streak.js';
import * as T from './team.js';
import * as K from './ki.js';
import * as D from './diary.js';
import * as Q from './quotes.js';
import * as G from './games.js';
import { connectHeart, connectScale, hasBluetooth, startMotion } from './devices.js';
import { monster } from './monster.js';
import { live } from './mascot.js';
import { gummi } from './press.js';
import { native } from './native.js';

const KEY = 'hieper.v1';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const nf = (n, d = 0) => n.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
const euro = (n) => n.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
const date = (t) => new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' });
const localInput = (t) => { const d = new Date(t); return new Date(t - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
const parseNum = (s) => Number(String(s).trim().replace(',', '.'));
const embedded = window.top !== window; // Vorschau im Rahmen, dort sind Downloads gesperrt

let state = load();
const supporter = () => state.settings.role === 'support';
let tab = supporter() ? 'team' : 'heute';
let joining = null; // Code aus einer Einladung, '' = Mitspielen ohne Code, null = normaler Start
let fight = null;
let pulse = null, dropHeart = null, dropScale = null;
let chartDay = null;
const seg = { belohnung: 'wishes', verlauf: 'days', moves: 'legs', coach: 'chat', diary: 'write' };
let sugar = null; // letzter Wert vom Sensor, nur in der Android-App

function checked(raw) { const s = C.normalize(raw); if (!s) return null; s.ai = K.restore(s.ai); return D.restore(s); }
function load() {
  try { return checked(JSON.parse(localStorage.getItem(KEY))) ?? C.newState(); } catch { return C.newState(); }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { toast('Speichern hat nicht geklappt. Ist der Speicher voll oder privates Surfen an?'); }
  syncWatch();
}
function add(event) {
  const e = { id: C.newId(), t: Date.now(), ...event };
  withSeries(() => {
    state.events.push(e);
    state.events.sort((a, b) => a.t - b.t);
  }, e.type !== 'smoke'); // nach einer Zigarette wird nicht gefeiert, die Serie zählt trotzdem
  save();
  if (state.team && ['craving', 'train'].includes(e.type)) syncTeam();
  return e;
}
// Merkt sich eine Feier, wenn die Serie durch fn einen Meilenstein erreicht
const cheers = [];
function withSeries(fn, cheer = true) {
  const before = S.streak(state, Date.now()).n, result = fn(), { n } = S.streak(state, Date.now());
  if (cheer && n > before && S.SERIES_CHEERS.includes(n)) cheers.push({ title: `${n} Tage dabei!`, text: 'Du bleibst dran, Tag für Tag. Genau so wird aus einem Vorsatz eine Gewohnheit.' });
  return result;
}
// Die Uhr bekommt nur, was sie anzeigt, nicht den ganzen Verlauf.
function syncWatch() {
  const s = state.settings;
  if (!native || !s.onboarded || supporter()) return;
  native.call('sync', { quitAt: s.quitAt, since: C.smokeFreeSince(state), points: C.points(state, Date.now()).balance, gentle: s.gentle, diabetes: s.diabetes, sugarLow: s.sugarLow, sugarHigh: s.sugarHigh, look: s.look }).catch((e) => console.warn('Uhr nicht erreichbar', e));
}
async function fetchWatch() {
  const list = await native.call('watchResults');
  if (!list.length || !state.settings.onboarded || supporter()) return;
  const n = withSeries(() => list.filter((r) => C.addWatchResult(state, r)).length);
  save(); syncTeam();
  await native.call('watchAck', { ids: list.map((r) => r.id) });
  if (n) { if (!fight && !$('sheet').open) render(); toast(n === 1 ? 'Ein Hieper von der Uhr übernommen.' : `${n} Hieper von der Uhr übernommen.`); }
}
const sugarText = () => `${nf(sugar.mgdl)} mg/dl, ${C.sugarTrend(sugar.rate)}, vor ${Math.max(0, Math.round((Date.now() - sugar.time) / 60000))} Min.`;
const pl = (n, one, many) => `${n} ${n === 1 ? one : many}`;
let toastTimer;
function toast(text) {
  $('toast').textContent = text;
  // Neu öffnen, damit der Hinweis über einem offenen Dialog liegt
  if ($('toast').showPopover && $('toast').matches(':popover-open')) $('toast').hidePopover();
  $('toast').showPopover?.();
  $('toast').classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('on'), 3500);
}
const buzz = (p) => navigator.userActivation?.hasBeenActive !== false && navigator.vibrate?.(p);

/* ---------- Seiten ---------- */

const ICONS = {
  heute: '<path d="M12 3c3 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 4 4 1-3 0-5 0-8z"/>',
  belohnung: '<path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-5 0-5-5-2-4 1 0 2 2 2 4zm0 0c5 0 5-5 2-4-1 0-2 2-2 4z"/>',
  verlauf: '<path d="M5 20v-7M12 20V5M19 20v-10"/>',
  team: '<path d="M3 20c0-4 3-6 6-6s6 2 6 6M16 14c3 0 5 2 5 5"/><circle cx="9" cy="8" r="3.5"/><path d="M15.500 4.800a3.500 3.500 0 0 1 0 6.400"/>',
  mehr: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
};
const TABS = { heute: 'Heute', team: 'Team', belohnung: 'Belohnung', verlauf: 'Verlauf', mehr: 'Mehr' };
const tabs = () => Object.entries(TABS).filter(([k]) => !supporter() || ['team', 'mehr'].includes(k));
const home = () => (supporter() ? 'team' : 'heute');

// Der Hieper auf der Startseite: reagiert auf Finger und Schütteln und redet mit.
let hinted = false, hush = null, pet = null;
function speak(text) {
  const p = document.querySelector('.say');
  if (!p) return;
  p.textContent = text; p.classList.add('on');
  clearTimeout(hush); hush = setTimeout(() => p.classList.remove('on'), Math.max(2400, 1500 + text.length * 60)); // Zeit zum Lesen
}
// Schon gezeigte Sprüche bleiben gemerkt, auch nach dem Schließen
const SAID = 'hieper.said';
let said = [];
try { said = JSON.parse(localStorage.getItem(SAID)) ?? []; if (!Array.isArray(said)) said = []; } catch { /* dann eben von vorn */ }
function quote() {
  const text = Q.next(state, Date.now(), said, lines()?.pet);
  try { localStorage.setItem(SAID, JSON.stringify(said)); } catch { /* Speicher voll */ }
  return text;
}
function petHieper() {
  const svg = document.querySelector('#view .pet .monster, #view .welcome .monster');
  pet?.stop(); pet = null; // render() kann beim Tageswechsel zweimal laufen
  if (!svg) return;
  pet = live(svg, { touch: !!svg.closest('.pet'), say: speak, buzz, shake: true, quote });
  if (!hinted && document.querySelector('.say')) { hinted = true; setTimeout(() => { if (svg.isConnected && !$('sheet').open && !fight) speak(said.length ? quote() : 'Stups mich mal an!'); }, 1500); }
}

let shownLook = null;
function paintLook() {
  const { look } = state.settings, root = document.documentElement, meta = document.querySelector('meta[name=theme-color]');
  root.dataset.look = look;
  const color = getComputedStyle(meta).color, [r, g, b] = color.match(/[\d.]+/g).map(Number);
  if (shownLook === look + color) return;
  shownLook = look + color;
  meta.content = color;
  // Android färbt damit Status- und Navigationsleiste, auch beim nächsten Start.
  native?.call('look', { r, g, b, night: matchMedia('(prefers-color-scheme:dark)').matches, light: (r * 299 + g * 587 + b * 114) / 1000 > 140 }).catch((e) => console.warn('Leisten nicht gefärbt', e));
}
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', paintLook);

function render() {
  paintLook();
  const on = state.settings.onboarded;
  $('nav').hidden = !on;
  $('nav').innerHTML = tabs().map(([k, n]) => `<button data-act="tab" data-v="${k}" ${k === tab ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>${n}${k === 'belohnung' && state.events.some((e) => e.type === 'redeem' && !e.used) ? '<i class="dot" title="Gutschein offen"></i>' : ''}</button>`).join('');
  const top = $('view').scrollTop;
  $('view').innerHTML = on ? { heute, team, belohnung, verlauf, mehr }[tab]() : joining === null ? welcome() : supportStart();
  $('view').scrollTop = top;
  if (on) fit($('view'));
  if (on && tab === 'heute') tick();
  petHieper();
  setTimeout(celebrate, 60); // nach dem Schließen eines Dialogs
}

const nameField = (s) => `<label for="f-name">Wie heißt du?<small>Freiwillig. Nur dein Team sieht ihn, falls du eins hast.</small><input id="f-name" name="name" maxlength="40" autocomplete="off" value="${esc(s.name)}"></label>`;
const quitField = (s) => `<label for="f-quit">Dein Rauchstopp<small>Liegt er in der Zukunft, übst du bis dahin schon mal.</small><input id="f-quit" name="quitAt" type="datetime-local" required value="${localInput(s.quitAt ?? Date.now())}"></label>`;
const cigFields = (s) => `<label for="f-cigs">Zigaretten pro Tag<small>Vor dem Rauchstopp, ehrlich geschätzt.</small><input id="f-cigs" name="cigsPerDay" inputmode="numeric" required value="${s.cigsPerDay}"></label>
<div class="two"><label for="f-price">Preis pro Packung<input id="f-price" name="packPrice" inputmode="decimal" required value="${nf(s.packPrice, 2)}"></label>
<label for="f-size">Stück pro Packung<input id="f-size" name="packSize" inputmode="numeric" required value="${s.packSize}"></label></div>`;
const healthFields = (s) => `<label class="check" for="f-gentle"><input id="f-gentle" name="gentle" type="checkbox" ${s.gentle ? 'checked' : ''}><span>Nur gelenkschonende Übungen<br><small>Ohne Sprünge und tiefe Kniebeugen.</small></span></label>
<label class="check" for="f-diabetes"><input id="f-diabetes" name="diabetes" type="checkbox" ${s.diabetes ? 'checked' : ''}><span>Ich habe Diabetes<br><small>Vor jeder Sportrunde geht es erst um deinen Zucker.</small></span></label>
<div class="limits note"><div class="two"><label for="f-low">Kein Sport unter<input id="f-low" name="sugarLow" inputmode="numeric" value="${s.sugarLow}"></label><label for="f-high">Kein Sport über<input id="f-high" name="sugarHigh" inputmode="numeric" value="${s.sugarHigh}"></label></div>
<small>In mg/dl. Trag die Grenzen ein, die du mit deinem Diabetesteam besprochen hast. Sprich dort auch den Rauchstopp an, dein Insulinbedarf kann sich ändern.</small></div>`;

const STEPS = 3;
function welcome() {
  const s = state.settings, back = '<button type="button" data-act="step" data-v="-1">Zurück</button>', next = '<button type="button" class="big" data-act="step" data-v="1">Weiter</button>';
  return `<div class="page intro"><header class="welcome"><div><h1>Das ist der Hieper.</h1><p>Immer wenn er kommt, machst du ihn mit einer kurzen Sportrunde klein.</p></div>${monster('angry', 1)}</header>
<form data-form="profile" data-step="1"><input type="hidden" name="part" value="all">
<fieldset>${nameField(s)}${quitField(s)}${next}<button type="button" class="link" data-act="support">Ich will nur jemandem helfen</button></fieldset>
<fieldset><h2>Wie viel rauchst du?</h2>${cigFields(s)}<div class="steps">${back}${next}</div></fieldset>
<fieldset><h2>Damit es zu dir passt</h2>${healthFields(s)}<small>Bei Herz- oder Lungenerkrankungen, in der Schwangerschaft oder nach langer Sportpause sprich vorher mit deiner Arztpraxis.</small><div class="steps">${back}<button class="big">Los geht's</button></div></fieldset></form></div>`;
}

// Start für alle, die nicht selbst aufhören, sondern beim Wochenboss mitkämpfen
function supportStart() {
  const s = state.settings;
  return `<div class="page intro"><header class="welcome"><div><h1>Du kämpfst mit.</h1><p>Jede Übung von euch trifft denselben Boss.</p></div>${monster('angry', 1)}</header>
<form data-form="support" data-step="1"><fieldset><label for="f-name">Dein Name<small>Den sieht nur dein Team.</small><input id="f-name" name="name" maxlength="20" required autocomplete="off" value="${esc(s.name)}"></label>
${codeField(joining)}<div class="steps"><button type="button" data-act="support" data-v="back">Zurück</button><button type="button" class="big" data-act="step" data-v="1">Weiter</button></div></fieldset>
<fieldset><h2>Damit es zu dir passt</h2>${healthFields(s)}<div class="steps"><button type="button" data-act="step" data-v="-1">Zurück</button><button class="big">Los geht's</button></div></fieldset></form></div>`;
}
const codeField = (code) => `<label for="f-code">Team-Code<small>Acht Zeichen aus der Einladung.</small><input id="f-code" name="code" class="code" maxlength="12" required autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(code ?? '')}"></label>`;

function duration(ms) {
  const m = Math.max(0, Math.floor(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
  if (d) return [pl(d, 'Tag', 'Tage'), `${h} Std. ${m % 60} Min.`];
  if (h) return [`${h} Std.`, `${m % 60} Min.`];
  return [`${m} Min.`, ''];
}

function heute() {
  const now = Date.now(), s = state.settings, prep = C.isPrep(state, now), p = C.points(state, now), lv = C.level(p.earned);
  const days = prep ? 0 : (now - C.smokeFreeSince(state)) / C.DAY;
  const next = C.BODY.find(([d]) => d > days), q = S.quests(state, now), row = S.streak(state, now);
  return `<div class="home"><header class="hero">
<div class="top"><span>${s.name ? `Hallo ${esc(s.name)}` : 'Hallo'}</span><button class="purse" data-act="tab" data-v="belohnung" aria-label="${p.balance} Punkte, zu den Belohnungen">${nf(p.balance)} Punkte</button></div>
<div class="clock"><b id="c-main"></b><span id="c-sub"></span></div>
${sugar && s.diabetes ? `<p class="sugar">Zucker: ${sugarText()}</p>` : ''}<div class="den"><button class="stage pet" aria-label="Hieper. Antippen, streicheln oder ziehen.">${monster(days >= 1 ? 'sleep' : 'angry', Math.max(0.5, 1 - days / 60))}</button><p class="say" role="status"></p><button class="book" data-act="open" data-v="diary"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h13v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8.500 3v18M12 8h4M12 12h4"/></svg>Tagebuch${unread() ? '<i class="dot" title="Neue Zusammenfassung"></i>' : ''}</button><button class="book games" data-act="games"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7h8a6 6 0 0 1 5.6 8.2c-.8 2.3-3.3 2.6-4.6.8L15.500 14h-7L7 16c-1.3 1.8-3.8 1.5-4.6-.8A6 6 0 0 1 8 7zM8.500 9v3M7 10.500h3M15.500 10.500h.01"/></svg>Spielen</button></div>
<button class="big" data-act="fight">Ich hab Hieper!</button>
<div class="links"><button class="link" data-act="smoke">Ich habe geraucht</button>${state.ai ? '<button class="link" data-act="open" data-v="coach">Mit dem Coach reden</button>' : ''}</div></header>
<div class="tiles">
<button class="tile ${row.today ? '' : 'todo'}" data-act="open" data-v="series"><b>${row.n ? `${pl(row.n, 'Tag', 'Tage')} dabei` : 'Dranbleib-Serie'}</b><small>${row.today ? 'Heute zählt schon' : 'Heute noch offen'}</small><span class="dots" aria-hidden="true">${S.week(state, now).map((d) => `<i class="${d.status}"></i>`).join('')}</span></button>
<button class="tile ${q.ready ? 'ready todo' : ''}" data-act="open" data-v="quests"><b>${q.ready ? 'Truhe öffnen' : 'Aufgaben'}</b><small>${q.chest ? 'Alles erledigt' : `${q.done} von ${q.list.length} erledigt`}</small>${chestSvg(!!q.chest)}</button>
<button class="tile" data-act="open" data-v="progress"><b>Level ${lv.n}</b><small>${lv.title}</small><span class="meter"><i style="width:${lv.share * 100}%"></i></span></button>
<button class="tile" data-act="open" data-v="body"><b>${prep ? 'Vor dem Stopp' : 'Dein Körper'}</b><small>${prep ? `Heute ${smokedToday(now)} von sonst ${s.cigsPerDay}` : next ? `Nächstes Ziel: ${next[1]}` : 'Alle Ziele erreicht'}</small></button>
</div></div>`;
}
const smokedToday = (now) => state.events.filter((e) => e.type === 'smoke' && C.dayKey(e.t) === C.dayKey(now)).length;

/* ---------- Team ---------- */

const PRIVACY = 'Dein Team sieht nur deinen Namen und wie viel Schaden du machst. Keine Hieper, keine Zigaretten, keine Zucker- oder Gewichtswerte.';
function team() {
  const now = Date.now(), d = state.team?.data;
  if (!state.team) return `<div class="page team"><h1>Zusammen gegen den Boss</h1><p>Jede Woche kommt ein großer Hieper. Jede Übung von euch trifft ihn, bis er sich in Luft auflöst.</p>
<div class="stage boss" style="--hue:-70deg">${monster('angry', 1)}</div><button class="big" data-act="team" data-v="create">Team gründen</button><button data-act="team" data-v="join">Ich habe einen Code</button><small>${PRIVACY}</small></div>`;
  if (!d) return `<div class="page team"><h1>Euer Team</h1><p role="status">Lade euren Boss …</p><button data-act="open" data-v="team">Team verwalten</button></div>`;
  const b = T.boss(d.week), left = Math.max(0, d.hp - d.damage), share = left / d.hp, can = T.hitsLeft(state, now), most = Math.max(1, ...d.members.map((m) => m.damage));
  const old = now - (state.team.at ?? now) > 6 * 3600000 ? ' <small>Stand von vorhin, gerade keine Verbindung.</small>' : '';
  return `<div class="page team"><div class="row"><h1>${b.name}</h1><small>${d.won ? 'Besiegt!' : d.daysLeft === 1 ? 'Letzter Tag' : `Noch ${d.daysLeft} Tage`}</small></div>
<button class="stage pet boss" style="--hue:${b.hue}deg" aria-label="${b.name}. Antippen oder ziehen.">${monster(d.won ? 'sleep' : 'angry', d.won ? 0.45 : 0.55 + 0.45 * share)}</button>
<div class="life"><div class="meter" role="img" aria-label="Noch ${left} von ${d.hp} Leben"><i style="width:${share * 100}%"></i></div><div class="row"><b>${d.won ? 'Ihr habt ihn geschafft' : `${nf(left)} von ${nf(d.hp)} Leben`}</b>${old}</div></div>
<ul class="mates">${d.members.map((m) => `<li><span>${esc(m.name)}${m.me ? ' (du)' : ''}</span><i><u style="width:${(m.damage / most) * 100}%"></u></i><b>${m.damage}</b></li>`).join('')}</ul>
${d.members.length < 2 ? '<button data-act="share">Mitspieler einladen</button>' : `<button class="prizeline" data-act="open" data-v="prize"><small>${d.won ? 'Eure Belohnung nächstes Mal' : 'Eure Belohnung'}</small><b>${d.prize ? esc(d.prize) : 'Sucht euch etwas aus'}</b></button>`}
<button class="big" data-act="attack">${can ? 'Angreifen' : 'Trotzdem trainieren'}</button>
<div class="row"><small>${d.won ? 'Am Montag kommt der nächste Boss.' : can ? `Heute noch ${pl(can, 'Treffer', 'Treffer')} für dich` : 'Heute hast du alle Treffer geschafft.'}</small><button class="link" data-act="open" data-v="team">Team verwalten</button></div></div>`;
}

let syncing = null, again = false;
function takeTeam(data) { // neuen Stand übernehmen und nur bei Änderungen neu zeichnen
  const old = JSON.stringify({ ...state.team.data, now: 0 });
  state.team.data = data; state.team.at = Date.now();
  const won = T.takeWins(state, data, Date.now(), C.newId);
  for (const w of won) cheers.push({ title: `${T.boss(w.week).name} ist besiegt!`, text: `Das habt ihr zusammen geschafft. +${T.WIN_POINTS} Punkte${w.prize ? ` und eure Belohnung: ${esc(w.prize)}` : ''}.` });
  save();
  if (fight || $('sheet').open) return;
  if (won.length || (tab === 'team' && old !== JSON.stringify({ ...data, now: 0 }))) render();
}
function syncTeam() {
  if (!state.team) return;
  if (syncing) { again = true; return; }
  const { token } = state.team;
  syncing = T.ask('sync', { token, hits: T.hits(state, Date.now()) }).then((d) => { if (state.team?.token === token) takeTeam(d); }).catch((e) => {
    if (e.code !== 'token' || state.team?.token !== token) return;
    state.team = null; save(); toast(e.message); if (!fight && !$('sheet').open) render();
  }).finally(() => { syncing = null; if (again) { again = false; syncTeam(); } });
}
async function enterTeam(op, args) {
  const { token, ...data } = await T.ask(op, args);
  state.team = { token, code: data.code, joined: Date.now(), data: null };
  takeTeam(data);
}
// Knopf sperren, solange auf das Netz gewartet wird
async function busy(form, fn) {
  const b = form.querySelector('button:not([type=button])');
  b.disabled = true;
  try { await fn(); } catch (e) { toast(embedded ? 'In dieser Vorschau ist das Internet gesperrt. In der echten App klappt es.' : e.message); } finally { b.disabled = false; }
}
const teamForm = (kind) => sheet(`<form data-form="team" data-id="${kind}"><h2>${kind === 'join' ? 'Team beitreten' : 'Team gründen'}</h2>
<label for="t-name">Dein Name im Team<input id="t-name" name="name" maxlength="20" required autocomplete="off" value="${esc(state.settings.name.slice(0, 20))}"></label>${kind === 'join' ? codeField(joining) : ''}<small>${PRIVACY}</small>
<div class="two">${cancel}<button class="go">${kind === 'join' ? 'Beitreten' : 'Gründen'}</button></div></form>`);

/* ---------- Coach (KI) ---------- */

const KI_INFO = 'Der Coach ist eine KI von OpenAI. Dorthin gehen nur deine Nachrichten und Spieldaten, das Tagebuch nur, wenn du es dort erlaubst: Stärke, Auslöser, Tageszeit, Übungen, Serie und Level. Kein Name, kein Zucker, kein Gewicht, keine Zigaretten.';
let chat = [], waiting = false, reviewing = false; // Das Gespräch lebt nur, solange die App offen ist
const lines = () => (state.ai?.lines?.day === C.dayKey(Date.now()) ? state.ai.lines : null);
let fetching = 0;
// Einmal am Tag neue Sprüche holen. Klappt es nicht, bleiben die eingebauten.
async function freshLines() {
  if (!state.ai || supporter() || lines() || Date.now() - fetching < 30 * 60000) return;
  fetching = Date.now();
  const { ai } = state;
  try {
    const l = await K.ask('lines', ai.code, { data: K.collect(state, Date.now()) });
    if (state.ai?.code !== ai.code) return;
    state.ai.lines = { day: C.dayKey(Date.now()), ...l }; save();
    if (tab === 'heute' && !fight && !$('sheet').open) petHieper();
  } catch (e) { console.warn('Keine neuen Sprüche', e.message); }
}
const coachStart = () => `<h2>Dein Coach</h2><p>Schreib ihm, wenn es schwer wird. Dazu gibt es jeden Tag neue Sprüche und einmal pro Woche einen Rückblick.</p>
<form data-form="ki"><label for="k-code">Zugangscode<input id="k-code" name="code" class="code" required maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>
<label class="check" for="k-ok"><input id="k-ok" name="ok" type="checkbox" required><span>Einverstanden<br><small>${KI_INFO} OpenAI kann Texte eine Zeit lang aufbewahren, um Missbrauch zu prüfen.</small></span></label>
<div class="two">${cancel}<button class="go">Einschalten</button></div></form>`;
const ACTIONS = { fight: '<button class="go" data-act="chatfight">Ich hab Hieper!</button>', help: '<button data-act="open" data-v="help">Mit einem Menschen reden</button>',
  crisis: '<a class="call" href="tel:08001110111">0800 1110111 anrufen</a>' };
const chatView = () => `<div class="chat" id="chat" role="log" aria-label="Gespräch">${chat.length ? '' : '<p class="bot">Na, wie läuft es gerade?</p>'}${chat.map((m, i) => `<p class="${m.me ? 'me' : 'bot'}">${esc(m.text)}</p>${i === chat.length - 1 && ACTIONS[m.action] ? ACTIONS[m.action] : ''}`).join('')}${waiting ? '<p class="bot wait" aria-label="Coach schreibt"><i></i><i></i><i></i></p>' : ''}</div>
${chat.length ? '' : `<div class="starters">${['Ich will jetzt rauchen', 'Mir ist langweilig', 'Der Tag war stressig'].map((t) => `<button data-act="chatsay" data-v="${t}">${t}</button>`).join('')}</div>`}
<form class="write" data-form="chat"><input id="chat-in" name="text" maxlength="500" autocomplete="off" enterkeyhint="send" placeholder="Schreib dem Coach" aria-label="Nachricht an den Coach"><button class="go" ${waiting ? 'disabled' : ''}>Senden</button></form>`;
function weekView(now) {
  const w = state.ai.week, few = K.recent(state, now).length < 3, old = !w || now - w.t > 7 * C.DAY;
  if (old && !few && !reviewing) review();
  if (reviewing) return '<p role="status">Ich schaue mir deine Woche an …</p>';
  if (!w || (old && few)) return few ? '<p>Noch zu wenig los für einen Rückblick. Ab drei Hiepern in einer Woche schreibe ich dir einen.</p>' : '<p>Der Rückblick hat gerade nicht geklappt.</p><button data-act="review">Nochmal versuchen</button>';
  return `<div class="review"><h3>Das lief gut</h3><p>${esc(w.good)}</p><h3>Wann er gern kommt</h3><p>${esc(w.pattern)}</p><h3>Tipp für die nächste Woche</h3><p>${esc(w.tip)}</p></div><small>Von der KI geschrieben am ${date(w.t)}. Den nächsten gibt es nach sieben Tagen.</small>`;
}
let reviewed = 0;
async function review() {
  if (Date.now() - reviewed < 60000) return;
  reviewed = Date.now(); reviewing = true;
  const { ai } = state;
  try {
    const w = await K.ask('week', ai.code, { data: K.collect(state, Date.now()) });
    if (state.ai?.code === ai.code) { state.ai.week = { t: Date.now(), ...w }; save(); }
  } catch (e) { toast(e.message); }
  reviewing = false; redrawCoach();
}
function redrawCoach(focus) {
  if (panel !== 'coach' || !$('sheet').open) return;
  const draft = $('chat-in')?.value ?? '', had = document.activeElement?.id === 'chat-in';
  openPanel('coach');
  if (!$('chat-in')) return;
  $('chat-in').value = draft; if (focus || had) $('chat-in').focus();
}
async function talk(text) {
  text = text.trim();
  if (!text || waiting) return;
  const ai = state.ai, own = K.guard(text, state.settings.diabetes);
  // Was die App selbst beantwortet, geht auch später nicht mit
  chat.push({ me: true, text, local: !!own });
  if (own) { chat.push({ ...own, local: true }); return redrawCoach(true); }
  waiting = true; redrawCoach(true);
  let answer;
  try { answer = await K.ask('chat', ai.code, { data: K.collect(state, Date.now()), messages: chat.filter((m) => !m.local).slice(-10).map(({ me, text: t }) => ({ me: !!me, text: t })) }); }
  catch (e) { answer = { text: e.message, action: 'fight', local: true }; }
  waiting = false;
  if (state.ai?.code !== ai.code) return;
  chat.push(answer); chat = chat.slice(-30);
  redrawCoach();
}

/* ---------- Tagebuch ---------- */

const DRAFT = 'hieper.draft'; // Angefangener Text, falls das Blatt zugeht
const draft = () => { try { const d = JSON.parse(localStorage.getItem(DRAFT)); return d?.day === C.dayKey(Date.now()) ? d : null; } catch { return null; } };
const unread = () => state.digest.list.some((x) => !x.seen);
let editing = null, digesting = false, shownDigest = 0, digestTry = 0; // shownDigest: 0 = neueste
const longDate = (t) => new Date(t).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
function diaryForm(now) {
  const old = editing ? state.diary.find((e) => e.id === editing) : D.entryOf(state, now), e = { ...old, ...(editing ? null : draft()) };
  return `<form data-form="diary" data-id="${editing ? esc(editing) : ''}"><div class="moods" role="radiogroup" aria-label="Wie war der Tag?">${D.MOODS.map(([m, n], i) => `<label><input type="radio" name="mood" value="${i + 1}" ${Number(e.mood) === i + 1 ? 'checked' : ''}><img src="img/${m}.webp" alt=""><span>${n}</span></label>`).join('')}</div>
<label for="d-text">${longDate(old?.t ?? now)}<textarea id="d-text" name="text" maxlength="${D.MAX}" required placeholder="Was war heute los? Was war schön, was war schwer?">${esc(e.text ?? '')}</textarea></label>
<label class="check" for="d-own"><input id="d-own" name="own" type="checkbox" ${e.own ? 'checked' : ''}><span>Nur für mich<br><small>Diesen Eintrag liest Hieper nie.</small></span></label>
<div class="two">${editing ? `<button type="button" data-act="deldiary" data-v="${esc(editing)}">Löschen</button>` : cancel}<button class="go">Speichern</button></div></form>`;
}
const face = (e) => (e.mood ? `<img class="face" src="img/${D.MOODS[e.mood - 1][0]}.webp" alt="${D.MOODS[e.mood - 1][1]}">` : '<i class="face"></i>');
const diaryList = () => (state.diary.length ? `<ul class="list pagesof" data-fit="diary">${state.diary.toReversed().map((e) => `<li><button data-act="editdiary" data-v="${esc(e.id)}">${face(e)}<span><b>${longDate(e.t)}</b><small>${e.own ? 'Nur für dich. ' : ''}${esc(e.text)}</small></span></button></li>`).join('')}</ul>` : '<p>Noch leer. Ein, zwei Sätze am Abend reichen schon.</p>') + done;
const dayPick = () => `<div class="days" role="group" aria-label="Tage für die Zusammenfassung">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<button type="button" data-act="digestday" data-v="${d}" aria-pressed="${state.digest.days.includes(d)}">${D.WEEK[d]}</button>`).join('')}</div>`;
function diaryStory(now) {
  if (!state.ai) return `<p>Hieper kann dein Tagebuch an festen Tagen zusammenfassen. Dafür muss der Coach eingeschaltet sein.</p><button class="go" data-act="open" data-v="coach">Coach einschalten</button><button data-act="shut">Schließen</button>`;
  if (!state.digest.on) return `<div class="row"><p>Soll ich dir dein Tagebuch zusammenfassen? Such dir die Tage aus. Ich lese abends, sobald du geschrieben hast.</p><div class="peek">${monster('happy')}</div></div>${dayPick()}
<small>Dafür gehen deine Einträge an die KI von OpenAI, auch Namen, die du darin nennst. Nicht mit gehen Einträge mit "Nur für mich" und alles über Zucker, Gesundheit oder Notlagen. OpenAI kann Texte eine Zeit lang aufbewahren, um Missbrauch zu prüfen.</small>
<button class="go" data-act="digeston">Einverstanden, lies mit</button><button data-act="shut">Schließen</button>`;
  const { list } = state.digest, x = list.at(-1 - shownDigest), n = D.fresh(state, now).length;
  const body = digesting ? '<p role="status">Pst, ich lese gerade …</p>' : x ? `<article class="story"><div class="row"><div><small>${date(x.from)}${C.dayKey(x.from) === C.dayKey(x.to) ? '' : ` bis ${date(x.to)}`}</small><h3>${esc(x.title)}</h3></div><div class="peek">${monster('happy')}</div></div><p>${esc(x.text)}</p><p><b>${esc(x.line)}</b></p></article>${list.length > 1 ? `<div class="pager"><button data-act="digestpage" data-v="1" ${shownDigest >= list.length - 1 ? 'disabled' : ''}>Ältere</button><span role="status">${list.length - shownDigest} von ${list.length}</span><button data-act="digestpage" data-v="-1" ${shownDigest ? '' : 'disabled'}>Neuere</button></div>` : ''}`
    : '<p>Noch nichts zu erzählen. Schreib an mindestens zwei Tagen etwas auf, dann fasse ich es zusammen.</p>';
  return `${body}<div class="two"><button data-act="digestnow" ${n && !digesting ? '' : 'disabled'}>${n ? `Jetzt, ${pl(n, 'Eintrag', 'Einträge')}` : 'Nichts Neues'}</button>${done}</div><button class="link" data-act="open" data-v="digest">${state.digest.days.length === 7 ? 'Jeden Tag' : `Immer ${[1, 2, 3, 4, 5, 6, 0].filter((d) => state.digest.days.includes(d)).map((d) => D.WEEK[d]).join(', ')}`}. Ändern</button>`;
}
function diaryPanel(now) {
  const view = { write: diaryForm, list: diaryList, story: diaryStory }[seg.diary];
  return `<h2>${editing ? 'Eintrag ändern' : 'Tagebuch'}</h2>${editing ? '' : segments('diary', [['write', 'Schreiben'], ['list', 'Einträge'], ['story', `Hieper erzählt${unread() ? ' •' : ''}`]], 'diarytab')}${view(now)}`;
}
async function makeDigest(byHand) {
  const now = Date.now(), entries = D.fresh(state, now), { ai } = state;
  if (digesting || !ai || !state.digest.on || !entries.length || (!byHand && (!D.due(state, now) || now - digestTry < 30 * 60000))) return;
  digesting = true; digestTry = now;
  if (byHand) refreshDiary();
  try {
    const x = await K.ask('diary', ai.code, { data: K.collect(state, now), entries: D.parcel(entries) });
    if (state.ai?.code === ai.code && state.digest.on) {
      D.keep(state, x, entries, now); shownDigest = 0; save();
      if (!byHand) { toast('Hieper hat dein Tagebuch zusammengefasst.'); if (tab === 'heute' && !fight && !$('sheet').open) render(); }
    }
  } catch (e) { if (byHand) toast(e.message); else console.warn('Keine Zusammenfassung', e.message); }
  digesting = false; refreshDiary();
}
const refreshDiary = () => { if (panel === 'diary' && seg.diary === 'story' && $('sheet').open) openPanel('diary'); };
function markSeen() {
  const x = state.digest.list.at(-1 - shownDigest);
  if (x && !x.seen) { x.seen = true; save(); }
}

/* ---------- Details zu den Kacheln und zum Menü ---------- */

let panel = null; // offenes Detailblatt, wird bei Änderungen neu gezeichnet
const done = '<button class="go" data-act="shut">Schließen</button>';
const PANELS = {
  series: (now) => series(now),
  quests: (now) => dailyQuests(now),
  progress(now) {
    const p = C.points(state, now), lv = C.level(p.earned), st = C.stats(state), saved = C.savings(state, now), set = state.settings;
    const kg = C.liftedKg(state), lift = kg === null ? null : C.liftStage(kg);
    return `<div class="row"><h2>Level ${lv.n}: ${lv.title}</h2><small>${nf(lv.to - p.earned)} bis Level ${lv.n + 1}</small></div><div class="meter"><i style="width:${lv.share * 100}%"></i></div>
<div class="trio"><div><b>${nf(st.won)}</b><small>Hieper besiegt</small></div><div><b>${nf(saved.cigs)}</b><small>nicht geraucht</small></div><div><b>${nf(saved.money, saved.money < 100 ? 2 : 0)} €</b><small>gespart</small></div></div>
<p class="soft">In einem Jahr ohne Zigaretten sind das ${euro((set.cigsPerDay * set.packPrice / set.packSize) * 365)}.</p>
<h2>${lift ? `${nf(kg)} kg mit Kniebeugen bewegt` : 'Wie viel hebst du?'}</h2>
<p>${lift ? `Das ist ${lift.have}.${lift.next ? ` Noch ${nf(lift.next.kg - kg)} kg bis zu: ${lift.next.name}.` : ''}` : 'Steig einmal auf die Waage. Danach rechnet die App jede Kniebeuge in bewegte Kilos um.'}</p>
<div class="row"><small>Einmal pro Woche wiegen bringt ${C.POINTS.weighIn} Punkte, egal was sie anzeigt.</small><button data-act="weigh">Wiegen</button></div>`;
  },
  body(now) {
    const prep = C.isPrep(state, now), days = prep ? 0 : (now - C.smokeFreeSince(state)) / C.DAY, next = C.BODY.findIndex(([d]) => d > days);
    return `<h2>${prep ? 'Das passiert nach dem Rauchstopp' : 'Was dein Körper gerade macht'}</h2>${prep ? '<p class="soft">Jeder besiegte Hieper bis dahin ist Training. Räum schon mal Aschenbecher und Feuerzeuge weg.</p>' : ''}
<ul class="list path" data-fit="body">${C.BODY.map(([d, when, text], i) => `<li class="${d <= days ? 'done' : i === next ? 'next' : ''}"><div><h3>${when}</h3><span class="soft">${text}</span></div></li>`).join('')}</ul><small>Durchschnittswerte nach WHO, bei dir kann es schneller oder langsamer gehen.</small>`;
  },
  team: () => (state.team ? `<h2>Euer Team</h2><p>Der Code für Mitspieler, höchstens vier Leute:</p><p class="code">${T.prettyCode(state.team.code)}</p><button class="big" data-act="share">Einladung schicken</button>
<small>Gib ihn nur Leuten, die wirklich mitspielen sollen. Auf einem neuen Handy kommst du mit demselben Namen und dem Code zurück ins Team.</small><small>${PRIVACY}</small><button data-act="leave">Team verlassen</button>` : ''),
  prize: () => `<h2>Eure Belohnung</h2><form data-form="prize"><label for="p-text">Was gibt es, wenn ihr den Boss schafft?<small>Am besten etwas, das ihr zusammen macht.</small><input id="p-text" name="text" maxlength="60" autocomplete="off" value="${esc(state.team?.data?.prize ?? '')}"></label><div class="two">${cancel}<button class="go">Speichern</button></div></form>`,
  earn: () => `<h2>So sammelst du Punkte</h2><ul class="list">${[['Hieper besiegt', C.POINTS.craving], ['Jede Sportrunde dabei', C.POINTS.round], ['Ein rauchfreier Tag', C.POINTS.day], ['Eine Spielrunde, viermal am Tag', C.POINTS.game], ['Einmal pro Woche wiegen', C.POINTS.weighIn], ['Truhe, einmal am Tag', '10 bis 40'], ['Angriff auf den Boss', C.POINTS.round], ['Boss besiegt', T.WIN_POINTS]].map(([n, x]) => `<li><span>${n}</span><b>+${x}</b></li>`).join('')}</ul><p>Eine Zigarette kostet dich keine Punkte.</p>`,
  looks: () => `<h2>Deine Farben</h2><div class="looks">${Object.entries(C.LOOKS).map(([k, n]) => `<button data-look="${k}" data-act="look" data-v="${k}" aria-pressed="${k === state.settings.look}">${n}<span>${['field', 'act', 'won', 'smoked'].map((c) => `<i style="background:var(--${c})"></i>`).join('')}</span>${k === state.settings.look ? monster('happy') : ''}</button>`).join('')}</div>`,
  coach: (now) => (!state.ai ? coachStart() : `<div class="row"><h2>Dein Coach</h2><button class="link" data-act="open" data-v="kioff">Ausschalten</button></div>${segments('coach', [['chat', 'Chat'], ['week', 'Deine Woche']], 'coachtab')}${seg.coach === 'week' ? weekView(now) : chatView()}`),
  diary: (now) => diaryPanel(now),
  digest: () => `<h2>Wann soll Hieper erzählen?</h2>${dayPick()}<p class="soft">Er liest abends, sobald du geschrieben hast. Fehlt der Eintrag, kommt er am nächsten Tag.</p><button data-act="digestoff">Nicht mehr mitlesen lassen</button><button class="go" data-act="diarytab" data-v="story">Fertig</button>`,
  kioff: () => `<h2>Coach ausschalten?</h2><p>Chat und Rückblick werden gelöscht, es geht nichts mehr an OpenAI. Mit dem Code kannst du ihn jederzeit wieder einschalten.</p><small>${KI_INFO}</small><button data-act="kioff">Coach ausschalten</button>`,
  help: () => `<h2>Hilfe von Menschen</h2><p>Kostenlose Telefonberatung zum Rauchstopp:</p><a class="big call" href="tel:08008313131">0800 8 31 31 31</a><small>Mo bis Do 10 bis 22 Uhr, Fr bis So 10 bis 18 Uhr (BIÖG, Deutschland)</small>
<p>Bei starker Abhängigkeit helfen Nikotinpflaster, Kaugummi oder Medikamente gegen den Entzug. Frag in der Apotheke oder Arztpraxis, was zu dir passt. Das ist kein Schummeln.</p>`,
  moves: () => `<h2>So gehen die Übungen</h2>${segments('moves', Object.entries(AREAS), 'area')}<div class="moves" data-fit="moves">${CHALLENGES.filter((c) => c.area === seg.moves).map((c) => `<button data-act="demo" data-v="${c.id}">${c.name}</button>`).join('')}</div>`,
  devices() {
    const ble = hasBluetooth();
    return `<h2>Geräte</h2><ul class="list" data-fit="devices"><li><div><h3>Körperwaage</h3><small>Renpho und baugleiche mit Bluetooth, oder von Hand</small></div><button class="go" data-act="weigh">Wiegen</button></li>
<li><div><h3>Pulsgurt oder Uhr</h3><small>${pulse ? `Verbunden, ${pulse} Schläge pro Minute` : 'Alles, was Herzfrequenz per Bluetooth sendet'}</small></div><button class="go" data-act="heart" ${ble ? '' : 'disabled'}>${dropHeart ? 'Trennen' : 'Verbinden'}</button></li>
${native ? `<li><div><h3>Libre-Sensor</h3><small>${sugar ? sugarText() : 'Noch kein Wert. Trag Hieper in GlucoDataHandler als Empfänger der Glucodata-Broadcasts ein.'}</small></div></li>` : ''}<li><div><h3>Handy als Zähler</h3><small>Zählt Kniebeugen und Hampelmänner mit. Den Schalter findest du in der Übung.</small></div></li></ul>
${ble ? '' : `<small>${embedded ? 'In dieser Vorschau ist Bluetooth gesperrt.' : 'Dieser Browser kann kein Bluetooth.'} Es klappt mit Chrome auf Android oder am Computer.</small>`}`;
  },
  profile: () => `<h2>Dein Profil</h2><form data-form="profile"><input type="hidden" name="part" value="basic">${nameField(state.settings)}${cigFields(state.settings)}${quitField(state.settings)}<div class="two">${cancel}<button class="go">Speichern</button></div></form>`,
  health: () => `<h2>Gesundheit</h2><form data-form="profile"><input type="hidden" name="part" value="health">${healthFields(state.settings)}
${supporter() ? '' : `<label class="check" for="f-hide"><input id="f-hide" name="hideWeight" type="checkbox" ${state.settings.hideWeight ? 'checked' : ''}><span>Gewicht nie anzeigen<br><small>Die Waage zählt trotzdem fürs Spiel.</small></span></label>`}<div class="two">${cancel}<button class="go">Speichern</button></div></form>`,
  data: () => `<h2>Deine Daten</h2><p class="soft">Alles liegt nur auf diesem Gerät. ${state.team ? 'Ausnahme: Dein Team bekommt deinen Namen und deine Treffer. ' : ''}${state.ai ? 'Der Coach schickt deine Nachrichten und Spieldaten an OpenAI. ' : ''}${state.ai && state.digest.on ? 'Dazu kommen Tagebucheinträge, die nicht gesperrt sind. ' : ''}Beim Handywechsel nimmst du die Sicherung mit.</p>
<div class="stack">${embedded ? '' : '<button data-act="export">Sicherung speichern</button>'}<button data-act="import">Sicherung laden</button><button data-act="reset">Alles löschen</button></div><input id="file" type="file" accept="application/json,.json" hidden>`,
};
function openPanel(name) {
  sheet(`<div class="panel" tabindex="-1" autofocus>${PANELS[name](Date.now())}${['profile', 'health', 'prize', 'diary', 'digest'].includes(name) || (name === 'coach' && !state.ai) ? '' : done}</div>`);
  panel = name;
  if (name === 'diary' && seg.diary === 'story' && !digesting) markSeen();
  if ($('chat')) $('chat').scrollTop = $('chat').scrollHeight;
}
const refreshPanel = () => { if (panel && $('sheet').open) openPanel(panel); };

/* Zu lange Listen werden in Seiten aufgeteilt, damit nichts gescrollt werden muss. */
const pages = new Map();
function fit(box) {
  const list = box.querySelector('[data-fit]');
  if (!list) return;
  const items = [...list.children], over = () => box.scrollHeight - box.clientHeight;
  box.querySelector('.pager')?.remove();
  list.style.minHeight = '';
  for (const x of items) x.style.display = '';
  if (over() <= 1) return;
  list.insertAdjacentHTML('afterend', '<div class="pager"><button data-act="page" data-v="-1">Zurück</button><span role="status"></span><button data-act="page" data-v="1">Weiter</button></div>');
  const room = list.offsetHeight - over(), spots = items.map((x) => x.getBoundingClientRect());
  let page = 0, start = spots[0].top;
  const at = spots.map((r) => { if (r.bottom - start > room && r.top > start) { page++; start = r.top; } return page; });
  const now = Math.min(page, Math.max(0, pages.get(list.dataset.fit) ?? 0));
  pages.set(list.dataset.fit, now);
  items.forEach((x, i) => { if (at[i] !== now) x.style.display = 'none'; });
  list.style.minHeight = `${Math.max(0, room)}px`;
  const [back, label, next] = box.querySelector('.pager').children;
  label.textContent = `${now + 1} von ${page + 1}`;
  back.disabled = now === 0; next.disabled = now === page;
}
const segments = (name, map, act = 'seg') => `<div class="segments" role="group" aria-label="Ansicht">${map.map(([k, n]) => `<button data-act="${act}" data-v="${k}" aria-pressed="${k === seg[name]}">${n}</button>`).join('')}</div>`;

const SHIELD = '<svg class="shield" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l8 3v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5z"/></svg>';
const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const chestSvg = (open) => `<svg class="chest" viewBox="0 0 64 56" aria-hidden="true">${open
  ? '<path class="gold" d="M12 28q20-22 40 0z"/><path class="lid" d="M6 20Q8 4 32 4t26 16l-4 4H10z"/>' : '<path class="lid" d="M6 26Q6 8 32 8t26 18z"/>'}<path class="box" d="M6 26h52v22q0 4-4 4H10q-4 0-4-4z"/><path class="band" d="M6 26h52v5H6z"/><rect class="band" x="26" y="24" width="12" height="14" rx="3"/><circle cx="32" cy="31" r="2.5"/></svg>`;

function series(now) {
  const s = S.streak(state, now), label = { on: 'dabei', shield: 'Schild hat geholfen', off: 'verpasst', open: 'noch offen', none: 'vor deiner Serie' };
  const text = !s.today ? (s.saved ? 'Gestern hat dein Schutzschild die Serie gerettet. Heute bist du wieder dran.' : 'Heute zählt, sobald du etwas einträgst, eine Aufgabe machst oder kurz Hallo sagst.')
    : s.shields < S.MAX_SHIELDS ? `Heute zählt. Noch ${pl(s.nextShield, 'Tag', 'Tage')} bis zum nächsten Schutzschild.` : 'Heute zählt. Deine Schutzschilde sind voll.';
  return `<div class="row"><h2>${s.n ? `${pl(s.n, 'Tag', 'Tage')} dabei` : 'Deine Dranbleib-Serie'}</h2><span class="shields" role="img" aria-label="${s.shields} von ${S.MAX_SHIELDS} Schutzschilden">${Array.from({ length: S.MAX_SHIELDS }, (_, i) => (i < s.shields ? SHIELD : SHIELD.replace('"shield"', '"shield empty"'))).join('')}</span></div>
<ol class="week">${S.week(state, now).map((d) => `<li class="${d.status}" aria-label="${date(d.t)}: ${label[d.status]}"><i>${d.status === 'on' ? CHECK : d.status === 'shield' ? SHIELD : ''}</i><small aria-hidden="true">${new Date(d.t).toLocaleDateString('de-DE', { weekday: 'short' }).slice(0, 2)}</small></li>`).join('')}</ol>
<p>${text}</p>${s.today ? '' : '<button class="big" data-act="checkin">Hallo, ich bin da</button>'}
<small>Ein Schild fängt einen vergessenen Tag ab. Eine Zigarette beendet deine Serie nicht.${s.best > s.n ? ` Dein Rekord: ${pl(s.best, 'Tag', 'Tage')}.` : ''}</small>`;
}

function dailyQuests(now) {
  const q = S.quests(state, now);
  return `<div class="row"><h2>Aufgaben für heute</h2><small>${q.done} von ${q.list.length}</small></div>
<ul class="list quests">${q.list.map((x) => `<li class="${x.done ? 'done' : ''}"><button data-act="quest" data-v="${x.id}" aria-pressed="${x.done}" ${q.chest ? 'disabled' : ''}><i>${x.done ? CHECK : ''}</i><span>${x.text}</span></button>${x.demo && !x.done ? `<button class="show" data-act="demo" data-v="${x.demo}">Zeig mal</button>` : ''}</li>`).join('')}
<li class="prize ${q.ready ? 'ready' : ''}">${chestSvg(!!q.chest)}<div><h3>${q.chest ? `${q.chest.points} Punkte aus der Truhe` : q.ready ? 'Deine Truhe ist bereit' : 'Truhe'}</h3><small>${q.chest ? 'Morgen gibt es neue Aufgaben.' : q.ready ? 'Drin sind 10 bis 40 Punkte.' : 'Geht auf, wenn alle drei Aufgaben erledigt sind.'}</small></div>${q.ready ? '<button class="pay" data-act="chest">Öffnen</button>' : ''}</li></ul>`;
}

// Feiert der Reihe nach, aber nie mitten in einem Kampf oder Dialog
function celebrate() {
  const s = state.settings, now = Date.now();
  if (s.onboarded && !supporter() && !C.isPrep(state, now)) {
    const since = C.smokeFreeSince(state), m = S.freeCheer((now - since) / C.DAY), key = `${since}:${m}`;
    if (m && s.cheered !== key) {
      s.cheered = key; save();
      cheers.push({ title: `${pl(m, 'Tag', 'Tage')} rauchfrei!`, text: 'Das hast du geschafft, Hieper für Hieper. Sei richtig stolz auf dich.' });
    }
  }
  if (!cheers.length || fight || $('sheet').open || document.hidden) return;
  const c = cheers.shift();
  sheet(`<div class="cheer"><h1>${c.title}</h1><div class="stage coach"><canvas data-move="cheer" role="img" aria-label="Die Trainerin springt und jubelt"></canvas></div><p>${c.text}</p><button class="big" data-act="shut">Weiter</button></div>`);
  play($('sheet').querySelector('canvas'), 'cheer');
  buzz([60, 60, 60, 60, 200]);
}

let shownDay = null;
function tick() {
  if (shownDay !== C.dayKey(Date.now()) && !fight && !$('sheet').open) { shownDay = C.dayKey(Date.now()); if (tab === 'heute' && $('c-main')) render(); }
  if (tab !== 'heute' || !$('c-main')) return;
  const now = Date.now(), prep = C.isPrep(state, now);
  const [a, b] = duration(prep ? state.settings.quitAt - now : now - C.smokeFreeSince(state));
  $('c-main').textContent = a;
  $('c-sub').textContent = `${b} ${prep ? 'bis zum Rauchstopp' : 'rauchfrei'}`.trim();
}

const voucher = (e) => `<li><div><h3>${esc(e.title)}</h3><small>Verdient am ${date(e.t)}</small></div><button class="pay" data-act="use" data-v="${esc(e.id)}">Eingelöst</button></li>`;

function belohnung() {
  const now = Date.now(), p = C.points(state, now), open = state.events.filter((e) => e.type === 'redeem' && !e.used);
  const views = {
    wishes: () => `<ul class="list" data-fit="wishes">${state.rewards.map((r) => `<li><div><h3>${esc(r.title)}</h3><small>${nf(r.cost)} Punkte${p.balance < r.cost ? `, noch ${nf(r.cost - p.balance)}` : ''}</small></div><button class="edit" data-act="reward" data-v="${esc(r.id)}" aria-label="${esc(r.title)} bearbeiten">Ändern</button><button class="${p.balance >= r.cost ? 'pay' : ''}" data-act="redeem" data-v="${esc(r.id)}" ${p.balance < r.cost ? 'disabled' : ''}>Holen</button></li>`).join('') || '<li>Noch keine Belohnung angelegt.</li>'}</ul><button class="go last" data-act="reward">Neue Belohnung</button>`,
    vouchers: () => (open.length ? `<ul class="list" data-fit="vouchers">${open.map(voucher).join('')}</ul>` : '<p class="soft">Noch kein Gutschein offen. Hol dir unter "Wünsche" eine Belohnung, dann liegt sie hier bereit.</p>'),
    badges: () => `<div class="badges" data-fit="badges">${C.badges(state, now).map((b) => `<div class="${b.done ? 'done' : ''}"><h3>${b.title}</h3><small>${b.text}</small></div>`).join('')}</div>`,
  };
  return `<div class="page"><div class="row"><h1>${nf(p.balance)} Punkte</h1><button data-act="open" data-v="earn">Wofür?</button></div>
${segments('belohnung', [['wishes', 'Wünsche'], ['vouchers', `Gutscheine${open.length ? ` (${open.length})` : ''}`], ['badges', 'Abzeichen']])}${views[seg.belohnung]()}</div>`;
}

function verlauf() {
  const now = Date.now(), st = C.stats(state), days = C.lastDays(state, now), max = Math.max(4, ...days.map((d) => d.won + d.smoked));
  const sel = days.find((d) => d.key === chartDay) ?? days[days.length - 1];
  const weights = state.events.filter((e) => e.type === 'weight');
  const best = Math.max(C.bestStreak(state), C.isPrep(state, now) ? 0 : (now - C.smokeFreeSince(state)) / C.DAY);
  const views = {
    days: () => `<p>${st.total ? `Im Schnitt fällt er durch Bewegung von Stärke ${nf(st.before, 1)} auf ${nf(st.after, 1)}. ` : ''}Längste rauchfreie Zeit: ${duration(best * C.DAY).filter(Boolean).join(' ').replace(/\.$/, '')}.</p>
<div class="legend"><span><i class="won"></i>Hieper besiegt</span><span><i class="smoked"></i>Geraucht</span></div>
<div class="chart">${days.map((d) => `<button data-act="day" data-v="${d.key}" class="${d === sel ? 'on' : ''}" aria-label="${date(d.t)}: ${d.won} besiegt, ${d.smoked} geraucht" title="${date(d.t)}: ${d.won} besiegt, ${d.smoked} geraucht">${d.smoked ? `<i class="smoked" style="height:${(d.smoked / max) * 100}%"></i>` : ''}${d.won ? `<i class="won" style="height:${(d.won / max) * 100}%"></i>` : ''}</button>`).join('')}</div>
<div class="axis"><small>${date(days[0].t)}</small><small>heute</small></div><p><b>${date(sel.t)}:</b> ${sel.won} besiegt, ${sel.smoked} geraucht</p>`,
    causes: () => `${st.triggers.length ? `<h2>Am häufigsten: ${st.triggers[0][0]}</h2><div class="bars">${st.triggers.map(([n, x]) => `<span>${esc(n)}</span><i style="width:${(x / st.triggers[0][1]) * 100}%"></i><b>${x}</b>`).join('')}</div>` : '<p class="soft">Wähl beim nächsten Hieper aus, was los war. Dann siehst du hier, wann er am liebsten kommt.</p>'}
${weights.length ? `<div class="note"><h2>Waage</h2><p>${state.settings.hideWeight ? `${weights.length} Mal gewogen. Die Werte sind ausgeblendet.` : `Zuletzt ${nf(weights.at(-1).kg, 1)} kg am ${date(weights.at(-1).t)}${weights.length > 1 ? `, zuerst ${nf(weights[0].kg, 1)} kg am ${date(weights[0].t)}` : ''}.`}</p><small>Ein paar Kilo mehr nach dem Rauchstopp sind normal. Erst rauchfrei werden, alles andere hat Zeit.</small></div>` : ''}`,
    log: () => `<ul class="list" data-fit="log">${state.events.filter((e) => ['craving', 'train', 'smoke', 'weight'].includes(e.type)).reverse().slice(0, 60).map((e) => `<li><div><h3>${entryTitle(e)}</h3><small>${new Date(e.t).toLocaleString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })}</small></div><button data-act="del" data-v="${esc(e.id)}" aria-label="Eintrag löschen">Löschen</button></li>`).join('') || '<li>Hier stehen später deine Einträge.</li>'}</ul>`,
  };
  return `<div class="page"><h1>${st.total ? `${st.won} von ${st.total} Hiepern besiegt` : 'Noch kein Hieper besiegt'}</h1>
${segments('verlauf', [['days', '14 Tage'], ['causes', 'Auslöser'], ['log', 'Einträge']])}${views[seg.verlauf]()}</div>`;
}

function entryTitle(e) {
  if (e.type === 'smoke') return `Geraucht${e.trigger ? `, ${esc(e.trigger)}` : ''}`;
  if (e.type === 'weight') return state.settings.hideWeight ? 'Gewogen' : `Gewogen: ${nf(e.kg, 1)} kg`;
  if (e.type === 'train') return 'Boss angegriffen';
  return `Hieper ${e.won ? 'besiegt' : 'nicht besiegt'}, ${Number(e.before)} auf ${Number(e.after)}${e.trigger ? `, ${esc(e.trigger)}` : ''}`;
}

const MENU = [['diary', 'Tagebuch', 'Schreiben und zusammenfassen lassen'], ['coach', 'Dein Coach', 'Chat und Wochenrückblick mit KI'], ['help', 'Hilfe von Menschen', 'Kostenlos am Telefon'], ['moves', 'Übungen ansehen', `Alle ${CHALLENGES.length} zum Zuschauen`], ['looks', 'Farben', 'Fünf Farbwelten zur Wahl'], ['devices', 'Geräte', 'Waage, Puls und Sensor'], ['games', 'Spiele', 'Zwei Spiele zur Ablenkung'],
  ['profile', 'Dein Profil', 'Name, Zigaretten, Rauchstopp'], ['health', 'Gesundheit', 'Gelenke, Diabetes, Gewicht'], ['data', 'Deine Daten', 'Sichern, laden, löschen']];
const mehr = () => `<div class="page"><h1>Mehr</h1><div class="list menu" data-fit="menu">${MENU.filter(([k]) => (supporter() ? ['games', 'moves', 'looks', 'health', 'data'].includes(k) : k !== 'games')).map(([k, n, text]) => `<button data-act="open" data-v="${k}"><span><b>${n}</b><small>${text}</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>`).join('')}</div></div>`;

/* ---------- Der Kampf ---------- */

function openFight(train) {
  fight = { train: train === true, step: 'start', cheer: Q.onCraving(), trigger: '', place: state.settings.place, rounds: 0, squats: 0, used: [], log: [], startedAt: Date.now() };
  if (fight.train) { fight.before = fight.now = 2; act.again(); } else drawFight();
  $('fight').showModal();
}
const lvNow = () => C.level(C.points(state, Date.now()).earned).n;

function nextChallenge() {
  stopRound();
  const recent = [...state.events.slice(-30).flatMap((e) => e.challenges || []), ...fight.used].slice(-8);
  const c = pick({ place: fight.place, gentle: state.settings.gentle, calm: fight.calm || fight.mild, areas: K.NEEDS[fight.need], recent });
  Object.assign(fight, { step: 'ready', c, goal: target(c, fight.now, lvNow()), done: 0 });
  fight.used.push(c.id);
}
// Bei Stärke 5 kommt zuerst das Gespräch, danach die passende Übung.
function proceed() {
  const f = fight;
  if (f.train || f.now < 5 || f.talk) return nextChallenge();
  stopRound(); f.step = 'talk';
  f.talk = [{ text: 'Fünf ist heftig, gut dass du hier bist. Was ist gerade am schwersten?' }];
}
function talkView(f) {
  const said = f.talk.some((m) => m.me), end = f.talk.at(-1);
  return `<div class="row"><h1>Erzähl mal kurz.</h1><div class="peek">${monster('angry', 1)}</div></div><div class="chat" id="talk" role="log" aria-label="Gespräch">${f.talk.map((m) => `<p class="${m.me ? 'me' : 'bot'}">${esc(m.text)}</p>`).join('')}${ACTIONS[end.action] ?? ''}${f.asking ? '<p class="bot wait" aria-label="Coach schreibt"><i></i><i></i><i></i></p>' : ''}</div>
${said ? '' : `<div class="chips duo">${K.TALK.map(([k, n]) => `<button data-act="talk" data-v="${k}">${n}</button>`).join('')}</div>`}
${state.ai ? `<form class="write" data-form="talk"><input id="talk-in" name="text" maxlength="500" autocomplete="off" enterkeyhint="send" placeholder="Oder schreib es auf" aria-label="Nachricht an den Coach"><button class="go" ${f.asking ? 'disabled' : ''}>Senden</button></form>` : ''}
<button class="${said ? 'big' : 'quiet'}" data-act="talked">${said ? 'Los, wir machen was' : 'Lieber gleich eine Übung'}</button>`;
}
function redrawTalk() {
  const text = $('talk-in')?.value ?? '', had = document.activeElement?.id === 'talk-in';
  drawFight();
  $('talk').scrollTop = $('talk').scrollHeight;
  if ($('talk-in')) { $('talk-in').value = text; if (had) $('talk-in').focus(); }
}
async function answer(text, own) {
  const f = fight, { ai } = state;
  text = text.trim();
  if (!text || f.asking) return;
  const local = K.guard(text, state.settings.diabetes);
  f.talk.push({ me: true, text, local: !!local });
  if (local) { f.talk.push({ ...local, local: true }); return redrawTalk(); }
  const [, , built, need, trigger] = own ?? K.TALK.at(-1);
  if (trigger && !f.trigger) f.trigger = trigger;
  f.need = need;
  let r = { text: built };
  if (ai) {
    f.asking = true; redrawTalk();
    try { r = await K.ask('talk', ai.code, { data: { ...K.collect(state, Date.now()), now: 5, trigger: f.trigger }, messages: f.talk.filter((m) => !m.local).map(({ me, text: t }) => ({ me: !!me, text: t })) }); f.need = r.need; }
    catch (e) { console.warn('Coach antwortet nicht', e.message); }
    f.asking = false;
  }
  f.talk.push(r);
  if (fight === f && f.step === 'talk') redrawTalk();
}
const chips = (act, map, on) => `<div class="chips">${map.map(([k, n]) => `<button data-act="${act}" data-v="${esc(k)}" aria-pressed="${k === on}">${esc(n)}</button>`).join('')}</div>`;
// Die Figur macht die Übung vor, darunter steht die Ansage zur Bewegung.
const coach = (c, mini = '') => `<div class="stage coach${MOVES[c.id].wall ? ' wall' : ''}" id="ring"><canvas data-move="${c.id}" role="img" aria-label="Vorführung: ${c.name}. ${c.how}"></canvas>${mini && `<div class="mini">${mini}</div>`}</div><p class="cue" aria-hidden="true"></p>`;
function startCoach(root) {
  const canvas = root.querySelector('[data-move]');
  if (canvas) play(canvas, canvas.dataset.move, (text) => { root.querySelector('.cue').textContent = text; });
}
const scale = (act) => `<div class="scale">${[1, 2, 3, 4, 5].map((n) => `<button data-act="${act}" data-v="${n}" aria-label="Stärke ${n} von 5">${n}</button>`).join('')}</div><div class="row"><small>kaum da</small><small>kaum auszuhalten</small></div>`;

function drawFight() {
  const f = fight, c = f.c;
  const top = `<div class="top"><span>${!['ready', 'go'].includes(f.step) ? '' : f.train ? 'Angriff auf den Boss' : `Runde ${f.rounds + 1}`}</span>${['end', 'hit'].includes(f.step) ? '' : '<button class="quiet" data-act="abort">Abbrechen</button>'}</div>`;
  const smoke = '<button class="link" data-act="smoke" style="color:inherit">Ich habe doch geraucht</button>';
  const view = {
    talk: () => talkView(f),
    start: () => `<p class="cheerup">${f.cheer}</p><h1>Wie stark ist er?</h1><div class="stage slim">${monster('angry', 1)}</div><div>Wo bist du?${chips('place', Object.entries(PLACES), f.place)}</div><div>Was war los? <small>(freiwillig)</small>${chips('trigger', C.TRIGGERS.map((t) => [t, t]), f.trigger)}</div>${scale('strength')}`,
    sugar: () => `<h1>Erst kurz auf den Sensor schauen.</h1><p>Zittern, Schwitzen und Unruhe können auch eine Unterzuckerung sein.</p><div class="stage">${monster('angry', 1)}</div>
<button class="quiet" data-act="sugar" data-v="low">Unter ${state.settings.sugarLow}, oder der Pfeil zeigt nach unten</button><button class="big" data-act="sugar" data-v="ok">${state.settings.sugarLow} bis ${state.settings.sugarHigh} und stabil</button><button class="quiet" data-act="sugar" data-v="high">Über ${state.settings.sugarHigh}</button><button class="quiet" data-act="sugar" data-v="unknown">Kein Wert da</button>`,
    sugarok: () => `<h1>${sugarText()}</h1><p>Das passt für Sport. Fühlt es sich anders an, schau in deine Libre-App oder miss am Finger nach.</p><div class="stage">${monster('angry', hp())}</div><button class="big" data-act="sugar" data-v="ok">Passt, los</button><button class="quiet" data-act="sugar" data-v="low">Fühlt sich nicht gut an</button>`,
    low: () => `<h1>Erst der Zucker, dann der Hieper.</h1>${f.auto ? `<p><b>${sugarText()}</b></p>` : ''}<p>Jetzt kein Sport. Behandle den Wert so, wie du es mit deinem Diabetesteam besprochen hast, und miss danach nochmal.</p><p>Wirst du verwirrt oder benommen, hol sofort jemanden dazu. Notruf 112.</p><div class="stage">${monster('dizzy', 1)}</div><button class="big" data-act="sugar" data-v="ok">Neuer Wert ist in Ordnung</button><button class="quiet" data-act="calm">Ohne Sport weiter</button>`,
    high: () => `<h1>Jetzt lieber kein Sport.</h1>${f.auto ? `<p><b>${sugarText()}</b></p>` : ''}<p>Prüf den Wert und falls nötig die Ketone, so wie du es mit deinem Diabetesteam besprochen hast. Trägst du eine Pumpe, schau auch nach Pumpe und Katheter. Den Hieper schaffst du auch in Ruhe.</p><div class="stage">${monster('dizzy', 1)}</div><button class="big" data-act="calm">Ohne Sport weiter</button>`,
    unknown: () => `<h1>Ohne Wert kein Sport.</h1><p>Fühlst du dich zittrig oder schwitzt du, miss am Finger nach. Bis dahin geht es ruhig weiter.</p><div class="stage">${monster('dizzy', 1)}</div><button class="big" data-act="calm">Ohne Sport weiter</button>`,
    ready: () => `<h1>${f.goal} ${c.unit === 'secs' ? 'Sekunden' : 'Mal'} ${c.name}</h1><p>${f.mild && c.id !== 'water' ? 'Der ist noch klein, da reicht Durchatmen. Am besten am offenen Fenster. ' : ''}${c.how}</p>${coach(c, monster('angry', hp(), true))}<button class="big" data-act="go">Start</button><div class="two"><button class="quiet" data-act="swap">Andere Übung</button>${f.train ? '' : '<button class="quiet" data-act="games">Lieber spielen</button>'}</div>`,
    go: () => `<h2>${c.name}</h2>${coach(c, monster('angry', hp(), true))}<div class="count" aria-live="off"><span id="n">${f.goal - f.done}</span><small id="n-sub">${c.unit === 'secs' ? 'Sekunden' : 'noch zu schaffen'}</small></div>
${c.unit === 'reps' ? `<button class="big tap" data-act="rep">Tipp pro Wiederholung</button>${c.motion && !embedded ? `<button class="quiet" data-act="motion" ${f.motion ? 'disabled' : ''}>${f.motion ? 'Handy zählt mit' : 'Handy mitzählen lassen'}</button>` : ''}` : ''}
<button class="quiet" data-act="finish">Übung fertig</button>`,
    hit: () => {
      const left = T.hitsLeft(state, Date.now());
      return `<h1>${f.landed ? 'Treffer!' : 'Knapp daneben.'}</h1><div class="stage boss" style="--hue:${state.team?.data ? T.boss(state.team.data.week).hue : 0}deg">${monster(f.landed ? 'ouch' : 'laugh', hp())}</div>${f.landed ? `<p class="gain">${f.counted ? `${T.DAMAGE} Schaden` : 'Stark gemacht'}</p>` : ''}
<p>${!f.landed ? 'Ein Treffer zählt ab der Hälfte der Übung.' : left ? `Heute zählen noch ${left} von ${T.DAILY} Treffern.` : 'Das waren alle Treffer für heute. Pausen machen dich auch stärker.'}</p>
${left ? '<button class="big" data-act="again">Nochmal</button><button class="quiet" data-act="close">Fertig</button>' : '<button class="big" data-act="close">Fertig</button>'}`;
    },
    after: () => `<h1>Und jetzt? Wie stark ist er noch?</h1>${f.rounds && lines()?.done[f.c.area] ? `<p>${esc(lines().done[f.c.area])}</p>` : ''}<div class="stage">${monster('dizzy', hp())}</div>${scale('check')}${smoke}`,
    more: () => `<h1>Er wackelt, ist aber noch da.</h1><p>Hieper gehen meist nach wenigen Minuten von allein. Du hältst schon ${Math.max(1, Math.round((Date.now() - f.startedAt) / 60000))} Min. durch.</p><div class="stage">${monster('dizzy', hp())}</div><button class="big" data-act="again">Noch eine Runde</button><button class="quiet" data-act="games">Kurz etwas spielen</button><button class="quiet" data-act="win">Reicht, ich hab ihn im Griff</button>${smoke}`,
    end: () => `<h1>Hieper besiegt.</h1><div class="stage">${monster('sleep', 0.45)}</div><p class="gain">+${f.gain} Punkte</p><p>Von Stärke ${f.before} auf ${f.now}. ${f.levelUp ? `Du bist jetzt Level ${f.levelUp.n}: ${f.levelUp.title}. ` : ''}${f.newBadges.length ? `Neues Abzeichen: ${f.newBadges.join(', ')}.` : lines()?.win[f.trigger || 'Einfach so'] ? esc(lines().win[f.trigger || 'Einfach so']) : Q.afterWin()}${state.team && f.rounds ? ' Euren Boss hat das auch getroffen.' : ''}</p><button class="big" data-act="close">Weiter</button>`,
  };
  $('fight').innerHTML = `<div class="ring">${top}${view[f.step]()}</div>`;
  startCoach($('fight'));
  boss?.stop(); boss = null;
  const svg = $('fight').querySelector('.monster');
  // Beim Zuckercheck bleibt er ruhig, da zählt nur der Wert.
  if (svg && !['talk', 'sugar', 'sugarok', 'low', 'high', 'unknown'].includes(f.step)) boss = live(svg, { touch: !['ready', 'go'].includes(f.step), idle: f.step !== 'go', entrance: f.step === 'end' ? 'poof' : '', buzz });
}
let boss = null; // der lebendige Hieper im Kampf
const hp = () => {
  const inRound = fight.goal && fight.step !== 'after' && fight.step !== 'more' ? fight.done / fight.goal : 0;
  return Math.max(0.45, 1 - fight.rounds * 0.17 - inRound * 0.17);
};

let timer = null, stopMotion = null, wake = null;
function stopRound() {
  clearInterval(timer); timer = null;
  stopMotion?.(); stopMotion = null;
  wake?.release().catch(() => {}); wake = null;
  if (fight) fight.motion = false;
}
function go() {
  Object.assign(fight, { step: 'go', done: 0 });
  drawFight();
  navigator.wakeLock?.request('screen').then((w) => { if (fight?.step === 'go') wake = w; else w.release(); }).catch(() => {});
  if (fight.c.unit !== 'secs') return;
  let hitAt = 0;
  const from = Date.now(); // Uhrzeit statt Zähler, damit es auch bei gesperrtem Display stimmt
  timer = setInterval(() => { fight.done = Math.min(fight.goal, Math.floor((Date.now() - from) / 1000)); if (fight.done > hitAt && fight.done % 3 === 0) { hitAt = fight.done; boss?.hit(0.6); } progress(); }, 250);
}
function progress() {
  if (fight.done >= fight.goal) return roundDone();
  $('n').textContent = fight.goal - fight.done;
  $('n-sub').textContent = (fight.c.unit === 'secs' ? 'Sekunden' : 'noch zu schaffen') + (pulse ? `, Puls ${pulse}` : '');
  $('ring').querySelector('.monster').style.setProperty('--s', hp().toFixed(3));
}
function rep() {
  if (fight?.step !== 'go') return;
  fight.done++;
  buzz(20);
  progress();
  boss?.hit();
}
function roundDone() {
  stopRound();
  buzz([60, 60, 120]);
  if (fight.train) {
    const f = fight;
    f.landed = f.done >= f.goal / 2; f.counted = f.landed && T.hitsLeft(state, Date.now()) > 0;
    if (f.landed) { f.rounds++; add({ type: 'train', rounds: 1, squats: f.c.squats ? f.done : 0, challenges: [f.c.id], points: f.counted ? C.POINTS.round : 0 }); }
    f.step = 'hit';
    return drawFight();
  }
  if (fight.c.squats) fight.squats += fight.done;
  if (fight.done >= fight.goal / 2) { fight.rounds++; fight.log.push(fight.c.id); }
  fight.step = 'after';
  drawFight();
}
function record(won) {
  const f = fight;
  return add({ type: 'craving', won, before: f.before, after: f.now, trigger: f.trigger, rounds: f.rounds, squats: f.squats, challenges: f.log, points: C.cravingPoints(f.rounds) });
}
function win() {
  const before = lvNow(), had = new Set(C.badges(state, Date.now()).filter((b) => b.done).map((b) => b.title));
  fight.gain = record(true).points;
  const lv = C.level(C.points(state, Date.now()).earned);
  fight.levelUp = lv.n > before ? lv : null;
  fight.newBadges = C.badges(state, Date.now()).filter((b) => b.done && !had.has(b.title)).map((b) => b.title);
  fight.step = 'end';
  drawFight();
}
function closeFight() { stopRound(); boss?.stop(); boss = null; fight = null; $('fight').close(); render(); }

/* ---------- Eingabeblätter ---------- */

function showDemo(id) {
  const c = CHALLENGES.find((x) => x.id === id);
  sheet(`<h2>${c.name}</h2>${coach(c)}<p>${c.how}</p><div class="two"><button data-act="open" data-v="moves">Alle Übungen</button><button class="go" data-act="shut">Schließen</button></div>`);
  startCoach($('sheet'));
}
function sheet(html) { panel = null; $('sheet').innerHTML = html; if (!$('sheet').open) $('sheet').showModal(); fit($('sheet')); }
const cancel = '<button type="button" data-act="shut">Abbrechen</button>';

function smokeSheet() {
  sheet(`<form data-form="smoke"><h2>Kein Drama.</h2><p>Deine Punkte, dein Level, deine Belohnungen und deine Dranbleib-Serie bleiben. Eine Zigarette ist ein Ausrutscher, kein Ende. Die rauchfreie Zeit beginnt neu.</p>
<label for="s-trigger">Was war der Auslöser?<select id="s-trigger" name="trigger"><option value="">Weiß nicht</option>${C.TRIGGERS.map((t) => `<option ${fight?.trigger === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
<label for="s-when">Wann?<select id="s-when" name="ago"><option value="0">Gerade eben</option><option value="60">Vor einer Stunde</option><option value="180">Vor drei Stunden</option><option value="720">Vor zwölf Stunden</option></select></label>
<div class="two">${cancel}<button class="go">Eintragen</button></div></form>`);
}
function rewardSheet(id) {
  const r = state.rewards.find((x) => x.id === id);
  sheet(`<form data-form="reward" data-id="${esc(id ?? '')}"><h2>${r ? 'Belohnung ändern' : 'Neue Belohnung'}</h2>
<label for="r-title">Was gibt es?<input id="r-title" name="title" required maxlength="60" value="${esc(r?.title ?? '')}"></label>
<label for="r-cost">Punkte<small>An einem harten Tag mit fünf besiegten Hiepern kommen etwa 100 zusammen.</small><input id="r-cost" name="cost" inputmode="numeric" required value="${r?.cost ?? 200}"></label>
<div class="two">${r ? `<button type="button" data-act="delreward" data-v="${esc(id)}">Löschen</button>` : cancel}<button class="go">Speichern</button></div></form>`);
}
function weighSheet(kg) {
  sheet(`<form data-form="weight"><h2>Wiegen</h2><p id="live">${hasBluetooth() ? 'Waage kurz antippen, damit sie aufwacht. Dann verbinden und barfuß draufsteigen. Die Renpho-App dabei schließen.' : 'Trag dein Gewicht von der Waage ein.'}</p>
${hasBluetooth() ? '<button type="button" class="pay" data-act="scale">Mit Waage verbinden</button>' : ''}
<label for="w-kg">Gewicht in kg<input id="w-kg" name="kg" ${state.settings.hideWeight ? 'type="password" autocomplete="off"' : ''} inputmode="decimal" required value="${kg ?? ''}"></label>
<div class="two">${cancel}<button class="go">Speichern</button></div></form>`);
}
const confirmSheet = (title, text, act, label, v = '') => sheet(`<form><h2>${title}</h2><p>${text}</p><div class="two">${cancel}<button type="button" class="go" data-act="${act}" data-v="${esc(v)}">${label}</button></div></form>`);

const bleError = (e) => { if (e.name !== 'NotFoundError') toast(e.name === 'NetworkError' ? 'Verbindung abgebrochen. Gerät aufwecken und nochmal versuchen.' : e.message); };

/* ---------- Aktionen ---------- */

const act = {
  tab(v) { tab = v; render(); $('view').scrollTop = 0; if (v === 'team') syncTeam(); },
  fight: () => openFight(),
  attack: () => openFight(true),
  support(v) { joining = v === 'back' ? null : ''; render(); $('view').scrollTop = 0; },
  team: teamForm,
  async share() {
    const { code } = state.team, text = `Kämpf mit mir gegen den Hieper! Code: ${T.prettyCode(code)}`, url = T.inviteLink(code);
    try {
      if (native) await native.call('share', { text: `${text}\n${url}` });
      else if (navigator.share) await navigator.share({ text, url });
      else { await navigator.clipboard.writeText(`${text}\n${url}`); toast('Einladung kopiert. Füg sie in eine Nachricht ein.'); }
    } catch (e) { if (e.name !== 'AbortError') toast(`Teilen geht hier nicht. Der Code ist ${T.prettyCode(code)}.`); }
  },
  leave: () => confirmSheet('Team verlassen?', 'Dein Name und deine Treffer werden beim Team gelöscht. Deine Punkte bleiben.', 'leaveyes', 'Verlassen'),
  async leaveyes(_, b) {
    b.disabled = true;
    try { await T.ask('leave', { token: state.team.token }); } catch (e) { if (e.code !== 'token') { b.disabled = false; return toast('Gerade keine Verbindung. Versuch es gleich nochmal.'); } }
    state.team = null; save(); $('sheet').close(); render(); toast('Du hast das Team verlassen.');
  },
  smoke: smokeSheet,
  look(v) { state.settings.look = v; save(); buzz(20); render(); openPanel('looks'); $('sheet').querySelector(`[data-v=${v}]`).focus(); },
  seg(v) { seg[tab] = v; render(); },
  area(v) { seg.moves = v; pages.delete('moves'); openPanel('moves'); $('sheet').querySelector(`[data-v=${v}]`).focus(); },
  open(v) { if (v === 'games') return act.games(); if (v === 'diary') { editing = null; shownDigest = 0; seg.diary = unread() && state.ai && state.digest.on ? 'story' : 'write'; } openPanel(v); },
  diarytab(v) { seg.diary = v; shownDigest = 0; openPanel('diary'); $('sheet').querySelector(`[data-act=diarytab][data-v=${v}]`).focus(); },
  editdiary(v) { editing = C.dayKey(state.diary.find((e) => e.id === v).t) === C.dayKey(Date.now()) ? null : v; seg.diary = 'write'; openPanel('diary'); },
  deldiary: (v) => confirmSheet('Eintrag löschen?', 'Er ist dann endgültig weg.', 'deldiaryyes', 'Löschen', v),
  deldiaryyes(v) { state.diary = state.diary.filter((e) => e.id !== v); save(); editing = null; seg.diary = 'list'; openPanel('diary'); },
  digestday(v) {
    const d = state.digest, n = Number(v), next = d.days.includes(n) ? d.days.filter((x) => x !== n) : [...d.days, n];
    if (!next.length) return toast('Ein Tag muss übrig bleiben.');
    d.days = next; save(); openPanel(panel); $('sheet').querySelector(`[data-act=digestday][data-v="${v}"]`).focus();
  },
  digeston() { state.digest.on = true; digestTry = 0; save(); openPanel('diary'); makeDigest(); },
  digestoff() { state.digest.on = false; save(); openPanel('diary'); toast('Hieper liest nicht mehr mit.'); },
  digestnow: () => makeDigest(true),
  digestpage(v) { shownDigest = Math.max(0, Math.min(state.digest.list.length - 1, shownDigest + Number(v))); openPanel('diary'); },
  coachtab(v) { seg.coach = v; openPanel('coach'); $('sheet').querySelector(`[data-act=coachtab][data-v=${v}]`).focus(); },
  chatsay: (v) => talk(v),
  chatfight() { $('sheet').close(); openFight(); },
  review() { reviewed = 0; review(); redrawCoach(); },
  kioff() { state.ai = null; state.digest.on = false; chat = []; waiting = false; seg.coach = 'chat'; fetching = reviewed = 0; save(); $('sheet').close(); render(); toast('Der Coach ist aus.'); },
  page(v, b) { const box = b.closest('#sheet') ?? $('view'), key = box.querySelector('[data-fit]').dataset.fit; pages.set(key, (pages.get(key) ?? 0) + Number(v)); fit(box); },
  step(v, b) {
    const f = b.closest('form'), fields = f.querySelectorAll('fieldset')[f.dataset.step - 1];
    if (v === '1' && [...fields.querySelectorAll('input')].some((x) => !x.reportValidity())) return;
    f.dataset.step = Math.min(STEPS, Math.max(1, Number(f.dataset.step) + Number(v)));
    $('view').scrollTop = 0;
  },
  day(v) { chartDay = Number(v); render(); },
  place(v) { fight.place = v; state.settings.place = v; save(); drawFight(); },
  trigger(v) { fight.trigger = fight.trigger === v ? '' : v; drawFight(); },
  strength(v) { fight.before = fight.now = Number(v); act.again(); },
  sugar(v) { fight.calm = v !== 'ok'; if (v === 'ok') proceed(); else fight.step = v; drawFight(); },
  calm() { proceed(); drawFight(); },
  talk(v) { const t = K.TALK.find(([k]) => k === v); answer(t[1], t); },
  talked() { nextChallenge(); drawFight(); },
  demo: (id) => showDemo(id),
  swap() { nextChallenge(); drawFight(); },
  // Die Spiele sind eine eigene Seite, ein laufender Hieper wartet solange
  games() {
    stopRound();
    try { sessionStorage.setItem('hieper.from', '1'); if (fight) sessionStorage.setItem(G.FIGHT, G.pack(fight, Date.now())); else sessionStorage.removeItem(G.FIGHT); } catch { /* dann ohne Rückkehr */ }
    location.href = G.PAGE;
  },
  go, rep,
  finish: roundDone,
  async motion() {
    const f = fight;
    try {
      const stop = await startMotion(rep);
      if (fight !== f || f.step !== 'go') return stop();
      stopMotion = stop; f.motion = true; drawFight(); toast('Handy fest in der Hand vor die Brust halten.');
    } catch (e) { toast(e.message); }
  },
  check(v) { fight.now = Number(v); if (fight.now >= 3 && fight.rounds < 3) { fight.step = 'more'; drawFight(); } else win(); },
  // Vor jeder Runde: Mit frischem Sensorwert entscheidet die App, sonst fragt sie nach.
  again() {
    fight.mild = !fight.train && fight.now === 1; // Durchatmen geht ohne Zuckercheck, es ist kein Sport
    if (fight.mild) nextChallenge();
    else if (!state.settings.diabetes) proceed();
    else {
      const gate = C.sugarGate(sugar, state.settings, Date.now());
      fight.auto = gate !== 'unknown';
      fight.calm = gate !== 'ok';
      fight.step = { unknown: 'sugar', ok: 'sugarok', low: 'low', high: 'high' }[gate];
    }
    drawFight();
  },
  win,
  abort() { closeFight(); },
  close: closeFight,
  shut() { $('sheet').close(); },
  checkin() { add({ type: 'checkin' }); buzz(30); render(); refreshPanel(); },
  quest(v) {
    const now = Date.now(), q = S.quests(state, now), x = q.list.find((y) => y.id === v);
    if (x && !q.chest) {
      if (x.done) { state.events = state.events.filter((e) => !(e.type === 'quest' && e.q === v && C.dayKey(e.t) === C.dayKey(now))); save(); } else { add({ type: 'quest', q: v }); buzz(30); }
    }
    render(); refreshPanel();
    $('sheet').querySelector(`[data-act=quest][data-v="${v}"]`)?.focus({ preventScroll: true });
  },
  chest() {
    if (!S.quests(state, Date.now()).ready) return render();
    const { points } = add({ type: 'chest', points: S.chestPoints() }), { balance } = C.points(state, Date.now());
    const next = [...state.rewards].sort((a, b) => a.cost - b.cost).find((r) => r.cost > balance);
    buzz([40, 40, 120]);
    sheet(`<div class="cheer">${chestSvg(true)}<p class="gain">+${points} Punkte</p><p>${next ? `Noch ${nf(next.cost - balance)} Punkte bis: ${esc(next.title)}.` : `Du hast jetzt ${nf(balance)} Punkte.`}</p><button class="big" data-act="shut">Weiter</button></div>`);
    render();
  },
  weigh: () => weighSheet(),
  async scale(_, btn) {
    btn.disabled = true;
    dropScale?.();
    const say = (t) => { if ($('live')) $('live').textContent = t; };
    try {
      say('Suche Waage …');
      dropScale = await connectScale({
        onReading({ kg, final }) {
          if (!$('w-kg')) return;
          say(final ? 'Fertig gemessen. Stimmt der Wert?' : state.settings.hideWeight ? 'Messe, bitte ruhig stehen …' : `${nf(kg, 1)} kg, bitte ruhig stehen …`);
          if (final) { $('w-kg').value = nf(kg, 1); buzz(80); }
        },
        onClose() { dropScale = null; if (btn.isConnected) btn.disabled = false; },
      });
      if ($('w-kg') && !$('w-kg').value) say('Verbunden. Jetzt draufsteigen.');
    } catch (e) { say('Nicht verbunden. Du kannst das Gewicht auch eintragen.'); btn.disabled = false; bleError(e); }
  },
  async heart() {
    if (dropHeart) return dropHeart();
    try {
      dropHeart = await connectHeart({
        onPulse(p) { pulse = p; },
        onClose() { pulse = null; dropHeart = null; refreshPanel(); },
      });
      toast('Pulsmesser verbunden.');
      refreshPanel();
    } catch (e) { bleError(e); }
  },
  reward: (v) => rewardSheet(v),
  delreward(v) { state.rewards = state.rewards.filter((r) => r.id !== v); save(); $('sheet').close(); render(); },
  redeem(v) {
    const r = state.rewards.find((x) => x.id === v);
    confirmSheet(esc(r.title), `Für ${nf(r.cost)} Punkte holen? Du bekommst einen Gutschein, der dann unter Gutscheine liegt.`, 'buy', 'Holen', v);
  },
  buy(v) {
    const r = state.rewards.find((x) => x.id === v);
    if (!r || C.points(state, Date.now()).balance < r.cost) return;
    add({ type: 'redeem', rewardId: r.id, title: r.title, cost: r.cost, used: false });
    seg.belohnung = 'vouchers'; $('sheet').close(); render(); toast('Verdient. Hier liegt dein Gutschein.');
  },
  use(v) { state.events.find((e) => e.id === v).used = true; save(); render(); toast('Eingelöst. Viel Spaß!'); },
  del: (v) => confirmSheet('Eintrag löschen?', 'Punkte und Zeiten werden neu berechnet.', 'delyes', 'Löschen', v),
  delyes(v) { state.events = state.events.filter((e) => e.id !== v); save(); $('sheet').close(); render(); },
  export() {
    if (native) return native.call('export', { name: `hieper-sicherung-${C.dayKey(Date.now())}.json`, text: JSON.stringify(state) }).then((ok) => ok && toast('Sicherung gespeichert.')).catch((e) => toast(e.message));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' }));
    a.download = `hieper-sicherung-${C.dayKey(Date.now())}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  },
  import: () => $('file').click(),
  reset: () => confirmSheet('Wirklich alles löschen?', 'Punkte, Verlauf und Belohnungen sind dann weg. Das lässt sich nicht rückgängig machen.', 'resetyes', 'Alles löschen'),
  resetyes() {
    if (state.team) T.ask('leave', { token: state.team.token }).catch((e) => console.warn('Team nicht verlassen', e));
    localStorage.removeItem(DRAFT); localStorage.removeItem(SAID); localStorage.removeItem(G.RECORDS); said = []; state = C.newState(); chat = []; save(); $('sheet').close(); tab = 'heute'; joining = null; render();
  },
};

const forms = {
  profile(d) {
    const s = { ...state.settings };
    if (d.part !== 'health') {
      s.name = d.name.trim();
      for (const k of ['cigsPerDay', 'packPrice', 'packSize']) {
        s[k] = parseNum(d[k]);
        if (!(s[k] > 0 && s[k] < 1000)) return toast('Bitte prüf die Zahlen bei Zigaretten und Preis.');
      }
      s.quitAt = new Date(d.quitAt).getTime();
      if (!Number.isFinite(s.quitAt)) return toast('Bitte gib einen Zeitpunkt für den Rauchstopp an.');
    }
    if (d.part !== 'basic') {
      Object.assign(s, { gentle: 'gentle' in d, diabetes: 'diabetes' in d, sugarLow: parseNum(d.sugarLow), sugarHigh: parseNum(d.sugarHigh) });
      if (!C.validLimits(s.sugarLow, s.sugarHigh)) return toast('Bitte prüf die Zuckergrenzen: unten 70 bis 180, oben höchstens 350 mg/dl.');
      if (d.part === 'health') s.hideWeight = 'hideWeight' in d;
    }
    const first = !state.settings.onboarded;
    state.settings = { ...s, onboarded: true };
    save();
    if (first) { tab = home(); navigator.storage?.persist?.().catch(() => {}); }
    $('sheet').close(); render();
    if (first) $('view').scrollTop = 0; else toast('Gespeichert.');
  },
  support(d, form) {
    const s = { ...state.settings, role: 'support', name: d.name.trim(), gentle: 'gentle' in d, diabetes: 'diabetes' in d, sugarLow: parseNum(d.sugarLow), sugarHigh: parseNum(d.sugarHigh) };
    if (!C.validLimits(s.sugarLow, s.sugarHigh)) return toast('Bitte prüf die Zuckergrenzen: unten 70 bis 180, oben höchstens 350 mg/dl.');
    busy(form, async () => {
      const { token, ...data } = await T.ask('join', { code: d.code, name: d.name });
      state.settings = { ...s, onboarded: true }; state.team = { token, code: data.code, joined: Date.now(), data }; tab = 'team'; joining = null;
      takeTeam(data); navigator.storage?.persist?.().catch(() => {}); render(); $('view').scrollTop = 0;
    });
  },
  team(d, form) {
    busy(form, async () => {
      await enterTeam(form.dataset.id, { name: d.name, code: d.code });
      joining = null; $('sheet').close(); render();
      if (form.dataset.id === 'create') openPanel('team'); else toast('Du bist im Team.');
    });
  },
  ki(d, form) {
    busy(form, async () => {
      const code = K.prettyCode(d.code);
      await K.ask('check', code);
      state.ai = { code, lines: null, week: null }; save(); chat = []; render(); openPanel('coach'); freshLines();
    });
  },
  talk(d, form) { form.reset(); answer(d.text); },
  diary(d, form) {
    const now = Date.now(), id = form.dataset.id, e = D.write(state, { id, text: d.text, mood: d.mood, own: 'own' in d }, now, C.newId);
    if (!e) return toast('Schreib erst ein paar Worte.');
    localStorage.removeItem(DRAFT); editing = null; save();
    if (!id && !S.streak(state, now).today) add({ type: 'checkin' });
    render();
    const own = K.guard(e.text, false);
    if (own?.action === 'crisis') return sheet(`<h2>Das klingt schwer</h2><p>${own.text}</p>${ACTIONS.crisis}<button data-act="shut">Schließen</button>`);
    if (id) { seg.diary = 'list'; openPanel('diary'); } else $('sheet').close();
    toast('Eingetragen.'); makeDigest();
  },
  chat(d, form) { form.reset(); talk(d.text); },
  prize(d, form) { busy(form, async () => { takeTeam(await T.ask('prize', { token: state.team.token, text: d.text })); $('sheet').close(); render(); }); },
  smoke(d) {
    if (fight?.before) { if (!['end'].includes(fight.step)) record(false); }
    add({ type: 'smoke', t: Date.now() - Number(d.ago) * 60000, trigger: d.trigger });
    $('sheet').close();
    if (fight) closeFight(); else render();
    toast('Eingetragen. Der nächste Hieper gehört dir.');
  },
  reward(d, form) {
    const cost = Math.round(parseNum(d.cost)), title = d.title.trim();
    if (!title || !(cost > 0)) return toast('Bitte Titel und Punkte angeben.');
    const r = state.rewards.find((x) => x.id === form.dataset.id);
    if (r) Object.assign(r, { title, cost }); else state.rewards.push({ id: C.newId(), title, cost });
    state.rewards.sort((a, b) => a.cost - b.cost);
    save(); $('sheet').close(); render();
  },
  weight(d) {
    const kg = parseNum(d.kg);
    if (!(kg >= 20 && kg <= 250)) return toast('Bitte ein Gewicht zwischen 20 und 250 kg eingeben.');
    const paid = C.paidWeighIns(state);
    add({ type: 'weight', kg });
    $('sheet').close(); render();
    toast(C.paidWeighIns(state) > paid ? `Gewogen, +${C.POINTS.weighIn} Punkte.` : 'Gewogen. Punkte gibt es einmal pro Woche.');
  },
};

addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (b && !b.disabled) act[b.dataset.act](b.dataset.v, b);
});
gummi(buzz);
addEventListener('input', (e) => {
  const f = e.target.closest('[data-form=diary]');
  if (!f || f.dataset.id) return;
  const d = Object.fromEntries(new FormData(f));
  try { localStorage.setItem(DRAFT, JSON.stringify({ day: C.dayKey(Date.now()), text: d.text, mood: Number(d.mood) || 0, own: 'own' in d })); } catch { /* Speicher voll, dann eben ohne Entwurf */ }
});
addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target;
  forms[f.dataset.form]?.(Object.fromEntries(new FormData(f)), f);
});
addEventListener('change', async (e) => {
  if (e.target.id !== 'file' || !e.target.files[0]) return;
  let next = null;
  try { next = checked(JSON.parse(await e.target.files[0].text())); } catch { /* unten gemeldet */ }
  e.target.value = '';
  if (!next) return toast('Das ist keine gültige Hieper-Sicherung.');
  act.importyes = () => { state = next; save(); $('sheet').close(); render(); toast('Sicherung geladen.'); };
  confirmSheet('Sicherung laden?', `Sie enthält ${next.events.length} Einträge und ersetzt alles, was jetzt in der App steht.`, 'importyes', 'Laden');
});
$('fight').addEventListener('cancel', (e) => { e.preventDefault(); closeFight(); });
$('sheet').addEventListener('close', () => { dropScale?.(); dropScale = null; if (!$('sheet').open) $('sheet').innerHTML = ''; setTimeout(celebrate, 60); });
// Zweites Fenster derselben App: neuesten Stand übernehmen
let resized;
addEventListener('resize', () => { clearTimeout(resized); resized = setTimeout(() => { fit($('view')); if ($('sheet').open) fit($('sheet')); }, 80); });
document.fonts?.ready.then(() => fit($('view')));
addEventListener('storage', (e) => { if (e.key === KEY && !fight) { state = load(); render(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !fight && !$('sheet').open && tab === 'heute') render(); if (!document.hidden) { syncTeam(); freshLines(); makeDigest(); } });

// Einladung geöffnet: Neue starten als Mitspieler, alle anderen landen beim Beitreten
const invite = T.codeFrom(location.hash);
if (invite) {
  history.replaceState(null, '', location.pathname + location.search);
  if (!state.settings.onboarded) joining = invite; else if (!state.team) { joining = invite; tab = 'team'; }
}
// Zurück von den Spielen: Punkte abholen, und ein wartender Hieper geht weiter
function fromGames() {
  const played = localStorage.getItem(G.PLAYED), waiting = sessionStorage.getItem(G.FIGHT);
  localStorage.removeItem(G.PLAYED); sessionStorage.removeItem(G.FIGHT); sessionStorage.removeItem('hieper.from');
  const plus = played && state.settings.onboarded ? G.collect(state, played, Date.now()) : 0;
  if (plus) { save(); toast(`Gut gespielt, +${plus} Punkte.`); }
  const f = waiting && G.unpack(waiting, Date.now(), !!played);
  if (f) f.c = CHALLENGES.find((c) => c.id === f.c.id);
  return f?.c ? f : null;
}
let back = null;
try { back = fromGames(); } catch (e) { console.warn('Spielstand nicht gelesen', e); }
render();
if (back) { fight = back; drawFight(); $('fight').showModal(); }
// Manche Browser holen die Seite beim Zurückgehen fertig aus dem Speicher. Dann neu anfangen, damit nichts fehlt.
addEventListener('pageshow', (e) => { try { if (e.persisted && sessionStorage.getItem('hieper.from')) location.reload(); } catch { /* bleibt wie es ist */ } });
if (invite && state.settings.onboarded && !state.team) teamForm('join');
syncTeam();
freshLines();
makeDigest();
setInterval(() => { if (tab === 'team' && !document.hidden && !fight) syncTeam(); }, 30000);
setInterval(tick, 10000);
if (native) {
  const refresh = () => { if (!fight && !$('sheet').open && (tab === 'heute')) render(); };
  native.on('glucose', (g) => { sugar = g; refresh(); });
  native.on('watch', () => fetchWatch().catch(console.warn));
  native.call('glucose').then((g) => { sugar = g; refresh(); }).catch(console.warn);
  fetchWatch().catch(console.warn);
  syncWatch();
} else if ('serviceWorker' in navigator && !embedded) navigator.serviceWorker.register('sw.js').catch((e) => console.warn('Offline-Modus nicht verfügbar', e));
// Zurück-Taste der Android-App: true heißt, hier wurde etwas geschlossen.
window.hieperBack = () => {
  if ($('sheet').open) $('sheet').close();
  else if (fight) closeFight();
  else if (tab !== home()) act.tab(home());
  else return false;
  return true;
};
setTimeout(trainer, 1500); // die Trainerin schon vorbereiten, bevor sie gebraucht wird
