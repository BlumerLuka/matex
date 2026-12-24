// Turns engine output into plain-English coaching. No AI: rules on top of Stockfish lines.
import { Chess } from 'chess.js';
import { winPct } from './engine.js';
import { pvToSan, sanLine } from './board.js';
import { whyDrop } from './why.js';

export const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export const NAME = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const opp = c => (c === 'w' ? 'b' : 'w');
const SQS = [];
for (const f of 'abcdefgh') for (const r of '12345678') SQS.push(f + r);

export function materialBalance(chess, color) {
  let s = 0;
  for (const row of chess.board()) for (const p of row) if (p) s += (p.color === color ? 1 : -1) * VAL[p.type];
  return s;
}
const uciMove = (c, u) => { try { return c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || undefined }); } catch { return null; } };

// Is the piece on sq (belonging to its owner) en prise?
export function isHanging(chess, sq) {
  const p = chess.get(sq); if (!p || p.type === 'k') return false;
  const atk = chess.attackers(sq, opp(p.color));
  if (!atk.length) return false;
  const def = chess.attackers(sq, p.color);
  if (!def.length) return true;
  const minAtk = Math.min(...atk.map(s => VAL[chess.get(s).type] || 100));
  return minAtk < VAL[p.type];
}
// Pieces of `color` attacked by the piece on `from`
function targetsOf(chess, from) {
  const p = chess.get(from); if (!p) return [];
  const out = [];
  for (const sq of SQS) {
    const t = chess.get(sq);
    if (t && t.color !== p.color && chess.attackers(sq, p.color).includes(from)) out.push({ sq, ...t });
  }
  return out;
}

// Material change for `color` along a PV (handles unfinished exchanges).
export function materialSwing(fen, pv, color, maxPlies = 8) {
  const c = new Chess(fen); const start = materialBalance(c, color);
  let last = start, plies = 0;
  // Never stop in the middle of an exchange (Qxe6 Qxe6 fxe6 is a queen trade, not a lost queen).
  for (let i = 0; i < pv.length && i < maxPlies + 10; i++) {
    const m = uciMove(c, pv[i]); if (!m) break;
    plies++;
    const nextIsCapture = (() => { const u = pv[i + 1]; if (!u) return false; const t = c.get(u.slice(2, 4)); return !!t; })();
    if (i + 1 >= maxPlies && !nextIsCapture) { last = materialBalance(c, color); break; }
    last = materialBalance(c, color);
  }
  return last - start;
}

