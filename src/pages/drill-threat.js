// Threat spotter: "What does your opponent want?" Your opponent is to move. Play the move you think they
// want, then compare with Stockfish's best move and line. Rounds of 10, best round saved.
import { Chess } from 'chess.js';
import { $, esc, icon, leave, confirmDialog, toast } from '../ui.js';
import { play } from '../lib/sound.js';
import { createBoard, arrow, pvToSan, sanLine } from '../lib/board.js';
import { engine, winPct, fmtScore } from '../lib/engine.js';
import { store } from '../lib/store.js';
import { logActivity } from '../lib/activity.js';
import { pickNear, ROUND } from '../lib/drill-logic.js';
import { frame, loadPuzzles, feedback, timers, setTurn, solverOf, sideName, stat, EMPTY } from './drill-common.js';

const NAME = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const forSide = (score, c) => (c === 'w' ? winPct(score) : 100 - winPct(score));
// A plain description of a move: what it takes, whether it checks.
function describe(fen, uci) {
  let mv; try { mv = new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || undefined }); } catch { return ''; }
  const bits = [];
  if (mv.san.includes('#')) return `${mv.san} is checkmate.`;
  if (mv.captured) bits.push(`takes the ${NAME[mv.captured]} on ${mv.to}`);
  if (mv.promotion) bits.push(`promotes to a ${NAME[mv.promotion]}`);
  if (mv.san.includes('+')) bits.push('gives check');
  return bits.length ? `${mv.san} ${bits.join(' and ')}.` : `${mv.san} is a quiet move: look at what it attacks next.`;
}

