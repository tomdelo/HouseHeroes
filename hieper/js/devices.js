// Geräteanbindung: Körperwaage und Pulsgurt über Web Bluetooth,
// Bewegungssensor im Handy. Die Decoder sind reine Funktionen und getestet.
//
// Renpho veröffentlicht sein Protokoll nicht. Der Aufbau der Pakete ist aus dem
// quelloffenen Projekt openScale bekannt, dies ist eine eigene Umsetzung davon.
// Unterstützt sind zwei Familien:
//   QN     Dienst FFE0 oder FFF0, meldet sich als "QN-Scale" oder "Renpho-Scale"
//   55AA   Dienst 1A10, zum Beispiel ES-26BB-B oder R-A012

const u16 = (d, i) => (d[i] << 8) | d[i + 1];
const u32 = (d, i) => ((d[i] << 24) | (d[i + 1] << 16) | (d[i + 2] << 8) | d[i + 3]) >>> 0;
const sum = (a) => a.reduce((s, x) => (s + x) & 255, 0);
const seal = (a) => Uint8Array.from([...a, sum(a)]);
const EPOCH_2000 = 946684800;
const secs2000 = (now) => Math.floor(now / 1000) - EPOCH_2000;
const le32 = (n) => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
const plausible = (kg) => kg >= 20 && kg <= 250;

// Beide Protokolle: feed(bytes) liefert { reading?: {kg, final}, send?: [{to, bytes}] }
export class QnProtocol {
  constructor(clock = Date.now) { this.clock = clock; this.scale = 100; this.type = 0; this.configured = false; this.started = clock(); }
  start() { return []; }
  feed(d) {
    if (d.length < 3) return {};
    if (!this.type) this.type = d[2];
    switch (d[0]) {
      case 0x12: { // Waage stellt sich vor, danach wollen Einheit und Uhrzeit gesetzt werden
        if (d.length <= 10) return {};
        this.scale = d[10] === 1 ? 100 : 10;
        if (this.configured) return {};
        this.configured = true;
        return { send: [
          { to: 'config', bytes: seal([0x13, 0x09, this.type, 0x01, 0x10, 0, 0, 0]) },
          { to: 'time', bytes: Uint8Array.from([0x02, ...le32(secs2000(this.clock()))]) },
        ] };
      }
      case 0x14:
        return { send: [{ to: 'config', bytes: seal([0x20, 0x08, this.type, ...le32(secs2000(this.clock()))]) }] };
      case 0x21: {
        // Gastprofil bei Typ FF, damit kein Nutzerplatz der Hersteller-App berührt wird.
        // Die Werte darin beeinflussen nur Körperfett, das wir nicht auslesen.
        const profile = this.type === 0xff
          ? [[0xa0, 0x0d, 0x02, 0xfe, 0xff, 0xee, 0x01, 35, 0x06, 0xa4, 0x04, 0x02]]
          : [[0xa0, 0x0d, 0x04, 0xfe, 0, 0, 0, 0, 0, 0, 0, 0], [0xa0, 0x0d, 0x02, 0x01, 0, 0x08, 0, 0x21, 0x06, 0xb8, 0x04, 0x02]];
        return { send: [...profile, [0x22, 0x06, this.type, 0, 3]].map((b) => ({ to: 'config', bytes: seal(b) })) };
      }
      case 0x10: return this.weight(d);
      case 0x23: { // gespeicherte Messung, nur wenn sie gerade eben entstanden ist
        if (d.length < 17) return {};
        const at = (d[6] | (d[7] << 8) | (d[8] << 16) | (d[9] << 24)) >>> 0;
        const kg = u16(d, 10) / 100;
        return at + 90 >= secs2000(this.started) && plausible(kg) ? { reading: { kg, final: true } } : {};
      }
      default: return {};
    }
  }
  weight(d) {
    if (d.length < 10) return {};
    const newer = this.scale === 10 && d[4] <= 2;
    let raw, final;
    if (newer) {
      if (d.length < 11) return {};
      raw = u16(d, 5);
      final = this.type === 0xff ? d[4] === 2 : d[4] >= 1;
    } else {
      raw = u16(d, 3);
      final = d[5] === 1;
    }
    let kg = raw / this.scale;
    if (kg >= 250) kg /= 10;
    if (!plausible(kg)) return {};
    const out = { reading: { kg, final } };
    if (final && this.type === 0xff) out.send = [{ to: 'config', bytes: seal([0x1f, 0x05, this.type, 0x10]) }];
    return out;
  }
}

export class Aa55Protocol {
  start() { return [{ to: 'config', bytes: seal([0x55, 0xaa, 0x90, 0, 4, 1, 0, 0, 0]) }]; }
  feed(d) {
    if (d.length < 12 || d[0] !== 0x55 || d[1] !== 0xaa || d[2] !== 0x14) return {};
    if (sum([...d.slice(0, -1)]) !== d[d.length - 1]) return {};
    const kg = u32(d, 6) / 100;
    return plausible(kg) ? { reading: { kg, final: (d[5] & 15) === 1 } } : {};
  }
}

// Standardisierter Bluetooth-Dienst "Heart Rate"
export const parseHeartRate = (d) => (d[0] & 1 ? d[1] | (d[2] << 8) : d[1]);

export const hasBluetooth = () => typeof navigator !== 'undefined' && !!navigator.bluetooth;

