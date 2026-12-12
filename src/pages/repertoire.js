// Your repertoire, built from your own games: a move tree of the first 12 plies with games and score per move,
// the spots where you score badly, a board of the selected position and links to analyse it or learn the opening.
import { Chess } from 'chess.js';
import { $, $$, esc, html, icon, tcIcon, seg, bindSegs, dropdown, bindDropdowns, empty, fmtDate, plural } from '../ui.js';
import { archives, monthGames, gameRow } from '../lib/chesscom.js';
import { store } from '../lib/store.js';
import { profile } from '../lib/profile.js';
import { OPENINGS } from '../lib/lessons.js';
import { openingName } from '../lib/openings-db.js';
import { miniBoard } from '../lib/optree.js';
import { checkBadges } from '../lib/badges.js';
import './insights.css';

const PLIES = 12;
const START = new Chess().fen();
const DAYS = [{ value: '30', label: 'Last 30 days' }, { value: '90', label: 'Last 3 months' }, { value: '180', label: 'Last 6 months' }, { value: '365', label: 'Last year' }];
const TCS = ['rapid', 'blitz', 'bullet', 'daily'];
const cap = s => s[0].toUpperCase() + s.slice(1);
// Same as the Games page: lets the review open the game without searching the archive again.
const rememberGame = r => { try { sessionStorage.setItem('g:' + r.id, JSON.stringify({ pgn: r.pgn, url: r.url, tc: r.tc, end: r.end })); } catch {} };

// SAN moves from a PGN, without headers, comments, clocks and move numbers.
export function pgnSans(pgn, max = PLIES) {
  const body = (pgn || '').replace(/^\s*\[[^\]\n]*\]\s*$/gm, '').replace(/\{[^}]*\}/g, ' ').replace(/\([^)]*\)/g, ' ').replace(/\$\d+/g, ' ');
  const out = [];
  for (const t of body.split(/\s+/)) {
    if (!t || /^\d+\.+$/.test(t) || /^(1-0|0-1|1\/2-1\/2|\*)$/.test(t)) continue;
    const m = t.replace(/^\d+\.+/, ''); if (m) out.push(m);
    if (out.length >= max) break;
  }
  return out;
}
const blank = (san, path) => ({ san, path, n: 0, w: 0, d: 0, l: 0, kids: new Map(), games: [], names: {} });
export const scoreOf = x => (x.n ? (x.w + x.d / 2) / x.n : 0);
// Tree of your games with one colour. rows: gameRow() objects.
export function buildTree(rows, side, plies = PLIES) {
  const root = blank(null, []);
  const add = (node, r) => { node.n++; node[r.res]++; node.games.push(r); if (r.opening) node.names[r.opening] = (node.names[r.opening] || 0) + 1; };
  for (const r of rows) {
    if (r.meW !== (side === 'white') || /\[SetUp "1"\]/.test(r.pgn || '')) continue;
    let node = root; add(node, r);
    for (const s of pgnSans(r.pgn, plies)) {
      let k = node.kids.get(s);
      if (!k) { k = blank(s, [...node.path, s]); k.parent = node; node.kids.set(s, k); }
      node = k; add(node, r);
    }
  }
  return root;
}
// The moves where your score drops most, weighted by how often you reach them.
export function problemSpots(root, minGames = 4, max = 5) {
  const out = [];
  (function walk(n) {
    for (const k of n.kids.values()) {
      const s = scoreOf(k), drop = scoreOf(n) - s;
      if (k.n >= minGames && s < 0.45 && drop > 0.02) out.push({ node: k, score: s, weight: k.n * (0.5 - s + drop) });
      walk(k);
    }
  })(root);
  return out.sort((a, b) => b.weight - a.weight).slice(0, max);
}
// Match an opening name (chess.com or lichess style) to a curated opening for this side, or null.
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
export function matchOpening(name, side) {
  const n = norm(name); if (!n) return null;
  let best = null, len = 0;
  for (const o of OPENINGS) {
    if (side && o.side !== side) continue;
    for (const c of [...(o.explorer || []), o.name].map(norm)) {
      if (c.length >= 5 && (n.startsWith(c) || (c.startsWith(n) && n.length >= 8) || (c.length >= 10 && n.includes(' ' + c))) && c.length > len) { best = o; len = c.length; }
    }
  }
  return best;
}
const fenOf = path => { const c = new Chess(); for (const s of path) { try { c.move(s); } catch { break; } } return c.fen(); };
const moveLabel = (path, i) => `${Math.floor(i / 2) + 1}.${i % 2 ? '..' : ''} ${path[i]}`;

