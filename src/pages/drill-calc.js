// Calculation trainer: the board does not move. Enter the whole line in your head (your moves and the
// replies) by clicking squares, then check it against the solution, which then plays out on the board.
import { $, $$, esc, icon, seg, bindSegs, leave } from '../ui.js';
import { play } from '../lib/sound.js';
import { createBoard } from '../lib/board.js';
import { store } from '../lib/store.js';
import { logActivity } from '../lib/activity.js';
import { pickNear, fensOf, tryMove, compareLine } from '../lib/drill-logic.js';
import { frame, loadPuzzles, feedback, timers, setTurn, solverOf, stat, picker, moveListHtml, EMPTY } from './drill-common.js';

const LEVEL = [{ value: '-400', label: 'Easier' }, { value: '-200', label: 'Normal' }, { value: '100', label: 'Harder' }];
const LEN = [{ value: '2', label: '2 moves' }, { value: '3', label: '3 or more' }];

export default function calcDrill(app) {
  const T = timers();
  const ui = frame(app, { title: 'Calculation', sub: 'The board stays still. Click in the whole line, your moves and their replies, then check it.' });
  const board = createBoard(ui.boardEl);
  let cfg = { lvl: store.get('drCalcLvl', '-200'), len: store.get('drCalcLen', '2') };
  let cur = null;
  const pick = picker(board, { getFen: () => (cur ? cur.lineFens[cur.lineFens.length - 1] : EMPTY), onMove: picked, onIllegal: m => feedback(ui.body, m, 'warn') });
  leave.guard = () => (cur && !cur.done && cur.line.length ? { title: 'Leave this line?', text: 'The line you entered will be lost.' } : null);
  const stats = () => store.get('drCalc', { n: 0, ok: 0, streak: 0, best: 0 });

  function render() {
    const s = stats();
    ui.body.innerHTML = `<div class="stack lg dr-fill">
      <div class="row nw" style="gap:var(--s5)">${stat('Solved', `${s.ok}/${s.n}`, 'cs')}${stat('Streak', s.streak, 'cst')}${stat('Best streak', s.best, 'cb')}</div>
      <div class="grid g2 dr-opts"><div class="field"><label>Difficulty</label>${seg('lvl', LEVEL, cfg.lvl, 'wide')}</div><div class="field"><label>Your moves</label>${seg('len', LEN, cfg.len, 'wide')}</div></div>
      <div id="fb" style="min-height:44px"></div>
      <div class="dr-linebox"><div class="row between nw"><span class="label">Your line</span><span class="xs muted" id="need"></span></div><div class="dr-moves" id="mlist"><span class="small faint">Start the drill to get a position.</span></div></div>
      <div class="row" style="margin-top:auto"><button class="btn" id="undo">${icon('chevLeft', 'sm')}Undo</button><button class="btn" id="clear">Clear</button><span class="grow"></span><button class="btn solid" id="check">${icon('check', 'sm')}Check</button><button class="btn pri" id="next">Start${icon('chevRight', 'sm')}</button></div></div>`;
    bindSegs(ui.body, (k, v) => { cfg[k] = v; store.set(k === 'lvl' ? 'drCalcLvl' : 'drCalcLen', v); });
    $('#next', ui.body).onclick = next; $('#undo', ui.body).onclick = undo; $('#clear', ui.body).onclick = clearLine; $('#check', ui.body).onclick = check;
    buttons();
  }
  function buttons() {
    const live = cur && !cur.done && cur.ready;
    $('#undo', ui.body).disabled = !live || !cur.line.length; $('#clear', ui.body).disabled = !live || !cur.line.length;
    $('#check', ui.body).disabled = !live || !cur.line.length;
    $('#check', ui.body).classList.toggle('hidden', !!(cur && cur.done));
    $('#next', ui.body).classList.toggle('hidden', !!(cur && !cur.done));
    $$('[data-seg] button', ui.body).forEach(b => { b.disabled = !!(cur && !cur.done); });
  }
  async function next() {
    T.clear();
    $('#next', ui.body).innerHTML = `Next${icon('chevRight', 'sm')}`;
    let all; try { all = await loadPuzzles(); } catch { feedback(ui.body, 'Could not load the puzzles. Check your connection.', 'bad'); return; }
    if (!T.alive) return;
    const target = store.get('pzRating', 1500) + +cfg.lvl;
    const seen = new Set(store.get('drCalcSeen', []));
    const pz = pickNear(all, target, { used: seen, filter: p => { const n = p[2].split(' ').length; return cfg.len === '2' ? n === 4 : n >= 6 && n <= 10; } });
    store.update('drCalcSeen', [], s => [pz[0], ...s].slice(0, 600));
    const moves = pz[2].split(' '); const fens = fensOf(pz[1], moves);
    cur = { p: pz, moves, fens, sol: moves.slice(1), start: fens[1], line: [], sans: [], lineFens: [fens[1]], done: false, ready: false };
    const me = solverOf(pz[1]);
    pick.enable(false);
    board.set({ fen: pz[1], orientation: me });
    setTurn(ui.turnEl, me, `You play ${me === 'white' ? 'White' : 'Black'}`);
    ui.tagEl.innerHTML = `<span class="tag">Rated ${pz[3]}</span>`;
    ui.metaEl.textContent = '';
    feedback(ui.body, 'Watch their move.');
    $('#need', ui.body).textContent = `${cur.sol.length + 1 >> 1} of your moves, ${cur.sol.length} moves in total`;
    list();
    buttons();
    T.later(() => {
      board.set({ fen: fens[1], lastMove: [moves[0].slice(0, 2), moves[0].slice(2, 4)] });
      cur.ready = true; pick.enable(true); buttons();
      feedback(ui.body, 'Now find the whole line without moving the pieces. Click a piece, then its square. Then press Check.');
    }, 700);
  }
  function list(classes = []) {
    const el = $('#mlist', ui.body);
    el.innerHTML = cur.sans.length ? moveListHtml(cur.start, cur.sans, classes) : '<span class="small faint">No moves yet. Click a piece, then where it goes.</span>';
  }
  function picked(from, to) {
    if (!cur || cur.done) return;
    const at = cur.line.length, want = cur.sol[at];
    if (at >= cur.sol.length) return feedback(ui.body, 'That is the full length of the line. Press Check, or undo a move.', 'warn');
    const r = tryMove(cur.lineFens[at], from, to, want && want.slice(0, 4) === from + to ? want[4] : undefined);
    if (!r) return;
    cur.line.push(r.uci); cur.sans.push(r.mv.san); cur.lineFens.push(r.fen);
    play('move'); feedback(ui.body, ''); list(); buttons();
  }
  function undo() { if (!cur?.line.length) return; cur.line.pop(); cur.sans.pop(); cur.lineFens.pop(); pick.reset(); list(); buttons(); }
  function clearLine() { if (!cur) return; cur.line = []; cur.sans = []; cur.lineFens = [cur.start]; pick.reset(); list(); buttons(); }
  async function check() {
    if (!cur || cur.done || !cur.line.length) return;
    const r = compareLine(cur.start, cur.line, cur.sol);
    cur.done = true; pick.enable(false); buttons();
    const s = stats(); s.n++;
    if (r.ok) { s.ok++; s.streak++; s.best = Math.max(s.best, s.streak); } else s.streak = 0;
    store.set('drCalc', s); logActivity('pz');
    $('#cs', ui.body).textContent = `${s.ok}/${s.n}`; $('#cst', ui.body).textContent = s.streak; $('#cb', ui.body).textContent = s.best;
    list(cur.sans.map((_, i) => (i < r.matched ? 'ok' : i === r.matched ? 'no' : 'dim')));
    const solSans = []; { const c = cur.lineFens[0]; let f = c; for (const u of cur.sol) { const t = tryMove(f, u.slice(0, 2), u.slice(2, 4), u[4]); if (!t) break; solSans.push(t.mv.san); f = t.fen; } }
    const solHtml = `<span class="dr-sol">${moveListHtml(cur.start, solSans)}</span>`;
    if (r.ok) {
      play('correct');
      feedback(ui.body, `<b>${r.mateAlt ? 'Correct, and it is mate too.' : 'Correct, the whole line.'}</b> Watch it play out.`, 'ok');
    } else {
      const shortBy = r.matched === cur.line.length && cur.line.length < cur.sol.length;
      const what = shortBy ? `Right so far, but the line goes on. ${cur.sol.length - cur.line.length} more ${cur.sol.length - cur.line.length === 1 ? 'move' : 'moves'}.`
        : r.matched === 0 ? 'The first move is not the one.' : `Your move ${r.matched + 1} is where it goes wrong.`;
      feedback(ui.body, `<b>${esc(what)}</b> The solution: ${solHtml}`, 'bad');
    }
    await replay();
  }
  async function replay() {
    const id = Symbol(); cur.play = id;
    board.set({ fen: cur.start, lastMove: [cur.moves[0].slice(0, 2), cur.moves[0].slice(2, 4)], sound: false });
    for (let i = 1; i < cur.moves.length; i++) {
      await T.wait(i === 1 ? 600 : 850); if (cur.play !== id) return;
      board.set({ fen: cur.fens[i + 1], lastMove: [cur.moves[i].slice(0, 2), cur.moves[i].slice(2, 4)], shapes: [] });
    }
    await T.wait(600); if (cur.play !== id) return;
    ui.metaEl.innerHTML = `<button class="linkbtn" id="again">${icon('retry', 'sm')}Watch again</button>`;
    $('#again', ui.metaEl).onclick = () => { ui.metaEl.textContent = ''; replay(); };
  }
  render();
  return () => T.stop();
}
