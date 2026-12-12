// Game analysis core: parse a PGN, run Stockfish passes, classify moves, accuracy, explanations.
// Used by the game page (full analysis) and the stats page (quick analysis of many games).
import { Chess } from 'chess.js';
import { engine, Engine, winPct } from './engine.js';
import { explain, motifs } from './explain.js';
import { bookIndex } from './openings-db.js';
import { store } from './store.js';
import { addToDeck } from './srs.js';
import { logActivity } from './activity.js';

export const VERSION = 4;
export const PASS = {
  full: { depth: 13, multipv: 2, movetime: 1500 },
  quick: { depth: 9, multipv: 2, movetime: 200 },
  deep: { depth: 17, multipv: 3, movetime: 4000 },
  refut: { depth: 15, multipv: 1, movetime: 2500 },
  shallow: { depth: 5, multipv: 3, movetime: 300 },
};
export const opp = c => (c === 'w' ? 'b' : 'w');
export const winFor = (s, c) => (c === 'w' ? winPct(s) : 100 - winPct(s));
const DRAWS = ['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient'];
export const resultFor = (g, user) => {
  const w = g.white.username.toLowerCase() === user.toLowerCase(); const me = w ? g.white : g.black;
  return me.result === 'win' ? 'w' : DRAWS.includes(me.result) ? 'd' : 'l';
};

export async function parseGame(pgn, user) {
  const chess = new Chess();
  chess.loadPgn(pgn);
  const H = chess.getHeaders();
  const startFen = H.FEN || new Chess().fen();
  const hist = chess.history({ verbose: true });
  if (!hist.length) throw new Error('That game has no moves.');
  const comments = Object.fromEntries(chess.getComments().map(c => [c.fen, c.comment]));
  const tc = (H.TimeControl || '').split('+');
  const initial = +tc[0] || null, inc = +tc[1] || 0;
  const u = (user || '').toLowerCase();
  const userColor = (H.Black || '').toLowerCase() === u ? 'b' : 'w';
  const plies = hist.map((m, i) => {
    const clkM = /\[%clk (\d+):(\d+):(\d+(?:\.\d+)?)\]/.exec(comments[m.after] || '');
    const clock = clkM ? +clkM[1] * 3600 + +clkM[2] * 60 + +clkM[3] : null;
    return { i, san: m.san, uci: m.from + m.to + (m.promotion || ''), from: m.from, to: m.to, fenBefore: m.before, fenAfter: m.after, color: m.color, clock };
  });
  plies.forEach((p, i) => {
    const prev = i >= 2 ? plies[i - 2].clock : initial;
    p.spent = p.clock !== null && prev !== null ? Math.max(0, prev - p.clock + (i >= 2 ? inc : 0)) : null;
  });
  const book = await bookIndex();
  let inBook = true;
  plies.forEach(p => {
    const epd = p.fenAfter.split(' ').slice(0, 4).join(' ');
    if (inBook && book.has(epd)) { p.book = true; p.opening = book.get(epd); } else inBook = false;
    const b = new Chess(p.fenBefore); let pieces = 0;
    for (const row of b.board()) for (const x of row) if (x && x.type !== 'k' && x.type !== 'p') pieces++;
    p.phase = pieces <= 6 ? 'endgame' : p.i < 20 ? 'opening' : 'middlegame';
  });
  const openingTitle = [...plies].reverse().find(p => p.opening)?.opening || H.ECOUrl?.split('/').pop().replace(/-/g, ' ') || '';
  return { H, startFen, plies, fens: [startFen, ...plies.map(p => p.fenAfter)], initial, inc, userColor, openingTitle };
}

// Background engine for automatic reviews. It waits while the main engine is working, so pages stay fast.
export const bgEngine = new Engine();
const sleep = ms => new Promise(r => setTimeout(r, ms));
export async function evalPosition(fen, opts, eng = engine) {
  if (eng !== engine) while (engine.busy || engine.queue.length) await sleep(400);
  const c = new Chess(fen);
  if (c.isCheckmate()) return { lines: [{ mate: c.turn() === 'w' ? -1 : 1, mated: true, pv: [] }], terminal: 'mate' };
  if (c.isGameOver()) return { lines: [{ cp: 0, pv: [] }], terminal: 'draw' };
  const r = await eng.analyse(fen, opts);
  return { lines: r.lines.map(l => ({ cp: l.cp, mate: l.mate, pv: l.pv.slice(0, 12) })) };
}
const slim = e => e && { lines: e.lines.map(l => ({ cp: l.cp, mate: l.mate, mated: l.mated, pv: l.pv.slice(0, 10) })), terminal: e.terminal };