export default function repertoire(app, _args, q = new URLSearchParams()) {
  const p = profile();
  let side = (q.get('side') || store.get('rep:side', 'white')) === 'black' ? 'black' : 'white', tc = q.get('tc') || store.get('rep:tc', 'all'), days = q.get('days') || store.get('rep:days', '90');
  let rows = [], tree = null, cur = null, alive = true, seq = 0;
  html(app, `<div class="ph"><div><h1>Your repertoire</h1><p class="sub">The openings you actually play, built from your own chess.com games. Find the moves where you score badly, then fix them.</p></div>
    <div class="actions">${seg('side', [{ value: 'white', label: 'As White' }, { value: 'black', label: 'As Black' }], side)}${seg('tc', [{ value: 'all', label: 'All' }, ...TCS.map(t => ({ value: t, label: cap(t), icon: t }))], tc, 'seg-scroll')}${dropdown('days', DAYS, days, { right: true })}</div></div><div id="body"></div>`);
  bindSegs(app, (k, v) => { if (k === 'side') { side = v; store.set('rep:side', v); } else { tc = v; store.set('rep:tc', v); } build(); });
  bindDropdowns(app, (k, v) => { days = v; store.set('rep:days', v); load(); });
  const body = $('#body', app);
  if (!p.username) { html(body, `<div class="card">${empty('openings', 'Connect your chess.com account', 'Your repertoire is built from your chess.com games. Add your username in your profile.', '<a class="btn pri" href="#/profile">Go to profile</a>')}</div>`); return; }
  load();

  async function load() {
    const my = ++seq;
    html(body, `<div class="card"><div class="loading"><div class="spinner"></div><span id="lt">Loading your games from chess.com</span></div></div>`);
    try {
      const since = Date.now() - (+days) * 864e5; const out = [];
      const arcs = await archives(p.username);
      for (let i = arcs.length - 1; i >= 0; i--) {
        const [y, m] = arcs[i].split('/').slice(-2).map(Number);
        if (new Date(y, m, 1).getTime() < since) break;
        const lt = $('#lt', body); if (lt) lt.textContent = `Loading ${fmtDate(new Date(y, m - 1, 1), { month: 'long', year: 'numeric' })}`;
        out.push(...(await monthGames(arcs[i])).filter(g => g.rules === 'chess').map(g => gameRow(g, p.username)).filter(r => r.end >= since));
      }
      if (!alive || my !== seq) return;
      rows = out;
      const bw = rows.filter(r => r.res === 'w' && r.oppRating).sort((a, b) => b.oppRating - a.oppRating)[0];
      if (bw && bw.oppRating > (store.get('bestWin', {}).rating || 0)) { store.set('bestWin', { rating: bw.oppRating, id: bw.id, at: bw.end }); checkBadges(); }
      build();
    } catch (e) { if (my === seq) html(body, `<div class="fb bad">${icon('info', 'sm')}${esc(e.message)}</div>`); }
  }

  function build() {
    if (!rows.length && seq) { /* still loading or no games */ }
    tree = buildTree(rows.filter(r => tc === 'all' || r.tc === tc), side);
    const want = (q.get('path') || '').split(',').filter(Boolean);
    cur = tree; for (const s of want) { const k = cur.kids.get(s); if (!k) break; cur = k; }
    q.delete('path');
    render();
  }

  function go(node) { cur = node; render(); }

  function render() {
    if (!tree.n) {
      html(body, `<div class="card">${empty('openings', `No games as ${cap(side)} here`, `No ${tc === 'all' ? '' : tc + ' '}games as ${side} in this period. Pick a longer period or another time control.`)}</div>`);
      return;
    }
    const spots = problemSpots(tree);
    const myTurn = (cur.path.length % 2 === 0) === (side === 'white');
    const kids = [...cur.kids.values()].sort((a, b) => b.n - a.n);
    const shown = kids.filter(k => k.n >= 2 || kids.length <= 8).slice(0, 12);
    const rest = kids.length - shown.length;
    const pct = x => Math.round(scoreOf(x) * 100);
    const crumbs = `<button class="rp-crumb ${cur === tree ? 'on' : ''}" data-depth="0">Start</button>${cur.path.map((s, i) => `<span class="faint">${icon('chevRight', 'sm')}</span><button class="rp-crumb ${i === cur.path.length - 1 ? 'on' : ''}" data-depth="${i + 1}">${esc(moveLabel(cur.path, i))}</button>`).join('')}`;
    const rowsHtml = shown.map(k => {
      const s = pct(k), bad = k.n >= 3 && s < 40, good = k.n >= 3 && s >= 60;
      return `<tr class="rp-row ${bad ? 'bad-row' : ''}" data-san="${esc(k.san)}"><td><b>${esc(moveLabel(k.path, k.path.length - 1))}</b>${bad ? ' <span class="tag bad">You score badly</span>' : ''}</td>
        <td class="r mono">${k.n}</td><td class="hide-xs" style="width:34%"><div class="bar3"><div class="w" style="flex:${k.w}"></div><div class="d" style="flex:${k.d}"></div><div class="l" style="flex:${k.l}"></div></div></td>
        <td class="r mono ${good ? 'good' : bad ? 'bad' : ''}">${s}%</td><td class="r">${icon('chevRight', 'sm')}</td></tr>`;
    }).join('');
    html(body, `<div class="rp">
      <div class="rp-main stack">
        ${spots.length ? `<div class="card"><div class="card-h"><h3>Where you score badly</h3><span class="xs muted">Most games first</span></div>
          <div class="stack sm">${spots.map((x, i) => `<button class="rp-spot" data-spot="${i}"><span class="mono small">${esc(x.node.path.map((s, j) => (j % 2 ? '' : `${j / 2 + 1}.`) + s).join(' '))}</span><span class="grow"></span><span class="xs muted nw">${plural(x.node.n, 'game')}</span><b class="bad mono">${pct(x.node)}%</b></button>`).join('')}</div></div>` : ''}
        <div class="card">
          <div class="rp-crumbs">${crumbs}</div>
          <div class="card-h" style="margin-top:var(--s3)"><h3>${cur.kids.size ? (myTurn ? 'Your moves here' : 'Their replies') : 'End of the tree'}</h3><span class="xs muted">${cur.path.length >= PLIES ? `The tree stops after move ${PLIES / 2}` : 'Score is yours: win 1, draw half'}</span></div>
          ${cur.kids.size ? `<table class="tbl rp-tbl"><thead><tr><th>Move</th><th class="r">Games</th><th class="hide-xs"></th><th class="r">Score</th><th></th></tr></thead><tbody>${rowsHtml}</tbody></table>${rest > 0 ? `<p class="xs muted" style="margin-top:var(--s2)">${plural(rest, 'more move')} played once.</p>` : ''}` : `<p class="small muted">${cur.path.length >= PLIES ? 'Open the position on the board to look deeper.' : 'No game went further from here.'}</p>`}
          ${cur !== tree ? `<div class="row" style="margin-top:var(--s3)"><button class="btn sm" id="back">${icon('chevLeft', 'sm')}Back</button></div>` : ''}
        </div>
      </div>
      <div class="rp-side"><div class="card stack" id="node"></div></div>
    </div>`);
    $$('.rp-row', body).forEach(r => r.addEventListener('click', () => go(cur.kids.get(r.dataset.san))));
    $$('[data-depth]', body).forEach(b => b.addEventListener('click', () => { let n = cur; while (n.path.length > +b.dataset.depth) n = n.parent; go(n); }));
    $$('[data-spot]', body).forEach(b => b.addEventListener('click', () => go(spots[+b.dataset.spot].node)));
    $('#back', body)?.addEventListener('click', () => go(cur.parent));
    nodePanel();
    history.replaceState(null, '', `#/repertoire?side=${side}&tc=${tc}&days=${days}${cur.path.length ? '&path=' + encodeURIComponent(cur.path.join(',')) : ''}`);
  }

  async function nodePanel() {
    const el = $('#node', body); const node = cur;
    const fen = fenOf(node.path);
    const s = Math.round(scoreOf(node) * 100);
    const topName = Object.entries(node.names).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
    const title = `Your repertoire: ${node.path.length ? node.path.map((x, j) => (j % 2 ? '' : `${j / 2 + 1}.`) + x).join(' ') : 'start'}`;
    const recent = node.games.slice().sort((a, b) => b.end - a.end).slice(0, 5);
    const draw = (name, op) => {
      if (cur !== node) return;
      el.innerHTML = `<div class="rp-board">${miniBoard(fen, side)}</div>
        <div><b>${esc(name || (node.path.length ? 'Unnamed line' : 'Starting position'))}</b><p class="xs muted">${node.path.length ? esc(node.path.map((x, j) => (j % 2 ? '' : `${j / 2 + 1}.`) + x).join(' ')) : 'All your games as ' + side}</p></div>
        <div class="row nw rp-stats"><div><span class="xs muted">Games</span><b>${node.n}</b></div><div><span class="xs muted">Score</span><b class="${s >= 55 ? 'good' : s < 45 ? 'bad' : ''}">${s}%</b></div><div class="grow"><span class="xs muted">${node.w} won · ${node.d} drawn · ${node.l} lost</span><div class="bar3"><div class="w" style="flex:${node.w}"></div><div class="d" style="flex:${node.d}"></div><div class="l" style="flex:${node.l}"></div></div></div></div>
        <div class="stack sm">
          <a class="btn sm" href="#/board?fen=${encodeURIComponent(fen)}&title=${encodeURIComponent(title)}">${icon('analyse', 'sm')}Analyse this position</a>
          <a class="btn sm" href="#/board?fen=${encodeURIComponent(fen)}&play=${side === 'white' ? 'w' : 'b'}&title=${encodeURIComponent(title)}">${icon('play', 'sm')}Play it out against Stockfish</a>
          ${op ? `<a class="btn sm pri" href="#/opening/${encodeURIComponent(op.id)}">${icon('openings', 'sm')}Learn the ${esc(op.name)}</a>` : ''}
        </div>
        ${recent.length ? `<div><div class="xs muted" style="margin-bottom:4px">Your latest games here</div>${recent.map(r => `<a class="rp-game" href="#/game/${esc(r.id)}" data-g="${esc(r.id)}"><span class="res-dot ${r.res}"></span><span class="grow nw">${esc(r.meW ? r.black.name : r.white.name)} <span class="muted">${esc(r.oppRating)}</span></span>${tcIcon(r.tc)}<span class="xs muted nw">${fmtDate(r.end)}</span></a>`).join('')}</div>` : ''}`;
      $$('[data-g]', el).forEach(a => a.addEventListener('click', () => { const r = recent.find(x => x.id === a.dataset.g); if (r) rememberGame(r); }));
    };
    draw(topName, matchOpening(topName, side));
    try { const nm = node.path.length ? await openingName(fen) : null; if (nm) draw(nm, matchOpening(nm, side) || matchOpening(topName, side)); } catch {}
  }
  return () => { alive = false; };
}