// Tactical motifs of one move. fen = position before the move.
export function motifs(fen, uci) {
  const c = new Chess(fen); const side = c.turn();
  const before = new Chess(fen);
  const m = uciMove(c, uci); if (!m) return { tags: [] };
  const tags = []; const info = { san: m.san, piece: m.piece, to: m.to, from: m.from };
  if (c.isCheckmate()) tags.push('mate');
  if (c.inCheck()) tags.push('check');
  if (m.captured) {
    info.captured = m.captured;
    const victimHung = isHanging(before, m.to) || !before.attackers(m.to, opp(side)).length;
    if (victimHung) tags.push('free-capture');
    else tags.push('capture');
  }
  if (m.flags.includes('k') || m.flags.includes('q')) tags.push('castle');
  if (m.promotion) tags.push('promotion');
  // Fork: the moved piece attacks 2+ valuable or loose targets
  const tg = targetsOf(c, m.to).filter(t => t.type === 'k' || VAL[t.type] > VAL[m.piece] || !c.attackers(t.sq, t.color).length);
  if (tg.length >= 2 && !(isHanging(c, m.to) && !tg.some(t => t.type === 'k'))) { tags.push('fork'); info.forked = tg; }
  // Discovered attack: another piece of ours newly attacks something big
  for (const sq of SQS) {
    const t = c.get(sq); if (!t || t.color === side || (VAL[t.type] < 3 && t.type !== 'k')) continue;
    const now = c.attackers(sq, side).filter(s => s !== m.to);
    const was = before.attackers(sq, side);
    if (now.some(s => !was.includes(s) && s !== m.to)) { tags.push(t.type === 'k' ? 'discovered-check' : 'discovered'); info.discovered = { sq, ...t }; break; }
  }
  // Moving a piece that was hanging to safety / defending a hanging piece
  const savedFrom = isHanging(before, m.from) && !isHanging(c, m.to);
  if (savedFrom) tags.push('escape');
  for (const sq of SQS) {
    const p = before.get(sq);
    if (p && p.color === side && sq !== m.from && isHanging(before, sq) && !isHanging(c, sq)) { tags.push('defends'); info.defended = { sq, ...p }; break; }
  }
  // Pawn break / central control
  if (m.piece === 'p' && !m.captured) {
    const f = m.to.charCodeAt(0), r = +m.to[1], dir = side === 'w' ? 1 : -1;
    for (const df of [-1, 1]) {
      const sq = String.fromCharCode(f + df) + (r + dir);
      const t = c.get(sq);
      if (t && t.type === 'p' && t.color !== side) { tags.push('pawn-break'); info.breakAt = sq; break; }
    }
  }
  if ((m.piece === 'n' || m.piece === 'b') && ['c3','d3','e3','f3','c4','d4','e4','f4','c5','d5','e5','f5','c6','d6','e6','f6'].includes(m.to) && !['c3','f3','c6','f6'].includes(m.from)) tags.push('centralise');
  if (m.piece === 'r') {
    const file = m.to[0]; let pawns = 0;
    for (let rr = 1; rr <= 8; rr++) { const x = c.get(file + rr); if (x && x.type === 'p') pawns++; }
    if (pawns === 0) tags.push('open-file');
  }
  // Development
  const backRank = side === 'w' ? '1' : '8';
  if ((m.piece === 'n' || m.piece === 'b') && m.from[1] === backRank) tags.push('develops');
  // Attacks a valuable/loose piece (threat)
  if (!tags.includes('fork')) {
    const big = targetsOf(c, m.to).filter(t => t.type !== 'k' && (VAL[t.type] > VAL[m.piece] || isHanging(c, t.sq)));
    if (big.length) { tags.push('threat'); info.threat = big[0]; }
  }
  if (isHanging(c, m.to) && !m.captured && !c.inCheck()) tags.push('sac');
  return { tags, info };
}

// Is this move a sacrifice? After it, one of your pieces (knight or bigger) can be taken and you would end up at
// least 2 points down on that exchange, counting what your move captured. Returns the piece given, or null.
// Used for "brilliant" moves; the engine decides if the sacrifice works.
export function sacrifice(fen, uci) {
  const c = new Chess(fen); const side = c.turn();
  if (c.inCheck()) return null; // getting out of check is forced, not a sacrifice
  const m = uciMove(c, uci); if (!m || c.isCheckmate()) return null;
  const gained = (m.captured ? VAL[m.captured] : 0) + (m.promotion ? VAL[m.promotion] - 1 : 0);
  const replies = c.moves({ verbose: true });
  let best = null;
  for (const sq of SQS) {
    const pc = c.get(sq);
    if (!pc || pc.color !== side || pc.type === 'k' || pc.type === 'p' || !isHanging(c, sq)) continue;
    const caps = replies.filter(r => r.to === sq && r.captured);
    if (!caps.length) continue;
    const cheapest = Math.min(...caps.map(r => VAL[r.piece] || 100));
    const lost = c.attackers(sq, side).length ? VAL[pc.type] - Math.min(cheapest, VAL[pc.type]) : VAL[pc.type];
    const net = lost - gained;
    if (net >= 2 && (!best || net > best.net)) best = { sq, piece: pc.type, net, moved: sq === m.to };
  }
  return best;
}

const an = n => (/^[aeiou]/.test(n) ? 'an ' : 'a ') + n;
const pieceList = arr => {
  const names = arr.map(t => (t.type === 'k' ? 'king' : NAME[t.type]));
  if (names.length === 2 && names[0] === names[1]) return `two ${names[0]}s`; // "two rooks", not "rook and rook"
  return names.join(' and ');
};

