// Pure logic for the drills (no DOM, no engine), so it can be tested with plain node scripts.
// Puzzle rows: [id, fen, "uci moves", rating, "themes"]; the first move is the opponent's.
import { Chess } from 'chess.js';

export const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const FILES = 'abcdefgh';
export const squares = () => { const out = []; for (let r = 1; r <= 8; r++) for (const f of FILES) out.push(f + r); return out; };

// ── Puzzle Streak: the target rating for the next puzzle after n solves.
// Starts at 800, +50 per solve up to 1600, then +35 per solve, never above 2700.
export function streakTarget(n) {
  const t = n <= 16 ? 800 + 50 * n : 1600 + 35 * (n - 16);
  return Math.min(2700, t);
}

// Pick a puzzle near a target rating. filter(p) narrows the pool; used = set of ids to skip.
export function pickNear(all, target, { used = new Set(), filter = () => true, minPool = 15, rand = Math.random } = {}) {
  let pool = [];
  for (let w = 50; pool.length < minPool && w <= 3200; w *= 2) pool = all.filter(p => Math.abs(p[3] - target) <= w && !used.has(p[0]) && filter(p));
  if (!pool.length) pool = all.filter(filter);
  if (!pool.length) pool = all;
  return pool[Math.floor(rand() * pool.length)];
}

// Play a list of uci moves from a fen. Returns the fen after each move ([fen0, fen1, ...]) or null if illegal.
export function fensOf(fen, ucis) {
  const c = new Chess(fen); const out = [c.fen()];
  for (const u of ucis) {
    try { c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || undefined }); } catch { return null; }
    out.push(c.fen());
  }
  return out;
}
// Try a click-made move (from, to) on fen. Auto-queen unless a wanted promotion is given. Returns chess.js move or null.
export function tryMove(fen, from, to, promo) {
  const c = new Chess(fen);
  try { const mv = c.move({ from, to, promotion: promo || 'q' }); return { mv, fen: c.fen(), uci: mv.from + mv.to + (mv.promotion || '') }; } catch { return null; }
}
const sameMove = (a, b) => a === b || (a.slice(0, 4) === b.slice(0, 4) && (a.length === 4 || b.length === 4));

// ── Calculation: compare the line the learner entered with the solution (both uci, starting after the opponent's first move).
// Returns { ok, matched, firstWrong, mateAlt }. A different final move that also mates counts as correct.
export function compareLine(fen, entered, solution) {
  let matched = 0;
  while (matched < entered.length && matched < solution.length && sameMove(entered[matched], solution[matched])) matched++;
  if (matched === solution.length && entered.length === solution.length) return { ok: true, matched, firstWrong: -1, mateAlt: false };
  // Alternative mate: all moves right up to the last one, and the learner's own line ends in checkmate.
  const fens = fensOf(fen, entered);
  if (fens && entered.length && new Chess(fens[fens.length - 1]).isCheckmate() && matched >= entered.length - 1 && entered.length % 2 === 1)
    return { ok: true, matched, firstWrong: -1, mateAlt: true };
  return { ok: false, matched, firstWrong: matched, mateAlt: false };
}