export default function threatDrill(app) {
  const T = timers();
  const ui = frame(app, { title: 'Threat spotter', sub: 'What does your opponent want? They are to move. Play the move you think they want, then see what Stockfish says.' });
  const board = createBoard(ui.boardEl, { onMove });
  let run = null, pos = null;
  leave.guard = () => (run ? { title: 'Leave this round?', text: `You are on position ${run.i + 1} of ${ROUND}. The round will not count.` } : null);

  function intro() {
    run = null; pos = null; T.clear();
    board.set({ fen: EMPTY }); setTurn(ui.turnEl, null); ui.tagEl.innerHTML = ''; ui.metaEl.textContent = '';
    const best = store.get('drThreatBest', null), hist = store.get('drThreatHist', []);
    ui.body.innerHTML = `<div class="stack lg dr-fill">
      <div class="row nw" style="gap:var(--s5)">${stat('Best round', best ? `${best.score}/${ROUND}` : '-')}${stat('Rounds', hist.length)}</div>
      <ul class="dr-list small muted"><li>The board is shown from your side. Your opponent is to move.</li><li>Play the move you think they want: a capture, a check, an attack, a plan.</li><li>Stockfish judges it. A move close to the best one also counts.</li></ul>
      <p class="xs faint">Most club games are lost to a threat that was never seen. Ask "what does my opponent want?" after every move they make.</p>
      <div class="row" style="margin-top:auto"><button class="btn pri lg" id="go">${icon('play', 'sm')}Start a round</button></div></div>`;
    $('#go', ui.body).onclick = start;
  }
  async function start() {
    let all; try { all = await loadPuzzles(); } catch { toast('Could not load the positions. Check your connection.'); return; }
    if (!T.alive) return;
    const used = new Set(store.get('drThreatSeen', []));
    const target = store.get('pzRating', 1500) - 200;
    const list = [];
    for (let k = 0; k < ROUND; k++) { const p = pickNear(all, target + (k - 5) * 30, { used, filter: x => !x[4].includes('mateIn1') && !new Chess(x[1]).inCheck() }); used.add(p[0]); list.push(p); }
    store.update('drThreatSeen', [], s => [...list.map(p => p[0]), ...s].slice(0, 800));
    run = { i: 0, list, res: [] };
    ui.body.innerHTML = `<div class="stack lg dr-fill">
      <div class="row between nw"><div><div class="xs muted">Position</div><div class="pz-big"><span id="hi">1</span><span class="dr-of">/${ROUND}</span></div></div>
        <div class="right"><div class="xs muted">Spotted</div><div class="pz-big" id="sc">0</div></div></div>
      <div class="dr-dots" id="dots">${Array.from({ length: ROUND }, () => '<i></i>').join('')}</div>
      <div id="fb" style="min-height:44px"></div>
      <div id="why" class="dr-why"></div>
      <div class="row" style="margin-top:auto"><button class="btn ghost sm" id="quit">End round</button><span class="grow"></span><button class="btn" id="giveup">Show me</button><button class="btn pri hidden" id="next">Next${icon('chevRight', 'sm')}</button></div></div>`;
    $('#next', ui.body).onclick = advance; $('#giveup', ui.body).onclick = () => judge(null);
    $('#quit', ui.body).onclick = async () => { if (await confirmDialog('End this round?', 'It will not count as a result.', 'End round', 'Keep going')) { engine.cancelAll(); intro(); } };
    show();
  }
  function show() {
    const p = run.list[run.i]; const fen = p[1]; const mover = fen.split(' ')[1];
    pos = { fen, mover, done: false, analysis: null };
    pos.analysis = engine.analyse(fen, { depth: 12, multipv: 3, movetime: 2500 }).catch(() => null);
    const me = solverOf(fen);
    board.set({ fen, orientation: me, interactive: mover === 'w' ? 'white' : 'black', sound: false });
    setTurn(ui.turnEl, mover === 'w' ? 'white' : 'black', `${sideName(mover)} (your opponent) to move`);
    ui.tagEl.innerHTML = `<span class="tag">You are ${sideName(me)}</span>`;
    ui.metaEl.textContent = 'Move one of their pieces.';
    $('#hi', ui.body).textContent = run.i + 1;
    $('#why', ui.body).innerHTML = '';
    $('#giveup', ui.body).classList.remove('hidden'); $('#next', ui.body).classList.add('hidden');
    feedback(ui.body, `What does ${sideName(mover)} want to play here?`);
  }
  function onMove(mv, fenAfter) {
    if (!pos || pos.done) return;
    board.set({ fen: fenAfter, lastMove: [mv.from, mv.to] });
    judge(mv.from + mv.to + (mv.promotion || ''), fenAfter);
  }
  async function judge(uci, fenAfter) {
    if (!pos || pos.done) return;
    pos.done = true; const my = pos;
    $('#giveup', ui.body).classList.add('hidden');
    feedback(ui.body, '<span class="row nw" style="gap:8px"><span class="spinner"></span>Stockfish is looking</span>');
    const a = await my.analysis;
    if (!T.alive || my !== pos) return;
    if (!a || !a.lines.length) { feedback(ui.body, 'Stockfish could not check this one. Skipping it.', 'warn'); run.res.push(false); return nextBtn(); }
    const best = a.lines[0], bestW = forSide(best, my.mover);
    let ok = false, gap = null;
    if (uci) {
      const hit = a.lines.find(l => l.pv[0] === uci || l.pv[0].slice(0, 4) === uci.slice(0, 4));
      let w;
      if (hit) w = forSide(hit, my.mover);
      else {
        const c = new Chess(fenAfter);
        if (c.isCheckmate()) w = 100;
        else { try { const r = await engine.analyse(fenAfter, { depth: 10, multipv: 1, movetime: 1500 }); w = forSide(r.lines[0], my.mover); } catch { return; } }
        if (!T.alive || my !== pos) return;
      }
      gap = bestW - w; ok = uci.slice(0, 4) === best.pv[0].slice(0, 4) || gap <= 5;
    }
    run.res.push(ok);
    const sans = pvToSan(my.fen, best.pv, 6);
    board.set({ fen: my.fen, shapes: [arrow(best.pv[0], 'green'), ...(uci && uci.slice(0, 4) !== best.pv[0].slice(0, 4) ? [arrow(uci, ok ? 'paleGreen' : 'red')] : [])], sound: false });
    const exact = uci && uci.slice(0, 4) === best.pv[0].slice(0, 4);
    if (ok) { play('correct'); feedback(ui.body, exact ? '<b>Spotted.</b> That is exactly what they want.' : '<b>Good eye.</b> Nearly as strong as the best idea.', 'ok'); }
    else feedback(ui.body, uci ? '<b>Not quite.</b> Their best idea is the green arrow.' : 'Their best idea is the green arrow.', uci ? 'bad' : '');
    $('#why', ui.body).innerHTML = `<div class="dr-why-in"><div class="small">${esc(describe(my.fen, best.pv[0]))}</div>
      <div class="xs muted" style="margin-top:6px">Stockfish line <span class="mono">${fmtScore(best)}</span></div><div class="small">${esc(sanLine(my.fen, sans))}</div></div>`;
    $('#sc', ui.body).textContent = run.res.filter(Boolean).length;
    $('#dots', ui.body).innerHTML = Array.from({ length: ROUND }, (_, i) => `<i class="${i < run.res.length ? (run.res[i] ? 'ok' : 'no') : ''}"></i>`).join('');
    nextBtn();
  }
  function nextBtn() { const n = $('#next', ui.body); n.classList.remove('hidden'); n.innerHTML = run.i + 1 >= ROUND ? `See the result${icon('chevRight', 'sm')}` : `Next${icon('chevRight', 'sm')}`; }
  function advance() { if (!run) return; run.i++; if (run.i >= ROUND) return finish(); show(); }
  function finish() {
    const r = run; run = null; pos = null;
    const score = r.res.filter(Boolean).length;
    const best = store.get('drThreatBest', null), isBest = !best || score > best.score;
    if (isBest) store.set('drThreatBest', { score, at: Date.now() });
    store.update('drThreatHist', [], h => [...h, [Date.now(), score]].slice(-100));
    logActivity('tr');
    board.set({ fen: board.fen || EMPTY, interactive: false, sound: false });
    ui.body.innerHTML = `<div class="stack lg dr-fill">
      <div class="center" style="padding:var(--s3) 0"><div class="xs muted">Threats spotted</div><div class="pz-big" style="font-size:64px;margin:var(--s2) 0">${score}<span class="dr-of">/${ROUND}</span></div>
        ${isBest ? '<span class="tag good">New best round</span>' : `<span class="small muted">Your best: ${best.score}/${ROUND}</span>`}</div>
      <div class="dr-dots">${r.res.map(o => `<i class="${o ? 'ok' : 'no'}"></i>`).join('')}</div>
      <p class="small muted">${score >= 7 ? 'You read your opponent well. Use the same question in every game.' : 'Checks, captures and attacks first: that is where most threats hide.'}</p>
      <div class="row" style="margin-top:auto"><button class="btn pri" id="again">${icon('retry', 'sm')}New round</button><a class="btn ghost" href="#/drills">All drills</a></div></div>`;
    $('#again', ui.body).onclick = start;
  }
  intro();
  return () => { T.stop(); try { engine.cancelAll(); } catch {} };
}
