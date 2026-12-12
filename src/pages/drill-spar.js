// Sparring with training wheels: a full game against Stockfish at a chosen strength, from the start or from
// an opening. The blunder alarm checks your move before it is played: if it loses 2 pawns or more,
// you get a warning and can take it back. Clocks are optional. At the end, open the game on the analysis board.
import { Chess } from 'chess.js';
import { $, $$, esc, icon, seg, bindSegs, dropdown, bindDropdowns, sw, leave, confirmDialog, toast, plural } from '../ui.js';
import { play } from '../lib/sound.js';
import { createBoard, arrow, uciToSan } from '../lib/board.js';
import { Engine, engine } from '../lib/engine.js';
import { store } from '../lib/store.js';
import { username } from '../lib/profile.js';
import { OPENINGS } from '../lib/lessons.js';
import { parseLine, START_FEN } from '../lib/line.js';
import { logActivity } from '../lib/activity.js';
import { cpLoss, fmtTime } from '../lib/drill-logic.js';
import { timers, moveListHtml, stat } from './drill-common.js';

// Strength levels. Below 1320 Stockfish has no Elo setting, so the lowest levels use Skill Level 0,
// a very shallow search and now and then a random move. The numbers are rough guides.
export const LEVELS = [
  { value: '800', label: 'About 800', skill: 0, depth: 1, movetime: 150, random: 0.25 },
  { value: '1100', label: 'About 1100', skill: 0, depth: 3, movetime: 250, random: 0.1 },
  { value: '1350', label: '1350', elo: 1350, depth: 10, movetime: 500 },
  { value: '1500', label: '1500', elo: 1500, depth: 12, movetime: 600 },
  { value: '1700', label: '1700', elo: 1700, depth: 12, movetime: 700 },
  { value: '2000', label: '2000', elo: 2000, depth: 14, movetime: 800 },
  { value: '2400', label: '2400', elo: 2400, depth: 16, movetime: 1000 },
  { value: 'max', label: 'Full strength', skill: 20, depth: 18, movetime: 1200 },
];
const CLOCKS = { none: { label: 'No clock' }, '10': { label: '10 min', ms: 600e3, inc: 0 }, '15': { label: '15 + 10', ms: 900e3, inc: 10e3 }, '30': { label: '30 min', ms: 1800e3, inc: 0 } };
const ALARM_CP = 200; // 2 pawns
const levelOf = v => LEVELS.find(l => l.value === v) || LEVELS[3];

let sparEngine = null;
async function strengthEngine(lv) {
  if (!sparEngine) sparEngine = new Engine();
  await sparEngine.start();
  sparEngine.send('setoption name Hash value 16');
  if (lv.elo) { sparEngine.send('setoption name UCI_LimitStrength value true'); sparEngine.send(`setoption name UCI_Elo value ${lv.elo}`); }
  else { sparEngine.send('setoption name UCI_LimitStrength value false'); sparEngine.send(`setoption name Skill Level value ${lv.skill}`); }
  sparEngine.send('ucinewgame');
  return sparEngine;
}

