// Einzige Schnittstelle nach außen: POST /api/team mit { op, ... }. Regeln in ../lib/team.mjs.
import { getStore } from '@netlify/blobs';
import { Fail, handle } from '../lib/team.mjs';

// Die Android-App läuft unter einer eigenen Adresse, deshalb CORS. Es gibt keine Cookies, der Zugang ist der Schlüssel im Aufruf.
const HEAD = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400', 'cache-control': 'no-store' };
const REGION = 'eu-central-1'; // Frankfurt. Muss bei jedem Zugriff gleich sein, sonst wirkt der Speicher leer.

function open() {
  const s = getStore({ name: 'teams', region: REGION, consistency: 'strong' });
  return {
    get: (k) => s.get(k, { type: 'json' }),
    set: (k, v, once = false) => s.setJSON(k, v, once ? { onlyIfNew: true } : {}),
    delete: (k) => s.delete(k),
    list: async (prefix) => (await s.list({ prefix })).blobs.map((b) => b.key),
  };
}

export default async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: HEAD });
  try {
    const text = await req.text();
    if (text.length > 30000) throw new Fail(413, 'size');
    let body;
    try { body = JSON.parse(text); } catch { throw new Fail(400, 'json'); }
    return Response.json(await handle(open(), body), { headers: HEAD });
  } catch (e) {
    if (!(e instanceof Fail)) console.error(e);
    return Response.json({ error: e instanceof Fail ? e.message : 'server' }, { status: e.status ?? 500, headers: HEAD });
  }
};

export const config = { path: '/api/team', method: ['POST', 'OPTIONS'], rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
