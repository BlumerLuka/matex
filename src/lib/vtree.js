// Variation tree for free exploration: on the analysis board and inside a game review.
// A node is a position plus the move that led to it. Every node gets a Stockfish check.
import { Chess } from 'chess.js';
import { evalPosition, winFor, expPts, EP } from './analysis.js';
import { describeBody } from './explain.js';
import { esc, badge } from '../ui.js';

let seq = 0;
export const makeNode = (fen, mv = null, parent = null) => ({ id: 'n' + ++seq, fen, san: mv?.san, uci: mv ? mv.from + mv.to + (mv.promotion || '') : null, from: mv?.from, to: mv?.to, parent, children: [], ev: null, verdict: null });

// Play a move from node n. Reuses an existing child with the same move.
export function playFrom(n, mv, fenAfter) {
  const uci = mv.from + mv.to + (mv.promotion || '');
  let c = n.children.find(x => x.uci === uci);
  if (!c) { c = makeNode(fenAfter, mv, n); n.children.push(c); }
  return c;
}
export const turnOf = fen => fen.split(' ')[1];
export const moveNo = fen => +fen.split(' ')[5] || 1;
export const label = n => `${moveNo(n.parent.fen)}${turnOf(n.parent.fen) === 'w' ? '.' : '...'} ${n.san}`;
export function pathTo(n) { const p = []; for (let x = n; x?.parent; x = x.parent) p.unshift(x); return p; }

// Evaluate a node (and its parent if needed), then judge the move that led to it.
export async function analyseNode(n, { depth = 16, parentEv } = {}) {
  if (!n.ev) n.ev = await evalPosition(n.fen, { depth, multipv: 2, movetime: 2500 });
  const pev = parentEv || n.parent?.ev;
  if (n.parent && !pev) { n.parent.ev = await evalPosition(n.parent.fen, { depth, multipv: 2, movetime: 2500 }); }
  const P = parentEv || n.parent?.ev;
  if (n.parent && P?.lines?.[0]) {
    const me = turnOf(n.parent.fen);
    const best = P.lines[0];
    const before = winFor(best, me), after = n.ev.terminal === 'mate' ? 100 : winFor(n.ev.lines[0], me);
    const drop = Math.max(0, before - after);
    const isBest = best.pv?.[0] === n.uci;
    // Same bands as the game review (chess.com style expected points).
    const ep = Math.max(0, expPts(best, me) - (n.ev.terminal === 'mate' ? 100 : expPts(n.ev.lines[0], me)));
    const cls = isBest || ep < 0.3 ? 'best' : ep < EP.excellent ? 'excellent' : ep < EP.good ? 'good' : ep < EP.inaccuracy ? 'inaccuracy' : ep < EP.mistake ? 'mistake' : 'blunder';
    let bestSan = null; try { const c = new Chess(n.parent.fen); bestSan = c.move({ from: best.pv[0].slice(0, 2), to: best.pv[0].slice(2, 4), promotion: best.pv[0][4] }).san; } catch {}
    n.verdict = { cls, drop, bestUci: best.pv?.[0], bestSan, bestDesc: best.pv?.[0] ? describeBody(n.parent.fen, best.pv[0]) : '', desc: describeBody(n.parent.fen, n.uci) };
  }
  return n;
}
export function replySan(n) {
  const u = n.ev?.lines?.[0]?.pv?.[0]; if (!u) return null;
  try { const c = new Chess(n.fen); const m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); return { san: m.san, uci: u, desc: describeBody(n.fen, u) }; } catch { return null; }
}

// Render a line starting at node n: main continuation plus (side variations) in brackets, like lichess.
export function lineHtml(n, cur, first = true) {
  let s = '';
  let x = n, forceNo = first;
  while (x) {
    const w = turnOf(x.parent.fen) === 'w';
    const no = w ? `${moveNo(x.parent.fen)}.` : forceNo ? `${moveNo(x.parent.fen)}...` : '';
    s += `<span class="vm ${x === cur ? 'cur' : ''}" data-n="${x.id}">${no ? `<i>${no}</i>` : ''}${esc(x.san)}${x.verdict && ['inaccuracy', 'mistake', 'blunder'].includes(x.verdict.cls) ? badge(x.verdict.cls) : ''}</span> `;
    forceNo = false;
    const p = x.parent;
    if (p.children[0] === x && p.children.length > 1) {
      // siblings of x shown after x
      for (const sib of p.children.slice(1)) s += `<span class="vv">(${lineHtml(sib, cur, true)})</span> `;
      forceNo = true;
    }
    x = x.children[0];
  }
  return s;
}
export function findNode(root, id) {
  const st = [root];
  while (st.length) { const x = st.pop(); if (x.id === id) return x; st.push(...x.children); }
  return null;
}
