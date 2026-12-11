import { Chess } from 'chess.js';
import { $, $$, esc, html, toast, CLS, badge } from '../ui.js';
import { createBoard, arrow, pvToSan, sanLine, uciToSan } from '../lib/board.js';
import { engine, winPct, fmtScore } from '../lib/engine.js';
import { explain, motifs, describeMove, TAGS } from '../lib/explain.js';
import { parseGameUrl, findGame, recentGames } from '../lib/chesscom.js';
import { store, getUser, setUser } from '../lib/store.js';
import { bookIndex, openingName } from '../lib/openings-db.js';
import { addToDeck } from '../lib/srs.js';
import { lessonsFor } from '../lib/lessons.js';

const VERSION = 3;
const PASS1 = { depth: 13, multipv: 2, movetime: 1500 };
const DEEP = { depth: 17, multipv: 3, movetime: 4000 };
const REFUT = { depth: 15, multipv: 1, movetime: 2500 };
const SHALLOW = { depth: 5, multipv: 3, movetime: 300 };

const opp = c => (c === 'w' ? 'b' : 'w');
const winFor = (s, c) => (c === 'w' ? winPct(s) : 100 - winPct(s));
const fmtClock = s => (s === null || s === undefined ? '' : s >= 60 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : s.toFixed(1));

