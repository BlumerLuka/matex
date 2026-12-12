// Puzzle Streak: no clock. Starts easy (about 800) and every solve makes the next puzzle harder.
// One wrong move ends the run; then the missed puzzle is shown with its solution. One skip per run.
import { Chess } from 'chess.js';
import { $, esc, icon, leave, confirmDialog } from '../ui.js';
import { play } from '../lib/sound.js';
import { createBoard, colorOf, pvToSan, sanLine } from '../lib/board.js';
import { store } from '../lib/store.js';
import { schedule } from '../lib/srs.js';
import { logActivity } from '../lib/activity.js';
import { streakTarget, pickNear, fensOf } from '../lib/drill-logic.js';
import { frame, loadPuzzles, feedback, timers, setTurn, solverOf, stat, EMPTY } from './drill-common.js';

export default function streakDrill(app) {
  const T = timers();
  const ui = frame(app, { title: 'Puzzle Streak', sub: 'No clock. Every solve makes the next puzzle harder. One wrong move ends the run.' });
  const board = createBoard(ui.boardEl, { onMove });
  let run = null, cur = null;
  leave.guard = () => (run ? { title: 'Leave your streak?', text: `Your run ends here with a streak of ${run.n}.` } : null);

  function intro() {
    run = null; cur = null; T.clear();
    board.set({ fen: EMPTY }); setTurn(ui.turnEl, null); ui.tagEl.innerHTML = ''; ui.metaEl.textContent = '';
    const best = store.get('drStreakBest', 0), hist = store.get('drStreakHist', []);
    ui.body.innerHTML = `<div class="stack lg dr-fill">
      <div class="row nw" style="gap:var(--s5)">${stat('Best streak', best)}${stat('Runs', hist.length)}${hist.length ? stat('Last run', hist[hist.length - 1][1]) : ''}</div>
      <ul class="dr-list small muted"><li>The first puzzle is rated about 800.</li><li>Each solve adds about 50 rating points.</li><li>You can skip one puzzle per run.</li><li>Take your time: there is no clock.</li></ul>
      <div class="row" style="margin-top:auto"><button class="btn pri lg" id="go">${icon('play', 'sm')}Start a streak</button></div></div>`;
    $('#go', ui.body).onclick = start;
  }
  function start() {
    run = { n: 0, used: new Set(), skip: true, log: [] };
    ui.body.innerHTML = `<div class="stack lg dr-fill">
      <div class="row between nw"><div><div class="xs muted">Streak</div><div class="pz-big" id="sn">0</div></div>
        <div class="row nw" style="gap:var(--s4)">${stat('Next rating', streakTarget(0), 'st')}${stat('Best', store.get('drStreakBest', 0))}</div></div>
      <div id="fb" style="min-height:44px"></div>
      <div class="row"><button class="btn" id="skip">${icon('chevRight', 'sm')}Skip once</button><span class="grow"></span><button class="btn ghost sm" id="quit">End run</button></div>
      <div class="rush-log scroll" id="slog" style="flex:1;align-content:flex-start"></div></div>`;
    $('#skip', ui.body).onclick = skip;
    $('#quit', ui.body).onclick = async () => { if (await confirmDialog('End this run?', `You stop with a streak of ${run.n}.`, 'End run', 'Keep going')) end(null); };
    next();
  }
  async function next() {
    if (!run) return;
    let all; try { all = await loadPuzzles(); } catch { feedback(ui.body, 'Could not load the puzzles. Check your connection.', 'bad'); return; }
    if (!run || !T.alive) return;
    const target = streakTarget(run.n);
    const pz = pickNear(all, target, { used: run.used, filter: p => p[2].split(' ').length <= 8 });
    run.used.add(pz[0]);
    const [id, fen, mv, rating] = pz; const moves = mv.split(' ');
    cur = { p: pz, id, fen, moves, rating, idx: 0, fens: fensOf(fen, moves), done: false };
    const me = solverOf(fen);
    board.set({ fen, orientation: me });
    setTurn(ui.turnEl, me, `You play ${me === 'white' ? 'White' : 'Black'}`);
    ui.tagEl.innerHTML = `<span class="tag">Rated ${rating}</span>`;
    ui.metaEl.textContent = `Puzzle ${run.n + 1} of your streak`;
    $('#st', ui.body).textContent = target;
    feedback(ui.body, '');
    T.later(opp, 550);
  }
  const last = i => [cur.moves[i - 1].slice(0, 2), cur.moves[i - 1].slice(2, 4)];
  function opp() {
    cur.idx++;
    board.set({ fen: cur.fens[cur.idx], lastMove: last(cur.idx), interactive: cur.idx < cur.moves.length ? colorOf(cur.fens[cur.idx]) : false });
    if (cur.idx === 1) feedback(ui.body, 'Find the best move.');
  }
  function onMove(mv, fenAfter) {
    if (!run || !cur || cur.done) return;
    const want = cur.moves[cur.idx], uci = mv.from + mv.to + (mv.promotion || '');
    const mate = cur.idx === cur.moves.length - 1 && new Chess(fenAfter).isCheckmate();
    if (uci !== want && mv.from + mv.to !== want.slice(0, 4) && !mate) {
      board.set({ fen: fenAfter, lastMove: [mv.from, mv.to] });
      cur.done = true;
      return end({ played: mv.san });
    }
    cur.idx++;
    board.set({ fen: mate ? fenAfter : cur.fens[cur.idx], lastMove: [mv.from, mv.to] });
    if (cur.idx >= cur.moves.length || mate) return solved();
    feedback(ui.body, 'Correct. Keep going.', 'ok');
    T.later(opp, 350);
  }
  function solved() {
    cur.done = true; play('correct'); run.n++; run.log.push(true); logActivity('pz');
    $('#sn', ui.body).textContent = run.n;
    $('#slog', ui.body).innerHTML = run.log.map((o, i) => `<span class="${o ? 'ok' : 'skip'}">${o ? i + 1 : icon('chevRight', 'sm')}</span>`).join('');
    feedback(ui.body, `Solved. Streak ${run.n}.`, 'ok');
    T.later(next, 700);
  }
  function skip() {
    if (!run || !run.skip || !cur || cur.done) return;
    run.skip = false; cur.done = true; run.log.push(false);
    $('#skip', ui.body).disabled = true;
    $('#slog', ui.body).innerHTML = run.log.map((o, i) => `<span class="${o ? 'ok' : 'skip'}">${o ? i + 1 : icon('chevRight', 'sm')}</span>`).join('');
    T.clear(); next();
  }
  async function end(miss) {
    const r = run; run = null; T.clear();
    const best = store.get('drStreakBest', 0), isBest = r.n > best;
    if (isBest) store.set('drStreakBest', r.n);
    store.update('drStreakHist', [], h => [...h, [Date.now(), r.n]].slice(-100));
    if (miss && cur) store.update('pzFailed', {}, f => { f[cur.id] = { ...schedule(f[cur.id] || {}, false), p: cur.p }; return f; });
    board.set({ fen: board.fen || EMPTY, interactive: false });
    const sol = cur && miss ? pvToSan(cur.fens[cur.idx], cur.moves.slice(cur.idx), 12) : [];
    ui.body.innerHTML = `<div class="stack lg dr-fill">
      <div class="center" style="padding:var(--s3) 0"><div class="xs muted">Your streak</div><div class="pz-big" style="font-size:64px;margin:var(--s2) 0">${r.n}</div>
        ${isBest ? '<span class="tag good">New best streak</span>' : `<span class="small muted">Your best: ${Math.max(best, r.n)}</span>`}</div>
      ${miss && cur ? `<div class="fb bad">${icon('x', 'sm')}<span>You played <b>${esc(miss.played)}</b>. The puzzle (rated ${cur.rating}) wanted: <b>${esc(sanLine(cur.fens[cur.idx], sol))}</b></span></div>
        <div class="row"><button class="btn" id="replay">${icon('play', 'sm')}Show the solution</button></div>
        <p class="xs muted">This puzzle is now in Review, so it comes back.</p>` : ''}
      <div class="row" style="margin-top:auto"><button class="btn pri" id="again">${icon('retry', 'sm')}New streak</button><a class="btn ghost" href="#/drills">All drills</a></div></div>`;
    $('#again', ui.body).onclick = start;
    if (miss && cur) {
      const show = async () => {
        const at = cur.idx; board.set({ fen: cur.fens[at], lastMove: at ? last(at) : undefined, sound: false });
        for (let i = at; i < cur.moves.length; i++) { await T.wait(800); board.set({ fen: cur.fens[i + 1], lastMove: last(i + 1) }); }
      };
      $('#replay', ui.body).onclick = () => { T.clear(); show(); };
      T.later(show, 900);
    }
  }
  intro();
  return () => T.stop();
}
