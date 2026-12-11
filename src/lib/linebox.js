// Step-through viewer for a commented line on a board.
import { $, $$, esc } from '../ui.js';
import { sanLine } from './board.js';
export function lineBox(el, board, { fen, moves, intro = '', arrows = [], orientation }) {
  let i = 0;
  const start = fen;
  const numbered = sanLine(start, moves.map(m => m.san)).split(' ');
  // map each move to its display text (with move numbers)
  const labels = []; let k = 0;
  for (const tok of numbered) { if (/^\d+\./.test(tok)) { labels[k] = (labels[k] || '') + tok + ' '; } else { labels[k] = (labels[k] || '') + tok; k++; } }
  el.innerHTML = `<div class="line-moves">${moves.map((m, j) => `<span data-j="${j + 1}">${esc(labels[j])}</span>`).join(' ')}</div>
    <div class="comment" style="margin-top:.6rem"></div>
    <div class="ctrls"><button data-a="first">⏮</button><button data-a="prev">◀</button><button data-a="next" class="primary">▶ Next move</button><button data-a="last">⏭</button></div>`;
  const show = () => {
    const m = moves[i - 1];
    board.set({ fen: i ? m.fen : start, lastMove: m ? [m.from, m.to] : undefined, orientation, shapes: i === 0 ? arrows.map(a => ({ orig: a[0], dest: a[1], brush: a[2] || 'green' })) : [] });
    $$('.line-moves span', el).forEach(s => s.classList.toggle('cur', +s.dataset.j === i));
    $('.comment', el).innerHTML = i === 0 ? (intro ? esc(intro) : '<span class="muted">Press ▶ (or the → key) to play through the moves.</span>') : (m.comment ? esc(m.comment) : '<span class="muted">…</span>');
  };
  const go = a => { i = a === 'first' ? 0 : a === 'prev' ? Math.max(0, i - 1) : a === 'next' ? Math.min(moves.length, i + 1) : moves.length; show(); };
  $$('[data-a]', el).forEach(b => b.addEventListener('click', () => go(b.dataset.a)));
  $$('.line-moves span', el).forEach(s => s.addEventListener('click', () => { i = +s.dataset.j; show(); }));
  const key = e => { if (!el.isConnected) return document.removeEventListener('keydown', key); if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return; if (e.key === 'ArrowRight') go('next'); if (e.key === 'ArrowLeft') go('prev'); };
  document.addEventListener('keydown', key);
  show();
  return { destroy: () => document.removeEventListener('keydown', key), goto: n => { i = n; show(); } };
}
