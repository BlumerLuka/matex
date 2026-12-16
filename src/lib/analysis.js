// Game analysis core: parse a PGN, run Stockfish passes, classify moves, accuracy, explanations.
// Used by the game page (full analysis) and the stats page (quick analysis of many games).
import { Chess } from 'chess.js';
import { engine, Engine, winPct } from './engine.js';
import { explain, sacrifice } from './explain.js';
import { bookIndex } from './openings-db.js';
import { store } from './store.js';
import { addToDeck } from './srs.js';
import { logActivity } from './activity.js';

export const VERSION = 4;
export const PASS = {
  // chess.com reviews at about depth 18 to 20. Shallower searches miss the deeper reasons a move is bad.
  full: { depth: 18, multipv: 2, movetime: 2500 },
  quick: { depth: 9, multipv: 2, movetime: 200 },
  deep: { depth: 20, multipv: 3, movetime: 4000 },
  refut: { depth: 18, multipv: 1, movetime: 2500 },
  shallow: { depth: 5, multipv: 3, movetime: 300 },
};
export const opp = c => (c === 'w' ? 'b' : 'w');
export const winFor = (s, c) => (c === 'w' ? winPct(s) : 100 - winPct(s));
// chess.com labels moves by "expected points" lost: 0-2 excellent, 2-5 good, 5-10 inaccuracy, 10-20 mistake, 20+
// blunder. Expected points follow the same S-curve as the win chance, but steeper, and steeper for stronger
// players (a 1600 converts an extra pawn more often than the plain win-chance curve says).
export const epSlope = elo => 0.003 + 0.00000125 * Math.max(600, Math.min(2800, +elo || 1500));
export function expPts(s, c, elo) {
  if (!s) return 50;
  let w;
  if (s.mate !== undefined && s.mate !== null) w = s.mate > 0 ? 100 : s.mate < 0 ? 0 : 50;
  else w = 100 / (1 + Math.exp(-epSlope(elo) * Math.max(-1500, Math.min(1500, s.cp))));
  return c === 'w' ? w : 100 - w;
}
export const EP = { excellent: 2, good: 5, inaccuracy: 10, mistake: 20 };
const DRAWS = ['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient'];
export const resultFor = (g, user) => {
  const w = g.white.username.toLowerCase() === user.toLowerCase(); const me = w ? g.white : g.black;
  return me.result === 'win' ? 'w' : DRAWS.includes(me.result) ? 'd' : 'l';
};

