// Opponent scout: any chess.com player's last 3 months. Openings, how they win and lose, game length,
// time of day, and three plain tips for playing against them.
import { $, $$, esc, html, icon, tcIcon, seg, bindSegs, empty, plural } from '../ui.js';
import { archives, monthGames, gameRow, player, playerStats } from '../lib/chesscom.js';
import { store } from '../lib/store.js';
import { username } from '../lib/profile.js';
import { pgnSans, matchOpening } from './repertoire.js';
import { checkBadges } from '../lib/badges.js';
import './insights.css';

const TCS = ['rapid', 'blitz', 'bullet', 'daily'];
const cap = s => s[0].toUpperCase() + s.slice(1);
const W = a => a.filter(x => x.res === 'w').length, D = a => a.filter(x => x.res === 'd').length;
const score = a => (a.length ? Math.round(((W(a) + D(a) / 2) / a.length) * 100) : null);
const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);
// Opening family from a chess.com name: "Italian Game Two Knights Defense" -> "Italian Game".
const KEY = /^(Game|Defense|Opening|Attack|Gambit|System|Variation|Countergambit)$/;
const GENERIC = ['Queens Pawn Opening', 'Kings Pawn Opening', 'Indian Defense', 'Kings Pawn Game', 'Queens Pawn Game'];
export function family(o) {
  const w = (o || 'Unknown').split(' ');
  let k = w.findIndex((x, i) => i < 5 && KEY.test(x));
  if (k < 0) return w.slice(0, 3).join(' ');
  if (GENERIC.includes(w.slice(0, k + 1).join(' '))) { const k2 = w.findIndex((x, i) => i > k && i <= k + 4 && KEY.test(x)); if (k2 > 0) k = k2; }
  return w.slice(0, k + 1).join(' ');
}
const SLOTS = [['Night', 0, 6], ['Morning', 6, 12], ['Afternoon', 12, 18], ['Evening', 18, 24]];

// Everything about one player's games (rows from gameRow(g, theirName)).
export function scoutReport(rows, me = '') {
  const gs = rows.slice().sort((a, b) => a.end - b.end);
  const asW = gs.filter(r => r.meW), asB = gs.filter(r => !r.meW);
  const group = (arr, key) => { const m = {}; for (const r of arr) (m[key(r)] = m[key(r)] || []).push(r); return Object.entries(m).map(([k, a]) => ({ k, n: a.length, score: score(a), games: a })).sort((a, b) => b.n - a.n); };
  const first = (arr, i, pre) => group(arr.filter(r => { const s = pgnSans(r.pgn, i + 1); return s.length > i && (!pre || s[0] === pre); }), r => pgnSans(r.pgn, i + 1)[i]);
  const wins = gs.filter(r => r.res === 'w'), losses = gs.filter(r => r.res === 'l');
  const avgLen = a => (a.length ? Math.round(a.reduce((x, r) => x + (r.moves || 0), 0) / a.length) : null);
  const slots = SLOTS.map(([name, a, b]) => { const g = gs.filter(r => { const h = new Date(r.end).getHours(); return h >= a && h < b; }); return { name, n: g.length, score: score(g) }; });
  const ok = slots.filter(s => s.n >= 5).sort((a, b) => b.score - a.score);
  // Tilt: their next game within 2 hours after a loss.
  const after = []; for (let i = 1; i < gs.length; i++) if (gs[i - 1].res === 'l' && gs[i].end - gs[i - 1].end < 2 * 3600e3) after.push(gs[i]);
  const how = (arr, k) => arr.filter(r => r.how === k).length;
  const h2h = me ? gs.filter(r => (r.meW ? r.black.name : r.white.name).toLowerCase() === me.toLowerCase()) : [];
  return {
    n: gs.length, score: score(gs), scoreW: score(asW), scoreB: score(asB), nW: asW.length, nB: asB.length,
    opW: group(asW, r => family(r.opening)).slice(0, 5), opB: group(asB, r => family(r.opening)).slice(0, 5),
    firstW: first(asW, 0).slice(0, 4), vsE4: first(asB, 1, 'e4').slice(0, 3), vsD4: first(asB, 1, 'd4').slice(0, 3),
    wins: wins.length, losses: losses.length, draws: D(gs),
    winBy: { resigned: how(wins, 'resigned'), checkmated: how(wins, 'checkmated'), timeout: how(wins, 'timeout'), abandoned: how(wins, 'abandoned') },
    loseBy: { resigned: how(losses, 'resigned'), checkmated: how(losses, 'checkmated'), timeout: how(losses, 'timeout'), abandoned: how(losses, 'abandoned') },
    len: avgLen(gs), lenW: avgLen(wins), lenL: avgLen(losses),
    slots, bestSlot: ok[0] || null, worstSlot: ok.length > 1 ? ok.at(-1) : null,
    afterLoss: after.length >= 8 ? { n: after.length, score: score(after) } : null,
    h2h: h2h.length ? { n: h2h.length, w: h2h.filter(r => r.res === 'l').length, d: D(h2h), l: h2h.filter(r => r.res === 'w').length } : null,
  };
}

