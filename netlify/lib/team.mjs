// Regeln für das Team und den Wochenboss. Kennt nur einen Speicher (get, set, delete, list), kein Netlify.
//
// Jedes Mitglied hat einen eigenen Eintrag und nur es selbst schreibt hinein. Stand und Schaden werden
// beim Lesen ausgerechnet, deshalb können sich zwei Handys nie gegenseitig etwas überschreiben.
//   CODE/m/ID     { name, hash, joined, hits: { id: zeit } }
//   CODE/w/WOCHE  { t, prize }   besiegter Boss
//   CODE/prize    { text }
import { createHash, randomBytes, randomInt } from 'node:crypto';

export const DAMAGE = 10, DAILY = 6, MAX_MEMBERS = 4;
const DAY = 86400000, LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

export class Fail extends Error { constructor(status, code) { super(code); this.status = status; } }

const berlin = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' });
export const dayOf = (t) => berlin.format(t); // 2026-12-26
const shift = (day, n) => new Date(Date.parse(`${day}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10);
const weekday = (day) => (new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7; // Montag = 0
export const weekOf = (t) => { const d = dayOf(t); return shift(d, -weekday(d)); };

/** Lebenspunkte: wächst mit dem Team und mit jedem Sieg ein Stück. */
export const bossHp = (members, wins) => members * (150 + 30 * Math.min(wins, 5));

/** Schaden eines Mitglieds in einer Woche. Pro Tag zählen nur die ersten Treffer, Pausen gehören dazu. */
export function damageOf(hits, week) {
  const days = {};
  for (const t of Object.values(hits)) if (weekOf(t) === week) days[dayOf(t)] = (days[dayOf(t)] ?? 0) + 1;
  return Object.values(days).reduce((s, n) => s + Math.min(n, DAILY) * DAMAGE, 0);
}

const sha = (x) => createHash('sha256').update(x).digest('hex');
const clean = (x, max) => String(x ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
const codeOf = (x) => { const c = String(x ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!/^[2-9A-HJKMNP-Z]{8}$/.test(c)) throw new Fail(404, 'code'); return c; };
const nameOf = (x) => { const n = clean(x, 20); if (!n) throw new Fail(400, 'name'); return n; };

async function members(store, code) {
  const keys = await store.list(`${code}/m/`);
  const all = await Promise.all(keys.map(async (key) => ({ key, ...(await store.get(key)) })));
  return all.filter((m) => m.hash).sort((a, b) => a.joined - b.joined);
}

async function enter(store, code, key, m) {
  const secret = randomBytes(18).toString('base64url');
  await store.set(key, { ...m, hash: sha(secret) });
  return { token: `${code}.${key.split('/')[2]}.${secret}`, ...(await view(store, code, key, m.now)) };
}

async function login(store, token) {
  const [code, id, secret] = String(token ?? '').split('.');
  if (!/^[2-9A-HJKMNP-Z]{8}$/.test(code) || !/^[0-9a-f]{12}$/.test(id ?? '') || !secret) throw new Fail(403, 'token');
  const key = `${code}/m/${id}`, me = await store.get(key);
  if (!me || me.hash !== sha(secret)) throw new Fail(403, 'token');
  return { code, key, me };
}

async function view(store, code, key, now) {
  const team = await members(store, code), week = weekOf(now), last = shift(week, -7);
  const won = new Set((await store.list(`${code}/w/`)).map((k) => k.split('/')[2]));
  const prize = (await store.get(`${code}/prize`))?.text ?? '';
  const winsBefore = (w) => [...won].filter((x) => x < w).length;
  const sum = (w) => team.reduce((s, m) => s + damageOf(m.hits, w), 0);
  // Auch die Vorwoche prüfen: Treffer vom Sonntagabend kommen manchmal erst am Montag an
  for (const w of [last, week]) {
    if (won.has(w) || !team.length || sum(w) < bossHp(team.length, winsBefore(w))) continue;
    await store.set(`${code}/w/${w}`, { t: now, prize }, true);
    won.add(w);
  }
  const me = team.find((m) => m.key === key);
  const recent = await Promise.all([...won].sort().slice(-4).map(async (w) => ({ week: w, ...(await store.get(`${code}/w/${w}`)) })));
  return {
    code, week, now, daysLeft: 7 - weekday(dayOf(now)), hp: bossHp(team.length, winsBefore(week)), damage: sum(week), won: won.has(week), prize, total: won.size,
    members: team.map((m) => ({ name: m.name, me: m === me, damage: damageOf(m.hits, week) })),
    today: Object.values(me.hits).filter((t) => dayOf(t) === dayOf(now)).length,
    wins: recent.filter((w) => w.t >= me.joined).map(({ week: w, prize: p }) => ({ week: w, prize: p ?? '' })),
  };
}

const OPS = {
  async create(store, { name }, now) {
    const n = nameOf(name), code = Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
    return enter(store, code, `${code}/m/${randomBytes(6).toString('hex')}`, { name: n, joined: now, hits: {}, now });
  },
  async join(store, { code: raw, name }, now) {
    const code = codeOf(raw), n = nameOf(name), team = await members(store, code);
    if (!team.length) throw new Fail(404, 'code');
    // Gleicher Name: dieselbe Person mit neuem Handy oder neu installierter App, ihre Treffer bleiben
    const same = team.find((m) => m.name.toLowerCase() === n.toLowerCase());
    if (!same && team.length >= MAX_MEMBERS) throw new Fail(409, 'full');
    return enter(store, code, same?.key ?? `${code}/m/${randomBytes(6).toString('hex')}`, { name: n, joined: same?.joined ?? now, hits: same?.hits ?? {}, now });
  },
  async sync(store, { token, hits = [] }, now) {
    const { code, key, me } = await login(store, token), old = Object.keys(me.hits).length, next = {};
    for (const [id, t] of Object.entries(me.hits)) if (now - t < 21 * DAY) next[id] = t;
    for (const h of Array.isArray(hits) ? hits.slice(0, 200) : []) {
      if (typeof h?.id !== 'string' || !/^[\w-]{1,60}$/.test(h.id) || !Number.isFinite(h.t)) continue;
      if (Object.hasOwn(next, h.id) || h.t < me.joined - DAY || h.t < now - 8 * DAY || h.t > now + 300000 || Object.keys(next).length >= 400) continue;
      next[h.id] = Math.min(h.t, now);
    }
    if (Object.keys(next).length !== old) await store.set(key, { ...me, hits: next });
    return view(store, code, key, now);
  },
  async prize(store, { token, text }, now) {
    const { code, key } = await login(store, token);
    await store.set(`${code}/prize`, { text: clean(text, 60) });
    return view(store, code, key, now);
  },
  async leave(store, { token }) {
    const { code, key } = await login(store, token);
    await store.delete(key);
    if (!(await members(store, code)).length) for (const k of await store.list(`${code}/`)) await store.delete(k);
    return { left: true };
  },
};

export async function handle(store, body, now = Date.now()) {
  if (!body || typeof body !== 'object' || !Object.hasOwn(OPS, body.op)) throw new Fail(400, 'op');
  return OPS[body.op](store, body, now);
}
