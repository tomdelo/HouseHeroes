// Übungen. unit 'reps' zählt Wiederholungen, 'secs' läuft auf Zeit.
// places: home = zu Hause, out = unterwegs, quiet = leise und unauffällig.
// calm: keine Anstrengung, für Diabetes-Modus bei zu niedrigem oder hohem Zucker.
// gentle: ohne Sprünge und tiefe Kniebeugung. motion: Handy kann mitzählen.
export const PLACES = { home: 'Zu Hause', out: 'Unterwegs', quiet: 'Leise, im Büro' };

// area: wofür die Übung gut ist, so ist die Liste zum Anschauen sortiert.
export const AREAS = { legs: 'Beine', arms: 'Arme', core: 'Bauch', heart: 'Puls', rest: 'Ruhe' };

export const CHALLENGES = [
  { id: 'squat', name: 'Kniebeugen', area: 'legs', unit: 'reps', n: 15, places: ['home'], motion: true, squats: 1, how: 'Füße schulterbreit, Po nach hinten, Rücken gerade. Runter und kraftvoll hoch.' },
  { id: 'jack', name: 'Hampelmänner', area: 'heart', unit: 'reps', n: 25, places: ['home'], motion: true, how: 'Arme und Beine gleichzeitig auf und zu. Locker in den Knien landen.' },
  { id: 'lunge', name: 'Ausfallschritte', area: 'legs', unit: 'reps', n: 16, places: ['home'], how: 'Großer Schritt nach vorn, hinteres Knie Richtung Boden, zurück. Seite wechseln.' },
  { id: 'box', name: 'Schattenboxen', area: 'heart', unit: 'secs', n: 60, places: ['home'], gentle: true, how: 'Deckung hoch, auf den Fußballen bleiben. Hau dem Hieper eine rein.' },
  { id: 'dance', name: 'Tanzen', area: 'heart', unit: 'secs', n: 120, places: ['home'], gentle: true, how: 'Lieblingslied an und los. Niemand schaut zu.' },
  { id: 'pushup', name: 'Liegestütze an der Wand', area: 'arms', unit: 'reps', n: 15, places: ['home', 'quiet'], gentle: true, how: 'Hände auf Schulterhöhe an die Wand, einen Schritt zurück, Brust zur Wand und wegdrücken.' },
  { id: 'plank', name: 'Unterarmstütz', area: 'core', unit: 'secs', n: 30, places: ['home'], gentle: true, how: 'Ellbogen unter die Schultern, Bauch fest, Körper gerade wie ein Brett. Weiteratmen.' },
  { id: 'wall', name: 'Wandsitz', area: 'legs', unit: 'secs', n: 40, places: ['home', 'quiet'], how: 'Rücken an die Wand und runter, als säßest du auf einem Stuhl. Halten.' },
  { id: 'calf', name: 'Wadenheben', area: 'legs', unit: 'reps', n: 25, places: ['home', 'out', 'quiet'], gentle: true, how: 'Auf die Zehenspitzen, oben kurz halten, langsam ab.' },
  { id: 'stairs', name: 'Treppensteigen', area: 'heart', unit: 'secs', n: 120, places: ['home', 'out'], how: 'Hoch und runter in zügigem Tempo. Hand am Geländer, Handy in die Tasche.' },
  { id: 'walk', name: 'Zügig gehen', area: 'heart', unit: 'secs', n: 240, places: ['out'], gentle: true, how: 'So schnell, dass du gerade noch reden kannst. Weg vom Kiosk.' },
  { id: 'sprint', name: 'Bis zur Laterne', area: 'heart', unit: 'secs', n: 90, places: ['out'], how: 'Locker traben bis zur nächsten Laterne, gehen bis zur übernächsten. Im Wechsel.' },
  { id: 'press', name: 'Handflächen drücken', area: 'arms', unit: 'secs', n: 40, places: ['out', 'quiet'], gentle: true, how: 'Handflächen vor der Brust fest gegeneinander drücken. Weiteratmen, nicht pressen.' },
  { id: 'legs', name: 'Beine strecken im Sitzen', area: 'legs', unit: 'reps', n: 20, places: ['quiet'], gentle: true, how: 'Aufrecht sitzen, abwechselnd ein Bein strecken, kurz halten, ab.' },
  { id: 'breath', name: 'Lang ausatmen', area: 'rest', unit: 'secs', n: 90, places: ['out', 'quiet'], gentle: true, calm: true, how: 'Vier Sekunden ein, sechs Sekunden aus. Wie Rauchen, nur ohne Rauch.' },
  { id: 'water', name: 'Wasser trinken', area: 'rest', unit: 'secs', n: 60, places: [], gentle: true, calm: true, how: 'Ein großes Glas in kleinen Schlucken. Hinsetzen, Schultern locker.' },
  { id: 'sumo', name: 'Sumo-Kniebeugen', area: 'legs', unit: 'reps', n: 12, places: ['home'], squats: 1, how: 'Füße weit auseinander, Zehen nach außen. Knie zeigen in Richtung der Zehen.' },
  { id: 'sidelunge', name: 'Seitliche Ausfallschritte', area: 'legs', unit: 'reps', n: 14, places: ['home'], how: 'Breit stehen, Gewicht auf ein Bein, Po nach hinten. Das andere Bein bleibt lang.' },
  { id: 'sitstand', name: 'Aufstehen und hinsetzen', area: 'legs', unit: 'reps', n: 12, places: ['home', 'quiet'], gentle: true, how: 'Ohne Hände vom Stuhl hoch und langsam wieder ab. Der Stuhl darf nicht rollen.' },
  { id: 'hinge', name: 'Rumpf vorbeugen', area: 'legs', unit: 'reps', n: 15, places: ['home', 'quiet'], gentle: true, how: 'Hände vor die Brust, Knie locker. Po weit nach hinten, der Rücken bleibt gerade.' },
  { id: 'kickback', name: 'Bein nach hinten', area: 'legs', unit: 'reps', n: 20, places: ['home', 'out', 'quiet'], gentle: true, how: 'Hände an die Wand. Ein Bein lang nach hinten heben, ohne ins Hohlkreuz zu gehen.' },
  { id: 'sideleg', name: 'Bein zur Seite', area: 'legs', unit: 'reps', n: 20, places: ['home', 'out', 'quiet'], gentle: true, how: 'Aufrecht stehen und das gestreckte Bein seitlich heben. Halt dich fest, wenn du wackelst.' },
  { id: 'stork', name: 'Storch', area: 'legs', unit: 'secs', n: 40, places: ['home', 'out', 'quiet'], gentle: true, how: 'Auf einem Bein stehen und das Gleichgewicht halten. Eine Wand in der Nähe hilft.' },
  { id: 'bridge', name: 'Brücke', area: 'legs', unit: 'reps', n: 15, places: ['home'], gentle: true, how: 'Rückenlage, Füße aufgestellt. Po heben, bis Schultern, Hüfte und Knie eine Linie bilden.' },
  { id: 'kneepush', name: 'Liegestütze auf den Knien', area: 'arms', unit: 'reps', n: 10, places: ['home'], gentle: true, how: 'Von den Knien bis zum Kopf eine gerade Linie. Brust zum Boden und hochdrücken.' },
  { id: 'dips', name: 'Dips am Stuhl', area: 'arms', unit: 'reps', n: 10, places: ['home'], how: 'Hände an die Stuhlkante, Po davor. Ellbogen nach hinten beugen. Der Stuhl steht fest an der Wand.' },
  { id: 'arms', name: 'Armkreisen', area: 'arms', unit: 'secs', n: 40, places: ['home', 'out', 'quiet'], gentle: true, how: 'Arme seitlich lang, kleine schnelle Kreise. Nach der Hälfte die Richtung wechseln.' },
  { id: 'reach', name: 'Hände zur Decke', area: 'arms', unit: 'reps', n: 20, places: ['home', 'quiet'], gentle: true, how: 'Ellbogen neben den Rippen, dann beide Hände kräftig nach oben schieben.' },
  { id: 'hook', name: 'Aufwärtshaken', area: 'heart', unit: 'secs', n: 45, places: ['home'], gentle: true, how: 'Kurz in die Knie, dann schlägt die Faust von unten nach oben. Genau unter sein Kinn.' },
  { id: 'row', name: 'Rudern ohne Boot', area: 'arms', unit: 'reps', n: 20, places: ['home', 'out', 'quiet'], gentle: true, how: 'Leicht vorbeugen, Arme lang. Ellbogen eng nach hinten ziehen und kurz halten.' },
  { id: 'crunch', name: 'Bauchpresse', area: 'core', unit: 'reps', n: 12, places: ['home'], gentle: true, how: 'Rückenlage, Füße aufgestellt. Schultern abheben, Hände wandern zu den Knien.' },
  { id: 'deadbug', name: 'Käfer', area: 'core', unit: 'reps', n: 12, places: ['home'], gentle: true, how: 'Auf dem Rücken Arme und Beine hoch. Einen Arm und das andere Bein lang machen, dann wechseln.' },
  { id: 'bike', name: 'Radfahren in der Luft', area: 'core', unit: 'secs', n: 40, places: ['home'], gentle: true, how: 'Rückenlage, Beine hoch und rund treten. Der untere Rücken bleibt am Boden.' },
  { id: 'birddog', name: 'Vierfüßler strecken', area: 'core', unit: 'reps', n: 12, places: ['home'], gentle: true, how: 'Auf Händen und Knien. Einen Arm und das andere Bein lang strecken, dann wechseln.' },
  { id: 'swim', name: 'Schwimmen auf dem Trockenen', area: 'core', unit: 'secs', n: 30, places: ['home'], how: 'Bauchlage, Arme lang. Arm und Bein im Wechsel heben, der Blick bleibt am Boden.' },
  { id: 'kneelift', name: 'Knie heben im Sitzen', area: 'core', unit: 'reps', n: 20, places: ['home', 'quiet'], gentle: true, how: 'Aufrecht sitzen, Hände an die Sitzfläche. Ein Knie hochziehen, langsam ab, wechseln.' },
  { id: 'highknee', name: 'Knie hoch', area: 'heart', unit: 'reps', n: 30, places: ['home', 'out'], how: 'Auf der Stelle marschieren, Knie bis auf Hüfthöhe. Die Arme schwingen mit.' },
  { id: 'heels', name: 'Anfersen', area: 'heart', unit: 'secs', n: 45, places: ['home', 'out'], how: 'Auf der Stelle traben, Fersen Richtung Po. Weich auf dem Vorfuß landen.' },
  { id: 'starstep', name: 'Hampelmann ohne Springen', area: 'heart', unit: 'reps', n: 20, places: ['home'], gentle: true, how: 'Ein Schritt zur Seite, Arme hoch, zurück. Dann die andere Seite.' },
  { id: 'sidestep', name: 'Seitschritte', area: 'heart', unit: 'secs', n: 60, places: ['home', 'out'], gentle: true, how: 'Weiter Schritt zur Seite, anderen Fuß heranziehen, zurück. Mit Musik geht es leichter.' },
  { id: 'skater', name: 'Eisläufer', area: 'heart', unit: 'reps', n: 20, places: ['home'], how: 'Von einem Bein seitlich auf das andere springen, das freie Bein zieht lang hinterher.' },
  { id: 'climber', name: 'Bergsteiger', area: 'heart', unit: 'reps', n: 20, places: ['home'], how: 'Stütz auf den Händen. Die Knie im Wechsel zur Brust ziehen, Po bleibt unten.' },
  { id: 'kick', name: 'Hieper wegkicken', area: 'heart', unit: 'reps', n: 16, places: ['home'], how: 'Knie hoch, dann das Bein nach vorn strecken. Pass auf, dass vor dir niemand steht.' },
  { id: 'sidebend', name: 'Seite dehnen', area: 'rest', unit: 'secs', n: 40, places: ['home', 'out', 'quiet'], gentle: true, how: 'Einen Arm hoch und lang zur anderen Seite ziehen. Langsam wechseln, weiteratmen.' },
  { id: 'calfstretch', name: 'Waden dehnen', area: 'rest', unit: 'secs', n: 40, places: ['home', 'out', 'quiet'], gentle: true, how: 'Hände an die Wand, ein Fuß nach hinten, Ferse am Boden. Nach der Hälfte wechseln.' },
  { id: 'child', name: 'Päckchen machen', area: 'rest', unit: 'secs', n: 45, places: ['home'], gentle: true, how: 'Auf die Knie, Po zu den Fersen, Arme lang nach vorn. Stirn sinken lassen und atmen.' },
  { id: 'square', name: 'Quadrat atmen', area: 'rest', unit: 'secs', n: 80, places: ['home', 'out', 'quiet'], gentle: true, calm: true, how: 'Vier Sekunden ein, vier halten, vier aus, vier leer bleiben. Wird es unangenehm, atme normal weiter.' },
  { id: 'sigh', name: 'Tief seufzen', area: 'rest', unit: 'secs', n: 60, places: ['home', 'out', 'quiet'], gentle: true, calm: true, how: 'Tief einatmen, noch ein Schluck Luft obendrauf, dann ganz lang ausseufzen.' },
];

export function pool({ place, gentle, calm = false }) {
  if (calm) return CHALLENGES.filter((c) => c.calm);
  return CHALLENGES.filter((c) => c.places.includes(place) && (!gentle || c.gentle));
}

// Meidet die zuletzt gemachten Übungen, solange es Alternativen gibt.
// areas: Bereiche, die gerade am besten passen. Bei calm zählt nur die Ruhe.
export function pick({ place, gentle, calm = false, areas = null, recent = [], random = Math.random }) {
  const open = pool({ place, gentle, calm }), fit = calm || !areas ? [] : open.filter((c) => areas.includes(c.area));
  const all = fit.length ? fit : open;
  const fresh = all.filter((c) => !recent.includes(c.id));
  const from = fresh.length ? fresh : all.filter((c) => c.id !== recent[recent.length - 1]);
  const list = from.length ? from : all;
  return list[Math.floor(random() * list.length)];
}

// Stärke 1 bis 5 und Spielerlevel ergeben den Umfang.
export function target(c, intensity, level) {
  const f = (0.7 + intensity * 0.1) * (1 + Math.min(level - 1, 8) * 0.05);
  const step = c.unit === 'secs' ? 5 : 1;
  return Math.max(step, Math.round((c.n * f) / step) * step);
}
