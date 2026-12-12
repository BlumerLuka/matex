// Get better at each area: what actually improves tactics, openings, middlegame, endgame and time use,
// with the Matex tool for each step. Based on chess-skill research and widely shared coach advice.
import { $, $$, esc, html, icon } from '../ui.js';
import { store } from '../lib/store.js';

const AREAS = [
  { id: 'tactics', name: 'Tactics', ic: 'puzzles', color: '#6cc070',
    why: 'Most games below 2000 are decided by a tactic: a piece left loose, a fork, a missed mate. Strong players do not calculate more, they recognise more. Research on chess skill shows masters store tens of thousands of patterns and spot them at a glance. You build those patterns by solving many puzzles, and by repeating the ones you miss until they are instant.',
    steps: [
      ['Solve puzzles every day, slowly', '15 to 20 minutes of rated puzzles. Before your first move, see the whole line, including your opponent’s best reply. A guess that happens to work still counts as a miss in your head.', '#/puzzles', 'Rated puzzles'],
      ['Train your weakest themes', 'Puzzles lists the themes you solve least often, such as pins or deflection. Do 20 in a row of the weakest one. Pick the lesson for it first if the pattern is new to you.', '#/puzzles', 'See your weakest themes'],
      ['Repeat what you missed', 'A pattern sticks when you see it again a day later, then a few days later, then a week later. Review does this with the puzzles you missed and the mistakes from your own games.', '#/puzzles?mode=review', 'Open Review'],
      ['Add speed once a week', 'Puzzle Rush trains spotting easy patterns fast, which is what you need on the clock. Keep it to one or two runs a week: speed without the slow work builds guessing.', '#/puzzles?mode=rush', 'Puzzle Rush'],
      ['Use it in your games', 'A puzzle tells you there is a tactic; a game does not. Before every move, look at all checks, captures and threats, for you and for your opponent. This one habit is what moves puzzle skill into your rating.', '#/lesson/blunder-check', 'Lesson: the blunder check'],
    ],
    check: 'Fewer "missed a chance" and "allowed a tactic" moves in your reviews, and your puzzle rating going up month over month.' },
  { id: 'opening', name: 'Openings', ic: 'openings', color: '#5b9bd5',
    why: 'Below 2000, the opening rarely decides the game on its own. What loses games is not knowing the plan once the moves you memorised run out. Coaches agree: a small repertoire you understand beats a big one you memorised, and the moves your opponents actually play matter more than the main line.',
    steps: [
      ['Know the principles', 'Develop, fight for the centre, castle, do not move the same piece twice without a reason. These get you a normal position against anything.', '#/lesson/opening-principles', 'Lesson: opening principles'],
      ['Pick a small repertoire and keep it', 'One opening with White, one answer to 1.e4 and one to 1.d4. Learn each about 6 to 8 moves deep, with the idea behind every move. Do not switch every month.', '#/openings', 'Openings'],
      ['Fix one gap after every game', 'In the review, the opening moves are marked. Find the first move where you left your line or were not sure, learn the right move and why, and nothing more.', '#/games', 'Your games'],
      ['Practise the lines until they are automatic', 'Openings has a drill that asks you each position until you know it. A few minutes a day is enough.', '#/openings', 'Practise lines'],
    ],
    check: 'You reach move 10 with a normal position and plenty of time on the clock, and your opening accuracy in Stats stays above about 80.' },
  { id: 'middlegame', name: 'Middlegame', ic: 'analyse', color: '#a67fd6',
    why: 'The middlegame is where club players drift: no tactic is on the board, so they make moves without a plan. The fix is a short list of questions you ask every move, and seeing how strong players handle the same kind of position. Studying annotated games, and guessing the next move before you look, is one of the forms of practice research links most to improvement.',
    steps: [
      ['Ask what your opponent wants', 'Before you think about your own plan, find their threat. In the review, press t or the threat button to see it on the board.', '#/games', 'Review a game'],
      ['No tactic? Improve your worst piece', 'Find the piece doing least and give it a better square. Then look at the pawns: they show where to play and which pieces to trade.', '#/lesson/worst-piece', 'Lesson: your worst piece'],
      ['Learn the main ideas, one a week', 'Weak pawns, outposts, open files, good and bad bishops, when to trade. One lesson a week, then look for it in your next games.', '#/learn', 'Strategy lessons'],
      ['Read why the engine move is better', 'In every reviewed game, go through the moments where you had no plan. The green arrow shows the best move and the box says why. Say it in your own words before moving on.', '#/games', 'Your games'],
      ['Play it out', 'From any position in a reviewed game, press the play button under the board and play it out against Stockfish. You learn far more from playing a position than from reading the line.', '#/board', 'Analysis board'],
    ],
    check: 'Your middlegame accuracy in Stats goes up, and you can say in one sentence what your plan was in each game.' },
  { id: 'endgame', name: 'Endgame', ic: 'lessons', color: '#e3a33b',
    why: 'A small set of endgames comes up again and again: king and pawn against king, the basic rook endings, and the basic mates. Knowing them turns half points into full points, and lets you trade down with confidence when you are ahead.',
    steps: [
      ['Learn the must-know positions first', 'Opposition, rule of the square, Lucena and Philidor. These four cover most endgames you will reach at club level.', '#/lesson/king-pawn-opposition', 'Lesson: opposition'],
      ['Win them against Stockfish', 'Knowing the idea is not enough. The Endgame trainer gives you the position and you must win (or hold) it against the engine.', '#/train/endgames', 'Endgame trainer'],
      ['Convert your own won positions', 'In a reviewed game where you were winning but did not win, go to the winning moment and press the play button under the board. Win it against Stockfish until it feels easy.', '#/lesson/converting-advantage', 'Lesson: converting'],
      ['Then the next level', 'Once Core is easy, do the Club endgames: rook placement, pawn races, triangulation.', '#/learn', 'Endgame lessons'],
    ],
    check: 'You stop drawing or losing endgames you were winning, and your endgame accuracy in Stats rises.' },
  { id: 'time', name: 'Time and habits', ic: 'timer', color: '#e5534b',
    why: 'Many club games are lost on the clock or by a quick move in a critical moment. A fixed way of thinking, used every move, prevents most blunders, and it only becomes automatic in slow games.',
    steps: [
      ['Train with rapid, 15+10 or longer', 'Slow games give you time to use your habits, so they become automatic. Blitz is fine on top, bullet trains almost nothing you need.', 'https://www.chess.com/play/online', 'Play on chess.com'],
      ['Spend your time where it matters', 'Play the opening moves you know quickly. Think long when there are captures and checks, when the position changes, and after a surprise move.', '#/lesson/time-management', 'Lesson: time management'],
      ['Always have candidate moves', 'Before choosing, list two or three moves and compare them. The first move you see is often not the best one.', '#/lesson/candidate-moves', 'Lesson: candidate moves'],
    ],
    check: 'Fewer losses on time in Stats under "How you lose", and fewer one-move blunders in your reviews.' },
];

