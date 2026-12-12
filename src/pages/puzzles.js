// Puzzles: three clear modes. Rated (endless, your rating moves), Rush (score as many as you can),
// Review (your own game mistakes and failed puzzles, on a spaced schedule). The panel never changes size.
import { Chess } from 'chess.js';
import { $, $$, esc, html, icon, seg, bindSegs, dropdown, bindDropdowns, empty, plural, tip, confirmDialog, leave } from '../ui.js';
import { play } from '../lib/sound.js';
import { createBoard, arrow, uciToSan, pvToSan, colorOf } from '../lib/board.js';
import { store } from '../lib/store.js';
import { deckDue, updateDeck, deck, schedule } from '../lib/srs.js';
import { engine, winPct } from '../lib/engine.js';
import { LESSONS } from '../lib/lessons.js';
import { logActivity } from '../lib/activity.js';

export const THEME_NAMES = {
  '': 'All themes', hangingPiece: 'Hanging piece', fork: 'Fork', pin: 'Pin', skewer: 'Skewer', discoveredAttack: 'Discovered attack',
  doubleCheck: 'Double check', capturingDefender: 'Remove the defender', deflection: 'Deflection', attraction: 'Attraction',
  intermezzo: 'In-between move', clearance: 'Clearance', interference: 'Interference', xRayAttack: 'X-ray', trappedPiece: 'Trapped piece',
  sacrifice: 'Sacrifice', quietMove: 'Quiet move', defensiveMove: 'Defensive move', backRankMate: 'Back-rank mate', smotheredMate: 'Smothered mate',
  anastasiaMate: 'Anastasia mate', arabianMate: 'Arabian mate', bodenMate: 'Boden mate', hookMate: 'Hook mate', dovetailMate: 'Dovetail mate',
  doubleBishopMate: 'Two-bishop mate', mateIn1: 'Mate in 1', mateIn2: 'Mate in 2', mateIn3: 'Mate in 3', mateIn4: 'Mate in 4+',
  kingsideAttack: 'Kingside attack', exposedKing: 'Exposed king', attackingF2F7: 'Attacking f2 or f7', promotion: 'Promotion', underPromotion: 'Underpromotion',
  advancedPawn: 'Advanced pawn', enPassant: 'En passant', zugzwang: 'Zugzwang', opening: 'Opening', middlegame: 'Middlegame', endgame: 'Endgame',
  pawnEndgame: 'Pawn endgame', rookEndgame: 'Rook endgame', bishopEndgame: 'Bishop endgame', knightEndgame: 'Knight endgame', queenEndgame: 'Queen endgame',
};
const THEME_GROUPS = [['Tactics', ['hangingPiece', 'fork', 'pin', 'skewer', 'discoveredAttack', 'doubleCheck', 'capturingDefender', 'deflection', 'attraction', 'intermezzo', 'clearance', 'interference', 'xRayAttack', 'trappedPiece', 'sacrifice', 'quietMove', 'defensiveMove']],
  ['Mates', ['mateIn1', 'mateIn2', 'mateIn3', 'mateIn4', 'backRankMate', 'smotheredMate', 'anastasiaMate', 'arabianMate', 'bodenMate', 'hookMate', 'dovetailMate', 'doubleBishopMate', 'kingsideAttack', 'exposedKing', 'attackingF2F7']],
  ['Phase', ['opening', 'middlegame', 'endgame', 'pawnEndgame', 'rookEndgame', 'bishopEndgame', 'knightEndgame', 'queenEndgame', 'promotion', 'advancedPawn', 'zugzwang']]];
const GENERIC = ['middlegame', 'endgame', 'opening', 'short', 'long', 'veryLong', 'oneMove', 'mate', 'mateIn1', 'mateIn2', 'mateIn3', 'mateIn4', 'sacrifice', 'advantage', 'crushing', 'equality', 'quietMove', 'kingsideAttack', 'queensideAttack', 'master', 'masterVsMaster', 'superGM'];
const DIFF = [{ value: '-600', label: 'Easiest' }, { value: '-300', label: 'Easier' }, { value: '0', label: 'Normal' }, { value: '300', label: 'Harder' }, { value: '600', label: 'Hardest' }];
const RUSH = { '3': { secs: 180, label: '3 minutes', step: 60 }, '5': { secs: 300, label: '5 minutes', step: 45 }, surv: { secs: 0, label: 'Survival', step: 40 } };
let DATA = null;
const loadData = () => DATA || (DATA = fetch(`${import.meta.env.BASE_URL}puzzles.json`).then(r => r.json()));
const failedDue = () => Object.values(store.get('pzFailed', {})).filter(x => x.due <= Date.now());

