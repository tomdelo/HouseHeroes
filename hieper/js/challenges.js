// Übungen. unit 'reps' zählt Wiederholungen, 'secs' läuft auf Zeit.
// places: home = zu Hause, out = unterwegs, quiet = leise und unauffällig.
// calm: keine Anstrengung, für Diabetes-Modus bei zu niedrigem oder hohem Zucker.
// gentle: ohne Sprünge und tiefe Kniebeugung. motion: Handy kann mitzählen.
export const PLACES = { home: 'Zu Hause', out: 'Unterwegs', quiet: 'Leise, im Büro' };

export const CHALLENGES = [
  { id: 'squat', name: 'Kniebeugen', unit: 'reps', n: 15, places: ['home'], motion: true, squats: 1, how: 'Füße schulterbreit, Po nach hinten, Rücken gerade. Runter und kraftvoll hoch.' },
  { id: 'jack', name: 'Hampelmänner', unit: 'reps', n: 25, places: ['home'], motion: true, how: 'Arme und Beine gleichzeitig auf und zu. Locker in den Knien landen.' },
  { id: 'lunge', name: 'Ausfallschritte', unit: 'reps', n: 16, places: ['home'], how: 'Großer Schritt nach vorn, hinteres Knie Richtung Boden, zurück. Seite wechseln.' },
  { id: 'box', name: 'Schattenboxen', unit: 'secs', n: 60, places: ['home'], gentle: true, how: 'Deckung hoch, auf den Fußballen bleiben. Hau dem Hieper eine rein.' },
  { id: 'dance', name: 'Tanzen', unit: 'secs', n: 120, places: ['home'], gentle: true, how: 'Lieblingslied an und los. Niemand schaut zu.' },
  { id: 'pushup', name: 'Liegestütze an der Wand', unit: 'reps', n: 15, places: ['home', 'quiet'], gentle: true, how: 'Hände auf Schulterhöhe an die Wand, einen Schritt zurück, Brust zur Wand und wegdrücken.' },
  { id: 'plank', name: 'Unterarmstütz', unit: 'secs', n: 30, places: ['home'], gentle: true, how: 'Ellbogen unter die Schultern, Bauch fest, Körper gerade wie ein Brett. Weiteratmen.' },
  { id: 'wall', name: 'Wandsitz', unit: 'secs', n: 40, places: ['home', 'quiet'], how: 'Rücken an die Wand und runter, als säßest du auf einem Stuhl. Halten.' },
  { id: 'calf', name: 'Wadenheben', unit: 'reps', n: 25, places: ['home', 'out', 'quiet'], gentle: true, how: 'Auf die Zehenspitzen, oben kurz halten, langsam ab.' },
  { id: 'stairs', name: 'Treppensteigen', unit: 'secs', n: 120, places: ['home', 'out'], how: 'Hoch und runter in zügigem Tempo. Hand am Geländer, Handy in die Tasche.' },
  { id: 'walk', name: 'Zügig gehen', unit: 'secs', n: 240, places: ['out'], gentle: true, how: 'So schnell, dass du gerade noch reden kannst. Weg vom Kiosk.' },
  { id: 'sprint', name: 'Bis zur Laterne', unit: 'secs', n: 90, places: ['out'], how: 'Locker traben bis zur nächsten Laterne, gehen bis zur übernächsten. Im Wechsel.' },
  { id: 'press', name: 'Handflächen drücken', unit: 'secs', n: 40, places: ['out', 'quiet'], gentle: true, how: 'Handflächen vor der Brust fest gegeneinander drücken. Weiteratmen, nicht pressen.' },
  { id: 'legs', name: 'Beine strecken im Sitzen', unit: 'reps', n: 20, places: ['quiet'], gentle: true, how: 'Aufrecht sitzen, abwechselnd ein Bein strecken, kurz halten, ab.' },
  { id: 'breath', name: 'Lang ausatmen', unit: 'secs', n: 90, places: ['out', 'quiet'], gentle: true, calm: true, how: 'Vier Sekunden ein, sechs Sekunden aus. Wie Rauchen, nur ohne Rauch.' },
  { id: 'water', name: 'Wasser trinken', unit: 'secs', n: 60, places: [], gentle: true, calm: true, how: 'Ein großes Glas in kleinen Schlucken. Hinsetzen, Schultern locker.' },
];

export function pool({ place, gentle, calm = false }) {
  if (calm) return CHALLENGES.filter((c) => c.calm);
  return CHALLENGES.filter((c) => c.places.includes(place) && (!gentle || c.gentle));
}

// Meidet die zuletzt gemachten Übungen, solange es Alternativen gibt.
export function pick({ place, gentle, calm = false, recent = [], random = Math.random }) {
  const all = pool({ place, gentle, calm });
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
