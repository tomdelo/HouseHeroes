// Motivationssprüche für Hieper. Ohne DOM.
//
// Er spricht als Rauchwolke, steht aber auf der Seite der Person. Höchstens 64 Zeichen, damit die Sprechblase
// auch auf kleinen Displays passt. Keine Schuldgefühle, keine Drohungen, keine Gesundheitsversprechen.
import { DAY, isPrep, savings, smokeFreeSince, stats } from './core.js';
import { streak } from './streak.js';

const ALWAYS = [
  'Du bist stärker als ich.', 'Ich bin nur Rauch. Du bist echt.', 'Du schaffst das. Leider.', 'Jedes Nein macht mich kleiner.', 'Ich gebe nur an. Du entscheidst.',
  'Du brauchst mich nicht. Ich dich schon.', 'Fünf Minuten. Länger halte ich nie durch.', 'Eine Zigarette löst kein einziges Problem.', 'Heute reicht. Morgen ist morgen.', 'Nicht für immer. Nur für heute.',
  'Atme durch. Genau so, nur ohne mich.', 'Du hast schon Schwereres geschafft.', 'Ich komme und gehe. Du bleibst.', 'Du musst nicht perfekt sein. Nur dranbleiben.', 'Jeder Hieper geht vorbei. Auch ich.',
  'Lass mich ruhig quengeln. Ich höre auch wieder auf.', 'Du sagst, wo es langgeht. Nicht ich.', 'Mut ist, wenn du es trotzdem versuchst.', 'Kleine Schritte zählen auch.', 'Schwer heißt nicht unmöglich.',
  'Ich habe Angst vor deinem Dickkopf.', 'Dein Wille hat mehr Muskeln als ich.', 'Das ist kein Entzug, das ist dein Weg nach draußen.', 'Denk kurz daran, warum du aufhören willst.', 'Sei heute mal so nett zu dir wie zu anderen.',
  'Ohne mich hast du beide Hände frei.', 'Ich verspreche viel und halte nichts.', 'Glaub mir kein Wort, wenn ich sage: nur eine.', 'Nur eine? Das ist mein ältester Trick.', 'Freiheit riecht übrigens nicht nach Rauch.',
  'Du verpasst nichts. Ehrlich nicht.', 'Frische Luft steht dir gut.', 'Wer dranbleibt, gewinnt. Also du.', 'In dieser Geschichte gewinnst du, nicht ich.', 'Ich habe keine Chance. Sag das bitte keinem.',
  'Was du heute schaffst, nimmt dir keiner.', 'Der Anfang ist das Schwerste. Und den hast du.', 'Hör auf dich, nicht auf mich.', 'Ein tiefer Atemzug, und ich wackle schon.', 'Du bist weiter, als du denkst.',
  'Ich werde lauter, wenn ich verliere. Gutes Zeichen!', 'Dein Zuhause riecht ohne mich viel besser.', 'Stark sein heißt auch, Hilfe zu holen.', 'Schau mal, wie weit du schon bist.', 'Ich bin eine Gewohnheit. Die kann man ändern.',
  'Du gewinnst nicht jeden Moment. Aber immer mehr.', 'Es wird leichter. Für mich leider nicht.', 'Trau dich, stolz auf dich zu sein.', 'Kein Zug, kein Stress mit mir.', 'Du bist mehr als deine Gewohnheiten.',
  'Einmal schütteln, Schultern runter, weiter geht es.', 'Du hältst mehr aus, als ich je könnte.', 'Dein Feuerzeug langweilt sich schon.', 'Ich wollte dich ärgern. Jetzt feuere ich dich an.', 'Wenn du lachst, verliere ich Rauch.',
  'Du machst das nicht für andere. Du machst es für dich.', 'Aufhören ist kein Verzicht. Es ist ein Geschenk.', 'Rückschläge gehören dazu. Aufgeben nicht.', 'Hinfallen, aufstehen, weitergehen.', 'Ausrutscher? Macht nichts. Weiter geht es.',
  'Heute sagst du Nein. Morgen fällt es dir leichter.', 'Ich zähle auf dich. Moment, das war falsch herum.', 'Du bist zäh wie Kaugummi. Nimm einen.', 'Mach mich klein. Das kannst du.', 'Ich bin nur ein Gedanke mit Augen.',
  'Der Wunsch vergeht. Der Stolz bleibt.', 'Gib mir keine Bühne, dann gehe ich.', 'Zähl bis zehn. Ich verliere immer bei sieben.', 'Du hast heute schon an dich gedacht. Stark.', 'Weitermachen ist deine Superkraft.',
  'Du bist nicht allein damit.', 'Nein sagen kannst du richtig gut.', 'Ohne Zigarette bist du ganz du.', 'Bleib stur. Das steht dir.', 'Wetten, du schaffst auch diesen Tag?',
];
const FREE = [ // ab dem ersten rauchfreien Tag
  'Rauchfrei steht dir richtig gut.', 'Jeder Tag ohne mich ist ein Sieg.', 'So lange ohne mich? Respekt.', 'Du hast mich echt im Griff.', 'Ich passe bald in eine Streichholzschachtel.', 'Wirf das nicht weg. Wirf lieber mich weg.',
  'Ich war mal eine Gewitterwolke. Jetzt Nebel.', 'Du hast bewiesen, dass du es kannst.', 'Früher hast du nach mir gegriffen. Heute stupst du mich.', 'Ich vermisse dich. Du mich hoffentlich nicht.',
];
const PREP = [ // vor dem Rauchstopp
  'Der wichtigste Schritt ist der Entschluss. Den hast du.', 'Bald geht es los. Ich zittere schon.', 'Üb ruhig schon mal, mich zu ignorieren.', 'Du hast einen Plan. Das macht mir Sorgen.', 'Räum die Aschenbecher weg. Autsch.', 'Freu dich drauf. Das wird dein Ding.',
];
const PARTS = {
  morning: ['Guten Morgen! Heute gewinnst du wieder.', 'Neuer Tag, neue Kraft. Mist.', 'Erst strecken, dann mich ignorieren.', 'Guten Morgen. Ich bin noch ganz schwach.'],
  evening: ['Gleich hast du den Tag geschafft.', 'Feierabend für dich. Und für mich.', 'Denk mal dran, was heute gut war.', 'Heute warst du stärker, als du denkst.'],
  night: ['Schlaf gut. Ich gebe auch Ruhe.', 'Im Schlaf hast du mich noch nie gebraucht.', 'Leg das Handy weg. Du hast genug geschafft.'],
};
const WON = [ // nach einem besiegten Hieper
  'Das warst du ganz allein. Sei stolz auf dich.', 'Wieder einer weniger. Merk dir, wie sich das anfühlt.', 'Jeder Sieg macht den nächsten leichter.', 'Du hast nicht nachgegeben. Das ist richtig stark.', 'Genau so geht aufhören. Einen Hieper nach dem anderen.',
  'Er wollte dich, du wolltest nicht. Punkt für dich.', 'Dieser Moment war schwer, und du hast ihn geschafft.', 'Trink ein Glas Wasser und genieß den Sieg.', 'Dein Kopf lernt gerade, dass es auch ohne geht.', 'Das nächste Mal weißt du: Es geht vorbei.',
];
const NOW = [ // direkt nach dem Tippen auf "Ich hab Hieper!"
  'Gut, dass du hier bist und nicht am Aschenbecher.', 'Du hast getippt statt gezündet. Stark!', 'Der geht vorbei, egal ob du rauchst oder nicht.', 'Fünf Minuten. Die schaffst du.', 'Du musst nur diesen einen schaffen.',
  'Den kriegen wir klein.', 'Atme einmal tief durch. Dann legen wir los.', 'Du hast schon gewonnen, wenn du jetzt nicht gehst.', 'Er ist laut, aber er ist nur Rauch.', 'Das Verlangen ist eine Welle. Sie bricht gleich.',
  'Diese eine Zigarette ändert nichts. Dieses Nein schon.', 'Du bist stärker als die nächsten fünf Minuten.',
];
export const ALL = { ALWAYS, FREE, PREP, ...PARTS, NOW, WON };