// Three short tips from the data, most useful first.
export function scoutTips(R) {
  const tips = [];
  if (R.n < 10) return [['Not much to go on', `Only ${plural(R.n, 'game')} in this period. Play solid, sound chess and watch their first moves.`]];
  const weak = [...R.opW.map(o => ({ ...o, c: 'White' })), ...R.opB.map(o => ({ ...o, c: 'Black' }))].filter(o => o.n >= 4 && o.score < 45 && o.k !== 'Unknown').sort((a, b) => a.score - b.score)[0];
  const strong = [...R.opW.map(o => ({ ...o, c: 'White' })), ...R.opB.map(o => ({ ...o, c: 'Black' }))].filter(o => o.n >= 4 && o.score >= 60 && o.k !== 'Unknown').sort((a, b) => b.n - a.n)[0];
  const fw = R.firstW[0];
  if (weak) tips.push(['Steer for their weak opening', `They score only ${weak.score}% with the ${weak.k} as ${weak.c} (${weak.n} games). If you can reach it, do.`]);
  else if (fw && R.nW) tips.push(['Prepare for their first move', `As White they open 1.${fw.k} in ${pct(fw.n, R.nW)}% of games. Have your answer ready.${strong ? ` Their best opening is the ${strong.k} as ${strong.c} (${strong.score}%), so avoid it if you can.` : ''}`]);
  const lt = pct(R.loseBy.timeout, R.losses), wt = pct(R.winBy.timeout, R.wins);
  if (lt >= 30) tips.push(['Use the clock', `${lt}% of their losses are on time. Keep the position rich, avoid trades that make it easy, and keep your own time.`]);
  else if (wt >= 30) tips.push(['Do not fall behind on the clock', `${wt}% of their wins come on time. Play quick, safe moves in simple positions and save time for the hard ones.`]);
  if (R.afterLoss && R.score != null && R.afterLoss.score <= R.score - 10) tips.push(['They tilt after a loss', `Right after a loss they score ${R.afterLoss.score}% instead of ${R.score}%. If you beat them, take the rematch.`]);
  if (R.lenW && R.lenL && R.lenL >= R.lenW + 8) tips.push(['Make it a long game', `They win in about ${R.lenW} moves but lose in about ${R.lenL}. Stay solid early and grind: they are weaker in long games.`]);
  else if (R.lenW && R.lenL && R.lenW >= R.lenL + 8) tips.push(['Be careful in the opening', `Their losses are short (about ${R.lenL} moves): they fall for early tactics. Their wins are long grinds, so do not drift into a slow endgame.`]);
  if (pct(R.loseBy.checkmated, R.losses) >= 30) tips.push(['Go for their king', `${pct(R.loseBy.checkmated, R.losses)}% of their losses are by checkmate. Attacking chances are worth a pawn.`]);
  if (R.scoreW != null && R.scoreB != null && Math.abs(R.scoreW - R.scoreB) >= 12) tips.push([`They are weaker as ${R.scoreW > R.scoreB ? 'Black' : 'White'}`, `They score ${R.scoreW}% as White and ${R.scoreB}% as Black. Expect a ${R.scoreW > R.scoreB ? 'harder game when they have White' : 'harder game when they have Black'}.`]);
  if (pct(R.loseBy.resigned, R.losses) >= 70) tips.push(['They resign when worse', `${pct(R.loseBy.resigned, R.losses)}% of their losses end with a resignation. Win material cleanly and they often stop.`]);
  if (tips.length < 3) tips.push(['Play your normal game', `They score ${R.score}% over ${plural(R.n, 'game')}. Play sound chess and do a blunder check every move.`]);
  return tips.slice(0, 3);
}

