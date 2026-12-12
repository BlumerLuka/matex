// Stats: ratings with hover graphs, strength per phase (from analysed games), results and habits.
import { $, $$, esc, html, icon, tcIcon, seg, bindSegs, dropdown, bindDropdowns, empty, fmtDate, tip, plural } from '../ui.js';
import { archives, monthGames, gameRow, playerStats } from '../lib/chesscom.js';
import { store } from '../lib/store.js';
import { profile, goalTcs as goalTcsOf, goalFor } from '../lib/profile.js';
import { TAGS } from '../lib/explain.js';
import { lessonsFor } from '../lib/lessons.js';
import { parseGame, runAnalysis, saveSummary } from '../lib/analysis.js';
import { checkBadges } from '../lib/badges.js';
import './insights.css';

const DAYS = [{ value: '7', label: 'Last 7 days' }, { value: '30', label: 'Last 30 days' }, { value: '90', label: 'Last 90 days' }, { value: '365', label: 'Last year' }];
const TCS = ['rapid', 'blitz', 'bullet', 'daily'];
const cap = s => s[0].toUpperCase() + s.slice(1);
const WEEK = 7 * 864e5;

// Rating trend: least-squares slope over [time, rating] points, in points per week.
export function ratingTrend(pts) {
  if (pts.length < 2) return null;
  const n = pts.length, mx = pts.reduce((a, p) => a + p[0], 0) / n, my = pts.reduce((a, p) => a + p[1], 0) / n;
  let sxy = 0, sxx = 0; for (const [x, y] of pts) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; }
  const span = (pts.at(-1)[0] - pts[0][0]) / WEEK;
  return { perWeek: sxx ? (sxy / sxx) * WEEK : 0, n, spanWeeks: span };
}
// Where the trend leads: 'reached' | 'unknown' (too little data) | 'flat' | 'down' | 'up' (with a date).
export function roadProjection({ pts, now, goal, nowTs = Date.now(), goalDate = '' }) {
  const toGo = goal - now;
  const tr = ratingTrend(pts);
  const out = { toGo, perWeek: tr ? tr.perWeek : null, state: 'unknown' };
  if (goalDate && toGo > 0) { const wl = (Date.parse(goalDate) - nowTs) / WEEK; if (wl > 0) out.needPerWeek = toGo / wl; }
  if (toGo <= 0) return { ...out, state: 'reached' };
  if (!tr || tr.n < 5 || tr.spanWeeks < 1) return out;
  if (tr.perWeek >= 1) { const weeks = toGo / tr.perWeek; return { ...out, state: 'up', weeks, date: weeks <= 520 ? nowTs + weeks * WEEK : null }; }
  return { ...out, state: tr.perWeek <= -1 ? 'down' : 'flat' };
}
const TACTIC_TAGS = ['missed-win', 'allowed-tactic', 'hung-piece', 'missed-threat', 'missed-mate', 'allowed-mate'];

