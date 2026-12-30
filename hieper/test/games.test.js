import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../js/puzzle.js';
import * as F from '../js/flight.js';
import * as G from '../js/games.js';
import * as C from '../js/core.js';

const dice = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;

test('Puzzle: Teile bleiben im Feld und drehen sich am Rand', () => {
  const g = P.create(1, dice(7));
  for (let i = 0; i < 20; i++) P.move(g, -1);
  assert.ok(Math.min(...g.piece.cells.map(([x]) => x + g.piece.x)) === 0);
  for (let i = 0; i < 4; i++) P.turn(g);
  assert.ok(g.piece.cells.every(([x]) => x + g.piece.x >= 0 && x + g.piece.x < P.COLS));
});

test('Puzzle: volle Reihe verschwindet, Oberes rutscht nach, Verbindungen werden gekappt', () => {
  const g = P.create(1, dice(3)); g.left = 1;
  g.grid[14] = Array.from({ length: 9 }, (_, x) => (x < 3 ? null : { k: 1, m: 1 })); g.grid[13][8] = { k: 1, m: 4 };
  g.piece = { k: 0, n: 3, cells: P.PIECES[0].cells, x: 0, y: 0 };
  const e = P.drop(g);
  assert.deepEqual([e.full, e.gone.length, e.points, e.up, g.level, g.gust], [[14], 9, 100, true, 2, 1]);
  assert.deepEqual(g.grid[14][8], { k: 1, m: 0 }); assert.equal(g.grid[14].filter(Boolean).length, 1);
});

test('Puzzle: Pusten geht nur mit voller Lunge und räumt zwei Reihen', () => {
  const g = P.create(1, dice(3)); g.grid[14][0] = { k: 1, m: 0 }; g.grid[12][0] = { k: 2, m: 0 };
  assert.equal(P.blow(g), null); g.gust = P.GUST;
  assert.equal(P.blow(g).gone.length, 1); assert.equal(g.grid[14][0].k, 2); assert.equal(g.gust, 0);
});

test('Puzzle: ohne Steuern ist irgendwann Schluss, das Tempo steigt bis zu einer Grenze', () => {
  const g = P.create(1, dice(5)); let n = 0;
  while (!g.over && n++ < 1e5) P.tick(g, 0.05);
  assert.ok(g.over); assert.ok(P.pace(1) > P.pace(4)); assert.equal(P.pace(40), 0.12);
});

/** Ein einfacher Spieler: tippt, sobald er unter die Mitte der nächsten Lücke sinkt. */
function fly(g, seconds, delay = 0) {
  let hits = 0, wait = 0;
  F.flap(g);
  for (let t = 0; t < seconds && !g.over; t += 1 / 120) {
    const w = g.walls.find((o) => o.x + F.W > g.x + F.X - F.R), aim = w ? (w.top + w.bottom) / 2 + 34 : 300;
    wait -= 1 / 120;
    if (g.y > aim && g.v > (g.y > aim + 60 ? -190 : 0) && wait <= 0) { F.flap(g); wait = delay; }
    hits += F.tick(g, 1 / 120).filter((e) => e === 'hit').length;
  }
  return hits;
}
test('Fliegen: jedes Level ist zu schaffen', () => {
  for (const level of [1, 4, 8, 14]) for (let s = 1; s <= 6; s++) { const g = F.create(level, dice(s * 991)); const h = fly(g, 60); assert.ok(h <= 1, `Level ${level}, Runde ${s}: ${h} Treffer`); assert.ok(g.level > level); }
});
test('Fliegen: ein Treffer kostet genau ein Herz, nach dreien ist Schluss', () => {
  const g = F.create(1, dice(9)); F.flap(g); let hits = 0, t = 0;
  while (!g.over && t < 60) { hits += F.tick(g, 1 / 60).filter((e) => e === 'hit').length; t += 1 / 60; }
  assert.equal(hits, 3); assert.ok(g.over && t > 3.5, `${t}`);
});
test('Fliegen: vor dem ersten Tippen passiert nichts', () => {
  const g = F.create(1, dice(9)); for (let i = 0; i < 600; i++) F.tick(g, 1 / 60);
  assert.deepEqual([g.x, g.hearts, g.over], [0, 3, false]);
});

test('Spielrunden bringen Punkte, aber nur vier am Tag und jede nur einmal', () => {
  const s = C.newState(), now = new Date(2026, 11, 30, 15).getTime(); s.settings.quitAt = now;
  const runs = Array.from({ length: 6 }, (_, i) => ({ id: `r${i}`, t: now - 1000 + i, game: 'flight' })), text = JSON.stringify(runs);
  assert.equal(G.left(s.events, now, text), 0);
  assert.equal(G.collect(s, text, now), 20); assert.equal(G.collect(s, text, now), 0);
  assert.equal(C.points(s, now).earned, 20); assert.equal(G.left(s.events, now + 864e5), 4);
  assert.equal(C.normalize(JSON.parse(JSON.stringify(s))).events.length, 4);
  assert.equal(G.collect(s, 'kaputt', now), 0); assert.equal(G.collect(s, '[{"id":3},null]', now), 0);
});
test('Ein Hieper wartet auf das Spiel und geht danach weiter', () => {
  const f = { step: 'ready', c: { id: 'squat' }, used: ['squat'], now: 4 };
  assert.equal(G.unpack(G.pack(f, 1000), 2000, true).step, 'after'); assert.equal(G.unpack(G.pack(f, 1000), 2000, false).step, 'ready');
  assert.equal(G.unpack(G.pack(f, 0), 3 * 36e5, true), null); assert.equal(G.unpack('x', 0, true), null);
});
