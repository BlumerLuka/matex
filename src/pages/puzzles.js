import { Chess } from 'chess.js';
import { $, $$, esc, html, toast } from '../ui.js';
import { createBoard, arrow, uciToSan, pvToSan, colorOf } from '../lib/board.js';
import { store } from '../lib/store.js';
import { deckDue, updateDeck, deck, schedule } from '../lib/srs.js';
import { engine, winPct } from '../lib/engine.js';
import { LESSONS } from '../lib/lessons.js';

export const THEME_NAMES = {
  '': 'Mixed (all themes)', hangingPiece: 'Hanging piece', fork: 'Fork', pin: 'Pin', skewer: 'Skewer', discoveredAttack: 'Discovered attack',
  doubleCheck: 'Double check', capturingDefender: 'Remove the defender', deflection: 'Deflection', attraction: 'Attraction / decoy',
  intermezzo: 'Intermezzo', clearance: 'Clearance', interference: 'Interference', xRayAttack: 'X-ray', trappedPiece: 'Trapped piece',
  sacrifice: 'Sacrifice', quietMove: 'Quiet move', defensiveMove: 'Defensive move', backRankMate: 'Back-rank mate', smotheredMate: 'Smothered mate',
  anastasiaMate: 'Anastasia mate', arabianMate: 'Arabian mate', bodenMate: 'Boden mate', hookMate: 'Hook mate', dovetailMate: 'Dovetail mate',
  doubleBishopMate: 'Two-bishop mate', mateIn1: 'Mate in 1', mateIn2: 'Mate in 2', mateIn3: 'Mate in 3', mateIn4: 'Mate in 4+',
  kingsideAttack: 'Kingside attack', exposedKing: 'Exposed king', attackingF2F7: 'Attacking f2/f7', promotion: 'Promotion', underPromotion: 'Underpromotion',
  advancedPawn: 'Advanced pawn', enPassant: 'En passant', zugzwang: 'Zugzwang', opening: 'Opening', middlegame: 'Middlegame', endgame: 'Endgame (all)',
  pawnEndgame: 'Pawn endgame', rookEndgame: 'Rook endgame', bishopEndgame: 'Bishop endgame', knightEndgame: 'Knight endgame', queenEndgame: 'Queen endgame',
};
let DATA = null;
const loadData = () => DATA || (DATA = fetch(`${import.meta.env.BASE_URL}puzzles.json`).then(r => r.json()));
const DIFF = { easier: -350, normal: 0, harder: 300 };

