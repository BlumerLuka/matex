// Home: what to do next, your recent games as boards, and quick ways into training. Few numbers, no streaks.
import { Chess } from 'chess.js';
import { $, $$, esc, html, icon, tcIcon, fmtDate, plural, toast } from '../ui.js';
import { profile } from '../lib/profile.js';
import { store } from '../lib/store.js';
import { recentGames, gameRow, playerStats } from '../lib/chesscom.js';
import { rememberGame } from './games.js';
import { deckDue } from '../lib/srs.js';
import { LESSONS, OPENINGS, lessonsFor } from '../lib/lessons.js';
import { TAGS } from '../lib/explain.js';
import { miniBoard } from '../lib/optree.js';
import { reviewing } from '../lib/autoreview.js';
import { createBoard, colorOf } from '../lib/board.js';
import { play } from '../lib/sound.js';
import { addNote } from './notes.js';

const LV = ['Core', 'Club', 'Advanced'];
const finalFen = pgn => { try { const c = new Chess(); c.loadPgn(pgn); return c.fen(); } catch { return null; } };

export default function home(app) {
  const p = profile(); let alive = true;
  const hour = new Date().getHours();
  const hi = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const name = p.displayName || p.username || '';
  const an = store.get('analysed', {});
  const due = deckDue().length + Object.values(store.get('pzFailed', {})).filter(x => x.due <= Date.now()).length;
  // Your weak spot: the mistake type that cost you most across reviewed games
  const tags = {}; Object.values(an).forEach(g => Object.entries(g.tags || {}).forEach(([k, v]) => { tags[k] = (tags[k] || 0) + v; }));
  const topTag = Object.entries(tags).sort((a, b) => b[1] - a[1])[0]?.[0];
  const doneL = store.get('lessonsDone', {});
  const forTag = topTag ? lessonsFor([topTag]).find(l => l.href.startsWith('#/lesson/') && !doneL[l.href.split('/').pop()]) : null;
  const nextLesson = forTag ? LESSONS.find(l => `#/lesson/${l.id}` === forTag.href) : [...LESSONS].sort((a, b) => LV.indexOf(a.level) - LV.indexOf(b.level)).find(l => !doneL[l.id]);
  const started = OPENINGS.filter(o => store.get('opPos', {})[o.id] || store.get('opSrs', {})[o.id]);
  const rushBest = Math.max(0, ...Object.values(store.get('rushBest', {})));

  html(app, `
    <section class="hero card" id="hero">
      <div class="hero-txt">
        <span class="hero-hi">${hi}${name ? ', ' + esc(name) : ''}</span>
        <div id="next"><h1 class="hero-h">Ready for some chess?</h1></div>
        <div class="rchips" id="rchips"></div>
      </div>
      <div class="dpz" id="dpz"><div class="dpz-h"><span class="dpz-t">${icon('puzzles', 'sm')}Puzzle of the day</span><span class="xs muted" id="dpzr"></span></div><div class="dpz-b" id="dpzb"><div class="skel" style="aspect-ratio:1"></div></div><div class="dpz-f" id="dpzf"><span class="small muted">Loading</span></div></div>
    </section>

    <div class="sec-title"><h2>Your recent games</h2><a class="small" href="#/games">All games</a></div>
    <div class="gstrip" id="gstrip">${Array.from({ length: 4 }, () => '<div class="gcard skel" style="height:250px"></div>').join('')}</div>

    <div class="sec-title"><h2>Train</h2></div>
    <div class="tiles">
      <a class="tile t1" href="#/puzzles"><span class="ti">${icon('puzzles')}</span><b>Puzzles</b><span class="tv">${Math.round(store.get('pzRating', 1500))}</span><span class="small">${due ? `${plural(due, 'position')} to review` : 'Your puzzle rating'}</span></a>
      <a class="tile t2" href="#/puzzles?mode=rush"><span class="ti">${icon('timer')}</span><b>Puzzle Rush</b><span class="tv">${rushBest || 'Go'}</span><span class="small">${rushBest ? 'Your best score' : 'As many as you can'}</span></a>
      <a class="tile t3" href="${started.length ? `#/opening/${started[0].id}` : '#/openings'}"><span class="ti">${icon('openings')}</span><b>Openings</b><span class="tv sm">${esc(started[0]?.name || 'Pick one')}</span><span class="small">${started.length ? 'Practise your lines' : '30 openings, every move explained'}</span></a>
      <a class="tile t4" href="${nextLesson ? `#/lesson/${nextLesson.id}` : '#/learn'}"><span class="ti">${icon('lessons')}</span><b>Next lesson</b><span class="tv sm">${esc(nextLesson?.title || 'All done')}</span><span class="small">${forTag ? 'Picked for your weak spot' : esc(nextLesson?.level || '')}</span></a>
    </div>

    <a class="method card" href="#/improve">
      <div class="m-h"><b>How to get better with Matex</b><span class="small muted">The method, step by step</span></div>
      <ol class="m-steps">
        <li><span>1</span>Play rapid games on chess.com</li>
        <li><span>2</span>Learn from each game here</li>
        <li><span>3</span>Fix your mistakes in Review</li>
        <li><span>4</span>Train your weak spot${topTag ? `: <em>${esc((TAGS[topTag]?.label || topTag).toLowerCase())}</em>` : ''}</li>
      </ol>
      <span class="m-go">${icon('chevRight')}</span>
    </a>

    <div class="toolrow">
      <a href="#/drills">${icon('target', 'sm')}Training drills</a>
      <a href="#/improve">${icon('target', 'sm')}Your improve plan</a>
      <a href="#/scout">${icon('profile', 'sm')}Scout an opponent</a>
      <a href="#/repertoire">${icon('openings', 'sm')}Your repertoire</a>
      <a href="#/board">${icon('analyse', 'sm')}Analysis board</a>
      <a href="#/train/endgames">${icon('target', 'sm')}Endgame trainer</a>
      <a href="#/train/coords">${icon('move', 'sm')}Board vision</a>
    </div>

    <div class="card hnote">
      <div class="hnote-h"><b>Ideas for Matex?</b><a class="small" href="#/notes">All notes</a></div>
      <div class="hnote-f"><input id="hnote" maxlength="2000" placeholder="What should Matex do better?"/><button class="btn pri" id="hnotesend">Send</button></div>
    </div>`);
  const sendNote = async () => {
    const el = $('#hnote', app); if (el.value.trim().length < 3) return;
    try { await addNote(el.value); el.value = ''; toast('Thanks, your note is in.'); } catch (e) { toast(e.message); }
  };
  $('#hnotesend', app).onclick = sendNote;
  $('#hnote', app).onkeydown = e => { if (e.key === 'Enter') sendNote(); };

  // What to do next: a new review, mistakes to fix, or play a game
  function nextUp(rows) {
    const fresh = store.get('newReviews', []).map(id => ({ id, a: an[id] })).find(x => x.a);
    const el = $('#next', app);
    if (reviewing.id) {
      el.innerHTML = `<h1 class="hero-h">Reviewing your latest game</h1><p class="hero-sub">Stockfish is going through it now. It shows up here when it is done.</p><div class="row"><span class="row nw small muted" style="gap:8px"><span class="spinner"></span>Working on it</span></div>`;
    } else if (fresh) {
      const r = rows.find(x => x.id === fresh.id);
      el.innerHTML = `<h1 class="hero-h">Your game against ${esc(fresh.a.opp || 'your opponent')} is reviewed</h1><p class="hero-sub">${fresh.a.acc != null ? `${fresh.a.acc.toFixed(0)}% accuracy. ` : ''}Go through the key moments while you still remember the game.</p><div class="row"><a class="btn pri lg" href="#/game/${fresh.id}" id="gofresh">${icon('analyse', 'sm')}Learn from this game</a></div>`;
      $('#gofresh', el).onclick = () => { if (r) rememberGame(r); };
    } else if (due) {
      el.innerHTML = `<h1 class="hero-h">${plural(due, 'position')} from your games to fix</h1><p class="hero-sub">Positions where you went wrong come back until you find the right move every time.</p><div class="row"><a class="btn pri lg" href="#/puzzles?mode=review">${icon('target', 'sm')}Fix them now</a></div>`;
    } else {
      el.innerHTML = `<h1 class="hero-h">Play a game, Matex reviews it for you</h1><p class="hero-sub">Every new chess.com game is reviewed automatically while Matex is open. Until then, warm up with a few puzzles.</p><div class="row"><a class="btn pri lg" href="https://www.chess.com/play/online" target="_blank" rel="noopener">${icon('play', 'sm')}Play on chess.com</a><a class="btn lg" href="#/puzzles">${icon('puzzles', 'sm')}Puzzles</a></div>`;
    }
  }
  nextUp([]);
  dailyPuzzle();

  // Puzzle of the day: one puzzle near your puzzle rating, the same all day, playable right here.
  async function dailyPuzzle() {
    let data; try { data = await fetch(`${import.meta.env.BASE_URL}puzzles.json`).then(r => r.json()); } catch { return; }
    if (!alive) return;
    const day = Math.floor(Date.now() / 864e5), pr = store.get('pzRating', 1500);
    let pool = data.filter(x => Math.abs(x[3] - pr) <= 150 && x[2].split(' ').length >= 4);
    if (!pool.length) pool = data;
    const pz = pool[(day * 2654435761 >>> 0) % pool.length];
    const moves = pz[2].split(' '), me = colorOf(pz[1]) === 'white' ? 'black' : 'white';
    const st = store.get('dailyPz', {}), solvedToday = st.day === day && st.done;
    $('#dpzr', app).textContent = `Rated ${pz[3]}`;
    $('#dpzb', app).innerHTML = '';
    const fb = (t, cls = '') => { $('#dpzf', app).innerHTML = `<span class="dpz-msg ${cls}">${t}</span>`; };
    let fen = pz[1], idx = 0, tries = 0;
    const apply = uci => { const c = new Chess(fen); c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' }); fen = c.fen(); return [uci.slice(0, 2), uci.slice(2, 4)]; };
    const board = createBoard($('#dpzb', app), { orientation: me, onMove });
    const anim = board.cg.state.animation.enabled; board.cg.set({ animation: { enabled: false } }); // no slide from the start position
    setTimeout(() => board.cg.set({ animation: { enabled: anim } }), 50);
    const wait = (f, ms) => setTimeout(() => { if (alive) f(); }, ms);
    const done = () => {
      $('#dpz', app).classList.add('win'); play('correct');
      fb(`${icon('check', 'sm')}${tries ? 'Solved' : 'Solved first try'}. A new one tomorrow. <a href="#/puzzles">More puzzles</a>`, 'good');
      store.set('dailyPz', { day, done: true, id: pz[0] });
    };
    if (solvedToday) { for (const m of moves) apply(m); const u = moves[moves.length - 1]; board.set({ fen, lastMove: [u.slice(0, 2), u.slice(2, 4)], sound: false }); $('#dpz', app).classList.add('win'); fb(`${icon('check', 'sm')}Solved today. A new one tomorrow. <a href="#/puzzles">More puzzles</a>`, 'good'); return; }
    board.set({ fen });
    fb(`<span class="small muted">Get ready</span>`);
    wait(() => { const lm = apply(moves[0]); idx = 1; board.set({ fen, lastMove: lm, interactive: me }); fb(`<b>${me === 'white' ? 'White' : 'Black'} to move.</b> <span class="muted">Find the best move.</span> <button class="linkbtn" id="dpzh">Hint</button>`); hintBtn(); }, 700);
    function hintBtn() { const h = $('#dpzh', app); if (h) h.onclick = () => board.shapes([{ orig: moves[idx].slice(0, 2), brush: 'green' }]); }
    function onMove(mv, nf) {
      const want = moves[idx], got = mv.from + mv.to + (mv.promotion && want.length > 4 ? mv.promotion : '');
      const mate = new Chess(nf).isCheckmate();
      if (got !== want && !mate) {
        tries++; play('error'); fb(`<b class="bad">Not that one.</b> <span class="muted">Try again.</span> <button class="linkbtn" id="dpzh">Hint</button>`); hintBtn();
        board.set({ fen: nf, lastMove: [mv.from, mv.to], sound: false });
        wait(() => board.set({ fen, interactive: me, sound: false }), 450); return;
      }
      fen = nf; idx++; board.set({ fen, lastMove: [mv.from, mv.to], interactive: false, sound: false });
      if (idx >= moves.length || mate) return done();
      fb(`<b class="good">Good.</b> <span class="muted">Keep going.</span>`);
      wait(() => { const lm = apply(moves[idx]); idx++; board.set({ fen, lastMove: lm, interactive: me }); fb(`<b>Your move again.</b> <button class="linkbtn" id="dpzh">Hint</button>`); hintBtn(); }, 500);
    }
  }

  if (!p.username) return () => { alive = false; };
  const loadRatings = () => playerStats(p.username).then(s => {
    if (!alive) return;
    $('#rchips', app).innerHTML = ['rapid', 'blitz', 'bullet'].filter(k => s['chess_' + k]).map(k => `<span class="rchip">${tcIcon(k)}<b>${s['chess_' + k].last.rating}</b></span>`).join('');
  }).catch(() => {});
  loadRatings();

  let rows = [];
  const drawGames = () => {
    const anl = store.get('analysed', {}), fresh = store.get('newReviews', []);
    $('#gstrip', app).innerHTML = rows.slice(0, 4).map(r => {
      const a = anl[r.id]; const opp = r.meW ? r.black : r.white; const acc = a?.acc ?? (r.meW ? r.accW : r.accB);
      const fen = finalFen(r.pgn);
      return `<a class="gcard res-${r.res}" data-id="${r.id}">
        <div class="gb">${fen ? miniBoard(fen, r.meW ? 'white' : 'black') : ''}${fresh.includes(r.id) ? '<span class="gnew">New</span>' : ''}</div>
        <div class="gi"><span class="res ${r.res}">${{ w: 'Won', l: 'Lost', d: 'Draw' }[r.res]}</span><span class="grow ell small">vs <b>${esc(opp.name)}</b></span>${tcIcon(r.tc)}</div>
        <div class="gm xs muted"><span>${reviewing.id === r.id ? 'Reviewing…' : acc != null ? `${(+acc).toFixed(0)}% accuracy${a?.gr ? ` · played like ${a.gr}` : ''}` : 'Not reviewed'}</span><span>${fmtDate(r.end, { day: 'numeric', month: 'short' })}</span></div></a>`;
    }).join('') || '<p class="small muted">No games on chess.com yet.</p>';
    $$('#gstrip [data-id]', app).forEach(el => el.onclick = () => { const r = rows.find(x => x.id === el.dataset.id); rememberGame(r); location.hash = `#/game/${r.id}`; });
    nextUp(rows);
  };
  const loadGames = () => recentGames(p.username, 8).then(gs => { if (!alive) return; rows = gs.map(g => gameRow(g, p.username)); drawGames(); })
    .catch(() => { if (alive && !rows.length) $('#gstrip', app).innerHTML = '<p class="small muted">Could not reach chess.com.</p>'; });
  loadGames();
  const onAuto = () => { if (alive && rows.length) drawGames(); };
  const onNew = () => { if (alive) { loadGames(); loadRatings(); } };
  window.addEventListener('autoreview', onAuto);
  window.addEventListener('newgames', onNew);
  return () => { alive = false; window.removeEventListener('autoreview', onAuto); window.removeEventListener('newgames', onNew); };
}
