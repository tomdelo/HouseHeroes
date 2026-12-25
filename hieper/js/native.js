// Brücke zur Android-App. Im Browser ist native = null und alles läuft wie bisher.
// Android stellt window.HieperNative.call(id, methode, json) bereit und antwortet
// über window.hieperNative.done / .event.
const host = window.HieperNative;
const waiting = new Map();
const events = new EventTarget();
let nextId = 1;

const call = (method, args = {}) => new Promise((resolve, reject) => {
  const id = nextId++;
  waiting.set(id, { resolve, reject });
  host.call(id, method, JSON.stringify(args));
});

window.hieperNative = {
  done(id, error, value) {
    const w = waiting.get(id);
    waiting.delete(id);
    if (error) w?.reject(new DOMException(error.message, error.name)); else w?.resolve(value);
  },
  event(type, detail) { events.dispatchEvent(new CustomEvent(type, { detail })); },
};

export const native = host ? {
  call,
  on: (type, fn) => events.addEventListener(type, (e) => fn(e.detail)),
} : null;

// Die WebView kennt kein Web Bluetooth. Wir bilden den kleinen Teil nach, den
// devices.js braucht, damit Waage und Pulsgurt nur einmal programmiert sind.
const uuid = (x) => {
  const n = x === 'heart_rate' ? 0x180d : x === 'heart_rate_measurement' ? 0x2a37 : x;
  return typeof n === 'number' ? `0000${n.toString(16).padStart(4, '0')}-0000-1000-8000-00805f9b34fb` : n;
};
const toHex = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
const fromHex = (h) => Uint8Array.from(h.match(/../g) ?? [], (x) => parseInt(x, 16));

function makeDevice({ address, name }) {
  const device = Object.assign(new EventTarget(), { name });
  const chars = new Map();
  const characteristic = (service, c) => {
    const o = Object.assign(new EventTarget(), { uuid: c.uuid, properties: { write: c.write }, value: null });
    const at = { address, service, characteristic: c.uuid };
    o.startNotifications = () => call('bleNotify', at);
    o.writeValueWithResponse = (b) => call('bleWrite', { ...at, hex: toHex(b), response: true });
    o.writeValueWithoutResponse = (b) => call('bleWrite', { ...at, hex: toHex(b), response: false });
    chars.set(c.uuid, o);
    return o;
  };
  const onValue = ({ detail: d }) => {
    const c = d.address === address && chars.get(d.characteristic);
    if (!c) return;
    c.value = new DataView(fromHex(d.hex).buffer);
    c.dispatchEvent(new Event('characteristicvaluechanged'));
  };
  const closed = () => {
    if (!device.gatt.connected) return;
    device.gatt.connected = false;
    events.removeEventListener('ble', onValue);
    events.removeEventListener('bleClosed', onClosed);
    device.dispatchEvent(new Event('gattserverdisconnected'));
  };
  const onClosed = ({ detail: d }) => { if (d.address === address) closed(); };
  device.gatt = {
    connected: false,
    async connect() {
      const { services } = await call('bleConnect', { address });
      device.gatt.connected = true;
      events.addEventListener('ble', onValue);
      events.addEventListener('bleClosed', onClosed);
      const find = (id) => {
        const s = services.find((x) => x.uuid === uuid(id));
        if (!s) throw new DOMException('Dienst nicht vorhanden', 'NotFoundError');
        const list = s.characteristics.map((c) => characteristic(s.uuid, c));
        return { getCharacteristics: async () => list, getCharacteristic: async (cid) => list.find((c) => c.uuid === uuid(cid)) };
      };
      return { getPrimaryService: async (id) => find(id) };
    },
    disconnect() { call('bleDisconnect', { address }).catch(() => {}); closed(); },
  };
  return device;
}

if (native) {
  Object.defineProperty(navigator, 'bluetooth', { configurable: true, value: {
    async requestDevice({ filters }) {
      return makeDevice(await call('bleScan', {
        names: filters.map((f) => f.namePrefix).filter(Boolean),
        services: filters.flatMap((f) => f.services ?? []).map(uuid),
      }));
    },
  } });
}
