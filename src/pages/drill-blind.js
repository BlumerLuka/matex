// Blindfold puzzles: the position shows for a few seconds, then the pieces disappear. Solve it in your head
// by clicking squares (from, then to). Peeking shows the pieces again but the puzzle no longer counts.
import { Chess } from 'chess.js';
import { $, $$, icon, seg, bindSegs, leave } from '../ui.js';
import { play } from '../lib/sound.js';
import { createBoard, arrow } from '../lib/board.js';
import { store } from '../lib/store.js';
import { logActivity } from '../lib/activity.js';
import { pickNear, fensOf, tryMove } from '../lib/drill-logic.js';
import { frame, loadPuzzles, feedback, timers, setTurn, solverOf, stat, picker, moveListHtml, EMPTY } from './drill-common.js';

const SECS = [{ value: '3', label: '3 s' }, { value: '5', label: '5 s' }, { value: '10', label: '10 s' }];
const LEVEL = [{ value: '-400', label: 'Easier' }, { value: '-200', label: 'Normal' }, { value: '0', label: 'Harder' }];
const LEN = [{ value: 'short', label: '1 or 2 moves' }, { value: 'long', label: '3 or more' }];

export default function blindDrill(app) {
  const T = timers();
  const ui = frame(app, { title: 'Blindfold puzzles', sub: 'Look at the position, then the pieces disappear. Solve it in your head: click the square a piece moves from, then the square it moves to.' });
  const board = createBoard(ui.boardEl, { silent: false });
  board.cg.set({ coordinates: true }); board.cg.redrawAll();
  let cfg = { secs: store.get('drBlindSecs', '5'), lvl: store.get('drBlindLvl', '-200'), len: store.get('drBlindLen', 'short') };
  let cur = null, inRun = false;
  const pick = picker(board, { getFen: () => cur?.fens[cur.idx] || EMPTY, onMove: picked, extra: () => cur?.shapes || [], onIllegal: m => feedback(ui.body, m, 'warn') });
  leave.guard = () => (cur && !cur.done && cur.hidden ? { title: 'Leave this puzzle?', text: 'You are in the middle of a blindfold puzzle.' } : null);
  const stats = () => store.get('drBlind', { n: 0, ok: 0, streak: 0, best: 0 });

  function render() {
    const s = stats();
    ui.body.innerHTML = `<div class="stack lg dr-fill">
      <div class="row nw" style="gap:var(--s5)">${stat('Solved', `${s.ok}/${s.n}`, 'bs')}${stat('Streak', s.streak, 'bst')}${stat('Best streak', s.best, 'bb')}</div>
      <div class="grid g2 dr-opts"><div class="field"><label>Show the position for</label>${seg('secs', SECS, cfg.secs, 'wide')}</div><div class="field"><label>Difficulty</label>${seg('lvl', LEVEL, cfg.lvl, 'wide')}</div></div>
      <div class="field"><label>Length</label>${seg('len', LEN, cfg.len, 'wide')}</div>
      <div id="stage" class="dr-stage"></div>
      <div id="fb" style="min-height:44px"></div>
      <div class="dr-moves" id="mlist"></div>
      <div class="row" style="margin-top:auto"><button class="btn" id="peek">${icon('eye', 'sm')}Peek</button><button class="btn" id="sol">Solution</button><span class="grow"></span><button class="btn pri" id="next">${inRun ? 'Next' : 'Start'}${icon('chevRight', 'sm')}</button></div></div>`;
    bindSegs(ui.body, (k, v) => { cfg[k] = v; store.set({ secs: 'drBlindSecs', lvl: 'drBlindLvl', len: 'drBlindLen' }[k], v); });
    $('#next', ui.body).onclick = next; $('#peek', ui.body).onclick = peek; $('#sol', ui.body).onclick = () => finish(false, 'shown');
    buttons();
  }
  function buttons() {
    const live = cur && !cur.done && cur.hidden;
    $('#peek', ui.body).disabled = !live; $('#sol', ui.body).disabled = !live;
    $$('[data-seg] button', ui.body).forEach(b => { b.disabled = !!(cur && !cur.done); });
  }
  async function next() {
    T.clear(); inRun = true; $('#next', ui.body).innerHTML = `Next${icon('chevRight', 'sm')}`;
    let all; try { all = await loadPuzzles(); } catch { feedback(ui.body, 'Could not load the puzzles. Check your connection.', 'bad'); return; }
    if (!T.alive) return;
    const target = store.get('pzRating', 1500) + +cfg.lvl;
    const seen = new Set(store.get('drBlindSeen', []));
    const pz = pickNear(all, target, { used: seen, filter: p => { const n = p[2].split(' ').length; return cfg.len === 'short' ? n <= 4 : n >= 6 && n <= 8; } });
    store.update('drBlindSeen', [], s => [pz[0], ...s].slice(0, 600));
    const moves = pz[2].split(' ');
    cur = { p: pz, fen: pz[1], moves, fens: fensOf(pz[1], moves), idx: 0, done: false, hidden: false, peeked: false, sans: [], shapes: [] };
    const me = solverOf(cur.fen);
    pick.enable(false);
    board.set({ fen: cur.fen, orientation: me });
    setTurn(ui.turnEl, me, `You play ${me === 'white' ? 'White' : 'Black'}`);
    ui.tagEl.innerHTML = `<span class="tag">Rated ${pz[3]}</span>`;
    ui.metaEl.textContent = `${(moves.length / 2)} ${moves.length === 2 ? 'move' : 'moves'} to find`;
    feedback(ui.body, 'Remember where everything is.');
    $('#mlist', ui.body).innerHTML = '';
    buttons();
    T.later(() => { opp(); countdown(+cfg.secs); }, 700);
  }
  const lm = i => [cur.moves[i - 1].slice(0, 2), cur.moves[i - 1].slice(2, 4)];
  function opp() {
    const c = new Chess(cur.fens[cur.idx]); const san = c.move({ from: cur.moves[cur.idx].slice(0, 2), to: cur.moves[cur.idx].slice(2, 4), promotion: cur.moves[cur.idx][4] }).san;
    cur.sans.push(san); cur.idx++;
    board.set({ fen: cur.hidden ? EMPTY : cur.fens[cur.idx], lastMove: lm(cur.idx), sound: true });
    if (cur.hidden) play(san.includes('+') ? 'check' : san.includes('x') ? 'capture' : 'move');
    list();
  }
  function list() { $('#mlist', ui.body).innerHTML = moveListHtml(cur.fen, cur.sans); }
  function countdown(s) {
    const st = $('#stage', ui.body);
    const tick = () => {
      if (!cur || cur.done) return;
      if (s <= 0) { st.innerHTML = ''; return hide(); }
      st.innerHTML = `<div class="dr-count"><span>${s}</span><small>${s === 1 ? 'second' : 'seconds'} to look</small><button class="btn sm" id="ready">Hide now</button></div>`; s--;
      $('#ready', st).onclick = () => { T.clear(); st.innerHTML = ''; hide(); };
      T.later(tick, 1000);
    };
    tick();
  }
  function hide() {
    cur.hidden = true;
    board.set({ fen: EMPTY, lastMove: lm(cur.idx), sound: false });
    ui.boardEl.classList.add('dr-blind');
    feedback(ui.body, `The last move was <b>${cur.sans[cur.sans.length - 1]}</b>. Your move: click a square, then where it goes.`);
    pick.enable(true); buttons();
  }
  function picked(from, to) {
    if (!cur || cur.done) return;
    const want = cur.moves[cur.idx];
    const r = tryMove(cur.fens[cur.idx], from, to, want.slice(0, 4) === from + to ? want[4] : undefined);
    if (!r) return;
    const mate = cur.idx === cur.moves.length - 1 && new Chess(r.fen).isCheckmate();
    if (r.uci !== want && !mate) {
      cur.shapes = [arrow(from + to, 'red'), arrow(want, 'green')];
      return finish(false, 'wrong', r.mv.san);
    }
    cur.sans.push(r.mv.san); cur.idx++; list();
    board.set({ fen: EMPTY, lastMove: [from, to] });
    play(r.mv.san.includes('+') ? 'check' : r.mv.san.includes('x') ? 'capture' : 'move');
    if (cur.idx >= cur.moves.length || mate) return finish(true);
    feedback(ui.body, 'Correct. Watch their reply.', 'ok');
    pick.enable(false);
    T.later(() => { opp(); feedback(ui.body, `They answered <b>${cur.sans[cur.sans.length - 1]}</b>. Your move again.`); pick.enable(true); }, 650);
  }
  function peek() {
    if (!cur || cur.done || !cur.hidden) return;
    cur.peeked = true;
    board.set({ fen: cur.fens[cur.idx], lastMove: lm(cur.idx), sound: false });
    ui.boardEl.classList.remove('dr-blind');
    feedback(ui.body, 'Peeking. This puzzle now counts as missed, but you can still finish it.', 'warn');
    pick.enable(false);
    T.later(() => { if (!cur.done) { board.set({ fen: EMPTY, lastMove: lm(cur.idx), sound: false }); ui.boardEl.classList.add('dr-blind'); pick.enable(true); } }, 2500);
  }
  async function finish(ok, why, played) {
    cur.done = true; pick.enable(false); T.clear();
    const s = stats(); s.n++;
    if (ok && !cur.peeked) { s.ok++; s.streak++; s.best = Math.max(s.best, s.streak); } else s.streak = 0;
    store.set('drBlind', s); logActivity('pz');
    $('#bs', ui.body).textContent = `${s.ok}/${s.n}`; $('#bst', ui.body).textContent = s.streak; $('#bb', ui.body).textContent = s.best;
    ui.boardEl.classList.remove('dr-blind');
    buttons();
    if (ok) {
      play('correct');
      board.set({ fen: cur.fens[cur.idx] || cur.fens[cur.fens.length - 1], lastMove: lm(cur.idx), sound: false });
      return feedback(ui.body, cur.peeked ? 'Solved, but with a peek, so it counts as missed. Try the next one without.' : '<b>Solved blindfold.</b> Your board vision is getting stronger.', 'ok');
    }
    const at = cur.idx;
    board.set({ fen: cur.fens[at], lastMove: at ? lm(at) : undefined, shapes: cur.shapes, sound: false });
    const rest = []; const c = new Chess(cur.fens[at]);
    for (const u of cur.moves.slice(at)) rest.push(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san);
    feedback(ui.body, `${why === 'wrong' ? `<b>${played}</b> is not it.` : 'Here is the solution.'} The line was <b>${rest.join(' ')}</b>.`, why === 'wrong' ? 'bad' : '');
    for (let i = at; i < cur.moves.length; i++) { await T.wait(900); board.set({ fen: cur.fens[i + 1], lastMove: lm(i + 1) }); }
  }
  render();
  return () => T.stop();
}
