// Hanging pieces: the blunder check. Tap every piece, of both colours, that can be taken for free
// (or that loses material when taken). Then Check. Rounds of 10 positions, timed, best round saved.
import { Chess } from 'chess.js';
import { $, esc, icon, leave, confirmDialog, plural, toast } from '../ui.js';
import { play } from '../lib/sound.js';
import { createBoard, colorOf } from '../lib/board.js';
import { store } from '../lib/store.js';
import { deck } from '../lib/srs.js';
import { logActivity } from '../lib/activity.js';
import { buildRound, scoreTaps, betterRound, fmtTime, ROUND } from '../lib/drill-logic.js';
import { frame, loadPuzzles, feedback, timers, setTurn, stat, tapper, EMPTY } from './drill-common.js';

const NAME = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen' };

export default function hangingDrill(app) {
  const T = timers();
  const ui = frame(app, { title: 'Hanging pieces', sub: 'The blunder check. Tap every piece, of both colours, that can be taken for free or that loses material if taken.' });
  const board = createBoard(ui.boardEl);
  let run = null, pos = null, taps = new Set();
  const tap = tapper(board, sq => {
    if (!pos || pos.checked) return;
    const p = new Chess(pos.fen).get(sq);
    if (!p || p.type === 'k') return;
    taps.has(sq) ? taps.delete(sq) : taps.add(sq); play('move'); draw(); checkLabel();
  });
  leave.guard = () => (run ? { title: 'Leave this round?', text: `You are on position ${run.i + 1} of ${ROUND}. The round will not count.` } : null);
  const draw = () => board.shapes([...taps].map(sq => ({ orig: sq, brush: 'blue' })));
  const checkLabel = () => { const b = $('#check', ui.body); if (b) b.innerHTML = taps.size ? `${icon('check', 'sm')}Check` : 'Nothing hangs'; };

  function intro() {
    run = null; pos = null; T.clear(); tap.enable(false);
    board.set({ fen: EMPTY }); setTurn(ui.turnEl, null); ui.tagEl.innerHTML = ''; ui.metaEl.textContent = '';
    const best = store.get('drHangBest', null), hist = store.get('drHangHist', []);
    ui.body.innerHTML = `<div class="stack lg dr-fill">
      <div class="row nw" style="gap:var(--s5)">${stat('Best round', best ? `${best.score}/${ROUND}` : '-')}${best ? stat('Time', fmtTime(best.ms)) : ''}${stat('Rounds', hist.length)}</div>
      <ul class="dr-list small muted"><li>A piece hangs when the other side wins material by taking it.</li><li>Check both colours: your pieces and theirs.</li><li>Kings never count. If nothing hangs, press <b>Nothing hangs</b>.</li><li>${ROUND} positions per round. The clock runs while you look.</li></ul>
      <p class="xs faint">Before every move in your games, do this same check: what is attacked, and is it defended enough?</p>
      <div class="row" style="margin-top:auto"><button class="btn pri lg" id="go">${icon('play', 'sm')}Start a round</button></div></div>`;
    $('#go', ui.body).onclick = start;
  }
  async function start() {
    let all; try { all = await loadPuzzles(); } catch { toast('Could not load the positions. Check your connection.'); return; }
    if (!T.alive) return;
    const mine = Object.values(deck()).filter(d => d.fen);
    run = { i: 0, list: buildRound(all, mine), res: [], ms: 0, t0: 0 };
    ui.body.innerHTML = `<div class="stack lg dr-fill">
      <div class="row between nw"><div><div class="xs muted">Position</div><div class="pz-big"><span id="hi">1</span><span class="dr-of">/${ROUND}</span></div></div>
        <div class="right"><div class="xs muted">Time</div><div class="timer" id="clock">0:00</div></div></div>
      <div class="dr-dots" id="dots">${Array.from({ length: ROUND }, () => '<i></i>').join('')}</div>
      <div id="fb" style="min-height:44px"></div>
      <div class="dr-legend xs muted hidden" id="legend"><span><i class="g"></i>Found</span><span><i class="y"></i>Missed</span><span><i class="r"></i>Not hanging</span></div>
      <div class="row" style="margin-top:auto"><button class="btn ghost sm" id="quit">End round</button><span class="grow"></span><button class="btn solid" id="check">Nothing hangs</button><button class="btn pri hidden" id="next">Next${icon('chevRight', 'sm')}</button></div></div>`;
    $('#check', ui.body).onclick = check; $('#next', ui.body).onclick = advance;
    $('#quit', ui.body).onclick = async () => { if (await confirmDialog('End this round?', 'It will not count as a result.', 'End round', 'Keep going')) intro(); };
    T.every(() => { if (run && pos && !pos.checked) { const c = $('#clock', ui.body); if (c) c.textContent = fmtTime(run.ms + Date.now() - run.t0); } }, 250);
    show();
  }
  function show() {
    pos = { ...run.list[run.i], checked: false }; taps = new Set();
    board.set({ fen: pos.fen, orientation: pos.orient, sound: false });
    setTurn(ui.turnEl, colorOf(pos.fen));
    ui.tagEl.innerHTML = pos.src === 'game' ? '<span class="tag acc">From your game</span>' : '<span class="tag">Real game</span>';
    ui.metaEl.textContent = 'Tap a piece to mark it. Tap again to unmark.';
    $('#hi', ui.body).textContent = run.i + 1;
    $('#check', ui.body).classList.remove('hidden'); $('#next', ui.body).classList.add('hidden'); $('#legend', ui.body).classList.add('hidden');
    feedback(ui.body, 'Which pieces hang?');
    draw(); checkLabel(); tap.enable(true);
    run.t0 = Date.now();
  }
  function check() {
    if (!pos || pos.checked) return;
    pos.checked = true; tap.enable(false); run.ms += Date.now() - run.t0;
    const truth = pos.truth.map(h => h.sq); const r = scoreTaps(taps, truth);
    run.res.push(r.perfect);
    const c = new Chess(pos.fen);
    const shapes = [...r.hits.map(sq => ({ orig: sq, brush: 'green' })), ...r.missed.map(sq => ({ orig: sq, brush: 'yellow' })), ...r.wrong.map(sq => ({ orig: sq, brush: 'red' }))];
    // Show who takes each hanging piece: an arrow from the cheapest attacker.
    for (const h of pos.truth) {
      const them = h.color === 'w' ? 'b' : 'w';
      const att = c.attackers(h.sq, them).sort((a, b) => 'pnbrqk'.indexOf(c.get(a).type) - 'pnbrqk'.indexOf(c.get(b).type))[0];
      if (att) shapes.push({ orig: att, dest: h.sq, brush: 'paleRed' });
    }
    board.shapes(shapes);
    $('#dots', ui.body).innerHTML = Array.from({ length: ROUND }, (_, i) => `<i class="${i < run.res.length ? (run.res[i] ? 'ok' : 'no') : ''}"></i>`).join('');
    const desc = pos.truth.map(h => `${h.color === 'w' ? 'White' : 'Black'} ${NAME[h.type]} on ${h.sq}`);
    if (r.perfect) { play('correct'); feedback(ui.body, truth.length ? `<b>All found.</b> ${esc(desc.join(', '))}.` : '<b>Right, nothing hangs here.</b>', 'ok'); }
    else {
      const parts = [];
      if (r.missed.length) parts.push(`You missed ${esc(r.missed.map(sq => desc[truth.indexOf(sq)]).join(', '))}.`);
      if (r.wrong.length) parts.push(`${esc(r.wrong.map(sq => `${NAME[c.get(sq).type]} on ${sq}`).join(', '))} ${r.wrong.length === 1 ? 'is' : 'are'} safe enough.`);
      if (!truth.length) parts.push('Nothing hangs here.');
      feedback(ui.body, parts.join(' '), 'bad');
    }
    $('#legend', ui.body).classList.remove('hidden');
    $('#check', ui.body).classList.add('hidden'); $('#next', ui.body).classList.remove('hidden');
    $('#next', ui.body).innerHTML = run.i + 1 >= ROUND ? `See the result${icon('chevRight', 'sm')}` : `Next${icon('chevRight', 'sm')}`;
  }
  function advance() {
    if (!run) return;
    run.i++;
    if (run.i >= ROUND || run.i >= run.list.length) return finish();
    show();
  }
  function finish() {
    const r = run; run = null; pos = null; tap.enable(false); T.clear();
    const score = r.res.filter(Boolean).length, res = { score, ms: r.ms, at: Date.now() };
    const best = store.get('drHangBest', null), isBest = betterRound(res, best);
    if (isBest) store.set('drHangBest', res);
    store.update('drHangHist', [], h => [...h, [res.at, score, r.ms]].slice(-100));
    logActivity('tr');
    board.shapes([]);
    ui.body.innerHTML = `<div class="stack lg dr-fill">
      <div class="center" style="padding:var(--s3) 0"><div class="xs muted">Positions fully right</div><div class="pz-big" style="font-size:64px;margin:var(--s2) 0">${score}<span class="dr-of">/${r.res.length}</span></div>
        <div class="small muted">in ${fmtTime(r.ms)}</div>
        <div style="margin-top:var(--s2)">${isBest ? '<span class="tag good">New best round</span>' : `<span class="small muted">Your best: ${best.score}/${ROUND} in ${fmtTime(best.ms)}</span>`}</div></div>
      <div class="dr-dots">${r.res.map(o => `<i class="${o ? 'ok' : 'no'}"></i>`).join('')}</div>
      <p class="small muted">${score >= 8 ? 'Sharp eyes. Keep doing this check before every move in your games.' : `Missed pieces are the ones that lose games. ${plural(ROUND - score, 'position')} to learn from: try another round.`}</p>
      <div class="row" style="margin-top:auto"><button class="btn pri" id="again">${icon('retry', 'sm')}New round</button><a class="btn ghost" href="#/drills">All drills</a></div></div>`;
    $('#again', ui.body).onclick = start;
  }
  intro();
  return () => T.stop();
}
