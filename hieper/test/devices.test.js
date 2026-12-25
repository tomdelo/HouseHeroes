import test from 'node:test';
import assert from 'node:assert/strict';
import { QnProtocol, Aa55Protocol, parseHeartRate, RepCounter } from '../js/devices.js';

const ck = (a) => a.reduce((s, x) => (s + x) & 255, 0);
const pkt = (...a) => Uint8Array.from([...a, ck(a)]);
const NOW = Date.UTC(2026, 0, 1);

test('QN: Vorstellung löst genau einmal Konfiguration und Uhrzeit aus', () => {
  const p = new QnProtocol(() => NOW);
  const hello = pkt(0x12, 0x0f, 0x15, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0);
  const { send } = p.feed(hello);
  assert.deepEqual([...send[0].bytes], [0x13, 0x09, 0x15, 0x01, 0x10, 0, 0, 0, 0x42]);
  assert.equal(send[1].bytes.length, 5);
  assert.deepEqual(p.feed(hello), {});
});

test('QN klassisch: laufende und stabile Messung', () => {
  const p = new QnProtocol(() => NOW);
  p.feed(pkt(0x12, 0x0f, 0x15, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0));
  assert.deepEqual(p.feed(pkt(0x10, 0x0b, 0x15, 0x19, 0x64, 0, 0, 0, 0, 0)).reading, { kg: 65, final: false });
  assert.deepEqual(p.feed(pkt(0x10, 0x0b, 0x15, 0x19, 0x64, 1, 1, 0xf4, 1, 0xf4)).reading, { kg: 65, final: true });
});

test('QN neu (Typ FF): Status 1 ist noch nicht fertig, Status 2 wird bestätigt', () => {
  const p = new QnProtocol(() => NOW);
  p.feed(pkt(0x12, 0x0f, 0xff, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0));
  assert.equal(p.feed(pkt(0x10, 0x0c, 0xff, 1, 1, 0x02, 0x8a, 0, 0, 0, 0)).reading.final, false);
  const r = p.feed(pkt(0x10, 0x0c, 0xff, 1, 2, 0x02, 0x8a, 1, 0xf4, 1, 0xf4));
  assert.deepEqual(r.reading, { kg: 65, final: true });
  assert.equal(r.send[0].bytes[0], 0x1f);
});

test('QN: alte gespeicherte Messungen werden ignoriert', () => {
  const p = new QnProtocol(() => NOW);
  const rec = (secs) => pkt(0x23, 0x13, 0xff, 1, 1, 0, secs & 255, (secs >> 8) & 255, (secs >> 16) & 255, (secs >>> 24) & 255, 0x19, 0x64, 0, 0, 0, 0, 0, 0);
  const s = NOW / 1000 - 946684800;
  assert.deepEqual(p.feed(rec(s - 5000)), {});
  assert.equal(p.feed(rec(s)).reading.kg, 65);
});

test('QN: unplausible und zu kurze Pakete liefern nichts', () => {
  const p = new QnProtocol(() => NOW);
  assert.deepEqual(p.feed(Uint8Array.of(0x10)), {});
  assert.deepEqual(p.feed(pkt(0x10, 0x0b, 0x15, 0, 0, 1, 0, 0, 0, 0)), {});
});

test('55AA: Messung und Prüfsumme', () => {
  const p = new Aa55Protocol();
  assert.equal(p.start()[0].bytes.at(-1), 0x94);
  const f = pkt(0x55, 0xaa, 0x14, 0, 7, 0x01, 0, 0, 0x19, 0x64, 1, 0xf4);
  assert.deepEqual(p.feed(f).reading, { kg: 65, final: true });
  f[9] ^= 1;
  assert.deepEqual(p.feed(f), {});
});

test('Puls in 8 und 16 Bit', () => {
  assert.equal(parseHeartRate(Uint8Array.of(0, 120)), 120);
  assert.equal(parseHeartRate(Uint8Array.of(1, 0x2c, 1)), 300);
});

test('Bewegungszähler: 10 simulierte Kniebeugen, Ruhe zählt nicht', () => {
  const c = new RepCounter();
  for (let t = 0; t < 5000; t += 16) c.feed(0.1, 0.1, 9.81 + Math.sin(t) * 0.3, t);
  assert.equal(c.count, 0);
  for (let t = 0; t < 20000; t += 16) c.feed(0, 0, 9.81 - 4 * Math.sin((t / 2000) * 2 * Math.PI), 5000 + t);
  assert.equal(c.count, 10);
});
