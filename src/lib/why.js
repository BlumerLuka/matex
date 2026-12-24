// Why did the engine's score change after a move? Plain words, no chess jargon without a reason next to it.
// It compares two futures: the engine's best line from the position before the move, and the line that
// follows the move that was played. Material first (and how many moves ahead it happens), then mate, then
// long-term things: king safety, development, activity, centre, pawns, bishop pair, open files.
import { Chess } from 'chess.js';
import { VAL, NAME, describeBody } from './explain.js';
import { pvToSan } from './board.js';

const FILES = 'abcdefgh';
const SQS = []; for (const f of FILES) for (const r of '12345678') SQS.push(f + r);
const flip = c => (c === 'w' ? 'b' : 'w');
const who = (c, me, mine) => (c === me ? (mine ? 'you' : 'they') : (mine ? 'your opponent' : 'the other side'));

function walk(fen, pv, max = 10) {
  const ch = new Chess(fen); const out = [{ fen, mv: null }];
  for (const u of (pv || []).slice(0, max)) {
    let m = null; try { m = ch.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || undefined }); } catch { m = null; }
    if (!m) break; out.push({ fen: ch.fen(), mv: m });
  }
  return out;
}
function mat(fen, me) { let s = 0; for (const r of new Chess(fen).board()) for (const x of r) if (x) s += (x.color === me ? 1 : -1) * VAL[x.type]; return s; }
// Material at the end of a line, not counting an exchange that is only half done.
function settled(steps, me) {
  const m = steps.map(s => mat(s.fen, me));
  // If the line ends in a trade we cannot see the end of, judge it from before the trade started.
  let end = m.length - 1;
  while (end > 0 && steps[end].mv?.captured) end--;
  return { start: m[0], end: m[end], at: m, endIdx: end };
}
// First ply where the material reaches its final value for good.
function whenSettles(at, endIdx) {
  const v = at[endIdx];
  for (let j = 1; j <= endIdx; j++) if (at.slice(j, endIdx + 1).every(x => (v < at[0] ? x <= v : x >= v))) return j;
  return endIdx;
}
const amount = d => { d = Math.abs(d); return d >= 8 ? 'the queen' : d >= 5 ? 'a rook' : d >= 3 ? 'a piece' : d >= 2 ? 'two pawns' : 'a pawn'; };

// Long-term features of a position for one side.
function feats(fen, c) {
  const ch = new Chess(fen); const B = ch.board(); const them = flip(c);
  let king = null; const pawns = { w: [], b: [] }; let minorsHome = 0, bishops = 0, rooksOpen = 0, queens = 0;
  const home = c === 'w' ? ['b1', 'g1', 'c1', 'f1'] : ['b8', 'g8', 'c8', 'f8'];
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    const x = B[r][f]; if (!x) continue; const sq = FILES[f] + (8 - r);
    if (x.type === 'p') pawns[x.color].push(sq);
    if (x.type === 'q') queens++;
    if (x.color !== c) continue;
    if (x.type === 'k') king = sq;
    if ((x.type === 'n' || x.type === 'b') && home.includes(sq)) minorsHome++;
    if (x.type === 'b') bishops++;
  }
  const fileHas = (side, f) => pawns[side].some(s => s[0] === f);
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { const x = B[r][f]; if (x && x.color === c && x.type === 'r' && !fileHas(c, FILES[f])) rooksOpen++; }
  // King: pawn shield, open files next to it, enemy pressure on the squares around it.
  let shield = 0, openNear = 0, pressure = 0;
  if (king) {
    const kf = FILES.indexOf(king[0]), kr = +king[1], dir = c === 'w' ? 1 : -1;
    for (let df = -1; df <= 1; df++) {
      const f = FILES[kf + df]; if (!f) continue;
      if ([kr + dir, kr + 2 * dir].some(r => pawns[c].includes(f + r))) shield++;
      if (!fileHas(c, f)) openNear++;
      for (let dr = -1; dr <= 2; dr++) { const sq = f + (kr + dr * dir); if (SQS.includes(sq)) pressure += ch.attackers(sq, them).length; }
    }
  }
  const centralKing = king && 'cdef'.includes(king[0]) && (c === 'w' ? king[1] <= '2' : king[1] >= '7');
  // Activity: squares this side controls, and how many of them are in the opponent's half.
  let control = 0, space = 0; const centre = ['d4', 'e4', 'd5', 'e5']; let centreCtl = 0;
  for (const sq of SQS) { const n = ch.attackers(sq, c).length; if (!n) continue; control++; if (c === 'w' ? sq[1] >= '5' : sq[1] <= '4') space++; if (centre.includes(sq)) centreCtl += n; }
  const centrePawns = pawns[c].filter(s => centre.includes(s)).length;
  // Pawns: doubled, isolated, passed.
  const my = pawns[c], their = pawns[them];
  const files = my.map(s => s[0]);
  const doubled = files.length - new Set(files).size;
  const isolated = my.filter(s => { const i = FILES.indexOf(s[0]); return !files.includes(FILES[i - 1]) && !files.includes(FILES[i + 1]); }).length;
  const passed = my.filter(s => { const i = FILES.indexOf(s[0]), r = +s[1]; return !their.some(t => Math.abs(FILES.indexOf(t[0]) - i) <= 1 && (c === 'w' ? +t[1] > r : +t[1] < r)); });
  return { king, shield, openNear, pressure, centralKing, minorsHome, bishopPair: bishops >= 2, rooksOpen, control, space, centreCtl, centrePawns, doubled, isolated, passed: passed.length, passedFar: passed.filter(s => (c === 'w' ? +s[1] >= 5 : +s[1] <= 4)).length, queens };
}

