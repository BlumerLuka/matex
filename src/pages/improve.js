// Road to 2000: the definitive improvement page. Where you are vs your goal, an honest time estimate,
// a staged path, what/how/why for every area with the Matex tool for it, a weekly schedule and the sources.
// Research is labelled as research; coach advice is labelled as coach advice. Brief: research-improve.md.
import './improve.css';
import { $, $$, esc, html, icon, seg, bindSegs } from '../ui.js';
import { store } from '../lib/store.js';
import { playerStats } from '../lib/chesscom.js';
import { profile, goalTcs, goalFor } from '../lib/profile.js';

const R = 'research', C = 'coach';
const kindTag = k => (k === R ? '<span class="tag good">Research</span>' : '<span class="tag">Coach advice</span>');

// What the evidence says, in six lines.
const PRINCIPLES = [
  [R, 'Serious study beats just playing', 'In the largest study of chess practice, hours of serious solo study (puzzles, analysing games, endgames) predicted rating better than hours of games or lessons. Tournament play added very little on top.', 'Charness et al. 2005; Burgoyne et al. 2019'],
  [R, 'Chess skill is mostly pattern memory', 'Strong players do not calculate more, they recognise more. Masters are thought to know tens of thousands of patterns and spot them at a glance. You build them by seeing many examples.', 'Chase and Simon 1973; Gobet and Simon 1996'],
  [R, 'Spread out, active practice sticks', 'Solving beats looking at answers, and seeing a pattern again after a day, then days, then a week beats cramming it once.', 'Roediger and Karpicke 2006; Cepeda et al. 2006'],
  [R, 'Practice is necessary, not everything', 'Practice explains roughly a third of the difference between players. The time people need for the same step varies a lot, up to 8 times. Compare yourself with your past self.', 'Hambrick et al. 2014; Gobet and Campitelli 2007'],
  [C, 'Below 2000, safety and tactics decide', 'Most club games are lost to a loose piece or a missed tactic, not to the opening. A check of all checks, captures and threats before every move fixes the biggest leak.', 'Dan Heisman, hope chess'],
  [C, 'Slow games are where you learn', 'Rapid and classical give you time to use good habits until they become automatic. Blitz adds speed on top. Bullet trains little you need.', 'Wide coach consensus'],
];

// The staged path. Same rating bands as the weekly plan (#/plan) so the two pages agree.
const STAGES = [
  { id: 1, range: 'Up to 1600', title: 'Stop giving things away',
    decides: 'Pieces left loose, simple forks and pins, mates in one or two.',
    focus: ['Blunder check before every move: their checks, captures and threats', 'Easy themed puzzles every day: hanging piece, fork, pin, mate in 2', 'Basic endgames: opposition, rule of the square, the queen and rook mates', 'Openings: principles plus one reply to 1.e4 and one to 1.d4'],
    done: 'You play 10 rapid games in a row without hanging a piece or missing a short mate.' },
  { id: 2, range: '1600 to 1800', title: 'See further, find the first mistake',
    decides: 'Tactics two or three moves deep, and drifting when there is no tactic.',
    focus: ['Harder puzzles solved fully in your head before you move', 'Review every rapid loss and find the first mistake, not the last', 'Lucena, Philidor, the outside passed pawn, the active rook', 'A small repertoire, 6 to 8 moves deep, with the ideas behind it'],
    done: 'In your reviews, "bad plan" and "time" show up more often than "missed a tactic".' },
  { id: 3, range: '1800 to 2000', title: 'Plans, converting and the clock',
    decides: 'Aimless middlegames, winning positions that slip away, and time trouble.',
    focus: ['Plans from the pawn structure, and what your opponent wants', 'Converting won positions against Stockfish until it is easy', 'Rook endings and when to trade into an endgame', 'Clock use: fast in known positions, slow in critical ones'],
    done: 'You win most of the positions you reach a winning advantage in, and rarely drop under 2 minutes in 15+10.' },
];

