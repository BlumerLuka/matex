// Turns an opening's lines into one move tree, so every position shows all the ways it can continue.
import { Chess } from 'chess.js';
import { parseLine, START_FEN } from './line.js';
import { PN_CLASS } from './board.js';

export function buildTree(o) {
  const root = { san: null, fen: START_FEN, ply: 0, children: [], parent: null, lines: [], comment: '' };
  const lines = (o.lines || []).map(l => ({ ...l, parsed: parseLine(START_FEN, l.moves) }));
  for (const l of lines) {
    let n = root; n.lines.push(l);
    for (const m of l.parsed.moves) {
      let c = n.children.find(x => x.san === m.san);
      if (!c) { c = { san: m.san, from: m.from, to: m.to, fen: m.fen, ply: n.ply + 1, children: [], parent: n, lines: [], comment: m.comment || '' }; n.children.push(c); }
      else if (!c.comment && m.comment) c.comment = m.comment;
      c.lines.push(l); n = c;
    }
  }
  return { root, lines };
}
export const pathOf = n => { const p = []; while (n?.san) { p.unshift(n); n = n.parent; } return p; };
export const keyOf = n => pathOf(n).map(x => x.san).join(' ');
export const moverOf = n => (n.ply % 2 === 1 ? 'white' : 'black'); // side that played node.san
export function nodeByKey(root, key) { let n = root; for (const s of key ? key.split(' ') : []) { n = n.children.find(c => c.san === s); if (!n) return null; } return n; }
// Positions where it is your move and your repertoire has an answer.
export function drillPositions(root, side) {
  const out = []; const want = side === 'white' ? 0 : 1;
  (function walk(n) { if (n.ply % 2 === want && n.children.length) out.push(n); n.children.forEach(walk); })(root);
  return out;
}
export const numbered = n => `${Math.ceil(n.ply / 2)}${n.ply % 2 ? '.' : '...'} ${n.san}`;

// Static board picture for cards.
export function miniBoard(fen, orientation = 'white') {
  const rows = fen.split(' ')[0].split('/');
  const cells = [];
  rows.forEach((row, r) => { let f = 0; for (const ch of row) { if (/\d/.test(ch)) { for (let k = 0; k < +ch; k++) cells.push([r, f++, null]); } else cells.push([r, f++, ch]); } });
  if (orientation === 'black') cells.reverse();
  return `<div class="mini-board cg-wrap" style="background:var(--board-img) center/cover">${cells.map(([, , p]) => `<div>${p ? `<piece class="${PN_CLASS[p.toLowerCase()]} ${p === p.toUpperCase() ? 'white' : 'black'}"></piece>` : ''}</div>`).join('')}</div>`;
}
export function commonPrefixFen(lines) {
  if (!lines.length) return START_FEN;
  const ms = lines.map(l => l.parsed.moves);
  let k = 0; while (ms.every(m => m[k] && m[k].san === ms[0][k].san)) k++;
  return k ? ms[0][k - 1].fen : START_FEN;
}
export const legalSan = (fen, uci) => { try { return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' }); } catch { return null; } };