// What each long-term difference means, in plain words. d = good line minus played line, from your side.
function positional(goodFen, badFen, me, phase, mine) {
  const g = feats(goodFen, me), b = feats(badFen, me), go = feats(goodFen, flip(me)), bo = feats(badFen, flip(me));
  const Y = mine ? 'your' : 'their', O = mine ? 'your opponent' : 'you', Os = mine ? "your opponent's" : 'your';
  const out = [];
  const add = (w, tag, text) => out.push({ w, tag, text });
  const kingWorse = (g.shield - b.shield) * 1.2 + (b.openNear - g.openNear) + (b.pressure - g.pressure) * 0.35;
  if (kingWorse >= 1.6 && b.queens) add(kingWorse, 'king', `${cap(Y)} king gets less safe: fewer pawns in front of it and more enemy pieces aiming at the squares around it. With queens on the board, engines punish this hard, because attacks against the king come fast.`);
  if (b.centralKing && !g.centralKing && phase !== 'endgame') add(2.2, 'king', `${cap(Y)} king stays in the middle instead of castling. Once the centre opens, a king there is easy to attack.`);
  if (phase === 'opening' && b.minorsHome - g.minorsHome >= 1) add(1.4 * (b.minorsHome - g.minorsHome), 'development', `${cap(Y)} development falls behind: ${b.minorsHome} ${b.minorsHome === 1 ? 'knight or bishop is' : 'knights or bishops are'} still at home in the engine line. Every move spent on something else is a move ${O} uses to get active first.`);
  const act = (g.control - b.control) + (bo.control - go.control);
  if (act >= 8) add(act / 4, 'activity', `${cap(Y)} pieces get less room and ${Os} pieces get more. In the engine line ${Y} side controls about ${b.control} squares instead of ${g.control}. Cramped pieces cannot help in attack or defence, and the engine counts that.`);
  const cen = (g.centreCtl - b.centreCtl) + (bo.centreCtl - go.centreCtl) + (g.centrePawns - b.centrePawns) * 1.5;
  if (cen >= 3 && phase !== 'endgame') add(cen / 2.5, 'centre', `${cap(O)} gets more grip on the centre (d4, e4, d5, e5). The side that controls the centre can move pieces from one side of the board to the other faster.`);
  if (g.bishopPair && !b.bishopPair) add(1.5, 'bishops', `${cap(Y)} side gives up the bishop pair. Two bishops together cover both colours of squares and get stronger as the position opens, so engines count them as worth about half a pawn.`);
  if (go.bishopPair === false && bo.bishopPair) add(1.2, 'bishops', `${cap(O)} keeps the bishop pair, which gets stronger as the position opens.`);
  const pw = (b.doubled - g.doubled) + (b.isolated - g.isolated);
  if (pw >= 1) add(1.1 * pw, 'pawns', `${cap(Y)} pawns get weaker: ${b.isolated > g.isolated ? 'an isolated pawn (no pawn next to it can protect it)' : 'doubled pawns (two on one file, they cannot protect each other)'}. Weak pawns become targets later and are often lost in the endgame.`);
  if (bo.passed > go.passed) add(phase === 'endgame' ? 2.5 : 1.3, 'passed', `${cap(O)} gets a passed pawn: nothing can stop it with a pawn, so pieces have to block it. ${phase === 'endgame' ? 'In an endgame that is often decisive.' : 'It becomes more dangerous with every trade.'}`);
  if (g.passed > b.passed && phase === 'endgame') add(2.2, 'passed', `${cap(Y)} side loses the chance of a passed pawn, the main way to win endgames.`);
  if (bo.rooksOpen > go.rooksOpen && phase !== 'opening') add(1.1, 'files', `${cap(O)} gets a rook onto an open file (a file without pawns). Rooks there get into ${Y} position from the side and the back.`);
  if (phase === 'endgame' && b.king && g.king) {
    const centralness = k => 3.5 - Math.max(Math.abs(FILES.indexOf(k[0]) - 3.5), Math.abs(+k[1] - 4.5));
    if (centralness(g.king) - centralness(b.king) >= 1.5) add(1.8, 'king', `In the endgame the king is a fighting piece. In the engine line ${Y} king ends up further from the action.`);
  }
  return out.sort((a, b2) => b2.w - a.w);
}
const cap = s => s[0].toUpperCase() + s.slice(1);

