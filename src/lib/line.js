// Parse a PGN-style movetext ("1. e4 c6 {comment} 2. d4 d5") from a start FEN.
// Returns { moves: [{san, from, to, promotion, fen, comment}], error }.
import { Chess } from 'chess.js';

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export function tokenize(text) {
  const tokens = [];
  const re = /\{([^}]*)\}|(\S+)/g;
  let m;
  while ((m = re.exec(text || ''))) {
    if (m[1] !== undefined) tokens.push({ comment: m[1].trim() });
    else {
      let t = m[2];
      if (/^\d+\.+$/.test(t)) continue;           // "12." or "12..."
      t = t.replace(/^\d+\.+/, '');               // "12.e4"
      if (!t || /^(1-0|0-1|1\/2-1\/2|\*)$/.test(t)) continue;
      tokens.push({ san: t.replace(/[!?]+$/, '') });
    }
  }
  return tokens;
}

export function parseLine(fen, text) {
  const chess = new Chess(fen && fen !== 'start' ? fen : START_FEN);
  const moves = [];
  let intro = '';
  for (const t of tokenize(text)) {
    if (t.comment !== undefined) {
      if (moves.length) moves[moves.length - 1].comment = ((moves[moves.length - 1].comment || '') + ' ' + t.comment).trim();
      else intro = (intro + ' ' + t.comment).trim();
      continue;
    }
    let mv;
    try { mv = chess.move(t.san); } catch (e) { mv = null; }
    if (!mv) return { moves, intro, error: `Illegal move "${t.san}" after ${moves.map(m => m.san).join(' ') || '(start)'} in ${chess.fen()}` };
    moves.push({ san: mv.san, from: mv.from, to: mv.to, promotion: mv.promotion, fen: chess.fen(), comment: '' });
  }
  return { moves, intro };
}