// "[%clk 0:09:58.4]" in a move comment -> seconds left (598.4), or null.
export function parseClock(comment) {
  const m = /\[%clk (\d+):(\d+):(\d+(?:\.\d+)?)\]/.exec(comment || '');
  return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : null;
}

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
    const clock = parseClock(comments[m.after]);
    return { i, san: m.san, uci: m.from + m.to + (m.promotion || ''), from: m.from, to: m.to, fenBefore: m.before, fenAfter: m.after, color: m.color, clock, elo: +(m.color === 'w' ? H.WhiteElo : H.BlackElo) || null };
  });
  plies.forEach((p, i) => {
    // The clock after a move already includes the increment, so add it back to get the thinking time.
    const prev = i >= 2 ? plies[i - 2].clock : initial;
    p.spent = p.clock !== null && prev !== null ? Math.max(0, prev - p.clock + inc) : null;
  });
  const book = await bookIndex();
  // Like chess.com: a known opening position counts as book even if an earlier move left the book.
  let misses = 0;
  plies.forEach(p => {
    const epd = p.fenAfter.split(' ').slice(0, 4).join(' ');
    if (misses < 3 && p.i < 30 && book.has(epd)) { p.book = true; p.opening = book.get(epd); } else misses++;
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
  // Labels use chess.com's expected points (p.ep); accuracy above keeps the win-chance loss it was tuned on.
  const eb = expPts(best, me, p.elo), ea = after.terminal === 'mate' ? 100 : expPts(after.lines[0], me, p.elo);
  p.ep = Math.max(0, eb - ea);
  p.sac = null; p.only = null;
  if (p.book) p.cls = 'book';
  else if (isBest || p.ep < 0.3) {
    // Great: the only move that keeps the result. Not for taking back, or for grabbing something that was free.
    const second = before.lines[1];
    const drop = second?.pv?.[0] ? eb - expPts(second, me, p.elo) : 0;
    const only = isBest && drop >= 8 && eb > 25 && !obviousRecapture(plies, i) && !freeCapture(p);
    p.cls = only ? 'great' : 'best';
    if (only) p.only = { uci: second.pv[0], drop: Math.round(winFor(best, me) - winFor(second, me)) };
  } else if (p.ep < EP.excellent) p.cls = 'excellent';
  else if (p.ep < EP.good) p.cls = 'good';
  else if (p.ep < EP.inaccuracy) p.cls = 'inaccuracy';
  else if (p.ep < EP.mistake) p.cls = 'mistake';
  else p.cls = 'blunder';
  // Brilliant: a real sacrifice (material can be taken) that is the best or nearly best move and keeps the game
  // going your way. Not given when you were already completely winning or when the move mates at once.
  if (isBrilliant(p, wb, wa)) { try { const s = sacrifice(p.fenBefore, p.uci); if (s) { p.cls = 'brilliant'; p.sac = s; } } catch {} }
  // Miss: you were winning, or your opponent had just given you a chance, and this move lets it go. You are not
  // lost afterwards (then it is a blunder), you just no longer have the advantage.
  const prev = plies[i - 1];
  const chance = (prev && ['mistake', 'blunder', 'miss'].includes(prev.cls)) || eb >= 75;
  if (!p.book && chance && p.ep >= EP.good * 2 && ea >= 25 && ea <= 60) p.cls = 'miss';
}
// Taking something that was simply free (undefended, or worth more than the piece taking it).
function freeCapture(p) {
  try {
    const c = new Chess(p.fenBefore); const victim = c.get(p.to); const mover = c.get(p.from);
    if (!victim || !mover) return false;
    const VALS = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
    return !c.attackers(p.to, victim.color).length || VALS[victim.type] > VALS[mover.type];
  } catch { return false; }
}
// Pure rule, kept separate so it can be tested: near-best, not book, the position holds after the move.
export const isBrilliant = (p, wb, wa) => !p.book && (p.cls === 'best' || p.cls === 'great' || (p.cls === 'excellent' && p.loss < 1.5)) && wa >= 30 && wb <= 97;
// Taking back on the square where the opponent just captured is the only move, but it is not "great".
function obviousRecapture(plies, i) {
  const p = plies[i], prev = plies[i - 1];
  if (!prev || prev.to !== p.to) return false;
  try { return !!new Chess(prev.fenBefore).get(prev.to) && !!new Chess(p.fenBefore).get(p.to); } catch { return false; }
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
    // The worst 16 moves (blunders before inaccuracies), in move order. lt: played with under 20% of the starting time left (36 seconds in a 3 minute game).
    bad: mine.filter(p => !p.book && ['inaccuracy', ...BAD].includes(p.cls)).sort((a, b) => (a.cls === 'inaccuracy') - (b.cls === 'inaccuracy') || a.i - b.i).slice(0, 16).sort((a, b) => a.i - b.i)
      .map(p => ({ i: p.i, san: p.san, cls: p.cls, hz: p.explanation?.horizon || null, tag: p.explanation?.tags?.[0] || null, h: p.explanation?.headline || '', lt: !!(initial && p.clock != null && p.clock < initial * 0.2) })),
    opp: userColor === 'w' ? H.Black : H.White, oppR: +(userColor === 'w' ? H.BlackElo : H.WhiteElo) || null, url: game.url, at: Date.now(), full: !!plies.find(p => p.explanation),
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

// Clock usage for one game. Needs [%clk] comments (chess.com live games have them). Returns null without clock data.
export function clockStats(G) {
  const { plies, userColor, initial } = G;
  if (!initial || !plies.some(p => p.clock != null)) return null;
  const moveNo = p => Math.ceil((p.i + 1) / 2);
  const low = initial * 0.1;
  const mine = plies.filter(p => p.color === userColor && p.spent != null);
  const total = mine.reduce((a, p) => a + p.spent, 0);
  const longest = mine.filter(p => p.spent >= 1).sort((a, b) => b.spent - a.spent).slice(0, 3);
  const trouble = c => plies.filter(p => p.color === c && p.clock != null && p.clock < low);
  const tMe = trouble(userColor), tOpp = trouble(userColor === 'w' ? 'b' : 'w');
  // The stretch of 6 of your moves where most of your time went.
  let win = null; const W = Math.min(6, mine.length);
  if (W >= 3 && total > 0) for (let k = 0; k + W <= mine.length; k++) {
    const sum = mine.slice(k, k + W).reduce((a, p) => a + p.spent, 0);
    if (!win || sum > win.sum) win = { sum, from: moveNo(mine[k]), to: moveNo(mine[k + W - 1]), share: sum / total };
  }
  return {
    total, avg: mine.length ? total / mine.length : null, longest, low,
    maxSpent: Math.max(1, ...plies.map(p => p.spent || 0)),
    trouble: { me: tMe.length, opp: tOpp.length, firstMe: tMe[0] ? moveNo(tMe[0]) : null },
    window: win, line: win && mine.length >= 12 && win.share >= 0.2 ? `You spent ${Math.round(win.share * 100)}% of your time on moves ${win.from}-${win.to}.` : '',
  };
}

// The game as PGN with Matex verdicts as NAGs and comments, ready for lichess or a chess program.
const NAG = { brilliant: '$3', great: '$1', inaccuracy: '$6', mistake: '$2', miss: '$2', blunder: '$4' };
const VERDICT = { brilliant: 'Brilliant', great: 'Great move', inaccuracy: 'Inaccuracy', mistake: 'Mistake', miss: 'Missed chance', blunder: 'Blunder' };
const fmtClk = s => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return `${h}:${String(m).padStart(2, '0')}:${(x < 10 ? '0' : '') + (Number.isInteger(x) ? x : x.toFixed(1))}`; };
const sanOf = (fen, uci) => { try { return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || undefined }).san; } catch { return null; } };
export function annotatedPgn(G) {
  const { H, plies, startFen } = G; const evals = G.evals || [];
  const keys = ['Event', 'Site', 'Date', 'Round', 'White', 'Black', 'Result', 'WhiteElo', 'BlackElo', 'TimeControl', 'ECO', 'Termination', 'SetUp', 'FEN'];
  const head = keys.filter(k => H[k]).map(k => `[${k} "${String(H[k]).replace(/"/g, "'")}"]`);
  head.push('[Annotator "Matex"]');
  const aw = accuracy(plies, 'w'), ab = accuracy(plies, 'b');
  const toks = [];
  if (aw != null && ab != null) toks.push(`{Matex review. Accuracy: White ${aw.toFixed(1)}, Black ${ab.toFixed(1)}.}`);
  const startNo = +(startFen.split(' ')[5]) || 1;
  plies.forEach((p, k) => {
    const n = startNo + Math.floor((k + (startFen.split(' ')[1] === 'b' ? 1 : 0)) / 2);
    if (p.color === 'w') toks.push(`${n}.`); else if (k === 0 || toks.at(-1)?.startsWith('{')) toks.push(`${n}...`);
    toks.push(p.san + (NAG[p.cls] ? ' ' + NAG[p.cls] : ''));
    const bits = [];
    if (VERDICT[p.cls]) {
      const best = evals[p.i]?.lines?.[0]?.pv?.[0];
      const bs = best && best !== p.uci ? sanOf(p.fenBefore, p.explanation?.better?.uci || best) : null;
      bits.push(`${VERDICT[p.cls]}.${bs ? ` Best was ${bs}.` : ''}${p.explanation?.headline ? ' ' + p.explanation.headline + '.' : ''}`);
    }
    if (p.clock != null) bits.push(`[%clk ${fmtClk(p.clock)}]`);
    if (bits.length) toks.push(`{${bits.join(' ')}}`);
  });
  toks.push(H.Result || '*');
  const lines = []; let line = '';
  for (const t of toks) { if (line && (line + ' ' + t).length > 80) { lines.push(line); line = t; } else line = line ? line + ' ' + t : t; }
  if (line) lines.push(line);
  return head.join('\n') + '\n\n' + lines.join('\n') + '\n';
}
