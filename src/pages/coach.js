// Improve (its own page in the menu): two parts. "Your plan" reads your reviewed games and says what to fix first and
// exactly what to do. "How to get better" is the general method, in plain words.
import { $, $$, esc, html, icon, empty } from '../ui.js';
import { overallCoach, AREAS, BLITZ_CLOCK } from '../lib/coach.js';
import { recentGames } from '../lib/chesscom.js';
import { checkNewGames, reviewing } from '../lib/autoreview.js';
import { username } from '../lib/profile.js';
import { store } from '../lib/store.js';
import './coach.css';

const pct = x => `${Math.round(x * 100)}%`;
const ORD = ['Fix this first', 'Then this', 'Then this'];

export default function coachPage(app, _, q) {
  let tab = q?.get('t') || 'you';
  let tc = store.get('czTc', 'all');
  let recent = null; // chess.com games of the last 14 days, for coverage and the time-control mix
  html(app, `<div class="ph"><div><h1>Improve</h1><p class="sub">What to practise, and why it works. Your plan comes from the games Matex reviewed for you.</p></div></div>
    <div class="seg cz-seg"><button data-t="you">Your plan</button><button data-t="how">How to get better</button></div>
    <div id="czbody"></div>`);
  const draw = () => {
    $$('.cz-seg button', app).forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    const el = $('#czbody', app);
    if (tab === 'how') { el.innerHTML = how(); history.replaceState(null, '', '#/improve?t=how'); return; }
    // A time control gets its own filter once it has 3 reviewed games: fewer says nothing.
    const per = {}; Object.values(store.get('analysed', {})).forEach(g => { if (g.full && g.tc) per[g.tc] = (per[g.tc] || 0) + 1; });
    const tcs = Object.keys(per).filter(t => per[t] >= 3);
    if (tc !== 'all' && !tcs.includes(tc)) tc = 'all';
    const C = overallCoach(30, tc);
    const seg = tcs.length > 1 ? `<div class="seg cz-tc" style="margin-bottom:var(--s3)">${['all', ...['rapid', 'blitz', 'bullet', 'daily'].filter(t => tcs.includes(t))].map(t => `<button data-tc="${t}" class="${t === tc ? 'on' : ''}">${t === 'all' ? 'All games' : t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div>` : '';
    el.innerHTML = coverage() + mix(tc) + seg + yours(C, tc);
    $$('[data-tc]', el).forEach(b => b.onclick = () => { tc = b.dataset.tc; store.set('czTc', tc); draw(); });
    $('#czrev', el)?.addEventListener('click', () => { checkNewGames({ days: 14, limit: 20 }); const b = $('#czrev', el); b.disabled = true; b.textContent = 'Reviewing…'; });
    history.replaceState(null, '', '#/improve?t=you');
  };
  // How many of your recent games has Matex reviewed? Your plan is only as good as that number.
  function coverage() {
    if (!recent || !recent.length) return '';
    // Your latest 20 games are enough for a plan that matches how you play now.
    const done = store.get('analysed', {}); const last = recent.slice(0, 20);
    const missing = last.filter(g => !done[g.url.split('/').pop()]?.full).length;
    if (!missing) return `<p class="xs muted" style="margin-bottom:var(--s3)">${icon('check', 'sm')} Your latest ${last.length} games are all reviewed, so this plan is up to date.</p>`;
    const busy = reviewing.left > 0 && reviewing.batch;
    return `<div class="card cz-cover"><div class="grow"><b>${last.length - missing} of your latest ${last.length} games are reviewed.</b><p class="small muted">Matex reviews games while it is open. Review ${missing === 1 ? 'the last one' : `the other ${missing}`} so this plan matches how you play now. That takes about ${Math.max(2, missing * 2)} minutes and runs in the background while Matex stays open. You can use the rest of Matex meanwhile.</p>${busy ? `<p class="small" style="margin-top:4px">Reviewing now: ${reviewing.left} to go. The plan updates as games finish.</p>` : ''}</div><button class="btn pri" id="czrev" ${busy ? 'disabled' : ''}>${busy ? 'Reviewing…' : `Review ${missing} ${missing === 1 ? 'game' : 'games'}`}</button></div>`;
  }
  // Mostly blitz? Say what that means for learning.
  function mix(tc) {
    if (!recent || recent.length < 10 || tc === 'rapid') return '';
    const fast = recent.filter(g => g.time_class === 'blitz' || g.time_class === 'bullet').length;
    if (fast / recent.length < 0.6) return '';
    return `<div class="card cz-mix"><b>You play mostly fast games: ${fast} of your last ${recent.length} were blitz or bullet.</b><p class="small">Blitz is great for speed and fun, but you learn most from games where you have time to use your habits. Make every third game a 10 or 15 minute rapid game, and read the review of that one. Your blitz gets better from it too.</p></div>`;
  }
  $$('.cz-seg button', app).forEach(b => b.onclick = () => { tab = b.dataset.t; draw(); });
  draw();
  const user = username();
  if (user) recentGames(user, 150).then(gs => { recent = gs.filter(g => g.end_time * 1000 > Date.now() - 14 * 864e5 && g.url); draw(); }).catch(() => {});
  const onRev = e => { if (!e.detail.id) draw(); };
  window.addEventListener('autoreview', onRev);
  return () => window.removeEventListener('autoreview', onRev);
}

function yours(C, tc = 'all') {
  if (!C) return empty('games', 'No reviewed games yet', 'Matex reviews your chess.com games automatically. Play a game or review your recent ones with the button above, and your plan appears here.', '<a class="btn pri" href="#/games">Go to your games</a>');
  const { n, top, big, blunders, hz, trend, best, ph } = C;
  let s = `<div class="card cz-sum">
    <p class="cz-big">In your last ${n} reviewed ${tc === 'all' ? '' : tc + ' '}${n === 1 ? 'game' : 'games'}, you made about <b>${big.toFixed(1)}</b> big mistakes per game${blunders >= 0.3 ? `, of which ${blunders.toFixed(1)} blunders` : ''}.</p>
    ${hz ? `<p class="small">${pct(hz.fixable)} of your mistakes could be seen <b>1 to 3 moves ahead</b>. That is good news: those are fixed with habits, not talent. Only ${pct(hz.deep)} were deep engine ideas you can ignore for now.</p>` : `<p class="small muted">As Matex reviews more of your games, this also shows how many of your mistakes were easy to see.</p>`}
    ${trend ? `<p class="small">${trend.recent < trend.before - 0.2 ? `<span class="good">You are improving:</span> big mistakes per game went from ${trend.before.toFixed(1)} to ${trend.recent.toFixed(1)} in your newer games.` : trend.recent > trend.before + 0.2 ? `<span class="warn">Recently a bit worse:</span> big mistakes per game went from ${trend.before.toFixed(1)} to ${trend.recent.toFixed(1)}. Often that is tiredness or tilt: play fewer games, slower.` : `Big mistakes per game are about the same as before (${trend.recent.toFixed(1)}). Doing the plan below is what moves this number.`}</p>` : ''}
    ${best ? `<p class="small muted">Your strongest phase is the ${best[0]} (accuracy ${Math.round(best[1])}).</p>` : ''}
  </div>`;
  if (!top.length) s += `<div class="card"><p>No clear weak spot in your recent games. Keep the general plan going: puzzles every day, slower games, review every game.</p></div>`;
  const blitzy = tc === 'blitz' || tc === 'bullet' || (tc === 'all' && C.games.filter(g => g.tc === 'blitz' || g.tc === 'bullet').length > C.games.length / 2);
  const areaOf = a => (a === 'clock' && blitzy ? { ...AREAS.clock, ...BLITZ_CLOCK } : AREAS[a]);
  s += top.map((t, k) => {
    const A = areaOf(t.area);
    return `<div class="card cz-area"><div class="cz-ord">${ORD[k]}</div><h2>${esc(A.title)}</h2>
      <p>${esc(A.what(Math.max(1, t.count)))}</p>
      <p class="small muted">${esc(A.why)}</p>
      <div class="cz-habit"><div class="k">${icon('bulb', 'sm')}In every game</div><p>${esc(A.habit)}</p></div>
      <div class="k" style="margin-top:var(--s4)">This week</div>
      <div class="cz-todo">${A.todo.map(([txt, time, href, btn]) => `<div class="row nw between"><span class="small">${esc(txt)} <span class="xs muted">${esc(time)}</span></span><a class="btn sm" href="${href}">${esc(btn)}</a></div>`).join('')}</div>
      ${t.examples.length ? `<div class="k" style="margin-top:var(--s4)">From your games</div><div class="row">${t.examples.map(e => `<a class="chip" href="#/game/${esc(e.id)}?m=${e.i + 1}">${Math.ceil((e.i + 1) / 2)}. ${esc(e.san)} vs ${esc(e.opp || '')}</a>`).join('')}</div>` : ''}
      <p class="xs muted" style="margin-top:var(--s3)">It is working when: ${esc(A.check)}</p></div>`;
  }).join('');
  // A daily routine built from the top areas.
  const first = top[0] ? areaOf(top[0].area).todo[0] : ['Puzzles at your level', '15 min', '#/puzzles', 'Puzzles'];
  const second = top[1] ? areaOf(top[1].area).todo[0] : ['Puzzle Streak', '5 min', '#/drills/streak', 'Start streak'];
  s += `<div class="card"><h2>Your 30 minutes a day</h2><ol class="cz-day">
    <li><b>10 min:</b> ${esc(first[0].replace(/, (one round|every day).*/, ''))} <a class="linkbtn" href="${first[2]}">Go</a></li>
    <li><b>10 min:</b> ${esc(second[0].replace(/, (one round|every day).*/, ''))} <a class="linkbtn" href="${second[2]}">Go</a></li>
    <li><b>10 min:</b> after each rapid game, open it in Games and read the "What to do after this game" card. <a class="linkbtn" href="#/games">Games</a></li>
  </ol><p class="xs muted">Short and every day beats long and once a week: your brain keeps patterns better when you see them again after a day.</p></div>`;
  if (ph.opening != null) s += `<p class="xs muted">Accuracy by phase in these games: opening ${Math.round(ph.opening)}, middlegame ${Math.round(ph.middlegame ?? 0)}${ph.endgame != null ? `, endgame ${Math.round(ph.endgame)}` : ''}.</p>`;
  return s;
}

function how() {
  const steps = [
    ['Stop giving things away', 'Most games below 2000 are lost to a loose piece or a missed threat, not to bad openings. Before every move, ask: what does my opponent want (checks, captures, threats)? Can anything of mine be taken after my move? This one habit is worth more rating points than anything else.', [['Hanging pieces drill', '#/drills/hanging'], ['Blunder check lesson', '#/lesson/blunder-check']]],
    ['Do puzzles every day', 'Strong players do not calculate more, they recognise more. Every puzzle adds a pattern to your memory. 15 minutes a day, at a level where you solve about 2 out of 3, is the best use of your time.', [['Puzzles', '#/puzzles'], ['Puzzle Streak', '#/drills/streak']]],
    ['Play slower games, and look at every one', '10 minutes or more per game gives you time to use your habits. Blitz and bullet are fun but teach little. After each game, spend 5 minutes on the review: find your first real mistake and why it happened.', [['Your games', '#/games']]],
    ['Learn just enough opening', 'One opening as White, one answer to 1.e4 and one to 1.d4. Know the first 6 to 8 moves and, more important, the idea behind them. Beyond that, principles do the job: develop, castle, control the centre.', [['Openings', '#/openings'], ['Your repertoire', '#/repertoire']]],
    ['Know the basic endgames', 'A handful of endings come up again and again: king and pawn, the opposition, rook endings. Knowing them turns draws into wins.', [['Endgame trainer', '#/train/endgames'], ['Lessons', '#/learn']]],
    ['Be patient and consistent', 'Adults who train 5 to 8 focused hours a week usually gain 100 to 200 points a year. Progress comes in jumps with flat parts in between. A flat month is normal, not a sign that it does not work.', [['Full guide: Road to 2000', '#/road']]],
  ];
  return `<div class="card cz-sum"><p class="cz-big">Getting better is simple, not easy: <b>fewer mistakes, more patterns, and a look back at every game.</b></p><p class="small muted">The research behind this, the stages from 1600 to 2000 and a weekly schedule are in the full guide.</p><a class="btn sm" href="#/road">${icon('book', 'sm')}Road to 2000</a></div>
    <ol class="cz-steps">${steps.map(([t, d, links], i) => `<li class="card"><span class="cz-n">${i + 1}</span><div class="grow"><h3>${esc(t)}</h3><p class="small">${esc(d)}</p><div class="row" style="margin-top:var(--s2)">${links.map(([l, h]) => `<a class="btn sm" href="${h}">${esc(l)}</a>`).join('')}</div></div></li>`).join('')}</ol>
    <div class="card"><h2>What to do during a game</h2><ol class="cz-day">
      <li><b>Their move:</b> why did they play that? What does it attack or threaten?</li>
      <li><b>Your candidates:</b> look at every check, capture and threat you have first.</li>
      <li><b>Before you let go:</b> after my move, can anything be taken for free? Is there a check I missed?</li>
      <li><b>No tactic?</b> Improve your worst piece. Do not push the pawns in front of your king.</li>
    </ol></div>`;
}