export default function sparDrill(app) {
  const T = timers();
  let cfg = { level: '1500', color: 'w', opening: '', alarm: true, clock: 'none', ...store.get('drSparCfg', {}) };
  let g = null; // the game in progress
  leave.guard = () => (g && !g.over && g.chess.history().length ? { title: 'Leave this game?', text: 'The game is not finished. It will be lost.' } : null);

  // ── Setup
  function setup() {
    g = null; T.clear();
    const st = store.get('drSpar', { games: 0, w: 0, d: 0, l: 0 });
    const ops = [{ value: '', label: 'Start position' }, { group: 'White openings' }, ...OPENINGS.filter(o => o.side === 'white').map(o => ({ value: o.id, label: o.name })), { group: 'Black openings' }, ...OPENINGS.filter(o => o.side !== 'white').map(o => ({ value: o.id, label: o.name }))];
    app.innerHTML = `<a class="crumb" href="#/drills">${icon('chevLeft', 'sm')}Drills</a>
      <div class="ph"><div><h1>Sparring</h1><p class="sub">A full game against Stockfish at your level, with training wheels. The blunder alarm warns you before a move that loses material.</p></div></div>
      <div class="dr-setup">
        <div class="card stack lg">
          <div class="field"><label>Stockfish strength</label>${seg('level', LEVELS.map(l => ({ value: l.value, label: l.label })), cfg.level, 'dr-wrap')}</div>
          <div class="grid g2"><div class="field"><label>You play</label>${seg('color', [{ value: 'w', label: 'White' }, { value: 'b', label: 'Black' }, { value: 'r', label: 'Random' }], cfg.color, 'wide')}</div>
            <div class="field"><label>Clock</label>${seg('clock', Object.entries(CLOCKS).map(([value, c]) => ({ value, label: c.label })), cfg.clock, 'wide dr-wrap')}</div></div>
          <div class="field"><label>Start from</label>${dropdown('opening', ops, cfg.opening, { width: '100%' })}<span class="hint">With an opening, the first moves of its main line are played for both sides.</span></div>
          <div class="dr-alarm">${sw('alarm', 'Blunder alarm', cfg.alarm)}<span class="xs muted">Before your move is played, Stockfish checks it. If it loses 2 pawns or more, you get a warning.</span></div>
          <div class="row"><button class="btn pri lg" id="go">${icon('play', 'sm')}Start the game</button></div>
        </div>
        <div class="card stack">
          <h3>Your sparring record</h3>
          <div class="row nw" style="gap:var(--s5)">${stat('Games', st.games)}${stat('Won', st.w)}${stat('Draw', st.d)}${stat('Lost', st.l)}</div>
          ${st.last ? `<p class="small muted">Last game: ${esc(st.last.text)}</p>` : '<p class="small muted">No games yet. Pick a level a bit above your own and play slowly.</p>'}
          <p class="xs faint">Tip: play with the alarm on until it stops going off, then turn it off.</p>
        </div>
      </div>`;
    const save = () => store.set('drSparCfg', cfg);
    bindSegs(app, (k, v) => { cfg[k] = v; save(); });
    bindDropdowns(app, (k, v) => {
      cfg.opening = v; const o = OPENINGS.find(x => x.id === v);
      if (o && cfg.color !== 'r') { cfg.color = o.side === 'white' ? 'w' : 'b'; $$('[data-seg="color"] button', app).forEach(b => b.classList.toggle('on', b.dataset.v === cfg.color)); }
      save();
    });
    $('#alarm', app).onchange = e => { cfg.alarm = e.target.checked; save(); };
    $('#go', app).onclick = startGame;
  }

  // ── Game
  async function startGame() {
    const lv = levelOf(cfg.level), me = cfg.color === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : cfg.color;
    const chess = new Chess();
    const op = OPENINGS.find(o => o.id === cfg.opening);
    if (op?.lines?.[0]) { const r = parseLine(START_FEN, op.lines[0].moves); for (const m of r.moves.slice(0, 10)) chess.move(m.san); }
    const clock = CLOCKS[cfg.clock];
    g = { lv, me, chess, op, over: false, result: null, alarms: 0, saved: 0, takebacks: 0, bookPlies: chess.history().length, busy: false, pending: null, pre: null,
      clock: clock.ms ? { w: clock.ms, b: clock.ms, inc: clock.inc, last: Date.now() } : null };
    const meName = username() || 'You', sfName = `Stockfish ${lv.label.replace('About ', '')}`;
    app.innerHTML = `<a class="crumb" href="#/drills">${icon('chevLeft', 'sm')}Drills</a>
      <div class="play dr-play">
        <div class="bcol">
          <div class="player"><span class="who"><i class="sw" style="background:${me === 'w' ? '#2b2f35' : '#e8ebef'}"></i><span>${esc(sfName)}</span></span><span class="clk ${g.clock ? '' : 'hidden'}" id="clk-op"></span></div>
          <div id="sboard"></div>
          <div class="player"><span class="who"><i class="sw" style="background:${me === 'w' ? '#e8ebef' : '#2b2f35'}"></i><span>${esc(meName)}</span>${cfg.alarm ? `<span class="tag acc" title="Blunder alarm is on">${icon('bulb', 'sm')}Alarm</span>` : ''}</span><span class="clk ${g.clock ? '' : 'hidden'}" id="clk-me"></span></div>
        </div>
        <div class="side">
          <div class="card dr-status" id="status"></div>
          <div class="card panel-fill" style="padding:var(--s3)"><div class="dr-moves scroll" id="mlist" style="flex:1"></div></div>
          <div class="row"><button class="btn" id="undo">${icon('retry', 'sm')}Take back</button><button class="btn" id="flip">${icon('flip', 'sm')}Flip</button><span class="grow"></span><button class="btn danger" id="resign">Resign</button></div>
        </div>
      </div>`;
    g.board = createBoard($('#sboard', app), { orientation: me === 'w' ? 'white' : 'black', onMove });
    $('#flip', app).onclick = () => g.board.flip();
    $('#undo', app).onclick = takeBack;
    $('#resign', app).onclick = async () => { if (g.over) return; if (await confirmDialog('Resign this game?', 'Stockfish wins this one.', 'Resign', 'Keep playing')) finish(g.me === 'w' ? '0-1' : '1-0', 'You resigned'); };
    if (g.clock) T.every(tickClock, 200);
    status(op ? `${esc(op.name)}: the opening moves are played. ${chess.turn() === me ? 'Your move.' : 'Stockfish is to move.'}` : (me === 'w' ? 'You have White. Your move.' : 'You have Black. Stockfish moves first.'));
    let eng; try { eng = await strengthEngine(lv); } catch { status('Could not start Stockfish.', 'bad'); return; }
    if (!T.alive) return;
    g.eng = eng;
    render();
    if (chess.turn() !== me) engineMove(); else myTurn();
  }
  const myColorName = () => (g.me === 'w' ? 'white' : 'black');
  function render(shapes = []) {
    const h = g.chess.history({ verbose: true }); const last = h[h.length - 1];
    g.board.set({ fen: g.chess.fen(), lastMove: last ? [last.from, last.to] : undefined, interactive: !g.over && !g.busy && g.chess.turn() === g.me ? myColorName() : false, shapes });
    const sans = h.map(m => m.san);
    $('#mlist', app).innerHTML = sans.length ? moveListHtml(START_FEN, sans, sans.map((_, i) => (i < g.bookPlies ? 'dim' : ''))) : '<span class="small faint">No moves yet.</span>';
    const ml = $('#mlist', app); ml.scrollTop = ml.scrollHeight;
    $('#undo', app).disabled = g.over || g.busy || !myMoves();
    drawClocks();
  }
  function status(htmlText, cls = '') { const el = $('#status', app); if (el) el.innerHTML = `<div class="fb ${cls}">${icon(cls === 'ok' ? 'check' : cls === 'bad' ? 'x' : cls === 'warn' ? 'bulb' : 'info', 'sm')}<span>${htmlText}</span></div>`; }

  // Start a quick evaluation of the position before your move, so the alarm can compare.
  function myTurn() {
    if (g.over) return;
    if (cfg.alarm) { const fen = g.chess.fen(); g.pre = { fen, p: engine.analyse(fen, { depth: 10, multipv: 1, movetime: 1500 }).catch(() => null) }; }
    render();
  }
  async function onMove(mv, fenAfter) {
    if (!g || g.over || g.busy || g.chess.turn() !== g.me) return;
    const uci = mv.from + mv.to + (mv.promotion || '');
    if (cfg.alarm && !new Chess(fenAfter).isGameOver()) {
      g.busy = true;
      g.board.set({ fen: fenAfter, lastMove: [mv.from, mv.to], interactive: false });
      status('<span class="row nw" style="gap:8px"><span class="spinner"></span>Checking your move</span>');
      const before = g.pre && g.pre.fen === g.chess.fen() ? await g.pre.p : null;
      let after = null; try { after = await engine.analyse(fenAfter, { depth: 10, multipv: 1, movetime: 1500 }); } catch {}
      if (!T.alive || !g || g.over) return;
      g.busy = false;
      const b = before?.lines?.[0], a = after?.lines?.[0];
      if (b && a && cpLoss(b, a, g.me) >= ALARM_CP) {
        g.alarms++;
        return warn(uci, a, cpLoss(b, a, g.me));
      }
    }
    commit(uci);
  }
  function warn(uci, after, loss) {
    g.busy = true; render();
    const c = new Chess(g.chess.fen()); c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' });
    g.board.set({ fen: c.fen(), lastMove: [uci.slice(0, 2), uci.slice(2, 4)], interactive: false, shapes: [] });
    const pawns = loss >= 900 ? 'a lot' : `about ${Math.round(loss / 100)} pawns`;
    $('#status', app).innerHTML = `<div class="dr-warn fade-in"><div class="row nw" style="gap:8px">${icon('bulb')}<b>Are you sure? Something is hanging.</b></div>
      <p class="small">After ${esc(uciToSan(g.chess.fen(), uci))} Stockfish finds a reply that wins ${pawns}. Look for checks, captures and attacks.</p>
      <div class="row"><button class="btn solid" id="tb">${icon('retry', 'sm')}Take it back</button><button class="btn" id="hint">Show the reply</button><button class="btn ghost" id="anyway">Play it anyway</button></div></div>`;
    $('#tb', app).onclick = () => { g.busy = false; g.saved++; status('Taken back. Find a safer move.'); render(); };
    $('#hint', app).onclick = e => { e.currentTarget.disabled = true; if (after.pv?.[0]) g.board.shapes([arrow(after.pv[0], 'red')]); };
    $('#anyway', app).onclick = () => { g.busy = false; commit(uci); };
  }
  function commit(uci) {
    tickClock(); if (g.over) return;
    g.chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' });
    addInc(g.me);
    status('Stockfish is thinking.');
    render();
    if (checkEnd()) return;
    engineMove();
  }
  async function engineMove() {
    if (g.over) return;
    g.busy = true; render();
    const my = g, fen = g.chess.fen(), t0 = Date.now();
    let uci = null;
    const legal = g.chess.moves({ verbose: true });
    if (g.lv.random && Math.random() < g.lv.random) { const m = legal[Math.floor(Math.random() * legal.length)]; uci = m.from + m.to + (m.promotion || ''); }
    else { try { const r = await g.eng.analyse(fen, { depth: g.lv.depth, multipv: 1, movetime: g.lv.movetime }); uci = r.best && r.best !== '(none)' ? r.best : r.lines[0]?.pv[0]; } catch { return; } }
    const wait = 450 - (Date.now() - t0); if (wait > 0) await T.wait(wait);
    if (!T.alive || g !== my || g.over) return;
    if (!uci) { const m = legal[0]; uci = m.from + m.to + (m.promotion || ''); }
    tickClock(); if (g.over) return;
    g.chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || undefined });
    addInc(g.me === 'w' ? 'b' : 'w');
    g.busy = false;
    if (checkEnd()) return render();
    status(g.chess.inCheck() ? '<b>Check.</b> Your move.' : 'Your move.');
    myTurn();
  }
  const myMoves = () => g.chess.history({ verbose: true }).slice(g.bookPlies).filter(m => m.color === g.me).length;
  function takeBack() {
    if (!g || g.over || g.busy || !myMoves()) return;
    do { g.chess.undo(); } while (g.chess.turn() !== g.me && g.chess.history().length > g.bookPlies);
    g.takebacks++; status('Move taken back. Your move.'); myTurn();
  }
  // ── Clocks
  function addInc(color) { if (!g.clock) return; g.clock[color] += g.clock.inc; g.clock.last = Date.now(); drawClocks(); }
  function tickClock() {
    if (!g || !g.clock || g.over) return;
    const now = Date.now(), turn = g.chess.turn(); g.clock[turn] -= now - g.clock.last; g.clock.last = now;
    if (g.clock[turn] <= 0) { g.clock[turn] = 0; drawClocks(); return finish(turn === 'w' ? '0-1' : '1-0', turn === g.me ? 'You ran out of time' : 'Stockfish ran out of time'); }
    drawClocks();
  }
  function drawClocks() {
    if (!g.clock) return;
    const op = g.me === 'w' ? 'b' : 'w', a = $('#clk-me', app), b = $('#clk-op', app);
    if (a) { a.textContent = fmtTime(g.clock[g.me]); a.classList.toggle('dr-run', !g.over && g.chess.turn() === g.me); a.classList.toggle('dr-low', g.clock[g.me] < 30e3); }
    if (b) { b.textContent = fmtTime(g.clock[op]); b.classList.toggle('dr-run', !g.over && g.chess.turn() === op); }
  }
  // ── End
  function checkEnd() {
    const c = g.chess; if (!c.isGameOver()) return false;
    if (c.isCheckmate()) finish(c.turn() === 'w' ? '0-1' : '1-0', c.turn() === g.me ? 'Checkmate. Stockfish wins.' : 'Checkmate. You win.');
    else finish('1/2-1/2', c.isStalemate() ? 'Stalemate' : c.isThreefoldRepetition() ? 'Draw by repetition' : c.isInsufficientMaterial() ? 'Draw: not enough material' : 'Draw by the 50-move rule');
    return true;
  }
  function finish(result, why) {
    if (g.over) return;
    g.over = true; g.busy = false; g.result = result; T.clear();
    const res = result === '1/2-1/2' ? 'd' : (result === '1-0') === (g.me === 'w') ? 'w' : 'l';
    play(res === 'w' ? 'victory' : 'notify');
    const moves = Math.ceil(g.chess.history().length / 2);
    const text = `${{ w: 'won', d: 'drew', l: 'lost' }[res]} against Stockfish ${g.lv.label.replace('About ', '')} in ${plural(moves, 'move')}`;
    store.update('drSpar', { games: 0, w: 0, d: 0, l: 0 }, s => ({ ...s, games: s.games + 1, [res]: (s[res] || 0) + 1, alarms: (s.alarms || 0) + g.alarms, last: { res, text: `You ${text}.`, at: Date.now(), level: g.lv.value } }));
    logActivity('tr');
    render();
    const pgn = pgnOf();
    $('#status', app).innerHTML = `<div class="dr-end fade-in">
      <div class="dr-end-h ${res}"><b>${{ w: 'You won', d: 'Draw', l: 'You lost' }[res]}</b><span class="small muted">${esc(why)}</span></div>
      <div class="row nw" style="gap:var(--s5)">${stat('Moves', moves)}${cfg.alarm ? stat('Alarms', g.alarms) + stat('Saved', g.saved) : ''}${stat('Take-backs', g.takebacks)}</div>
      <div class="row"><button class="btn pri" id="toboard">${icon('analyse', 'sm')}Open on the analysis board</button><button class="btn" id="pgn">Copy PGN</button></div>
      <div class="row"><button class="btn" id="again">${icon('retry', 'sm')}Play again</button><button class="btn ghost" id="settings">Change settings</button></div></div>`;
    $('#toboard', app).onclick = () => openOnBoard(pgn);
    $('#pgn', app).onclick = () => { navigator.clipboard?.writeText(pgn).then(() => toast('PGN copied'), () => toast('Could not copy')); };
    $('#again', app).onclick = startGame; $('#settings', app).onclick = setup;
  }
  function pgnOf() {
    const c = new Chess(); for (const m of g.chess.history()) c.move(m);
    const me = username() || 'You', sf = `Stockfish ${g.lv.label.replace('About ', '')}`;
    const d = new Date();
    c.setHeader('Event', 'Matex sparring'); c.setHeader('Date', `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`);
    c.setHeader('White', g.me === 'w' ? me : sf); c.setHeader('Black', g.me === 'w' ? sf : me); c.setHeader('Result', g.result || '*');
    return c.pgn();
  }
  setup();
  return () => { T.stop(); g = null; try { sparEngine?.worker?.terminate(); } catch {} sparEngine = null; };
}

// The analysis board reads a pasted PGN from its load box: go there and load the game into it.
function openOnBoard(pgn) {
  location.hash = '#/board';
  const t0 = Date.now();
  const tryLoad = () => {
    const inp = document.querySelector('#app #fen'), btn = document.querySelector('#app #load');
    if (inp && btn) { inp.value = pgn; btn.click(); return; }
    if (Date.now() - t0 < 3000) setTimeout(tryLoad, 80);
  };
  setTimeout(tryLoad, 80);
}
