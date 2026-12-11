import { $, $$, esc, html } from '../ui.js';
import { allGames } from '../lib/chesscom.js';
import { store, getUser, setUser } from '../lib/store.js';
import { TAGS } from '../lib/explain.js';
import { lessonsFor } from '../lib/lessons.js';

const DRAWS = ['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient'];
function openingOf(g) {
  const slug = (g.eco || '').split('/').pop();
  if (!slug) return 'Unknown';
  const words = slug.split('-');
  const stop = words.findIndex(w => /^(Defense|Opening|Game|Gambit|Attack|System|Variation)$/.test(w));
  return (stop >= 0 ? words.slice(0, stop + 1) : words.slice(0, 3)).join(' ').replace(/\.\.\..*/, '');
}

export default function games(app) {
  let tc = store.get('gamesTc', 'rapid+blitz');
  let months = store.get('gamesMonths', 6);
  html(app, `<h1>My games</h1>
    <div class="row"><input type="text" id="u" value="${esc(getUser())}" placeholder="chess.com username" style="width:180px"/>
      <select id="tc"><option value="rapid+blitz">Rapid + blitz</option><option value="rapid">Rapid</option><option value="blitz">Blitz</option><option value="bullet">Bullet</option><option value="all">All</option></select>
      <select id="m"><option value="3">Last 3 months</option><option value="6">Last 6 months</option><option value="12">Last 12 months</option></select>
      <button class="primary" id="go">Load</button><span id="st" class="muted small"></span></div>
    <div id="out"></div><div id="an"></div>`);
  $('#tc', app).value = tc; $('#m', app).value = months;
  $('#go', app).addEventListener('click', load);
  $('#tc', app).addEventListener('change', e => { tc = e.target.value; store.set('gamesTc', tc); load(); });
  $('#m', app).addEventListener('change', e => { months = +e.target.value; store.set('gamesMonths', months); load(); });
  analysedLog();
  if (getUser()) load();

  async function load() {
    const user = $('#u', app).value.trim(); if (!user) return;
    setUser(user);
    const out = $('#out', app); out.innerHTML = '';
    try {
      const all = await allGames(user, months, m => ($('#st', app).textContent = `Loading ${m}…`));
      $('#st', app).textContent = '';
      const lu = user.toLowerCase();
      const gs = all.filter(g => tc === 'all' || tc.split('+').includes(g.time_class)).map(g => {
        const w = g.white.username.toLowerCase() === lu; const me = w ? g.white : g.black;
        const res = me.result === 'win' ? 1 : DRAWS.includes(me.result) ? 0.5 : 0;
        const them = w ? g.black : g.white;
        const how = res === 1 ? them.result : me.result;
        return { g, color: w ? 'White' : 'Black', res, rating: me.rating, opp: them.rating, how, opening: openingOf(g), t: g.end_time, tc: g.time_class };
      });
      if (!gs.length) { out.innerHTML = '<div class="card" style="margin-top:1rem">No games in this period.</div>'; return; }
      const score = a => Math.round((a.reduce((x, y) => x + y.res, 0) / a.length) * 100);
      const W = a => a.filter(x => x.res === 1).length, D = a => a.filter(x => x.res === 0.5).length, L = a => a.filter(x => x.res === 0).length;
      const bar = a => `<div class="barcell"><div class="w" style="flex:${W(a)}"></div><div class="d" style="flex:${D(a)}"></div><div class="l" style="flex:${L(a)}"></div></div>`;
      // openings
      const byOp = {};
      for (const x of gs) { const k = x.color + '|' + x.opening; (byOp[k] = byOp[k] || []).push(x); }
      const opRows = Object.entries(byOp).filter(([, a]) => a.length >= 3).sort((a, b) => b[1].length - a[1].length).slice(0, 16);
      // how games end
      const losses = gs.filter(x => x.res === 0); const wins = gs.filter(x => x.res === 1);
      const cnt = (a, k) => a.filter(x => x.how === k).length;
      const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);
      // rating chart
      const series = {};
      for (const x of [...gs].sort((a, b) => a.t - b.t)) (series[x.tc] = series[x.tc] || []).push([x.t, x.rating]);
      const ts = gs.map(x => x.t), t0 = Math.min(...ts), t1 = Math.max(...ts);
      const rs = gs.map(x => x.rating), r0 = Math.min(...rs, 2000) - 30, r1 = Math.max(...rs, 2000) + 30;
      const X = t => ((t - t0) / Math.max(1, t1 - t0)) * 1000, Y = r => 220 - ((r - r0) / (r1 - r0)) * 220;
      const colors = { rapid: '#81b64c', blitz: '#5c8bb0', bullet: '#e58f2a', daily: '#a88865' };
      const chart = `<svg viewBox="0 0 1000 230" style="width:100%;height:230px;background:var(--panel2);border-radius:8px">
        <line x1="0" x2="1000" y1="${Y(2000)}" y2="${Y(2000)}" stroke="#f7c045" stroke-dasharray="6" /><text x="6" y="${Y(2000) - 5}" fill="#f7c045" font-size="13">2000</text>
        ${Object.entries(series).map(([k, pts]) => `<polyline fill="none" stroke="${colors[k] || '#ccc'}" stroke-width="2" points="${pts.map(([t, r]) => `${X(t)},${Y(r)}`).join(' ')}"/>`).join('')}</svg>
        <div class="row small">${Object.keys(series).map(k => `<span style="color:${colors[k]}">● ${k} (now ${series[k][series[k].length - 1][1]})</span>`).join('')}</div>`;
      out.innerHTML = `
        <div class="card" style="margin-top:1rem"><h2 style="margin-top:0">${gs.length} games · score ${score(gs)}% (${W(gs)}W ${D(gs)}D ${L(gs)}L)</h2>${chart}</div>
        <div class="grid" style="margin-top:1rem;grid-template-columns:repeat(auto-fill,minmax(340px,1fr))">
          <div class="card"><h3 style="margin-top:0">By colour</h3><table class="t"><tr><th></th><th>Games</th><th>Score</th><th></th></tr>
            ${['White', 'Black'].map(c => { const a = gs.filter(x => x.color === c); return a.length ? `<tr><td>${c}</td><td>${a.length}</td><td>${score(a)}%</td><td>${bar(a)}</td></tr>` : ''; }).join('')}</table>
            <h3>How your games end</h3><table class="t">
            <tr><td>Losses on time</td><td>${pct(cnt(losses, 'timeout'), losses.length)}% of losses</td></tr>
            <tr><td>Losses by checkmate</td><td>${pct(cnt(losses, 'checkmated'), losses.length)}% of losses</td></tr>
            <tr><td>Losses by resigning</td><td>${pct(cnt(losses, 'resigned'), losses.length)}% of losses</td></tr>
            <tr><td>Wins on time</td><td>${pct(cnt(wins, 'timeout'), wins.length)}% of wins</td></tr></table>
            <p class="small muted">${pct(cnt(losses, 'timeout'), losses.length) >= 25 ? 'A lot of losses on time: practise time management (Lessons → How to think).' : ''}</p></div>
          <div class="card"><h3 style="margin-top:0">Your openings (3+ games)</h3><table class="t"><tr><th>Opening</th><th>As</th><th>Games</th><th>Score</th><th></th></tr>
            ${opRows.map(([k, a]) => { const [c, op] = k.split('|'); return `<tr><td>${esc(op)}</td><td>${c === 'White' ? '⚪' : '⚫'}</td><td>${a.length}</td><td style="color:${score(a) >= 55 ? 'var(--accent)' : score(a) < 45 ? '#ee6b55' : 'inherit'}">${score(a)}%</td><td>${bar(a)}</td></tr>`; }).join('')}</table>
            <p class="small muted">Red rows are where an opening study pays off. <a href="#/openings">Go to Openings →</a></p></div>
        </div>`;
    } catch (e) { $('#st', app).textContent = ''; out.innerHTML = `<div class="feedback bad" style="margin-top:1rem">${esc(e.message)}</div>`; }
  }

  function analysedLog() {
    const an = Object.entries(store.get('analysed', {})).filter(([, x]) => x.acc !== undefined).sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
    if (!an.length) { $('#an', app).innerHTML = `<div class="card" style="margin-top:1rem"><h2 style="margin-top:0">Your recurring mistakes</h2><p class="muted">Analyse a few games on the Analyse page. Every analysis adds to this list, so after 5-10 games you'll see what costs you the most.</p></div>`; return; }
    const tags = {}, reasons = {};
    for (const [, x] of an) { for (const [t, n] of Object.entries(x.tags || {})) tags[t] = (tags[t] || 0) + n; for (const r of x.reasons || []) reasons[r] = (reasons[r] || 0) + 1; }
    const top = Object.entries(tags).sort((a, b) => b[1] - a[1]);
    const avg = Math.round(an.reduce((s, [, x]) => s + x.acc, 0) / an.length);
    $('#an', app).innerHTML = `<div class="card" style="margin-top:1rem"><h2 style="margin-top:0">Your recurring mistakes <span class="muted small">(${an.length} analysed games, average accuracy ${avg}%)</span></h2>
      ${top.length ? `<table class="t"><tr><th>Problem</th><th>Weight</th><th>What to do</th></tr>${top.slice(0, 6).map(([t, n]) => `<tr><td><span class="tag">${esc(TAGS[t]?.label || t)}</span></td><td>${n % 1 ? n.toFixed(1) : n}</td><td class="small">${lessonsFor([t]).map(l => `<a href="${l.href}">${esc(l.label)}</a>`).join(' · ')}</td></tr>`).join('')}</table>` : ''}
      ${Object.keys(reasons).length ? `<p style="margin-top:1rem"><b>Your own verdicts:</b> ${Object.entries(reasons).sort((a, b) => b[1] - a[1]).map(([r, n]) => `<span class="tag">${esc(r)} × ${n}</span>`).join('')}</p>` : ''}
      <h3>Analysed games</h3><table class="t"><tr><th>Date</th><th>Vs</th><th>Result</th><th>Accuracy</th><th>Blunders / mistakes</th><th></th></tr>
      ${an.slice(0, 30).map(([id, x]) => `<tr><td>${esc(x.date || '')}</td><td>${x.color === 'w' ? '⚪' : '⚫'} ${esc(x.opp || '')}</td><td>${esc(x.result || '')}</td><td>${x.acc}%</td><td>${x.counts?.blunder ?? 0} / ${x.counts?.mistake ?? 0}</td><td><a href="#/analyse/${esc(id)}">open</a></td></tr>`).join('')}</table></div>`;
  }
}
