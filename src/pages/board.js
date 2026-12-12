// Analysis board: any position, move freely, Stockfish shows its top lines and judges every move.
// "Play vs Stockfish" lets you play a position out (used by the endgame trainer with a goal).
import { Chess } from 'chess.js';
import { $, $$, esc, html, icon, toast, badge, CLS } from '../ui.js';
import { createBoard, arrow, pvToSan } from '../lib/board.js';
import { engine, winPct, fmtScore } from '../lib/engine.js';
import { evalPosition, winFor } from '../lib/analysis.js';
import { makeNode, playFrom, analyseNode, lineHtml, findNode, label as vLabel, turnOf, pathTo } from '../lib/vtree.js';
import { START_FEN } from '../lib/line.js';
import { logActivity } from '../lib/activity.js';
import { store } from '../lib/store.js';

const validFen = f => { try { new Chess(f); return true; } catch { return false; } };

export default function boardPage(app, _args, q = new URLSearchParams()) {
  let fen0 = q.get('fen') || START_FEN;
  if (!validFen(fen0)) { toast('That position is not valid. Showing the start position.'); fen0 = START_FEN; }
  const drill = q.get('goal') ? { goal: q.get('goal'), title: q.get('title') || 'Endgame', id: q.get('id') } : null;
  let playSide = q.get('play') || null; // 'w' | 'b' | null
  let root = makeNode(fen0), cur = root, alive = true, token = 0, over = false;
  const youColor = () => playSide || turnOf(fen0);
  html(app, `<a class="crumb" href="${drill ? '#/train/endgames' : '#/'}">${icon('chevLeft', 'sm')}${drill ? 'Endgame trainer' : 'Home'}</a>
    <div class="ph"><div><h1>${esc(drill ? drill.title : 'Analysis board')}</h1><p class="sub">${drill ? (drill.goal === 'win' ? 'Your goal: <b>win</b>. Stockfish defends perfectly.' : 'Your goal: <b>hold the draw</b>. Stockfish tries to win.') : 'Move the pieces freely. Stockfish shows the best lines and judges every move. Your lines branch, nothing is lost.'}</p></div></div>
    <div class="play">
      <div class="bcol"><div class="board-row"><div class="evalbar" id="ebar"><div class="w" style="height:50%"></div><span></span></div><div id="board" style="flex:1"></div></div>
        <div class="ctrls"><button class="btn" data-nav="first" title="Start">${icon('first')}</button><button class="btn" data-nav="prev" title="Back (left arrow)">${icon('chevLeft')}</button><button class="btn" data-nav="next" title="Forward (right arrow)">${icon('chevRight')}</button><button class="btn" data-nav="last" title="End">${icon('last')}</button><button class="btn" id="flip" title="Flip board">${icon('flip')}</button></div></div>
      <div class="side">
        <div class="card" id="status"></div>
        <div class="card" id="lines"></div>
        <div class="card panel-fill" style="padding:var(--s2)"><div class="moves vtree scroll" id="moves" style="flex:1"></div></div>
        ${drill ? '' : `<div class="card stack sm"><div class="row nw"><input class="input grow" id="fen" placeholder="Paste a FEN or PGN" autocomplete="off"/><button class="btn" id="load">Load</button></div>
          <div class="row"><button class="btn sm" id="reset">${icon('retry', 'sm')}Start position</button><button class="btn sm" id="copy">Copy FEN</button><button class="btn sm ${playSide ? 'on' : ''}" id="vs">${icon('target', 'sm')}Play vs Stockfish</button></div></div>`}
      </div>
    </div>`);
  const board = createBoard($('#board', app), { orientation: (playSide || turnOf(fen0)) === 'b' ? 'black' : 'white', onMove });
  const flipped = () => board.orientation() === 'black';

  function evalBar(ev) {
    const e = ev?.lines?.[0]; const bar = $('#ebar', app); const wp = e ? winPct(e) : 50;
    bar.classList.toggle('flip', flipped()); bar.querySelector('.w').style.height = wp + '%'; bar.classList.toggle('neg', wp < 50);
    bar.querySelector('span').textContent = e ? fmtScore(e).replace('+', '') : '';
  }
  function moves() {
    $('#moves', app).innerHTML = root.children.length ? `<div class="vline top">${lineHtml(root.children[0], cur)}${root.children.slice(1).map(c => `<span class="vv">(${lineHtml(c, cur)})</span>`).join(' ')}</div>` : '<p class="small muted" style="padding:var(--s2)">No moves yet. Move a piece on the board.</p>';
    $$('.vm[data-n]', app).forEach(el => el.onclick = () => { cur = findNode(root, el.dataset.n); render(); });
  }
  function status() {
    // When playing, show the verdict on YOUR last move, not on Stockfish's reply.
    const cur0 = cur; const n = playSide && cur.parent?.parent && turnOf(cur.parent.fen) !== youColor() ? cur.parent : cur;
    return statusOf(n, cur0);
  }
  function statusOf(cur, now) {
    const v = cur.verdict; const c = v ? CLS[v.cls] : null; const el = $('#status', app);
    el.style.setProperty('--c', c?.color || 'var(--line2)'); el.classList.add('coach');
    if (!cur.parent) { el.innerHTML = `<div class="head">${icon('analyse')}<h3>${turnOf(cur.fen) === 'w' ? 'White' : 'Black'} to move</h3></div><p class="small muted">${drill ? 'Make your first move.' : 'Move a piece, or click a line on the right to play it.'}</p>`; return; }
    let s = `<div class="head">${v ? badge(v.cls, true) : '<div class="spinner"></div>'}<h3>${esc(vLabel(cur))}</h3><span class="ev">${cur.ev?.lines?.[0] ? fmtScore(cur.ev.lines[0]) : ''}</span></div>`;
    if (v) {
      s += `<p class="small">${esc(v.desc)}</p>`;
      if (['inaccuracy', 'mistake', 'blunder'].includes(v.cls) && v.bestSan) s += `<div class="alt best" style="margin-top:var(--s2)"><div class="grow"><div class="k">Better was</div><b>${esc(v.bestSan)}</b> <span class="small">${esc(v.bestDesc)}</span></div></div>`;
    }
    if (now !== cur && now.san) s += `<p class="xs muted" style="margin-top:var(--s2)">Stockfish answered <b>${esc(now.san)}</b>. Your move.</p>`;
    el.innerHTML = s;
  }
  async function lines() {
    const my = ++token; const el = $('#lines', app);
    const c = new Chess(cur.fen);
    if (c.isGameOver()) { el.innerHTML = `<p class="small"><b>${c.isCheckmate() ? 'Checkmate.' : c.isStalemate() ? 'Stalemate: a draw.' : 'Draw.'}</b></p>`; return; }
    el.innerHTML = `<div class="row between"><span class="label">Stockfish</span><span class="xs muted"><div class="spinner" style="width:12px;height:12px;display:inline-block"></div> thinking</span></div>`;
    let r; try { engine.cancelAll(); r = await engine.analyse(cur.fen, { depth: 18, multipv: 3, movetime: 3000 }); } catch { return; }
    if (my !== token || !alive) return;
    if (!cur.ev) { cur.ev = { lines: r.lines.map(l => ({ cp: l.cp, mate: l.mate, pv: l.pv })) }; evalBar(cur.ev); }
    el.innerHTML = `<div class="row between" style="margin-bottom:var(--s2)"><span class="label">Stockfish, best lines</span><span class="xs muted">depth ${r.lines[0]?.depth || 18}</span></div>` + r.lines.map(l => {
      const sans = pvToSan(cur.fen, l.pv, 8);
      return `<div class="eline" data-u="${l.pv[0]}"><b class="mono">${fmtScore(l)}</b><span class="grow small">${esc(sans.join(' '))}</span></div>`;
    }).join('');
    $$('.eline', el).forEach(d => d.onclick = () => { const u = d.dataset.u; const x = new Chess(cur.fen); const mv = x.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); onMove(mv, x.fen(), true); });
    if (!playSide) board.shapes([arrow(r.lines[0].pv[0], 'paleBlue')]);
  }
  function render() {
    const playing = playSide && !over;
    board.set({ fen: cur.fen, lastMove: cur.from ? [cur.from, cur.to] : undefined, interactive: playing ? (turnOf(cur.fen) === youColor() ? youColor() === 'w' ? 'white' : 'black' : false) : true });
    evalBar(cur.ev); moves(); status();
    if (!playSide || over) lines(); else $('#lines', app).innerHTML = `<p class="small muted">${drill ? (drill.goal === 'win' ? 'Find the winning plan. Stockfish replies instantly.' : 'Stockfish attacks. Find the drawing setup.') : 'Playing against Stockfish. Turn it off to see the engine lines.'}</p>`;
    const cm = $('.vm.cur', app); if (cm) cm.scrollIntoView({ block: 'nearest' });
  }
  async function onMove(mv, fenAfter, fromLine = false) {
    if (over) return;
    const n = playFrom(cur, mv, fenAfter); cur = n; render();
    await analyseNode(n, { depth: 16 }); if (!alive) return;
    if (cur === n) { status(); evalBar(n.ev); moves(); }
    if (playSide && !fromLine && turnOf(n.fen) !== youColor()) await engineReply(n);
  }
  async function engineReply(n) {
    const c = new Chess(n.fen);
    if (c.isGameOver()) return checkDrill(n);
    if (checkDrill(n)) return;
    let r; try { r = await engine.analyse(n.fen, { depth: 18, multipv: 1, movetime: 900 }); } catch { return; }
    if (!alive || cur !== n) return;
    const u = r.lines[0].pv[0]; const x = new Chess(n.fen); const mv = x.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    const m = playFrom(n, mv, x.fen()); m.ev = await evalPosition(m.fen, { depth: 16, multipv: 1, movetime: 1500 });
    if (!alive || cur !== n) return;
    cur = m; render(); checkDrill(m);
  }
  function checkDrill(n) {
    if (!drill) return false;
    const c = new Chess(n.fen); const me = youColor();
    const w = n.ev?.lines?.[0] ? (n.ev.terminal === 'mate' ? (c.turn() === me ? 0 : 100) : winFor(n.ev.lines[0], me)) : null;
    const myMoves = pathTo(n).filter(x => turnOf(x.parent.fen) === me).length;
    let res = null;
    if (drill.goal === 'win') {
      if (c.isCheckmate() && c.turn() !== me) res = 'ok';
      else if (c.isDraw() || c.isStalemate()) res = 'fail';
      else if (w != null && w < 75) res = 'fail';
      else if (/q/i.test(n.san || '') && n.san.includes('=Q') && w != null && w > 97) res = 'ok';
    } else {
      if (c.isDraw() || c.isStalemate()) res = 'ok';
      else if (w != null && w < 15) res = 'fail';
      else if (myMoves >= 25) res = 'ok';
    }
    if (!res) return false;
    over = true;
    if (res === 'ok') { store.update('egDone', {}, d => { d[drill.id] = Math.max(d[drill.id] || 0, Date.now()); return d; }); logActivity('tr'); }
    $('#lines', app).innerHTML = `<div class="fb ${res === 'ok' ? 'ok' : 'bad'}">${icon(res === 'ok' ? 'check' : 'x', 'sm')}<span>${res === 'ok' ? (drill.goal === 'win' ? 'Won. Well played.' : 'Draw held. Well defended.') : (drill.goal === 'win' ? 'The win slipped away here.' : 'This position is now lost.')} ${res === 'ok' ? '' : 'Step back with the left arrow and try another move.'}</span></div>
      <div class="row" style="margin-top:var(--s3)"><button class="btn" id="again">${icon('retry', 'sm')}Try again</button><a class="btn" href="#/train/endgames">All endgames</a></div>`;
    $('#again', app).onclick = () => { root = makeNode(fen0); cur = root; over = false; render(); };
    render();
    return true;
  }
  function nav(d) {
    if (d === 'prev' && cur.parent) cur = cur.parent;
    else if (d === 'next' && cur.children[0]) cur = cur.children[0];
    else if (d === 'first') cur = root;
    else if (d === 'last') { while (cur.children[0]) cur = cur.children[0]; }
    if (playSide && d === 'prev') over = false;
    render();
  }
  $$('[data-nav]', app).forEach(b => b.onclick = () => nav(b.dataset.nav));
  $('#flip', app).onclick = () => { board.flip(); render(); };
  const onKey = e => { if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return; const m = { ArrowLeft: 'prev', ArrowRight: 'next', ArrowUp: 'first', ArrowDown: 'last' }[e.key]; if (m) { e.preventDefault(); nav(m); } };
  document.addEventListener('keydown', onKey);
  if (!drill) {
    $('#load', app).onclick = () => {
      const t = $('#fen', app).value.trim(); if (!t) return;
      if (validFen(t)) { fen0 = t; root = makeNode(t); cur = root; render(); return; }
      try { const c = new Chess(); c.loadPgn(t); const h = c.history({ verbose: true }); const start = new Chess(h[0]?.before || START_FEN); fen0 = start.fen(); root = makeNode(fen0); let n = root; for (const m of h) { start.move(m.san); n = playFrom(n, m, start.fen()); } cur = n; render(); }
      catch { toast('That is not a FEN or PGN I can read.'); }
    };
    $('#reset', app).onclick = () => { fen0 = START_FEN; root = makeNode(START_FEN); cur = root; render(); };
    $('#copy', app).onclick = () => { navigator.clipboard?.writeText(cur.fen); toast('FEN copied'); };
    $('#vs', app).onclick = e => { playSide = playSide ? null : turnOf(cur.fen); e.currentTarget.classList.toggle('on', !!playSide); fen0 = cur.fen; toast(playSide ? `You play ${playSide === 'w' ? 'White' : 'Black'} from here.` : 'Back to analysis.'); render(); };
  }
  render();
  return () => { alive = false; document.removeEventListener('keydown', onKey); try { engine.cancelAll(); } catch {} };
}
