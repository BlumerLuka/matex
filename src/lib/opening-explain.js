// Plain-English reasons for opening moves: opening principles on top of the tactical motifs from explain.js.
import { Chess } from 'chess.js';
import { motifs, isHanging, NAME, VAL } from './explain.js';

const CENTER = ['d4', 'e4', 'd5', 'e5'];
const FILES = 'abcdefgh';
const sqOf = (f, r) => (f >= 0 && f < 8 && r >= 1 && r <= 8 ? FILES[f] + r : null);
const list = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1));
const SIDE = { w: 'White', b: 'Black' };

// Squares a piece on sq attacks (ignores pins), using chess.js attackers in reverse.
function attacks(c, sq) {
  const p = c.get(sq); if (!p) return [];
  const out = [];
  for (const f of FILES) for (let r = 1; r <= 8; r++) { const t = f + r; if (t !== sq && c.attackers(t, p.color).includes(sq)) out.push(t); }
  return out;
}
// A bishop, rook or queen on sq pins an enemy piece to something bigger behind it.
function pinFrom(c, sq) {
  const p = c.get(sq); if (!p || !'bqr'.includes(p.type)) return null;
  const dirs = [];
  if (p.type !== 'r') dirs.push([1, 1], [1, -1], [-1, 1], [-1, -1]);
  if (p.type !== 'b') dirs.push([1, 0], [-1, 0], [0, 1], [0, -1]);
  const f0 = FILES.indexOf(sq[0]), r0 = +sq[1];
  for (const [df, dr] of dirs) {
    let f = f0 + df, r = r0 + dr, first = null;
    while (sqOf(f, r)) {
      const t = c.get(sqOf(f, r));
      if (t) {
        if (t.color === p.color) break;
        if (!first) first = { sq: sqOf(f, r), ...t };
        else { if (first.type !== 'p' && first.type !== 'k' && (t.type === 'k' || VAL[t.type] > VAL[first.type])) return { piece: first, behind: t }; break; }
      }
      f += df; r += dr;
    }
  }
  return null;
}
const longDiag = sq => ['b2', 'g2', 'b7', 'g7'].includes(sq);

