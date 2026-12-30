// Wolkenpuzzle, nur die Regeln. Ohne DOM. Gezeichnet wird in play.js.
export const COLS = 9, ROWS = 15, GUST = 4;

// Teile aus drei und vier Rauchsteinen. n ist das Kästchen, in dem sich das Teil dreht.
export const PIECES = [
  { n: 3, cells: [[0, 1], [1, 1], [2, 1]] },
  { n: 2, cells: [[0, 0], [0, 1], [1, 1]] },
  { n: 4, cells: [[0, 1], [1, 1], [2, 1], [3, 1]] },
  { n: 2, cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
  { n: 3, cells: [[1, 0], [0, 1], [1, 1], [2, 1]] },
  { n: 3, cells: [[0, 0], [0, 1], [1, 1], [2, 1]] },
  { n: 3, cells: [[2, 0], [0, 1], [1, 1], [2, 1]] },
  { n: 3, cells: [[1, 0], [2, 0], [0, 1], [1, 1]] },
  { n: 3, cells: [[0, 0], [1, 0], [1, 1], [2, 1]] },
];
const SIDES = [[0, -1, 1], [1, 0, 2], [0, 1, 4], [-1, 0, 8]];
/** Verbindungen eines Steins zu Nachbarn im selben Teil: 1 oben, 2 rechts, 4 unten, 8 links. */
export const links = (cells) => cells.map(([x, y]) => SIDES.reduce((m, [dx, dy, bit]) => m | (cells.some(([a, b]) => a === x + dx && b === y + dy) ? bit : 0), 0));

export const need = (level) => Math.min(12, 4 + level);
export const pace = (level) => Math.max(0.12, 0.9 * 0.85 ** (level - 1)); // Sekunden je Reihe
const POINTS = [0, 100, 250, 450, 700];

export function create(level = 1, random = Math.random) {
  const g = { grid: Array.from({ length: ROWS }, () => Array(COLS).fill(null)), level, rows: 0, left: need(level), score: 0, gust: 0, over: false, bag: [], wait: 0, rest: 0, random };
  g.next = draw(g); spawn(g);
  return g;
}
function draw(g) { // jedes Teil kommt gleich oft
  if (!g.bag.length) g.bag = PIECES.map((_, i) => i).map((i) => [g.random(), i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i);
  return g.bag.pop();
}
function spawn(g) {
  const k = g.next, p = PIECES[k];
  g.next = draw(g);
  g.piece = { k, n: p.n, cells: p.cells, x: Math.floor((COLS - p.n) / 2), y: 0 };
  g.wait = 0; g.rest = 0;
  if (!free(g, g.piece.cells, g.piece.x, 0)) g.over = true;
}
const free = (g, cells, x, y) => cells.every(([a, b]) => x + a >= 0 && x + a < COLS && y + b < ROWS && (y + b < 0 || !g.grid[y + b][x + a]));

export function move(g, dx) {
  const p = g.piece;
  if (g.over || !free(g, p.cells, p.x + dx, p.y)) return false;
  p.x += dx; g.rest = 0;
  return true;
}
export function turn(g) {
  const p = g.piece, cells = p.cells.map(([x, y]) => [p.n - 1 - y, x]);
  if (g.over) return false;
  for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, -1], [2, 0], [-2, 0]]) {
    if (free(g, cells, p.x + dx, p.y + dy)) { p.cells = cells; p.x += dx; p.y += dy; g.rest = 0; return true; }
  }
  return false;
}
/** Wo das Teil landen würde. */
export function landing(g) { let y = g.piece.y; while (free(g, g.piece.cells, g.piece.x, y + 1)) y++; return y; }

/** Eine Reihe tiefer. Liefert false, wenn das Teil aufliegt. */
export function sink(g) {
  if (g.over || !free(g, g.piece.cells, g.piece.x, g.piece.y + 1)) return false;
  g.piece.y++; g.wait = 0; g.rest = 0;
  return true;
}
export function drop(g) { if (g.over) return null; const from = g.piece.y; g.piece.y = landing(g); g.score += g.piece.y - from; return lock(g); }

/** Zeit vergeht. Liefert das Ereignis beim Festsetzen, sonst null. */
export function tick(g, dt) {
  if (g.over) return null;
  if (free(g, g.piece.cells, g.piece.x, g.piece.y + 1)) {
    g.wait += dt;
    if (g.wait >= pace(g.level)) { const w = g.wait - pace(g.level); sink(g); g.wait = Math.min(w, pace(g.level)); }
    return null;
  }
  g.rest += dt;
  return g.rest >= 0.5 ? lock(g) : null;
}
function lock(g) {
  const p = g.piece, m = links(p.cells), at = p.cells.map(([a, b]) => [p.x + a, p.y + b]);
  at.forEach(([x, y], i) => { if (y >= 0) g.grid[y][x] = { k: p.k, m: m[i] }; });
  const full = g.grid.flatMap((r, y) => (r.every(Boolean) ? [y] : []));
  const e = { at, k: p.k, gone: remove(g, full), full, points: POINTS[full.length] * g.level, up: false };
  g.score += e.points; g.rows += full.length; g.left -= full.length; g.gust = Math.min(GUST, g.gust + full.length);
  if (g.left <= 0) { g.level++; g.left = need(g.level); e.up = true; }
  spawn(g);
  return e;
}
/** Nimmt Reihen heraus und lässt die oberen nachrutschen. Liefert die entfernten Steine. */
function remove(g, rows) {
  const gone = rows.flatMap((y) => g.grid[y].flatMap((c, x) => (c ? [{ x, y, k: c.k }] : [])));
  for (const y of rows) {
    g.grid[y - 1]?.forEach((c) => { if (c) c.m &= ~4; });
    g.grid[y + 1]?.forEach((c) => { if (c) c.m &= ~1; });
  }
  g.grid = [...rows.map(() => Array(COLS).fill(null)), ...g.grid.filter((_, y) => !rows.includes(y))];
  return gone;
}
/** Pusten: Ist die Lunge voll, fliegen die zwei untersten Reihen weg. */
export function blow(g) {
  if (g.over || g.gust < GUST) return null;
  g.gust = 0;
  const full = [ROWS - 2, ROWS - 1], gone = remove(g, full);
  while (!free(g, g.piece.cells, g.piece.x, g.piece.y) && g.piece.y > -4) g.piece.y--;
  return { gone, full, at: [], points: 0, up: false, blow: true };
}