const FAMILIES = [
  { service: 0x1a10, notify: [0x2a10], config: [0x2a11], time: [], make: () => new Aa55Protocol() },
  { service: 0xffe0, notify: [0xffe1, 0xffe2], config: [0xffe3], time: [0xffe4], make: () => new QnProtocol() },
  { service: 0xfff0, notify: [0xfff1], config: [0xfff2], time: [0xfff2], make: () => new QnProtocol() },
];

const bytesOf = (v) => new Uint8Array(v.buffer, v.byteOffset, v.byteLength);

export async function connectScale({ onReading, onClose }) {
  const device = await navigator.bluetooth.requestDevice({
    filters: [
      ...['QN-Scale', 'Renpho', 'RENPHO', 'renpho', 'ES-', 'R-A0'].map((namePrefix) => ({ namePrefix })),
      { services: [0x1a10] },
    ],
    optionalServices: FAMILIES.map((f) => f.service),
  });
  device.addEventListener('gattserverdisconnected', () => onClose(), { once: true });
  try {
    const server = await device.gatt.connect();
    let family, service;
    for (const f of FAMILIES) {
      service = await server.getPrimaryService(f.service).catch(() => null);
      if (service) { family = f; break; }
    }
    if (!family) throw new Error('Diese Waage spricht ein Protokoll, das die App noch nicht kennt.');

    const chars = new Map((await service.getCharacteristics()).map((c) => [c.uuid, c]));
    const find = (ids) => ids.map((id) => chars.get(`0000${id.toString(16).padStart(4, '0')}-0000-1000-8000-00805f9b34fb`)).filter(Boolean);
    const notify = find(family.notify), out = { config: find(family.config)[0], time: find(family.time)[0] };
    if (!notify.length) throw new Error('Die Waage liefert keine Messwerte.');

    // Bluetooth erlaubt nur eine Operation gleichzeitig, deshalb eine Warteschlange.
    let queue = Promise.resolve();
    const send = (list = []) => {
      for (const { to, bytes } of list) {
        const c = out[to];
        if (c) queue = queue.then(() => (c.properties.write ? c.writeValueWithResponse(bytes) : c.writeValueWithoutResponse(bytes))).catch((e) => console.warn('Waage: Schreiben fehlgeschlagen', e));
      }
    };
    const protocol = family.make();
    let done = false;
    for (const c of notify) {
      c.addEventListener('characteristicvaluechanged', (e) => {
        const r = protocol.feed(bytesOf(e.target.value));
        send(r.send);
        if (r.reading && !done) { done = r.reading.final; onReading(r.reading); }
      });
      queue = queue.then(() => c.startNotifications());
    }
    await queue;
    send(protocol.start());
  } catch (e) {
    device.gatt.disconnect();
    throw e;
  }
  return () => device.gatt.connected && device.gatt.disconnect();
}

export async function connectHeart({ onPulse, onClose }) {
  const device = await navigator.bluetooth.requestDevice({ filters: [{ services: ['heart_rate'] }] });
  device.addEventListener('gattserverdisconnected', () => onClose(), { once: true });
  try {
    const server = await device.gatt.connect();
    const service = await server.getPrimaryService('heart_rate');
    const c = await service.getCharacteristic('heart_rate_measurement');
    c.addEventListener('characteristicvaluechanged', (e) => onPulse(parseHeartRate(bytesOf(e.target.value))));
    await c.startNotifications();
  } catch (e) {
    device.gatt.disconnect();
    throw e;
  }
  return () => device.gatt.connected && device.gatt.disconnect();
}

// Zählt Auf-und-ab-Bewegungen: Die geglättete Beschleunigung muss erst deutlich
// unter und dann deutlich über die Erdanziehung gehen.
export class RepCounter {
  constructor({ threshold = 1.6, minGap = 550 } = {}) { this.th = threshold; this.gap = minGap; this.low = false; this.v = null; this.last = -Infinity; this.g = 9.81; this.count = 0; }
  feed(x, y, z, t) {
    const m = Math.hypot(x, y, z);
    this.v = this.v === null ? m : this.v + 0.25 * (m - this.v);
    if (this.v < this.g - this.th) this.low = true;
    else if (this.low && this.v > this.g + this.th) {
      this.low = false;
      if (t - this.last >= this.gap) { this.last = t; this.count++; return true; }
    }
    return false;
  }
}

// Muss aus einem Tippen heraus aufgerufen werden, iOS fragt sonst nicht nach.
export async function startMotion(onRep) {
  if (typeof DeviceMotionEvent === 'undefined') throw new Error('Kein Bewegungssensor vorhanden.');
  if (DeviceMotionEvent.requestPermission && (await DeviceMotionEvent.requestPermission()) !== 'granted') throw new Error('Zugriff auf den Bewegungssensor wurde abgelehnt.');
  const counter = new RepCounter();
  let alive;
  const seen = new Promise((r) => { alive = r; });
  const listen = (e) => {
    const a = e.accelerationIncludingGravity;
    if (!a || a.x === null) return;
    alive(true);
    if (counter.feed(a.x, a.y, a.z, e.timeStamp)) onRep();
  };
  addEventListener('devicemotion', listen);
  const stop = () => removeEventListener('devicemotion', listen);
  if (!(await Promise.race([seen, new Promise((r) => setTimeout(r, 1200, false))]))) { stop(); throw new Error('Der Bewegungssensor antwortet hier nicht.'); }
  return stop;
}