// fen = position before the move; prev = previous move (chess.js verbose) or null.
// Returns { text, tags } where tags are short labels like "Develops", "Centre", "Gambit".
export function explainOpeningMove(fen, san, prev, ply) {
  const c = new Chess(fen); const side = c.turn(); const who = SIDE[side];
  const before = new Chess(fen);
  let m; try { m = c.move(san); } catch { return { text: '', tags: [] }; }
  const { tags: mt = [], info = {} } = motifs(fen, m.from + m.to + (m.promotion || ''));
  const out = []; const tags = new Set();
  const home = side === 'w' ? '1' : '8';
  const hangs = !m.captured && isHanging(c, m.to) && !c.inCheck();
  const recapture = prev && prev.captured && prev.to === m.to;

  if (mt.includes('mate')) return { text: 'Checkmate. A classic opening trap.', tags: ['Trap'] };

  // Castling
  if (m.flags.includes('k') || m.flags.includes('q')) {
    tags.add('King safety');
    out.push(`Castles ${m.flags.includes('k') ? 'kingside' : 'queenside'}: the king gets to safety behind its pawns and the rook comes toward the centre.`);
    if (m.flags.includes('q')) out.push('With kings on opposite sides, both players often attack with pawns.');
    return { text: out.join(' '), tags: [...tags] };
  }

  // Captures
  if (m.captured) {
    const what = NAME[m.captured];
    if (recapture) { out.push(`Takes back on ${m.to}, so material stays level.`); tags.add('Recapture'); }
    else if (prev && prev.piece === 'p' && prev.to === m.to && isHanging(before, m.to)) { out.push(`Accepts the offer and takes the ${what}.`); tags.add('Takes the gambit'); }
    else if (mt.includes('free-capture')) { out.push(`Takes ${what === 'pawn' ? 'a pawn' : 'the ' + what} on ${m.to}.`); tags.add('Wins material'); }
    else if (VAL[m.piece] > VAL[m.captured] + 1 && c.attackers(m.to, side === 'w' ? 'b' : 'w').length) { out.push(`Gives up the ${NAME[m.piece]} for ${what === 'pawn' ? 'a pawn' : 'the ' + what} on ${m.to}. A sacrifice: the point is to drag the king out or open lines.`); tags.add('Sacrifice'); }
    else { out.push(`Captures the ${what} on ${m.to}${c.attackers(m.to, side === 'w' ? 'b' : 'w').length ? '. The opponent will usually take back' : ''}.`); tags.add('Trade'); }
    if (m.piece === 'p' && m.captured === 'p' && 'cdef'.includes(m.from[0]) && !'de'.includes(m.to[0])) out.push('The pawn moves away from the centre, which opens a file.');
    if (m.piece === 'p' && m.captured === 'p' && 'cf'.includes(m.from[0]) && 'de'.includes(m.to[0])) out.push('A wing pawn is traded for a centre pawn, which is usually a good deal.');
    if (m.piece === 'q' && ply <= 8) out.push('The queen comes out early. It may get chased, so the opponent can gain time.');
  }

  // Pawn moves
  if (m.piece === 'p' && !m.captured) {
    const all = attacks(c, m.to).filter(s => CENTER.includes(s));
    const sup = all.filter(s => c.get(s)?.color === side && c.get(s)?.type === 'p');
    const ctrl = all.filter(s => !sup.includes(s));
    const advance = (side === 'w' ? +m.from[1] >= 4 : +m.from[1] <= 5);
    if (advance) { out.push(`Pushes forward to gain space and take ${list(attacks(c, m.to).filter(s => !c.get(s) || c.get(s).color !== side).slice(0, 2)) || 'squares'} away from the opponent's pieces.`); tags.add('Space'); }
    else if (CENTER.includes(m.to)) { out.push(`Puts a pawn in the centre on ${m.to}${ctrl.length ? ` and controls ${list(ctrl)}` : ''}.`); tags.add('Centre'); }
    else if (ctrl.length) { out.push(`Fights for the centre from the side: the pawn controls ${list(ctrl)}.`); tags.add('Centre'); }
    if (sup.length && !advance) { out.push(`${out.length ? 'It supports' : 'Supports'} the pawn on ${list(sup)}, keeping the centre solid.`); tags.add('Solid'); }
    // What the pawn move unlocks
    const opens = [];
    if (m.from === (side === 'w' ? 'e2' : 'e7')) opens.push('the queen and the ' + (side === 'w' ? 'f1' : 'f8') + ' bishop');
    if (m.from === (side === 'w' ? 'd2' : 'd7')) opens.push('the ' + (side === 'w' ? 'c1' : 'c8') + ' bishop');
    if (m.from === (side === 'w' ? 'g2' : 'g7') && m.to[1] === (side === 'w' ? '3' : '6')) { out.push(`Prepares to fianchetto the bishop on ${side === 'w' ? 'g2' : 'g7'}, where it looks down the long diagonal.`); tags.add('Fianchetto'); }
    if (m.from === (side === 'w' ? 'b2' : 'b7') && m.to[1] === (side === 'w' ? '3' : '6')) { out.push(`Prepares to fianchetto the bishop on ${side === 'w' ? 'b2' : 'b7'}, aiming at the long diagonal.`); tags.add('Fianchetto'); }
    if (opens.length && !out.length) out.push(`Opens a path for ${list(opens)}.`);
    else if (opens.length) out.push(`It also frees ${list(opens)}.`);
    // c-pawn support for d-pawn
    const dHome = c.get(side === 'w' ? 'd2' : 'd7')?.type === 'p';
    if (!advance && m.to[0] === 'c' && m.to[1] === (side === 'w' ? '3' : '6') && dHome) { out.push(`Prepares ${side === 'w' ? 'd4' : '...d5'} with pawn support, so a pawn can take back if it gets captured.`); tags.add('Prepares'); }
    // Small useful moves on the edge
    const keep = attacks(c, m.to).filter(s => !c.get(s));
    if (!out.length && 'ah'.includes(m.to[0]) && keep.length) {
      out.push(`A small but useful move: it keeps enemy pieces off ${list(keep)}${m.to[0] === 'a' ? ' and can prepare a queenside pawn push' : ''}.`); tags.add('Prophylaxis');
    }
    if (!out.length && m.to[0] === 'f') { out.push(`Takes space on the kingside and supports the fight for ${side === 'w' ? 'e5' : 'e4'}.`); tags.add('Space'); }
    if (!out.length && m.to[0] === 'b' && Math.abs(+m.to[1] - +m.from[1]) === 2) { out.push('Grabs space on the queenside.'); tags.add('Space'); }
  }

  // Piece moves
  if (m.piece !== 'p' && m.piece !== 'k' && !m.captured) {
    const develops = m.from[1] === home && (m.piece === 'n' || m.piece === 'b');
    const ctrl = attacks(c, m.to).filter(s => CENTER.includes(s));
    if (develops) {
      tags.add('Develops');
      if (m.piece === 'n') {
        if ('ah'.includes(m.to[0])) out.push(`Develops the knight to the edge. It is a slower route, but it can come back into play later.`);
        else out.push(`Develops the knight toward the centre${ctrl.length ? `, where it controls ${list(ctrl)}` : ''}.`);
      } else if (longDiag(m.to)) { out.push('Develops the bishop on the long diagonal (a fianchetto), where it puts pressure on the centre from a distance.'); tags.add('Fianchetto'); }
      else if (m.to[1] === (side === 'w' ? '2' : '7')) out.push('Develops the bishop to a quiet, safe square.');
      else out.push(`Develops the bishop to an active diagonal${ctrl.length ? `, where it controls ${list(ctrl)}` : ''}.`);
    } else if (m.piece === 'q' && m.from === (side === 'w' ? 'd1' : 'd8')) {
      out.push(ply <= 6 ? 'Brings the queen out early. It can be chased, so this must have a concrete point.' : 'Brings the queen into the game and connects the rooks.');
      tags.add('Queen');
    } else if (m.piece === 'r') {
      out.push(`Puts the rook on the ${m.to[0]}-file${mt.includes('open-file') ? ', which is open' : ''}, where it supports the centre.`); tags.add('Rook');
    } else if (m.from[1] !== home && (side === 'w' ? +m.to[1] < +m.from[1] : +m.to[1] > +m.from[1])) {
      out.push(`Retreats the ${NAME[m.piece]} to a safer square${ctrl.length ? ` from where it still eyes ${list(ctrl)}` : ''}.`); tags.add('Regroups');
    } else if (!develops) {
      out.push(`Moves the ${NAME[m.piece]} again to a better square${ctrl.length ? `, eyeing ${list(ctrl)}` : ''}.`); tags.add('Improves');
    }
    // Weak f7 / f2
    const f7 = side === 'w' ? 'f7' : 'f2';
    if (attacks(c, m.to).includes(f7) && (m.piece === 'b' || m.piece === 'n' || m.piece === 'q')) out.push(`It aims at ${f7}, the weak square next to the ${side === 'w' ? 'black' : 'white'} king that only the king defends.`);
  }

  // Pins, threats, checks, gambits
  const pin = pinFrom(c, m.to);
  if (pin) { out.push(`Pins the ${NAME[pin.piece.type]} on ${pin.piece.sq}: it cannot move without exposing the ${NAME[pin.behind.type]}.`); tags.add('Pin'); }
  if (mt.includes('fork')) { out.push(`Attacks two pieces at once (a fork).`); tags.add('Fork'); }
  else if (mt.includes('threat') && info.threat && !pin) {
    const t = info.threat;
    if (m.piece === 'p') { out.push(`Attacks the ${NAME[t.type]} on ${t.sq} with a pawn, so it must move and ${side === 'w' ? 'White' : 'Black'} gains time.`); tags.add('Gains time'); }
    else if (t.type !== 'p' || isHanging(c, t.sq)) { out.push(`Attacks the ${NAME[t.type]} on ${t.sq}.`); tags.add('Attacks'); }
  } else if (m.piece === 'p' && mt.includes('pawn-break') && !m.captured) { out.push(`Challenges the pawn on ${info.breakAt}.`); tags.add('Challenge'); }
  else if (m.piece !== 'p' && !m.captured && !mt.includes('threat') && !pin) {
    const eyed = attacks(c, m.to).map(sq => ({ sq, p: c.get(sq) })).find(x => x.p && x.p.color !== side && x.p.type !== 'p' && x.p.type !== 'k');
    if (eyed) {
      const guards = attacks(c, eyed.sq).map(sq => ({ sq, p: c.get(sq) })).find(x => x.p && x.p.color === eyed.p.color && x.p.type === 'p' && c.attackers(x.sq, side).length);
      out.push(`It puts pressure on the ${NAME[eyed.p.type]} on ${eyed.sq}${guards ? `, which defends the pawn on ${guards.sq}` : ''}.`); tags.add('Pressure');
    }
  }
  if (mt.includes('check')) { out.push('Gives check, so the opponent must answer it first.'); tags.add('Check'); }
  if (hangs && m.piece === 'p') { out.push(`The pawn can be taken: this is a gambit. ${who} offers it to gain time, open lines or pull an enemy pawn away from the centre.`); tags.add('Gambit'); }
  else if (hangs && m.piece !== 'p' && m.piece !== 'k') { out.push(`The ${NAME[m.piece]} can be taken here, so this only works for concrete tactical reasons.`); tags.add('Sharp'); }
  if (mt.includes('defends') && info.defended) out.push(`It also protects the ${NAME[info.defended.type]} on ${info.defended.sq}.`);

  // Castling preparation
  const kHome = side === 'w' ? 'e1' : 'e8';
  if (c.get(kHome)?.type === 'k' && (m.from === (side === 'w' ? 'f1' : 'f8') || m.from === (side === 'w' ? 'g1' : 'g8'))) {
    const between = side === 'w' ? ['f1', 'g1'] : ['f8', 'g8'];
    const rights = c.getCastlingRights?.(side);
    if (between.every(s => !c.get(s)) && (!rights || rights.k)) { out.push('Now the way is clear to castle kingside.'); tags.add('Prepares castling'); }
  }
  if (!out.length) out.push('A quiet move that improves the position and keeps options open.');
  return { text: out.join(' ').replace(/\s+/g, ' ').trim(), tags: [...tags].slice(0, 3) };
}

export const evalWords = s => {
  if (!s) return '';
  if (s.mate != null) return s.mate > 0 ? 'White has a forced mate' : 'Black has a forced mate';
  const v = s.cp, a = Math.abs(v), w = v > 0 ? 'White' : 'Black';
  if (a <= 30) return 'About equal';
  if (a <= 80) return `${w} is slightly better`;
  if (a <= 180) return `${w} is better`;
  if (a <= 400) return `${w} is clearly better`;
  return `${w} is winning`;
};
