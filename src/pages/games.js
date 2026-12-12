// Games: your chess.com games in a chess.com-style list. Click a game to analyse it.
import { $, $$, esc, html, icon, tcIcon, seg, bindSegs, empty, fmtDate, toast } from '../ui.js';
import { archives, monthGames, gameRow, parseGameUrl } from '../lib/chesscom.js';
import { reviewing } from '../lib/autoreview.js';
import { store } from '../lib/store.js';
import { username } from '../lib/profile.js';

export const rememberGame = r => { try { sessionStorage.setItem('g:' + r.id, JSON.stringify({ pgn: r.pgn, url: r.url, tc: r.tc, end: r.end })); } catch {} };

const HOW = { checkmated: 'Checkmate', resigned: 'Resigned', timeout: 'On time', abandoned: 'Abandoned', agreed: 'Agreed', repetition: 'Repetition', stalemate: 'Stalemate', insufficient: 'No material', timevsinsufficient: 'Time, no material', '50move': '50 moves' };
const shortOpening = o => (o || '').replace(/-/g, ' ').replace(/\s+\d.*$/, '').replace(/ (Variation|Defense|Opening|Game|Attack)$/, m => m) || '';

export default function games(app) {
  const user = username();
  let tc = store.get('gl:tc', 'all'), res = 'all', favOnly = false;
  let rows = [], arcs = [], nextArc = -1, loadingMore = false, alive = true, listReady = false;
  html(app, `<div class="ph"><div><h1>Games</h1><p class="sub">Your chess.com games. Click a game to get the full analysis with explanations.</p></div>
      <div class="actions"><button class="btn" id="bylink">${icon('search', 'sm')}Analyse a link</button></div></div>
    <div class="card hidden" id="linkbox" style="margin-bottom:var(--s4)"><form class="row nw" id="linkform"><div class="input-wrap grow">${icon('search', 'sm')}<input class="input" id="link" placeholder="Paste a chess.com game link" autocomplete="off"/></div><button class="btn pri" type="submit">Analyse</button></form><div id="linkerr" class="small bad" style="margin-top:var(--s2)"></div></div>
    <div id="body"></div>`);
  $('#bylink', app).onclick = () => { $('#linkbox', app).classList.toggle('hidden'); $('#link', app).focus(); };
  $('#linkform', app).onsubmit = e => {
    e.preventDefault();
    const p = parseGameUrl($('#link', app).value.trim());
    if (!p) { $('#linkerr', app).textContent = 'That is not a chess.com game link. It looks like chess.com/game/live/123456789.'; return; }
    location.hash = `#/game/${p.id}`;
  };
  const body = $('#body', app);
  if (!user) {
    html(body, `<div class="card">${empty('profile', 'Connect your chess.com account', 'Add your chess.com username in your profile. Your games, ratings and stats then show up everywhere.', '<a class="btn pri" href="#/profile">Go to profile</a>')}</div>`);
    return;
  }
  html(body, `<div class="row between" style="margin-bottom:var(--s3)">
      <div class="row">${seg('tc', [{ value: 'all', label: 'All' }, { value: 'rapid', label: 'Rapid', icon: 'rapid' }, { value: 'blitz', label: 'Blitz', icon: 'blitz' }, { value: 'bullet', label: 'Bullet', icon: 'bullet' }, { value: 'daily', label: 'Daily', icon: 'daily' }], tc)}
      ${seg('res', [{ value: 'all', label: 'All results' }, { value: 'w', label: 'Won' }, { value: 'l', label: 'Lost' }, { value: 'd', label: 'Drawn' }], res)}
      <button class="chip" id="fav">${icon('star', 'sm')}Favourites</button></div>
      <span class="small muted" id="count"></span></div>
    <div class="card flush" id="list"></div>
    <div class="center" style="margin-top:var(--s4)" id="more"></div>`);
  bindSegs(body, (k, v) => { if (k === 'tc') { tc = v; store.set('gl:tc', v); } else res = v; render(); });
  $('#fav', body).onclick = e => { favOnly = !favOnly; e.currentTarget.classList.toggle('on', favOnly); render(); };
  skeleton();
  start();

  function skeleton() {
    $('#list', body).innerHTML = `<div class="loading" style="border-bottom:1px solid var(--line)"><div class="spinner"></div><span id="ltxt">Fetching your games from chess.com</span></div>` +
      Array.from({ length: 7 }, () => `<div class="row nw" style="padding:14px 12px;border-bottom:1px solid var(--line);gap:16px"><div class="skel" style="width:20px;height:20px"></div><div class="stack sm grow"><div class="skel" style="width:40%;height:12px"></div><div class="skel" style="width:32%;height:12px"></div></div><div class="skel" style="width:56px;height:22px;border-radius:99px"></div><div class="skel hide-sm" style="width:60px;height:12px"></div></div>`).join('');
  }
  async function start() {
    try {
      arcs = await archives(user);
      if (!alive) return;
      if (!arcs.length) { $('#list', body).innerHTML = empty('games', 'No games yet', `chess.com has no games for ${esc(user)}.`); return; }
      nextArc = arcs.length - 1;
      await loadMonth(); if (rows.length < 20 && nextArc >= 0) await loadMonth();
      listReady = true;
      render();
    } catch (e) {
      $('#list', body).innerHTML = `<div class="fb bad" style="margin:var(--s3)">${icon('info', 'sm')}<span>${esc(e.message)} <a href="#/profile">Check your username</a>.</span></div>`;
    }
  }
  async function loadMonth() {
    if (nextArc < 0) return;
    const a = arcs[nextArc--];
    const t = $('#ltxt', body); if (t) t.textContent = `Fetching ${fmtDate(a.split('/').slice(-2).join('-') + '-01', { month: 'long', year: 'numeric' })} from chess.com`;
    const gs = (await monthGames(a)).filter(g => g.rules === 'chess').map(g => gameRow(g, user)).reverse();
    rows.push(...gs);
  }
  function render() {
    const favs = store.get('favs', {}), an = store.get('analysed', {});
    const list = rows.filter(r => (tc === 'all' || r.tc === tc) && (res === 'all' || r.res === res) && (!favOnly || favs[r.id]));
    $('#count', body).textContent = `${list.length} games${nextArc >= 0 ? ' loaded' : ''}`;
    if (!list.length) $('#list', body).innerHTML = empty('games', 'No games match', favOnly ? 'Star a game to keep it in Favourites.' : 'Try another filter or load older games.');
    else $('#list', body).innerHTML = `<table class="glist"><colgroup><col style="width:40px"/><col style="width:28%"/><col style="width:112px"/><col style="width:96px"/><col class="hide-sm"/><col class="hide-sm" style="width:58px"/><col class="hide-sm" style="width:84px"/><col style="width:44px"/></colgroup><thead><tr><th></th><th>Players</th><th>Result</th><th>Accuracy</th><th class="hide-sm">Opening</th><th class="hide-sm r">Moves</th><th class="hide-sm r">Date</th><th></th></tr></thead><tbody>${list.map(r => rowHtml(r, favs, an)).join('')}</tbody></table>`;
    $$('tbody tr', body).forEach(tr => tr.addEventListener('click', e => {
      const r = rows.find(x => x.id === tr.dataset.id);
      if (e.target.closest('.star')) { e.stopPropagation(); store.update('favs', {}, f => { if (f[r.id]) delete f[r.id]; else f[r.id] = Date.now(); return f; }); render(); return; }
      rememberGame(r); location.hash = `#/game/${r.id}`;
    }));
    $('#more', body).innerHTML = nextArc >= 0 ? `<button class="btn" id="older">Load older games</button>` : rows.length ? '<span class="small faint">That is all your games.</span>' : '';
    const older = $('#older', body);
    if (older) older.onclick = async () => {
      if (loadingMore) return; loadingMore = true; older.innerHTML = '<div class="spinner"></div>Loading';
      try { await loadMonth(); } catch (e) { toast(e.message); }
      loadingMore = false; render();
    };
  }
  function rowHtml(r, favs, an) {
    const a = an[r.id];
    const accW = a?.accW ?? r.accW, accB = a?.accB ?? r.accB;
    const me = r.meW ? accW : accB, op = r.meW ? accB : accW;
    const pl = (p, white, isMe) => `<div><i style="background:${white ? '#e8ebef' : '#2b2f35'};border:1px solid var(--line2)"></i>${isMe ? `<b>${esc(p.name)}</b>` : esc(p.name)} <em>(${p.rating})</em></div>`;
    const resLabel = { w: 'Won', l: 'Lost', d: 'Draw' }[r.res];
    return `<tr data-id="${r.id}"><td class="tc" title="${esc(r.tc)}">${tcIcon(r.tc)}</td>
      <td><div class="pl">${pl(r.white, true, r.meW)}${pl(r.black, false, !r.meW)}</div></td>
      <td><span class="res ${r.res}">${resLabel}</span>${HOW[r.how] ? `<div class="xs muted" style="margin-top:3px">${HOW[r.how]}</div>` : ''}</td>
      <td>${reviewing.id === r.id ? '<span class="row nw xs muted" style="gap:6px"><span class="spinner sm"></span>Reviewing</span>' : me != null ? `${store.get('newReviews', []).includes(r.id) ? '<span class="tag acc-new">New</span>' : ''}<div class="acc"><div class="me">${(+me).toFixed(1)}</div><div class="op">${op != null ? (+op).toFixed(1) : ''}</div></div>` : `<span class="btn sm">Review</span>`}</td>
      <td class="hide-sm small muted ell" title="${esc(r.opening || '')}">${esc(shortOpening(r.opening))}</td>
      <td class="hide-sm mono muted r">${r.moves}</td>
      <td class="hide-sm muted nowrap r">${fmtDate(r.end, { day: 'numeric', month: 'short', ...(new Date(r.end).getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) })}</td>
      <td class="r"><button class="star ${favs[r.id] ? 'on' : ''}" title="Favourite">${icon('star', 'sm')}</button></td></tr>`;
  }
  const onAuto = () => { if (alive && listReady) render(); };
  const onNew = e => {
    if (!alive || !listReady) return;
    const add = e.detail.filter(g => g.rules === 'chess' && g.url && !rows.some(r => r.id === g.url.split('/').pop())).map(g => gameRow(g, user)).sort((a, b) => b.end - a.end);
    if (!add.length) return;
    rows.unshift(...add); render();
    toast(add.length === 1 ? 'New game added from chess.com.' : `${add.length} new games added from chess.com.`);
  };
  window.addEventListener('autoreview', onAuto);
  window.addEventListener('newgames', onNew);
  return () => { alive = false; window.removeEventListener('autoreview', onAuto); window.removeEventListener('newgames', onNew); };
}