export function classify(plies, evals, i) {
  const p = plies[i]; const me = p.color;
  const before = evals[i], after = evals[i + 1];
  if (!before || !after) return;
  const best = before.lines[0];
  const wb = winFor(best, me);
  const wa = after.terminal === 'mate' ? 100 : winFor(after.lines[0], me);
  p.loss = Math.max(0, wb - wa);
  // Per-move accuracy from the drop in win chance. The curve is steeper than lichess's (0.04354) so the totals
  // match chess.com's numbers: tested on 12 games, average gap 3 points instead of 7 (Dec 2026).
  p.acc = Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.075 * p.loss) - 3.1669));
  const isBest = best?.pv?.[0] === p.uci;
  if (p.book) p.cls = 'book';
  else if (isBest) {
    const second = before.lines[1];
    const only = second && winFor(second, me) < wb - 15 && wb > 30;
    p.cls = only ? 'great' : 'best';
    if (only && wa >= 45) { try { if (motifs(p.fenBefore, p.uci).tags.includes('sac')) p.cls = 'brilliant'; } catch {} }
  } else if (p.loss < 2) p.cls = 'excellent';
  else if (p.loss < 6) p.cls = 'good';
  else if (p.loss < 12) p.cls = 'inaccuracy';
  else if (p.loss < 20) p.cls = 'mistake';
  else p.cls = 'blunder';
  const prev = plies[i - 1];
  if (prev && ['mistake', 'blunder'].includes(prev.cls) && p.loss >= 10 && wa < 70 && wa > 20) p.cls = 'miss';
}

export function accuracy(plies, color, phase) {
  const a = plies.filter(p => p.color === color && p.acc !== undefined && !p.book && (!phase || p.phase === phase)).map(p => p.acc);
  if (!a.length) return null;
  const mean = a.reduce((x, y) => x + y, 0) / a.length;
  const harm = a.length / a.reduce((x, y) => x + 1 / Math.max(y, 20), 0);
  return Math.round((mean + harm) / 2 * 10) / 10;
}
export const BAD = ['mistake', 'blunder', 'miss'];

// Game rating: the rating you played at in this game. Starts from your rating before the game and moves it by how
// far your accuracy was above or below what is typical at that rating. Typical accuracy = 63 + 0.007 x rating,
// fitted on 11,600 chess.com games from random players (Dec 2026). Accuracy swings about 15 points from game to
// game for the same player, so one point counts 25 rating points: a very clean game is worth about +400.
export const expectedAcc = rating => 63 + 0.007 * rating;
export function gameRating(acc, rating) {
  if (acc == null || !rating) return null;
  return Math.round(Math.max(100, Math.min(3300, rating + 25 * (acc - expectedAcc(rating)))) / 10) * 10;
}

