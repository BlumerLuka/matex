// Improve (under Lessons): two parts. "Your plan" reads your reviewed games and says what to fix first and
// exactly what to do. "How to get better" is the general method, in plain words.
import { $, $$, esc, html, icon, empty } from '../ui.js';
import { overallCoach, AREAS } from '../lib/coach.js';
import { store } from '../lib/store.js';
import './coach.css';

const pct = x => `${Math.round(x * 100)}%`;
const ORD = ['Fix this first', 'Then this', 'Then this'];

export const lessonTabs = on => `<div class="cz-tabs"><a href="#/learn" class="${on === 'learn' ? 'on' : ''}">${icon('lessons', 'sm')}Lessons</a><a href="#/improve" class="${on === 'improve' ? 'on' : ''}">${icon('target', 'sm')}Improve</a></div>`;

export default function coachPage(app, _, q) {
  const C = overallCoach(20);
  let tab = q?.get('t') || (C ? 'you' : 'how');
  html(app, `${lessonTabs('improve')}
    <div class="ph"><div><h1>Improve</h1><p class="sub">What to practise, and why it works. Your plan comes from the games Matex reviewed for you.</p></div></div>
    <div class="seg cz-seg"><button data-t="you">Your plan</button><button data-t="how">How to get better</button></div>
    <div id="czbody"></div>`);
  const draw = () => {
    $$('.cz-seg button', app).forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    $('#czbody', app).innerHTML = tab === 'you' ? yours(C) : how();
    history.replaceState(null, '', `#/improve?t=${tab}`);
  };
  $$('.cz-seg button', app).forEach(b => b.onclick = () => { tab = b.dataset.t; draw(); });
  draw();
}

function yours(C) {
  if (!C) return empty('games', 'No reviewed games yet', 'Matex reviews your chess.com games automatically. Play a rapid game, open it under Games, and your plan appears here after a few games.', '<a class="btn pri" href="#/games">Go to your games</a>');
  const { n, top, big, blunders, hz, trend, best, ph } = C;
  let s = `<div class="card cz-sum">
    <p class="cz-big">In your last ${n} reviewed ${n === 1 ? 'game' : 'games'}, you made about <b>${big.toFixed(1)}</b> big mistakes per game${blunders >= 0.3 ? `, of which ${blunders.toFixed(1)} blunders` : ''}.</p>
    ${hz ? `<p class="small">${pct(hz.fixable)} of your mistakes could be seen <b>1 to 3 moves ahead</b>. That is good news: those are fixed with habits, not talent. Only ${pct(hz.deep)} were deep engine ideas you can ignore for now.</p>` : `<p class="small muted">As Matex reviews more of your games, this also shows how many of your mistakes were easy to see.</p>`}
    ${trend ? `<p class="small">${trend.recent < trend.before - 0.2 ? `<span class="good">You are improving:</span> big mistakes per game went from ${trend.before.toFixed(1)} to ${trend.recent.toFixed(1)} in your newer games.` : trend.recent > trend.before + 0.2 ? `<span class="warn">Recently a bit worse:</span> big mistakes per game went from ${trend.before.toFixed(1)} to ${trend.recent.toFixed(1)}. Often that is tiredness or tilt: play fewer games, slower.` : `Big mistakes per game are about the same as before (${trend.recent.toFixed(1)}). Doing the plan below is what moves this number.`}</p>` : ''}
    ${best ? `<p class="small muted">Your strongest phase is the ${best[0]} (accuracy ${Math.round(best[1])}).</p>` : ''}
  </div>`;
  if (!top.length) s += `<div class="card"><p>No clear weak spot in your recent games. Keep the general plan going: puzzles every day, slower games, review every game.</p></div>`;
  s += top.map((t, k) => {
    const A = AREAS[t.area];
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
  const first = top[0] ? AREAS[top[0].area].todo[0] : ['Puzzles at your level', '15 min', '#/puzzles', 'Puzzles'];
  const second = top[1] ? AREAS[top[1].area].todo[0] : ['Puzzle Streak', '5 min', '#/drills/streak', 'Start streak'];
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
