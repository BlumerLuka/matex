// Step-through viewer for a commented line on a board.
import { $, $$, esc, icon, scrollInto } from '../ui.js';
import { sanLine } from './board.js';
export function lineBox(el, board, { fen, moves, intro = '', arrows = [], marks = [], orientation }) {
  let i = 0;
  const start = fen;
  const numbered = sanLine(start, moves.map(m => m.san)).split(' ');
  const labels = []; let k = 0;
  for (const tok of numbered) { if (/^\d+\./.test(tok)) labels[k] = (labels[k] || '') + tok + ' '; else { labels[k] = (labels[k] || '') + tok; k++; } }
  el.innerHTML = `<div class="line-moves scroll" style="max-height:72px">${moves.map((m, j) => `<span data-j="${j + 1}">${esc(labels[j])}</span>`).join(' ')}</div>
    <div class="comment small" style="margin:var(--s3) 0;min-height:44px"></div>
    <div class="row"><button class="btn" data-a="first" title="Start">${icon('first')}</button><button class="btn" data-a="prev" title="Back">${icon('chevLeft')}</button><button class="btn pri" data-a="next">Next move${icon('chevRight', 'sm')}</button><button class="btn" data-a="last" title="End">${icon('last')}</button></div>`;
  const show = () => {
    const m = moves[i - 1];
    board.set({ fen: i ? m.fen : start, lastMove: m ? [m.from, m.to] : undefined, orientation, shapes: i === 0 ? [...arrows.map(a => ({ orig: a[0], dest: a[1], brush: a[2] || 'green' })), ...marks.map(m => ({ orig: m, brush: 'yellow' }))] : [] });
    $$('.line-moves span', el).forEach(s => { const j = +s.dataset.j; s.className = j === i ? 'cur' : j < i ? 'past' : 'future'; });
    const cur = $('.line-moves .cur', el); if (cur) scrollInto($('.line-moves', el), cur);
    $('.comment', el).innerHTML = i === 0 ? (intro ? esc(intro) : '<span class="muted">Press Next move, or the right arrow key, to play through the moves.</span>') : m.comment ? esc(m.comment) : '';
  };
  const go = a => { i = a === 'first' ? 0 : a === 'prev' ? Math.max(0, i - 1) : a === 'next' ? Math.min(moves.length, i + 1) : moves.length; show(); };
  $$('[data-a]', el).forEach(b => b.addEventListener('click', () => go(b.dataset.a)));
  $$('.line-moves span', el).forEach(s => s.addEventListener('click', () => { i = +s.dataset.j; show(); }));
  const key = e => {
    if (!el.isConnected) return document.removeEventListener('keydown', key);
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    const a = { ArrowRight: 'next', ArrowLeft: 'prev', ArrowUp: 'first', ArrowDown: 'last' }[e.key];
    if (a) { e.preventDefault(); go(a); }
  };
  document.addEventListener('keydown', key);
  show();
  return { destroy: () => document.removeEventListener('keydown', key), goto: n => { i = n; show(); } };
}