// How far ahead the reason is, which tells you how much to worry about it.
export const HORIZON = {
  now: { label: '1 move ahead', text: 'You can see this with a quick check: what does my opponent want to do next?' },
  soon: { label: '2 to 3 moves ahead', text: 'A short calculation: checks, captures and threats for a couple of moves.' },
  deep: { label: '4+ moves ahead', text: 'Deep engine calculation. Good to know, but few people at your level would find it in a game.' },
  plan: { label: 'Long-term', text: 'Nothing is lost by force. This is about the position: which side will have the better pieces, king and pawns later.' },
};

/**
 * p = { fenBefore, uci, san, color, best (engine line before the move: { pv, cp, mate }), reply (engine line after the move),
 *       loss (winning chance lost, 0-100), phase, mine (is it the user's move) }
 * Returns { headline, points: [text], horizon: key of HORIZON, tags, size } or null when nothing changed.
 */
export function whyDrop(p) {
  const { fenBefore, uci, color: me, best, reply, phase, mine = true } = p;
  if (!best?.pv?.length || !uci) return null;
  const Y = mine ? 'you' : 'they', Your = mine ? 'Your' : 'Their', O = mine ? 'your opponent' : 'you';
  const played = walk(fenBefore, [uci, ...(reply?.pv || [])], 11);
  const good = walk(fenBefore, best.pv, 11);
  const pts = []; const tags = []; let horizon = 'plan'; let headline = '';
  const replyUci = reply?.pv?.[0];
  const replySan = replyUci ? pvToSan(played[1].fen, [replyUci], 1)[0] : null;

  // 1. Mate
  const mateAgainst = reply?.mate != null && (me === 'w' ? reply.mate < 0 : reply.mate > 0);
  if (mateAgainst) {
    const n = Math.abs(reply.mate);
    headline = `This allows checkmate in ${n}`;
    pts.push(`After ${p.san}, ${O} can force checkmate: ${pvToSan(played[1].fen, reply.pv, Math.min(2 * n, 8)).join(' ')}.`);
    horizon = n <= 1 ? 'now' : n <= 3 ? 'soon' : 'deep'; tags.push('mate');
    return { headline, points: pts, horizon, tags, size: p.loss };
  }
  const bestMate = best.mate != null && (me === 'w' ? best.mate > 0 : best.mate < 0);
  if (bestMate) {
    const n = Math.abs(best.mate);
    headline = `${mine ? 'You' : 'They'} had checkmate in ${n}`;
    pts.push(`${pvToSan(fenBefore, best.pv, 1)[0]} starts a forced mate: ${pvToSan(fenBefore, best.pv, Math.min(2 * n - 1, 9)).join(' ')}.`);
    horizon = n <= 1 ? 'now' : n <= 3 ? 'soon' : 'deep'; tags.push('mate');
    return { headline, points: pts, horizon, tags, size: p.loss };
  }

  // 2. Material: compare where both lines end up.
  const sp = settled(played, me), sg = settled(good, me);
  const diff = (sg.end - sg.start) - (sp.end - sp.start);
  if (diff >= 1) {
    const lostHere = sp.end < sp.start, wonThere = sg.end > sg.start;
    if (lostHere) {
      const j = whenSettles(sp.at, sp.endIdx);
      const moves = Math.ceil((j - 1) / 2);
      headline = `${mine ? 'You lose' : 'They lose'} ${amount(sp.end - sp.start)}`;
      const seq = pvToSan(played[1].fen, reply.pv, Math.max(2, j)).join(' ');
      pts.push(j <= 2 ? `${replySan} wins it straight away. Check what ${O} can take after every move.` : `It is not lost at once: ${O} ${O === 'you' ? 'win' : 'wins'} it ${moves} ${moves === 1 ? 'move' : 'moves'} later. The line: ${seq}.`);
      horizon = j <= 2 ? 'now' : j <= 6 ? 'soon' : 'deep';
      tags.push('material');
    }
    if (wonThere && (!lostHere || sg.end - sg.start >= 1)) {
      const j = whenSettles(sg.at, sg.endIdx);
      const moves = Math.ceil(j / 2);
      const bs = pvToSan(fenBefore, best.pv, Math.max(1, j)).join(' ');
      // Your move won material too (both took the same bishop): only the difference was missed.
      const alsoWon = sp.end > sp.start;
      if (!headline) headline = alsoWon ? `${mine ? 'You' : 'They'} could have kept ${amount(diff)} more` : `${mine ? 'You' : 'They'} could have won ${amount(sg.end - sg.start)}`;
      pts.push(alsoWon ? `${mine ? 'Your' : 'Their'} move wins material too, but ${pvToSan(fenBefore, best.pv, 1)[0]} ends up ${amount(diff)} better: ${bs}.`
        : j <= 1 ? `${mine ? 'You' : 'They'} could simply take with ${bs}.` : `${pvToSan(fenBefore, best.pv, 1)[0]} wins ${amount(sg.end - sg.start)} after ${moves} moves: ${bs}.`);
      const h = j <= 1 ? 'now' : j <= 5 ? 'soon' : 'deep';
      // When both happen, the bigger swing decides how far ahead it was; a free capture right now wins.
      if (!tags.includes('material') || j <= 1 || (sg.end - sg.start) > Math.abs(sp.end - sp.start)) horizon = h;
      tags.push('missed-material');
    }
    if (tags.length) return { headline, points: pts, horizon, tags, size: p.loss };
  }

  // 3. Their reply gains time by attacking something (common in the opening).
  if (replyUci && played[2]) {
    const ch = new Chess(played[2].fen); const to = replyUci.slice(2, 4); const mover = ch.get(to);
    if (mover) {
      const hit = SQS.map(sq => ({ sq, x: ch.get(sq) })).filter(o => o.x && o.x.color === me && o.x.type !== 'p' && ch.attackers(o.sq, flip(me)).includes(to) && (VAL[o.x.type] > VAL[mover.type] || !ch.attackers(o.sq, me).length));
      if (hit.length && hit[0].x.type !== 'k') { pts.push(`${O === 'you' ? 'You answer' : 'Your opponent answers'} with ${replySan}, which attacks ${mine ? 'your' : 'their'} ${NAME[hit[0].x.type]} on ${hit[0].sq}. ${mine ? 'You have' : 'They have'} to move it again, so ${O} ${O === 'you' ? 'gain' : 'gains'} a free move (a tempo).`); tags.push('tempo'); }
    }
  }

  // 4. Long-term: compare positions a few moves down both lines, at the same moment.
  const n = Math.min(played.length, good.length, 7) - 1;
  if (n >= 2) {
    const reasons = positional(good[n].fen, played[n].fen, me, phase, mine);
    for (const r of reasons.slice(0, tags.includes('tempo') ? 1 : 2)) { pts.push(r.text); tags.push(r.tag); }
  }
  const bestSan = pvToSan(fenBefore, best.pv, 1)[0];
  let bd = ''; try { bd = describeBody(fenBefore, best.pv[0]); } catch {}
  pts.push(`The engine prefers ${bestSan}${bd ? `: ${bd.charAt(0).toLowerCase() + bd.slice(1)}` : '.'}`);
  // Only call a drop small when it is: a mistake-sized drop with no clear reason still matters.
  const big = (p.loss || 0) >= 8;
  if (!tags.length) pts.splice(pts.length - 1, 0, big
    ? `Nothing is lost right away, but this is a big drop: in the engine's line ${mine ? 'your' : 'their'} position gets clearly harder over the next moves. Play through ${bestSan} on the board to see the idea.`
    : `Nothing concrete is lost. The engine just thinks the position after ${bestSan} is easier to play over the next moves. Drops this small are normal and mostly not worth worrying about.`);
  if (tags.includes('tempo')) horizon = 'now';
  headline = tags.includes('tempo') ? 'It loses time' : tags.includes('king') ? `${Your} king gets less safe` : tags.includes('development') ? 'Development falls behind' : tags.includes('activity') ? `${Your} pieces get less active` : tags.includes('centre') ? 'It gives up the centre' : tags.includes('bishops') ? 'It gives up the bishop pair' : tags.includes('pawns') ? `It weakens ${mine ? 'your' : 'their'} pawns` : tags.includes('passed') ? 'It is about passed pawns' : tags.includes('files') ? 'It gives up an open file' : big ? 'The engine had a much better plan' : 'A slightly worse plan';
  return { headline, points: pts, horizon, tags, size: p.loss };
}