// Your weakest area from analysed games and puzzle themes, the same measures as Stats
function weakestArea() {
  const ag = Object.values(store.get('analysed', {})).filter(g => g.phase);
  const avg = f => { const v = ag.map(f).filter(x => x != null); return v.length >= 3 ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const ts = store.get('pzThemes', {}); let a = 0, s = 0;
  for (const k of ['fork', 'pin', 'skewer', 'hangingPiece', 'discoveredAttack', 'mateIn1', 'mateIn2', 'mateIn3', 'deflection', 'attraction']) { const v = ts[k]; if (v) { a += v[0]; s += v[1]; } }
  const sc = [['opening', avg(g => g.phase.opening)], ['middlegame', avg(g => g.phase.middlegame)], ['endgame', avg(g => g.phase.endgame)], ['tactics', a >= 5 ? (s / a) * 100 : null]].filter(x => x[1] != null);
  return sc.sort((x, y) => x[1] - y[1])[0]?.[0];
}

export default function improve(app) {
  const q = new URLSearchParams(location.hash.split('?')[1] || '');
  const weak = weakestArea();
  const link = (href, label) => `<a class="btn sm" href="${href}"${href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${esc(label)}</a>`;
  html(app, `<div class="ph"><div><h1>Get better at each area</h1><p class="sub">What actually makes you better at tactics, openings, the middlegame, the endgame and the clock, and where to train each in Matex. Based on research on how chess players improve and on what coaches agree on.</p></div></div>
    <div class="ia-nav">${AREAS.map(a => `<a href="#/improve?a=${a.id}" data-a="${a.id}" style="--tc:${a.color}">${icon(a.ic, 'sm')}${a.name}${weak === a.id ? '<span class="tag warn">Your weakest</span>' : ''}</a>`).join('')}</div>
    ${AREAS.map(a => `<section class="card ia" id="ia-${a.id}" style="--tc:${a.color}">
      <div class="ia-h"><span class="ia-ic">${icon(a.ic)}</span><h2>${a.name}</h2>${weak === a.id ? '<span class="tag warn">Your weakest area</span>' : ''}</div>
      <p class="ia-why">${esc(a.why)}</p>
      <ol class="method-list ia-steps">${a.steps.map(([t, d, href, lbl], i) => `<li><span class="n">${i + 1}</span><div class="grow"><b>${esc(t)}</b><p class="small muted">${esc(d)}</p>${link(href, lbl)}</div></li>`).join('')}</ol>
      <div class="ia-check">${icon('check', 'sm')}<span><b>It is working when:</b> ${esc(a.check)}</span></div>
    </section>`).join('')}
    <p class="xs faint" style="margin-top:var(--s5)">Sources: Chase and Simon 1973 on pattern memory in chess; Charness et al. 2005 on serious solo study; Smith and Tikkanen, The Woodpecker Method, on repeating puzzles; Dan Heisman on hope chess and time use; Kotov, Think Like a Grandmaster, on candidate moves; de la Villa, 100 Endgames You Must Know; Silman, How to Reassess Your Chess. Where something is coach advice rather than research, it is phrased that way. <a href="#/plan">How often to train each week</a></p>`);
  const target = q.get('a');
  if (target) { const el = $(`#ia-${target}`, app); if (el) { el.classList.add('hl'); setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); } }
  $$('.ia-nav a', app).forEach(a => a.onclick = e => { e.preventDefault(); $$('.ia', app).forEach(x => x.classList.remove('hl')); const el = $(`#ia-${a.dataset.a}`, app); el.classList.add('hl'); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); history.replaceState(null, '', `#/improve?a=${a.dataset.a}`); });
}