export default function scout(app, _args, q = new URLSearchParams()) {
  let tc = q.get('tc') || store.get('sc:tc', 'all'); let alive = true, seq = 0;
  const recent = () => store.get('scoutRecent', []);
  html(app, `<div class="ph"><div><h1>Scout an opponent</h1><p class="sub">Look up any chess.com player before you play them: their openings, how they win and lose, and how to play against them. Uses their last 3 months of games.</p></div></div>
    <div class="card sc-form"><form id="sf" class="row nw sc-in"><input class="input" id="su" placeholder="chess.com username" autocomplete="off" spellcheck="false" value="${esc(q.get('u') || '')}"/><button class="btn pri" type="submit">${icon('search', 'sm')}Scout</button></form>
      <div class="row between sc-opts">${seg('tc', [{ value: 'all', label: 'All' }, ...TCS.map(t => ({ value: t, label: cap(t), icon: t }))], tc, 'seg-scroll')}<div class="row" id="recent"></div></div></div>
    <div id="out"></div>`);
  const out = $('#out', app);
  bindSegs(app, (k, v) => { tc = v; store.set('sc:tc', v); const u = $('#su', app).value.trim(); if (u) run(u); });
  $('#sf', app).onsubmit = e => { e.preventDefault(); const u = $('#su', app).value.trim(); if (u) run(u); };
  drawRecent();
  if (q.get('u')) run(q.get('u'));
  else html(out, `<div class="card">${empty('search', 'Who are you playing next?', 'Type their chess.com username. Tip: on chess.com, click their name in the game window to see it.')}</div>`);

  function drawRecent() {
    const r = recent(); const el = $('#recent', app);
    el.innerHTML = r.length ? `<span class="xs muted">Recent</span>${r.map(n => `<button class="chip" data-u="${esc(n)}">${esc(n)}</button>`).join('')}` : '';
    $$('[data-u]', el).forEach(b => b.onclick = () => { $('#su', app).value = b.dataset.u; run(b.dataset.u); });
  }

  async function run(u) {
    const my = ++seq;
    history.replaceState(null, '', `#/scout?u=${encodeURIComponent(u)}&tc=${tc}`);
    html(out, `<div class="card"><div class="loading"><div class="spinner"></div><span id="lt">Looking up ${esc(u)} on chess.com</span></div></div>`);
    try {
      const [pl, st, arcs] = await Promise.all([player(u), playerStats(u), archives(u)]);
      const name = pl.username || u; const all = [];
      for (const a of arcs.slice(-3)) {
        const lt = $('#lt', out); if (lt) lt.textContent = `Loading ${name}'s games from ${a.split('/').slice(-2).join('-')}`;
        all.push(...(await monthGames(a)).filter(g => g.rules === 'chess'));
      }
      if (!alive || my !== seq) return;
      store.set('scoutRecent', [name, ...recent().filter(x => x.toLowerCase() !== name.toLowerCase())].slice(0, 6)); drawRecent(); checkBadges();
      const rows = all.map(g => gameRow(g, name)).filter(r => tc === 'all' || r.tc === tc);
      draw(pl, st, rows, name);
    } catch (e) { if (my === seq) html(out, `<div class="fb bad">${icon('info', 'sm')}${esc(e.message)}</div>`); }
  }

  function draw(pl, st, rows, name) {
    const ratings = ['rapid', 'blitz', 'bullet', 'daily'].map(t => [t, st['chess_' + t]]).filter(([, s]) => s?.last?.rating);
    if (!rows.length) {
      html(out, `${head(pl, name, ratings)}<div class="card">${empty('games', 'No games to scout', `${esc(name)} has no ${tc === 'all' ? '' : tc + ' '}games in the last 3 months.`)}</div>`);
      return;
    }
    const R = scoutReport(rows, username()); const tips = scoutTips(R);
    const bar = (w, d, l) => `<div class="bar3"><div class="w" style="flex:${w}"></div><div class="d" style="flex:${d}"></div><div class="l" style="flex:${l}"></div></div>`;
    const sc = v => `<b class="mono ${v >= 55 ? 'good' : v < 45 ? 'bad' : ''}">${v}%</b>`;
    const opTable = (list, side) => list.length ? `<table class="tbl sc-tbl"><tbody>${list.map(o => { const op = matchOpening(o.k, side === 'White' ? 'black' : 'white') || matchOpening(o.k); return `<tr><td>${esc(o.k)}${op ? ` <a class="xs" href="#/opening/${encodeURIComponent(op.id)}">Learn</a>` : ''}</td><td class="r mono muted">${o.n}</td><td class="r">${sc(o.score)}</td></tr>`; }).join('')}</tbody></table>` : '<p class="small muted">No games.</p>';
    const moves = (list, total, pre) => list.length ? `<div class="row sc-moves">${list.map(m => `<span class="tag">${pre}${esc(m.k)} <b>${pct(m.n, total)}%</b></span>`).join('')}</div>` : '';
    const kv = (label, n, d) => `<div class="kv"><span>${label}</span><b>${pct(n, d)}%</b></div>`;
    const nE4 = R.vsE4.reduce((a, m) => a + m.n, 0), nD4 = R.vsD4.reduce((a, m) => a + m.n, 0);
    html(out, `${head(pl, name, ratings, R)}
      <div class="card sc-tips"><div class="card-h"><h3>How to play against ${esc(name)}</h3><span class="xs muted">From ${plural(R.n, 'game')}${tc === 'all' ? '' : ', ' + tc}</span></div>
        <div class="sc-tip-list">${tips.map(([h, t], i) => `<div class="sc-tip"><span class="n">${i + 1}</span><div><b>${esc(h)}</b><p class="small muted">${esc(t)}</p></div></div>`).join('')}</div></div>
      <div class="grid g2" style="margin-top:var(--s3)">
        <div class="card stack"><div class="card-h" style="margin:0"><h3>As White</h3><span class="small muted">${R.nW} games · ${R.scoreW ?? '-'}%</span></div>
          ${R.firstW.length ? `<div class="xs muted">First move</div>${moves(R.firstW, R.nW, '1.')}` : ''}${opTable(R.opW, 'White')}</div>
        <div class="card stack"><div class="card-h" style="margin:0"><h3>As Black</h3><span class="small muted">${R.nB} games · ${R.scoreB ?? '-'}%</span></div>
          ${nE4 ? `<div class="xs muted">Against 1.e4</div>${moves(R.vsE4, nE4, '1...')}` : ''}${nD4 ? `<div class="xs muted">Against 1.d4</div>${moves(R.vsD4, nD4, '1...')}` : ''}${opTable(R.opB, 'Black')}</div>
      </div>
      <div class="grid g3" style="margin-top:var(--s3)">
        <div class="card stack"><h3>How they win</h3>${R.wins ? kv('Opponent resigned', R.winBy.resigned, R.wins) + kv('Checkmate', R.winBy.checkmated, R.wins) + kv('On time', R.winBy.timeout, R.wins) + kv('Abandoned', R.winBy.abandoned, R.wins) : '<p class="small muted">No wins in this period.</p>'}</div>
        <div class="card stack"><h3>How they lose</h3>${R.losses ? kv('Resigned', R.loseBy.resigned, R.losses) + kv('Checkmated', R.loseBy.checkmated, R.losses) + kv('On time', R.loseBy.timeout, R.losses) + kv('Abandoned', R.loseBy.abandoned, R.losses) : '<p class="small muted">No losses in this period.</p>'}</div>
        <div class="card stack"><h3>Game length</h3><div class="kv"><span>Average</span><b>${R.len ?? '-'} moves</b></div><div class="kv"><span>When they win</span><b>${R.lenW ?? '-'} moves</b></div><div class="kv"><span>When they lose</span><b>${R.lenL ?? '-'} moves</b></div>
          ${R.afterLoss ? `<div class="kv"><span>Score right after a loss</span><b>${R.afterLoss.score}%</b></div>` : ''}</div>
      </div>
      <div class="card" style="margin-top:var(--s3)"><div class="card-h"><h3>Time of day</h3><span class="xs muted">Your local time</span></div>
        <div class="sc-slots">${R.slots.map(s => `<div class="sc-slot ${R.bestSlot?.name === s.name ? 'best' : R.worstSlot?.name === s.name ? 'worst' : ''}"><span class="small">${s.name}</span><b>${s.n >= 5 ? s.score + '%' : '-'}</b><span class="xs muted">${plural(s.n, 'game')}</span>${R.bestSlot?.name === s.name ? '<span class="tag good">Best</span>' : R.worstSlot?.name === s.name ? '<span class="tag bad">Worst</span>' : ''}</div>`).join('')}</div></div>
      ${R.h2h ? `<div class="card" style="margin-top:var(--s3)"><div class="card-h"><h3>You against ${esc(name)}</h3><span class="small muted">${plural(R.h2h.n, 'game')}</span></div><div class="row nw" style="gap:var(--s5)"><div><div class="xs muted">You won</div><b class="good" style="font-size:20px">${R.h2h.w}</b></div><div><div class="xs muted">Drawn</div><b style="font-size:20px">${R.h2h.d}</b></div><div><div class="xs muted">You lost</div><b class="bad" style="font-size:20px">${R.h2h.l}</b></div></div>${bar(R.h2h.w, R.h2h.d, R.h2h.l)}</div>` : ''}`);
  }

  function head(pl, name, ratings, R) {
    return `<div class="card sc-head"><div class="row nw" style="gap:var(--s4)"><div class="avatar sm">${pl.avatar ? `<img src="${esc(pl.avatar)}" alt=""/>` : icon('profile')}</div>
      <div class="grow"><div class="row nw" style="gap:8px">${pl.title ? `<span class="tag acc">${esc(pl.title)}</span>` : ''}<h2>${esc(name)}</h2></div>
      <p class="small muted">${R ? `${plural(R.n, 'game')} in 3 months · score ${R.score}% · ${R.wins} won, ${R.draws} drawn, ${R.losses} lost` : ''}</p></div>
      ${pl.url ? `<a class="btn sm ghost" href="${esc(pl.url)}" target="_blank" rel="noopener">chess.com${icon('ext', 'sm')}</a>` : ''}</div>
      ${ratings.length ? `<div class="sc-rates">${ratings.map(([t, s]) => `<div class="${tc === t ? 'on' : ''}"><span class="row nw xs muted" style="gap:4px">${tcIcon(t)}${cap(t)}</span><b>${s.last.rating}</b><span class="xs faint">best ${s.best?.rating ?? '-'}</span></div>`).join('')}</div>` : ''}</div>`;
  }
  return () => { alive = false; };
}
