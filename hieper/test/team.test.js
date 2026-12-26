import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/core.js';
import * as S from '../js/streak.js';
import * as T from '../js/team.js';
import * as Server from '../../netlify/lib/team.mjs';

const NOW = new Date(2026, 11, 23, 12).getTime();
const make = (events = [], o = {}) => ({ ...C.newState(), events, team: { token: 't', code: 'ABCDEFGH', joined: NOW - 2 * C.DAY, data: null }, ...o });

test('App und Server rechnen mit denselben Zahlen', () => { assert.equal(T.DAMAGE, Server.DAMAGE); assert.equal(T.DAILY, Server.DAILY); assert.equal(T.WIN_POINTS, C.POINTS.boss); });

test('Ein Treffer je Runde. Hieper und Training sehen gleich aus, Zigaretten gehen nie mit', () => {
  const s = make([{ id: 'a', t: NOW - 5, type: 'craving', won: true, rounds: 2, trigger: 'Stress', before: 5 }, { id: 'b', t: NOW, type: 'train', rounds: 1 }, { id: 'c', t: NOW, type: 'smoke' }, { id: 'd', t: NOW, type: 'weight', kg: 60 }, { id: 'alt', t: NOW - 3 * C.DAY, type: 'train', rounds: 1 }]);
  assert.deepEqual(T.hits(s, NOW), [{ id: 'a-0', t: NOW - 5 }, { id: 'a-1', t: NOW - 5 }, { id: 'b-0', t: NOW }]);
  assert.equal(T.hitsLeft(s, NOW), 3);
});

test('Sieg gibt einmal Punkte und einen Gutschein', () => {
  const s = make(), d = { wins: [{ week: '2026-12-21', prize: 'Kino' }] };
  assert.equal(T.takeWins(s, d, NOW, C.newId).length, 1); assert.equal(T.takeWins(s, d, NOW, C.newId).length, 0);
  assert.deepEqual(s.events.map((e) => e.type), ['boss', 'redeem']);
  s.settings.quitAt = NOW; assert.equal(C.points(s, NOW).earned, 50); assert.equal(C.points(s, NOW).balance, 50);
  s.events.push({ ...s.events[0], id: 'doppelt' }); assert.equal(C.points(s, NOW).earned, 50);
});

test('Mitspieler: ohne Rauchstopp gültig, keine Punkte für rauchfreie Tage', () => {
  const s = make([{ id: 'b', t: NOW, type: 'train', rounds: 1, points: 5 }]); Object.assign(s.settings, { role: 'support', onboarded: true });
  const n = C.normalize(JSON.parse(JSON.stringify(s)));
  assert.equal(n.settings.onboarded, true); assert.equal(n.team.code, 'ABCDEFGH'); assert.equal(C.points(n, NOW).earned, 5); assert.equal(S.streak(n, NOW).n, 1);
  assert.equal(C.normalize({ ...s, team: { token: 5 } }).team, null); assert.equal(C.normalize({ ...s, team: undefined }).team, null);
});

test('Einladung und Boss', () => {
  assert.equal(T.codeFrom(new URL(T.inviteLink('ABCDEFGH')).hash), 'ABCDEFGH'); assert.equal(T.codeFrom('#team=<script>'), '');
  const b = T.boss('2026-12-21'); assert.ok(b.name && Number.isFinite(b.hue)); assert.notEqual(b.name, T.boss('2026-12-28').name);
});
