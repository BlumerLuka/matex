import { Chessground } from 'chessground';
import { Chess } from 'chess.js';
import 'chessground/assets/chessground.base.css';
import 'chessground/assets/chessground.cburnett.css';
import { profile } from './profile.js';
import { moveSound } from './sound.js';

export const colorOf = fen => (fen.split(' ')[1] === 'w' ? 'white' : 'black');

function dests(fen) {
  const c = new Chess(fen); const d = new Map();
  for (const m of c.moves({ verbose: true })) { if (!d.has(m.from)) d.set(m.from, []); d.get(m.from).push(m.to); }
  return d;
}

// Wraps chessground. onMove(move) gets a chess.js verbose move (auto-queen promotion) and the board
// is NOT advanced by itself: the caller decides what to show next with set().
export function createBoard(el, { orientation = 'white', onMove, silent = false } = {}) {
  el.classList.add('board-wrap');
  const inner = document.createElement('div'); inner.className = 'cg-wrap-outer'; el.appendChild(inner);
  let fen = null;
  const cg = Chessground(inner, {
    orientation, coordinates: profile().coords, animation: { enabled: profile().animation, duration: 200 },
    highlight: { lastMove: true, check: true },
    movable: { free: false, color: undefined, showDests: true },
    premovable: { enabled: false },
    drawable: { enabled: true, visible: true, brushes: {
      green: { key: 'g', color: '#5fb36b', opacity: 0.85, lineWidth: 9 },
      red: { key: 'r', color: '#e5534b', opacity: 0.85, lineWidth: 9 },
      blue: { key: 'b', color: '#5b8fd6', opacity: 0.85, lineWidth: 9 },
      yellow: { key: 'y', color: '#e3a33b', opacity: 0.85, lineWidth: 9 },
      paleBlue: { key: 'pb', color: '#5b8fd6', opacity: 0.45, lineWidth: 7 },
      paleGreen: { key: 'pg', color: '#5fb36b', opacity: 0.45, lineWidth: 7 },
      paleRed: { key: 'pr', color: '#e5534b', opacity: 0.45, lineWidth: 7 },
      paleGrey: { key: 'pgr', color: '#9aa3ae', opacity: 0.4, lineWidth: 7 },
      purple: { key: 'm', color: '#a67fd6', opacity: 0.85, lineWidth: 9 },
    } },
  });
  cg.set({ movable: { events: { after: (from, to) => {
    const c = new Chess(fen); let mv;
    try { mv = c.move({ from, to, promotion: 'q' }); } catch { mv = null; }
    if (!mv) { api.set({ fen }); return; }
    onMove?.(mv, c.fen());
  } } } });
  const api = {
    cg,
    get fen() { return fen; },
    set({ fen: f, lastMove, orientation: o, interactive = false, shapes = [], sound = true }) {
      const prev = fen; fen = f;
      let c = null; try { c = new Chess(f); } catch {}
      // A sound for each new position reached by a move (not on the first draw, not on the same position).
      if (!silent && sound && prev && prev !== f && lastMove) moveSound(prev, f, !!c?.inCheck());
      const turn = colorOf(f);
      const can = !!c && (interactive === true || interactive === turn || interactive === 'both');
      cg.set({
        fen: f, turnColor: turn, lastMove, check: c?.inCheck() ? turn : false,
        ...(o ? { orientation: o } : {}),
        movable: { color: can ? turn : undefined, dests: can ? dests(f) : new Map() },
        drawable: { autoShapes: shapes },
      });
    },
    shapes(s) { cg.setAutoShapes(s || []); },
    flip() { cg.toggleOrientation(); },
    orientation() { return cg.state.orientation; },
  };
  return api;
}

// Arrow helpers. uci = 'e2e4'
export const arrow = (uci, brush = 'green') => ({ orig: uci.slice(0, 2), dest: uci.slice(2, 4), brush });
export const ring = (sq, brush = 'red') => ({ orig: sq, brush });

export function uciToSan(fen, uci) {
  try { return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || undefined }).san; } catch { return uci; }
}
export function pvToSan(fen, pv, max = 10) {
  const c = new Chess(fen); const out = [];
  for (const u of pv.slice(0, max)) { try { out.push(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || undefined }).san); } catch { break; } }
  return out;
}
// "12. Nf3 Nc6 13. Bb5" style string starting from fen
export function sanLine(fen, sans) {
  const parts = fen.split(' '); let n = +parts[5] || 1; let white = parts[1] === 'w'; const out = [];
  sans.forEach((s, i) => { if (white) out.push(`${n}. ${s}`); else { out.push(i === 0 ? `${n}... ${s}` : s); n++; } white = !white; });
  return out.join(' ');
}
export const PN_CLASS = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