export default function puzzles(app, params, q) {
  let mode = q.get('mode') || 'rated';
  let theme = q.get('theme') || store.get('pzTheme', '');
  let diff = store.get('pzDiff', 'normal');
  let autoNext = store.get('pzAuto', true);
  let cur = null, st = null, timer = null;
  html(app, `<div class="play">
    <div><div id="pboard"></div></div>
    <div class="side">
      <div class="card">
        <div class="turn" id="turn"></div>
        <div id="pfb" style="margin-top:.8rem"></div>
        <div class="row" style="margin-top:.8rem">
          <button id="hint">💡 Hint</button><button id="sol">Show solution</button><button id="retry" style="display:none">↺ Retry</button><span class="spacer"></span><button class="primary" id="next">Next ▶</button>
        </div>
        <div class="small muted" id="meta" style="margin-top:.8rem"></div>
      </div>
      <div class="card">
        <div class="tabs" id="modes">
          <button data-m="rated">Rated puzzles</button>
          <button data-m="mistakes">My mistakes <span class="pill" id="mcount"></span></button>
          <button data-m="review">Review failed <span class="pill" id="rcount"></span></button>
        </div>
        <div id="opts" class="row small">
          <select id="theme">${Object.entries(THEME_NAMES).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select>
          <select id="diff"><option value="easier">Easier</option><option value="normal">Normal</option><option value="harder">Harder</option></select>
          <label class="row muted"><input type="checkbox" id="auto"/> Auto next</label>
        </div>
      </div>
      <div class="card"><div class="pz-stat" id="stats"></div><div id="weak" class="small" style="margin-top:.8rem"></div></div>
    </div></div>`);
  const board = createBoard($('#pboard', app), { onMove });
  $('#theme', app).value = theme; $('#diff', app).value = diff; $('#auto', app).checked = autoNext;
  $('#theme', app).addEventListener('change', e => { theme = e.target.value; store.set('pzTheme', theme); next(); });
  $('#diff', app).addEventListener('change', e => { diff = e.target.value; store.set('pzDiff', diff); next(); });
  $('#auto', app).addEventListener('change', e => { autoNext = e.target.checked; store.set('pzAuto', autoNext); });
  $$('#modes button', app).forEach(b => b.addEventListener('click', () => { mode = b.dataset.m; next(); }));
  $('#next', app).addEventListener('click', next);
  $('#hint', app).addEventListener('click', hint);
  $('#sol', app).addEventListener('click', solution);
  $('#retry', app).addEventListener('click', retry);

  const fb = (s, cls = 'info') => { $('#pfb', app).innerHTML = s ? `<div class="feedback ${cls}">${s}</div>` : ''; };

  function stats() {
    const r = Math.round(store.get('pzRating', 1500));
    const today = store.get('pzToday', { d: '', n: 0, ok: 0 });
    const d = new Date().toDateString();
    const t = today.d === d ? today : { n: 0, ok: 0 };
    $('#stats', app).innerHTML = `<div><span class="muted small">Puzzle rating</span><b>${r}</b></div><div><span class="muted small">Streak</span><b>${store.get('pzStreak', 0)}</b></div><div><span class="muted small">Today</span><b>${t.ok}/${t.n}</b></div>`;
    const ts = store.get('pzThemes', {});
    const weak = Object.entries(ts).filter(([k, [a]]) => a >= 5 && THEME_NAMES[k] && !['middlegame', 'endgame', 'opening', 'mateIn1', 'mateIn2', 'short', 'long', 'oneMove', 'crushing', 'advantage', 'mate'].includes(k))
      .map(([k, [a, s]]) => [k, s / a, a]).sort((a, b) => a[1] - b[1]).slice(0, 4);
    $('#weak', app).innerHTML = weak.length ? `<b>Your weakest themes:</b> ${weak.map(([k, p, a]) => `<a href="#/puzzles?theme=${k}" class="tag">${THEME_NAMES[k]} ${Math.round(p * 100)}% (${a})</a>`).join('')}` : '<span class="muted">Solve a few puzzles and your weakest themes will show up here.</span>';
    $('#mcount', app).textContent = deckDue().length; $('#rcount', app).textContent = failedDue().length;
    $$('#modes button', app).forEach(b => b.classList.toggle('on', b.dataset.m === mode));
    $('#opts', app).style.display = mode === 'rated' ? 'flex' : 'none';
  }
  const failedDue = () => Object.values(store.get('pzFailed', {})).filter(x => x.due <= Date.now());

  async function next() {
    clearTimeout(timer); fb('');
    $('#retry', app).style.display = 'none'; $('#sol', app).disabled = false; $('#hint', app).disabled = false;
    stats();
    if (mode === 'mistakes') {
      const due = deckDue();
      if (!due.length) {
        const total = Object.keys(deck()).length;
        board.set({ fen: '8/8/8/8/8/8/8/8 w - - 0 1' }); $('#turn', app).innerHTML = '';
        $('#meta', app).innerHTML = '';
        return fb(total ? `All ${total} positions from your games are reviewed for now. They come back on a schedule (1, 3, 7, 16 days…).` : 'No positions yet. Analyse one of your games and your mistakes land here automatically.');
      }
      const it = due[0];
      cur = { kind: 'mistake', item: it, fen: it.fen };
      st = { failed: false, done: false };
      board.set({ fen: it.fen, orientation: colorOf(it.fen), interactive: colorOf(it.fen) });
      turn(colorOf(it.fen), 'Find a better move than the one you played');
      $('#meta', app).innerHTML = `From your game: ${esc(it.label || '')} ${it.url ? `· <a href="${esc(it.url)}" target="_blank" rel="noopener">game</a>` : ''}`;
      return;
    }
    let pz;
    if (mode === 'review') {
      const due = failedDue();
      if (!due.length) { mode = 'rated'; toast('No failed puzzles due. Back to rated puzzles.'); return next(); }
      pz = due[0].p;
    } else {
      const all = await loadData();
      const r = store.get('pzRating', 1500) + DIFF[diff];
      const seen = new Set(store.get('pzSeen', []));
      let pool = [];
      for (let w = 100; pool.length < 30 && w <= 1600; w *= 2) pool = all.filter(p => Math.abs(p[3] - r) <= w && !seen.has(p[0]) && (!theme || p[4].split(' ').includes(theme)));
      if (!pool.length) pool = all.filter(p => !theme || p[4].split(' ').includes(theme));
      pz = pool[Math.floor(Math.random() * pool.length)];
    }
    const [id, fen, moves, rating, themes] = pz;
    const ms = moves.split(' ');
    cur = { kind: 'puzzle', p: pz, id, fen, moves: ms, rating, themes: themes.split(' ') };
    st = { idx: 0, failed: false, done: false, counted: false };
    const solver = colorOf(fen) === 'white' ? 'black' : 'white';
    board.set({ fen, orientation: solver });
    turn(solver, 'Find the best move');
    $('#meta', app).innerHTML = `Puzzle ${esc(id)} · rated ${rating} · <a href="https://lichess.org/training/${esc(id)}" target="_blank" rel="noopener">on Lichess</a> <span class="muted">· themes hidden until solved</span>`;
    timer = setTimeout(() => playOpp(), 600);
  }
  function turn(color, txt) { $('#turn', app).innerHTML = `<i style="background:${color === 'white' ? '#fff' : '#000'}"></i> ${color === 'white' ? 'White' : 'Black'} to move · ${txt}`; }
  function fenAt(n) { const c = new Chess(cur.fen); for (const u of cur.moves.slice(0, n)) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); return c.fen(); }
  function playOpp() {
    const u = cur.moves[st.idx];
    const f = fenAt(st.idx + 1);
    st.idx++;
    board.set({ fen: f, lastMove: [u.slice(0, 2), u.slice(2, 4)], interactive: st.idx < cur.moves.length ? colorOf(f) : false });
  }
  async function onMove(mv, fenAfter) {
    if (!cur || st.done) return;
    const uci = mv.from + mv.to + (mv.promotion || '');
    if (cur.kind === 'mistake') return onMistakeMove(uci, fenAfter, mv);
    const want = cur.moves[st.idx];
    const isMate = new Chess(fenAfter).isCheckmate();
    const okMove = uci === want || (mv.from + mv.to === want.slice(0, 4) && want[4]) || (isMate && st.idx === cur.moves.length - 1);
    if (!okMove) {
      board.set({ fen: fenAfter, lastMove: [mv.from, mv.to] });
      fb('✗ Not the move. Try again, or show the solution.', 'bad');
      fail();
      setTimeout(() => { if (!st.done) board.set({ fen: fenAt(st.idx), interactive: colorOf(fenAt(st.idx)), lastMove: lastOf(st.idx) }); }, 700);
      return;
    }
    const f = fenAt(st.idx + 1); st.idx++;
    board.set({ fen: f, lastMove: [mv.from, mv.to] });
    if (st.idx >= cur.moves.length) return solved();
    fb('✓ Correct, keep going…', 'ok');
    timer = setTimeout(playOpp, 350);
  }
  const lastOf = n => (n ? [cur.moves[n - 1].slice(0, 2), cur.moves[n - 1].slice(2, 4)] : undefined);
  function fail() {
    if (st.failed) return; st.failed = true; $('#retry', app).style.display = '';
    if (cur.kind === 'puzzle') { store.update('pzFailed', {}, f => { f[cur.id] = { ...schedule(f[cur.id] || {}, false), p: cur.p }; return f; }); count(false); }
  }
  function count(ok) {
    if (st.counted) return; st.counted = true;
    if (mode === 'rated') {
      const r = store.get('pzRating', 1500);
      const exp = 1 / (1 + Math.pow(10, (cur.rating - r) / 400));
      const n = store.get('pzCount', 0); const K = n < 20 ? 60 : n < 60 ? 32 : 20;
      store.set('pzRating', r + K * ((ok ? 1 : 0) - exp)); store.set('pzCount', n + 1);
    }
    store.set('pzStreak', ok ? store.get('pzStreak', 0) + 1 : 0);
    const d = new Date().toDateString();
    store.update('pzToday', { d, n: 0, ok: 0 }, t => (t.d === d ? { d, n: t.n + 1, ok: t.ok + (ok ? 1 : 0) } : { d, n: 1, ok: ok ? 1 : 0 }));
    store.update('pzThemes', {}, ts => { for (const t of cur.themes) { const v = ts[t] || [0, 0]; ts[t] = [v[0] + 1, v[1] + (ok ? 1 : 0)]; } return ts; });
    store.update('pzSeen', [], s => [cur.id, ...s].slice(0, 4000));
    stats();
  }
  function solved() {
    st.done = true;
    if (!st.failed) count(true);
    if (mode === 'review' && !st.failed) store.update('pzFailed', {}, f => { if (f[cur.id]) { f[cur.id] = { ...schedule(f[cur.id], true), p: cur.p }; if (f[cur.id].box >= 3) delete f[cur.id]; } return f; });
    const GENERIC = ['middlegame', 'endgame', 'opening', 'short', 'long', 'veryLong', 'oneMove', 'mate', 'mateIn1', 'mateIn2', 'mateIn3', 'mateIn4', 'sacrifice', 'advantage', 'crushing', 'equality', 'quietMove', 'kingsideAttack', 'queensideAttack', 'master', 'masterVsMaster', 'superGM'];
    const specific = cur.themes.filter(t => !GENERIC.includes(t));
    const lesson = [...specific, ...cur.themes].map(t => LESSONS.find(l => (l.puzzleThemes || []).includes(t))).find(Boolean);
    fb(`${st.failed ? '✓ Solved (after a miss)' : '✓ Solved!'} <span class="small" style="font-weight:400">Themes: ${cur.themes.filter(t => THEME_NAMES[t]).map(t => THEME_NAMES[t]).join(', ')}${lesson ? ` · <a href="#/lesson/${lesson.id}">lesson: ${esc(lesson.title)}</a>` : ''}</span>`, 'ok');
    board.set({ fen: board.fen, interactive: false, lastMove: lastOf(st.idx) });
    stats();
    if (autoNext && !st.failed) timer = setTimeout(next, 900);
  }
  function retry() { if (cur.kind === 'puzzle') { st.idx = 1; st.done = false; board.set({ fen: fenAt(1), interactive: colorOf(fenAt(1)), lastMove: lastOf(1) }); } else { st.done = false; board.set({ fen: cur.fen, interactive: colorOf(cur.fen) }); } fb(''); }
  function hint() {
    if (!cur || st.done) return;
    if (cur.kind === 'puzzle') { fail(); const u = cur.moves[st.idx]; board.shapes([{ orig: u.slice(0, 2), brush: 'green' }]); fb('Move this piece.', 'info'); }
    else { const u = cur.item.best; board.shapes([{ orig: u.slice(0, 2), brush: 'green' }]); st.failed = true; }
  }
  async function solution() {
    if (!cur) return;
    fail(); st.done = true; clearTimeout(timer);
    if (cur.kind === 'mistake') {
      updateDeck(cur.item.id, false);
      board.set({ fen: cur.fen, shapes: [arrow(cur.item.best, 'green')] });
      fb(`The best move was <b>${esc(uciToSan(cur.fen, cur.item.best))}</b>. It comes back for review soon.`, 'info');
      return;
    }
    for (let i = st.idx; i < cur.moves.length; i++) {
      await new Promise(r => (timer = setTimeout(r, 650)));
      const f = fenAt(i + 1); board.set({ fen: f, lastMove: lastOf(i + 1) });
    }
    const sol = pvToSan(cur.fen, cur.moves).slice(1);
    fb(`Solution: ${esc(sol.join(' '))}. This puzzle comes back in Review failed.`, 'info');
    $('#retry', app).style.display = '';
  }
  async function onMistakeMove(uci, fenAfter, mv) {
    board.set({ fen: fenAfter, lastMove: [mv.from, mv.to] });
    const it = cur.item; const me = colorOf(it.fen) === 'white' ? 'w' : 'b';
    let ok = it.ok.includes(uci);
    if (!ok && uci === it.played) { fb('That is what you played in the game. Try again.', 'bad'); st.failed = true; return setTimeout(retry, 900); }
    if (!ok) {
      fb('Checking your move…', 'info');
      const [a, b] = [await engine.analyse(it.fen, { depth: 14, multipv: 1, movetime: 2000 }), await engine.analyse(fenAfter, { depth: 13, multipv: 1, movetime: 2000 })];
      const w = s => (me === 'w' ? winPct(s) : 100 - winPct(s));
      const after = new Chess(fenAfter).isCheckmate() ? 100 : w(b.lines[0]);
      ok = w(a.lines[0]) - after <= 6;
    }
    if (!ok) { fb('✗ Not good enough. Try again or show the solution.', 'bad'); st.failed = true; $('#retry', app).style.display = ''; return setTimeout(() => { if (!st.done) retry(); }, 900); }
    st.done = true; updateDeck(it.id, !st.failed);
    fb(`✓ ${uci === it.best ? 'Best move!' : 'Good move.'} ${st.failed ? 'It will come back soon.' : 'Next review in a few days.'}`, 'ok');
    stats();
    if (autoNext && !st.failed) timer = setTimeout(next, 1200);
  }
  next();
  return () => clearTimeout(timer);
}