const de = (n) => Math.floor(n).toLocaleString('de-DE');
const plural = (n, one, many) => `${de(n)} ${n === 1 ? one : many}`;
/** Sprüche mit den eigenen Zahlen. key bleibt gleich, auch wenn sich die Zahl ändert. */
export function personal(state, now) {
  const out = [], put = (key, ok, text) => { if (ok) out.push({ key, text }); };
  const { cigs, money } = savings(state, now), won = stats(state).won, days = isPrep(state, now) ? 0 : Math.floor((now - smokeFreeSince(state)) / DAY), n = streak(state, now).n;
  put('days', days >= 1, `${plural(days, 'Tag', 'Tage')} rauchfrei. Du bist der Wahnsinn!`);
  put('days2', days >= 2, `${de(days)} Tage ohne mich. Ich bin beeindruckt.`);
  put('cigs', cigs >= 20, `${de(cigs)} Zigaretten nicht geraucht. Wow!`);
  put('money', money >= 10, `${de(money)} Euro gespart. Gönn dir was!`);
  put('won', won >= 3, `${de(won)} Hieper besiegt. Ich bin nur einer mehr.`);
  put('streak', n >= 3, `${de(n)} Tage dabei. Dich hält keiner auf.`);
  return out;
}

export function pool(state, now, extra = []) {
  const h = new Date(now).getHours(), prep = isPrep(state, now), free = !prep && now - smokeFreeSince(state) >= DAY;
  const part = h >= 5 && h < 11 ? 'morning' : h >= 18 && h < 22 ? 'evening' : h >= 22 || h < 5 ? 'night' : null;
  const own = [...personal(state, now), ...extra.map((text) => ({ key: text, text }))];
  return { own, rest: [...ALWAYS, ...(prep ? PREP : []), ...(free ? FREE : []), ...(part ? PARTS[part] : [])].map((text) => ({ key: text, text })) };
}

/** Der nächste Spruch. said merkt sich die gezeigten, wiederholt wird erst, wenn alle dran waren. */
export function next(state, now, said, extra = [], random = Math.random) {
  const { own, rest } = pool(state, now, extra), seen = new Set(said), unseen = (list) => list.filter((x) => !seen.has(x.key));
  let a = unseen(own), b = unseen(rest);
  if (!a.length && !b.length) { const last = said.at(-1); said.length = 0; if (last) said.push(last); a = own; b = rest.filter((x) => x.key !== last); }
  // Eigene Zahlen und frische Sprüche von heute kommen öfter dran, solange es welche gibt
  const list = a.length && (!b.length || random() < 0.4) ? a : b, x = list[Math.floor(random() * list.length)];
  said.push(x.key);
  return x.text;
}
const one = (list) => (random = Math.random) => list[Math.floor(random() * list.length)];
export const afterWin = one(WON), onCraving = one(NOW);
