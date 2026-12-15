// Game analysis page: context, accuracy, move explanation, moves. Then structured takeaways.
import { $, $$, esc, html, toast, CLS, badge, icon, tcIcon, tip, empty, scrollInto, fmtDate, plural } from '../ui.js';
import { createBoard, arrow, uciToSan, pvToSan, sanLine } from '../lib/board.js';
import { winPct, fmtScore } from '../lib/engine.js';
import { describeMove, describeBody, opponentThreat, TAGS, NAME } from '../lib/explain.js';
import { whyDrop, HORIZON } from '../lib/why.js';
import { gameCoach, AREAS } from '../lib/coach.js';
import './coach.css';
import { play } from '../lib/sound.js';
import { markSeen } from '../lib/autoreview.js';
import { makeNode, playFrom, analyseNode, replySan, lineHtml, findNode, label as vLabel } from '../lib/vtree.js';
import { findGame } from '../lib/chesscom.js';
import { store } from '../lib/store.js';
import { username } from '../lib/profile.js';
import { lessonsFor } from '../lib/lessons.js';
import { parseGame, runAnalysis, saveSummary, accuracy, gameRating, evalPosition, winFor, opp, BAD, clockStats, annotatedPgn } from '../lib/analysis.js';
import { checkBadges } from '../lib/badges.js';
import './review.css';

const verdictText = c => ({ brilliant: 'is brilliant', great: 'is a great move', best: 'is the best move', excellent: 'is an excellent move', good: 'is a good move', book: 'is a book move', inaccuracy: 'is an inaccuracy', mistake: 'is a mistake', miss: 'is a missed chance', blunder: 'is a blunder' }[c] || '');
const fmtClock = s => (s == null ? '' : s >= 60 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : s.toFixed(1));
const fmtTc = tc => { const [a, b] = (tc || '').split('+'); if (!a) return ''; if (a.includes('/')) return 'Daily'; const m = +a / 60; return `${m >= 1 ? m + ' min' : a + ' sec'}${+b ? ' + ' + b : ''}`; };
const copyIc = '<svg class="i sm" viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>';
async function copyText(text, msg) {
  try { await navigator.clipboard.writeText(text); }
  catch { const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch {} t.remove(); }
  toast(msg);
}
const REASONS = ['Missed their threat', 'Missed my tactic', 'No plan', 'Time trouble', 'Opening gap', 'Endgame technique', 'Rushed or tilted'];