// Every area: what, why (with evidence), how (drills with amounts and the Matex tool), and how you know it works.
const AREAS = [
  { id: 'tactics', name: 'Tactics', ic: 'puzzles', color: '#6cc070', kind: R,
    what: 'Spot the tactics that decide most club games, for you and against you.',
    why: 'Pattern recognition is the core of chess skill (Chase and Simon 1973), and spread out, repeated solving is how memory research says patterns stick (Cepeda et al. 2006).',
    steps: [
      ['Rated puzzles, every day', '15 to 20 minutes, 5 or 6 days a week. See the whole line, including their best reply, before your first move. A lucky guess counts as a miss.', [['#/puzzles', 'Rated puzzles']]],
      ['Repeat what you missed', '10 minutes a day in Review. Missed puzzles and mistakes from your own games come back after a day, three days and a week, until you solve them every time.', [['#/puzzles?mode=review', 'Open Review']]],
      ['Your weakest theme', 'Twice a week, 20 puzzles in a row of the theme you solve least. Do the lesson first if the pattern is new to you.', 'WEAK_THEME'],
      ['Warm up before you play', '5 minutes of the hanging pieces drill or a puzzle streak before a rated game. It switches on the "is anything loose?" habit.', [['#/drills', 'Drills']]],
      ['Speed, once or twice a week', 'One or two Puzzle Rush runs. Speed helps on the clock, but without the slow work it trains guessing.', [['#/puzzles?mode=rush', 'Puzzle Rush']]],
    ],
    check: 'Fewer "missed a tactic" and "allowed a tactic" moves in your reviews, and your puzzle rating going up month on month.' },
  { id: 'calculation', name: 'Calculation', ic: 'eye', color: '#3fb6a8', kind: R,
    what: 'See two or three moves ahead accurately, including the replies you do not want to see.',
    why: 'Even strong players get stuck on the first good idea and miss a better one (Bilalić, McLeod and Gobet 2008). Listing candidate moves before you calculate is the standard fix (Kotov).',
    steps: [
      ['Hard puzzles, hands off', 'Twice a week, 20 minutes of puzzles well above your level. Up to 5 minutes each. Say the full line out loud, then play it. No moving pieces to try things.', [['#/puzzles', 'Puzzles']]],
      ['Calculation and blindfold drills', '10 minutes, twice a week. Following pieces in your head is the skill behind seeing lines further.', [['#/drills', 'Drills']]],
      ['Candidate moves first', 'At every critical moment in a rapid game, name 2 or 3 moves before you calculate any of them.', [['#/lesson/candidate-moves', 'Lesson: candidate moves']]],
      ['Know the board', 'A few minutes a week until you name any square without thinking. It makes visualising lines easier.', [['#/train/coords', 'Coordinates']]],
    ],
    check: 'You solve harder puzzles without taking moves back, and fewer reviews show you missed their reply.' },
  { id: 'opening', name: 'Openings', ic: 'openings', color: '#5b9bd5', kind: C,
    what: 'Reach a normal middlegame with time on the clock. That is all openings need to do below 2000.',
    why: 'Coaches broadly agree club games are decided by tactics far more than by theory. Keep openings to about 10% of your study. This is coach consensus, there is no study with an exact number.',
    steps: [
      ['Know the principles', 'Develop, fight for the centre, castle, do not move a piece twice without a reason. Enough to get a normal position against anything.', [['#/lesson/opening-principles', 'Lesson: opening principles']]],
      ['One small repertoire, and keep it', 'One opening with White, one reply to 1.e4, one to 1.d4. About 6 to 8 moves deep, with the idea behind every move. Do not switch for at least six months.', [['#/openings', 'Openings']]],
      ['Look at what you really play', 'Repertoire shows the openings from your own games and where you score worst. Fix the worst one first.', [['#/repertoire', 'Your repertoire']]],
      ['One move after every game', 'Find the first move where you left your line or were unsure. Learn that move and why. Nothing more.', [['#/games', 'Your games']]],
      ['Drill and prepare', '5 minutes, three times a week, practising your lines. Before a club game, Scout shows what your opponent plays.', [['#/openings', 'Practise lines'], ['#/scout', 'Scout']]],
    ],
    check: 'You reach move 10 with a normal position and most of your clock, and your opening accuracy in Stats stays above about 80.' },
  { id: 'middlegame', name: 'Middlegame', ic: 'analyse', color: '#a67fd6', kind: R,
    what: 'Have a plan when there is no tactic on the board.',
    why: 'Strong players store whole position types with plans attached (Gobet and Simon 1996). You build them by meeting the same structures many times, in your games and in lessons.',
    steps: [
      ['First ask what they want', 'Every move, before your own plan, find your opponent\'s threat. The threat spotter drill trains exactly this.', [['#/drills', 'Threat spotter'], ['#/lesson/prophylaxis', 'Lesson: prophylaxis']]],
      ['No tactic? Improve your worst piece', 'Find the piece doing least and give it a better square. Then let the pawns tell you where to play.', [['#/lesson/worst-piece', 'Lesson: worst piece'], ['#/lesson/making-a-plan', 'Lesson: making a plan']]],
      ['One idea a week', 'Weak pawns, outposts, open files, good and bad bishops, when to trade. One lesson a week, then look for it in your next 3 games.', [['#/learn', 'Strategy lessons']]],
      ['Play positions out', 'Take a position from your games where you had no plan and play it out against Stockfish twice. 15 minutes a week. You learn more from playing a position than from reading a line.', [['#/board', 'Analysis board']]],
    ],
    check: 'Your middlegame accuracy in Stats goes up, and you can say in one sentence what your plan was in each game.' },
  { id: 'endgame', name: 'Endgame', ic: 'lessons', color: '#e3a33b', kind: C,
    what: 'Win the won endgames and save the drawn ones.',
    why: 'A small set of endings comes up again and again: rook endings alone appear in roughly 1 in 10 games (de la Villa). Knowing them turns half points into full points and lets you trade down with confidence.',
    steps: [
      ['The must-know positions', 'Opposition and the rule of the square first, then Lucena and Philidor. These cover most endgames you will reach.', [['#/lesson/king-pawn-opposition', 'Opposition'], ['#/lesson/lucena-position', 'Lucena'], ['#/lesson/philidor-position', 'Philidor']]],
      ['Win them against Stockfish', 'Knowing the idea is not enough. Win (or hold) each position three times in a row before you call it learned. 30 minutes a week.', [['#/train/endgames', 'Endgame trainer']]],
      ['Convert your own wins', 'Go to a winning moment from one of your games and win it against Stockfish until it feels easy.', [['#/lesson/converting-advantage', 'Lesson: converting']]],
      ['Endgame puzzles', '10 minutes a week of rook endgame puzzles. Rook endings are the ones you will meet most.', [['#/puzzles?theme=rookEndgame', 'Rook endgame puzzles']]],
    ],
    check: 'You stop drawing or losing endgames you were winning, and your endgame accuracy in Stats rises.' },
  { id: 'time', name: 'Clock and habits', ic: 'timer', color: '#e5534b', kind: C,
    what: 'Use the same safe way of thinking every move, and spend your time where it matters.',
    why: 'Dan Heisman calls moving without checking the reply "hope chess" and sees it in most players below about 1800. His fix is a safety check every move, and using most of your clock on the critical moves.',
    steps: [
      ['Blunder check, every move', 'Before you move: after this move, what are all their checks, captures and threats? This one habit is what turns puzzle skill into rating.', [['#/lesson/blunder-check', 'Lesson: blunder check']]],
      ['Play mostly rapid', '3 to 5 games of 15+10 a week. Blitz on top for speed and openings. Bullet trains almost nothing you need for 2000.', [['https://www.chess.com/play/online', 'Play on chess.com']]],
      ['Think where it matters', 'Play known moves fast. Think longest when the position changes: captures, checks, a new plan, a surprise move.', [['#/lesson/time-management', 'Lesson: time management']]],
      ['Check your clock once a week', 'In one reviewed game, look at where your time went. Long thinks on easy moves and quick moves in critical ones are the pattern to fix.', [['#/games', 'Your games']]],
    ],
    check: 'Fewer losses on time under "How you lose" in Stats, and fewer one-move blunders in your reviews.' },
  { id: 'mindset', name: 'Mindset and tilt', ic: 'heart', color: '#f0954a', kind: C,
    what: 'Play your best chess more often.',
    why: 'Research on tilt is thin and mostly self-reported, and win and loss streaks online are partly just chance (Chowdhary et al. 2023). The advice below is coach consensus, but it costs nothing.',
    steps: [
      ['Stop after two losses in a row', 'Play rated games only when you are fresh. After two losses, stop or switch to puzzles. Most rating drops happen in long sessions.', [['#/stats', 'How you lose']]],
      ['Judge the process, not the result', 'After each game, one line: did you blunder-check and use your time? A good loss is still a good game.', [['#/notes', 'Notes']]],
      ['Practise without pressure', 'Sparring games from your openings, unrated, are a good place to try new habits.', [['#/drills', 'Sparring']]],
      ['Expect plateaus, take breaks', 'Rating rises in steps with flat months between. Judge progress over three months, not a week. Take a few days off every 4 to 6 weeks.', [['#/stats', 'Your progress']]],
    ],
    check: 'No more losing streaks of 4 or more games, and smaller rating swings within a day.' },
  { id: 'review', name: 'Game review', ic: 'games', color: '#8ca2ad', kind: R,
    what: 'Turn every slow game into training.',
    why: 'Analysing games is part of the "serious study" that best predicted rating in the largest study of chess practice (Charness et al. 2005). Thinking first and checking after is what makes it stick (retrieval practice).',
    steps: [
      ['Your thoughts first', 'Right after the game, before any engine: where did it turn, and where were you short on time? One sentence.', [['#/games', 'Your games']]],
      ['Find the turning point yourself', 'About 10 minutes per rapid game. Spot the key moments and decide your move before you look at the engine.', [['#/lesson/game-review', 'Lesson: game review']]],
      ['Name the cause', 'Missed their threat, missed my tactic, bad plan, time trouble, opening gap or endgame technique. Fix the most common one each month.', [['#/stats', 'Your stats']]],
      ['Practise your own mistakes', 'Every mistake goes into Review and comes back until you find the move. Your own positions are the most useful puzzles you have.', [['#/puzzles?mode=review', 'Open Review']]],
    ],
    check: 'The same cause stops showing up month after month in Stats.' },
];

