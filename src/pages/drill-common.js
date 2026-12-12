// Shared bits for the drills: puzzle data, page layout, feedback line, timers and click-to-move on a board
// whose pieces do not match the position in the learner's head (blindfold, calculation, tap drills).
import { Chess } from 'chess.js';
import { $, html, icon, esc } from '../ui.js';
import { play } from '../lib/sound.js';

let DATA = null;
export const loadPuzzles = () => DATA || (DATA = fetch(`${import.meta.env.BASE_URL}puzzles.json`).then(r => r.json()).catch(e => { DATA = null; throw e; }));
export const EMPTY = '8/8/8/8/8/8/8/8 w - - 0 1';
export const solverOf = fen => (fen.split(' ')[1] === 'w' ? 'black' : 'white');
export const sideName = c => (c === 'white' || c === 'w' ? 'White' : 'Black');

// Page frame: back link, a board column and a side panel. Returns the elements.
export function frame(app, { title, sub = '' }) {
  html(app, `<a class="crumb" href="#/drills">${icon('chevLeft', 'sm')}Drills</a>
    <div class="play dr-play">
      <div class="bcol"><div class="player"><span class="turn" id="dturn"></span><span id="dtag"></span></div><div id="dboard"></div><div class="player"><span class="small muted" id="dmeta"></span></div></div>
      <div class="side"><div class="card panel-fill dr-panel" id="dpanel"><div class="dr-head"><h2>${esc(title)}</h2>${sub ? `<p class="small muted">${sub}</p>` : ''}</div><div id="dbody" class="dr-body"></div></div></div>
    </div>`);
  return { boardEl: $('#dboard', app), panel: $('#dpanel', app), body: $('#dbody', app), turnEl: $('#dturn', app), tagEl: $('#dtag', app), metaEl: $('#dmeta', app) };
}
export function setTurn(el, color, txt) {
  el.innerHTML = color ? `<i style="background:${color === 'white' ? '#e8ebef' : '#2b2f35'}"></i>${esc(txt || `${sideName(color)} to move`)}` : '';
}
// Feedback line inside a container with an #fb element. cls: ok | bad | warn | ''.
export function feedback(root, s, cls = '') {
  const el = $('#fb', root); if (!el) return;
  if (cls === 'bad') play('error');
  el.innerHTML = s ? `<div class="fb ${cls} fade-in">${icon(cls === 'ok' ? 'check' : cls === 'bad' ? 'x' : 'info', 'sm')}<span>${s}</span></div>` : '';
}
// Timers that stop when the page is gone.
export function timers() {
  const ts = new Set(); let alive = true;
  return {
    later(f, ms) { const t = setTimeout(() => { ts.delete(t); if (alive) f(); }, ms); ts.add(t); return t; },
    every(f, ms) { const t = setInterval(() => { if (alive) f(); }, ms); ts.add(t); return t; },
    wait(ms) { return new Promise(r => this.later(r, ms)); },
    clear() { ts.forEach(t => { clearTimeout(t); clearInterval(t); }); ts.clear(); },
    get alive() { return alive; },
    stop() { alive = false; this.clear(); },
  };
}

// Click-to-move against a position only the learner sees in their head.
// getFen(): the real position; onMove(from, to): a legal move was picked; extra(): other shapes to keep on the board.
// onIllegal(msg): a click that does not make sense.
export function picker(board, { getFen, onMove, extra = () => [], onIllegal = () => {} }) {
  let sel = null, on = false;
  const draw = () => board.shapes([...extra(), ...(sel ? [{ orig: sel, brush: 'yellow' }] : [])]);
  board.cg.set({ events: { select: key => {
    if (!on) return;
    let c; try { c = new Chess(getFen()); } catch { return; }
    const p = c.get(key), mine = p && p.color === c.turn();
    if (sel && sel !== key) {
      const legal = c.moves({ square: sel, verbose: true }).some(m => m.to === key);
      if (legal) { const f = sel; sel = null; draw(); onMove(f, key); return; }
      if (mine) { sel = key; draw(); return; }
      sel = null; draw(); onIllegal('That move is not legal here.'); return;
    }
    if (sel === key) { sel = null; draw(); return; }
    if (mine) { sel = key; draw(); return; }
    onIllegal(p ? `That is not your piece. ${c.turn() === 'w' ? 'White' : 'Black'} is to move.` : 'There is no piece on that square.');
  } } });
  return {
    enable(v = true) { on = v; if (!v) sel = null; draw(); },
    reset() { sel = null; draw(); },
    redraw: draw,
  };
}
// Tap squares (no moves): onTap(square).
export function tapper(board, onTap) {
  let on = false;
  board.cg.set({ events: { select: key => { if (on) onTap(key); } } });
  return { enable(v = true) { on = v; } };
}
// Numbered SAN list: "1. e4 e5 2. Nf3". Each item can carry a class.
export function moveListHtml(fen, sans, classes = []) {
  const parts = fen.split(' '); let n = +parts[5] || 1; let white = parts[1] === 'w'; const out = [];
  sans.forEach((s, i) => {
    const cls = classes[i] ? ` ${classes[i]}` : '';
    if (white) out.push(`<span class="dr-n">${n}.</span><span class="dr-m${cls}">${esc(s)}</span>`);
    else { if (i === 0) out.push(`<span class="dr-n">${n}...</span>`); out.push(`<span class="dr-m${cls}">${esc(s)}</span>`); n++; }
    white = !white;
  });
  return out.join('');
}
// Stats helper: a small labelled number.
export const stat = (label, value, id = '') => `<div class="dr-stat"><span class="xs muted">${esc(label)}</span><b${id ? ` id="${id}"` : ''}>${value}</b></div>`;