export default function puzzles(app, params, q) {
  let mode = ['mistakes', 'review'].includes(q.get('mode')) ? 'review' : q.get('mode') === 'rush' ? 'rush' : 'rated';
  let theme = q.get('theme') ?? store.get('pzTheme', '');
  let diff = store.get('pzDiff2', '0');
  let cur = null, st = null, timers = [], rush = null, alive = true;
  const later = (f, ms) => { const t = setTimeout(() => { if (alive) f(); }, ms); timers.push(t); return t; };
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
  const EMPTY = '8/8/8/8/8/8/8/8 w - - 0 1';

  html(app, `<div class="play">
    <div class="bcol"><div class="player"><span class="turn" id="turn"></span><span id="ptag"></span></div><div id="pboard"></div><div class="player"><span class="small muted" id="meta"></span></div></div>
    <div class="side">
      ${seg('mode', [{ value: 'rated', label: 'Puzzles', icon: 'puzzles' }, { value: 'rush', label: 'Puzzle Rush', icon: 'timer' }, { value: 'review', label: 'Review', icon: 'retry' }], mode, 'wide')}
      <div class="row nw" style="gap:6px;overflow-x:auto"><span class="xs muted">Drills</span><a class="chip" href="#/drills/streak">${icon('flame', 'sm')}Streak</a><a class="chip" href="#/drills/blindfold">${icon('eye', 'sm')}Blindfold</a><a class="chip" href="#/drills/calculation">${icon('target', 'sm')}Calculation</a><a class="chip" href="#/drills">More</a></div>
      <div class="card panel-fill" id="panel"></div>
    </div></div>`);
  const board = createBoard($('#pboard', app), { onMove });
  bindSegs(app, async (k, v) => {
    if (k !== 'mode') return;
    if (rush && !(await confirmDialog('Stop this Puzzle Rush?', `Your run ends here with a score of ${rush.score}. It will not count as a result.`, 'Stop the run', 'Keep going'))) { $$('[data-seg="mode"] button', app).forEach(b => b.classList.toggle('on', b.dataset.v === mode)); return; }
    endRush(true); mode = v; start();
  });
  leave.guard = () => (rush ? { title: 'Leave Puzzle Rush?', text: `Your run ends and the score of ${rush.score} will not count.` } : null);
  const panel = $('#panel', app);
  const fb = (s, cls = '') => { if (cls === 'bad') play('error'); const el = $('#fb', panel); if (el) el.innerHTML = s ? `<div class="fb ${cls} fade-in">${cls === 'ok' ? icon('check', 'sm') : cls === 'bad' ? icon('x', 'sm') : icon('info', 'sm')}<span>${s}</span></div>` : ''; };
  const turn = (color, txt) => { $('#turn', app).innerHTML = color ? `<i style="background:${color === 'white' ? '#e8ebef' : '#2b2f35'}"></i>${txt || (color === 'white' ? 'White to move' : 'Black to move')}` : ''; };
  function start() {
    clearTimers(); cur = null; $('#ptag', app).innerHTML = ''; $('#meta', app).innerHTML = '';
    if (mode === 'rated') ratedPanel(); else if (mode === 'rush') rushPanel(); else reviewPanel();
  }

  // ── Rated
  function ratedPanel() {
    const t = today();
    html(panel, `<div class="stack lg" style="height:100%">
      <div class="row between nw"><div><div class="xs muted row nw" style="gap:4px">Your puzzle rating</div><div class="row nw" style="gap:var(--s2);align-items:baseline"><span class="pz-big" id="rating">${Math.round(store.get('pzRating', 1500))}</span><span class="pz-delta" id="delta"></span></div></div>
        <div class="row nw" style="gap:var(--s4)"><div class="right"><div class="xs muted">Streak</div><b style="font-size:20px" id="streak">${store.get('pzStreak', 0)}</b></div><div class="right"><div class="xs muted">Today</div><b style="font-size:20px" id="today">${t.ok}/${t.n}</b></div></div></div>
      <div id="fb" style="min-height:44px"></div>
      ${actions()}
      <div class="divider" style="margin:0"></div>
      <div class="grid g2"><div class="field"><label>Theme</label>${themeDropdown()}</div><div class="field"><label>Difficulty</label>${dropdown('diff', DIFF, diff, { width: '100%' })}</div></div>
      <div id="themeinfo" class="small muted" style="margin-top:auto"></div></div>`);
    bindDropdowns(panel, (k, v) => { if (k === 'theme') { theme = v; store.set('pzTheme', v); } else { diff = v; store.set('pzDiff2', v); } nextRated(); });
    bindActions(nextRated);
    weakInfo();
    nextRated();
  }
  const actions = () => `<div class="row"><button class="btn" id="hint">${icon('bulb', 'sm')}Hint</button><button class="btn" id="sol">Solution</button><button class="btn hidden" id="retry">${icon('retry', 'sm')}Retry</button><span class="grow"></span><button class="btn pri" id="next">Next${icon('chevRight', 'sm')}</button></div>`;
  function bindActions(next) { $('#next', panel).onclick = next; $('#hint', panel).onclick = hint; $('#sol', panel).onclick = solution; $('#retry', panel).onclick = retry; }
  function themeDropdown() {
    const opts = [{ value: '', label: 'All themes' }];
    for (const [g, ks] of THEME_GROUPS) { opts.push({ group: g }); ks.forEach(k => opts.push({ value: k, label: THEME_NAMES[k] })); }
    return dropdown('theme', opts, theme, { width: '100%' });
  }
  function weakInfo() {
    const el = $('#themeinfo', panel); if (!el) return;
    const ts = store.get('pzThemes', {});
    const weak = Object.entries(ts).filter(([k, [a]]) => a >= 5 && THEME_NAMES[k] && !GENERIC.includes(k)).map(([k, [a, s]]) => [k, s / a]).sort((a, b) => a[1] - b[1]).slice(0, 3);
    el.innerHTML = weak.length ? `Weakest themes: ${weak.map(([k, p]) => `<a href="#/puzzles?theme=${k}" class="tag" style="margin:2px">${THEME_NAMES[k]} ${Math.round(p * 100)}%</a>`).join('')}` : 'After a few puzzles, your weakest themes show up here.';
  }
  async function nextRated() {
    clearTimers(); fb('');
    const all = await loadData(); if (!alive || mode !== 'rated') return;
    const target = store.get('pzRating', 1500) + +diff;
    const seen = new Set(store.get('pzSeen', []));
    let pool = [];
    for (let w = 75; pool.length < 30 && w <= 2400; w *= 2) pool = all.filter(p => Math.abs(p[3] - target) <= w && !seen.has(p[0]) && (!theme || p[4].split(' ').includes(theme)));
    if (!pool.length) pool = all.filter(p => !theme || p[4].split(' ').includes(theme));
    loadPuzzle(pool[Math.floor(Math.random() * pool.length)]);
  }

  // ── Rush
  function rushPanel() {
    const best = store.get('rushBest', {});
    turn(null); board.set({ fen: EMPTY });
    html(panel, `<div class="stack lg" style="height:100%"><div><h2>Puzzle Rush</h2><p class="small muted" style="margin-top:6px">Solve as many puzzles as you can. They start easy and get harder with every solve. Three mistakes and the run is over.</p></div>
      <div class="stack">${Object.entries(RUSH).map(([k, r]) => `<button class="card mode-card" data-rush="${k}"><span class="ic">${icon(k === 'surv' ? 'infinity' : 'timer')}</span><span class="grow"><b>${r.label}</b><span class="small muted" style="display:block">${k === 'surv' ? 'No clock. Keep going until three mistakes.' : `Beat the clock: ${r.label} in total.`}</span></span><span class="right"><span class="xs muted" style="display:block">Best</span><b>${best[k] ?? '-'}</b></span></button>`).join('')}</div>
      <p class="xs faint" style="margin-top:auto">Rush does not change your puzzle rating. Missed rush puzzles go to Review.</p></div>`);
    $$('[data-rush]', panel).forEach(b => b.onclick = () => startRush(b.dataset.rush));
  }
  function startRush(kind) {
    const cfg = RUSH[kind];
    rush = { kind, cfg, score: 0, strikes: 0, log: [], ends: cfg.secs ? Date.now() + cfg.secs * 1000 : 0, missed: [], tick: null, used: new Set() };
    html(panel, `<div class="stack lg" style="height:100%"><div class="row between nw"><div><div class="xs muted">${cfg.label}</div><div class="timer" id="clock">${cfg.secs ? fmt(cfg.secs) : '--:--'}</div></div>
      <div class="right"><div class="xs muted">Score</div><div class="pz-big" id="score">0</div></div></div>
      <div class="row between"><div class="strikes" id="strikes">${'<i></i>'.repeat(3)}</div><button class="btn ghost sm" id="quit">End run</button></div>
      <div id="fb" style="min-height:44px"></div>
      <div class="rush-log scroll" id="rlog" style="flex:1;align-content:flex-start"></div></div>`);
    $('#quit', panel).onclick = async () => { if (await confirmDialog('End this run?', `You stop now with a score of ${rush.score}.`, 'End run', 'Keep going')) endRush(); };
    if (cfg.secs) rush.tick = setInterval(() => { if (!rush) return; const s = Math.max(0, Math.ceil((rush.ends - Date.now()) / 1000)); const c = $('#clock', panel); if (c) { c.textContent = fmt(s); c.classList.toggle('low', s <= 15); } if (s <= 0) endRush(); }, 250);
    nextRush();
  }
  const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  async function nextRush() {
    if (!rush) return;
    const all = await loadData(); if (!rush) return;
    const target = 450 + rush.score * rush.cfg.step;
    let pool = [];
    for (let w = 50; pool.length < 15 && w <= 1600; w *= 2) pool = all.filter(p => Math.abs(p[3] - target) <= w && !rush.used.has(p[0]) && p[2].split(' ').length <= 6);
    const pz = pool[Math.floor(Math.random() * pool.length)]; rush.used.add(pz[0]);
    loadPuzzle(pz);
  }
  function rushResult(ok) {
    rush.log.push(ok); if (ok) rush.score++; else { rush.strikes++; rush.missed.push(cur.p); }
    $('#score', panel).textContent = rush.score;
    $('#strikes', panel).innerHTML = [0, 1, 2].map(i => `<i class="${i < rush.strikes ? 'x' : ''}">${i < rush.strikes ? icon('x', 'sm') : ''}</i>`).join('');
    $('#rlog', panel).innerHTML = rush.log.map((o, i) => `<span class="${o ? 'ok' : 'no'}">${i + 1}</span>`).join('');
    if (rush.strikes >= 3) return later(() => endRush(), 700);
    later(nextRush, ok ? 250 : 900);
  }
  function endRush(silent) {
    if (!rush) return;
    clearInterval(rush.tick); clearTimers();
    const r = rush; rush = null; if (silent) return;
    const best = store.get('rushBest', {}); const isBest = r.score > 0 && r.score > (best[r.kind] ?? 0);
    if (isBest) { best[r.kind] = r.score; store.set('rushBest', best); }
    store.update('rushHist', [], h => [...h, [Date.now(), r.kind, r.score]].slice(-200)); if (r.log.length) logActivity('rush', r.log.length);
    r.missed.forEach(p => store.update('pzFailed', {}, f => { f[p[0]] = { ...schedule(f[p[0]] || {}, false), p }; return f; }));
    cur = null; board.set({ fen: board.fen || EMPTY, interactive: false });
    html(panel, `<div class="stack lg" style="height:100%"><div class="center" style="padding:var(--s5) 0"><div class="xs muted">${r.cfg.label}</div><div class="pz-big" style="font-size:64px;margin:var(--s2) 0">${r.score}</div>
      ${isBest ? '<span class="tag good">New best score</span>' : `<span class="small muted">Your best: ${best[r.kind]}</span>`}</div>
      <div class="rush-log">${r.log.map((o, i) => `<span class="${o ? 'ok' : 'no'}">${i + 1}</span>`).join('')}</div>
      ${r.missed.length ? `<p class="small muted">The ${plural(r.missed.length, 'puzzle')} you missed ${r.missed.length === 1 ? 'is' : 'are'} now in Review.</p>` : ''}
      <div class="row" style="margin-top:auto"><button class="btn pri" id="again">${icon('retry', 'sm')}Play again</button><button class="btn ghost" id="other">Other modes</button></div></div>`);
    $('#again', panel).onclick = () => startRush(r.kind); $('#other', panel).onclick = rushPanel;
  }

  // ── Review
  function reviewPanel() {
    clearTimers();
    const mist = deckDue(), failed = failedDue();
    html(panel, `<div class="stack lg" style="height:100%"><div><h2>Review</h2><p class="small muted" style="margin-top:6px">Positions from your own games where you went wrong, and puzzles you missed. Each one comes back after 1, 3, 7 and 16 days until you know it.</p></div>
      <div class="row nw" style="gap:var(--s5)"><div><div class="xs muted">Due now</div><b style="font-size:22px">${mist.length + failed.length}</b></div><div><div class="xs muted">From your games</div><b style="font-size:22px">${mist.length}</b></div><div><div class="xs muted">Missed puzzles</div><b style="font-size:22px">${failed.length}</b></div></div>
      <div id="rbody" class="stack" style="flex:1"></div></div>`);
    const rb = $('#rbody', panel);
    if (!mist.length && !failed.length) {
      cur = null; turn(null); board.set({ fen: EMPTY }); $('#meta', app).innerHTML = ''; $('#ptag', app).innerHTML = '';
      const total = Object.keys(deck()).length + Object.keys(store.get('pzFailed', {})).length;
      rb.innerHTML = empty('check', 'Nothing to review right now', total ? `All ${plural(total, 'position')} are scheduled for later. Come back tomorrow.` : 'Analyse a game on the Games page, or miss a puzzle, and those positions land here.', '<button class="btn pri" id="gorated">Play rated puzzles</button>');
      $('#gorated', rb).onclick = () => { mode = 'rated'; $$('[data-seg=mode] button', app).forEach(b => b.classList.toggle('on', b.dataset.v === 'rated')); start(); };
      return;
    }
    rb.innerHTML = `<div id="fb" style="min-height:44px"></div>${actions()}`;
    bindActions(() => { if (cur?.kind === 'mistake' && !st.done) updateDeck(cur.item.id, false); reviewPanel(); });
    if (mist.length) {
      const it = mist[0];
      cur = { kind: 'mistake', item: it, fen: it.fen }; st = { failed: false, done: false };
      board.set({ fen: it.fen, orientation: colorOf(it.fen), interactive: colorOf(it.fen) });
      turn(colorOf(it.fen), `${colorOf(it.fen) === 'white' ? 'White' : 'Black'} to move`);
      $('#ptag', app).innerHTML = '<span class="tag acc">Your game</span>';
      $('#meta', app).innerHTML = `You played ${esc(it.label || '')} here${it.url ? ` · <a href="${esc(it.url)}" target="_blank" rel="noopener">open game</a>` : ''}`;
      fb(`Find a better move than the one you played.${it.why ? ' ' + esc(it.why) : ''}`);
    } else loadPuzzle(failed[0].p);
  }

  // ── Puzzle play
  function loadPuzzle(pz) {
    const [id, fen, moves, rating, themes] = pz;
    cur = { kind: 'puzzle', p: pz, id, fen, moves: moves.split(' '), rating, themes: themes.split(' ') };
    st = { idx: 0, failed: false, done: false, counted: false };
    const solver = colorOf(fen) === 'white' ? 'black' : 'white';
    board.set({ fen, orientation: solver });
    turn(solver);
    $('#ptag', app).innerHTML = mode === 'rush' ? '' : `<span class="tag">Rated ${rating}</span>`;
    $('#meta', app).innerHTML = mode === 'rush' ? '' : `Puzzle ${esc(id)} from the Lichess database`;
    setButtons('fresh');
    later(playOpp, mode === 'rush' ? 350 : 600);
  }
  const fenAt = n => { const c = new Chess(cur.fen); for (const u of cur.moves.slice(0, n)) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); return c.fen(); };
  const lastOf = n => (n ? [cur.moves[n - 1].slice(0, 2), cur.moves[n - 1].slice(2, 4)] : undefined);
  function playOpp() {
    const f = fenAt(st.idx + 1); st.idx++;
    board.set({ fen: f, lastMove: lastOf(st.idx), interactive: st.idx < cur.moves.length ? colorOf(f) : false });
  }
  function setButtons(state) {
    const r = $('#retry', panel), h = $('#hint', panel), s = $('#sol', panel);
    if (!r) return;
    r.classList.toggle('hidden', state !== 'failed');
    h.disabled = state === 'done'; s.disabled = state === 'done';
  }
  function onMove(mv, fenAfter) {
    if (!cur || st.done) return;
    const uci = mv.from + mv.to + (mv.promotion || '');
    if (cur.kind === 'mistake') return onMistakeMove(uci, fenAfter, mv);
    const want = cur.moves[st.idx];
    const okMove = uci === want || mv.from + mv.to === want.slice(0, 4) || (new Chess(fenAfter).isCheckmate() && st.idx === cur.moves.length - 1);
    if (!okMove) {
      board.set({ fen: fenAfter, lastMove: [mv.from, mv.to] });
      if (mode === 'rush') { st.done = true; fb('Missed. Next puzzle.', 'bad'); return rushResult(false); }
      fb('Not the move. Try again, or look at the solution.', 'bad');
      fail(); setButtons('failed');
      later(() => { if (!st.done) board.set({ fen: fenAt(st.idx), interactive: colorOf(fenAt(st.idx)), lastMove: lastOf(st.idx) }); }, 700);
      return;
    }
    const f = fenAt(st.idx + 1); st.idx++;
    board.set({ fen: f, lastMove: [mv.from, mv.to] });
    if (st.idx >= cur.moves.length) return solved();
    if (mode !== 'rush') fb('Correct. Keep going.', 'ok');
    later(playOpp, 350);
  }
  function fail() {
    if (st.failed) return; st.failed = true;
    if (cur.kind === 'puzzle' && mode !== 'rush') { store.update('pzFailed', {}, f => { f[cur.id] = { ...schedule(f[cur.id] || {}, false), p: cur.p }; return f; }); count(false); }
  }
  function count(ok) {
    if (st.counted || mode === 'rush') return; st.counted = true; logActivity('pz');
    if (mode === 'rated') {
      const r = store.get('pzRating', 1500);
      const exp = 1 / (1 + Math.pow(10, (cur.rating - r) / 400));
      const n = store.get('pzCount', 0); const K = n < 20 ? 60 : n < 60 ? 32 : 20;
      const nr = r + K * ((ok ? 1 : 0) - exp);
      store.set('pzRating', nr); store.set('pzCount', n + 1);
      store.update('pzHist', [], h => [...h, [Date.now(), Math.round(nr)]].slice(-400));
      const d = Math.round(nr) - Math.round(r);
      const de = $('#delta', panel); if (de) { de.textContent = (d >= 0 ? '+' : '') + d; de.className = 'pz-delta ' + (d >= 0 ? 'good' : 'bad'); }
      const re = $('#rating', panel); if (re) re.textContent = Math.round(nr);
    }
    store.set('pzStreak', ok ? store.get('pzStreak', 0) + 1 : 0);
    const day = new Date().toDateString();
    store.update('pzToday', { d: day, n: 0, ok: 0 }, t => (t.d === day ? { d: day, n: t.n + 1, ok: t.ok + (ok ? 1 : 0) } : { d: day, n: 1, ok: ok ? 1 : 0 }));
    store.update('pzThemes', {}, ts => { for (const t of cur.themes) { const v = ts[t] || [0, 0]; ts[t] = [v[0] + 1, v[1] + (ok ? 1 : 0)]; } return ts; });
    store.update('pzSeen', [], s => [cur.id, ...s].slice(0, 4000));
    const t = today(); const se = $('#streak', panel), te = $('#today', panel);
    if (se) se.textContent = store.get('pzStreak', 0); if (te) te.textContent = `${t.ok}/${t.n}`;
    weakInfo();
  }
  function solved() {
    st.done = true; setButtons('done'); play('correct');
    board.set({ fen: board.fen, interactive: false, lastMove: lastOf(st.idx) });
    if (mode === 'rush') { fb('Solved.', 'ok'); return rushResult(true); }
    if (!st.failed) count(true);
    if (mode === 'review') store.update('pzFailed', {}, f => { if (f[cur.id]) { f[cur.id] = { ...schedule(f[cur.id], !st.failed), p: cur.p }; if (f[cur.id].box >= 4) delete f[cur.id]; } return f; });
    const specific = cur.themes.filter(t => !GENERIC.includes(t));
    const lesson = [...specific, ...cur.themes].map(t => LESSONS.find(l => (l.puzzleThemes || []).includes(t))).find(Boolean);
    const names = cur.themes.filter(t => THEME_NAMES[t]).map(t => THEME_NAMES[t]);
    fb(`<b>${st.failed ? 'Solved after a miss.' : 'Solved.'}</b> ${names.length ? `Theme: ${esc(names.slice(0, 3).join(', '))}.` : ''}${lesson ? ` <a href="#/lesson/${lesson.id}">Lesson: ${esc(lesson.title)}</a>` : ''}`, 'ok');
    if (store.get('pzAuto', true) && !st.failed) later(mode === 'review' ? reviewPanel : nextRated, 1100);
  }
  function retry() {
    fb('');
    if (cur.kind === 'puzzle') { st.idx = 1; st.done = false; board.set({ fen: fenAt(1), interactive: colorOf(fenAt(1)), lastMove: lastOf(1) }); }
    else { st.done = false; board.set({ fen: cur.fen, interactive: colorOf(cur.fen) }); }
    setButtons('failed');
  }
  function hint() {
    if (!cur || st.done) return;
    if (cur.kind === 'puzzle') { fail(); const u = cur.moves[st.idx]; board.shapes([{ orig: u.slice(0, 2), brush: 'green' }]); }
    else { board.shapes([{ orig: cur.item.best.slice(0, 2), brush: 'green' }]); st.failed = true; }
    fb('Move the highlighted piece.');
  }
  async function solution() {
    if (!cur || st.done) return;
    fail(); st.done = true; clearTimers(); setButtons('done');
    if (cur.kind === 'mistake') {
      updateDeck(cur.item.id, false);
      board.set({ fen: cur.fen, shapes: [arrow(cur.item.best, 'green')] });
      fb(`The best move is <b>${esc(uciToSan(cur.fen, cur.item.best))}</b>. This position comes back soon.`);
      return;
    }
    for (let i = st.idx; i < cur.moves.length; i++) { await new Promise(r => later(r, 650)); if (!alive) return; board.set({ fen: fenAt(i + 1), lastMove: lastOf(i + 1) }); }
    fb(`Solution: ${esc(pvToSan(cur.fen, cur.moves).slice(1).join(' '))}. This puzzle comes back in Review.`);
    $('#retry', panel)?.classList.remove('hidden');
  }
  async function onMistakeMove(uci, fenAfter, mv) {
    board.set({ fen: fenAfter, lastMove: [mv.from, mv.to] });
    const it = cur.item; const me = colorOf(it.fen) === 'white' ? 'w' : 'b';
    let ok = it.ok.includes(uci);
    if (!ok && uci === it.played) { fb('That is what you played in the game. Try again.', 'bad'); st.failed = true; setButtons('failed'); return later(retry, 900); }
    if (!ok) {
      fb('Checking your move');
      const a = await engine.analyse(it.fen, { depth: 14, multipv: 1, movetime: 2000 }), b = await engine.analyse(fenAfter, { depth: 13, multipv: 1, movetime: 2000 });
      const w = s => (me === 'w' ? winPct(s) : 100 - winPct(s));
      ok = w(a.lines[0]) - (new Chess(fenAfter).isCheckmate() ? 100 : w(b.lines[0])) <= 6;
    }
    if (!ok) { fb('Not good enough. Try again, or look at the solution.', 'bad'); st.failed = true; setButtons('failed'); return later(() => { if (!st.done) retry(); }, 900); }
    st.done = true; setButtons('done'); updateDeck(it.id, !st.failed); logActivity('pz');
    fb(`<b>${uci === it.best ? 'Best move.' : 'Good move.'}</b> ${st.failed ? 'It comes back soon.' : 'Next review in a few days.'}`, 'ok');
    if (store.get('pzAuto', true) && !st.failed) later(reviewPanel, 1300);
  }
  function today() { const d = new Date().toDateString(); const t = store.get('pzToday', { d: '', n: 0, ok: 0 }); return t.d === d ? t : { n: 0, ok: 0 }; }
  start();
  return () => { alive = false; clearTimers(); if (rush) clearInterval(rush.tick); };
}
