// Zusammen spielen: POST /api/team mit { op, ... }. Regeln in ../lib/team.mjs.
import { open, serve } from '../lib/http.mjs';
import { handle } from '../lib/team.mjs';

export default serve((body) => handle(open('teams'), body));

export const config = { path: '/api/team', method: ['POST', 'OPTIONS'], rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