// Weekly split by stage: share of the week for each activity (sums to 1).
const SPLIT = {
  1: { tactics: .35, calc: .05, play: .25, review: .15, endgame: .10, opening: .05, strategy: .05 },
  2: { tactics: .25, calc: .10, play: .25, review: .15, endgame: .10, opening: .07, strategy: .08 },
  3: { tactics: .15, calc: .12, play: .25, review: .18, endgame: .10, opening: .08, strategy: .12 },
};
const ACTS = [
  ['tactics', 'Tactics', 20, ['session of puzzles plus Review', 'sessions of puzzles plus Review'], '#/puzzles'],
  ['calc', 'Calculation', 20, ['session of hard puzzles or drills', 'sessions of hard puzzles or drills'], '#/drills'],
  ['play', 'Play', 40, ['rapid game at 15+10', 'rapid games at 15+10'], 'https://www.chess.com/play/online'],
  ['review', 'Review', 12, null, '#/games'],
  ['endgame', 'Endgames', 15, ['endgame session', 'endgame sessions'], '#/train/endgames'],
  ['opening', 'Openings', 10, ['short opening drill', 'short opening drills'], '#/openings'],
  ['strategy', 'Strategy', 20, ['strategy lesson or play-out', 'strategy lessons or play-outs'], '#/learn'],
];