// Runs the engine over the game. Calls onStep(k, total, phaseLabel) as it goes.
export async function runAnalysis(G, { id, quick = false, onStep = () => {}, onExplained = () => {}, alive = () => true, eng = engine }) {
  const { plies, fens, userColor, initial } = G;
  const key = 'an:' + id;
  let cached = store.get(key);
  if (cached?.v !== VERSION || cached.n !== fens.length) cached = null;
  if (cached && quick === false && !cached.full) cached = { ...cached, deep: {} };
  // Fill G.evals in place: the page holds a reference to this array (eval bar, graph, explore).
  const evals = G.evals || (G.evals = new Array(fens.length).fill(null));
  if (cached?.evals) cached.evals.forEach((e, k) => { evals[k] = e; });
  const deep = cached?.deep || {};
  G.deep = deep;
  for (let k = 0; k < fens.length; k++) {
    if (!alive()) throw new Error('cancelled');
    if (!evals[k]) evals[k] = await evalPosition(fens[k], quick ? PASS.quick : PASS.full, eng);
    if (k > 0) classify(plies, evals, k - 1);
    onStep(k, fens.length, 'eval');
  }
  if (!quick) {
    const targets = plies.filter(p => p.color === userColor && ['inaccuracy', ...BAD].includes(p.cls));
    for (const [n, p] of targets.entries()) {
      if (!alive()) throw new Error('cancelled');
      onStep(n, targets.length, 'deep');
      if (!deep[p.i]) {
        const d = await evalPosition(p.fenBefore, PASS.deep, eng), r = await evalPosition(p.fenAfter, PASS.refut, eng), sh = await evalPosition(p.fenBefore, PASS.shallow, eng);
        deep[p.i] = { d: d.lines, r: r.lines, s: sh.lines };
      }
      p.explanation = explain({
        fenBefore: p.fenBefore, fenAfter: p.fenAfter, uci: p.uci, san: p.san, color: p.color, loss: p.loss, cls: p.cls,
        deep: deep[p.i].d, refut: deep[p.i].r, shallow: deep[p.i].s, phase: p.phase,
        clockLeft: p.clock, timeSpent: p.spent, initialTime: initial,
      });
      onExplained(p);
    }
  }
  store.set(key, { v: VERSION, n: fens.length, full: !quick || !!cached?.full, evals: evals.map(slim), deep });
  lru(key);
  return G;
}

// Store a compact summary used by the games list and the stats page.
export function saveSummary(G, game) {
  const { plies, userColor, H, openingTitle, initial } = G;
  const mine = plies.filter(p => p.color === userColor);
  const count = c => mine.filter(p => p.cls === c).length;
  const tags = {};
  mine.filter(p => p.explanation).forEach(p => p.explanation.tags.forEach(t => { tags[t] = (tags[t] || 0) + (p.cls === 'inaccuracy' ? 0.5 : 1); }));
  const res = H.Result === '1/2-1/2' ? 'd' : (H.Result === '1-0') === (userColor === 'w') ? 'w' : 'l';
  const lowTime = mine.filter(p => p.clock !== null && initial && p.clock < initial * 0.1).length;
  const sum = {
    accW: accuracy(plies, 'w'), accB: accuracy(plies, 'b'), color: userColor, res, result: H.Result,
    acc: accuracy(plies, userColor),
    gr: gameRating(accuracy(plies, userColor), +(userColor === 'w' ? H.WhiteElo : H.BlackElo)),
    phase: { opening: accuracy(plies, userColor, 'opening'), middlegame: accuracy(plies, userColor, 'middlegame'), endgame: accuracy(plies, userColor, 'endgame') },
    counts: { blunder: count('blunder'), mistake: count('mistake'), inaccuracy: count('inaccuracy'), miss: count('miss'), best: count('best'), brilliant: count('brilliant'), great: count('great') },
    tags, lowTime, moves: Math.ceil(plies.length / 2),
    date: H.Date, t: game.endTime || Date.parse((H.UTCDate || H.Date || '').replace(/\./g, '-')) || Date.now(), tc: game.timeClass || '', opening: openingTitle,
    opp: userColor === 'w' ? H.Black : H.White, url: game.url, at: Date.now(), full: !!plies.find(p => p.explanation),
  };
  if (sum.full && !store.get('analysed', {})[game.id]?.full) logActivity('gm');
  store.update('analysed', {}, all => { all[game.id] = { ...(all[game.id] || {}), ...sum, reasons: all[game.id]?.reasons, full: sum.full || all[game.id]?.full }; return all; });
  // mistakes deck
  if (G.deep) for (const p of mine.filter(p => BAD.includes(p.cls) && G.deep[p.i])) {
    const top = winFor(G.deep[p.i].d[0], p.color);
    const ok = G.deep[p.i].d.filter(l => top - winFor(l, p.color) <= 5).map(l => l.pv[0]);
    addToDeck({ id: `${game.id}-${p.i}`, fen: p.fenBefore, ok, best: G.deep[p.i].d[0].pv[0], played: p.uci, url: game.url, label: `${Math.ceil((p.i + 1) / 2)}. ${p.san}`, why: p.explanation?.headline || '' });
  }
  return sum;
}

function lru(key) {
  const keys = store.update('anKeys', [], k => [key, ...k.filter(x => x !== key)]);
  for (const k of keys.slice(60)) localStorage.removeItem('ct:' + k);
  store.set('anKeys', keys.slice(0, 60));
}