export default function gamePage(app, [id], q) {
  let alive = true; const offs = [];
  html(app, `<a class="crumb" href="#/games">${icon('chevLeft', 'sm')}Games</a><div id="g">${'<div class="card">' + '<div class="loading"><div class="spinner"></div><span id="gl">Loading the game from chess.com</span></div></div>'}</div>`);
  load();
  async function load() {
    let g = null;
    try { g = JSON.parse(sessionStorage.getItem('g:' + id) || 'null'); } catch {}
    const user = username();
    if (!g) {
      if (!user) return html($('#g', app), `<div class="card">${empty('profile', 'Add your chess.com username first', 'To find a game by its link, Matex looks it up in your chess.com archive.', '<a class="btn pri" href="#/profile">Go to profile</a>')}</div>`);
      try {
        const f = await findGame(user, id, 36, m => { const el = $('#gl', app); if (el) el.textContent = `Searching your games from ${m}`; });
        if (!f) return html($('#g', app), `<div class="card">${empty('search', 'Game not found', `Game ${esc(id)} is not in ${esc(user)}'s games of the last 3 years. Matex can only analyse your own chess.com games.`, '<a class="btn" href="#/games">Back to games</a>')}</div>`);
        g = { pgn: f.pgn, url: f.url, tc: f.time_class, end: f.end_time * 1000 };
      } catch (e) { return html($('#g', app), `<div class="fb bad">${icon('info', 'sm')}${esc(e.message)}</div>`); }
    }
    if (!alive) return;
    markSeen(id);
    try { await run({ ...g, id, user }); } catch (e) { if (e.message !== 'cancelled') { console.error(e); html($('#g', app), `<div class="fb bad">${icon('info', 'sm')}Could not analyse this game: ${esc(e.message)}</div>`); } }
  }

  async function run(game) {
    const G = await parseGame(game.pgn, game.user);
    const { H, plies, fens, userColor, initial, openingTitle } = G;
    const evals = G.evals = new Array(fens.length).fill(null);
    const W = { name: H.White, rating: H.WhiteElo }, B = { name: H.Black, rating: H.BlackElo };
    const myRes = H.Result === '1/2-1/2' ? 'd' : (H.Result === '1-0') === (userColor === 'w') ? 'w' : 'l';
    const root = $('#g', app);
    html(root, `
      <div class="card" style="margin-bottom:var(--s4)"><div class="row between">
        <div class="row" style="gap:var(--s4)"><span class="row muted small nw" style="gap:6px">${tcIcon(game.tc)}${esc(fmtTc(H.TimeControl) || game.tc || '')}</span>
          <span class="row nw" style="gap:var(--s3)"><span class="row nw" style="gap:6px"><i style="width:12px;height:12px;border-radius:3px;background:#e8ebef"></i><b>${esc(W.name)}</b><span class="muted">${esc(W.rating)}</span></span>
          <span class="mono muted">${esc(H.Result === '1/2-1/2' ? '½-½' : H.Result)}</span>
          <span class="row nw" style="gap:6px"><i style="width:12px;height:12px;border-radius:3px;background:#2b2f35;border:1px solid var(--line2)"></i><b>${esc(B.name)}</b><span class="muted">${esc(B.rating)}</span></span></span>
          <span class="res ${myRes}">${{ w: 'You won', l: 'You lost', d: 'Draw' }[myRes]}</span></div>
        <div class="row small muted">${esc(openingTitle)}${openingTitle ? ' · ' : ''}${game.end ? fmtDate(game.end, { day: 'numeric', month: 'short', year: 'numeric' }) : esc(H.Date || '')}${game.url ? ` · <a href="${esc(game.url)}" target="_blank" rel="noopener" class="row nw" style="gap:4px;display:inline-flex">chess.com${icon('ext', 'sm')}</a>` : ''}</div>
      </div></div>
      <div class="play">
        <div class="bcol">
          <div class="player" id="ptop"></div>
          <div class="board-row"><div class="evalbar" id="ebar"><div class="w" style="height:50%"></div><span></span></div><div id="board" style="flex:1"></div></div>
          <div class="player" id="pbot"></div>
          <div class="ctrls"><button class="btn" data-nav="first" title="Start">${icon('first')}</button><button class="btn" data-nav="prev" title="Previous (left arrow)">${icon('chevLeft')}</button><button class="btn" data-nav="next" title="Next (right arrow)">${icon('chevRight')}</button><button class="btn" data-nav="last" title="End">${icon('last')}</button><button class="btn" id="flip" title="Flip board (f)">${icon('flip')}</button><button class="btn" id="showbest" title="Show the best next move (b)">${icon('bulb')}</button><button class="btn" id="threat" title="Show the threat: what the other side wants to do next (t)">${icon('target')}</button><a class="btn" id="playout" title="Play this position out against Stockfish">${icon('play')}</a></div>
          <svg class="graph" id="graph" viewBox="0 0 1000 100" preserveAspectRatio="none"></svg>
          <div id="clockbox"></div>
          <div class="rv-tools"><button class="btn sm" id="gtm" disabled title="Play the game again as yourself and guess each move">${icon('puzzles', 'sm')}Guess the move</button><span class="grow"></span><button class="btn sm ghost" id="cpgn" title="Copy the game as PGN, with Matex verdicts as comments">${copyIc}PGN</button><button class="btn sm ghost" id="cfen" title="Copy the FEN of the position on the board">${copyIc}FEN</button><a class="btn sm ghost" id="lich" target="_blank" rel="noopener" title="Open this position in the lichess analysis board">${icon('ext', 'sm')}Lichess</a></div>
        </div>
        <div class="side">
          <div class="card" id="acc"></div>
          <div class="card coach scroll" id="coach" style="flex:0 1 auto;max-height:52%"></div>
          <div class="card panel-fill" style="padding:var(--s2)"><div class="moves scroll" id="moves" style="flex:1"></div></div>
        </div>
      </div>
      <div id="after"></div>`);

    let cur = +(q?.get('m') || 0), showBest = false, showThreat = false, mode = 'review', done = false;
    const locked = () => mode === 'retry' || mode === 'gtm';
    let gs = null; // Guess the move: { q, k, score, max, log, answered, busy }
    const seenMoments = new Set();
    let retryQ = [], retryI = 0, rs = null;
    const vroots = {}; let vn = null; // explored variations: vroots[k] holds alternatives to the move played from position k
    const vroot = k => (vroots[k] ||= makeNode(fens[k]));
    const board = createBoard($('#board', root), { orientation: userColor === 'w' ? 'white' : 'black', onMove: onUserMove });
    const flipped = () => board.orientation() === 'black';
    const mine = () => plies.filter(p => p.color === userColor);

    function players() {
      const top = flipped() ? 'w' : 'b';
      const clockAt = c => { for (let i = cur - 1; i >= 0; i--) if (plies[i].color === c) return plies[i].clock; return initial; };
      const P = c => { const p = c === 'w' ? W : B; return `<span class="who"><i class="sw" style="background:${c === 'w' ? '#e8ebef' : '#2b2f35'}"></i><span>${esc(p.name)}</span><span class="muted" style="font-weight:500">${esc(p.rating)}</span></span>${clockAt(c) != null ? `<span class="clk">${fmtClock(clockAt(c))}</span>` : ''}`; };
      $('#ptop', root).innerHTML = P(top); $('#pbot', root).innerHTML = P(opp(top));
    }
    function evalBar() {
      const e = mode === 'guess' || mode === 'gtm' ? null : vn ? vn.ev?.lines?.[0] : evals[cur]?.lines?.[0];
      const bar = $('#ebar', root); const wp = e ? winPct(e) : 50;
      bar.classList.toggle('flip', flipped());
      bar.querySelector('.w').style.height = wp + '%';
      bar.classList.toggle('neg', wp < 50);
      bar.querySelector('span').textContent = e ? fmtScore(e).replace('+', '') : '';
    }
    function render() {
      if (vn && mode === 'review') return renderVar();
      const p = plies[cur - 1];
      const shapes = [];
      if (showBest && mode !== 'guess' && evals[cur]?.lines?.[0]?.pv?.[0]) shapes.push(arrow(evals[cur].lines[0].pv[0], 'blue'));
      // The best move instead of the one played, on every move where it differs.
      const bestPrev = evals[cur - 1]?.lines?.[0]?.pv?.[0];
      if (p && mode === 'review' && !p.book && bestPrev && bestPrev !== p.uci) shapes.push(arrow(p.explanation?.better?.uci || bestPrev, 'green'));
      if (showThreat && mode !== 'guess') { const th = opponentThreat(fens[cur], fens[cur].split(' ')[1]); if (th) shapes.push(arrow(th.uci, 'red')); }
      board.set({ fen: fens[cur], lastMove: p ? [p.from, p.to] : undefined, shapes, interactive: mode === 'review' });
      $('#playout', root).href = `#/board?fen=${encodeURIComponent(fens[cur])}&play=${fens[cur].split(' ')[1]}&title=${encodeURIComponent('From your game, move ' + Math.max(1, Math.ceil(cur / 2)))}`;
      players(); evalBar(); graph(); clockChart(); lichessLink();
      $$('.mv', root).forEach(el => el.classList.toggle('cur', +el.dataset.i === cur - 1)); $$('.vm', root).forEach(el => el.classList.remove('cur'));
      scrollInto($('#moves', root), $(`.mv[data-i="${cur - 1}"]`, root));
      coach();
    }
    function moveList() {
      let s = '';
      for (let i = 0; i < plies.length; i++) {
        const p = plies[i];
        if (mode === 'gtm' && i >= cur) break;
        if (p.color === 'w' || i === 0) s += `<span class="num">${Math.floor(i / 2) + 1}.</span>${p.color === 'b' ? '<span></span>' : ''}`;
        const show = mode === 'review' && p.cls && !['excellent', 'good'].includes(p.cls) && (p.color === userColor || ['blunder', 'mistake', 'brilliant', 'great', 'miss'].includes(p.cls));
        s += `<span class="mv" data-i="${i}"><span>${esc(p.san)}</span>${show ? badge(p.cls) : ''}</span>`;
        if (mode === 'review' && vroots[i]?.children.length) {
          s += `<div class="vline">${vroots[i].children.map(c => `<span class="vv">(${lineHtml(c, vn)})</span>`).join(' ')}</div>`;
          if (p.color === 'w' && plies[i + 1]) s += `<span class="num">${Math.floor(i / 2) + 1}.</span><span class="mv dots">...</span>`;
        }
      }
      $('#moves', root).innerHTML = s;
      $$('.mv[data-i]', root).forEach(el => el.addEventListener('click', () => { if (locked()) return; vn = null; cur = +el.dataset.i + 1; render(); }));
      $$('.vm[data-n]', root).forEach(el => el.addEventListener('click', () => { for (const r of Object.values(vroots)) { const n = findNode(r, el.dataset.n); if (n) { vn = n; render(); return; } } }));
    }
    function graph() {
      const g = $('#graph', root); const n = fens.length;
      if (mode === 'guess' || mode === 'gtm') { g.innerHTML = ''; return; }
      const x = i => (i / Math.max(1, n - 1)) * 1000;
      const pts = []; for (let i = 0; i < n && evals[i]; i++) pts.push(`${x(i)},${100 - winPct(evals[i].lines?.[0])}`);
      if (pts.length < 2) { g.innerHTML = `<line x1="0" y1="50" x2="1000" y2="50" stroke="#5f6772" stroke-width="1" vector-effect="non-scaling-stroke" stroke-dasharray="4"/>`; return; }
      const marks = plies.filter(p => p.color === userColor && BAD.includes(p.cls) && evals[p.i + 1])
        .map(p => `<line x1="${x(p.i + 1)}" x2="${x(p.i + 1)}" y1="0" y2="100" stroke="${CLS[p.cls].color}" stroke-width="2" vector-effect="non-scaling-stroke" opacity=".8"/>`).join('');
      g.innerHTML = `<path d="M0,100 L${pts.join(' L')} L${x(pts.length - 1)},100 Z" fill="#e8ebef"/>
        <line x1="0" y1="50" x2="1000" y2="50" stroke="#5f6772" stroke-width="1" vector-effect="non-scaling-stroke" stroke-dasharray="4"/>${marks}
        <line x1="${x(cur)}" y1="0" x2="${x(cur)}" y2="100" stroke="#a5b4c8" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
    }
    $('#graph', root).addEventListener('click', e => { if (locked()) return; const r = e.currentTarget.getBoundingClientRect(); vn = null; cur = Math.round(((e.clientX - r.left) / r.width) * (fens.length - 1)); render(); });
    $$('[data-nav]', root).forEach(b => b.addEventListener('click', () => nav(b.dataset.nav)));
    $('#flip', root).addEventListener('click', () => { board.flip(); if (locked()) { players(); evalBar(); } else render(); });
    $('#showbest', root).addEventListener('click', e => { if (locked()) return; showBest = !showBest; e.currentTarget.classList.toggle('on', showBest); render(); });
    $('#threat', root).addEventListener('click', e => { if (locked()) return; showThreat = !showThreat; e.currentTarget.classList.toggle('on', showThreat); render(); });
    function nav(d) {
      if (locked()) return;
      if (vn) {
        if (d === 'prev') vn = vn.parent.parent ? vn.parent : null;
        else if (d === 'next') vn = vn.children[0] || vn;
        else { vn = null; cur = d === 'first' ? 0 : plies.length; }
        render(); return;
      }
      cur = d === 'first' ? 0 : d === 'prev' ? Math.max(0, cur - 1) : d === 'next' ? Math.min(plies.length, cur + 1) : plies.length;
      render();
    }
    const onKey = e => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      const map = { ArrowLeft: 'prev', ArrowRight: 'next', ArrowUp: 'first', ArrowDown: 'last', Home: 'first', End: 'last' };
      if (map[e.key]) { e.preventDefault(); nav(map[e.key]); }
      else if (e.key === 'f') $('#flip', root).click();
      else if (e.key === 't') $('#threat', root).click();
      else if (e.key === 'b') $('#showbest', root).click();
    };
    document.addEventListener('keydown', onKey); offs.push(() => document.removeEventListener('keydown', onKey));

    // ── Clock: time per move for both sides, yours highlighted
    const CS = clockStats(G);
    function clockChart() {
      const box = $('#clockbox', root); if (!box) return;
      if (!CS || /\//.test(H.TimeControl || '')) { box.innerHTML = ''; return; }
      const n = plies.length, w = 1000 / Math.max(1, n), mx = CS.maxSpent;
      const bars = plies.map(p => {
        if (p.spent == null) return '';
        const h = Math.max(1.5, (p.spent / mx) * 27), m = p.color === userColor, low = p.clock != null && p.clock < CS.low;
        const y = m ? 30 - h : 30;
        return `<rect data-i="${p.i}" x="${p.i * w + w * 0.12}" y="${y}" width="${Math.max(1, w * 0.76)}" height="${h}" class="${m ? 'me' : 'op'}${low ? ' low' : ''}${p.i === cur - 1 ? ' on' : ''}"/>`;
      }).join('');
      const cx = mode === 'gtm' ? -10 : (cur - 0.5) * w;
      const trouble = CS.trouble.firstMe ? `<span class="tag bad">${icon('timer', 'sm')}Time trouble from move ${CS.trouble.firstMe}</span>` : '';
      const thinks = CS.longest.map(p => `<button class="chip" data-ci="${p.i}">${Math.round(p.spent)}s on ${Math.ceil((p.i + 1) / 2)}. ${esc(p.san)}</button>`).join('');
      box.innerHTML = `<div class="rv-clock"><div class="row between xs muted"><span class="row nw" style="gap:6px"><i class="k me"></i>You<i class="k op"></i>Opponent<i class="k low"></i>Under 10% of the clock</span><span>Time per move</span></div>
        <svg viewBox="0 0 1000 60" preserveAspectRatio="none" class="rv-bars"><line x1="0" x2="1000" y1="30" y2="30" class="mid"/>${bars}${cx > 0 ? `<line x1="${cx}" x2="${cx}" y1="0" y2="60" class="curl"/>` : ''}</svg>
        ${thinks || trouble ? `<div class="row rv-thinks"><span class="xs muted">Longest thinks</span>${thinks}${trouble}</div>` : ''}</div>`;
      $$('rect[data-i], [data-ci]', box).forEach(el => el.addEventListener('click', () => { if (locked()) return; vn = null; cur = +(el.dataset.i ?? el.dataset.ci) + 1; render(); }));
    }

    // ── Export
    const curFen = () => (vn ? vn.fen : mode === 'gtm' && gs ? gs.q[gs.k].fenBefore : fens[cur]);
    function lichessLink() { const a = $('#lich', root); if (a) a.href = `https://lichess.org/analysis/${curFen().replace(/ /g, '_')}`; }
    $('#cpgn', root).addEventListener('click', () => copyText(annotatedPgn(G), done ? 'PGN copied, with Matex verdicts as comments.' : 'PGN copied. Verdicts are added once the analysis is done.'));
    $('#cfen', root).addEventListener('click', () => copyText(curFen(), 'FEN copied.'));
    $('#lich', root).addEventListener('click', () => lichessLink());
    $('#gtm', root).addEventListener('click', () => { if (mode === 'gtm') stopGtm(); else startGtm(); });
    moveList(); render();

    // ── Accuracy card
    function accCard(k, total, phase) {
      const el = $('#acc', root);
      const aMe = accuracy(plies, userColor), aOp = accuracy(plies, opp(userColor));
      const elo = c => +(c === 'w' ? G.H.WhiteElo : G.H.BlackElo) || null;
      const gMe = gameRating(aMe, elo(userColor)), gOp = gameRating(aOp, elo(opp(userColor)));
      const grLine = (g, r) => done && g ? `<div class="xs muted" style="margin-top:2px;white-space:nowrap">Played like <b style="color:var(--text)">${g}</b>${r ? ` <span class="${g >= r ? 'good' : 'bad'}">${g >= r ? '+' : ''}${g - r}</span>` : ''}</div>` : '';
      const cnt = c => mine().filter(p => p.cls === c).length;
      const shown = ['brilliant', 'great', 'best', 'inaccuracy', 'mistake', 'miss', 'blunder'];
      el.innerHTML = `<div class="row between" style="gap:var(--s3) var(--s4);flex-wrap:wrap">
          <div class="row nw" style="gap:var(--s5)"><div><div class="xs muted">You</div><div style="font-size:26px;font-weight:700;letter-spacing:-.02em">${done && aMe != null ? aMe.toFixed(1) : '<span class="faint">--</span>'}</div>${grLine(gMe, elo(userColor))}</div>
          <div><div class="xs muted">Opponent</div><div style="font-size:26px;font-weight:700;letter-spacing:-.02em;color:var(--muted)">${done && aOp != null ? aOp.toFixed(1) : '<span class="faint">--</span>'}</div>${grLine(gOp, elo(opp(userColor)))}</div></div>
          <div class="row nw" style="gap:10px">${shown.filter(c => !done || cnt(c) || ['best', 'mistake', 'blunder'].includes(c)).map(c => `<span class="row nw" style="gap:4px" title="${CLS[c].label}">${badge(c)}<b class="small">${done || evals[fens.length - 1] ? cnt(c) : ''}</b></span>`).join('')}</div></div>
        ${done ? '' : `<div style="margin-top:var(--s3)"><div class="row between xs muted" style="margin-bottom:6px"><span>${phase === 'deep' ? `Explaining your mistakes (${k + 1} of ${total})` : `Stockfish is checking move ${Math.ceil(k / 2)} of ${Math.ceil(plies.length / 2)}`}</span><span>${Math.round(prog(k, total, phase) * 100)}%</span></div><div class="progress"><div style="width:${prog(k, total, phase) * 100}%"></div></div></div>`}`;
    }
    const prog = (k, total, phase) => (phase === 'deep' ? 0.75 + 0.25 * (k / Math.max(1, total)) : 0.75 * (k / Math.max(1, total - 1)));

    // ── Coach card
    function coach() {
      const el = $('#coach', root);
      if (locked()) return;
      if (mode === 'guess') {
        el.style.setProperty('--c', 'var(--acc)');
        el.innerHTML = `<div class="head">${icon('target')}<h3>Find the turning point</h3></div>
          <p class="small">The engine is hidden. Step through the game with the arrow keys. Stop at the move where you think the game went wrong, then press the button.</p>
          <p class="small muted" style="margin-top:var(--s2)">Now at: ${cur ? `move ${Math.ceil(cur / 2)}, ${esc(plies[cur - 1].san)}` : 'the start'}</p>
          <div class="row" style="margin-top:var(--s3)"><button class="btn pri" id="pick" ${cur ? '' : 'disabled'}>This move</button><button class="btn ghost" id="skipguess">Show the engine</button></div>`;
        $('#pick', el)?.addEventListener('click', () => revealGuess(cur - 1));
        $('#skipguess', el).addEventListener('click', () => revealGuess(null));
        return;
      }
      const p = plies[cur - 1];
      if (!p) {
        el.style.setProperty('--c', 'var(--line2)');
        const b0 = evals[0]?.lines?.[0];
        el.innerHTML = `<div class="head">${icon('play')}<h3>Start of the game</h3></div><p class="small muted">Step through with the arrow keys or the buttons below the board. Every move gets a verdict, the best move as a green arrow, and why it is best.</p>${b0?.pv?.[0] ? `<p class="small" style="margin-top:var(--s2)">Engine's first choice: <b>${esc(uciToSan(fens[0], b0.pv[0]))}</b></p>` : ''}`;
        return;
      }
      const c = CLS[p.cls]; const ev = evals[cur]?.lines?.[0];
      el.style.setProperty('--c', c?.color || 'var(--line2)');
      const mineMove = p.color === userColor;
      let s = `<div class="head">${p.cls ? badge(p.cls, true) : '<div class="spinner"></div>'}<h3>${Math.ceil(cur / 2)}${p.color === 'w' ? '.' : '...'} ${esc(p.san)} <span class="muted" style="font-weight:500">${c ? verdictText(p.cls) : ''}</span></h3><span class="ev">${ev ? fmtScore(ev) : ''}</span></div>`;
      const x = p.explanation;
      if (x) {
        s += `<p><b>${esc(x.headline)}</b></p>${x.why.length ? `<ul class="why">${x.why.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}${horizonHtml(x.horizon)}<div class="stack sm" style="margin-top:var(--s3)">`;
        if (x.better) s += `<div class="alt best"><div class="grow"><div class="k">Best move</div><b>${esc(x.better.san)}</b> <span class="small">${esc(x.better.desc)}</span>${x.better.line ? `<div class="xs muted mono" style="margin-top:4px">Line: ${esc(x.better.line)}</div>` : ''}</div></div>`;
        if (x.practical && x.practical.uci !== x.better?.uci) s += `<div class="alt easy"><div class="grow"><div class="k">Easier to find, nearly as good</div><b>${esc(x.practical.san)}</b> <span class="small">${esc(x.practical.desc)}</span></div></div>`;
        else if (x.practical?.note && mineMove) s += `<p class="xs muted">${esc(x.practical.note)}</p>`;
        s += `</div>`;
        if (mineMove && x.tip) s += `<div class="improve"><div class="k">${icon('target', 'sm')}What to work on${x.focus ? `: ${esc(x.focus.toLowerCase())}` : ''}</div><p class="small">${esc(x.tip)}</p>${mistakeCount(x.tags[0]) > 1 ? `<p class="xs muted" style="margin-top:4px">${plural(mistakeCount(x.tags[0]), 'move')} in this game had the same problem.</p>` : ''}</div>`;
        const links = lessonsFor(x.tags);
        if (links.length) s += `<div class="row" style="margin-top:var(--s3)">${links.map(l => `<a class="btn sm" href="${l.href}">${icon(l.icon, 'sm')}${esc(l.label)}</a>`).join('')}</div>`;
      } else if (p.book) s += `<p class="small">A known opening move${p.opening ? `: ${esc(p.opening)}` : ''}.</p>`;
      else if (['best', 'excellent', 'good', 'great', 'brilliant'].includes(p.cls)) {
        if (p.cls === 'brilliant' || p.cls === 'great') s += starBox(p);
        else s += `<p class="small">${p.cls === 'best' ? '' : 'A good move, but not the best one.'} ${p.cls === 'best' ? '' : `${esc(p.san)}: ${esc(safeBody(p.fenBefore, p.uci).toLowerCase())}`}</p>`;
        s += whyBox(p) + bestBox(p);
      } else if (p.cls && !mineMove) {
        s += `<p class="small">Your opponent's move.</p>${whyBox(p)}${bestBox(p)}`;
        const nb = evals[cur]?.lines?.[0];
        if (BAD.includes(p.cls) && nb?.pv?.[0]) s += `<div class="alt best" style="margin-top:var(--s2)"><div class="grow"><div class="k">Your chance</div><b>${esc(uciToSan(p.fenAfter, nb.pv[0]))}</b> <span class="small">${esc(safeBody(p.fenAfter, nb.pv[0]))}</span></div></div>`;
      } else if (p.cls === 'inaccuracy' && !x) s += `${whyBox(p)}${bestBox(p)}`;
      else if (!p.cls) s += `<p class="small muted">Stockfish has not reached this move yet.</p>`;
      el.innerHTML = s;
    }
    // Why the engine score went down after this move, in plain words, and how far ahead the reason is.
    function whyBox(p) {
      if (p.book || !(p.ep >= 2 || p.loss >= 3) || ['best', 'great', 'brilliant'].includes(p.cls)) return '';
      if (p.whyd === undefined) {
        try { p.whyd = whyDrop({ fenBefore: p.fenBefore, uci: p.uci, san: p.san, color: p.color, best: evals[p.i]?.lines?.[0], reply: evals[p.i + 1]?.lines?.[0], loss: p.loss, phase: p.phase, mine: p.color === userColor }); } catch { p.whyd = null; }
      }
      const w = p.whyd; if (!w) return '';
      const pts = w.points.filter(t => !t.startsWith('The engine prefers'));
      const before = evals[p.i]?.lines?.[0], after = evals[p.i + 1]?.lines?.[0];
      const sw = before && after && before.mate == null && after.mate == null ? Math.abs(before.cp - after.cp) / 100 : null;
      return `<div class="why-box"><div class="k">Why the score ${sw !== null ? `moved ${sw.toFixed(1)}` : 'changed'}</div><b>${esc(w.headline)}</b>${pts.length ? `<ul class="why">${pts.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}${horizonHtml(w.horizon)}</div>`;
    }
    function horizonHtml(h) {
      const H = HORIZON[h]; if (!H) return '';
      return `<div class="hz"><span class="tag hz-${h}">${esc(H.label)}</span><span class="xs muted">${esc(H.text)}</span></div>`;
    }
    // The best move in the position before p, why it is best, and how it compares with the alternatives.
    function bestBox(p) {
      const e = evals[p.i]; const b = e?.lines?.[0]; if (!b?.pv?.[0]) return '';
      const uci = b.pv[0], me = p.color, found = uci === p.uci;
      const san = uciToSan(p.fenBefore, uci);
      let why = safeBody(p.fenBefore, uci);
      if (b.mate && (b.mate > 0) === (me === 'w')) why = `It forces checkmate in ${Math.abs(b.mate)}. ` + why;
      const s2 = e.lines[1]; let cmp = '';
      if (s2?.pv?.[0]) { const d = winFor(b, me) - winFor(s2, me); const n2 = uciToSan(p.fenBefore, s2.pv[0]); cmp = d >= 8 ? `Clearly stronger than the next option, ${n2}.` : d >= 3 ? `A little better than ${n2}.` : `${n2} was about as good.`; }
      const lost = !found && p.loss >= 1 ? ` ${p.san} gave away ${Math.round(p.loss)}% winning chance compared with this.` : '';
      const line = sanLine(p.fenBefore, pvToSan(p.fenBefore, b.pv, 6));
      return `<div class="alt best" style="margin-top:var(--s2)"><div class="grow"><div class="k">${found ? 'Best move, and it was played' : 'Best move'}</div><b>${esc(san)}</b> <span class="small">${esc(why)}</span>${cmp || lost ? `<div class="small" style="margin-top:4px">${esc(cmp)}${esc(lost)}</div>` : ''}<div class="xs muted mono" style="margin-top:4px">Line: ${esc(line)}</div></div></div>`;
    }
    // Brilliant and great moves: what made them special.
    function starBox(p) {
      const who = p.color === userColor ? 'You' : 'Your opponent';
      let t = '';
      if (p.cls === 'brilliant' && p.sac) {
        const pc = NAME[p.sac.piece];
        t = `${who} ${p.sac.moved ? `put the ${pc} on ${p.sac.sq} where it can be taken` : `left the ${pc} on ${p.sac.sq} hanging`}, giving up about ${p.sac.net} points of material. The engine says it works: taking it does not help.`;
      } else if (p.cls === 'brilliant') t = 'A strong sacrifice, and the engine agrees.';
      if (p.only) {
        const n2 = uciToSan(p.fenBefore, p.only.uci);
        t += `${t ? ' ' : ''}${p.cls === 'great' ? 'The only good move here.' : 'It was also the only good move.'} The next best, ${n2}, gives away ${p.only.drop}% winning chance.`;
      }
      const body = safeBody(p.fenBefore, p.uci);
      return `<div class="rv-star" style="--c:${CLS[p.cls].color}"><p class="small"><b>${p.cls === 'brilliant' ? 'Brilliant move' : 'Great move'}.</b> ${esc(t)}</p>${body ? `<p class="xs muted" style="margin-top:4px">${esc(p.san)}: ${esc(body.toLowerCase())}</p>` : ''}</div>`;
    }
    const mistakeCount = t => mine().filter(q => q.explanation?.tags?.includes(t)).length;
    const safeBody = (f, u) => { try { return describeBody(f, u); } catch { return ''; } };
    const safeDescribe = (f, u) => { try { return describeMove(f, u); } catch { return ''; } };

    // ── Run the engine
    accCard(0, fens.length, 'eval');
    let lastPaint = 0;
    await runAnalysis(G, {
      id: game.id, alive: () => alive,
      onStep: (k, total, phase) => {
        if (Date.now() - lastPaint < 120 && k < total - 1) return; lastPaint = Date.now();
        accCard(k, total, phase); graph();
        if (phase === 'eval' && k === total - 1) moveList();
        if (cur <= k + 1) { evalBar(); coach(); }
      },
      onExplained: p => { if (cur === p.i + 1) coach(); },
    });
    if (!alive) return;
    done = true; moveList(); accCard();
    $('#gtm', root).disabled = false;
    const sum = saveSummary(G, { id: game.id, url: game.url, timeClass: game.tc, endTime: game.end });
    checkBadges();
    takeaways(sum);
    const firstBig = mine().find(p => BAD.includes(p.cls));
    if (store.get('guessFirst', false)) startGuess(); else render();

    // ── Takeaways
    function takeaways(sum) {
      const m = mine();
      const firstBig = m.find(p => BAD.includes(p.cls));
      const top = Object.entries(sum.tags).sort((a, b) => b[1] - a[1]).slice(0, 3);
      const spent = m.filter(p => p.spent != null);
      const avg = spent.length ? spent.reduce((a, p) => a + p.spent, 0) / spent.length : null;
      const longest = spent.slice().sort((a, b) => b.spent - a.spent)[0];
      const errs = m.filter(p => BAD.includes(p.cls));
      const fastErr = errs.filter(p => p.spent != null && avg != null && p.spent < avg * 0.6).length;
      const saved = store.get('analysed', {})[game.id];
      const ph = sum.phase;
      const meter = (label, v) => `<div class="meter"><div class="top"><span class="small muted">${label}</span><b>${v == null ? '<span class="faint" style="font-size:16px">no moves</span>' : v.toFixed(0)}</b></div><div class="bar"><div style="width:${v ?? 0}%;background:${v == null ? 'transparent' : v >= 85 ? 'var(--good)' : v >= 70 ? 'var(--acc)' : v >= 55 ? 'var(--warn)' : 'var(--bad)'}"></div></div></div>`;
      html($('#after', root), `
        ${afterGame()}
        <div class="card learn" id="learn"></div>
        <div class="sec-title"><h2>Takeaways</h2><span class="muted">What to remember from this game</span></div>
        <div class="grid g3">
          <div class="card stack"><div class="card-h" style="margin:0"><h3>Turning point</h3>${firstBig ? badge(firstBig.cls) : ''}</div>
            ${firstBig ? `<p class="small">Your first real mistake was <b>move ${Math.ceil((firstBig.i + 1) / 2)}, ${esc(firstBig.san)}</b>. ${esc(firstBig.explanation?.headline || '')}</p><p class="small muted">Fix the first mistake, not the last one: the last one is often just a result of it.</p><div class="row" style="margin-top:auto"><button class="btn sm" data-jump="${firstBig.i + 1}">Show this move</button></div>` : `<p class="small">No mistakes or blunders in this game. Well played.</p>`}</div>
          <div class="card stack"><div class="card-h" style="margin:0"><h3>Accuracy by phase</h3></div>${meter('Opening', ph.opening)}${meter('Middlegame', ph.middlegame)}${meter('Endgame', ph.endgame)}</div>
          <div class="card stack"><div class="card-h" style="margin:0"><h3>Your clock</h3></div>
            ${CS?.line ? `<p class="small">${esc(CS.line)}</p>` : ''}
            ${avg != null ? `<div class="kv"><span>Average per move</span><b class="mono">${avg.toFixed(1)}s</b></div><div class="kv"><span>Longest think</span><b class="mono">${longest ? `${longest.spent.toFixed(0)}s on ${Math.ceil((longest.i + 1) / 2)}. ${esc(longest.san)}` : '-'}</b></div><div class="kv"><span>Moves with under 10% time</span><b class="mono">${sum.lowTime}</b></div><div class="kv"><span>Mistakes played fast</span><b class="mono">${fastErr} of ${errs.length}</b></div>` : '<p class="small muted">No clock data in this game.</p>'}</div>
        </div>
        ${top.length ? `<div class="card" style="margin-top:var(--s3)"><div class="card-h"><h3>What cost you the most</h3><span class="xs muted">From the explanations above</span></div>
          <div class="stack">${top.map(([t]) => `<div class="row nw between" style="align-items:flex-start;gap:var(--s4);padding:var(--s2) 0;border-top:1px solid var(--line)"><div class="grow"><div class="row nw"><span class="tag warn">${esc(TAGS[t]?.label || t)}</span><span class="xs muted">${plural(m.filter(p => p.explanation?.tags.includes(t)).length, 'move')}</span></div><p class="small" style="margin-top:6px">${esc(TAGS[t]?.tip || '')}</p></div><div class="row nw">${lessonsFor([t]).map(l => `<a class="btn sm" href="${l.href}">${icon(l.icon, 'sm')}${esc(l.short || l.label)}</a>`).join('')}</div></div>`).join('')}</div></div>` : ''}
        `);
      $$('[data-jump]', root).forEach(a => a.addEventListener('click', () => { if (locked()) return; cur = +a.dataset.jump; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); }));
      drawLearn();
    }

    // What to do after this game: the one or two habits to fix, the moves that show it, and what to ignore.
    function afterGame() {
      const gc = gameCoach(plies, userColor);
      const mv = p => `<button class="chip" data-jump="${p.i + 1}">${Math.ceil((p.i + 1) / 2)}${p.color === 'w' ? '.' : '...'} ${esc(p.san)}</button>`;
      let s = `<div class="card cz-game" style="margin-bottom:var(--s3)"><div class="card-h" style="margin:0 0 var(--s2)"><h3>What to do after this game</h3><a class="xs" href="#/improve">Your full plan</a></div>`;
      if (!gc.areas.length) s += `<p class="small">No real mistakes to fix in this game. Keep your daily puzzles going and play the next one.</p>`;
      for (const a of gc.areas.slice(0, 2)) {
        const A = AREAS[a.area]; const t = A.todo[0];
        s += `<div class="cz-item"><b>${esc(A.title)}</b><div class="row" style="margin:6px 0">${a.moves.slice(0, 4).map(mv).join('')}</div>
          <p class="small"><b>Next game:</b> ${esc(A.habit)}</p>
          <div class="row nw between" style="margin-top:var(--s2)"><span class="xs muted">Practise: ${esc(t[0])} (${esc(t[1])})</span><a class="btn sm" href="${t[2]}">${esc(t[3])}</a></div></div>`;
      }
      if (gc.ignore.length) s += `<p class="xs muted cz-ignore"><b>Ignore for now:</b> ${gc.ignore.map(p => `${Math.ceil((p.i + 1) / 2)}${p.color === 'w' ? '.' : '...'} ${esc(p.san)}`).join(', ')}. ${gc.ignore.length === 1 ? 'That one needed' : 'Those needed'} seeing 4 or more moves ahead. Fix the easy ones first.</p>`;
      return s + '</div>';
    }
    // ── Learn from this game: four steps, saved per game
    function keyMoments() { return mine().filter(p => p.loss >= 8 && !p.book).sort((a, b) => b.loss - a.loss).slice(0, 3).sort((a, b) => a.i - b.i); }
    function learnState() { return store.get('analysed', {})[game.id]?.learn || {}; }
    function learnDone(step) {
      if (learnState()[step]) return;
      store.update('analysed', {}, all => { const g = all[game.id] || {}; g.learn = { ...(g.learn || {}), [step]: Date.now() }; all[game.id] = g; return all; });
      drawLearn();
    }
    function drawLearn() {
      const el = $('#learn', root); if (!el) return;
      const L = learnState(), km = keyMoments(), errs = mine().filter(p => BAD.includes(p.cls));
      const reasons = store.get('analysed', {})[game.id]?.reasons || [];
      if (!km.length) L.moments = L.moments || 1;
      if (!errs.length) L.fix = L.fix || 1;
      const steps = [
        ['spot', 'Spot it yourself', 'Before trusting the engine, step through the game and pick the move where you think it went wrong.', `<button class="btn sm pri" data-l="guess">${icon('eye', 'sm')}Find the turning point</button>`],
        ['moments', 'Go through the key moments', km.length ? 'The moves that cost you the most. Open each one and read why the green arrow was better.' : 'No big swings in this game.', km.map(p => `<button class="chip ${seenMoments.has(p.i) ? 'on' : ''}" data-k="${p.i + 1}">${Math.ceil((p.i + 1) / 2)}. ${esc(p.san)} <span class="bad">-${Math.round(p.loss)}%</span></button>`).join('')],
        ['fix', 'Find the better move', errs.length ? `Replay your ${plural(errs.length, 'mistake')} and find a better move yourself. They come back in Puzzles, Review, until you know them.` : 'No mistakes to replay.', errs.length ? `<button class="btn sm pri" data-l="retry">${icon('target', 'sm')}Start</button>` : ''],
        ['why', 'Name the reason', 'Why did it go wrong? Stats shows what keeps coming back.', REASONS.map(r => `<button class="chip ${reasons.includes(r) ? 'on' : ''}" data-r="${esc(r)}">${esc(r)}</button>`).join('')],
      ];
      const n = steps.filter(([k]) => L[k]).length;
      el.innerHTML = `<div class="card-h" style="margin:0 0 var(--s3)"><h3>Learn from this game</h3><span class="tag ${n === 4 ? 'good' : ''}">${n === 4 ? icon('check', 'sm') + 'Done' : `${n} of 4`}</span></div>
        <ol class="lsteps">${steps.map(([k, t, d, act], i) => `<li class="${L[k] ? 'ok' : ''}"><span class="dot">${L[k] ? icon('check', 'sm') : i + 1}</span><div class="grow"><b>${t}</b><p class="small muted">${d}</p>${act ? `<div class="row" style="margin-top:var(--s2)">${act}</div>` : ''}</div></li>`).join('')}</ol>
        <div class="rv-gtm-cta"><div class="grow"><b>Extra: Guess the move</b><p class="small muted">Play this game again as yourself. At each of your moves, find a move before you see what the engine and you played. ${gtmBest() ? `Your best score here: ${gtmBest()}.` : 'Best move 3 points, a good move 2, your game move 1.'}</p></div><button class="btn sm pri" data-l="gtm">${icon('puzzles', 'sm')}Start</button></div>`;
      $('[data-l="gtm"]', el)?.addEventListener('click', () => { startGtm(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
      $('[data-l="guess"]', el)?.addEventListener('click', () => { startGuess(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
      $('[data-l="retry"]', el)?.addEventListener('click', () => { startRetry(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
      $$('[data-k]', el).forEach(b => b.addEventListener('click', () => {
        if (locked()) return;
        const k = +b.dataset.k; seenMoments.add(k - 1); vn = null; cur = k; render(); window.scrollTo({ top: 0, behavior: 'smooth' });
        if (km.every(p => seenMoments.has(p.i))) learnDone('moments'); else drawLearn();
      }));
      $$('[data-r]', el).forEach(b => b.addEventListener('click', () => {
        b.classList.toggle('on');
        store.update('analysed', {}, all => { const g = all[game.id] || {}; g.reasons = $$('[data-r].on', el).map(x => x.dataset.r); all[game.id] = g; return all; });
        if ($$('[data-r].on', el).length) learnDone('why');
      }));
    }

    // ── Guess mode
    function startGuess() { if (mode === 'gtm') stopGtm(); if (mode === 'retry') return; mode = 'guess'; cur = 0; moveList(); render(); }
    function revealGuess(i) {
      mode = 'review'; moveList(); if (i !== null) learnDone('spot');
      const fb = mine().find(p => BAD.includes(p.cls));
      if (i !== null && fb) { const d = Math.abs(i - fb.i); toast(d === 0 ? 'Spot on. That was the first big mistake.' : d <= 4 ? `Close. The first big mistake was ${plural(Math.ceil(d / 2), 'move')} away.` : `Not quite. The first big mistake was move ${Math.ceil((fb.i + 1) / 2)}.`, 4000); }
      else if (i !== null) toast('The engine found no big mistakes in this game.');
      cur = fb ? fb.i + 1 : 0; render();
    }

    // ── Guess the move: replay the game as yourself, score each guess against the engine and your game move
    function gtmBest() { const r = store.get('analysed', {})[game.id]?.gtm; return r ? `${r.score} of ${r.max} points` : ''; }
    function startGtm() {
      if (!done || locked()) return;
      const q = mine().filter(p => !p.book && evals[p.i]?.lines?.[0]?.pv?.[0]);
      if (!q.length) return toast('No moves to guess in this game.');
      vn = null; mode = 'gtm'; gs = { q, k: 0, score: 0, max: 0, log: [] };
      const b = $('#gtm', root); b.classList.add('on'); b.innerHTML = `${icon('x', 'sm')}Stop guessing`;
      showGtm();
    }
    function stopGtm() {
      mode = 'review'; const b = $('#gtm', root); b.classList.remove('on'); b.innerHTML = `${icon('puzzles', 'sm')}Guess the move`;
      if (gs) cur = gs.q[Math.min(gs.k, gs.q.length - 1)].i; moveList(); render();
    }
    function showGtm() {
      const p = gs.q[gs.k]; cur = p.i; gs.answered = false; gs.busy = false;
      board.set({ fen: p.fenBefore, lastMove: cur ? [plies[cur - 1].from, plies[cur - 1].to] : undefined, interactive: p.color === 'w' ? 'white' : 'black' });
      moveList(); players(); evalBar(); graph(); clockChart(); lichessLink();
      scrollInto($('#moves', root), $(`.mv[data-i="${cur - 1}"]`, root));
      const prev = plies[cur - 1];
      const el = $('#coach', root); el.style.setProperty('--c', 'var(--acc)');
      el.innerHTML = `<div class="head">${icon('puzzles')}<h3>Guess the move</h3><span class="ev">${gs.k + 1} of ${gs.q.length}</span></div>
        <p class="small">Move ${Math.ceil((p.i + 1) / 2)}, you are ${p.color === 'w' ? 'White' : 'Black'}.${prev ? ` Your opponent just played <b>${esc(prev.san)}</b>.` : ''} What would you play? Make your move on the board.</p>
        <div class="rv-score"><span>Score</span><b>${gs.score}</b><span class="muted">of ${gs.max}</span></div>
        <div id="gfb"></div>
        <div class="row" style="margin-top:var(--s3)"><button class="btn ghost sm" id="gskip">Show the answer</button><span class="grow"></span><button class="btn ghost sm" id="gstop">Stop</button></div>`;
      $('#gskip', el).onclick = () => { if (!gs.answered && !gs.busy) gtmReveal(null, null, 0); };
      $('#gstop', el).onclick = stopGtm;
    }
    async function gtmGuess(mv, fenAfter) {
      if (gs.answered || gs.busy) return;
      const p = gs.q[gs.k], me = p.color, e = evals[p.i], best = e.lines[0], top = winFor(best, me);
      const uci = mv.from + mv.to + (mv.promotion || '');
      board.set({ fen: fenAfter, lastMove: [mv.from, mv.to] });
      let loss;
      const ln = e.lines.find(l => l.pv?.[0] === uci);
      if (ln) loss = Math.max(0, top - winFor(ln, me));
      else if (uci === p.uci && p.loss != null) loss = p.loss;
      else {
        gs.busy = true; $('#gfb', root).innerHTML = `<div class="fb"><div class="spinner"></div><span>Checking your move</span></div>`;
        const r = await evalPosition(fenAfter, { depth: 12, multipv: 1, movetime: 1000 });
        if (mode !== 'gtm' || gs.q[gs.k] !== p) return;
        gs.busy = false;
        loss = Math.max(0, top - (r.terminal === 'mate' ? 100 : winFor(r.lines[0], me)));
      }
      const pts = uci === best.pv[0] ? 3 : loss <= 5 ? 2 : uci === p.uci ? 1 : 0;
      gtmReveal(uci, loss, pts);
    }
    function gtmReveal(uci, loss, pts) {
      const p = gs.q[gs.k], best = evals[p.i].lines[0].pv[0];
      gs.answered = true; gs.score += pts; gs.max += 3; gs.log.push({ i: p.i, uci, pts });
      play(pts >= 2 ? 'correct' : 'error');
      const shapes = [arrow(best, 'green')];
      if (p.uci !== best) shapes.push(arrow(p.uci, 'yellow'));
      if (uci && uci !== best && uci !== p.uci) shapes.push(arrow(uci, 'blue'));
      board.set({ fen: p.fenBefore, lastMove: p.i ? [plies[p.i - 1].from, plies[p.i - 1].to] : undefined, shapes, sound: false });
      const msg = uci == null ? 'Skipped.' : pts === 3 ? 'The engine\'s best move. 3 points.' : pts === 2 ? 'A good move, close to the best. 2 points.' : pts === 1 ? 'Same as in your game. 1 point.' : 'Not a good move here. 0 points.';
      const row = (k, cls, san, extra) => `<div class="rv-cmp"><i style="background:${cls}"></i><span class="k">${k}</span><b>${esc(san)}</b><span class="xs muted grow">${extra}</span></div>`;
      $('#gfb', root).innerHTML = `<div class="fb ${pts >= 2 ? 'ok' : uci == null ? '' : 'bad'}">${icon(pts >= 2 ? 'check' : 'info', 'sm')}<span>${msg}</span></div>
        <div class="stack sm" style="margin-top:var(--s2)">
          ${uci ? row('You', '#5b8fd6', uciToSan(p.fenBefore, uci), uci === best ? 'best move' : `-${Math.round(loss)}% winning chance`) : ''}
          ${row('Your game', '#e3a33b', p.san, `${p.cls ? CLS[p.cls].label.toLowerCase() : ''}${p.uci !== best && p.loss != null ? `, -${Math.round(p.loss)}%` : ''}`)}
          ${row('Engine', '#5fb36b', uciToSan(p.fenBefore, best), esc(safeBody(p.fenBefore, best)))}
        </div>`;
      const last = gs.k >= gs.q.length - 1;
      const skip = $('#gskip', root); skip.className = 'btn pri sm'; skip.innerHTML = `${last ? 'See your score' : 'Next move'}${icon('chevRight', 'sm')}`;
      skip.onclick = () => { if (last) finishGtm(); else { gs.k++; showGtm(); } };
      $('.rv-score b', root).textContent = gs.score; $('.rv-score .muted', root).textContent = `of ${gs.max}`;
    }
    function finishGtm() {
      const { score, max } = gs; const pct = max ? Math.round((score / max) * 100) : 0;
      store.update('analysed', {}, all => { const g = all[game.id] || {}; const old = g.gtm; if (!old || score / max >= old.score / old.max) g.gtm = { score, max, at: Date.now() }; all[game.id] = g; return all; });
      const best3 = gs.log.filter(x => x.pts === 3).length;
      gs.k = gs.q.length - 1; stopGtm(); checkBadges(); drawLearn();
      const el = $('#coach', root); el.style.setProperty('--c', pct >= 70 ? 'var(--good)' : 'var(--acc)');
      el.innerHTML = `<div class="head">${icon('puzzles')}<h3>Guess the move: ${score} of ${max}</h3><span class="ev">${pct}%</span></div>
        <p class="small">${pct >= 80 ? 'Excellent. You think like the engine here.' : pct >= 60 ? 'Good. Most of your moves were sound.' : pct >= 40 ? 'Fair. Look at the moves where you scored 0 or 1: those are the positions to understand.' : 'Hard game. Step through the moves with the arrows and read why the green arrow was better.'}</p>
        <div class="kv"><span>Best move found</span><b>${best3} of ${gs.q.length}</b></div><div class="kv"><span>Points</span><b>${score} of ${max}</b></div>
        <div class="row" style="margin-top:var(--s3)"><button class="btn sm pri" id="gagain">${icon('retry', 'sm')}Try again</button></div>`;
      $('#gagain', el).onclick = startGtm;
    }

    // ── Learn from your mistakes
    function startRetry() {
      if (mode === 'gtm') stopGtm();
      retryQ = mine().filter(p => BAD.includes(p.cls) && G.deep[p.i]);
      if (!retryQ.length) return toast('No mistakes to practise in this game.');
      mode = 'retry'; retryI = 0; moveList(); showRetry();
    }
    function showRetry() {
      const p = retryQ[retryI]; cur = p.i; rs = { p, tries: 0, solved: false };
      board.set({ fen: p.fenBefore, interactive: p.color === 'w' ? 'white' : 'black', lastMove: cur ? [plies[cur - 1].from, plies[cur - 1].to] : undefined });
      players(); evalBar(); graph();
      const el = $('#coach', root); el.style.setProperty('--c', 'var(--acc)');
      el.innerHTML = `<div class="head">${icon('target')}<h3>Find a better move</h3><span class="ev">${retryI + 1} of ${retryQ.length}</span></div>
        <p class="small">In the game you played <b>${esc(p.san)}</b> here. ${esc(p.explanation?.headline || '')}</p>
        <p class="small muted" style="margin-top:var(--s2)">First ask: what does my opponent threaten? Then look at your checks, captures and attacks.</p>
        <div id="rfb" style="margin-top:var(--s3)"></div>
        <div class="row" style="margin-top:var(--s3)"><button class="btn" id="rsol">Show solution</button><button class="btn ghost" id="rskip">Skip</button><span class="grow"></span><button class="btn ghost" id="rstop">Stop</button></div>`;
      $('#rsol', el).onclick = solution; $('#rskip', el).onclick = nextRetry; $('#rstop', el).onclick = stopRetry;
    }
    const setNext = () => { const b = $('#rsol', root); b.className = 'btn pri'; b.innerHTML = `Next${icon('chevRight', 'sm')}`; b.onclick = nextRetry; };
    function solution() {
      const p = rs.p; const best = G.deep[p.i].d[0];
      board.set({ fen: p.fenBefore, shapes: [arrow(best.pv[0], 'green')] });
      $('#rfb', root).innerHTML = `<div class="alt best"><div class="grow"><div class="k">Best move</div><b>${esc(uciToSan(p.fenBefore, best.pv[0]))}</b> <span class="small">${esc(p.explanation?.better?.desc || '')}</span></div></div>`;
      setNext();
    }
    function nextRetry() { retryI++; if (retryI >= retryQ.length) { stopRetry(); toast('Done. These positions come back in Puzzles, My mistakes.', 3500); } else showRetry(); }
    function stopRetry() { mode = 'review'; cur = rs?.p ? rs.p.i + 1 : cur; moveList(); render(); }
    // ── Explore: move the pieces yourself, Stockfish judges every move, lines branch like lichess
    async function explore(mv, fenAfter) {
      const uci = mv.from + mv.to + (mv.promotion || '');
      if (!vn && plies[cur]?.uci === uci) { cur++; render(); return; } // same as the game: just step forward
      const base = vn || vroot(cur);
      if (!vn && !base.ev && evals[cur]) base.ev = evals[cur];
      const n = playFrom(base, mv, fenAfter);
      vn = n; moveList(); render();
      await analyseNode(n);
      if (vn === n) render(); moveList(); if (vn) markVar();
    }
    function markVar() { $$('.vm', root).forEach(el => el.classList.toggle('cur', el.dataset.n === vn?.id)); scrollInto($('#moves', root), $('.vm.cur', root)); }
    function renderVar() {
      const n = vn; const v = n.verdict; const rep = n.ev ? replySan(n) : null;
      const shapes = [];
      if (v && ['inaccuracy', 'mistake', 'blunder'].includes(v.cls) && v.bestUci) shapes.push(arrow(v.bestUci, 'paleGreen'));
      if (rep) shapes.push(arrow(rep.uci, 'paleBlue'));
      board.set({ fen: n.fen, lastMove: [n.from, n.to], shapes, interactive: true });
      players(); evalBar(); graph();
      $$('.mv', root).forEach(el => el.classList.remove('cur')); markVar();
      const el = $('#coach', root); const c = v ? CLS[v.cls] : null;
      el.style.setProperty('--c', c?.color || 'var(--line2)');
      const ev = n.ev?.lines?.[0];
      let s = `<div class="head">${v ? badge(v.cls, true) : '<div class="spinner"></div>'}<h3>${esc(vLabel(n))} <span class="muted" style="font-weight:500">${v ? verdictText(v.cls) : 'checking'}</span></h3><span class="ev">${ev ? fmtScore(ev) : ''}</span></div>`;
      s += `<p class="xs muted" style="margin-bottom:var(--s2)">Your own line, not played in the game.</p>`;
      if (v) {
        s += `<p class="small">${esc(v.desc)}</p>`;
        if (v.drop >= 2 && !['best', 'great'].includes(v.cls)) {
          if (n.whyd === undefined) { try { const me = n.parent.fen.split(' ')[1]; n.whyd = whyDrop({ fenBefore: n.parent.fen, uci: n.uci, san: n.san, color: me, best: n.parent.ev?.lines?.[0], reply: n.ev?.lines?.[0], loss: v.drop, phase: plies[cur]?.phase || plies[cur - 1]?.phase || 'middlegame', mine: me === userColor }); } catch { n.whyd = null; } }
          const w = n.whyd; const pts = (w?.points || []).filter(t => !t.startsWith('The engine prefers'));
          if (w) s += `<div class="why-box"><div class="k">Why it is worse</div><b>${esc(w.headline)}</b>${pts.length ? `<ul class="why">${pts.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}${horizonHtml(w.horizon)}</div>`;
        } else if (v.cls === 'best' || v.cls === 'great') s += `<p class="small good" style="margin-top:4px">This is what the engine would play too.</p>`;
        if (['inaccuracy', 'mistake', 'blunder'].includes(v.cls) && v.bestSan) s += `<div class="alt best" style="margin-top:var(--s2)"><div class="grow"><div class="k">Better was</div><b>${esc(v.bestSan)}</b> <span class="small">${esc(v.bestDesc)}</span></div></div>`;
        if (rep) s += `<div class="alt" style="margin-top:var(--s2)"><div class="grow"><div class="k">Best reply</div><b>${esc(rep.san)}</b> <span class="small">${esc(rep.desc)}</span></div></div>`;
      }
      s += `<div class="row" style="margin-top:var(--s3)"><button class="btn sm" id="vback">${icon('chevLeft', 'sm')}Back to the game</button>${n.children.length ? '' : '<span class="xs muted">Keep moving pieces to go deeper.</span>'}</div>`;
      el.innerHTML = s;
      $('#vback', el).onclick = () => { vn = null; render(); };
    }

    async function onUserMove(mv, fenAfter) {
      if (mode === 'review') return explore(mv, fenAfter);
      if (mode === 'gtm') return gtmGuess(mv, fenAfter);
      if (mode !== 'retry' || rs.solved) return;
      const p = rs.p; const d = G.deep[p.i].d; const me = p.color;
      const top = winFor(d[0], me);
      const uci = mv.from + mv.to + (mv.promotion || '');
      board.set({ fen: fenAfter, lastMove: [mv.from, mv.to] });
      const fb = $('#rfb', root);
      const reset = () => setTimeout(() => { if (mode === 'retry' && !rs.solved) board.set({ fen: p.fenBefore, interactive: me === 'w' ? 'white' : 'black' }); }, 900);
      let good = d.find(l => l.pv[0] === uci && top - winFor(l, me) <= 5);
      if (!good && uci === p.uci) { play('error'); fb.innerHTML = `<div class="fb bad">${icon('x', 'sm')}<span>That is the move you played in the game. Try something else.</span></div>`; return reset(); }
      if (!good) {
        fb.innerHTML = `<div class="fb"><div class="spinner"></div><span>Checking your move</span></div>`;
        const r = await evalPosition(fenAfter, { depth: 14, multipv: 1, movetime: 2000 });
        const w = r.terminal === 'mate' ? 100 : winFor(r.lines[0], me);
        if (top - w <= 6) good = true;
        else { play('error'); const ans = r.lines[0]?.pv?.[0]; fb.innerHTML = `<div class="fb bad">${icon('x', 'sm')}<span>Not quite.${ans ? ` Your opponent would answer <b>${esc(uciToSan(fenAfter, ans))}</b>.` : ''} Try again.</span></div>`; return reset(); }
      }
      rs.solved = true; play('correct'); learnDone('fix');
      fb.innerHTML = `<div class="fb ok">${icon('check', 'sm')}<span>${uci === d[0].pv[0] ? 'Best move.' : 'Good move, that works.'} ${esc(safeBody(p.fenBefore, uci))}</span></div>`;
      setNext();
    }
  }
  return () => { alive = false; offs.forEach(f => f()); };
}