const SOURCES = [
  [R, 'Charness et al. (2005), The role of deliberate practice in chess expertise', 'https://pure.mpg.de/pubman/item/item_2101081_4'],
  [R, 'Burgoyne et al. (2019), The impact of domain-specific experience on chess skill', 'https://englelab.gatech.edu/articles/2019/Burgoyne_et_al_2019_AJP.pdf'],
  [R, 'Gobet and Campitelli (2007), practice and starting age in chess', 'https://bura.brunel.ac.uk/handle/2438/611'],
  [R, 'Campitelli and Gobet (2011), Deliberate practice: necessary but not sufficient', 'https://researchonline.lse.ac.uk/id/eprint/102854'],
  [R, 'Chase and Simon (1973), Perception in chess (summary)', 'https://notes.andymatuschak.org/Chase_and_Simon_-_Perception_in_chess'],
  [R, 'Gobet and Simon (1996), Templates in chess memory', 'https://www.gwern.net/doc/psychology/chess/1996-gobet.pdf'],
  [R, 'Bilalić, McLeod and Gobet (2008), the Einstellung effect in chess', 'https://pubmed.ncbi.nlm.nih.gov/17418112/'],
  [R, 'Cepeda et al. (2006), Distributed practice: a review', 'https://pubmed.ncbi.nlm.nih.gov/16719566/'],
  [R, 'Roediger and Karpicke, retrieval practice (summary)', 'https://www.cmu.edu/teaching/resources/instructionalstrategies/activelearningstrategies/retrievalpractice/index.html'],
  [R, 'Vaci et al. (2019), intelligence and practice in chess skill', 'https://www.eurekalert.org/news-releases/856944'],
  [R, 'Streaks and skill in online chess (Chowdhary et al. 2023, summary)', 'https://lichess.org/@/NDpatzer/blog/science-of-chess-winning-streaks-losing-streaks-and-skill/K4NmnE6b'],
  [C, 'Dan Heisman, Passive vs basic hope chess', 'https://www.chess.com/article/view/passive-vs-basic-hope-chess'],
  [C, 'GM Roeland Pruijssers, How to analyse your own games', 'https://www.chess.com/blog/GMRoelandPruijssers/how-to-analyze-your-own-chess-games-correctly'],
  [C, 'Smith and Tikkanen, The Woodpecker Method', 'https://en.chessbase.com/post/the-woodpecker-method-how-to-get-the-best-of-both-worlds'],
  [C, 'Rook endgames: how often they occur', 'https://www.chessprogramming.org/Rook_Endgame'],
  [C, 'Puzzle rating vs game rating, a lichess data look', 'https://lichess.org/@/ggSayItBack/blog/do-puzzles-matter-a-data-analysis/twAyjQDX'],
  [C, 'Jeremy Kane, the case for blitz (a counterpoint)', 'https://www.chess.com/article/view/why-blitz-is-the-best-form-of-chess-training'],
  [C, 'The OK plateau (Foer, on Ericsson)', 'https://www.themarginalian.org/2013/10/17/ok-plateau/'],
  [C, 'How long it takes to get good at chess (coach estimate)', 'https://worldchess.com/news/how-long-does-it-take-to-get-good-at-chess'],
];