export default function analyse(app, params, q) {
  const gameId = params[0] || q.get('game');
  html(app, `
    <div class="card load-box">
      <h1>Analyse a game</h1>
      <div class="row">
        <input type="text" id="url" placeholder="Paste a chess.com game link (or a PGN)…" />
        <button class="primary" id="go">Analyse</button>
      </div>
      <div class="row small">
        <label class="muted">Your chess.com username</label>
        <input type="text" id="user" style="width:170px" value="${esc(getUser())}" placeholder="e.g. Lpjano" />
        <label class="row muted" title="Hide the engine until you've picked the move where you think the game turned">
          <input type="checkbox" id="guess" ${store.get('guessFirst', false) ? 'checked' : ''}/> Guess the turning point before I see the engine</label>
      </div>
      <textarea id="pgn" placeholder="…or paste PGN here" style="display:none"></textarea>
      <div id="status" class="muted small"></div>
    </div>
    <div id="body"></div>`);
  const status = $('#status', app);
  const say = (s, cls = 'muted small') => { status.className = cls; status.innerHTML = s; };
  $('#user', app).addEventListener('change', e => { setUser(e.target.value); if (gameId && /^\d+$/.test(gameId) && !$('#play-started', app)) load(gameId); else showRecent(); });
  $('#guess', app).addEventListener('change', e => store.set('guessFirst', e.target.checked));
  $('#url', app).addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  $('#url', app).addEventListener('input', e => { if (e.target.value.trim().startsWith('[') || /^1\.\s/.test(e.target.value.trim())) { $('#pgn', app).style.display = 'block'; $('#pgn', app).value = e.target.value; e.target.value = ''; } });
  $('#go', app).addEventListener('click', go);

  let destroyed = false;
  async function go() {
    const raw = $('#url', app).value.trim();
    const pgn = $('#pgn', app).value.trim();
    if (pgn) return run({ pgn, id: 'pgn-' + hash(pgn) });
    if (!raw && gameId && /^\d+$/.test(gameId)) return load(gameId);
    const parsed = parseGameUrl(raw);
    if (!parsed) return say('That does not look like a chess.com game link. It should contain /game/live/123… or /analysis/game/live/123…', 'feedback bad');
    location.hash = `#/analyse/${parsed.id}`;
  }

  async function load(id) {
    const user = $('#user', app).value.trim();
    if (!user) { say('Enter your chess.com username first, so I can find the game in your archive.', 'feedback bad'); return; }
    setUser(user);
    try {
      say('Looking up the game on chess.com…');
      const g = await findGame(user, id, 36, m => say(`Searching your games from ${m}…`));
      if (!g) return say(`Couldn't find game ${id} in ${esc(user)}'s games of the last 3 years. Is it your game? (You can also paste the PGN: chess.com → Share → PGN.)`, 'feedback bad');
      $('#url', app).value = g.url;
      run({ pgn: g.pgn, id, url: g.url, user, timeClass: g.time_class });
    } catch (e) { say(esc(e.message), 'feedback bad'); }
  }

  async function showRecent() {
    const user = getUser();
    if (!user) { html($('#body', app), `<div class="card" style="margin-top:1rem"><p>Enter your chess.com username above to see your recent games here. Then click one to analyse it.</p></div>`); return; }
    html($('#body', app), `<div class="card" style="margin-top:1rem"><h2 style="margin-top:0">Recent games of ${esc(user)}</h2><div class="games-list muted">Loading…</div></div>`);
    try {
      const games = await recentGames(user, 40);
      const done = store.get('analysed', {});
      $('.games-list', app).innerHTML = games.map(g => {
        const meW = g.white.username.toLowerCase() === user.toLowerCase();
        const me = meW ? g.white : g.black, them = meW ? g.black : g.white;
        const r = me.result === 'win' ? ['W', 'res-w'] : ['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient'].includes(me.result) ? ['D', 'res-d'] : ['L', 'res-l'];
        const id = g.url.split('/').pop();
        const d = new Date(g.end_time * 1000);
        return `<div class="gl-item" data-id="${id}"><span class="${r[1]}">${r[0]}</span>
          <span>${meW ? '⚪' : '⚫'} vs <b>${esc(them.username)}</b> (${them.rating}) <span class="muted small">· ${esc(g.time_class)} · ${(g.eco || '').split('/').pop().replace(/-/g, ' ').slice(0, 40)}</span></span>
          <span class="small">${done[id] ? `<span class="pill">${done[id].acc}%</span>` : ''}</span>
          <span class="muted small">${d.toLocaleDateString()}</span></div>`;
      }).join('') || 'No games found.';
      $$('.gl-item', app).forEach(el => el.addEventListener('click', () => { location.hash = `#/analyse/${el.dataset.id}`; }));
    } catch (e) { $('.games-list', app).innerHTML = `<div class="feedback bad">${esc(e.message)}</div>`; }
  }

  // ───────────────────────── analysis view ─────────────────────────
  async function run(game) {
    const chess = new Chess();
    try { chess.loadPgn(game.pgn); } catch (e) { return say('Could not read that PGN: ' + esc(e.message), 'feedback bad'); }
    say('');
    const H = chess.getHeaders();
    const startFen = H.FEN || new Chess().fen();
    const hist = chess.history({ verbose: true });
    if (!hist.length) return say('That game has no moves.', 'feedback bad');
    const comments = Object.fromEntries(chess.getComments().map(c => [c.fen, c.comment]));
    const tc = (H.TimeControl || '').split('+');
    const initial = +tc[0] || null, inc = +tc[1] || 0;
    const user = (game.user || getUser() || '').toLowerCase();
    const userColor = (H.Black || '').toLowerCase() === user ? 'b' : 'w';
    const plies = hist.map((m, i) => {
      const clkM = /\[%clk (\d+):(\d+):(\d+(?:\.\d+)?)\]/.exec(comments[m.after] || '');
      const clock = clkM ? +clkM[1] * 3600 + +clkM[2] * 60 + +clkM[3] : null;
      return { i, san: m.san, uci: m.from + m.to + (m.promotion || ''), from: m.from, to: m.to, fenBefore: m.before, fenAfter: m.after, color: m.color, clock };
    });
    plies.forEach((p, i) => {
      const prev = i >= 2 ? plies[i - 2].clock : initial;
      p.spent = p.clock !== null && prev !== null ? Math.max(0, prev - p.clock + (i >= 2 ? inc : 0)) : null;
    });
    const fens = [startFen, ...plies.map(p => p.fenAfter)];
    const book = await bookIndex();
    let inBook = true;
    plies.forEach(p => {
      const epd = p.fenAfter.split(' ').slice(0, 4).join(' ');
      if (inBook && book.has(epd)) { p.book = true; p.opening = book.get(epd); } else inBook = false;
      const b = new Chess(p.fenBefore); let pieces = 0;
      for (const row of b.board()) for (const x of row) if (x && x.type !== 'k' && x.type !== 'p') pieces++;
      p.phase = pieces <= 6 ? 'endgame' : p.i < 20 ? 'opening' : 'middlegame';
    });
    const openingTitle = [...plies].reverse().find(p => p.opening)?.opening || H.ECOUrl?.split('/').pop().replace(/-/g, ' ') || '';

    // cached?
    const cacheKey = 'an:' + game.id;
    let cached = store.get(cacheKey);
    if (cached?.v !== VERSION || cached.n !== fens.length) cached = null;
    const evals = cached?.evals || new Array(fens.length).fill(null);
    const deep = cached?.deep || {};

    const body = $('#body', app);
    const W = { name: H.White, rating: H.WhiteElo }, B = { name: H.Black, rating: H.BlackElo };
    html(body, `
      <div class="play" id="play-started" style="margin-top:1rem">
        <div>
          <div class="player" id="ptop"></div>
          <div class="board-col"><div class="evalbar" id="ebar"><div class="w"></div><span></span></div><div id="board" style="flex:1"></div></div>
          <div class="player" id="pbot"></div>
          <div class="ctrls">
            <button data-nav="first" title="Start">⏮</button><button data-nav="prev" title="Previous (←)">◀</button>
            <button data-nav="next" title="Next (→)">▶</button><button data-nav="last" title="End">⏭</button>
            <button id="flip" title="Flip board">⇅</button>
            <button id="showbest" title="Show the engine's best move">💡 Best move</button>
          </div>
          <svg class="graph" id="graph" viewBox="0 0 1000 100" preserveAspectRatio="none" style="margin-top:.8rem"></svg>
        </div>
        <div class="side">
          <div class="card">
            <div class="row"><b>${esc(W.name)}</b> (${esc(W.rating)}) vs <b>${esc(B.name)}</b> (${esc(B.rating)}) <span class="spacer"></span><span class="pill">${esc(H.Result)}</span></div>
            <div class="muted small" style="margin:.3rem 0 .6rem">${esc(openingTitle)} · ${esc(H.TimeControl || '')} · ${esc(H.Date || '')} ${game.url ? `· <a href="${esc(game.url)}" target="_blank" rel="noopener">open on chess.com</a>` : ''}</div>
            <div id="prog"><div class="row small muted"><span id="progtxt">Starting Stockfish…</span></div><div class="progress"><div id="progbar" style="width:0"></div></div></div>
            <div id="summary"></div>
          </div>
          <div class="card coach" id="coach"><p class="muted">Step through the moves, or click a coloured move or a dot on the graph. Your mistakes will get an explanation here.</p></div>
          <div class="card"><div class="moves" id="moves"></div></div>
        </div>
      </div>
      <div id="after"></div>`);

    let cur = 0;
    let showBest = false;
    let mode = 'review'; // 'review' | 'retry' | 'guess'
    let retryQueue = [], retryIdx = 0, retryState = null;
    const board = createBoard($('#board', body), { orientation: userColor === 'w' ? 'white' : 'black', onMove: onUserMove });
    const flipped = () => board.orientation() === 'black';

    function players() {
      const top = flipped() ? 'w' : 'b';
      const clockAt = c => { for (let i = cur - 1; i >= 0; i--) if (plies[i].color === c) return plies[i].clock; return initial; };
      const P = c => `<span>${c === 'w' ? '⚪' : '⚫'} ${esc(c === 'w' ? W.name : B.name)} <span class="muted">(${esc(c === 'w' ? W.rating : B.rating)})</span></span><span class="clk">${fmtClock(clockAt(c))}</span>`;
      $('#ptop', body).innerHTML = P(top); $('#pbot', body).innerHTML = P(opp(top));
    }
    function evalBar() {
      const e = evals[cur]?.lines?.[0];
      const bar = $('#ebar', body); const wp = e ? winPct(e) : 50;
      bar.classList.toggle('flip', flipped());
      bar.querySelector('.w').style.height = wp + '%';
      bar.classList.toggle('neg', wp < 50 !== flipped());
      bar.querySelector('span').textContent = e ? fmtScore(e).replace('+', '') : '';
    }
    function render() {
      const p = plies[cur - 1];
      const shapes = [];
      if (showBest && evals[cur]?.lines?.[0]?.pv?.[0]) shapes.push(arrow(evals[cur].lines[0].pv[0], 'blue'));
      if (p?.cls && mode === 'review' && ['inaccuracy', 'mistake', 'blunder', 'miss'].includes(p.cls) && evals[cur - 1]?.lines?.[0]) shapes.push(arrow(p.explanation?.better?.uci || evals[cur - 1].lines[0].pv[0], 'green'));
      board.set({ fen: fens[cur], lastMove: p ? [p.from, p.to] : undefined, shapes });
      players(); evalBar(); graph();
      $$('.mv', body).forEach(el => el.classList.toggle('cur', +el.dataset.i === cur - 1));
      const curEl = $(`.mv[data-i="${cur - 1}"]`, body); curEl?.scrollIntoView({ block: 'nearest' });
      coach();
    }
    function moveList() {
      let s = '';
      for (let i = 0; i < plies.length; i++) {
        const p = plies[i];
        if (p.color === 'w' || i === 0) s += `<span class="num">${Math.floor(i / 2) + 1}.</span>${p.color === 'b' ? '<span class="mv">…</span>' : ''}`;
        const showCls = mode !== 'guess' && mode !== 'retry' && p.cls && (p.color === userColor || ['blunder', 'mistake', 'brilliant', 'great', 'miss'].includes(p.cls)) && p.cls !== 'excellent' && p.cls !== 'good';
        s += `<span class="mv" data-i="${i}"><span>${esc(p.san)}</span>${showCls ? badge(p.cls) : ''}</span>`;
      }
      $('#moves', body).innerHTML = s;
      $$('.mv[data-i]', body).forEach(el => el.addEventListener('click', () => { cur = +el.dataset.i + 1; render(); }));
    }
    function graph() {
      const g = $('#graph', body); const n = fens.length;
      if (mode === 'guess') { g.innerHTML = ''; return; }
      const x = i => (i / Math.max(1, n - 1)) * 1000;
      const pts = evals.map((e, i) => e ? `${x(i)},${100 - winPct(e.lines?.[0])}` : null).filter(Boolean);
      if (pts.length < 2) { g.innerHTML = ''; return; }
      const marks = plies.filter(p => p.color === userColor && ['mistake', 'blunder', 'miss'].includes(p.cls))
        .map(p => `<circle cx="${x(p.i + 1)}" cy="${100 - winPct(evals[p.i + 1]?.lines?.[0])}" r="5" fill="${CLS[p.cls].color}" vector-effect="non-scaling-stroke"/>`).join('');
      g.innerHTML = `<path d="M0,100 L${pts.join(' L')} L${x(pts.length - 1)},100 Z" fill="#f0efe9"/>
        <line x1="0" y1="50" x2="1000" y2="50" stroke="#888" stroke-width="1" vector-effect="non-scaling-stroke" stroke-dasharray="4"/>
        <line x1="${x(cur)}" y1="0" x2="${x(cur)}" y2="100" stroke="#5c8bb0" stroke-width="2" vector-effect="non-scaling-stroke"/>${marks}`;
    }
    $('#graph', body).addEventListener('click', e => {
      const r = e.currentTarget.getBoundingClientRect();
      cur = Math.round(((e.clientX - r.left) / r.width) * (fens.length - 1)); render();
    });
    $$('[data-nav]', body).forEach(b => b.addEventListener('click', () => nav(b.dataset.nav)));
    $('#flip', body).addEventListener('click', () => { board.flip(); render(); });
    $('#showbest', body).addEventListener('click', e => { showBest = !showBest; e.currentTarget.classList.toggle('primary', showBest); render(); });
    function nav(d) {
      if (mode === 'retry') return;
      if (d === 'first') cur = 0; else if (d === 'prev') cur = Math.max(0, cur - 1); else if (d === 'next') cur = Math.min(plies.length, cur + 1); else cur = plies.length;
      render();
    }
    const onKey = e => { if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return; if (e.key === 'ArrowLeft') nav('prev'); if (e.key === 'ArrowRight') nav('next'); };
    document.addEventListener('keydown', onKey);
    cleanupFns.push(() => document.removeEventListener('keydown', onKey));
    moveList(); render();

    // ── coach panel for the current move
    function coach() {
      const el = $('#coach', body);
      if (mode === 'retry') return;
      if (mode === 'guess') {
        el.style.setProperty('--c', '#5c8bb0');
        el.innerHTML = `<h3>Your turn first: find the turning point</h3><p>Step through the game without the engine. When you reach the move where you think it went wrong, click the button. Then you'll see how close you were.</p>
          <p class="muted small">Now at: ${cur ? `move ${Math.ceil(cur / 2)} ${plies[cur - 1].san}` : 'start position'}</p>
          <button class="primary" id="pick" ${cur ? '' : 'disabled'}>This was the turning point</button> <button class="ghost" id="skipguess">Skip</button>`;
        $('#pick', el)?.addEventListener('click', () => revealGuess(cur - 1));
        $('#skipguess', el).addEventListener('click', () => revealGuess(null));
        return;
      }
      const p = plies[cur - 1];
      if (!p) { el.innerHTML = `<p class="muted">Step through the moves, or click a coloured move or a dot on the graph. Your mistakes get an explanation here.</p>`; return; }
      const c = CLS[p.cls];
      el.style.setProperty('--c', c?.color || '#5c8bb0');
      const mine = p.color === userColor;
      const ev = evals[cur]?.lines?.[0];
      let s = `<h3>${badge(p.cls)} ${Math.ceil(cur / 2)}${p.color === 'w' ? '.' : '...'} ${esc(p.san)} <span class="muted small">${c ? c.label.toLowerCase() : ''}${ev ? ' · eval ' + fmtScore(ev) : ''}${p.spent !== null ? ` · ${p.spent.toFixed(1)}s` : ''}</span></h3>`;
      const x = p.explanation;
      if (x) {
        const evB = evals[cur - 1]?.lines?.[0];
        s += `<b>${esc(x.headline)}</b>${evB && ev ? ` <span class="small muted">(eval ${fmtScore(evB)} → ${fmtScore(ev)}, from White's view)</span>` : ''}<ul>${x.why.map(w => `<li>${esc(w)}</li>`).join('')}</ul>`;
        if (x.better) s += `<div class="better"><b>Best:</b> ${esc(x.better.san)} · ${esc(x.better.desc)}<div class="small muted" style="margin-top:.3rem">Line: ${esc(x.better.line)}</div></div>`;
        if (x.practical && x.practical.uci !== x.better?.uci) s += `<div class="better easy"><b>Easier and nearly as good:</b> ${esc(x.practical.san)} · ${esc(x.practical.desc)}<div class="small muted" style="margin-top:.3rem">${esc(x.practical.note)}</div></div>`;
        else if (x.practical) s += `<p class="small muted">${esc(x.practical.note)}</p>`;
        if (x.tip) s += `<p class="small"><b>Habit to build:</b> ${esc(x.tip)}</p>`;
        const links = lessonsFor(x.tags);
        if (links.length) s += `<div class="row small">${links.map(l => `<a class="btn" href="${l.href}">${esc(l.label)}</a>`).join('')}</div>`;
      } else if (p.book) s += `<p>Book move: known opening theory${p.opening ? ` (${esc(p.opening)})` : ''}.</p>`;
      else if (p.cls && ['best', 'excellent', 'good', 'great', 'brilliant'].includes(p.cls)) {
        s += `<p>${p.cls === 'brilliant' ? 'A strong sacrifice, and the only good move.' : p.cls === 'great' ? 'The only good move here. Well found.' : p.cls === 'best' ? "The engine's top choice." : 'A solid move. Nothing better by a meaningful margin.'}</p>`;
      } else if (p.cls && !mine) {
        const best = evals[cur - 1]?.lines?.[0];
        s += `<p>Your opponent's move. ${best ? `Best was ${esc(uciToSan(p.fenBefore, best.pv[0]))}.` : ''}</p>`;
        if (['mistake', 'blunder'].includes(p.cls)) {
          const nb = evals[cur]?.lines?.[0];
          if (nb) s += `<p>This gave you a chance: <b>${esc(uciToSan(p.fenAfter, nb.pv[0]))}</b>. ${esc(describeSafe(p.fenAfter, nb.pv[0]))}</p>`;
        }
      } else if (!p.cls) s += `<p class="muted">Analysing…</p>`;
      el.innerHTML = s;
    }
    function describeSafe(f, u) { try { return describeMove(f, u); } catch { return ''; } }

    // ── Analysis passes
    const total = fens.length;
    const setProg = (t, f) => { const pt = $('#progtxt', body), pb = $('#progbar', body); if (pt) pt.textContent = t; if (pb) pb.style.width = Math.round(f * 100) + '%'; };
    try {
      for (let k = 0; k < total; k++) {
        if (destroyed) return;
        if (!evals[k]) evals[k] = await evalPosition(fens[k], PASS1);
        setProg(`Analysing move ${Math.ceil(k / 2)} of ${Math.ceil(plies.length / 2)}…`, k / total * 0.7);
        if (k > 0) { classify(k - 1); }
        if (k % 4 === 0 || k === total - 1) { graph(); if (cur === k || cur === k - 1) render(); }
      }
      moveList();
      const targets = plies.filter(p => p.color === userColor && ['inaccuracy', 'mistake', 'blunder', 'miss'].includes(p.cls));
      for (const [n, p] of targets.entries()) {
        if (destroyed) return;
        setProg(`Looking deeper at your mistakes (${n + 1}/${targets.length})…`, 0.7 + 0.3 * (n / Math.max(1, targets.length)));
        if (!deep[p.i]) {
          const [d, r, sh] = [await evalPosition(p.fenBefore, DEEP), await evalPosition(p.fenAfter, REFUT), await evalPosition(p.fenBefore, SHALLOW)];
          deep[p.i] = { d: d.lines, r: r.lines, s: sh.lines };
        }
        p.explanation = explain({
          fenBefore: p.fenBefore, fenAfter: p.fenAfter, uci: p.uci, san: p.san, color: p.color, loss: p.loss, cls: p.cls,
          deep: deep[p.i].d, refut: deep[p.i].r, shallow: deep[p.i].s, phase: p.phase,
          clockLeft: p.clock, timeSpent: p.spent, initialTime: initial,
        });
        if (cur === p.i + 1) coach();
      }
    } catch (e) {
      if (e.message !== 'cancelled') { console.error(e); setProg('Engine error: ' + e.message, 1); }
      return;
    }
    store.set(cacheKey, { v: VERSION, n: fens.length, evals: evals.map(slim), deep });
    lru(cacheKey);
    $('#prog', body).remove();
    finish();

    async function evalPosition(fen, opts) {
      const c = new Chess(fen);
      if (c.isCheckmate()) return { lines: [{ mate: c.turn() === 'w' ? -1 : 1, mated: true, pv: [] }], terminal: 'mate' };
      if (c.isGameOver()) return { lines: [{ cp: 0, pv: [] }], terminal: 'draw' };
      const r = await engine.analyse(fen, opts);
      return { lines: r.lines.map(l => ({ cp: l.cp, mate: l.mate, pv: l.pv.slice(0, 12) })) };
    }
    function slim(e) { return e && { lines: e.lines.map(l => ({ cp: l.cp, mate: l.mate, mated: l.mated, pv: l.pv.slice(0, 10) })), terminal: e.terminal }; }

    function classify(i) {
      const p = plies[i]; const me = p.color;
      const before = evals[i], after = evals[i + 1];
      if (!before || !after) return;
      const best = before.lines[0];
      const wb = winFor(best, me);
      const wa = after.terminal === 'mate' ? 100 : winFor(after.lines[0], me);
      p.loss = Math.max(0, wb - wa);
      p.acc = Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * p.loss) - 3.1669));
      const isBest = best?.pv?.[0] === p.uci;
      if (p.book) p.cls = 'book';
      else if (isBest) {
        const second = before.lines[1];
        const only = second && winFor(second, me) < wb - 15 && wb > 30;
        p.cls = only ? 'great' : 'best';
        if (only && wa >= 45) { try { if (motifs(p.fenBefore, p.uci).tags.includes('sac')) p.cls = 'brilliant'; } catch {} }
      } else if (p.loss < 2) p.cls = 'excellent';
      else if (p.loss < 6) p.cls = 'good';
      else if (p.loss < 12) p.cls = 'inaccuracy';
      else if (p.loss < 20) p.cls = 'mistake';
      else p.cls = 'blunder';
      const prev = plies[i - 1];
      if (prev && ['mistake', 'blunder'].includes(prev.cls) && p.loss >= 10 && wa < 70 && wa > 20) p.cls = 'miss';
    }

    function accuracy(color) {
      const a = plies.filter(p => p.color === color && p.acc !== undefined && !p.book).map(p => p.acc);
      if (!a.length) return 100;
      const mean = a.reduce((x, y) => x + y, 0) / a.length;
      const harm = a.length / a.reduce((x, y) => x + 1 / Math.max(y, 5), 0);
      return Math.round((mean + harm) / 2 * 10) / 10;
    }

    function finish() {
      const accW = accuracy('w'), accB = accuracy('b');
      const mine = plies.filter(p => p.color === userColor);
      const count = c => mine.filter(p => p.cls === c).length;
      const phaseAcc = ph => { const a = mine.filter(p => p.phase === ph && !p.book && p.acc !== undefined); return a.length ? Math.round(a.reduce((x, p) => x + p.acc, 0) / a.length) : null; };
      $('#summary', body).innerHTML = `
        <div class="acc"><div class="box ${userColor === 'w' ? 'me' : ''}"><span class="muted small">⚪ Accuracy</span><b>${accW}</b></div><div class="box ${userColor === 'b' ? 'me' : ''}"><span class="muted small">⚫ Accuracy</span><b>${accB}</b></div></div>
        <div class="counts" style="margin-top:.8rem">${['brilliant', 'great', 'best', 'excellent', 'good', 'book', 'inaccuracy', 'mistake', 'miss', 'blunder'].map(c => `<span>${CLS[c].label}</span>${badge(c)}<span class="n">${count(c)}</span>`).join('')}</div>
        <div class="row small" style="margin-top:.8rem">${['opening', 'middlegame', 'endgame'].map(ph => phaseAcc(ph) !== null ? `<span class="pill">${ph}: ${phaseAcc(ph)}%</span>` : '').join('')}</div>
        <div class="row" style="margin-top:.8rem"><button class="primary" id="retry">🎯 Learn from your mistakes</button></div>`;
      $('#retry', body).addEventListener('click', startRetry);

      // takeaways
      const flagged = mine.filter(p => p.explanation);
      const tagCount = {};
      flagged.forEach(p => p.explanation.tags.forEach(t => { tagCount[t] = (tagCount[t] || 0) + (p.cls === 'inaccuracy' ? 0.5 : 1); }));
      const topTags = Object.entries(tagCount).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);
      const firstBig = mine.find(p => ['mistake', 'blunder', 'miss'].includes(p.cls));
      const timeLow = mine.filter(p => p.clock !== null && initial && p.clock < initial * 0.1).length;
      const avgSpent = (() => { const a = mine.filter(p => p.spent !== null); return a.length ? a.reduce((x, p) => x + p.spent, 0) / a.length : null; })();
      const reasons = ['Missed their threat', 'Missed my tactic', 'Bad plan', 'Time trouble', 'Opening gap', 'Endgame technique', 'Tilt / rushed'];
      const saved = store.get('analysed', {})[game.id];
      html($('#after', body), `<div class="card" style="margin-top:1.2rem">
        <h2 style="margin-top:0">Takeaways from this game</h2>
        ${firstBig ? `<p><b>Your first real mistake:</b> <a href="#" data-jump="${firstBig.i + 1}">move ${Math.ceil((firstBig.i + 1) / 2)} ${esc(firstBig.san)}</a>. Coaches say: fix the <i>first</i> mistake, not the last one. ${esc(firstBig.explanation?.headline || '')}</p>` : '<p>No mistakes or blunders. Great game!</p>'}
        ${topTags.length ? `<p><b>What cost you the most:</b></p><div>${topTags.map(t => `<span class="tag">${esc(TAGS[t]?.label || t)}</span>`).join('')}</div>
        <ul>${topTags.map(t => `<li>${esc(TAGS[t]?.tip || '')}</li>`).join('')}</ul>
        <div class="row">${lessonsFor(topTags).map(l => `<a class="btn" href="${l.href}">${esc(l.label)}</a>`).join('')}</div>` : ''}
        ${avgSpent !== null ? `<p class="small muted">Clock: you used on average ${avgSpent.toFixed(1)}s per move${timeLow ? `, and played ${timeLow} moves with less than 10% of your time left` : ''}.</p>` : ''}
        <h3>Why did this game go the way it did? (your call, saved to My games)</h3>
        <div class="row" id="reasons">${reasons.map(r => `<button class="${saved?.reasons?.includes(r) ? 'primary' : ''}" data-r="${esc(r)}">${esc(r)}</button>`).join('')}</div>
        <p class="small muted" style="margin-top:.8rem">Your mistakes from this game were added to <a href="#/puzzles?mode=mistakes">Puzzles → My mistakes</a>, so you'll see these positions again until you solve them.</p>
      </div>`);
      $$('[data-jump]', body).forEach(a => a.addEventListener('click', e => { e.preventDefault(); cur = +a.dataset.jump; render(); }));
      $$('#reasons button', body).forEach(b => b.addEventListener('click', () => {
        b.classList.toggle('primary');
        store.update('analysed', {}, all => { const g = all[game.id] || {}; g.reasons = $$('#reasons button.primary', body).map(x => x.dataset.r); all[game.id] = g; return all; });
      }));

      // save to history + mistakes deck
      const myAcc = userColor === 'w' ? accW : accB;
      store.update('analysed', {}, all => {
        all[game.id] = { ...(all[game.id] || {}), acc: myAcc, date: H.Date, color: userColor, result: H.Result, opp: userColor === 'w' ? B.name : W.name, tc: H.TimeControl, opening: openingTitle, url: game.url, at: Date.now(),
          tags: Object.fromEntries(Object.entries(tagCount)), counts: { blunder: count('blunder'), mistake: count('mistake'), inaccuracy: count('inaccuracy'), miss: count('miss') } };
        return all;
      });
      for (const p of mine.filter(p => ['mistake', 'blunder', 'miss'].includes(p.cls) && deep[p.i])) {
        const top = winFor(deep[p.i].d[0], p.color);
        const ok = deep[p.i].d.filter(l => top - winFor(l, p.color) <= 5).map(l => l.pv[0]);
        addToDeck({ id: `${game.id}-${p.i}`, fen: p.fenBefore, ok, best: deep[p.i].d[0].pv[0], played: p.uci, url: game.url, label: `${Math.ceil((p.i + 1) / 2)}. ${p.san} (${p.explanation?.headline || p.cls})` });
      }

      if ($('#guess', app).checked) { mode = 'guess'; cur = 0; moveList(); render(); }
      else { cur = firstBig ? firstBig.i + 1 : cur; render(); }
    }

    function revealGuess(i) {
      mode = 'review'; moveList();
      const firstBig = plies.find(p => p.color === userColor && ['mistake', 'blunder', 'miss'].includes(p.cls));
      if (i !== null && firstBig) {
        const d = Math.abs(i - firstBig.i);
        toast(d === 0 ? 'Spot on! That was exactly the first big mistake.' : d <= 4 ? `Close: the first big mistake was ${Math.ceil(d / 2)} move(s) away.` : `The engine's first big mistake is somewhere else: move ${Math.ceil((firstBig.i + 1) / 2)}.`, 4000);
      }
      cur = firstBig ? firstBig.i + 1 : 0; render();
    }

    // ── Learn from your mistakes
    function startRetry() {
      retryQueue = plies.filter(p => p.color === userColor && ['mistake', 'blunder', 'miss'].includes(p.cls) && deep[p.i]);
      if (!retryQueue.length) return toast('No mistakes to practise. Nice!');
      mode = 'retry'; retryIdx = 0; showRetry();
    }
    function showRetry() {
      const p = retryQueue[retryIdx]; cur = p.i;
      retryState = { p, tries: 0 };
      board.set({ fen: p.fenBefore, interactive: p.color === 'w' ? 'white' : 'black', lastMove: cur ? [plies[cur - 1].from, plies[cur - 1].to] : undefined });
      players(); evalBar(); graph();
      const el = $('#coach', body); el.style.setProperty('--c', '#5c8bb0');
      el.innerHTML = `<h3>🎯 Learn from your mistakes (${retryIdx + 1}/${retryQueue.length})</h3>
        <p>Move ${Math.ceil((p.i + 1) / 2)}: you played <b>${esc(p.san)}</b>${p.explanation ? ` (${esc(p.explanation.headline.toLowerCase())})` : ''}. Find a better move for ${p.color === 'w' ? 'White' : 'Black'}.</p>
        <p class="small muted">First check: what are your opponent's threats? Then look at your checks, captures and attacks.</p>
        <div id="rfb"></div>
        <div class="row" style="margin-top:.6rem"><button id="rsol">Show solution</button><button id="rskip">Skip</button><button class="ghost" id="rstop">Stop</button></div>`;
      $('#rsol', el).addEventListener('click', () => solution());
      $('#rskip', el).addEventListener('click', nextRetry);
      $('#rstop', el).addEventListener('click', stopRetry);
    }
    function solution() {
      const p = retryState.p; const best = deep[p.i].d[0];
      board.set({ fen: p.fenBefore, shapes: [arrow(best.pv[0], 'green')] });
      $('#rfb', body).innerHTML = `<div class="feedback info">Best was <b>${esc(uciToSan(p.fenBefore, best.pv[0]))}</b>. ${esc(p.explanation?.better?.desc || '')}<div class="small muted">${esc(p.explanation?.better?.line || '')}</div></div>`;
      $('#rsol', body).textContent = 'Next ▶'; $('#rsol', body).onclick = nextRetry;
    }
    function nextRetry() { retryIdx++; if (retryIdx >= retryQueue.length) { stopRetry(); toast('Done! These positions are in Puzzles → My mistakes for later review.', 3500); } else showRetry(); }
    function stopRetry() { mode = 'review'; cur = retryState?.p ? retryState.p.i + 1 : cur; render(); }
    async function onUserMove(mv, fenAfter) {
      if (mode !== 'retry') return;
      const p = retryState.p; const d = deep[p.i].d; const me = p.color;
      const top = winFor(d[0], me);
      const uci = mv.from + mv.to + (mv.promotion || '');
      board.set({ fen: fenAfter, lastMove: [mv.from, mv.to] });
      const fb = $('#rfb', body);
      let good = d.find(l => l.pv[0] === uci && top - winFor(l, me) <= 5);
      if (!good && uci === p.uci) { fb.innerHTML = `<div class="feedback bad">That's the move you played in the game. Try something else.</div>`; return reset(); }
      if (!good) {
        fb.innerHTML = `<div class="feedback info">Checking your move…</div>`;
        const r = await evalPosition(fenAfter, { depth: 14, multipv: 1, movetime: 2000 });
        const w = r.terminal === 'mate' ? 100 : winFor(r.lines[0], me);
        if (top - w <= 6) good = true;
        else {
          const ans = r.lines[0]?.pv?.[0];
          fb.innerHTML = `<div class="feedback bad">Not quite. ${ans ? `Your opponent would answer <b>${esc(uciToSan(fenAfter, ans))}</b>.` : ''} Try again.</div>`;
          retryState.tries++;
          return reset();
        }
      }
      fb.innerHTML = `<div class="feedback ok">✓ ${uci === d[0].pv[0] ? 'Best move!' : 'Good move, that works.'} ${esc(describeSafe(p.fenBefore, uci))}</div>`;
      $('#rsol', body).textContent = 'Next ▶'; $('#rsol', body).onclick = nextRetry;
    }
    function reset() { setTimeout(() => { if (mode === 'retry') board.set({ fen: retryState.p.fenBefore, interactive: retryState.p.color === 'w' ? 'white' : 'black' }); }, 900); }
  }

  const cleanupFns = [];
  if (gameId && /^pgn-/.test(gameId) === false) load(gameId); else showRecent();
  return () => { destroyed = true; cleanupFns.forEach(f => f()); };
}


function hash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h).toString(36); }
function lru(key) {
  const keys = store.update('anKeys', [], k => [key, ...k.filter(x => x !== key)]);
  for (const k of keys.slice(40)) localStorage.removeItem('ct:' + k);
  store.set('anKeys', keys.slice(0, 40));
}