// ── Hanging pieces. A piece hangs if the other side wins material by taking it (a simple exchange count, no x-rays).
// The first capture must be legal for the side that takes (so a pinned piece does not count as an attacker).
function legalCapturers(fen, sq, byColor) {
  const parts = fen.split(' '); parts[1] = byColor; parts[3] = '-';
  let c; try { c = new Chess(parts.join(' ')); } catch { return null; }
  return c.moves({ verbose: true }).filter(m => m.to === sq).map(m => m.from).filter((x, i, a) => a.indexOf(x) === i);
}
// Static exchange: value the attacker gains by starting the capture sequence on a piece worth `target`.
export const see = (target, attackers, defenders) => (attackers.length ? seeFixedFirst(target, [...attackers].sort((a, b) => a - b), defenders) : 0);
// All hanging pieces (both colours) in a position: [{ sq, type, color, gain }].
export function hangingPieces(fen) {
  const c = new Chess(fen); const out = [];
  for (const sq of squares()) {
    const p = c.get(sq); if (!p || p.type === 'k') continue;
    const them = p.color === 'w' ? 'b' : 'w';
    const raw = c.attackers(sq, them); if (!raw.length) continue;
    const legal = legalCapturers(fen, sq, them); if (!legal || !legal.length) continue;
    const val = s => VALUE[c.get(s).type];
    const first = legal.map(val), rest = raw.filter(s => !legal.includes(s)).map(val);
    // The cheapest legal capturer starts; other attackers can join later.
    first.sort((a, b) => a - b);
    const att = [first[0], ...first.slice(1), ...rest];
    const def = c.attackers(sq, p.color).map(val);
    const g = seeFixedFirst(VALUE[p.type], att, def);
    if (g > 0) out.push({ sq, type: p.type, color: p.color, gain: g });
  }
  return out;
}
// Like see(), but the first attacker in the list is the one that starts (it is the cheapest legal one).
function seeFixedFirst(target, att, def) {
  const [first, ...more] = att; const A = more.sort((a, b) => a - b), D = [...def].sort((a, b) => a - b);
  const gain = [target]; let onSq = first; let side = D, other = A;
  while (side.length) {
    if (side[0] >= 100 && other.length) break;
    gain.push(onSq - gain[gain.length - 1]);
    onSq = side.shift(); [side, other] = [other, side];
  }
  for (let i = gain.length - 1; i > 0; i--) gain[i - 1] = -Math.max(-gain[i - 1], gain[i]);
  return Math.max(0, gain[0]); // the attacker can always choose not to take
}
// Score one hanging-pieces answer. taps = set of squares, truth = array of squares.
export function scoreTaps(taps, truth) {
  const T = new Set(truth), hits = [...taps].filter(s => T.has(s)), wrong = [...taps].filter(s => !T.has(s)), missed = truth.filter(s => !taps.has(s));
  return { hits, wrong, missed, perfect: !wrong.length && !missed.length };
}
// Is a round result better than the saved best? Higher score wins, then the faster time.
export const betterRound = (a, best) => !best || a.score > best.score || (a.score === best.score && a.ms < best.ms);

// ── Hanging-pieces rounds. Build a round: a few positions from your own games (if any) and the rest from real games in the puzzle set.
export const ROUND = 10;
const turnColor = fen => (fen.split(' ')[1] === 'w' ? 'white' : 'black');
const solverColor = fen => (fen.split(' ')[1] === 'w' ? 'black' : 'white');
export function buildRound(all, mine = [], rand = Math.random) {
  const out = []; let zeros = 0;
  const take = (fen, src, orient) => {
    let hp; try { if (new Chess(fen).inCheck()) return false; hp = hangingPieces(fen); } catch { return false; }
    if (hp.length > 3) return false;
    if (!hp.length) { if (zeros >= 2 || rand() > 0.35) return false; zeros++; }
    out.push({ fen, src, orient, truth: hp }); return true;
  };
  for (const it of [...mine].sort(() => rand() - 0.5)) { if (out.length >= 3) break; take(it.fen, 'game', turnColor(it.fen)); }
  const mids = all.filter(p => p[4].includes('middlegame'));
  for (let guard = 0; out.length < ROUND && guard < 400; guard++) {
    const p = mids[Math.floor(rand() * mids.length)];
    // Half the time the position before their move, half the time after it: both are real game positions.
    const after = rand() < 0.5; const fen = after ? fensOf(p[1], p[2].split(' ').slice(0, 1))?.[1] : p[1];
    if (fen) take(fen, 'db', solverColor(p[1]));
  }
  return out.sort(() => rand() - 0.5);
}


// ── Eval helpers for the blunder alarm (scores are from White's view: { cp } or { mate }).
export function cpFor(score, color) {
  if (!score) return 0;
  const v = score.mate != null ? (score.mate > 0 ? 1000 : score.mate < 0 ? -1000 : 0) : Math.max(-1000, Math.min(1000, score.cp));
  return color === 'w' ? v : -v;
}
// Centipawns lost by a move: eval before (side to move's view) minus eval after (same side's view). Capped at ±10 pawns.
export const cpLoss = (before, after, color) => cpFor(before, color) - cpFor(after, color);

export const fmtTime = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
