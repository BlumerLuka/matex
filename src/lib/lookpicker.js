// Board look picker: board colours, piece design and highlight colour, with a live preview board.
// Used on the profile page and in onboarding.
import { $, $$, esc, icon } from '../ui.js';
import { profile, saveProfile, BOARDS, PIECES, HIGHLIGHTS, boardImage, pieceUrl, hlColor } from './profile.js';
import { createBoard } from './board.js';

const PREVIEW_FEN = 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';

export function lookPicker(el) {
  let p = profile();
  el.innerHTML = `<div class="look">
    <div class="look-prev"><div id="lp-board"></div></div>
    <div class="stack lg grow" style="min-width:0">
      <div><div class="label" style="margin-bottom:8px">Board</div><div class="board-pick" id="lp-b">${BOARDS.map((b, i) => `<button data-b="${i}" title="${esc(b[0])}"><span class="sw" style="background:${boardImage(b[1], b[2])} center/cover"></span>${esc(b[0])}</button>`).join('')}
        <button data-b="-1" title="Your own colours"><span class="sw" style="display:grid;place-items:center;background:var(--surf2)">${icon('plus', 'sm')}</span>Custom</button></div>
        <div class="row ${p.board === -1 ? '' : 'hidden'}" id="lp-custom" style="margin-top:8px"><label class="row small muted">Light <input type="color" id="lp-cl" value="${p.customLight || '#e8e8e8'}"/></label><label class="row small muted">Dark <input type="color" id="lp-cd" value="${p.customDark || '#6a6a6a'}"/></label></div></div>
      <div><div class="label" style="margin-bottom:8px">Pieces</div><div class="piece-pick" id="lp-p">${PIECES.map(([id, name]) => `<button data-p="${id}" title="${esc(name)}"><span class="pp"><img src="${pieceUrl(id, 'w', 'N')}" alt=""/><img src="${pieceUrl(id, 'b', 'Q')}" alt=""/></span>${esc(name)}</button>`).join('')}</div></div>
      <div><div class="label" style="margin-bottom:8px">Highlight colour <span class="xs muted" style="text-transform:none;letter-spacing:0;font-weight:500">for the last move and the selected piece</span></div>
        <div class="hl-pick" id="lp-h">${HIGHLIGHTS.map(([n, c], i) => `<button data-h="${i}" title="${esc(n)}" style="--c:${c}"><i></i></button>`).join('')}
          <label class="hl-custom ${p.hl === -1 ? 'on' : ''}" title="Your own colour"><input type="color" id="lp-hc" value="${p.customHl || '#5b9bd5'}"/>${icon('plus', 'sm')}</label></div></div>
    </div></div>`;
  const board = createBoard($('#lp-board', el), { orientation: 'white', silent: true });
  const paint = () => {
    p = profile();
    board.set({ fen: PREVIEW_FEN, lastMove: ['f1', 'c4'] });
    board.cg.selectSquare?.('f3');
    $$('#lp-b button', el).forEach(b => b.classList.toggle('on', +b.dataset.b === p.board));
    $$('#lp-p button', el).forEach(b => b.classList.toggle('on', b.dataset.p === (p.pieces || 'cburnett')));
    $$('#lp-h button', el).forEach(b => b.classList.toggle('on', +b.dataset.h === p.hl));
    $('.hl-custom', el).classList.toggle('on', p.hl === -1);
    $('.hl-custom', el).style.setProperty('--c', p.hl === -1 ? hlColor(p) : 'transparent');
    $('#lp-custom', el).classList.toggle('hidden', p.board !== -1);
  };
  $$('#lp-b button', el).forEach(b => b.onclick = () => { const i = +b.dataset.b; saveProfile(i === -1 ? { board: -1, customLight: $('#lp-cl', el).value, customDark: $('#lp-cd', el).value } : { board: i }); paint(); });
  ['lp-cl', 'lp-cd'].forEach(id => $('#' + id, el).addEventListener('input', () => { saveProfile({ board: -1, customLight: $('#lp-cl', el).value, customDark: $('#lp-cd', el).value }); paint(); }));
  $$('#lp-p button', el).forEach(b => b.onclick = () => { saveProfile({ pieces: b.dataset.p }); paint(); });
  $$('#lp-h button', el).forEach(b => b.onclick = () => { saveProfile({ hl: +b.dataset.h }); paint(); });
  $('#lp-hc', el).addEventListener('input', e => { saveProfile({ hl: -1, customHl: e.target.value }); paint(); });
  paint();
}

export const PIECE_CREDITS = PIECES.map(([, n, c]) => `${n}: ${c}`).join(' · ');