const CORE_THEMES = { fork: 'Fork', pin: 'Pin', skewer: 'Skewer', hangingPiece: 'Hanging piece', discoveredAttack: 'Discovered attack', mateIn1: 'Mate in 1', mateIn2: 'Mate in 2', mateIn3: 'Mate in 3', deflection: 'Deflection', attraction: 'Attraction' };

// Your weakest area from analysed games and puzzle themes, the same measures as Stats
function weakestArea() {
  const ag = Object.values(store.get('analysed', {})).filter(g => g.phase);
  const avg = f => { const v = ag.map(f).filter(x => x != null); return v.length >= 3 ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const ts = store.get('pzThemes', {}); let a = 0, s = 0;
  for (const k of ['fork', 'pin', 'skewer', 'hangingPiece', 'discoveredAttack', 'mateIn1', 'mateIn2', 'mateIn3', 'deflection', 'attraction']) { const v = ts[k]; if (v) { a += v[0]; s += v[1]; } }
  const sc = [['opening', avg(g => g.phase.opening)], ['middlegame', avg(g => g.phase.middlegame)], ['endgame', avg(g => g.phase.endgame)], ['tactics', a >= 5 ? (s / a) * 100 : null]].filter(x => x[1] != null);
  return sc.sort((x, y) => x[1] - y[1])[0]?.[0];
}

// The core puzzle theme you solve least often (at least 5 tries), for a direct link.
function weakestTheme() {
  const ts = store.get('pzThemes', {});
  return Object.keys(CORE_THEMES).map(k => [k, ts[k]]).filter(([, v]) => v && v[0] >= 5).map(([k, v]) => [k, v[1] / v[0]]).sort((x, y) => x[1] - y[1])[0];
}

const stageOf = (rapid, blitz) => { const low = Math.min(rapid || 9999, blitz || 9999); return low < 1600 ? 1 : low < 1800 ? 2 : 3; };
const r5 = m => Math.max(5, Math.round(m / 5) * 5);
const fmtMin = m => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`);
const fmtYears = y => { const h = Math.max(0.5, Math.round(y * 2) / 2); return `${h % 1 ? h.toFixed(1) : h} year${h === 1 ? '' : 's'}`; };
const link = (href, label, cls = 'btn sm') => `<a class="${cls}" href="${href}"${href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${esc(label)}${href.startsWith('http') ? icon('ext', 'sm') : ''}</a>`;

export default function improve(app) {
  const q = new URLSearchParams(location.hash.split('?')[1] || '');
  const p = profile();
  const tcs = goalTcs(p).length ? goalTcs(p) : ['rapid'];
  const goal = Math.max(...tcs.map(t => goalFor(p, t)));
  const weak = weakestArea();
  const wt = weakestTheme();
  let stage = store.get('planStage', 1);
  let hours = store.get('roadHours', 5);

  const stepLinks = l => (l === 'WEAK_THEME'
    ? (wt ? link(`#/puzzles?theme=${wt[0]}`, `Train: ${CORE_THEMES[wt[0]]} (${Math.round(wt[1] * 100)}%)`) : link('#/puzzles', 'See your weakest themes'))
    : l.map(([h, t]) => link(h, t)).join(''));

  html(app, `<div class="ph"><div><h1>Road to ${goal}</h1><p class="sub">A step-by-step path from where you are to ${goal}: what to train, how much, and why it works. Built on research into how chess players improve and on what coaches agree on. Each claim says which one it is.</p></div>
      <div class="actions"><a class="btn sm" href="#/plan">${icon('book', 'sm')}The Matex method</a></div></div>
    <div id="rd-me"></div>

    <div class="sec-title"><h2>What actually makes you better</h2><span class="muted">The short version of the evidence</span></div>
    <div class="grid g3">${PRINCIPLES.map(([k, t, d, src]) => `<div class="card stack sm rd-pr"><div class="row between nw"><h3>${esc(t)}</h3>${kindTag(k)}</div><p class="small muted">${esc(d)}</p><p class="xs faint">${esc(src)}</p></div>`).join('')}</div>

    <div class="sec-title"><h2>The path, stage by stage</h2><span class="muted">Your stage is marked</span></div>
    <div class="rd-stages" id="rd-stages"></div>
    <div class="card rd-beyond">
      <div class="row between nw"><h3>Beyond 2000: what the road to master looks like</h3><span class="tag">For perspective</span></div>
      <p class="small muted">After 2000, gains come slower and from deeper work: annotated master games, long calculation, a real repertoire, and often a coach. For scale: in one study of 104 players, reaching master level took on average about 11,000 hours of practice, anywhere from about 3,000 to 23,600 depending on the person. Nobody got there with fewer than about 3,000. Grandmasters almost always start young and put in many years of full-time work.</p>
      <p class="small muted">That is not the goal here, and it does not need to be. Every master went through the exact stage you are in now, with the same tools: tactics, review, endgames, slow games. 2000 is a realistic goal for an adult who trains consistently, and adults keep improving well into their 30s and beyond.</p>
      <p class="xs faint">Gobet and Campitelli 2007; Campitelli and Gobet 2011; Vaci et al. 2015 and 2019.</p>
    </div>

    <div class="sec-title"><h2>Every area: what, how and why</h2><span class="muted">Tap an area to jump</span></div>
    <div class="ia-nav">${AREAS.map(a => `<a href="#/improve?a=${a.id}" data-a="${a.id}" style="--tc:${a.color}">${icon(a.ic, 'sm')}${a.name}${weak === a.id ? '<span class="tag warn">Your weakest</span>' : ''}</a>`).join('')}</div>
    ${AREAS.map(a => `<section class="card ia" id="ia-${a.id}" style="--tc:${a.color}">
      <div class="ia-h"><span class="ia-ic">${icon(a.ic)}</span><h2>${a.name}</h2>${weak === a.id ? '<span class="tag warn">Your weakest area</span>' : ''}</div>
      <div class="rd-ww">
        <div><span class="rd-lbl">What</span><p>${esc(a.what)}</p></div>
        <div><span class="rd-lbl">Why it works ${kindTag(a.kind)}</span><p class="small muted">${esc(a.why)}</p></div>
      </div>
      <span class="rd-lbl">How</span>
      <ol class="method-list ia-steps">${a.steps.map(([t, d, l], i) => `<li><span class="n">${i + 1}</span><div class="grow"><b>${esc(t)}</b><p class="small muted">${esc(d)}</p><div class="row rd-links">${stepLinks(l)}</div></div></li>`).join('')}</ol>
      <div class="ia-check">${icon('check', 'sm')}<span><b>It is working when:</b> ${esc(a.check)}</span></div>
    </section>`).join('')}

    <div class="sec-title"><h2>Your week</h2><span class="muted">Pick your hours, get a split</span></div>
    <div class="card pad-lg stack lg" id="rd-week">
      <div class="row rd-ctl">
        <div class="stack sm"><span class="xs muted">Hours a week</span>${seg('hours', [3, 5, 8, 12].map(h => ({ value: String(h), label: `${h} h` })), String(hours))}</div>
        <div class="stack sm"><span class="xs muted">Stage</span>${seg('stage', STAGES.map(s => ({ value: String(s.id), label: s.range })), String(stage))}</div>
      </div>
      <div id="rd-split"></div>
    </div>

    <div class="sec-title"><h2>When you get stuck</h2></div>
    <div class="card"><ol class="method-list">
      <li><span class="n">1</span><div class="grow"><b>Flat for a month is normal</b><p class="small muted">Rating rises in steps. Look at three months in Stats before you change anything.</p></div></li>
      <li><span class="n">2</span><div class="grow"><b>Make it harder, not longer</b><p class="small muted">Plateaus come when practice becomes comfortable. Ericsson's fix: work at the edge of your ability with quick feedback. Raise puzzle difficulty, play slower, review deeper.</p></div></li>
      <li><span class="n">3</span><div class="grow"><b>Let the data choose</b><p class="small muted">Stats shows what costs you the most points. Spend the next month on that one thing only.</p><a class="btn sm" href="#/stats">Your stats</a></div></li>
      <li><span class="n">4</span><div class="grow"><b>Rest</b><p class="small muted">A few days off every 4 to 6 weeks. Many players report a jump after a break (anecdotal, but cheap to try).</p></div></li>
    </ol></div>

    <div class="sec-title"><h2>Sources</h2><span class="muted">Research first, then coach advice</span></div>
    <div class="card"><ul class="rd-src">${SOURCES.map(([k, t, u]) => `<li>${kindTag(k)}<a href="${u}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join('')}</ul>
      <p class="xs faint" style="margin-top:var(--s3)">Research shows what tends to help on average, not what will work for you. Where something is coach advice, it says so.</p></div>`);

  const drawStages = () => {
    $('#rd-stages', app).innerHTML = STAGES.map(s => `<div class="card rd-stage${stage === s.id ? ' on' : ''}">
      <div class="row between nw"><span class="xs muted rd-range">Stage ${s.id} · ${esc(s.range)}</span>${stage === s.id ? '<span class="tag acc">You are here</span>' : ''}</div>
      <h3>${esc(s.title)}</h3>
      <p class="small"><span class="muted">What decides your games:</span> ${esc(s.decides)}</p>
      <ul class="rd-focus">${s.focus.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
      <p class="small rd-done">${icon('check', 'sm')}<span><b>Move on when:</b> ${esc(s.done)}</span></p></div>`).join('');
  };

  const drawSplit = () => {
    const total = hours * 60, sp = SPLIT[stage];
    const games = Math.max(1, Math.round(r5(total * sp.play) / 40));
    const rows = ACTS.map(([k, name, unit, what, href]) => {
      const m = r5(total * sp[k]); const n = Math.min(7, Math.max(1, Math.floor(m / unit)));
      const how = k === 'play' ? `${games} ${what[games === 1 ? 0 : 1]}`
        : k === 'review' ? `${games === 1 ? 'Your game' : games === 2 ? 'Both games' : `All ${games} games`}, about 10 to 15 minutes each, plus a careful look at one older loss`
        : `${n} x ${r5(m / n)} min ${what[n === 1 ? 0 : 1]}`;
      return { name, m, href, how };
    });
    const max = Math.max(...rows.map(r => r.m));
    $('#rd-split', app).innerHTML = `<div class="rd-bars">${rows.map(r => `<a class="rd-bar" href="${r.href}"${r.href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>
        <span class="rd-bn">${esc(r.name)}</span><span class="rd-bt"><i style="width:${(r.m / max) * 100}%"></i></span><span class="rd-bm mono">${fmtMin(r.m)}</span><span class="rd-bh small muted">${esc(r.how)}</span></a>`).join('')}</div>
      <p class="small muted" style="margin-top:var(--s3)">That is about ${Math.round(total / 6)} minutes a day over six days, with one day off. ${hours <= 3 ? 'With 3 hours, keep the daily puzzles and Review no matter what: they give the most per minute.' : hours >= 12 ? 'At 12 hours, add one long game a week (30 minutes or more each) and review it deeply.' : 'Do the puzzles and Review daily, and put the rest where it fits your week.'} Playing counts as training only if you review the games.</p>`;
  };

  drawStages(); drawSplit();
  bindSegs($('#rd-week', app), (k, v) => {
    if (k === 'hours') { hours = +v; store.set('roadHours', hours); }
    if (k === 'stage') { stage = +v; drawStages(); }
    drawSplit();
  });

  // Personal header: ratings vs goals, stage and an honest time estimate.
  const me = $('#rd-me', app);
  if (!p.username) {
    me.innerHTML = `<div class="card row between"><span class="small muted">Connect your chess.com account to see where you are on the road, and a rough time estimate.</span><a class="btn sm" href="#/profile">Go to profile</a></div>`;
  } else {
    me.innerHTML = `<div class="card"><div class="loading"><div class="spinner"></div>Loading your ratings</div></div>`;
    playerStats(p.username).then(s => {
      if (!me.isConnected) return;
      const r = k => s[`chess_${k}`]?.last?.rating;
      const cur = stageOf(r('rapid'), r('blitz'));
      store.set('planStage', cur);
      if (stage !== cur) { stage = cur; drawStages(); $$('[data-seg="stage"] button', app).forEach(b => b.classList.toggle('on', b.dataset.v === String(cur))); drawSplit(); }
      const rows = tcs.map(t => ({ t, v: r(t), g: goalFor(p, t) })).filter(x => x.v);
      if (!rows.length) { me.innerHTML = `<div class="card small muted">No rated ${tcs.join(' or ')} games found on chess.com yet. Play a few and come back.</div>`; return; }
      const big = rows.reduce((a, b) => (b.g - b.v > a.g - a.v ? b : a));
      const gap = big.g - big.v;
      const bar = x => { const pct = Math.max(2, Math.min(100, ((x.v - 800) / (x.g - 800)) * 100)); return `<div class="meter"><div class="top"><span class="small muted">${x.t[0].toUpperCase() + x.t.slice(1)}</span><span class="small"><b>${x.v}</b> <span class="muted">/ ${x.g}${x.g - x.v > 0 ? `, ${x.g - x.v} to go` : ', reached'}</span></span></div><div class="bar"><div style="width:${pct}%;background:${x.v >= x.g ? 'var(--good)' : 'var(--acc)'}"></div></div></div>`; };
      let est;
      if (gap <= 0) est = `<p>You have reached your goal in every time control you track. Set a new one in your profile, or read "Beyond 2000" below.</p>`;
      else {
        const lo = gap / 200, hi = gap / 100;
        const range = gap < 100 ? 'a few months to a year' : `roughly ${fmtYears(lo).replace(/ years?$/, '')} to ${fmtYears(hi)}`;
        let date = '';
        if (p.goalDate) {
          const months = (new Date(p.goalDate) - Date.now()) / (30.44 * 864e5);
          if (months > 0.5) { const ppm = Math.round(gap / months); date = ` Your target date needs about <b>${ppm} points a month</b>${ppm > 17 ? ', faster than the usual 8 to 17, so it is ambitious' : ppm < 8 ? ', which is a comfortable pace' : ', which is within the usual range'}.`; }
        }
        est = `<p>Your biggest gap is <b>${gap} points in ${big.t}</b>. Adults who train about 5 to 8 focused hours a week often gain somewhere around 100 to 200 points a year. For you that is <b>${range}</b>.${date}</p>
          <p class="xs faint">Treat this as a rough guide, not a promise. No study has measured 1500 to 2000 directly; the range is a common coach rule of thumb. Research does show the time people need for the same step can differ up to 8 times, so what you do with your hours matters more than the calendar.</p>`;
      }
      const st = STAGES.find(x => x.id === cur);
      me.innerHTML = `<div class="card pad-lg rd-me">
        <div class="grid g2">${rows.map(bar).join('')}</div>
        <div class="rd-est">${icon('target')}<div class="grow stack sm">${est}</div></div>
        <div class="row between rd-now"><span class="small"><span class="tag acc">Stage ${cur}</span> <b>${esc(st.title)}.</b> <span class="muted">${esc(st.decides)}</span></span><a class="btn sm pri" href="#/improve?a=${weak || 'tactics'}" data-jump="${weak || 'tactics'}">Start with ${esc((AREAS.find(a => a.id === (weak || 'tactics')) || AREAS[0]).name.toLowerCase())}</a></div>
      </div>`;
      const j = $('[data-jump]', me); if (j) j.onclick = e => { e.preventDefault(); jump(j.dataset.jump); };
    }).catch(e => { if (me.isConnected) me.innerHTML = `<div class="fb bad">${icon('info', 'sm')}${esc(e.message)}</div>`; });
  }

  function jump(id, smooth = true) {
    const el = $(`#ia-${id}`, app); if (!el) return;
    $$('.ia', app).forEach(x => x.classList.remove('hl')); el.classList.add('hl');
    el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    history.replaceState(null, '', `#/improve?a=${id}`);
  }
  const target = q.get('a');
  if (target && $(`#ia-${target}`, app)) setTimeout(() => jump(target), 50);
  $$('.ia-nav a', app).forEach(a => a.onclick = e => { e.preventDefault(); jump(a.dataset.a); });
}