export default function stats(app) {
  const p = profile();
  let tc = store.get('st:tc', 'all'), days = store.get('st:days', '90');
  let rows = [], st = null, alive = true, running = false;
  html(app, `<div class="ph"><div><h1>Stats</h1><p class="sub">How you are doing and where your rating points go. Filter by time control and period.</p></div>
    <div class="actions">${seg('tc', [{ value: 'all', label: 'All' }, ...TCS.map(t => ({ value: t, label: cap(t), icon: t }))], tc, 'seg-scroll')}${dropdown('days', DAYS, days, { right: true })}</div></div><div id="body"></div>`);
  bindSegs(app, (k, v) => { tc = v; store.set('st:tc', v); render(); });
  bindDropdowns(app, (k, v) => { days = v; store.set('st:days', v); load(); });
  const body = $('#body', app);
  if (!p.username) { html(body, `<div class="card">${empty('stats', 'Connect your chess.com account', 'Stats are built from your chess.com games. Add your username in your profile.', '<a class="btn pri" href="#/profile">Go to profile</a>')}</div>`); return; }
  load();

  async function load() {
    html(body, `<div class="card"><div class="loading"><div class="spinner"></div><span id="lt">Loading your games from chess.com</span></div></div>`);
    try {
      const since = Date.now() - (+days) * 864e5;
      const [arcs, s] = await Promise.all([archives(p.username), playerStats(p.username)]);
      st = s; rows = [];
      for (let i = arcs.length - 1; i >= 0; i--) {
        const [y, m] = arcs[i].split('/').slice(-2).map(Number);
        if (new Date(y, m, 1).getTime() < since) break;
        const lt = $('#lt', body); if (lt) lt.textContent = `Loading ${fmtDate(new Date(y, m - 1, 1), { month: 'long', year: 'numeric' })}`;
        rows.push(...(await monthGames(arcs[i])).filter(g => g.rules === 'chess').map(g => gameRow(g, p.username)).filter(r => r.end >= since));
      }
      remember();
      if (alive) render();
    } catch (e) { html(body, `<div class="fb bad">${icon('info', 'sm')}${esc(e.message)}</div>`); }
  }

  // For badges: ratings seen and the best win (other pages read these through lib/badges.js).
  function remember() {
    const seen = {}; for (const t of TCS) { const r = st?.['chess_' + t]?.last?.rating; if (r) seen[t] = r; }
    store.set('ratingsSeen', seen);
    const bw = rows.filter(r => r.res === 'w' && r.oppRating).sort((a, b) => b.oppRating - a.oppRating)[0];
    const old = store.get('bestWin', {});
    if (bw && bw.oppRating > (old.rating || 0)) store.set('bestWin', { rating: bw.oppRating, id: bw.id, at: bw.end });
    checkBadges();
  }

  // Everything for one time control ('all' = every game): games, analysed games, areas, mistakes, openings.
  function insights(t) {
    const gs = rows.filter(r => t === 'all' || r.tc === t).sort((a, b) => a.end - b.end);
    const an = store.get('analysed', {});
    const ag = gs.map(r => an[r.id] && { ...an[r.id], id: r.id }).filter(Boolean);
    const avg = (arr, f) => { const v = arr.map(f).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
    const ts = store.get('pzThemes', {});
    const solve = keys => { let a = 0, s = 0; for (const k of keys) { const v = ts[k]; if (v) { a += v[0]; s += v[1]; } } return a >= 5 ? (s / a) * 100 : null; };
    const pzTac = solve(['fork', 'pin', 'skewer', 'hangingPiece', 'discoveredAttack', 'mateIn1', 'mateIn2', 'mateIn3', 'deflection', 'attraction']);
    // With a time control picked, tactics come from those games: fewer tactical slips per game = higher score.
    const slips = ag.length >= 3 ? avg(ag, g => TACTIC_TAGS.reduce((a, k) => a + (g.tags?.[k] || 0), 0)) : null;
    const gameTac = slips == null ? null : Math.max(0, Math.min(100, 100 - 20 * slips));
    const useGames = t !== 'all' && gameTac != null;
    const areas = [
      ['Opening', 'openings', avg(ag, g => g.phase?.opening), 'Accuracy in the first 10 moves', 'opening'],
      ['Middlegame', 'analyse', avg(ag, g => g.phase?.middlegame), 'Accuracy between opening and endgame', 'middlegame'],
      ['Endgame', 'lessons', avg(ag, g => g.phase?.endgame), 'Accuracy with few pieces left', 'endgame'],
      ['Tactics', 'puzzles', useGames ? gameTac : pzTac, useGames ? `Tactical slips in your ${t} games: ${slips.toFixed(1)} per game` : t === 'all' ? 'Puzzle solve rate on tactical themes' : 'Puzzle solve rate (puzzles are not split by time control)', 'tactics'],
    ];
    const weakest = areas.filter(a => a[2] != null).sort((a, b) => a[2] - b[2])[0];
    const byOp = {}; for (const x of gs) { const k = (x.meW ? 'W' : 'B') + '|' + (x.opening || 'Unknown').split(' ').slice(0, 3).join(' '); (byOp[k] = byOp[k] || []).push(x); }
    const ops = Object.entries(byOp).filter(([, a]) => a.length >= 3).sort((a, b) => b[1].length - a[1].length).slice(0, 8);
    const tags = {}, reasons = {}; for (const g of ag) { for (const [k, n] of Object.entries(g.tags || {})) tags[k] = (tags[k] || 0) + n; for (const r of g.reasons || []) reasons[r] = (reasons[r] || 0) + 1; }
    const topTags = Object.entries(tags).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const losses = gs.filter(x => x.res === 'l');
    return { gs, ag, an, areas, weakest, ops, tags, reasons, topTags, losses, timeLoss: losses.length ? losses.filter(x => x.how === 'timeout').length / losses.length : 0 };
  }

  function render() {
    if (!st) return;
    const I = insights(tc);
    const { gs, ag, an, areas, weakest, ops, reasons, topTags, losses } = I;
    const tcsShown = tc === 'all' ? TCS.filter(t => st['chess_' + t]) : [tc];
    const W = a => a.filter(x => x.res === 'w').length, D = a => a.filter(x => x.res === 'd').length, L = a => a.filter(x => x.res === 'l').length;
    const score = a => (a.length ? Math.round(((W(a) + D(a) / 2) / a.length) * 100) : 0);
    const bar = a => `<div class="bar3"><div class="w" style="flex:${W(a)}"></div><div class="d" style="flex:${D(a)}"></div><div class="l" style="flex:${L(a)}"></div></div>`;
    const tcName = tc === 'all' ? 'All time controls' : cap(tc);

    // Ratings (only the picked time control; puzzles only under All)
    const rcards = tcsShown.map(t => {
      const s = st['chess_' + t]; const pts = rows.filter(r => r.tc === t && r.rated !== false).sort((a, b) => a.end - b.end).map(r => [r.end, r.rating]);
      const now = s?.last?.rating ?? pts.at(-1)?.[1]; const delta = pts.length > 1 ? pts.at(-1)[1] - pts[0][1] : 0;
      return `<div class="card rcard"><div class="lbl">${tcIcon(t)}${cap(t)}</div><div class="val"><b>${now ?? '-'}</b>${pts.length > 1 ? `<span class="d ${delta >= 0 ? 'good' : 'bad'}">${delta >= 0 ? '+' : ''}${delta}</span>` : ''}</div>
        ${spark(pts, t)}<div class="xs muted">Best ${s?.best?.rating ?? '-'} · ${plural(pts.length, 'game')} in period</div></div>`;
    }).join('') + (tc === 'all' && store.get('pzCount', 0) ? `<div class="card rcard"><div class="lbl">${icon('puzzles', 'sm')}Puzzles</div><div class="val"><b>${Math.round(store.get('pzRating', 1500))}</b></div>${spark(store.get('pzHist', []), 'pz')}<div class="xs muted">${plural(store.get('pzCount', 0), 'puzzle')} solved on Matex</div></div>` : '');

    // Goals: only the picked time control's goal
    const gt = goalTcsOf(p).filter(t => tc === 'all' || t === tc);
    const goal = gt.map(t => { const GR = goalFor(p, t); const r = st['chess_' + t]?.last?.rating; if (!r) return ''; const start = Math.min(r, ...(rows.filter(x => x.tc === t).map(x => x.rating))); const pct = Math.max(0, Math.min(100, ((r - (start - 100)) / (GR - (start - 100))) * 100));
      return `<div class="meter"><div class="top"><span class="row small muted" style="gap:6px">${tcIcon(t)}${cap(t)}</span><span class="small"><b style="font-size:15px">${r}</b> <span class="muted">/ ${GR}</span></span></div><div class="bar"><div style="width:${pct}%;background:${r >= GR ? 'var(--good)' : 'var(--acc)'}"></div></div><span class="xs muted">${r >= GR ? 'Goal reached' : `${GR - r} points to go`}</span></div>`; }).join('');

    // Road to your goal: one card per picked time control (under All: one per goal time control)
    const roadTcs = (tc === 'all' ? goalTcsOf(p) : [tc]).filter(t => st['chess_' + t]?.last?.rating);
    const road = roadTcs.map(t => roadCard(t, tc === 'all' ? insights(t) : I)).join('');

    const col = v => (v == null ? 'transparent' : v >= 85 ? 'var(--good)' : v >= 70 ? 'var(--acc)' : v >= 55 ? 'var(--warn)' : 'var(--bad)');
    const unanalysed = gs.filter(r => !an[r.id]).length;

    // Results
    const wins = gs.filter(x => x.res === 'w');
    const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);
    const how = k => losses.filter(x => x.how === k).length;
    html(body, `
      ${rcards ? `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(220px,1fr))">${rcards}</div>` : `<div class="card"><p class="small muted">No ${esc(tc)} rating on chess.com yet.</p></div>`}
      ${goal ? `<div class="card" style="margin-top:var(--s3)"><div class="card-h"><h3>${gt.length > 1 ? 'Your goals' : 'Your goal'}</h3><a class="small" href="#/profile">Change</a></div><div class="grid g2">${goal}</div></div>` : ''}
      ${road ? `<div class="sec-title"><h2>Road to your goal</h2><span class="muted">${esc(tcName)} · ${esc(DAYS.find(d => d.value === days)?.label.toLowerCase() || '')}</span></div><div class="road-grid">${road}</div>` : ''}
      <div class="sec-title"><h2>Strength by area</h2><span class="muted">${tc === 'all' ? '' : esc(cap(tc)) + ' · '}${plural(ag.length, 'analysed game')} of ${gs.length}</span></div>
      <div class="grid g4">${areas.map(([n, ic, v, d, aid]) => { const href = `#/improve?a=${aid}`; return `<a class="card lcard" href="${href}" style="gap:var(--s3)"><div class="row between"><span class="row small muted" style="gap:6px">${icon(ic, 'sm')}${n}</span>${weakest && weakest[0] === n ? '<span class="tag warn">Weakest</span>' : ''}</div>
        <div style="font-size:30px;font-weight:700;letter-spacing:-.02em">${v == null ? '<span class="faint" style="font-size:16px;font-weight:500">Not enough data</span>' : v.toFixed(0)}</div><div class="meter"><div class="bar"><div style="width:${v ?? 0}%;background:${col(v)}"></div></div></div><span class="xs muted">${d}</span><span class="xs ia-more">How to get better ${icon('chevRight', 'sm')}</span></a>`; }).join('')}</div>
      ${unanalysed ? `<div class="card row between" style="margin-top:var(--s3)" id="qa"><div class="grow"><b>${plural(unanalysed, 'game')} in this period ${unanalysed === 1 ? 'is' : 'are'} not analysed yet.</b> <span class="small muted">A quick analysis of your latest games makes these scores reliable. It runs in this tab, about 15 seconds per game.</span><div class="progress hidden" id="qbar" style="margin-top:var(--s2)"><div style="width:0"></div></div></div><button class="btn pri" id="qgo">${icon('analyse', 'sm')}Analyse ${Math.min(20, unanalysed)} games</button></div>` : ''}
      <div class="sec-title"><h2>Results</h2><span class="muted">${tc === 'all' ? '' : esc(cap(tc)) + ' · '}${plural(gs.length, 'game')} · score ${score(gs)}%</span></div>
      ${gs.length ? `<div class="grid g3">
        <div class="card stack"><h3>Overall</h3><div class="row nw" style="gap:var(--s4)"><div><div class="xs muted">Won</div><b style="font-size:22px" class="good">${W(gs)}</b></div><div><div class="xs muted">Drawn</div><b style="font-size:22px">${D(gs)}</b></div><div><div class="xs muted">Lost</div><b style="font-size:22px" class="bad">${L(gs)}</b></div></div>${bar(gs)}
          ${['W', 'B'].map(c => { const a = gs.filter(x => x.meW === (c === 'W')); return a.length ? `<div class="kv"><span>As ${c === 'W' ? 'White' : 'Black'}</span><span>${score(a)}% <span class="muted">(${a.length})</span></span></div>` : ''; }).join('')}</div>
        <div class="card stack"><h3>How you lose</h3>${[['timeout', 'On time'], ['checkmated', 'Checkmated'], ['resigned', 'Resigned'], ['abandoned', 'Abandoned']].map(([k, l]) => `<div class="kv"><span>${l}</span><b>${pct(how(k), losses.length)}%</b></div>`).join('')}
          ${pct(how('timeout'), losses.length) >= 25 ? `<p class="small warn">${pct(how('timeout'), losses.length)}% of your losses are on time. Play faster in easy positions and save time for the critical ones.</p>` : ''}</div>
        <div class="card stack"><h3>How you win</h3>${[['resigned', 'Opponent resigned'], ['checkmated', 'Checkmate'], ['timeout', 'On time'], ['abandoned', 'Abandoned']].map(([k, l]) => `<div class="kv"><span>${l}</span><b>${pct(wins.filter(x => x.how === k).length, wins.length)}%</b></div>`).join('')}</div>
      </div>` : `<div class="card">${empty('games', 'No games in this period', 'Pick a longer period or another time control.')}</div>`}
      ${ops.length ? `<div class="card flush" style="margin-top:var(--s3)"><table class="tbl"><thead><tr><th>Opening (3+ games)</th><th>As</th><th class="r">Games</th><th class="r">Score</th><th style="width:30%"></th></tr></thead><tbody>${ops.map(([k, a]) => { const [c, o] = k.split('|'); const s = score(a); return `<tr><td>${esc(o)}</td><td class="muted">${c === 'W' ? 'White' : 'Black'}</td><td class="r mono">${a.length}</td><td class="r mono ${s >= 55 ? 'good' : s < 45 ? 'bad' : ''}">${s}%</td><td>${bar(a)}</td></tr>`; }).join('')}</tbody></table></div>` : ''}
      <div class="sec-title"><h2>What keeps costing you</h2><span class="muted">From ${tc === 'all' ? '' : esc(tc) + ' '}analysed games</span></div>
      ${topTags.length ? `<div class="card flush"><table class="tbl"><tbody>${topTags.map(([t, n]) => `<tr><td><span class="tag warn">${esc(TAGS[t]?.label || t)}</span></td><td class="small">${esc(TAGS[t]?.tip || '')}</td><td class="r nowrap">${lessonsFor([t]).map(l => `<a class="btn sm" href="${l.href}">${icon(l.icon, 'sm')}${esc(l.short)}</a>`).join(' ')}</td></tr>`).join('')}</tbody></table></div>` : `<div class="card"><p class="small muted">Analyse a few games with full explanations (open a game on the Games page) and your recurring mistakes show up here.</p></div>`}
      ${Object.keys(reasons).length ? `<div class="card" style="margin-top:var(--s3)"><h3 style="margin-bottom:var(--s2)">Your own verdicts</h3><div class="row">${Object.entries(reasons).sort((a, b) => b[1] - a[1]).map(([r, n]) => `<span class="tag">${esc(r)} · ${n}</span>`).join('')}</div></div>` : ''}`);
    bindSparks();
    $$('[data-qa]', body).forEach(b => b.addEventListener('click', () => { const q = $('#qgo', body); if (q) { q.scrollIntoView({ behavior: 'smooth', block: 'center' }); q.click(); } }));
    $('#qgo', body)?.addEventListener('click', () => quick(gs.filter(r => !an[r.id]).slice(-20).reverse()));
  }

  // Road to your goal for one time control: where you are, the pace, and the 3 things to do next.
  function roadCard(t, I) {
    const now = st['chess_' + t].last.rating, GR = goalFor(p, t), explicit = !!p.goals?.[t] || goalTcsOf(p).includes(t);
    const tr = rows.filter(r => r.tc === t && r.rated !== false).sort((a, b) => a.end - b.end);
    const pr = roadProjection({ pts: tr.map(r => [r.end, r.rating]), now, goal: GR, goalDate: p.goalDate });
    const perWeek = rows.filter(r => r.tc === t).length / Math.max(1, +days / 7);
    const sign = v => `${v >= 0 ? '+' : ''}${Math.round(v)}`;
    const pace = pr.perWeek == null ? '-' : `${sign(pr.perWeek)} a week`;
    const when = { reached: `<span class="good">Goal reached. Time for a new one.</span>`,
      unknown: 'Play a few more rated games in this period to see a trend.',
      flat: `At this pace you are not moving yet. Your rating is about flat over ${plural(tr.length, 'game')}.`,
      down: `At this pace you are not moving yet: you lost about ${Math.abs(Math.round(pr.perWeek))} points a week in this period.`,
      up: pr.date ? `If this trend holds, you reach ${GR} around <b>${fmtDate(pr.date, { month: 'long', year: 'numeric' })}</b>.` : `At this pace it takes more than 10 years. Speed it up with the steps below.` }[pr.state];
    const need = pr.needPerWeek ? `<p class="xs muted">To reach ${GR} by ${fmtDate(p.goalDate, { day: 'numeric', month: 'short', year: 'numeric' })} you need about ${sign(pr.needPerWeek)} points a week.</p>` : '';
    const pctTo = Math.max(2, Math.min(100, (now / GR) * 100));
    // Actions from the data, most useful first
    const acts = [];
    if (I.weakest) { const [n, , v, , aid] = I.weakest; acts.push([`Weakest area: ${n.toLowerCase()}`, `${n === 'Tactics' ? 'Score' : 'Accuracy'} ${Math.round(v)}. Train it first: it gives the most points.`, `#/improve?a=${aid}`, `Improve your ${n.toLowerCase()}`]); }
    const tt = I.topTags[0];
    if (tt) { const l = lessonsFor([tt[0]])[0]; const n = I.ag.filter(g => g.tags?.[tt[0]]).length; acts.push([`Most costly mistake: ${(TAGS[tt[0]]?.label || tt[0]).toLowerCase()}`, `In ${plural(n, 'analysed game')}. ${TAGS[tt[0]]?.tip || ''}`, l?.href || '#/improve', l?.label || 'How to fix it']); }
    const bad = I.ops.map(([k, a]) => { const sc = Math.round(((a.filter(x => x.res === 'w').length + a.filter(x => x.res === 'd').length / 2) / a.length) * 100); return { k, a, sc }; }).filter(o => o.sc < 50).sort((x, y) => x.sc - y.sc || y.a.length - x.a.length)[0];
    if (bad) { const [c, o] = bad.k.split('|'); acts.push([`Worst opening: ${o} as ${c === 'W' ? 'White' : 'Black'}`, `You score ${bad.sc}% in ${bad.a.length} games. Find the move where it goes wrong.`, `#/repertoire?side=${c === 'W' ? 'white' : 'black'}&tc=${t}`, 'Check your repertoire']); }
    if (acts.length < 3 && I.timeLoss >= 0.25) acts.push([`${Math.round(I.timeLoss * 100)}% of your losses are on time`, 'Play faster in easy positions and keep time for the critical ones.', '#/improve?a=time', 'Fix your clock habits']);
    if (acts.length < 3 && !I.ag.length) acts.push(['Analyse your recent games', 'Matex needs analysed games to find your weak areas and costly mistakes.', null, 'Analyse now']);
    if (acts.length < 3) acts.push(['Follow the step by step plan', 'A simple routine: review every loss, puzzles daily, one opening per colour.', '#/plan', 'Open the plan']);
    return `<div class="card road"><div class="card-h"><h3 class="row nw" style="gap:8px">${tcIcon(t)}${cap(t)}: road to ${GR}</h3><a class="small" href="#/profile">${explicit ? 'Change goal' : 'Set a goal'}</a></div>
      <div class="road-top"><div><span class="xs muted">Now</span><b>${now}</b></div><div><span class="xs muted">Goal</span><b>${GR}</b></div><div><span class="xs muted">To go</span><b>${Math.max(0, GR - now)}</b></div></div>
      <div class="bar road-bar"><div style="width:${pctTo}%"></div></div>
      <div class="kv"><span>Games per week</span><b>${perWeek.toFixed(perWeek < 10 ? 1 : 0)}</b></div>
      <div class="kv"><span>Rating trend</span><b class="${pr.perWeek >= 1 ? 'good' : pr.perWeek <= -1 ? 'bad' : ''}">${pace}</b></div>
      <p class="small road-when">${when}</p>${need}
      <div class="road-acts"><div class="xs muted">Do these next</div>${acts.slice(0, 3).map(([h, d, href, cta], i) => `<div class="road-act"><span class="n">${i + 1}</span><div class="grow"><b class="small">${esc(h)}</b><p class="xs muted">${esc(d)}</p></div>${href ? `<a class="btn sm" href="${href}">${esc(cta)}</a>` : `<button class="btn sm pri" data-qa>${esc(cta)}</button>`}</div>`).join('')}</div>
      <div class="row road-links"><a class="small" href="#/scout">${icon('search', 'sm')}Scout your next opponent</a><a class="small" href="#/repertoire?tc=${t}">${icon('openings', 'sm')}Your repertoire</a></div></div>`;
  }

  async function quick(list) {
    if (running) return; running = true;
    const btn = $('#qgo', body), bar = $('#qbar', body); bar.classList.remove('hidden'); btn.disabled = true;
    for (const [i, r] of list.entries()) {
      if (!alive) return;
      btn.innerHTML = `<div class="spinner"></div>${i + 1} of ${list.length}`;
      try {
        const G = await parseGame(r.pgn, p.username);
        await runAnalysis(G, { id: r.id, quick: true, alive: () => alive, onStep: (k, t) => { bar.firstElementChild.style.width = ((i + k / t) / list.length) * 100 + '%'; } });
        saveSummary(G, { id: r.id, url: r.url, timeClass: r.tc, endTime: r.end });
      } catch (e) { if (e.message === 'cancelled') return; console.warn(e); }
    }
    running = false; checkBadges(); if (alive) render();
  }

  function spark(pts, key) {
    if (pts.length < 2) return '<svg class="spark"></svg>';
    const vs = pts.map(x => x[1]), lo = Math.min(...vs), hi = Math.max(...vs), t0 = pts[0][0], t1 = pts.at(-1)[0];
    const X = t => ((t - t0) / Math.max(1, t1 - t0)) * 100, Y = v => 40 - ((v - lo) / Math.max(1, hi - lo)) * 36;
    return `<svg class="spark" viewBox="0 0 100 44" preserveAspectRatio="none" data-pts='${JSON.stringify(pts)}'><polyline fill="none" stroke="var(--acc)" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round" points="${pts.map(([t, v]) => `${X(t)},${Y(v)}`).join(' ')}"/><line class="cur" x1="0" x2="0" y1="0" y2="44" stroke="var(--line2)" vector-effect="non-scaling-stroke" opacity="0"/></svg><div class="spark-tip"></div>`;
  }
  function bindSparks() {
    $$('.spark[data-pts]', body).forEach(svg => {
      const pts = JSON.parse(svg.dataset.pts), tipEl = svg.nextElementSibling, line = svg.querySelector('.cur');
      const t0 = pts[0][0], t1 = pts.at(-1)[0];
      svg.addEventListener('mousemove', e => {
        const r = svg.getBoundingClientRect(), f = (e.clientX - r.left) / r.width, t = t0 + f * (t1 - t0);
        let best = pts[0]; for (const p of pts) if (Math.abs(p[0] - t) < Math.abs(best[0] - t)) best = p;
        const x = ((best[0] - t0) / Math.max(1, t1 - t0)) * 100;
        line.setAttribute('x1', x); line.setAttribute('x2', x); line.setAttribute('opacity', 1);
        tipEl.innerHTML = `<b>${best[1]}</b> <span class="muted">${fmtDate(best[0])}</span>`;
        tipEl.style.left = (svg.offsetLeft + (x / 100) * r.width) + 'px'; tipEl.style.top = svg.offsetTop + 'px'; tipEl.style.opacity = 1;
      });
      svg.addEventListener('mouseleave', () => { tipEl.style.opacity = 0; line.setAttribute('opacity', 0); });
    });
  }
  return () => { alive = false; };
}
