// Die Haltungen aller Übungen. Wie daraus Bilder werden, steht in figure.js.
// n = naher, f = ferner Arm oder Bein (seitlich). Von vorn: n = links, f = rechts im Bild.
// zoom = 1, wenn die Hände weit über den Kopf gehen, sonst wird etwas vergrößert.
// ms = Zeit bis zu dieser Haltung, hold = so lange halten, cap = Ansage dabei.
const stand = { hip: [110, 123], lean: 2, nf: [112, 194], ff: [107, 194], nh: [117, 121], fh: [109, 121] };
const front = { hip: [120, 122.2], lean: 0, nf: [108, 194], ff: [132, 194], nh: [97, 119], fh: [143, 119] };
const sit = { hip: [88, 156], lean: 0, nf: [124, 191], ff: [121, 191], nh: [104, 150], fh: [102, 150] };

export const MOVES = {
  // Keine Übung: Die Trainerin feiert Meilensteine mit
  cheer: { view: 'front', zoom: 1, key: 2, linear: true, confetti: true, frames: [
    { hip: [120, 129], lean: 0, nf: [106, 194], ff: [134, 194], nh: [88, 122], fh: [152, 122], ms: 190, hold: 60, cap: '' },
    { hip: [120, 121.5], lean: 0, nf: [105, 189], ff: [135, 189], nh: [54.5, 74.5], fh: [185.5, 74.5], ms: 190, hold: 0, cap: '' },
    { hip: [120, 114], lean: 0, nf: [104, 183], ff: [136, 183], nh: [88, 36], fh: [152, 36], ms: 180, hold: 90, cap: '' },
    { hip: [120, 121.5], lean: 0, nf: [105, 189], ff: [135, 189], nh: [54.5, 74.5], fh: [185.5, 74.5], ms: 190, hold: 0, cap: '' }] },
  squat: { view: 'side', key: 1, frames: [
    { ...stand, nh: [160, 82], fh: [158, 80], ms: 1100, hold: 350, cap: 'Hoch, Po anspannen' },
    { hip: [84, 160], lean: 38, nf: [112, 194], ff: [107, 194], nh: [162, 108], fh: [160, 106], ms: 1500, hold: 450, cap: 'Po nach hinten, langsam runter' }] },
  jack: { view: 'front', zoom: 1, key: 2, linear: true, frames: [
    { ...front, nf: [112, 194], ff: [128, 194], ms: 260, hold: 160, cap: 'Zu' },
    { hip: [120, 113], lean: 0, nf: [100, 183], ff: [140, 183], nh: [54.4, 66], fh: [185.6, 66], ms: 220, hold: 0, cap: 'Auf' },
    { hip: [120, 128], lean: 0, nf: [88, 194], ff: [152, 194], nh: [98, 31], fh: [142, 31], ms: 220, hold: 200, cap: 'Auf' },
    { hip: [120, 113], lean: 0, nf: [100, 183], ff: [140, 183], nh: [54.4, 66], fh: [185.6, 66], ms: 220, hold: 0, cap: 'Zu' }] },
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
    { hip: [120, 125], lean: 0, nf: [100, 194], ff: [140, 194], nh: [54.5, 78], fh: [185.5, 78], ms: 300, hold: 0, cap: 'und' },
    { hip: [131, 129], lean: -9, nf: [100, 194], ff: [140, 194], nh: [70, 98], fh: [170, 48], ms: 420, hold: 80, cap: 'Hüfte nach rechts' },
    { hip: [120, 125], lean: 0, nf: [100, 194], ff: [140, 194], nh: [54.5, 78], fh: [185.5, 78], ms: 300, hold: 0, cap: 'und' }] },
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

  /* Beine */
  sumo: { view: 'front', key: 1, frames: [
    { ...front, hip: [120, 130], nf: [84, 194], ff: [156, 194], nh: [114, 96], fh: [126, 96], ms: 1100, hold: 300, cap: 'Hoch, Po anspannen' },
    { ...front, hip: [120, 158], nf: [84, 194], ff: [156, 194], nh: [114, 124], fh: [126, 124], ms: 1500, hold: 500, cap: 'Knie nach außen, langsam runter' }] },
  sidelunge: { view: 'front', key: 1, frames: [
    { ...front, hip: [120, 132], nf: [80, 194], ff: [160, 194], nh: [112, 99], fh: [128, 99], ms: 900, hold: 200, cap: 'Zurück zur Mitte' },
    { ...front, hip: [95, 153], lean: 7, nf: [80, 194], ff: [160, 194], nh: [94, 118], fh: [110, 118], ms: 1100, hold: 350, cap: 'Po nach hinten, ein Bein bleibt lang' },
    { ...front, hip: [120, 132], nf: [80, 194], ff: [160, 194], nh: [112, 99], fh: [128, 99], ms: 900, hold: 200, cap: 'Zurück zur Mitte' },
    { ...front, hip: [145, 153], lean: -7, nf: [80, 194], ff: [160, 194], nh: [130, 118], fh: [146, 118], ms: 1100, hold: 350, cap: 'Jetzt die andere Seite' }] },
  sitstand: { view: 'side', key: 1, chair: true, frames: [
    { hip: [89, 157], lean: 6, nf: [116, 194], ff: [112, 194], nh: [112, 122], fh: [110, 121], ms: 1400, hold: 250, cap: 'Langsam wieder hinsetzen' },
    { hip: [100, 146], lean: 36, nf: [116, 194], ff: [112, 194], nh: [156, 112], fh: [154, 110], ms: 700, hold: 0, cap: 'Vorbeugen und aufstehen' },
    { hip: [114, 123], lean: 2, nf: [116, 194], ff: [112, 194], nh: [142, 104], fh: [140, 102], ms: 700, hold: 350, cap: 'Ganz groß werden' },
    { hip: [100, 146], lean: 36, nf: [116, 194], ff: [112, 194], nh: [156, 112], fh: [154, 110], ms: 800, hold: 0, cap: 'Langsam wieder hinsetzen' }] },
  hinge: { view: 'side', key: 1, frames: [
    { ...stand, nh: [122, 97], fh: [120, 95], ms: 1200, hold: 300, cap: 'Hüfte nach vorn, aufrichten' },
    { hip: [88, 130], lean: 68, nf: [112, 194], ff: [107, 194], nh: [126, 124], fh: [124, 122], ms: 1500, hold: 450, cap: 'Po weit nach hinten, Rücken lang' }] },
  kickback: { view: 'side', key: 1, hand: 'up', wall: 172.5, frames: [
    { hip: [116, 124], lean: 8, nf: [114, 194], ff: [118, 194], nh: [169, 92], fh: [169, 88], ms: 900, hold: 200, cap: 'Langsam zurück' },
    { hip: [116, 124], lean: 14, nf: [70, 178], ff: [118, 194], nh: [169, 92], fh: [169, 88], ms: 900, hold: 500, cap: 'Bein nach hinten, Po fest' },
    { hip: [116, 124], lean: 8, nf: [114, 194], ff: [118, 194], nh: [169, 92], fh: [169, 88], ms: 900, hold: 200, cap: 'Langsam zurück' },
    { hip: [116, 124], lean: 14, nf: [118, 194], ff: [70, 178], nh: [169, 92], fh: [169, 88], ms: 900, hold: 500, cap: 'Jetzt das andere Bein' }] },
  sideleg: { view: 'front', key: 1, frames: [
    { ...front, nh: [98, 126], fh: [142, 126], ms: 800, hold: 200, cap: 'Langsam zurück' },
    { ...front, hip: [124, 122.4], lean: 3, nf: [71, 177], nh: [98, 126], fh: [146, 124], ms: 800, hold: 450, cap: 'Bein zur Seite heben' },
    { ...front, nh: [98, 126], fh: [142, 126], ms: 800, hold: 200, cap: 'Langsam zurück' },
    { ...front, hip: [116, 122.4], lean: -3, ff: [169, 177], nh: [94, 124], fh: [142, 126], ms: 800, hold: 450, cap: 'Jetzt das andere Bein' }] },
  stork: { view: 'side', key: 0, frames: [
    { hip: [110, 123], lean: 3, nf: [96, 164], ff: [110, 194], nh: [150, 92], fh: [68, 96], ms: 1500, hold: 5000, cap: 'Bauch fest, ein Punkt an der Wand' },
    { hip: [110, 123], lean: 1, nf: [112, 194], ff: [108, 194], nh: [122, 119], fh: [102, 119], ms: 900, hold: 400, cap: 'Bein wechseln' },
    { hip: [110, 123], lean: 3, nf: [110, 194], ff: [96, 164], nh: [150, 92], fh: [68, 96], ms: 1500, hold: 5000, cap: 'Ruhig stehen, weiteratmen' },
    { hip: [110, 123], lean: 1, nf: [112, 194], ff: [108, 194], nh: [122, 119], fh: [102, 119], ms: 900, hold: 400, cap: 'Bein wechseln' }] },
  bridge: { view: 'side', key: 1, hand: 'floor', mat: true, head: -88, frames: [
    { hip: [114, 187], lean: -90, nf: [152, 194], ff: [149, 194], nh: [117, 191], fh: [115, 190], ms: 1200, hold: 300, cap: 'Langsam abrollen' },
    { hip: [109.6, 168.1], lean: -115, nf: [152, 194], ff: [149, 194], nh: [117, 191], fh: [115, 190], ms: 1100, hold: 900, cap: 'Po hoch, kurz halten' }] },

  /* Arme und Oberkörper */
  kneepush: { view: 'side', key: 1, hand: 'floor', mat: true, head: 68, frames: [
    { hip: [99.6, 172.5], lean: 54.7, nf: [38, 180], ff: [40, 180], nh: [143, 195], fh: [141, 194], ms: 1100, hold: 250, cap: 'Kräftig hochdrücken' },
    { hip: [105, 186], lean: 78, nf: [38, 180], ff: [40, 180], nh: [143, 195], fh: [141, 194], ms: 1500, hold: 300, cap: 'Brust langsam zum Boden' }] },
  dips: { view: 'side', key: 1, hand: 'floor', chair: true, frames: [
    { hip: [124, 161], lean: -2, nf: [174, 194], ff: [170, 194], nh: [109, 162], fh: [108, 161], ms: 1000, hold: 250, cap: 'Hochdrücken' },
    { hip: [125, 178], lean: -2, nf: [174, 194], ff: [170, 194], nh: [109, 162], fh: [108, 161], ms: 1300, hold: 300, cap: 'Ellbogen nach hinten, tief gehen' }] },
  arms: { view: 'front', key: 0, linear: true, frames: Array.from({ length: 8 }, (_, i) => { // gestreckt auf und ab, immer eine Armlänge von der Schulter weg
    const y = Math.sin((i / 8) * 2 * Math.PI) * 13, x = Math.sqrt(51.9 ** 2 - y * y);
    return { ...front, nh: [106 - x, 75.2 - y], fh: [134 + x, 75.2 - y], ms: 170, hold: 0, cap: 'Arme lang, kleine Kreise' };
  }) },
  reach: { view: 'front', zoom: 1, key: 1, hand: 'up', frames: [
    { ...front, nh: [86, 73], fh: [154, 73], ms: 800, hold: 200, cap: 'Ellbogen tief, Schultern locker' },
    { ...front, nh: [102, 26], fh: [138, 26], ms: 800, hold: 350, cap: 'Hände zur Decke schieben' }] },
  hook: { view: 'side', hand: 'fist', key: 1, frames: [
    { hip: [106, 134], lean: 8, nf: [124, 194], ff: [88, 194], nh: [138, 74], fh: [133, 68], ms: 220, hold: 160, cap: 'Deckung hoch' },
    { hip: [106, 139], lean: 12, nf: [124, 194], ff: [88, 194], nh: [138, 112], fh: [136, 74], ms: 200, hold: 40, cap: 'Tief gehen' },
    { hip: [111, 128], lean: 6, nf: [124, 194], ff: [90, 191], nh: [150, 58], fh: [134, 66], ms: 170, hold: 160, cap: 'Von unten nach oben!' },
    { hip: [106, 134], lean: 8, nf: [124, 194], ff: [88, 194], nh: [138, 74], fh: [133, 68], ms: 220, hold: 160, cap: 'Deckung hoch' },
    { hip: [106, 139], lean: 12, nf: [124, 194], ff: [88, 194], nh: [140, 80], fh: [136, 112], ms: 200, hold: 40, cap: 'Tief gehen' },
    { hip: [111, 128], lean: 6, nf: [124, 194], ff: [90, 191], nh: [138, 68], fh: [150, 58], ms: 170, hold: 160, cap: 'Die andere Faust!' }] },
  row: { view: 'side', hand: 'fist', key: 1, frames: [
    { hip: [92, 133], lean: 38, nf: [112, 194], ff: [107, 194], nh: [152, 130], fh: [150, 128], ms: 900, hold: 150, cap: 'Arme lang' },
    { hip: [92, 133], lean: 36, nf: [112, 194], ff: [107, 194], nh: [112, 121], fh: [110, 119], ms: 700, hold: 550, cap: 'Ellbogen nach hinten, Schulterblätter zusammen' }] },

  /* Bauch und Rücken */
  crunch: { view: 'side', key: 1, mat: true, head: -72, frames: [
    { hip: [108, 188], lean: -86, nf: [148, 194], ff: [145, 194], nh: [104, 170], fh: [102, 169], ms: 1200, hold: 250, cap: 'Langsam ab' },
    { hip: [108, 188], lean: -58, nf: [148, 194], ff: [145, 194], nh: [116, 157], fh: [114, 156], ms: 1100, hold: 500, cap: 'Schultern hoch, Hände zu den Knien' }] },
  deadbug: { view: 'side', key: 1, mat: true, head: -88, frames: [
    { hip: [116, 188], lean: -90, nf: [150, 150], ff: [147, 150], nh: [71, 138], fh: [69, 138], ms: 1100, hold: 250, cap: 'Zurück zur Mitte' },
    { hip: [116, 188], lean: -90, nf: [150, 150], ff: [187, 179], nh: [23, 172], fh: [69, 138], ms: 1300, hold: 500, cap: 'Arm und Bein lang, Rücken bleibt unten' },
    { hip: [116, 188], lean: -90, nf: [150, 150], ff: [147, 150], nh: [71, 138], fh: [69, 138], ms: 1100, hold: 250, cap: 'Zurück zur Mitte' },
    { hip: [116, 188], lean: -90, nf: [187, 179], ff: [147, 150], nh: [71, 138], fh: [21, 172], ms: 1300, hold: 500, cap: 'Jetzt die andere Seite' }] },
  bike: { view: 'side', key: 1, mat: true, linear: true, head: -72, frames: [
    { hip: [114, 188], lean: -68, nf: [128, 152], ff: [183, 171], nh: [80, 160], fh: [78, 160], ms: 420, hold: 0, cap: 'Rund treten, Bauch fest' },
    { hip: [114, 188], lean: -68, nf: [154, 142], ff: [156, 182], nh: [80, 160], fh: [78, 160], ms: 420, hold: 0, cap: 'Rund treten, Bauch fest' },
    { hip: [114, 188], lean: -68, nf: [183, 171], ff: [128, 152], nh: [80, 160], fh: [78, 160], ms: 420, hold: 0, cap: 'Ruhig weiteratmen' },
    { hip: [114, 188], lean: -68, nf: [156, 182], ff: [154, 142], nh: [80, 160], fh: [78, 160], ms: 420, hold: 0, cap: 'Ruhig weiteratmen' }] },
  birddog: { view: 'side', key: 1, hand: 'floor', mat: true, head: 78, frames: [
    { hip: [92, 160], lean: 80, nf: [59, 188], ff: [56, 188], nh: [141, 195], fh: [138, 194], ms: 1100, hold: 250, cap: 'Hand und Knie wieder ab' },
    { hip: [92, 160], lean: 82, nf: [59, 188], ff: [22, 151], nh: [188, 143], fh: [138, 194], ms: 1200, hold: 800, cap: 'Arm und Bein lang strecken' },
    { hip: [92, 160], lean: 80, nf: [59, 188], ff: [56, 188], nh: [141, 195], fh: [138, 194], ms: 1100, hold: 250, cap: 'Hand und Knie wieder ab' },
    { hip: [92, 160], lean: 82, nf: [22, 151], ff: [56, 188], nh: [141, 195], fh: [188, 143], ms: 1200, hold: 800, cap: 'Jetzt die andere Seite' }] },
  swim: { view: 'side', key: 1, mat: true, head: 74, frames: [
    { hip: [106, 188], lean: 88, nf: [35, 188], ff: [35, 177], nh: [202, 173], fh: [203, 186], ms: 480, hold: 120, cap: 'Arm und Bein heben' },
    { hip: [106, 188], lean: 86, nf: [35, 177], ff: [35, 188], nh: [203, 186], fh: [202, 173], ms: 480, hold: 120, cap: 'Im Wechsel, Blick zum Boden' }] },
  kneelift: { view: 'side', key: 1, chair: true, frames: [
    { ...sit, nh: [94, 159], fh: [92, 159], ms: 900, hold: 200, cap: 'Langsam ab' },
    { ...sit, lean: -4, nf: [126, 168], nh: [94, 159], fh: [92, 159], ms: 800, hold: 500, cap: 'Knie hoch, Bauch fest' },
    { ...sit, nh: [94, 159], fh: [92, 159], ms: 900, hold: 200, cap: 'Langsam ab' },
    { ...sit, lean: -4, ff: [126, 168], nh: [94, 159], fh: [92, 159], ms: 800, hold: 500, cap: 'Jetzt das andere Knie' }] },

  /* Ausdauer */
  highknee: { view: 'side', hand: 'fist', key: 0, linear: true, frames: [
    { hip: [110, 123], lean: 3, nf: [130, 158], ff: [109, 194], nh: [94, 108], fh: [138, 88], ms: 330, hold: 40, cap: 'Knie auf Hüfthöhe' },
    { hip: [110, 125], lean: 3, nf: [114, 188], ff: [109, 194], nh: [114, 108], fh: [118, 108], ms: 260, hold: 0, cap: 'Arme schwingen mit' },
    { hip: [110, 123], lean: 3, nf: [111, 194], ff: [130, 158], nh: [138, 88], fh: [94, 108], ms: 330, hold: 40, cap: 'Knie auf Hüfthöhe' },
    { hip: [110, 125], lean: 3, nf: [111, 194], ff: [114, 188], nh: [118, 108], fh: [114, 108], ms: 260, hold: 0, cap: 'Arme schwingen mit' }] },
  heels: { view: 'side', hand: 'fist', key: 0, linear: true, frames: [
    { hip: [112, 123], lean: 6, nf: [84, 157], ff: [112, 194], nh: [142, 90], fh: [98, 106], ms: 260, hold: 30, cap: 'Fersen Richtung Po' },
    { hip: [112, 127], lean: 6, nf: [108, 188], ff: [112, 194], nh: [122, 106], fh: [118, 106], ms: 200, hold: 0, cap: 'Weich landen' },
    { hip: [112, 123], lean: 6, nf: [112, 194], ff: [84, 157], nh: [98, 106], fh: [142, 90], ms: 260, hold: 30, cap: 'Fersen Richtung Po' },
    { hip: [112, 127], lean: 6, nf: [112, 194], ff: [108, 188], nh: [118, 106], fh: [122, 106], ms: 200, hold: 0, cap: 'Weich landen' }] },
  starstep: { view: 'front', zoom: 1, key: 2, linear: true, frames: [
    { ...front, ms: 280, hold: 90, cap: 'Zurück zur Mitte' },
    { ...front, hip: [116, 124.5], nf: [94, 188], nh: [50.4, 77.5], fh: [181.6, 77.5], ms: 280, hold: 0, cap: 'Schritt zur Seite, Arme hoch' },
    { ...front, hip: [112, 126], nf: [80, 193], nh: [88, 38], fh: [136, 38], ms: 260, hold: 180, cap: 'Schritt zur Seite, Arme hoch' },
    { ...front, hip: [116, 124.5], nf: [94, 188], nh: [50.4, 77.5], fh: [181.6, 77.5], ms: 260, hold: 0, cap: 'Zurück zur Mitte' },
    { ...front, ms: 280, hold: 90, cap: 'Zurück zur Mitte' },
    { ...front, hip: [124, 124.5], ff: [146, 188], nh: [58.4, 77.5], fh: [189.6, 77.5], ms: 280, hold: 0, cap: 'Andere Seite, Arme hoch' },
    { ...front, hip: [128, 126], ff: [160, 193], nh: [104, 38], fh: [152, 38], ms: 260, hold: 180, cap: 'Andere Seite, Arme hoch' },
    { ...front, hip: [124, 124.5], ff: [146, 188], nh: [58.4, 77.5], fh: [189.6, 77.5], ms: 260, hold: 0, cap: 'Zurück zur Mitte' }] },
  sidestep: { view: 'front', key: 0, frames: [
    { ...front, hip: [98, 124], nf: [90, 194], ff: [106, 194], nh: [90, 88], fh: [106, 88], ms: 380, hold: 60, cap: 'Füße zusammen' },
    { ...front, hip: [120, 126], nf: [92, 194], ff: [148, 194], nh: [57, 90], fh: [183, 90], ms: 380, hold: 0, cap: 'Weiter Schritt, Arme auf' },
    { ...front, hip: [142, 124], nf: [134, 194], ff: [150, 194], nh: [134, 88], fh: [150, 88], ms: 380, hold: 60, cap: 'Füße zusammen' },
    { ...front, hip: [120, 126], nf: [92, 194], ff: [148, 194], nh: [57, 90], fh: [183, 90], ms: 380, hold: 0, cap: 'Weiter Schritt, Arme auf' }] },
  skater: { view: 'front', key: 0, frames: [
    { ...front, hip: [90, 140], lean: 8, nf: [84, 194], ff: [152, 180], nh: [72, 118], fh: [116, 122], ms: 380, hold: 180, cap: 'Weich auf einem Bein landen' },
    { ...front, hip: [120, 118], nf: [106, 185], ff: [134, 185], nh: [78, 112], fh: [162, 112], ms: 260, hold: 0, cap: 'Zur Seite springen' },
    { ...front, hip: [150, 140], lean: -8, nf: [88, 180], ff: [156, 194], nh: [124, 122], fh: [168, 118], ms: 380, hold: 180, cap: 'Weich auf einem Bein landen' },
    { ...front, hip: [120, 118], nf: [106, 185], ff: [134, 185], nh: [78, 112], fh: [162, 112], ms: 260, hold: 0, cap: 'Zur Seite springen' }] },
  climber: { view: 'side', key: 0, hand: 'floor', mat: true, head: 72, frames: [
    { hip: [121, 158], lean: 72, nf: [122, 183], ff: [56, 187], nh: [167, 195], fh: [165, 194], ms: 300, hold: 90, cap: 'Knie zur Brust' },
    { hip: [121, 158], lean: 72, nf: [88, 183], ff: [90, 183], nh: [167, 195], fh: [165, 194], ms: 200, hold: 0, cap: 'Bauch fest' },
    { hip: [121, 158], lean: 72, nf: [56, 187], ff: [122, 183], nh: [167, 195], fh: [165, 194], ms: 300, hold: 90, cap: 'Knie zur Brust' },
    { hip: [121, 158], lean: 72, nf: [90, 183], ff: [88, 183], nh: [167, 195], fh: [165, 194], ms: 200, hold: 0, cap: 'Bauch fest' }] },
  kick: { view: 'side', hand: 'fist', key: 1, frames: [
    { hip: [104, 126], lean: 4, nf: [118, 194], ff: [92, 194], nh: [134, 74], fh: [128, 70], ms: 420, hold: 160, cap: 'Deckung hoch' },
    { hip: [104, 124], lean: -4, nf: [130, 160], ff: [96, 194], nh: [126, 78], fh: [121, 74], ms: 280, hold: 0, cap: 'Knie hoch' },
    { hip: [106, 124], lean: -12, nf: [174, 143], ff: [96, 194], nh: [118, 80], fh: [113, 76], ms: 220, hold: 220, cap: 'Und wegkicken!' },
    { hip: [104, 126], lean: 4, nf: [92, 194], ff: [118, 194], nh: [134, 74], fh: [128, 70], ms: 520, hold: 160, cap: 'Bein wechseln' },
    { hip: [104, 124], lean: -4, nf: [96, 194], ff: [130, 160], nh: [126, 78], fh: [121, 74], ms: 280, hold: 0, cap: 'Knie hoch' },
    { hip: [106, 124], lean: -12, nf: [96, 194], ff: [174, 143], nh: [118, 80], fh: [113, 76], ms: 220, hold: 220, cap: 'Und wegkicken!' }] },

  /* Dehnen und zur Ruhe kommen */
  sidebend: { view: 'front', zoom: 1, key: 2, frames: [
    { ...front, nh: [54.5, 75.2], fh: [185.5, 75.2], ms: 1200, hold: 100, cap: 'Aufrichten, Arme weit' },
    { ...front, nh: [100, 28], fh: [143, 119], ms: 1100, hold: 100, cap: 'Einen Arm hoch' },
    { ...front, hip: [116, 125], lean: 17, nh: [150, 38], fh: [156, 124], ms: 1400, hold: 2200, cap: 'Zur Seite lang ziehen, atmen' },
    { ...front, nh: [100, 28], fh: [143, 119], ms: 1100, hold: 0, cap: 'Aufrichten, Arme weit' },
    { ...front, nh: [54.5, 75.2], fh: [185.5, 75.2], ms: 1000, hold: 100, cap: 'Aufrichten, Arme weit' },
    { ...front, nh: [97, 119], fh: [140, 28], ms: 1100, hold: 100, cap: 'Jetzt der andere Arm' },
    { ...front, hip: [124, 125], lean: -17, nh: [84, 124], fh: [90, 38], ms: 1400, hold: 2200, cap: 'Zur Seite lang ziehen, atmen' },
    { ...front, nh: [97, 119], fh: [140, 28], ms: 1100, hold: 0, cap: 'Aufrichten, Arme weit' }] },
  calfstretch: { view: 'side', key: 1, hand: 'up', wall: 172.5, frames: [
    { hip: [110, 128], lean: 12, nf: [128, 194], ff: [84, 194], nh: [169, 92], fh: [169, 88], ms: 1200, hold: 300, cap: 'Hintere Ferse am Boden' },
    { hip: [120, 134], lean: 18, nf: [128, 194], ff: [84, 194], nh: [169, 92], fh: [169, 88], ms: 1600, hold: 4500, cap: 'Hüfte zur Wand, Zug in der Wade' }] },
  child: { view: 'side', key: 1, hand: 'floor', mat: true, head: 104, frames: [
    { hip: [92, 160], lean: 80, nf: [61, 188], ff: [61, 187], nh: [150, 195], fh: [148, 194], ms: 1800, hold: 300, cap: 'Kurz nach vorn kommen' },
    { hip: [70, 170], lean: 98, nf: [61, 188], ff: [61, 187], nh: [166, 195], fh: [164, 194], ms: 2200, hold: 6000, cap: 'Po zu den Fersen, Stirn sinkt' }] },
  square: { view: 'side', key: 0, chair: true, air: true, start: 12000, frames: [
    { ...sit, lean: -1, nh: [112, 146], fh: [110, 146], ms: 4000, hold: 4000, cap: 'Einatmen, 4 Sekunden', rest: 'Ruhig halten, 4 Sekunden' },
    { ...sit, lean: 2, nh: [112, 147], fh: [110, 147], ms: 4000, hold: 4000, cap: 'Ausatmen, 4 Sekunden', rest: 'Leer bleiben, 4 Sekunden' }] },
  sigh: { view: 'front', key: 0, air: true, start: 6200, frames: [
    { ...front, nh: [111, 104], fh: [129, 104], ms: 1000, hold: 0, cap: 'Noch ein kleiner Schluck Luft' },
    { ...front, hip: [120, 122.7], nh: [114, 109], fh: [126, 109], ms: 6000, hold: 200, cap: 'Mit einem langen Seufzer aus' },
    { ...front, nh: [112, 106], fh: [128, 106], ms: 2800, hold: 0, cap: 'Tief durch die Nase ein' }] },
};