// One-line description of why a move is good: "Nxe5 takes a knight ..."
export function describeMove(fen, uci) { const d = moveBody(fen, uci); return d ? `${d.san} ${d.body}` : ''; }
// Same without the move itself, for places that already show the move: "Takes a knight ..."
export function describeBody(fen, uci) { const d = moveBody(fen, uci); if (!d) return ''; const t = d.body.startsWith('is ') ? d.body.slice(3) : d.body; return t[0].toUpperCase() + t.slice(1); }
function moveBody(fen, uci) {
  const { tags, info } = motifs(fen, uci);
  if (!info) return null;
  const r = body => ({ san: info.san, body });
  const bits = [];
  if (tags.includes('mate')) return r('is checkmate.');
  if (tags.includes('free-capture')) bits.push(`takes ${an(NAME[info.captured])} that was not properly defended`);
  else if (tags.includes('capture')) bits.push(`captures ${an(NAME[info.captured])}`);
  if (tags.includes('fork')) bits.push(`attacks your opponent's ${pieceList(info.forked)} at the same time (a fork)`);
  if (tags.includes('discovered-check')) bits.push('uncovers a check from another piece (discovered check)');
  else if (tags.includes('discovered')) bits.push(`opens a line so another piece attacks the ${NAME[info.discovered.type]} (discovered attack)`);
  if (tags.includes('check') && !tags.includes('fork')) bits.push('gives check, so the opponent has to react');
  if (tags.includes('promotion')) bits.push('promotes the pawn');
  if (tags.includes('escape')) bits.push(`moves your attacked ${NAME[info.piece]} to safety`);
  if (tags.includes('defends')) bits.push(`protects your loose ${NAME[info.defended.type]} on ${info.defended.sq}`);
  if (tags.includes('castle')) bits.push('castles, getting the king safe and the rook into play');
  if (tags.includes('pawn-break') && bits.length < 2) bits.push(`challenges the pawn on ${info.breakAt} (a pawn break that opens lines for your pieces)`);
  if (tags.includes('develops') && bits.length < 2) bits.push('develops a piece toward the centre');
  if (tags.includes('centralise') && !tags.includes('develops') && bits.length < 2) bits.push('puts the piece on a strong central square');
  if (tags.includes('open-file') && bits.length < 2) bits.push('puts the rook on an open file');
  if (tags.includes('threat') && bits.length < 2) bits.push(`attacks the ${NAME[info.threat.type]} on ${info.threat.sq}`);
  if (!bits.length) return r('is a quiet improving move.');
  return r(`${bits.slice(0, 2).join(' and ')}.`);
}

// What the opponent threatens in this position if it were their move: the best capture that wins material.
export function opponentThreat(fen, me) {
  const parts = fen.split(' '); parts[1] = me === 'w' ? 'b' : 'w'; parts[3] = '-';
  let c; try { c = new Chess(parts.join(' ')); } catch { return null; }
  let best = null;
  for (const m of c.moves({ verbose: true })) {
    if (m.san.includes('#')) return { uci: m.from + m.to, san: m.san, text: `${m.san} would be checkmate` };
    if (!m.captured) continue;
    const gain = VAL[m.captured] - (isHanging(c, m.to) || !defendedAfter(c, m) ? 0 : VAL[m.piece]);
    if (gain >= 1 && (!best || gain > best.gain)) best = { uci: m.from + m.to, san: m.san, gain, text: `${m.san} would win ${an(NAME[m.captured])}` };
  }
  return best;
}
function defendedAfter(c, m) { const x = new Chess(c.fen()); x.move(m.san); return x.moves({ verbose: true }).some(r => r.to === m.to); }

