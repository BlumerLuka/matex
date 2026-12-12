// Home: everything at a glance. Today's plan, streak, ratings, last games, puzzles, openings, lessons.
import { $, $$, esc, html, icon, tcIcon, fmtDate, plural, empty } from '../ui.js';
import { profile } from '../lib/profile.js';
import { store } from '../lib/store.js';
import { archives, monthGames, gameRow, playerStats } from '../lib/chesscom.js';
import { rememberGame } from './games.js';
import { deckDue } from '../lib/srs.js';
import { LESSONS, OPENINGS, lessonsFor } from '../lib/lessons.js';
import { TAGS } from '../lib/explain.js';
import { buildTree, drillPositions, keyOf, miniBoard, commonPrefixFen } from '../lib/optree.js';
import { today, streak, lastDays } from '../lib/activity.js';

const cap = s => s[0].toUpperCase() + s.slice(1);
const LV = ['Core', 'Club', 'Advanced'];

export default function home(app) {
  const p = profile(); let alive = true;
  const hour = new Date().getHours();
  const hi = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const t = today(), st = streak();
  const pzDue = deckDue().length + Object.values(store.get('pzFailed', {})).filter(x => x.due <= Date.now()).length;
  // Opening positions due across openings you have started
  const opS = store.get('opPos', {});
  const started = OPENINGS.filter(o => opS[o.id] || store.get('opSrs', {})[o.id]);
  const opDue = started.reduce((a, o) => { const pos = drillPositions(buildTree(o).root, o.side); const s = opS[o.id] || {}; return a + pos.filter(n => !s[keyOf(n)] || s[keyOf(n)].due <= Date.now()).length; }, 0);
  // Next lesson: one that targets your most frequent mistake, else the first unfinished one by level
  const an = Object.values(store.get('analysed', {}));
  const tags = {}; an.forEach(g => Object.entries(g.tags || {}).forEach(([k, v]) => { tags[k] = (tags[k] || 0) + v; }));
  const topTag = Object.entries(tags).sort((a, b) => b[1] - a[1])[0]?.[0];
  const done = store.get('lessonsDone', {});
  const forTag = topTag ? lessonsFor([topTag]).find(l => l.href.startsWith('#/lesson/') && !done[l.href.split('/').pop()]) : null;
  const nextLesson = forTag ? LESSONS.find(l => `#/lesson/${l.id}` === forTag.href) : [...LESSONS].sort((a, b) => LV.indexOf(a.level) - LV.indexOf(b.level)).find(l => !done[l.id]);
  const plan = [
    { k: 'review', ic: 'retry', t: pzDue ? `Review ${plural(pzDue, 'position')} you got wrong` : 'Review: nothing due', d: 'Your own game mistakes and missed puzzles', href: '#/puzzles?mode=review', ok: !pzDue || (t.pz || 0) >= Math.min(pzDue, 5) },
    { k: 'pz', ic: 'puzzles', t: 'Solve 10 rated puzzles', d: `${Math.min(10, t.pz || 0)} of 10 today`, href: '#/puzzles', ok: (t.pz || 0) >= 10, prog: Math.min(1, (t.pz || 0) / 10) },
    { k: 'op', ic: 'openings', t: started.length ? `Practise your openings${opDue ? ` (${opDue} due)` : ''}` : 'Pick and learn an opening', d: started.length ? 'Play the lines or Find the move' : 'One for White, one against 1.e4, one against 1.d4', href: '#/openings', ok: (t.op || 0) >= 3 },
    { k: 'gm', ic: 'analyse', t: 'Play a rapid game, then review it', d: 'Find the turning point yourself first', href: '#/games', ok: (t.gm || 0) >= 1 },
  ];
  const doneN = plan.filter(x => x.ok).length;
  html(app, `<div class="ph"><div><h1>${hi}${p.displayName || p.username ? ', ' + esc(p.displayName || p.username) : ''}</h1><p class="sub">${doneN === plan.length ? 'Today\'s training is done. Nice work.' : `Today's training: ${doneN} of ${plan.length} done. About 30 minutes in total.`}</p></div>
      <div class="actions"><div class="streak" title="Days in a row with training">${icon('flame')}<b>${st}</b><span>day streak</span></div></div></div>
    <div class="home">
      <div class="card stack home-plan"><div class="card-h" style="margin:0"><h3>Today's plan</h3><span class="xs muted">${doneN}/${plan.length}</span></div>
        <div class="list">${plan.map(x => `<a href="${x.href}" class="plan-row ${x.ok ? 'ok' : ''}"><span class="chk">${x.ok ? icon('check', 'sm') : icon(x.ic, 'sm')}</span><span class="grow"><b>${esc(x.t)}</b><span class="xs muted" style="display:block">${esc(x.d)}</span>${x.prog != null && !x.ok ? `<div class="progress" style="margin-top:6px;height:4px"><div style="width:${x.prog * 100}%"></div></div>` : ''}</span>${icon('chevRight', 'sm')}</a>`).join('')}</div>
        <div><div class="label" style="margin-bottom:6px">Last 4 weeks</div><div class="cal">${lastDays(28).map(([k, n, d]) => `<i title="${fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short' })}: ${n ? plural(n, 'exercise') : 'no training'}" class="l${n === 0 ? 0 : n < 5 ? 1 : n < 15 ? 2 : 3}"></i>`).join('')}</div></div>
      </div>
      <div class="card stack" id="rat"><div class="card-h" style="margin:0"><h3>Ratings</h3><a class="small" href="#/stats">Stats</a></div><div id="ratb">${p.username ? '<div class="skel" style="height:90px"></div>' : empty('profile', 'Connect chess.com', 'Add your username to see your ratings and games.', '<a class="btn sm pri" href="#/profile">Go to profile</a>')}</div></div>
      <div class="card flush home-games"><div class="card-h" style="padding:var(--s4) var(--s4) 0"><h3>Last games</h3><a class="small" href="#/games">All games</a></div><div id="lg">${p.username ? '<div class="loading"><div class="spinner"></div>Loading</div>' : '<p class="small muted" style="padding:var(--s4)">Connect your chess.com account in your profile.</p>'}</div></div>
      <a class="card stack lcard" href="#/puzzles"><div class="card-h" style="margin:0"><h3>Puzzles</h3>${icon('chevRight', 'sm')}</div>
        <div class="row nw" style="gap:var(--s5)"><div><div class="xs muted">Rating</div><b class="big">${Math.round(store.get('pzRating', 1500))}</b></div><div><div class="xs muted">Today</div><b class="big">${t.pz || 0}</b></div><div><div class="xs muted">Rush best</div><b class="big">${Math.max(0, ...Object.values(store.get('rushBest', {})), 0) || '-'}</b></div></div>
        <span class="xs muted">${pzDue ? `${plural(pzDue, 'position')} due in Review` : 'Rated puzzles, Puzzle Rush and Review'}</span></a>
      <div class="card stack"><div class="card-h" style="margin:0"><h3>Your openings</h3><a class="small" href="#/openings">All openings</a></div>
        ${(started.length ? started : OPENINGS.filter(o => ['italian', 'caro-kann', 'qgd'].includes(o.id))).slice(0, 3).map(o => { const tr = buildTree(o); const pos = drillPositions(tr.root, o.side); const s = opS[o.id] || {}; const k = pos.filter(n => (s[keyOf(n)]?.box || 0) >= 2).length;
          return `<a class="op-row" href="#/opening/${o.id}"><div style="width:52px;flex-shrink:0;pointer-events:none">${miniBoard(commonPrefixFen(tr.lines), o.side)}</div><span class="grow"><b>${esc(o.name)}</b><div class="progress good" style="margin-top:6px;height:4px"><div style="width:${pos.length ? (k / pos.length) * 100 : 0}%"></div></div><span class="xs muted">${k}/${pos.length} positions known</span></span></a>`; }).join('')}
        ${started.length ? '' : '<span class="xs muted">Suggested first picks. Start one and it shows up here.</span>'}</div>
      <div class="card stack"><div class="card-h" style="margin:0"><h3>Next lesson</h3><a class="small" href="#/learn">All lessons</a></div>
        ${nextLesson ? `<a class="op-row" href="#/lesson/${nextLesson.id}"><span class="grow"><span class="tag">${esc(nextLesson.level)}</span> <b>${esc(nextLesson.title)}</b><span class="small muted" style="display:block;margin-top:4px">${esc(nextLesson.summary)}</span>${forTag ? `<span class="xs" style="display:block;margin-top:6px;color:var(--warn)">Picked because ${esc((TAGS[topTag]?.label || topTag).toLowerCase())} keeps costing you games.</span>` : ''}</span>${icon('chevRight', 'sm')}</a>` : '<p class="small muted">You finished every lesson.</p>'}
        <div class="row between xs muted"><span>Lessons done</span><span>${Object.keys(done).length}/${LESSONS.length}</span></div><div class="progress good" style="height:4px"><div style="width:${(Object.keys(done).length / LESSONS.length) * 100}%"></div></div></div>
      <div class="card stack"><div class="card-h" style="margin:0"><h3>Tools</h3></div><div class="list">
        <a href="#/board">${icon('analyse', 'sm')}<span class="grow"><b>Analysis board</b><span class="xs muted" style="display:block">Set up any position, explore with Stockfish</span></span>${icon('chevRight', 'sm')}</a>
        <a href="#/train/endgames">${icon('target', 'sm')}<span class="grow"><b>Endgame trainer</b><span class="xs muted" style="display:block">Win (or hold) key endgames against Stockfish</span></span>${icon('chevRight', 'sm')}</a>
        <a href="#/train/coords">${icon('move', 'sm')}<span class="grow"><b>Board vision</b><span class="xs muted" style="display:block">Find squares fast, see the board without looking</span></span>${icon('chevRight', 'sm')}</a>
        <a href="#/plan">${icon('book', 'sm')}<span class="grow"><b>Training plan</b><span class="xs muted" style="display:block">What to do each week at your level</span></span>${icon('chevRight', 'sm')}</a></div></div>
    </div>`);
  if (!p.username) return;
  playerStats(p.username).then(s => {
    if (!alive) return;
    const goals = p.goalTc.split('+');
    $('#ratb', app).innerHTML = `<div class="stack">${['rapid', 'blitz', 'bullet', 'daily'].filter(k => s['chess_' + k]).map(k => { const r = s['chess_' + k].last.rating; const g = goals.includes(k);
      return `<div class="row nw between"><span class="row nw small muted" style="gap:8px">${tcIcon(k)}${cap(k)}</span><span class="row nw" style="gap:10px">${g ? `<span class="xs ${r >= p.goalRating ? 'good' : 'muted'}">${r >= p.goalRating ? 'Goal reached' : `${p.goalRating - r} to ${p.goalRating}`}</span>` : ''}<b style="font-size:18px">${r}</b></span></div>${g ? `<div class="progress" style="height:4px;margin-top:-4px"><div style="width:${Math.max(0, Math.min(100, ((r - 800) / (p.goalRating - 800)) * 100))}%"></div></div>` : ''}`; }).join('')}</div>`;
  }).catch(() => { if (alive) $('#ratb', app).innerHTML = '<p class="small muted">Could not reach chess.com.</p>'; });
  (async () => {
    try {
      const arcs = await archives(p.username); let rows = [];
      for (let i = arcs.length - 1; i >= 0 && rows.length < 6; i--) rows.push(...(await monthGames(arcs[i])).filter(g => g.rules === 'chess').map(g => gameRow(g, p.username)).reverse());
      if (!alive) return;
      const anl = store.get('analysed', {});
      rows = rows.slice(0, 6);
      $('#lg', app).innerHTML = `<div class="list">${rows.map(r => { const a = anl[r.id]; const opp = r.meW ? r.black : r.white; const acc = a?.acc ?? (r.meW ? r.accW : r.accB);
        return `<a data-id="${r.id}" style="padding:10px var(--s4)">${tcIcon(r.tc)}<span class="res ${r.res}" style="min-width:54px;text-align:center">${{ w: 'Won', l: 'Lost', d: 'Draw' }[r.res]}</span><span class="grow ell small">vs <b>${esc(opp.name)}</b> <span class="muted">(${opp.rating})</span></span><span class="mono small ${acc != null ? '' : 'muted'}">${acc != null ? (+acc).toFixed(0) + '%' : 'Review'}</span><span class="xs muted nowrap hide-sm">${fmtDate(r.end)}</span></a>`; }).join('')}</div>`;
      $$('#lg [data-id]', app).forEach(a => a.onclick = e => { e.preventDefault(); const r = rows.find(x => x.id === a.dataset.id); rememberGame(r); location.hash = `#/game/${r.id}`; });
    } catch { if (alive) $('#lg', app).innerHTML = '<p class="small muted" style="padding:var(--s4)">Could not reach chess.com.</p>'; }
  })();
  return () => { alive = false; };
}
