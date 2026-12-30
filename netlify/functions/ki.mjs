// Coach, Sprüche und Rückblick: POST /api/ki mit { op, code, ... }. Regeln in ../lib/ki.mjs.
//
// Einstellungen bei Netlify: HIEPER_OPENAI_KEY (Schlüssel), HIEPER_KI_CODE (Zugangscode für die App),
// freiwillig HIEPER_OPENAI_MODEL. Mit Absicht nicht OPENAI_API_KEY: den füllt Netlify sonst selbst
// und rechnet über das eigene Guthaben ab.
import { open, serve } from '../lib/http.mjs';
import { handle } from '../lib/ki.mjs';

export default serve((body) => handle({
  env: { key: process.env.HIEPER_OPENAI_KEY, code: process.env.HIEPER_KI_CODE, model: process.env.HIEPER_OPENAI_MODEL }, store: open('ki'),
}, body));

export const config = { path: '/api/ki', method: ['POST', 'OPTIONS'], rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