// Coaching labels used across the site (games log, takeaways, puzzle links)
export const TAGS = {
  'hung-piece': { label: 'Left a piece hanging', themes: ['hangingPiece'], lesson: ['hanging', 'counting'], tip: 'Before you let go of the piece: is it defended, and is everything it was defending still defended?' },
  'allowed-tactic': { label: 'Walked into a tactic', themes: ['fork', 'pin', 'skewer', 'discoveredAttack'], lesson: ['blunder check', 'blunder'], tip: 'Blunder check: after your move, list every check, capture and threat your opponent has.' },
  'allowed-mate': { label: 'Allowed a mating attack', themes: ['mateIn2', 'mateIn3', 'backRankMate'], lesson: ['back-rank', 'back rank', 'mating'], tip: 'When your king has few defenders, look at every check your opponent has, even "impossible" sacrifices.' },
  'missed-threat': { label: 'Missed their threat', themes: ['hangingPiece', 'defensiveMove'], lesson: ['blunder check', 'threat', 'hanging'], tip: 'Every move, first ask: what does their last move want? What can they take or check next move?' },
  'missed-mate': { label: 'Missed a checkmate', themes: ['mateIn1', 'mateIn2', 'mateIn3'], lesson: ['mating', 'mate'], tip: 'Always look at all your checks first. Checks are the most forcing moves.' },
  'missed-win': { label: 'Missed winning material', themes: ['hangingPiece', 'fork', 'pin'], lesson: ['fork', 'hanging'], tip: 'Start every move with: what did my opponent\'s last move leave undefended? Then look at all captures.' },
  'king-safety': { label: 'Weakened your king', themes: ['kingsideAttack', 'exposedKing'], lesson: ['king safety', 'castled king', 'king'], tip: 'Pawns in front of your castled king cannot go back. Only push them for a clear reason.' },
  'positional': { label: 'Drifted without a plan', themes: ['quietMove', 'advantage'], lesson: ['plan', 'worst piece'], tip: 'No tactic? Find your worst piece and improve it, or target their weakest point.' },
  'time': { label: 'Mistake in time trouble', themes: ['mateIn1', 'hangingPiece'], lesson: ['time'], tip: 'Spend more time early on critical moves, and play simple, safe moves when the clock is low.' },
  'rushed': { label: 'Moved too fast at a key moment', themes: [], lesson: ['blunder check', 'candidate'], tip: 'When captures or checks are in the air, slow down. That is where games are decided.' },
  'endgame': { label: 'Endgame technique', themes: ['endgame', 'rookEndgame', 'pawnEndgame'], lesson: ['endgame principles', 'endgame-principles', 'general endgame', 'activate'], tip: 'In the endgame: activate your king, push passed pawns, and think in plans, not single moves.' },
  'opening': { label: 'Opening gap', themes: [], lesson: ['opening principles', 'opening'], tip: 'Learn one opening for each colour from the Openings tab, just deep enough to reach a normal middlegame.' },
};

const winFor = (score, color) => (color === 'w' ? winPct(score) : 100 - winPct(score));

/**
 * Build an explanation for a (mistake) move.
 * p = { fenBefore, fenAfter, uci, san, color, loss, cls, deep (lines at fenBefore), refut (lines at fenAfter), shallow (lines at fenBefore),
 *       phase, clockLeft, timeSpent, initialTime, prevGift }
 */
