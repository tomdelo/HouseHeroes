import test from 'node:test';
import assert from 'node:assert/strict';
import { MOVES, BONES, GROUND, W, H, cycle, pose, scene, skeleton } from '../js/figure.js';
import { CHALLENGES } from '../js/challenges.js';
import { TARGET, WATCH, encode } from '../tools/export-wear.mjs';
import { readFileSync, statSync } from 'node:fs';
import { rig } from '../js/person.js';

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const times = (id, n = 80) => Array.from({ length: n }, (_, i) => (i / n) * cycle(id));

test('Jede Übung hat eine Vorführung und umgekehrt', () => {
  assert.deepEqual(Object.keys(MOVES).filter((id) => id !== 'cheer').sort(), CHALLENGES.map((c) => c.id).sort());
});

test('Arme und Beine behalten ihre Länge, Hände und Füße erreichen ihr Ziel', () => {
  for (const id of Object.keys(MOVES)) for (const t of times(id)) {
    const p = pose(id, t), k = skeleton(id, p);
    for (const [from, l, goal, a, b] of [[k.nH, k.nLeg, p.nf, BONES.thigh, BONES.shin], [k.fH, k.fLeg, p.ff, BONES.thigh, BONES.shin], [k.nS, k.nArm, p.nh, BONES.upper, BONES.fore], [k.fS, k.fArm, p.fh, BONES.upper, BONES.fore]]) {
      assert.ok(Math.abs(dist(from, l.mid) - a) < 0.1 && Math.abs(dist(l.mid, l.end) - b) < 0.1, `${id} Länge`);
      assert.ok(dist(l.end, goal) < 1.5, `${id} bei ${Math.round(t)}: Ziel ${goal.map(Math.round)} fehlt um ${dist(l.end, goal).toFixed(1)}`);
      assert.ok(l.mid[1] <= GROUND && l.end[1] <= GROUND, `${id} unter dem Boden`);
    }
  }
});

test('Kein Ellbogen und kein Knie klappt plötzlich um', () => {
  for (const id of Object.keys(MOVES)) {
    const at = times(id, 1500).map((t) => skeleton(id, pose(id, t)));
    at.forEach((k, i) => { for (const l of ['nLeg', 'fLeg', 'nArm', 'fArm']) assert.ok(dist(k[l].mid, at[(i + 1) % at.length][l].mid) < 11, `${id} ${l} bei Bild ${i}: ${dist(k[l].mid, at[(i + 1) % at.length][l].mid).toFixed(1)}`); });
  }
});

test('Bewegung läuft ohne Sprung in die nächste Runde', () => {
  for (const id of Object.keys(MOVES)) {
    const a = pose(id, cycle(id) - 1), b = pose(id, 0);
    for (const k of ['hip', 'nf', 'ff', 'nh', 'fh']) assert.ok(dist(a[k], b[k]) < 1.5, `${id} ${k}`);
  }
});

test('Haltung stimmt: Kniebeuge, Wandsitz, Unterarmstütz', () => {
  const key = (id) => { const f = MOVES[id].frames[1]; return skeleton(id, f); };
  const s = key('squat');
  assert.ok(Math.abs(s.nLeg.mid[1] - s.nH[1]) < 6, 'Oberschenkel waagerecht');
  assert.ok(s.nLeg.mid[0] - s.nLeg.end[0] < 15, 'Knie nicht über den Zehen');
  const w = key('wall');
  const d = skeleton('deadbug', MOVES.deadbug.frames[0]), b = skeleton('birddog', MOVES.birddog.frames[0]);
  assert.ok(Math.abs(d.nLeg.mid[0] - d.nH[0]) < 8 && Math.abs(d.nLeg.mid[1] - d.nLeg.end[1]) < 8, 'Käfer: Beine im rechten Winkel');
  assert.ok(Math.abs(b.nLeg.mid[0] - b.nH[0]) < 8 && b.nLeg.mid[1] > 188, 'Vierfüßler: Knie unter der Hüfte am Boden');
  assert.ok(Math.abs(w.nLeg.mid[1] - w.nH[1]) < 4 && Math.abs(w.nLeg.mid[0] - w.nLeg.end[0]) < 4, 'rechter Winkel');
  const p = skeleton('plank', MOVES.plank.frames[0]);
  assert.ok(Math.abs(p.nArm.mid[0] - p.nS[0]) < 4, 'Ellbogen unter der Schulter');
});

test('Atmen: genau 4 Sekunden ein und 6 aus', () => {
  assert.match(scene('breath', 1000).cap, /Mund aus, 6/);
  assert.match(scene('breath', 6500).cap, /Nase ein, 4/);
  assert.equal(cycle('breath'), 10000);
});

test('Uhr: Vorführungen sind auf dem Stand von figure.js', () => {
  for (const id of WATCH) assert.ok(statSync(new URL(`${id}.webp`, TARGET)).size > 20000, id);
  for (const id of WATCH) assert.equal(readFileSync(new URL(`${id}.txt`, TARGET), 'utf8'), encode(id), `${id}: bitte "node tools/export-wear.mjs" ausführen`);
});

test('Räumliche Haltung: gültige Zahlen, Hände vor dem Körper statt darin', () => {
  const flat = (o) => (typeof o === 'object' ? Object.values(o).flatMap(flat) : [Number(o)]);
  for (const id of Object.keys(MOVES)) for (const t of times(id, 20)) assert.ok(flat(rig(id, t)).every(Number.isFinite), id);
  for (const id of ['press', 'breath']) for (const l of Object.values(rig(id, 6500).limbs)) assert.ok(l.hand[2] > 9, id);
});

test('Formen enthalten nur gültige Zahlen', () => {
  for (const id of Object.keys(MOVES)) for (const t of times(id, 20)) for (const s of scene(id, t).shapes) assert.ok(s.slice(2).every(Number.isFinite), id);
  assert.ok(W && H);
});