export function explain(p) {
  const out = { headline: '', why: [], better: null, practical: null, tags: [], line: null };
  const me = p.color, them = opp(me);
  const best = p.deep?.[0];
  const ref = p.refut?.[0];
  let wd = null; try { wd = whyDrop({ fenBefore: p.fenBefore, uci: p.uci, san: p.san, color: me, best, reply: ref, loss: p.loss, phase: p.phase, mine: true }); } catch { wd = null; }
  out.horizon = wd?.horizon || null;

  // 1. What your move allowed
  if (ref) {
    const refSan = pvToSan(p.fenAfter, ref.pv, 8);
    const refLine = sanLine(p.fenAfter, refSan);
    const matedSoon = ref.mate !== undefined && ref.mate !== null && (me === 'w' ? ref.mate < 0 : ref.mate > 0);
    // Count from before your move, so a capture you just made counts too (taking a knight and being taken
    // back is a trade, not a lost bishop), and compare with the best line: material the best move would also
    // have lost is not your mistake.
    const played = materialSwing(p.fenBefore, [p.uci, ...ref.pv], me, 9);
    const bestSw = best ? materialSwing(p.fenBefore, best.pv, me) : 0;
    const swing = played <= -2 ? Math.max(played, played - bestSw) : 0;
    const after = new Chess(p.fenAfter);
    const movedHangs = isHanging(after, p.uci.slice(2, 4)) && ref.pv[0]?.slice(2, 4) === p.uci.slice(2, 4);
    const oppMotif = ref.pv[0] ? motifs(p.fenAfter, ref.pv[0]) : { tags: [] };
    if (matedSoon) {
      out.why.push(`This allows a forced checkmate in ${Math.abs(ref.mate)}: ${refLine}.`);
      out.tags.push('allowed-mate');
      out.headline = `Allows mate in ${Math.abs(ref.mate)}`;
    } else if (swing <= -2) {
      const what = swing <= -8 ? 'your queen' : swing <= -4 ? 'a rook\'s worth of material' : swing <= -2.5 ? 'a piece' : 'material';
      if (movedHangs) {
        out.why.push(`Your ${NAME[p.uci && new Chess(p.fenAfter).get(p.uci.slice(2, 4))?.type] || 'piece'} on ${p.uci.slice(2, 4)} is not safe there: ${refSan[0]} simply takes it.`);
        out.tags.push('hung-piece');
      } else if (oppMotif.tags.includes('fork')) {
        out.why.push(`It allows ${refSan[0]}, a fork: it hits your ${pieceList(oppMotif.info.forked)} at once.`);
        out.tags.push('allowed-tactic');
      } else if (oppMotif.tags.includes('discovered') || oppMotif.tags.includes('discovered-check')) {
        out.why.push(`It allows ${refSan[0]}, a discovered attack.`);
        out.tags.push('allowed-tactic');
      } else if (oppMotif.tags.includes('free-capture')) {
        out.why.push(`It leaves something loose: ${refSan[0]} wins it.`);
        out.tags.push('hung-piece');
      } else {
        out.why.push(`It allows a combination that wins ${what}.`);
        out.tags.push('allowed-tactic');
      }
      out.why.push(`Likely continuation: ${refLine}.`);
      out.headline = `Loses ${what}`;
    }
  }

  // 2. What you missed (the better move)
  if (best) {
    const bestUci = best.pv[0];
    const bestSan = pvToSan(p.fenBefore, best.pv, 8);
    const bestMate = best.mate !== undefined && best.mate !== null && (me === 'w' ? best.mate > 0 : best.mate < 0);
    // What the best move wins on top of what your move got (both took the same bishop = nothing missed).
    const bestGain = materialSwing(p.fenBefore, best.pv, me);
    const playedGain = ref ? materialSwing(p.fenBefore, [p.uci, ...ref.pv], me, 9) : 0;
    const gain = bestGain >= 2 ? bestGain - Math.max(0, playedGain) : 0;
    out.better = { uci: bestUci, san: bestSan[0], line: sanLine(p.fenBefore, bestSan), desc: describeBody(p.fenBefore, bestUci) };
    if (bestMate) {
      out.tags.push('missed-mate');
      out.headline = out.headline || `Missed mate in ${Math.abs(best.mate)}`;
      out.why.push(`You had a forced checkmate: ${out.better.line}.`);
    } else if (gain >= 2 && !out.tags.includes('hung-piece') && !out.tags.includes('allowed-tactic') && !out.tags.includes('allowed-mate')) {
      out.tags.push('missed-win');
      const what = gain >= 8 ? 'the queen' : gain >= 4 ? 'a rook\'s worth of material' : gain >= 2.5 ? 'a piece' : 'material';
      // A piece you could simply take: name it ("their queen"), that is what you will remember.
      const victim = new Chess(p.fenBefore).get(bestUci.slice(2, 4));
      const free = victim && victim.color !== me && VAL[victim.type] >= 3 && p.uci.slice(2, 4) !== bestUci.slice(2, 4);
      out.headline = out.headline || (free ? `Missed: ${bestSan[0]} takes their ${NAME[victim.type]}` : `Missed a chance to win ${what}`);
      if (free) out.missedTake = true;
      // A free capture or a fork is a one-move idea, however long the engine line behind it is.
      let bm = { tags: [] }; try { bm = motifs(p.fenBefore, bestUci); } catch {}
      if (free || bm.tags.includes('fork')) out.horizon = 'now';
      out.why.push(`${bestSan[0]} would have won ${what}: ${describeBody(p.fenBefore, bestUci).toLowerCase()}`);
    }

    // 3. Practical alternative: a move almost as good that a human finds without deep calculation
    const myWin = l => winFor(l, me);
    const top = myWin(best);
    const good = (p.deep || []).filter(l => top - myWin(l) <= 4);
    const shallowTop = (p.shallow || []).slice(0, 2).map(l => l.pv[0]);
    const findable = good.find(l => shallowTop.includes(l.pv[0]));
    if (findable && findable.pv[0] !== bestUci) {
      out.practical = { uci: findable.pv[0], san: pvToSan(p.fenBefore, findable.pv, 1)[0], desc: describeBody(p.fenBefore, findable.pv[0]),
        note: `The engine's first choice ${bestSan[0]} needs deeper calculation. This one is almost as good and much easier to find.` };
    } else if (findable) {
      out.practical = { uci: bestUci, san: bestSan[0], desc: out.better.desc, note: 'This is a natural move you can find with a normal blunder check.' };
    } else {
      out.practical = { uci: bestUci, san: bestSan[0], desc: out.better.desc, note: 'This one is hard: it needs calculation a few moves deep. Focus on the idea, not the exact line.' };
    }
  }

  // 3b. Did you miss their threat? (they could already win something before your move, and your move did not stop it)
  const thr = opponentThreat(p.fenBefore, me);
  if (thr && ref?.pv?.[0] === thr.uci) {
    out.why.unshift(`Before your move, your opponent already threatened something: ${thr.text}. Your move did not deal with it.`);
    out.threat = thr; if (!out.tags.includes('allowed-mate')) out.tags.unshift('missed-threat');
  }

  // 4. No tactic found: positional explanation
  if (!out.why.length) {
    const played = motifs(p.fenBefore, p.uci);
    const b = new Chess(p.fenBefore); const pc = b.get(p.uci.slice(0, 2));
    const kingSq = SQS.find(s => { const x = b.get(s); return x && x.type === 'k' && x.color === me; });
    if (pc?.type === 'p' && kingSq && Math.abs(kingSq.charCodeAt(0) - p.uci.charCodeAt(0)) <= 1 && 'fgh'.includes(p.uci[0]) === 'fgh'.includes(kingSq[0])) {
      out.tags.push('king-safety');
      out.why.push('This pawn move loosens the shelter in front of your king. Those pawns can never move back, and the squares behind them become targets.');
    } else if (p.phase === 'opening' && pc?.type === 'q') {
      out.tags.push('opening');
      out.why.push('Bringing the queen out early lets your opponent develop with tempo by attacking it.');
    } else if (p.phase === 'opening') {
      out.tags.push('opening');
      out.why.push('No material is lost yet, but this falls behind in development or the centre.');
    } else if (p.phase === 'endgame') {
      out.tags.push('endgame');
      out.why.push('No material is lost right away, but this gives away the important part of the endgame (king activity, passed pawns or rook activity).');
    } else {
      out.tags.push('positional');
      out.why.push('Nothing is lost by force, but your position gets worse: the better move improves your pieces or keeps the pressure.');
    }
    // Replace the general sentence with the concrete reason when there is one.
    const concrete = (wd?.points || []).filter(t => !t.startsWith('The engine prefers'));
    if (concrete.length) {
      out.why = concrete; out.headline = wd.headline;
      const t = wd.tags.includes('king') ? 'king-safety' : p.phase === 'opening' && wd.tags.some(x => ['tempo', 'development', 'centre'].includes(x)) ? 'opening' : null;
      if (t) out.tags = [t, ...out.tags.filter(x => x !== 'positional' && x !== t)];
    }
    out.headline = out.headline || (p.cls === 'blunder' ? 'Big positional mistake' : 'Not the best plan');
    if (played.tags.includes('sac')) out.why.unshift('This piece can just be taken.');
  }

  // 5. Clock context
  if (p.clockLeft !== null && p.initialTime && p.clockLeft < Math.max(10, p.initialTime * 0.1)) out.tags.push('time');
  else if (p.timeSpent !== null && p.timeSpent < 3 && p.initialTime >= 180 && p.loss >= 15) {
    out.tags.push('rushed');
    out.why.push(`You spent only ${p.timeSpent.toFixed(1)}s on this move.`);
  }
  if (p.phase === 'endgame' && !out.tags.includes('endgame')) out.tags.push('endgame');
  out.tags = [...new Set(out.tags)];
  out.tip = TAGS[out.tags[0]]?.tip;
  out.focus = TAGS[out.tags[0]]?.label;
  return out;
}
